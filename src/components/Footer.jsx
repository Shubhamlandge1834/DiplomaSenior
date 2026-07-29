import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Company Info */}
          <div className="lg:col-span-2">
            <div className="flex items-center space-x-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md flex items-center justify-center border border-gray-800 shrink-0">
                <img 
                  src="/logo.png" 
                  alt="DiplomaSenior Logo" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-white">DiplomaSenior</h3>
                <p className="text-xs font-medium text-blue-400">DSE & DSY Guidance Portal</p>
              </div>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              Your trusted source for educational cut-off information and admission guidance. Helping students find the right engineering colleges based on their entrance exam performance.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-lg">Quick Links</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <ul className="space-y-2">
                <li><Link to="/" className="hover:text-blue-400 transition-colors duration-200 block">Home</Link></li>
                <li><Link to="/colleges" className="hover:text-blue-400 transition-colors duration-200 block">Colleges</Link></li>
                <li><Link to="/seat-matrix" className="hover:text-blue-400 transition-colors duration-200 block">Seat Matrix</Link></li>
                <li><Link to="/courses" className="hover:text-blue-400 transition-colors duration-200 block">Cutoffs</Link></li>
              </ul>
              <ul className="space-y-2">
                <li><Link to="/about" className="hover:text-blue-400 transition-colors duration-200 block">Option Form</Link></li>
                <li><Link to="/ai" className="hover:text-blue-400 transition-colors duration-200 block">AI Chat</Link></li>
                <li><Link to="/guide" className="hover:text-blue-400 transition-colors duration-200 block">Guide</Link></li>
                <li><Link to="/about-us" className="hover:text-blue-400 transition-colors duration-200 block">About Us</Link></li>
              </ul>
            </div>
          </div>

          {/* Contact & Social Links */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-lg">Connect With Us</h3>
            <ul className="space-y-3">
              <li className="flex items-center space-x-2.5">
                <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                <a href="mailto:info.diplomasenior@gmail.com" className="hover:text-blue-400 transition-colors duration-200 text-sm">info.diplomasenior@gmail.com</a>
              </li>
              <li className="pt-1">
                <div className="flex items-center space-x-3">
                  <a
                    href="https://instagram.com/diplomaseniors"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Follow on Instagram"
                    className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center text-gray-300 hover:text-white hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] shadow-sm transition-all duration-300 hover:scale-110 border border-gray-700/60"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </a>

                  <a
                    href="https://t.me/diplomasenior"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Telegram"
                    title="Join Telegram Channel"
                    className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center text-gray-300 hover:text-white hover:bg-[#229ED9] shadow-sm transition-all duration-300 hover:scale-110 border border-gray-700/60"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.562 8.161c-.18.717-.962 4.084-1.362 5.752-.168.706-.428.943-.679.965-.547.051-.963-.36-1.493-.707-.83-.543-1.3-.879-2.106-1.41-.932-.614.168-.952.932-1.78.204-.216 3.75-3.435 3.818-3.725.008-.036.015-.17-.064-.24-.079-.07-.195-.046-.28-.027-.12.027-2.036 1.294-5.748 3.801-.543.373-1.035.556-1.476.546-.486-.011-1.422-.275-2.118-.501-.854-.278-1.533-.425-1.474-.897.031-.246.372-.498 1.024-.757 4.013-1.748 6.691-2.9 8.035-3.456 3.82-1.581 4.614-1.856 5.132-1.865.114-.002.37.027.536.162.14.113.178.266.196.375.018.11.04.354.022.548z" />
                    </svg>
                  </a>
                </div>
              </li>
              <li className="flex items-center space-x-2.5">
                <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span className="text-sm">Maharashtra, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-center md:text-left space-y-1">
              <p className="text-sm text-gray-400">
                © {currentYear} DiplomaSenior.com. All rights reserved.
              </p>
              <p className="text-[10px] text-gray-500 max-w-xl leading-relaxed">
                Disclaimer: All cutoff metrics, seat matrix figures, and admission details are sourced from public MahaCET DSE publications (dse2025.mahacet.org). College campus images, external links, names, and logos belong to their respective institutions and are presented strictly for non-commercial educational guidance under Fair Use. DiplomaSenior is a private guidance platform not affiliated with MahaCET or DTE Maharashtra.
              </p>
            </div>
            <div className="flex space-x-6 mt-4 md:mt-0 flex-wrap justify-center">
              <Link to="/terms" className="text-sm text-gray-400 hover:text-blue-400 transition-colors duration-200">Terms of Service</Link>
              <Link to="/privacy" className="text-sm text-gray-400 hover:text-blue-400 transition-colors duration-200">Privacy Policy</Link>
              <Link to="/cookies" className="text-sm text-gray-400 hover:text-blue-400 transition-colors duration-200">Cookie Policy</Link>
              <Link to="/refund-policy" className="text-sm text-gray-400 hover:text-blue-400 transition-colors duration-200">Refund Policy</Link>
              <Link to="/contact" className="text-sm text-gray-400 hover:text-blue-400 transition-colors duration-200 font-semibold text-blue-400">Contact Us</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
