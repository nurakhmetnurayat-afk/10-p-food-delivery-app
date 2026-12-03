import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { DATABASE_URL, migrate, one, query, transaction } from './db.ts';
import { couriers, courierReplies, faq } from './seed.ts';
import { checkPassword, createSession, hashPassword, publicUser, requireAuth, requireChef } from './auth.ts';
import type { AuthResponse } from './auth.ts';
import type {
  DishRow,
  OrderItemRow,
  OrderRow,
  OrderStatus,
  Promo,
  RestaurantRow,
  ReviewRow,
  Size,
  StatusEvent,
  UserRow,
} from './types.ts';

const PORT = Number(process.env.PORT) || 4100;
const MIN = 60000;
const WEB_DIR = path.join(import.meta.dirname, '..', 'dist');
const WEB_INDEX = path.join(WEB_DIR, 'index.html');
const hasWeb = fs.existsSync(WEB_INDEX);
const app = express();

app.use(cors());
app.use(express.json({ limit: '3mb' }));
if (hasWeb) app.use(express.static(WEB_DIR, { index: false, maxAge: '1h' }));

type Body = Record<string, unknown>;

type OrderLineInput = {
  dishId: string;
  name: string;
  emoji: string;
  image: string | null;
  size: string | null;
  price: number;
  quantity: number;
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const normEmail = (v: unknown) => String(v ?? '').trim().toLowerCase();
const text = (v: unknown) => String(v ?? '').trim();
const body = (req: Request): Body => (req.body ?? {}) as Body;
const param = (req: Request, name: string) => String(req.params[name]);
const fail = (res: Response, status: number, error: string) => res.status(status).json({ error });
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

const RESTAURANT_SQL = `
  SELECT r.*, COUNT(v.id) AS review_count, COALESCE(SUM(v.rating), 0) AS review_sum
  FROM restaurants r
  LEFT JOIN reviews v ON v.restaurant_id = r.id`;

const toRestaurant = (r: RestaurantRow) => ({
  id: r.id,
  name: r.name,
  tags: r.tags,
  rating: r.review_count
    ? Math.round(((r.rating * 20 + r.review_sum) / (20 + r.review_count)) * 10) / 10
    : r.rating,
  reviewsCount: 120 + r.review_count,
  deliveryTime: r.delivery_time,
  deliveryFee: r.delivery_fee,
  image: r.image,
  description: r.description,
});

const DISH_SQL = `
  SELECT d.*, r.name AS restaurant_name, r.rating AS restaurant_rating, r.delivery_time
  FROM dishes d
  JOIN restaurants r ON r.id = d.restaurant_id`;

const toDish = (d: DishRow) => ({
  id: d.id,
  restaurantId: d.restaurant_id,
  restaurant: d.restaurant_name,
  category: d.category_id,
  name: d.name,
  price: d.price,
  emoji: d.emoji,
  image: d.image,
  description: d.description,
  rating: d.restaurant_rating,
  deliveryTime: d.delivery_time,
  ingredients: d.ingredients,
  sizes: d.sizes,
  popular: d.popular,
  custom: d.custom,
});

const toReview = (r: ReviewRow) => ({
  id: r.id,
  orderId: r.order_id,
  restaurantId: r.restaurant_id,
  userName: r.user_name,
  rating: r.rating,
  title: r.title,
  text: r.text,
  createdAt: r.created_at,
});

const findDish = (id: string) => one<DishRow>(`${DISH_SQL} WHERE d.id = $1 AND NOT d.hidden`, [id]);

const STATUS_TITLES: Record<OrderStatus, string> = {
  accepted: 'Заказ принят',
  cooking: 'Готовится',
  on_the_way: 'Курьер в пути',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};
const FLOW: OrderStatus[] = ['accepted', 'cooking', 'on_the_way', 'delivered'];

const shift = (at: string, minutes: number) => new Date(Date.parse(at) + minutes * MIN).toISOString();

const timelineOf = (chefControlled: boolean, history: StatusEvent[]): StatusEvent[] => {
  const events = [...history];
  const last = () => events[events.length - 1];
  const age = () => Date.now() - Date.parse(last().at);
  if (last().status === 'cancelled') return events;
  if (!chefControlled) {
    if (last().status === 'accepted' && age() >= 1 * MIN) events.push({ status: 'cooking', at: shift(last().at, 1) });
    if (last().status === 'cooking' && age() >= 2 * MIN) events.push({ status: 'on_the_way', at: shift(last().at, 2) });
  }
  if (last().status === 'on_the_way' && age() >= 3 * MIN) events.push({ status: 'delivered', at: shift(last().at, 3) });
  return events;
};

const ORDER_SQL = `
  SELECT o.*, u.name AS customer_name, r.name AS restaurant_name, r.image AS restaurant_image
  FROM orders o
  JOIN users u ON u.id = o.user_id
  JOIN restaurants r ON r.id = o.restaurant_id`;

async function loadOrders(rows: OrderRow[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((o) => o.id);
  const items = await query<OrderItemRow>('SELECT * FROM order_items WHERE order_id = ANY($1) ORDER BY id', [ids]);
  const events = await query<StatusEvent & { order_id: string }>(
    'SELECT order_id, status, at FROM order_events WHERE order_id = ANY($1) ORDER BY at, id',
    [ids],
  );
  const reviews = await query<ReviewRow>('SELECT * FROM reviews WHERE order_id = ANY($1)', [ids]);

  const result = [];
  for (const o of rows) {
    const history = events.filter((e) => e.order_id === o.id).map((e) => ({ status: e.status, at: e.at }));
    const timeline = timelineOf(o.chef_controlled, history);
    for (const e of timeline.slice(history.length)) {
      await query('INSERT INTO order_events (order_id, status, at) VALUES ($1, $2, $3)', [o.id, e.status, e.at]);
    }
    const status = timeline[timeline.length - 1].status;
    const review = reviews.find((r) => r.order_id === o.id);
    result.push({
      id: o.id,
      number: o.number,
      userId: o.user_id,
      customerName: o.customer_name,
      restaurantId: o.restaurant_id,
      restaurant: { id: o.restaurant_id, name: o.restaurant_name, image: o.restaurant_image },
      items: items
        .filter((i) => i.order_id === o.id)
        .map((i) => ({ dishId: i.dish_id, name: i.name, emoji: i.emoji, image: i.image, size: i.size, price: i.price, quantity: i.quantity })),
      address: o.address,
      comment: o.comment,
      payment: o.payment,
      cardLast4: o.card_last4,
      promoCode: o.promo_code,
      subtotal: o.subtotal,
      deliveryFee: o.delivery_fee,
      discount: o.discount,
      total: o.total,
      courier: o.courier,
      chefControlled: o.chef_controlled,
      history: timeline,
      status,
      statusTitle: STATUS_TITLES[status],
      steps: FLOW.map((s) => {
        const ev = timeline.find((e) => e.status === s);
        return { status: s, title: STATUS_TITLES[s], done: !!ev, at: ev?.at ?? null };
      }),
      canCancel: status === 'accepted',
      review: review ? toReview(review) : null,
      createdAt: o.created_at,
    });
  }
  return result;
}

async function ownOrder(req: Request, res: AuthResponse) {
  const id = param(req, 'id');
  const row = isUuid(id)
    ? await one<OrderRow>(`${ORDER_SQL} WHERE o.id = $1 AND o.user_id = $2`, [id, res.locals.user.id])
    : undefined;
  if (!row) {
    fail(res, 404, 'Заказ не найден');
    return undefined;
  }
  return (await loadOrders([row]))[0];
}

const luhn = (num: string) => {
  let sum = 0;
  [...num].reverse().forEach((ch, i) => {
    let d = Number(ch);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  });
  return sum % 10 === 0;
};

const cardBrand = (num: string) => {
  if (num.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(num)) return 'Mastercard';
  return 'Карта';
};

type RouteLayer = { route?: { path: string; methods: Record<string, boolean> } };

app.get('/api', async (req, res) => {
  const stack = (app.router as unknown as { stack: RouteLayer[] }).stack;
  const endpoints = stack
    .filter((l) => l.route?.path.startsWith('/api/'))
    .map((l) => `${Object.keys(l.route?.methods ?? {}).join(', ').toUpperCase()} ${l.route?.path}`);
  const counts = await one<Record<string, number>>(`
    SELECT
      (SELECT COUNT(*) FROM restaurants) AS restaurants,
      (SELECT COUNT(*) FROM dishes WHERE NOT hidden) AS dishes,
      (SELECT COUNT(*) FROM users WHERE role = 'customer') AS users,
      (SELECT COUNT(*) FROM orders) AS orders`);
  const tables = await query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
  );
  res.type('json').send(
    JSON.stringify(
      {
        name: 'FoodGo API',
        status: 'работает',
        stack: 'Node.js + Express 5 + TypeScript',
        database: 'PostgreSQL',
        tables: tables.map((t) => t.table_name),
        ...counts,
        endpointsCount: endpoints.length,
        endpoints,
      },
      null,
      2,
    ),
  );
});

app.get('/api/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ ok: true, database: 'PostgreSQL' });
});

