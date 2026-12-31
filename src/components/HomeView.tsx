import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  Compass,
  Gauge,
  GraduationCap,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';
import {
  getBandFromProbability,
  getSkillLabel,
  type Company,
  type PredictionInput,
  type PredictionRecord,
  type PredictionResponse,
  type UserProfile,
} from '../lib/types';

interface HomeViewProps {
  profile: UserProfile;
  userId: string;
  history: PredictionRecord[];
  latestPrediction: PredictionResponse | null;
  latestInput: PredictionInput | null;
  companies: Company[];
  isAdmin: boolean;
  onStartPredict: () => void;
  onOpenResult: () => void;
  onOpenProfile: () => void;
  onOpenAdmin: () => void;
}

interface PrepTask {
  id: string;
  track: 'coding' | 'experience' | 'interviews';
  title: string;
  window: string;
}

const PREP_TASKS: PrepTask[] = [
  { id: 'dsa-arrays', track: 'coding', title: 'Complete 40 arrays, strings & hashing problems', window: 'Days 1–30' },
  { id: 'dsa-trees', track: 'coding', title: 'Revise trees, graphs & dynamic programming patterns', window: 'Days 31–60' },
  { id: 'core-cs', track: 'coding', title: 'Review DBMS, SQL joins, OS & OOP fundamentals', window: 'Days 61–90' },
  { id: 'project-ship', track: 'experience', title: 'Deploy one flagship project with clean README & tests', window: 'Days 1–30' },
  { id: 'intern-apply', track: 'experience', title: 'Apply to 15 targeted internships or research roles', window: 'Days 31–60' },
  { id: 'resume-quant', track: 'experience', title: 'Rewrite resume bullets with measurable outcomes', window: 'Days 61–90' },
  { id: 'apt-timed', track: 'interviews', title: 'Run 5 timed quantitative & logical reasoning drills', window: 'Days 1–30' },
  { id: 'proj-pitch', track: 'interviews', title: 'Practice a crisp 2-minute walkthrough of each project', window: 'Days 31–60' },
  { id: 'mock-panel', track: 'interviews', title: 'Complete 2 mock technical and HR interviews aloud', window: 'Days 61–90' },
];

