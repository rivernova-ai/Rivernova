// The SIS export (Colleague / Informer first, Banner second): canonical columns plus the header
// aliases that auto-map. Everything here runs in the browser.

export const FIELDS = [
  'student_id', 'first_name', 'last_name', 'name', 'email', 'dob',
  'units', 'gpa', 'a2_status', 'b4_status', 'major', 'last_term', 'target_campus',
] as const;

export type Field = (typeof FIELDS)[number];

export const FIELD_LABELS: Record<Field, string> = {
  student_id: 'Student ID',
  first_name: 'First name',
  last_name: 'Last name',
  name: 'Full name (one column)',
  email: 'Email',
  dob: 'Date of birth',
  units: 'Completed units',
  gpa: 'GPA',
  a2_status: 'A2 English status',
  b4_status: 'B4 Math status',
  major: 'Major / ADT',
  last_term: 'Last enrolled term',
  target_campus: 'Target CSU (optional)',
};

/** Columns the five flags depend on. A file missing these gets a warning. */
export const CORE_FIELDS: Field[] = ['email', 'dob', 'units', 'gpa', 'a2_status', 'b4_status', 'major', 'last_term'];

/** A name can come as one column or as first + last. */
export const hasName = (m: Mapping) => m.name !== undefined || m.first_name !== undefined || m.last_name !== undefined;

export const missingCoreFields = (m: Mapping): Field[] => CORE_FIELDS.filter(f => m[f] === undefined);

/**
 * Normalized header text (lowercase, letters and digits only) → field.
 * Colleague / Informer (PERSON.ID, STU.CUM.GPA, STA.CUM.COMPLETED.CRED), Banner (SPRIDEN_ID,
 * SHRLGPA_GPA, SPBPERS_BIRTH_DATE) and plain spellings.
 */
const ALIASES: Record<Field, string[]> = {
  student_id: ['studentid', 'id', 'sid', 'studentnumber', 'emplid', 'personid', 'colleagueid', 'bannerid', 'spridenid', 'stuid', 'idnumber', 'studentidnumber', 'collegeid', 'ccid'],
  first_name: ['firstname', 'fname', 'givenname', 'first', 'legalfirstname', 'preferredfirstname', 'personfirstname', 'spridenfirstname', 'stufirstname', 'studentfirstname'],
  last_name: ['lastname', 'lname', 'surname', 'familyname', 'last', 'legallastname', 'personlastname', 'spridenlastname', 'stulastname', 'studentlastname'],
  name: ['name', 'student', 'studentname', 'fullname', 'personname', 'namelastfirst', 'lastfirstname', 'studentfullname'],
  email: ['email', 'studentemail', 'emailaddress', 'collegeemail', 'campusemail', 'preferredemail', 'emailaddr', 'personemailaddresses', 'personemail', 'goremalemailaddress', 'studentemailaddress'],
  dob: ['dob', 'dateofbirth', 'birthdate', 'birthdt', 'birthday', 'spbpersbirthdate', 'personbirthdate', 'studentdob'],
  units: ['completedunits', 'cumcompletedunits', 'unitscompleted', 'units', 'ccunits', 'totalunits', 'cumunits', 'cumulativeunits', 'totalunitscompleted', 'unitsearned', 'earnedunits', 'creditsearned', 'creditscompleted', 'cumcreditsearned', 'stacumcompletedcred', 'shrlgpahoursearned', 'hoursearned', 'cumulativecredits'],
  gpa: ['gpa', 'cumgpa', 'cumulativegpa', 'transfergpa', 'overallgpa', 'stucumgpa', 'shrlgpagpa', 'institutiongpa', 'cumgpaall'],
  a2_status: ['a2englishstatus', 'a2status', 'a2', 'a2english', 'englishstatus', 'englishcomp', 'englishcomposition', 'area1a', 'area1astatus', 'calgetc1a', 'writtencommunication'],
  b4_status: ['b4mathstatus', 'b4status', 'b4', 'b4math', 'mathstatus', 'quantitativereasoning', 'area2', 'area2status', 'calgetc2', 'mathcomplete'],
  major: ['majoradt', 'major', 'adt', 'program', 'intendedmajor', 'programofstudy', 'academicprogram', 'declaredmajor', 'majordesc', 'majordescription', 'stuprogram', 'stpcurrentacadprogram', 'sgbstdnmajrcode1', 'degreegoal'],
  last_term: ['lastenrolledterm', 'lastterm', 'lasttermenrolled', 'lasttermattended', 'mostrecentterm', 'currentterm', 'lastregisteredterm', 'stulastterm', 'sgbstdntermcodeeff'],
  target_campus: ['targetcampus', 'targetcsu', 'transfertarget', 'transfercampus', 'intendedtransfercampus', 'targetschool'],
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

/** One SIS student after mapping: raw strings, blank when absent. `name` is always the display name. */
export type StudentRow = Partial<Record<Field, string>> & { _row: number };

export function applyMapping(rows: string[][], mapping: Mapping): StudentRow[] {
  return rows
    .map((cells, i) => {
      const r: StudentRow = { _row: i };
      for (const f of FIELDS) {
        const idx = mapping[f];
        if (idx !== undefined) r[f] = (cells[idx] ?? '').trim();
      }
      if (r.first_name || r.last_name) r.name = [r.first_name, r.last_name].filter(Boolean).join(' ');
      else if (r.name?.includes(',')) {
        // "Ellis, Jordan" → "Jordan Ellis"
        const [last, first] = r.name.split(',', 2).map(x => x.trim());
        r.name = [first, last].filter(Boolean).join(' ');
        r.first_name = first; r.last_name = last;
      } else if (r.name) {
        // "Jordan Ellis" → first and last parts, for the name + date of birth join.
        const parts = r.name.split(/\s+/);
        if (parts.length > 1) { r.first_name = parts[0]; r.last_name = parts[parts.length - 1]; }
      }
      return r;
    })
    .filter(r => FIELDS.some(f => r[f]));
}
