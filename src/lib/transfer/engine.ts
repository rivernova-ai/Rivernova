// Deterministic flagging rules. No AI, no network. Every threshold lives in rules.json.
import RULES from './rules.json';
import type { StudentRow } from './schema';

export type Severity = 'red' | 'yellow' | 'green';

export interface Reason {
  severity: Exclude<Severity, 'green'>;
  text: string;
  /** Within a severity, lower ranks first (deadlines before W/F before units...). */
  rank: number;
}

const RANK = { deadline: 0, wf: 1, units: 2, gpa: 3, ge: 4, contact: 5, prep: 6, adt: 7 } as const;

export interface Evaluated {
  row: StudentRow;
  status: Severity;
  reasons: Reason[];
  /** True when no rule could run because the file lacks every field they need. */
  noData: boolean;
  lastContact: Date | null;
  daysSinceContact: number | null;
  targetType: 'UC' | 'CSU' | null;
}

export const STATUS_LABEL: Record<Severity, string> = { red: 'Reach out', yellow: 'Watch', green: 'On track' };
const ORDER: Record<Severity, number> = { red: 0, yellow: 1, green: 2 };

// ── dates ────────────────────────────────────────────────────────────────────

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
};

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
const valid = (d: Date, y: number, m: number, day: number) =>
  d.getUTCFullYear() === y && d.getUTCMonth() === m && d.getUTCDate() === day;

/** Accepts 2026-10-02, Oct 2, October 2, 2026, 10/2/2026 and 10/2/26. No year → the as-of year. */
export function parseDate(raw: string | undefined, asOfYear: number): Date | null {
  const s = (raw ?? '').trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const [y, mo, d] = [+m[1], +m[2] - 1, +m[3]];
    const dt = utc(y, mo, d);
    return valid(dt, y, mo, d) ? dt : null;
  }

  m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (m) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : asOfYear;
    const [mo, d] = [+m[1] - 1, +m[2]];
    const dt = utc(y, mo, d);
    return valid(dt, y, mo, d) ? dt : null;
  }

  m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/);
  if (m) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, m[1].toLowerCase().startsWith('sept') ? 4 : 3)];
    if (mo === undefined) return null;
    const y = m[3] ? +m[3] : asOfYear;
    const d = +m[2];
    const dt = utc(y, mo, d);
    return valid(dt, y, mo, d) ? dt : null;
  }
  return null;
}

const DAY = 86_400_000;
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

export const AS_OF = parseDate(RULES.asOfDate, 2026)!;

// ── field helpers ────────────────────────────────────────────────────────────

