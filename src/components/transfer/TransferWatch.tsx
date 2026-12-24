'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { marketingFontVars } from '@/components/marketing/fonts';
import { parseCsvText, parseFile, type ParsedFile } from '@/lib/transfer/parse';
import { applyMapping, autoMap, FIELD_LABELS, missingCore, type Mapping } from '@/lib/transfer/schema';
import {
  applyPlannerMapping, autoMapPlanner, looksLikePlanner, mergeSources, plannerCanMatch,
  type MatchMethod, type PlannerMapping,
} from '@/lib/transfer/planner';
import { evaluateAll, LINK_LABEL, LINK_ORDER, SAMPLE_AS_OF, STATUS_LABEL, todayUtc, type Cohort, type LinkKind, type Status } from '@/lib/transfer/engine';
import { downloadCsv, toCsv } from '@/lib/transfer/export';
import { SAMPLE_CSV, SAMPLE_FILENAME, SAMPLE_PLANNER_CSV, SAMPLE_PLANNER_FILENAME } from '@/lib/transfer/sample';
import { FileDrop, type FileDropHandle } from './FileDrop';
import { SourceSlot } from './Sources';
import { useConfirm } from './ConfirmDialog';
import { ColumnMapper } from './ColumnMapper';
import { Inspector, StatusIcon, StudentList } from './ResultsTable';
import { Glyph } from './glyphs';
import s from './watch.module.css';

/** One loaded file: its name, parsed rows, and how its columns map. */
interface Source<M> { name: string; parsed: ParsedFile; mapping: M }

interface Loaded {
  /** sample = the bundled files; file = the counselor's own; none = cleared. */
  kind: 'sample' | 'file' | 'none';
  sis: Source<Mapping> | null;
  planner: Source<PlannerMapping> | null;
  /** Date the rules measure from: today for real files, a fixed date for the sample. */
  asOf: Date;
}

/** The cleared state: no files, no rows. */
const EMPTY: Loaded = { kind: 'none', sis: null, planner: null, asOf: SAMPLE_AS_OF };

function loadSample(): Loaded {
  const sis = parseCsvText(SAMPLE_CSV);
  const planner = parseCsvText(SAMPLE_PLANNER_CSV);
  return {
    kind: 'sample',
    sis: { name: SAMPLE_FILENAME, parsed: sis, mapping: autoMap(sis.headers) },
    planner: { name: SAMPLE_PLANNER_FILENAME, parsed: planner, mapping: autoMapPlanner(planner.headers) },
    asOf: SAMPLE_AS_OF,
  };
}

type SourceKind = 'sis' | 'planner';
const SOURCE_LABEL: Record<SourceKind, string> = { sis: 'SIS export', planner: 'CSU Transfer Planner export' };
const MATCH_SHORT: Record<MatchMethod, string> = { email: 'email', name_dob: 'name + DOB', id: 'CCID' };

/** Reads a file in the browser and tells the SIS export from the CSU Transfer Planner export by its columns. */
async function readExport(file: File): Promise<{ kind: SourceKind; parsed: ParsedFile }> {
  const parsed = await parseFile(file);
  if (!parsed.headers.length || !parsed.rows.length) throw new Error('it has no rows to read.');
  if (looksLikePlanner(parsed.headers)) return { kind: 'planner', parsed };
  if (Object.keys(autoMap(parsed.headers)).length === 0) {
    throw new Error('it doesn\u2019t look like a SIS export or a CSU Transfer Planner export. None of its columns match fields like Name, Major, GPA, Units, Last check-in or Current TSP Status.');
  }
  return { kind: 'sis', parsed };
}

const STATUS_ORDER: Status[] = ['red', 'yellow', 'unknown', 'green'];
const COUNT_CLASS: Record<Status, string> = { red: s.cRed, yellow: s.cAmber, unknown: s.cGray, green: s.cGreen };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

function Lock({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 100 100" className={s.brandMark} aria-hidden="true">
      <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
      <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
    </svg>
  );
}

