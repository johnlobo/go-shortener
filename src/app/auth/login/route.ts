import { NextResponse } from 'next/server';
import { publicBaseUrl } from '@/lib/config';
import { cookieOptions } from '@/lib/cookies';
import { client, oidcConfig, sessionSecret } from '@/lib/oidc';
import { LOGIN_COOKIE, LOGIN_TTL_SECONDS, safeNext, sign } from '@/lib/session';

export const dynamic = 'force-dynamic';

// Starts the OIDC authorization code flow (PKCE + state + nonce).
export async function GET(request: Request) {
  const next = safeNext(new URL(request.url).searchParams.get('next'));
  const config = await oidcConfig();
  const verifier = client.randomPKCECodeVerifier();
  const state = client.randomState();
  const nonce = client.randomNonce();
  const authorizeUrl = client.buildAuthorizationUrl(config, {
    redirect_uri: `${publicBaseUrl()}/auth/callback`,
    scope: 'openid profile email',
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state,
    nonce,
    // Always ask for credentials: Go's session is independent of any Authentik session.
    prompt: 'login',
  });
  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(
    LOGIN_COOKIE,
    sign({ state, nonce, verifier, next }, sessionSecret(), LOGIN_TTL_SECONDS, new Date()),
    cookieOptions(LOGIN_TTL_SECONDS),
  );
  return response;
}
