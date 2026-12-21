// The visitor's address, for per-visitor rate limits (MVP plan §2.4 T1,
// built 2026-12-21). Server-side only.
//
// X-Forwarded-For is a comma-separated list. A visitor can send any list
// they like; each proxy in front of this app then appends the address it
// received the request from. So only the entries written by our own proxies
// can be trusted, and they are at the END of the list: with N trusted
// proxies in front of Next.js, the visitor's address is the Nth entry from
// the right. Taking the first entry (as every route did before) let anyone
// pick their own rate-limit bucket by sending a fake header.
//
// TRUSTED_PROXY_HOPS sets N. Next.js itself only fills the header with the
// socket address when it is missing (base-server.js, `??=`), it never
// appends, so with no proxy at all (local dev, the e2e suite) N = 1 reads
// that address or the one entry a test sends. On the real host, set it to
// the number of proxies that append (check one real request on deploy day,
// MVP plan §2.4): too low lets visitors pick their bucket again, too high
// puts everyone behind one proxy into one bucket.

export const UNKNOWN_ADDRESS = 'unknown';

export function trustedProxyHops(): number {
  const parsed = Number.parseInt(process.env.TRUSTED_PROXY_HOPS ?? '', 10);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

/** Pure, for tests: the visitor's entry in an X-Forwarded-For value. */
export function addressFromForwardedFor(forwardedFor: string | null, hops: number): string {
  const entries = (forwardedFor ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  const entry = entries[entries.length - hops];
  return entry ? withoutPort(entry) : UNKNOWN_ADDRESS;
}

// Some proxies (Azure App Service among them, per community reports) write
// "address:port". Keep the address only, so one visitor is one bucket.
function withoutPort(entry: string): string {
  const bracketed = entry.match(/^\[([^\]]+)\](?::\d+)?$/); // [::1]:1234
  if (bracketed) return bracketed[1];
  const v4WithPort = entry.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/); // 1.2.3.4:1234
  if (v4WithPort) return v4WithPort[1];
  return entry; // bare IPv4 or IPv6
}

export function clientAddress(headers: Pick<Headers, 'get'>): string {
  return addressFromForwardedFor(headers.get('x-forwarded-for'), trustedProxyHops());
}

// T2: the backend's own limits see only this server's address. These
// headers tell it which visitor a call is for; it believes the address only
// when the shared secret matches (backend Services/ClientAddress.cs). With
// no secret configured (local dev) nothing is sent and the backend counts
// this server as one visitor, as before.
export function backendClientHeaders(address: string): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  if (!secret) return {};
  return { 'X-Novira-Proxy-Key': secret, 'X-Novira-Client-Address': address };
}
