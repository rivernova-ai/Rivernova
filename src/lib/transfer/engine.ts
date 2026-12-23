// Five deterministic leak flags. The CSU Transfer Planner export is the only required file: on its
// own it drives the TSP window, the 6-semester clock and the Not in TSP yet count. The optional SIS
// export adds the course and GPA flags (Golden Four, pace / GPA) and the enrollment check.
// No AI, no network, no dollar figures. Every threshold lives in rules.json.
import RULES from './rules.json';
import type { Field, StudentRow } from './schema';
import { plannerName, tspActive, type MatchMethod, type MatchResult, type PlannerRow } from './planner';

export type Severity = 'red' | 'yellow';
export type Status = 'red' | 'yellow' | 'green';

export type LeakKind = 'window' | 'clock' | 'golden' | 'pace' | 'ghost';
export const LEAK_ORDER: LeakKind[] = ['window', 'clock', 'golden', 'pace', 'ghost'];
export const LEAK_LABEL: Record<LeakKind, string> = {
  window: 'TSP window',
  clock: '6-semester clock',
  golden: 'Golden Four',
  pace: 'Pace / GPA',
  ghost: 'Unmatched / ghost',
};

export const STATUS_LABEL: Record<Status, string> = { red: 'Urgent', yellow: 'Watch', green: 'On track' };
const STATUS_RANK: Record<Status, number> = { red: 0, yellow: 1, green: 2 };

export type FactSource = 'SIS' | 'Planner' | 'Rule';
export interface Fact { source: FactSource; label: string; value: string }

export interface Flag {
  kind: LeakKind;
  severity: Severity;
  /** Short headline for the queue row. */
  title: string;
  /** The facts behind the flag, each tagged with the file it came from. */
  facts: Fact[];
  /** One or two sentences for the student, used in the outreach message. */
  ask: string;
  /** Lower sorts first within the same leak type (e.g. days until a window closes). */
  urgency: number;
}

/** Where a queue row comes from: joined, SIS only, or Planner only. */
export type Source = 'both' | 'sis' | 'planner';

export interface Item {
  key: string;
  source: Source;
  sis?: StudentRow;
  planner?: PlannerRow;
  method?: MatchMethod;
  name: string;
  firstName: string;
  studentId: string;
  email: string;
  /** Target CSU, display form ("SJSU"), from the Planner first, then the SIS file. */
  target: string;
  college: string;
  flags: Flag[];
  status: Status;
}

// ── dates and terms ──────────────────────────────────────────────────────────

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86_400_000;

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));

/** 2026-10-02, 10/2/2026, 10/2/26 → a UTC date. */
function parseDate(raw: string | undefined): Date | null {
  const s = (raw ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return utc(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) return utc(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1] - 1, +m[2]);
  return null;
}

/**
 * Term → semester index (spring = year*2, fall = year*2+1; summer counts toward fall, winter
 * toward spring). Accepts "Fall 2025", "FA25", "2025FA", "Spring '26", "Aug 2025", 2025-08-25.
 */
export function parseTerm(raw: string | undefined): number | null {
  const s = (raw ?? '').trim();
  if (!s) return null;
  const SEASON: Record<string, 'Spring' | 'Summer' | 'Fall' | 'Winter'> = {
    fall: 'Fall', fa: 'Fall', f: 'Fall', autumn: 'Fall', spring: 'Spring', sp: 'Spring', spr: 'Spring', s: 'Spring',
    summer: 'Summer', su: 'Summer', sum: 'Summer', winter: 'Winter', wi: 'Winter', win: 'Winter',
  };
  const yr = (y: string) => (y.length === 2 ? 2000 + +y : +y);
  let season: string | undefined;
  let year: number | undefined;

  let m = s.match(/^([a-z]+)\.?\s*'?(\d{4}|\d{2})$/i);
  if (m && SEASON[m[1].toLowerCase()]) { season = SEASON[m[1].toLowerCase()]; year = yr(m[2]); }
  if (!season && (m = s.match(/^(\d{4})\s*([a-z]+)$/i)) && SEASON[m[2].toLowerCase()]) { season = SEASON[m[2].toLowerCase()]; year = +m[1]; }
  if (!season && (m = s.match(/^([a-z]{3,9})\.?\s+(\d{4})$/i))) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, 3)];
    if (mo !== undefined) { season = mo >= 7 ? 'Fall' : mo <= 4 ? 'Spring' : 'Summer'; year = +m[2]; }
  }
  if (!season) {
    const d = parseDate(s);
    if (d) { const mo = d.getUTCMonth(); season = mo >= 7 ? 'Fall' : mo <= 4 ? 'Spring' : 'Summer'; year = d.getUTCFullYear(); }
  }
  if (!season || !year || year < 1990 || year > 2100) return null;
  return season === 'Fall' || season === 'Summer' ? year * 2 + 1 : year * 2;
}