app.post('/api/auth/register', async (req, res) => {
  const b = body(req);
  const name = text(b.name);
  const email = normEmail(b.email);
  const password = String(b.password ?? '');
  if (!name) return fail(res, 400, 'Введите имя');
  if (!isEmail(email)) return fail(res, 400, 'Неверный формат email');
  if (password.length < 6) return fail(res, 400, 'Пароль минимум 6 символов');
  const user = await one<UserRow>(
    `INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING RETURNING *`,
    [crypto.randomUUID(), name, email, hashPassword(password)],
  );
  if (!user) return fail(res, 409, 'Аккаунт с таким email уже есть');
  res.status(201).json({ token: await createSession(user.id), user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const b = body(req);
  const user = await one<UserRow>('SELECT * FROM users WHERE email = $1', [normEmail(b.email)]);
  if (!user || !checkPassword(String(b.password ?? ''), user.password_hash)) {
    return fail(res, 401, 'Неверный email или пароль');
  }
  res.json({ token: await createSession(user.id), user: publicUser(user) });
});

app.post('/api/auth/logout', requireAuth, async (req, res: AuthResponse) => {
  await query('DELETE FROM sessions WHERE token = $1', [res.locals.token]);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res: AuthResponse) => {
  res.json({ user: publicUser(res.locals.user) });
});

app.patch('/api/auth/me', requireAuth, async (req, res: AuthResponse) => {
  const b = body(req);
  const current = res.locals.user;
  const pick = (key: 'name' | 'phone' | 'address' | 'bio') => (typeof b[key] === 'string' ? (b[key] as string).trim() : current[key]);
  const name = pick('name');
  if (!name) return fail(res, 400, 'Имя не может быть пустым');
  const user = await one<UserRow>(
    'UPDATE users SET name = $2, phone = $3, address = $4, bio = $5 WHERE id = $1 RETURNING *',
    [current.id, name, pick('phone'), pick('address'), pick('bio')],
  );
  res.json({ user: publicUser(user!) });
});

const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const imageError = (value: string, maxBytes: number) => {
  if (!IMAGE_DATA_URL.test(value)) return 'Нужна картинка JPEG, PNG или WebP';
  if (Math.floor((value.length - value.indexOf(',') - 1) * 0.75) > maxBytes) return `Картинка больше ${Math.round(maxBytes / 1024)} КБ`;
  return null;
};

app.put('/api/auth/avatar', requireAuth, async (req, res: AuthResponse) => {
  const image = text(body(req).image);
  const error = imageError(image, 300 * 1024);
  if (error) return fail(res, 400, error);
  const user = await one<UserRow>('UPDATE users SET avatar = $2 WHERE id = $1 RETURNING *', [res.locals.user.id, image]);
  res.json({ user: publicUser(user!) });
});

app.delete('/api/auth/avatar', requireAuth, async (req, res: AuthResponse) => {
  const user = await one<UserRow>('UPDATE users SET avatar = NULL WHERE id = $1 RETURNING *', [res.locals.user.id]);
  res.json({ user: publicUser(user!) });
});

app.post('/api/auth/forgot', async (req, res) => {
  const email = normEmail(body(req).email);
  if (!isEmail(email)) return fail(res, 400, 'Неверный формат email');
  if (!(await one('SELECT 1 FROM users WHERE email = $1', [email]))) {
    return fail(res, 404, 'Аккаунт с таким email не найден');
  }
  const code = String(crypto.randomInt(1000, 10000));
  await query(
    `INSERT INTO reset_codes (email, code, expires_at) VALUES ($1, $2, now() + interval '10 minutes')
     ON CONFLICT (email) DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at`,
    [email, code],
  );
  console.log(`Код восстановления для ${email}: ${code}`);
  res.json({ ok: true, devCode: code });
});

const validCode = async (email: string, code: unknown) =>
  !!(await one('SELECT 1 FROM reset_codes WHERE email = $1 AND code = $2 AND expires_at > now()', [email, String(code)]));

app.post('/api/auth/verify', async (req, res) => {
  const b = body(req);
  if (!(await validCode(normEmail(b.email), b.code))) return fail(res, 400, 'Неверный или устаревший код');
  res.json({ ok: true });
});

app.post('/api/auth/reset', async (req, res) => {
  const b = body(req);
  const email = normEmail(b.email);
  const password = String(b.password ?? '');
  if (!(await validCode(email, b.code))) return fail(res, 400, 'Неверный или устаревший код');
  if (password.length < 6) return fail(res, 400, 'Пароль минимум 6 символов');
  const user = await transaction(async (c) => {
    const u = await one<UserRow>('UPDATE users SET password_hash = $2 WHERE email = $1 RETURNING *', [email, hashPassword(password)], c);
    await c.query('DELETE FROM reset_codes WHERE email = $1', [email]);
    await c.query('DELETE FROM sessions WHERE user_id = $1', [u!.id]);
    return u!;
  });
  res.json({ token: await createSession(user.id), user: publicUser(user) });
});

app.get('/api/categories', async (req, res) => {
  const rows = await query<{ id: string; name: string; emoji: string; image: string | null; min_price: number | null }>(`
    SELECT c.id, c.name, c.emoji,
      (SELECT d.image FROM dishes d WHERE d.category_id = c.id AND NOT d.hidden AND d.image IS NOT NULL ORDER BY d.sort LIMIT 1) AS image,
      (SELECT MIN(d.price) FROM dishes d WHERE d.category_id = c.id AND NOT d.hidden) AS min_price
    FROM categories c
    ORDER BY c.sort`);
  res.json(rows.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, image: c.image, minPrice: c.min_price ?? 0 })));
});

