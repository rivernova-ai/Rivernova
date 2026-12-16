// Sample data and flagging rules for the Transfer Radar concept demo.
// Every student here is fictional. Dates are relative to "today" so the
// countdowns stay correct whenever the demo is opened.

export type Category = 'deadline' | 'financial_aid' | 'adt' | 'admission' | 'enrollment' | 'general';

export interface Card {
  is_relevant: boolean;
  action_required: boolean;
  sender: string;
  category: Category;
  meaning: string;
  steps: string[];
  deadline: string | null; // YYYY-MM-DD
  deadline_label: string | null;
  checklist_title: string;
  sms: string;
}

export interface Task {
  id: string;
  title: string;
  dueInDays: number | null;
  done: boolean;
}

export interface Student {
  id: string;
  name: string;
  goal: string; // target school · major
  tasks: Task[];
  askedForHelp: boolean;
  wInRequiredCourse: string | null; // e.g. "MATH 101"
  daysSinceOpened: number; // days since they last opened a reminder
}

export type Level = 'red' | 'yellow' | 'green';

export interface Flag {
  level: Level;
  reasons: string[];
  soonestOpen: number | null;
}

const RED_DAYS = 3;
const YELLOW_DAYS = 10;
const QUIET_DAYS = 7;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Fixed rules, no AI: the same student always gets the same flag. */
export function flagStudent(s: Student): Flag {
  const open = s.tasks.filter(t => !t.done && t.dueInDays !== null) as (Task & { dueInDays: number })[];
  const overdue = open.filter(t => t.dueInDays < 0);
  const urgent = open.filter(t => t.dueInDays >= 0 && t.dueInDays <= RED_DAYS);
  const soon = open.filter(t => t.dueInDays > RED_DAYS && t.dueInDays <= YELLOW_DAYS);
  const soonestOpen = open.length ? Math.min(...open.map(t => t.dueInDays)) : null;

  const red: string[] = [];
  const yellow: string[] = [];

  if (s.askedForHelp) red.push('Asked for help');
  for (const t of overdue) red.push(`${t.title}: overdue by ${plural(-t.dueInDays, 'day')}`);
  for (const t of urgent) red.push(`${t.title}: due ${t.dueInDays === 0 ? 'today' : `in ${plural(t.dueInDays, 'day')}`}, not done`);
  if (s.wInRequiredCourse) red.push(`W in ${s.wInRequiredCourse}, a course their transfer plan needs`);

  for (const t of soon) yellow.push(`${t.title}: due in ${plural(t.dueInDays, 'day')}, not done`);
  if (s.daysSinceOpened >= QUIET_DAYS) yellow.push(`Hasn't opened a reminder in ${plural(s.daysSinceOpened, 'day')}`);

  if (red.length) return { level: 'red', reasons: [...red, ...yellow], soonestOpen };
  if (yellow.length) return { level: 'yellow', reasons: yellow, soonestOpen };
  return { level: 'green', reasons: ['On track'], soonestOpen };
}

const LEVEL_ORDER: Record<Level, number> = { red: 0, yellow: 1, green: 2 };

export function rankStudents(students: Student[]) {
  return students
    .map(s => ({ student: s, flag: flagStudent(s) }))
    .sort((a, b) =>
      LEVEL_ORDER[a.flag.level] - LEVEL_ORDER[b.flag.level] ||
      Number(b.student.askedForHelp) - Number(a.student.askedForHelp) ||
      (a.flag.soonestOpen ?? 999) - (b.flag.soonestOpen ?? 999),
    );
}

export function outreachMessage(s: Student, flag: Flag): string {
  const first = s.name.split(' ')[0];
  const top = flag.reasons[0] ?? '';
  if (s.askedForHelp) return `Hi ${first}, this is the Transfer Center. You asked for help, and we're here. Can you stop by or reply with a good time to talk this week?`;
  if (s.wInRequiredCourse) return `Hi ${first}, this is the Transfer Center. We noticed a W in ${s.wInRequiredCourse}. Let's check how it affects your transfer plan. Can you meet this week?`;
  return `Hi ${first}, this is the Transfer Center. Quick check-in: ${top.toLowerCase()}. Reply here or stop by if you want help finishing it.`;
}

