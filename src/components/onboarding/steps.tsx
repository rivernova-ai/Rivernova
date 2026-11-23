'use client';

import {
  CAMPUS_ENVIRONMENTS,
  CAREER_FIELDS,
  COUNTRIES,
  CURRICULUM_TYPES,
  EDUCATION_LEVELS,
  ENGLISH_PROFICIENCY_TYPES,
  FUNDING_SOURCES_DOMESTIC,
  FUNDING_SOURCES_INTL,
  MODES,
  SCHOOL_SIZES,
  STATES,
  STUDY_TIMELINES,
  type OnboardingData,
} from './data';
import { Chip, ChipGroup, Choice, ChoiceGroup, Field, Reveal, Select, TextInput, Toggle } from './ui';
import s from './onboarding.module.css';

export type Update = <K extends keyof OnboardingData>(field: K, value: OnboardingData[K]) => void;

export interface StepProps {
  data: OnboardingData;
  upd: Update;
  errors: Record<string, string>;
}

export const STEP_COPY: { title: string; sub: (d: OnboardingData) => string }[] = [
  {
    title: 'Where are you applying from?',
    sub: () => 'This decides which tests, aid, and tools we show you.',
  },
  {
    title: 'Tell us about yourself.',
    sub: () => 'We use this to personalize every recommendation.',
  },
  {
    title: 'Your academic profile.',
    sub: () => 'The more specific you are, the better your matches.',
  },
  {
    title: 'What do you want to do?',
    sub: () => "We weigh every school's career outcomes and ROI against this.",
  },
  {
    title: 'Budget and support.',
    sub: () => 'Honest numbers mean better matches. We never share your data.',
  },
  {
    title: 'Where do you want to study?',
    sub: (d) =>
      d.mode === 'domestic'
        ? 'Tell us which states and areas you want to study in.'
        : 'Pick your countries, then narrow it down if you like.',
  },
];

const countryNames = COUNTRIES.map((c) => c.name);

// ── Step 1 ─────────────────────────────────────────────────────────────────

export function StepProfile({ data, upd, errors, modeSelected, onMode }: StepProps & { modeSelected: boolean; onMode: () => void }) {
  return (
    <div className={s.fields}>
      <ChoiceGroup label="Student type" cols={1}>
        {MODES.map((m) => (
          <Choice
            key={m.value}
            selected={modeSelected && data.mode === m.value}
            onSelect={() => {
              upd('mode', m.value);
              onMode();
            }}
            title={m.label}
            sub={m.desc}
            meta={m.covers}
          />
        ))}
      </ChoiceGroup>
      {errors.mode && (
        <p className={s.fieldError} role="alert">
          {errors.mode}
        </p>
      )}
    </div>
  );
}

// ── Step 2 ─────────────────────────────────────────────────────────────────

export function StepYou({ data, upd, errors }: StepProps) {
  const domestic = data.mode === 'domestic';
  const regionWord = data.residenceCountry === 'Canada' ? 'province' : 'state';

  return (
    <div className={s.fields}>
      <Field as="label" label="First name" error={errors.firstName}>
        <TextInput value={data.firstName} onChange={(v) => upd('firstName', v)} placeholder="Your first name" autoComplete="given-name" invalid={!!errors.firstName} />
      </Field>

      {domestic ? (
        <>
          <Field as="label" label="Home state" error={errors.residenceState}>
            <Select
              value={data.residenceState}
              onChange={(v) => {
                upd('residenceState', v);
                upd('residenceCountry', 'United States');
                upd('residenceCity', '');
              }}
              placeholder="Which state are you from?"
              options={STATES['United States']}
              invalid={!!errors.residenceState}
            />
          </Field>
          {data.residenceState && (
            <Reveal>
              <Field as="label" label="City or town" optional>
                <TextInput value={data.residenceCity} onChange={(v) => upd('residenceCity', v)} placeholder={`Your city in ${data.residenceState}`} autoComplete="address-level2" />
              </Field>
            </Reveal>
          )}
        </>
      ) : (
        <>
          <Field as="label" label="Citizenship" error={errors.citizenshipCountry}>
            <Select
              value={data.citizenshipCountry}
              onChange={(v) => upd('citizenshipCountry', v)}
              placeholder="Which country are you a citizen of?"
              options={countryNames}
              invalid={!!errors.citizenshipCountry}
            />
          </Field>
          <Field as="label" label="Country you live in now" error={errors.residenceCountry}>
            <Select
              value={data.residenceCountry}
              onChange={(v) => {
                upd('residenceCountry', v);
                upd('residenceState', '');
                upd('residenceCity', '');
              }}
              placeholder="Select your current country"
              options={countryNames}
              invalid={!!errors.residenceCountry}
            />
          </Field>
          {data.residenceCountry && STATES[data.residenceCountry] && (
            <Reveal>
              <Field as="label" label={regionWord === 'province' ? 'Province' : 'State'} optional>
                <Select
                  value={data.residenceState}
                  onChange={(v) => {
                    upd('residenceState', v);
                    upd('residenceCity', '');
                  }}
                  placeholder={`Which ${regionWord}?`}
                  options={STATES[data.residenceCountry]}
                />
              </Field>
            </Reveal>
          )}
          {data.residenceCountry && (
            <Reveal>
              <Field as="label" label="City" optional>
                <TextInput
                  value={data.residenceCity}
                  onChange={(v) => upd('residenceCity', v)}
                  placeholder={`Your city in ${data.residenceState || data.residenceCountry}`}
                  autoComplete="address-level2"
                />
              </Field>
            </Reveal>
          )}
        </>
      )}
    </div>
  );
}

