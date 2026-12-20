'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import s from './watch.module.css';

export interface FileDropHandle {
  /** Opens the system file picker. */
  open: () => void;
}

/**
 * Makes its whole area a drop target for a CSV/XLSX export and owns the hidden file input.
 * The file is read in the browser by the parent; nothing is uploaded.
 */
export const FileDrop = forwardRef<FileDropHandle, { onFile: (file: File) => void; className?: string; children: React.ReactNode }>(
  function FileDrop({ onFile, className, children }, ref) {
    const input = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    const depth = useRef(0);

    useImperativeHandle(ref, () => ({ open: () => input.current?.click() }), []);

    const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

    return (
      <div
        className={className}
        onDragEnter={e => { if (!hasFiles(e)) return; e.preventDefault(); depth.current += 1; setOver(true); }}
        onDragOver={e => { if (hasFiles(e)) e.preventDefault(); }}
        onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setOver(false); }}
        onDrop={e => {
          e.preventDefault();
          depth.current = 0;
          setOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onFile(f);
        }}
      >
        {children}
        {over && <div className={s.dropOverlay}>Drop to load this export · it stays in your browser</div>}
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          hidden
          aria-label="Choose a CSV or XLSX student export"
          onChange={e => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = '';
          }}
        />
      </div>
    );
  },
);
