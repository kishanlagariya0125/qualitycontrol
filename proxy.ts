import { jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';

const publicPaths = new Set(['/login', '/forgot-password', '/favicon.ico']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (publicPaths.has(pathname) || pathname.startsWith('/_next/')) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get('session')?.value;
  if (
    !secret ||
    secret.length < 32 ||
    secret === 'your_secure_random_jwt_secret_here' ||
    secret === 'fallback-secret-change-in-production' ||
    secret === 'replace-me' ||
    !token
  ) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    const sessionUser = payload.user as { role?: string } | undefined;
    const mutationPage = pathname === '/sites/new' || /^\/sites\/[^/]+\/visits\/new\/?$/.test(pathname);
    if (mutationPage && sessionUser?.role === 'VIEWER') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('session');
    return response;
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
