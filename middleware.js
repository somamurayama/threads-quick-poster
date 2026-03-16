// middleware.js – 管理者セッション検証（Edge Runtime）
import { NextResponse } from 'next/server';

// 認証不要なパス
const PUBLIC_PREFIXES = [
  '/login',
  '/api/auth/admin/',
  '/api/auth/threads/',
  '/api/jobs/run',    // JOBS_SECRET で独自保護済み
  '/_next/',
  '/favicon',
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: '環境変数 ADMIN_PASSWORD を設定してください' },
        { status: 503 }
      );
    }
    return NextResponse.redirect(new URL('/login?error=no_password', request.url));
  }

  const cookie = request.cookies.get('admin_session')?.value;
  if (!(await isValidSession(cookie, adminPassword))) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

async function sign(data, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const buf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function isValidSession(cookieValue, password) {
  if (!cookieValue || !password) return false;
  const colonIdx = cookieValue.indexOf(':');
  if (colonIdx === -1) return false;
  const expiry = cookieValue.slice(0, colonIdx);
  const sig = cookieValue.slice(colonIdx + 1);
  if (Date.now() > parseInt(expiry, 10)) return false;
  const expected = await sign(expiry, password);
  return expected === sig;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
