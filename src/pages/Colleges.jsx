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
  const [openIdx, setOpenIdx] = useState(null);

  useEffect(() => { setOpenIdx(null); }, [page]);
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
                  const isOpen = openIdx === idx;
                  const isBlurred = !user && idx >= 3;
                  return (
                    <div key={item.code} className={`border border-gray-200 rounded-xl bg-gray-50 shadow-sm transition-all ${isBlurred ? 'blur-[3px] select-none pointer-events-none' : ''}`}>
                      <button
                        onClick={() => !isBlurred && setOpenIdx(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-100 transition-colors"
                        disabled={isBlurred}
                      >
                        <div className="flex items-center gap-3 text-left">
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200 text-nowrap">
                            {item.code}
                          </span>
                          <span className="font-medium text-gray-900">{item.name}</span>
                        </div>
                        <span className="text-gray-500 text-xl ml-2">{isOpen ? '−' : '+'}</span>
                      </button>
                      {isOpen && !isBlurred && (
                        <div className="px-4 pb-4 text-sm text-gray-700">
                          <p className="mb-3">Explore programs, cut-offs, seat matrix, and more for this college.</p>
                          <button
                            onClick={() => navigate(`/colleges/${item.code}`)}
                            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            View College Details
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }))}
            </div>

            {/* Locked Overlay for Premium Access */}
            {!user && filteredColleges.length > 3 && (
              <div className="mt-8 p-6 rounded-2xl border border-blue-100 bg-blue-50 text-blue-900 text-center max-w-xl mx-auto shadow-md space-y-3">
                <div className="font-semibold text-lg">🔒 Login Required for Full Results</div>
                <div className="text-sm">
                  Showing first 5 colleges. Login to search and explore all <strong className="text-blue-700">{filteredColleges.length}</strong> participating institutions.
                </div>
                <button
                  onClick={() => navigate('/login')}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-all shadow-md hover:shadow-lg"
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
    </div>
  );
}
