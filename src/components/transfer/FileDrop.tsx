'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import s from './watch.module.css';

export interface FileDropHandle {
  /** Opens the system file picker. */
  open: () => void;
}

/**
 * Makes its whole area a drop target for the SIS and CSU Transfer Planner exports (one or both at
 * once) and owns the hidden file input. Files are read in the browser by the parent; nothing is uploaded.
 */
export const FileDrop = forwardRef<FileDropHandle, { onFiles: (files: File[]) => void; className?: string; children: React.ReactNode }>(
  function FileDrop({ onFiles, className, children }, ref) {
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
          const files = Array.from(e.dataTransfer.files ?? []);
          if (files.length) onFiles(files);
        }}
      >
        {children}
        {over && <div className={s.dropOverlay}>Drop your SIS or CSU Transfer Planner export · it stays in your browser</div>}
        <input
          ref={input}
          type="file"
          multiple
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          hidden
          aria-label="Choose your SIS export, CSU Transfer Planner export, or both (CSV or XLSX)"
          onChange={e => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) onFiles(files);
            e.target.value = '';
          }}
        />
      </div>
    );
  },
);
