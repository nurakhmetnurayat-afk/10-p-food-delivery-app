import crypto from 'node:crypto';
import pg from 'pg';
import type { PoolClient, QueryResultRow } from 'pg';
import { categories, dishes, promos, restaurants } from './seed.ts';

pg.types.setTypeParser(pg.types.builtins.NUMERIC, (v) => Number(v));
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => Number(v));
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (v) => new Date(v).toISOString());

export const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://foodgo:foodgo@localhost:5432/foodgo';

export const pool = new pg.Pool({ connectionString: DATABASE_URL });

type Runner = { query: PoolClient['query'] };

export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = [], runner: Runner = pool): Promise<T[]> {
  const result = await runner.query<T>(sql, params);
  return result.rows;
}

export async function one<T extends QueryResultRow>(sql: string, params: unknown[] = [], runner: Runner = pool): Promise<T | undefined> {
  return (await query<T>(sql, params, runner))[0];
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  emoji text NOT NULL,
  sort integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS restaurants (
  id text PRIMARY KEY,
  name text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  rating numeric(2, 1) NOT NULL,
  delivery_time text NOT NULL,
  delivery_fee integer NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  image text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dishes (
  id text PRIMARY KEY,
  restaurant_id text NOT NULL REFERENCES restaurants(id),
  category_id text NOT NULL REFERENCES categories(id),
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  emoji text NOT NULL,
  image text,
  description text NOT NULL DEFAULT '',
  ingredients jsonb NOT NULL DEFAULT '[]',
  sizes jsonb NOT NULL DEFAULT '[]',
  popular boolean NOT NULL DEFAULT false,
  custom boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS promos (
  code text PRIMARY KEY,
  percent integer NOT NULL CHECK (percent BETWEEN 1 AND 100),
  title text NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'chef')),
  restaurant_id text REFERENCES restaurants(id),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar text;

CREATE TABLE IF NOT EXISTS sessions (
  token text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reset_codes (
  email text PRIMARY KEY,
  code text NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dish_id text NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, dish_id)
);

CREATE TABLE IF NOT EXISTS addresses (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (label IN ('home', 'work', 'other')),
  street text NOT NULL,
  apartment text NOT NULL DEFAULT '',
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  holder text NOT NULL,
  brand text NOT NULL,
  last4 char(4) NOT NULL,
  exp text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY,
  number integer GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id text NOT NULL REFERENCES restaurants(id),
  address text NOT NULL,
  comment text NOT NULL DEFAULT '',
  payment text NOT NULL CHECK (payment IN ('card', 'cash')),
  card_last4 char(4),
  promo_code text REFERENCES promos(code),
  subtotal integer NOT NULL,
  delivery_fee integer NOT NULL,
  discount integer NOT NULL DEFAULT 0,
  total integer NOT NULL,
  courier jsonb NOT NULL,
  chef_controlled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  dish_id text NOT NULL REFERENCES dishes(id),
  name text NOT NULL,
  emoji text NOT NULL,
  image text,
  size text,
  price integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS order_events (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('accepted', 'cooking', 'on_the_way', 'delivered', 'cancelled')),
  at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('me', 'courier')),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  restaurant_id text NOT NULL REFERENCES restaurants(id),
  user_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text NOT NULL,
  text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id uuid PRIMARY KEY,
  restaurant_id text NOT NULL REFERENCES restaurants(id),
  amount integer NOT NULL CHECK (amount > 0),
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dishes_restaurant_idx ON dishes (restaurant_id);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id);
CREATE INDEX IF NOT EXISTS orders_restaurant_idx ON orders (restaurant_id);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);
CREATE INDEX IF NOT EXISTS order_events_order_idx ON order_events (order_id);
`;

export async function migrate(hashPassword: (password: string) => string): Promise<void> {
  await transaction(async (c) => {
    await c.query(SCHEMA);

    for (const [i, cat] of categories.entries()) {
      await c.query(
        `INSERT INTO categories (id, name, emoji, sort) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, emoji = EXCLUDED.emoji, sort = EXCLUDED.sort`,
        [cat.id, cat.name, cat.emoji, i],
      );
    }

    for (const [i, r] of restaurants.entries()) {
      await c.query(
        `INSERT INTO restaurants (id, name, tags, rating, delivery_time, delivery_fee, image, description, sort)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, tags = EXCLUDED.tags, rating = EXCLUDED.rating,
           delivery_time = EXCLUDED.delivery_time, delivery_fee = EXCLUDED.delivery_fee, image = EXCLUDED.image,
           description = EXCLUDED.description, sort = EXCLUDED.sort`,
        [r.id, r.name, r.tags, r.rating, r.deliveryTime, r.deliveryFee, r.image, r.description ?? '', i],
      );
    }

    for (const [i, d] of dishes.entries()) {
      await c.query(
        `INSERT INTO dishes (id, restaurant_id, category_id, name, price, emoji, image, description, ingredients, sizes, popular, sort)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET restaurant_id = EXCLUDED.restaurant_id, category_id = EXCLUDED.category_id,
           name = EXCLUDED.name, price = EXCLUDED.price, emoji = EXCLUDED.emoji, image = EXCLUDED.image,
           description = EXCLUDED.description, ingredients = EXCLUDED.ingredients, sizes = EXCLUDED.sizes,
           popular = EXCLUDED.popular, sort = EXCLUDED.sort`,
        [
          d.id,
          d.restaurantId,
          d.category,
          d.name,
          d.price,
          d.emoji,
          d.image,
          d.description,
          JSON.stringify(d.ingredients ?? []),
          JSON.stringify(d.sizes ?? []),
          d.popular ?? false,
          i,
        ],
      );
    }

    for (const p of promos) {
      await c.query(
        `INSERT INTO promos (code, percent, title) VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET percent = EXCLUDED.percent, title = EXCLUDED.title`,
        [p.code, p.percent, p.title],
      );
    }

    for (const r of restaurants) {
      await c.query(
        `INSERT INTO users (id, name, email, role, restaurant_id, password_hash)
         VALUES ($1, $2, $3, 'chef', $4, $5)
         ON CONFLICT (email) DO NOTHING`,
        [crypto.randomUUID(), `Шеф ${r.name}`, `chef@${r.id}.kz`, r.id, hashPassword('chef123')],
      );
    }
  });
}

export async function resetData(): Promise<void> {
  await pool.query(`
    TRUNCATE sessions, reset_codes, favorites, addresses, cards, messages, reviews,
      order_events, order_items, orders, withdrawals RESTART IDENTITY CASCADE;
    DELETE FROM users WHERE role = 'customer';
    DELETE FROM dishes WHERE custom;
    UPDATE dishes SET hidden = false;
  `);
}
