# FoodGo — доставка еды

Мобильное приложение на **React Native** (Expo), собственный API-сервер на Node.js + Express и база данных **PostgreSQL**.

**Приложение онлайн:** https://foodgo-r0k7.onrender.com · статус API: https://foodgo-r0k7.onrender.com/api

## Архитектура

```
┌──────────────────────┐  HTTP / JSON  ┌──────────────────────┐      SQL      ┌──────────────────────┐
│ Фронтенд             │ ────────────▶ │ Бэкенд               │ ────────────▶ │ База данных          │
│ React Native (Expo)  │ ◀──────────── │ Node.js + Express    │ ◀──────────── │ PostgreSQL           │
│ мобильное + web      │               │ REST API, 45 запросов │               │ 16 таблиц            │
│ src/                 │               │ server/              │               │ server/db.ts         │
└──────────────────────┘               └──────────────────────┘               └──────────────────────┘
```

PostgreSQL — реляционная (SQL) база: данные хранятся в таблицах, связанных внешними ключами.

## Интерфейс

- Нижнее меню клиента: **Главная · Поиск · Заказы · Профиль**, над ним — плашка корзины с суммой.
- Кабинет ресторана: **Сводка · Заказы · Меню · Профиль**.
- Светлая и **тёмная тема**: по настройке телефона или вручную в Профиле → Оформление (выбор запоминается).
- Линейные иконки (`lucide-react-native`) вместо эмодзи, настоящие фото блюд и категорий.
- **Аватар** в профиле и фото нового блюда у ресторана: фото уменьшается на телефоне и хранится в PostgreSQL.

## Технологии

| Часть | Технология |
|---|---|
| Мобильное приложение | **React Native 0.88** + **Expo SDK 58** |
| Язык | **TypeScript** — файлы `.tsx` (React Native компоненты с JSX) и `.ts` |
| Навигация | Expo Router (`src/app/`, файл = экран), нижние вкладки |
| Иконки | `lucide-react-native` + `react-native-svg` |
| Фото | `expo-image-picker`, `expo-image-manipulator` |
| API-сервер | Node.js + Express 5 на TypeScript (`server/`) |
| База данных | **PostgreSQL** (библиотека `pg`), схема в `server/db.ts` |
| Проверки | ESLint (`eslint-config-expo`), TypeScript |

`.tsx` — это обычный React Native код на TypeScript, а не отдельный язык. Компоненты импортируются из `react-native`:

```tsx
import { View, Text, Pressable, FlatList } from 'react-native';
```

GitHub показывает в языках «TypeScript», потому что React Native — это фреймворк, а код в нём пишут на JavaScript (`.jsx`) или TypeScript (`.tsx`). Шаблон проекта изначально создан на TypeScript (Expo blank-typescript).

## База данных

