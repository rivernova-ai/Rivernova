// Onboarding options and the shape of the answers the wizard collects.
// Values (ids, names) are persisted to Supabase — change labels freely, never ids.

export type Mode = 'domestic' | 'international';

export interface OnboardingData {
  firstName: string;
  citizenshipCountry: string;
  residenceCountry: string;
  residenceState: string;
  residenceCity: string;
  currentEducation: string;
  schoolName: string;
  curriculumType: string;
  gpa: string;
  gpaScale: string;
  igcseGrades: string;
  aLevelGrades: string;
  ibScore: string;
  indianBoardPercent: string;
  nationalExamDetails: string;
  satScore: string;
  actScore: string;
  ieltsToeflScore: string;
  englishProficiencyType: string;
  firstGenStudent: boolean;
  major: string;
  dreamJob: string;
  dreamCompany: string;
  careerField: string;
  studyTimeline: string;
  budgetPerYear: number;
  fundingSource: string;
  scholarshipNeeded: boolean;
  financialAid: boolean;
  fafsaFiled: boolean;
  inStateTuition: boolean;
  preferredCountries: string[];
  preferredUSStates: string[];
  preferredUSStatesText: string;
  preferredLocations: string;
  campusEnvironment: string;
  visaNeeded: boolean;
  mode: Mode;
  schoolSize: string;
}

export const INITIAL_DATA: OnboardingData = {
  firstName: '',
  citizenshipCountry: '',
  residenceCountry: '',
  residenceState: '',
  residenceCity: '',
  currentEducation: '',
  schoolName: '',
  curriculumType: '',
  gpa: '',
  gpaScale: '4.0',
  igcseGrades: '',
  aLevelGrades: '',
  ibScore: '',
  indianBoardPercent: '',
  nationalExamDetails: '',
  satScore: '',
  actScore: '',
  ieltsToeflScore: '',
  englishProficiencyType: '',
  firstGenStudent: false,
  major: '',
  dreamJob: '',
  dreamCompany: '',
  careerField: '',
  studyTimeline: '',
  budgetPerYear: 30000,
  fundingSource: '',
  scholarshipNeeded: false,
  financialAid: false,
  fafsaFiled: false,
  inStateTuition: false,
  preferredCountries: [],
  preferredUSStates: [],
  preferredUSStatesText: '',
  preferredLocations: '',
  campusEnvironment: '',
  visaNeeded: false,
  mode: 'international',
  schoolSize: 'any',
};

export const STEPS = ['Profile', 'You', 'Academic', 'Vision', 'Budget', 'Location'] as const;

export const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'SE', name: 'Sweden' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'SG', name: 'Singapore' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'CN', name: 'China' },
  { code: 'IN', name: 'India' },
  { code: 'MM', name: 'Myanmar' },
  { code: 'TH', name: 'Thailand' },
  { code: 'PH', name: 'Philippines' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'LK', name: 'Sri Lanka' },
  { code: 'NP', name: 'Nepal' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'KE', name: 'Kenya' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'AE', name: 'UAE' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'TR', name: 'Turkey' },
  { code: 'EG', name: 'Egypt' },
  { code: 'OTHER', name: 'Other' },
];

export const STATES: Record<string, string[]> = {
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming',
  ],
  Canada: [
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick',
    'Newfoundland and Labrador', 'Nova Scotia', 'Ontario',
    'Prince Edward Island', 'Quebec', 'Saskatchewan',
  ],
  Australia: [
    'New South Wales', 'Victoria', 'Queensland', 'Western Australia',
    'South Australia', 'Tasmania', 'Australian Capital Territory', 'Northern Territory',
  ],
};

export const MODES: { value: Mode; label: string; desc: string; covers: string }[] = [
  {
    value: 'international',
    label: 'International student',
    desc: 'Applying from another country to study in the US, UK, Canada, Australia, Germany, or beyond.',
    covers: 'Visa pathways · IELTS / TOEFL cutoffs · International scholarships · Cross-border ROI',
  },
  {
    value: 'domestic',
    label: 'US domestic student',
    desc: 'US citizen or permanent resident applying to American colleges and universities.',
    covers: 'In-state tuition · FAFSA and need-based aid · SAT / ACT matching · State scholarships',
  },
];

