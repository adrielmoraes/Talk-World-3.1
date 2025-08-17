
'use client'

import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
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
    const fetchUserData = async (uid: string) => {
      setUserDataLoading(true);
      const userDocRef = doc(db, 'users', uid);
      try {
        const docSnap = await getDoc(userDocRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data() as User);
        } else {
          setUserData(null);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        setUserData(null);
      } finally {
        setUserDataLoading(false);
      }
    };
    
    if (userId) {
      fetchUserData(userId);
    } else {
      setUserData(null);
      setUserDataLoading(false);
    }
  }, [userId]);


  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserId(null);
    setUserData(null);
  };
  
  const updateUserData = async (data: Partial<User>) => {
    if (userId) {
        const userDocRef = doc(db, 'users', userId);
        await setDoc(userDocRef, data, { merge: true });
        // Manually update local state to avoid race conditions on redirect
        setUserData(prev => prev ? { ...prev, ...data } : data as User);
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
