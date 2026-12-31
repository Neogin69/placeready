import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdmin,
  createUserProfile,
  deleteAllUserData,
  fetchUserProfile,
  saveUserPredictionInputs,
  updateUserProfileDetails,
} from '../lib/firestoreService';
import type { BranchCode, PredictionInput, UserProfile } from '../lib/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  completeProfile: (data: {
    name: string;
    college: string;
    branch: BranchCode;
    graduationYear: number;
  }) => Promise<void>;
  editProfile: (data: {
    name: string;
    college: string;
    branch: BranchCode;
    graduationYear: number;
  }) => Promise<void>;
  persistInputs: (inputs: PredictionInput) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Use a password of at least 6 characters.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Allow pop-ups for this site and try Google sign-in again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method, or continue with Google.';
    case 'auth/requires-recent-login':
      return 'For your security, sign out and sign back in before deleting your account.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadUserState = useCallback(async (current: User | null) => {
    if (!current) {
      setProfile(null);
      setIsAdmin(false);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const [prof, adminFlag] = await Promise.all([
        fetchUserProfile(current.uid).catch(() => null),
        checkIsAdmin(current.uid),
      ]);
      setProfile(prof);
      setIsAdmin(adminFlag);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
      void loadUserState(current);
    });
    return unsubscribe;
  }, [loadUserState]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerEmail = useCallback(async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const completeProfile = useCallback(
    async (data: { name: string; college: string; branch: BranchCode; graduationYear: number }) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      const created = await createUserProfile(
        auth.currentUser.uid,
        auth.currentUser.email ?? 'student@example.com',
        data,
      );
      setProfile(created);
    },
    [],
  );

  const editProfile = useCallback(
    async (data: { name: string; college: string; branch: BranchCode; graduationYear: number }) => {
      if (!auth.currentUser) throw new Error('Please sign in first.');
      await updateUserProfileDetails(auth.currentUser.uid, data);
      setProfile((prev) => (prev ? { ...prev, ...data } : prev));
    },
    [],
  );

  const persistInputs = useCallback(async (inputs: PredictionInput) => {
    if (!auth.currentUser) return;
    await saveUserPredictionInputs(auth.currentUser.uid, inputs);
    setProfile((prev) => (prev ? { ...prev, savedInputs: inputs } : prev));
  }, []);

  const deleteAccount = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) throw new Error('Please sign in first.');
    await deleteAllUserData(current.uid);
    await deleteUser(current);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadUserState(auth.currentUser);
  }, [loadUserState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isAdmin,
      authReady,
      profileLoading,
      signInEmail,
      registerEmail,
      signInGoogle,
      resetPassword,
      logout,
      completeProfile,
      editProfile,
      persistInputs,
      deleteAccount,
      refreshProfile,
    }),
    [
      user,
      profile,
      isAdmin,
      authReady,
      profileLoading,
      signInEmail,
      registerEmail,
      signInGoogle,
      resetPassword,
      logout,
      completeProfile,
      editProfile,
      persistInputs,
      deleteAccount,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
