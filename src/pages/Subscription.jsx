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
      name: 'Starter',
      price: 99,
      features: [
        'AI Interaction for doubts',
        'Generate Customized AI-based Option Form'
      ],
      offer: 'Get up to 50% off by referring a friend',
      color: 'from-blue-600 to-purple-600'
    },
    {
      name: 'Pro Counseling',
      price: 1099,
      features: [
        'AI Interaction for doubts',
        'Generate Customized AI-based Option Form',
        '1 to 1 counselling till 2nd CAP round'
      ],
      offer: 'Get up to ₹100 off by referring a friend',
      color: 'from-yellow-500 to-orange-500'
    }
  ];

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
    <div className="pt-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Choose your plan</h1>
          <p className="text-gray-600">Unlock premium features to make smarter admission decisions</p>

          {coinBalance > 0 && (
            <div className="mt-4 inline-flex items-center px-4 py-2 bg-yellow-100 border border-yellow-300 rounded-full">
              <span className="text-yellow-800 font-semibold">💰 {coinBalance} Coins Available</span>
              <span className="ml-2 text-yellow-600 text-sm">Use coins to get discounts!</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map((p) => (
            <div key={p.name} className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover-lift">
              <div className={`inline-block px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r ${p.color} text-white mb-4`}>{p.name}</div>
              <div className="flex items-end mb-4">
                <span className="text-4xl font-extrabold text-gray-900">₹{p.price}</span>
                <span className="ml-2 text-gray-500 mb-1">/ one-time</span>
              </div>

              <div className="mb-4 p-2 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="text-sm text-yellow-800">
                  <div className="font-semibold">💰 Coin Payment Option:</div>
                  <div className="text-xs mt-1">
                    {p.name === 'Starter' ? '11 coins = ₹99 OFF' : '62 coins = ₹1,099 OFF'}
                  </div>
                  <div className="text-xs text-yellow-600">
                    1 coin = ₹{p.name === 'Starter' ? '9' : '18'} discount
                  </div>
                </div>
              </div>
              <ul className="space-y-2 mb-6">
                {p.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-gray-700">
                    <span className="text-green-600 mt-0.5">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-sm mb-4">
                {p.offer}
              </div>
              <button onClick={() => handlePlanSelect(p)} className={`w-full px-4 py-3 rounded-xl text-white bg-gradient-to-r ${p.color} hover:opacity-95`}>
                Get {p.name}
              </button>
            </div>
          ))}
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

