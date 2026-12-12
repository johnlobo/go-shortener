import 'server-only';
import { headers } from 'next/headers';
import { parseRemoteUser } from './links';

/**
 * The user comes from the Remote-User header that Caddy copies from Authentik's
 * forward-auth answer (X-Authentik-Username).
 * This is only safe because the container is not published (reachable only through
 * the proxy) and the proxy overwrites any Remote-User sent by the client.
 * DEV_REMOTE_USER is a local-development fallback and is ignored in production.
 */
export async function currentUser(): Promise<string | null> {
  const fromHeader = parseRemoteUser((await headers()).get('remote-user'));
  if (fromHeader) return fromHeader;
  if (process.env.NODE_ENV !== 'production') return parseRemoteUser(process.env.DEV_REMOTE_USER);
  return null;
}

export async function requireUser(): Promise<string> {
  const user = await currentUser();
  if (!user) throw new Error('No autenticado');
  return user;
}
