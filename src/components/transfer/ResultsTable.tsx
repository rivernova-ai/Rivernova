'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LINK_LABEL, LINK_ORDER, parseDate, RULES_CONFIG, STATUS_LABEL, type Evaluated, type Status } from '@/lib/transfer/engine';
import { MATCH_LABEL } from '@/lib/transfer/planner';
import { mailtoFor, nudgeFor } from '@/lib/transfer/nudge';
import { Glyph } from './glyphs';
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
  const listRef = useRef<HTMLUListElement>(null);

  // The list is as tall as the record panel beside it, so picking a student with a shorter record
  // shrinks it. Keep the picked row inside the list's visible part; this scrolls the list, not the page.
  useLayoutEffect(() => {
    const list = listRef.current;
    const el = selectedId === null ? undefined : refs.current.get(selectedId);
    if (!list || !el || list.scrollHeight <= list.clientHeight) return;
    const lr = list.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    if (er.bottom > lr.bottom - 12) list.scrollTop += er.bottom - lr.bottom + 12;
    else if (er.top < lr.top) list.scrollTop -= lr.top - er.top;
  }, [selectedId]);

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
      <ul ref={listRef} className={s.list} aria-label="Students, most urgent first">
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
                      {top.map((r, k) => (
                        <span key={k} className={s.whyLine}>
                          <Glyph kind={r.kind} />
                          {k === 0 ? <b>{r.text}</b> : <span>{r.text}</span>}
                        </span>
                      ))}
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

// ── Object view ──────────────────────────────────────────────────────────────
// A student as a typed object: identity, properties, linked objects grouped by link type, actions.

const COHORT_LABEL = { freshman: 'CSU TSP freshman', transfer: 'Transfer' } as const;

/** "09/10/2026" → "Sep 10, 2026"; anything unreadable stays as written. */
const fmtRaw = (raw: string) => {
  const d = parseDate(raw, new Date().getUTCFullYear());
  return d ? fmtDate(d) : raw;
};

