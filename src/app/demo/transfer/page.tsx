import type { Metadata } from 'next';
import { TransferDemo } from './TransferDemo';

// Unlisted concept demo: kept out of search engines.
export const metadata: Metadata = {
  title: 'Transfer Radar — Rivernova concept demo',
  description: 'Concept demo: turn confusing transfer messages into clear steps, and show the Transfer Center who needs help.',
  robots: { index: false, follow: false },
};

export default function TransferDemoPage() {
  return <TransferDemo />;
}
