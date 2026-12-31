import {
  BRANCH_ALLOWLIST,
  BRANCH_OPTIONS,
  type BranchCode,
  type CompanyInput,
  type HiringHistoryEntry,
  type PredictionInput,
} from './types';

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: Record<string, string>;
}

const VALID_BRANCHES = new Set<string>(BRANCH_OPTIONS.map((b) => b.value));
const VALID_COMPANY_BRANCHES = new Set<string>(BRANCH_ALLOWLIST);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function toFiniteNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function validatePredictionInput(raw: unknown): ValidationResult<PredictionInput> {
  const errors: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: { form: 'Please submit a valid JSON object of inputs.' } };
  }

  const obj = raw as Record<string, unknown>;

  const tenth = toFiniteNumber(obj.tenth);
  if (tenth === null || tenth < 0 || tenth > 100) {
    errors.tenth = 'Enter a 10th percentage between 0 and 100.';
  }

  const twelfth = toFiniteNumber(obj.twelfth);
  if (twelfth === null || twelfth < 0 || twelfth > 100) {
    errors.twelfth = 'Enter a 12th or Diploma percentage between 0 and 100.';
  }

  const cgpa = toFiniteNumber(obj.cgpa);
  if (cgpa === null || cgpa < 0 || cgpa > 10) {
    errors.cgpa = 'Enter a CGPA between 0 and 10.';
  }

  const backlogs = toFiniteNumber(obj.backlogs);
  if (backlogs === null || !Number.isInteger(backlogs) || backlogs < 0 || backlogs > 20) {
    errors.backlogs = 'Enter a whole number of active backlogs from 0 to 20.';
  }

  const programming = toFiniteNumber(obj.programming);
  if (programming === null || !Number.isInteger(programming) || programming < 1 || programming > 4) {
    errors.programming = 'Select a programming level from 1 to 4.';
  }

  const communication = toFiniteNumber(obj.communication);
  if (communication === null || !Number.isInteger(communication) || communication < 1 || communication > 4) {
    errors.communication = 'Select a communication level from 1 to 4.';
  }

  const aptitude = toFiniteNumber(obj.aptitude);
  if (aptitude === null || !Number.isInteger(aptitude) || aptitude < 1 || aptitude > 4) {
    errors.aptitude = 'Select an aptitude level from 1 to 4.';
  }

  const internship = toFiniteNumber(obj.internship);
  if (internship === null || !Number.isInteger(internship) || internship < 0 || internship > 3) {
    errors.internship = 'Select an internship option from 0 to 3.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      tenth: Math.round(tenth! * 100) / 100,
      twelfth: Math.round(twelfth! * 100) / 100,
      cgpa: Math.round(cgpa! * 100) / 100,
      backlogs: backlogs!,
      programming: programming!,
      communication: communication!,
      aptitude: aptitude!,
      internship: internship!,
    },
  };
}

export function validateProfileInput(raw: {
  name: string;
  college: string;
  branch: string;
  graduationYear: string | number;
}): ValidationResult<{
  name: string;
  college: string;
  branch: BranchCode;
  graduationYear: number;
}> {
  const errors: Record<string, string> = {};
  const name = raw.name.trim();
  const college = raw.college.trim();
  const branch = raw.branch.trim();
  const gradYear = toFiniteNumber(raw.graduationYear);

  if (name.length < 1 || name.length > 100) {
    errors.name = 'Enter your full name (1–100 characters).';
  }
  if (college.length < 1 || college.length > 160) {
    errors.college = 'Enter your college name (1–160 characters).';
  }
  if (!VALID_BRANCHES.has(branch)) {
    errors.branch = 'Select a valid branch.';
  }
  if (gradYear === null || !Number.isInteger(gradYear) || gradYear < 2020 || gradYear > 2035) {
    errors.graduationYear = 'Enter a graduation year between 2020 and 2035.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      name,
      college,
      branch: branch as BranchCode,
      graduationYear: gradYear!,
    },
  };
}

