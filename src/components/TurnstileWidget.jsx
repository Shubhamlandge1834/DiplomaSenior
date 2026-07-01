import React, { useEffect, useRef, useState } from 'react';

export default function TurnstileWidget({ onVerify }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [siteKey, setSiteKey] = useState('');

  // Fetch site key from backend config
  useEffect(() => {
    fetch('/api/auth/turnstile-config')
      .then(res => res.json())
      .then(data => {
        if (data.siteKey) {
          setSiteKey(data.siteKey);
        }
      })
      .catch(err => console.error('Failed to load Turnstile site key:', err));
  }, []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    let checkInterval;
    let isMounted = true;

    const initializeTurnstile = () => {
      if (window.turnstile) {
        clearInterval(checkInterval);
        if (!isMounted) return;

        try {
          // Clear any existing widget
          if (widgetIdRef.current) {
            window.turnstile.remove(widgetIdRef.current);
          }

          // Render the Turnstile widget
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            callback: (token) => {
              onVerify(token);
            },
            'error-callback': (err) => {
              console.error('Turnstile error:', err);
              onVerify(null);
            },
            'expired-callback': () => {
              onVerify(null);
            }
          });
        } catch (error) {
          console.error('Error rendering Turnstile:', error);
        }
      }
    };

    // Check if the global script is loaded and ready
    if (window.turnstile) {
      initializeTurnstile();
    } else {
      checkInterval = setInterval(initializeTurnstile, 100);
    }

    return () => {
      isMounted = false;
      clearInterval(checkInterval);
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {
          // Ignore removal errors on unmount
        }
      }
    };
  }, [siteKey, onVerify]);

  if (!siteKey) return null;

  return (
    <div className="flex justify-center my-4">
      <div ref={containerRef}></div>
    </div>
  );
}
