import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import TurnstileWidget from '../components/TurnstileWidget';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [refCodeInput, setRefCodeInput] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [sandboxOtp, setSandboxOtp] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const referralCodeFromUrl = params.get('ref') || '';

  const { user, loading: authLoading } = useAuth();

  React.useEffect(() => {
    if (!authLoading && user) {
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        fetch('/api/profile', { credentials: 'include' })
          .then(res => {
            if (res.ok) return res.json();
            throw new Error();
          })
          .then(data => {
            if (!data.profile || !data.profile.diploma_college) {
              navigate('/onboarding');
            } else {
              navigate('/');
            }
          })
          .catch(() => {
            navigate('/');
          });
      }
    }
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-blue-900 font-semibold animate-pulse">Verifying session...</p>
        </div>
      </div>
    );
  }

  async function handleSendOtp() {
    setError('');
    const emailOk = /.+@.+\..+/.test(email);
    if (!emailOk) {
      setError('Please enter a valid email address first.');
      return;
    }

    setOtpLoading(true);
    try {
      const res = await fetch('/api/auth/register-send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstileToken })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send OTP.');
      }

      setOtpSent(true);
      setSandboxOtp(data.otp || '');
      if (data.otp) {
        alert(`OTP Generated! [SANDBOX OTP: ${data.otp}]`);
      } else {
        alert('OTP sent successfully to your email!');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    // client-side validation
    const mobileDigits = (mobile || '').replace(/\D/g, '');
    const emailOk = /.+@.+\..+/.test(email);

    if (!fullName.trim()) { setError('Please enter full name.'); return; }
    if (mobileDigits.length < 10) { setError('Please enter a valid 10-digit mobile number.'); return; }
    if (!emailOk) { setError('Please enter a valid email.'); return; }
    if (!otp.trim()) { setError('Please enter the OTP sent to your email.'); return; }
    if ((password || '').length < 6) { setError('Password must be at least 6 characters.'); return; }

    setSubmitting(true);
    try {
      const referralCode = (refCodeInput || referralCodeFromUrl || '').trim().toUpperCase();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, fullName, mobile, referralCode, otp })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Reload to trigger Auth state update
      window.location.href = '/onboarding';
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
        <p className="text-gray-500 text-xs mb-4">Complete details and verify your email to start.</p>
        
        {(referralCodeFromUrl || refCodeInput) && (
          <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-md px-2 py-1 inline-block mb-3">Referral applied</p>
        )}
        
        {error && <div className="mb-3 text-red-600 text-sm font-semibold">⚠️ {error}</div>}
        
        <form onSubmit={submit} className="space-y-3">
          <input 
            id="fullName"
            name="fullName"
            autoComplete="name"
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            placeholder="Full name" 
            type="text" 
            value={fullName} 
            onChange={e => setFullName(e.target.value)} 
            disabled={submitting}
          />
          <input 
            id="mobile"
            name="mobile"
            autoComplete="tel"
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            placeholder="Mobile number" 
            type="tel" 
            value={mobile} 
            onChange={e => setMobile(e.target.value)} 
            disabled={submitting}
          />
          
          <div className="flex gap-2">
            <input 
              id="email"
              name="email"
              autoComplete="email"
              className="flex-1 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
              placeholder="Email address" 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              disabled={submitting || otpSent}
            />
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={otpLoading || submitting || !email}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold rounded-lg shadow-sm transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              {otpLoading ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
            </button>
          </div>
          {!otpSent && <TurnstileWidget onVerify={setTurnstileToken} />}

          {otpSent && (
            <div className="space-y-1 bg-blue-50 border border-blue-100 p-3 rounded-lg">
              <label className="text-xs font-bold text-blue-800 uppercase tracking-wider block block mb-1">Enter verification OTP</label>
              <input 
                id="otp"
                name="otp"
                autoComplete="one-time-code"
                className="w-full border rounded-lg px-3 py-2 font-mono text-center tracking-widest text-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                placeholder="6-digit code" 
                type="text" 
                maxLength="6"
                value={otp} 
                onChange={e => setOtp(e.target.value)} 
                disabled={submitting}
              />
            </div>
          )}

          <input 
            id="password"
            name="password"
            autoComplete="new-password"
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            placeholder="Password (min. 6 chars)" 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            disabled={submitting}
          />
          <input 
            id="referralCode"
            name="referralCode"
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
            placeholder="Referral code (optional)" 
            type="text" 
            value={refCodeInput} 
            onChange={e => setRefCodeInput(e.target.value)} 
            disabled={submitting}
          />
          
          <button 
            disabled={submitting || !otpSent} 
            className={`w-full px-4 py-2 text-white font-bold rounded-lg transition ${
              submitting || !otpSent 
                ? 'bg-blue-300 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'
            }`}
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="mt-3 text-sm text-gray-600">Already have an account? <Link className="text-blue-600 hover:underline" to="/login">Login</Link></p>
        <div className="mt-6 text-center text-gray-600 text-xs border-t pt-4">
          By continuing, you agree to our <Link to="/terms" className="underline text-blue-600 hover:text-blue-800">terms</Link> and <Link to="/privacy" className="underline text-blue-600 hover:text-blue-800">privacy policy</Link>.
        </div>
      </div>
    </div>
  );
}
