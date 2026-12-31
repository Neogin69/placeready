import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';
import type {
  CompanyMatchResult,
  MatchedCompany,
  PredictionInput,
  PredictionResponse,
  SuggestionItem,
} from '../lib/types';
import { CardSkeleton } from './Skeletons';

interface ResultViewProps {
  prediction: PredictionResponse;
  input: PredictionInput | null;
  matchResult: CompanyMatchResult | null;
  companiesLoading: boolean;
  companiesError: string;
  suggestions: SuggestionItem[];
  onRecalculate: () => void;
  onRetryCompanies: () => void;
}

const BAND_META = {
  strong: {
    ring: 'stroke-[#10B981] dark:stroke-[#2DD4BF]',
    text: 'text-[#059669] dark:text-[#2DD4BF]',
    label: 'Strong outlook',
    summary: 'Your profile clears most standard campus placement filters.',
  },
  moderate: {
    ring: 'stroke-[#2563EB] dark:stroke-[#14B8A6]',
    text: 'text-[#2563EB] dark:text-[#2DD4BF]',
    label: 'Building momentum',
    summary: 'Targeted effort on one or two factors can move this meaningfully.',
  },
  building: {
    ring: 'stroke-[#D97706] dark:stroke-[#F59E0B]',
    text: 'text-[#D97706] dark:text-[#FBBF24]',
    label: 'Early stage — room to grow',
    summary: 'Build fundamentals and open parallel off-campus routes over the next 90 days.',
  },
};

