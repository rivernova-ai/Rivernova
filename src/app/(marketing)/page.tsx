'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { AuthModal } from '@/components/auth/AuthModal';
import { RevealHeading } from '@/components/marketing/RevealHeading';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { ArrowRight } from 'lucide-react';
import s from '@/components/marketing/marketing.module.css';

const PROBLEMS = [
  {
    title: 'Exorbitant pricing',
    desc: 'Consultants charge $500–$12K per student. Families in developing countries spend their life savings on advice that may be completely biased.',
  },
  {
    title: 'Commission bias',
    desc: "Schools pay consultants $1K–$5K per enrolled international student. The advice you're paying for is structurally corrupted before you walk in the door.",
  },
  {
    title: 'Zero accountability',
    desc: 'No tracking of outcomes. Did the student graduate? Get a job? Nobody knows. Nobody cares. You paid, they moved on.',
  },
];

const STEPS = [
  { title: 'Share your profile', desc: 'GPA, budget, career goals, preferred countries. 3 minutes.' },
  { title: 'AI matches you', desc: 'We pull real-time school data and rank your best-fit programs.' },
  { title: 'Transparent results', desc: 'Every card shows $0.00 commission received.' },
  { title: 'Apply with confidence', desc: 'Essay coach, ROI report, deadline tracker, school comparison — all included.' },
];

const FEATURES = [
  { title: 'AI school matching', desc: 'Real-time match scores based on your GPA, budget, major, and goals.' },
  { title: 'Financial ROI report', desc: "See the expected salary vs tuition cost for every school you're considering." },
  { title: 'School deep dive', desc: 'Safety intel, campus culture, city data, all in one place.' },
  { title: 'Essay position coach', desc: 'Application strategy built around your specific profile.' },
];

const MOCK_SCHOOLS = [
  { name: 'University of Toronto', tuition: '$28K / yr', tier: 'Target', match: 94 },
  { name: 'University of Melbourne', tuition: '$32K / yr', tier: 'Reach', match: 87 },
  { name: 'RMIT University', tuition: '$18K / yr', tier: 'Likely', match: 79 },
];

// Becomes true the first time the element scrolls into view.
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, inView] as const;
}

function MatchesMock() {
  const [ref, inView] = useInView<HTMLDivElement>();

  return (
    <div ref={ref} className={`${s.mock} ${inView ? s.inView : ''}`} aria-label="Example match results" role="img">
      <div className={s.mockBar}>
        <span className={s.tag}>Your matches</span>
        <span className={`${s.tag} ${s.mockAccent}`}>$0.00 commission</span>
      </div>
      <p className={s.mockTitle}>12 schools found</p>
      {MOCK_SCHOOLS.map((school, i) => (
        <div key={school.name} className={s.mockRow}>
          <span className={s.mockName}>{school.name}</span>
          <span className={s.mockScore}>{school.match}</span>
          <span className={s.mockMeta}>
            {school.tier} · {school.tuition}
          </span>
          <span className={s.mockMeta} style={{ textAlign: 'right' }}>match</span>
          <span className={s.meter}>
            <span style={{ '--w': school.match / 100, '--i': i } as React.CSSProperties} />
          </span>
        </div>
      ))}
      <div className={s.mockStats}>
        {[
          { label: 'Avg match', value: '87%' },
          { label: 'Avg tuition', value: '$26K' },
          { label: 'Scholarships', value: '9' },
        ].map(stat => (
          <div key={stat.label}>
            <span className={s.tag}>{stat.label}</span>
            <span className={s.mockStatValue}>{stat.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <main className={s.page}>
      <Navbar />

      {/* ── HERO ── */}
      <section className={`${s.wrap} ${s.hero}`}>
        <RevealHeading
          as="h1"
          className={`${s.h1} ${s.heroTitle}`}
          segments={[{ text: 'The infrastructure connecting' }, { text: 'students and institutions.', className: s.fade }]}
        />

        <div className={s.heroActions}>
          <button type="button" onClick={() => setAuthModalOpen(true)} className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`}>
            Let&apos;s Get Your Match Report
            <ArrowRight className={s.arrow} size={18} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
            className={`${s.btn} ${s.btnQuiet} ${s.btnLarge}`}
          >
            See How It Works
          </button>
        </div>
        <Link href="/pricing" className={s.textLink}>
          See pricing →
        </Link>

        <div className={s.stats}>
          <div className={s.stat}>
            <p className={`${s.statValue} ${s.struck}`}>$4K–$12K</p>
            <span className={s.tag}>Traditional consultant</span>
          </div>
          <div className={s.stat}>
            <p className={s.statValue}>$0</p>
            <span className={s.tag}>Rivernova, for students</span>
          </div>
          <div className={s.stat}>
            <p className={s.statValue}>6.9M+</p>
            <span className={s.tag}>Students affected yearly</span>
          </div>
        </div>
      </section>

      {/* ── THE PROBLEM ── */}
      <section className={`${s.wrap} ${s.sec}`}>
        <div className={s.secHead}>
          <RevealHeading
            className={s.h2}
            segments={[{ text: 'A $7 billion industry' }, { text: 'built on hidden conflicts of interest.', className: s.fade }]}
          />
        </div>
        <div className={s.cols3}>
          {PROBLEMS.map(item => (
            <div key={item.title} className={s.col}>
              <h3 className={s.colTitle}>{item.title}</h3>
              <p className={s.colText}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className={`${s.wrap} ${s.sec}`} style={{ scrollMarginTop: 96 }}>
        <div className={s.secHead}>
          <RevealHeading className={s.h2} segments={[{ text: 'Four steps.' }, { text: 'One honest answer.', className: s.fade }]} />
        </div>
        <ol className={s.cols4} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {STEPS.map((step, i) => (
            <li key={step.title} className={s.col}>
              <span className={s.stepNum}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={s.colTitle}>{step.title}</h3>
              <p className={s.colText}>{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── PRODUCT ── */}
      <section className={`${s.wrap} ${s.sec}`}>
        <div className={s.product}>
          <div>
            <RevealHeading
              className={s.h2}
              segments={[{ text: 'Everything a consultant charges $8,000 for.' }, { text: 'In one dashboard.', className: s.fade }]}
            />
            <ul className={s.featureList}>
              {FEATURES.map(f => (
                <li key={f.title}>
                  <span className={s.featureTitle}>{f.title}</span>
                  <span className={s.featureText}>{f.desc}</span>
                </li>
              ))}
            </ul>
          </div>
          <MatchesMock />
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

      <SiteFooter />

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <CookieConsent />
    </main>
  );
}
