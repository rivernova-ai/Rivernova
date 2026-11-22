import { marketingFontVars } from '@/components/marketing/fonts';

// Fonts for the public marketing pages (landing, pricing). The app itself keeps the system font.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <div className={marketingFontVars}>{children}</div>;
}