function CompanyRow({ item, index }: { item: MatchedCompany; index: number }) {
  const { company, status, recentHires, lastHireYear, missingCriteria } = item;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * Math.min(index, 8), type: 'spring', stiffness: 320, damping: 30 }}
      className="py-4 border-b border-slate-900/[0.06] dark:border-white/[0.08] last:border-b-0"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[16px] font-semibold text-slate-900 dark:text-white truncate">
              {company.name}
            </h3>
            {company.isSample && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-900/[0.06] dark:bg-white/[0.1] text-slate-600 dark:text-slate-300">
                Sample
              </span>
            )}
          </div>
          <p className="text-[14px] text-slate-600 dark:text-slate-400 mt-0.5">{company.role}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[15px] font-bold tabular-nums text-slate-900 dark:text-white">
            {company.packageLpa} LPA
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {recentHires} hired ({lastHireYear})
          </div>
        </div>
      </div>

      {status === 'eligible' ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="text-[#059669] dark:text-[#34D399] font-semibold">Eligible</span>
          <span aria-hidden="true">·</span>
          <span>Verified {company.lastVerifiedDate}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[220px]">{company.source}</span>
        </div>
      ) : (
        <div className="mt-2.5 space-y-1">
          {missingCriteria.map((m) => (
            <div key={m.key} className="text-xs text-slate-600 dark:text-slate-300">
              <span
                className={
                  m.changeable
                    ? 'font-semibold text-[#2563EB] dark:text-[#2DD4BF]'
                    : 'font-semibold text-[#D97706] dark:text-[#FBBF24]'
                }
              >
                {m.label}:
              </span>{' '}
              {m.message}
            </div>
          ))}
          <div className="text-xs text-slate-400 pt-0.5">
            Verified {company.lastVerifiedDate} · {company.source}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function ResultView({
  prediction,
  input,
  matchResult,
  companiesLoading,
  companiesError,
  suggestions,
  onRecalculate,
  onRetryCompanies,
}: ResultViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, [prediction.probability]);
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'gather' | 'reveal'>(prefersReduced ? 'reveal' : 'gather');
  const [expandedId, setExpandedId] = useState<string | null>(suggestions[0]?.id ?? null);
  const [companyTab, setCompanyTab] = useState<'eligible' | 'almost'>('eligible');

  const displayValue = Math.max(5, Math.min(95, Math.round(prediction.probability)));
  const bandInfo = BAND_META[prediction.band];
  const radius = 84;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    setExpandedId(suggestions[0]?.id ?? null);
  }, [suggestions]);

  useEffect(() => {
    if (prefersReduced) {
      setPhase('reveal');
      return;
    }

    setPhase('gather');
    const gatherTimer = window.setTimeout(() => {
      setPhase('reveal');
    }, 120);

    return () => {
      window.clearTimeout(gatherTimer);
    };
  }, [prediction.probability, prefersReduced]);

  useEffect(() => {
    if (matchResult && matchResult.eligible.length === 0 && matchResult.almostThere.length > 0) {
      setCompanyTab('almost');
    } else if (matchResult && matchResult.eligible.length > 0) {
      setCompanyTab('eligible');
    }
  }, [matchResult]);

  const maxAbsContribution = Math.max(
    0.5,
    ...prediction.factors.map((f) => Math.abs(f.contribution)),
  );
  const maxGain = Math.max(1, ...prediction.whatIfs.map((w) => w.gain));

  const helpingCount = prediction.factors.filter((f) => f.direction === 'helping').length;
  const hurtingCount = prediction.factors.filter((f) => f.direction === 'hurting').length;
  const topGain = prediction.whatIfs[0]?.gain ?? 0;

  const strokeOffset =
    phase === 'reveal'
      ? circumference - (prediction.probability / 100) * circumference
      : circumference;

  const gatherLabels = ['Marks', 'CGPA', 'Skills', 'Internships'];

  const benchmarks = input
    ? [
        {
          label: '60% school marks baseline',
          detail: `10th ${input.tenth}% · 12th ${input.twelfth}%`,
          met: input.tenth >= 60 && input.twelfth >= 60,
        },
        {
          label: 'Zero active backlogs',
          detail: input.backlogs === 0 ? 'No active backlogs' : `${input.backlogs} active to clear`,
          met: input.backlogs === 0,
        },
        {
          label: '7.0+ CGPA shortlist tier',
          detail: `Current CGPA ${input.cgpa.toFixed(2)}`,
          met: input.cgpa >= 7,
        },
        {
          label: 'Advanced coding readiness',
          detail: `Level ${input.programming} of 4`,
          met: input.programming >= 3,
        },
        {
          label: 'Hands-on internship experience',
          detail: input.internship >= 1 ? 'At least 1 completed' : 'None completed yet',
          met: input.internship >= 1,
        },
      ]
    : [];

  return (
    <main ref={rootRef} className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-28 md:pb-16 space-y-6">
      {/* Header — Demo estimate badge removed as requested */}
      <div data-gsap="hero" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Your placement estimate
          </h1>
          <div className="mt-1 flex items-center gap-2.5 flex-wrap text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <span>Model accuracy {prediction.modelMetrics.accuracy}%</span>
            <span aria-hidden="true">·</span>
            <span>Bounded 5–95%</span>
          </div>
        </div>
        <motion.button
          type="button"
          data-gsap-hover="btn"
          whileTap={{ scale: 0.96 }}
          onClick={onRecalculate}
          className="pr-btn-primary min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Update inputs</span>
        </motion.button>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Hero Ring + Next Steps */}
        <div className="lg:col-span-5 space-y-6">
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-7 sm:p-8 flex flex-col items-center text-center">

            <div className="relative w-[208px] h-[208px] flex items-center justify-center mb-5">
              <AnimatePresence>
                {phase === 'gather' && !prefersReduced && (
                  <>
                    {gatherLabels.map((lbl, idx) => {
                      const angles = [-135, -45, 45, 135];
                      const rad = (angles[idx] * Math.PI) / 180;
                      return (
                        <motion.span
                          key={lbl}
                          initial={{
                            x: Math.cos(rad) * 100,
                            y: Math.sin(rad) * 100,
                            opacity: 0.9,
                            scale: 1,
                          }}
                          animate={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
                          className="absolute text-[11px] font-semibold text-slate-600 dark:text-slate-300 pointer-events-none"
                        >
                          {lbl}
                        </motion.span>
                      );
                    })}
                  </>
                )}
              </AnimatePresence>

              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-slate-900/[0.08] dark:stroke-white/[0.1]"
                />
                <motion.circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
                  }
                  className={bandInfo.ring}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  data-testid="probability-value"
                  className="text-[54px] font-bold tracking-[-0.04em] leading-none tabular-nums text-slate-900 dark:text-white"
                >
                  {displayValue}%
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1.5">
                  estimated odds
                </span>
              </div>
            </div>

            <h2 className={`text-[20px] font-bold tracking-[-0.015em] ${bandInfo.text}`}>
              {bandInfo.label}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-xs">
              {bandInfo.summary}
            </p>

            {/* Quick 3-metric balance strip */}
            <div className="relative w-full grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
              <div>
                <div className="text-lg font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                  {helpingCount}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Helping</div>
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24]">
                  {hurtingCount}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Holding back</div>
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums text-[#2563EB] dark:text-[#2DD4BF]">
                  {topGain > 0 ? `+${topGain}%` : 'Top'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Best 1-step</div>
              </div>
            </div>
          </section>

          {/* Suggestions Card */}
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
            <h2 className="text-[18px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white mb-1">
              Next steps
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Ordered by estimated impact. Tap a line to expand the action plan.
            </p>

            <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
              {suggestions.slice(0, 3).map((item, idx) => {
                const isOpen = expandedId === item.id;
                const tagColor =
                  idx === 0
                    ? 'text-[#2563EB] dark:text-[#2DD4BF]'
                    : idx === 1
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : 'text-[#D97706] dark:text-[#FBBF24]';
                return (
                  <div key={item.id} className="py-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <div className={`text-xs font-medium mt-0.5 tabular-nums ${tagColor}`}>
                          {item.tag}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="pb-3.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">
                            <p>{item.detail}</p>
                            <ul className="space-y-1.5 list-disc pl-4 text-slate-800 dark:text-slate-100">
                              {item.steps.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT: Companies / Readiness Benchmarks + Factors + One-Step Gains */}
        <div className="lg:col-span-7 space-y-6">
          {companiesLoading ? (
            <CardSkeleton rows={4} />
          ) : companiesError ? (
            <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
              <h2 className="text-[17px] font-semibold text-slate-900 dark:text-white mb-1">
                Could not load companies
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{companiesError}</p>
              <button
                type="button"
                data-gsap-hover="btn"
                onClick={onRetryCompanies}
                className="pr-btn-primary min-h-[44px] px-5 rounded-full text-sm font-medium cursor-pointer"
              >
                Retry
              </button>
            </section>
          ) : !matchResult || matchResult.activeCompanyCount === 0 ? (
            <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6 sm:p-7 space-y-5">
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-[#2563EB]/12 dark:bg-[#14B8A6]/18 text-[#2563EB] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-[19px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
                    Standard readiness benchmarks
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    No verified company drives are stored yet—PlaceReady never invents companies. Here is how your profile clears typical campus filter milestones.
                  </p>
                </div>
              </div>

              {benchmarks.length > 0 && (
                <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
                  {benchmarks.map((b) => (
                    <div key={b.label} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {b.met ? (
                          <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                        ) : (
                          <CircleAlert className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white">
                            {b.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {b.detail}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          b.met
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[#D97706] dark:text-[#FBBF24]'
                        }`}
                      >
                        {b.met ? 'Cleared' : 'Work on it'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
                    Company matches
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {matchResult.activeCompanyCount} active in the last 2 years
                    {matchResult.skippedInactiveCount > 0
                      ? ` · ${matchResult.skippedInactiveCount} skipped (inactive)`
                      : ''}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Company match categories"
                  className="inline-flex p-1 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.07]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={companyTab === 'eligible'}
                    onClick={() => setCompanyTab('eligible')}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      companyTab === 'eligible'
                        ? 'bg-white dark:bg-white/[0.14] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Eligible ({matchResult.eligible.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={companyTab === 'almost'}
                    onClick={() => setCompanyTab('almost')}
                    className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      companyTab === 'almost'
                        ? 'bg-white dark:bg-white/[0.14] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Almost there ({matchResult.almostThere.length})
                  </button>
                </div>
              </div>

              {matchResult.eligible.length === 0 && (
                <div className="py-5 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
                  <p className="text-[15px] font-medium text-slate-900 dark:text-white">
                    You are not currently eligible for any active companies in the database.
                  </p>
                  {matchResult.topBlockers.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      Most common blockers:{' '}
                      {matchResult.topBlockers
                        .slice(0, 3)
                        .map((b) => `${b.label} (${b.count})`)
                        .join(', ')}
                      .
                    </p>
                  )}
                </div>
              )}

              {companyTab === 'eligible' ? (
                matchResult.eligible.length > 0 ? (
                  <div>
                    {matchResult.eligible.map((item, i) => (
                      <CompanyRow key={item.company.id} item={item} index={i} />
                    ))}
                  </div>
                ) : (
                  <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                    No eligible companies right now. Check “Almost there” for roles within reach.
                  </p>
                )
              ) : matchResult.almostThere.length > 0 ? (
                <div>
                  {matchResult.almostThere.map((item, i) => (
                    <CompanyRow key={item.company.id} item={item} index={i} />
                  ))}
                </div>
              ) : (
                <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                  No companies miss just one or two changeable criteria right now.
                </p>
              )}

              {matchResult.blockedOnlyByStaticMarks && matchResult.blocked.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
                  <h3 className="text-sm font-semibold text-[#D97706] dark:text-[#FBBF24] mb-1">
                    Blocked by 10th or 12th cutoffs
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                    School marks cannot be changed. Target skills-first companies without those cutoffs and off-campus drives.
                  </p>
                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {matchResult.blocked
                      .filter((b) => b.missingCriteria.every((m) => m.key === 'tenth' || m.key === 'twelfth'))
                      .slice(0, 4)
                      .map((b) => (
                        <div key={b.company.id} className="flex justify-between gap-2">
                          <span className="text-slate-900 dark:text-white font-medium">
                            {b.company.name} ({b.company.role})
                          </span>
                          <span className="text-right">
                            {b.missingCriteria.map((m) => m.label).join(', ')}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Factor Contributions + One-Step Gains side-by-side on large screens */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white mb-4">
                What shaped this estimate
              </h2>
              <div className="space-y-3.5">
                {prediction.factors.map((f, idx) => {
                  const widthPct = Math.max(
                    8,
                    Math.round((Math.abs(f.contribution) / maxAbsContribution) * 100),
                  );
                  const isHelping = f.direction === 'helping';
                  const isHurting = f.direction === 'hurting';
                  return (
                    <div key={f.key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {f.label}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            · {f.valueLabel}
                          </span>
                        </span>
                        <span
                          className={`tabular-nums font-semibold shrink-0 ml-2 ${
                            isHelping
                              ? 'text-[#059669] dark:text-[#34D399]'
                              : isHurting
                                ? 'text-[#D97706] dark:text-[#FBBF24]'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isHelping ? 'Helping' : isHurting ? 'Hurting' : 'Neutral'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden">
                        <motion.div
                          initial={prefersReduced ? false : { scaleX: 0 }}
                          animate={{ scaleX: widthPct / 100 }}
                          transition={{
                            delay: prefersReduced ? 0 : 0.28 + idx * 0.03,
                            duration: 0.45,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className={`h-full rounded-full ${
                            isHelping
                              ? 'bg-[#059669] dark:bg-[#10B981]'
                              : isHurting
                                ? 'bg-[#D97706] dark:bg-[#F59E0B]'
                                : 'bg-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white mb-1">
                One-step gains
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Estimated lift from improving one changeable factor by one step.
              </p>

              {prediction.whatIfs.length > 0 ? (
                <div className="space-y-3.5">
                  {prediction.whatIfs.map((w) => (
                    <div key={w.key}>
                      <div className="flex items-start justify-between gap-2 text-xs mb-1.5">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white leading-tight">
                            {w.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                            {w.fromLabel} → {w.toLabel}
                          </div>
                        </div>
                        <span className="font-bold tabular-nums text-[#2563EB] dark:text-[#2DD4BF] inline-flex items-center gap-0.5 shrink-0 pt-0.5">
                          <ArrowUpRight className="w-3 h-3" />+{w.gain}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB] dark:bg-[#14B8A6]"
                          style={{ width: `${Math.max(12, Math.round((w.gain / maxGain) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 leading-relaxed">
                  You are already at the top of the current model band. Focus on system design, stronger projects, and mock interviews for higher-package roles.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
