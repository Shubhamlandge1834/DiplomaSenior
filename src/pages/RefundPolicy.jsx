import React from 'react';
import { Link } from 'react-router-dom';

export default function RefundPolicy() {
  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            Billing & Subscriptions
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Refund & Cancellation Policy
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Last updated: June 2026
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-150 space-y-6">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">1. No Refund Policy</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              All subscription and membership plans purchased on DiplomaSenior are non-refundable. Once a payment has been successfully completed, it cannot be cancelled or refunded under any circumstances. Users are advised to carefully review the plan details, pricing, and features before making a purchase.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">2. Payment Issues</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              If a payment fails, is deducted without successful activation, or if a duplicate transaction occurs due to a technical issue, users should contact our support team. We will investigate the issue and provide appropriate assistance as quickly as possible.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">3. Cancellation Policy</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Once a subscription or membership plan has been successfully purchased, it cannot be cancelled. Users are advised to carefully review the plan details, features, and pricing before completing their purchase. By making a payment, the user acknowledges and agrees that the purchase is final and no cancellation requests will be accepted.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">4. Contact Us</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              For any payment-related queries, transaction issues, or support requests, please contact us using the following details:
            </p>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2 mt-2">
              <p className="text-sm text-gray-700">
                <strong>Email:</strong>{' '}
                <a href="mailto:info.diplomasenior@gmail.com" className="text-blue-600 hover:underline">
                  info.diplomasenior@gmail.com
                </a>
              </p>
              <p className="text-sm text-gray-700 flex items-center gap-3">
                <strong>Social Media:</strong>{' '}
                <a href="https://instagram.com/diplomaseniors" target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:underline font-semibold">
                  Instagram
                </a>
                <span>•</span>
                <a href="https://t.me/diplomasenior" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-semibold">
                  Telegram Channel
                </a>
              </p>
            </div>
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
