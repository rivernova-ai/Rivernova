'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { marketingFontVars } from '@/components/marketing/fonts';
import { parseCsvText, parseFile, type ParsedFile } from '@/lib/transfer/parse';
import { applyMapping, autoMap, FIELDS, FIELD_LABELS, missingCoreFields, type Field, type Mapping } from '@/lib/transfer/schema';
import {
  applyPlannerMapping, autoMapPlanner, looksLikePlanner, matchPlanner, plannerCanMatch,
  PLANNER_FIELDS, PLANNER_LABELS, type PlannerMapping,
} from '@/lib/transfer/planner';
import {
  currentTermLabel, evaluateAll, fmtDate, LEAK_LABEL, LEAK_ORDER, SAMPLE_AS_OF, todayUtc,
  type LeakKind,
} from '@/lib/transfer/engine';
import { summarize, type BucketFilter, type Filters } from '@/lib/transfer/counts';
import { downloadCsv, toCsv } from '@/lib/transfer/export';
import { SAMPLE_CSV, SAMPLE_FILENAME, SAMPLE_PLANNER_CSV, SAMPLE_PLANNER_FILENAME } from '@/lib/transfer/sample';
import { FileDrop, type FileDropHandle } from './FileDrop';
import { useConfirm } from './ConfirmDialog';
import { ColumnMapper } from './ColumnMapper';
import { Drawer, Queue } from './ResultsTable';
import { SourceSlot } from './Sources';
import { Glyph } from './glyphs';
import s from './watch.module.css';

type SourceKind = 'sample' | 'file' | 'none';

interface SisFile { kind: SourceKind; name: string; parsed: ParsedFile; mapping: Mapping }
interface PlannerFile { kind: 'sample' | 'file'; name: string; parsed: ParsedFile; mapping: PlannerMapping }

const EMPTY_SIS: SisFile = { kind: 'none', name: '', parsed: { headers: [], rows: [], headerLine: 1 }, mapping: {} };

function sampleSis(): SisFile {
  const parsed = parseCsvText(SAMPLE_CSV);
  return { kind: 'sample', name: SAMPLE_FILENAME, parsed, mapping: autoMap(parsed.headers) };
}
function samplePlanner(): PlannerFile {
  const parsed = parseCsvText(SAMPLE_PLANNER_CSV);
  return { kind: 'sample', name: SAMPLE_PLANNER_FILENAME, parsed, mapping: autoMapPlanner(parsed.headers) };
}

