'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { STATUS_LABEL, type Evaluated, type Status } from '@/lib/transfer/engine';
import { mailtoFor, nudgeFor } from '@/lib/transfer/nudge';
import s from './watch.module.css';

const STATUS_CLASS: Record<Status, string> = { red: s.sRed, yellow: s.sYellow, unknown: s.sGray, green: s.sGreen };

/** Status is a word plus a shape, never color alone. */
export function StatusIcon({ status }: { status: Status }) {
  if (status === 'unknown') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 1.8" />
        <path d="M5.6 5.6a1.5 1.5 0 112.1 1.4c-.5.2-.7.5-.7 1M7 9.8v.1" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (status === 'red') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M7 1.5L13 12H1L7 1.5z" fill="currentColor" />
        <path d="M7 5.5v3M7 10.2v.1" stroke="#fbf6f1" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (status === 'yellow') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 4v3.2l2 1.3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="6" fill="currentColor" />
      <path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fbf6f1" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`${s.status} ${STATUS_CLASS[status]}`}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}

const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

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

export function ResultsTable({
  rows,
  contacted,
  onToggleContacted,
}: {
  rows: Evaluated[];
  contacted: Set<number>;
  onToggleContacted: (id: number) => void;
}) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const toggle = (id: number) =>
    setOpen(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const copy = async (e: Evaluated) => {
    if (await copyText(nudgeFor(e))) {
      setCopied(e.row._row);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 2500);
    }
  };

  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        {/* Fixed widths so opening a row never reflows the columns. */}
        <colgroup>
          <col style={{ width: 132 }} />
          <col style={{ width: 190 }} />
          <col style={{ width: 150 }} />
          <col style={{ width: 140 }} />
          <col style={{ width: 140 }} />
          <col />
          <col style={{ width: 104 }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Student</th>
            <th scope="col">Major</th>
            <th scope="col">Transfer target</th>
            <th scope="col">Last check-in</th>
            <th scope="col">Why</th>
            <th scope="col">Contacted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(e => {
            const id = e.row._row;
            const isOpen = open.has(id);
            const isContacted = contacted.has(id);
            const top = e.reasons.slice(0, 2);
            const extra = e.reasons.length - top.length;
            return (
              <Fragment key={id}>
                <tr className={s.row} data-open={isOpen ? '' : undefined} onClick={() => toggle(id)}>
                  <td><StatusPill status={e.status} /></td>
                  <td>
                    <button
                      type="button"
                      className={s.rowToggle}
                      aria-expanded={isOpen}
                      aria-controls={`detail-${id}`}
                      onClick={ev => { ev.stopPropagation(); toggle(id); }}
                    >
                      <svg className={s.chev} viewBox="0 0 14 14" aria-hidden="true">
                        <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>
                        <span className={s.name}>{e.row.name || 'Unnamed student'}</span>
                        {e.row.student_id && <span className={s.id}>{e.row.student_id}{e.cohort === 'freshman' ? ' · TSP cohort' : ''}</span>}
                        {!e.row.student_id && e.cohort === 'freshman' && <span className={s.id}>TSP cohort</span>}
                      </span>
                    </button>
                  </td>
                  <td>{e.row.major || <span className={s.muted}>—</span>}</td>
                  <td>
                    {e.row.target_campus || <span className={s.muted}>—</span>}
                    {e.targetType && <span className={s.id}>{e.targetType}</span>}
                  </td>
                  <td className={s.date}>
                    {e.lastContact ? (
                      <>
                        {fmtDate(e.lastContact)}
                        <span className={s.id}>{e.daysSinceContact} days ago</span>
                      </>
                    ) : (
                      <span className={s.muted}>{e.row.last_contact || 'Not in this file'}</span>
                    )}
                  </td>
                  <td>
                    {top.length === 0 && e.missing.length ? (
                      <span className={s.muted}>Not in this file: {e.missing.join(', ')}</span>
                    ) : top.length ? (
                      <ul className={s.why}>
                        {top.map((r, i) => <li key={i}>{r.text}</li>)}
                        {extra > 0 && <li className={s.more}>+{extra} more</li>}
                      </ul>
                    ) : (
                      <span className={s.muted}>Nothing flagged</span>
                    )}
                  </td>
                  <td>{isContacted ? <span className={s.yes}>Yes</span> : <span className={s.muted}>No</span>}</td>
                </tr>

                {isOpen && (
                  <tr className={s.detail} id={`detail-${id}`}>
                    <td colSpan={7}>
                      <div className={s.detailGrid}>
                        <div>
                          <span className={s.mono}>Every reason</span>
                          {e.reasons.length ? (
                            <ul className={s.allReasons}>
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
                            <p className={s.fine}>{e.noData ? 'Not in this file: none of the rules had the columns they need.' : 'No rule flagged this student.'}</p>
                          )}
                          {e.missing.length > 0 && (
                            <p className={s.fine}>Not in this file: {e.missing.join(', ')}. Those rules were skipped.</p>
                          )}
                        </div>
                        <div>
                          <span className={s.mono}>Draft nudge</span>
                          <p className={s.nudge}>{nudgeFor(e)}</p>
                          <div className={s.detailActions}>
                            <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={() => copy(e)}>
                              Copy nudge
                            </button>
                            <button
                              type="button"
                              className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`}
                              aria-pressed={isContacted}
                              onClick={() => onToggleContacted(id)}
                            >
                              {isContacted ? 'Undo contacted' : 'Mark contacted'}
                            </button>
                            {e.row.email ? (
                              <a className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} href={mailtoFor(e)}>
                                Open email draft
                              </a>
                            ) : (
                              <span className={s.fine} style={{ margin: 0 }}>No email in this file</span>
                            )}
                            {copied === id && <span className={s.copied} role="status">Copied</span>}
                          </div>
                          <p className={s.fine}>A draft for the counselor. Nothing is sent from this page; the email opens in your own mail app.</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
