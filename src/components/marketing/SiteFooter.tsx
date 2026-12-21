import Link from 'next/link';
import s from './marketing.module.css';

export const CONTACT_EMAIL = 'rivernova.ai@gmail.com';

export function SiteFooter() {
  return (
    <footer className={s.wrap}>
      <div className={s.foot}>
        <span className={s.footBrand}>
          <svg viewBox="0 0 100 100" width="20" height="20" aria-hidden="true">
            <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
            <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
          </svg>
          Rivernova
        </span>
        <span className={s.footTagline}>Turn scattered student exports into solid executions.</span>
        <span className={s.grow} />
        <Link href="/transfer-watch">Transfer Watch</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </div>
    </footer>
  );
}
