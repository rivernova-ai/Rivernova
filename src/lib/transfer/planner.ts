// CSU Transfer Planner "Community College Standard CSV Export - TSP", read in the browser and
// joined to the SIS export: normalized email first, then normalized full name + date of birth,
// then CCID when the Planner row has one. Nothing here makes a network request.
import { normalizeHeader, type PlannerInfo, type StudentRow } from './schema';

/**
 * The standard export's data points (Liaison help center): First Name, Last Name, Email Address,
 * Date of Birth, CCID, Expected Transfer Date, CSU University, TSP Program, TSP Enrollment Date,
 * Current TSP Status, Primary Community College, Expected CC Start. No courses, units or GPA.
 */
export const PLANNER_FIELDS = [
  'first_name', 'last_name', 'email', 'dob', 'ccid', 'expected_transfer', 'csu_university', 'tsp_program',
  'tsp_enrollment_date', 'tsp_status', 'primary_cc', 'expected_cc_start',
] as const;
export type PlannerField = (typeof PLANNER_FIELDS)[number];

export const PLANNER_LABELS: Record<PlannerField, string> = {
  first_name: 'First Name',
  last_name: 'Last Name',
  email: 'Email Address',
  dob: 'Date of Birth',
  ccid: 'CCID',
  expected_transfer: 'Expected Transfer Date',
  csu_university: 'CSU University',
  tsp_program: 'TSP Program',
  tsp_enrollment_date: 'TSP Enrollment Date',
  tsp_status: 'Current TSP Status',
  primary_cc: 'Primary Community College',
  expected_cc_start: 'Expected CC Start',
};

const ALIASES: Record<PlannerField, string[]> = {
  first_name: ['firstname', 'givenname', 'first'],
  last_name: ['lastname', 'surname', 'familyname', 'last'],
  email: ['emailaddress', 'email', 'studentemail'],
  dob: ['dateofbirth', 'dob', 'birthdate'],
  ccid: ['ccid', 'collegeid', 'communitycollegeid', 'ccstudentid'],
  expected_transfer: ['expectedtransferdate', 'expectedtransfer', 'expectedtransferterm'],
  csu_university: ['csuuniversity', 'csucampus', 'csu', 'university', 'tspcampus'],
  tsp_program: ['tspprogram', 'tspmajor'],
  tsp_enrollment_date: ['tspenrollmentdate', 'tspenrolldate', 'tspsignupdate'],
  tsp_status: ['currenttspstatus', 'tspstatus'],
  primary_cc: ['primarycommunitycollege', 'primarycollege', 'communitycollege'],
  expected_cc_start: ['expectedccstart', 'ccstart', 'expectedccstartterm', 'ccstartterm'],
};

const LOOKUP = new Map<string, PlannerField>();
for (const f of PLANNER_FIELDS) for (const a of ALIASES[f]) LOOKUP.set(a, f);

export const matchPlannerField = (h: string): PlannerField | null => LOOKUP.get(normalizeHeader(h)) ?? null;

export type PlannerMapping = Partial<Record<PlannerField, number>>;

export function autoMapPlanner(headers: string[]): PlannerMapping {
  const m: PlannerMapping = {};
  headers.forEach((h, i) => {
    const f = matchPlannerField(h);
    if (f && m[f] === undefined) m[f] = i;
  });
  return m;
}

/** Columns only the Planner export has. Two or more → the file is the Planner export. */
const PLANNER_ONLY: PlannerField[] = ['tsp_status', 'tsp_enrollment_date', 'expected_cc_start', 'csu_university', 'primary_cc', 'expected_transfer', 'tsp_program'];

export function looksLikePlanner(headers: string[]): boolean {
  const m = autoMapPlanner(headers);
  return PLANNER_ONLY.filter(f => m[f] !== undefined).length >= 2;
}

/** A Planner file needs at least one way to join: email, name + DOB, or CCID. */
export function plannerCanMatch(m: PlannerMapping): boolean {
  return m.email !== undefined || m.ccid !== undefined || (m.first_name !== undefined && m.last_name !== undefined && m.dob !== undefined);
}