// ── Step 3 ─────────────────────────────────────────────────────────────────

const GRADE_FIELDS: Record<string, { key: keyof OnboardingData; label: string; placeholder: string; numeric?: boolean }> = {
  'us-gpa': { key: 'gpa', label: 'GPA', placeholder: 'e.g. 3.8 out of 4.0', numeric: true },
  igcse: { key: 'igcseGrades', label: 'IGCSE subject grades', placeholder: 'e.g. Mathematics A*, Physics A*, Chemistry A' },
  alevel: { key: 'aLevelGrades', label: 'A-Level subject grades', placeholder: 'e.g. Mathematics A*, Physics A, Chemistry B' },
  ib: { key: 'ibScore', label: 'IB Diploma score (out of 45)', placeholder: 'e.g. 38', numeric: true },
  'indian-board': { key: 'indianBoardPercent', label: 'Board percentage', placeholder: 'e.g. 93.6%' },
  other: { key: 'nationalExamDetails', label: 'Exam or credential details', placeholder: 'e.g. Matriculation, distinction in Mathematics and Physics' },
};

const ENGLISH_PLACEHOLDER: Record<string, string> = { ielts: 'e.g. 7.5', toefl: 'e.g. 105', det: 'e.g. 120' };

export function StepAcademic({ data, upd, errors }: StepProps) {
  const domestic = data.mode === 'domestic';
  const grade = GRADE_FIELDS[data.curriculumType];
  const englishType = ENGLISH_PROFICIENCY_TYPES.find((e) => e.id === data.englishProficiencyType);
  const needsEnglishScore = englishType && englishType.id !== 'native' && englishType.id !== 'not-yet';

  return (
    <div className={s.fields}>
      <Field label="Current education level" error={errors.currentEducation}>
        <ChoiceGroup label="Current education level">
          {EDUCATION_LEVELS.map((e) => (
            <Choice key={e.id} selected={data.currentEducation === e.id} onSelect={() => upd('currentEducation', e.id)} title={e.label} sub={e.sub} />
          ))}
        </ChoiceGroup>
      </Field>

      <Field as="label" label="School or institution" optional>
        <TextInput value={data.schoolName} onChange={(v) => upd('schoolName', v)} placeholder="e.g. Lincoln High School, UCLA" />
      </Field>

      {domestic ? (
        <>
          <Field as="label" label="GPA" error={errors.gpa}>
            <TextInput value={data.gpa} onChange={(v) => upd('gpa', v)} placeholder="e.g. 3.8 out of 4.0" type="number" inputMode="decimal" invalid={!!errors.gpa} />
          </Field>
          <div className={s.pair}>
            <Field as="label" label="SAT" optional error={errors.satScore}>
              <TextInput value={data.satScore} onChange={(v) => upd('satScore', v)} placeholder="400 – 1600" type="number" inputMode="numeric" invalid={!!errors.satScore} />
            </Field>
            <Field as="label" label="ACT" optional error={errors.actScore}>
              <TextInput value={data.actScore} onChange={(v) => upd('actScore', v)} placeholder="1 – 36" type="number" inputMode="numeric" invalid={!!errors.actScore} />
            </Field>
          </div>
          <Toggle
            checked={data.firstGenStudent}
            onChange={(v) => upd('firstGenStudent', v)}
            label="I'm a first-generation college student"
            sub="Neither parent has a 4-year degree. This opens up more aid."
          />
        </>
      ) : (
        <>
          <Field label="Curriculum or exam system" optional>
            <ChipGroup label="Curriculum or exam system">
              {CURRICULUM_TYPES.map((c) => (
                <Chip key={c.id} label={c.label} selected={data.curriculumType === c.id} onClick={() => upd('curriculumType', c.id)} />
              ))}
            </ChipGroup>
          </Field>

          {grade && (
            <Reveal key={data.curriculumType}>
              <Field as="label" label={grade.label} optional>
                <TextInput
                  value={String(data[grade.key] ?? '')}
                  onChange={(v) => upd(grade.key, v as never)}
                  placeholder={grade.placeholder}
                  type={grade.numeric ? 'number' : 'text'}
                  inputMode={grade.numeric ? 'decimal' : undefined}
                />
              </Field>
            </Reveal>
          )}

          <Field label="English proficiency" optional>
            <ChipGroup label="English proficiency">
              {ENGLISH_PROFICIENCY_TYPES.map((e) => (
                <Chip key={e.id} label={e.label} selected={data.englishProficiencyType === e.id} onClick={() => upd('englishProficiencyType', e.id)} />
              ))}
            </ChipGroup>
          </Field>

          {needsEnglishScore && (
            <Reveal>
              <Field as="label" label={`${englishType.label} score`} optional>
                <TextInput
                  value={data.ieltsToeflScore}
                  onChange={(v) => upd('ieltsToeflScore', v)}
                  placeholder={ENGLISH_PLACEHOLDER[englishType.id] ?? 'Your score or grade'}
                />
              </Field>
            </Reveal>
          )}

          <Field as="label" label="SAT" optional error={errors.satScore}>
            <TextInput value={data.satScore} onChange={(v) => upd('satScore', v)} placeholder="400 – 1600" type="number" inputMode="numeric" invalid={!!errors.satScore} />
          </Field>
        </>
      )}

      <Field as="label" label="Intended major" error={errors.major}>
        <TextInput value={data.major} onChange={(v) => upd('major', v)} placeholder="e.g. Computer Science, Biochemistry, Business" invalid={!!errors.major} />
      </Field>
    </div>
  );
}

