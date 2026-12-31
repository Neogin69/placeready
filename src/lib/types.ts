export type BranchCode =
  | 'CSE'
  | 'IT'
  | 'ECE'
  | 'EEE'
  | 'MECH'
  | 'CIVIL'
  | 'CHEM'
  | 'AI_DS'
  | 'OTHER';

export const BRANCH_OPTIONS: Array<{ value: BranchCode; label: string }> = [
  { value: 'CSE', label: 'Computer Science (CSE)' },
  { value: 'IT', label: 'Information Technology (IT)' },
  { value: 'AI_DS', label: 'AI & Data Science' },
  { value: 'ECE', label: 'Electronics & Comm. (ECE)' },
  { value: 'EEE', label: 'Electrical & Electronics (EEE)' },
  { value: 'MECH', label: 'Mechanical (MECH)' },
  { value: 'CIVIL', label: 'Civil (CIVIL)' },
  { value: 'CHEM', label: 'Chemical (CHEM)' },
  { value: 'OTHER', label: 'Other engineering branch' },
];

export const BRANCH_ALLOWLIST = ['ALL', ...BRANCH_OPTIONS.map((b) => b.value)] as const;

export interface SkillOption {
  value: number;
  label: string;
  description: string;
}

export const PROGRAMMING_OPTIONS: SkillOption[] = [
  {
    value: 1,
    label: 'Beginner',
    description: 'Comfortable with basic syntax, loops, and simple functions.',
  },
  {
    value: 2,
    label: 'Intermediate',
    description: 'Solves easy-to-medium DSA problems and builds small web or CLI apps.',
  },
  {
    value: 3,
    label: 'Advanced',
    description: 'Strong in DSA, core CS fundamentals, and ships full-stack projects.',
  },
  {
    value: 4,
    label: 'Expert',
    description: 'Solves hard problems consistently, designs systems, and mentors peers.',
  },
];

export const COMMUNICATION_OPTIONS: SkillOption[] = [
  {
    value: 1,
    label: 'Basic',
    description: 'Understands questions well but struggles to structure spoken answers.',
  },
  {
    value: 2,
    label: 'Average',
    description: 'Explains familiar topics clearly in calm one-on-one settings.',
  },
  {
    value: 3,
    label: 'Good',
    description: 'Presents ideas, projects, and trade-offs confidently in interviews.',
  },
  {
    value: 4,
    label: 'Excellent',
    description: 'Persuasive, concise, and composed in group discussions and panels.',
  },
];

export const APTITUDE_OPTIONS: SkillOption[] = [
  {
    value: 1,
    label: 'Weak',
    description: 'Often runs out of time on basic quantitative or logical puzzles.',
  },
  {
    value: 2,
    label: 'Average',
    description: 'Clears standard practice sets with extra time to review.',
  },
  {
    value: 3,
    label: 'Good',
    description: 'Solves timed quant, logical, and data interpretation tests reliably.',
  },
  {
    value: 4,
    label: 'Excellent',
    description: 'High speed and accuracy even on tricky multi-step test problems.',
  },
];

export const INTERNSHIP_OPTIONS: SkillOption[] = [
  {
    value: 0,
    label: 'None',
    description: 'No formal industry or research internship yet.',
  },
  {
    value: 1,
    label: '1 (under 3 months)',
    description: 'Short summer internship, virtual program, or sprint project.',
  },
  {
    value: 2,
    label: '1 (3+ months)',
    description: 'Semester-long or substantial hands-on industry internship.',
  },
  {
    value: 3,
    label: '2 or more',
    description: 'Multiple internships demonstrating repeatable workplace impact.',
  },
];

export type FeatureKey =
  | 'tenth'
  | 'twelfth'
  | 'cgpa'
  | 'backlogs'
  | 'programming'
  | 'communication'
  | 'aptitude'
  | 'internship';

export interface PredictionInput {
  tenth: number;
  twelfth: number;
  cgpa: number;
  backlogs: number;
  programming: number;
  communication: number;
  aptitude: number;
  internship: number;
}

