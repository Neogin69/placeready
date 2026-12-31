import type {
  CompanyMatchResult,
  FeatureKey,
  FactorContribution,
  PredictionResponse,
  SuggestionItem,
  WhatIfGain,
} from './types';

function planForFactor(key: Exclude<FeatureKey, 'tenth' | 'twelfth'>, band: PredictionResponse['band']): {
  title: string;
  detail: string;
  steps: string[];
} {
  switch (key) {
    case 'programming':
      return {
        title: band === 'strong' ? 'Push into deeper DSA and system design' : 'Build consistent coding depth',
        detail:
          band === 'strong'
            ? 'Move from standard patterns to timed medium-hard problems and clean low-level design.'
            : 'Focus on core data structures, daily timed problem solving, and one polished project.',
        steps:
          band === 'strong'
            ? [
                'Days 1–30: Complete graphs, DP, and greedy patterns under a 40-minute timer.',
                'Days 31–60: Run two mock coding interviews each week with peer feedback.',
                'Days 61–90: Write clean architecture notes for your flagship project.',
              ]
            : [
                'Days 1–30: Master arrays, strings, hashing, and recursion with 2 problems daily.',
                'Days 31–60: Solve linked lists, stacks, queues, trees, and SQL basics.',
                'Days 61–90: Build and deploy one working project with a clear README and tests.',
              ],
      };
    case 'backlogs':
      return {
        title: 'Clear active backlogs first',
        detail: 'Many campus drives filter out active backlogs automatically before evaluating skills.',
        steps: [
          'Days 1–30: Map each backlog syllabus to past exam papers and high-weight topics.',
          'Days 31–60: Finish daily revision blocks and clear doubts with faculty early.',
          'Days 61–90: Take timed mock exams to lock in passing margins.',
        ],
      };
    case 'internship':
      return {
        title: 'Add real-world internship experience',
        detail: 'A short hands-on internship or substantial open-source contribution stands out immediately.',
        steps: [
          'Days 1–30: Apply to 15–20 startup internships and short research projects with a sharp resume.',
          'Days 31–60: Contribute bug fixes or documentation to an active open-source repository.',
          'Days 61–90: Document measurable outcomes (bugs fixed, features shipped, users reached).',
        ],
      };
    case 'communication':
      return {
        title: 'Sharpen interview communication',
        detail: 'Clear, structured answers turn good technical knowledge into offers.',
        steps: [
          'Days 1–30: Record 2-minute explanations of your projects and review filler words.',
          'Days 31–60: Practice STAR-format answers for teamwork, failure, and ownership prompts.',
          'Days 61–90: Run weekly mock HR and technical explanation rounds aloud.',
        ],
      };
    case 'aptitude':
      return {
        title: 'Raise timed aptitude accuracy',
        detail: 'Online screening tests eliminate qualified candidates when speed drops under pressure.',
        steps: [
          'Days 1–30: Refresh percentages, ratios, probability, and number systems.',
          'Days 31–60: Practice 25-minute timed logical reasoning and data interpretation drills.',
          'Days 61–90: Take full-length placement mock tests and log repeated mistakes.',
        ],
      };
    case 'cgpa':
      return {
        title: 'Lift your CGPA next semester',
        detail: 'Even a 0.5-point increase unlocks additional campus shortlists.',
        steps: [
          'Days 1–30: Prioritise high-credit core subjects and internal assessment scores.',
          'Days 31–60: Submit lab assignments early and revise notes weekly.',
          'Days 61–90: Work through previous semester papers under exam conditions.',
        ],
      };
  }
}

