import { NextResponse } from 'next/server';
import { publicBaseUrl } from '@/lib/config';
import { SESSION_COOKIE } from '@/lib/session';

export const dynamic = 'force-dynamic';

// Ends only Go's session. Authentik's own session (e.g. its admin panel) is left
// alone; the next Go login asks for credentials anyway (prompt=login).
export async function POST() {
  const response = NextResponse.redirect(`${publicBaseUrl()}/admin`, 303);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
