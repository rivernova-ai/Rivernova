import { Geist, Geist_Mono } from 'next/font/google';

const geist = Geist({ subsets: ['latin'], variable: '--font-pricing-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-pricing-mono' });

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${geist.variable} ${geistMono.variable}`}>{children}</div>;
}
