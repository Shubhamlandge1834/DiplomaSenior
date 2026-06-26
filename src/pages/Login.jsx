import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading, login } = useAuth();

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

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);

      if (user && user.role === 'admin') {
        navigate('/admin');
        return;
      }

      // Check if profile is complete
      const prof = await fetch('/api/profile', { credentials: 'include' });
      if (prof.ok) {
        const data = await prof.json().catch(() => ({}));
        if (!data.profile || !data.profile.diploma_college) {
          navigate('/onboarding');
          return;
        }
      }

      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-40 pb-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-lg mx-auto bg-white p-8 rounded-2xl shadow-xl border border-gray-200">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Welcome back</h1>
        {location.state?.reason === 'filters' && (
          <div className="mb-4 text-sm md:text-base text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-3">
            To access advanced filters and sorting, please sign in to your account.
          </div>
        )}
        {error && (
          <div className="mb-4 p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 shadow-sm animate-shake">
            <span className="text-xl">⚠️</span>
            <div className="flex-1">
              <p className="font-bold">Login Failed</p>
              <p className="text-xs text-red-600 mt-0.5">{error}. Please verify your email and password, and try again.</p>
            </div>
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <input
            className="w-full border rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={loading}
            required
          />
          <input
            className="w-full border rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={loading}
            required
          />
          <button
            className={`w-full px-5 py-3 rounded-lg text-base font-semibold ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'} text-white shadow-lg transition-colors`}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <div className="mt-4 text-sm md:text-base text-gray-600 flex items-center justify-between">
          <span>No account? <Link className="text-blue-600 hover:text-blue-700 font-medium" to="/register">Register</Link></span>
          <Link className="text-blue-600 hover:text-blue-700 font-medium" to="/forgot-password">Forgot password?</Link>
        </div>
      </div>
      <div className="max-w-lg mx-auto mt-6 text-center text-gray-600 text-sm">
        By continuing, you agree to our <Link to="/terms" className="underline text-blue-600 hover:text-blue-800">terms</Link> and <Link to="/privacy" className="underline text-blue-600 hover:text-blue-800">privacy policy</Link>.
      </div>
    </div>
  );
}


