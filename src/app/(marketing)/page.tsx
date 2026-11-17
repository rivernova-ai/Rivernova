'use client';

import { useEffect, useRef, useState } from 'react';
import { Navbar, DEMO_HREF } from '@/components/layout/Navbar';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { AuthModal } from '@/components/auth/AuthModal';
import { RevealHeading } from '@/components/marketing/RevealHeading';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { Faq, FAQS } from '@/components/marketing/Faq';
import { InstitutionDashboard } from '@/components/marketing/InstitutionDashboard';
import { ArrowRight } from 'lucide-react';
import s from '@/components/marketing/marketing.module.css';


const MOCK_SCHOOLS = [
  { name: 'University of Toronto', tuition: '$28K / yr', tier: 'Target', match: 94 },
  { name: 'University of Melbourne', tuition: '$32K / yr', tier: 'Reach', match: 87 },
  { name: 'RMIT University', tuition: '$18K / yr', tier: 'Likely', match: 79 },
];

const PROBLEMS = [
  {
    title: 'Impacted major bottlenecks',
    desc: 'Record application surges force advisors to manually reject qualified students instead of routing them into open, high-ROI majors.',
  },
  {
    title: 'Transfer & Cal-GETC chaos',
    desc: 'Advisors spend 20+ minutes per student manually auditing community college transcripts across shifting articulation rules.',
  },
  {
    title: 'Blind upstream demand',
    desc: 'Legacy CRMs like Slate only see students after they apply, giving zero visibility into feeder-school transfer intent or melt risk.',
  },
];

const MODULES = [
  {
    title: 'Cal-GETC & Articulation Auto-Auditor',
    desc: 'Ingests community college transcripts and flags missing transfer units in 10 seconds.',
  },
  {
    title: 'Impaction & Alternate-Major Router',
    desc: 'Recaptures rejected applicants from impacted programs into eligible, high-ROI degree pathways automatically.',
  },
  {
    title: 'Upstream Feeder & Melt Intelligence',
    desc: "Real-time student demand and enrollment signals powered by Rivernova's free student network.",
  },
  {
    title: 'Zero-Friction Legacy Overlay',
    desc: 'Exports clean CSV/JSON directly into Technolutions Slate and Oracle PeopleSoft without IT integration delays.',
  },
];

const DEPLOYMENT = [
  {
    title: 'Zero-PII sandbox pilot',
    when: 'Week 1',
    desc: 'Run anonymized cohorts or opt-in student links, with zero IT or FERPA blockers.',
  },
  {
    title: 'Advisor co-pilot live',
    when: 'Weeks 2–6',
    desc: 'Advisors cut transcript audit and major-routing time by 70%+ alongside existing systems.',
  },
  {
    title: 'Campus-wide rollout',
    when: 'Week 8+',
    desc: 'Full SSO integration, automated missing-doc workflows, and feeder-school yield reporting.',
  },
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

function StudentMock({ play }: { play: boolean }) {
  return (
    <div className={`${s.mock} ${play ? s.inView : ''}`}>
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

const TABS = [
  { id: 'institution', label: 'Institution Dashboard' },
  { id: 'student', label: 'Student View ($0)' },
] as const;

function ProductPreview() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('institution');
  const [ref, inView] = useInView<HTMLDivElement>();

  return (
    <div ref={ref}>
      <div className={s.tabsWrap}>
        <div className={s.tabs} role="tablist" aria-label="Product preview">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`${s.tab} ${tab === t.id ? s.tabActive : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className={s.stage}>
        <div
          id="panel-institution"
          role="tabpanel"
          aria-labelledby="tab-institution"
          inert={tab !== 'institution'}
          className={`${s.view} ${tab !== 'institution' ? s.viewHidden : ''}`}
        >
          <InstitutionDashboard play={inView && tab === 'institution'} />
        </div>
        <div
          id="panel-student"
          role="tabpanel"
          aria-labelledby="tab-student"
          inert={tab !== 'student'}
          className={`${s.view} ${s.studentView} ${tab !== 'student' ? s.viewHidden : ''}`}
        >
          <StudentMock play={inView && tab === 'student'} />
        </div>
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
          className={`${s.h1} ${s.heroWide}`}
          segments={[{ text: 'The infrastructure connecting' }, { text: 'students and institutions.', className: s.fade }]}
        />

        <div className={s.heroActions}>
          <a href={DEMO_HREF} className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`}>
            Talk to us
            <ArrowRight className={s.arrow} size={18} strokeWidth={1.75} />
          </a>
          <button type="button" onClick={() => setAuthModalOpen(true)} className={`${s.btn} ${s.btnQuiet} ${s.btnLarge}`}>
            For Students: Get Started
          </button>
        </div>
      </section>

      {/* ── PRODUCT PREVIEW ── */}
      <section className={`${s.wrap} ${s.preview}`}>
        <ProductPreview />
      </section>

      {/* ── THE PROBLEM ── */}
      <section className={`${s.wrap} ${s.sec}`}>
        <div className={s.secHead}>
          <span className={`${s.tag} ${s.sectionTag}`}>The institutional problem</span>
          <RevealHeading className={s.h2} segments={[{ text: 'Your advisors are buried' }, { text: 'in manual work.', className: s.fade }]} />
        </div>
        <div className={s.cols3}>
          {PROBLEMS.map((item, i) => (
            <div key={item.title} className={s.col}>
              <span className={s.stepNum}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={s.colTitle}>{item.title}</h3>
              <p className={s.colText}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CORE MODULES ── */}
      <section id="institutions" className={`${s.wrap} ${s.sec}`} style={{ scrollMarginTop: 80 }}>
        <div className={s.secHead}>
          <span className={`${s.tag} ${s.sectionTag}`}>Core infrastructure</span>
          <RevealHeading className={s.h2} segments={[{ text: 'One overlay.' }, { text: 'Four modules.', className: s.fade }]} />
        </div>
        <div className={s.modules}>
          {MODULES.map((m, i) => (
            <div key={m.title} className={s.moduleCard}>
              <span className={s.stepNum}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={s.colTitle}>{m.title}</h3>
              <p className={s.colText}>{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── DEPLOYMENT ── */}
      <section id="how-it-works" className={`${s.wrap} ${s.sec}`} style={{ scrollMarginTop: 80 }}>
        <div className={s.secHead}>
          <span className={`${s.tag} ${s.sectionTag}`}>How deployment works</span>
          <RevealHeading className={s.h2} segments={[{ text: 'Live in weeks,' }, { text: 'not semesters.', className: s.fade }]} />
        </div>
        <ol className={s.cols3} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {DEPLOYMENT.map((step, i) => (
            <li key={step.title} className={s.col}>
              <div className={s.stepHead}>
                <span className={s.stepNum}>Step {String(i + 1).padStart(2, '0')}</span>
                <span className={s.tag}>{step.when}</span>
              </div>
              <h3 className={s.colTitle}>{step.title}</h3>
              <p className={s.colText}>{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── FAQ ── */}
      <section className={`${s.wrap} ${s.sec} ${s.lastSec}`}>
        <div className={s.split}>
          <RevealHeading className={s.h2} segments={[{ text: 'Questions.' }]} />
          <Faq items={[FAQS.use, FAQS.data, FAQS.free]} />
        </div>
      </section>

      <SiteFooter />

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
      <CookieConsent />
    </main>
  );
}
