import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReactGA from 'react-ga4';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const location = useLocation();

  const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || 'G-C3ESR4Y2K7';

  const initializeGA = () => {
    try {
      ReactGA.initialize(GA_MEASUREMENT_ID);
      ReactGA.send({ 
        hitType: "pageview", 
        page: window.location.pathname + window.location.search,
        title: document.title 
      });
    } catch (error) {
      console.warn("Failed to initialize Google Analytics:", error);
    }
  };

  useEffect(() => {
    // Check if the user has already made a choice
    const consent = localStorage.getItem('cookie_consent');
    if (consent === 'accepted') {
      initializeGA();
    } else if (!consent) {
      // Show the consent banner after a short delay
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  // Track page views on route changes if consent was accepted
  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent');
    if (consent === 'accepted') {
      ReactGA.send({ 
        hitType: "pageview", 
        page: location.pathname + location.search,
        title: document.title 
      });
    }
  }, [location]);

  const handleAccept = () => {
    localStorage.setItem('cookie_consent', 'accepted');
    setIsVisible(false);
    initializeGA();
  };

  const handleDecline = () => {
    localStorage.setItem('cookie_consent', 'declined');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-0 left-0 md:right-6 md:left-auto max-w-md mx-4 md:mx-0 bg-gray-900/95 backdrop-blur-md border border-gray-800 text-white rounded-xl shadow-2xl p-5 z-[9999] transition-all duration-300">
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
          </div>
          <div>
            <h4 className="font-semibold text-gray-100 text-sm">We value your privacy</h4>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              We use cookies to analyze site traffic and improve your browsing experience. Read our{' '}
              <Link to="/privacy" className="text-blue-400 hover:underline">Privacy Policy</Link> and{' '}
              <Link to="/cookies" className="text-blue-400 hover:underline">Cookie Policy</Link> for details.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-1">
          <button
            onClick={handleDecline}
            className="px-3.5 py-1.5 text-xs font-medium text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700/80 rounded-lg transition-all cursor-pointer"
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-lg shadow-blue-600/10 hover:shadow-blue-500/20 transition-all cursor-pointer"
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