app.get('/api/restaurants', async (req, res) => {
  const category = text(req.query.category);
  const rows = await query<RestaurantRow>(
    `${RESTAURANT_SQL}
     WHERE $1 = '' OR EXISTS (SELECT 1 FROM dishes d WHERE d.restaurant_id = r.id AND d.category_id = $1 AND NOT d.hidden)
     GROUP BY r.id ORDER BY r.sort`,
    [category],
  );
  res.json(rows.map(toRestaurant));
});

app.get('/api/restaurants/:id', async (req, res) => {
  const row = await one<RestaurantRow>(`${RESTAURANT_SQL} WHERE r.id = $1 GROUP BY r.id`, [param(req, 'id')]);
  if (!row) return fail(res, 404, 'Ресторан не найден');
  const menu = await query<DishRow>(`${DISH_SQL} WHERE d.restaurant_id = $1 AND NOT d.hidden ORDER BY d.sort, d.created_at`, [row.id]);
  const cats = await query<{ id: string; name: string; emoji: string }>(
    `SELECT DISTINCT c.id, c.name, c.emoji, c.sort FROM categories c
     JOIN dishes d ON d.category_id = c.id AND d.restaurant_id = $1 AND NOT d.hidden
     ORDER BY c.sort`,
    [row.id],
  );
  const reviews = await query<ReviewRow>('SELECT * FROM reviews WHERE restaurant_id = $1 ORDER BY created_at DESC LIMIT 10', [row.id]);
  res.json({
    ...toRestaurant(row),
    categories: cats.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji })),
    menu: menu.map(toDish),
    reviews: reviews.map(toReview),
  });
});

