import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import PaymentModal from '../components/PaymentModal';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [selectedYear, setSelectedYear] = useState('2024');
  const [refStats, setRefStats] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const isPremium = !!user && (user.membershipType === 'silver' || user.membershipType === 'gold');

  const renderAvatar = () => {
    const gender = profile?.gender?.toLowerCase();
    if (gender === 'male') {
      return (
        <svg className="w-20 h-20 shadow-md rounded-full bg-white flex-shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer Border */}
          <circle cx="50" cy="50" r="45" stroke="#5a626a" strokeWidth="4.5" fill="#ffffff" />
          {/* Hair block */}
          <path d="M35 34C35 22 41 18 50 18C59 18 65 22 65 34C65 37 62.5 35.5 61 34C58 31.5 55 32 50 32C45 32 42 31.5 39 34C37.5 35.5 35 37 35 34Z" fill="#5a626a" />
          {/* Head & Neck outline (drawn as the white face cutout and grey borders) */}
          <path d="M50 54.5C43.5 54.5 38.5 49 38.5 40C38.5 31 43.5 25 50 25C56.5 25 61.5 31 61.5 40C61.5 49 56.5 54.5 50 54.5Z" stroke="#5a626a" strokeWidth="4.5" fill="#ffffff" />
          {/* Shoulders */}
          <path d="M20 80C20 68 34 60 41 58.5L41.5 63C43.5 65.5 46.5 67 50 67C53.5 67 56.5 65.5 58.5 63L59 58.5C66 60 80 68 80 80C74 83 62 86 50 86C38 86 26 83 20 80Z" fill="#5a626a" />
        </svg>
      );
    } else if (gender === 'female') {
      return (
        <svg className="w-20 h-20 shadow-md rounded-full bg-white flex-shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer Border */}
          <circle cx="50" cy="50" r="45" stroke="#5a626a" strokeWidth="4.5" fill="#ffffff" />
          {/* Hair block */}
          <path d="M33 38C33 22 41 18 50 18C59 18 67 22 67 38C67 50 64.5 58 60.5 62C58.5 58.5 56.5 57 50 57C43.5 57 41.5 58.5 39.5 62C35.5 58 33 50 33 38Z" fill="#5a626a" />
          {/* Head & Neck outline (drawn as the white face cutout and grey borders) */}
          <path d="M50 51.5C43.5 51.5 38.5 46 38.5 37.5C38.5 29 43.5 23 50 23C56.5 23 61.5 29 61.5 37.5C61.5 46 56.5 51.5 50 51.5Z" stroke="#5a626a" strokeWidth="4.5" fill="#ffffff" />
          {/* Shoulders */}
          <path d="M20 80C20 68 34 60 41 58.5L41.5 63C43.5 65.5 46.5 67 50 67C53.5 67 56.5 65.5 58.5 63L59 58.5C66 60 80 68 80 80C74 83 62 86 50 86C38 86 26 83 20 80Z" fill="#5a626a" />
        </svg>
      );
    } else {
      const initial = (user?.fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U');
      return (
        <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white font-extrabold text-3xl shadow-inner flex-shrink-0">
          {initial}
        </div>
      );
    }
  };

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ college: '', rating: 5, comment: '' });

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    (async () => {
      const res = await fetch('/api/profile', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      setProfile(data.profile || null);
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

  const mType = user?.membershipType || 'free';

  const getMembershipDetails = () => {
    switch (mType) {
      case 'gold':
        return {
          icon: '👑',
          title: 'Gold Member',
          desc: 'All premium features unlocked including unlimited AI option forms & high prompt limits!',
          badgeBg: 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-white',
          showUpgrade: false
        };
      case 'silver':
        return {
          icon: '🥉',
          title: 'Silver Member',
          desc: 'Customized AI Option form (5 Generations & Downloads) & AI doubt assistant unlocked.',
          badgeBg: 'bg-gradient-to-r from-slate-300 via-slate-400 to-slate-500 text-white',
          showUpgrade: true
        };
      case 'free':
      default:
        return {
          icon: '🔒',
          title: 'Free Member',
          desc: 'Upgrade to unlock premium college lists and the AI chatbot.',
          badgeBg: 'bg-gradient-to-r from-gray-400 to-gray-500 text-white',
          showUpgrade: true
        };
    }
  };

  const memDetails = getMembershipDetails();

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
    <div className="pt-20 pb-24 min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Your Profile</h1>
          <p className="text-xl text-gray-600">Manage your account and access premium features</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden h-fit">
              {/* Profile Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-center space-x-4">
                  {renderAvatar()}
                  <div>
                    <h2 className="text-2xl font-bold">{user?.fullName || profile?.name || user?.email}</h2>
                    {user?.email && <p className="text-blue-100/90 text-sm mt-0.5">{user.email}</p>}
                    <p className="text-blue-200 text-xs mt-1">Member since {new Date().getFullYear()}</p>
                  </div>
                </div>
              </div>

              {/* Profile Content */}
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Personal Information */}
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

                  {/* Right Column: Academic Details & Account Settings */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Academic Details</h3>
                      {profile ? (
                        <div className="bg-gray-50 p-4 rounded-xl">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Passing Year</label>
                          <p className="text-gray-900 font-medium">{profile.passing_year || 'Not specified'}</p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">Please complete profile to view academic details.</p>
                      )}
                    </div>

                    {/* Account Settings Box inside the main profile box stacked next to academic details */}
                    <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100/50">
                      <h3 className="text-md font-bold text-gray-900 mb-3">Account</h3>
                      <div className="space-y-2">
                        <button 
                          onClick={() => navigate('/change-password')}
                          className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:text-blue-600 hover:bg-blue-50 bg-white border border-gray-200 rounded-xl transition-all duration-200 font-semibold shadow-sm flex items-center gap-2"
                        >
                          🔐 Change Password
                        </button>
                        <button 
                          onClick={async () => { await logout(); navigate('/login'); }}
                          className="w-full px-4 py-2 text-left text-sm text-red-600 hover:text-red-700 hover:bg-red-50 bg-white border border-red-100 rounded-xl transition-all duration-200 font-semibold shadow-sm flex items-center gap-2"
                        >
                          🚪 Sign Out
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar (Right side of main box) */}
          <div className="space-y-6">
            {/* Membership Status */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
              <div className="text-center">
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl ${memDetails.badgeBg}`}>
                  {memDetails.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {memDetails.title}
                </h3>
                <p className="text-gray-600 mb-4 text-sm leading-relaxed">
                  {memDetails.desc}
                </p>
                {memDetails.showUpgrade ? (
                  <button 
                    onClick={() => navigate('/subscription')}
                    className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    🚀 Upgrade Subscription
                  </button>
                ) : (
                  <div className="w-full px-4 py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl text-center border border-emerald-100 flex items-center justify-center gap-2">
                    👑 Premium Active
                  </div>
                )}
              </div>
            </div>

            {/* Referral Program */}
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-gray-900">Referral Program</h3>
                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700 font-bold">New</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">Invite friends and earn rewards when they register.</p>
              {refStats ? (
                <>
                  <div className="bg-gray-50 p-3 rounded-xl text-sm mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Your referral code</span>
                      <button
                        onClick={() => {
                          if (refStats.referralCode) {
                            navigator.clipboard.writeText(refStats.referralCode);
                            setCodeCopied(true);
                            setTimeout(() => setCodeCopied(false), 2000);
                          }
                        }}
                        className={`text-xs font-semibold transition-colors ${codeCopied ? 'text-emerald-600 font-bold' : 'text-blue-600 hover:underline'}`}
                      >
                        {codeCopied ? '✓ Copied!' : 'Copy Code'}
                      </button>
                    </div>
                    <div className="text-2xl font-extrabold tracking-widest text-gray-900 mt-1">{refStats.referralCode || '—'}</div>
                    <div className="text-xs text-gray-500 mt-1">Share this 6-digit code (last 6 digits of your mobile)</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-xl text-sm">
                    {(() => {
                      const rawLink = refStats.link || (refStats.referralCode ? `https://diplomasenior.com/register?ref=${refStats.referralCode}` : '');
                      const cleanLink = rawLink.replace(/https?:\/\/[^/]*vercel\.app/g, 'https://diplomasenior.com');

                      return (
                        <>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-gray-500">Invite link</span>
                            <button
                              onClick={() => {
                                if (cleanLink) {
                                  navigator.clipboard.writeText(cleanLink);
                                  setLinkCopied(true);
                                  setTimeout(() => setLinkCopied(false), 2000);
                                }
                              }}
                              className={`text-xs font-semibold transition-colors ${linkCopied ? 'text-emerald-600 font-bold' : 'text-blue-600 hover:underline'}`}
                            >
                              {linkCopied ? '✓ Copied!' : 'Copy Link'}
                            </button>
                          </div>
                          <div className="text-gray-900 break-all select-all font-mono text-xs">{cleanLink || 'Generating...'}</div>
                        </>
                      );
                    })()}
                  </div>
                  <button
                    onClick={() => {
                      const rawLink = refStats.link || (refStats.referralCode ? `https://diplomasenior.com/register?ref=${refStats.referralCode}` : '');
                      const shareUrl = rawLink ? rawLink.replace(/https?:\/\/[^/]*vercel\.app/g, 'https://diplomasenior.com') : 'https://diplomasenior.com/register';
                      const code = refStats.referralCode || '';
                      const message = `✨ Your college journey starts here!\n\nI’m using DiplomaSenior to find the best colleges using real cut-offs, seat matrix, premium AI guidance, and reports. It’s accurate, fast, and super helpful.\n\n📌 Use my referral code: ${code}\n🔗 Create your account: ${shareUrl}\n\nBonus: Use the link or code during signup to unlock rewards. Let’s secure your seat this year! 🎯📚`;
                      if (navigator.share) {
                        navigator.share({ title: 'Join DiplomaSenior', text: message, url: shareUrl }).catch(() => {});
                      } else {
                        navigator.clipboard.writeText(message);
                        alert('Share message with referral link copied to clipboard!');
                      }
                    }}
                    className="mt-3 w-full px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 cursor-pointer"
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


