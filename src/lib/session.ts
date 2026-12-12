// Signed, expiring cookie values (HMAC-SHA256). Pure Node crypto, unit tested.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'go_session';
export const LOGIN_COOKIE = 'go_login';
export const SESSION_TTL_SECONDS = 7 * 24 * 3600;
export const LOGIN_TTL_SECONDS = 10 * 60;

export type Session = { sub: string; idToken: string };
export type LoginState = { state: string; nonce: string; verifier: string; next: string };

const b64 = (buf: Buffer | string) => Buffer.from(buf).toString('base64url');
const mac = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest();

export function sign<T extends object>(payload: T, secret: string, ttlSeconds: number, now: Date): string {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(now.getTime() / 1000) + ttlSeconds }));
  return `${body}.${b64(mac(body, secret))}`;
}

export function verify<T extends object>(token: string | undefined, secret: string, now: Date): T | null {
  if (!token) return null;
  const [body, sig, extra] = token.split('.');
  if (!body || !sig || extra !== undefined) return null;
  const expected = mac(body, secret);
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const { exp, ...payload } = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof exp !== 'number' || exp <= Math.floor(now.getTime() / 1000)) return null;
    return payload as T;
  } catch {
    return null;
  }
}

/** Only same-app admin paths are allowed as post-login targets (no open redirects). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/admin') || next.startsWith('//') || next.includes('\\')) return '/admin';
  try {
    const url = new URL(next, 'http://x');
    return url.host === 'x' && url.pathname.startsWith('/admin') ? url.pathname + url.search : '/admin';
  } catch {
    return '/admin';
  }
}
