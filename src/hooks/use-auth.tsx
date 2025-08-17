
'use client'

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { auth, db } from '@/lib/firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import type { User } from '@/lib/data';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  userData: User | null;
  logout: () => Promise<void>;
  userId: string | null;
  updateUserData: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userData: null,
  logout: async () => {},
  userId: null,
  updateUserData: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setLoading(true);
      if (user) {
        setUser(user);
        setUserId(user.uid);
        
        // Listen for changes to the user's document
        const userDocRef = doc(db, 'users', user.uid);
        const unsubFromDoc = onSnapshot(userDocRef, (doc) => {
          if (doc.exists()) {
            setUserData(doc.data() as User);
          } else {
            // User is authenticated, but profile doesn't exist yet.
            // Let the profile-setup page handle creation.
            setUserData(null);
            if (window.location.pathname !== '/profile-setup') {
              router.push('/profile-setup');
            }
          }
          setLoading(false);
        });

        // Detach the listener when the auth state changes
        return () => unsubFromDoc();

      } else {
        setUser(null);
        setUserId(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const logout = async () => {
    await signOut(auth);
    router.push('/login');
  };
  
  const updateUserData = async (data: Partial<User>) => {
    if (userId) {
        const userDocRef = doc(db, 'users', userId);
        // This will create the document if it doesn't exist, or merge if it does.
        await setDoc(userDocRef, data, { merge: true });
        // The onSnapshot listener will update the local state automatically.
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, userData, logout, userId, updateUserData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