export type PlannerRow = Partial<Record<PlannerField, string>> & { _row: number };

export function applyPlannerMapping(rows: string[][], m: PlannerMapping): PlannerRow[] {
  return rows
    .map((cells, i) => {
      const r: PlannerRow = { _row: i };
      for (const f of PLANNER_FIELDS) {
        const idx = m[f];
        if (idx !== undefined) r[f] = (cells[idx] ?? '').trim();
      }
      return r;
    })
    .filter(r => PLANNER_FIELDS.some(f => r[f]));
}

export const plannerName = (p: PlannerRow) => [p.first_name, p.last_name].filter(Boolean).join(' ');

// ── join ─────────────────────────────────────────────────────────────────────

export type MatchMethod = 'email' | 'name_dob' | 'id';
export const MATCH_LABEL: Record<MatchMethod, string> = { email: 'Email', name_dob: 'Name + date of birth', id: 'CCID' };

export interface PlannerMatch { rec: PlannerRow; method: MatchMethod }

const normEmail = (v?: string) => (v ?? '').trim().toLowerCase();
/** Accents, case, spaces, hyphens and apostrophes don't matter: "José O'Neil" = "jose oneil". */
const normName = (v?: string) =>
  (v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
/** IDs compare without punctuation, case or leading zeros: "0012345" matches "12345". */
const normId = (v?: string) => (v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^0+(?=\d)/, '');

/** Dates of birth in any common format → YYYY-MM-DD. Two-digit years resolve to the past. */
export function normDob(raw?: string): string {
  const s = (raw ?? '').trim();
  if (!s) return '';
  let y: number, mo: number, d: number;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) {
    [mo, d] = [+m[1], +m[2]];
    y = m[3].length === 4 ? +m[3] : 2000 + +m[3];
    if (m[3].length === 2 && y > new Date().getFullYear()) y -= 100;
  } else return '';
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
  return dt.toISOString().slice(0, 10);
}

const nameDobKey = (first: string, last: string, dob: string) =>
  first && last && dob ? `${normName(first)}|${normName(last)}|${dob}` : '';

/** A SIS row's first and last name: its own columns, else the first and last word of the full name. */
function sisFirstLast(r: StudentRow): [string, string] {
  if (r.first_name || r.last_name) return [r.first_name ?? '', r.last_name ?? ''];
  const words = (r.name ?? '').trim().split(/\s+/).filter(Boolean);
  return words.length >= 2 ? [words[0], words[words.length - 1]] : ['', ''];
}

export interface MatchResult {
  /** SIS _row → its Planner record and how it joined. */
  bySis: Map<number, PlannerMatch>;
  counts: Record<MatchMethod, number>;
  /** Planner rows with no SIS row. */
  plannerOnly: PlannerRow[];
}

export function matchPlanner(sis: StudentRow[], planner: PlannerRow[]): MatchResult {
  const byEmail = new Map<string, PlannerRow>();
  const byNameDob = new Map<string, PlannerRow>();
  const byId = new Map<string, PlannerRow>();
  for (const p of planner) {
    const em = normEmail(p.email);
    if (em && !byEmail.has(em)) byEmail.set(em, p);
    const key = nameDobKey(p.first_name ?? '', p.last_name ?? '', normDob(p.dob));
    if (key && !byNameDob.has(key)) byNameDob.set(key, p);
    const id = normId(p.ccid);
    if (id && !byId.has(id)) byId.set(id, p);
  }

  const used = new Set<number>();
  const bySis = new Map<number, PlannerMatch>();
  const counts: Record<MatchMethod, number> = { email: 0, name_dob: 0, id: 0 };
  const take = (r: StudentRow, p: PlannerRow | undefined, method: MatchMethod) => {
    if (!p || used.has(p._row)) return;
    used.add(p._row);
    bySis.set(r._row, { rec: p, method });
    counts[method] += 1;
  };

  // One key at a time across the whole file, so a weaker key never takes a record a stronger key would.
  for (const r of sis) { const em = normEmail(r.email); if (em) take(r, byEmail.get(em), 'email'); }
  for (const r of sis) {
    if (bySis.has(r._row)) continue;
    const [first, last] = sisFirstLast(r);
    const key = nameDobKey(first, last, normDob(r.dob));
    if (key) take(r, byNameDob.get(key), 'name_dob');
  }
  for (const r of sis) {
    if (bySis.has(r._row)) continue;
    const id = normId(r.student_id);
    if (id) take(r, byId.get(id), 'id');
  }

  return { bySis, counts, plannerOnly: planner.filter(p => !used.has(p._row)) };
}

