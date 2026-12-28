import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import TurnstileWidget from '../components/TurnstileWidget';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [resetLink, setResetLink] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, turnstileToken })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send password reset link.');
      }

      setResetLink(data.resetLink || '');
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4 relative overflow-hidden">
      <div className="w-full max-w-lg bg-white p-8 rounded-3xl shadow-xl border border-gray-150 relative z-10 my-8">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2"></div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Forgot Password</h1>
          <p className="text-gray-500 text-sm mt-1">Enter your registered email address to receive a secure reset link.</p>
        </div>

        {error && (
          <div className="mb-5 p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 shadow-sm">
            <span className="text-xl"></span>
            <div className="flex-1">
              <p className="font-bold">Reset Request Failed</p>
              <p className="text-xs text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {sent ? (
          <div className="space-y-4 text-center py-4">
            <div className="text-5xl animate-bounce">📨</div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-800 shadow-sm text-left">
              <p className="font-bold text-lg mb-1 text-center text-emerald-900">Request Processed</p>
              <p className="text-sm text-emerald-700 text-center leading-relaxed">If that email exists in our system, we will send a secure password reset link to it. Please check your inbox and spam folder to proceed.</p>
              {resetLink && (
                <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs shadow-inner">
                  <p className="font-bold mb-1">🔧 Sandbox Mode Recovery Link:</p>
                  <a href={resetLink} className="text-blue-600 underline font-semibold break-all">{resetLink}</a>
                </div>
              )}
            </div>
            <Link 
              to="/login"
              className="mt-4 inline-block w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl transition duration-200 shadow-md hover:shadow-lg focus:outline-none text-center"
            >
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1">
               <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Email Address</label>
               <input 
                 id="email"
                 name="email"
                 autoComplete="email"
                 className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
                 placeholder="email@example.com" 
                 type="email" 
                 value={email} 
                 onChange={e => setEmail(e.target.value)} 
                 required 
                 disabled={loading}
               />
             </div>

            <TurnstileWidget onVerify={setTurnstileToken} />
            <button 
              type="submit"
              disabled={loading}
              className="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl transition duration-200 shadow-md hover:shadow-lg focus:outline-none transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending Request...' : 'Send Reset Link'}
            </button>

            <div className="text-center pt-2">
              <Link to="/login" className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition">
                ← Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
