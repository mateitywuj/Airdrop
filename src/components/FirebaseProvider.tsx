import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  isVerifiedAdminUser,
  testConnection,
} from '../firebase';
import { upsertUserProfile } from '../services/wardDb';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  dbConnected: boolean;
  authError: string | null;
  firebaseConfigured: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  isAdmin: false,
  dbConnected: false,
  authError: null,
  firebaseConfigured: false,
  signInWithGoogle: async () => null,
  signOutUser: async () => {},
  clearAuthError: () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthReady(true);
      return;
    }

    let active = true;
    testConnection().then((ok) => {
      if (active) setDbConnected(ok);
    });

    const firestore = db;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        let adminAllowed = isVerifiedAdminUser(nextUser);
        if (!adminAllowed) {
          try {
            const adminSnap = await getDoc(doc(firestore, 'admins', nextUser.uid));
            adminAllowed = adminSnap.exists();
          } catch {
            adminAllowed = false;
          }
        }
        if (active) setIsAdmin(adminAllowed);

        upsertUserProfile(nextUser).catch((err) => {
          console.warn('Could not sync user profile:', err);
        });
      } else {
        setIsAdmin(false);
      }
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    if (!auth || !isFirebaseConfigured) {
      setAuthError('Cloud sign-in is being restored. Please complete Firebase setup.');
      return null;
    }
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google sign-in could not be completed.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(message);
      }
      return null;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    if (auth) {
      await signOut(auth);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      dbConnected,
      authError,
      firebaseConfigured: isFirebaseConfigured,
      signInWithGoogle,
      signOutUser,
      clearAuthError: () => setAuthError(null),
    }),
    [user, authReady, isAdmin, dbConnected, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
