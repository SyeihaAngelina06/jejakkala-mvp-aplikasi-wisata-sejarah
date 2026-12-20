/**
 * Status login global (Firebase Authentication, seperti Acara 4).
 */
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { ref, serverTimestamp, set } from 'firebase/database';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { getDb, getFirebaseAuth } from './firebase';

type AuthContextValue = {
  user: User | null;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (u) => {
      setUser(u);
      setInitializing(false);
    });
    return unsubscribe;
  }, []);

  const value: AuthContextValue = {
    user,
    initializing,
    async signIn(email, password) {
      await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
    },
    async signUp(name, email, password) {
      const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      // Profil awal pemain di Realtime Database
      await set(ref(getDb(), `users/${cred.user.uid}`), {
        displayName: name.trim(),
        email: email.trim(),
        points: 0,
        createdAt: serverTimestamp(),
      });
      setUser({ ...cred.user, displayName: name.trim() } as User);
    },
    async signOut() {
      await firebaseSignOut(getFirebaseAuth());
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}

/** Ubah kode error Firebase menjadi pesan yang jelas */
export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Masuk dengan email tersebut.';
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter.';
    case 'auth/network-request-failed':
      return 'Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    default:
      return (error as Error)?.message ?? 'Terjadi kesalahan. Coba lagi.';
  }
}
