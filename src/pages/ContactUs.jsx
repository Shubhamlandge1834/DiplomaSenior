import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import TurnstileWidget from '../components/TurnstileWidget';

export default function ContactUs() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || user.fullName || '',
        email: prev.email || user.email || ''
      }));
    }
  }, [user]);

  if (authLoading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ...formData, turnstileToken })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to send message.');
      }

      setSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            Get in Touch
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl">
            Contact Support Team
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-base text-gray-500">
            Have questions about cutoff lists, college options, or subscription packages? Our team is ready to assist you.
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-6">
          
          {/* Left Column: Contact Cards */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Info Cards */}
            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100 flex items-start gap-4 hover:shadow-lg transition-shadow duration-300">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 text-blue-600 text-xl">
                ✉️
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Email Support</h3>
                <p className="text-sm text-gray-500 mt-0.5">Send us your queries anytime</p>
                <a href="mailto:info.diplomasenior@gmail.com" className="text-sm font-semibold text-blue-600 hover:underline mt-2 inline-block">
                  info.diplomasenior@gmail.com
                </a>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100 flex items-start gap-4 hover:shadow-lg transition-shadow duration-300">
              <div className="w-12 h-12 bg-pink-50 rounded-xl flex items-center justify-center flex-shrink-0 text-pink-600 text-xl">
                📸
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Instagram & Telegram</h3>
                <p className="text-sm text-gray-500 mt-0.5">Join our Social Media Handles </p>
                <div className="flex items-center gap-3 mt-3">
                  <a
                    href="https://instagram.com/diplomaseniors"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Follow on Instagram"
                    className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600 hover:text-white hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] shadow-2xs transition-all duration-300 hover:scale-110 border border-gray-200"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>

                  <a
                    href="https://t.me/diplomasenior"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Telegram"
                    title="Join Telegram Channel"
                    className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600 hover:text-white hover:bg-[#229ED9] shadow-2xs transition-all duration-300 hover:scale-110 border border-gray-200"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.562 8.161c-.18.717-.962 4.084-1.362 5.752-.168.706-.428.943-.679.965-.547.051-.963-.36-1.493-.707-.83-.543-1.3-.879-2.106-1.41-.932-.614.168-.952.932-1.78.204-.216 3.75-3.435 3.818-3.725.008-.036.015-.17-.064-.24-.079-.07-.195-.046-.28-.027-.12.027-2.036 1.294-5.748 3.801-.543.373-1.035.556-1.476.546-.486-.011-1.422-.275-2.118-.501-.854-.278-1.533-.425-1.474-.897.031-.246.372-.498 1.024-.757 4.013-1.748 6.691-2.9 8.035-3.456 3.82-1.581 4.614-1.856 5.132-1.865.114-.002.37.027.536.162.14.113.178.266.196.375.018.11.04.354.022.548z"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100 flex items-start gap-4 hover:shadow-lg transition-shadow duration-300">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 text-blue-600 text-xl">
                📍
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Operating Address</h3>
                <p className="text-sm text-gray-500 mt-0.5">Registered Office Location</p>
                <p className="text-sm font-semibold text-gray-700 mt-2">
                  Maharashtra, India
                </p>
              </div>
            </div>

            {/* SLA Alert Box */}
            <div className="p-5 bg-blue-50 border border-blue-100 text-blue-900 rounded-2xl space-y-2">
              <h4 className="font-bold text-sm text-blue-950 flex items-center gap-1.5">
                ⏱️ Expected Response SLA
              </h4>
              <p className="text-xs leading-relaxed text-blue-800">
                We value your time. All support emails and messages sent via this form are typically answered within <strong>24 to 48 business hours</strong>.
              </p>
            </div>

          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7">
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-150">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Send us a Message</h2>
              
              {submitted ? (
                <div className="text-center py-10 space-y-4">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-3xl mx-auto">
                    ✓
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Thank You!</h3>
                  <p className="text-sm text-gray-600 max-w-sm mx-auto">
                    Your message has been received. Our support team will get in touch with you shortly.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="mt-4 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div className="p-3.5 bg-red-50 text-red-700 border border-red-150 rounded-xl text-sm font-medium">
                      ⚠️ {error}
                    </div>
                  )}

                  <div>
                    <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Enter your name"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="subject" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="How can we help you?"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Message
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Type your message details here..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm resize-none"
                      required
                    />
                  </div>

                  <TurnstileWidget onVerify={setTurnstileToken} />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Sending Message...
                      </span>
                    ) : (
                      'Send Message'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

        {/* Back Link */}
        <div className="mt-12 text-center">
          <Link to="/" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors">
            &larr; Back to Homepage
          </Link>
        </div>

      </div>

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
                Please log in to your account to send a message to our support team.
              </p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/login', { state: { from: '/contact' } })}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95"
              >
                Sign In to Continue
              </button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="block w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold text-sm transition-all border border-gray-200"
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
