import { MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminView } from './components/AdminView';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FlutedBackdrop } from './components/FlutedBackdrop';
import { HomeView } from './components/HomeView';
import { LandingView } from './components/LandingView';
import { BottomTabBar, TopNav, type AppRoute } from './components/Navigation';
import { PredictWizard } from './components/PredictWizard';
import { ProfileSetupView } from './components/ProfileSetupView';
import { ProfileView } from './components/ProfileView';
import { ResultView } from './components/ResultView';
import { PageBootLoader } from './components/Skeletons';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  fetchCompanies,
  fetchPredictionHistory,
  savePredictionRecord,
} from './lib/firestoreService';
import { matchCompanies } from './lib/matching';
import { generateSuggestions } from './lib/suggestions';
import type {
  Company,
  PredictionInput,
  PredictionRecord,
  PredictionResponse,
} from './lib/types';

function PlaceReadyApp() {
  const { user, profile, isAdmin, authReady, profileLoading, persistInputs } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companiesError, setCompaniesError] = useState('');

  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [lastInput, setLastInput] = useState<PredictionInput | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictError, setPredictError] = useState('');
  const [predictFieldErrors, setPredictFieldErrors] = useState<Record<string, string>>({});

  // Honor ?autostart=1 for quick entry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && route === 'landing') {
      setRoute(user ? 'home' : 'auth');
    }
  }, [user, route]);

  // Route signed-in users cleanly to Home (or Profile Setup on first login)
  useEffect(() => {
    if (!authReady || profileLoading) return;
    if (user && !profile && route !== 'landing' && route !== 'setup') {
      setRoute('setup');
    } else if (user && profile && (route === 'auth' || route === 'setup')) {
      setRoute('home');
    } else if (!user && (route === 'setup' || route === 'home' || route === 'profile' || route === 'admin')) {
      setRoute('auth');
    } else if (user && !isAdmin && route === 'admin') {
      setRoute('home');
    }
  }, [authReady, profileLoading, user, profile, isAdmin, route]);

  const loadCompanies = useCallback(async () => {
    if (!user) return;
    setCompaniesLoading(true);
    setCompaniesError('');
    try {
      const list = await fetchCompanies();
      setCompanies(list);
    } catch (err) {
      setCompaniesError(
        err instanceof Error ? err.message : 'Unable to fetch company records right now.',
      );
    } finally {
      setCompaniesLoading(false);
    }
  }, [user]);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const records = await fetchPredictionHistory(user.uid);
      setHistory(records);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'Could not load prediction history.',
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadCompanies();
      void loadHistory();
    } else if (authReady && !user) {
      setCompanies([]);
      setHistory([]);
    }
  }, [authReady, user, loadCompanies, loadHistory]);

  const matchResult = useMemo(() => {
    if (!lastInput || !user) return null;
    return matchCompanies(companies, lastInput, profile?.branch ?? 'CSE');
  }, [companies, lastInput, user, profile?.branch]);

  const suggestions = useMemo(() => {
    if (!prediction) return [];
    const fallbackMatch =
      matchResult ?? {
        eligible: [],
        almostThere: [],
        blocked: [],
        activeCompanyCount: 0,
        skippedInactiveCount: 0,
        blockedOnlyByStaticMarks: false,
        topBlockers: [],
        noCutoffAlternatives: [],
      };
    return generateSuggestions(prediction, fallbackMatch);
  }, [prediction, matchResult]);

  const handlePredictSubmit = async (inputs: PredictionInput) => {
    setPredicting(true);
    setPredictError('');
    setPredictFieldErrors({});
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs),
      });
      const body = (await res.json()) as PredictionResponse & {
        error?: string;
        fields?: Record<string, string>;
      };

      if (!res.ok) {
        setPredictError(body.error ?? 'Could not compute estimate.');
        if (body.fields) setPredictFieldErrors(body.fields);
        return;
      }

      setLastInput(inputs);
      setPrediction(body);
      setRoute('result');

      if (user && profile) {
        const computedMatch = matchCompanies(companies, inputs, profile.branch);
        await Promise.allSettled([
          persistInputs(inputs),
          savePredictionRecord(user.uid, {
            inputs,
            probability: body.probability,
            isDemo: body.isDemo,
            eligibleCount: computedMatch.eligible.length,
            almostThereCount: computedMatch.almostThere.length,
            topFactor: body.factors[0]?.label,
          }),
        ]);
        void loadHistory();
      }
    } catch {
      setPredictError('Network error while contacting the prediction server. Please try again.');
    } finally {
      setPredicting(false);
    }
  };

  if (!authReady) {
    return <PageBootLoader />;
  }

  const isHeroBackdrop = route === 'landing' || route === 'auth' || route === 'setup';

  return (
    <div className="relative min-h-dvh text-slate-900 dark:text-slate-100 transition-colors">
      <FlutedBackdrop intense={isHeroBackdrop} />
      <div className="relative z-10 min-h-dvh">
      <TopNav
        route={route}
        onNavigate={setRoute}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        hasResult={Boolean(prediction)}
      />

      {route === 'landing' && (
        <LandingView
          onStart={() => {
            if (!user) {
              setRoute('auth');
            } else if (!profile) {
              setRoute('setup');
            } else {
              setRoute('home');
            }
          }}
        />
      )}

      {route === 'auth' && (
        <AuthView
          onSuccess={() => {
            setRoute(profile ? 'home' : 'setup');
          }}
        />
      )}

      {route === 'setup' && user && (
        <ProfileSetupView onComplete={() => setRoute('home')} />
      )}

      {route === 'home' && user && profile && (
        <HomeView
          profile={profile}
          userId={user.uid}
          history={history}
          latestPrediction={prediction}
          latestInput={lastInput}
          companies={companies}
          isAdmin={isAdmin}
          onStartPredict={() => setRoute('predict')}
          onOpenResult={() => setRoute('result')}
          onOpenProfile={() => setRoute('profile')}
          onOpenAdmin={() => setRoute('admin')}
        />
      )}

      {route === 'predict' && (
        <PredictWizard
          initialInputs={lastInput ?? profile?.savedInputs}
          onSubmit={handlePredictSubmit}
          submitting={predicting}
          serverError={predictError}
          serverFieldErrors={predictFieldErrors}
        />
      )}

      {route === 'result' && prediction && (
        <ResultView
          prediction={prediction}
          input={lastInput}
          matchResult={matchResult}
          companiesLoading={companiesLoading}
          companiesError={companiesError}
          suggestions={suggestions}
          onRecalculate={() => setRoute('predict')}
          onRetryCompanies={() => void loadCompanies()}
        />
      )}

      {route === 'profile' && user && (
        <ProfileView
          history={history}
          historyLoading={historyLoading}
          historyError={historyError}
          onUseSavedInputs={() => setRoute('predict')}
          onLoggedOut={() => {
            setPrediction(null);
            setLastInput(null);
            setHistory([]);
            setRoute('landing');
          }}
        />
      )}

      {route === 'admin' && user && isAdmin && (
        <AdminView
          companies={companies}
          loading={companiesLoading}
          onRefresh={loadCompanies}
        />
      )}

      {user && route !== 'setup' && route !== 'landing' && route !== 'auth' && (
        <BottomTabBar
          route={route}
          onNavigate={setRoute}
          isAdmin={isAdmin}
          hasResult={Boolean(prediction)}
        />
      )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <PlaceReadyApp />
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