app.get('/api/dishes', async (req, res) => {
  const q = text(req.query.q).toLowerCase();
  const category = text(req.query.category);
  const popular = req.query.popular === '1';
  const rows = await query<DishRow>(
    `${DISH_SQL}
     JOIN categories c ON c.id = d.category_id
     WHERE NOT d.hidden
       AND ($1 = '' OR d.category_id = $1)
       AND ($2 = '' OR LOWER(d.name) LIKE '%' || $2 || '%' OR LOWER(r.name) LIKE '%' || $2 || '%' OR LOWER(c.name) LIKE '%' || $2 || '%')
       AND (NOT $3 OR d.popular)
     ORDER BY r.sort, d.sort, d.created_at`,
    [category, q, popular],
  );
  res.json(rows.map(toDish));
});

app.get('/api/dishes/:id', async (req, res) => {
  const dish = await findDish(param(req, 'id'));
  if (!dish) return fail(res, 404, 'Блюдо не найдено');
  res.json(toDish(dish));
});

app.get('/api/promos/:code', async (req, res) => {
  const promo = await one<Promo>('SELECT * FROM promos WHERE code = $1', [text(req.params.code).toUpperCase()]);
  if (!promo) return fail(res, 404, 'Промокод не найден');
  res.json(promo);
});

app.get('/api/faq', (req, res) => {
  res.json(faq);
});

app.get('/api/favorites', requireAuth, async (req, res: AuthResponse) => {
  const rows = await query<DishRow>(
    `${DISH_SQL} JOIN favorites f ON f.dish_id = d.id WHERE f.user_id = $1 AND NOT d.hidden ORDER BY f.created_at`,
    [res.locals.user.id],
  );
  res.json(rows.map(toDish));
});

app.post('/api/favorites/:dishId', requireAuth, async (req, res: AuthResponse) => {
  const dishId = param(req, 'dishId');
  if (!(await findDish(dishId))) return fail(res, 404, 'Блюдо не найдено');
  await query('INSERT INTO favorites (user_id, dish_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [res.locals.user.id, dishId]);
  res.json({ ok: true });
});

app.delete('/api/favorites/:dishId', requireAuth, async (req, res: AuthResponse) => {
  await query('DELETE FROM favorites WHERE user_id = $1 AND dish_id = $2', [res.locals.user.id, param(req, 'dishId')]);
  res.json({ ok: true });
});

const ADDRESS_FIELDS = 'id, label, street, apartment, comment';

const addressBody = (b: Body) => ({
  label: b.label === 'home' || b.label === 'work' ? b.label : 'other',
  street: text(b.street),
  apartment: text(b.apartment),
  comment: text(b.comment),
});

app.get('/api/addresses', requireAuth, async (req, res: AuthResponse) => {
  res.json(await query(`SELECT ${ADDRESS_FIELDS} FROM addresses WHERE user_id = $1 ORDER BY created_at`, [res.locals.user.id]));
});

app.post('/api/addresses', requireAuth, async (req, res: AuthResponse) => {
  const data = addressBody(body(req));
  if (!data.street) return fail(res, 400, 'Укажите улицу и дом');
  const user = res.locals.user;
  const address = await one(
    `INSERT INTO addresses (id, user_id, label, street, apartment, comment) VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${ADDRESS_FIELDS}`,
    [crypto.randomUUID(), user.id, data.label, data.street, data.apartment, data.comment],
  );
  if (!user.address) await query('UPDATE users SET address = $2 WHERE id = $1', [user.id, data.street]);
  res.status(201).json(address);
});

app.patch('/api/addresses/:id', requireAuth, async (req, res: AuthResponse) => {
  const id = param(req, 'id');
  const current = isUuid(id)
    ? await one<Body>(`SELECT ${ADDRESS_FIELDS} FROM addresses WHERE id = $1 AND user_id = $2`, [id, res.locals.user.id])
    : undefined;
  if (!current) return fail(res, 404, 'Адрес не найден');
  const data = addressBody({ ...current, ...body(req) });
  if (!data.street) return fail(res, 400, 'Укажите улицу и дом');
  const address = await one(
    `UPDATE addresses SET label = $2, street = $3, apartment = $4, comment = $5 WHERE id = $1 RETURNING ${ADDRESS_FIELDS}`,
    [id, data.label, data.street, data.apartment, data.comment],
  );
  res.json(address);
});

app.delete('/api/addresses/:id', requireAuth, async (req, res: AuthResponse) => {
  const id = param(req, 'id');
  if (isUuid(id)) await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [id, res.locals.user.id]);
  res.json({ ok: true });
});

