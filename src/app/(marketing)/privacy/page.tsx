import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/marketing/LegalPage';
import { CONTACT_EMAIL } from '@/components/marketing/SiteFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy — Rivernova',
  description: 'Rivernova Transfer Watch runs in your browser. Student data never reaches a Rivernova server.',
};

const SECTIONS: LegalSection[] = [
  {
    id: 'student-data',
    title: 'Student data',
    body: (
      <p>
        Transfer Watch opens CSV or Excel exports inside your browser on your own computer. Rivernova has no server that
        receives, stores, or processes student data. The <code>/transfer-watch</code> page&apos;s Content Security Policy
        (<code>connect-src &apos;none&apos;</code>, <code>form-action &apos;none&apos;</code>,{' '}
        <code>frame-ancestors &apos;none&apos;</code>) blocks outbound network connections after it loads. Nothing is saved
        after you close the tab. There are no accounts and no sign-in.
      </p>
    ),
  },
  {
    id: 'hosting',
    title: 'Website hosting',
    body: (
      <p>
        The site is hosted on Vercel, which serves the page files and keeps standard web server logs (such as IP address and
        browser type) for page requests. Those logs do not contain student export data.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    ),
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 22, 2026"
      intro={<p>Rivernova Transfer Watch is a browser-only tool for college transfer staff.</p>}
      sections={SECTIONS}
    />
  );
}