export interface FactorContribution {
  key: FeatureKey;
  label: string;
  valueLabel: string;
  contribution: number; // log-odds contribution relative to average student
  impactPoints: number; // approximate signed percentage-point contribution
  direction: 'helping' | 'hurting' | 'neutral';
  changeable: boolean;
}

export interface WhatIfGain {
  key: Exclude<FeatureKey, 'tenth' | 'twelfth'>;
  label: string;
  fromLabel: string;
  toLabel: string;
  newProbability: number;
  gain: number; // strictly positive integer/rounded percentage-point gain
}

export interface PredictionResponse {
  probability: number; // strictly 5–95
  rawProbability: number; // pre-clamp rounded value for debugging? never display 0 or 100
  band: 'strong' | 'moderate' | 'building';
  isDemo: boolean;
  factors: FactorContribution[];
  whatIfs: WhatIfGain[];
  modelMetrics: {
    accuracy: number;
    precision: number;
    recall: number;
    sampleSize: number;
  };
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  college: string;
  branch: BranchCode;
  graduationYear: number;
  savedInputs?: PredictionInput;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PredictionRecord {
  id: string;
  userId: string;
  inputs: PredictionInput;
  probability: number;
  isDemo: boolean;
  eligibleCount: number;
  almostThereCount: number;
  topFactor?: string;
  createdAtMs: number;
}

export interface HiringHistoryEntry {
  year: number;
  hired: number;
}

export interface Company {
  id: string;
  name: string;
  role: string;
  packageLpa: number;
  minTenth: number;
  minTwelfth: number;
  minCgpa: number;
  maxBacklogs: number;
  allowedBranches: string[];
  minProgramming: number;
  minCommunication: number;
  minAptitude: number;
  internshipRequired: boolean;
  hiringHistory: HiringHistoryEntry[];
  source: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CompanyInput = Omit<Company, 'id' | 'createdAt' | 'updatedAt'>;

export interface MissingCriterion {
  key: 'tenth' | 'twelfth' | 'cgpa' | 'backlogs' | 'branch' | 'programming' | 'communication' | 'aptitude' | 'internship';
  label: string;
  message: string;
  changeable: boolean;
}

export interface MatchedCompany {
  company: Company;
  status: 'eligible' | 'almost_there' | 'blocked';
  recentHires: number;
  lastHireYear: number;
  missingCriteria: MissingCriterion[];
}

export interface CompanyMatchResult {
  eligible: MatchedCompany[];
  almostThere: MatchedCompany[];
  blocked: MatchedCompany[];
  activeCompanyCount: number;
  skippedInactiveCount: number;
  blockedOnlyByStaticMarks: boolean;
  topBlockers: Array<{ label: string; count: number; changeable: boolean }>;
  noCutoffAlternatives: Company[];
}

export interface SuggestionItem {
  id: string;
  title: string;
  detail: string;
  tag: string;
  gain?: number;
  steps: string[];
}

export const DEFAULT_PREDICTION_INPUT: PredictionInput = {
  tenth: 80,
  twelfth: 78,
  cgpa: 7.5,
  backlogs: 0,
  programming: 2,
  communication: 2,
  aptitude: 2,
  internship: 1,
};

export function getSkillLabel(
  key: 'programming' | 'communication' | 'aptitude' | 'internship',
  value: number,
): string {
  const list =
    key === 'programming'
      ? PROGRAMMING_OPTIONS
      : key === 'communication'
        ? COMMUNICATION_OPTIONS
        : key === 'aptitude'
          ? APTITUDE_OPTIONS
          : INTERNSHIP_OPTIONS;
  return list.find((o) => o.value === value)?.label ?? String(value);
}

export function getBandFromProbability(probability: number): 'strong' | 'moderate' | 'building' {
  if (probability >= 70) return 'strong';
  if (probability >= 40) return 'moderate';
  return 'building';
}
