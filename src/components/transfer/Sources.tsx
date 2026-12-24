'use client';

import { useRef, useState } from 'react';
import s from './watch.module.css';

/**
 * One local file slot in the Data panel (SIS export or CSU Transfer Planner export). Click to pick a
 * file or drop one on it. The parent reads the file in the browser and routes it by its columns;
 * nothing is uploaded. Every filled slot has the same lines (file, status, detail, buttons) so the
 * two slots stay the same height.
 */
export function SourceSlot({
  label,
  fileName,
  status,
  detail,
  hint,
  tone = 'ok',
  emptyText,
  onFile,
  onRemove,
}: {
  label: string;
  fileName: string | null;
  /** Short status shown as a badge, e.g. "15 students". */
  status: string;
  /** One line under the badge. */
  detail: string;
  /** Full explanation, shown on hover. */
  hint?: string;
  tone?: 'ok' | 'warn';
  emptyText: string;
  onFile: (f: File) => void;
  onRemove?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

  return (
    <div
      className={s.slot}
      data-empty={fileName ? undefined : ''}
      data-over={over ? '' : undefined}
      onDragEnter={e => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); depth.current += 1; setOver(true); }}
      onDragOver={e => { if (hasFiles(e)) { e.preventDefault(); e.stopPropagation(); } }}
      onDragLeave={e => { e.stopPropagation(); depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setOver(false); }}
      onDrop={e => {
        e.preventDefault();
        e.stopPropagation();
        depth.current = 0;
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
    >
      <span className={s.slotLabel}>{label}</span>
      {fileName ? (
        <>
          <span className={s.slotFile} title={fileName}>{fileName}</span>
          <span className={s.slotBadge} data-tone={tone} title={hint}>{status}</span>
          <span className={s.slotDetail} title={hint ?? detail}>{detail}</span>
        </>
      ) : (
        <span className={s.fileMeta}>{emptyText}</span>
      )}
      <span className={s.fileActions}>
        <button type="button" className={`${s.btn} ${fileName ? s.btnQuiet : s.btnGhost} ${s.btnSmall}`} onClick={() => input.current?.click()}>
          {fileName ? 'Replace' : 'Add file'}
        </button>
        {fileName && onRemove && (
          <button type="button" className={`${s.btn} ${s.btnQuiet} ${s.btnSmall}`} onClick={onRemove}>Remove</button>
        )}
      </span>
      <input
        ref={input}
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        hidden
        aria-label={`Choose the ${label} file`}
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}