export function TransferWatch() {
  // Opens on the counselor list with the bundled sample files. Nothing persists: a refresh clears everything.
  const [data, setData] = useState<Loaded>(loadSample);
  const [contacted, setContacted] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'all' | Cohort>('all');
  const [statusFilter, setStatusFilter] = useState<Status | null>(null);
  const [linkFilter, setLinkFilter] = useState<LinkKind | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  const { confirm, dialog } = useConfirm();
  const drop = useRef<FileDropHandle>(null);
  const inspectorRef = useRef<HTMLElement>(null);

  // SIS rows, Planner rows, then one joined list of students.
  const sisRows = useMemo(() => (data.sis ? applyMapping(data.sis.parsed.rows, data.sis.mapping) : null), [data.sis]);
  const plannerRows = useMemo(
    () => (data.planner ? applyPlannerMapping(data.planner.parsed.rows, data.planner.mapping) : null),
    [data.planner],
  );
  const merged = useMemo(() => mergeSources(sisRows, plannerRows), [sisRows, plannerRows]);
  const all = useMemo(() => evaluateAll(merged.rows, data.asOf), [merged, data.asOf]);
  const freshmenCount = all.filter(r => r.cohort === 'freshman').length;
  const transferCount = all.length - freshmenCount;
  const showViews = freshmenCount > 0 && transferCount > 0;

  // Filters, in order: cohort view → search → link type → status.
  const base = useMemo(() => {
    const byView = showViews && view !== 'all' ? all.filter(r => r.cohort === view) : all;
    const q = query.trim().toLowerCase();
    if (!q) return byView;
    return byView.filter(r =>
      [r.row.name, r.row.student_id, r.row.major, r.row.target_campus].some(v => (v ?? '').toLowerCase().includes(q)),
    );
  }, [all, showViews, view, query]);

  // How many students link to each object type (a "search around" from Student to Deadlines, Courses...).
  const linkCounts = useMemo(() => {
    const c = Object.fromEntries(LINK_ORDER.map(k => [k, 0])) as Record<LinkKind, number>;
    for (const r of base) for (const k of new Set(r.reasons.map(x => x.kind))) c[k] += 1;
    return c;
  }, [base]);

  const scoped = useMemo(
    () => (linkFilter ? base.filter(r => r.reasons.some(x => x.kind === linkFilter)) : base),
    [base, linkFilter],
  );

  const counts = useMemo(() => {
    const c: Record<Status, number> = { red: 0, yellow: 0, unknown: 0, green: 0 };
    for (const r of scoped) c[r.status] += 1;
    return c;
  }, [scoped]);

  const results = useMemo(
    () => (statusFilter ? scoped.filter(r => r.status === statusFilter) : scoped),
    [scoped, statusFilter],
  );

  // Selection is derived: keep the chosen student if still visible, else the most urgent one.
  const selected = results.find(r => r.row._row === selectedId) ?? results[0] ?? null;

  const ownSis = data.kind === 'file' && data.sis !== null;
  const missingCols = data.sis ? missingCore(data.sis.mapping, data.planner !== null) : [];
  const needsMapper = ownSis && missingCols.length > 0;
  const plannerUnmatchable = data.sis !== null && data.planner !== null && !plannerCanMatch(data.planner.mapping);
  const fullSample = data.kind === 'sample' && data.sis !== null && data.planner !== null;
  const fileNames = [data.sis?.name, data.planner?.name].filter(Boolean).join(' + ');
  const currentName = data.kind === 'sample' ? 'the sample files' : data.kind === 'none' ? 'an empty page' : fileNames;

  // What each Data slot says about its file: a status badge, one detail line, and the full story on hover.
  const sisSlot = (() => {
    if (!data.sis) return { status: '', detail: '', hint: undefined, tone: 'ok' as const };
    const header = data.sis.parsed.headerLine > 1 ? ` Header row is row ${data.sis.parsed.headerLine}.` : '';
    return missingCols.length
      ? {
          status: plural(sisRows?.length ?? 0, 'student'),
          detail: `${plural(missingCols.length, 'key column')} missing`,
          hint: `Missing: ${missingCols.map(f => FIELD_LABELS[f]).join(', ')}.${header}`,
          tone: 'warn' as const,
        }
      : { status: plural(sisRows?.length ?? 0, 'student'), detail: 'All key columns found', hint: header.trim() || undefined, tone: 'ok' as const };
  })();
  const plannerSlot = (() => {
    const total = plannerRows?.length ?? 0;
    const m = merged.match;
    if (!data.planner) return { status: '', detail: '', hint: undefined, tone: 'ok' as const };
    if (!data.sis) return { status: plural(total, 'TSP record'), detail: 'Add the SIS export to match', hint: undefined, tone: 'ok' as const };
    if (plannerUnmatchable || !m) {
      return { status: 'Can\u2019t match to SIS', detail: 'Needs email, CCID or name + DOB', hint: 'The Planner export needs an Email Address, a CCID, or First Name, Last Name and Date of Birth columns.', tone: 'warn' as const };
    }
    const unmatched = m.plannerOnly.length;
    const by = (Object.keys(m.counts) as MatchMethod[]).filter(k => m.counts[k] > 0).map(k => `${m.counts[k]} by ${MATCH_SHORT[k]}`).join(' · ');
    return {
      status: `${total - unmatched} of ${total} matched`,
      detail: unmatched ? `${unmatched} not in the SIS export` : by || 'No matches',
      hint: `Matched ${by || 'none'}.${unmatched ? ` ${plural(unmatched, 'Planner student')} not found in the SIS export.` : ''}`,
      tone: unmatched ? ('warn' as const) : ('ok' as const),
    };
  })();

  const resetView = () => { setView('all'); setStatusFilter(null); setLinkFilter(null); setQuery(''); setSelectedId(null); };

  const marksLine = () =>
    `You marked ${contacted.size} ${contacted.size === 1 ? 'student' : 'students'} as contacted. Those marks aren\u2019t saved anywhere, so export CSV first if you want to keep them.`;

  const confirmReplace = async () =>
    contacted.size === 0 ||
    (await confirm({ title: 'Replace the current list?', body: marksLine(), confirmLabel: 'Replace' }));

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };

  // One or both exports, from a drop or the picker. Each file goes to its slot by its columns.
  const onFiles = async (files: File[]) => {
    if (!files.length) return;
    setError(null);
    if (!(await confirmReplace())) return;
    setBusy(true);
    // The counselor's own files never mix with the sample: the first one clears it.
    let next: Loaded = data.kind === 'sample' ? EMPTY : data;
    const loaded: string[] = [];
    const errors: string[] = [];
    for (const file of files) {
      try {
        const { kind, parsed } = await readExport(file);
        next = kind === 'planner'
          ? { ...next, kind: 'file', planner: { name: file.name, parsed, mapping: autoMapPlanner(parsed.headers) }, asOf: todayUtc() }
          : { ...next, kind: 'file', sis: { name: file.name, parsed, mapping: autoMap(parsed.headers) }, asOf: todayUtc() };
        loaded.push(`${file.name} as the ${SOURCE_LABEL[kind]}`);
      } catch (e) {
        errors.push(`Didn\u2019t load ${file.name}: ${e instanceof Error ? e.message : 'the file could not be read.'}`);
      }
    }
    if (loaded.length) {
      setData(next);
      setContacted(new Set());
      resetView();
      showToast(loaded.length === 1 ? `Loaded ${loaded[0]}` : `Loaded ${loaded.length} files`);
    }
    if (errors.length) setError(`${errors.join(' ')}${loaded.length ? '' : ` Still showing ${currentName}.`}`);
    setBusy(false);
  };

  const removeSource = async (kind: SourceKind) => {
    if (contacted.size > 0 && !(await confirm({ title: `Remove the ${SOURCE_LABEL[kind]}?`, body: marksLine(), confirmLabel: 'Remove' }))) return;
    setData(d => {
      const next: Loaded = kind === 'sis' ? { ...d, sis: null } : { ...d, planner: null };
      return next.sis || next.planner ? next : EMPTY;
    });
    setContacted(new Set());
    setError(null);
    resetView();
  };

  const switchToSample = async () => {
    if (!(await confirmReplace())) return;
    setData(loadSample());
    setContacted(new Set());
    setError(null);
    resetView();
  };

  // Empties the page. Nothing is stored anywhere, so this is the whole "delete".
  const clearData = async () => {
    const ok = await confirm({
      title: 'Clear all students?',
      body: contacted.size
        ? `This empties the page. ${marksLine()}`
        : 'This empties the page. Nothing is stored, so you\u2019ll need to upload the files again.',
      confirmLabel: 'Clear data',
      tone: 'danger',
    });
    if (!ok) return;
    setData(EMPTY);
    setContacted(new Set());
    setError(null);
    resetView();
    showToast('Page cleared');
  };

  const select = (id: number) => {
    setSelectedId(id);
    // On narrow screens the detail panel sits below the list: bring it into view.
    const el = inspectorRef.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleContacted = (id: number) =>
    setContacted(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const listTitle = statusFilter ? STATUS_LABEL[statusFilter] : linkFilter ? `Linked to ${LINK_LABEL[linkFilter].toLowerCase()}` : 'Who to call';

  return (
    <div className={`${s.page} ${marketingFontVars}`}>
      {/* Floating pill nav */}
      <div className={s.navWrap}>
        <nav className={s.nav} aria-label="Transfer Watch">
          <span className={s.brand}><Logo />Rivernova</span>
          <span className={s.navSep} aria-hidden="true" />
          <span className={s.navProduct}>Transfer Watch</span>
          <span className={s.navSep} aria-hidden="true" />
          <span className={s.navLock}><Lock />No student data leaves your browser.</span>
          <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={() => drop.current?.open()}>
            Upload exports
          </button>
        </nav>
      </div>

      {/* Hero */}
      <header className={s.hero}>
        <h1 className={s.h1}>Who to call <span>this week.</span></h1>
        <p className={s.sub}>Transfer students who are behind on a deadline, a requirement, or a check-in.</p>
        <div className={s.heroActions}>
          <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`} onClick={() => drop.current?.open()}>
            Upload your exports
          </button>
          <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnLarge}`} onClick={switchToSample}>
            Load sample
          </button>
        </div>
        <p className={s.caption}>SIS export + CSU Transfer Planner · CSV or XLSX · Runs in your browser. Disconnect Wi-Fi, it still works.</p>
      </header>

      {/* The app */}
      <section className={s.stage} aria-label="Transfer Watch app">
        <FileDrop ref={drop} onFiles={onFiles} className={s.window}>
          <div className={s.chrome}>
            <span className={s.lights} aria-hidden="true"><span /><span /><span /></span>
            <span className={s.crumbs}>
              Transfer Center <span aria-hidden="true">/</span> <strong>{fileNames || 'No file loaded'}</strong>
            </span>
          </div>

          {data.kind === 'sample' && (
            <div className={s.strip} role="note">
              <span><strong>Example data.</strong> All students are fictional.</span>
              <span>{data.sis && data.planner ? 'SIS + Planner samples' : fileNames}</span>
            </div>
          )}

          <div className={s.app}>
            {/* Sidebar */}
            <aside className={s.side} aria-label="Filters">
              {showViews && (
                <div className={s.group} role="group" aria-label="Which students">
                  <span className={`${s.mono} ${s.groupLabel}`}>Views</span>
                  {([
                    ['all', 'All students', all.length],
                    ['freshman', 'CSU TSP freshmen', freshmenCount],
                    ['transfer', 'Transfer', transferCount],
                  ] as const).map(([v, label, n]) => (
                    <button key={v} type="button" className={s.navItem} aria-pressed={view === v} onClick={() => { setView(v); setStatusFilter(null); }}>
                      <span className={s.navLeft}>{label}</span>
                      <span className={s.count}>{n}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className={s.group} role="group" aria-label="Status">
                <span className={`${s.mono} ${s.groupLabel}`}>Status</span>
                <button type="button" className={s.navItem} aria-pressed={statusFilter === null} onClick={() => setStatusFilter(null)}>
                  <span className={s.navLeft}>Everyone</span>
                  <span className={s.count}>{scoped.length}</span>
                </button>
                {STATUS_ORDER.filter(st => st !== 'unknown' || counts.unknown > 0).map(st => (
                  <button
                    key={st}
                    type="button"
                    className={s.navItem}
                    aria-pressed={statusFilter === st}
                    disabled={counts[st] === 0}
                    onClick={() => setStatusFilter(statusFilter === st ? null : st)}
                  >
                    <span className={`${s.navLeft} ${COUNT_CLASS[st]}`}><StatusIcon status={st} />{STATUS_LABEL[st]}</span>
                    <span className={`${s.count} ${COUNT_CLASS[st]}`}>{counts[st]}</span>
                  </button>
                ))}
              </div>

              {LINK_ORDER.some(k => linkCounts[k] > 0) && (
                <div className={s.group} role="group" aria-label="Linked to">
                  <span className={`${s.mono} ${s.groupLabel}`}>Linked to</span>
                  {LINK_ORDER.filter(k => linkCounts[k] > 0).map(k => (
                    <button
                      key={k}
                      type="button"
                      className={s.navItem}
                      aria-pressed={linkFilter === k}
                      onClick={() => { setLinkFilter(linkFilter === k ? null : k); setStatusFilter(null); }}
                    >
                      <span className={`${s.navLeft} ${s.navGlyph}`}><Glyph kind={k} />{LINK_LABEL[k]}</span>
                      <span className={s.count}>{linkCounts[k]}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className={`${s.group} ${s.dataGroup}`}>
                <span className={`${s.mono} ${s.groupLabel}`}>Data</span>
                <div className={s.slots}>
                  <SourceSlot
                    label="SIS export"
                    fileName={data.sis?.name ?? null}
                    {...sisSlot}
                    emptyText="From Colleague, Banner or PeopleSoft: units, GPA, Cal-GETC and check-ins."
                    onFile={f => onFiles([f])}
                    onRemove={() => removeSource('sis')}
                  />
                  <SourceSlot
                    label="CSU Transfer Planner"
                    fileName={data.planner?.name ?? null}
                    {...plannerSlot}
                    emptyText="The TSP export from the CSU Transfer Planner: who signed up for TSP."
                    onFile={f => onFiles([f])}
                    onRemove={() => removeSource('planner')}
                  />
                </div>
                <span className={s.slotFoot} aria-live="polite">
                  {busy && <span className={s.fileMeta}>Reading in your browser…</span>}
                  {!busy && !fullSample && (
                    <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={switchToSample}>Load sample</button>
                  )}
                  {!busy && data.kind !== 'none' && (
                    <button type="button" className={`${s.btn} ${s.btnDanger} ${s.btnSmall}`} onClick={clearData}>Clear data</button>
                  )}
                </span>
              </div>

              <p className={s.sideNote}>Rules are configurable per college. These values are placeholders.</p>
            </aside>

            {/* List */}
            <div className={s.listPane}>
              <div className={s.listHead}>
                <h2 className={s.listTitle}>{listTitle}<small>{results.length}</small></h2>
                <label className={s.searchWrap}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                    <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M9.2 9.2L12.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <input
                    className={s.search}
                    type="search"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search students"
                    aria-label="Search students"
                  />
                </label>
                <button
                  type="button"
                  className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`}
                  onClick={() => { downloadCsv(toCsv(results, contacted)); showToast(`Exported ${results.length} ${results.length === 1 ? 'student' : 'students'} to transfer-watch.csv`); }}
                  disabled={!results.length}
                >
                  Export CSV
                </button>
              </div>

              {(error || (ownSis && missingCols.length > 0) || plannerUnmatchable) && (
                <div className={s.notices}>
                  {error && <p className={s.error} role="alert">{error}</p>}
                  {ownSis && missingCols.length > 0 && (
                    <p className={s.warn} role="status">
                      <strong>Your SIS export is missing {missingCols.length} {missingCols.length === 1 ? 'column' : 'columns'}:</strong>{' '}
                      {missingCols.map(f => FIELD_LABELS[f]).join(', ')}. Rules that need {missingCols.length === 1 ? 'it are' : 'them are'} skipped,
                      and students without enough data show as <strong>Check file</strong>, not On track.
                    </p>
                  )}
                  {plannerUnmatchable && (
                    <p className={s.warn} role="status">
                      <strong>The Planner export can{'\u2019'}t be matched to the SIS export.</strong> It needs an Email Address, a CCID,
                      or First Name, Last Name and Date of Birth columns, so its students show as not found.
                    </p>
                  )}
                  {needsMapper && data.sis && (
                    <ColumnMapper
                      headers={data.sis.parsed.headers}
                      mapping={data.sis.mapping}
                      onChange={m => setData(d => (d.sis ? { ...d, sis: { ...d.sis, mapping: m } } : d))}
                    />
                  )}
                </div>
              )}

              {results.length ? (
                <StudentList rows={results} selectedId={selected?.row._row ?? null} contacted={contacted} onSelect={select} />
              ) : (
                <div className={s.empty}>
                  {data.kind === 'none' ? (
                    <>
                      <strong>No students loaded</strong>
                      <span>Upload your SIS export and CSU Transfer Planner export, or load the sample.</span>
                      <span className={s.fileActions} style={{ marginTop: 8, justifyContent: 'center' }}>
                        <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={() => drop.current?.open()}>Upload exports</button>
                        <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnSmall}`} onClick={switchToSample}>Load sample</button>
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>{all.length ? 'No students match' : 'No student rows found'}</strong>
                      <span>{all.length ? 'Clear the search or pick another filter.' : 'Check the column match above.'}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Inspector */}
            <Inspector
              anchorRef={inspectorRef}
              e={selected}
              contacted={selected ? contacted.has(selected.row._row) : false}
              onToggleContacted={toggleContacted}
            />
          </div>
        </FileDrop>
      </section>

      {dialog}
      {toast && (
        <div className={s.toast} role="status">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="currentColor" opacity="0.2" /><path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {toast}
        </div>
      )}
    </div>
  );
}