const has = (v: string | undefined) => v !== undefined && v.trim() !== '';
const yn = (v: string | undefined): boolean | null => {
  if (!has(v)) return null;
  const t = v!.trim().toUpperCase();
  if (t === 'Y' || t === 'YES' || t === 'TRUE') return true;
  if (t === 'N' || t === 'NO' || t === 'FALSE') return false;
  return null;
};
const num = (v: string | undefined): number | null => {
  if (!has(v)) return null;
  const n = Number(v!.replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
const list = (v: string | undefined) => (v ?? '').split(/[;|]/).map(x => x.trim()).filter(Boolean);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmt1 = (n: number) => (Math.round(n * 100) / 100).toString();

function inferTargetType(row: StudentRow): 'UC' | 'CSU' | null {
  const t = (row.target_type ?? '').trim().toUpperCase();
  if (t === 'UC') return 'UC';
  if (t === 'CSU') return 'CSU';
  const c = (row.target_campus ?? '').trim();
  if (/^UC\b|^UCLA$|^UCSD$|university of california/i.test(c)) return 'UC';
  if (/\bCSU\b|cal state|california state|\bstate\b|^SJSU$|^SDSU$|cal poly/i.test(c)) return 'CSU';
  return null;
}

// ── rules ────────────────────────────────────────────────────────────────────

export function evaluate(row: StudentRow): Evaluated {
  const reasons: Reason[] = [];
  let ran = 0;
  const targetType = inferTargetType(row);
  const asOfYear = AS_OF.getUTCFullYear();

  // W / F courses (also feeds rule 1)
  const wf = list(row.courses_failed_withdrawn)
    .map(item => {
      const [course, grade] = item.split(':').map(x => x.trim());
      return { course, grade: (grade ?? '').toUpperCase() };
    })
    .filter(x => x.course && (x.grade === 'W' || x.grade === 'F'));

  // 1. Cal-GETC gap
  if (has(row.calgetc_areas_complete)) {
    ran++;
    const done = new Set(list(row.calgetc_areas_complete).map(a => a.toUpperCase()));
    const missing = RULES.geRequiredAreas.filter(a => !done.has(a.toUpperCase()));
    if (missing.length) {
      reasons.push({ severity: wf.length ? 'red' : 'yellow', rank: RANK.ge, text: `Missing Cal-GETC ${missing.join(', ')}` });
    }
  }

  // 2. Units
  const done = num(row.cc_units_completed);
  const inProg = num(row.units_in_progress);
  if (done !== null || inProg !== null) {
    ran++;
    const total = (done ?? 0) + (inProg ?? 0);
    const short = RULES.unitsTarget - total;
    if (short > 0) {
      const text = `${fmt1(total)} units completed or in progress, ${fmt1(short)} short of ${RULES.unitsTarget}`;
      reasons.push({ severity: short > RULES.unitsShortRedOver ? 'red' : 'yellow', rank: RANK.units, text });
    }
  }

  // 3. GPA
  const gpa = num(row.cum_gpa);
  if (gpa !== null && targetType) {
    ran++;
    const floor = targetType === 'UC' ? RULES.gpaFloorUC : RULES.gpaFloorCSU;
    if (gpa < floor) {
      reasons.push({ severity: 'red', rank: RANK.gpa, text: `GPA ${fmt1(gpa)}, below the ${targetType} minimum of ${floor.toFixed(1)}` });
    } else if (gpa <= floor + RULES.gpaWarnMargin + 1e-9) {
      reasons.push({ severity: 'yellow', rank: RANK.gpa, text: `GPA ${fmt1(gpa)}, within ${RULES.gpaWarnMargin} of the ${targetType} minimum of ${floor.toFixed(1)}` });
    }
  }

  // 4. W or F
  // A present-but-blank column means "no W/F", so the rule still counts as run.
  if (row.courses_failed_withdrawn !== undefined) {
    ran++;
    for (const x of wf) {
      reasons.push({ severity: 'red', rank: RANK.wf, text: x.grade === 'W' ? `Withdrew from ${x.course}` : `Failed ${x.course}` });
    }
  }

  // 5. Deadlines — only when the matching applied/filed field is N
  const soon = RULES.deadlineSoonDays;
  const until = (iso: string) => daysBetween(AS_OF, parseDate(iso, asOfYear)!);
  if (targetType === 'UC') {
    const appliedUc = yn(row.applied_uc);
    if (appliedUc !== null) {
      ran++;
      if (appliedUc === false) {
        const d = until(RULES.deadlines.uc_app);
        if (d < 0) reasons.push({ severity: 'red', rank: RANK.deadline, text: 'UC application deadline passed, not applied' });
        else if (d <= soon) reasons.push({ severity: 'yellow', rank: RANK.deadline, text: `UC application due in ${plural(d, 'day')}, not applied` });
      }
    }
    const tag = yn(row.tag_filed);
    if (tag !== null) {
      ran++;
      if (tag === false) {
        const d = until(RULES.deadlines.uc_tag);
        if (d < 0) reasons.push({ severity: 'yellow', rank: RANK.deadline, text: 'TAG deadline passed, not filed' });
        else if (d <= soon) reasons.push({ severity: 'yellow', rank: RANK.deadline, text: `TAG due in ${plural(d, 'day')}, not filed` });
      }
    }
  } else if (targetType === 'CSU') {
    const appliedCsu = yn(row.applied_csu);
    if (appliedCsu !== null) {
      ran++;
      if (appliedCsu === false) {
        const d = until(RULES.deadlines.csu_app);
        if (d < 0) reasons.push({ severity: 'red', rank: RANK.deadline, text: 'CSU application deadline passed, not applied' });
        else if (d <= soon) reasons.push({ severity: 'yellow', rank: RANK.deadline, text: `CSU application due in ${plural(d, 'day')}, not applied` });
      }
    }
  }

  // 6. No counselor contact
  const lastContact = parseDate(row.last_contact, asOfYear);
  let daysSinceContact: number | null = null;
  if (lastContact) {
    ran++;
    daysSinceContact = daysBetween(lastContact, AS_OF);
    if (daysSinceContact > RULES.noContactRedDays) {
      reasons.push({ severity: 'red', rank: RANK.contact, text: `No counselor contact in ${daysSinceContact} days` });
    } else if (daysSinceContact > RULES.noContactYellowDays) {
      reasons.push({ severity: 'yellow', rank: RANK.contact, text: `No counselor contact in ${daysSinceContact} days` });
    }
  }

  // 7. Major prep
  const prep = yn(row.major_prep_complete);
  if (prep !== null) {
    ran++;
    if (prep === false) reasons.push({ severity: 'yellow', rank: RANK.prep, text: 'Major prep incomplete' });
  }

  // 8. Course not on the ADT list
  if (has(row.courses_in_progress)) {
    ran++;
    for (const c of list(row.courses_in_progress)) {
      if (/not on adt list/i.test(c)) {
        const course = c.replace(/\(.*?\)/g, '').replace(/not on adt list/i, '').replace(/[-–,:]+\s*$/, '').trim();
        reasons.push({ severity: 'yellow', rank: RANK.adt, text: `Enrolled in ${course || c}, not on ADT list` });
      }
    }
  }

  reasons.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.rank - b.rank);
  const status: Severity = reasons.some(r => r.severity === 'red')
    ? 'red'
    : reasons.length ? 'yellow' : 'green';

  return { row, status, reasons, noData: ran === 0, lastContact, daysSinceContact, targetType };
}

export function evaluateAll(rows: StudentRow[]): Evaluated[] {
  return rows
    .map(evaluate)
    .sort((a, b) =>
      ORDER[a.status] - ORDER[b.status] ||
      reasonsWeight(b) - reasonsWeight(a) ||
      (a.row.name ?? '').localeCompare(b.row.name ?? ''),
    );
}

const reasonsWeight = (e: Evaluated) =>
  e.reasons.filter(r => r.severity === 'red').length * 10 + e.reasons.length;

export const RULES_CONFIG = RULES;
