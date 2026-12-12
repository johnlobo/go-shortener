import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, type Db } from './db';
import { createLink, deleteLink, getLink, linkStats, listLinks, resolveAndCount, updateLink } from './repo';

const now = new Date('2026-12-12T12:00:00Z');
let db: Db;

beforeEach(() => {
  db = openDb(':memory:');
});

const make = (over: Partial<Parameters<typeof createLink>[1]> = {}) =>
  createLink(db, { owner: 'david', url: 'https://example.com/', alias: null, expiresAt: null, ...over }, now);

describe('createLink', () => {
  it('creates a random code', () => {
    const r = make();
    expect(r.ok && r.value.code).toMatch(/^[a-z2-9]{7}$/);
  });
  it('uses the alias and rejects duplicates across users', () => {
    expect(make({ alias: 'docs' }).ok).toBe(true);
    expect(make({ alias: 'docs', owner: 'other' })).toMatchObject({ ok: false });
  });
  it('retries random collisions', () => {
    make({ alias: 'aaaaaaa' });
    const codes = ['aaaaaaa', 'aaaaaaa', 'bbbbbbb'];
    const r = createLink(db, { owner: 'david', url: 'https://x.org/', alias: null, expiresAt: null }, now, () => codes.shift()!);
    expect(r.ok && r.value.code).toBe('bbbbbbb');
  });
  it('gives up after repeated collisions', () => {
    make({ alias: 'aaaaaaa' });
    const r = createLink(db, { owner: 'david', url: 'https://x.org/', alias: null, expiresAt: null }, now, () => 'aaaaaaa');
    expect(r.ok).toBe(false);
  });
});

describe('ownership', () => {
  it('lists, reads, updates and deletes only own links', () => {
    const mine = make({ alias: 'mine' });
    make({ alias: 'theirs', owner: 'eve' });
    if (!mine.ok) throw new Error();
    const id = mine.value.id;
    expect(listLinks(db, 'david').map((l) => l.code)).toEqual(['mine']);
    expect(getLink(db, 'eve', id)).toBeUndefined();
    expect(updateLink(db, 'eve', id, { url: 'https://evil.org/', code: 'mine', expiresAt: null }, now).ok).toBe(false);
    expect(deleteLink(db, 'eve', id)).toBe(false);
    expect(deleteLink(db, 'david', id)).toBe(true);
    expect(listLinks(db, 'david')).toEqual([]);
  });
  it('update rejects a code used by another link', () => {
    make({ alias: 'taken' });
    const r = make({ alias: 'mine' });
    if (!r.ok) throw new Error();
    expect(updateLink(db, 'david', r.value.id, { url: r.value.url, code: 'taken', expiresAt: null }, now).ok).toBe(false);
    const ok = updateLink(db, 'david', r.value.id, { url: 'https://new.org/', code: 'mine', expiresAt: null }, now);
    expect(ok.ok && ok.value.url).toBe('https://new.org/');
  });
});

describe('resolveAndCount', () => {
  it('redirects, counts and is case-insensitive', () => {
    make({ alias: 'docs' });
    expect(resolveAndCount(db, 'DOCS', 't.co', now)).toEqual({ status: 'ok', url: 'https://example.com/' });
    resolveAndCount(db, 'docs', null, now);
    const [link] = listLinks(db, 'david');
    expect(link.clicks).toBe(2);
    expect(link.last_clicked_at).toBe(now.toISOString());
  });
  it('reports missing and expired without counting', () => {
    make({ alias: 'old', expiresAt: '2026-12-12T11:00:00.000Z' });
    expect(resolveAndCount(db, 'nope', null, now)).toEqual({ status: 'missing' });
    expect(resolveAndCount(db, 'old', null, now)).toEqual({ status: 'expired' });
    expect(listLinks(db, 'david')[0].clicks).toBe(0);
  });
  it('deleting a link removes its clicks', () => {
    const r = make({ alias: 'docs' });
    if (!r.ok) throw new Error();
    resolveAndCount(db, 'docs', null, now);
    deleteLink(db, 'david', r.value.id);
    expect((db.prepare('SELECT COUNT(*) AS n FROM clicks').get() as { n: number }).n).toBe(0);
  });
});

describe('linkStats', () => {
  it('fills 30 days and ranks referrers', () => {
    const r = make({ alias: 'docs' });
    if (!r.ok) throw new Error();
    resolveAndCount(db, 'docs', 't.co', new Date('2026-12-10T08:00:00Z'));
    resolveAndCount(db, 'docs', 't.co', now);
    resolveAndCount(db, 'docs', null, now);
    resolveAndCount(db, 'docs', null, new Date('2026-10-01T00:00:00Z'));
    const s = linkStats(db, r.value.id, now);
    expect(s.daily).toHaveLength(30);
    expect(s.daily.at(-1)).toEqual({ day: '2026-12-12', clicks: 2 });
    expect(s.daily.find((d) => d.day === '2026-12-10')?.clicks).toBe(1);
    expect(s.daily.reduce((a, d) => a + d.clicks, 0)).toBe(3);
    expect(s.referrers).toEqual([{ host: '(directo)', clicks: 2 }, { host: 't.co', clicks: 2 }]);
  });
});
