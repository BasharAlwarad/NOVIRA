import { serializeJsonLd } from '@/lib/structured-data';

// One <script type="application/ld+json"> (MVP plan §1.6 item 5), rendered
// on the server as Next's JSON-LD guide recommends.
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
