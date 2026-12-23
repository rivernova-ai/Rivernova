import { flagsInOrder, LEAK_LABEL, STATUS_LABEL, type Item, type LeakKind } from './engine';
import { MATCH_LABEL } from './planner';
import { outreachFor } from './nudge';

export const EXPORT_COLUMNS = [
  'Priority', 'Student', 'Student ID', 'Email', 'Target CSU', 'Flags', 'Why', 'Record', 'Outreach message', 'Contacted',
] as const;

/**
 * CSV cell. Values starting with = + - @ (or tab/CR) are prefixed with ' so Excel and
 * Sheets treat them as text, not formulas (CSV injection).
 */
const esc = (raw: string) => {
  const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

export const recordText = (e: Item, sisLoaded: boolean) =>
  e.source === 'planner' ? (sisLoaded ? 'Planner only (not in SIS)' : 'Planner')
    : e.source === 'both' ? `Joined by ${MATCH_LABEL[e.method!].toLowerCase()}`
      : 'SIS only (not in Planner)';

/** The action list: same facts, same tag-first order and the same message as the screen. */
export function toCsv(rows: Item[], contacted: Set<string>, sisLoaded: boolean, focus: LeakKind | null = null): string {
  const lines = [
    EXPORT_COLUMNS.join(','),
    ...rows.map(e => {
      const flags = flagsInOrder(e, focus);
      return [
        STATUS_LABEL[e.status],
        e.name,
        e.studentId,
        e.email,
        e.target,
        [...new Set(flags.map(f => LEAK_LABEL[f.kind]))].join('; '),
        flags.map(f => f.title).join('; '),
        recordText(e, sisLoaded),
        outreachFor(e),
        contacted.has(e.key) ? 'yes' : 'no',
      ].map(v => esc(String(v))).join(',');
    }),
  ];
  return lines.join('\r\n') + '\r\n';
}

/** Built in the browser as a Blob; the download never touches a server. */
export function downloadCsv(csv: string, filename = 'transfer-watch-action-list.csv') {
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
