'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import s from './watch.module.css';

export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

/**
 * In-app replacement for window.confirm(), styled like the rest of the page.
 * Uses the native <dialog> element: it sits above everything, traps focus,
 * and closes on Escape for free.
 *
 *   const { confirm, dialog } = useConfirm();
 *   if (await confirm({ title: 'Clear data?', confirmLabel: 'Clear' })) { ... }
 *   return <>{dialog}</>;
 */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = useCallback(
    (opts: ConfirmOptions) => new Promise<boolean>(resolve => setPending({ ...opts, resolve })),
    [],
  );

  const settle = useCallback(
    (ok: boolean) => {
      pending?.resolve(ok);
      setPending(null);
    },
    [pending],
  );

  const dialog = pending ? <ConfirmDialog {...pending} onSettle={settle} /> : null;
  return { confirm, dialog };
}

function ConfirmDialog({
  title,
  body,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  onSettle,
}: ConfirmOptions & { onSettle: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="confirm-title"
      aria-describedby={body ? 'confirm-body' : undefined}
      onCancel={e => { e.preventDefault(); onSettle(false); }}
      onClick={e => { if (e.target === e.currentTarget) onSettle(false); }}
    >
      <div className={s.dialogCard}>
        <span className={`${s.dialogIcon} ${tone === 'danger' ? s.dialogIconDanger : ''}`} aria-hidden="true">
          {tone === 'danger' ? (
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path d="M3.5 5h11M7.5 5V3.5h3V5M5 5l.7 9.2a1 1 0 001 .8h4.6a1 1 0 001-.8L13 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18">
              <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M9 5.5v4M9 12.3v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          )}
        </span>
        <h2 id="confirm-title" className={s.dialogTitle}>{title}</h2>
        {body && <p id="confirm-body" className={s.dialogBody}>{body}</p>}
        <div className={s.dialogActions}>
          <button type="button" className={`${s.btn} ${s.btnQuiet}`} onClick={() => onSettle(false)}>
            {cancelLabel}
          </button>
          <button
            type="button"
            autoFocus
            className={`${s.btn} ${tone === 'danger' ? s.btnDangerSolid : s.btnPrimary}`}
            onClick={() => onSettle(true)}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