const CARD_FIELDS = 'id, holder, brand, last4, exp';

app.get('/api/cards', requireAuth, async (req, res: AuthResponse) => {
  res.json(await query(`SELECT ${CARD_FIELDS} FROM cards WHERE user_id = $1 ORDER BY created_at`, [res.locals.user.id]));
});

app.post('/api/cards', requireAuth, async (req, res: AuthResponse) => {
  const b = body(req);
  const holder = text(b.holder);
  const number = String(b.number ?? '').replace(/\D/g, '');
  const exp = text(b.exp);
  const cvc = String(b.cvc ?? '').replace(/\D/g, '');
  if (!holder) return fail(res, 400, 'Введите имя владельца карты');
  if (number.length !== 16 || !luhn(number)) return fail(res, 400, 'Неверный номер карты');
  const m = exp.match(/^(\d{2})\/(\d{2})$/);
  const month = m ? Number(m[1]) : 0;
  if (!m || month < 1 || month > 12 || new Date(2000 + Number(m[2]), month, 1) <= new Date()) {
    return fail(res, 400, 'Неверный срок действия');
  }
  if (cvc.length !== 3) return fail(res, 400, 'CVC — 3 цифры');
  const card = await one(
    `INSERT INTO cards (id, user_id, holder, brand, last4, exp) VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${CARD_FIELDS}`,
    [crypto.randomUUID(), res.locals.user.id, holder, cardBrand(number), number.slice(-4), exp],
  );
  res.status(201).json(card);
});

app.delete('/api/cards/:id', requireAuth, async (req, res: AuthResponse) => {
  const id = param(req, 'id');
  if (isUuid(id)) await query('DELETE FROM cards WHERE id = $1 AND user_id = $2', [id, res.locals.user.id]);
  res.json({ ok: true });
});

app.post('/api/orders', requireAuth, async (req, res: AuthResponse) => {
  const b = body(req);
  const user = res.locals.user;
  const items = Array.isArray(b.items) ? (b.items as Body[]) : [];
  if (items.length === 0) return fail(res, 400, 'Корзина пуста');
  if (!text(b.address)) return fail(res, 400, 'Укажите адрес доставки');

  const lines: (OrderLineInput & { restaurantId: string })[] = [];
  for (const item of items) {
    const dish = await findDish(text(item.dishId));
    const quantity = Math.floor(Number(item.quantity));
    if (!dish || !(quantity > 0)) return fail(res, 400, 'Неверный состав заказа');
    const sizes: Size[] = dish.sizes ?? [];
    const size = sizes.find((s) => s.id === item.sizeId) ?? sizes[0] ?? null;
    lines.push({
      dishId: dish.id,
      restaurantId: dish.restaurant_id,
      name: dish.name,
      emoji: dish.emoji,
      image: dish.image,
      size: size?.label ?? null,
      price: dish.price + (size?.extra ?? 0),
      quantity,
    });
  }

  const restaurantIds = [...new Set(lines.map((l) => l.restaurantId))];
  if (restaurantIds.length > 1) return fail(res, 400, 'В одном заказе — блюда только одного ресторана');
  const restaurant = await one<{ id: string; delivery_fee: number }>('SELECT id, delivery_fee FROM restaurants WHERE id = $1', [restaurantIds[0]]);

  let cardLast4: string | null = null;
  if (b.payment === 'card') {
    const cardId = text(b.cardId);
    const card = isUuid(cardId)
      ? await one<{ last4: string }>('SELECT last4 FROM cards WHERE id = $1 AND user_id = $2', [cardId, user.id])
      : undefined;
    if (!card) return fail(res, 400, 'Выберите карту для оплаты');
    cardLast4 = card.last4;
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const promoCode = text(b.promoCode).toUpperCase();
  const promo = promoCode ? await one<Promo>('SELECT * FROM promos WHERE code = $1', [promoCode]) : undefined;
  if (promoCode && !promo) return fail(res, 400, 'Промокод не найден');
  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  const deliveryFee = restaurant!.delivery_fee;

  const orderId = await transaction(async (c) => {
    const id = crypto.randomUUID();
    const count = await one<{ n: number }>('SELECT COUNT(*) AS n FROM orders', [], c);
    await c.query(
      `INSERT INTO orders (id, user_id, restaurant_id, address, comment, payment, card_last4, promo_code,
         subtotal, delivery_fee, discount, total, courier)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        id,
        user.id,
        restaurant!.id,
        text(b.address),
        text(b.comment),
        cardLast4 ? 'card' : 'cash',
        cardLast4,
        promo?.code ?? null,
        subtotal,
        deliveryFee,
        discount,
        subtotal + deliveryFee - discount,
        JSON.stringify(couriers[(count?.n ?? 0) % couriers.length]),
      ],
    );
    for (const l of lines) {
      await c.query(
        `INSERT INTO order_items (order_id, dish_id, name, emoji, image, size, price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, l.dishId, l.name, l.emoji, l.image, l.size, l.price, l.quantity],
      );
    }
    await c.query("INSERT INTO order_events (order_id, status) VALUES ($1, 'accepted')", [id]);
    if (!user.address) await c.query('UPDATE users SET address = $2 WHERE id = $1', [user.id, text(b.address)]);
    return id;
  });

  const row = await one<OrderRow>(`${ORDER_SQL} WHERE o.id = $1`, [orderId]);
  res.status(201).json((await loadOrders([row!]))[0]);
});

