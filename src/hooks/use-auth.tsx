
'use client'

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { auth, db } from '@/lib/firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { User } from '@/lib/data';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  userData: User | null;
  setUser: (user: FirebaseUser | null) => void;
  logout: () => Promise<void>;
  userId: string | null;
  updateUserData: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userData: null,
  setUser: () => {},
  logout: async () => {},
  userId: null,
  updateUserData: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userData, setUserData] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      if (user) {
        setUser(user);
        setUserId(user.uid);
        
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          setUserData(userDoc.data() as User);
        } else {
          // If the user doc does not exist, userData will be null.
          // The app will redirect to /profile-setup where the document will be created.
          setUserData(null);
        }
      } else {
        setUser(null);
        setUserId(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await signOut(auth);
  };
  
  const updateUserData = async (data: Partial<User>) => {
    if (userId) {
        const userDocRef = doc(db, 'users', userId);
        // This will create the document if it doesn't exist, or merge if it does.
        await setDoc(userDocRef, data, { merge: true });

        // Update local state immediately after writing to Firestore
        setUserData(prevData => ({ ...(prevData as User), ...data }));
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, userData, setUser, logout, userId, updateUserData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