export const termLabel = (idx: number) => `${idx % 2 ? 'Fall' : 'Spring'} ${Math.floor(idx / 2)}`;

/** The semester a date falls in (Aug–Dec fall; otherwise spring). */
const semesterOf = (d: Date) => d.getUTCFullYear() * 2 + (d.getUTCMonth() >= 7 ? 1 : 0);

/** The fixed date the bundled sample was written against (keeps the demo stable). */
export const SAMPLE_AS_OF = parseDate(RULES.sampleAsOf)!;

export function todayUtc(): Date {
  const n = new Date();
  return utc(n.getFullYear(), n.getMonth(), n.getDate());
}

export const fmtDate = (d: Date) => `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
const fmtMonthDay = (d: Date) => `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}`;

// ── field helpers ────────────────────────────────────────────────────────────

const num = (v: string | undefined): number | null => {
  const n = Number((v ?? '').replace(/[^0-9.\-]/g, ''));
  return (v ?? '').trim() !== '' && Number.isFinite(n) ? n : null;
};
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmtUnits = (n: number) => String(Math.round(n * 10) / 10);

/** AA-T / AS-T / ADT / "for Transfer" in the Major / ADT column. */
export const isAdt = (major: string | undefined) => /\b(aa-?t|as-?t|adt)\b|for transfer/i.test(major ?? '');

type ReqState = 'done' | 'ip' | 'missing';
/** A2 / B4 status cell → done, in progress, or not done. Blank counts as not started. */
function reqState(v: string | undefined): ReqState {
  const t = (v ?? '').trim().toLowerCase();
  if (/in\s*-?\s*progress|^ip$|enrolled|current|registered/.test(t)) return 'ip';
  if (/^(complete|completed|met|done|satisfied|cleared|yes|y|pass|passed|p|cr|credit|ap|[abc][+-]?)$/.test(t)) return 'done';
  return 'missing';
}
const reqText = (v: string | undefined) => {
  const t = (v ?? '').trim();
  if (!t) return 'Blank (not started)';
  if (/^w$/i.test(t)) return 'W (withdrew)';
  if (/^(f|np|nc|d)$/i.test(t)) return `${t.toUpperCase()} (not passed)`;
  return t;
};

/** Campus names → a comparable key and a short display name. "San José State University" → SJSU. */
const CAMPUS_SHORT: Record<string, string> = {
  sjsu: 'sanjose', sfsu: 'sanfrancisco', sfstate: 'sanfrancisco', sdsu: 'sandiego', csueb: 'eastbay', csuf: 'fullerton',
  csulb: 'longbeach', csun: 'northridge', csus: 'sacramento', sacstate: 'sacramento', calpolyslo: 'sanluisobispo', cpp: 'pomona',
  csumb: 'montereybay', csustan: 'stanislaus',
};
const CAMPUS_DISPLAY: Record<string, string> = {
  sanjose: 'SJSU', sanfrancisco: 'SF State', eastbay: 'CSU East Bay', sacramento: 'Sacramento State',
  montereybay: 'CSU Monterey Bay', stanislaus: 'Stanislaus State', sandiego: 'SDSU', longbeach: 'CSULB',
  fullerton: 'CSUF', northridge: 'CSUN', chico: 'Chico State', fresno: 'Fresno State',
  sanluisobispo: 'Cal Poly SLO', pomona: 'Cal Poly Pomona',
};
export function campusKey(v: string): string {
  const raw = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ');
  const flat = raw.replace(/\s+/g, '');
  if (CAMPUS_SHORT[flat]) return CAMPUS_SHORT[flat];
  return raw.split(/\s+/).filter(w => w && !['california', 'state', 'university', 'csu', 'cal', 'the', 'at', 'of', 'campus'].includes(w)).join('');
}
export const campusDisplay = (v: string) => (v.trim() ? CAMPUS_DISPLAY[campusKey(v)] ?? v.trim() : '');

/** TSP sign-up window for a campus in a given year. SJSU closes Oct 31; other CSUs Nov 30. */
function tspWindow(target: string, year: number) {
  const key = target ? campusKey(target) : '';
  const closes = (RULES.tspWindow.closesByCampus as Record<string, string>)[key] ?? RULES.tspWindow.closesDefault;
  const [om, od] = RULES.tspWindow.opens.split('-').map(Number);
  const [cm, cd] = closes.split('-').map(Number);
  return { open: utc(year, om - 1, od), close: utc(year, cm - 1, cd) };
}

// ── evaluation ───────────────────────────────────────────────────────────────

interface Ctx { asOf: Date; cur: number; plannerLoaded: boolean; sisLoaded: boolean; mapped: Set<Field>; college: string }

function evaluate(ctx: Ctx, sis: StudentRow | undefined, p: PlannerRow | undefined, method?: MatchMethod): Item {
  const flags: Flag[] = [];
  const active = tspActive(p?.tsp_status) === true;
  const units = num(sis?.units);
  const gpa = num(sis?.gpa);
  const adt = isAdt(sis?.major);
  const targetRaw = p?.csu_university || sis?.target_campus || '';
  const target = campusDisplay(targetRaw);
  const where = target || 'a CSU';

  const startIdx = parseTerm(p?.expected_cc_start) ?? parseTerm(p?.tsp_enrollment_date);
  const startSrc = p?.expected_cc_start ? 'Expected CC Start' : 'TSP Enrollment Date';
  const limitIdx = startIdx !== null ? startIdx + RULES.clockSemesters : null;
  const termsLeft = limitIdx !== null ? limitIdx - ctx.cur : null;
  const semesterNo = startIdx !== null ? ctx.cur - startIdx + 1 : null;
  const finalYear = termsLeft !== null && termsLeft <= RULES.clockFinalYearSemesters;
  const unitsShort = units !== null ? Math.max(0, RULES.transferUnits - units) : null;

  const sisUnits: Fact[] = units !== null ? [{ source: 'SIS', label: 'Completed units', value: fmtUnits(units) }] : [];
  const tspFact: Fact = p
    ? { source: 'Planner', label: 'Current TSP Status', value: p.tsp_status || 'Blank' }
    : { source: 'Planner', label: 'Record', value: 'Not in the Planner export' };

  // 1 · TSP Window Cliff: no active TSP record while the student still fits the freshman unit window.
  // Planner file only (no SIS units): a Planner record that isn't active is enough.
  const tspEligible = units !== null ? units <= RULES.tspEligibleMaxUnits : !!p;
  if (ctx.plannerLoaded && (sis || p) && !active && tspEligible) {
    const year = ctx.asOf.getUTCFullYear();
    const { open, close } = tspWindow(targetRaw, year);
    const label = `${target || 'Most CSUs'}: ${fmtMonthDay(open)} – ${fmtMonthDay(close)}`;
    const facts: Fact[] = [...sisUnits, tspFact, { source: 'Rule', label: 'Sign-up window', value: label }];
    // In the Planner but not active (e.g. Withdrawn) reads differently from no record at all.
    const status = p ? `your CSU Transfer Planner shows your TSP status as ${(p.tsp_status || 'not active').toLowerCase()}` : "we don't see you in the CSU Transfer Planner yet";
    if (ctx.asOf >= open && ctx.asOf <= close) {
      const days = Math.round((close.getTime() - ctx.asOf.getTime()) / DAY);
      flags.push({
        kind: 'window', severity: 'red', urgency: days, facts,
        title: days === 0 ? 'TSP sign-up closes today' : `TSP sign-up closes in ${plural(days, 'day')}`,
        ask: `The CSU Transfer Success Pathway sign-up for ${where} closes ${fmtMonthDay(close)}, and ${status}. It's free, takes about 10 minutes, and we can walk through it with you to see if it fits your plan.`,
      });
    } else if (ctx.asOf > close) {
      flags.push({
        kind: 'window', severity: 'red', urgency: 500, facts,
        title: `TSP window closed ${fmtMonthDay(close)}`,
        ask: `The CSU Transfer Success Pathway sign-up for ${where} closed ${fmtMonthDay(close)}, and ${status}. Let's look at what options are still open for your CSU transfer.`,
      });
    } else {
      const days = Math.round((open.getTime() - ctx.asOf.getTime()) / DAY);
      if (days <= RULES.tspWindow.preOpenWarnDays) {
        flags.push({
          kind: 'window', severity: 'yellow', urgency: days, facts,
          title: `TSP sign-up opens ${fmtMonthDay(open)}`,
          ask: `The CSU Transfer Success Pathway sign-up for ${where} opens ${fmtMonthDay(open)}. We'd like to help you get set up in the CSU Transfer Planner before it closes ${fmtMonthDay(close)}.`,
        });
      }
    }
  }

  // 2 · 6-Semester Clock: active TSP, in the final year (or past it), still short of 60 units.
  // Planner file only: units are unknown, so the final year is a yellow watch; past the limit stays red.
  let clockFired = false;
  if (active && startIdx !== null && termsLeft !== null && limitIdx !== null && (unitsShort === null || unitsShort > 0)) {
    const perTerm = unitsShort !== null && termsLeft > 0 ? unitsShort / termsLeft : null;
    const behind = termsLeft <= 0 || (finalYear && (perTerm === null || perTerm > RULES.fullTimeUnitsPerTerm));
    if (behind) {
      clockFired = true;
      const watchOnly = units === null && termsLeft > 0;
      const facts: Fact[] = [
        { source: 'Planner', label: startSrc, value: (p?.expected_cc_start || p?.tsp_enrollment_date) ?? '' },
        { source: 'Rule', label: 'Transfer by', value: `${termLabel(limitIdx)} (${RULES.clockSemesters} semesters)` },
        ...sisUnits,
      ];
      if (perTerm !== null) facts.push({ source: 'Rule', label: 'Needed per term', value: `${fmtUnits(perTerm)} units` });
      if (watchOnly) facts.push({ source: 'Rule', label: 'Completed units', value: 'Add the SIS export to check' });
      flags.push({
        kind: 'clock', severity: watchOnly ? 'yellow' : 'red', urgency: termsLeft, facts,
        title: termsLeft <= 0
          ? `Past the 6-semester limit (${termLabel(limitIdx)})`
          : `Semester ${semesterNo} of 6 · ${units !== null ? `${fmtUnits(units)} of 60 units` : 'final year'}`,
        ask: termsLeft <= 0
          ? `Your TSP plan for ${where} counted on transferring by ${termLabel(limitIdx)}. Let's sit down and map the fastest way to finish your transfer units.`
          : `Your TSP plan for ${where} counts on transferring by ${termLabel(limitIdx)}. You have ${plural(termsLeft, 'semester')} left${units !== null ? ` and ${fmtUnits(unitsShort!)} units to go` : ''}, so let's map each remaining term together.`,
      });
    }
  }

  // 3 · Golden Four gate: A2 English or B4 Math not done for a transfer-track student.
  const track = active || adt || (units !== null && units >= RULES.transferTrackUnits);
  const gate = (units !== null && units >= RULES.goldenFourGateUnits) || (active && finalYear);
  if (sis && track && gate) {
    const missing: { code: string; name: string; raw?: string }[] = [];
    if (ctx.mapped.has('a2_status') && reqState(sis.a2_status) === 'missing') missing.push({ code: 'A2', name: 'English composition', raw: sis.a2_status });
    if (ctx.mapped.has('b4_status') && reqState(sis.b4_status) === 'missing') missing.push({ code: 'B4', name: 'math', raw: sis.b4_status });
    if (missing.length) {
      flags.push({
        kind: 'golden', severity: 'red', urgency: -(units ?? 0),
        title: `${missing.map(x => `${x.code} ${x.code === 'A2' ? 'English' : 'Math'}`).join(' + ')} not done`,
        facts: [
          ...missing.map(x => ({ source: 'SIS' as const, label: `${x.code} ${x.code === 'A2' ? 'English' : 'Math'} status`, value: reqText(x.raw) })),
          ...sisUnits,
          { source: 'Rule', label: 'Why it matters', value: 'CSU transfer requires A2 and B4' },
        ],
        ask: `CSU transfer requires ${missing.map(x => `${x.name} (${x.code})`).join(' and ')} to be complete, and ${missing.length === 1 ? 'it isn\u2019t' : 'they aren\u2019t'} on your record yet. Let's get ${missing.length === 1 ? 'it' : 'them'} into your next schedule.`,
      });
    }
  }

  // 4 · Silent pace / GPA drop.
  if (active && !clockFired && units !== null && unitsShort! > 0) {
    const goalIdx = parseTerm(p?.expected_transfer) ?? limitIdx;
    if (goalIdx !== null) {
      const left = goalIdx - ctx.cur;
      const perTerm = left > 0 ? unitsShort! / left : null;
      if (perTerm === null || perTerm > RULES.fullTimeUnitsPerTerm) {
        flags.push({
          kind: 'pace', severity: 'yellow', urgency: perTerm === null ? 0 : 100 - perTerm,
          title: perTerm === null ? `Expected transfer ${termLabel(goalIdx)} has passed` : `Needs ${fmtUnits(perTerm)} units a term to transfer ${termLabel(goalIdx)}`,
          facts: [
            ...sisUnits,
            { source: 'Planner', label: p?.expected_transfer ? 'Expected Transfer Date' : 'Clock limit', value: p?.expected_transfer || termLabel(goalIdx) },
            { source: 'Rule', label: 'Full-time load', value: `${RULES.fullTimeUnitsPerTerm} units a term` },
          ],
          ask: perTerm === null
            ? `Your CSU Transfer Planner still shows a ${termLabel(goalIdx)} transfer, and you have ${fmtUnits(unitsShort!)} units to go. Let's update your plan together.`
            : `To transfer in ${termLabel(goalIdx)} you'd need about ${fmtUnits(perTerm)} units a term from here. Let's look at your plan, including summer or winter classes, so the date still works.`,
        });
      }
    }
  }
  if (sis && gpa !== null && (active || track) && gpa < RULES.gpaFloorCSU + RULES.gpaWarnMargin) {
    flags.push({
      kind: 'pace', severity: 'yellow', urgency: gpa,
      title: gpa < RULES.gpaFloorCSU ? `GPA ${gpa.toFixed(2)}, below the CSU 2.0 minimum` : `GPA ${gpa.toFixed(2)}, close to the CSU 2.0 minimum`,
      facts: [{ source: 'SIS', label: 'GPA', value: gpa.toFixed(2) }, { source: 'Rule', label: 'CSU minimum', value: RULES.gpaFloorCSU.toFixed(1) }],
      ask: `We'd like to check in on how your classes are going this term. Tutoring and other support are open to you, and we can plan your next steps together.`,
    });
  }

  // 5 · Unmatched / ghost record. Needs the SIS file: without it every row is a Planner row.
  if (!sis && p && ctx.sisLoaded) {
    flags.push({
      kind: 'ghost', severity: 'yellow', urgency: active ? 0 : 1,
      title: 'In the CSU Planner, not in the SIS export',
      facts: [tspFact, { source: 'Planner', label: 'CSU University', value: p.csu_university || 'Blank' }, { source: 'Rule', label: 'Join', value: 'No SIS row by email, name + date of birth, or CCID' }],
      ask: `You're in the CSU Transfer Planner${target ? ` for ${target}` : ''}, but we can't find you in our current student records. Are you still taking classes with us? We want to make sure your transfer plan stays on track.`,
    });
  } else if (sis && p) {
    const last = parseTerm(sis.last_term);
    if (last !== null && last < ctx.cur) {
      flags.push({
        kind: 'ghost', severity: 'yellow', urgency: last,
        title: `Not enrolled since ${termLabel(last)}`,
        facts: [{ source: 'SIS', label: 'Last Enrolled Term', value: sis.last_term ?? '' }, tspFact, { source: 'Rule', label: 'Current term', value: termLabel(ctx.cur) }],
        ask: `We noticed you haven't enrolled since ${termLabel(last)}. Your CSU Transfer Planner record${target ? ` for ${target}` : ''} is still open. Is anything getting in the way? We can help with next steps.`,
      });
    }
  } else if (sis && !p && ctx.plannerLoaded && adt && !flags.some(f => f.kind === 'window')) {
    flags.push({
      kind: 'ghost', severity: 'yellow', urgency: -(units ?? 0),
      title: 'ADT student, no CSU Planner record',
      facts: [{ source: 'SIS', label: 'Major / ADT', value: sis.major ?? '' }, ...sisUnits, tspFact],
      ask: `You're working toward ${sis.major ? `an ${sis.major}` : 'an Associate Degree for Transfer'}. A CSU Transfer Planner account lets you track your progress toward CSU transfer, and we can set it up with you in about 10 minutes.`,
    });
  }

  flags.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'red' ? -1 : 1) || LEAK_ORDER.indexOf(a.kind) - LEAK_ORDER.indexOf(b.kind) || a.urgency - b.urgency);
  const status: Status = flags.some(f => f.severity === 'red') ? 'red' : flags.length ? 'yellow' : 'green';

  const name = sis?.name || (p ? plannerName(p) : '') || 'Unnamed student';
  return {
    key: sis ? `s${sis._row}` : `p${p!._row}`,
    source: sis && p ? 'both' : sis ? 'sis' : 'planner',
    sis, planner: p, method,
    name,
    firstName: (sis?.first_name || p?.first_name || name.split(/\s+/)[0] || '').trim(),
    studentId: sis?.student_id || p?.ccid || '',
    email: sis?.email || p?.email || '',
    target,
    college: p?.primary_cc || ctx.college,
    flags,
    status,
  };
}

