import {
  getSkillLabel,
  type BranchCode,
  type Company,
  type CompanyMatchResult,
  type MatchedCompany,
  type MissingCriterion,
  type PredictionInput,
} from './types';

/**
 * Matches a student's profile strictly against Firestore company records.
 * Only companies that hired within the last 2 years (year >= currentYear - 1, hired > 0) are included.
 */
export function matchCompanies(
  companies: Company[],
  input: PredictionInput,
  branch: BranchCode | 'ALL' = 'CSE',
  currentYear: number = new Date().getFullYear(),
): CompanyMatchResult {
  const minRecentYear = currentYear - 1; // last 2 calendar years inclusive
  const eligible: MatchedCompany[] = [];
  const almostThere: MatchedCompany[] = [];
  const blocked: MatchedCompany[] = [];
  const noCutoffAlternatives: Company[] = [];
  const blockerCounts = new Map<string, { label: string; count: number; changeable: boolean }>();

  let skippedInactiveCount = 0;

  for (const company of companies) {
    const recentEntries = (company.hiringHistory ?? []).filter(
      (h) => h.year >= minRecentYear && h.hired > 0,
    );
    if (recentEntries.length === 0) {
      skippedInactiveCount++;
      continue;
    }

    const recentHires = recentEntries.reduce((sum, h) => sum + h.hired, 0);
    const lastHireYear = Math.max(...recentEntries.map((h) => h.year));

    const missing: MissingCriterion[] = [];

    // Static / unchangeable criteria
    const branchAllowed =
      branch === 'ALL' ||
      company.allowedBranches.includes('ALL') ||
      company.allowedBranches.includes(branch);
    if (!branchAllowed) {
      missing.push({
        key: 'branch',
        label: 'Branch',
        message: `Open to ${company.allowedBranches.join(', ')} only`,
        changeable: false,
      });
    }

    if (company.minTenth > 0 && input.tenth < company.minTenth) {
      missing.push({
        key: 'tenth',
        label: '10th marks',
        message: `Needs ${company.minTenth}% in 10th (you have ${input.tenth}%)`,
        changeable: false,
      });
    }

    if (company.minTwelfth > 0 && input.twelfth < company.minTwelfth) {
      missing.push({
        key: 'twelfth',
        label: '12th / Diploma marks',
        message: `Needs ${company.minTwelfth}% in 12th/Diploma (you have ${input.twelfth}%)`,
        changeable: false,
      });
    }

    // Changeable criteria
    if (input.cgpa < company.minCgpa) {
      const gap = (company.minCgpa - input.cgpa).toFixed(2);
      missing.push({
        key: 'cgpa',
        label: 'CGPA',
        message: `Raise CGPA by ${gap} to reach ${company.minCgpa}`,
        changeable: true,
      });
    }

    if (input.backlogs > company.maxBacklogs) {
      const toClear = input.backlogs - company.maxBacklogs;
      missing.push({
        key: 'backlogs',
        label: 'Active backlogs',
        message: `Clear ${toClear} backlog${toClear === 1 ? '' : 's'} (max ${company.maxBacklogs} allowed)`,
        changeable: true,
      });
    }

    if (input.programming < company.minProgramming) {
      missing.push({
        key: 'programming',
        label: 'Programming',
        message: `Reach ${getSkillLabel('programming', company.minProgramming)} programming (currently ${getSkillLabel('programming', input.programming)})`,
        changeable: true,
      });
    }

    if (input.communication < company.minCommunication) {
      missing.push({
        key: 'communication',
        label: 'Communication',
        message: `Reach ${getSkillLabel('communication', company.minCommunication)} communication (currently ${getSkillLabel('communication', input.communication)})`,
        changeable: true,
      });
    }

    if (input.aptitude < company.minAptitude) {
      missing.push({
        key: 'aptitude',
        label: 'Aptitude',
        message: `Reach ${getSkillLabel('aptitude', company.minAptitude)} aptitude (currently ${getSkillLabel('aptitude', input.aptitude)})`,
        changeable: true,
      });
    }

    if (company.internshipRequired && input.internship < 1) {
      missing.push({
        key: 'internship',
        label: 'Internship',
        message: 'Complete at least one internship',
        changeable: true,
      });
    }

    if (company.minTenth === 0 && company.minTwelfth === 0 && branchAllowed) {
      noCutoffAlternatives.push(company);
    }

    const record: MatchedCompany = {
      company,
      status: 'blocked',
      recentHires,
      lastHireYear,
      missingCriteria: missing,
    };

    if (missing.length === 0) {
      record.status = 'eligible';
      eligible.push(record);
    } else {
      for (const m of missing) {
        const prev = blockerCounts.get(m.key);
        if (prev) {
          prev.count++;
        } else {
          blockerCounts.set(m.key, { label: m.label, count: 1, changeable: m.changeable });
        }
      }

      const allChangeable = missing.every((m) => m.changeable);
      if (allChangeable && missing.length <= 2) {
        record.status = 'almost_there';
        almostThere.push(record);
      } else {
        record.status = 'blocked';
        blocked.push(record);
      }
    }
  }

  eligible.sort((a, b) => b.company.packageLpa - a.company.packageLpa);
  almostThere.sort(
    (a, b) =>
      a.missingCriteria.length - b.missingCriteria.length ||
      b.company.packageLpa - a.company.packageLpa,
  );
  blocked.sort((a, b) => a.missingCriteria.length - b.missingCriteria.length);
  noCutoffAlternatives.sort((a, b) => b.packageLpa - a.packageLpa);

  const topBlockers = Array.from(blockerCounts.values()).sort((a, b) => b.count - a.count);

  // Detect students who are blocked ONLY by static 10th/12th marks (or whose school marks block eligible-level roles)
  const activeCount = eligible.length + almostThere.length + blocked.length;
  const blockedOnlyByStaticMarks =
    activeCount > 0 &&
    blocked.some((b) => {
      const hasStatic = b.missingCriteria.some((m) => m.key === 'tenth' || m.key === 'twelfth');
      const onlyStatic = b.missingCriteria.every((m) => m.key === 'tenth' || m.key === 'twelfth');
      return hasStatic && onlyStatic;
    });

  return {
    eligible,
    almostThere,
    blocked,
    activeCompanyCount: activeCount,
    skippedInactiveCount,
    blockedOnlyByStaticMarks,
    topBlockers,
    noCutoffAlternatives,
  };
}
