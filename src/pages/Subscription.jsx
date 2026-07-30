import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PaymentModal from '../components/PaymentModal';
import { useAuth } from '../auth/AuthContext';

export default function Subscription() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);
  const [referralLink, setReferralLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [referralLoading, setReferralLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchCoinBalance();
      fetchReferralLink();
    }
  }, [user]);

  const fetchCoinBalance = async () => {
    try {
      const response = await fetch('/api/coins/balance', {
        credentials: 'include'
      });
      const data = await response.json();
      setCoinBalance(data.coins || 0);
    } catch (error) {
      console.error('Error fetching coin balance:', error);
    }
  };

  const fetchReferralLink = async () => {
    try {
      const response = await fetch('/api/referral', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        if (data.link) setReferralLink(data.link);
      }
    } catch (err) {
      console.error('Error fetching referral link:', err);
    }
  };

  const handleDirectShare = async () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setReferralLoading(true);
    try {
      let code = user?.referralCode || (user?.mobile ? user.mobile.slice(-6) : '');
      let shareUrl = code ? `https://diplomasenior.com/register?ref=${code}` : '';

      try {
        const response = await fetch('/api/referrals/stats', { credentials: 'include' });
        if (response.ok) {
          const data = await response.json();
          if (data.referralCode) code = data.referralCode;
          if (data.link) shareUrl = data.link;
        }
      } catch (e) { }

      if (!shareUrl) {
        shareUrl = `https://diplomasenior.com/register`;
      }

      const message = `✨ Your college journey starts here!\n\nI’m using DiplomaSenior to find the best colleges using real cut-offs, seat matrix, premium AI guidance, and reports. It’s accurate, fast, and super helpful.\n\n${code ? `📌 Use my referral code: ${code}\n` : ''}🔗 Create your account: ${shareUrl}\n\nBonus: Use the link or code during signup to unlock rewards. Let’s secure your seat this year! 🎯📚`;

      if (navigator.share) {
        await navigator.share({ title: 'Join DiplomaSenior', text: message, url: shareUrl }).catch(() => { });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (err) {
      console.error('Error fetching referral link:', err);
    } finally {
      setReferralLoading(false);
    }
  };

  const plans = [
    {
      name: 'Silver',
      price: 89,
      features: [
        'Customized AI Option Form (5 Generations & Downloads)',
        'AI Interaction for doubts(Limited)'
      ],
      offer: 'Refer Now & Get up to ₹50 off',
      color: 'from-sky-400 to-blue-500'
    },
    {
      name: 'Gold',
      price: 149,
      features: [
        'Customized AI Option Form (Unlimited Generations & Downloads)',
        'AI Interaction for doubts (Higher daily limit)'
      ],
      offer: 'Refer Now & Get up to ₹50 off',
      color: 'from-blue-600 to-blue-800'
    }
  ];

  const userMembership = (user?.membershipType || 'free').toLowerCase();

  const visiblePlans = plans.filter((p) => {
    if (userMembership === 'silver' || userMembership === 'gold') {
      return p.name.toLowerCase() === 'gold';
    }
    return true;
  });

  const handlePlanSelect = (plan) => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setSelectedPlan(plan);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = (plan) => {
    alert(`Payment successful! You now have access to the ${plan.name} plan.`);
    setShowPaymentModal(false);
    setSelectedPlan(null);
    fetchCoinBalance();
    window.location.reload();
  };

  if (authLoading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="pt-20 pb-16 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Choose your plan</h1>
          <p className="text-gray-600">Unlock premium features to make smarter admission decisions</p>

          {coinBalance > 0 && (
            <div className="mt-4 inline-flex items-center px-4 py-2 bg-blue-50 border border-blue-200 rounded-full shadow-sm">
              <span className="text-blue-800 font-semibold">🪙 {coinBalance} Coins Available</span>
              <span className="ml-2 text-blue-600 text-sm">Use coins to get discounts (1 coin = ₹1)!</span>
            </div>
          )}
        </div>

        {userMembership === 'silver' && (
          <div className="mb-8 p-4 bg-sky-50 border border-sky-200 rounded-2xl max-w-xl mx-auto flex items-center gap-3 text-sky-900 shadow-sm">
            <span className="text-2xl">🥈</span>
            <div>
              <div className="font-bold">You currently have the Silver Plan</div>
              <div className="text-sm text-sky-700">Upgrade to Gold below to unlock unlimited AI prompts!</div>
            </div>
          </div>
        )}

        {userMembership === 'gold' && (
          <div className="mb-8 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl max-w-xl mx-auto flex items-center gap-3 text-emerald-900 shadow-sm">
            <span className="text-2xl">👑</span>
            <div>
              <div className="font-bold">You have the Gold Plan (Highest Plan)</div>
              <div className="text-sm text-emerald-700">All features & unlimited AI interaction are active on your account.</div>
            </div>
          </div>
        )}

        <div className={`grid grid-cols-1 ${visiblePlans.length > 1 ? 'md:grid-cols-2 max-w-4xl' : 'max-w-md'} gap-8 mx-auto`}>
          {visiblePlans.map((p) => {
            const isCurrentPlan = userMembership === p.name.toLowerCase();
            return (
              <div key={p.name} className="bg-white rounded-2xl shadow-md border border-blue-100 p-6 hover-lift flex flex-col justify-between transition-transform duration-300 relative overflow-hidden">
                {isCurrentPlan && (
                  <div className="absolute top-0 right-0 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-bl-xl shadow-sm">
                    Current Plan
                  </div>
                )}
                <div>
                  <div className={`inline-block px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r ${p.color} text-white mb-4`}>{p.name}</div>
                  <div className="flex items-end mb-4">
                    <span className="text-4xl font-extrabold text-gray-900">₹{p.price}</span>
                    <span className="ml-2 text-gray-500 mb-1">/ one-time</span>
                  </div>

                  <div className="mb-4 p-2 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="text-sm text-blue-900">
                      <div className="font-semibold">🪙 Coin Discount Option:</div>
                      <div className="text-xs mt-1">
                        1 Refer = ₹25 discount. Max 2 refers!
                      </div>
                    </div>
                  </div>
                  <ul className="space-y-2 mb-6">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-gray-700">
                        <span className="text-blue-500 mt-0.5 font-bold">✓</span>
                        <span className="text-sm">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-sm mb-4 text-center font-medium">
                    <button
                      type="button"
                      onClick={handleDirectShare}
                      disabled={referralLoading}
                      className="w-full flex items-center justify-center gap-1.5 font-bold text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
                    >
                      <span>
                        {copied
                          ? '✓ Referral Link Copied to Clipboard!'
                          : referralLoading
                            ? '⏳ Generating Link...'
                            : ` ${p.offer} `}
                      </span>
                    </button>
                  </div>
                  {isCurrentPlan ? (
                    <button disabled className="w-full px-4 py-3 rounded-xl text-white font-semibold bg-emerald-600 cursor-not-allowed opacity-90">
                      Active Plan
                    </button>
                  ) : (
                    <button onClick={() => handlePlanSelect(p)} className={`w-full px-4 py-3 rounded-xl text-white font-semibold bg-gradient-to-r ${p.color} hover:opacity-95 transition-opacity shadow-md`}>
                      {userMembership === 'silver' ? 'Upgrade to Gold' : `Get ${p.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center text-xs text-gray-400">
          *All subscription plans are valid for the active academic admission cycle and conclude upon the official completion of CAP rounds. Subject to our <Link to="/terms" className="underline hover:text-gray-600">Terms of Use</Link>.
        </div>

      </div>

      {showPaymentModal && selectedPlan && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedPlan(null);
          }}
          plan={selectedPlan}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {/* Login Required Modal Popup */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-all duration-300">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-gray-150 p-8 text-center space-y-6 transform scale-100 transition-all animate-fadeIn">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-sm">
              🔒
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-extrabold text-gray-900">Login Required</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please log in or create an account to subscribe to a membership plan.
              </p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/login', { state: { from: '/subscription' } })}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                Sign In to Continue
              </button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="block w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold text-sm transition-all border border-gray-200 cursor-pointer"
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


