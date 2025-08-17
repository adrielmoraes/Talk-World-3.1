
'use client'

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { auth, db } from '@/lib/firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { User } from '@/lib/data';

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
          // Create a new profile for a new user if it doesn't exist
          const newUserProfile: User = {
            id: user.uid,
            name: user.displayName || '',
            avatar: user.photoURL || `https://placehold.co/100x100.png?text=${(user.displayName || 'U').charAt(0)}`,
            language: 'en',
            languageFullName: 'English',
            gender: 'unspecified',
            age: undefined,
          };
          try {
            await setDoc(userDocRef, newUserProfile);
            setUserData(newUserProfile);
          } catch (error) {
              console.error("Failed to create new user document:", error);
          }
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
    setUser(null);
    setUserId(null);
    setUserData(null);
  };
  
  const updateUserData = async (data: Partial<User>) => {
    if (userId) {
        const userDocRef = doc(db, 'users', userId);
        await setDoc(userDocRef, data, { merge: true });
        // Update local state by fetching the latest merged data from the server
        // This ensures the local state is always consistent with the database.
        const updatedDoc = await getDoc(userDocRef);
        if (updatedDoc.exists()) {
            setUserData(updatedDoc.data() as User);
        }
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
