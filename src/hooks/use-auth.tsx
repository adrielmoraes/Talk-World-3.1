
'use client'

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { auth, db } from '@/lib/firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import type { User } from '@/lib/data';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  userData: User | null;
  userDataLoading: boolean;
  logout: () => Promise<void>;
  userId: string | null;
  updateUserData: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userData: null,
  userDataLoading: true,
  logout: async () => {},
  userId: null,
  updateUserData: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [userDataLoading, setUserDataLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      setUserId(authUser?.uid || null);
      setLoading(false); // Auth loading is done
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (userId) {
      setUserDataLoading(true);
      const userDocRef = doc(db, 'users', userId);
      const unsubscribe = onSnapshot(userDocRef, (doc) => {
        if (doc.exists()) {
          setUserData(doc.data() as User);
        } else {
          setUserData(null);
        }
        setUserDataLoading(false); // User data loading is done
      });
      return () => unsubscribe();
    } else {
      // Not logged in, so no user data to load
      setUserData(null);
      setUserDataLoading(false);
    }
  }, [userId]);


  const logout = async () => {
    await signOut(auth);
    // State will clear via onAuthStateChanged listener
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
    <AuthContext.Provider value={{ user, loading, userData, userDataLoading, logout, userId, updateUserData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
