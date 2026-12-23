'use client';

import { useEffect, useRef, useState } from 'react';
import { LEAK_LABEL, reasonFor, STATUS_LABEL, type FactSource, type Item, type LeakKind, type Status } from '@/lib/transfer/engine';
import { MATCH_LABEL, PLANNER_FIELDS, PLANNER_LABELS } from '@/lib/transfer/planner';
import { FIELD_LABELS, type Field } from '@/lib/transfer/schema';
import { mailtoFor, outreachFor } from '@/lib/transfer/nudge';
import { recordText } from '@/lib/transfer/export';
import { Glyph } from './glyphs';
import s from './watch.module.css';

const STATUS_CLASS: Record<Status, string> = { red: s.sRed, yellow: s.sYellow, green: s.sGreen };

/** Status is a word plus a shape, never color alone. */
export function StatusIcon({ status, size = 14 }: { status: Status; size?: number }) {
  if (status === 'red') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <path d="M7 1.5L13 12H1L7 1.5z" fill="currentColor" />
        <path d="M7 5.5v3M7 10.2v.1" stroke="#fbf6f1" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (status === 'yellow') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 4v3.2l2 1.3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="6" fill="currentColor" />
      <path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fbf6f1" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`${s.status} ${STATUS_CLASS[status]}`}>
      <StatusIcon status={status} size={13} />
      {STATUS_LABEL[status]}
    </span>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers that block the async clipboard API.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function RecordChip({ e, sisLoaded }: { e: Item; sisLoaded: boolean }) {
  // Planner file only: every row is a Planner row, so "Planner only" would be noise.
  if (!sisLoaded) return <span className={s.muted}>Planner</span>;
  const label = e.source === 'both' ? `Joined · ${e.method === 'name_dob' ? 'Name + DOB' : MATCH_LABEL[e.method!]}` : e.source === 'sis' ? 'SIS only' : 'Planner only';
  return <span className={s.recordChip} data-tone={e.source}>{label}</span>;
}

// ── Queue ────────────────────────────────────────────────────────────────────

export function Queue({
  rows,
  selectedKey,
  contacted,
  sisLoaded,
  focus,
  onSelect,
}: {
  rows: Item[];
  selectedKey: string | null;
  contacted: Set<string>;
  sisLoaded: boolean;
  /** The leak filter, if any: its flag is the one each row shows. */
  focus: LeakKind | null;
  onSelect: (key: string) => void;
}) {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  // Arrow keys move through the queue, like an inbox.
  const onKey = (ev: React.KeyboardEvent, index: number) => {
    const next = ev.key === 'ArrowDown' ? index + 1 : ev.key === 'ArrowUp' ? index - 1 : -1;
    if (next < 0 || next >= rows.length) return;
    ev.preventDefault();
    const key = rows[next].key;
    onSelect(key);
    refs.current.get(key)?.focus();
  };

  return (
    <>
      <div className={s.colHead} aria-hidden="true">
        <span className={s.mono}>Priority</span>
        <span className={s.mono}>Student</span>
        <span className={s.mono}>Why flagged</span>
        <span className={s.mono}>Record</span>
        <span />
      </div>
      <ul className={s.list} aria-label="Students, most urgent first">
        {rows.map((e, i) => {
          // Tag and reason come from the same flag: they can't disagree.
          const r = reasonFor(e, focus);
          const more = e.flags.length - 1;
          return (
            <li key={e.key}>
              <button
                ref={el => { if (el) refs.current.set(e.key, el); else refs.current.delete(e.key); }}
                type="button"
                className={s.row}
                data-contacted={contacted.has(e.key) ? '' : undefined}
                aria-current={selectedKey === e.key ? 'true' : undefined}
                aria-label={`${e.name}, ${STATUS_LABEL[e.status]}`}
                style={{ animationDelay: `${Math.min(i, 12) * 22}ms` }}
                onClick={() => onSelect(e.key)}
                onKeyDown={ev => onKey(ev, i)}
              >
                <StatusPill status={e.status} />
                <span className={s.who}>
                  <span className={s.name}>{e.name}</span>
                  <span className={s.meta}>{[e.studentId, e.target].filter(Boolean).join(' · ') || '—'}</span>
                </span>
                <span className={s.why}>
                  {r ? (
                    <>
                      <span className={s.whyLine}><Glyph kind={r.kind} /><b>{r.text}</b></span>
                      <span className={s.chips}>
                        <span className={s.chip} data-tone={r.severity}>{r.tag}</span>
                        {more > 0 && <span className={s.chipMore}>+{more} more in the record</span>}
                      </span>
                    </>
                  ) : (
                    <span className={s.muted}>Nothing flagged</span>
                  )}
                </span>
                <span className={s.when}><RecordChip e={e} sisLoaded={sisLoaded} /></span>
                <span aria-label={contacted.has(e.key) ? 'Contacted' : undefined}>
                  {contacted.has(e.key) && (
                    <span className={s.tick} title="Contacted">
                      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                        <path d="M2 5.2l2 2 4-4.4" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ── Drawer ───────────────────────────────────────────────────────────────────

const SIS_SHOWN: Field[] = ['student_id', 'email', 'dob', 'units', 'gpa', 'a2_status', 'b4_status', 'major', 'last_term', 'target_campus'];
const SOURCE_LABEL: Record<FactSource, string> = { SIS: 'SIS', Planner: 'Planner', Rule: 'Rule' };

function FactList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={s.props}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd data-empty={v ? undefined : ''}>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Drawer({
  e,
  sisLoaded,
  contacted,
  onToggleContacted,
  onClose,
  anchorRef,
}: {
  e: Item;
  sisLoaded: boolean;
  contacted: boolean;
  onToggleContacted: (key: string) => void;
  onClose: () => void;
  anchorRef?: React.Ref<HTMLElement>;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const message = outreachFor(e);
  const copy = async () => {
    if (await copyText(message)) {
      setCopiedKey(e.key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedKey(null), 2500);
    }
  };

  const sisRows: [string, string][] = e.sis ? SIS_SHOWN.map(f => [FIELD_LABELS[f].replace(' (optional)', ''), e.sis![f] ?? '']) : [];
  const plannerRows: [string, string][] = e.planner
    ? PLANNER_FIELDS.filter(f => !['first_name', 'last_name'].includes(f)).map(f => [PLANNER_LABELS[f], e.planner![f] ?? ''])
    : [];

  return (
    <aside ref={anchorRef} className={s.inspector} aria-label={`Record for ${e.name}`}>
      <header className={s.objHead}>
        <div className={s.objType}>
          <span className={s.objGlyph}><Glyph kind="student" size={13} /></span>
          <span>Student</span>
          {e.studentId && <span className={s.objKey}>{e.studentId}</span>}
          <button type="button" className={s.drawerClose} onClick={onClose} aria-label="Close record">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        </div>
        <h2 className={s.iName}>{e.name}</h2>
        <div className={s.inspectorTop}>
          <StatusPill status={e.status} />
          <RecordChip e={e} sisLoaded={sisLoaded} />
          {contacted && <span className={s.contactedChip}>Contacted</span>}
        </div>
      </header>

      <section className={s.block} aria-label="Why flagged">
        <h3 className={s.blockHead}>Why flagged<span className={s.blockCount}>{e.flags.length}</span></h3>
        {e.flags.length ? (
          <ul className={s.tree}>
            {e.flags.map((f, i) => (
              <li key={i} className={s.branch}>
                <span className={s.branchHead} data-tone={f.severity}>
                  <Glyph kind={f.kind} />
                  {LEAK_LABEL[f.kind]}
                  <span className={s.branchTitle}>{f.title}</span>
                </span>
                <ul className={s.leaves}>
                  {f.facts.map((x, k) => (
                    <li key={k} className={s.leaf}>
                      <span className={s.node} data-tone={x.source === 'Rule' ? 'neutral' : f.severity} />
                      <span className={s.leafName}>{x.value || '—'}</span>
                      <span className={s.leafState}>
                        <span className={s.src} data-src={x.source}>{SOURCE_LABEL[x.source]}</span>
                        {x.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.fine}>No leak flagged. SIS and Planner facts agree with the rules.</p>
        )}
      </section>

      <section className={s.block} aria-label="Outreach message">
        <h3 className={s.blockHead}>Outreach message</h3>
        <div className={s.actionCard}>
          <p className={s.draft}>{message}</p>
        </div>
        <div className={s.actions}>
          <button type="button" className={`${s.btn} ${s.btnAccent} ${s.btnSmall}`} onClick={copy}>Copy message</button>
          {e.email ? <a className={`${s.btn} ${s.btnGhost} ${s.btnSmall}`} href={mailtoFor(e)}>Open email draft</a> : null}
          <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} aria-pressed={contacted} onClick={() => onToggleContacted(e.key)}>
            {contacted ? 'Undo contacted' : 'Mark contacted'}
          </button>
        </div>
        {copiedKey === e.key && <span className={s.copied} role="status">Copied to clipboard</span>}
        <p className={s.fine}>Nothing is sent from this page. The email opens in your own mail app.</p>
      </section>

      <section className={s.block} aria-label="From the SIS export">
        <h3 className={s.blockHead}><Glyph kind="sis" />From SIS</h3>
        {e.sis ? <FactList rows={sisRows} />
          : sisLoaded ? <p className={s.fine}>Not in the SIS export. Checked email, name + date of birth, and CCID.</p>
            : <p className={s.fine}>No SIS export loaded. Add SIS export to unlock course + GPA flags.</p>}
      </section>

      <section className={s.block} aria-label="From the CSU Transfer Planner export">
        <h3 className={s.blockHead}>
          <Glyph kind="planner" />From CSU Transfer Planner
          {e.method && <span className={s.blockNote}>{recordText(e, sisLoaded)}</span>}
        </h3>
        {e.planner ? <FactList rows={plannerRows} /> : <p className={s.fine}>No Planner record. Checked email, name + date of birth, and CCID.</p>}
      </section>
    </aside>
  );
}