app.get('/api/orders', requireAuth, async (req, res: AuthResponse) => {
  const rows = await query<OrderRow>(`${ORDER_SQL} WHERE o.user_id = $1 ORDER BY o.created_at DESC`, [res.locals.user.id]);
  res.json(await loadOrders(rows));
});

app.get('/api/orders/:id', requireAuth, async (req, res: AuthResponse) => {
  const order = await ownOrder(req, res);
  if (order) res.json(order);
});

app.post('/api/orders/:id/cancel', requireAuth, async (req, res: AuthResponse) => {
  const order = await ownOrder(req, res);
  if (!order) return;
  if (!order.canCancel) return fail(res, 400, 'Заказ уже готовится — отменить нельзя');
  await query("INSERT INTO order_events (order_id, status) VALUES ($1, 'cancelled')", [order.id]);
  res.json(await ownOrder(req, res));
});

app.post('/api/orders/:id/review', requireAuth, async (req, res: AuthResponse) => {
  const order = await ownOrder(req, res);
  if (!order) return;
  const b = body(req);
  if (order.status !== 'delivered') return fail(res, 400, 'Оценить можно только доставленный заказ');
  const rating = Math.round(Number(b.rating));
  if (!(rating >= 1 && rating <= 5)) return fail(res, 400, 'Поставьте оценку от 1 до 5');
  const review = await one<ReviewRow>(
    `INSERT INTO reviews (id, order_id, restaurant_id, user_name, rating, title, text)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (order_id) DO NOTHING RETURNING *`,
    [
      crypto.randomUUID(),
      order.id,
      order.restaurantId,
      res.locals.user.name,
      rating,
      text(b.title) || (rating >= 4 ? 'Отличная еда и доставка' : 'Можно лучше'),
      text(b.text),
    ],
  );
  if (!review) return fail(res, 409, 'Вы уже оценили этот заказ');
  res.status(201).json(toReview(review));
});

const MESSAGE_FIELDS = 'id, order_id AS "orderId", sender AS "from", text, created_at AS "createdAt"';

app.get('/api/orders/:id/messages', requireAuth, async (req, res: AuthResponse) => {
  const order = await ownOrder(req, res);
  if (!order) return;
  res.json(await query(`SELECT ${MESSAGE_FIELDS} FROM messages WHERE order_id = $1 ORDER BY created_at`, [order.id]));
});

app.post('/api/orders/:id/messages', requireAuth, async (req, res: AuthResponse) => {
  const order = await ownOrder(req, res);
  if (!order) return;
  const message = text(body(req).text);
  if (!message) return fail(res, 400, 'Пустое сообщение');
  const saved = await one(
    `INSERT INTO messages (id, order_id, sender, text) VALUES ($1, $2, 'me', $3) RETURNING ${MESSAGE_FIELDS}`,
    [crypto.randomUUID(), order.id, message],
  );
  const replies = await one<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE order_id = $1 AND sender = 'courier'", [order.id]);
  setTimeout(() => {
    query("INSERT INTO messages (id, order_id, sender, text) VALUES ($1, $2, 'courier', $3)", [
      crypto.randomUUID(),
      order.id,
      courierReplies[(replies?.n ?? 0) % courierReplies.length],
    ]).catch((e) => console.error('Ответ курьера не сохранён:', e.message));
  }, 2500);
  res.status(201).json(saved);
});

