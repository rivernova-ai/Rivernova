'use client';

import { FIELDS, FIELD_LABELS, type Field, type Mapping } from '@/lib/transfer/schema';
import s from './watch.module.css';

/** Compact mapper shown only when some columns didn't auto-map. Results update live. */
export function ColumnMapper({
  headers,
  mapping,
  onChange,
}: {
  headers: string[];
  mapping: Mapping;
  onChange: (m: Mapping) => void;
}) {
  const mapped = FIELDS.filter(f => mapping[f] !== undefined).length;
  const nameMissing = mapping.name === undefined;

  const set = (field: Field, value: string) => {
    const next: Mapping = { ...mapping };
    if (value === '') delete next[field];
    else next[field] = Number(value);
    onChange(next);
  };

  return (
    <details className={s.mapper} open={nameMissing}>
      <summary>
        <span>Match your columns · {mapped} of {FIELDS.length} found</span>
        <span className={s.mono}>{nameMissing ? 'Pick the student name column' : 'Optional'}</span>
      </summary>
      <div className={s.mapGrid}>
        {FIELDS.map(f => (
          <label key={f} className={s.mapItem} data-unmapped={mapping[f] === undefined ? '' : undefined}>
            <span className={s.mapLabel}>{FIELD_LABELS[f]}</span>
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
