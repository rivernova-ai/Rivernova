// Deterministic flagging rules. No AI, no network. Every threshold lives in rules.json.
import RULES from './rules.json';
import type { StudentRow } from './schema';

/** Severity of one reason. */
export type Severity = 'red' | 'yellow';
/** A student's overall status. "unknown" = not enough data to call them on track. */
export type Status = 'red' | 'yellow' | 'unknown' | 'green';

/** What a flag links the student to: a typed object (a deadline, a course...) in a given state. */
export type LinkKind = 'deadline' | 'course' | 'requirement' | 'pathway' | 'checkin' | 'support';
export const LINK_ORDER: LinkKind[] = ['deadline', 'course', 'requirement', 'pathway', 'checkin', 'support'];
export const LINK_LABEL: Record<LinkKind, string> = {
  deadline: 'Deadlines', course: 'Courses', requirement: 'Requirements', pathway: 'Pathways', checkin: 'Check-ins', support: 'Support',
};

export interface Reason {
  severity: Severity;
  /** Link type, linked object and its state, e.g. course · "CHEM 1B" · "Failed (F)". */
  kind: LinkKind;
  object: string;
  state: string;
  /** For the counselor: names the fact, e.g. "Withdrew from MATH 1B". */
  text: string;
  /** For the student: one plain sentence used in the draft nudge. */
  ask: string;
  /** Within a severity, lower ranks first (deadlines before W/F before units...). */
  rank: number;
}

/** "MATH 1B:W", "MATH 1B (W)", "MATH 1B - W", "MATH 1B W" → course + grade. */
const WF_PATTERN = /^(.*?\S)\s*(?:[:\-–]\s*|\(\s*|\s+)([WF])\s*\)?$/i;

const RANK = { tsp: 0, deadline: 0, wf: 1, units: 2, gpa: 3, ge: 4, contact: 5, aid: 6, prep: 7, adt: 8 } as const;

/** freshman = first-semester / 0–15-unit student (CSU TSP cohort); transfer = everyone else. */
export type Cohort = 'freshman' | 'transfer';

export interface Evaluated {
  row: StudentRow;
  status: Status;
  reasons: Reason[];
  /** Core facts this row doesn't have, e.g. ["GPA", "units"]. */
  missing: string[];
  /** True when no rule could run at all. */
  noData: boolean;
  lastContact: Date | null;
  daysSinceContact: number | null;
  targetType: 'UC' | 'CSU' | null;
  cohort: Cohort;
}

export const STATUS_LABEL: Record<Status, string> = {
  red: 'Reach out', yellow: 'Watch', unknown: 'Check file', green: 'On track',
};
const ORDER: Record<Status, number> = { red: 0, yellow: 1, unknown: 2, green: 3 };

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

/** The fixed date the bundled sample was written against (keeps the demo's results stable). */
export const SAMPLE_AS_OF = parseDate(RULES.asOfDate, 2026)!;

/** Today's date at midnight UTC, for real exports. */
export function todayUtc(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}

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
const joinAnd = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

function inferTargetType(row: StudentRow): 'UC' | 'CSU' | null {
  const t = (row.target_type ?? '').trim().toUpperCase();
  if (t === 'UC') return 'UC';
  if (t === 'CSU') return 'CSU';
  const c = (row.target_campus ?? '').trim();
  if (/^UC\b|^UCLA$|^UCSD$|university of california/i.test(c)) return 'UC';
  if (/\bCSU\b|cal state|california state|\bstate\b|^SJSU$|^SDSU$|cal poly/i.test(c)) return 'CSU';
  return null;
}

/** TAG is offered only at some UC campuses (not UC Berkeley, UCLA or UC San Diego). */
function campusOffersTag(campus: string | undefined): boolean {
  const c = (campus ?? '').toLowerCase();
  return RULES.tagCampusKeywords.some(k => c.includes(k));
}

/** CSU TSP signup: from the Planner when it's loaded (a record means they signed up), else the SIS column. */
type TspState = 'active' | 'withdrawn' | 'unreadable' | 'none' | 'unknown';
function tspState(row: StudentRow): TspState {
  if (row.planner === undefined) {
    const v = yn(row.tsp_signed_up);
    return v === true ? 'active' : v === false ? 'none' : 'unknown';
  }
  if (row.planner === null) return 'none';
  if (row.planner.active === true) return 'active';
  if (row.planner.active === false) return 'withdrawn';
  return row.planner.status.trim() ? 'unreadable' : 'unknown';
}

