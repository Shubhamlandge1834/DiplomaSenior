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
  const { login } = useAuth();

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
    <div className="pt-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="max-w-3xl mx-auto mb-6">
        <div className="p-6 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-900 text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <span className="text-2xl">🔒</span>
            <h2 className="text-xl md:text-2xl font-bold">Secure Login Required</h2>
          </div>
          <p className="text-sm md:text-base text-blue-800">
            Access advanced filters, sorting, personalized tools, and premium insights after signing in.
          </p>
        </div>
      </div>
      <div className="w-full max-w-lg mx-auto bg-white p-8 rounded-2xl shadow-xl border border-gray-200">
        <h1 className="text-3xl font-extrabold mb-3 text-gray-900">Welcome back</h1>
        {location.state?.reason === 'filters' && (
          <div className="mb-4 text-sm md:text-base text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-3">
            To access advanced filters and sorting, please sign in to your account.
          </div>
        )}
        {error && <div className="mb-3 text-red-600 text-sm md:text-base">{error}</div>}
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
        By continuing, you agree to our <span className="underline">terms</span> and <span className="underline">privacy policy</span>.
      </div>
    </div>
  );
}


