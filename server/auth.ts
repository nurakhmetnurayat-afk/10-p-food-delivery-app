import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { one, query } from './db.ts';
import type { AuthLocals, PublicUser, UserRow } from './types.ts';

export type AuthResponse = Response<unknown, AuthLocals>;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  await query('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, userId]);
  return token;
}

export function publicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    bio: user.bio,
    role: user.role,
    ...(user.restaurant_id ? { restaurantId: user.restaurant_id } : {}),
    avatar: user.avatar ?? null,
    createdAt: user.created_at,
  };
}

export async function requireAuth(req: Request, res: AuthResponse, next: NextFunction): Promise<void> {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const user = token
    ? await one<UserRow>('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1', [token])
    : undefined;
  if (!user) {
    res.status(401).json({ error: 'Войдите в аккаунт' });
    return;
  }
  res.locals.user = user;
  res.locals.token = token;
  next();
}

export async function requireChef(req: Request, res: AuthResponse, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    if (res.locals.user.role !== 'chef') {
      res.status(403).json({ error: 'Только для ресторанов' });
      return;
    }
    next();
  });
}
