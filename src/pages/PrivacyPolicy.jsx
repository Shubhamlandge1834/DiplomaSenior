import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            Trust & Security
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Last updated: June 2026
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-150 space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">1. Introduction</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Welcome to <strong>diplomasenior.com</strong>. We respect your privacy and are committed to protecting your personal data. This Privacy Policy explains how we collect, use, and safeguard your information when you visit our website, register an account, and use our tools (including college searches and the option list generator).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">2. Information We Collect</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              We collect information to provide a better, customized service to students seeking admission guidance:
            </p>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2">
              <li><strong>Account Information:</strong> Name, email address, mobile number, and password hash during registration (used purely for authentication and session management).</li>
              <li><strong>Profile Information:</strong> Diploma college name, passing status, passing year, aggregate marks, percentage, category, and gender (necessary for the College Option List Generator to accurately filter engineering cutoffs).</li>
              <li><strong>Payment Information:</strong> Transaction details for premium subscriptions (processed securely via our payment gateway partner; we do not store full credit card details on our servers).</li>
              <li><strong>Usage Data:</strong> Anonymous statistics on how you interact with our pages, features, and AI chatbot (only if you consent to tracking cookies).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">3. Google Analytics & Tracking</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              With your consent, our website uses <strong>Google Analytics</strong> (a web analysis service provided by Google LLC). Google Analytics uses cookies to analyze how visitors use our site. The information generated is anonymous (e.g., page views, session duration, and device type).
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              We strictly comply with Google's policy and **do not send any Personally Identifiable Information (PII)** like email addresses, names, or phone numbers to Google Analytics. You can choose to accept or decline these cookies via the banner shown on our site.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">4. How We Use Your Data</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              We use the collected information for the following purposes:
            </p>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
              <li>To create and secure your user account.</li>
              <li>To run calculations for the DSE Admission Option form matching.</li>
              <li>To improve our website structure, search performance, and AI chatbot responses.</li>
              <li>To send you important system updates, OTP verifications, or password resets via email.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">5. Data Sharing & Security</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              We do not sell, trade, or rent your personal information to third parties. All passwords are encrypted using secure modern hashing algorithms (`bcrypt`), and web communication is protected via SSL (HTTPS) transmission.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">6. External Links & Media Disclaimer</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Our website displays links to external college portals and public educational images for informational reference. We do not control or endorse the privacy practices or content of third-party institutional websites. All images, logos, and links are used under non-commercial educational Fair Use.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">7. Contact Us</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              If you have any questions about this Privacy Policy or want to request deletion of your account data or media takedowns, please contact our support team at <span className="text-blue-600 font-medium">info.diplomasenior@gmail.com</span>.
            </p>
          </section>
        </div>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <Link to="/" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors">
            &larr; Back to Homepage
          </Link>
        </div>

      </div>
    </div>
  );
}
