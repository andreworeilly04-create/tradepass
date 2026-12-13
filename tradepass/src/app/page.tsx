'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BellRing,
  FileCheck,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  FileText,
  UserCheck,
  Palette,
  Phone,
  RotateCcw,
  ExternalLink,
  Trash2,
  ClipboardList,
} from 'lucide-react';

type CredentialStatus = 'Cleared' | 'Expiring Soon' | 'Expired';
type CredentialCategory = 'OSHA / Safety' | 'Trade License' | 'Liability / Policy';

interface DemoWorker {
  id: string;
  name: string;
  role: string;
  category: CredentialCategory;
  credential: string;
  referenceCode: string;
  expiresOn: string;
  alertNote: string;
  status: CredentialStatus;
}

const INITIAL_DEMO_WORKERS: DemoWorker[] = [
  {
    id: '1',
    name: 'Cody Jackson',
    role: 'Lead Painter',
    category: 'OSHA / Safety',
    credential: 'OSHA 30-Hour Construction',
    referenceCode: 'OSHA-30-88412',
    expiresOn: '2027-08-15',
    alertNote: 'Next alert at 30 days out',
    status: 'Cleared',
  },
  {
    id: '2',
    name: 'Marcus Vance',
    role: 'Crew Foreman',
    category: 'OSHA / Safety',
    credential: 'Aerial & Scissor Lift Cert',
    referenceCode: 'OSHA-20491',
    expiresOn: '2026-12-18',
    alertNote: '15 & 7-day alerts active',
    status: 'Expiring Soon',
  },
  {
    id: '3',
    name: 'Devon Brooks',
    role: 'Painter',
    category: 'Trade License',
    credential: 'Lead Paint RRP Certificate',
    referenceCode: 'LIC-55910',
    expiresOn: '2026-10-01',
    alertNote: '1-day & overdue alert sent',
    status: 'Expired',
  },
  {
    id: '4',
    name: 'Crew Coverage Policy',
    role: 'Company Policy',
    category: 'Liability / Policy',
    credential: 'General Liability & Trade Bond',
    referenceCode: 'GL-992041-FL',
    expiresOn: '2027-04-01',
    alertNote: '30, 15, 7 & 1-day alerts armed',
    status: 'Cleared',
  },
];

