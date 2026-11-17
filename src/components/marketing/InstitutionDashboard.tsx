'use client';

import { useEffect, useRef, useState } from 'react';
import d from './dashboard.module.css';

// Illustrative cohort: 12 weeks of an impacted-major intake.
const WEEKS = 12;
const IMPACTED = [18, 22, 25, 30, 34, 38, 41, 40, 44, 42, 39, 39]; // sums to 412
const ROUTED = [10, 15, 18, 23, 26, 30, 32, 32, 35, 34, 31, 32]; // sums to 318
const TRANSCRIPTS = [64, 82, 95, 101, 110, 118, 112, 121, 119, 124, 118, 116]; // sums to 1,280

const cumulative = (xs: number[]) => xs.reduce<number[]>((acc, x) => [...acc, (acc.at(-1) ?? 0) + x], []);

const KPIS = [
  { label: 'Applicants rerouted', value: '318', sub: 'of 412 impacted CS applicants', trend: cumulative(ROUTED) },
  { label: 'Retained tuition', value: '$2.4M', sub: 'from rerouted students', trend: cumulative(ROUTED).map(v => v * 7.55) },
  { label: 'Transcripts audited', value: '1,280', sub: 'From College of Y & College of Z', trend: TRANSCRIPTS },
  { label: 'Advisor hours saved', value: '210', sub: 'vs. manual audit', trend: cumulative(TRANSCRIPTS).map(v => v * 0.164) },
];

const DESTINATIONS = [
  { name: 'Data Science', value: 142 },
  { name: 'Applied Mathematics', value: 96 },
  { name: 'Software Engineering', value: 48 },
  { name: 'Statistics', value: 32 },
];

// Ordinal ramp, light → dark with severity (validated single-hue ramp).
const AUDIT = [
  { name: 'Transfer-ready', value: 762, color: '#CF8F95', ink: '#1C0A0C' },
  { name: 'Missing 1–2 units', value: 371, color: '#A84652', ink: '#FFFFFF' },
  { name: 'Prerequisite gap', value: 147, color: '#6E1F27', ink: '#FFFFFF' },
];

