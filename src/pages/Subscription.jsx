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
        'AI Interaction for doubts'
      ],
      offer: 'Get up to ₹50 off by referring friends',
      color: 'from-sky-400 to-blue-500'
    },
    {
      name: 'Platinum',
      price: 549,
      features: [
        'Customized AI-based Option Form',
        'AI Interaction for doubts',
        'Diploma Form Filling support till the end'
      ],
      offer: 'Get up to ₹50 off by referring friends',
      color: 'from-blue-500 to-indigo-500'
    },
    {
      name: 'Gold',
      price: 1049,
      features: [
        'Customized AI-based Option Form',
        'AI Interaction for doubts',
        'Diploma Form Filling support till the end',
        '1:1 counseling till the end of CAP rounds'
      ],
      offer: 'Get up to ₹50 off by referring friends',
      color: 'from-blue-600 to-blue-800'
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
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Choose your plan</h1>
          <p className="text-gray-600">Unlock premium features to make smarter admission decisions</p>

          {coinBalance > 0 && (
            <div className="mt-4 inline-flex items-center px-4 py-2 bg-blue-50 border border-blue-200 rounded-full">
              <span className="text-blue-800 font-semibold">💰 {coinBalance} Coins Available</span>
              <span className="ml-2 text-blue-600 text-sm">Use coins to get discounts (1 coin = ₹1)!</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div key={p.name} className="bg-white rounded-2xl shadow-md border border-blue-100 p-6 hover-lift flex flex-col justify-between transition-transform duration-300">
              <div>
                <div className={`inline-block px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r ${p.color} text-white mb-4`}>{p.name}</div>
                <div className="flex items-end mb-4">
                  <span className="text-4xl font-extrabold text-gray-900">₹{p.price}</span>
                  <span className="ml-2 text-gray-500 mb-1">/ one-time</span>
                </div>

                <div className="mb-4 p-2 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="text-sm text-blue-900">
                    <div className="font-semibold">💰 Coin Discount Option:</div>
                    <div className="text-xs mt-1">
                      1 coin = ₹1 discount. Use up to 50 coins (₹50 discount) from refers!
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
                <button onClick={() => handlePlanSelect(p)} className={`w-full px-4 py-3 rounded-xl text-white font-semibold bg-gradient-to-r ${p.color} hover:opacity-95 transition-opacity`}>
                  Get {p.name}
                </button>
              </div>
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

