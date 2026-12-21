import type { Metadata } from 'next';
import { EmailLinkPreferences } from './email-link-preferences';
import { isEmailCategory } from '@/lib/contracts/email-preferences';
import { EMAIL_LINK_PAGE_TEXT } from '@/lib/i18n/messages/email-preferences';

// G6: opened from the link at the bottom of a notification email. The
// token is the only key: never indexed, no referrer. Opening the page
// changes nothing (link scanners open links); only a button press does.
export const metadata: Metadata = {
  title: EMAIL_LINK_PAGE_TEXT.title,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; type?: string }> }) {
  const { token, type } = await searchParams;
  return (
    <section className="mx-auto min-h-screen w-full max-w-xl px-4 pb-16 pt-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-slate-900">{EMAIL_LINK_PAGE_TEXT.title}</h1>
      <EmailLinkPreferences token={token ?? ''} type={isEmailCategory(type) ? type : null} />
    </section>
  );
}
