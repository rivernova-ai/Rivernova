import type { Metadata } from 'next';
import { TransferWatch } from '@/components/transfer/TransferWatch';

// Unlisted counselor demo: kept out of search engines. Runs entirely in the browser.
export const metadata: Metadata = {
  title: 'Transfer Watch — Rivernova',
  description: 'Who to call this week: transfer students behind on a deadline, a requirement, or a check-in.',
  robots: { index: false, follow: false },
};

export default function TransferWatchPage() {
  return <TransferWatch />;
}
