import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import AnnouncementBar from './AnnouncementBar';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const hasNoProfile = user && user.role !== 'admin' && !user.hasProfile;

  const navItems = hasNoProfile ? [] : [
    { name: 'Home', path: '/' },
    { name: 'Colleges', path: '/colleges' },
    { name: 'Seat Matrix', path: '/seat-matrix' },
    { name: 'Cutoffs', path: '/courses' },
    { name: 'Admission Guide', path: '/guide' },
    { name: 'Option Form', path: '/about' },
    { name: 'AI Chat', path: '/ai' },
  ];

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50">
        <nav className="relative z-50 bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to={hasNoProfile ? "/onboarding" : "/"} className="flex items-center space-x-2.5 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm flex items-center justify-center border border-gray-100 transform group-hover:scale-105 transition-transform duration-200 shrink-0">
              <img 
                src="/logo.png" 
                alt="DiplomaSenior Logo" 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg text-gray-900 tracking-tight">
                DiplomaSenior
              </span>
              <span className="text-[10px] font-semibold text-blue-600 uppercase tracking-wider -mt-0.5">
                DSE & DSY Guidance Portal
              </span>
            </div>
          </Link>

              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center space-x-6">
                {navItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`relative px-3 py-2 text-sm font-medium transition-all duration-200 group ${location.pathname === item.path
                        ? 'text-blue-600'
                        : 'text-gray-700 hover:text-blue-600'
                      }`}
                  >
                    {item.name}
                    <span className={`absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ${location.pathname === item.path ? 'scale-x-100' : ''
                      }`} />
                  </Link>
                ))}
              </div>

              {/* CTA Button */}
              <div className="hidden md:flex items-center space-x-4 relative z-50">
                {!user ? (
                  <>
                    <button onClick={() => navigate('/login')} className="px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors duration-200">
                      Login
                    </button>
                    <button onClick={() => navigate('/register')} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl">
                      Register
                    </button>
                  </>
                ) : (
                  <div className="relative z-50">
                    <button onClick={() => setIsMobileMenuOpen(prev => !prev)} className="px-3 py-2 rounded-md border text-gray-700 border-gray-300">
                      {user.fullName || user.email}
                    </button>
                    <div className={`absolute right-0 mt-2 w-48 bg-white rounded-md shadow-2xl border border-gray-200 z-50 ${isMobileMenuOpen ? '' : 'hidden'}`}>
                      {!hasNoProfile && (
                        <button onClick={() => { setIsMobileMenuOpen(false); navigate('/profile'); }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">Profile</button>
                      )}
                      {user.isAdmin && (
                        <button onClick={() => { setIsMobileMenuOpen(false); navigate('/admin'); }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">👑 Admin Panel</button>
                      )}
                      {!hasNoProfile && (
                        <button onClick={() => { setIsMobileMenuOpen(false); navigate('/change-password'); }} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">Change Password</button>
                      )}
                      <button onClick={() => { setIsMobileMenuOpen(false); logout(); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50">Logout</button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 rounded-md transition-colors duration-200 text-gray-700 hover:text-blue-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className={`md:hidden transition-all duration-300 ease-in-out ${isMobileMenuOpen
              ? 'max-h-96 opacity-100'
              : 'max-h-0 opacity-0 pointer-events-none'
            }`}>
            <div className="bg-white/95 backdrop-blur-md border-t border-gray-200 px-4 py-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${location.pathname === item.path
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50'
                    }`}
                >
                  {item.name}
                </Link>
              ))}
              <div className="pt-4 border-t border-gray-200 space-y-2">
                {!user ? (
                  <>
                    <button onClick={() => { setIsMobileMenuOpen(false); navigate('/login'); }} className="w-full px-3 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors duration-200">
                      Login
                    </button>
                    <button onClick={() => { setIsMobileMenuOpen(false); navigate('/register'); }} className="w-full px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-200">
                      Register
                    </button>
                  </>
                ) : (
                  <>
                    {!hasNoProfile && (
                      <button onClick={() => { setIsMobileMenuOpen(false); navigate('/profile'); }} className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-md transition-colors duration-200">
                        Profile
                      </button>
                    )}
                    {user.isAdmin && (
                      <button onClick={() => { setIsMobileMenuOpen(false); navigate('/admin'); }} className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-md transition-colors duration-200">
                        👑 Admin Panel
                      </button>
                    )}
                    {!hasNoProfile && (
                      <button onClick={() => { setIsMobileMenuOpen(false); navigate('/change-password'); }} className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-md transition-colors duration-200">
                        Change Password
                      </button>
                    )}
                    <button onClick={() => { setIsMobileMenuOpen(false); logout(); }} className="w-full text-left px-3 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors duration-200">
                      Logout
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>
        {location.pathname === '/' && <AnnouncementBar />}
      </div>
      {/* No additional spacer div under header */}
    </>
  );
}
