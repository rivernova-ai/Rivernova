'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { marketingFontVars } from '@/components/marketing/fonts';
import {
  DEMO_STUDENT_ID, SAMPLE_STUDENTS, outreachMessage, rankStudents, sampleMessages,
  type Card, type Flag, type Level, type Student, type Task,
} from './data';
import s from './demo.module.css';

type TabId = 'translate' | 'student' | 'center';

const TABS: { id: TabId; num: string; title: string; sub: string }[] = [
  { id: 'translate', num: '01', title: 'Translate', sub: 'A confusing message becomes a clear step' },
  { id: 'student', num: '02', title: 'Student', sub: 'A text and a checklist, not another email' },
  { id: 'center', num: '03', title: 'Transfer Center', sub: 'Who needs a counselor this week' },
];

const DEMO_NAME = 'Maya Santos';

// ── helpers ────────────────────────────────────────────────────────────────

function daysUntil(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const due = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function dueLabel(days: number | null): { text: string; cls: string } {
  if (days === null) return { text: 'No date given', cls: s.pillNeutral };
  if (days < 0) return { text: `Overdue ${-days}d`, cls: s.pillRed };
  if (days === 0) return { text: 'Due today', cls: s.pillRed };
  if (days <= 3) return { text: `${days} day${days === 1 ? '' : 's'} left`, cls: s.pillRed };
  if (days <= 10) return { text: `${days} days left`, cls: s.pillAmber };
  return { text: `${days} days left`, cls: s.pillGreen };
}

const LEVEL_UI: Record<Level, { label: string; cls: string }> = {
  red: { label: 'Reach out', cls: s.pillRed },
  yellow: { label: 'Watch', cls: s.pillAmber },
  green: { label: 'On track', cls: s.pillGreen },
};

const CATEGORY_LABEL: Record<string, string> = {
  deadline: 'Deadline', financial_aid: 'Financial aid', adt: 'ADT', admission: 'Admission', enrollment: 'Enrollment', general: 'General',
};

function Logo() {
  return (
    <svg viewBox="0 0 100 100" className={s.brandMark} aria-hidden="true">
      <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
      <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">R</text>
    </svg>
  );
}

function Arrow() {
  return (
    <svg className={s.arrow} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 7h9.5M7.5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 5.2l2 2 4-4.4" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ── component ──────────────────────────────────────────────────────────────

export function TransferDemo() {
  const [tab, setTab] = useState<TabId>('translate');
  const samples = useMemo(() => sampleMessages(), []);

  // 01 Translate
  const [text, setText] = useState('');
  const [card, setCard] = useState<Card | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  // 02 Student (the demo student's phone)
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [smsLog, setSmsLog] = useState<string[]>([]);
  const [askedHelp, setAskedHelp] = useState(false);

  // 03 Transfer Center
  const [contacted, setContacted] = useState<Set<string>>(new Set());
  const [freshId, setFreshId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const go = (id: TabId) => {
    setTab(id);
    document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const translate = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setCard(null);
    setAdded(false);
    try {
      const res = await fetch('/api/demo/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The translator hit an error. Try again.');
      setCard(data.card as Card);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The translator hit an error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const addToChecklist = () => {
    if (!card) return;
    const task: Task = {
      id: `t-${Date.now()}`,
      title: card.checklist_title,
      dueInDays: card.deadline ? daysUntil(card.deadline) : null,
      done: false,
    };
    setMyTasks(prev => [task, ...prev]);
    setSmsLog(prev => [card.sms, ...prev]);
    setAdded(true);
    setFreshId(DEMO_STUDENT_ID);
    go('student');
  };

  const askForHelp = () => {
    setAskedHelp(true);
    setFreshId(DEMO_STUDENT_ID);
    setContacted(prev => { const n = new Set(prev); n.delete(DEMO_STUDENT_ID); return n; });
  };

  // Everyone in the Transfer Center list: the sample students plus the demo
  // student once they have something on their plate.
  const demoStudent: Student | null = myTasks.length || askedHelp
    ? {
      id: DEMO_STUDENT_ID,
      name: DEMO_NAME,
      goal: 'SJSU · Data Science',
      tasks: myTasks,
      askedForHelp: askedHelp,
      wInRequiredCourse: null,
      daysSinceOpened: 0,
    }
    : null;

  const ranked = rankStudents(demoStudent ? [demoStudent, ...SAMPLE_STUDENTS] : SAMPLE_STUDENTS);
  const open = ranked.filter(r => !contacted.has(r.student.id));
  const done = ranked.filter(r => contacted.has(r.student.id));
  const rows = [...open, ...done];
  const counts = { red: 0, yellow: 0, green: 0 } as Record<Level, number>;
  for (const r of open) counts[r.flag.level] += 1;
  const minutes = counts.red * 5 + counts.yellow * 2;

  const copyMessage = async (student: Student, flag: Flag) => {
    const msg = outreachMessage(student, flag);
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Message for ${student.name.split(' ')[0]} copied`);
    } catch {
      showToast('Copy failed. Select the text manually.');
    }
  };

  const markContacted = (id: string) => {
    setContacted(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      ['Status', 'Student', 'Goal', 'Why', 'Contacted'].join(','),
      ...rows.map(r => [
        LEVEL_UI[r.flag.level].label, r.student.name, r.student.goal,
        r.flag.reasons.join('; '), contacted.has(r.student.id) ? 'yes' : 'no',
      ].map(v => esc(String(v))).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transfer-radar-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV downloaded (sample data)');
  };

  const cardDays = card?.deadline ? daysUntil(card.deadline) : null;
  const actionable = !!card && card.is_relevant && card.action_required !== false;
  const cardDue = !card?.is_relevant
    ? { text: 'Not a school message', cls: s.pillNeutral }
    : !actionable
      ? { text: 'No action needed', cls: s.pillGreen }
      : dueLabel(cardDays);

  return (
    <div className={`${s.page} ${marketingFontVars}`}>
      {/* Top bar */}
      <header className={s.bar}>
        <div className={s.wrap}>
          <div className={s.barRow}>
            <Link href="/" className={s.brand}><Logo />Rivernova</Link>
            <span className={s.tag}><span className={s.dot} aria-hidden="true" />Concept demo<span>· sample data</span></span>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={`${s.wrap} ${s.hero}`}>
          <p className={s.eyebrow}><span className={s.dot} aria-hidden="true" />Transfer Radar</p>
          <h1 className={s.h1}>
            Catch the students <span className={s.fade}>who don&rsquo;t check back.</span>
          </h1>
          <p className={s.lede}>
            Transfer students miss deadlines because the important messages are buried and confusing. Rivernova turns each
            one into a clear step, texts the student, and shows the Transfer Center who needs a counselor.
          </p>
        </section>

        {/* Tabs */}
        <section id="demo" className={s.wrap} style={{ scrollMarginTop: 72 }}>
          <div className={s.tabs} role="tablist" aria-label="Demo steps">
            {TABS.map(t => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                className={s.tab}
                onClick={() => setTab(t.id)}
              >
                <span className={s.tabNum}>{t.num}</span>
                <span className={s.tabTitle}>{t.title}</span>
                <span className={s.tabSub}>{t.sub}</span>
              </button>
            ))}
          </div>

          {/* ── 01 Translate ── */}
          {tab === 'translate' && (
            <div className={s.stage} role="tabpanel" id="panel-translate" aria-labelledby="tab-translate">
              <div className={s.split}>
                <div className={s.panel}>
                  <span className={s.mono}>Paste a message a student received</span>
                  <textarea
                    className={s.textarea}
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="Paste a CSU, UC, financial aid or ADT message here. Use a general message, not one with a student's name or ID."
                    maxLength={4000}
                    aria-label="Message to translate"
                  />
                  <div className={s.chips}>
                    <span className={s.hint}>Or try a sample:</span>
                    {samples.map(m => (
                      <button key={m.id} type="button" className={s.chip} onClick={() => { setText(m.text); setCard(null); setError(null); }}>
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className={s.row}>
                    <span className={s.hint}>{text.length.toLocaleString()} / 4,000 · translated, never stored</span>
                    <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={translate} disabled={loading || text.trim().length < 20}>
                      {loading ? <><span className={s.spinner} aria-hidden="true" />Reading the message</> : <>Translate<Arrow /></>}
                    </button>
                  </div>
                  {error && <p className={s.error} role="alert">{error}</p>}
                </div>

                <div className={s.panel} aria-live="polite">
                  <span className={s.mono}>What the student sees</span>
                  {loading && (
                    <div className={s.result}>
                      <div className={s.skeleton}>
                        <div className={s.skel} style={{ width: '40%' }} />
                        <div className={s.skel} style={{ width: '95%', height: 22 }} />
                        <div className={s.skel} style={{ width: '80%', height: 22 }} />
                        <div className={s.skel} style={{ width: '70%' }} />
                        <div className={s.skel} style={{ width: '60%' }} />
                      </div>
                    </div>
                  )}
                  {!loading && !card && (
                    <div className={s.empty}>
                      <div><strong>The plain-English version appears here.</strong>What it means, what to do, and by when.</div>
                    </div>
                  )}
                  {!loading && card && (
                    <article className={s.result}>
                      <div className={s.resultHead}>
                        <span className={s.mono}>{card.sender} · {CATEGORY_LABEL[card.category] ?? 'General'}</span>
                        <span className={`${s.pill} ${cardDue.cls}`}>{cardDue.text}</span>
                      </div>
                      <div className={s.resultBody}>
                        <p className={s.meaning}>{card.meaning}</p>
                        {card.steps.length > 0 && (
                          <ol className={s.steps}>
                            {card.steps.map((step, i) => <li key={i}>{step}</li>)}
                          </ol>
                        )}
                        {card.deadline && (
                          <div className={s.deadline}>
                            <div className={s.deadlineDate}>
                              <span className={s.mono}>{card.deadline_label || 'Deadline'}</span>
                              <span className={s.deadlineValue}>{formatDate(card.deadline)}</span>
                            </div>
                          </div>
                        )}
                        <div className={s.sms}>
                          <span className={s.mono}>Text to the student</span>
                          <div className={s.bubble}>{card.sms}</div>
                        </div>
                      </div>
                      <div className={s.resultFoot}>
                        <span className={s.fine}>Prototype. Always confirm with a counselor.</span>
                        {actionable ? (
                          <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.btnSmall}`} onClick={addToChecklist} disabled={added}>
                            {added ? 'Added' : <>Add to student&rsquo;s checklist<Arrow /></>}
                          </button>
                        ) : (
                          <span className={s.fine}>Nothing to add to the checklist.</span>
                        )}
                      </div>
                    </article>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── 02 Student ── */}
          {tab === 'student' && (
            <div className={s.stage} role="tabpanel" id="panel-student" aria-labelledby="tab-student">
              <div className={s.studentGrid}>
                <div className={s.phone} aria-label={`${DEMO_NAME}'s phone (sample student)`}>
                  <div className={s.screen}>
                    <div className={s.status}><span>9:41</span><span>Rivernova</span></div>

                    <div className={s.thread}>
                      <span className={s.threadFrom}>Text from Transfer Center</span>
                      {smsLog.length === 0 && <div className={s.bubble}>Hi Maya, you&rsquo;re set up for transfer reminders. We&rsquo;ll text you when something needs action.</div>}
                      {smsLog.map((m, i) => <div key={i} className={s.bubble}>{m}</div>)}
                    </div>

                    <div className={s.checklist}>
                      <div className={s.checklistHead}>
                        <span className={s.checklistTitle}>Your transfer checklist</span>
                        <span className={s.mono} style={{ fontSize: 11 }}>{myTasks.filter(t => !t.done).length} open</span>
                      </div>
                      {myTasks.length === 0 && (
                        <div className={s.item}>
                          <span />
                          <span className={s.itemTitle} style={{ color: 'var(--gray)', fontWeight: 400 }}>Nothing yet. Translate a message in step 01 to add it here.</span>
                          <span />
                        </div>
                      )}
                      {myTasks.map(t => {
                        const due = dueLabel(t.dueInDays);
                        return (
                          <div key={t.id} className={s.item} data-done={t.done ? '' : undefined}>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={t.done}
                              aria-label={`Mark "${t.title}" ${t.done ? 'not done' : 'done'}`}
                              className={s.check}
                              onClick={() => setMyTasks(prev => prev.map(x => x.id === t.id ? { ...x, done: !x.done } : x))}
                            >
                              <CheckIcon />
                            </button>
                            <span className={s.itemTitle}>{t.title}</span>
                            {!t.done && <span className={`${s.pill} ${due.cls}`}>{due.text}</span>}
                          </div>
                        );
                      })}
                    </div>

                    {askedHelp ? (
                      <div className={s.sent} role="status">
                        <strong>Sent to the Transfer Center.</strong>
                        A counselor will reach out. You don&rsquo;t need to do anything else.
                      </div>
                    ) : (
                      <button type="button" className={`${s.btn} ${s.btnPrimary} ${s.helpBtn}`} onClick={askForHelp}>
                        I need help
                      </button>
                    )}
                  </div>
                </div>

                <div className={s.why}>
                  <p className={s.eyebrow}><span className={s.dot} aria-hidden="true" />Why a text, not an email</p>
                  <h2 className={s.whyH}>Students don&rsquo;t read email. <span className={s.fade}>They read texts.</span></h2>
                  <ol className={s.points}>
                    <li><span className={s.pointNum}>01</span><span><b>One clear step per message</b>Every confusing notice becomes &ldquo;do this, by this date.&rdquo;</span></li>
                    <li><span className={s.pointNum}>02</span><span><b>One checklist</b>Deadlines from every school and the aid office in one place, with countdowns.</span></li>
                    <li><span className={s.pointNum}>03</span><span><b>One button for help</b>&ldquo;I need help&rdquo; puts the student on the Transfer Center&rsquo;s list right away.</span></li>
                  </ol>
                  <div className={s.actions} style={{ marginTop: 28 }}>
                    <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={() => go('center')}>
                      See what the Transfer Center sees<Arrow />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── 03 Transfer Center ── */}
          {tab === 'center' && (
            <div className={s.stage} role="tabpanel" id="panel-center" aria-labelledby="tab-center">
              <div className={s.summary}>
                <div className={s.stat}><span className={s.mono}>Reach out</span><span className={s.statValue} style={{ color: 'var(--red)' }}>{counts.red}</span></div>
                <div className={s.stat}><span className={s.mono}>Watch</span><span className={s.statValue} style={{ color: 'var(--amber)' }}>{counts.yellow}</span></div>
                <div className={s.stat}><span className={s.mono}>On track</span><span className={s.statValue}>{counts.green}</span></div>
                <div className={s.stat}><span className={s.mono}>Counselor time</span><span className={s.statValue}>~{minutes} min</span></div>
              </div>

              <div className={s.listHead}>
                <div>
                  <p className={s.eyebrow} style={{ marginBottom: 10 }}><span className={s.dot} aria-hidden="true" />This week · sample students</p>
                  <h2 className={s.listTitle}>Who needs you this week</h2>
                </div>
                <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={exportCsv}>Export CSV</button>
              </div>

              <ul className={s.list}>
                {rows.map(({ student, flag }) => {
                  const ui = LEVEL_UI[flag.level];
                  const isContacted = contacted.has(student.id);
                  return (
                    <li
                      key={student.id}
                      className={s.student}
                      data-new={freshId === student.id ? '' : undefined}
                      data-contacted={isContacted ? '' : undefined}
                    >
                      <span className={`${s.pill} ${isContacted ? s.pillNeutral : ui.cls}`}>{isContacted ? 'Contacted' : ui.label}</span>
                      <div>
                        <div className={s.name}>{student.name}{student.id === DEMO_STUDENT_ID && <span className={s.mono} style={{ marginLeft: 8, fontSize: 10.5, color: 'var(--accent)' }}>Live</span>}</div>
                        <div className={s.goal}>{student.goal}</div>
                      </div>
                      <ul className={s.reasons}>
                        {flag.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                      <div className={s.actions}>
                        {flag.level !== 'green' && (
                          <button type="button" className={s.rowBtn} onClick={() => copyMessage(student, flag)}>Copy message</button>
                        )}
                        <button type="button" className={s.rowBtn} onClick={() => markContacted(student.id)} aria-pressed={isContacted}>
                          {isContacted ? 'Undo' : 'Mark contacted'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className={s.note}>
                Flags come from fixed rules (deadlines, help requests, a W in a required course, unread reminders), not AI, so
                counselors can always see why a student is on the list. All students shown are fictional.
              </p>
            </div>
          )}
        </section>

        {/* Pilot */}
        <section className={`${s.wrap} ${s.pilot}`}>
          <p className={s.eyebrow}><span className={s.dot} aria-hidden="true" />Proposed spring pilot</p>
          <h2 className={s.pilotH}>Start small. <span className={s.fade}>Measure it. Then decide.</span></h2>
          <div className={s.facts}>
            <div className={s.fact}><span className={s.mono}>Who</span><span className={s.factValue}>25 transfer students</span><span className={s.factText}>Students opt in. They share their own messages and deadlines.</span></div>
            <div className={s.fact}><span className={s.mono}>When</span><span className={s.factValue}>January 19 to May</span><span className={s.factText}>One spring term, through the supplemental and aid deadlines.</span></div>
            <div className={s.fact}><span className={s.mono}>Your team&rsquo;s time</span><span className={s.factValue}>About 30 min a week</span><span className={s.factText}>Review the &ldquo;needs you&rdquo; list and reach out. No new system to learn.</span></div>
            <div className={s.fact}><span className={s.mono}>Privacy</span><span className={s.factValue}>No student records</span><span className={s.factText}>No access to college systems and no IT integration. Opt-in only.</span></div>
          </div>
          <div className={s.ask}>
            <p className={s.askText}>Success = more transfer steps completed on time than last spring.</p>
            <span className={s.mono} style={{ color: 'var(--ink)' }}>Free pilot · built with the Transfer Center</span>
          </div>
        </section>

        <footer className={s.wrap}>
          <p className={s.foot}>
            Rivernova concept demo. All students are fictional. Messages pasted here are translated by AI and never stored.
          </p>
        </footer>
      </main>

      {toast && <div className={s.toast} role="status">{toast}</div>}
    </div>
  );
}