// ── Step 4 ─────────────────────────────────────────────────────────────────

export function StepVision({ data, upd, errors }: StepProps) {
  return (
    <div className={s.fields}>
      <Field label="Career field" error={errors.careerField}>
        <ChoiceGroup label="Career field">
          {CAREER_FIELDS.map((f) => (
            <Choice key={f.id} selected={data.careerField === f.id} onSelect={() => upd('careerField', f.id)} title={f.label} />
          ))}
        </ChoiceGroup>
      </Field>

      <Field as="label" label="Dream job" optional>
        <TextInput value={data.dreamJob} onChange={(v) => upd('dreamJob', v)} placeholder="e.g. Neurosurgeon, AI research scientist" />
      </Field>

      <Field as="label" label="Dream company or sector" optional>
        <TextInput value={data.dreamCompany} onChange={(v) => upd('dreamCompany', v)} placeholder="e.g. Google DeepMind, McKinsey, my own startup" />
      </Field>

      <Field label="When do you plan to start?" error={errors.studyTimeline}>
        <ChoiceGroup label="Start date">
          {STUDY_TIMELINES.map((t) => (
            <Choice key={t.id} selected={data.studyTimeline === t.id} onSelect={() => upd('studyTimeline', t.id)} title={t.label} sub={t.sub} />
          ))}
        </ChoiceGroup>
      </Field>
    </div>
  );
}

// ── Step 5 ─────────────────────────────────────────────────────────────────

const BUDGET_MIN = 5000;
const BUDGET_MAX = 100000;

