import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [refCodeInput, setRefCodeInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const referralCodeFromUrl = params.get('ref') || '';

  async function submit(e) {
    e.preventDefault();
    setError('');
    // client-side validation
    const mobileDigits = (mobile || '').replace(/\D/g, '');
    const emailOk = /.+@.+\..+/.test(email);
    if (!fullName.trim()) { setError('Please enter full name.'); return; }
    if (mobileDigits.length < 10) { setError('Please enter a valid 10-digit mobile number.'); return; }
    if (!emailOk) { setError('Please enter a valid email.'); return; }
    if ((password || '').length < 6) { setError('Password must be at least 6 characters.'); return; }
    setSubmitting(true);
    try {
      const referralCode = (refCodeInput || referralCodeFromUrl || '').trim().toUpperCase();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, fullName, mobile, referralCode })
      });
      if (!res.ok) {
        let msg = 'Register failed';
        try { const j = await res.json(); if (j?.error) msg = j.error; } catch {}
        throw new Error(msg);
      }
      navigate('/onboarding');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-md bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-2xl font-bold mb-1 text-gray-900">Create your account</h1>
        {(referralCodeFromUrl || refCodeInput) && (
          <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-md px-2 py-1 inline-block mb-3">Referral applied</p>
        )}
        {error && <div className="mb-3 text-red-600 text-sm">{error}</div>}
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Full name" type="text" value={fullName} onChange={e => setFullName(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Mobile number" type="tel" value={mobile} onChange={e => setMobile(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Referral code (optional)" type="text" value={refCodeInput} onChange={e => setRefCodeInput(e.target.value)} />
          <button disabled={submitting} className={`w-full px-4 py-2 text-white rounded-lg ${submitting ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>{submitting ? 'Creating...' : 'Create account'}</button>
        </form>
        <p className="mt-3 text-sm text-gray-600">Already have an account? <Link className="text-blue-600" to="/login">Login</Link></p>
      </div>
    </div>
  );
}

