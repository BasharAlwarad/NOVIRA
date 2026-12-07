import type { BrowserOptions, ErrorEvent } from '@sentry/nextjs';

// Error monitoring (docs/product/App-Review.md E3) must never carry a sign-in token or
// session out of the app: magic links put the token in the URL
// (/auth/verify?token=…), and the session is a cookie. Sentry v11
// collects user info, cookies, headers, query strings, request bodies and
// local variables by default — DATA_COLLECTION turns all of that off, and
// scrubEvent strips query strings and credential headers from whatever
// still gets through (the event URL, breadcrumbs).
function stripQuery(url: string | undefined): string | undefined {
  return url ? url.split('?')[0].split('#')[0] : url;
}

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    event.request.url = stripQuery(event.request.url);
    delete event.request.query_string;
    delete event.request.cookies;
    if (event.request.headers) {
      for (const name of Object.keys(event.request.headers)) {
        if (['cookie', 'authorization', 'referer'].includes(name.toLowerCase())) {
          delete event.request.headers[name];
        }
      }
    }
  }
  for (const crumb of event.breadcrumbs ?? []) {
    if (crumb.data) {
      for (const key of ['url', 'from', 'to']) {
        if (typeof crumb.data[key] === 'string') crumb.data[key] = stripQuery(crumb.data[key]);
      }
    }
  }
  return event;
}

export const DATA_COLLECTION: NonNullable<BrowserOptions['dataCollection']> = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  graphQL: { document: false, variables: false },
};
