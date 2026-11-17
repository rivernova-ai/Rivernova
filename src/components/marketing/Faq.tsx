'use client';

import { useState } from 'react';
import s from './marketing.module.css';

export type FaqEntry = { q: string; a: string };

export const FAQS: Record<'free' | 'use' | 'data', FaqEntry> = {
  free: {
    q: 'Is it actually free for students?',
    a: 'Yes. We monetize through B2B enterprise licenses for universities & institutions, never student fees or school kickbacks.',
  },
  use: {
    q: 'How do universities & institutions use Rivernova?',
    a: 'Advisors use our zero-config dashboard to audit transcripts in 10 seconds, route impacted students into alternate majors, and track graduation ROI without replacing Slate or PeopleSoft.',
  },
  data: {
    q: 'How do you protect student data and FERPA compliance?',
    a: 'Our 6–8 week pilot requires zero student PII. Campus-wide rollouts operate under strict FERPA data-processing agreements with full SSO encryption.',
  },
};

function FaqItem({
  id,
  entry,
  open,
  dimmed,
  onToggle,
}: {
  id: string;
  entry: FaqEntry;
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
          <span className={s.qaText}>{entry.q}</span>
          <i aria-hidden className={s.qaIcon} />
        </button>
      </h3>
      <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} inert={!open} className={s.qaPanel}>
        <div>
          <p className={s.qaAnswer}>{entry.a}</p>
        </div>
      </div>
    </div>
  );
}

// Single-open accordion; the first question starts open.
export function Faq({ items, idPrefix = 'faq' }: { items: FaqEntry[]; idPrefix?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <div>
      {items.map((entry, i) => (
        <FaqItem
          key={entry.q}
          id={`${idPrefix}-${i}`}
          entry={entry}
          open={openIndex === i}
          dimmed={openIndex !== null && openIndex !== i}
          onToggle={() => setOpenIndex(o => (o === i ? null : i))}
        />
      ))}
    </div>
  );
}
