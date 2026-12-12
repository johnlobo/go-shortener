import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { publicBaseUrl } from '@/lib/config';
import { cookieOptions } from '@/lib/cookies';
import { parseUsername } from '@/lib/links';
import { client, oidcConfig, sessionSecret } from '@/lib/oidc';
import {
  LOGIN_COOKIE, SESSION_COOKIE, SESSION_TTL_SECONDS, sign, verify, type LoginState,
} from '@/lib/session';

export const dynamic = 'force-dynamic';

const fail = (text: string) =>
  new Response(`${text} Vuelve a /admin para intentarlo de nuevo.`, {
    status: 400,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function GET(request: Request) {
  const now = new Date();
  const login = verify<LoginState>((await cookies()).get(LOGIN_COOKIE)?.value, sessionSecret(), now);
  if (!login) return fail('La petición de inicio de sesión ha caducado.');

  // Behind the proxy request.url is internal; rebuild the public callback URL.
  const current = new URL(`${publicBaseUrl()}/auth/callback${new URL(request.url).search}`);
  let tokens: Awaited<ReturnType<typeof client.authorizationCodeGrant>>;
  try {
    tokens = await client.authorizationCodeGrant(await oidcConfig(), current, {
      pkceCodeVerifier: login.verifier,
      expectedState: login.state,
      expectedNonce: login.nonce,
      idTokenExpected: true,
    });
  } catch (err) {
    console.error('OIDC callback failed', err);
    return fail('No se pudo completar el inicio de sesión.');
  }
  const claims = tokens.claims();
  const sub = parseUsername(typeof claims?.preferred_username === 'string' ? claims.preferred_username : null);
  if (!sub || !tokens.id_token) return fail('Authentik no devolvió un usuario válido.');

  const response = NextResponse.redirect(`${publicBaseUrl()}${login.next}`);
  response.cookies.set(
    SESSION_COOKIE,
    sign({ sub, idToken: tokens.id_token }, sessionSecret(), SESSION_TTL_SECONDS, now),
    cookieOptions(SESSION_TTL_SECONDS),
  );
  response.cookies.delete(LOGIN_COOKIE);
  return response;
}
