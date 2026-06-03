import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import rawData from '../data/final_json.json';

export default function Onboarding() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [showWarningModal, setShowWarningModal] = useState(true);
  const [form, setForm] = useState({
    diplomaCollege: '',
    diplomaStatus: '', // 'Completed' or 'Pursuing'
    passingYear: '',
    dob: '',
    totalMarks: '',
    obtainedMarks: '',
    percentage: '',
    category: '',
    gender: '',
  });
  const [error, setError] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categories = useMemo(() => {
    const set = new Set();
    for (const row of rawData) {
      const c = row['category'];
      if (c) set.add(String(c));
    }
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b)));
  }, []);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (isSubmitting) return;
    (async () => {
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) {
            navigate('/profile');
          }
        }
      } catch (error) {
        console.error('Error fetching profile in onboarding:', error);
      }
    })();
  }, [user, isSubmitting]);

  function computePercent(total, obtained) {
    const t = Number(total); const o = Number(obtained);
    if (!t || !o) return '';
    return (Math.round((o / t) * 10000) / 100).toFixed(2);
  }

  const handleDobChange = (e) => {
    let value = e.target.value;
    value = value.replace(/\D/g, ''); // Keep only numbers
    if (value.length > 2 && value.length <= 4) {
      value = `${value.slice(0, 2)}/${value.slice(2)}`;
    } else if (value.length > 4) {
      value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4, 8)}`;
    }
    setForm(f => ({ ...f, dob: value }));
  };

  useEffect(() => {
    const computed = computePercent(form.totalMarks, form.obtainedMarks);
    if (computed) setForm(f => ({ ...f, percentage: computed }));
  }, [form.totalMarks, form.obtainedMarks]);

  function handleSaveClick(e) {
    e.preventDefault();
    setError('');

    // Additional frontend validation of other mandatory fields
    if (!form.diplomaCollege || !form.diplomaStatus || !form.passingYear || !form.dob || !form.category || !form.gender) {
      setError('All mandatory fields (Status, College, Year, DOB, Category, and Gender) are required');
      return;
    }

    // Verify DOB format (DD/MM/YYYY)
    const dobRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
    if (!dobRegex.test(form.dob)) {
      setError('Date of Birth must be in the format DD/MM/YYYY (e.g., 28/05/2004)');
      return;
    }

    // Verify total marks, obtained marks, and percentage (should not go beyond 100%)
    if (form.diplomaStatus === 'Completed') {
      const total = Number(form.totalMarks);
      const obtained = Number(form.obtainedMarks);
      const pct = Number(form.percentage);

      if (total <= 0) {
        setError('Diploma Total Marks must be greater than 0');
        return;
      }
      if (obtained < 0) {
        setError('Obtained Marks cannot be negative');
        return;
      }
      if (obtained > total || pct > 100) {
        setError('Obtained Marks cannot be greater than Total Marks (percentage cannot exceed 100%)');
        return;
      }
    }

    setShowConfirmModal(true);
  }

  async function executeSave() {
    setIsSubmitting(true);
    setShowConfirmModal(false);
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
      await refresh();
      setShowSuccessModal(true);
    } catch (err) {
      setError(err.message);
      setIsSubmitting(false);
    }
  }

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4 relative">
      {/* Premium Toggle Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-red-100 overflow-hidden transform transition-all duration-300 scale-100">
            <div className="bg-gradient-to-r from-red-500 to-orange-500 p-6 text-white text-center">
              <div className="text-4xl mb-2 animate-bounce">⚠️</div>
              <h2 className="text-xl font-bold">Important Security Notice</h2>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm leading-relaxed">
                Please provide Valid data
              </p>
              <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-800 text-sm md:text-base font-extrabold rounded-r-lg leading-relaxed shadow-sm">
                These details will be strictly required for future Password Resets and cannot be modified after submission.
              </div>
              <button 
                type="button"
                onClick={() => setShowWarningModal(false)}
                className="w-full py-3 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white font-bold rounded-xl transition duration-200 shadow-md hover:shadow-lg focus:outline-none"
              >
                I Understand, Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-lg bg-white p-6 rounded-xl shadow-lg border border-gray-200 z-10">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h1 className="text-xl font-bold text-gray-900">Complete your profile</h1>
          <style>{`
            @keyframes strongBlink {
              0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
              50% { opacity: 0.5; transform: scale(0.96); box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
            }
          `}</style>
          <button 
            type="button"
            onClick={() => setShowWarningModal(true)}
            className="text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-full flex items-center gap-1 transition"
            style={{ animation: 'strongBlink 1.2s infinite ease-in-out' }}
          >
            ⚠️ Caution
          </button>
        </div>
        <form onSubmit={handleSaveClick} className="grid grid-cols-1 gap-3">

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
            <label className="text-sm font-medium text-gray-700">Date of Birth (DOB) (DD/MM/YYYY) <span className="text-red-500">*</span></label>
            <input 
              className="w-full border rounded-lg px-3 py-2" 
              type="text" 
              placeholder="DD/MM/YYYY" 
              maxLength="10"
              value={form.dob} 
              onChange={handleDobChange} 
              required 
            />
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

          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg text-center font-semibold animate-shake">
              ⚠️ {error}
            </div>
          )}
          <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mt-2 font-semibold">Save Profile</button>
          <button 
            type="button"
            onClick={() => setShowWarningModal(true)}
            className="w-full text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 py-2.5 rounded-lg flex items-center justify-center gap-1 transition"
            style={{ animation: 'strongBlink 1.2s infinite ease-in-out' }}
          >
            ⚠️ Caution
          </button>
        </form>
      </div>
      {/* Custom Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span>⚠️</span> Save Profile?
            </h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">
              Please make sure all details are valid. They will be required for password reset and cannot be updated later. Do you want to save your profile?
            </p>
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-gray-700 font-medium text-sm transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition"
              >
                Confirm & Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-center border border-gray-100">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 text-green-600 mb-4 text-2xl">
              ✓
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Success!</h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">
              Your profile has been saved successfully.
            </p>
            <button
              type="button"
              onClick={() => {
                setShowSuccessModal(false);
                navigate('/');
              }}
              className="w-full py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-sm transition"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
