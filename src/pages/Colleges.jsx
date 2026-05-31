import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import rawData from '../data/final_json.json';


function toTitleCase(str) {
  return str.replace(
    /\w\S*/g,
    text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
  );
}

function extractCollegeCode(collegeName) {
  // Extract number at the beginning
  const match = collegeName.match(/^(\d+)/);
  return match ? match[1] : "";
}

function cleanCollegeName(collegeName) {
  // Remove the ID prefix (e.g., "1002 ", "1005 ", etc.) from college names
  // Pattern: remove numbers at the beginning followed by a space
  const cleaned = collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
  return toTitleCase(cleaned);
}

export default function Colleges() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [page, setPage] = useState(1);
  const perPage = 10;
  const [searchQuery, setSearchQuery] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Load profile data
  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };
    loadProfile();
  }, [user]);



  // Original colleges list (Deduplicated with Code)
  const colleges = useMemo(() => {
    const map = new Map();
    for (const row of rawData) {
      const rawName = row["college_name"] || "";
      const code = extractCollegeCode(rawName);
      const name = cleanCollegeName(rawName);
      if (code && !map.has(code)) {
        map.set(code, { code, name, rawName });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const filteredColleges = useMemo(() => {
    if (!searchQuery) return colleges;
    const lowerQuery = searchQuery.toLowerCase();
    return colleges.filter(c => 
      c.name.toLowerCase().includes(lowerQuery) || 
      c.code.includes(lowerQuery)
    );
  }, [colleges, searchQuery]);

  const totalPages = Math.ceil(filteredColleges.length / perPage);
  const current = useMemo(() => {
    if (!user) {
      return filteredColleges.slice(0, 5);
    }
    return filteredColleges.slice((page - 1) * perPage, page * perPage);
  }, [user, filteredColleges, page, perPage]);
  useEffect(() => { setPage(1); }, [searchQuery]);

  return (
    <div className="pt-20 min-h-screen px-4 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Colleges</h1>
          <p className="text-gray-600">Explore participating colleges</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex flex-col items-center justify-center mb-10 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">Know more about colleges</h2>
              <p className="text-gray-600 mb-8 max-w-2xl mx-auto">Browse through our comprehensive list of participating colleges. Use the search bar below to quickly find your desired institution by name or code.</p>
              
              <div className="w-full max-w-3xl relative group">
                {!user && (
                  <div
                    className="absolute inset-0 z-20 cursor-pointer rounded-2xl"
                    onClick={() => setShowLoginModal(true)}
                  />
                )}
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                  <svg className="h-6 w-6 text-gray-400 group-focus-within:text-blue-500 transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search colleges by name or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-14 pr-6 py-4 text-lg text-gray-900 bg-gray-50 rounded-2xl border-2 border-gray-200 shadow-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 hover:shadow-md hover:border-gray-300"
                />
              </div>
            </div>

            <div className="space-y-3">
              {current.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No colleges found matching "{searchQuery}"
                </div>
              ) : (
                current.map((item, idx) => {
                  const isBlurred = !user && idx >= 3;
                  return (
                    <div key={item.code} className={`flex flex-col sm:flex-row sm:items-center sm:justify-between px-5 py-4 border border-gray-200 rounded-xl bg-gray-50 shadow-sm transition-all hover:bg-gray-100/50 hover:shadow-md ${isBlurred ? 'blur-[3px] select-none pointer-events-none' : ''}`}>
                      <div className="flex items-center gap-3 text-left">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200 text-nowrap">
                          {item.code}
                        </span>
                        <span className="font-semibold text-gray-900">{item.name}</span>
                      </div>
                      <div className="mt-3 sm:mt-0 flex-shrink-0">
                        <button
                          onClick={() => !isBlurred && navigate(`/colleges/${item.code}`)}
                          className="w-full sm:w-auto px-4 py-2 text-sm font-semibold bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-100/80 hover:border-transparent rounded-lg transition-all duration-300 shadow-sm"
                          disabled={isBlurred}
                        >
                          View College Details
                        </button>
                      </div>
                    </div>
                  );
                }))}
            </div>

            {/* Locked Overlay for Premium Access */}
            {!user && filteredColleges.length > 3 && (
              <div className="mt-8 p-8 rounded-2xl border border-blue-100/80 bg-blue-50/50 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-5 shadow-sm">
                <div className="flex items-center gap-3 text-blue-900 font-bold text-base bg-blue-100/80 px-4 py-2.5 rounded-xl border border-blue-200/50 shadow-sm">
                  <span>🔒</span>
                  <span>Login Required for Full Results</span>
                </div>
                <button
                  onClick={() => setShowLoginModal(true)}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg w-full"
                >
                  Login to Continue
                </button>
              </div>
            )}

            {user && totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2 mt-6">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className={`px-4 py-2 rounded-lg border transition-colors ${page === 1
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                    }`}
                >
                  ← Previous
                </button>
                <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className={`px-4 py-2 rounded-lg border transition-colors ${page === totalPages
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                    }`}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
      </div>
      
      {/* Login Prompt Modal with Blur Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Login Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please log in to unlock full college search, custom course filters, city selections, and category cutoffs.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
              >
                Login to Continue
              </button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
