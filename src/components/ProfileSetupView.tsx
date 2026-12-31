import { motion } from 'framer-motion';
import { useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useGsapPage } from '../lib/useGsapMotion';
import { BRANCH_OPTIONS } from '../lib/types';
import { validateProfileInput } from '../lib/validation';

interface ProfileSetupViewProps {
  onComplete: () => void;
}

export function ProfileSetupView({ onComplete }: ProfileSetupViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const { user, completeProfile } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [graduationYear, setGraduationYear] = useState(String(new Date().getFullYear() + 1));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError('');

    const validation = validateProfileInput({ name, college, branch, graduationYear });
    if (!validation.ok || !validation.data) {
      setErrors(validation.errors);
      return;
    }

    setSaving(true);
    try {
      await completeProfile(validation.data);
      onComplete();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main ref={rootRef} className="min-h-[calc(100dvh-64px)] flex items-center justify-center px-5 py-12">
      <motion.div
        data-gsap="card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="w-full max-w-[460px] glass-card rounded-[24px] p-7 sm:p-9"
      >
        <h1 className="text-[28px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white mb-1.5">
          Set up your profile
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-7">
          Used to match branch eligibility and personalize your home dashboard.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="setup-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Full name
            </label>
            <input
              id="setup-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
            />
            {errors.name && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.name}</p>}
          </div>

          <div>
            <label
              htmlFor="setup-college"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              College
            </label>
            <input
              id="setup-college"
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="College name"
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
            />
            {errors.college && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.college}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="setup-branch"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Branch
              </label>
              <select
                id="setup-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-[#0F1B1D] text-[15px] text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
              {errors.branch && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.branch}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="setup-year"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Graduation year
              </label>
              <input
                id="setup-year"
                type="number"
                inputMode="numeric"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
              />
              {errors.graduationYear && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.graduationYear}</p>
              )}
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <motion.button
            type="submit"
            data-gsap-hover="btn"
            disabled={saving}
            whileTap={{ scale: 0.98 }}
            className="pr-btn-primary w-full min-h-[48px] mt-2 rounded-full disabled:opacity-60 text-[15px] font-semibold cursor-pointer"
          >
            {saving ? 'Saving…' : 'Continue to Home'}
          </motion.button>
        </form>
      </motion.div>
    </main>
  );
}
