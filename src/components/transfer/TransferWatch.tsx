'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { marketingFontVars } from '@/components/marketing/fonts';
import { parseCsvText, parseFile, type ParsedFile } from '@/lib/transfer/parse';
import { applyMapping, autoMap, coreFieldsFor, FIELD_LABELS, type Mapping } from '@/lib/transfer/schema';
import { evaluateAll, LINK_LABEL, LINK_ORDER, SAMPLE_AS_OF, STATUS_LABEL, todayUtc, type Cohort, type LinkKind, type Status } from '@/lib/transfer/engine';
import { downloadCsv, toCsv } from '@/lib/transfer/export';
import { SAMPLE_CSV, SAMPLE_FILENAME } from '@/lib/transfer/sample';
import { FileDrop, type FileDropHandle } from './FileDrop';
import { useConfirm } from './ConfirmDialog';
import { ColumnMapper } from './ColumnMapper';
import { Inspector, StatusIcon, StudentList } from './ResultsTable';
import { Glyph } from './glyphs';
import s from './watch.module.css';

type Source = { kind: 'sample' | 'file' | 'none'; name: string };

interface Loaded {
  source: Source;
  parsed: ParsedFile;
  mapping: Mapping;
  /** Date the rules measure from: today for real files, a fixed date for the sample. */
  asOf: Date;
}

/** The cleared state: no file, no rows. */
const EMPTY: Loaded = {
  source: { kind: 'none', name: 'No file loaded' },
  parsed: { headers: [], rows: [], headerLine: 1 },
  mapping: {},
  asOf: SAMPLE_AS_OF,
};

function loadSample(): Loaded {
  const parsed = parseCsvText(SAMPLE_CSV);
  return { source: { kind: 'sample', name: SAMPLE_FILENAME }, parsed, mapping: autoMap(parsed.headers), asOf: SAMPLE_AS_OF };
}

const STATUS_ORDER: Status[] = ['red', 'yellow', 'unknown', 'green'];
const COUNT_CLASS: Record<Status, string> = { red: s.cRed, yellow: s.cAmber, unknown: s.cGray, green: s.cGreen };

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
  // Opens on the counselor list with the bundled sample. Nothing persists: a refresh clears everything.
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

  const all = useMemo(
    () => evaluateAll(applyMapping(data.parsed.rows, data.mapping), data.asOf),
    [data.parsed.rows, data.mapping, data.asOf],
  );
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

  const missingCore = coreFieldsFor(data.mapping).filter(f => data.mapping[f] === undefined);
  const needsMapper = data.source.kind === 'file' && missingCore.length > 0;
  const currentName = data.source.kind === 'sample' ? 'the sample file' : data.source.kind === 'none' ? 'an empty page' : data.source.name;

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

  const onFile = async (file: File) => {
    setError(null);
    if (!(await confirmReplace())) return;
    setBusy(true);
    try {
      const parsed = await parseFile(file);
      if (!parsed.headers.length || !parsed.rows.length) throw new Error('it has no rows to read.');
      const mapping = autoMap(parsed.headers);
      if (Object.keys(mapping).length === 0) {
        throw new Error('it doesn\u2019t look like a student export. None of its columns match fields like Name, Major, GPA, Units or Last check-in.');
      }
      setData({ source: { kind: 'file', name: file.name }, parsed, mapping, asOf: todayUtc() });
      setContacted(new Set());
      resetView();
    } catch (e) {
      const why = e instanceof Error ? e.message : 'the file could not be read.';
      setError(`Didn\u2019t load ${file.name}: ${why} Still showing ${currentName}.`);
    } finally {
      setBusy(false);
    }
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
        : 'This empties the page. Nothing is stored, so you\u2019ll need to upload the file again.',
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
            Upload export
          </button>
        </nav>
      </div>

      {/* Hero */}
      <header className={s.hero}>
        <h1 className={s.h1}>Who to call <span>this week.</span></h1>
        <p className={s.sub}>Transfer students who are behind on a deadline, a requirement, or a check-in.</p>
        <div className={s.heroActions}>
          <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`} onClick={() => drop.current?.open()}>
            Upload a student export
          </button>
          <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnLarge}`} onClick={switchToSample}>
            Load sample
          </button>
        </div>
        <p className={s.caption}>CSV or XLSX · Runs in your browser. Disconnect Wi-Fi, it still works.</p>
      </header>

      {/* The app */}
      <section className={s.stage} aria-label="Transfer Watch app">
        <FileDrop ref={drop} onFile={onFile} className={s.window}>
          <div className={s.chrome}>
            <span className={s.lights} aria-hidden="true"><span /><span /><span /></span>
            <span className={s.crumbs}>
              Transfer Center <span aria-hidden="true">/</span> <strong>{data.source.name}</strong>
            </span>
          </div>

          {data.source.kind === 'sample' && (
            <div className={s.strip} role="note">
              <span><strong>Example data.</strong> All students are fictional.</span>
              <span>{SAMPLE_FILENAME}</span>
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

              <div className={s.group}>
                <span className={`${s.mono} ${s.groupLabel}`}>Data</span>
                <div className={s.fileCard}>
                  <span className={s.fileName}>{data.source.name}</span>
                  <span className={s.fileMeta} aria-live="polite">
                    {busy
                      ? 'Reading in your browser…'
                      : data.source.kind === 'none' ? 'Nothing loaded' : `${all.length} ${all.length === 1 ? 'student' : 'students'}${data.parsed.headerLine > 1 ? ` · header on row ${data.parsed.headerLine}` : ''}`}
                  </span>
                  <span className={s.fileActions}>
                    <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={() => drop.current?.open()}>Upload</button>
                    {data.source.kind !== 'sample' && (
                      <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={switchToSample}>Sample</button>
                    )}
                    {data.source.kind !== 'none' && (
                      <button type="button" className={`${s.btn} ${s.btnDanger} ${s.btnSmall}`} onClick={clearData}>Clear data</button>
                    )}
                  </span>
                </div>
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

              {(error || (data.source.kind === 'file' && missingCore.length > 0)) && (
                <div className={s.notices}>
                  {error && <p className={s.error} role="alert">{error}</p>}
                  {data.source.kind === 'file' && missingCore.length > 0 && (
                    <p className={s.warn} role="status">
                      <strong>This file is missing {missingCore.length} {missingCore.length === 1 ? 'column' : 'columns'}:</strong>{' '}
                      {missingCore.map(f => FIELD_LABELS[f]).join(', ')}. Rules that need {missingCore.length === 1 ? 'it are' : 'them are'} skipped,
                      and students without enough data show as <strong>Check file</strong>, not On track.
                    </p>
                  )}
                  {needsMapper && (
                    <ColumnMapper headers={data.parsed.headers} mapping={data.mapping} onChange={m => setData(d => ({ ...d, mapping: m }))} />
                  )}
                </div>
              )}

              {results.length ? (
                <StudentList rows={results} selectedId={selected?.row._row ?? null} contacted={contacted} onSelect={select} />
              ) : (
                <div className={s.empty}>
                  {data.source.kind === 'none' ? (
                    <>
                      <strong>No students loaded</strong>
                      <span>Upload a student export, or load the sample.</span>
                      <span className={s.fileActions} style={{ marginTop: 8, justifyContent: 'center' }}>
                        <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={() => drop.current?.open()}>Upload export</button>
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