app.get('/api/notifications', requireAuth, async (req, res: AuthResponse) => {
  const rows = await query<OrderRow>(`${ORDER_SQL} WHERE o.user_id = $1`, [res.locals.user.id]);
  const orders = await loadOrders(rows);
  const list = orders
    .flatMap((o) =>
      o.history.map((e) => ({
        id: `${o.id}-${e.status}`,
        orderId: o.id,
        title: `${o.restaurant.name} · заказ №${o.number}`,
        text: STATUS_TITLES[e.status],
        status: e.status,
        image: o.restaurant.image,
        at: e.at,
      })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  res.json(list);
});

const chefRestaurantId = (res: AuthResponse) => res.locals.user.restaurant_id ?? '';

const chefOrders = async (res: AuthResponse) =>
  loadOrders(await query<OrderRow>(`${ORDER_SQL} WHERE o.restaurant_id = $1 ORDER BY o.created_at DESC`, [chefRestaurantId(res)]));

const chefBalance = async (res: AuthResponse, orders?: Awaited<ReturnType<typeof chefOrders>>) => {
  const list = orders ?? (await chefOrders(res));
  const earned = list.filter((o) => o.status === 'delivered').reduce((s, o) => s + Math.round(o.subtotal * 0.85), 0);
  const w = await one<{ sum: number }>('SELECT COALESCE(SUM(amount), 0) AS sum FROM withdrawals WHERE restaurant_id = $1', [
    chefRestaurantId(res),
  ]);
  const withdrawn = w?.sum ?? 0;
  return { earned, withdrawn, balance: earned - withdrawn };
};

app.get('/api/chef/dashboard', requireChef, async (req, res: AuthResponse) => {
  const orders = await chefOrders(res);
  const active = orders.filter((o) => o.status !== 'cancelled');
  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const from = d.getTime();
    const to = from + 24 * 60 * MIN;
    const revenue = active
      .filter((o) => Date.parse(o.createdAt) >= from && Date.parse(o.createdAt) < to)
      .reduce((s, o) => s + o.subtotal, 0);
    return { day: d.toISOString(), revenue };
  });
  const popular = await query<{ id: string; name: string; emoji: string; image: string | null; sold: number }>(
    `SELECT i.dish_id AS id, MAX(i.name) AS name, MAX(i.emoji) AS emoji, MAX(i.image) AS image, SUM(i.quantity) AS sold
     FROM order_items i
     JOIN orders o ON o.id = i.order_id
     WHERE o.restaurant_id = $1
       AND NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id = o.id AND e.status = 'cancelled')
     GROUP BY i.dish_id
     ORDER BY sold DESC
     LIMIT 6`,
    [chefRestaurantId(res)],
  );
  const restaurant = toRestaurant(
    (await one<RestaurantRow>(`${RESTAURANT_SQL} WHERE r.id = $1 GROUP BY r.id`, [chefRestaurantId(res)]))!,
  );
  const reviews = await one<{ n: number }>('SELECT COUNT(*) AS n FROM reviews WHERE restaurant_id = $1', [restaurant.id]);
  res.json({
    restaurant,
    running: orders.filter((o) => o.status === 'cooking').length,
    requests: orders.filter((o) => o.status === 'accepted').length,
    revenueTotal: days.reduce((s, d) => s + d.revenue, 0),
    days,
    rating: restaurant.rating,
    reviewsCount: reviews?.n ?? 0,
    popular,
    ...(await chefBalance(res, orders)),
  });
});

app.get('/api/chef/orders', requireChef, async (req, res: AuthResponse) => {
  const status = text(req.query.status);
  res.json((await chefOrders(res)).filter((o) => !status || o.status === status));
});

const CHEF_MOVES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  accepted: ['cooking', 'cancelled'],
  cooking: ['on_the_way', 'cancelled'],
};

app.post('/api/chef/orders/:id/status', requireChef, async (req, res: AuthResponse) => {
  const id = param(req, 'id');
  const row = isUuid(id)
    ? await one<OrderRow>(`${ORDER_SQL} WHERE o.id = $1 AND o.restaurant_id = $2`, [id, chefRestaurantId(res)])
    : undefined;
  if (!row) return fail(res, 404, 'Заказ не найден');
  const current = (await loadOrders([row]))[0].status;
  const next = text(body(req).status) as OrderStatus;
  if (!(CHEF_MOVES[current] ?? []).includes(next)) {
    return fail(res, 400, `Нельзя перевести заказ из «${STATUS_TITLES[current]}» в «${STATUS_TITLES[next] ?? next}»`);
  }
  await transaction(async (c) => {
    await c.query('UPDATE orders SET chef_controlled = true WHERE id = $1', [id]);
    await c.query('INSERT INTO order_events (order_id, status) VALUES ($1, $2)', [id, next]);
  });
  const updated = await one<OrderRow>(`${ORDER_SQL} WHERE o.id = $1`, [id]);
  res.json((await loadOrders([updated!]))[0]);
});

app.get('/api/chef/dishes', requireChef, async (req, res: AuthResponse) => {
  const rows = await query<DishRow & { sold: number }>(
    `${DISH_SQL.replace('FROM dishes d', `, COALESCE((SELECT SUM(i.quantity) FROM order_items i WHERE i.dish_id = d.id), 0) AS sold FROM dishes d`)}
     WHERE d.restaurant_id = $1 AND NOT d.hidden
     ORDER BY d.sort, d.created_at`,
    [chefRestaurantId(res)],
  );
  res.json(rows.map((d) => ({ ...toDish(d), sold: d.sold })));
});