Нужен установленный PostgreSQL (https://www.postgresql.org/download/). Один раз создайте пользователя и базу — команда спросит пароль пользователя `postgres`, заданный при установке:

```bash
psql -U postgres -h localhost -c "CREATE ROLE foodgo LOGIN PASSWORD 'foodgo'" -c "CREATE DATABASE foodgo OWNER foodgo"
```

На Windows (PowerShell) вместо `psql` укажите полный путь: `& "C:\Program Files\PostgreSQL\17\bin\psql.exe"`.

Таблицы и начальные данные (рестораны, меню, промокоды, аккаунты ресторанов) сервер создаёт сам при первом запуске. Подключение по умолчанию: `postgres://foodgo:foodgo@localhost:5432/foodgo`. Другой адрес — скопируйте `server/.env.example` в `server/.env` и поменяйте `DATABASE_URL`.

| Таблица | Что хранит |
|---|---|
| `users` | клиенты и рестораны, хэш пароля, аватар |
| `sessions` | токены входа |
| `reset_codes` | коды восстановления пароля |
| `categories`, `restaurants`, `dishes`, `promos` | меню |
| `orders`, `order_items`, `order_events` | заказы, их состав и история статусов |
| `addresses`, `cards`, `favorites` | данные клиента |
| `messages`, `reviews` | чат с курьером, отзывы |
| `withdrawals` | выводы денег ресторанов |

Статус сервера и список таблиц: `http://localhost:4100/api`. Посмотреть данные можно в pgAdmin: Servers → PostgreSQL → Databases → foodgo → Schemas → public → Tables.

## Запуск

```bash
npm install
npm run server:install
```

В первом терминале — сервер (порт 4100):

```bash
npm run server
```

Во втором — приложение:

```bash
npx expo start
```

- Телефон: приложение **Expo Go**, отсканировать QR-код. Телефон и компьютер — в одной Wi-Fi сети.
- Браузер: нажать `w` в терминале Expo.

Приложение само находит сервер по IP компьютера. Если Windows спросит про доступ Node.js к сети — разрешить для частных сетей, иначе телефон не достучится до сервера. Адрес можно задать вручную в `.env`: `EXPO_PUBLIC_API_URL=http://192.168.1.10:4100/api`.

## Тестовые данные

| Что | Значение |
|---|---|
| Кабинет ресторана | `chef@burger-lab.kz`, `chef@roma-pizza.kz`, `chef@tokyo-roll.kz`, `chef@dastarkhan.kz`, `chef@sweet-day.kz` — пароль `chef123` |
| Промокоды | `FOODGO25` (−25%), `WELCOME10` (−10%) |
| Тестовая карта | `4242 4242 4242 4242`, любой будущий срок, любой CVC |

Клиентский аккаунт создаётся через регистрацию. Оплата демонстрационная: сервер проверяет номер карты по алгоритму Луна и хранит только последние 4 цифры. Код восстановления пароля показывается на экране и в консоли сервера, почтовый сервис не подключён.

Очистить базу (клиенты, заказы, отзывы): `npm run server:reset`.

## Проверки

```bash
npm run lint
npm run typecheck
```

## Структура

```
src/app/          экраны (Expo Router: файл = экран)
  (auth)/         вход, регистрация, восстановление пароля
  (tabs)/         нижнее меню клиента: home, search, orders, profile
  chef/(tabs)/    нижнее меню ресторана: сводка, заказы, меню, профиль
src/components/   общие компоненты
src/constants/    светлая и тёмная палитры, контексты темы, авторизации и корзины
src/api/          клиент API и типы
src/hooks/        useApi, useAddToCart
src/utils/        диалоги, адреса, хранилище, выбор фото
server/           API: index.ts — маршруты, db.ts — подключение к PostgreSQL и таблицы, seed.ts — начальные данные
```

## Как идёт заказ

1. Клиент оформляет заказ — статус «Заказ принят».
2. Ресторан в кабинете нажимает «Принять» → «Готовится», затем «Готово» → «Курьер в пути».
3. Через 3 минуты в пути заказ становится «Доставлен», клиент может его оценить.

Если ресторан не реагирует, статусы меняются сами: через 1 минуту «Готовится», ещё через 2 — «Курьер в пути».

## API

| Метод | Путь | |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout`, `/forgot`, `/verify`, `/reset` | авторизация |
| GET, PATCH | `/api/auth/me` | профиль |
| PUT, DELETE | `/api/auth/avatar` | аватар |
| GET | `/api/categories`, `/api/restaurants`, `/api/restaurants/:id`, `/api/dishes`, `/api/dishes/:id` | меню |
| GET | `/api/promos/:code`, `/api/faq` | |
| GET, POST, DELETE | `/api/favorites`, `/api/addresses`, `/api/cards` | данные клиента |
| GET, POST | `/api/orders`, `/api/orders/:id`, `/cancel`, `/review`, `/messages` | заказы и чат с курьером |
| GET | `/api/notifications` | |
| GET, POST, DELETE | `/api/chef/dashboard`, `/orders`, `/orders/:id/status`, `/dishes`, `/reviews`, `/withdraw`, `/withdrawals` | кабинет ресторана |

## Публикация в интернете (Render + Neon)

Сервер раздаёт и API (`/api`), и веб-версию приложения (`/`), поэтому в облаке нужен один сервис.

1. **Neon** (https://neon.tech) — бесплатный PostgreSQL. Создайте проект и скопируйте строку подключения (`postgresql://...?sslmode=require`).
2. **Render** (https://render.com) → New → Web Service → Public Git Repository → ссылка на этот репозиторий. Настройки уже описаны в `render.yaml`:
   - Build Command: `npm ci && npm run build:web && npm --prefix server ci`
   - Start Command: `npm run start:prod`
   - Environment: `NODE_VERSION=24`, `DATABASE_URL=<строка из Neon>`
3. После сборки приложение откроется по адресу вида `https://foodgo-xxxx.onrender.com`, статус API — по `/api`.

Бесплатный сервис Render засыпает после 15 минут без запросов, первое открытие после этого занимает до минуты.

## Установка на iPhone

Откройте адрес приложения в **Safari** → кнопка «Поделиться» → **«На экран "Домой"»**. Появится иконка FoodGo, приложение открывается на весь экран без адресной строки. После обновления приложения старую иконку лучше удалить и добавить заново. На Android: Chrome → меню ⋮ → «Добавить на главный экран».
