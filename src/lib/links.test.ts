import { describe, expect, it } from 'vitest';
import {
  CODE_ALPHABET, generateCode, isExpired, parseExpiry, parseRemoteUser, referrerHost,
  validateAlias, validateUrl,
} from './links';

const now = new Date('2026-12-12T12:00:00Z');

describe('generateCode', () => {
  it('uses the alphabet and requested length', () => {
    const code = generateCode(7);
    expect(code).toHaveLength(7);
    for (const ch of code) expect(CODE_ALPHABET).toContain(ch);
  });
  it('is driven by the random source', () => {
    expect(generateCode(3, () => 0)).toBe('aaa');
  });
});

describe('validateAlias', () => {
  it('normalizes case and whitespace', () => {
    expect(validateAlias('  Mi-Enlace ')).toEqual({ ok: true, value: 'mi-enlace' });
  });
  it.each(['ab', 'a'.repeat(51), '-abc', 'abc-', 'a b', 'a/b', 'añb', 'abc.d'])('rejects %j', (alias) => {
    expect(validateAlias(alias).ok).toBe(false);
  });
  it('rejects reserved codes', () => {
    expect(validateAlias('Admin')).toMatchObject({ ok: false });
    expect(validateAlias('api').ok).toBe(false);
  });
  it('accepts boundaries', () => {
    expect(validateAlias('abc').ok).toBe(true);
    expect(validateAlias('a'.repeat(50)).ok).toBe(true);
  });
});

describe('validateUrl', () => {
  it('accepts http and https', () => {
    expect(validateUrl(' https://example.com/a?b=1 ')).toEqual({ ok: true, value: 'https://example.com/a?b=1' });
    expect(validateUrl('http://example.com').ok).toBe(true);
  });
  it.each(['', 'example.com', 'javascript:alert(1)', 'ftp://x.org', 'data:text/html,hi'])('rejects %j', (url) => {
    expect(validateUrl(url).ok).toBe(false);
  });
  it('rejects very long URLs', () => {
    expect(validateUrl('https://x.org/' + 'a'.repeat(2100)).ok).toBe(false);
  });
  it('rejects links to its own host (loops)', () => {
    expect(validateUrl('https://GO.example.com/abc', 'go.example.com').ok).toBe(false);
    expect(validateUrl('https://other.example.com/abc', 'go.example.com').ok).toBe(true);
  });
});

describe('expiry', () => {
  it('empty means no expiry', () => {
    expect(parseExpiry('', now)).toEqual({ ok: true, value: null });
    expect(parseExpiry(null, now)).toEqual({ ok: true, value: null });
  });
  it('normalizes to ISO and requires the future', () => {
    expect(parseExpiry('2026-12-13T00:00:00+01:00', now)).toEqual({ ok: true, value: '2026-12-12T23:00:00.000Z' });
    expect(parseExpiry('2026-12-12T11:00:00Z', now).ok).toBe(false);
    expect(parseExpiry('2026-12-12T11:00:00Z', now, false).ok).toBe(true);
    expect(parseExpiry('nope', now).ok).toBe(false);
  });
  it('isExpired is inclusive of the instant', () => {
    expect(isExpired(null, now)).toBe(false);
    expect(isExpired('2026-12-12T12:00:00.000Z', now)).toBe(true);
    expect(isExpired('2026-12-12T12:00:01.000Z', now)).toBe(false);
  });
});

describe('parseRemoteUser', () => {
  it('accepts typical usernames', () => {
    expect(parseRemoteUser(' david ')).toBe('david');
    expect(parseRemoteUser('d.rodri@x.es')).toBe('d.rodri@x.es');
    expect(parseRemoteUser('ana+go@x.es')).toBe('ana+go@x.es');
  });
  it.each([null, undefined, '', 'a b', 'x'.repeat(101), 'eve\nadmin', 'a,b'])('rejects %j', (h) => {
    expect(parseRemoteUser(h)).toBeNull();
  });
});

describe('referrerHost', () => {
  it('keeps only the host', () => {
    expect(referrerHost('https://t.co/abc?x=1')).toBe('t.co');
    expect(referrerHost('garbage')).toBeNull();
    expect(referrerHost(null)).toBeNull();
  });
});
