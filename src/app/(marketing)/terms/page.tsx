import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/marketing/LegalPage';
import { CONTACT_EMAIL } from '@/components/marketing/SiteFooter';

export const metadata: Metadata = {
  title: 'Terms of Service — Rivernova',
  description: 'The terms that govern use of Rivernova by students and institutions.',
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: 'eligibility',
    title: 'Eligibility',
    body: (
      <>
        <p>To use Rivernova you must:</p>
        <ul>
          <li>Be at least 16 years old.</li>
          <li>Be able to enter a binding agreement, or have a parent or guardian&apos;s permission if you are under 18.</li>
          <li>Not be barred from using the service under applicable law.</li>
          <li>Give accurate information when you sign up.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'accounts',
    title: 'Your account',
    body: (
      <>
        <p>Keep your account details accurate and your password private. You are responsible for activity under your account, and you should tell us at {mail} if you suspect unauthorized access.</p>
        <p>We may suspend or close accounts that break these terms or are used for fraud or abuse.</p>
      </>
    ),
  },
  {
    id: 'services',
    title: 'What Rivernova provides',
    body: (
      <>
        <ul>
          <li><strong>For students:</strong> AI school matching, school comparison, an AI advisor, and planning tools.</li>
          <li><strong>For institutions:</strong> advisor tools, pilots, and campus licenses, provided under a separate written agreement.</li>
        </ul>
        <p>Rivernova gives guidance, not guarantees. Admission decisions are made only by the schools themselves, and our recommendations should be one input into your decision.</p>
      </>
    ),
  },
  {
    id: 'conduct',
    title: 'Acceptable use',
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Give false or misleading information.</li>
          <li>Use Rivernova for anything illegal.</li>
          <li>Try to access systems or data you are not authorized to access.</li>
          <li>Scrape, copy, or reverse engineer the platform.</li>
          <li>Abuse or overload the AI features.</li>
          <li>Share your account with others.</li>
          <li>Harass or harm other people, or upload malicious code.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'fees',
    title: 'Fees',
    body: (
      <>
        <p><strong>Students:</strong> Rivernova is free for students. There is no student subscription and no charge for any student feature.</p>
        <p><strong>Institutions:</strong> pilots and campus licenses are set out in a separate written agreement between Rivernova and the institution. That agreement governs pricing, payment, and data handling for the institution.</p>
        <p><strong>Earlier subscriptions:</strong> if you bought a subscription before Rivernova became free for students, you can cancel it any time from your dashboard, and you will not be charged again after cancelling.</p>
      </>
    ),
  },
  {
    id: 'ip',
    title: 'Content and ownership',
    body: (
      <>
        <p>Rivernova&apos;s software, design, and content belong to Rivernova and are protected by intellectual property law.</p>
        <p>You keep ownership of what you submit. You give us permission to store and process it only to provide the service to you, as described in our <Link href="/privacy">Privacy Policy</Link>.</p>
        <p>If you send us feedback, we may use it without any obligation to you.</p>
      </>
    ),
  },
  {
    id: 'ai',
    title: 'AI features',
    body: (
      <ul>
        <li>AI can make mistakes. Check important information, such as deadlines and requirements, with the school directly.</li>
        <li>AI recommendations do not guarantee admission or any outcome.</li>
        <li>You are responsible for decisions you make using AI recommendations.</li>
      </ul>
    ),
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    body: (
      <>
        <p>To the maximum extent the law allows, Rivernova is not liable for indirect, incidental, or consequential damages; lost profits, data, or opportunities; admission decisions made by schools; errors in AI-generated content; service interruptions; or the actions of third parties.</p>
        <p>Our total liability for any claim is limited to the greater of the amount you paid us in the 12 months before the claim, or $100.</p>
      </>
    ),
  },
  {
    id: 'indemnity',
    title: 'Indemnification',
    body: <p>You agree to cover Rivernova for claims, losses, and costs, including reasonable legal fees, that arise from your misuse of the service, your breach of these terms, or content you submit.</p>,
  },
  {
    id: 'termination',
    title: 'Ending your use',
    body: (
      <>
        <p>You can stop using Rivernova and ask us to delete your account at any time by emailing {mail}.</p>
        <p>We may suspend or end your access if you break these terms. When access ends, your right to use the service ends, and we handle your data as described in our <Link href="/privacy">Privacy Policy</Link>.</p>
      </>
    ),
  },
  {
    id: 'law',
    title: 'Governing law and disputes',
    body: (
      <>
        <p>These terms are governed by the laws of California, USA.</p>
        <p>Disputes will be resolved by binding individual arbitration under the rules of the American Arbitration Association, except where the law does not allow it. You agree not to bring claims as part of a class action.</p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: <p>We may update these terms. We will tell you about significant changes by email or in the app, and continuing to use Rivernova after a change means you accept the new terms.</p>,
  },
  {
    id: 'contact',
    title: 'Contact us',
    body: <p>Questions about these terms: {mail}</p>,
  },
];

export default function TermsOfService() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="November 16, 2026"
      intro={
        <p>
          These terms govern your use of Rivernova&apos;s website and services. By creating an account or using Rivernova, you agree
          to them. If you do not agree, please do not use the service.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