export const EDUCATION_LEVELS = [
  { id: 'hs-9', label: 'Grade 9', sub: 'High school freshman' },
  { id: 'hs-10', label: 'Grade 10', sub: 'High school sophomore' },
  { id: 'hs-11', label: 'Grade 11', sub: 'High school junior' },
  { id: 'hs-12', label: 'Grade 12', sub: 'High school senior' },
  { id: 'gap', label: 'Gap year', sub: 'Between schools' },
  { id: 'bachelors', label: "Bachelor's student", sub: 'Currently enrolled' },
  { id: 'bachelors-grad', label: "Bachelor's graduate", sub: 'Degree completed' },
  { id: 'masters', label: "Master's / graduate", sub: 'Enrolled or completed' },
  { id: 'professional', label: 'Working professional', sub: 'Career advancement' },
];

export const CAREER_FIELDS = [
  { id: 'tech', label: 'Technology' },
  { id: 'medicine', label: 'Medicine & health' },
  { id: 'business', label: 'Business & finance' },
  { id: 'law', label: 'Law' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'science', label: 'Science & research' },
  { id: 'arts', label: 'Arts & design' },
  { id: 'education', label: 'Education' },
  { id: 'policy', label: 'Government & policy' },
  { id: 'entrepreneurship', label: 'Entrepreneurship' },
  { id: 'media', label: 'Media & entertainment' },
  { id: 'social', label: 'Social impact / NGO' },
];

export const CAMPUS_ENVIRONMENTS = [
  { id: 'urban', label: 'Major city', sub: 'NYC, LA, London, Toronto' },
  { id: 'college-town', label: 'College town', sub: 'The campus is the town' },
  { id: 'suburban', label: 'Suburban', sub: 'Quiet, safe, focused' },
  { id: 'anywhere', label: 'No preference', sub: 'Location is flexible' },
];

export const SCHOOL_SIZES = [
  { id: 'small', label: 'Small', sub: 'Under 5,000 students' },
  { id: 'medium', label: 'Medium', sub: '5,000 – 20,000' },
  { id: 'large', label: 'Large', sub: '20,000+' },
  { id: 'any', label: 'Any size', sub: "Doesn't matter" },
];

export const FUNDING_SOURCES_INTL = [
  { id: 'parents', label: 'Parents / family' },
  { id: 'self', label: 'Self-funded' },
  { id: 'home-scholarship', label: 'Home government scholarship' },
  { id: 'full-aid', label: 'Full merit scholarship' },
];

export const FUNDING_SOURCES_DOMESTIC = [
  { id: 'parents', label: 'Parents / family' },
  { id: 'self', label: 'Self-funded' },
  { id: 'partial-aid', label: 'Partial aid needed' },
  { id: 'full-aid', label: 'Full scholarship required' },
];

export const STUDY_TIMELINES = [
  { id: 'this-fall', label: 'This fall', sub: 'Next intake' },
  { id: 'next-year', label: 'Next year', sub: 'About 12 months away' },
  { id: '2-years', label: 'In 2 years', sub: 'Planning ahead' },
  { id: 'exploring', label: 'Just exploring', sub: 'No fixed timeline' },
];

export const CURRICULUM_TYPES = [
  { id: 'us-gpa', label: 'US GPA' },
  { id: 'igcse', label: 'Cambridge IGCSE' },
  { id: 'alevel', label: 'Cambridge A-Level' },
  { id: 'ib', label: 'IB Diploma' },
  { id: 'indian-board', label: 'Indian Board (CBSE/ISC)' },
  { id: 'other', label: 'Other national curriculum' },
];

export const ENGLISH_PROFICIENCY_TYPES = [
  { id: 'ielts', label: 'IELTS' },
  { id: 'toefl', label: 'TOEFL' },
  { id: 'det', label: 'Duolingo (DET)' },
  { id: 'cambridge-english', label: 'Cambridge English' },
  { id: 'native', label: 'Native speaker' },
  { id: 'not-yet', label: 'Not taken yet' },
];