/** The student's CSU Transfer Planner record. Shown only when the Planner export is loaded. */
function PlannerBlock({ e }: { e: Evaluated }) {
  const p = e.row.planner;
  const matchedBy =
    e.row.origin === 'planner-unmatched' ? 'Not found in the SIS export'
      : e.row.origin === 'planner' ? 'No SIS export loaded'
        : p?.method ? MATCH_LABEL[p.method] : '';
  const props: [string, string][] = p
    ? [
        ['TSP status', p.status],
        ['CSU campus', p.university],
        ['TSP program', p.program],
        ['Enrolled in TSP', p.enrolled ? fmtRaw(p.enrolled) : ''],
        ['Expected transfer', p.expectedTransfer],
        ['Matched by', matchedBy],
      ]
    : [];
  return (
    <section className={s.block} aria-label="CSU Transfer Planner">
      <h3 className={s.blockHead}>CSU Transfer Planner</h3>
      {p ? (
        <dl className={s.props}>
          {props.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd data-empty={v ? undefined : ''}>{v || '—'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className={s.fine}>
          {`No record in the Planner export${e.cohort === 'freshman' ? ', so this student hasn\u2019t signed up for CSU TSP' : ''}.`}
        </p>
      )}
    </section>
  );
}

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
          <span>Pick a student to see their record, links and a draft message.</span>
        </div>
      </aside>
    );
  }

  const id = e.row._row;
  const units = [e.row.cc_units_completed, e.row.units_in_progress].some(Boolean)
    ? String((Number(e.row.cc_units_completed) || 0) + (Number(e.row.units_in_progress) || 0))
    : '';
  const checkIn = e.lastContact ? `${fmtDate(e.lastContact)} · ${e.daysSinceContact}d ago` : '';

  const properties: [string, string][] = [
    ['Major', e.row.major ?? ''],
    ['Cohort', COHORT_LABEL[e.cohort]],
    ['Units', units],
    ['GPA', e.row.cum_gpa ?? ''],
    ['Last check-in', checkIn],
    ['Email', e.row.email ?? ''],
  ];

  const groups = LINK_ORDER
    .map(kind => ({ kind, items: e.reasons.filter(r => r.kind === kind) }))
    .filter(g => g.items.length);
  const campus = e.row.target_campus?.trim();
  // The target campus and its ASSIST agreement are linked objects too.
  const linkCount = e.reasons.length + (campus ? 2 : 0);

  const copy = async () => {
    if (await copyText(nudgeFor(e))) {
      setCopiedId(id);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <aside ref={anchorRef} className={s.inspector} aria-label={`Record for ${e.row.name || 'student'}`} aria-live="polite">
      <header className={s.objHead}>
        <div className={s.objType}>
          <span className={s.objGlyph}><Glyph kind="student" size={13} /></span>
          <span>Student</span>
          {e.row.student_id && <span className={s.objKey}>{e.row.student_id}</span>}
        </div>
        <h2 className={s.iName}>{e.row.name || 'Unnamed student'}</h2>
        <div className={s.inspectorTop}>
          <StatusPill status={e.status} />
          {contacted && <span className={s.contactedChip}>Contacted</span>}
        </div>
      </header>

      <section className={s.block} aria-label="Properties">
        <h3 className={s.blockHead}>Properties</h3>
        <dl className={s.props}>
          {properties.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd data-empty={v ? undefined : ''}>{v || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      {e.row.planner !== undefined && <PlannerBlock e={e} />}

      <section className={s.block} aria-label="Linked objects">
        <h3 className={s.blockHead}>
          Linked objects<span className={s.blockCount}>{linkCount}</span>
        </h3>
        {linkCount > 0 && (
          <ul className={s.tree}>
            {campus && (
              <li className={s.branch}>
                <span className={s.branchHead}><Glyph kind="target" />Target</span>
                <ul className={s.leaves}>
                  <li className={s.leaf}>
                    <span className={s.node} data-tone="neutral" />
                    <span className={s.leafName}>{campus}</span>
                    <span className={s.leafState}>{e.targetType ? `${e.targetType} campus` : 'Campus'}</span>
                  </li>
                  <li className={s.leaf}>
                    <span className={s.node} data-tone="neutral" />
                    <span className={s.leafName}>
                      {/* Plain navigation to assist.org: no student data in the link, no referrer sent. */}
                      <a className={s.extLink} href={RULES_CONFIG.assistUrl} target="_blank" rel="noopener noreferrer">
                        ASSIST agreement<span aria-hidden="true"> ↗</span>
                        <span className={s.srOnly}> (new tab)</span>
                      </a>
                    </span>
                    <span className={s.leafState}>Major prep{e.row.major ? ` for ${e.row.major}` : ''} · opens assist.org</span>
                  </li>
                </ul>
              </li>
            )}
            {groups.map(g => (
              <li key={g.kind} className={s.branch}>
                <span className={s.branchHead}>
                  <Glyph kind={g.kind} />
                  {LINK_LABEL[g.kind]}
                  <span className={s.branchCount}>{g.items.length}</span>
                </span>
                <ul className={s.leaves}>
                  {g.items.map((r, i) => (
                    <li key={i} className={s.leaf}>
                      <span className={s.node} data-tone={r.severity} title={r.severity === 'red' ? 'Reach out' : 'Watch'} />
                      <span className={s.leafName}>
                        <span className={s.srOnly}>{r.severity === 'red' ? 'Reach out: ' : 'Watch: '}</span>
                        {r.object}
                      </span>
                      <span className={s.leafState}>{r.state}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        {e.reasons.length === 0 && (
          <p className={s.fine}>
            {e.noData ? 'None of the rules had the columns they need.' : 'No open issues. No rule flagged this student.'}
          </p>
        )}
        {e.missing.length > 0 && (
          <p className={s.fine}>Not in this file: {e.missing.join(', ')}. Those rules were skipped.</p>
        )}
      </section>

      <section className={s.block} aria-label="Actions">
        <h3 className={s.blockHead}>Actions</h3>
        <div className={s.actionCard}>
          <span className={s.actionLabel}>Draft nudge</span>
          <p className={s.draft}>{nudgeFor(e)}</p>
        </div>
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
        </div>
        {copiedId === id && <span className={s.copied} role="status">Copied to clipboard</span>}
        <p className={s.fine}>
          {e.row.email ? 'Nothing is sent from this page. The email opens in your own mail app.' : 'Nothing is sent from this page. No email in this file.'}
        </p>
      </section>
    </aside>
  );
}