/** Every SIS row plus every Planner-only row, most urgent first. */
export function evaluateAll(
  sis: StudentRow[],
  plannerRows: PlannerRow[] | null,
  match: MatchResult | null,
  mapped: Set<Field>,
  asOf: Date,
): Item[] {
  // The college name for sign-offs: the Planner's most common Primary Community College.
  const cc = new Map<string, number>();
  for (const p of plannerRows ?? []) if (p.primary_cc) cc.set(p.primary_cc, (cc.get(p.primary_cc) ?? 0) + 1);
  const college = [...cc.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const ctx: Ctx = { asOf, cur: semesterOf(asOf), plannerLoaded: !!plannerRows, sisLoaded: sis.length > 0, mapped, college };
  const items = sis.map(r => {
    const m = match?.bySis.get(r._row);
    return evaluate(ctx, r, m?.rec, m?.method);
  });
  // With no SIS file, every Planner row is its own queue row.
  for (const p of match ? match.plannerOnly : plannerRows ?? []) items.push(evaluate(ctx, undefined, p));

  const top = (i: Item) => i.flags[0];
  return items.sort((a, b) =>
    STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
    (top(a) && top(b) ? LEAK_ORDER.indexOf(top(a).kind) - LEAK_ORDER.indexOf(top(b).kind) || top(a).urgency - top(b).urgency : 0) ||
    b.flags.length - a.flags.length ||
    a.name.localeCompare(b.name),
  );
}

export const currentTermLabel = (asOf: Date) => termLabel(semesterOf(asOf));

// ── one rule for the tag and the reason ─────────────────────────────────────

export interface Reason { flag: Flag; kind: LeakKind; tag: string; text: string; severity: Severity }

/**
 * The tag and the reason text shown for a student, both read from the same flag so they can't
 * drift apart. With a leak filter on, that leak's flag is shown; otherwise the top flag.
 */
export function reasonFor(item: Item, focus?: LeakKind | null): Reason | null {
  const f = (focus ? item.flags.find(x => x.kind === focus) : undefined) ?? item.flags[0];
  return f ? { flag: f, kind: f.kind, tag: LEAK_LABEL[f.kind], text: f.title, severity: f.severity } : null;
}

/** The student's flags, led by the one reasonFor picks, so lists and exports start with it. */
export function flagsInOrder(item: Item, focus?: LeakKind | null): Flag[] {
  const lead = reasonFor(item, focus)?.flag;
  return lead ? [lead, ...item.flags.filter(f => f !== lead)] : [];
}

// ── Not in TSP yet ──────────────────────────────────────────────────────────

/** A Planner TSP status that means the student signed up at some point (Withdrawn did). */
export function tspSignedUp(status?: string): boolean {
  const t = (status ?? '').trim().toLowerCase();
  return !!t && !/not\s*(enrolled|signed)|^none$|^no$|^n$/.test(t);
}

/**
 * No CSU TSP sign-up. With the SIS file: an SIS student with no Planner record, or a Planner record
 * with no TSP status. Planner file only: Planner records with no TSP status.
 */
export function notInTsp(item: Item, sisLoaded: boolean): boolean {
  if (sisLoaded) return !!item.sis && (!item.planner || !tspSignedUp(item.planner.tsp_status));
  return !!item.planner && !tspSignedUp(item.planner.tsp_status);
}
export const RULES_CONFIG = RULES;
