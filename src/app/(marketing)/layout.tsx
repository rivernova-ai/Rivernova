import { Geist, Geist_Mono } from 'next/font/google';

// Fonts for the public marketing pages (landing, pricing). The app itself keeps the system font.
const geist = Geist({ subsets: ['latin'], variable: '--font-marketing-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-marketing-mono' });

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${geist.variable} ${geistMono.variable}`}>{children}</div>;
}
