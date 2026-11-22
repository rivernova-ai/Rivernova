'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Dialog } from '@base-ui/react/dialog';
import { useAuth } from '@/lib/auth';
import { marketingFontVars } from '@/components/marketing/fonts';
import s from './auth.module.css';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Busy = null | 'google' | 'email';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const { signInWithGoogle, signInWithOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const reset = () => {
    setBusy(null);
    setError(null);
    setSentTo(null);
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
    setError(null);
    setBusy('email');
    try {
      await signInWithOtp(address);
      setSentTo(address);
    } catch (err) {
      console.error(err);
      setError('We could not send the link. Check the address and try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      setError('Google sign-in did not start. Try again, or use your email below.');
      setBusy(null);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) reset();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={s.backdrop} />
        <Dialog.Popup className={`${s.popup} ${marketingFontVars}`}>
          <div className={s.head}>
            <span className={s.brand}>
              <svg viewBox="0 0 100 100" className={s.mark} aria-hidden="true">
                <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
                <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">
                  R
                </text>
              </svg>
              Rivernova
            </span>
            <Dialog.Close className={s.close} aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </Dialog.Close>
          </div>

          {sentTo ? (
            <div className={s.body} key="sent">
              <p className={s.label}>
                <span className={s.dot} aria-hidden="true" />
                Check your inbox
              </p>
              <Dialog.Title className={s.title}>Your link is on its way.</Dialog.Title>
              <Dialog.Description className={s.sub}>
                We sent a sign-in link to <span className={s.sentEmail}>{sentTo}</span>. Open it on this device to continue.
              </Dialog.Description>
              <div className={s.stack}>
                <Dialog.Close className={`${s.btn} ${s.primary}`}>Done</Dialog.Close>
                <button type="button" className={s.textBtn} onClick={() => setSentTo(null)}>
                  Use a different email
                </button>
              </div>
            </div>
          ) : (
            <div className={s.body} key="form">
              <p className={s.label}>
                <span className={s.dot} aria-hidden="true" />
                Student portal
              </p>
              <Dialog.Title className={s.title}>Sign in</Dialog.Title>
              <Dialog.Description className={s.sub}>Free for students. New here? This creates your account.</Dialog.Description>

              <div className={s.stack}>
                <button type="button" className={`${s.btn} ${s.google}`} onClick={handleGoogle} disabled={busy !== null}>
                  {busy === 'google' ? <span className={s.spinner} aria-hidden="true" /> : <GoogleIcon />}
                  Continue with Google
                </button>

                <div className={s.or}>or</div>

                <form onSubmit={handleEmail} className={s.stack} style={{ marginTop: 0 }}>
                  <label className={s.field}>
                    <span className={s.fieldLabel}>Email</span>
                    <input
                      className={s.input}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@school.edu"
                    />
                  </label>
                  {error && (
                    <p className={s.error} role="alert">
                      {error}
                    </p>
                  )}
                  <button type="submit" className={`${s.btn} ${s.primary}`} disabled={busy !== null}>
                    {busy === 'email' ? (
                      <>
                        <span className={s.spinner} aria-hidden="true" />
                        Sending link
                      </>
                    ) : (
                      <>
                        Email me a sign-in link
                        <svg className={s.arrow} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                          <path d="M2 7h9.5M7.5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}

          <p className={s.fine}>
            By continuing you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default AuthModal;
