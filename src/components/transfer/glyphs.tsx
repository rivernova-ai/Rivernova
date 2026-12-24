import type { LinkKind } from '@/lib/transfer/engine';

// One quiet line icon per object type. 12px grid, 1.3 stroke, currentColor.

type GlyphKind = LinkKind | 'target' | 'student';

const PATHS: Record<GlyphKind, React.ReactNode> = {
  deadline: (
    <>
      <rect x="1.6" y="2.4" width="8.8" height="8" rx="1.6" />
      <path d="M1.6 5h8.8M4.2 1.2v2.2M7.8 1.2v2.2" />
    </>
  ),
  course: (
    <path d="M6 3.2C5.2 2.5 4 2.2 1.8 2.2v7.4c2.2 0 3.4.3 4.2 1 .8-.7 2-1 4.2-1V2.2C8 2.2 6.8 2.5 6 3.2zM6 3.2v7.4" />
  ),
  requirement: (
    <>
      <rect x="2" y="1.6" width="8" height="8.8" rx="1.6" />
      <path d="M4.2 5.3l1.1 1.1 2.4-2.5M4.2 8.3h3.6" />
    </>
  ),
  pathway: (
    <>
      <circle cx="2.8" cy="9.2" r="1.3" />
      <circle cx="9.2" cy="2.8" r="1.3" />
      <path d="M4.1 9.2h3.2a1.6 1.6 0 000-3.2H4.7a1.6 1.6 0 010-3.2h3.2" />
    </>
  ),
  checkin: (
    <path d="M2 3.3c0-.7.6-1.3 1.3-1.3h5.4c.7 0 1.3.6 1.3 1.3v3.4c0 .7-.6 1.3-1.3 1.3H5.4L3.2 9.8V8h0c-.7 0-1.2-.6-1.2-1.3z" />
  ),
  support: <path d="M6 1.4l3.8 1.5v3c0 2.3-1.6 4-3.8 4.7-2.2-.7-3.8-2.4-3.8-4.7v-3z" />,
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
