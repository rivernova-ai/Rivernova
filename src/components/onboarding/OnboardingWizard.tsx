'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { marketingFontVars } from '@/components/marketing/fonts';
import { INITIAL_DATA, STEPS, type OnboardingData } from './data';
import { STEP_COPY, StepAcademic, StepBudget, StepLocation, StepProfile, StepVision, StepYou, type Update } from './steps';
import s from './onboarding.module.css';

function Logo() {
  return (
    <svg viewBox="0 0 100 100" className={s.logoMark} aria-hidden="true">
      <polygon points="31.4,5 68.6,5 95,31.4 95,68.6 68.6,95 31.4,95 5,68.6 5,31.4" fill="#8C2D35" />
      <text x="50" y="71" fontSize="58" fontFamily="Georgia, 'Times New Roman', serif" fill="#F5EDE5" textAnchor="middle" fontWeight="bold">
        R
      </text>
    </svg>
  );
}

function validate(step: number, data: OnboardingData, modeSelected: boolean): Record<string, string> {
  const errs: Record<string, string> = {};
  const domestic = data.mode === 'domestic';

  if (step === 1 && !modeSelected) errs.mode = 'Choose one to continue.';

  if (step === 2) {
    if (!data.firstName.trim()) errs.firstName = 'Enter your first name.';
    if (domestic) {
      if (!data.residenceState) errs.residenceState = 'Choose your home state.';
    } else {
      if (!data.citizenshipCountry) errs.citizenshipCountry = 'Choose your citizenship.';
      if (!data.residenceCountry) errs.residenceCountry = 'Choose the country you live in.';
    }
  }

  if (step === 3) {
    if (!data.currentEducation) errs.currentEducation = 'Choose your education level.';
    if (!data.major.trim()) errs.major = 'Enter your intended major.';
    if (domestic && !data.gpa.trim()) errs.gpa = 'Enter your GPA.';
    if (data.satScore) {
      const sat = Number(data.satScore);
      if (isNaN(sat) || sat < 400 || sat > 1600) errs.satScore = 'SAT scores run from 400 to 1600.';
    }
    if (data.actScore) {
      const act = Number(data.actScore);
      if (isNaN(act) || act < 1 || act > 36) errs.actScore = 'ACT scores run from 1 to 36.';
    }
  }

  if (step === 4) {
    if (!data.careerField) errs.careerField = 'Choose a career field.';
    if (!data.studyTimeline) errs.studyTimeline = 'Choose when you plan to start.';
  }

  if (step === 6) {
    if (!data.campusEnvironment) errs.campusEnvironment = 'Choose a campus setting.';
    if (domestic && !data.preferredUSStatesText.trim() && data.preferredCountries.length === 0) {
      errs.preferredUSStatesText = 'Enter at least one state.';
    }
    if (!domestic && data.preferredCountries.length === 0) {
      errs.preferredCountries = 'Choose at least one country.';
    }
  }

  return errs;
}

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [furthest, setFurthest] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [modeSelected, setModeSelected] = useState(false);
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new question so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const upd: Update = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleCountry = (name: string) => {
    upd(
      'preferredCountries',
      data.preferredCountries.includes(name) ? data.preferredCountries.filter((c) => c !== name) : [...data.preferredCountries, name],
    );
    // On the domestic path a country also satisfies the "at least one location" rule.
    setErrors((prev) => {
      if (!prev.preferredUSStatesText) return prev;
      const next = { ...prev };
      delete next.preferredUSStatesText;
      return next;
    });
  };

  const goTo = (n: number) => {
    setErrors({});
    setSaveError(null);
    setStep(n);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/');
        return;
      }

      const usStates = data.preferredUSStatesText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

      const { error: upsertError } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          email: user.email,
          full_name: data.firstName,
          academic_background: {
            currentEducation: data.currentEducation,
            schoolName: data.schoolName,
            curriculumType: data.curriculumType,
            gpa: data.gpa,
            gpaScale: data.gpaScale,
            igcseGrades: data.igcseGrades,
            aLevelGrades: data.aLevelGrades,
            ibScore: data.ibScore,
            indianBoardPercent: data.indianBoardPercent,
            nationalExamDetails: data.nationalExamDetails,
            satScore: data.satScore,
            actScore: data.actScore,
            ieltsToeflScore: data.ieltsToeflScore,
            englishProficiencyType: data.englishProficiencyType,
            firstGenStudent: data.firstGenStudent,
            major: data.major,
          },
          career_goals: {
            careerField: data.careerField,
            dreamJob: data.dreamJob,
            dreamCompany: data.dreamCompany,
            studyTimeline: data.studyTimeline,
            industries: data.careerField,
          },
          budget: {
            perYear: data.budgetPerYear,
            min: String(Math.round(data.budgetPerYear * 0.85)),
            max: String(data.budgetPerYear),
            fundingSource: data.fundingSource,
            scholarshipNeeded: data.scholarshipNeeded,
            financialAid: data.financialAid,
            fafsaFiled: data.fafsaFiled,
            inStateTuition: data.inStateTuition,
          },
          location_preferences: {
            citizenshipCountry: data.citizenshipCountry,
            residenceCountry: data.residenceCountry,
            residenceState: data.residenceState,
            residenceCity: data.residenceCity,
            preferredCountries: data.preferredCountries,
            preferredCountriesStr: data.preferredCountries.join(', '),
            preferredUSStates: usStates,
            preferredUSStatesText: data.preferredUSStatesText,
            preferredLocations: data.preferredLocations,
            campusEnvironment: data.campusEnvironment,
            visaNeeded: data.visaNeeded,
            schoolSize: data.schoolSize,
          },
          mode: data.mode,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );

      if (upsertError) throw new Error(upsertError.message);
      // ?refresh=1 tells the dashboard to start matching straight away.
      router.push('/dashboard?refresh=1');
    } catch (err: unknown) {
      console.error(err);
      setSaveError("We couldn't save your profile. Check your connection and try again.");
      setSaving(false);
    }
  };

  const handleNext = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    if (saving) return;
    const errs = validate(step, data, modeSelected);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      // Bring the first problem into view.
      requestAnimationFrame(() => {
        document.querySelector('[data-error], [role="alert"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }
    if (step < STEPS.length) {
      const next = step + 1;
      setFurthest((f) => Math.max(f, next));
      goTo(next);
    } else {
      handleSubmit();
    }
  };

  const stepProps = { data, upd, errors };
  const copy = STEP_COPY[step - 1];
  const last = step === STEPS.length;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className={`${s.page} ${marketingFontVars}`}>
      {/* Desktop rail */}
      <aside className={s.rail}>
        <Link href="/" className={s.brand}>
          <Logo />
          Rivernova
        </Link>

        <nav aria-label="Profile steps">
          <ol className={s.stepList}>
            {STEPS.map((name, i) => {
              const n = i + 1;
              const state = n === step ? 'current' : n < furthest || (n < step) ? 'done' : 'todo';
              const reachable = n <= furthest && n !== step;
              return (
                <li key={name}>
                  <button
                    type="button"
                    className={s.stepItem}
                    data-state={state}
                    disabled={!reachable}
                    aria-current={n === step ? 'step' : undefined}
                    onClick={() => goTo(n)}
                  >
                    <span className={s.stepNum}>{String(n).padStart(2, '0')}</span>
                    <span className={s.stepName}>{name}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <p className={s.railNote}>
          Free for students.
          <br />
          No commission. Your data stays private.
        </p>
      </aside>

      {/* Mobile top bar */}
      <header className={s.topbar}>
        <Link href="/" className={s.brand}>
          <Logo />
          Rivernova
        </Link>
        <span className={s.topCount}>
          {step} / {STEPS.length}
        </span>
        <span className={s.progress} aria-hidden="true">
          <span style={{ transform: `scaleX(${step / STEPS.length})` }} />
        </span>
      </header>

      <main className={s.main}>
        <form className={s.inner} onSubmit={handleNext} noValidate>
          <div className={s.step} key={step}>
            <p className={s.eyebrow}>
              <span className={s.dot} aria-hidden="true" />
              Step {step} of {STEPS.length} · {STEPS[step - 1]}
            </p>
            <h1 className={s.title} ref={headingRef} tabIndex={-1}>
              {copy.title}
            </h1>
            <p className={s.sub}>{copy.sub(data)}</p>

            <div className={s.body}>
              {step === 1 && <StepProfile {...stepProps} modeSelected={modeSelected} onMode={() => setModeSelected(true)} />}
              {step === 2 && <StepYou {...stepProps} />}
              {step === 3 && <StepAcademic {...stepProps} />}
              {step === 4 && <StepVision {...stepProps} />}
              {step === 5 && <StepBudget {...stepProps} />}
              {step === 6 && <StepLocation {...stepProps} toggleCountry={toggleCountry} />}
            </div>
          </div>

          <div className={s.nav}>
            {saveError && (
              <p className={s.saveError} role="alert">
                {saveError}
              </p>
            )}
            <div className={s.navRow}>
              <button type="button" className={s.back} onClick={() => goTo(step - 1)} disabled={step === 1 || saving}>
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M12 7H2.5M6.5 3l-4 4 4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back
              </button>
              <span className={s.navNote} role="status">
                {hasErrors ? 'A few answers are missing.' : ''}
              </span>
              <button type="submit" className={s.next} disabled={saving}>
                {saving ? (
                  <>
                    <span className={s.spinner} aria-hidden="true" />
                    Saving
                  </>
                ) : (
                  <>
                    {last ? 'See my matches' : 'Continue'}
                    <svg className={s.arrow} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                      <path d="M2 7h9.5M7.5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
