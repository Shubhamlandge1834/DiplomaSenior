import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PaymentModal from '../components/PaymentModal';
import { useAuth } from '../auth/AuthContext';

export default function Subscription() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchCoinBalance();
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

  const plans = [
    {
      name: 'Silver',
      price: 149,
      features: [
        'Customized AI-based Option Form',
        'AI Interaction for doubts (limited prompts)'
      ],
      offer: 'Get up to ₹50 off by referring friends',
      color: 'from-sky-400 to-blue-500'
    },
    {
      name: 'Gold',
      price: 549,
      features: [
        'Customized AI-based Option Form',
        'AI Interaction for doubts (Unlimited Prompts)'
      ],
      offer: 'Get up to ₹50 off by referring friends',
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
    setSelectedPlan(plan);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = (plan) => {
    alert(`Payment successful! You now have access to the ${plan.name} plan.`);
    setShowPaymentModal(false);
    setSelectedPlan(null);
    fetchCoinBalance(); // Refresh coin balance
    // Instantly reload to refresh user premium session role throughout the UI
    window.location.reload();
  };

  if (!user) {
    return null;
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
                    {p.offer}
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
    </div>
  );
}


