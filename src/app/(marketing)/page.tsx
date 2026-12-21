import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Navbar, DEMO_HREF } from '@/components/layout/Navbar';
import { CookieConsent } from '@/components/layout/CookieConsent';
import { RevealHeading } from '@/components/marketing/RevealHeading';
import { Reveal } from '@/components/marketing/Reveal';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { Faq } from '@/components/marketing/Faq';
import s from '@/components/marketing/marketing.module.css';
import l from '@/components/marketing/landing.module.css';

const SIGNALS = ['Deadlines', 'Requirements', 'Setbacks', 'Silence', 'Pathways'];

const STEPS = [
  { title: 'Export', tag: 'CSV · XLSX', desc: 'Pull the student list you already have. One row per student, any column names.' },
  { title: 'Flag', tag: 'Fixed rules', desc: 'Drop the file in. Every student is checked against your deadlines and requirements.' },
  { title: 'Call', tag: 'Reach out first', desc: 'Work the list from the top. Each student comes with the reason and a drafted note.' },
];

const GUARANTEES = [
  { title: 'No upload', desc: 'The export is opened by the browser on your computer. Rivernova never receives it.' },
  { title: 'Locked network', desc: 'The page’s security policy blocks every outbound connection once it has loaded.' },
  { title: 'Nothing stored', desc: 'Close the tab and the list is gone. No accounts, no database, no cache of student rows.' },
  { title: 'No integration', desc: 'No SSO, no API keys, no access to your student information system.' },
];

const QUESTIONS = [
  {
    q: 'Does student data get uploaded anywhere?',
    a: 'No. Your browser opens the file and reads it on your computer. The page is locked so it cannot make network requests, and nothing is kept when you close the tab.',
  },
  {
    q: 'What file do we need?',
    a: 'Any CSV or Excel export with one row per student. Common column names are matched automatically and you can map the rest. Missing columns are listed, never guessed.',
  },
  {
    q: 'Does IT need to install or connect anything?',
    a: 'No. Transfer Watch is a web page. There is no SSO, no API, and no connection to PeopleSoft, Banner, or any student system.',
  },
  {
    q: 'What happens in the 60-minute session?',
    a: 'We open Transfer Watch together with sample data, check the rules against your transfer calendar, and agree on what a pilot at your college should flag.',
  },
];

