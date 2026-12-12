import 'server-only';
import { cookies } from 'next/headers';
import { parseUsername } from './links';
import { oidcEnabled, sessionSecret } from './oidc';
import { SESSION_COOKIE, verify, type Session } from './session';

/**
 * The user comes from Go's own signed session cookie, set after the OIDC login
 * with Authentik (/auth/login -> Authentik -> /auth/callback).
 * Without OIDC configuration (local development only) DEV_USER is used instead.
 */
export async function currentSession(): Promise<Session | null> {
  if (!oidcEnabled()) {
    if (process.env.NODE_ENV === 'production') return null;
    const dev = parseUsername(process.env.DEV_USER);
    return dev ? { sub: dev, idToken: '' } : null;
  }
  const session = verify<Session>((await cookies()).get(SESSION_COOKIE)?.value, sessionSecret(), new Date());
  return session && parseUsername(session.sub) ? session : null;
}

export async function currentUser(): Promise<string | null> {
  return (await currentSession())?.sub ?? null;
}

export async function requireUser(): Promise<string> {
  const user = await currentUser();
  if (!user) throw new Error('No autenticado');
  return user;
}
