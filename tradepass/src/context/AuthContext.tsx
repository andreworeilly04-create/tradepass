'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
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
  canSwitchToForeman: boolean;
  targetOwnerId: string | null;
  exitForemanView: () => void;
  enterForemanView: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  role: 'owner',
  isForeman: false,
  canSwitchToForeman: false,
  targetOwnerId: null,
  exitForemanView: () => {},
  enterForemanView: () => {},
});

const FOREMAN_EXIT_STORAGE_KEY = 'tradepass_exit_foreman_view';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole>('owner');
  const [targetOwnerId, setTargetOwnerId] = useState<string | null>(null);
  const [matchedEnterpriseOwnerId, setMatchedEnterpriseOwnerId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setRole('owner');
        setTargetOwnerId(null);
        setMatchedEnterpriseOwnerId(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const normalizedEmail = currentUser.email?.trim().toLowerCase();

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
              setMatchedEnterpriseOwnerId(matchingOwner.id);

              const hasExited =
                typeof window !== 'undefined' &&
                sessionStorage.getItem(FOREMAN_EXIT_STORAGE_KEY) === 'true';

              if (hasExited) {
                setRole('owner');
                setTargetOwnerId(currentUser.uid);
              } else {
                setRole('foreman');
                setTargetOwnerId(matchingOwner.id);
              }
              return;
            }
          } catch (foremanErr) {
            console.error('Foreman lookup query failed:', foremanErr);
          }
        }

        setMatchedEnterpriseOwnerId(null);
        setRole('owner');
        setTargetOwnerId(currentUser.uid);
      } catch (err) {
        console.error('Error resolving auth role:', err);
        setMatchedEnterpriseOwnerId(null);
        setRole('owner');
        setTargetOwnerId(currentUser.uid);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const exitForemanView = () => {
    if (!user) return;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(FOREMAN_EXIT_STORAGE_KEY, 'true');
    }
    setRole('owner');
    setTargetOwnerId(user.uid);
  };

  const enterForemanView = () => {
    if (!matchedEnterpriseOwnerId) return;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(FOREMAN_EXIT_STORAGE_KEY);
    }
    setRole('foreman');
    setTargetOwnerId(matchedEnterpriseOwnerId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        isForeman: role === 'foreman',
        canSwitchToForeman: Boolean(matchedEnterpriseOwnerId),
        targetOwnerId,
        exitForemanView,
        enterForemanView,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);