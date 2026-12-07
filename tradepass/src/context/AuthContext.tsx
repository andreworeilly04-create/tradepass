'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type UserRole = 'owner' | 'foreman';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isForeman: boolean;
  targetOwnerId: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  role: 'owner',
  isForeman: false,
  targetOwnerId: null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole>('owner');
  const [targetOwnerId, setTargetOwnerId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setRole('owner');
        setTargetOwnerId(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const normalizedEmail = currentUser.email?.trim().toLowerCase();

        // 1. Check if this user is an authorized foreman on an active/trialing Multi-Crew Enterprise account
        if (normalizedEmail) {
          try {
            const foremanQuery = query(
              collection(db, 'users'),
              where('foremanEmails', 'array-contains', normalizedEmail),
              where('subscriptionStatus', 'in', ['active', 'trialing'])
            );
            const foremanSnaps = await getDocs(foremanQuery);

            const matchingOwner = foremanSnaps.docs.find((d) => {
              const data = d.data();
              const tier = String(data?.planTier || '').toLowerCase();
              const isEnt =
                tier.includes('enterprise') || tier.includes('multi-crew');
              const active =
                data?.subscriptionStatus === 'active' ||
                data?.subscriptionStatus === 'trialing';
              return isEnt && active;
            });

            if (matchingOwner) {
              setRole('foreman');
              setTargetOwnerId(matchingOwner.id);
              return;
            }
          } catch (foremanErr) {
            console.error('Foreman lookup query failed:', foremanErr);
          }
        }

        // 2. Otherwise fall back to owner view for the signed-in user
        const ownDocSnap = await getDoc(doc(db, 'users', currentUser.uid));
        const ownData = ownDocSnap.exists() ? ownDocSnap.data() : null;
        void ownData;

        setRole('owner');
        setTargetOwnerId(currentUser.uid);
      } catch (err) {
        console.error('Error resolving auth role:', err);
        setRole('owner');
        setTargetOwnerId(currentUser.uid);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        isForeman: role === 'foreman',
        targetOwnerId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);