app.post('/api/chef/dishes', requireChef, async (req, res: AuthResponse) => {
  const b = body(req);
  const name = text(b.name);
  const price = Math.round(Number(b.price));
  const category = await one<{ id: string; emoji: string }>('SELECT id, emoji FROM categories WHERE id = $1', [text(b.category)]);
  if (!name) return fail(res, 400, 'Введите название блюда');
  if (!(price > 0)) return fail(res, 400, 'Укажите цену');
  if (!category) return fail(res, 400, 'Выберите категорию');
  const image = text(b.image);
  if (image && !/^https?:\/\//.test(image)) {
    const error = imageError(image, 1024 * 1024);
    if (error) return fail(res, 400, error);
  }
  const ingredients = (Array.isArray(b.ingredients) ? (b.ingredients as Body[]) : [])
    .slice(0, 12)
    .map((i) => ({ emoji: text(i.emoji) || '•', name: text(i.name) }))
    .filter((i) => i.name);
  const id = `c${Date.now()}`;
  await query(
    `INSERT INTO dishes (id, restaurant_id, category_id, name, price, emoji, image, description, ingredients, custom, sort)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, 1000)`,
    [
      id,
      chefRestaurantId(res),
      category.id,
      name,
      price,
      text(b.emoji) || category.emoji,
      image || null,
      text(b.description),
      JSON.stringify(ingredients),
    ],
  );
  res.status(201).json(toDish((await findDish(id))!));
});

app.delete('/api/chef/dishes/:id', requireChef, async (req, res: AuthResponse) => {
  const dish = await findDish(param(req, 'id'));
  if (!dish || dish.restaurant_id !== chefRestaurantId(res)) return fail(res, 404, 'Блюдо не найдено');
  await query('UPDATE dishes SET hidden = true WHERE id = $1', [dish.id]);
  res.json({ ok: true });
});

app.get('/api/chef/reviews', requireChef, async (req, res: AuthResponse) => {
  const rows = await query<ReviewRow>('SELECT * FROM reviews WHERE restaurant_id = $1 ORDER BY created_at DESC', [chefRestaurantId(res)]);
  res.json(rows.map(toReview));
});

app.post('/api/chef/withdraw', requireChef, async (req, res: AuthResponse) => {
  const { balance } = await chefBalance(res);
  const amount = Math.round(Number(body(req).amount ?? balance));
  if (!(amount > 0) || amount > balance) return fail(res, 400, 'Недостаточно средств');
  await query('INSERT INTO withdrawals (id, restaurant_id, amount) VALUES ($1, $2, $3)', [
    crypto.randomUUID(),
    chefRestaurantId(res),
    amount,
  ]);
  res.json({ ok: true, amount, ...(await chefBalance(res)) });
});

app.get('/api/chef/withdrawals', requireChef, async (req, res: AuthResponse) => {
  res.json(
    await query('SELECT id, amount, at FROM withdrawals WHERE restaurant_id = $1 ORDER BY at DESC', [chefRestaurantId(res)]),
  );
});

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    if (hasWeb) return res.sendFile(WEB_INDEX);
    if (req.path === '/') return res.redirect('/api');
  }
  fail(res, 404, 'Не найдено');
});

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Ошибка сервера:', error.message);
  if (res.headersSent) return next(error);
  fail(res, 500, 'Ошибка сервера. Попробуйте ещё раз');
});

try {
  await migrate(hashPassword);
} catch (error) {
  const message = (error as Error).message;
  let target = 'DATABASE_URL в неверном формате, ожидается postgresql://пользователь:пароль@сервер/база';
  try {
    const url = new URL(DATABASE_URL);
    if (url.protocol.startsWith('postgres') && url.hostname) target = `${url.hostname}${url.pathname}`;
  } catch {}
  console.error(`Не удалось подключиться к PostgreSQL (${target}): ${message}`);
  console.error('Проверьте DATABASE_URL. Для локальной базы — команда из README (раздел «База данных»).');
  process.exit(1);
}

app.listen(PORT, '0.0.0.0', (error?: Error) => {
  if (error) {
    const busy = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
    console.error(
      busy
        ? `Порт ${PORT} уже занят. Возможно, сервер FoodGo уже запущен в другом терминале — проверьте http://localhost:${PORT}/api/health или закройте другой процесс.`
        : `Не удалось запустить сервер: ${error.message}`,
    );
    process.exit(1);
  }
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n?.address);
  console.log(`FoodGo API запущен: http://localhost:${PORT}`);
  console.log('База данных: PostgreSQL');
  console.log(hasWeb ? `Веб-версия приложения: http://localhost:${PORT}` : 'Статус API: /api');
  ips.forEach((ip) => console.log(`Для телефона в той же Wi-Fi сети: http://${ip}:${PORT}`));
  console.log('Вход для ресторанов: chef@<id ресторана>.kz / chef123, например chef@burger-lab.kz');
});
