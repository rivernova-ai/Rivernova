import { STATUS_LABEL, tspLabel, type Evaluated } from './engine';

export const EXPORT_COLUMNS = ['Status', 'Student', 'Student ID', 'Email', 'Cohort', 'CSU TSP', 'Major', 'Transfer target', 'Last check-in', 'Why', 'Contacted'] as const;

/**
 * CSV cell. Values starting with = + - @ (or tab/CR) are prefixed with ' so Excel and
 * Sheets treat them as text, not formulas (CSV injection).
 */
const esc = (raw: string) => {
  const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

export function isoDate(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : '';
}

/** Every reason, plus what the file didn't have — same facts as the screen. */
export function whyText(e: Evaluated): string {
  const parts = e.reasons.map(r => r.text);
  if (e.missing.length) parts.push(`Not in this file: ${e.missing.join(', ')}`);
  return parts.length ? parts.join('; ') : 'Nothing flagged';
}

/** Mirrors the screen: Status stays the flag; Contacted is yes/no. */
export function toCsv(rows: Evaluated[], contacted: Set<number>): string {
  const lines = [
    EXPORT_COLUMNS.join(','),
    ...rows.map(e =>
      [
        STATUS_LABEL[e.status],
        e.row.name ?? '',
        e.row.student_id ?? '',
        e.row.email ?? '',
        e.cohort === 'freshman' ? 'CSU TSP freshman' : 'Transfer',
        tspLabel(e.row),
        e.row.major ?? '',
        e.row.target_campus ?? '',
        isoDate(e.lastContact) || (e.row.last_contact ?? ''),
        whyText(e),
        contacted.has(e.row._row) ? 'yes' : 'no',
      ].map(v => esc(String(v))).join(','),
    ),
  ];
  return lines.join('\r\n') + '\r\n';
}

/** Built in the browser as a Blob; the download never touches a server. */
export function downloadCsv(csv: string, filename = 'transfer-watch.csv') {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
