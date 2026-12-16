'use client';

import { useMemo, useState } from 'react';
import { marketingFontVars } from '@/components/marketing/fonts';
import { parseCsvText, parseFile, type ParsedFile } from '@/lib/transfer/parse';
import { applyMapping, autoMap, FIELDS, type Mapping } from '@/lib/transfer/schema';
import { AS_OF, evaluateAll, type Severity } from '@/lib/transfer/engine';
import { downloadCsv, toCsv } from '@/lib/transfer/export';
import { SAMPLE_CSV, SAMPLE_FILENAME } from '@/lib/transfer/sample';
import { FileDrop } from './FileDrop';
import { ColumnMapper } from './ColumnMapper';
import { ResultsTable, StatusIcon } from './ResultsTable';
import s from './watch.module.css';

type Source = { kind: 'sample' | 'file'; name: string };

interface Loaded {
  source: Source;
  parsed: ParsedFile;
  mapping: Mapping;
}

function loadSample(): Loaded {
  const parsed = parseCsvText(SAMPLE_CSV);
  return { source: { kind: 'sample', name: SAMPLE_FILENAME }, parsed, mapping: autoMap(parsed.headers) };
}

const AS_OF_LABEL = AS_OF.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function TransferWatch() {
  // Opens on the counselor list with the bundled sample. Nothing persists: a refresh clears everything.
  const [data, setData] = useState<Loaded>(loadSample);
  const [contacted, setContacted] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const results = useMemo(
    () => evaluateAll(applyMapping(data.parsed.rows, data.mapping)),
    [data.parsed.rows, data.mapping],
  );

  const counts = useMemo(() => {
    const c: Record<Severity, number> = { red: 0, yellow: 0, green: 0 };
    for (const r of results) c[r.status] += 1;
    return c;
  }, [results]);

  const needsMapper = data.source.kind === 'file' && FIELDS.some(f => data.mapping[f] === undefined);

  const onFile = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const parsed = await parseFile(file);
      if (!parsed.headers.length || !parsed.rows.length) throw new Error('That file has no rows to read.');
      setData({ source: { kind: 'file', name: file.name }, parsed, mapping: autoMap(parsed.headers) });
      setContacted(new Set());
    } catch (e) {
      setError(e instanceof Error ? `Couldn't read that file. ${e.message}` : "Couldn't read that file.");
    } finally {
      setBusy(false);
    }
  };

  const toggleContacted = (id: number) =>
    setContacted(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className={`${s.page} ${marketingFontVars}`}>
      <header className={s.bar}>
        <div className={s.wrap}>
          <div className={s.barRow}>
            <span className={s.brand}>
              <svg viewBox="0 0 100 100" className={s.brandMark} aria-hidden="true">
                <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
                <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
              </svg>
              Rivernova
            </span>
            <span className={s.product}>Transfer Watch</span>
          </div>
        </div>
      </header>

      {data.source.kind === 'sample' && (
        <div className={s.banner} role="note">
          <div className={`${s.wrap} ${s.bannerRow}`}>
            <span><strong>Example data.</strong> All students are fictional.</span>
            <span className={s.bannerNote}>{SAMPLE_FILENAME}</span>
          </div>
        </div>
      )}

      <main className={s.wrap}>
        <section className={s.hero}>
          <div>
            <p className={s.eyebrow}><span className={s.dot} aria-hidden="true" />Transfer Center · as of {AS_OF_LABEL}</p>
            <h1 className={s.h1}>Who to call this week.</h1>
            <p className={s.sub}>Transfer students who are behind on a deadline, a requirement, or a check-in.</p>
          </div>
          <div className={s.local}>
            <strong>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              No student data leaves your browser.
            </strong>
            <span>Runs in your browser. Disconnect Wi-Fi, it still works.</span>
          </div>
        </section>

        <section aria-label="Load a student export">
          <div className={s.load}>
            <div className={s.loadCol}>
              <button
                type="button"
                className={`${s.btn} ${data.source.kind === 'sample' ? s.btnQuiet : s.btnPrimary}`}
                onClick={() => { setData(loadSample()); setContacted(new Set()); setError(null); }}
              >
                Load sample
              </button>
            </div>
            <FileDrop onFile={onFile} />
          </div>
          <p className={s.fileLine} style={{ marginTop: 10 }} aria-live="polite">
            {busy
              ? 'Reading the file in your browser…'
              : `Showing ${data.source.kind === 'sample' ? 'the sample file' : data.source.name} · ${results.length} students${data.parsed.headerLine > 1 ? ` · header found on row ${data.parsed.headerLine}` : ''}`}
          </p>
          {error && <p className={s.error} role="alert">{error}</p>}
          {needsMapper && (
            <ColumnMapper headers={data.parsed.headers} mapping={data.mapping} onChange={m => setData(d => ({ ...d, mapping: m }))} />
          )}
        </section>

        <section className={s.summary} aria-label="Summary">
          <div className={s.stat}>
            <span className={s.mono}>Reach out</span>
            <span className={s.statValue} style={{ color: 'var(--red)' }}><StatusIcon status="red" />{counts.red}</span>
          </div>
          <div className={s.stat}>
            <span className={s.mono}>Watch</span>
            <span className={s.statValue} style={{ color: 'var(--amber)' }}><StatusIcon status="yellow" />{counts.yellow}</span>
          </div>
          <div className={s.stat}>
            <span className={s.mono}>On track</span>
            <span className={s.statValue} style={{ color: 'var(--green)' }}><StatusIcon status="green" />{counts.green}</span>
          </div>
          <p className={`${s.stat} ${s.statNote}`}>
            Rules are configurable per college. These values are placeholders.
          </p>
        </section>

        <div className={s.toolbar}>
          <h2 className={s.listTitle}>Sorted by who needs you first</h2>
          <button
            type="button"
            className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`}
            onClick={() => downloadCsv(toCsv(results, contacted))}
            disabled={!results.length}
          >
            Export CSV
          </button>
        </div>

        {results.length ? (
          <ResultsTable rows={results} contacted={contacted} onToggleContacted={toggleContacted} />
        ) : (
          <p className={s.error}>No student rows found. Check the column match above.</p>
        )}

        <footer className={s.foot}>
          <span><strong>Open questions for the Transfer Center:</strong> Which columns does Ohlone actually export? Which students does this miss?</span>
          <span>Flags come from fixed rules, not AI. Click a row to see every reason and a draft nudge. Nothing is sent or saved; a refresh clears the page.</span>
        </footer>
      </main>
    </div>
  );
}
