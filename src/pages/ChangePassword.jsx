import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function ChangePassword() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  if (!user) { navigate('/login'); return null; }

  async function submit(e) {
    e.preventDefault();
    setErr(''); setMsg('');
    const res = await fetch('/api/auth/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ currentPassword, newPassword })
    });
    if (!res.ok) {
      let m = 'Failed to change password';
      try { const j = await res.json(); if (j?.error) m = j.error; } catch {}
      setErr(m); return;
    }
    setMsg('Password updated successfully');
    setCurrentPassword(''); setNewPassword('');
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-md bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-2xl font-bold mb-4 text-gray-900">Change Password</h1>
        {err && <div className="mb-3 text-red-600 text-sm">{err}</div>}
        {msg && <div className="mb-3 text-green-600 text-sm">{msg}</div>}
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Current password" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="New password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Update</button>
        </form>
      </div>
    </div>
  );
}


