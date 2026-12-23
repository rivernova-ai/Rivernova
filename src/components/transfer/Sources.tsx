'use client';

import { useRef, useState } from 'react';
import s from './watch.module.css';

/**
 * One local file slot (SIS export or CSU Transfer Planner export). Click to pick a file or drop
 * one on it. The file is read in the browser by the parent; nothing is uploaded.
 */
export function SourceSlot({
  label,
  tag,
  fileName,
  lines,
  tone = 'ok',
  emptyText,
  onFile,
  onRemove,
  action,
}: {
  label: string;
  tag: 'Required' | 'Optional';
  fileName: string | null;
  lines: React.ReactNode[];
  tone?: 'ok' | 'warn';
  emptyText: string;
  onFile: (f: File) => void;
  onRemove?: () => void;
  action?: React.ReactNode;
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
      <div className={s.slotHead}>
        <span className={s.slotLabel}>{label}</span>
        <span className={s.slotTag} data-tag={tag}>{tag}</span>
      </div>
      {fileName ? (
        <>
          <span className={s.fileName}>{fileName}</span>
          {lines.map((l, i) => (
            <span key={i} className={i === 0 ? s.slotBadge : s.fileMeta} data-tone={i === 0 ? tone : undefined}>{l}</span>
          ))}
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
        {action}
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



