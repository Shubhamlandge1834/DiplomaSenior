import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const PaymentModal = ({ isOpen, onClose, plan, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);
  const [useCoins, setUseCoins] = useState(false);
  const [coinDiscount, setCoinDiscount] = useState(0);
  const [finalAmount, setFinalAmount] = useState(plan.price);

  // Fetch coin balance when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchCoinBalance();
    }
  }, [isOpen]);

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

  // Calculate coin discount when useCoins changes
  useEffect(() => {
    if (useCoins) {
      const coinValues = {
        'Starter': Math.ceil(99 / 9),      // 11 coins for starter plan
        'Pro Counseling': Math.ceil(1099 / 18)  // 62 coins for pro counseling plan
      };
      const coinDiscountRates = {
        'Starter': 9,      // 1 coin = ₹9 discount
        'Pro Counseling': 18  // 1 coin = ₹18 discount
      };

      const requiredCoins = coinValues[plan.name] || 0;
      const discountPerCoin = coinDiscountRates[plan.name] || 9;

      if (coinBalance >= requiredCoins) {
        setCoinDiscount(requiredCoins);
        setFinalAmount(0);
      } else {
        setCoinDiscount(coinBalance);
        setFinalAmount(Math.max(0, plan.price - (coinBalance * discountPerCoin)));
      }
    } else {
      setCoinDiscount(0);
      setFinalAmount(plan.price);
    }
  }, [useCoins, coinBalance, plan.name, plan.price]);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const displayRazorpay = async () => {
    setLoading(true);

    try {
      // If it's a coin-only payment (finalAmount = 0), process directly
      if (finalAmount === 0 && useCoins) {
        const verifyResponse = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            razorpay_order_id: 'coin_payment_' + Date.now(),
            razorpay_payment_id: 'coin_payment_' + Date.now(),
            razorpay_signature: 'coin_payment_signature',
            planName: plan.name,
            useCoins: useCoins,
            coinDiscount: coinDiscount,
            amount: finalAmount
          })
        });

        const verifyData = await verifyResponse.json();

        if (verifyResponse.ok) {
          onSuccess(plan);
          onClose();
        } else {
          alert('Coin payment failed: ' + verifyData.error);
        }
        setLoading(false);
        return;
      }

      // For regular payments with Razorpay
      const res = await loadRazorpayScript();
      if (!res) {
        alert('Razorpay SDK failed to load. Are you online?');
        setLoading(false);
        return;
      }

      // Create order on backend
      const orderResponse = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          amount: finalAmount * 100, // Convert to paise
          currency: 'INR',
          planName: plan.name,
          useCoins: useCoins
        })
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderData.error || 'Failed to create order');
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.finalAmount * 100,
        currency: orderData.currency,
        name: 'Diploma Cutoff Site',
        description: `${plan.name} Plan${useCoins ? ` (${coinDiscount} coins used)` : ''}`,
        order_id: orderData.id,
        handler: async function (response) {
          try {
            // Verify payment on backend
            const verifyResponse = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              credentials: 'include',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planName: plan.name,
                useCoins: useCoins,
                coinDiscount: coinDiscount,
                amount: finalAmount
              })
            });

            const verifyData = await verifyResponse.json();

            if (verifyResponse.ok) {
              onSuccess(plan);
              onClose();
            } else {
              alert('Payment verification failed: ' + verifyData.error);
            }
          } catch (error) {
            console.error('Payment verification error:', error);
            alert('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.full_name || 'User',
          email: user?.email || 'user@example.com',
          contact: user?.mobile || '',
        },
        theme: {
          color: '#3B82F6'
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment failed: ' + error.message);
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-900">Complete Payment</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
            disabled={loading}
          >
            ×
          </button>
        </div>

        <div className="mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">{plan.name} Plan</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Original Price</span>
                <span className="text-lg text-gray-700">₹{plan.price}</span>
              </div>

              {coinBalance > 0 && (
                <div className="border-t pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Your Coins</span>
                    <span className="text-sm font-semibold text-yellow-600">{coinBalance} coins</span>
                  </div>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCoins}
                      onChange={(e) => setUseCoins(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Use coins for payment</span>
                  </label>

                  {useCoins && (
                    <div className="mt-2 p-2 bg-yellow-50 rounded border border-yellow-200">
                      <div className="text-xs text-yellow-800">
                        {coinDiscount > 0 ? (
                          <>
                            <div>Using {coinDiscount} coins</div>
                            <div>1 coin = ₹{plan.name === 'Starter' ? '9' : '18'} discount</div>
                          </>
                        ) : (
                          <div>Not enough coins for this plan</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="border-t pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 font-semibold">Final Amount</span>
                  <span className="text-2xl font-bold text-gray-900">
                    {finalAmount === 0 ? `₹${plan.price} OFF` : `₹${finalAmount}`}
                  </span>
                </div>
                {useCoins && coinDiscount > 0 && (
                  <div className="text-xs text-green-600 mt-1">
                    {finalAmount === 0 ? `Maximum offer applied!` : `You saved ₹${plan.price - finalAmount}!`}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={displayRazorpay}
            disabled={loading || (useCoins && coinDiscount === 0)}
            className={`w-full px-4 py-3 rounded-xl text-white font-semibold ${loading || (useCoins && coinDiscount === 0)
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-95'
              }`}
          >
            {loading ? 'Processing...' :
              finalAmount === 0 ? `Apply Maximum Offer (${coinDiscount} coins)` :
                `Pay ₹${finalAmount}${useCoins ? ` + ${coinDiscount} coins` : ''}`}
          </button>

          <button
            onClick={onClose}
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl text-gray-600 border border-gray-300 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 text-center">
          <p>Secure payment powered by Razorpay</p>
          <p>Your payment information is encrypted and secure</p>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
