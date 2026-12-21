import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { TASK_CONSTRAINTS } from '../types/task';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  displayName: string;
  email: string;
  photoURL: string;
  emailVerified: boolean;
  signInWithGoogle: () => Promise<string>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ name: string; needsVerification: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<string>;
  updateDisplayName: (name: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeDisplayName(raw: string, fallbackEmail?: string | null): string {
  const trimmed = raw.trim().slice(0, TASK_CONSTRAINTS.DISPLAY_NAME_MAX);
  if (trimmed.length >= TASK_CONSTRAINTS.DISPLAY_NAME_MIN) {
    return trimmed;
  }
  if (fallbackEmail) {
    const prefix = fallbackEmail.split('@')[0]?.trim().slice(0, 40);
    if (prefix) return prefix;
  }
  return 'TaskFlow User';
}

async function syncUserProfileDocument(user: User, preferredName?: string): Promise<void> {
  if (!user.emailVerified) return;

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const safeName = sanitizeDisplayName(
    preferredName ?? user.displayName ?? '',
    user.email,
  );
  const safeEmail = (user.email ?? '').trim().slice(0, 160);
  const safePhoto = (user.photoURL ?? '').trim().slice(0, 500);

  if (!safeEmail || safeEmail.length < 3) return;

  try {
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        photoURL: safePhoto,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = existing.data();
      const shouldUpdateName = data.displayName !== safeName;
      const shouldUpdatePhoto = data.photoURL !== safePhoto;
      if (shouldUpdateName || shouldUpdatePhoto) {
        await updateDoc(userRef, {
          ...(shouldUpdateName ? { displayName: safeName } : {}),
          ...(shouldUpdatePhoto ? { photoURL: safePhoto } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [verifiedTick, setVerifiedTick] = useState(0);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setNameOverride(null);
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        try {
          await syncUserProfileDocument(nextUser);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    setUser(credential.user);
    setNameOverride(null);
    if (credential.user.emailVerified) {
      await syncUserProfileDocument(credential.user);
    }
    return sanitizeDisplayName(credential.user.displayName ?? '', credential.user.email);
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cleanName = sanitizeDisplayName(name, email);
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      await updateProfile(credential.user, { displayName: cleanName });
      try {
        await sendEmailVerification(credential.user);
      } catch (err) {
        console.warn('Could not send verification email:', err);
      }
      setUser(credential.user);
      setNameOverride(cleanName);
      return { name: cleanName, needsVerification: !credential.user.emailVerified };
    },
    [],
  );

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password,
    );
    setUser(credential.user);
    setNameOverride(null);
    if (credential.user.emailVerified) {
      await syncUserProfileDocument(credential.user);
    }
    return sanitizeDisplayName(credential.user.displayName ?? '', credential.user.email);
  }, []);

  const updateDisplayName = useCallback(async (name: string) => {
    const current = auth.currentUser;
    if (!current) return;
    const cleanName = sanitizeDisplayName(name, current.email);
    await updateProfile(current, { displayName: cleanName });
    setNameOverride(cleanName);
    if (current.emailVerified) {
      await syncUserProfileDocument(current, cleanName);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || current.emailVerified) return;
    await sendEmailVerification(current);
  }, []);

  const refreshAuthUser = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    await reload(current);
    const refreshed = auth.currentUser;
    setVerifiedTick((t) => t + 1);
    if (refreshed && refreshed.emailVerified) {
      await refreshed.getIdToken(true);
      await syncUserProfileDocument(refreshed, nameOverride ?? undefined);
      setUser(refreshed);
      return true;
    }
    return false;
  }, [nameOverride]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setNameOverride(null);
  }, []);

  const displayName = user
    ? sanitizeDisplayName(nameOverride ?? user.displayName ?? '', user.email)
    : 'Guest';
  const email = user?.email ?? 'Not signed in';
  const photoURL = user?.photoURL ?? '';
  // Reference verifiedTick so consumers re-render after reload()
  const emailVerified = verifiedTick >= 0 && Boolean(user?.emailVerified);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        displayName,
        email,
        photoURL,
        emailVerified,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        updateDisplayName,
        resendVerificationEmail,
        refreshAuthUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