const TRACK_META = {
  coding: {
    label: 'Coding & CS',
    color: 'text-[#2563EB] dark:text-[#2DD4BF]',
    bar: 'bg-[#2563EB] dark:bg-[#14B8A6]',
    check: 'bg-[#2563EB] border-[#2563EB] dark:bg-[#0D9488] dark:border-[#0D9488]',
  },
  experience: {
    label: 'Projects & Internships',
    color: 'text-[#059669] dark:text-[#34D399]',
    bar: 'bg-[#059669] dark:bg-[#10B981]',
    check: 'bg-[#059669] border-[#059669]',
  },
  interviews: {
    label: 'Aptitude & Interviews',
    color: 'text-[#D97706] dark:text-[#FBBF24]',
    bar: 'bg-[#D97706] dark:bg-[#F59E0B]',
    check: 'bg-[#D97706] border-[#D97706]',
  },
};

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeView({
  profile,
  userId,
  history,
  latestPrediction,
  latestInput,
  companies,
  isAdmin,
  onStartPredict,
  onOpenResult,
  onOpenProfile,
  onOpenAdmin,
}: HomeViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const storageKey = `placeready-prep-${userId}`;
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds, storageKey]);

  const toggleTask = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const firstName = profile.name.trim().split(/\s+/)[0] || 'there';
  const latestRecord = history.length > 0 ? history[history.length - 1] : null;
  const previousRecord = history.length > 1 ? history[history.length - 2] : null;
  const activeProb = latestPrediction?.probability ?? latestRecord?.probability ?? null;
  const activeBand = activeProb !== null ? getBandFromProbability(activeProb) : null;
  const delta =
    activeProb !== null && previousRecord ? activeProb - previousRecord.probability : null;
  const savedInp = latestInput ?? profile.savedInputs ?? latestRecord?.inputs ?? null;

  const prepPct = Math.round((completedIds.length / PREP_TASKS.length) * 100);
  const ringRadius = 52;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = activeProb !== null ? ringCirc - (activeProb / 100) * ringCirc : ringCirc;

  const ringStrokeClass =
    activeBand === 'strong'
      ? 'stroke-[#10B981] dark:stroke-[#2DD4BF]'
      : activeBand === 'moderate'
        ? 'stroke-[#2563EB] dark:stroke-[#14B8A6]'
        : 'stroke-[#F59E0B]';

  const bandLabel =
    activeBand === 'strong'
      ? 'Strong outlook'
      : activeBand === 'moderate'
        ? 'Building momentum'
        : activeBand === 'building'
          ? 'Early stage'
          : 'Not checked yet';

  return (
    <main ref={rootRef} className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 pb-28 md:pb-16 space-y-6">
      {/* HERO WELCOME + LATEST READINESS BANNER */}
      <motion.section
        data-gsap="hero"
        data-gsap-hover="card"
        className="glass-card rounded-[24px] p-6 sm:p-8"
      >
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <GraduationCap className="w-4 h-4 text-[#2563EB] dark:text-[#2DD4BF]" />
              <span>{profile.college}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.branch}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Class of {profile.graduationYear}</span>
            </div>

            <h1 className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold tracking-[-0.03em] leading-[1.1] text-slate-900 dark:text-white">
              {getGreeting()}, {firstName}.
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
              {activeProb !== null
                ? 'Your readiness hub tracks your latest estimate, saved academics, and 90-day preparation progress in one place.'
                : 'Run your first quick check to estimate your campus placement odds and unlock a tailored improvement roadmap.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                data-gsap-hover="btn"
                whileTap={{ scale: 0.97 }}
                onClick={onStartPredict}
                className="pr-btn-primary min-h-[46px] px-6 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Gauge className="w-4 h-4" />
                <span>{activeProb !== null ? 'Run new check' : 'Check my chances'}</span>
              </motion.button>
              {latestPrediction && (
                <button
                  type="button"
                  data-gsap-hover="btn"
                  onClick={onOpenResult}
                  className="pr-btn-secondary min-h-[46px] px-5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>View latest breakdown</span>
                  <ArrowRight data-gsap="arrow" className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right side: compact live odds gauge */}
          <div className="flex items-center gap-5 shrink-0 self-start lg:self-center">
            <div className="relative w-[132px] h-[132px] flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="9"
                  className="stroke-slate-900/[0.08] dark:stroke-white/[0.1]"
                />
                {activeProb !== null && (
                  <motion.circle
                    cx="60"
                    cy="60"
                    r={ringRadius}
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    initial={{ strokeDashoffset: ringCirc }}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    className={ringStrokeClass}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[32px] font-bold tracking-[-0.03em] leading-none tabular-nums text-slate-900 dark:text-white">
                  {activeProb !== null ? `${activeProb}%` : '—'}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                  odds
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{bandLabel}</div>
              {delta !== null && delta !== 0 && (
                <div
                  className={`text-xs font-medium inline-flex items-center gap-1 tabular-nums ${
                    delta > 0
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : 'text-[#D97706] dark:text-[#FBBF24]'
                  }`}
                >
                  {delta > 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  <span>
                    {delta > 0 ? `+${delta}%` : `${delta}%`} vs last check
                  </span>
                </div>
              )}
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {history.length} check{history.length === 1 ? '' : 's'} saved
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 4-COLUMN KPI STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
          <div className="text-xs font-medium text-[#2563EB] dark:text-[#2DD4BF] mb-2">
            Latest estimate
          </div>
          <div className="text-[28px] font-bold tracking-[-0.03em] tabular-nums text-slate-900 dark:text-white">
            {activeProb !== null ? `${activeProb}%` : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{bandLabel}</div>
        </div>

        <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
          <div className="text-xs font-medium text-[#059669] dark:text-[#34D399] mb-2">
            Current CGPA
          </div>
          <div className="text-[28px] font-bold tracking-[-0.03em] tabular-nums text-slate-900 dark:text-white">
            {savedInp ? savedInp.cgpa.toFixed(1) : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {savedInp ? `${savedInp.backlogs} active backlog${savedInp.backlogs === 1 ? '' : 's'}` : 'Add on Predict tab'}
          </div>
        </div>

        <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
          <div className="text-xs font-medium text-[#D97706] dark:text-[#FBBF24] mb-2">
            Prep progress
          </div>
          <div className="text-[28px] font-bold tracking-[-0.03em] tabular-nums text-slate-900 dark:text-white">
            {prepPct}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {completedIds.length} of {PREP_TASKS.length} milestones
          </div>
        </div>

        <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Active companies
          </div>
          <div className="text-[28px] font-bold tracking-[-0.03em] tabular-nums text-slate-900 dark:text-white">
            {companies.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {companies.length > 0 ? 'Loaded from database' : 'Awaiting admin records'}
          </div>
        </div>
      </section>

      {/* MAIN BENTO: 90-DAY PREP ROADMAP + SIDEBAR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 90-day preparation checklist */}
        <section
          data-gsap="card"
          data-gsap-hover="card"
          className="lg:col-span-7 glass-card rounded-[24px] p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
                90-day prep roadmap
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Check off practical milestones as you get placement-ready.
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[#2563EB] dark:text-[#2DD4BF]">
              {completedIds.length}/{PREP_TASKS.length} done
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden mb-6">
            <motion.div
              className={`h-full rounded-full ${prepPct === 100 ? 'bg-[#059669] dark:bg-[#2DD4BF]' : 'bg-[#2563EB] dark:bg-[#14B8A6]'}`}
              initial={false}
              animate={{ scaleX: prepPct / 100 }}
              style={{ transformOrigin: 'left center' }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          </div>

          <div className="space-y-6">
            {(['coding', 'experience', 'interviews'] as const).map((track) => {
              const meta = TRACK_META[track];
              const tasks = PREP_TASKS.filter((t) => t.track === track);
              return (
                <div key={track}>
                  <div className={`text-xs font-semibold mb-2.5 ${meta.color}`}>{meta.label}</div>
                  <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
                    {tasks.map((task) => {
                      const done = completedIds.includes(task.id);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleTask(task.id)}
                          aria-pressed={done}
                          className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                done
                                  ? `${meta.check} text-white`
                                  : 'border-slate-300 dark:border-slate-600 group-hover:border-[#2563EB] dark:group-hover:border-[#2DD4BF]'
                              }`}
                            >
                              {done && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                            </span>
                            <span
                              className={`text-sm transition-colors ${
                                done
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                            {task.window}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Snapshot + Recent Checks + Company Database */}
        <div className="lg:col-span-5 space-y-6">
          {/* Saved Profile Snapshot */}
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
                Your snapshot
              </h2>
              <button
                type="button"
                onClick={onStartPredict}
                className="text-xs font-semibold text-[#2563EB] dark:text-[#2DD4BF] hover:underline cursor-pointer min-h-[36px]"
              >
                Edit inputs
              </button>
            </div>
            {savedInp ? (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-3 pb-3 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">10th</div>
                    <div className="font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {savedInp.tenth}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">12th</div>
                    <div className="font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {savedInp.twelfth}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">CGPA</div>
                    <div className="font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {savedInp.cgpa}
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Programming</span>
                  <span className="font-medium text-[#2563EB] dark:text-[#2DD4BF]">
                    {getSkillLabel('programming', savedInp.programming)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Communication</span>
                  <span className="font-medium text-[#059669] dark:text-[#34D399]">
                    {getSkillLabel('communication', savedInp.communication)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Aptitude</span>
                  <span className="font-medium text-[#D97706] dark:text-[#FBBF24]">
                    {getSkillLabel('aptitude', savedInp.aptitude)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Internships</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {getSkillLabel('internship', savedInp.internship)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No saved scores yet. Complete the 3-step check to populate your snapshot.
              </p>
            )}
          </section>

          {/* Recent Checks */}
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
                Recent checks
              </h2>
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-xs font-semibold text-[#2563EB] dark:text-[#2DD4BF] hover:underline cursor-pointer min-h-[36px]"
              >
                Full history
              </button>
            </div>
            {history.length === 0 ? (
              <div className="py-4 text-center space-y-2">
                <Compass className="w-6 h-6 text-[#2563EB] dark:text-[#2DD4BF] mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Every prediction you run is saved here so you can watch your odds rise.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
                {[...history].reverse().slice(0, 3).map((rec) => (
                  <div key={rec.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white tabular-nums">
                        {new Date(rec.createdAtMs).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        CGPA {rec.inputs.cgpa} · Backlogs {rec.inputs.backlogs}
                      </div>
                    </div>
                    <span
                      className={`text-base font-bold tabular-nums ${
                        rec.probability >= 70
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : rec.probability >= 40
                            ? 'text-[#2563EB] dark:text-[#2DD4BF]'
                            : 'text-[#D97706] dark:text-[#FBBF24]'
                      }`}
                    >
                      {rec.probability}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Company Database Status */}
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#059669]/12 dark:bg-[#10B981]/18 text-[#059669] dark:text-[#34D399] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
                  {companies.length > 0
                    ? `${companies.length} companies in database`
                    : 'No company records added yet'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {companies.length > 0
                    ? 'Eligibility checks match strictly against verified records and hiring history.'
                    : isAdmin
                      ? 'Add verified drives, import a CSV, or seed the 8 sample companies from Admin.'
                      : 'Only verified company records appear in results—never invented data.'}
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="mt-2.5 text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                  >
                    Open Admin console
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
