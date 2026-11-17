import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/marketing/LegalPage';
import { CONTACT_EMAIL } from '@/components/marketing/SiteFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy — Rivernova',
  description: 'How Rivernova collects, uses, and protects student and institution data.',
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: 'collect',
    title: 'Information we collect',
    body: (
      <>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details:</strong> name, email address, and password (stored encrypted).</li>
          <li><strong>Academic profile:</strong> GPA, test scores, intended major, current school, and graduation date.</li>
          <li><strong>Goals and preferences:</strong> career interests, budget range, and preferred locations.</li>
          <li><strong>Messages:</strong> questions you ask our AI advisor.</li>
        </ul>
        <h3>Information collected automatically</h3>
        <ul>
          <li><strong>Usage data:</strong> pages visited, features used, and searches.</li>
          <li><strong>Device and log data:</strong> browser, operating system, IP address, and access times.</li>
          <li><strong>Cookies:</strong> to keep you signed in and remember your preferences.</li>
        </ul>
        <h3>Information from other services</h3>
        <ul>
          <li><strong>Sign-in providers:</strong> basic profile details if you sign in with Google.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'use',
    title: 'How we use your information',
    body: (
      <>
        <ul>
          <li>To match you with schools and programs, and to power the AI advisor.</li>
          <li>To personalize your experience based on your profile.</li>
          <li>To send you service updates about your account and matches.</li>
          <li>To understand how Rivernova is used so we can improve it.</li>
          <li>To keep the service secure and prevent abuse.</li>
          <li>To meet our legal obligations.</li>
        </ul>
        <h3>What we never do</h3>
        <ul>
          <li>We never sell your personal data.</li>
          <li>We never share your data with a school or institution without your explicit consent.</li>
          <li>We never accept payment from schools to change how they rank in your matches.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'share',
    title: 'How we share information',
    body: (
      <>
        <h3>Service providers</h3>
        <p>We use a small number of providers to run Rivernova. They process data only on our behalf:</p>
        <ul>
          <li>Supabase: database hosting and sign-in</li>
          <li>Vercel: website hosting</li>
          <li>Anthropic: AI recommendations and the AI advisor</li>
          <li>Perplexity: school research</li>
          <li>Stripe: payment processing, where a payment is involved</li>
        </ul>
        <h3>With your consent</h3>
        <p>We share your information with a school, advisor, or institution only when you choose to, for example when you share your plan with your advisor.</p>
        <h3>Legal requirements</h3>
        <p>We may disclose information when required by law, court order, or a valid government request.</p>
        <h3>Business transfers</h3>
        <p>If Rivernova is acquired or merged, your information may transfer to the new owner, who must continue to protect it under this policy.</p>
      </>
    ),
  },
  {
    id: 'institutions',
    title: 'Universities and institutions',
    body: (
      <>
        <p>Rivernova also works with universities, colleges, and other institutions.</p>
        <ul>
          <li><strong>Pilots:</strong> students join by signing up themselves and choosing what to share. Institutions do not send us student records during a pilot.</li>
          <li><strong>Campus agreements:</strong> if an institution shares student records with us, that data is governed by a separate written agreement with the institution, including the protections required by FERPA where it applies.</li>
          <li><strong>Reports:</strong> any reporting we give an institution about students who have not chosen to share with it is aggregated and does not identify individuals.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your choices and rights',
    body: (
      <>
        <p>Depending on where you live, you can ask us to:</p>
        <ul>
          <li>Give you a copy of the personal data we hold about you.</li>
          <li>Correct information that is wrong.</li>
          <li>Delete your account and personal data.</li>
          <li>Export your data in a machine-readable format.</li>
          <li>Stop sending you non-essential emails.</li>
        </ul>
        <p>Email {mail} to make a request. We respond within 30 days.</p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Data security',
    body: (
      <>
        <p>Data is encrypted in transit and at rest by our hosting providers, and access to it is limited to what is needed to run the service.</p>
        <p>No system is perfectly secure. Please use a strong, unique password, and tell us right away at {mail} if you think your account has been compromised.</p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <p>We will update this page when our practices change and tell you by email or in the app if a change is significant.</p>,
  },
  {
    id: 'contact',
    title: 'Contact us',
    body: (
      <>
        <p>Questions about this policy or your data: {mail}</p>
        <p>If you are in the EU or UK, you also have the right to complain to your local data protection authority.</p>
      </>
    ),
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="November 16, 2026"
      intro={
        <p>
          This policy explains what information Rivernova collects, how we use it, and the choices you have. Students use Rivernova
          for free, and we never sell student data.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