export function generateSuggestions(
  prediction: PredictionResponse,
  matchResult: CompanyMatchResult,
): SuggestionItem[] {
  const { band, whatIfs, factors } = prediction;
  const suggestions: SuggestionItem[] = [];

  // Special case: High/solid probability, yet blocked by non-changeable 10th/12th cutoffs
  const staticCutoffBlocked =
    prediction.probability >= 55 &&
    (matchResult.blockedOnlyByStaticMarks ||
      (matchResult.eligible.length === 0 &&
        matchResult.topBlockers.some((b) => b.label === '10th marks' || b.label === '12th / Diploma marks')));

  if (staticCutoffBlocked) {
    const altNames = matchResult.noCutoffAlternatives
      .slice(0, 3)
      .map((c) => c.name)
      .join(', ');
    suggestions.push({
      id: 'static-cutoff-pivot',
      title: 'Target skills-first companies and off-campus drives',
      detail: 'Your 10th and 12th marks cannot be changed, so skip cutoff-heavy filters and focus where skills lead.',
      tag: 'No-cutoff route',
      steps: [
        altNames
          ? `Prioritise records without school-mark cutoffs: ${altNames}.`
          : 'Filter for companies that do not enforce 10th or 12th mark cutoffs.',
        'Apply off-campus via startup boards, referrals, hackathons, and open-source programs.',
        'Lead your resume with deployed projects, coding profiles, and internship outcomes.',
      ],
    });
  }

  // Order changeable factors strictly by positive what-if gain descending
  const rankedWhatIfs: WhatIfGain[] = [...whatIfs].sort((a, b) => b.gain - a.gain);

  if (band === 'strong') {
    for (const w of rankedWhatIfs) {
      if (suggestions.length >= 3) break;
      const plan = planForFactor(w.key, 'strong');
      suggestions.push({
        id: `whatif-${w.key}`,
        title: `${plan.title} (${w.fromLabel} → ${w.toLabel})`,
        detail: `Estimated +${w.gain}% gain. ${plan.detail}`,
        tag: `+${w.gain}% gain`,
        gain: w.gain,
        steps: plan.steps,
      });
    }

    const stretchBank: SuggestionItem[] = [
      {
        id: 'stretch-target',
        title: 'Aim for higher-package product roles',
        detail: 'Your fundamentals are strong; focus on deeper DSA, system design, and mock panels.',
        tag: 'Stretch goal',
        steps: [
          'Target 12+ LPA roles alongside safe campus options.',
          'Practice explaining time/space trade-offs clearly on whiteboard problems.',
          'Prepare one deep architectural story per project on your resume.',
        ],
      },
      {
        id: 'stretch-mock',
        title: 'Run realistic mock interviews weekly',
        detail: 'Close the gap between solving silently and performing calmly in live rounds.',
        tag: 'Stretch goal',
        steps: [
          'Schedule two 45-minute mock technical rounds with peers or seniors.',
          'Ask interviewers to score communication, edge cases, and debugging pace.',
          'Tighten resume bullet points to quantified outcomes before interviews begin.',
        ],
      },
    ];

    for (const item of stretchBank) {
      if (suggestions.length >= 3) break;
      suggestions.push(item);
    }
  } else if (band === 'moderate') {
    // 40–69%: focus on the two weakest changeable factors with a 30/60/90-day plan
    for (const w of rankedWhatIfs) {
      if (suggestions.length >= 2 && !staticCutoffBlocked) break;
      if (suggestions.length >= 3) break;
      const plan = planForFactor(w.key, 'moderate');
      suggestions.push({
        id: `whatif-${w.key}`,
        title: `${plan.title} (${w.fromLabel} → ${w.toLabel})`,
        detail: `Estimated +${w.gain}% gain with a focused 30/60/90-day plan.`,
        tag: `+${w.gain}% gain`,
        gain: w.gain,
        steps: plan.steps,
      });
    }

    if (suggestions.length < 3) {
      const weakest = findWeakestChangeable(factors, rankedWhatIfs);
      for (const f of weakest) {
        if (suggestions.length >= 3) break;
        if (suggestions.some((s) => s.id === `whatif-${f.key}`)) continue;
        const plan = planForFactor(f.key as Exclude<FeatureKey, 'tenth' | 'twelfth'>, 'moderate');
        suggestions.push({
          id: `factor-${f.key}`,
          title: plan.title,
          detail: plan.detail,
          tag: '30/60/90 plan',
          steps: plan.steps,
        });
      }
    }
  } else {
    // Below 40%: honest and encouraging, never "no chance". 90-day plan + off-campus routes.
    for (const w of rankedWhatIfs) {
      if (suggestions.length >= 2) break;
      const plan = planForFactor(w.key, 'building');
      suggestions.push({
        id: `whatif-${w.key}`,
        title: `${plan.title} (${w.fromLabel} → ${w.toLabel})`,
        detail: `Strong progress is realistic over 90 days — estimated +${w.gain}% lift.`,
        tag: `+${w.gain}% gain`,
        gain: w.gain,
        steps: plan.steps,
      });
    }

    if (suggestions.length < 3) {
      suggestions.push({
        id: 'off-campus-routes',
        title: 'Build parallel off-campus routes over 90 days',
        detail: 'Campus placement is only one door; internships, open source, and portals open many more.',
        tag: 'Off-campus plan',
        steps: [
          'Days 1–30: Earn one hands-on certification (cloud, SQL, or frontend) with a real mini-project.',
          'Days 31–60: Contribute to open source and apply for paid/short-term internships weekly.',
          'Days 61–90: Apply steadily on job portals and message alumni for targeted referrals.',
        ],
      });
    }

    if (suggestions.length < 3) {
      const weakest = findWeakestChangeable(factors, rankedWhatIfs);
      for (const f of weakest) {
        if (suggestions.length >= 3) break;
        if (suggestions.some((s) => s.id === `whatif-${f.key}`)) continue;
        const plan = planForFactor(f.key as Exclude<FeatureKey, 'tenth' | 'twelfth'>, 'building');
        suggestions.push({
          id: `factor-${f.key}`,
          title: plan.title,
          detail: plan.detail,
          tag: '90-day focus',
          steps: plan.steps,
        });
      }
    }
  }

  // Final sort: keep highest what-if gain items first while preserving static-cutoff priority when applicable
  const sorted = [...suggestions].sort((a, b) => {
    if (a.id === 'static-cutoff-pivot') return -1;
    if (b.id === 'static-cutoff-pivot') return 1;
    return (b.gain ?? 0) - (a.gain ?? 0);
  });

  return sorted.slice(0, 3);
}

function findWeakestChangeable(
  factors: FactorContribution[],
  alreadyUsed: WhatIfGain[],
): FactorContribution[] {
  const used = new Set(alreadyUsed.map((w) => w.key));
  return factors
    .filter((f) => f.changeable && !used.has(f.key as Exclude<FeatureKey, 'tenth' | 'twelfth'>))
    .sort((a, b) => a.contribution - b.contribution);
}
