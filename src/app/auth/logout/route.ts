import { NextResponse } from 'next/server';
import { currentSession } from '@/lib/auth';
import { publicBaseUrl } from '@/lib/config';
import { client, oidcConfig, oidcEnabled } from '@/lib/oidc';
import { SESSION_COOKIE } from '@/lib/session';

export const dynamic = 'force-dynamic';

// Ends Go's session and Authentik's (RP-initiated logout). Authentik then sends the
// browser back to /admin, which, with no session, starts a fresh login.
export async function POST() {
  const session = await currentSession();
  let target = `${publicBaseUrl()}/admin`;
  if (oidcEnabled() && session?.idToken) {
    target = client
      .buildEndSessionUrl(await oidcConfig(), {
        id_token_hint: session.idToken,
        post_logout_redirect_uri: `${publicBaseUrl()}/admin`,
      })
      .toString();
  }
  const response = NextResponse.redirect(target, 303);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
