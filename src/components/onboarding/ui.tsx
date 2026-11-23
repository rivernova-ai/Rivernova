'use client';

// Form primitives for onboarding. Defined at module scope so they stay stable
// across renders (an inline component would remount inputs on every keystroke).

import { useId } from 'react';
import s from './onboarding.module.css';

export function Field({
  label,
  optional,
  hint,
  error,
  children,
  as = 'div',
}: {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  as?: 'div' | 'label';
}) {
  const Tag = as;
  return (
    <Tag className={s.field} data-error={error ? '' : undefined}>
      <span className={s.fieldLabel}>
        {label}
        {optional && <span className={s.optional}>Optional</span>}
      </span>
      {children}
      {hint && !error && <span className={s.hint}>{hint}</span>}
      {error && (
        <span className={s.fieldError} role="alert">
          {error}
        </span>
      )}
    </Tag>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  autoComplete,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  invalid?: boolean;
}) {
  return (
    <input
      className={s.input}
      type={type}
      value={value}
      inputMode={inputMode}
      autoComplete={autoComplete}
      aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
  invalid?: boolean;
}) {
  return (
    <span className={s.selectWrap}>
      <select
        className={s.input}
        data-empty={value ? undefined : ''}
        value={value}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <svg className={s.chevron} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Check() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 5.2l2 2 4-4.4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Single-choice card. Rendered inside a role="radiogroup" container. */
export function Choice({
  selected,
  onSelect,
  title,
  sub,
  meta,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  sub?: string;
  meta?: string;
}) {
  return (
    <button type="button" role="radio" aria-checked={selected} className={s.choice} onClick={onSelect}>
      <span className={s.choiceText}>
        <span className={s.choiceTitle}>{title}</span>
        {sub && <span className={s.choiceSub}>{sub}</span>}
        {meta && <span className={s.choiceMeta}>{meta}</span>}
      </span>
      <span className={s.radio} aria-hidden="true">
        <Check />
      </span>
    </button>
  );
}

export function ChoiceGroup({
  label,
  children,
  cols = 2,
}: {
  label: string;
  children: React.ReactNode;
  cols?: 1 | 2;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cols === 1 ? s.choices1 : s.choices2}>
      {children}
    </div>
  );
}

/** Compact pill. `multi` switches the ARIA role from radio to checkbox. */
export function Chip({
  label,
  selected,
  onClick,
  multi,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  multi?: boolean;
}) {
  return (
    <button type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={selected} className={s.chip} onClick={onClick}>
      {selected && <Check />}
      {label}
    </button>
  );
}

export function ChipGroup({ label, children, multi }: { label: string; children: React.ReactNode; multi?: boolean }) {
  return (
    <div role={multi ? 'group' : 'radiogroup'} aria-label={label} className={s.chips}>
      {children}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  sub,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sub?: string;
}) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      className={s.toggle}
      onClick={() => onChange(!checked)}
    >
      <span className={s.toggleText}>
        <span id={`${id}-l`} className={s.toggleTitle}>
          {label}
        </span>
        {sub && <span className={s.toggleSub}>{sub}</span>}
      </span>
      <span className={s.switch} aria-hidden="true" />
    </button>
  );
}

/** Wrapper for follow-up questions that appear after an answer. */
export function Reveal({ children }: { children: React.ReactNode }) {
  return <div className={s.reveal}>{children}</div>;
}
