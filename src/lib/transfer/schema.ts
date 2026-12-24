// Canonical columns for a SIS export (Colleague, Banner, PeopleSoft or a Transfer Center report),
// plus the header aliases we auto-map. Everything here runs in the browser.
import type { MatchMethod } from './planner';

export const FIELDS = [
  'student_id', 'name', 'first_name', 'last_name', 'major', 'target_campus', 'target_type', 'target_adt', 'cum_gpa',
  'cc_units_completed', 'units_in_progress', 'calgetc_areas_complete', 'major_prep_complete',
  'courses_in_progress', 'courses_failed_withdrawn', 'applied_csu', 'applied_uc', 'tag_filed', 'last_contact',
  // Optional: only used when an export includes them.
  'supplemental_submitted', 'finaid_complete',
  // Freshman / CSU Transfer Success Pathway (TSP) cohort and outreach. Email and date of birth
  // also join the SIS export to the CSU Transfer Planner export.
  'email', 'dob', 'first_time_freshman', 'tsp_signed_up', 'tsp_workshop',
] as const;

export type Field = (typeof FIELDS)[number];

/** Human labels for the column mapper. */
export const FIELD_LABELS: Record<Field, string> = {
  student_id: 'Student ID',
  name: 'Student name',
  first_name: 'First name',
  last_name: 'Last name',
  major: 'Major',
  target_campus: 'Transfer target',
  target_type: 'Target system (UC / CSU)',
  target_adt: 'Target ADT',
  cum_gpa: 'Cumulative GPA',
  cc_units_completed: 'Units completed',
  units_in_progress: 'Units in progress',
  calgetc_areas_complete: 'Cal-GETC areas complete',
  major_prep_complete: 'Major prep complete (Y/N)',
  courses_in_progress: 'Courses in progress',
  courses_failed_withdrawn: 'Courses failed / withdrawn',
  applied_csu: 'Applied to CSU (Y/N)',
  applied_uc: 'Applied to UC (Y/N)',
  tag_filed: 'TAG filed (Y/N)',
  last_contact: 'Last counselor contact',
  supplemental_submitted: 'Supplemental submitted (Y/N)',
  finaid_complete: 'Financial aid file complete (Y/N)',
  email: 'Student email',
  dob: 'Date of birth',
  first_time_freshman: 'First-time freshman (Y/N)',
  tsp_signed_up: 'Signed up for CSU TSP (Y/N)',
  tsp_workshop: 'Attended TSP workshop (Y/N)',
};

/** Columns the core rules depend on. A file missing these gets a warning. */
export const CORE_FIELDS_FRESHMAN: Field[] = ['name', 'cc_units_completed', 'tsp_signed_up', 'last_contact'];

/** A file with TSP or freshman columns is a freshman export: warn on those columns, not transfer ones. */
export function coreFieldsFor(m: Partial<Record<Field, number>>): Field[] {
  const freshmanFile = m.tsp_signed_up !== undefined || m.first_time_freshman !== undefined;
  const transferFile = m.calgetc_areas_complete !== undefined || m.cum_gpa !== undefined;
  return freshmanFile && !transferFile ? CORE_FIELDS_FRESHMAN : CORE_FIELDS;
}

export const CORE_FIELDS: Field[] = [
  'name', 'target_campus', 'cum_gpa', 'cc_units_completed', 'calgetc_areas_complete',
  'courses_failed_withdrawn', 'last_contact',
];

/** A name can come as one column or as first + last. */
export const hasName = (m: Mapping) => m.name !== undefined || m.first_name !== undefined || m.last_name !== undefined;

/** Core columns this file doesn't have. With the Planner loaded, TSP signup comes from the Planner. */
export function missingCore(m: Mapping, plannerLoaded = false): Field[] {
  return coreFieldsFor(m).filter(f => {
    if (f === 'name') return !hasName(m);
    if (f === 'tsp_signed_up' && plannerLoaded) return false;
    return m[f] === undefined;
  });
}

/**
 * Normalized header text (lowercase, letters and digits only) → field. Plain spellings, plus
 * Colleague / Informer (PERSON.ID, STU.CUM.GPA, STA.CUM.COMPLETED.CRED) and Banner
 * (SPRIDEN_ID, SHRLGPA_GPA, SPBPERS_BIRTH_DATE).
 */
