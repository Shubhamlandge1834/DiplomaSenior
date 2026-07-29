import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getApiUrl } from '../config/api';

function getValidHref(rawUrl) {
  if (!rawUrl) return '';
  let str = rawUrl.trim();

  // Fix common typos like "https//:" or "http//:"
  str = str.replace(/^https?\/\/:?/i, 'https://');
  str = str.replace(/^http\/\/:?/i, 'http://');

  // If it's an internal route path starting with '/' or '#'
  if (str.startsWith('/') || str.startsWith('#')) {
    return str;
  }

  // If it starts with valid http:// or https://
  if (/^https?:\/\//i.test(str)) {
    return str;
  }

  // If it starts with //
  if (str.startsWith('//')) {
    return `https:${str}`;
  }

  // For external addresses (e.g. t.me/..., www..., telegram.com, mahacet.org, etc.)
  return `https://${str}`;
}

export default function AnnouncementBar() {
  const [announcements, setAnnouncements] = useState([]);
  const location = useLocation();

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  async function fetchAnnouncements() {
    try {
      const res = await fetch(getApiUrl('/api/announcements'));
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        const list = (data.announcements || []).filter(a => a.is_active === 1 || a.is_active === true || a.is_active === '1');
        setAnnouncements(list);
        try { localStorage.setItem('cached_announcements', JSON.stringify(list)); } catch(e){}
      } else {
        // Fallback to locally cached announcements
        try {
          const cached = localStorage.getItem('cached_announcements');
          if (cached) {
            const list = JSON.parse(cached).filter(a => a.is_active === 1 || a.is_active === true || a.is_active === '1');
            setAnnouncements(list);
          }
        } catch(e){}
      }
    } catch (error) {
      console.error('Failed to load announcements:', error);
      try {
        const cached = localStorage.getItem('cached_announcements');
        if (cached) {
          const list = JSON.parse(cached).filter(a => a.is_active === 1 || a.is_active === true || a.is_active === '1');
          setAnnouncements(list);
        }
      } catch(e){}
    }
  }

  // Show announcements strictly on the homepage ('/') only
  if (location.pathname !== '/' || announcements.length === 0) {
    return null;
  }

  const badgeText = announcements[0]?.badge_text || 'IMPORTANT';

  return (
    <div className="w-full bg-slate-50/80 border-b border-gray-200/60 relative z-10 text-xs sm:text-sm font-sans py-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-stretch overflow-hidden h-9 bg-blue-50/90 rounded border border-blue-200/80 shadow-xs">
          <style>{`
            @keyframes marqueeScroll {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(-100%, 0, 0); }
            }
            @keyframes bluePulseBlink {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.45; transform: scale(0.94); }
            }
            .animate-marquee-continuous {
              display: inline-flex;
              align-items: center;
              white-space: nowrap;
              padding-left: 100%;
              animation: marqueeScroll 16s linear infinite;
              will-change: transform;
              backface-visibility: hidden;
              -webkit-font-smoothing: antialiased;
              text-rendering: optimizeLegibility;
            }
            .animate-marquee-continuous:hover {
              animation-play-state: paused;
            }
            .animate-blue-blink {
              animation: bluePulseBlink 1.2s infinite ease-in-out;
            }
          `}</style>

          {/* Solid Royal Blue Badge Block on Left matching Website Blue Theme */}
          <div className="bg-blue-600 text-white font-extrabold px-4 flex items-center justify-center tracking-wider uppercase shrink-0 text-xs sm:text-sm shadow-xs z-10">
            {badgeText}
          </div>

          {/* Main Soft Blue Content Bar with Continuous Crisp Right-to-Left Ticker */}
          <div className="flex-1 relative flex items-center overflow-hidden bg-blue-50/90 w-full">
            {announcements.length > 0 ? (
              <div className="animate-marquee-continuous flex items-center gap-20">
                {announcements.map((item, idx) => {
                  const hasLink = item.link_url && item.link_url.trim().length > 0;
                  const href = hasLink ? getValidHref(item.link_url) : null;
                  const badgeTag = item.badge_text || 'IMPORTANT';
                  const linkBtnLabel = item.link_label || 'View Details ➔';

                  const content = (
                    <span className="inline-flex items-center gap-2">
                      <span className="animate-blue-blink px-1.5 py-0.5 text-[10px] font-extrabold uppercase bg-blue-600 text-white rounded tracking-wide shadow-xs shrink-0">
                        {badgeTag}
                      </span>

                      {item.title && (
                        <span className="font-bold text-blue-900">
                          {item.title}:
                        </span>
                      )}
                      <span className="text-blue-950 font-medium">
                        {item.message}
                      </span>
                    </span>
                  );

                  const isInternal = href && href.startsWith('/');

                  return (
                    <div key={item.id || idx} className="inline-flex items-center gap-6">
                      {hasLink ? (
                        <a
                          href={href}
                          target={isInternal ? "_self" : "_blank"}
                          rel={isInternal ? "" : "noopener noreferrer"}
                          className="hover:underline hover:text-blue-700 transition-colors cursor-pointer text-blue-950 font-medium inline-flex items-center gap-1.5 group"
                          title={`Open ${item.link_label || item.link_url}`}
                        >
                          {content}
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-800 rounded border border-blue-200 group-hover:bg-blue-600 group-hover:text-white transition-all shrink-0">
                            {linkBtnLabel}
                          </span>
                        </a>
                      ) : (
                        <div className="text-blue-950 font-medium inline-flex items-center">
                          {content}
                        </div>
                      )}

                      {idx < announcements.length - 1 && (
                        <span className="text-blue-400 font-bold ml-6">●</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null /* Blank content inside bar when no announcements present */}
          </div>
        </div>
      </div>
    </div>
  );
}
