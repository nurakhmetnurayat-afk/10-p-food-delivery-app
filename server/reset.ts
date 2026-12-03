import { pool, resetData } from './db.ts';

await resetData();
await pool.end();
console.log('База очищена: клиенты, заказы, отзывы и добавленные блюда удалены');