export default function Home() {
  return (
    <main className={s.page}>
      <Navbar />

      {/* ── HERO ── */}
      <section className={l.hero}>
        <div aria-hidden className={l.heroGlow} />
        <div aria-hidden className={l.heroGrid} />
        <div className={`${s.wrap} ${l.heroInner}`}>
          <RevealHeading
            as="h1"
            className={`${s.h1} ${l.heroTitle}`}
            segments={[{ text: 'Turn scattered student exports' }, { text: 'into solid executions.', className: s.fade }]}
          />

          <Reveal delay={250}>
            <p className={l.heroLede}>Rivernova makes institutional workflows easier.</p>
          </Reveal>

          <Reveal delay={350} className={l.heroActions}>
            <Link href="/transfer-watch" className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`}>
              Open Transfer Watch
              <ArrowRight className={s.arrow} size={18} strokeWidth={1.75} />
            </Link>
            <a href={DEMO_HREF} className={`${s.btn} ${s.btnQuiet} ${s.btnLarge}`}>
              Book a 60-min session
            </a>
          </Reveal>

          <Reveal delay={420}>
            <p className={l.heroNote}>Sample data built in · Runs in your browser · Nothing to install</p>
          </Reveal>
        </div>

        <Reveal delay={500} className={`${s.wrap} ${l.shotWrap}`}>
          <Link href="/transfer-watch" className={l.shot} aria-label="Open Transfer Watch">
            <Image
              src="/transfer-watch-preview.png"
              alt="Transfer Watch with sample data: students flagged Reach out, Watch, or On track, with one student's reasons and a drafted message open."
              width={2544}
              height={1784}
              sizes="(max-width: 1180px) 100vw, 1120px"
              priority
            />
          </Link>
          <div className={l.shotCaption}>
            <Link href="/transfer-watch" className={l.inlineLink}>
              Try it yourself <ArrowUpRight size={14} strokeWidth={1.75} />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── SIGNALS (ruled index) ── */}
      <section className={`${s.wrap} ${l.sec}`}>
        <div className={l.secHead}>
          <span className={s.tag}>What it reads</span>
          <RevealHeading className={`${s.h2} ${l.h2Wide}`} segments={[{ text: 'Five signals.' }, { text: 'One call list.', className: s.fade }]} />
        </div>
        <ol className={l.index}>
          {SIGNALS.map((word, i) => (
            <Reveal as="li" key={word} delay={i * 60} className={l.indexRow}>
              <span className={l.indexWord}>{word}</span>
              <span className={l.indexNum}>/0.{i + 1}</span>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className={`${s.wrap} ${l.sec}`} style={{ scrollMarginTop: 80 }}>
        <div className={l.secHead}>
          <span className={s.tag}>How it works</span>
          <RevealHeading className={`${s.h2} ${l.h2Wide}`} segments={[{ text: 'Three steps.' }]} />
        </div>
        <ol className={l.steps}>
          {STEPS.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 90} className={l.step}>
              <div className={l.stepTop}>
                <span className={l.stepNum}>0{i + 1}</span>
                <span className={l.stepTag}>{step.tag}</span>
              </div>
              <h3 className={l.stepTitle}>{step.title}</h3>
              <p className={l.stepDesc}>{step.desc}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── PRIVACY & IT (dark band) ── */}
      <section id="privacy-it" className={l.dark} style={{ scrollMarginTop: 64 }}>
        <div aria-hidden className={l.darkGlow} />
        <div className={`${s.wrap} ${l.darkInner}`}>
          <div className={l.darkHead}>
            <span className={l.darkTag}>Privacy &amp; IT</span>
            <RevealHeading
              className={`${s.h2} ${l.h2Wide} ${l.darkTitle}`}
              segments={[{ text: 'The data' }, { text: 'never leaves the room.', className: l.darkFade }]}
            />
            <Reveal>
              <p className={l.darkBody}>
                Transfer Watch is built so your IT team can say yes on the first read. The file is opened by the browser on
                your counselor’s computer. There is no server to send it to.
              </p>
            </Reveal>
          </div>

          <Reveal delay={120} className={l.log}>
            <div className={l.logHead}>
              <span>transfer-watch</span>
              <span>network</span>
            </div>
            <dl className={l.logBody}>
              <div><dt>Content-Security-Policy</dt><dd>connect-src &apos;none&apos;</dd></div>
              <div><dt>Requests after load</dt><dd>0</dd></div>
              <div><dt>Student rows uploaded</dt><dd>0</dd></div>
              <div><dt>Student data stored</dt><dd>none</dd></div>
            </dl>
            <p className={l.logFoot}>Load the page, turn off Wi-Fi. It keeps working.</p>
          </Reveal>

          <ul className={l.guarantees}>
            {GUARANTEES.map((g, i) => (
              <Reveal as="li" key={g.title} delay={i * 70} className={l.guarantee}>
                <h3>{g.title}</h3>
                <p>{g.desc}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className={`${s.wrap} ${l.sec}`}>
        <div className={s.split}>
          <RevealHeading className={s.h2} segments={[{ text: 'Before you' }, { text: 'ask IT.', className: s.fade }]} />
          <Faq items={QUESTIONS} idPrefix="landing-faq" />
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section className={`${s.wrap} ${l.sec} ${l.lastSec}`}>
        <Reveal className={l.cta}>
          <div aria-hidden className={l.ctaGlow} />
          <span className={l.ctaTag}>Pilot</span>
          <h2 className={l.ctaTitle}>Run A Pilot?</h2>
          <div className={l.ctaActions}>
            <a href={DEMO_HREF} className={`${s.btn} ${s.btnLarge} ${l.ctaPrimary}`}>
              Book a 60-min session
              <ArrowRight className={s.arrow} size={18} strokeWidth={1.75} />
            </a>
            <Link href="/transfer-watch" className={`${s.btn} ${s.btnLarge} ${l.ctaGhost}`}>
              Open Transfer Watch
            </Link>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
      <CookieConsent />
    </main>
  );
}
