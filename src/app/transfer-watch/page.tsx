import type { Metadata } from 'next';
import { TransferWatch } from '@/components/transfer/TransferWatch';

// Unlisted counselor demo: kept out of search engines. Runs entirely in the browser.
export const metadata: Metadata = {
  title: 'Transfer Watch — Rivernova',
  description: 'Who to call this week: your SIS export joined to the CSU Transfer Planner export, in your browser.',
  robots: { index: false, follow: false },
};

export default function TransferWatchPage() {
  return <TransferWatch />;
}
