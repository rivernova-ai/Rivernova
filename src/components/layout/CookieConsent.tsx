'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import s from './cookie.module.css';

type Prefs = { necessary: true; analytics: boolean; marketing: boolean };
type Phase = 'hidden' | 'shown' | 'leaving';

const STORAGE_KEY = 'cookie-consent';

function readConsent(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeConsent(prefs: Prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
  } catch {
    /* storage unavailable — the choice applies for this visit only */
  }
}

const OPTIONAL: { key: 'analytics' | 'marketing'; title: string; note: string }[] = [
  { key: 'analytics', title: 'Analytics', note: 'Anonymous counts of which pages people visit, so we know what helps.' },
  { key: 'marketing', title: 'Marketing', note: 'Measures whether our outreach reaches the right schools and students.' },
];

export function CookieConsent() {
  const [phase, setPhase] = useState<Phase>('hidden');
  const [settings, setSettings] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ necessary: true, analytics: false, marketing: false });
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (readConsent()) return;
    // Let the page settle before the notice slides in.
    const t = setTimeout(() => setPhase('shown'), 900);
    return () => {
      clearTimeout(t);
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    };
  }, []);

  const finish = (next: Prefs) => {
    writeConsent(next);
    setPrefs(next);
    setPhase('leaving');
    leaveTimer.current = setTimeout(() => setPhase('hidden'), 260);
  };

  if (phase === 'hidden') return null;

  return (
    <section
      className={`${s.root} ${phase === 'leaving' ? s.leaving : ''}`}
      role="region"
      aria-label="Cookie preferences"
    >
      {!settings ? (
        <div className={s.view} key="notice">
          <p className={s.label}>
            <span className={s.dot} aria-hidden="true" />
            Cookies
          </p>
          <p className={s.text}>
            We use necessary cookies to keep you signed in. With your OK, we also count visits to see what helps. Details in
            our <Link href="/privacy">Privacy Policy</Link>.
          </p>
          <div className={s.actions}>
            <button
              type="button"
              className={`${s.btn} ${s.primary}`}
              onClick={() => finish({ necessary: true, analytics: true, marketing: true })}
            >
              Accept all
            </button>
            <button
              type="button"
              className={`${s.btn} ${s.quiet}`}
              onClick={() => finish({ necessary: true, analytics: false, marketing: false })}
            >
              Necessary only
            </button>
            <button type="button" className={s.link} onClick={() => setSettings(true)}>
              Settings
            </button>
          </div>
        </div>
      ) : (
        <div className={s.view} key="settings">
          <p className={s.label}>
            <span className={s.dot} aria-hidden="true" />
            Cookie settings
          </p>
          <ul className={s.list}>
            <li className={s.row}>
              <span className={s.rowTitle}>Necessary</span>
              <span className={s.always}>Always on</span>
              <p className={s.rowNote}>Sign-in, security, and remembering this choice.</p>
            </li>
            {OPTIONAL.map(({ key, title, note }) => (
              <li className={s.row} key={key}>
                <span className={s.rowTitle} id={`cookie-${key}`}>
                  {title}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[key]}
                  aria-labelledby={`cookie-${key}`}
                  className={s.switch}
                  onClick={() => setPrefs((p) => ({ ...p, [key]: !p[key] }))}
                />
                <p className={s.rowNote}>{note}</p>
              </li>
            ))}
          </ul>
          <div className={s.actions}>
            <button type="button" className={`${s.btn} ${s.primary}`} onClick={() => finish(prefs)}>
              Save choices
            </button>
            <button type="button" className={`${s.btn} ${s.quiet}`} onClick={() => setSettings(false)}>
              Back
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default CookieConsent;