export const SAMPLE_STUDENTS: Student[] = [
  {
    id: 's1', name: 'Daniel Reyes', goal: 'UC Davis · Computer Science',
    tasks: [{ id: 't1', title: 'UC Transfer Academic Update', dueInDays: 2, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 9,
  },
  {
    id: 's2', name: 'Priya Nair', goal: 'SJSU · Nursing',
    tasks: [{ id: 't2', title: 'Supplemental application', dueInDays: 1, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 2,
  },
  {
    id: 's3', name: 'Marcus Lee', goal: 'Cal State East Bay · Business',
    tasks: [{ id: 't3', title: 'Confirm ADT intent', dueInDays: 12, done: false }],
    askedForHelp: false, wInRequiredCourse: 'MATH 101', daysSinceOpened: 3,
  },
  {
    id: 's4', name: 'Sofia Alvarez', goal: 'SF State · Psychology',
    tasks: [{ id: 't4', title: 'FAFSA verification documents', dueInDays: -2, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 11,
  },
  {
    id: 's5', name: 'Kevin Tran', goal: 'UC Santa Cruz · Data Science',
    tasks: [{ id: 't5', title: 'UC Transfer Academic Update', dueInDays: 8, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 1,
  },
  {
    id: 's6', name: 'Aisha Mohammed', goal: 'SJSU · Mechanical Engineering',
    tasks: [{ id: 't6', title: 'Cal Grant GPA verification', dueInDays: 20, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 8,
  },
  {
    id: 's7', name: 'Ethan Brooks', goal: 'Cal Poly · Kinesiology',
    tasks: [{ id: 't7', title: 'Supplemental questions', dueInDays: 6, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 4,
  },
  {
    id: 's8', name: 'Grace Kim', goal: 'UC Berkeley · Economics',
    tasks: [{ id: 't8', title: 'UC Transfer Academic Update', dueInDays: 18, done: true }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 1,
  },
  {
    id: 's9', name: 'Luis Ortega', goal: 'SJSU · Business',
    tasks: [{ id: 't9', title: 'Confirm ADT intent', dueInDays: 25, done: false }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 2,
  },
  {
    id: 's10', name: 'Hannah Wu', goal: 'Cal State East Bay · Biology',
    tasks: [{ id: 't10', title: 'Supplemental application', dueInDays: 30, done: true }],
    askedForHelp: false, wInRequiredCourse: null, daysSinceOpened: 3,
  },
];

/** The demo student whose phone is shown on the Student screen. */
export const DEMO_STUDENT_ID = 'you';

function shortDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

/** Realistic sample messages, written for this demo (not real messages). */
export function sampleMessages() {
  return [
    {
      id: 'supp',
      label: 'Supplemental form',
      text: `Subject: Action Required: Supplemental Application\n\nDear Applicant,\n\nYour application to the Nursing program requires a completed Supplemental Application before your file can be reviewed. Log in to the applicant portal and submit all supplemental items, including the prerequisite course verification form, no later than 11:59 p.m. on ${shortDate(5)}. Applications without a complete supplemental will be withdrawn from consideration for the impacted program. This is an automated message; please do not reply.\n\nOffice of Undergraduate Admissions`,
    },
    {
      id: 'aid',
      label: 'Financial aid notice',
      text: `Subject: Your 2027-28 Financial Aid Status: Verification Selected\n\nYour Free Application for Federal Student Aid (FAFSA) has been selected for verification. Federal regulations require us to confirm the information you reported before any aid can be disbursed. Please upload the Verification Worksheet and a signed copy of the requested tax documentation through the student portal's To-Do List by ${shortDate(9)}. Incomplete files may result in delayed or cancelled awards. Check your To-Do List regularly for additional requirements.\n\nFinancial Aid & Scholarship Office`,
    },
    {
      id: 'adt',
      label: 'ADT message',
      text: `Subject: Important Information Regarding Your Associate Degree for Transfer\n\nOur records indicate you indicated on your application that you are pursuing an Associate Degree for Transfer (ADT). To receive ADT admission consideration, you must confirm your ADT status in your applicant portal and ensure the degree will be awarded by the end of the spring term. Students who do not confirm by ${shortDate(14)} will be reviewed as non-ADT applicants, which may affect priority admission. Final verification of ADT completion will be required on your final transcript.\n\nAdmissions & Recruitment`,
    },
  ];
}
