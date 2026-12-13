'use client';

import React from 'react';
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
} from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Hero Section */}
      <section
        className="px-4 sm:px-6 pt-16 pb-14 md:pt-28 md:pb-24 max-w-7xl mx-auto text-center"
        aria-labelledby="hero-heading"
      >
        <div className="inline-flex items-center space-x-2 bg-blue-950/60 border border-blue-800/60 rounded-full px-3.5 py-1.5 mb-6 sm:mb-8 text-[11px] sm:text-xs font-semibold text-blue-400 tracking-wide uppercase">
          <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <span>Prevent Expensive Job-Site Shutdowns</span>
        </div>

        <h1
          id="hero-heading"
          className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15] max-w-4xl mx-auto"
        >
          Never let an expired license or policy shut down your crew.
        </h1>

        <p className="mt-5 sm:mt-6 text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
          TradePass automatically monitors trade licenses, OSHA certs, and general liability insurance for your entire crew with automated email alerts before work stops.
        </p>

        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/signup?tier=free"
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm sm:text-base px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl shadow-xl shadow-blue-900/20 transition whitespace-nowrap"
          >
            <span>Start Free • Up to 2 Workers</span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          </Link>
          <a
            href="#pricing"
            className="w-full sm:w-auto flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm sm:text-base px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border border-slate-800 transition whitespace-nowrap"
          >
            Compare Plans
          </a>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          No credit card required for the Free tier • Set up your account in under 3 minutes
        </p>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="px-4 sm:px-6 py-16 sm:py-20 bg-slate-900/50 border-y border-slate-800/80 scroll-mt-24"
        aria-labelledby="how-it-works-heading"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
              How It Works
            </span>
            <h2
              id="how-it-works-heading"
              className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mt-2"
            >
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
              <h3 className="text-base sm:text-lg font-semibold text-white">
                30, 15, 7 &amp; 1-Day Alerts
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Receive automated email warnings at 30, 15, 7, and 1 day out before any worker&apos;s OSHA certification, trade license, or policy expires.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-emerald-600/10 p-3 rounded-xl w-fit text-emerald-400 mb-4 border border-emerald-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">
                Shareable GC Public Passport
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Text or email a single live clearance link to General Contractors so they can verify your crew&apos;s status on-site without needing a login.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-blue-600/10 p-3 rounded-xl w-fit text-blue-400 mb-4 border border-blue-500/20">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">
                One-Click Compliance Digests
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Instantly export itemized roster reports detailing active workers, OSHA certificate numbers, expiration dates, and attached verification files.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-emerald-600/10 p-3 rounded-xl w-fit text-emerald-400 mb-4 border border-emerald-500/20">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">
                Job-Site Foreman Accounts
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Authorize field foremen to log in, view worker compliance status and certificates, and receive automated expiration alerts.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-sky-600/10 p-3 rounded-xl w-fit text-sky-400 mb-4 border border-sky-500/20">
                <Palette className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">
                Custom Company Branding
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                White-label your public GC Passport and command center with your company logo and brand colors for a polished, enterprise presentation.
              </p>
            </article>

            <article className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition">
              <div className="bg-blue-600/10 p-3 rounded-xl w-fit text-blue-400 mb-4 border border-blue-500/20">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-white">
                Cloud Credential Vault
              </h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Store OSHA-10/30 cards, trade licenses, and PDFs in one searchable roster organized by trade—accessible from any phone or tablet in the field.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="px-4 sm:px-6 py-16 sm:py-20 max-w-7xl mx-auto w-full scroll-mt-24"
        aria-labelledby="pricing-heading"
      >
        <div className="text-center mb-10 sm:mb-14">
          <h2 id="pricing-heading" className="text-2xl sm:text-3xl font-bold text-white">
            Simple, Predictable Plans
          </h2>
          <p className="text-sm sm:text-base text-slate-400 mt-2">
            Start free with up to 2 worker profiles, or upgrade anytime as your crew grows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* Tier 0: Free Starter */}
          <article className="bg-slate-950 p-6 sm:p-7 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Free</h3>
              <p className="text-xs text-slate-400 mt-1">
                Try TradePass with no credit card
              </p>
              <div className="mt-6 flex items-baseline">
                <span className="text-3xl sm:text-4xl font-extrabold text-white">$0</span>
                <span className="text-slate-400 text-sm font-medium ml-1">/ month</span>
              </div>
              <ul className="mt-6 sm:mt-8 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Up to 2 Worker Profiles</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Automated 30, 15, 7 &amp; 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Internal Credential &amp; Roster Tracking</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Shareable GC Public Passport Link</span>
                </li>
              </ul>
            </div>
            <Link
              href="/signup?tier=free"
              className="mt-8 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl border border-slate-700 text-center transition block whitespace-nowrap"
            >
              Start Free
            </Link>
          </article>

          {/* Tier 1: Standard Crew */}
          <article className="bg-slate-950 p-6 sm:p-7 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Standard Crew</h3>
              <p className="text-xs text-slate-400 mt-1">
                For independent trade contractors
              </p>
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
                  <span>Automated 30, 15, 7 &amp; 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Internal Credential &amp; Roster Tracking</span>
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
          <article className="bg-slate-900 p-6 sm:p-7 rounded-2xl border-2 border-blue-500 relative flex flex-col justify-between shadow-2xl shadow-blue-950/30">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider whitespace-nowrap">
              Most Popular
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Crew Pro</h3>
              <p className="text-xs text-slate-400 mt-1">
                For active trade crews &amp; sub-contractors
              </p>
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
                  <span>Automated 30, 15, 7 &amp; 1-Day Email Alerts</span>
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
          <article className="bg-slate-950 p-6 sm:p-7 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Multi-Crew Enterprise</h3>
              <p className="text-xs text-slate-400 mt-1">
                For growing commercial contractors
              </p>
              <div className="mt-6 flex items-baseline">
                <span className="text-3xl sm:text-4xl font-extrabold text-white">$149</span>
                <span className="text-slate-400 text-sm font-medium ml-1">/ month</span>
              </div>
              <ul className="mt-6 sm:mt-8 space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Unlimited Workers &amp; Staff</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Automated 30, 15, 7 &amp; 1-Day Email Alerts</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Foreman Accounts (Foreman View &amp; Alerts)</span>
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
      <section
        id="contact"
        className="px-4 sm:px-6 py-16 sm:py-20 bg-slate-900/50 border-t border-slate-800/80 scroll-mt-24"
        aria-labelledby="contact-heading"
      >
        <div className="max-w-3xl mx-auto text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
            Direct Support
          </span>
          <h2
            id="contact-heading"
            className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mt-2"
          >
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