import type { LeakKind } from '@/lib/transfer/engine';

// One quiet line icon per object type. 12px grid, 1.3 stroke, currentColor.

type GlyphKind = LeakKind | 'target' | 'student' | 'sis' | 'planner';

const PATHS: Record<GlyphKind, React.ReactNode> = {
  window: (
    <>
      <rect x="1.6" y="2.4" width="8.8" height="8" rx="1.6" />
      <path d="M1.6 5h8.8M4.2 1.2v2.2M7.8 1.2v2.2" />
    </>
  ),
  clock: (
    <>
      <circle cx="6" cy="6.4" r="4.4" />
      <path d="M6 4.2v2.4l1.6 1M4.6 1.2h2.8" />
    </>
  ),
  golden: (
    <>
      <rect x="2" y="1.6" width="8" height="8.8" rx="1.6" />
      <path d="M4.2 5.3l1.1 1.1 2.4-2.5M4.2 8.3h3.6" />
    </>
  ),
  pace: <path d="M1.4 9.4l3-3.2 2.2 1.8 4-4.6M8 3.4h2.6V6" />,
  ghost: (
    <>
      <circle cx="6" cy="4" r="2.1" strokeDasharray="1.6 1.2" />
      <path d="M2.2 10.4c.5-1.9 2-3 3.8-3s3.3 1.1 3.8 3" strokeDasharray="1.6 1.2" />
    </>
  ),
  target: (
    <>
      <path d="M1.4 4.6L6 1.8l4.6 2.8z" />
      <path d="M2.6 4.8v4.6M9.4 4.8v4.6M6 4.8v4.6M1.4 10.4h9.2" />
    </>
  ),
  student: (
    <>
      <circle cx="6" cy="4" r="2.1" />
      <path d="M2.2 10.4c.5-1.9 2-3 3.8-3s3.3 1.1 3.8 3" />
    </>
  ),
  sis: (
    <>
      <ellipse cx="6" cy="2.8" rx="4" ry="1.5" />
      <path d="M2 2.8v6.4c0 .8 1.8 1.5 4 1.5s4-.7 4-1.5V2.8M2 6c0 .8 1.8 1.5 4 1.5S10 6.8 10 6" />
    </>
  ),
  planner: (
    <>
      <rect x="1.4" y="1.4" width="5.8" height="7.4" rx="1.3" />
      <path d="M8.6 3.4h.6c.8 0 1.4.6 1.4 1.4v5c0 .8-.6 1.4-1.4 1.4H5.4c-.8 0-1.4-.6-1.4-1.4v-.6M3.4 4.2h2M3.4 6.2h2" />
    </>
  ),
};

export function Glyph({ kind, size = 12 }: { kind: GlyphKind; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[kind]}
    </svg>
  );
}
