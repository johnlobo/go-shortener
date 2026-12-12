import type { Db } from './db';
import { generateCode, isExpired, normalizeCode, type Result } from './links';

export type Link = {
  id: number;
  code: string;
  url: string;
  owner: string;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  clicks: number;
  last_clicked_at: string | null;
};

export type LinkStats = {
  daily: { day: string; clicks: number }[];
  referrers: { host: string; clicks: number }[];
};

type Row = Record<string, unknown>;
const asLink = (row: Row | undefined) => row as unknown as Link | undefined;

function codeTaken(db: Db, code: string, exceptId?: number): boolean {
  const row = db.prepare('SELECT id FROM links WHERE code = ?').get(code) as Row | undefined;
  return row !== undefined && row.id !== exceptId;
}

export function createLink(
  db: Db,
  input: { owner: string; url: string; alias: string | null; expiresAt: string | null },
  now: Date,
  makeCode: () => string = () => generateCode(),
): Result<Link> {
  let code = input.alias;
  if (code) {
    if (codeTaken(db, code)) return { ok: false, error: `El alias "${code}" ya está en uso.` };
  } else {
    for (let attempt = 0; attempt < 10 && !code; attempt++) {
      const candidate = makeCode();
      if (!codeTaken(db, candidate)) code = candidate;
    }
    if (!code) return { ok: false, error: 'No se pudo generar un código libre. Inténtalo de nuevo.' };
  }
  const ts = now.toISOString();
  const row = db
    .prepare(
      `INSERT INTO links (code, url, owner, created_at, updated_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING *`,
    )
    .get(code, input.url, input.owner, ts, ts, input.expiresAt) as Row;
  return { ok: true, value: asLink(row)! };
}

export function listLinks(db: Db, owner: string): Link[] {
  return db
    .prepare('SELECT * FROM links WHERE owner = ? ORDER BY created_at DESC, id DESC')
    .all(owner) as unknown as Link[];
}

export function getLink(db: Db, owner: string, id: number): Link | undefined {
  return asLink(db.prepare('SELECT * FROM links WHERE id = ? AND owner = ?').get(id, owner) as Row | undefined);
}

export function updateLink(
  db: Db,
  owner: string,
  id: number,
  input: { url: string; code: string; expiresAt: string | null },
  now: Date,
): Result<Link> {
  if (!getLink(db, owner, id)) return { ok: false, error: 'Enlace no encontrado.' };
  if (codeTaken(db, input.code, id)) return { ok: false, error: `El alias "${input.code}" ya está en uso.` };
  const row = db
    .prepare(
      `UPDATE links SET url = ?, code = ?, expires_at = ?, updated_at = ?
       WHERE id = ? AND owner = ? RETURNING *`,
    )
    .get(input.url, input.code, input.expiresAt, now.toISOString(), id, owner) as Row;
  return { ok: true, value: asLink(row)! };
}

export function deleteLink(db: Db, owner: string, id: number): boolean {
  return Number(db.prepare('DELETE FROM links WHERE id = ? AND owner = ?').run(id, owner).changes) > 0;
}

export type Resolution =
  | { status: 'ok'; url: string }
  | { status: 'expired' }
  | { status: 'missing' };

/** Looks up a code and, if it is live, counts the click. */
export function resolveAndCount(db: Db, rawCode: string, referrerHost: string | null, now: Date): Resolution {
  const link = asLink(db.prepare('SELECT * FROM links WHERE code = ?').get(normalizeCode(rawCode)) as Row | undefined);
  if (!link) return { status: 'missing' };
  if (isExpired(link.expires_at, now)) return { status: 'expired' };
  const ts = now.toISOString();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE links SET clicks = clicks + 1, last_clicked_at = ? WHERE id = ?').run(ts, link.id);
    db.prepare('INSERT INTO clicks (link_id, at, referrer_host) VALUES (?, ?, ?)').run(link.id, ts, referrerHost);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return { status: 'ok', url: link.url };
}

export function linkStats(db: Db, linkId: number, now: Date, days = 30): LinkStats {
  const since = new Date(now.getTime() - (days - 1) * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const rows = db
    .prepare(
      `SELECT substr(at, 1, 10) AS day, COUNT(*) AS clicks FROM clicks
       WHERE link_id = ? AND at >= ? GROUP BY day`,
    )
    .all(linkId, since.toISOString()) as { day: string; clicks: number }[];
  const byDay = new Map(rows.map((r) => [r.day, Number(r.clicks)]));
  const daily = Array.from({ length: days }, (_, i) => {
    const day = new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { day, clicks: byDay.get(day) ?? 0 };
  });
  const referrers = (
    db
      .prepare(
        `SELECT COALESCE(referrer_host, '(directo)') AS host, COUNT(*) AS clicks FROM clicks
         WHERE link_id = ? GROUP BY host ORDER BY clicks DESC, host LIMIT 5`,
      )
      .all(linkId) as { host: string; clicks: number }[]
  ).map((r) => ({ host: r.host, clicks: Number(r.clicks) }));
  return { daily, referrers };
}
