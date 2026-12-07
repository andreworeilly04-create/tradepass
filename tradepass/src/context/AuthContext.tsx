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
        const ownDocSnap = await getDoc(doc(db, 'users', currentUser.uid));
        const ownData = ownDocSnap.exists() ? ownDocSnap.data() : null;

        // If the user already has an active subscription on their own account, treat as owner
        const ownStatus = ownData?.subscriptionStatus;
        if (ownStatus === 'active' || ownStatus === 'trialing') {
          setRole('owner');
          setTargetOwnerId(currentUser.uid);
          setLoading(false);
          return;
        }

        // Check if this user's email is listed in an Enterprise account's foremanEmails
        const normalizedEmail = currentUser.email?.trim().toLowerCase();
        if (normalizedEmail) {
          const foremanQuery = query(
            collection(db, 'users'),
            where('foremanEmails', 'array-contains', normalizedEmail)
          );
          const foremanSnaps = await getDocs(foremanQuery);

          const matchingOwner = foremanSnaps.docs.find((d) => {
            const data = d.data();
            const tier = String(data?.planTier || '').toLowerCase();
            const isEnt = tier.includes('enterprise') || tier.includes('multi-crew');
            const active =
              data?.subscriptionStatus === 'active' ||
              data?.subscriptionStatus === 'trialing';
            return isEnt && active;
          });

          if (matchingOwner) {
            setRole('foreman');
            setTargetOwnerId(matchingOwner.id);
            setLoading(false);
            return;
          }
        }

        setRole('owner');
        setTargetOwnerId(currentUser.uid);
      } catch (err) {
        console.error('Error resolving foreman role:', err);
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