/** "Active", "Enrolled", "Signed" → true; "Withdrawn", "Inactive", "Not enrolled" → false. */
export function tspActive(status?: string): boolean | null {
  const t = (status ?? '').trim().toLowerCase();
  if (!t) return null;
  if (/not\s*active|inactive|withdr|cancel|not\s*enrolled|declin|expired|released|^none$|^no$|^n$/.test(t)) return false;
  if (/active|enrolled|signed|accepted|complete|confirmed|^y(es)?$/.test(t)) return true;
  return null;
}

// ── merge ────────────────────────────────────────────────────────────────────

/** Row ids for students who exist only in the Planner, clear of any SIS row index. */
export const PLANNER_ROW_BASE = 1_000_000;

const infoFor = (p: PlannerRow, method: MatchMethod | null): PlannerInfo => ({
  status: p.tsp_status ?? '',
  active: tspActive(p.tsp_status),
  university: p.csu_university ?? '',
  program: p.tsp_program ?? '',
  enrolled: p.tsp_enrollment_date ?? '',
  expectedTransfer: p.expected_transfer ?? '',
  method,
});

/** A student known only from the Planner. TSP is for first-time freshmen, so they join that cohort. */
const fromPlanner = (p: PlannerRow, origin: 'planner' | 'planner-unmatched'): StudentRow => ({
  _row: PLANNER_ROW_BASE + p._row,
  origin,
  name: plannerName(p) || undefined,
  first_name: p.first_name,
  last_name: p.last_name,
  email: p.email,
  dob: p.dob,
  student_id: p.ccid,
  major: p.tsp_program,
  target_campus: p.csu_university,
  target_type: p.csu_university ? 'CSU' : undefined,
  first_time_freshman: 'Y',
  planner: infoFor(p, null),
});

export interface Merged {
  rows: StudentRow[];
  /** Join results when both files are loaded. */
  match: MatchResult | null;
}

/**
 * One list of students from whichever files are loaded. With both, each SIS row carries its
 * Planner record (or null), blanks are filled from the Planner (the SIS value wins), and Planner
 * students missing from the SIS export are kept so they can be checked.
 */
export function mergeSources(sis: StudentRow[] | null, planner: PlannerRow[] | null): Merged {
  if (!planner) return { rows: (sis ?? []).map((r): StudentRow => ({ ...r, origin: 'sis' })), match: null };
  if (!sis) return { rows: planner.map(p => fromPlanner(p, 'planner')), match: null };

  const match = matchPlanner(sis, planner);
  const rows = sis.map((r): StudentRow => {
    const m = match.bySis.get(r._row);
    if (!m) return { ...r, origin: 'sis', planner: null };
    const p = m.rec;
    const out: StudentRow = { ...r, origin: 'sis', planner: infoFor(p, m.method) };
    if (!out.major && p.tsp_program) out.major = p.tsp_program;
    if (!out.target_campus && p.csu_university) {
      out.target_campus = p.csu_university;
      if (!out.target_type) out.target_type = 'CSU';
    }
    if (!out.email && p.email) out.email = p.email;
    return out;
  });
  return { rows: [...rows, ...match.plannerOnly.map(p => fromPlanner(p, 'planner-unmatched'))], match };
}
