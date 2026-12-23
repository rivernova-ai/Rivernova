// Quick check for Transfer Watch: counts add up, tags match reasons, the Planner file works alone,
// and banned copy stays out. Run: npm run check:transfer
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsvText } from '../src/lib/transfer/parse';
import { applyMapping, autoMap, type Field } from '../src/lib/transfer/schema';
import { applyPlannerMapping, autoMapPlanner, matchPlanner } from '../src/lib/transfer/planner';
import { evaluateAll, LEAK_LABEL, LEAK_ORDER, reasonFor, SAMPLE_AS_OF, type Item, type LeakKind } from '../src/lib/transfer/engine';
import { countProblems, NO_FILTERS, summarize, type BucketFilter, type Filters } from '../src/lib/transfer/counts';
import { SAMPLE_CSV, SAMPLE_PLANNER_CSV } from '../src/lib/transfer/sample';

let passed = 0;
const check = (name: string, fn: () => void) => {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (e) { console.error(`FAIL ${name}\n     ${(e as Error).message}`); process.exitCode = 1; }
};

const sisParsed = parseCsvText(SAMPLE_CSV);
const sisMapping = autoMap(sisParsed.headers);
const sisRows = applyMapping(sisParsed.rows, sisMapping);
const mapped = new Set(Object.keys(sisMapping) as Field[]);
const plParsed = parseCsvText(SAMPLE_PLANNER_CSV);
const plRows = applyPlannerMapping(plParsed.rows, autoMapPlanner(plParsed.headers));

const both = evaluateAll(sisRows, plRows, matchPlanner(sisRows, plRows), mapped, SAMPLE_AS_OF);
const plannerOnly = evaluateAll([], plRows, matchPlanner([], plRows), new Set(), SAMPLE_AS_OF);
const byFirst = (items: Item[], first: string) => items.find(i => i.firstName === first)!;

// ── 4 · counts add up, under every filter combination ──
check('sample: queue total = red + yellow + green', () => {
  const s = summarize(both, NO_FILTERS, true);
  const sum = s.buckets.red + s.buckets.yellow + s.buckets.green;
  assert.equal(s.results.length, 16);
  assert.equal(sum, s.results.length, `queue ${s.results.length}, buckets ${sum}`);
});

check('every filter combination: counts add up', () => {
  const buckets: BucketFilter[] = [null, 'red', 'yellow', 'green', 'notInTsp'];
  const leaks: (LeakKind | null)[] = [null, ...LEAK_ORDER];
  const campuses = [null, ...new Set(both.map(i => i.target).filter(Boolean))];
  for (const [items, sisLoaded] of [[both, true], [plannerOnly, false]] as const)
    for (const bucket of buckets) for (const leak of leaks) for (const campus of campuses) for (const query of ['', 'a', 'zzz']) {
      const f: Filters = { bucket, leak, campus, query };
      const problems = countProblems(summarize(items, f, sisLoaded), f);
      assert.deepEqual(problems, [], JSON.stringify(f));
    }
});

// ── 3 · Not in TSP yet ──
check('sample: Not in TSP yet = 7', () => {
  assert.equal(summarize(both, NO_FILTERS, true).notInTsp, 7);
});

// ── 2 · tags come from the same rule as the reason ──
check('Kevin, Sara, Daniel are tagged Golden Four', () => {
  for (const first of ['Kevin', 'Sara', 'Daniel']) {
    const r = reasonFor(byFirst(both, first));
    assert.ok(r, `${first} has no reason`);
    assert.equal(r.tag, 'Golden Four', `${first} tagged ${r.tag}: ${r.text}`);
    assert.match(r.text, /^(A2|B4)/, `${first} reason is "${r.text}"`);
  }
});

check('every row, every leak filter: the tag names the flag the reason came from', () => {
  for (const items of [both, plannerOnly]) for (const i of items) for (const focus of [null, ...LEAK_ORDER]) {
    const r = reasonFor(i, focus);
    if (!r) { assert.equal(i.flags.length, 0); continue; }
    assert.equal(r.tag, LEAK_LABEL[r.flag.kind]);
    assert.equal(r.text, r.flag.title);
    assert.ok(i.flags.includes(r.flag));
    if (focus && i.flags.some(f => f.kind === focus)) assert.equal(r.kind, focus, `${i.name} under ${focus}`);
  }
});

check('A2 / B4 reasons are only ever tagged Golden Four', () => {
  for (const i of both) for (const f of i.flags) if (/^(A2|B4) /.test(f.title)) assert.equal(f.kind, 'golden', `${i.name}: ${f.title}`);
});

// ── 1 · the Planner file alone ──
check('Planner file only: 9 rows, TSP window + 6-semester clock fire, no SIS-only flags', () => {
  assert.equal(plannerOnly.length, 9);
  const kinds = new Set(plannerOnly.flatMap(i => i.flags.map(f => f.kind)));
  assert.ok(kinds.has('window'), 'no TSP window flag');
  assert.ok(kinds.has('clock'), 'no 6-semester clock flag');
  for (const k of ['golden', 'pace', 'ghost'] as const) assert.ok(!kinds.has(k), `${k} fired without the SIS file`);
  assert.equal(reasonFor(byFirst(plannerOnly, 'Priya'))?.kind, 'window');
});

check('SIS added: Golden Four and pace / GPA turn on', () => {
  const kinds = new Set(both.flatMap(i => i.flags.map(f => f.kind)));
  assert.ok(kinds.has('golden') && kinds.has('pace'));
});

// ── copy rules ──
check('no banned words or dollar figures in Transfer Watch code', () => {
  const roots = ['src/components/transfer', 'src/lib/transfer', 'src/app/transfer-watch'];
  const files: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else files.push(p); } };
  roots.forEach(walk);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.ok(!/advising|admissions?\b/i.test(text), `banned word in ${f}`);
    assert.ok(!/\$\s?\d/.test(text), `dollar figure in ${f}`);
  }
});

console.log(`\n${passed} passed${process.exitCode ? ', some failed' : ''}`);
