// Quick check for Transfer Watch: the SIS export alone behaves like the live version, the CSU
// Transfer Planner export joins on email / name + date of birth / CCID and decides TSP status,
// the Planner works alone, real SIS headers auto-map, and banned copy stays out.
// Run: npm run check:transfer
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsvText } from '../src/lib/transfer/parse';
import { applyMapping, autoMap, missingCore, type Field } from '../src/lib/transfer/schema';
import { applyPlannerMapping, autoMapPlanner, looksLikePlanner, mergeSources } from '../src/lib/transfer/planner';
import { evaluateAll, RULES_CONFIG, SAMPLE_AS_OF, tspLabel, type Evaluated } from '../src/lib/transfer/engine';
import { toCsv } from '../src/lib/transfer/export';
import { SAMPLE_CSV, SAMPLE_PLANNER_CSV } from '../src/lib/transfer/sample';

let passed = 0;
const check = (name: string, fn: () => void) => {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (e) { console.error(`FAIL ${name}\n     ${(e as Error).message}`); process.exitCode = 1; }
};

const sisFile = (csv: string) => { const p = parseCsvText(csv); return applyMapping(p.rows, autoMap(p.headers)); };
const plannerFile = (csv: string) => { const p = parseCsvText(csv); return applyPlannerMapping(p.rows, autoMapPlanner(p.headers)); };

const sisRows = sisFile(SAMPLE_CSV);
const plRows = plannerFile(SAMPLE_PLANNER_CSV);
const sisOnly = evaluateAll(mergeSources(sisRows, null).rows, SAMPLE_AS_OF);
const both = evaluateAll(mergeSources(sisRows, plRows).rows, SAMPLE_AS_OF);
const plannerOnly = evaluateAll(mergeSources(null, plRows).rows, SAMPLE_AS_OF);

const who = (list: Evaluated[], name: string) => {
  const e = list.find(x => x.row.name === name);
  assert.ok(e, `${name} is not in the list`);
  return e;
};
const says = (e: Evaluated, re: RegExp) => e.reasons.some(r => re.test(r.text));

check('file detection: the Planner sample reads as the Planner, the SIS sample does not', () => {
  assert.ok(looksLikePlanner(parseCsvText(SAMPLE_PLANNER_CSV).headers));
  assert.ok(!looksLikePlanner(parseCsvText(SAMPLE_CSV).headers));
});

check('SIS export alone: 15 students, TSP from its own column, as on the live site', () => {
  assert.equal(sisOnly.length, 15);
  assert.ok(sisOnly.every(e => e.row.planner === undefined));
  assert.ok(says(who(sisOnly, 'Mia Chen'), /^Not signed up for CSU TSP/));
  assert.ok(says(who(sisOnly, 'Jordan Ellis'), /^Not signed up for CSU TSP/));
  assert.equal(who(sisOnly, 'Liam Wong').status, 'unknown'); // no TSP value in the file → Check file
});

check('SIS + Planner: 16 students; joins by email and by CCID; Grace is Planner-only', () => {
  assert.equal(both.length, 16);
  assert.equal(who(both, 'Isabella Garcia').row.planner?.method, 'email');
  assert.equal(who(both, 'Mia Chen').row.planner?.method, 'id');
  assert.equal(who(both, 'Grace Okafor').row.origin, 'planner-unmatched');
  assert.equal(who(both, 'Jordan Ellis').row.planner, null);
});

check('the Planner decides TSP: Active clears the flag, no record means not signed up', () => {
  assert.ok(!says(who(both, 'Mia Chen'), /Not signed up/));
  assert.ok(says(who(both, 'Liam Wong'), /^Not signed up for CSU TSP/));
  assert.ok(says(who(both, 'Jordan Ellis'), /^Not signed up for CSU TSP/));
  assert.equal(tspLabel(who(both, 'Jordan Ellis').row), 'Not in the Planner');
});

check('Withdrawn in the Planner is flagged once, without the sign-up or workshop flags', () => {
  const noah = who(both, 'Noah Patel');
  assert.ok(says(noah, /^CSU TSP status is Withdrawn in the Planner$/));
  assert.ok(!says(noah, /Not signed up|TSP workshop/));
  assert.equal(noah.status, 'yellow');
});

check('in the Planner but not the SIS export: flagged to check', () => {
  const grace = who(both, 'Grace Okafor');
  assert.ok(says(grace, /not found in the SIS export/));
  assert.equal(grace.cohort, 'freshman');
  assert.equal(grace.status, 'yellow');
});

check('the Planner alone: 6 students in the TSP cohort, nobody flagged as missing from the SIS export', () => {
  assert.equal(plannerOnly.length, 6);
  assert.ok(plannerOnly.every(e => e.cohort === 'freshman'));
  assert.ok(!plannerOnly.some(e => says(e, /SIS export/)));
  assert.ok(says(who(plannerOnly, 'Noah Patel'), /Withdrawn/));
});

check('Colleague-style SIS headers auto-map; first + last become one name', () => {
  const p = parseCsvText('Student ID,First Name,Last Name,Preferred Email,Birth Date,Cum Completed Units,Cum GPA,Major/ADT,Target Campus\n1001,Jordan,Ellis,jordan.ellis@example.edu,2007-03-14,12,3.10,Undeclared,San Jose State\n');
  const m = autoMap(p.headers);
  const want: Field[] = ['student_id', 'first_name', 'last_name', 'email', 'dob', 'cc_units_completed', 'cum_gpa', 'major', 'target_campus'];
  for (const f of want) assert.ok(m[f] !== undefined, `${f} did not map`);
  assert.equal(applyMapping(p.rows, m)[0].name, 'Jordan Ellis');
  assert.ok(!missingCore(m).includes('name'));
});

check('"Last, First" name columns read as "First Last"', () => {
  assert.equal(sisFile('Student ID,Name\n7,"Ellis, Jordan"\n')[0].name, 'Jordan Ellis');
  assert.equal(sisFile('Student ID,Name\n8,"Jordan Ellis, Jr."\n')[0].name, 'Jordan Ellis, Jr.');
});

check('name + date of birth joins when the emails differ (accents and formats ignored)', () => {
  const sis = sisFile("Student ID,First Name,Last Name,Email,Birth Date\n9001,José,O'Neil,jose@college.example.edu,2007-03-14\n");
  const pl = plannerFile('First Name,Last Name,Email Address,Date of Birth,CCID,CSU University,Current TSP Status,TSP Enrollment Date\nJose,ONeil,jose.personal@example.com,03/14/2007,,San José State University,Active,09/01/2026\n');
  const rows = mergeSources(sis, pl).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].planner?.method, 'name_dob');
});

check('the CSV export carries the CSU TSP column', () => {
  const header = toCsv(both, new Set()).split('\r\n')[0];
  assert.ok(header.split(',').includes('CSU TSP'));
});

check('the ASSIST link is assist.org itself, with no student data in it', () => {
  assert.equal(RULES_CONFIG.assistUrl, 'https://assist.org/');
});

check('no banned words, dollar figures or real college names in Transfer Watch code', () => {
  const roots = ['src/components/transfer', 'src/lib/transfer', 'src/app/transfer-watch'];
  const files: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else files.push(p); } };
  roots.forEach(walk);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.ok(!/advising|admissions?\b/i.test(text), `banned word in ${f}`);
    assert.ok(!/\$\s?\d/.test(text), `dollar figure in ${f}`);
    // Built for every institution: no specific college named in the product or its sample.
    assert.ok(!/ohlone/i.test(text), `college name in ${f}`);
  }
});

console.log(`\n${passed} passed${process.exitCode ? ', some failed' : ''}`);
