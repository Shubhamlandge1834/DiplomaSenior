import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [selectedYear, setSelectedYear] = useState('2024');
  const [isPremium, setIsPremium] = useState(false);
  const [refStats, setRefStats] = useState(null);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ college: '', rating: 5, comment: '' });

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    (async () => {
      const res = await fetch('/api/profile', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      setProfile(data.profile || null);
      // TODO: replace with actual premium status from API
      setIsPremium(!!data?.profile?.is_premium);
      try {
        const rs = await fetch('/api/referrals/stats', { credentials: 'include' });
        if (rs.ok) {
          const s = await rs.json();
          setRefStats(s);
        }
      } catch {}
    })();
  }, [user]);

  const passingYears = ['2020', '2021', '2022', '2023', '2024', '2025'];

  const handleDownloadReport = () => {
    if (!isPremium) { alert('Please upgrade to Premium to download reports'); return; }
    alert('Downloading your personalized college report...');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    // TODO: POST to API for storing pending review
    alert('Review submitted. It will be visible after admin approval.');
    setShowReviewForm(false);
    setNewReview({ college: '', rating: 5, comment: '' });
  };

  return (
    <div className="pt-20 min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Your Profile</h1>
          <p className="text-xl text-gray-600">Manage your account and access premium features</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
              {/* Profile Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center text-3xl">
                    {profile?.gender === 'male' ? '👨' : profile?.gender === 'female' ? '👩' : (user?.email?.charAt(0).toUpperCase() || 'U')}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{profile?.name || user?.email}</h2>
                    <p className="text-blue-100">Member since {new Date().getFullYear()}</p>
                  </div>
                </div>
              </div>

              {/* Profile Content */}
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
          {profile ? (
            <>
                        <div className="bg-gray-50 p-4 rounded-xl">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Diploma College</label>
                          <p className="text-gray-900 font-medium">{profile.diploma_college || 'Not specified'}</p>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-xl">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Marks</label>
                          <p className="text-gray-900 font-medium">
                            {profile.obtained_marks}/{profile.total_marks} ({profile.percentage}%)
                          </p>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-xl">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                          <p className="text-gray-900 font-medium">{profile.category || 'Not specified'}</p>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-xl">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                          <p className="text-gray-900 font-medium">{profile.gender || 'Not specified'}</p>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <div className="text-6xl mb-4">📝</div>
                        <p className="text-gray-600 mb-4">No profile information yet</p>
                        <button 
                          onClick={() => navigate('/onboarding')}
                          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200"
                        >
                          Complete Profile
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Preferences</h3>
                    
                    {/* Passing Year Selector */}
                    <div className="bg-gray-50 p-4 rounded-xl">
                      <label className="block text-sm font-medium text-gray-700 mb-3">Passing Year</label>
                      <div className="grid grid-cols-3 gap-2">
                        {passingYears.map((year) => (
                          <button
                            key={year}
                            onClick={() => setSelectedYear(year)}
                            className={`px-3 py-2 rounded-lg font-medium transition-all duration-200 ${
                              selectedYear === year
                                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                            }`}
                          >
                            {year}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Currently showing data for {selectedYear}
                      </p>
                    </div>

                    {/* Submit Review (only inside profile) */}
                    <div className="bg-gray-50 p-4 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-gray-700">Share a Review</label>
                        <button
                          onClick={() => setShowReviewForm(v => !v)}
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {showReviewForm ? 'Cancel' : 'Write Review'}
                        </button>
                      </div>
                      {showReviewForm && (
                        <form onSubmit={submitReview} className="space-y-3">
                          <input
                            type="text"
                            required
                            placeholder="College name"
                            value={newReview.college}
                            onChange={(e) => setNewReview({ ...newReview, college: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                          />
                          <div className="flex items-center space-x-2">
                            {[1,2,3,4,5].map(star => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setNewReview({ ...newReview, rating: star })}
                                className={`text-2xl ${star <= newReview.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                              >
                                ⭐
                              </button>
                            ))}
                          </div>
                          <textarea
                            required
                            rows={3}
                            placeholder="Your review"
                            value={newReview.comment}
                            onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                          />
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                            Submit for approval
                          </button>
                        </form>
                      )}
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Membership Status */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
              <div className="text-center">
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl ${
                  isPremium ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-gradient-to-r from-gray-400 to-gray-500'
                }`}>
                  {isPremium ? '👑' : '🔒'}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {isPremium ? 'Premium Member' : 'Free Member'}
                </h3>
                <p className="text-gray-600 mb-4">
                  {isPremium 
                    ? 'Access to all premium features including PDF reports' 
                    : 'Upgrade to unlock premium features'
                  }
                </p>
                {!isPremium && (
                  <button 
                    onClick={() => navigate('/subscription')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-xl hover:from-yellow-600 hover:to-orange-600 transform hover:scale-105 transition-all duration-200"
                  >
                    Upgrade to Premium
                  </button>
                )}
              </div>
            </div>


            {/* Account Actions */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Account</h3>
              <div className="space-y-3">
                <button 
                  onClick={() => navigate('/change-password')}
                  className="w-full px-4 py-2 text-left text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200"
                >
                  🔐 Change Password
                </button>
                <button 
                  onClick={() => navigate('/onboarding')}
                  className="w-full px-4 py-2 text-left text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200"
                >
                  ✏️ Edit Profile
                </button>
                <button 
                  onClick={() => {/* Add logout logic */}}
                  className="w-full px-4 py-2 text-left text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors duration-200"
                >
                  🚪 Sign Out
                </button>
              </div>
            </div>

            {/* Referral Program */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-gray-900">Referral Program</h3>
                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700">New</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">Invite friends and earn rewards when they register.</p>
              {refStats ? (
                <>
                  <div className="bg-gray-50 p-3 rounded-xl text-sm mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Your referral code</span>
                      <button
                        onClick={() => { if (refStats.referralCode) { navigator.clipboard.writeText(refStats.referralCode); } }}
                        className="text-blue-600 text-xs hover:underline"
                      >
                        Copy Code
                      </button>
                    </div>
                    <div className="text-2xl font-extrabold tracking-widest text-gray-900 mt-1">{refStats.referralCode || '—'}</div>
                    <div className="text-xs text-gray-500 mt-1">Share this 6-digit code (last 6 digits of your mobile)</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-xl text-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-700">Invite link</span>
                      <button
                        onClick={() => { if (refStats.link) { navigator.clipboard.writeText(refStats.link); } }}
                        className="text-blue-600 text-xs hover:underline"
                      >
                        Copy Link
                      </button>
                    </div>
                    <div className="text-gray-900 break-all select-all">{refStats.link || 'Generating...'}</div>
                  </div>
                  <button
                    onClick={() => {
                      const baseSite = (refStats.link || '').split('?')[0] || (window?.location?.origin || '');
                      const code = refStats.referralCode || '';
                      const message = `✨ Your college journey starts here!\n\nI’m using DiplomaSenior to find the best colleges using real cut-offs, seat matrix, premium AI guidance, and reports. It’s accurate, fast, and super helpful.\n\n📌 Use my referral code: ${code}\n🔗 Create your account: ${baseSite}\n\nBonus: Use the code during signup to unlock rewards. Let’s secure your seat this year! 🎯📚`;
                      if (navigator.share) {
                        navigator.share({ title: 'Join DiplomaSenior', text: message, url: baseSite }).catch(() => {});
                      } else {
                        navigator.clipboard.writeText(message);
                        alert('Share message copied to clipboard!');
                      }
                    }}
                    className="mt-3 w-full px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200"
                  >
                    Share with friends
                  </button>
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold text-blue-700">{refStats.referredCount}</div>
                      <div className="text-xs text-blue-800">Friends joined</div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold text-emerald-700">{refStats.rewardPoints}</div>
                      <div className="text-xs text-emerald-800">Rewards</div>
                    </div>
                  </div>
                  {refStats.recent?.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-gray-900 mb-2">Recent joins</div>
                      <ul className="space-y-2 text-sm">
                        {refStats.recent.map((r, i) => (
                          <li key={i} className="flex items-center justify-between">
                            <span className="text-gray-700 truncate mr-2">{r.name || r.email}</span>
                            <span className="text-xs text-gray-500">{new Date(r.created_at).toLocaleDateString()}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
            </>
          ) : (
                <div className="text-sm text-gray-500">Loading referral info…</div>
          )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


