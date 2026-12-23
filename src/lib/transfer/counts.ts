// Every number on the page comes from here, off one filtered list, so the queue total always
// equals the sum of the status buckets. Pure functions: no React, no network.
import { LEAK_ORDER, notInTsp, type Item, type LeakKind, type Status } from './engine';

/** The summary tiles double as filters: one status bucket, or the Not in TSP yet group. */
export type BucketFilter = Status | 'notInTsp' | null;

export interface Filters {
  bucket: BucketFilter;
  leak: LeakKind | null;
  campus: string | null;
  query: string;
}

export const NO_FILTERS: Filters = { bucket: null, leak: null, campus: null, query: '' };

function passes(i: Item, f: Filters, sisLoaded: boolean, skip?: keyof Filters): boolean {
  const q = f.query.trim().toLowerCase();
  return (
    (skip === 'bucket' || f.bucket === null ||
      (f.bucket === 'notInTsp' ? notInTsp(i, sisLoaded) : i.status === f.bucket)) &&
    (skip === 'leak' || f.leak === null || i.flags.some(x => x.kind === f.leak)) &&
    (skip === 'campus' || f.campus === null || i.target === f.campus) &&
    (skip === 'query' || !q || [i.name, i.studentId, i.email, i.target, i.sis?.major].some(v => (v ?? '').toLowerCase().includes(q)))
  );
}

export interface Summary {
  /** The rows the queue shows. */
  results: Item[];
  /** Rows after the leak, campus and search filters, before a summary tile is picked. */
  base: Item[];
  /** Status buckets over `base`. red + yellow + green === base.length, always. */
  buckets: Record<Status, number>;
  /** Not yet marked contacted, per bucket, over `base`. */
  open: Record<Status, number>;
  /** Not in TSP yet, over `base`. */
  notInTsp: number;
  /** Leak pill counts: every filter except the leak filter. */
  leak: Record<LeakKind, number>;
  /** Target CSU pill counts: every filter except the campus filter. */
  campuses: [string, number][];
}

export function summarize(all: Item[], f: Filters, sisLoaded: boolean, contacted: Set<string> = new Set()): Summary {
  const base = all.filter(i => passes(i, f, sisLoaded, 'bucket'));
  const results = base.filter(i => passes(i, f, sisLoaded));

  const buckets: Record<Status, number> = { red: 0, yellow: 0, green: 0 };
  const open: Record<Status, number> = { red: 0, yellow: 0, green: 0 };
  let tsp = 0;
  for (const i of base) {
    buckets[i.status] += 1;
    if (!contacted.has(i.key)) open[i.status] += 1;
    if (notInTsp(i, sisLoaded)) tsp += 1;
  }

  const leak = Object.fromEntries(LEAK_ORDER.map(k => [k, 0])) as Record<LeakKind, number>;
  for (const i of all) {
    if (!passes(i, f, sisLoaded, 'leak')) continue;
    for (const k of new Set(i.flags.map(x => x.kind))) leak[k] += 1;
  }

  const c = new Map<string, number>();
  for (const i of all) if (i.target && passes(i, f, sisLoaded, 'campus')) c.set(i.target, (c.get(i.target) ?? 0) + 1);
  const campuses = [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  return { results, base, buckets, open, notInTsp: tsp, leak, campuses };
}

/** The invariants the page relies on. Returns the broken ones; empty means the counts add up. */
export function countProblems(s: Summary, f: Filters): string[] {
  const out: string[] = [];
  const sum = s.buckets.red + s.buckets.yellow + s.buckets.green;
  if (sum !== s.base.length) out.push(`buckets ${sum} != rows ${s.base.length}`);
  if (f.bucket === null && s.results.length !== sum) out.push(`queue ${s.results.length} != buckets ${sum}`);
  if (f.bucket && f.bucket !== 'notInTsp' && s.results.length !== s.buckets[f.bucket]) out.push(`queue ${s.results.length} != ${f.bucket} ${s.buckets[f.bucket]}`);
  if (f.bucket === 'notInTsp' && s.results.length !== s.notInTsp) out.push(`queue ${s.results.length} != not in TSP ${s.notInTsp}`);
  return out;
}