export function validateCompanyInput(raw: Record<string, unknown>): ValidationResult<CompanyInput> {
  const errors: Record<string, string> = {};

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (name.length < 1 || name.length > 120) {
    errors.name = 'Company name is required (1–120 characters).';
  }

  const role = typeof raw.role === 'string' ? raw.role.trim() : '';
  if (role.length < 1 || role.length > 120) {
    errors.role = 'Role is required (1–120 characters).';
  }

  const packageLpa = toFiniteNumber(raw.packageLpa);
  if (packageLpa === null || packageLpa < 0 || packageLpa > 500) {
    errors.packageLpa = 'Package (LPA) must be between 0 and 500.';
  }

  const minTenth = toFiniteNumber(raw.minTenth);
  if (minTenth === null || minTenth < 0 || minTenth > 100) {
    errors.minTenth = 'Min 10th % must be between 0 and 100.';
  }

  const minTwelfth = toFiniteNumber(raw.minTwelfth);
  if (minTwelfth === null || minTwelfth < 0 || minTwelfth > 100) {
    errors.minTwelfth = 'Min 12th % must be between 0 and 100.';
  }

  const minCgpa = toFiniteNumber(raw.minCgpa);
  if (minCgpa === null || minCgpa < 0 || minCgpa > 10) {
    errors.minCgpa = 'Min CGPA must be between 0 and 10.';
  }

  const maxBacklogs = toFiniteNumber(raw.maxBacklogs);
  if (maxBacklogs === null || !Number.isInteger(maxBacklogs) || maxBacklogs < 0 || maxBacklogs > 20) {
    errors.maxBacklogs = 'Max backlogs must be a whole number from 0 to 20.';
  }

  const rawBranches = Array.isArray(raw.allowedBranches)
    ? raw.allowedBranches.map((b) => String(b).trim().toUpperCase()).filter(Boolean)
    : typeof raw.allowedBranches === 'string'
      ? raw.allowedBranches.split(/[;|]/).map((b) => b.trim().toUpperCase()).filter(Boolean)
      : [];
  const allowedBranches = Array.from(new Set(rawBranches));
  if (allowedBranches.length < 1 || allowedBranches.length > 20) {
    errors.allowedBranches = 'Specify at least one allowed branch (or ALL).';
  } else if (allowedBranches.some((b) => !VALID_COMPANY_BRANCHES.has(b))) {
    errors.allowedBranches = `Invalid branch code. Use ALL or one of: ${BRANCH_OPTIONS.map((b) => b.value).join(', ')}.`;
  }

  const minProgramming = toFiniteNumber(raw.minProgramming);
  if (minProgramming === null || !Number.isInteger(minProgramming) || minProgramming < 1 || minProgramming > 4) {
    errors.minProgramming = 'Min programming must be 1–4.';
  }

  const minCommunication = toFiniteNumber(raw.minCommunication);
  if (minCommunication === null || !Number.isInteger(minCommunication) || minCommunication < 1 || minCommunication > 4) {
    errors.minCommunication = 'Min communication must be 1–4.';
  }

  const minAptitude = toFiniteNumber(raw.minAptitude);
  if (minAptitude === null || !Number.isInteger(minAptitude) || minAptitude < 1 || minAptitude > 4) {
    errors.minAptitude = 'Min aptitude must be 1–4.';
  }

  const internshipRequired =
    raw.internshipRequired === true ||
    raw.internshipRequired === 'true' ||
    raw.internshipRequired === 'yes' ||
    raw.internshipRequired === '1';

  let hiringHistory: HiringHistoryEntry[] = [];
  if (Array.isArray(raw.hiringHistory)) {
    for (const item of raw.hiringHistory) {
      if (item && typeof item === 'object') {
        const y = toFiniteNumber((item as Record<string, unknown>).year);
        const h = toFiniteNumber((item as Record<string, unknown>).hired);
        if (y !== null && Number.isInteger(y) && y >= 2000 && y <= 2035 && h !== null && Number.isInteger(h) && h >= 0 && h <= 100000) {
          hiringHistory.push({ year: y, hired: h });
        }
      }
    }
  } else if (typeof raw.hiringHistory === 'string' && raw.hiringHistory.trim()) {
    // format: "2025:18;2026:24"
    const pairs = raw.hiringHistory.split(/[;|,]/).map((s) => s.trim()).filter(Boolean);
    for (const pair of pairs) {
      const [yRaw, hRaw] = pair.split(':');
      const y = toFiniteNumber(yRaw);
      const h = toFiniteNumber(hRaw);
      if (y !== null && Number.isInteger(y) && y >= 2000 && y <= 2035 && h !== null && Number.isInteger(h) && h >= 0 && h <= 100000) {
        hiringHistory.push({ year: y, hired: h });
      }
    }
  }
  if (hiringHistory.length < 1 || hiringHistory.length > 15) {
    errors.hiringHistory = 'Add at least one hiring history record (e.g. 2025:18;2026:24).';
  }

  const source = typeof raw.source === 'string' ? raw.source.trim() : '';
  if (source.length < 1 || source.length > 200) {
    errors.source = 'Source is required (1–200 characters).';
  }

  const lastVerifiedDate = typeof raw.lastVerifiedDate === 'string' ? raw.lastVerifiedDate.trim() : '';
  if (!DATE_REGEX.test(lastVerifiedDate)) {
    errors.lastVerifiedDate = 'Use YYYY-MM-DD format for last verified date.';
  } else {
    const parsed = new Date(`${lastVerifiedDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== lastVerifiedDate) {
      errors.lastVerifiedDate = 'Enter a valid calendar date (YYYY-MM-DD).';
    }
  }

  const isSample =
    raw.isSample === true ||
    raw.isSample === 'true' ||
    raw.isSample === 'yes' ||
    raw.isSample === '1';

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      name,
      role,
      packageLpa: Math.round(packageLpa! * 100) / 100,
      minTenth: Math.round(minTenth! * 100) / 100,
      minTwelfth: Math.round(minTwelfth! * 100) / 100,
      minCgpa: Math.round(minCgpa! * 100) / 100,
      maxBacklogs: maxBacklogs!,
      allowedBranches,
      minProgramming: minProgramming!,
      minCommunication: minCommunication!,
      minAptitude: minAptitude!,
      internshipRequired,
      hiringHistory,
      source,
      lastVerifiedDate,
      isSample,
    },
  };
}

export interface CsvPreviewRow {
  rowNumber: number;
  raw: Record<string, string>;
  company?: CompanyInput;
  errors: string[];
}

export function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export const CSV_EXPECTED_HEADERS = [
  'name',
  'role',
  'packageLpa',
  'minTenth',
  'minTwelfth',
  'minCgpa',
  'maxBacklogs',
  'allowedBranches',
  'minProgramming',
  'minCommunication',
  'minAptitude',
  'internshipRequired',
  'hiringHistory',
  'source',
  'lastVerifiedDate',
  'isSample',
] as const;

export function parseCompaniesCsv(csvText: string): {
  headerErrors: string[];
  rows: CsvPreviewRow[];
} {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return {
      headerErrors: ['CSV must include a header row and at least one company row.'],
      rows: [],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const headerErrors: string[] = [];
  const required = CSV_EXPECTED_HEADERS.filter((h) => h !== 'isSample');
  for (const req of required) {
    if (!headers.includes(req)) {
      headerErrors.push(`Missing column: ${req}`);
    }
  }

  const rows: CsvPreviewRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i]);
    const raw: Record<string, string> = {};
    headers.forEach((h, idx) => {
      raw[h] = values[idx] ?? '';
    });

    const validation = validateCompanyInput({
      name: raw.name,
      role: raw.role,
      packageLpa: raw.packageLpa,
      minTenth: raw.minTenth,
      minTwelfth: raw.minTwelfth,
      minCgpa: raw.minCgpa,
      maxBacklogs: raw.maxBacklogs,
      allowedBranches: raw.allowedBranches,
      minProgramming: raw.minProgramming,
      minCommunication: raw.minCommunication,
      minAptitude: raw.minAptitude,
      internshipRequired: raw.internshipRequired,
      hiringHistory: raw.hiringHistory,
      source: raw.source,
      lastVerifiedDate: raw.lastVerifiedDate,
      isSample: raw.isSample ?? 'false',
    });

    rows.push({
      rowNumber: i + 1,
      raw,
      company: validation.ok ? validation.data : undefined,
      errors: Object.values(validation.errors),
    });
  }

  return { headerErrors, rows };
}

export function slugifyCompanyId(name: string, role: string): string {
  const base = `${name}-${role}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
  return base || `company-${Date.now()}`;
}