const BUCKET_TITLE: Record<Exclude<BucketFilter, null>, string> = {
  notInTsp: 'Not in TSP yet', red: 'Red · urgent', yellow: 'Yellow · watch', green: 'Green · on track',
};
const SIS_NOTE = 'Add SIS export to unlock course + GPA flags.';
/** Flags that need the SIS file (units, A2 / B4, GPA). */
const SIS_LEAKS: LeakKind[] = ['golden', 'pace'];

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

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function TransferWatch() {
  // Opens on the sample so the queue is visible. Nothing persists: a refresh clears everything.
  const [sis, setSis] = useState<SisFile>(sampleSis);
  const [planner, setPlanner] = useState<PlannerFile | null>(samplePlanner);
  const [contacted, setContacted] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bucket, setBucket] = useState<BucketFilter>(null);
  const [leakFilter, setLeakFilter] = useState<LeakKind | null>(null);
  const [campusFilter, setCampusFilter] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  /** 'auto' = show the most urgent student; null = drawer closed. */
  const [openKey, setOpenKey] = useState<string | null | 'auto'>('auto');
  const [mapper, setMapper] = useState<'sis' | 'planner' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  const { confirm, dialog } = useConfirm();
  const drop = useRef<FileDropHandle>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);

  const isSample = sis.kind === 'sample' || planner?.kind === 'sample';
  const asOf = isSample ? SAMPLE_AS_OF : todayUtc();
  const hasData = sis.kind !== 'none' || !!planner;
  /** The Planner export is the only required file. */
  const ready = !!planner;

  const sisRows = useMemo(() => applyMapping(sis.parsed.rows, sis.mapping), [sis.parsed.rows, sis.mapping]);
  const sisLoaded = sisRows.length > 0;
  const plannerRows = useMemo(() => (planner ? applyPlannerMapping(planner.parsed.rows, planner.mapping) : null), [planner]);
  const match = useMemo(() => (plannerRows ? matchPlanner(sisRows, plannerRows) : null), [sisRows, plannerRows]);
  const mapped = useMemo(() => new Set(Object.keys(sis.mapping) as Field[]), [sis.mapping]);
  const all = useMemo(
    () => (plannerRows ? evaluateAll(sisRows, plannerRows, match, mapped, asOf) : []),
    [sisRows, plannerRows, match, mapped, asOf],
  );

  // One filtered list feeds the queue, the summary tiles, the hero number and the pill counts.
  const filters: Filters = useMemo(
    () => ({ bucket, leak: leakFilter, campus: campusFilter, query }),
    [bucket, leakFilter, campusFilter, query],
  );
  const sum = useMemo(() => summarize(all, filters, sisLoaded, contacted), [all, filters, sisLoaded, contacted]);
  const results = sum.results;

  const actionable = results.filter(i => i.status !== 'green');
  const selected = openKey === null ? null : results.find(i => i.key === openKey) ?? (openKey === 'auto' ? results[0] ?? null : null);

  const missingCore = sis.kind === 'file' ? missingCoreFields(sis.mapping) : [];
  const anyFilter = bucket !== null || leakFilter !== null || campusFilter !== null || query !== '';

  const clearFilters = () => { setBucket(null); setLeakFilter(null); setCampusFilter(null); setQuery(''); };
  const resetView = () => { clearFilters(); setOpenKey('auto'); setMapper(null); };

  const marksLine = () =>
    `You marked ${plural(contacted.size, 'student')} as contacted. Those marks aren\u2019t saved anywhere, so export the action list first if you want to keep them.`;

  const confirmReplace = async () =>
    contacted.size === 0 ||
    (await confirm({ title: 'Replace the current queue?', body: marksLine(), confirmLabel: 'Replace' }));

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const currentName = isSample ? 'the sample' : !hasData ? 'an empty page' : 'your current files';

  /** Reads a file in the browser and routes it: Planner-shaped headers → Planner, else SIS. */
  const onFile = async (file: File, slot?: 'sis' | 'planner') => {
    setError(null);
    setBusy(true);
    try {
      const parsed = await parseFile(file);
      if (!parsed.headers.length || !parsed.rows.length) throw new Error('it has no rows to read.');
      const plannerShaped = looksLikePlanner(parsed.headers);
      if (slot === 'planner' && !plannerShaped) {
        throw new Error('it looks like an SIS export, not the CSU Transfer Planner TSP export. Drop it on the SIS slot.');
      }
      if (!(await confirmReplace())) return;

      if (plannerShaped) {
        const mapping = autoMapPlanner(parsed.headers);
        if (!plannerCanMatch(mapping)) {
          throw new Error('it has no Email Address, CCID, or First Name + Last Name + Date of Birth to read students by.');
        }
        // A real Planner export never joins to the sample SIS file.
        if (sis.kind === 'sample') setSis(EMPTY_SIS);
        setPlanner({ kind: 'file', name: file.name, parsed, mapping });
        showToast(`CSU Transfer Planner export loaded · ${plural(parsed.rows.length, 'row')}`);
      } else {
        const mapping = autoMap(parsed.headers);
        if (Object.keys(mapping).length < 2) {
          throw new Error('it doesn\u2019t look like a student export. Its columns don\u2019t match Student ID, Email, Units, GPA, A2/B4 status or Major.');
        }
        // A real SIS export never joins to the sample Planner file.
        if (planner?.kind === 'sample') setPlanner(null);
        setSis({ kind: 'file', name: file.name, parsed, mapping });
        showToast(`SIS export loaded · ${plural(parsed.rows.length, 'row')}`);
      }
      setContacted(new Set());
      resetView();
    } catch (e) {
      const why = e instanceof Error ? e.message : 'the file could not be read.';
      setError(`Didn\u2019t load ${file.name}: ${why} Still showing ${currentName}.`);
    } finally {
      setBusy(false);
    }
  };

  // The sample button always loads both files.
  const loadSample = async () => {
    if (!(await confirmReplace())) return;
    setSis(sampleSis());
    setPlanner(samplePlanner());
    setContacted(new Set());
    setError(null);
    resetView();
  };

  // Empties the page. Nothing is stored anywhere, so this is the whole "delete".
  const clearData = async () => {
    const ok = await confirm({
      title: 'Clear both files?',
      body: contacted.size
        ? `This empties the page. ${marksLine()}`
        : 'This empties the page. Nothing is stored, so you\u2019ll need to add the files again.',
      confirmLabel: 'Clear data',
      tone: 'danger',
    });
    if (!ok) return;
    setSis(EMPTY_SIS);
    setPlanner(null);
    setContacted(new Set());
    setError(null);
    resetView();
    showToast('Page cleared');
  };

  const removeSis = () => {
    setSis(EMPTY_SIS);
    if (mapper === 'sis') setMapper(null);
    if (leakFilter && SIS_LEAKS.includes(leakFilter)) setLeakFilter(null);
  };
  const removePlanner = () => {
    setPlanner(null);
    if (mapper === 'planner') setMapper(null);
    clearFilters();
  };

  const select = (key: string) => {
    setOpenKey(key);
    // On narrow screens the drawer sits below the queue: bring it into view.
    requestAnimationFrame(() => {
      const el = drawerRef.current;
      if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  /** The hero number: filter the queue to Not in TSP yet and scroll down to it. */
  const showNotInTsp = () => {
    setBucket('notInTsp');
    setOpenKey('auto');
    requestAnimationFrame(() => stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Esc closes the drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setOpenKey(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleContacted = (key: string) =>
    setContacted(prev => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });

  const exportList = () => {
    downloadCsv(toCsv(actionable, contacted, sisLoaded, leakFilter));
    showToast(`Exported ${plural(actionable.length, 'student')} to transfer-watch-action-list.csv`);
  };

  const listTitle = bucket ? BUCKET_TITLE[bucket] : leakFilter ? LEAK_LABEL[leakFilter] : campusFilter ?? 'Triage queue';
  const sisMapped = Object.keys(sis.mapping).length;
  const joinBits = match && sisLoaded
    ? [match.counts.email && `${match.counts.email} by email`, match.counts.name_dob && `${match.counts.name_dob} by name + DOB`, match.counts.id && `${match.counts.id} by CCID`].filter(Boolean).join(' · ')
    : '';
  const notInTspSub = sisLoaded
    ? `${sum.notInTsp === 1 ? 'student' : 'students'} in the SIS export with no CSU TSP sign-up`
    : 'Planner records with no TSP status. Add the SIS export to find students with no Planner record.';
  const bucketTiles: { key: 'red' | 'yellow' | 'green'; label: string; tone: string }[] = [
    { key: 'red', label: 'Red · urgent', tone: s.cRed },
    { key: 'yellow', label: 'Yellow · watch', tone: s.cAmber },
    { key: 'green', label: 'Green · on track', tone: s.cGreen },
  ];

  return (
    <div className={`${s.page} ${marketingFontVars}`}>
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

      <header className={s.hero}>
        <h1 className={s.h1}>Who to call <span>this week.</span></h1>
        <p className={s.sub}>
          Drop the CSU Transfer Planner export. Transfer Watch reads it in your browser and lines up every student about to
          miss a CSU transfer step, most urgent first. Your SIS export is optional and adds course and GPA checks.
        </p>
        {ready && (
          <button type="button" className={s.heroStat} onClick={showNotInTsp} disabled={sum.notInTsp === 0}
            aria-label={`${sum.notInTsp} not in TSP yet.${sum.notInTsp ? ' Show them in the queue.' : ''}`}>
            <span className={s.heroStatValue}>{sum.notInTsp}</span>
            <span className={s.heroStatText}>
              <strong>Not in TSP yet</strong>
              <span>{notInTspSub}</span>
              {sum.notInTsp > 0 && <span className={s.heroStatLink}>Show them in the queue</span>}
            </span>
          </button>
        )}
        <div className={s.heroActions}>
          <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnLarge}`} onClick={() => drop.current?.open()}>
            Upload exports
          </button>
          <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnLarge}`} onClick={loadSample}>
            Load Ohlone + CSU Planner Sample
          </button>
        </div>
        <p className={s.caption}>CSV or XLSX · Only the CSU Transfer Planner export is required · Nothing leaves your browser.</p>
      </header>

      <section ref={stageRef} className={s.stage} aria-label="Transfer Watch app">
        <FileDrop ref={drop} onFile={f => onFile(f)} className={s.window}>
          <div className={s.chrome}>
            <span className={s.lights} aria-hidden="true"><span /><span /><span /></span>
            <span className={s.crumbs}>
              Transfer Center <span aria-hidden="true">/</span>
              <strong>{planner ? planner.name : 'No Planner file'}</strong>
              {sis.kind !== 'none' && <><span aria-hidden="true">+</span> <strong>{sis.name}</strong></>}
            </span>
          </div>

          {isSample && (
            <div className={s.strip} role="note">
              <span><strong>Example data.</strong> All students are fictional.</span>
              <span>As of {fmtDate(asOf)} · {currentTermLabel(asOf)}</span>
            </div>
          )}

          {/* Two files, side by side: the Planner export first, it's the one that's required. */}
          <div className={s.sources}>
            <SourceSlot
              label="A · CSU Transfer Planner"
              tag="Required"
              fileName={planner?.name ?? null}
              tone={sisLoaded && match && match.plannerOnly.length ? 'warn' : 'ok'}
              lines={plannerRows ? (sisLoaded && match ? [
                `${match.bySis.size} of ${plural(plannerRows.length, 'record')} joined`,
                joinBits || 'No students joined',
                ...(match.plannerOnly.length ? [`${match.plannerOnly.length} not in the SIS file`] : []),
              ] : [
                `${plural(plannerRows.length, 'record')} read`,
                'TSP window, 6-semester clock and Not in TSP yet are on',
              ]) : []}
              emptyText="Community College Standard CSV Export - TSP. This is the only file you need."
              onFile={f => onFile(f, 'planner')}
              onRemove={removePlanner}
              action={planner ? (
                <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} aria-expanded={mapper === 'planner'} onClick={() => setMapper(m => (m === 'planner' ? null : 'planner'))}>
                  Columns
                </button>
              ) : undefined}
            />
            <SourceSlot
              label="B · SIS export"
              tag="Optional"
              fileName={sis.kind === 'none' ? null : sis.name}
              tone={missingCore.length ? 'warn' : 'ok'}
              lines={busy ? ['Reading in your browser…'] : [
                `${sisMapped} of ${FIELDS.length} columns matched${missingCore.length ? ` · ${missingCore.length} missing` : ''}`,
                `${plural(sisRows.length, 'student')}${sis.parsed.headerLine > 1 ? ` · header on row ${sis.parsed.headerLine}` : ''}`,
              ]}
              emptyText={`${SIS_NOTE} Colleague / Informer or Banner, CSV or XLSX.`}
              onFile={f => onFile(f, 'sis')}
              onRemove={removeSis}
              action={sis.kind !== 'none' ? (
                <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} aria-expanded={mapper === 'sis'} onClick={() => setMapper(m => (m === 'sis' ? null : 'sis'))}>
                  Columns
                </button>
              ) : undefined}
            />
            <div className={s.sourceActions}>
              {!(sis.kind === 'sample' && planner?.kind === 'sample') && (
                <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={loadSample}>Load sample</button>
              )}
              {hasData && (
                <button type="button" className={`${s.btn} ${s.btnDanger} ${s.btnSmall}`} onClick={clearData}>Clear data</button>
              )}
            </div>
          </div>

          {(error || missingCore.length > 0 || mapper) && (
            <div className={s.notices}>
              {error && <p className={s.error} role="alert">{error}</p>}
              {missingCore.length > 0 && (
                <p className={s.warn} role="status">
                  <strong>The SIS file is missing {plural(missingCore.length, 'column')}:</strong>{' '}
                  {missingCore.map(f => FIELD_LABELS[f]).join(', ')}. Flags that need {missingCore.length === 1 ? 'it are' : 'them are'} skipped.
                  Use <strong>Columns</strong> to match them by hand.
                </p>
              )}
              {mapper === 'sis' && (
                <ColumnMapper title="B · SIS export" fields={FIELDS} labels={FIELD_LABELS} headers={sis.parsed.headers} mapping={sis.mapping}
                  onChange={m => setSis(d => ({ ...d, mapping: m }))} />
              )}
              {mapper === 'planner' && planner && (
                <ColumnMapper title="A · CSU Transfer Planner" fields={PLANNER_FIELDS} labels={PLANNER_LABELS} headers={planner.parsed.headers} mapping={planner.mapping}
                  onChange={m => setPlanner(p => (p ? { ...p, mapping: m } : p))} />
              )}
            </div>
          )}

          {ready && (
            <>
              {/* Summary bar: Not in TSP yet, then the three status buckets. Buckets add up to the queue. */}
              <div className={s.kpis} role="group" aria-label="Summary">
                <button type="button" className={`${s.kpi} ${s.kpiHero}`} aria-pressed={bucket === 'notInTsp'} disabled={sum.notInTsp === 0}
                  onClick={() => setBucket(f => (f === 'notInTsp' ? null : 'notInTsp'))}>
                  <span className={s.kpiLabel}>Not in TSP yet</span>
                  <span className={`${s.kpiValue} ${s.cAccent}`}>{sum.notInTsp}</span>
                  <span className={s.kpiSub}>{sisLoaded ? 'In SIS, no TSP sign-up' : 'Planner, no TSP status'}</span>
                </button>
                {bucketTiles.map(t => (
                  <button key={t.key} type="button" className={s.kpi} aria-pressed={bucket === t.key} disabled={sum.buckets[t.key] === 0}
                    onClick={() => setBucket(f => (f === t.key ? null : t.key))}>
                    <span className={s.kpiLabel}>{t.label}</span>
                    <span className={`${s.kpiValue} ${t.tone}`}>{sum.buckets[t.key]}</span>
                    <span className={s.kpiSub}>{sum.open[t.key]} not yet contacted</span>
                  </button>
                ))}
              </div>

              {/* Filter pills */}
              <div className={s.filters}>
                <div className={s.pillRow} role="group" aria-label="Filter by leak type">
                  <span className={s.pillLabel}>Leak</span>
                  <button type="button" className={s.pill} aria-pressed={leakFilter === null} onClick={() => setLeakFilter(null)}>All</button>
                  {LEAK_ORDER.map(k => (
                    <button key={k} type="button" className={s.pill} aria-pressed={leakFilter === k} disabled={sum.leak[k] === 0}
                      title={!sisLoaded && SIS_LEAKS.includes(k) ? SIS_NOTE : undefined}
                      onClick={() => setLeakFilter(f => (f === k ? null : k))}>
                      <Glyph kind={k} />{LEAK_LABEL[k]}<span className={s.pillCount}>{sum.leak[k]}</span>
                    </button>
                  ))}
                  {!sisLoaded && <span className={s.pillNote}>{SIS_NOTE}</span>}
                </div>
                {sum.campuses.length > 0 && (
                  <div className={s.pillRow} role="group" aria-label="Filter by target CSU">
                    <span className={s.pillLabel}>Target CSU</span>
                    <button type="button" className={s.pill} aria-pressed={campusFilter === null} onClick={() => setCampusFilter(null)}>All</button>
                    {sum.campuses.map(([c, n]) => (
                      <button key={c} type="button" className={s.pill} aria-pressed={campusFilter === c} onClick={() => setCampusFilter(f => (f === c ? null : c))}>
                        <Glyph kind="target" />{c}<span className={s.pillCount}>{n}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div className={s.app} data-drawer={selected ? '' : undefined}>
            <div className={s.listPane}>
              <div className={s.listHead}>
                <h2 className={s.listTitle}>{listTitle}<small>{results.length}</small></h2>
                {ready && bucket === null && results.length > 0 && (
                  <span className={s.listSum}>
                    {sum.buckets.red} urgent + {sum.buckets.yellow} watch + {sum.buckets.green} on track
                  </span>
                )}
                {anyFilter && (
                  <button type="button" className={s.linkBtn} onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
                <label className={s.searchWrap}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                    <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M9.2 9.2L12.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <input className={s.search} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search students" aria-label="Search students" />
                </label>
                <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={exportList} disabled={!actionable.length}>
                  Export Action List CSV
                </button>
              </div>

              {results.length ? (
                <Queue rows={results} selectedKey={selected?.key ?? null} contacted={contacted} sisLoaded={sisLoaded} focus={leakFilter} onSelect={select} />
              ) : (
                <div className={s.empty}>
                  {!ready ? (
                    <>
                      <strong>{hasData ? 'Add the CSU Transfer Planner export' : 'No files loaded'}</strong>
                      <span>
                        {hasData
                          ? 'It\u2019s the only file Transfer Watch needs. Your SIS export is loaded and joins to it once the Planner file is in.'
                          : 'Drop the CSU Transfer Planner export anywhere here. It\u2019s the only file you need. Or load the sample.'}
                      </span>
                      <span className={s.fileActions} style={{ marginTop: 8, justifyContent: 'center' }}>
                        <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={() => drop.current?.open()}>Upload export</button>
                        <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnSmall}`} onClick={loadSample}>Load sample</button>
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>{all.length ? 'No students match' : 'No student rows found'}</strong>
                      <span>{all.length ? 'Clear the filters or the search.' : 'Check the column match with Columns.'}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {selected && (
              <Drawer
                anchorRef={drawerRef}
                e={selected}
                sisLoaded={sisLoaded}
                contacted={contacted.has(selected.key)}
                onToggleContacted={toggleContacted}
                onClose={() => setOpenKey(null)}
              />
            )}
          </div>
        </FileDrop>
        <p className={s.footNote}>
          Flags are rules, not predictions. Thresholds (TSP windows, the 6-semester clock, unit and GPA lines) are set per college.
        </p>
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
