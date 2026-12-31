import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState, type FormEvent } from 'react';
import firebaseConfig from '../../firebase-applet-config.json';
import { mapAuthError, useAuth } from '../context/AuthContext';
import { useGsapPage } from '../lib/useGsapMotion';

type AuthMode = 'login' | 'register' | 'forgot';

interface AuthViewProps {
  onSuccess: () => void;
}

const AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

export function AuthView({ onSuccess }: AuthViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const { signInEmail, registerEmail, signInGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [emailProviderDisabled, setEmailProviderDisabled] = useState(false);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setFieldErrors({});
    setFormError('');
    setEmailProviderDisabled(false);
    setNotice('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');
    setEmailProviderDisabled(false);
    setNotice('');

    const errs: Record<string, string> = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = 'Enter a valid email address.';
    }

    if (mode !== 'forgot') {
      if (password.length < 6) {
        errs.password = 'Password must be at least 6 characters.';
      }
    }

    if (mode === 'register' && password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInEmail(trimmedEmail, password);
        onSuccess();
      } else if (mode === 'register') {
        await registerEmail(trimmedEmail, password);
        onSuccess();
      } else {
        await resetPassword(trimmedEmail);
        setNotice('Reset link sent. Check your inbox and spam folder.');
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setEmailProviderDisabled(true);
      } else {
        setFormError(mapAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setFormError('');
    setEmailProviderDisabled(false);
    setFieldErrors({});
    setNotice('');
    setSubmitting(true);
    try {
      await signInGoogle();
      onSuccess();
    } catch (err) {
      setFormError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    mode === 'login'
      ? 'Sign in'
      : mode === 'register'
        ? 'Create your account'
        : 'Reset password';

  const subtitle =
    mode === 'login'
      ? 'Open your placement dashboard and saved history.'
      : mode === 'register'
        ? 'Start tracking your campus placement readiness.'
        : 'Enter your email and we will send a reset link.';

  return (
    <main ref={rootRef} className="min-h-[calc(100dvh-64px)] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-[430px]">
        <div data-gsap="card" className="glass-card rounded-[24px] p-7 sm:p-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative"
            >
              <h1 className="text-[28px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white mb-1.5">
                {heading}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-7">{subtitle}</p>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu.in"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
                  )}
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
                    />
                    {fieldErrors.password && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-confirm"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Confirm password
                    </label>
                    <input
                      id="auth-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.07] text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 border border-transparent focus:border-[#2563EB] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
                    />
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                )}

                {emailProviderDisabled && (
                  <div
                    role="alert"
                    className="rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.07] p-3.5 text-xs leading-relaxed text-slate-900 dark:text-white space-y-1.5"
                  >
                    <p className="font-semibold">Email/Password sign-in isn&apos;t turned on yet.</p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Use <span className="font-semibold">Continue with Google</span> below, or enable Email/Password in{' '}
                      <a
                        href={AUTH_PROVIDERS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2563EB] dark:text-[#2DD4BF] hover:underline"
                      >
                        Firebase Console
                      </a>
                      .
                    </p>
                  </div>
                )}

                {formError && (
                  <p role="alert" className="text-xs leading-relaxed text-rose-600 dark:text-rose-400">
                    {formError}
                  </p>
                )}

                {notice && (
                  <p role="status" className="text-xs leading-relaxed text-[#059669] dark:text-[#34D399]">
                    {notice}
                  </p>
                )}

                <motion.button
                  type="submit"
                  data-gsap-hover="btn"
                  disabled={submitting}
                  whileTap={{ scale: 0.98 }}
                  className="pr-btn-primary w-full min-h-[48px] mt-2 rounded-full disabled:opacity-60 text-[15px] font-semibold cursor-pointer"
                >
                  {submitting
                    ? 'Please wait…'
                    : mode === 'login'
                      ? 'Sign in'
                      : mode === 'register'
                        ? 'Create account'
                        : 'Send reset link'}
                </motion.button>
              </form>

              {mode !== 'forgot' && (
                <>
                  <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                    <div className="h-px flex-1 bg-slate-900/[0.08] dark:bg-white/[0.1]" />
                    <span>or</span>
                    <div className="h-px flex-1 bg-slate-900/[0.08] dark:bg-white/[0.1]" />
                  </div>

                  <motion.button
                    type="button"
                    disabled={submitting}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleGoogle}
                    className="w-full min-h-[46px] rounded-full border border-slate-900/[0.12] dark:border-white/[0.15] text-[15px] font-medium text-slate-900 dark:text-white hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06] transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </motion.button>
                </>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                {mode === 'login' && (
                  <>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="min-h-[44px] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Create an account
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="min-h-[44px] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </>
                )}
                {mode === 'register' && (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="min-h-[44px] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Already have an account? Sign in
                  </button>
                )}
                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="min-h-[44px] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Back to sign in
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
