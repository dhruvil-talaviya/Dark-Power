import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@/lib/api';

interface RedirectRule {
  fromPath: string;
  toPath: string;
  statusCode?: number;
  isActive?: boolean;
}

let cachedRedirects: RedirectRule[] = [];
let cacheExpiresAt = 0;

async function getActiveRedirects(): Promise<RedirectRule[]> {
  const now = Date.now();
  if (now < cacheExpiresAt) {
    return cachedRedirects;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/sitemap-data`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(1200),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: { seo?: { redirects?: RedirectRule[] } };
      };
      const rules = Array.isArray(json.data?.seo?.redirects)
        ? json.data!.seo!.redirects!.filter((r) => r.isActive !== false && r.fromPath && r.toPath)
        : [];
      cachedRedirects = rules;
      cacheExpiresAt = now + 15_000;
      return rules;
    }
  } catch {
    // Keep serving requests even if backend is temporarily unreachable
  }
  cacheExpiresAt = now + 5_000;
  return cachedRedirects;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.host ||
    ''
  )
    .split(':')[0]
    .trim()
    .toLowerCase();

  // Permanently redirect non-www apex domain to primary www domain without looping
  if (rawHost === 'darkpowerchocolate.com') {
    const targetUrl = new URL(`${pathname}${search}`, 'https://www.darkpowerchocolate.com');
    return NextResponse.redirect(targetUrl, 301);
  }

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/admin') ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    /\.[a-z0-9]{2,5}$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const rules = await getActiveRedirects();
  if (rules.length === 0) {
    return NextResponse.next();
  }

  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const match = rules.find((r) => {
    const ruleFrom = r.fromPath.length > 1 ? r.fromPath.replace(/\/+$/, '') : r.fromPath;
    return ruleFrom.toLowerCase() === normalizedPath.toLowerCase();
  });

  if (!match) {
    return NextResponse.next();
  }

  const status = match.statusCode === 302 ? 302 : 301;
  const destination = /^https?:\/\//i.test(match.toPath)
    ? match.toPath
    : new URL(match.toPath.startsWith('/') ? match.toPath : `/${match.toPath}`, request.url);

  return NextResponse.redirect(destination, status);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
