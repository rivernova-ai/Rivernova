'use client';

import s from './watch.module.css';

/** Manual override for the auto-mapped columns of one file. Results update live. */
export function ColumnMapper<F extends string>({
  title,
  fields,
  labels,
  headers,
  mapping,
  hint,
  onChange,
}: {
  title: string;
  fields: readonly F[];
  labels: Record<F, string>;
  headers: string[];
  mapping: Partial<Record<F, number>>;
  hint?: string;
  onChange: (m: Partial<Record<F, number>>) => void;
}) {
  const mapped = fields.filter(f => mapping[f] !== undefined).length;

  const set = (field: F, value: string) => {
    const next = { ...mapping };
    if (value === '') delete next[field];
    else next[field] = Number(value);
    onChange(next);
  };

  return (
    <details className={s.mapper} open>
      <summary>
        <span>{title} · {mapped} of {fields.length} columns matched</span>
        <span className={s.mono}>{hint ?? 'Auto-matched · change any'}</span>
      </summary>
      <div className={s.mapGrid}>
        {fields.map(f => (
          <label key={f} className={s.mapItem} data-unmapped={mapping[f] === undefined ? '' : undefined}>
            <span className={s.mapLabel}>{labels[f]}</span>
            <select className={s.select} value={mapping[f] ?? ''} onChange={e => set(f, e.target.value)}>
              <option value="">Not in this file</option>
              {headers.map((h, i) => (
                <option key={i} value={i}>{h || `Column ${i + 1}`}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </details>
  );
}
