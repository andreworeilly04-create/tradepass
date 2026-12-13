'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import {
  Check,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertTriangle,
  X,
} from 'lucide-react';
import CheckoutForm from '@/components/CheckoutForm';

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null;

const TIERS = [
  {
    id: 'free',
    isFree: true,
    name: 'Free',
    price: '$0',
    workers: 'Up to 2 workers',
    features: [
      'Up to 2 Worker Profiles',
      'Automated 30, 15, 7 & 1-Day Email Alerts',
      'Internal Credential & Roster Tracking',
      'Shareable GC Public Passport Link',
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_STRIPE_STANDARD_PRICE_ID || '',
    isFree: false,
    name: 'Standard Crew',
    price: '$49',
    workers: 'Up to 10 workers',
    features: [
      'Up to 10 Worker Profiles',
      'Automated 30, 15, 7 & 1-Day Email Alerts',
      'Internal Credential & Roster Tracking',
      'Shareable GC Public Passport Link',
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || '',
    isFree: false,
    name: 'Crew Pro',
    price: '$79',
    workers: 'Up to 25 workers',
    popular: true,
    features: [
      'Up to 25 Workers',
      'Automated 30, 15, 7 & 1-Day Email Alerts',
      'Shareable GC Public Passport Link',
      'Itemized Compliance Digest Reports',
    ],
  },
  {
    id: process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID || '',
    isFree: false,
    name: 'Multi-Crew Enterprise',
    price: '$149',
    workers: 'Unlimited workers',
    features: [
      'Unlimited Workers & Staff',
      'Automated 30, 15, 7 & 1-Day Email Alerts',
      'Foreman Accounts (Foreman View & Alerts)',
      'Custom Company Branding on Passports',
    ],
  },
];

interface UserProfile {
  companyName?: string;
  email?: string;
  planTier?: string;
  maxWorkers?: number;
  subscriptionStatus?: string;
  subscriptionId?: string | null;
  cancelAtPeriodEnd?: boolean;
}

function isValidIntentClientSecret(secret: unknown): secret is string {
  return (
    typeof secret === 'string' &&
    (secret.startsWith('pi_') || secret.startsWith('seti_'))
  );
}

function getPriceIdForPlanTier(planTier?: string): string | null {
  if (!planTier) return null;
  const normalized = planTier.toLowerCase();

  if (normalized === 'free' || normalized.includes('free')) {
    return 'free';
  }

  if (
    (normalized.includes('enterprise') || normalized.includes('multi')) &&
    TIERS[3].id
  ) {
    return TIERS[3].id;
  }

  if (normalized.includes('pro') && TIERS[2].id) {
    return TIERS[2].id;
  }

  if (normalized.includes('standard') && TIERS[1].id) {
    return TIERS[1].id;
  }

  return null;
}

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tierParam = searchParams.get('tier');

  const getInitialPriceId = () => {
    if (tierParam === 'free') return 'free';
    if (tierParam === 'standard' && TIERS[1].id) return TIERS[1].id;
    if (tierParam === 'pro' && TIERS[2].id) return TIERS[2].id;
    if (tierParam === 'enterprise' && TIERS[3].id) return TIERS[3].id;
    return 'free';
  };

  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPriceId, setSelectedPriceId] = useState(getInitialPriceId());
  const [clientSecret, setClientSecret] = useState('');
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isLoggedInUser, setIsLoggedInUser] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [activeSubscriptionId, setActiveSubscriptionId] = useState<
    string | undefined
  >(undefined);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        setIsLoggedInUser(true);
        setEmail(currentUser.email || '');
        setUserId(currentUser.uid);
        setProfileLoading(true);

        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userSnap = await getDoc(userDocRef);

          if (userSnap.exists()) {
            const data = userSnap.data() as UserProfile;
            setProfile(data);
            setActiveSubscriptionId(data.subscriptionId || undefined);

            if (data.companyName) {
              setCompanyName(data.companyName);
            }

            const currentTierPriceId = getPriceIdForPlanTier(data.planTier);
            if (!tierParam && currentTierPriceId) {
              setSelectedPriceId(currentTierPriceId);
            }
          } else {
            setProfile({});
          }
        } catch (err) {
          console.error('Failed to load user profile:', err);
          setProfile({});
        } finally {
          setProfileLoading(false);
        }
      } else {
        setIsLoggedInUser(false);
        setProfile(null);
        setActiveSubscriptionId(undefined);
        setProfileLoading(false);
      }
    });

    return () => unsubscribe();
  }, [tierParam]);

  const handleBackFromCheckout = () => {
    setClientSecret('');
    setError('');
    setInfoMessage('');
    const currentTierPriceId = getPriceIdForPlanTier(profile?.planTier);
    if (currentTierPriceId) {
      setSelectedPriceId(currentTierPriceId);
    }
  };

  const processCheckoutOrTierChange = async () => {
    setShowConfirmModal(false);
    setLoading(true);
    setError('');
    setInfoMessage('');

    try {
      let uid = auth.currentUser?.uid;

      if (!uid) {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        uid = userCredential.user.uid;
      }

      setUserId(uid);

      // Free tier activation without Stripe checkout
      if (selectedPriceId === 'free') {
        const existingSubId = activeSubscriptionId || profile?.subscriptionId;

        if (existingSubId) {
          const cancelRes = await fetch('/api/cancel-subscription', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              subscriptionId: existingSubId,
              uid,
              immediate: true,
            }),
          });

          if (!cancelRes.ok) {
            const cancelData = await cancelRes.json().catch(() => ({}));
            throw new Error(
              cancelData.error ||
                'Unable to cancel active paid subscription before switching to Free.'
            );
          }
        }

        await setDoc(
          doc(db, 'users', uid),
          {
            email: email.trim().toLowerCase(),
            companyName: companyName.trim(),
            planTier: 'Free',
            maxWorkers: 2,
            subscriptionStatus: 'active',
            subscriptionId: null,
            cancelAtPeriodEnd: false,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        setActiveSubscriptionId(undefined);
        setProfile((prev) => ({
          ...(prev || {}),
          planTier: 'Free',
          maxWorkers: 2,
          subscriptionStatus: 'active',
          subscriptionId: null,
          cancelAtPeriodEnd: false,
        }));

        router.push('/dashboard');
        return;
      }

      const isCurrentlyOnFree =
        (profile?.planTier || '').toLowerCase() === 'free';

      const res = await fetch('/api/create-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          companyName,
          priceId: selectedPriceId,
          uid,
          subscriptionId: isCurrentlyOnFree
            ? undefined
            : activeSubscriptionId || profile?.subscriptionId || undefined,
        }),
      });

      const data = await res.json();

      if (data.subscriptionId) {
        setActiveSubscriptionId(data.subscriptionId);
      }

      if (!res.ok) {
        throw new Error(
          data.error || 'Failed to initialize subscription.'
        );
      }

      if (isValidIntentClientSecret(data.clientSecret)) {
        setClientSecret(data.clientSecret);
        return;
      }

      if (data.isNoChange) {
        setInfoMessage(
          'You are already subscribed to this tier. Select a different plan to switch tiers, or return to your dashboard.'
        );
        return;
      }

      if (data.isDowngrade || data.isNoPaymentRequired) {
        router.push('/dashboard');
        return;
      }

      setError(
        data.error ||
          'Payment confirmation could not be generated. Please try again.'
      );
    } catch (err: any) {
      console.error('Checkout initialization error:', err);
      setError(err.message || 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedPriceId !== 'free' && !stripePromise) {
      setError('Stripe publishable key is not configured.');
      return;
    }

    if (isLoggedInUser && profileLoading) {
      setError(
        'Loading your account details. Please wait a second and try again.'
      );
      return;
    }

    if (
      !email ||
      (!isLoggedInUser && !password) ||
      !companyName ||
      !selectedPriceId
    ) {
      setError('Please fill in all required fields and select a plan tier.');
      return;
    }

    if (isLoggedInUser) {
      const currentTierPriceId = getPriceIdForPlanTier(profile?.planTier);
      const hasActiveMatchingTier =
        currentTierPriceId &&
        currentTierPriceId === selectedPriceId &&
        (selectedPriceId === 'free' || profile?.subscriptionStatus === 'active');

      if (hasActiveMatchingTier) {
        setError('');
        setInfoMessage(
          'You are already subscribed to this tier. Select a different plan to switch tiers, or return to your dashboard.'
        );
        return;
      }

      setError('');
      setInfoMessage('');
      setShowConfirmModal(true);
      return;
    }

    await processCheckoutOrTierChange();
  };

  const selectedTierObj = TIERS.find(
    (tier) => tier.id && tier.id === selectedPriceId
  );

  const currentTierPriceId = getPriceIdForPlanTier(profile?.planTier);
  const currentTierObj = TIERS.find(
    (tier) => tier.id && tier.id === currentTierPriceId
  );

  const currentTierIndex = TIERS.findIndex(
    (tier) => tier.id && tier.id === currentTierPriceId
  );
  const selectedTierIndex = TIERS.findIndex(
    (tier) => tier.id && tier.id === selectedPriceId
  );
  const isUpgrade =
    currentTierIndex !== -1 &&
    selectedTierIndex !== -1 &&
    selectedTierIndex > currentTierIndex;

  const getMaxWorkersForTier = (name?: string) => {
    if (!name) return 2;

    if (name.toLowerCase().includes('free')) return 2;

    if (name.toLowerCase().includes('pro')) return 25;

    if (
      name.toLowerCase().includes('enterprise') ||
      name.toLowerCase().includes('multi')
    ) {
      return 999;
    }

    return 10;
  };

  const isFreeSelected = selectedPriceId === 'free';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 px-6">
      <div className="max-w-lg w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        {!clientSecret ? (
          <>
            <div className="mb-6">
              <Link
                href={isLoggedInUser ? '/dashboard' : '/'}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-white transition mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {isLoggedInUser ? 'Back to Dashboard' : 'Back to Home'}
                </span>
              </Link>

              <h1 className="text-2xl font-extrabold text-white mb-2">
                {isLoggedInUser
                  ? 'Change Subscription Tier'
                  : 'Secure Your Job-Site'}
              </h1>

              <p className="text-sm text-slate-400">
                {isLoggedInUser
                  ? 'Select your new plan tier below. Card re-verification is only required if a balance is due.'
                  : 'Start free with up to 2 workers or pick a crew plan below.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs rounded-xl">
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleStartCheckout} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Company Name
                </label>

                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Vance Electric LLC"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Owner Email
                </label>

                <input
                  type="email"
                  required
                  value={email}
                  disabled={isLoggedInUser}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vance@electric.com"
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 ${
                    isLoggedInUser ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                />
              </div>

              {!isLoggedInUser && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer p-0.5"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Select Plan Tier
                </label>

                {TIERS.map((tier) => {
                  const isSelectable = Boolean(tier.id);
                  const isSelected = isSelectable && selectedPriceId === tier.id;

                  return (
                    <div
                      key={tier.id || tier.name}
                      onClick={() => {
                        if (isSelectable) {
                          setSelectedPriceId(tier.id);
                          setInfoMessage('');
                          setError('');
                        }
                      }}
                      className={`p-4 rounded-xl border transition ${
                        !isSelectable
                          ? 'border-slate-800 bg-slate-950/50 opacity-50 cursor-not-allowed'
                          : isSelected
                            ? 'border-blue-500 bg-blue-950/40 cursor-pointer'
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <span className="font-bold text-white text-sm">
                            {tier.name}
                          </span>

                          <span className="text-blue-400 font-extrabold text-sm ml-2">
                            {tier.price}
                            <span className="text-slate-400 text-xs font-normal">
                              /mo
                            </span>
                          </span>
                        </div>

                        {isSelected && (
                          <Check className="w-5 h-5 text-blue-400" />
                        )}
                      </div>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-slate-800/60 text-xs text-slate-300">
                        {tier.features.map((feature, idx) => (
                          <li
                            key={idx}
                            className="flex items-center space-x-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={loading || (isLoggedInUser && profileLoading)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-sm transition disabled:opacity-50 mt-4 shadow-lg shadow-blue-900/20 cursor-pointer"
              >
                {loading
                  ? 'Processing...'
                  : isLoggedInUser
                    ? 'Update Plan Tier'
                    : isFreeSelected
                      ? 'Create Free Account'
                      : 'Continue to Payment'}
              </button>
            </form>
          </>
        ) : (
          <div>
            <button
              type="button"
              onClick={handleBackFromCheckout}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-white transition mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Change Plan Tier</span>
            </button>

            <Elements
              key={clientSecret}
              stripe={stripePromise}
              options={{ clientSecret }}
            >
              <CheckoutForm
                uid={userId}
                clientSecret={clientSecret}
                selectedTier={selectedTierObj?.name || 'Subscription'}
                maxWorkers={getMaxWorkersForTier(selectedTierObj?.name)}
              />
            </Elements>
          </div>
        )}
      </div>

      {/* Confirmation Modal for Subscription Tier Change */}
      {showConfirmModal && selectedTierObj && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => setShowConfirmModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-2 text-amber-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Confirm Tier Change
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Are you sure you want to change your plan
              {currentTierObj ? (
                <>
                  {' '}
                  from{' '}
                  <span className="font-bold text-white">
                    {currentTierObj.name} ({currentTierObj.price}/mo)
                  </span>
                </>
              ) : null}{' '}
              to{' '}
              <span className="font-bold text-blue-400">
                {selectedTierObj.name} ({selectedTierObj.price}/mo)
              </span>
              ?
            </p>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 mb-6 text-xs text-slate-400 leading-relaxed">
              {selectedTierObj.isFree ? (
                <>
                  Switching to the{' '}
                  <span className="font-semibold text-white">Free</span> tier
                  cancels your current paid subscription immediately, limits your
                  roster to 2 worker profiles, and locks Compliance Digest PDFs.
                  If you go back to a paid tier later, a new subscription will
                  start and you will be charged again.
                </>
              ) : isUpgrade ? (
                'Upgrading unlocks higher worker limits and features immediately. A prorated invoice may be charged to your saved payment method.'
              ) : (
                'Your plan tier and worker allowance will update immediately, and your new monthly rate will apply on your next billing cycle.'
              )}
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={processCheckoutOrTierChange}
                disabled={loading}
                className="w-1/2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs transition disabled:opacity-50 shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                {loading ? 'Updating...' : 'Yes, Change Tier'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
          Loading checkout...
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
