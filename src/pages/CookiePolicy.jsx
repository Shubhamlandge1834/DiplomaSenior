import React from 'react';
import { Link } from 'react-router-dom';

export default function CookiePolicy() {
  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            🍪 Cookie Settings
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Cookie Policy
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Last updated: June 2026
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-150 space-y-6">
          <p className="text-sm text-gray-600 leading-relaxed">
            This website uses cookies to give you the best experience possible. Here is a simple explanation of what we track and why:
          </p>

          <div className="space-y-4">
            {/* Essential cookies */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <h3 className="font-semibold text-sm text-gray-900 flex items-center gap-2">
                🔒 Essential Session Cookies
              </h3>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                We use a cookie named <strong>auth_token</strong> to keep you securely logged in as you navigate between pages. This cookie is strictly necessary for our account functionality to work and is handled automatically.
              </p>
            </div>

            {/* Analytics cookies */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <h3 className="font-semibold text-sm text-gray-900 flex items-center gap-2">
                📊 Optional Analytics Cookies
              </h3>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                If you click "Accept Cookies" on our banner, we load Google Analytics to understand anonymous visitor counts and popular pages. **We do not send your name, email, or mobile number to Google.**
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <h2 className="text-lg font-bold text-gray-900">How to opt-out</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              If you wish to change your choices, you can clear your browser's history and cookies for this site. The banner will reappear, allowing you to choose again. You can also block all cookies directly inside your browser settings.
            </p>
          </div>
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
