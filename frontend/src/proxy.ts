import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ARABIC_PATHS, LANG_COOKIE, arabicPath, isArabicPath } from '@/lib/i18n';

// Language choice (MVP plan §1.7). No guessing from the browser's language:
// English stays the default, and the visitor's own choice is remembered.
// - Visiting an Arabic page (/ar...) remembers Arabic.
// - ?lang=en (the nav's "English" switch) remembers English and redirects
//   to the same address without the parameter.
// - An English page that has an Arabic version, visited with Arabic
//   remembered, redirects to the Arabic page.
// Search engines send no cookie, so they always get the page they asked for.

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function remember(response: NextResponse, lang: 'en' | 'ar'): NextResponse {
  response.cookies.set(LANG_COOKIE, lang, {
    maxAge: ONE_YEAR_SECONDS,
    path: '/',
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}

// Only a page load counts as a visit. Next fetches linked pages in the
// background (prefetch) and fetches page data on in-app navigation; those
// must not change the remembered language (found by the browser tests: a
// prefetch of an /ar link landing after a click on "English" switched the
// cookie back to Arabic). Next strips its own prefetch headers before the
// proxy runs (docs: proxy.md, "RSC requests and rewrites"), so the browser's
// Sec-Fetch-Dest decides: "document" for a page load, "empty" for those
// fetches. Moving between the English and Arabic pages is always a full page
// load (separate root layouts). Without the header (an old browser, a
// script) a request counts as a visit, unless it says it is a prefetch.
function isPageVisit(request: NextRequest): boolean {
  const h = request.headers;
  const purpose = `${h.get('purpose') ?? ''} ${h.get('sec-purpose') ?? ''}`;
  if (purpose.includes('prefetch')) return false;
  const dest = h.get('sec-fetch-dest');
  return dest === null || dest === 'document';
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const remembered = request.cookies.get(LANG_COOKIE)?.value;

  if (searchParams.get('lang') === 'en') {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete('lang');
    return remember(NextResponse.redirect(clean), 'en');
  }

  if (isArabicPath(pathname)) {
    const response = NextResponse.next();
    return remembered === 'ar' || !isPageVisit(request) ? response : remember(response, 'ar');
  }

  if (remembered === 'ar' && ARABIC_PATHS.includes(pathname)) {
    const arabic = request.nextUrl.clone();
    arabic.pathname = arabicPath(pathname);
    return NextResponse.redirect(arabic);
  }

  return NextResponse.next();
}

// Pages only: never the API routes, Next's own files, or files with an
// extension (images, robots.txt, sitemap.xml, the social preview image).
export const config = {
  matcher: ['/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$|opengraph-image).*)'],
};
