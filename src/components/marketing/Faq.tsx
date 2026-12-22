'use client';

import { useState } from 'react';
import s from './marketing.module.css';

export type FaqEntry = { q: string; a: string };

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
