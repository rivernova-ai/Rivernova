'use client';

import { useEffect, useRef, useState } from 'react';
import { STATUS_LABEL, type Evaluated, type Status } from '@/lib/transfer/engine';
import { mailtoFor, nudgeFor } from '@/lib/transfer/nudge';
import s from './watch.module.css';

const STATUS_CLASS: Record<Status, string> = { red: s.sRed, yellow: s.sYellow, unknown: s.sGray, green: s.sGreen };

/** Status is a word plus a shape, never color alone. */
export function StatusIcon({ status, size = 14 }: { status: Status; size?: number }) {
  if (status === 'unknown') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 1.8" />
        <path d="M5.6 5.6a1.5 1.5 0 112.1 1.4c-.5.2-.7.5-.7 1M7 9.8v.1" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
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

const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const metaLine = (e: Evaluated) =>
  [e.row.major, e.row.target_campus && `${e.row.target_campus}${e.targetType ? ` (${e.targetType})` : ''}`, e.cohort === 'freshman' && 'TSP cohort']
    .filter(Boolean)
    .join(' · ');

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

// ── List ─────────────────────────────────────────────────────────────────────

export function StudentList({
  rows,
  selectedId,
  contacted,
  onSelect,
}: {
  rows: Evaluated[];
  selectedId: number | null;
  contacted: Set<number>;
  onSelect: (id: number) => void;
}) {
  const refs = useRef(new Map<number, HTMLButtonElement>());

  // Arrow keys move through the list, like an inbox.
  const onKey = (ev: React.KeyboardEvent, index: number) => {
    const next = ev.key === 'ArrowDown' ? index + 1 : ev.key === 'ArrowUp' ? index - 1 : -1;
    if (next < 0 || next >= rows.length) return;
    ev.preventDefault();
    const id = rows[next].row._row;
    onSelect(id);
    refs.current.get(id)?.focus();
  };

  return (
    <>
      <div className={s.colHead} aria-hidden="true">
        <span className={s.mono}>Status</span>
        <span className={s.mono}>Student</span>
        <span className={s.mono}>Why</span>
        <span className={s.mono}>Last check-in</span>
        <span />
      </div>
      <ul className={s.list} aria-label="Students, most urgent first">
        {rows.map((e, i) => {
          const id = e.row._row;
          const top = e.reasons.slice(0, 2);
          const extra = e.reasons.length - top.length;
          return (
            <li key={id}>
              <button
                ref={el => { if (el) refs.current.set(id, el); else refs.current.delete(id); }}
                type="button"
                className={s.row}
                data-contacted={contacted.has(id) ? '' : undefined}
                aria-current={selectedId === id ? 'true' : undefined}
                aria-label={`${e.row.name || 'Unnamed student'}, ${STATUS_LABEL[e.status]}`}
                style={{ animationDelay: `${Math.min(i, 12) * 22}ms` }}
                onClick={() => onSelect(id)}
                onKeyDown={ev => onKey(ev, i)}
              >
                <StatusPill status={e.status} />
                <span className={s.who}>
                  <span className={s.name}>{e.row.name || 'Unnamed student'}</span>
                  <span className={s.meta}>{metaLine(e) || e.row.student_id || '—'}</span>
                </span>
                <span className={s.why}>
                  {top.length === 0 ? (
                    <span className={s.muted}>
                      {e.missing.length ? `Not in this file: ${e.missing.join(', ')}` : 'Nothing flagged'}
                    </span>
                  ) : (
                    <>
                      {top.map((r, k) => (k === 0 ? <b key={k}>{r.text}</b> : <span key={k}>{r.text}</span>))}
                      {extra > 0 && <span className={s.more}>+{extra} more</span>}
                    </>
                  )}
                </span>
                <span className={s.when}>
                  {e.lastContact ? (
                    <>
                      {fmtDate(e.lastContact).replace(/, \d{4}$/, '')}
                      <small>{e.daysSinceContact}d ago</small>
                    </>
                  ) : (
                    <span className={s.muted}>—</span>
                  )}
                </span>
                <span aria-label={contacted.has(id) ? 'Contacted' : undefined}>
                  {contacted.has(id) && (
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

// ── Inspector ────────────────────────────────────────────────────────────────

export function Inspector({
  e,
  contacted,
  onToggleContacted,
  anchorRef,
}: {
  anchorRef?: React.Ref<HTMLElement>;
  e: Evaluated | null;
  contacted: boolean;
  onToggleContacted: (id: number) => void;
}) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (!e) {
    return (
      <aside ref={anchorRef} className={s.inspector} aria-label="Student details">
        <div className={s.empty}>
          <strong>No student selected</strong>
          <span>Pick a student to see every reason and a draft message.</span>
        </div>
      </aside>
    );
  }

  const id = e.row._row;
  const units = [e.row.cc_units_completed, e.row.units_in_progress].some(Boolean)
    ? String((Number(e.row.cc_units_completed) || 0) + (Number(e.row.units_in_progress) || 0))
    : '—';

  const copy = async () => {
    if (await copyText(nudgeFor(e))) {
      setCopiedId(id);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <aside ref={anchorRef} className={s.inspector} aria-label={`Details for ${e.row.name || 'student'}`} aria-live="polite">
      <div className={s.inspectorHead}>
        <div className={s.inspectorTop}>
          <StatusPill status={e.status} />
          {contacted && <span className={s.contactedChip}>Contacted</span>}
        </div>
        <h2 className={s.iName}>{e.row.name || 'Unnamed student'}</h2>
        <span className={s.iMeta}>
          {[e.row.student_id, metaLine(e)].filter(Boolean).join(' · ') || 'No details in this file'}
        </span>
      </div>

      <div className={s.facts}>
        <div className={s.fact}>
          <span className={s.mono}>Check-in</span>
          <span className={s.factValue}>{e.lastContact ? `${e.daysSinceContact}d ago` : '—'}</span>
        </div>
        <div className={s.fact}>
          <span className={s.mono}>Units</span>
          <span className={s.factValue}>{units}</span>
        </div>
        <div className={s.fact}>
          <span className={s.mono}>GPA</span>
          <span className={s.factValue}>{e.row.cum_gpa || '—'}</span>
        </div>
      </div>

      <div>
        <span className={s.mono}>Why</span>
        {e.reasons.length ? (
          <ul className={s.reasons}>
            {e.reasons.map((r, i) => (
              <li key={i}>
                <span className={`${s.sev} ${r.severity === 'red' ? s.sevRed : s.sevYellow}`}>
                  {r.severity === 'red' ? 'Reach out' : 'Watch'}
                </span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.fine} style={{ marginTop: 8 }}>
            {e.noData ? 'Not in this file: none of the rules had the columns they need.' : 'No rule flagged this student.'}
          </p>
        )}
        {e.missing.length > 0 && (
          <p className={s.fine} style={{ marginTop: 10 }}>Not in this file: {e.missing.join(', ')}. Those rules were skipped.</p>
        )}
      </div>

      <div>
        <span className={s.mono}>Draft message to the student</span>
        <p className={s.bubble}>{nudgeFor(e)}</p>
        <div className={s.actions}>
          <button type="button" className={`${s.btn} ${s.btnAccent} ${s.btnSmall}`} onClick={copy}>Copy nudge</button>
          {e.row.email ? (
            <a className={`${s.btn} ${s.btnGhost} ${s.btnSmall}`} href={mailtoFor(e)}>Open email draft</a>
          ) : null}
          <button
            type="button"
            className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`}
            aria-pressed={contacted}
            onClick={() => onToggleContacted(id)}
          >
            {contacted ? 'Undo contacted' : 'Mark contacted'}
          </button>
          {copiedId === id && <span className={s.copied} role="status">Copied</span>}
        </div>
        <p className={s.fine} style={{ marginTop: 10 }}>
          {e.row.email ? 'A draft for the counselor. Nothing is sent from this page; the email opens in your own mail app.' : 'A draft for the counselor. Nothing is sent from this page. No email in this file.'}
        </p>
      </div>
    </aside>
  );
}