const FOLLOW_UP = { sent: 89, completed: 84 };

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 26 - ((v - min) / (max - min || 1)) * 24] as const);
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  const [px, py] = pts[pts.length - 2];

  return (
    <div style={{ position: 'relative' }}>
      <svg className={d.spark} viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
        <path d={path} fill="none" stroke="var(--spark)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <path d={`M${px},${py} L${lx},${ly}`} fill="none" stroke="var(--routed)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          right: -4,
          top: `calc(6px + ${(ly / 28) * 28}px - 4px)`,
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: 'var(--routed)',
          boxShadow: '0 0 0 2px var(--card)',
        }}
      />
    </div>
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function WeeklyChart() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const H = 210;
  const pad = { top: 10, right: 34, bottom: 24, left: 30 };
  const innerW = Math.max(width - pad.left - pad.right, 10);
  const innerH = H - pad.top - pad.bottom;
  const yMax = 50;
  const x = (i: number) => pad.left + (i / (WEEKS - 1)) * innerW;
  const y = (v: number) => pad.top + innerH * (1 - v / yMax);
  const line = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const routedArea = `${line(ROUTED)} L${x(WEEKS - 1)},${y(0)} L${x(0)},${y(0)} Z`;

  const pick = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const i = Math.round(((clientX - rect.left - pad.left) / innerW) * (WEEKS - 1));
    setActive(Math.min(WEEKS - 1, Math.max(0, i)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') setActive(a => Math.min(WEEKS - 1, (a ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setActive(a => Math.max(0, (a ?? WEEKS) - 1));
    else return;
    e.preventDefault();
  };

  const tipLeft = active === null ? 0 : x(active) > width / 2 ? x(active) - 162 : x(active) + 12;

  return (
    <div
      ref={ref}
      className={d.chart}
      tabIndex={0}
      role="img"
      aria-label="Weekly impacted CS applicants versus auto-routed applicants over 12 weeks. Impacted rose from 18 to 39 per week; auto-routed rose from 10 to 32."
      onPointerMove={e => pick(e.clientX)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(WEEKS - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKey}
    >
      {width > 0 && (
        <svg width={width} height={H} aria-hidden>
          {[0, 10, 20, 30, 40, 50].map(t => (
            <g key={t}>
              <line x1={pad.left} x2={pad.left + innerW} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--rule)' : 'var(--grid)'} />
              <text className={d.tick} x={pad.left - 8} y={y(t) + 3.5} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
          {Array.from({ length: WEEKS }, (_, i) => i)
            .filter(i => {
              // Every 2nd week on wide charts, every 3rd on narrow; the last week always, unless it would crowd its neighbour.
              const step = innerW < 420 ? 3 : 2;
              if (i === WEEKS - 1) return (WEEKS - 1) % step === 0 || (WEEKS - 1) % step >= 2;
              return i % step === 0;
            })
            .map(i => (
              <text key={i} className={d.tick} x={x(i)} y={H - 6} textAnchor="middle">
                W{i + 1}
              </text>
            ))}

          <path className={d.area} d={routedArea} fill="var(--routed)" fillOpacity={0.1} />
          <path className={d.line} d={line(IMPACTED)} stroke="var(--impacted)" pathLength={1} />
          <path className={d.line} d={line(ROUTED)} stroke="var(--routed)" pathLength={1} style={{ transitionDelay: '150ms' }} />

          {[
            { vs: IMPACTED, color: 'var(--impacted)' },
            { vs: ROUTED, color: 'var(--routed)' },
          ].map(({ vs, color }) => (
            <g key={color}>
              <circle className={d.endDot} cx={x(WEEKS - 1)} cy={y(vs[WEEKS - 1])} r={4} fill={color} stroke="var(--card)" strokeWidth={2} />
              <text className={d.endLabel} x={x(WEEKS - 1) + 10} y={y(vs[WEEKS - 1]) + 4}>
                {vs[WEEKS - 1]}
              </text>
            </g>
          ))}

          {active !== null && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + innerH} stroke="rgba(28,10,12,0.25)" />
              <circle cx={x(active)} cy={y(IMPACTED[active])} r={4} fill="var(--impacted)" stroke="var(--card)" strokeWidth={2} />
              <circle cx={x(active)} cy={y(ROUTED[active])} r={4} fill="var(--routed)" stroke="var(--card)" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}

      {active !== null && (
        <div className={d.tooltip} style={{ transform: `translate(${tipLeft}px, 8px)` }}>
          <div className={d.tooltipHead}>Week {active + 1}</div>
          <div className={d.tooltipRow}>
            <span className={d.key} style={{ background: 'var(--impacted)' }} />
            <strong>{IMPACTED[active]}</strong> impacted
          </div>
          <div className={d.tooltipRow}>
            <span className={d.key} style={{ background: 'var(--routed)' }} />
            <strong>{ROUTED[active]}</strong> auto-routed
          </div>
          <div className={d.tooltipRow}>
            <span className={d.key} style={{ background: 'transparent' }} />
            <strong>{Math.round((ROUTED[active] / IMPACTED[active]) * 100)}%</strong> route rate
          </div>
        </div>
      )}
    </div>
  );
}

export function InstitutionDashboard({ play }: { play: boolean }) {
  const destTotal = DESTINATIONS.reduce((a, b) => a + b.value, 0);
  const destMax = Math.max(...DESTINATIONS.map(b => b.value));
  const auditTotal = AUDIT.reduce((a, b) => a + b.value, 0);
  const followRate = FOLLOW_UP.completed / FOLLOW_UP.sent;

  return (
    <div className={`${d.dash} ${play ? d.play : ''}`}>
      <div className={d.bar}>
        <span className={`${d.tag} ${d.live}`}>
          <span className={d.liveDot} aria-hidden />
          Institution Dashboard
        </span>
        <span className={d.tag}>Illustrative data</span>
      </div>

      <div className={d.head}>
        <h3 className={d.title}>University of X — Transfer &amp; Impaction Triage</h3>
        <div className={d.range} aria-hidden>
          <span>30D</span>
          <span>90D</span>
          <span className={d.rangeOn}>Term</span>
        </div>
      </div>

      <div className={d.kpis}>
        {KPIS.map(k => (
          <div key={k.label} className={d.kpi}>
            <span className={d.kpiLabel}>{k.label}</span>
            <span className={d.kpiValue}>{k.value}</span>
            <span className={d.kpiSub}>{k.sub}</span>
            <Sparkline values={k.trend} />
          </div>
        ))}
      </div>

      <div className={d.grid}>
        <section className={d.panel}>
          <div className={d.panelHead}>
            <h4 className={d.panelTitle}>Impacted vs. auto-routed, weekly</h4>
            <div className={d.legend}>
              <span>
                <i className={d.key} style={{ background: 'var(--impacted)' }} />
                Impacted
              </span>
              <span>
                <i className={d.key} style={{ background: 'var(--routed)' }} />
                Auto-routed
              </span>
            </div>
          </div>
          <WeeklyChart />
        </section>

        <section className={d.panel}>
          <div className={d.panelHead}>
            <h4 className={d.panelTitle}>Where rerouted applicants went</h4>
          </div>
          <ul className={d.bars}>
            {DESTINATIONS.map((b, i) => (
              <li
                key={b.name}
                className={d.barItem}
                tabIndex={0}
                aria-label={`${b.name}: ${b.value} students, ${Math.round((b.value / destTotal) * 100)}%`}
              >
                <div className={d.barName}>
                  <span>{b.name}</span>
                  <span className={d.barShare}>{Math.round((b.value / destTotal) * 100)}%</span>
                </div>
                <div className={d.barTrack}>
                  <span
                    className={d.barFill}
                    style={{ width: `calc(${(b.value / destMax) * 100}% - 40px)`, '--i': i } as React.CSSProperties}
                  />
                  <span className={d.barValue}>{b.value}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className={d.panelFoot}>318 of 412 impacted applicants placed in an open major.</p>
        </section>
      </div>

      <div className={d.grid}>
        <section className={d.panel}>
          <div className={d.panelHead}>
            <h4 className={d.panelTitle}>Transcript audit outcomes</h4>
            <span className={d.tag}>{auditTotal.toLocaleString()} transcripts</span>
          </div>
          <div
            className={d.seg}
            role="img"
            aria-label={AUDIT.map(a => `${a.name} ${a.value} (${Math.round((a.value / auditTotal) * 100)}%)`).join(', ')}
          >
            {AUDIT.map((a, i) => (
              <span
                key={a.name}
                className={d.segPart}
                title={`${a.name}: ${a.value.toLocaleString()}`}
                style={{ flex: a.value, background: a.color, color: a.ink, '--i': i } as React.CSSProperties}
              >
                {Math.round((a.value / auditTotal) * 100)}%
              </span>
            ))}
          </div>
          <ul className={d.segLegend}>
            {AUDIT.map(a => (
              <li key={a.name}>
                <span className={d.swatchRow}>
                  <i className={d.swatch} style={{ background: a.color }} />
                  {a.name}
                </span>
                <span className={d.segCount}>{a.value.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={d.panel}>
          <div className={d.panelHead}>
            <h4 className={d.panelTitle}>Missing-document follow-ups</h4>
          </div>
          <div className={d.meterValue}>
            <strong>{Math.round(followRate * 100)}%</strong>
            <span>completion rate</span>
          </div>
          <div
            className={d.meter}
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(followRate * 100)}
            aria-label="Follow-up completion rate"
          >
            <span style={{ '--w': followRate } as React.CSSProperties} />
          </div>
          <dl className={d.miniStats}>
            <div>
              <dt>Sent</dt>
              <dd>{FOLLOW_UP.sent}</dd>
            </div>
            <div>
              <dt>Completed</dt>
              <dd>{FOLLOW_UP.completed}</dd>
            </div>
            <div>
              <dt>Pending</dt>
              <dd>{FOLLOW_UP.sent - FOLLOW_UP.completed}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
