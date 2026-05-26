import React, { useState } from 'react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/request-reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email })
    });
    if (!res.ok) { setError('Failed to send reset link'); return; }
    setSent(true);
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-md bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-2xl font-bold mb-4 text-gray-900">Forgot password</h1>
        {error && <div className="mb-3 text-red-600 text-sm">{error}</div>}
        {sent ? (
          <p className="text-sm text-gray-700">If an account exists, a reset link has been sent.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <input className="w-full border rounded-lg px-3 py-2" placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Send reset link</button>
          </form>
        )}
      </div>
    </div>
  );
}


