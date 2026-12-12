// Pure link logic: no I/O, so it is fully unit tested.

export const CODE_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'; // no l, o, 0, 1
export const RANDOM_CODE_LENGTH = 7;
export const MAX_URL_LENGTH = 2048;

// Codes that would shadow app routes or common files.
export const RESERVED_CODES = new Set([
  'admin', 'api', '_next', 'static', 'public', 'favicon.ico', 'robots.txt',
  'healthz', 'login', 'logout', 'new', 'auth',
]);

const ALIAS_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$/;

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function generateCode(
  length = RANDOM_CODE_LENGTH,
  randomInt: (max: number) => number = cryptoRandomInt,
): string {
  let code = '';
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

function cryptoRandomInt(max: number): number {
  // Rejection sampling to avoid modulo bias.
  const limit = Math.floor(256 / max) * max;
  const buf = new Uint8Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

export function normalizeCode(code: string): string {
  return code.trim().toLowerCase();
}

export function validateAlias(input: string): Result<string> {
  const alias = normalizeCode(input);
  if (!ALIAS_PATTERN.test(alias)) {
    return { ok: false, error: 'El alias debe tener 3-50 caracteres: letras, números y guiones (no al principio ni al final).' };
  }
  if (RESERVED_CODES.has(alias)) return { ok: false, error: `"${alias}" está reservado.` };
  return { ok: true, value: alias };
}

export function validateUrl(input: string, ownHost?: string): Result<string> {
  const raw = input.trim();
  if (!raw) return { ok: false, error: 'La URL es obligatoria.' };
  if (raw.length > MAX_URL_LENGTH) return { ok: false, error: `La URL supera ${MAX_URL_LENGTH} caracteres.` };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: 'La URL no es válida.' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: 'Solo se admiten URLs http y https.' };
  }
  if (ownHost && url.host.toLowerCase() === ownHost.toLowerCase()) {
    return { ok: false, error: 'No se pueden acortar enlaces del propio acortador.' };
  }
  return { ok: true, value: url.toString() };
}

/** Accepts an ISO timestamp or empty (no expiry). New expiries must be in the future. */
export function parseExpiry(input: string | null | undefined, now: Date, requireFuture = true): Result<string | null> {
  const raw = (input ?? '').trim();
  if (!raw) return { ok: true, value: null };
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return { ok: false, error: 'La fecha de caducidad no es válida.' };
  if (requireFuture && date.getTime() <= now.getTime()) {
    return { ok: false, error: 'La fecha de caducidad debe ser futura.' };
  }
  return { ok: true, value: date.toISOString() };
}

export function isExpired(expiresAt: string | null, now: Date): boolean {
  return expiresAt !== null && new Date(expiresAt).getTime() <= now.getTime();
}

// Identity-provider usernames (Authentik allows letters, digits and @.+-_).
// Keep it strict so a malformed header never becomes an owner.
const USER_PATTERN = /^[A-Za-z0-9._@+-]{1,100}$/;

export function parseRemoteUser(header: string | null | undefined): string | null {
  const user = (header ?? '').trim();
  return USER_PATTERN.test(user) ? user : null;
}

export function referrerHost(referer: string | null | undefined): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).host || null;
  } catch {
    return null;
  }
}
