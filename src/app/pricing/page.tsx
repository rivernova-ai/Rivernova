'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { AuthModal } from '@/components/auth/AuthModal';
import { ArrowRight } from 'lucide-react';
import s from './pricing.module.css';

const CONTACT_EMAIL = 'rivernova.ai@gmail.com';

const STUDENT_FEATURES = [
  'Unlimited school matches, no locks',
  'Transfer plan',
  'School comparison',
  'AI advisor',
  'One-page summary to share with your advisor',
];

const PILOT_FEATURES = [
  '6–8 week pilot',
  'Advisor dashboard',
  'No student records needed',
  'Works alongside your current tools',
  'Alternate pathway finder',
];

const LICENSE_FEATURES = [
  'FERPA agreement',
  'Campus login (SSO)',
  'Unlimited advisors',
  'Outcome reports',
  'Automated follow-ups: missing documents, transcripts, status updates',
  'Enrollment forecasts from feeder-school trends',
];

const WHO_PAYS = [
  {
    who: 'Students',
    what: 'Pay nothing, ever. Every feature is open. Schools are ranked on fit, cost, and outcomes, nothing else.',
  },
  {
    who: 'Colleges',
    what: 'Run a pilot with their advisors. Students sign up and opt in themselves, so no student records change hands.',
  },
  {
    who: 'Campus license',
    what: 'Colleges rolling out campus-wide pay for advisor tools, campus login, and reporting. It never changes how any school ranks.',
  },
];

const FAQS = [
  {
    q: 'Is it actually free for students?',
    a: 'Yes. We monetize through B2B enterprise licenses for universities & institutions, never student fees or school kickbacks.',
  },
  {
    q: 'How do universities & institutions use Rivernova?',
    a: 'Advisors use our zero-config dashboard to audit transcripts in 10 seconds, route impacted students into alternate majors, and track graduation ROI without replacing Slate or PeopleSoft.',
  },
  {
    q: 'How do you protect student data and FERPA compliance?',
    a: 'Our 6–8 week pilot requires zero student PII. Campus-wide rollouts operate under strict FERPA data-processing agreements with full SSO encryption.',
  },
];

type Segment = { text: string; className?: string };

