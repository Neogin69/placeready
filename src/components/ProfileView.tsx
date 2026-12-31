import { motion } from 'framer-motion';
import { Award, CheckCircle2, ChevronDown, LogOut, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { mapAuthError, useAuth } from '../context/AuthContext';
import { BRANCH_OPTIONS, type PredictionRecord } from '../lib/types';
import { validateProfileInput } from '../lib/validation';
import { CardSkeleton } from './Skeletons';

interface ProfileViewProps {
  history: PredictionRecord[];
  historyLoading: boolean;
  historyError: string;
  onUseSavedInputs: () => void;
  onLoggedOut: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileView({
  history,
  historyLoading,
  historyError,
  onUseSavedInputs,
  onLoggedOut,
}: ProfileViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const { user, profile, editProfile, logout, deleteAccount } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [college, setCollege] = useState(profile?.college ?? '');
  const [branch, setBranch] = useState(profile?.branch ?? 'CSE');
  const [graduationYear, setGraduationYear] = useState(String(profile?.graduationYear ?? 2027));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    const observer = new MutationObserver(() => {
      setIsDark(html.classList.contains('dark'));
    });
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const chartAccent = isDark ? '#2DD4BF' : '#2563EB';
  const chartActiveDot = isDark ? '#FFFFFF' : '#10B981';

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setCollege(profile.college);
      setBranch(profile.branch);
      setGraduationYear(String(profile.graduationYear));
    }
  }, [profile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSaveMessage('');
    setSaveError('');

    const validation = validateProfileInput({ name, college, branch, graduationYear });
    if (!validation.ok || !validation.data) {
      setErrors(validation.errors);
      return;
    }

    setSaving(true);
    try {
      await editProfile(validation.data);
      setSaveMessage('Profile saved.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onLoggedOut();
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteAccount();
      onLoggedOut();
    } catch (err) {
      setDeleteError(mapAuthError(err));
    } finally {
      setDeleting(false);
    }
  };

  const latestProb = history.length > 0 ? history[history.length - 1].probability : null;
  const bestProb = history.length > 0 ? Math.max(...history.map((h) => h.probability)) : null;

  const chartData = history.map((item, idx) => ({
    label: new Date(item.createdAtMs).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
    probability: item.probability,
    run: idx + 1,
  }));

  return (
    <main ref={rootRef} className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-28 md:pb-16 space-y-6">
      {/* Student Identity Hero Banner */}
      <section data-gsap="hero" data-gsap-hover="card" className="glass-card rounded-[24px] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-[#2563EB] dark:bg-[#0D9488] text-white flex items-center justify-center text-xl font-bold shrink-0">
              {getInitials(profile?.name ?? user?.email ?? '')}
            </div>
            <div className="min-w-0">
              <h1 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white truncate">
                {profile?.name || 'Student profile'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 truncate mt-0.5">
                {user?.email}
                {profile ? ` · ${profile.college} · ${profile.branch} · ${profile.graduationYear}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 sm:gap-7 shrink-0 flex-wrap">
            <div>
              <div className="text-[11px] font-medium text-[#2563EB] dark:text-[#2DD4BF]">Latest</div>
              <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {latestProb !== null ? `${latestProb}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#059669] dark:text-[#34D399]">Best</div>
              <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {bestProb !== null ? `${bestProb}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-[#D97706] dark:text-[#FBBF24]">Checks</div>
              <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {history.length}
              </div>
            </div>
            <button
              type="button"
              data-gsap-hover="btn"
              onClick={() => void handleSignOut()}
              className="pr-btn-secondary min-h-[42px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Student Details Editor */}
        <section data-gsap="card" data-gsap-hover="card" className="lg:col-span-5 glass-card rounded-[24px] p-6 sm:p-7">
          <h2 className="text-[18px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white mb-5">
            Student details
          </h2>
          <form onSubmit={handleSave} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.name}</p>}
            </div>

            <div>
              <label
                htmlFor="prof-college"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                College
              </label>
              <input
                id="prof-college"
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
              />
              {errors.college && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.college}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prof-branch"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Branch
                </label>
                <div className="relative">
                  <select
                    id="prof-branch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value as typeof branch)}
                    className="w-full min-h-[46px] appearance-none pl-3.5 pr-9 rounded-xl bg-slate-900/[0.04] dark:bg-[#0F1B1D] text-[14px] text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors cursor-pointer"
                  >
                    {BRANCH_OPTIONS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.value}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
              <div>
                <label
                  htmlFor="prof-year"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Graduation year
                </label>
                <input
                  id="prof-year"
                  type="number"
                  inputMode="numeric"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] tabular-nums text-slate-900 dark:text-white border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
                />
                {errors.graduationYear && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.graduationYear}</p>
                )}
              </div>
            </div>

            {saveError && <p className="text-xs text-rose-600 dark:text-rose-400">{saveError}</p>}
            {saveMessage && (
              <p className="text-xs text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{saveMessage}</span>
              </p>
            )}

            <motion.button
              type="submit"
              disabled={saving}
              whileTap={{ scale: 0.98 }}
              className="pr-btn-primary w-full min-h-[46px] rounded-full disabled:opacity-60 text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save details'}
            </motion.button>
          </form>

          {profile?.savedInputs && (
            <div className="mt-6 pt-5 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Saved form inputs
                </span>
                <button
                  type="button"
                  onClick={onUseSavedInputs}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#2DD4BF] hover:underline min-h-[36px] cursor-pointer"
                >
                  Open in Predict
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center mt-2">
                <div className="rounded-xl py-2 bg-slate-900/[0.04] dark:bg-white/[0.06]">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">10th</div>
                  <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {profile.savedInputs.tenth}%
                  </div>
                </div>
                <div className="rounded-xl py-2 bg-slate-900/[0.04] dark:bg-white/[0.06]">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">12th</div>
                  <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {profile.savedInputs.twelfth}%
                  </div>
                </div>
                <div className="rounded-xl py-2 bg-slate-900/[0.04] dark:bg-white/[0.06]">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">CGPA</div>
                  <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {profile.savedInputs.cgpa}
                  </div>
                </div>
                <div className="rounded-xl py-2 bg-slate-900/[0.04] dark:bg-white/[0.06]">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Backlogs</div>
                  <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {profile.savedInputs.backlogs}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Danger zone */}
          <div className="mt-6 pt-5 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
            {!confirmDeleteOpen ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[44px] text-xs font-medium text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 hover:opacity-80 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete account</span>
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  This permanently deletes your profile, saved inputs, and prediction history.
                </p>
                {deleteError && <p className="text-xs text-rose-600 dark:text-rose-400">{deleteError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                    className="min-h-[44px] px-4 rounded-full bg-rose-600 text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
                  >
                    {deleting ? 'Deleting…' : 'Confirm delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteOpen(false);
                      setDeleteError('');
                    }}
                    className="min-h-[44px] px-4 rounded-full text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Prediction History + Area Chart */}
        <section className="lg:col-span-7 space-y-6">
          {historyLoading ? (
            <CardSkeleton rows={3} />
          ) : historyError ? (
            <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6">
              <p className="text-sm text-rose-600 dark:text-rose-400">{historyError}</p>
            </div>
          ) : (
            <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[24px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-[19px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
                    Prediction history
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Reference lines mark Momentum (40%) and Strong (70%) outlook bands.
                  </p>
                </div>
                {bestProb !== null && bestProb >= 70 && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                    <Award className="w-4 h-4" />
                    <span>Strong peak</span>
                  </span>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    No saved predictions yet.
                  </p>
                  <button
                    type="button"
                    data-gsap-hover="btn"
                    onClick={onUseSavedInputs}
                    className="pr-btn-primary min-h-[44px] px-6 rounded-full text-sm font-semibold cursor-pointer"
                  >
                    Run your first check
                  </button>
                </div>
              ) : (
                <>
                  <div className="h-[240px] w-full mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 14, left: -18, bottom: 0 }}>
                        <defs>
                          <linearGradient id="prAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={chartAccent} stopOpacity={0.34} />
                            <stop offset="95%" stopColor={chartAccent} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <ReferenceLine y={70} stroke="#10B981" strokeDasharray="4 4" strokeOpacity={0.6} />
                        <ReferenceLine y={40} stroke="#F59E0B" strokeDasharray="4 4" strokeOpacity={0.55} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          ticks={[5, 40, 70, 95]}
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(val) => [`${val ?? 0}%`, 'Estimated odds']}
                          contentStyle={{
                            borderRadius: 12,
                            border: '1px solid rgba(148,163,184,0.22)',
                            backgroundColor: '#0F172A',
                            color: '#F8FAFC',
                            fontSize: 12,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="probability"
                          stroke={chartAccent}
                          strokeWidth={2.5}
                          fill="url(#prAreaGrad)"
                          dot={{ r: 5, fill: chartAccent, stroke: '#FFFFFF', strokeWidth: 2 }}
                          activeDot={{ r: 7, fill: chartActiveDot, stroke: '#FFFFFF', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.08]">
                    {[...history].reverse().map((item, idx, arr) => {
                      const prev = arr[idx + 1];
                      const diff = prev ? item.probability - prev.probability : null;
                      return (
                        <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                              {new Date(item.createdAtMs).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                              CGPA {item.inputs.cgpa} · Backlogs {item.inputs.backlogs} · Eligible{' '}
                              {item.eligibleCount}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {diff !== null && diff !== 0 && (
                              <span
                                className={`text-xs font-semibold tabular-nums inline-flex items-center gap-0.5 ${
                                  diff > 0
                                    ? 'text-[#059669] dark:text-[#34D399]'
                                    : 'text-[#D97706] dark:text-[#FBBF24]'
                                }`}
                              >
                                {diff > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {diff > 0 ? `+${diff}%` : `${diff}%`}
                              </span>
                            )}
                            <span
                              className={`text-[20px] font-bold tabular-nums ${
                                item.probability >= 70
                                  ? 'text-[#059669] dark:text-[#34D399]'
                                  : item.probability >= 40
                                    ? 'text-[#2563EB] dark:text-[#2DD4BF]'
                                    : 'text-[#D97706] dark:text-[#FBBF24]'
                              }`}
                            >
                              {item.probability}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
