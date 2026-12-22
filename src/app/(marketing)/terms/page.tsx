import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/marketing/LegalPage';
import { CONTACT_EMAIL } from '@/components/marketing/SiteFooter';

export const metadata: Metadata = {
  title: 'Terms of Service — Rivernova',
  description: 'The terms for using the Rivernova website and Transfer Watch.',
};

const SECTIONS: LegalSection[] = [
  {
    id: 'transfer-watch',
    title: 'Transfer Watch',
    body: (
      <p>
        Transfer Watch is a browser-only tool that helps college staff review student exports and prioritize outreach. It
        provides flags and drafted notes for staff review. All outreach decisions are made by college staff.
      </p>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <p>
        Use the tool only with data you are authorized to access, and do not attempt to disrupt, scrape, or reverse engineer
        the site.
      </p>
    ),
  },
  {
    id: 'disclaimer',
    title: 'Disclaimer',
    body: (
      <p>
        The site is provided &ldquo;as is,&rdquo; without warranties. Rivernova is not liable for decisions made using the
        tool.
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

export default function TermsOfService() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 22, 2026"
      intro={<p>These terms cover your use of the Rivernova website and Transfer Watch.</p>}
      sections={SECTIONS}
    />
  );
}