export default function HomePage() {
  const [demoWorkers, setDemoWorkers] = useState<DemoWorker[]>(INITIAL_DEMO_WORKERS);
  const [statusFilter, setStatusFilter] = useState<'All' | CredentialStatus>('All');
  const [gcPreview, setGcPreview] = useState(false);
  const [showDigest, setShowDigest] = useState(false);

  const [workerName, setWorkerName] = useState('');
  const [workerRole, setWorkerRole] = useState('Painter');
  const [workerCategory, setWorkerCategory] = useState<CredentialCategory>('OSHA / Safety');
  const [workerCredential, setWorkerCredential] = useState('OSHA 10-Hour');
  const [workerStatus, setWorkerStatus] = useState<CredentialStatus>('Cleared');

  const visibleWorkers =
    statusFilter === 'All'
      ? demoWorkers
      : demoWorkers.filter((worker) => worker.status === statusFilter);

  const siteReadyCount = demoWorkers.filter((worker) => worker.status !== 'Expired').length;
  const actionNeededCount = demoWorkers.filter((worker) => worker.status !== 'Cleared').length;
  const expiredCount = demoWorkers.filter((worker) => worker.status === 'Expired').length;

  function handleAddDemoWorker(e: React.FormEvent) {
    e.preventDefault();
    if (!workerName.trim()) return;

    const suffix = String(Math.floor(10000 + Math.random() * 90000));
    const combinedText = `${workerName} ${workerRole} ${workerCredential}`.toLowerCase();

    let prefix = 'OSHA';
    if (combinedText.includes('osha') || workerCategory === 'OSHA / Safety') {
      prefix = 'OSHA';
    } else if (workerCategory === 'Trade License') {
      prefix = 'LIC';
    } else if (workerCategory === 'Liability / Policy') {
      prefix = 'GL';
    }

    const entry: DemoWorker = {
      id: String(Date.now()),
      name: workerName.trim(),
      role: workerRole.trim() || 'Crew Member',
      category: workerCategory,
      credential: workerCredential.trim() || 'Safety Credential',
      referenceCode: `${prefix}-${suffix}`,
      expiresOn:
        workerStatus === 'Expired'
          ? '2026-09-15'
          : workerStatus === 'Expiring Soon'
            ? '2026-12-22'
            : '2027-08-15',
      alertNote:
        workerStatus === 'Expired'
          ? 'Overdue alert triggered'
          : workerStatus === 'Expiring Soon'
            ? '7-day reminder active'
            : '30-day alert scheduled',
      status: workerStatus,
    };

    setDemoWorkers((prev) => [entry, ...prev]);
    setWorkerName('');
  }

  function handleRenewOrCycleStatus(id: string) {
    setDemoWorkers((prev) =>
      prev.map((worker) => {
        if (worker.id !== id) return worker;

        if (worker.status === 'Expired' || worker.status === 'Expiring Soon') {
          return {
            ...worker,
            status: 'Cleared',
            expiresOn: '2027-11-30',
            alertNote: 'Renewed • 30-day alert armed',
          };
        }

        return {
          ...worker,
          status: 'Expiring Soon',
          expiresOn: '2026-12-20',
          alertNote: 'Flagged • 15 & 7-day alerts active',
        };
      })
    );
  }

  function handleRemoveWorker(id: string) {
    setDemoWorkers((prev) => prev.filter((worker) => worker.id !== id));
  }

  function handleResetDemo() {
    setDemoWorkers(INITIAL_DEMO_WORKERS);
    setStatusFilter('All');
    setGcPreview(false);
    setShowDigest(false);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Hero Section */}
      <section className="px-4 sm:px-6 pt-16 pb-14 md:pt-28 md:pb-24 max-w-7xl mx-auto text-center" aria-labelledby="hero-heading">
        <div className="inline-flex items-center space-x-2 bg-blue-950/60 border border-blue-800/60 rounded-full px-3.5 py-1.5 mb-6 sm:mb-8 text-[11px] sm:text-xs font-semibold text-blue-400 tracking-wide uppercase">
          <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <span>Prevent Expensive Job-Site Shutdowns</span>
        </div>

        <h1 id="hero-heading" className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15] max-w-4xl mx-auto">
          Never let an expired license or policy shut down your crew.
        </h1>

        <p className="mt-5 sm:mt-6 text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
          TradePass automatically monitors trade licenses, OSHA certs, and general liability insurance for your entire crew with automated email alerts before work stops.
        </p>

        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/signup"
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm sm:text-base px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl shadow-xl shadow-blue-900/20 transition whitespace-nowrap"
          >
            <span>Subscribe & Get Started</span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          </Link>
          <a
            href="#interactive-demo"
            className="w-full sm:w-auto flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm sm:text-base px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border border-slate-800 transition whitespace-nowrap"
          >
            Try Interactive Demo
          </a>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Instant activation • Set up your account in under 3 minutes
        </p>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="px-4 sm:px-6 py-16 sm:py-20 bg-slate-900/50 border-y border-slate-800/80 scroll-mt-24" aria-labelledby="how-it-works-heading">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">How It Works</span>
            <h2 id="how-it-works-heading" className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mt-2">
              Built for Skilled Trade Contractors
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
              Upload your crew&apos;s credentials once and let TradePass handle expiration tracking, GC clearance links, and audit-ready compliance reports.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-blue-600/10 p-3 rounded-xl w-fit text-blue-400 mb-4 border border-blue-500/20">
                <BellRing className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">30, 15, 7 & 1-Day Alerts</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Receive automated email warnings at 30, 15, 7, and 1 day out before any worker&apos;s OSHA certification, trade license, or policy expires.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-emerald-600/10 p-3 rounded-xl w-fit text-emerald-400 mb-4 border border-emerald-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">Shareable GC Public Passport</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Text or email a single live clearance link to General Contractors so they can verify your crew&apos;s status on-site without needing a login.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-blue-600/10 p-3 rounded-xl w-fit text-blue-400 mb-4 border border-blue-500/20">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">One-Click Compliance Digests</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Instantly export itemized roster reports detailing active workers, OSHA certificate numbers, expiration dates, and attached verification files.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-emerald-600/10 p-3 rounded-xl w-fit text-emerald-400 mb-4 border border-emerald-500/20">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">Job-Site Foreman Accounts</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Authorize field foremen to log in, view worker compliance status and certificates, and receive automated expiration alerts.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-sky-600/10 p-3 rounded-xl w-fit text-sky-400 mb-4 border border-sky-500/20">
                <Palette className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">Custom Company Branding</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                White-label your public GC Passport and command center with your company logo and brand colors for a polished, enterprise presentation.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-blue-600/10 p-3 rounded-xl w-fit text-blue-400 mb-4 border border-blue-500/20">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">Cloud Credential Vault</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Store OSHA-10/30 cards, trade licenses, and PDFs in one searchable roster organized by trade—accessible from any phone or tablet in the field.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="interactive-demo" className="px-4 sm:px-6 py-16 sm:py-20 max-w-7xl mx-auto w-full scroll-mt-24" aria-labelledby="demo-heading">
        <div className="text-center mb-10">
          <span className="inline-flex items-center rounded-full bg-blue-950/70 border border-blue-800/60 px-3.5 py-1 text-xs font-semibold text-blue-400 uppercase tracking-wider">
            Interactive Demo • Sample Data Only
          </span>
          <h2 id="demo-heading" className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mt-3">
            See Who Is Cleared Before Gate Check
          </h2>
          <p className="text-sm sm:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
            Renew an expired credential, filter by status, preview a compliance digest, add a sample worker, or view the General Contractor clearance page.
          </p>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 sm:p-8 shadow-xl">
          {/* Header & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                {gcPreview ? 'GC Job-Site Clearance View' : 'Crew & Policy Compliance Roster'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {gcPreview
                  ? 'Read-only verification view showing what a General Contractor sees when checking job-site readiness.'
                  : 'Track OSHA certs, trade licenses, and policies with automated expiration alert tracking.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowDigest((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 transition"
              >
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <span>{showDigest ? 'Hide Digest Preview' : 'Preview Digest'}</span>
              </button>
              <button
                type="button"
                onClick={() => setGcPreview((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 transition"
              >
                <ExternalLink className="w-4 h-4 text-blue-400" />
                <span>{gcPreview ? 'Back to Crew Roster' : 'Preview GC Link View'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 px-3 py-2 text-xs sm:text-sm text-slate-400 hover:text-slate-200 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Live Readiness Summary */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-slate-950 border border-emerald-500/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Site Entry Ready
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-white">
                {siteReadyCount}{' '}
                <span className="text-sm font-normal text-slate-400">/ {demoWorkers.length} records</span>
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 border border-amber-500/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Renewal / Action Needed
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-white">
                {actionNeededCount}{' '}
                <span className="text-sm font-normal text-slate-400">credentials</span>
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 border border-rose-500/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                Expired (Hold Entry)
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-white">
                {expiredCount}{' '}
                <span className="text-sm font-normal text-slate-400">
                  item{expiredCount === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          </div>

          {/* GC Passport Banner */}
          {gcPreview && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-xs text-slate-300">
              <span>
                <strong className="text-white">Public GC Passport Link:</strong>{' '}
                tradepass.app/passport/sample-crew-clearance
              </span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-semibold text-emerald-300">
                No Login Required for GCs
              </span>
            </div>
          )}

          {/* Sample Compliance Digest Preview */}
          {showDigest && (
            <div className="mt-5 rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs sm:text-sm text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <span className="font-bold text-white">Itemized Compliance Digest Preview (Sample)</span>
                <span className="text-xs text-slate-400">
                  Ready: {siteReadyCount}/{demoWorkers.length} • Action Needed: {actionNeededCount}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                {demoWorkers.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong className="text-white">{item.name}</strong> — {item.credential} ({item.referenceCode})
                    </span>
                    <span className="text-slate-400">
                      Exp: {item.expiresOn} • <strong className="text-slate-200">{item.status}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Add Sample Worker / Credential Form */}
          {!gcPreview && (
            <form
              onSubmit={handleAddDemoWorker}
              className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-xl bg-slate-950 border border-slate-800 p-4"
            >
              <input
                type="text"
                placeholder="Worker or policy name"
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                placeholder="Role"
                value={workerRole}
                onChange={(e) => setWorkerRole(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <select
                value={workerCategory}
                onChange={(e) => setWorkerCategory(e.target.value as CredentialCategory)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="OSHA / Safety">OSHA / Safety</option>
                <option value="Trade License">Trade License</option>
                <option value="Liability / Policy">Liability / Policy</option>
              </select>
              <input
                type="text"
                placeholder="Credential / License"
                value={workerCredential}
                onChange={(e) => setWorkerCredential(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <select
                value={workerStatus}
                onChange={(e) => setWorkerStatus(e.target.value as CredentialStatus)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Cleared">Cleared</option>
                <option value="Expiring Soon">Expiring Soon</option>
                <option value="Expired">Expired</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-bold text-white transition"
              >
                + Add to Demo
              </button>
            </form>
          )}

          {/* Filter Pills */}
          {!gcPreview && (
            <div className="mt-4 flex flex-wrap gap-2">
              {(['All', 'Cleared', 'Expiring Soon', 'Expired'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}

          {/* Crew Roster / GC Clearance Table */}
          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400 bg-slate-900/60">
                  <th className="py-3 px-4">Worker / Record</th>
                  <th className="py-3 px-4">Type & Credential</th>
                  <th className="py-3 px-4">Cert / Policy #</th>
                  <th className="py-3 px-4">Expiration & Alerts</th>
                  <th className="py-3 px-4">Status</th>
                  {!gcPreview && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {visibleWorkers.map((worker) => (
                  <tr key={worker.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-white">{worker.name}</div>
                      <div className="text-xs text-slate-400">{worker.role}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-semibold text-blue-400">{worker.category}</div>
                      <div className="text-slate-300">{worker.credential}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-300 whitespace-nowrap">
                      {worker.referenceCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-200">{worker.expiresOn}</div>
                      <div className="text-xs text-slate-400">{worker.alertNote}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          worker.status === 'Cleared'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : worker.status === 'Expiring Soon'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {worker.status}
                      </span>
                    </td>
                    {!gcPreview && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRenewOrCycleStatus(worker.id)}
                            className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 transition"
                          >
                            {worker.status === 'Cleared' ? 'Flag Expiring' : 'Renew Cert'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveWorker(worker.id)}
                            aria-label={`Remove ${worker.name}`}
                            className="rounded-lg border border-slate-800 bg-slate-950 hover:bg-rose-950/50 hover:border-rose-500/40 p-1.5 text-slate-400 hover:text-rose-300 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom Conversion Callout */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5">
            <div>
              <p className="font-bold text-white text-sm sm:text-base">
                Ready to track your real crew and share live GC links?
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Demo edits stay in your browser—sign up to manage real worker credentials and automated alerts.
              </p>
            </div>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-bold text-white transition whitespace-nowrap"
            >
              <span>Start With Your Crew</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="px-4 sm:px-6 py-16 sm:py-20 max-w-7xl mx-auto w-full scroll-mt-24" aria-labelledby="pricing-heading">
        <div className="text-center mb-10 sm:mb-14">
          <h2 id="pricing-heading" className="text-2xl sm:text-3xl font-bold text-white">Simple, Predictable Subscription Plans</h2>
          <p className="text-sm sm:text-base text-slate-400 mt-2">Select the plan that fits your crew size. Change or cancel anytime.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Tier 1: Standard Crew */}
          <article className="bg-slate-950 p-6 sm:p-8 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Standard Crew</h3>
              <p className="text-xs text-slate-400 mt-1">For independent trade contractors</p>
              <div className="mt-6 flex items-baseline">
                <span className="text-3xl sm:text-4xl font-extrabold text-white">$49</span>
                <span className="text-slate-400 text-sm font-medium ml-1">/ month</span>
              </div>
              <ul className="mt-6 sm:mt-8 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Up to 10 Worker Profiles</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Automated 30, 15, 7 & 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Internal Credential & Roster Tracking</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Shareable GC Public Passport Link</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup?tier=standard"
              className="mt-8 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl border border-slate-700 text-center transition block whitespace-nowrap"
            >
              Get Started
            </Link>
          </article>

          {/* Tier 2: Crew Pro (Featured) */}
          <article className="bg-slate-900 p-6 sm:p-8 rounded-2xl border-2 border-blue-500 relative flex flex-col justify-between shadow-2xl shadow-blue-950/30">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider whitespace-nowrap">
              Most Popular
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Crew Pro</h3>
              <p className="text-xs text-slate-400 mt-1">For active trade crews & sub-contractors</p>
              <div className="mt-6 flex items-baseline">
                <span className="text-3xl sm:text-4xl font-extrabold text-white">$79</span>
                <span className="text-slate-400 text-sm font-medium ml-1">/ month</span>
              </div>
              <ul className="mt-6 sm:mt-8 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Up to 25 Workers</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Automated 30, 15, 7 & 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Shareable GC Public Passport Link</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Itemized Compliance Digest Reports</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup?tier=pro"
              className="mt-8 w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-center shadow-lg transition block whitespace-nowrap"
            >
              Subscribe Now
            </Link>
          </article>

          {/* Tier 3: Multi-Crew Enterprise */}
          <article className="bg-slate-950 p-6 sm:p-8 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Multi-Crew Enterprise</h3>
              <p className="text-xs text-slate-400 mt-1">For growing commercial contractors</p>
              <div className="mt-6 flex items-baseline">
                <span className="text-3xl sm:text-4xl font-extrabold text-white">$149</span>
                <span className="text-slate-400 text-sm font-medium ml-1">/ month</span>
              </div>
              <ul className="mt-6 sm:mt-8 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Unlimited Workers & Staff</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Automated 30, 15, 7 & 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Foreman Accounts (Foreman View & Alerts)</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Custom Company Branding on Passports</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup?tier=enterprise"
              className="mt-8 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl border border-slate-700 text-center transition block whitespace-nowrap"
            >
              Get Started
            </Link>
          </article>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="px-4 sm:px-6 py-16 sm:py-20 bg-slate-900/50 border-t border-slate-800/80 scroll-mt-24" aria-labelledby="contact-heading">
        <div className="max-w-3xl mx-auto text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Direct Support</span>
          <h2 id="contact-heading" className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mt-2">
            Need Help Getting Set Up? Give Us a Call or Text.
          </h2>
          <p className="text-sm sm:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
            Have questions about crew plans, uploading OSHA cards, or setting up foreman access? Call or Text directly and talk to a real person.
          </p>

          <div className="mt-8 flex justify-center">
            <a
              href="tel:+13525386816"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-base sm:text-lg px-7 py-4 rounded-xl shadow-xl shadow-blue-900/20 transition"
            >
              <Phone className="w-5 h-5 shrink-0" />
              <span>Call (352) 538-6816</span>
            </a>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Tap or click to call or text directly from your phone or computer
          </p>
        </div>
      </section>
    </main>
  );
}