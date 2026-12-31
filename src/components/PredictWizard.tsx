import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';
import {
  APTITUDE_OPTIONS,
  COMMUNICATION_OPTIONS,
  DEFAULT_PREDICTION_INPUT,
  INTERNSHIP_OPTIONS,
  PROGRAMMING_OPTIONS,
  getSkillLabel,
  type PredictionInput,
} from '../lib/types';
import { validatePredictionInput } from '../lib/validation';

interface PredictWizardProps {
  initialInputs?: PredictionInput;
  onSubmit: (inputs: PredictionInput) => Promise<void>;
  submitting: boolean;
  serverError: string;
  serverFieldErrors?: Record<string, string>;
}

const STEPS = [
  { id: 0, title: 'Academics', subtitle: 'Your school marks, college CGPA, and active backlogs.' },
  { id: 1, title: 'Skills', subtitle: 'Select the level that honestly reflects where you are today.' },
  { id: 2, title: 'Internships', subtitle: 'Practical industry or research experience during college.' },
] as const;

export function PredictWizard({
  initialInputs,
  onSubmit,
  submitting,
  serverError,
  serverFieldErrors,
}: PredictWizardProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const [tenth, setTenth] = useState(String(initialInputs?.tenth ?? DEFAULT_PREDICTION_INPUT.tenth));
  const [twelfth, setTwelfth] = useState(String(initialInputs?.twelfth ?? DEFAULT_PREDICTION_INPUT.twelfth));
  const [cgpa, setCgpa] = useState(String(initialInputs?.cgpa ?? DEFAULT_PREDICTION_INPUT.cgpa));
  const [backlogs, setBacklogs] = useState(String(initialInputs?.backlogs ?? DEFAULT_PREDICTION_INPUT.backlogs));
  const [programming, setProgramming] = useState(initialInputs?.programming ?? DEFAULT_PREDICTION_INPUT.programming);
  const [communication, setCommunication] = useState(
    initialInputs?.communication ?? DEFAULT_PREDICTION_INPUT.communication,
  );
  const [aptitude, setAptitude] = useState(initialInputs?.aptitude ?? DEFAULT_PREDICTION_INPUT.aptitude);
  const [internship, setInternship] = useState(initialInputs?.internship ?? DEFAULT_PREDICTION_INPUT.internship);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialInputs) {
      setTenth(String(initialInputs.tenth));
      setTwelfth(String(initialInputs.twelfth));
      setCgpa(String(initialInputs.cgpa));
      setBacklogs(String(initialInputs.backlogs));
      setProgramming(initialInputs.programming);
      setCommunication(initialInputs.communication);
      setAptitude(initialInputs.aptitude);
      setInternship(initialInputs.internship);
    }
  }, [initialInputs]);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  const currentPayload = () => ({
    tenth,
    twelfth,
    cgpa,
    backlogs,
    programming,
    communication,
    aptitude,
    internship,
  });

  const validateStep = (idx: number): boolean => {
    const res = validatePredictionInput(currentPayload());
    const keys =
      idx === 0
        ? ['tenth', 'twelfth', 'cgpa', 'backlogs']
        : idx === 1
          ? ['programming', 'communication', 'aptitude']
          : ['internship'];

    const stepErrors: Record<string, string> = {};
    for (const k of keys) {
      if (res.errors[k]) stepErrors[k] = res.errors[k];
    }
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep(step)) return;

    if (step < STEPS.length - 1) {
      setDirection(1);
      setStep((s) => s + 1);
      return;
    }

    const res = validatePredictionInput(currentPayload());
    if (!res.ok || !res.data) {
      setErrors(res.errors);
      return;
    }
    await onSubmit(res.data);
  };

  const handleBack = () => {
    if (step === 0) return;
    setErrors({});
    setDirection(-1);
    setStep((s) => s - 1);
  };

  const numTenth = Number(tenth) || 0;
  const numTwelfth = Number(twelfth) || 0;
  const numCgpa = Number(cgpa) || 0;
  const numBacklogs = Number(backlogs) || 0;

  return (
    <main ref={rootRef} className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-28 md:pb-16">
      <div data-gsap="hero" className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Placement check
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Adjust your scores and skills to run an updated estimate.
          </p>
        </div>

        {/* Clickable step breadcrumbs */}
        <div className="flex items-center gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step || validateStep(step)) {
                    setDirection(s.id > step ? 1 : -1);
                    setStep(s.id);
                  }
                }}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#2563EB] dark:bg-[#0D9488] text-white'
                    : done
                      ? 'bg-[#059669]/12 dark:bg-[#10B981]/18 text-[#059669] dark:text-[#34D399]'
                      : 'bg-slate-900/[0.05] dark:bg-white/[0.07] text-slate-500 dark:text-slate-400'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>
                  {s.id + 1}. {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-column studio layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Step-by-step wizard */}
        <div
          data-gsap="card"
          data-gsap-hover="card"
          className="lg:col-span-7 glass-card rounded-[24px] p-6 sm:p-8 overflow-hidden"
        >
          <div className="h-1.5 w-full rounded-full bg-slate-900/[0.06] dark:bg-white/[0.09] overflow-hidden mb-7">
            <motion.div
              className="h-full rounded-full bg-[#2563EB] dark:bg-[#14B8A6]"
              initial={false}
              animate={{ scaleX: (step + 1) / STEPS.length }}
              style={{ transformOrigin: 'left center' }}
              transition={{ type: 'spring', stiffness: 280, damping: 32 }}
            />
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 28 : -28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -28 : 28 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            >
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white mb-1">
                {STEPS[step].title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-7">
                {STEPS[step].subtitle}
              </p>

              {step === 0 && (
                <div className="space-y-6">
                  {/* 10th % */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <label htmlFor="inp-tenth" className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        10th percentage
                      </label>
                      <input
                        id="inp-tenth"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        step="0.1"
                        value={tenth}
                        onChange={(e) => setTenth(e.target.value)}
                        className="w-24 min-h-[40px] px-3 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.08] text-right text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none"
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="10th percentage slider"
                      min={35}
                      max={100}
                      step={0.5}
                      value={Math.max(35, Math.min(100, numTenth))}
                      onChange={(e) => setTenth(e.target.value)}
                      className="pr-slider w-full"
                    />
                    {errors.tenth && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.tenth}</p>}
                  </div>

                  {/* 12th % */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <label htmlFor="inp-twelfth" className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        12th or Diploma %
                      </label>
                      <input
                        id="inp-twelfth"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        step="0.1"
                        value={twelfth}
                        onChange={(e) => setTwelfth(e.target.value)}
                        className="w-24 min-h-[40px] px-3 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.08] text-right text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none"
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="12th percentage slider"
                      min={35}
                      max={100}
                      step={0.5}
                      value={Math.max(35, Math.min(100, numTwelfth))}
                      onChange={(e) => setTwelfth(e.target.value)}
                      className="pr-slider w-full"
                    />
                    {errors.twelfth && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.twelfth}</p>}
                  </div>

                  {/* CGPA */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <label htmlFor="inp-cgpa" className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        CGPA (out of 10)
                      </label>
                      <input
                        id="inp-cgpa"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={10}
                        step="0.01"
                        value={cgpa}
                        onChange={(e) => setCgpa(e.target.value)}
                        className="w-24 min-h-[40px] px-3 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.08] text-right text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none"
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="CGPA slider"
                      min={4}
                      max={10}
                      step={0.1}
                      value={Math.max(4, Math.min(10, numCgpa))}
                      onChange={(e) => setCgpa(e.target.value)}
                      className="pr-slider w-full"
                    />
                    {errors.cgpa && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.cgpa}</p>}
                  </div>

                  {/* Active backlogs */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <label htmlFor="inp-backlogs" className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          Active backlogs
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Un-cleared subjects right now
                        </p>
                      </div>
                      <input
                        id="inp-backlogs"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={20}
                        step="1"
                        value={backlogs}
                        onChange={(e) => setBacklogs(e.target.value)}
                        className="w-24 min-h-[44px] px-3 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.08] text-right text-[15px] font-semibold tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {[0, 1, 2, 3].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setBacklogs(String(v))}
                          className={`min-h-[36px] px-4 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                            numBacklogs === v
                              ? 'bg-[#2563EB] dark:bg-[#0D9488] text-white'
                              : 'bg-slate-900/[0.05] dark:bg-white/[0.07] text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.09] dark:hover:bg-white/[0.12]'
                          }`}
                        >
                          {v === 0 ? 'None (0)' : v}
                        </button>
                      ))}
                    </div>
                    {errors.backlogs && <p className="text-xs text-rose-600 dark:text-rose-400">{errors.backlogs}</p>}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  {/* Accessible dropdowns retained for direct selection + rich visual options */}
                  <div>
                    <label
                      htmlFor="inp-programming"
                      className="block text-sm font-semibold text-[#2563EB] dark:text-[#2DD4BF] mb-2"
                    >
                      Programming
                    </label>
                    <select
                      id="inp-programming"
                      value={programming}
                      onChange={(e) => setProgramming(Number(e.target.value))}
                      className="sr-only"
                    >
                      {PROGRAMMING_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PROGRAMMING_OPTIONS.map((o) => {
                        const selected = programming === o.value;
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => setProgramming(o.value)}
                            aria-pressed={selected}
                            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              selected
                                ? 'border-[#2563EB] dark:border-[#2DD4BF] bg-[#2563EB]/[0.08] dark:bg-[#14B8A6]/[0.16]'
                                : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{o.label}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {o.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inp-communication"
                      className="block text-sm font-semibold text-[#059669] dark:text-[#34D399] mb-2"
                    >
                      Communication
                    </label>
                    <select
                      id="inp-communication"
                      value={communication}
                      onChange={(e) => setCommunication(Number(e.target.value))}
                      className="sr-only"
                    >
                      {COMMUNICATION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {COMMUNICATION_OPTIONS.map((o) => {
                        const selected = communication === o.value;
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => setCommunication(o.value)}
                            aria-pressed={selected}
                            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              selected
                                ? 'border-[#059669] bg-[#059669]/[0.08] dark:bg-[#10B981]/[0.16]'
                                : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{o.label}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {o.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inp-aptitude"
                      className="block text-sm font-semibold text-[#D97706] dark:text-[#FBBF24] mb-2"
                    >
                      Aptitude
                    </label>
                    <select
                      id="inp-aptitude"
                      value={aptitude}
                      onChange={(e) => setAptitude(Number(e.target.value))}
                      className="sr-only"
                    >
                      {APTITUDE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {APTITUDE_OPTIONS.map((o) => {
                        const selected = aptitude === o.value;
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => setAptitude(o.value)}
                            aria-pressed={selected}
                            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              selected
                                ? 'border-[#D97706] bg-[#D97706]/[0.08] dark:bg-[#F59E0B]/[0.16]'
                                : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{o.label}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {o.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Choose the option matching your completed experience
                  </div>
                  {INTERNSHIP_OPTIONS.map((opt) => {
                    const selected = internship === opt.value;
                    return (
                      <motion.button
                        key={opt.value}
                        type="button"
                        whileTap={{ scale: 0.99 }}
                        onClick={() => setInternship(opt.value)}
                        aria-pressed={selected}
                        className={`w-full min-h-[64px] text-left px-5 py-4 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                          selected
                            ? 'border-[#2563EB] dark:border-[#2DD4BF] bg-[#2563EB]/[0.08] dark:bg-[#14B8A6]/[0.16]'
                            : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <div>
                          <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                            {opt.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {opt.description}
                          </div>
                        </div>
                        {selected && <CheckCircle2 className="w-5 h-5 text-[#2563EB] dark:text-[#2DD4BF] shrink-0" />}
                      </motion.button>
                    );
                  })}
                  {errors.internship && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.internship}</p>
                  )}
                </div>
              )}

              {serverError && (
                <p role="alert" className="mt-5 text-xs text-rose-600 dark:text-rose-400">
                  {serverError}
                </p>
              )}

              <div className="mt-8 flex items-center justify-between gap-4 pt-5 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
                {step > 0 ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleBack}
                    className="min-h-[48px] px-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </motion.button>
                ) : (
                  <div />
                )}

                <motion.button
                  type="button"
                  data-gsap-hover="btn"
                  disabled={submitting}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => void handleNext()}
                  className="pr-btn-primary min-h-[48px] px-8 rounded-full disabled:opacity-60 text-[15px] font-semibold cursor-pointer"
                >
                  {submitting ? 'Estimating…' : step === STEPS.length - 1 ? 'See my chances' : 'Next'}
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT: Live Profile Summary & Context Tips */}
        <aside className="lg:col-span-5 space-y-5">
          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mb-4">
              Live profile preview
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="rounded-2xl p-3.5 bg-[#2563EB]/[0.07] dark:bg-[#14B8A6]/[0.14]">
                <div className="text-[11px] font-medium text-[#2563EB] dark:text-[#2DD4BF]">10th / 12th</div>
                <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {numTenth}% · {numTwelfth}%
                </div>
              </div>
              <div className="rounded-2xl p-3.5 bg-[#059669]/[0.07] dark:bg-[#10B981]/[0.12]">
                <div className="text-[11px] font-medium text-[#059669] dark:text-[#34D399]">CGPA</div>
                <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {numCgpa.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 10</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Programming</span>
                  <span className="font-semibold text-[#2563EB] dark:text-[#2DD4BF]">
                    {getSkillLabel('programming', programming)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] dark:bg-[#14B8A6] transition-all duration-300"
                    style={{ width: `${(programming / 4) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Communication</span>
                  <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                    {getSkillLabel('communication', communication)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#059669] dark:bg-[#10B981] transition-all duration-300"
                    style={{ width: `${(communication / 4) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Aptitude</span>
                  <span className="font-semibold text-[#D97706] dark:text-[#FBBF24]">
                    {getSkillLabel('aptitude', aptitude)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D97706] dark:bg-[#F59E0B] transition-all duration-300"
                    style={{ width: `${(aptitude / 4) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-900/[0.06] dark:border-white/[0.08] flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Internships</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {getSkillLabel('internship', internship)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Active backlogs</span>
              <span
                className={`font-semibold tabular-nums ${
                  numBacklogs === 0
                    ? 'text-[#059669] dark:text-[#34D399]'
                    : 'text-[#D97706] dark:text-[#FBBF24]'
                }`}
              >
                {numBacklogs === 0 ? 'None — clears auto-filters' : `${numBacklogs} active`}
              </span>
            </div>
          </section>

          <section data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
              <span>What drives campus shortlists</span>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Backlogs & CGPA:</span>{' '}
                0 active backlogs and 7.0+ CGPA keep most online assessment invites open.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Programming depth:</span>{' '}
                Moving from Intermediate to Advanced typically produces the largest jump in odds.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Honest estimates:</span>{' '}
                Scores are always bounded between 5% and 95%, and never suggest changing past school marks.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
