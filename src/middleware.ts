import { NextResponse, type NextRequest } from 'next/server';

// Cheap gate so the original /admin URL (e.g. from the bookmarklet) survives the
// login round trip. The cookie's signature is verified server-side in lib/auth.
export function middleware(request: NextRequest) {
  if (!process.env.OIDC_ISSUER || request.cookies.has('go_session')) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const base = (process.env.PUBLIC_BASE_URL ?? request.nextUrl.origin).replace(/\/+$/, '');
  return NextResponse.redirect(`${base}/auth/login?next=${encodeURIComponent(pathname + search)}`);
}

export const config = { matcher: ['/admin', '/admin/:path*'] };
