'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Save,
  ArrowLeft,
  RefreshCw,
  XCircle,
  X,
  Trash2,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';

interface UserProfile {
  companyName?: string;
  planTier?: string;
  maxWorkers?: number;
  subscriptionStatus?: string;
  cancelAtPeriodEnd?: boolean;
  companyLogoUrl?: string;
  brandColor?: string;
  foremanEmails?: string[];
  subscriptionId?: string;
}

interface NotificationState {
  type: 'success' | 'error';
  message: string;
}

const STANDARD_PRICE_ID = (
  process.env.NEXT_PUBLIC_STRIPE_STANDARD_PRICE_ID || ''
).toLowerCase();
const PRO_PRICE_ID = (
  process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || ''
).toLowerCase();
const ENTERPRISE_PRICE_ID = (
  process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID || ''
).toLowerCase();

function resolveTierInfo(planTier?: string) {
  const raw = (planTier || '').trim();
  const normalized = raw.toLowerCase();

  if (!raw) {
    return {
      isFree: false,
      isStandard: false,
      isPro: false,
      isEnterprise: false,
      label: 'No Plan Selected',
      signupQuery: '',
    };
  }

  if (normalized === 'free' || normalized.includes('free')) {
    return {
      isFree: true,
      isStandard: false,
      isPro: false,
      isEnterprise: false,
      label: 'Free ($0/mo)',
      signupQuery: '?tier=free',
    };
  }

  if (
    normalized.includes('enterprise') ||
    normalized.includes('multi') ||
    (ENTERPRISE_PRICE_ID && normalized === ENTERPRISE_PRICE_ID)
  ) {
    return {
      isFree: false,
      isStandard: false,
      isPro: false,
      isEnterprise: true,
      label: 'Multi-Crew Enterprise ($149/mo)',
      signupQuery: '?tier=enterprise',
    };
  }

  if (
    normalized.includes('standard') ||
    (STANDARD_PRICE_ID && normalized === STANDARD_PRICE_ID)
  ) {
    return {
      isFree: false,
      isStandard: true,
      isPro: false,
      isEnterprise: false,
      label: 'Standard Crew ($49/mo)',
      signupQuery: '?tier=standard',
    };
  }

  if (
    normalized.includes('pro') ||
    (PRO_PRICE_ID && normalized === PRO_PRICE_ID)
  ) {
    return {
      isFree: false,
      isStandard: false,
      isPro: true,
      isEnterprise: false,
      label: 'Crew Pro ($79/mo)',
      signupQuery: '?tier=pro',
    };
  }

  return {
    isFree: false,
    isStandard: false,
    isPro: false,
    isEnterprise: false,
    label: raw,
    signupQuery: '',
  };
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);
  const [companySaveSuccess, setCompanySaveSuccess] = useState(false);
  const [updatingSubscription, setUpdatingSubscription] = useState(false);

  // Delete account state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [notification, setNotification] = useState<NotificationState | null>(
    null
  );

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as UserProfile;
        setProfile(data);
        if (data.companyName) setCompanyName(data.companyName);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !companyName.trim()) return;

    try {
      setSavingCompany(true);

      const response = await fetch('/api/update-company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          companyName: companyName.trim(),
        }),
      });

      const rawText = await response.text();
      let data: { error?: string; companyName?: string } = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(
            `Server returned an unexpected response (HTTP ${response.status}).`
          );
        }
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update company name');
      }

      setCompanySaveSuccess(true);
      setTimeout(() => setCompanySaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error saving company name:', err);
      showNotification(
        'error',
        err.message || 'Failed to update company name. Please try again.'
      );
    } finally {
      setSavingCompany(false);
    }
  };

  const handleToggleSubscription = async (
    targetAction: 'cancel' | 'resume'
  ) => {
    if (!user) return;

    try {
      setUpdatingSubscription(true);

      if (!profile?.subscriptionId) {
        throw new Error('No active subscription ID found on your profile.');
      }

      const endpoint =
        targetAction === 'cancel'
          ? '/api/cancel-subscription'
          : '/api/resume-subscription';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: user.uid,
          subscriptionId: profile.subscriptionId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update subscription on Stripe');
      }

      showNotification(
        'success',
        targetAction === 'cancel'
          ? 'Subscription updated to cancel at the end of your billing cycle.'
          : 'Subscription successfully resumed and set to auto-renew.'
      );
    } catch (err: any) {
      console.error(`Error trying to ${targetAction} subscription:`, err);
      showNotification(
        'error',
        err.message ||
          `Could not ${targetAction} subscription. Please try again.`
      );
    } finally {
      setUpdatingSubscription(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    try {
      setDeleteError(null);
      setDeletingAccount(true);

      const idToken = await user.getIdToken();
      const response = await fetch('/api/delete-account', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete account.');
      }

      await signOut(auth);
      router.push('/');
    } catch (err: any) {
      console.error('Error deleting account:', err);
      setDeleteError(err.message || 'Something went wrong. Please try again.');
      setDeletingAccount(false);
    }
  };

  const tierInfo = resolveTierInfo(profile?.planTier);
  const isFreeTier = tierInfo.isFree;
  const isEnterpriseTier = tierInfo.isEnterprise;

  const subscriptionStatus =
    profile?.subscriptionStatus || (isFreeTier ? 'active' : 'incomplete');
  const cancelAtPeriodEnd = profile?.cancelAtPeriodEnd || false;

  const isPaymentPending =
    !isFreeTier &&
    (subscriptionStatus === 'past_due' || subscriptionStatus === 'incomplete');
  const isExpired =
    !isFreeTier &&
    (subscriptionStatus === 'expired' || subscriptionStatus === 'canceled');

  // Block account deletion if they have an active/trialing paid plan that isn't canceled yet
  const mustCancelFirst =
    !isFreeTier &&
    (subscriptionStatus === 'active' || subscriptionStatus === 'trialing') &&
    !cancelAtPeriodEnd;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-sans">
        Loading Account Settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <main className="max-w-4xl mx-auto px-6 py-8 w-full flex-grow">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <button
              onClick={() => router.push('/dashboard')}
              className="text-xs text-slate-400 hover:text-white flex items-center space-x-1.5 transition mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Command Center</span>
            </button>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Account & Subscription Settings
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Manage your company profile, billing subscription, and tier
              features.
            </p>
          </div>
        </div>

        {notification && (
          <div
            className={`mb-6 p-4 rounded-2xl border flex items-center justify-between shadow-xl text-sm transition ${
              notification.type === 'error'
                ? 'bg-rose-950/60 border-rose-800 text-rose-300'
                : 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              {notification.type === 'error' ? (
                <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <span
                className={`inline-flex items-center space-x-1.5 border text-xs px-3 py-1 rounded-full font-semibold mb-3 ${
                  isExpired
                    ? 'bg-rose-950/80 text-rose-400 border-rose-800/60'
                    : isPaymentPending
                      ? 'bg-amber-950/80 text-amber-400 border-amber-800/60'
                      : cancelAtPeriodEnd
                        ? 'bg-amber-950/80 text-amber-400 border-amber-800/60'
                        : 'bg-blue-950 text-blue-400 border-blue-800/60'
                }`}
              >
                {isExpired ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                ) : isPaymentPending || cancelAtPeriodEnd ? (
                  <XCircle className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExpired
                    ? 'Subscription Inactive'
                    : isPaymentPending
                      ? 'Checkout / Payment Pending'
                      : cancelAtPeriodEnd
                        ? 'Subscription Canceling (Active until end of period)'
                        : isFreeTier
                          ? 'Active Free Plan'
                          : 'Active Subscription'}
                </span>
              </span>

              <h2 className="text-xl font-bold text-white">
                {isExpired ? 'No Active Plan' : tierInfo.label}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {isExpired
                  ? 'Your subscription is inactive. Select a plan to activate or renew access.'
                  : isPaymentPending
                    ? `Checkout for ${tierInfo.label} was started but not completed. Finish checkout or switch plans.`
                    : cancelAtPeriodEnd
                      ? 'Your subscription will not auto-renew at the end of the current billing cycle.'
                      : isFreeTier
                        ? `No credit card required. Covers up to ${profile?.maxWorkers || 2} active workers.`
                        : `Covers up to ${isEnterpriseTier ? 'Unlimited' : profile?.maxWorkers || 10} active workers.`}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              {!isFreeTier &&
                (cancelAtPeriodEnd && !isExpired ? (
                  <button
                    onClick={() => handleToggleSubscription('resume')}
                    disabled={updatingSubscription}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-lg shadow-emerald-600/20 flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${updatingSubscription ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {updatingSubscription
                        ? 'Resuming...'
                        : 'Resume Subscription'}
                    </span>
                  </button>
                ) : !isExpired && !isPaymentPending ? (
                  <button
                    onClick={() => handleToggleSubscription('cancel')}
                    disabled={updatingSubscription}
                    className="bg-slate-800 hover:bg-rose-950/50 hover:text-rose-400 border border-slate-700 hover:border-rose-800/80 text-slate-300 font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span>
                      {updatingSubscription
                        ? 'Canceling...'
                        : 'Cancel Subscription'}
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      router.push(`/signup${tierInfo.signupQuery}`)
                    }
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow-lg shadow-emerald-600/20 cursor-pointer"
                  >
                    {isPaymentPending ? 'Complete Checkout' : 'Renew Plan'}
                  </button>
                ))}

              <button
                onClick={() => router.push('/signup')}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                {isFreeTier ? 'Upgrade Plan' : 'Change Tier'}
              </button>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl mb-8">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
            <Building className="w-5 h-5 text-blue-400" />
            <span>Company Profile</span>
          </h3>

          <form onSubmit={handleSaveCompany} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Account Owner Email
              </label>
              <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800/80 rounded-xl px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed">
                <Mail className="w-4 h-4 text-slate-500" />
                <span>{user?.email}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Registered Company / Business Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Farina Electric, Inc."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {companySaveSuccess ? (
                <span className="text-xs text-emerald-400 font-semibold flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Company name updated successfully!</span>
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Appears on public clearance links and export reports.
                </span>
              )}

              <button
                type="submit"
                disabled={savingCompany}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition flex items-center space-x-2 shadow-lg shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingCompany ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Danger Zone */}
        <div className="bg-rose-950/20 border border-rose-900/60 rounded-2xl p-6 shadow-xl">
          <h3 className="text-lg font-bold text-rose-400 mb-1 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5" />
            <span>Danger Zone</span>
          </h3>
          <p className="text-sm text-slate-400 mb-4">
            Permanently delete your account, crew records, certificates, and
            disable your public GC passport link. This action cannot be undone.
          </p>

          {mustCancelFirst && (
            <div className="mb-4 p-3 rounded-xl bg-amber-950/50 border border-amber-800/60 text-amber-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400" />
              <span>
                Please cancel your active subscription above before deleting
                your account so you aren&apos;t billed again.
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={mustCancelFirst}
            onClick={() => {
              setDeleteError(null);
              setDeleteConfirmText('');
              setDeleteModalOpen(true);
            }}
            className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition flex items-center space-x-2 shadow-lg shadow-rose-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account</span>
          </button>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-bold text-white">
                Delete your account?
              </h4>
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={deletingAccount}
                className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-400 mb-4">
              This will permanently remove your TradePass account, all crew
              credentials, and disable your public passport link. Type{' '}
              <strong className="text-white">DELETE</strong> below to confirm.
            </p>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500 transition mb-4"
            />

            {deleteError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
                onClick={handleDeleteAccount}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {deletingAccount ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}