// Heading whose words rise into place the first time it scrolls into view.
function RevealHeading({ segments, className, as: Tag = 'h2' }: { segments: Segment[]; className: string; as?: 'h1' | 'h2' }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let i = 0;
  return (
    <Tag ref={ref} className={`${className} ${revealed ? s.revealed : ''}`}>
      {segments.map((seg, si) => (
        <span key={si} className={seg.className}>
          {seg.text.split(' ').filter(Boolean).map((word, wi) => (
            <span key={wi}>
              <span className={s.word}>
                <span style={{ '--i': i++ } as React.CSSProperties}>{word}</span>
              </span>{' '}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}

function PlanCard({
  label,
  price,
  tagline,
  features,
  cta,
  onClick,
  href,
  featured,
}: {
  label: string;
  price: string;
  tagline: string;
  features: string[];
  cta: string;
  onClick?: () => void;
  href?: string;
  featured?: boolean;
}) {
  const btnClass = `${s.btn} ${featured ? s.btnPrimary : s.btnQuiet}`;
  const inner = (
    <>
      {cta}
      <ArrowRight className={s.arrow} size={16} strokeWidth={1.75} />
    </>
  );

  return (
    <div className={`${s.plan} ${featured ? s.planFeatured : ''}`}>
      <span className={s.tag}>{label}</span>
      <p className={s.planPrice}>{price}</p>
      <p className={s.planTagline}>{tagline}</p>
      <ul className={s.features}>
        {features.map(f => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {href ? (
        <a href={href} className={btnClass}>{inner}</a>
      ) : (
        <button type="button" onClick={onClick} className={btnClass}>{inner}</button>
      )}
    </div>
  );
}

function FaqItem({
  id,
  question,
  answer,
  open,
  dimmed,
  onToggle,
}: {
  id: string;
  question: string;
  answer: string;
  open: boolean;
  dimmed: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={`${s.qa} ${open ? s.qaOpen : ''} ${dimmed ? s.qaDimmed : ''}`}>
      <span aria-hidden className={s.qaLine} />
      <h3 className={s.qaHeading}>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className={s.qaButton}
        >
          <span className={s.qaText}>{question}</span>
          <i aria-hidden className={s.qaIcon} />
        </button>
      </h3>
      <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} inert={!open} className={s.qaPanel}>
        <div>
          <p className={s.qaAnswer}>{answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <main className={s.page}>
      <Navbar />

      {/* ── HERO ── */}
      <section className={`${s.wrap} ${s.hero}`}>
        <RevealHeading as="h1" className={s.h1} segments={[{ text: 'Pricing' }]} />
        <p className={s.lede}>Free for every student. Forever.</p>

        <div className={s.plans}>
          <PlanCard
            label="Students"
            price="$0 forever"
            tagline="Everything, no locks."
            features={STUDENT_FEATURES}
            cta="Get Started"
            onClick={() => setAuthModalOpen(true)}
            featured
          />
          <PlanCard
            label="Colleges"
            price="Pilot"
            tagline="Try it with your advisors for 6–8 weeks."
            features={PILOT_FEATURES}
            cta="Book a 15-min call"
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Rivernova pilot: 15-min call')}`}
          />
          <PlanCard
            label="Campus license"
            price="Custom"
            tagline="For campus-wide rollout."
            features={LICENSE_FEATURES}
            cta="Talk to us"
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Rivernova campus license')}`}
          />
        </div>
        <p className={s.note}>No commission, as always.</p>
      </section>

      {/* ── WHO PAYS ── */}
      <section className={`${s.wrap} ${s.sec}`}>
        <div className={s.split}>
          <div>
            <RevealHeading className={s.h2} segments={[{ text: 'Who pays' }, { text: 'for this.', className: s.fade }]} />
            <p className={s.lede}>Not students. And no school can pay to appear in a student&apos;s matches.</p>
          </div>
          <dl className={s.rows}>
            {WHO_PAYS.map(row => (
              <div key={row.who} className={s.row}>
                <dt>{row.who}</dt>
                <dd>{row.what}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className={`${s.wrap} ${s.sec}`}>
        <div className={s.split}>
          <RevealHeading className={s.h2} segments={[{ text: 'Questions.' }]} />
          <div>
            {FAQS.map((item, i) => (
              <FaqItem
                key={item.q}
                id={`faq-${i}`}
                question={item.q}
                answer={item.a}
                open={openFaq === i}
                dimmed={openFaq !== null && openFaq !== i}
                onToggle={() => setOpenFaq(o => (o === i ? null : i))}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── CLOSER ── */}
      <section className={`${s.wrap} ${s.sec} ${s.closer}`}>
        <RevealHeading
          className={s.h2}
          segments={[{ text: 'Your family deserves' }, { text: 'honest advice.', className: s.accentText }]}
        />
        <p className={s.lede}>Not advice that was bought by the school before you walked in the door.</p>
        <button type="button" onClick={() => setAuthModalOpen(true)} className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`}>
          Get Started
          <ArrowRight className={s.arrow} size={18} strokeWidth={1.75} />
        </button>
        <p className={s.note}>Free for students, forever. No commission, as always.</p>
      </section>

      {/* ── FOOTER ── */}
      <footer className={s.wrap}>
        <div className={s.foot}>
          <span className={s.footBrand}>
            <svg viewBox="0 0 100 100" width="20" height="20" aria-hidden="true">
              <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
              <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
            </svg>
            Rivernova
          </span>
          <span className={s.footTagline}>The infrastructure connecting students and institutions.</span>
          <span className={s.grow} />
          <Link href="/">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </div>
      </footer>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <CookieConsent />
    </main>
  );
}
