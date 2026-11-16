'use client';

import { useEffect, useRef, useState } from 'react';
import s from './marketing.module.css';

export type Segment = { text: string; className?: string };

// Heading whose words rise into place the first time it scrolls into view.
export function RevealHeading({
  segments,
  className,
  as: Tag = 'h2',
}: {
  segments: Segment[];
  className: string;
  as?: 'h1' | 'h2';
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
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
