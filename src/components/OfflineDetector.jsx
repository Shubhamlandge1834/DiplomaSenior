import React, { useState, useEffect } from 'react';

export default function OfflineDetector() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [isChecking, setIsChecking] = useState(false);
  const [showRestoredToast, setShowRestoredToast] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setShowRestoredToast(true);
      const timer = setTimeout(() => {
        setShowRestoredToast(false);
      }, 4000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    setIsChecking(true);
    try {
      const res = await fetch('/favicon.ico', { method: 'HEAD', cache: 'no-store' });
      if (res.ok || navigator.onLine) {
        setIsOffline(false);
        setShowRestoredToast(true);
        setTimeout(() => setShowRestoredToast(false), 4000);
      }
    } catch {
      if (navigator.onLine) {
        setIsOffline(false);
      }
    } finally {
      setTimeout(() => setIsChecking(false), 600);
    }
  };

  return (
    <>
      {/* RESTORED CONNECTION TOAST */}
      {showRestoredToast && !isOffline && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-bounce">
          <div className="bg-emerald-600 text-white px-5 py-2.5 rounded-full shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 border border-emerald-400/30">
            <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
            <span>🌐 Internet Connection Restored!</span>
          </div>
        </div>
      )}

      {/* NO INTERNET OFFLINE SCREEN */}
      {isOffline && (
        <div className="fixed inset-0 z-[9999] bg-gradient-to-b from-blue-50 via-white to-blue-50/50 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Subtle Ambient Background Gradients */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-blue-100 shadow-2xl text-center space-y-6 relative animate-fadeIn">
            {/* Animated Offline Icon Badge */}
            <div className="mx-auto w-24 h-24 rounded-full bg-blue-50 border-4 border-blue-100/80 flex items-center justify-center relative group">
              <div className="absolute inset-0 rounded-full bg-blue-500/10 animate-ping"></div>
              <svg className="w-12 h-12 text-blue-600 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M18.364 5.636a9 9 0 010 12.728m0 0l-12.728-12.728m0 0a9 9 0 0112.728 0M12 18h.01M8.114 9.886a5 5 0 017.772 0m-7.772 0l4.243 4.243" />
              </svg>
            </div>

            {/* Offline Message */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                No Internet Connection
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed max-w-xs mx-auto">
                Your device appears to be offline. Please check your network connection to continue browsing DiplomaSenior.
              </p>
            </div>

            {/* Diagnostic Tips Card */}
            <div className="bg-blue-50/70 border border-blue-150 rounded-2xl p-4 text-left space-y-2">
              <span className="text-xs font-bold text-blue-900 block uppercase tracking-wider">Troubleshooting Tips:</span>
              <ul className="text-xs text-gray-700 space-y-1.5 list-disc pl-4 font-medium">
                <li>Check your Wi-Fi or cellular data settings</li>
                <li>Ensure Airplane Mode is turned off</li>
                <li>Restart your router or mobile network</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="pt-2 space-y-3">
              <button
                type="button"
                onClick={handleRetry}
                disabled={isChecking}
                className="w-full py-3.5 px-6 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
              >
                {isChecking ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Checking Connection...</span>
                  </>
                ) : (
                  <>

                    <span>Try Again</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
