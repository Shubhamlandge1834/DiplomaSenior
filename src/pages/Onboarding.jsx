import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import rawData from '../data/final_json.json';

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    diplomaCollege: '',
    diplomaStatus: '', // 'Completed' or 'Pursuing'
    passingYear: '',
    tenthRollNo: '',
    tenthMarks: '',
    totalMarks: '',
    obtainedMarks: '',
    percentage: '',
    category: '',
    gender: '',
  });
  const [error, setError] = useState('');
  const categories = useMemo(() => {
    const set = new Set();
    for (const row of rawData) {
      const c = row['category'];
      if (c) set.add(String(c));
    }
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b)));
  }, []);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user]);

  function computePercent(total, obtained) {
    const t = Number(total); const o = Number(obtained);
    if (!t || !o) return '';
    return (Math.round((o / t) * 10000) / 100).toFixed(2);
  }

  useEffect(() => {
    const computed = computePercent(form.totalMarks, form.obtainedMarks);
    if (computed) setForm(f => ({ ...f, percentage: computed }));
  }, [form.totalMarks, form.obtainedMarks]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form)
      });
      if (!res.ok) {
        let msg = 'Failed';
        try { const j = await res.json(); if (j?.error) msg = j.error; } catch { }
        throw new Error(msg);
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-lg bg-white p-6 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-2xl font-bold mb-2 text-gray-900">Complete your profile</h1>
        <div className="mb-3 p-3 text-center text-red-700 bg-red-50 border border-red-200 rounded-lg font-semibold">Please review details carefully. After submission these details cannot be modified.</div>
        {error && <div className="mb-3 text-red-600 text-sm">{error}</div>}
        <form onSubmit={submit} className="grid grid-cols-1 gap-3">

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Diploma Status <span className="text-red-500">*</span></label>
            <select className="w-full border rounded-lg px-3 py-2" value={form.diplomaStatus} onChange={e => setForm({ ...form, diplomaStatus: e.target.value })}>
              <option value="">Select Status</option>
              <option value="Completed">Completed</option>
              <option value="Pursuing">Pursuing</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Diploma College Name <span className="text-red-500">*</span></label>
            <input className="w-full border rounded-lg px-3 py-2" placeholder="Enter college name" value={form.diplomaCollege} onChange={e => setForm({ ...form, diplomaCollege: e.target.value })} />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Passing Year (Diploma) <span className="text-red-500">*</span></label>
            <input className="w-full border rounded-lg px-3 py-2" placeholder="YYYY" type="number" value={form.passingYear} onChange={e => setForm({ ...form, passingYear: e.target.value })} />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">10th Marks (Out of 500) <span className="text-red-500">*</span></label>
            <input className="w-full border rounded-lg px-3 py-2" placeholder="Obtained marks" type="number" value={form.tenthMarks} onChange={e => setForm({ ...form, tenthMarks: e.target.value })} />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">10th Board Roll No <span className="text-red-500">*</span></label>
            <input className="w-full border rounded-lg px-3 py-2" placeholder="Enter roll number" value={form.tenthRollNo} onChange={e => setForm({ ...form, tenthRollNo: e.target.value })} />
          </div>

          {/* Conditional Fields for Completed Diploma Marks ONLY */}
          {form.diplomaStatus === 'Completed' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Diploma Total Marks <span className="text-red-500">*</span></label>
                  <input className="w-full border rounded-lg px-3 py-2" placeholder="Total" type="number" value={form.totalMarks} onChange={e => setForm({ ...form, totalMarks: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Obtained Marks <span className="text-red-500">*</span></label>
                  <input className="w-full border rounded-lg px-3 py-2" placeholder="Obtained" type="number" value={form.obtainedMarks} onChange={e => setForm({ ...form, obtainedMarks: e.target.value })} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Percentage (Auto-calculated)</label>
                <input className="w-full border rounded-lg px-3 py-2 bg-gray-50" placeholder="%" value={form.percentage} readOnly />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Category <span className="text-red-500">*</span></label>
              <select className="w-full border rounded-lg px-3 py-2" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                <option value="">Select</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Gender <span className="text-red-500">*</span></label>
              <select className="w-full border rounded-lg px-3 py-2" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mt-2 font-semibold">Save Profile</button>
        </form>
        <div className="mt-3 p-3 text-center text-red-700 bg-red-50 border border-red-200 rounded-lg font-semibold">Confirm once more: these records will be locked post submission.</div>
      </div>
    </div>
  );
}
