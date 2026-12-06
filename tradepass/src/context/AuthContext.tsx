'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type UserRole = 'owner' | 'foreman';

interface UserProfile {
  role?: UserRole;
  ownerId?: string;
  companyId?: string;
  tier?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isForeman: boolean;
  targetOwnerId: string | null;
  tier: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  role: 'owner',
  isForeman: false,
  targetOwnerId: null,
  tier: null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole>('owner');
  const [targetOwnerId, setTargetOwnerId] = useState<string | null>(null);
  const [tier, setTier] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setRole('owner');
        setTargetOwnerId(null);
        setTier(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
        const profile = userSnap.exists() ? (userSnap.data() as UserProfile) : {};

        if (profile.role === 'foreman' && profile.ownerId) {
          // Check parent Enterprise account tier if available
          const ownerSnap = await getDoc(doc(db, 'users', profile.ownerId));
          const ownerData = ownerSnap.exists() ? ownerSnap.data() : null;
          const parentTier = ownerData?.tier ?? profile.tier ?? null;

          setRole('foreman');
          setTargetOwnerId(profile.ownerId);
          setTier(parentTier);
        } else {
          setRole('owner');
          setTargetOwnerId(currentUser.uid);
          setTier(profile.tier ?? null);
        }
      } catch (error) {
        console.error('Error loading user profile role:', error);
        setRole('owner');
        setTargetOwnerId(currentUser.uid);
        setTier(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const isForeman = role === 'foreman';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        isForeman,
        targetOwnerId,
        tier,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);