/** CSU TSP status in words, for the record and the CSV. */
export function tspLabel(row: StudentRow): string {
  if (row.planner) return row.planner.status.trim() || 'In the Planner, no status';
  if (row.planner === null) return 'Not in the Planner';
  const v = yn(row.tsp_signed_up);
  return v === true ? 'Signed up' : v === false ? 'Not signed up' : '';
}

// ── rules ────────────────────────────────────────────────────────────────────

export function evaluate(row: StudentRow, asOf: Date = todayUtc()): Evaluated {
  const reasons: Reason[] = [];
  const missing: string[] = [];
  let ran = 0;
  const targetType = inferTargetType(row);
  const asOfYear = asOf.getUTCFullYear();
  const push = (r: Reason) => reasons.push(r);

  // Cohort: the file says first-time freshman, or (no such column) the student has few units and
  // has not applied to transfer yet. Freshmen skip transfer-only rules (60 units, Cal-GETC, app deadlines).
  const unitsDone = num(row.cc_units_completed);
  const inProg = num(row.units_in_progress);
  const totalUnits = unitsDone === null && inProg === null ? null : (unitsDone ?? 0) + (inProg ?? 0);
  const ftf = yn(row.first_time_freshman);
  const appliedAny = yn(row.applied_csu) === true || yn(row.applied_uc) === true;
  const cohort: Cohort =
    ftf === true || (ftf === null && totalUnits !== null && totalUnits <= RULES.freshmanMaxUnits && !appliedAny)
      ? 'freshman'
      : 'transfer';
  const transfer = cohort === 'transfer';

  // W / F courses (also feeds rule 1)
  const wf: { course: string; grade: 'W' | 'F' }[] = [];
  const unreadWf: string[] = [];
  for (const item of list(row.courses_failed_withdrawn)) {
    const m = item.match(WF_PATTERN);
    if (m) wf.push({ course: m[1].trim(), grade: m[2].toUpperCase() as 'W' | 'F' });
    else unreadWf.push(item);
  }

  // 1. Cal-GETC gap (transfer students only; not expected yet for freshmen)
  if (transfer && has(row.calgetc_areas_complete)) {
    ran++;
    const done = new Set(list(row.calgetc_areas_complete).map(a => a.toUpperCase()));
    const gaps = RULES.geRequiredAreas.filter(a => !done.has(a.toUpperCase()));
    if (gaps.length) {
      push({
        severity: wf.length ? 'red' : 'yellow', rank: RANK.ge,
        kind: 'requirement', object: `Cal-GETC ${gaps.join(', ')}`, state: `${plural(gaps.length, 'area')} open`,
        text: `Missing Cal-GETC ${gaps.join(', ')}`,
        ask: `You still need Cal-GETC ${gaps.length === 1 ? 'area' : 'areas'} ${joinAnd(gaps)}, and we want to make sure they fit your plan.`,
      });
    }
  } else if (transfer) missing.push('Cal-GETC areas');

  // 2. Units (transfer students only; freshmen are measured against the TSP window instead)
  if (!transfer) { if (totalUnits !== null) ran++; else missing.push('units'); }
  else if (totalUnits !== null) {
    ran++;
    const total = totalUnits;
    const short = RULES.unitsTarget - total;
    if (short > 0) {
      push({
        severity: short > RULES.unitsShortRedOver ? 'red' : 'yellow', rank: RANK.units,
        kind: 'requirement', object: `${RULES.unitsTarget} transferable units`, state: `${fmt1(total)} done, ${fmt1(short)} short`,
        text: `${fmt1(total)} units completed or in progress, ${fmt1(short)} short of ${RULES.unitsTarget}`,
        ask: `You have ${fmt1(total)} units done or in progress, and transfer usually needs ${RULES.unitsTarget}. Let's map out the rest.`,
      });
    }
  } else missing.push('units');

  // 3. GPA
  const gpa = num(row.cum_gpa);
  if (gpa === null) { if (transfer) missing.push('GPA'); }
  else if (!targetType) { if (transfer) missing.push('UC or CSU target'); }
  else {
    ran++;
    const floor = targetType === 'UC' ? RULES.gpaFloorUC : RULES.gpaFloorCSU;
    if (gpa < floor) {
      push({
        severity: 'red', rank: RANK.gpa,
        kind: 'requirement', object: `${targetType} GPA minimum ${floor.toFixed(1)}`, state: `GPA ${fmt1(gpa)}, below`,
        text: `GPA ${fmt1(gpa)}, below the ${targetType} minimum of ${floor.toFixed(1)}`,
        ask: `Your GPA is below the ${targetType} transfer minimum, and we'd like to talk through options.`,
      });
    } else if (gpa <= floor + RULES.gpaWarnMargin + 1e-9) {
      push({
        severity: 'yellow', rank: RANK.gpa,
        kind: 'requirement', object: `${targetType} GPA minimum ${floor.toFixed(1)}`, state: `GPA ${fmt1(gpa)}, close`,
        text: `GPA ${fmt1(gpa)}, within ${RULES.gpaWarnMargin} of the ${targetType} minimum of ${floor.toFixed(1)}`,
        ask: `Your GPA is close to the ${targetType} transfer minimum, so this term's grades matter.`,
      });
    }
  }

  // 4. W or F — a present-but-blank column means "none", so the rule still counts as run.
  if (row.courses_failed_withdrawn !== undefined) {
    ran++;
    for (const x of wf) {
      push(x.grade === 'W'
        ? { severity: 'red', rank: RANK.wf, kind: 'course', object: x.course, state: 'Withdrew (W)', text: `Withdrew from ${x.course}`, ask: `We saw a W in ${x.course} and want to check how it affects your transfer plan.` }
        : { severity: 'red', rank: RANK.wf, kind: 'course', object: x.course, state: 'Failed (F)', text: `Failed ${x.course}`, ask: `We saw ${x.course} didn't go as planned and want to help you adjust your transfer plan.` });
    }
    // Never silently drop a W/F entry we can't read: surface it for a human to check.
    for (const item of unreadWf) {
      push({
        severity: 'yellow', rank: RANK.wf,
        kind: 'course', object: item, state: 'Unreadable entry',
        text: `Couldn't read "${item}" in failed / withdrawn courses`,
        ask: 'We want to double-check one of your courses with you.',
      });
    }
  }

  // 5. Deadlines — only when the matching applied/filed field is N
  const soon = RULES.deadlineSoonDays;
  const until = (iso: string) => daysBetween(asOf, parseDate(iso, asOfYear)!);
  if (transfer && targetType === 'UC') {
    const appliedUc = yn(row.applied_uc);
    if (appliedUc !== null) {
      ran++;
      if (appliedUc === false) {
        const d = until(RULES.deadlines.uc_app);
        if (d < 0) push({ severity: 'red', rank: RANK.deadline, kind: 'deadline', object: 'UC application', state: 'Passed, not applied', text: 'UC application deadline passed, not applied', ask: "The UC application deadline has passed and we don't see an application from you. Let's talk about your options." });
        else if (d <= soon) push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'UC application', state: `Due in ${plural(d, 'day')}`, text: `UC application due in ${plural(d, 'day')}, not applied`, ask: `Your UC application is due in ${plural(d, 'day')}.` });
      }
    }
    // TAG: only for campuses that offer it.
    const tag = yn(row.tag_filed);
    if (tag !== null && campusOffersTag(row.target_campus)) {
      ran++;
      if (tag === false) {
        const d = until(RULES.deadlines.uc_tag);
        if (d < 0) push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'UC TAG', state: 'Passed, not filed', text: 'TAG deadline passed, not filed', ask: "The TAG deadline for this year has passed and we don't see one on file. Let's plan your next step." });
        else if (d <= soon) push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'UC TAG', state: `Due in ${plural(d, 'day')}`, text: `TAG due in ${plural(d, 'day')}, not filed`, ask: `Your TAG is due in ${plural(d, 'day')}.` });
      }
    }
  } else if (transfer && targetType === 'CSU') {
    const appliedCsu = yn(row.applied_csu);
    if (appliedCsu !== null) {
      ran++;
      if (appliedCsu === false) {
        const d = until(RULES.deadlines.csu_app);
        if (d < 0) push({ severity: 'red', rank: RANK.deadline, kind: 'deadline', object: 'CSU application', state: 'Passed, not applied', text: 'CSU application deadline passed, not applied', ask: "The CSU application deadline has passed and we don't see an application from you. Let's talk about your options." });
        else if (d <= soon) push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'CSU application', state: `Due in ${plural(d, 'day')}`, text: `CSU application due in ${plural(d, 'day')}, not applied`, ask: `Your CSU application is due in ${plural(d, 'day')}.` });
      }
    }
  }

  // 5b. Supplemental application — only if the file has the column.
  const supp = yn(row.supplemental_submitted);
  if (supp !== null) {
    ran++;
    if (supp === false) {
      if (targetType === 'UC') {
        const d = until(RULES.deadlines.uc_supplemental);
        if (d < 0) push({ severity: 'red', rank: RANK.deadline, kind: 'deadline', object: 'Supplemental application', state: 'Passed, not submitted', text: 'Supplemental deadline passed, not submitted', ask: "The supplemental deadline has passed and we don't see yours. Let's check what you can still do." });
        else if (d <= soon) push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'Supplemental application', state: `Due in ${plural(d, 'day')}`, text: `Supplemental due in ${plural(d, 'day')}, not submitted`, ask: `Your supplemental application is due in ${plural(d, 'day')}.` });
        else push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'Supplemental application', state: 'Not submitted', text: 'Supplemental application not submitted', ask: "We don't see your supplemental application yet." });
      } else {
        push({ severity: 'yellow', rank: RANK.deadline, kind: 'deadline', object: 'Supplemental application', state: 'Not submitted', text: 'Supplemental application not submitted', ask: "We don't see your supplemental application yet." });
      }
    }
  }

  // 5c. CSU Transfer Success Pathway. With the CSU Transfer Planner loaded, the Planner is the
  // record of who signed up; otherwise the SIS export's own column. Thresholds are placeholders.
  const tsp = tspState(row);
  if (tsp === 'withdrawn' || tsp === 'unreadable') {
    ran++;
    const st = row.planner!.status.trim();
    push(tsp === 'withdrawn'
      ? { severity: 'yellow', rank: RANK.tsp, kind: 'pathway', object: 'CSU Transfer Success Pathway', state: `${st} in the Planner`, text: `CSU TSP status is ${st} in the Planner`, ask: 'We saw your CSU Transfer Success Pathway status changed, and we want to check your transfer plan with you.' }
      : { severity: 'yellow', rank: RANK.tsp, kind: 'pathway', object: 'CSU Transfer Success Pathway', state: 'Unreadable status', text: `Couldn't read the TSP status "${st}" in the Planner`, ask: 'We want to double-check your CSU Transfer Success Pathway status with you.' });
  }
  // In the Planner but not in the SIS export: a TSP student the college may have lost track of.
  if (row.origin === 'planner-unmatched') {
    ran++;
    push({ severity: 'yellow', rank: RANK.tsp, kind: 'pathway', object: 'SIS export', state: 'No matching student', text: 'In the CSU Transfer Planner, not found in the SIS export', ask: 'We want to make sure your CSU Transfer Success Pathway plan is still on track.' });
  }
  if (!transfer) {
    if (tsp === 'unknown') missing.push(row.planner ? 'TSP status' : 'TSP signup');
    else {
      ran++;
      if (tsp === 'none') {
        const left = totalUnits === null ? null : RULES.tspUnitWindow - totalUnits;
        const urgent = left !== null && left <= RULES.tspUrgentUnitsLeft;
        const closed = left !== null && left <= 0;
        push({
          severity: urgent ? 'red' : 'yellow', rank: RANK.tsp,
          kind: 'pathway', object: 'CSU Transfer Success Pathway',
          state: closed
            ? `Not signed up, ${fmt1(totalUnits!)} units`
            : urgent ? `Not signed up, ${fmt1(left!)} ${left === 1 ? 'unit' : 'units'} left` : 'Not signed up',
          text: closed
            ? `Not signed up for CSU TSP, at ${fmt1(totalUnits!)} units (window is ${RULES.tspUnitWindow})`
            : urgent
              ? `Not signed up for CSU TSP, ${fmt1(left!)} ${left === 1 ? 'unit' : 'units'} left in the ${RULES.tspUnitWindow}-unit window`
              : 'Not signed up for CSU TSP',
          ask: closed
            ? "We want to check with you about the CSU Transfer Success Pathway and whether signing up is still an option."
            : 'You can sign up for the CSU Transfer Success Pathway, which can lock in your path to a CSU early. We want to help you sign up soon.',
        });
      }
    }
    const workshop = yn(row.tsp_workshop);
    if (workshop !== null) {
      ran++;
      if (workshop === false && (tsp === 'none' || tsp === 'unknown')) {
        push({ severity: 'yellow', rank: RANK.tsp, kind: 'pathway', object: 'TSP workshop', state: 'Not attended', text: 'Has not attended a TSP workshop', ask: 'We have a short CSU Transfer Success Pathway workshop coming up and want to save you a seat.' });
      }
    }
  }

  // 6. No counselor contact
  const lastContact = parseDate(row.last_contact, asOfYear);
  let daysSinceContact: number | null = null;
  if (lastContact) {
    ran++;
    daysSinceContact = daysBetween(lastContact, asOf);
    const ask = "It's been a while since we last met, and we want to make sure your transfer plan is on track.";
    if (daysSinceContact > RULES.noContactRedDays) {
      push({ severity: 'red', rank: RANK.contact, kind: 'checkin', object: 'Counselor check-in', state: `${daysSinceContact} days ago`, text: `No counselor contact in ${daysSinceContact} days`, ask });
    } else if (daysSinceContact > RULES.noContactYellowDays) {
      push({ severity: 'yellow', rank: RANK.contact, kind: 'checkin', object: 'Counselor check-in', state: `${daysSinceContact} days ago`, text: `No counselor contact in ${daysSinceContact} days`, ask });
    }
  } else missing.push('last counselor contact');

  // 6b. Financial aid file — only if the file has the column.
  const aid = yn(row.finaid_complete);
  if (aid !== null) {
    ran++;
    if (aid === false) push({ severity: 'yellow', rank: RANK.aid, kind: 'support', object: 'Financial aid file', state: 'Incomplete', text: 'Financial aid file incomplete', ask: 'Your financial aid file looks incomplete, and we can help you sort out what is missing.' });
  }

  // 7. Major prep
  // Major prep is a transfer-stage check; first-semester freshmen haven't started it yet.
  const prep = transfer ? yn(row.major_prep_complete) : null;
  if (prep !== null) {
    ran++;
    if (prep === false) push({ severity: 'yellow', rank: RANK.prep, kind: 'requirement', object: 'Major prep', state: 'Incomplete', text: 'Major prep incomplete', ask: 'You still have major prep courses to finish for your target school.' });
  }

  // 8. Course not on the ADT list
  if (has(row.courses_in_progress)) {
    ran++;
    for (const c of list(row.courses_in_progress)) {
      if (/not on adt list/i.test(c)) {
        const course = c.replace(/\(.*?\)/g, '').replace(/not on adt list/i, '').replace(/[-–,:]+\s*$/, '').trim() || c;
        push({ severity: 'yellow', rank: RANK.adt, kind: 'course', object: course, state: 'Not on ADT list', text: `Enrolled in ${course}, not on ADT list`, ask: `${course} doesn't count toward your ADT, so let's check your schedule.` });
      }
    }
  }

  reasons.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'red' ? -1 : 1) || a.rank - b.rank);

  // Unknown is not on track: with no flags but missing core facts, say "Check file".
  const status: Status = reasons.some(r => r.severity === 'red')
    ? 'red'
    : reasons.length ? 'yellow' : missing.length ? 'unknown' : 'green';

  return { row, status, reasons, missing, noData: ran === 0, lastContact, daysSinceContact, targetType, cohort };
}

export function evaluateAll(rows: StudentRow[], asOf: Date = todayUtc()): Evaluated[] {
  return rows
    .map(r => evaluate(r, asOf))
    .sort((a, b) =>
      ORDER[a.status] - ORDER[b.status] ||
      reasonsWeight(b) - reasonsWeight(a) ||
      (a.row.name ?? '').localeCompare(b.row.name ?? ''),
    );
}

const reasonsWeight = (e: Evaluated) =>
  e.reasons.filter(r => r.severity === 'red').length * 10 + e.reasons.length;

export const RULES_CONFIG = RULES;