const ALIASES: Record<Field, string[]> = {
  student_id: ['studentid', 'id', 'sid', 'studentnumber', 'emplid', 'personid', 'colleagueid', 'bannerid', 'spridenid', 'stuid', 'idnumber', 'studentidnumber', 'collegeid', 'ccid'],
  name: ['name', 'student', 'studentname', 'fullname', 'personname', 'namelastfirst', 'lastfirstname', 'studentfullname'],
  first_name: ['firstname', 'fname', 'givenname', 'first', 'legalfirstname', 'preferredfirstname', 'personfirstname', 'spridenfirstname', 'stufirstname', 'studentfirstname'],
  last_name: ['lastname', 'lname', 'surname', 'familyname', 'last', 'legallastname', 'personlastname', 'spridenlastname', 'stulastname', 'studentlastname'],
  major: ['major', 'program', 'intendedmajor', 'majoradt', 'programofstudy', 'academicprogram', 'declaredmajor', 'majordesc', 'majordescription', 'stuprogram', 'stpcurrentacadprogram', 'sgbstdnmajrcode1', 'degreegoal'],
  target_campus: ['targetcampus', 'transfertarget', 'target', 'campus', 'transfercampus', 'targetschool', 'targetcsu', 'intendedtransfercampus'],
  target_type: ['targettype', 'system', 'uccsu', 'segment', 'targetsystem'],
  target_adt: ['targetadt', 'adt', 'adtdegree'],
  cum_gpa: ['cumgpa', 'gpa', 'cumulativegpa', 'transfergpa', 'overallgpa', 'stucumgpa', 'shrlgpagpa', 'institutiongpa', 'cumgpaall'],
  cc_units_completed: ['ccunitscompleted', 'units', 'unitscompleted', 'ccunits', 'completedunits', 'totalunits', 'cumcompletedunits', 'cumunits', 'cumulativeunits', 'totalunitscompleted', 'unitsearned', 'earnedunits', 'creditsearned', 'creditscompleted', 'cumcreditsearned', 'stacumcompletedcred', 'shrlgpahoursearned', 'hoursearned', 'cumulativecredits'],
  units_in_progress: ['unitsinprogress', 'inprogressunits', 'currentunits', 'enrolledunits'],
  calgetc_areas_complete: ['calgetcareascomplete', 'calgetc', 'calgetcareas', 'geareas', 'geareascomplete'],
  major_prep_complete: ['majorprepcomplete', 'majorprep'],
  courses_in_progress: ['coursesinprogress', 'currentcourses', 'inprogresscourses'],
  courses_failed_withdrawn: ['coursesfailedwithdrawn', 'failedwithdrawn', 'wfcourses', 'wf', 'failedorwithdrawn'],
  applied_csu: ['appliedcsu', 'csuapplied', 'csuapp'],
  applied_uc: ['applieduc', 'ucapplied', 'ucapp'],
  tag_filed: ['tagfiled', 'tag'],
  last_contact: ['lastcontact', 'lastcheckin', 'lastcounselorcontact', 'lastappointment', 'lastvisit'],
  supplemental_submitted: ['supplementalsubmitted', 'supplemental', 'supplementaldone', 'supplementalcomplete'],
  finaid_complete: ['finaidcomplete', 'financialaidcomplete', 'finaid', 'financialaid', 'aidcomplete', 'fafsacomplete'],
  email: ['email', 'studentemail', 'emailaddress', 'collegeemail', 'campusemail', 'preferredemail', 'emailaddr', 'personemailaddresses', 'personemail', 'goremalemailaddress', 'studentemailaddress'],
  dob: ['dob', 'dateofbirth', 'birthdate', 'birthdt', 'birthday', 'spbpersbirthdate', 'personbirthdate', 'studentdob'],
  first_time_freshman: ['firsttimefreshman', 'ftf', 'freshman', 'firsttimestudent'],
  tsp_signed_up: ['tspsignedup', 'tsp', 'tspsignup', 'transfersuccesspathway', 'csutsp'],
  tsp_workshop: ['tspworkshop', 'tspworkshopattended', 'workshop'],
};

export const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

const ALIAS_LOOKUP = new Map<string, Field>();
for (const f of FIELDS) for (const a of ALIASES[f]) ALIAS_LOOKUP.set(a, f);

export function matchField(header: string): Field | null {
  return ALIAS_LOOKUP.get(normalizeHeader(header)) ?? null;
}

/** field → column index in the file, or undefined when the file doesn't have it. */
export type Mapping = Partial<Record<Field, number>>;

export function autoMap(headers: string[]): Mapping {
  const m: Mapping = {};
  headers.forEach((h, i) => {
    const f = matchField(h);
    if (f && m[f] === undefined) m[f] = i;
  });
  return m;
}

/** A student's CSU Transfer Planner record, joined on (see planner.ts). */
export interface PlannerInfo {
  /** Current TSP Status, as the Planner wrote it. */
  status: string;
  /** Active → true, Withdrawn and the like → false, blank or unreadable → null. */
  active: boolean | null;
  university: string;
  program: string;
  enrolled: string;
  expectedTransfer: string;
  /** How the record joined a SIS row; null when there is no SIS row. */
  method: MatchMethod | null;
}

/** One student after mapping: raw strings, blank when absent. */
export type StudentRow = Partial<Record<Field, string>> & {
  _row: number;
  /** Planner record: undefined = no Planner file loaded; null = Planner loaded, no record for this student. */
  planner?: PlannerInfo | null;
  /** sis = a SIS row; planner = the Planner alone; planner-unmatched = in the Planner, not in the loaded SIS export. */
  origin?: 'sis' | 'planner' | 'planner-unmatched';
};

const SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;

/** One display name: the name column ("Last, First" reads "First Last"), else first + last. */
function displayName(r: StudentRow): string {
  const n = (r.name ?? '').trim();
  if (n) {
    const m = n.match(/^([^,]+),\s*([^,]+)$/);
    return m && !SUFFIX.test(m[2].trim()) ? `${m[2].trim()} ${m[1].trim()}` : n;
  }
  return [r.first_name, r.last_name].map(v => (v ?? '').trim()).filter(Boolean).join(' ');
}

export function applyMapping(rows: string[][], mapping: Mapping): StudentRow[] {
  return rows
    .map((cells, i) => {
      const r: StudentRow = { _row: i };
      for (const f of FIELDS) {
        const idx = mapping[f];
        if (idx !== undefined) r[f] = (cells[idx] ?? '').trim();
      }
      const full = displayName(r);
      if (full) r.name = full;
      return r;
    })
    .filter(r => FIELDS.some(f => r[f]));
}
