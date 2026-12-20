// Canonical columns for a Transfer Center student export, plus the header
// aliases we auto-map. Everything here runs in the browser.

export const FIELDS = [
  'student_id', 'name', 'major', 'target_campus', 'target_type', 'target_adt', 'cum_gpa',
  'cc_units_completed', 'units_in_progress', 'calgetc_areas_complete', 'major_prep_complete',
  'courses_in_progress', 'courses_failed_withdrawn', 'applied_csu', 'applied_uc', 'tag_filed', 'last_contact',
  // Optional: only used when an export includes them.
  'supplemental_submitted', 'finaid_complete',
  // Freshman / CSU Transfer Success Pathway (TSP) cohort and outreach.
  'email', 'first_time_freshman', 'tsp_signed_up', 'tsp_workshop',
] as const;

export type Field = (typeof FIELDS)[number];

/** Human labels for the column mapper. */
export const FIELD_LABELS: Record<Field, string> = {
  student_id: 'Student ID',
  name: 'Student name',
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

/** Normalized header text (lowercase, letters and digits only) → field. */
const ALIASES: Record<Field, string[]> = {
  student_id: ['studentid', 'id', 'sid', 'studentnumber', 'emplid'],
  name: ['name', 'student', 'studentname', 'fullname'],
  major: ['major', 'program', 'intendedmajor'],
  target_campus: ['targetcampus', 'transfertarget', 'target', 'campus', 'transfercampus', 'targetschool'],
  target_type: ['targettype', 'system', 'uccsu', 'segment', 'targetsystem'],
  target_adt: ['targetadt', 'adt', 'adtdegree'],
  cum_gpa: ['cumgpa', 'gpa', 'cumulativegpa', 'transfergpa'],
  cc_units_completed: ['ccunitscompleted', 'units', 'unitscompleted', 'ccunits', 'completedunits', 'totalunits'],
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
  email: ['email', 'studentemail', 'emailaddress', 'collegeemail'],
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

/** One student after mapping: raw strings, blank when absent. */
export type StudentRow = Partial<Record<Field, string>> & { _row: number };

export function applyMapping(rows: string[][], mapping: Mapping): StudentRow[] {
  return rows
    .map((cells, i) => {
      const r: StudentRow = { _row: i };
      for (const f of FIELDS) {
        const idx = mapping[f];
        if (idx !== undefined) r[f] = (cells[idx] ?? '').trim();
      }
      return r;
    })
    .filter(r => FIELDS.some(f => r[f]));
}