export function StepBudget({ data, upd }: StepProps) {
  const domestic = data.mode === 'domestic';
  const pct = ((data.budgetPerYear - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
  const display = data.budgetPerYear >= BUDGET_MAX ? '$100K+' : `$${data.budgetPerYear.toLocaleString()}`;

  return (
    <div className={s.fields}>
      <Field as="label" label="Yearly budget, all-in (USD)">
        <span className={s.budget}>
          <span className={s.budgetValue}>
            {display}
            <span className={s.budgetUnit}>/ year</span>
          </span>
          <input
            className={s.range}
            type="range"
            min={BUDGET_MIN}
            max={BUDGET_MAX}
            step={2500}
            value={data.budgetPerYear}
            aria-valuetext={`${display} per year`}
            onChange={(e) => upd('budgetPerYear', Number(e.target.value))}
            style={{ '--pct': `${pct}%` } as React.CSSProperties}
          />
          <span className={s.rangeEnds}>
            <span>$5K</span>
            <span>$100K+</span>
          </span>
        </span>
      </Field>

      <Field label="Who is paying?" optional>
        <ChoiceGroup label="Who is paying">
          {(domestic ? FUNDING_SOURCES_DOMESTIC : FUNDING_SOURCES_INTL).map((f) => (
            <Choice key={f.id} selected={data.fundingSource === f.id} onSelect={() => upd('fundingSource', f.id)} title={f.label} />
          ))}
        </ChoiceGroup>
      </Field>

      <div className={s.toggles}>
        {domestic ? (
          <>
            <Toggle checked={data.fafsaFiled} onChange={(v) => upd('fafsaFiled', v)} label="I've filed, or will file, the FAFSA" sub="Needed for federal aid. Strongly recommended." />
            <Toggle checked={data.inStateTuition} onChange={(v) => upd('inStateTuition', v)} label="Prioritize in-state tuition" sub="Show schools where I qualify for in-state rates." />
            <Toggle checked={data.financialAid} onChange={(v) => upd('financialAid', v)} label="I need financial aid" sub="Favor schools with generous need-based aid." />
          </>
        ) : (
          <>
            <Toggle checked={data.scholarshipNeeded} onChange={(v) => upd('scholarshipNeeded', v)} label="I need international scholarships" sub="Show schools with merit aid for international students." />
            <Toggle checked={data.financialAid} onChange={(v) => upd('financialAid', v)} label="I need need-based aid" sub="Favor schools with strong international aid programs." />
          </>
        )}
      </div>
    </div>
  );
}

// ── Step 6 ─────────────────────────────────────────────────────────────────

export function StepLocation({ data, upd, errors, toggleCountry }: StepProps & { toggleCountry: (name: string) => void }) {
  const domestic = data.mode === 'domestic';
  const countryChips = COUNTRIES.filter((c) => c.code !== 'OTHER' && (!domestic || c.code !== 'US'));

  return (
    <div className={s.fields}>
      {domestic ? (
        <>
          <Field as="label" label="States you're targeting" hint="Separate states with commas." error={errors.preferredUSStatesText}>
            <TextInput value={data.preferredUSStatesText} onChange={(v) => upd('preferredUSStatesText', v)} placeholder="e.g. California, Texas, New York" invalid={!!errors.preferredUSStatesText} />
          </Field>
          <Field as="label" label="City or area" optional>
            <TextInput value={data.preferredLocations} onChange={(v) => upd('preferredLocations', v)} placeholder="e.g. Bay Area, Austin, Chicago" />
          </Field>
          <Field label="Open to other countries?" optional>
            <ChipGroup label="Other countries" multi>
              {countryChips.map((c) => (
                <Chip key={c.code} multi label={c.name} selected={data.preferredCountries.includes(c.name)} onClick={() => toggleCountry(c.name)} />
              ))}
            </ChipGroup>
          </Field>
        </>
      ) : (
        <>
          <Field label="Countries you'd study in" error={errors.preferredCountries}>
            <ChipGroup label="Countries" multi>
              {countryChips.map((c) => (
                <Chip key={c.code} multi label={c.name} selected={data.preferredCountries.includes(c.name)} onClick={() => toggleCountry(c.name)} />
              ))}
            </ChipGroup>
          </Field>
          {data.preferredCountries.includes('United States') && (
            <Reveal>
              <Field as="label" label="US states or cities" optional hint="Separate with commas.">
                <TextInput value={data.preferredUSStatesText} onChange={(v) => upd('preferredUSStatesText', v)} placeholder="e.g. California, New York, Texas" />
              </Field>
            </Reveal>
          )}
          <Field as="label" label="Specific cities or areas" optional>
            <TextInput value={data.preferredLocations} onChange={(v) => upd('preferredLocations', v)} placeholder="e.g. Boston, London, Toronto" />
          </Field>
          <Toggle checked={data.visaNeeded} onChange={(v) => upd('visaNeeded', v)} label="I'll need help with my student visa" sub="Show visa acceptance rates and F-1 / student visa pathways." />
        </>
      )}

      <Field label="Campus setting" error={errors.campusEnvironment}>
        <ChoiceGroup label="Campus setting">
          {CAMPUS_ENVIRONMENTS.map((env) => (
            <Choice key={env.id} selected={data.campusEnvironment === env.id} onSelect={() => upd('campusEnvironment', env.id)} title={env.label} sub={env.sub} />
          ))}
        </ChoiceGroup>
      </Field>

      <Field label="School size" optional>
        <ChoiceGroup label="School size">
          {SCHOOL_SIZES.map((sz) => (
            <Choice key={sz.id} selected={data.schoolSize === sz.id} onSelect={() => upd('schoolSize', sz.id)} title={sz.label} sub={sz.sub} />
          ))}
        </ChoiceGroup>
      </Field>
    </div>
  );
}
