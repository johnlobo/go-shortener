import { describe, expect, it } from 'vitest';
import { safeNext, sign, verify } from './session';

const now = new Date('2026-12-12T12:00:00Z');
const later = (s: number) => new Date(now.getTime() + s * 1000);
const secret = 'x'.repeat(32);

describe('sign/verify', () => {
  it('round-trips the payload', () => {
    const t = sign({ sub: 'akadmin', idToken: 'abc' }, secret, 60, now);
    expect(verify(t, secret, now)).toEqual({ sub: 'akadmin', idToken: 'abc' });
  });
  it('expires', () => {
    const t = sign({ sub: 'a' }, secret, 60, now);
    expect(verify(t, secret, later(59))).not.toBeNull();
    expect(verify(t, secret, later(60))).toBeNull();
  });
  it('rejects tampering, other secrets and garbage', () => {
    const t = sign({ sub: 'a' }, secret, 60, now);
    const [body, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'eve', exp: 9e9 })).toString('base64url');
    expect(verify(`${forged}.${sig}`, secret, now)).toBeNull();
    expect(verify(t, 'y'.repeat(32), now)).toBeNull();
    expect(verify(`${body}.${sig}.x`, secret, now)).toBeNull();
    expect(verify('nope', secret, now)).toBeNull();
    expect(verify(undefined, secret, now)).toBeNull();
  });
});

describe('safeNext', () => {
  it.each([
    ['/admin/new?url=https%3A%2F%2Fx.org', '/admin/new?url=https%3A%2F%2Fx.org'],
    ['/admin', '/admin'],
    [null, '/admin'],
    ['https://evil.org/admin', '/admin'],
    ['//evil.org/admin', '/admin'],
    ['/\\evil.org', '/admin'],
    ['/abc', '/admin'],
    ['/admin/../abc', '/admin'],
  ])('%j -> %j', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});
