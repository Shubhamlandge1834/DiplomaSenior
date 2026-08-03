import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const PaymentModal = ({ isOpen, onClose, plan, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [coinBalance, setCoinBalance] = useState(0);
  const [useCoins, setUseCoins] = useState(false);
  const [coinDiscount, setCoinDiscount] = useState(0);
  const [referralCopied, setReferralCopied] = useState(false);
  const [referralLoading, setReferralLoading] = useState(false);
  const planPrice = plan?.price || 0;
  const planName = plan?.name || 'Subscription';
  const [finalAmount, setFinalAmount] = useState(planPrice);

  const handleDirectShare = async () => {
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
      } catch (e) {}

      if (!shareUrl) {
        shareUrl = `https://diplomasenior.com/register`;
      }

      const message = `✨ Your college journey starts here!\n\nI’m using DiplomaSenior to find the best colleges using real cut-offs, seat matrix, premium AI guidance, and reports. It’s accurate, fast, and super helpful.\n\n${code ? `📌 Use my referral code: ${code}\n` : ''}🔗 Create your account: ${shareUrl}\n\nBonus: Use the link or code during signup to unlock rewards. Let’s secure your seat this year! 🎯📚`;

      if (navigator.share) {
        await navigator.share({ title: 'Join DiplomaSenior', text: message, url: shareUrl }).catch(() => {});
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setReferralCopied(true);
        setTimeout(() => setReferralCopied(false), 3000);
      }
    } catch (err) {
      console.error('Error fetching referral link:', err);
    } finally {
      setReferralLoading(false);
    }
  };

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
      // 1 coin = 1 rupee, maximum 50 coins can be used
      const maxCoinsToUse = Math.min(50, coinBalance);
      setCoinDiscount(maxCoinsToUse);
      setFinalAmount(Math.max(0, planPrice - maxCoinsToUse));
    } else {
      setCoinDiscount(0);
      setFinalAmount(planPrice);
    }
  }, [useCoins, coinBalance, planPrice]);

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
        throw new Error(orderData.details ? `${orderData.error} (${orderData.details})` : (orderData.error || 'Failed to create order'));
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.finalAmount * 100,
        currency: orderData.currency,
        name: 'DiplomaSenior ',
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
              alert('Payment verification failed: ' + (verifyData.error || 'Server error'));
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

  if (!isOpen || !plan) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-900">Complete Payment</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl cursor-pointer"
            disabled={loading}
          >
            ×
          </button>
        </div>

        <div className="mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">{planName} Plan</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Original Price</span>
                <span className="text-lg text-gray-700">₹{planPrice}</span>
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
                    <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-100">
                      <div className="text-xs text-blue-800 font-medium">
                        {coinDiscount > 0 ? (
                          <>
                            <div>Using {coinDiscount} coins</div>
                            <div>1 coin = ₹1 discount (Max 50 coins allowed)</div>
                          </>
                        ) : (
                          <div>No coins available to use</div>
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
                    ₹{finalAmount}
                  </span>
                </div>
                {useCoins && coinDiscount > 0 && (
                  <div className="text-xs text-green-600 mt-1">
                    You saved ₹{coinDiscount}!
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-200 text-center">
                <button
                  type="button"
                  onClick={handleDirectShare}
                  disabled={referralLoading}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors py-1 cursor-pointer"
                >
                  <span>
                    {referralCopied
                      ? '✓ Referral Link Copied to Clipboard!'
                      : referralLoading
                        ? '⏳ Generating Link...'
                        : ' Refer Now & Get up to ₹50 off '}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={displayRazorpay}
            disabled={loading}
            className={`w-full px-4 py-3 rounded-xl text-white font-semibold ${loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500 to-blue-700 hover:opacity-95'
              }`}
          >
            {loading ? 'Processing...' :
              useCoins && coinDiscount > 0
                ? `Pay ₹${finalAmount} (discount applied)`
                : `Pay ₹${finalAmount}`}
          </button>

          <button
            onClick={onClose}
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl text-gray-600 border border-gray-300 hover:bg-gray-50 font-medium transition-colors"
          >
            Cancel
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 text-center space-y-1">
          <p>Secure payment powered by Razorpay</p>
          <p>Your payment information is encrypted and secure</p>
          <p className="text-[10px] text-gray-400">
            By purchasing, you agree to our{' '}
            <Link to="/refund-policy" target="_blank" className="underline hover:text-blue-500">
              Refund Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
