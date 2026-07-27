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
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-xl font-bold">🎓</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">DiplomaSenior</h3>
                <p className="text-xs text-gray-400">Guidance Portal</p>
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

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-lg">Contact Us</h3>
            <ul className="space-y-2">
              <li className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                <a href="mailto:info.diplomasenior@gmail.com" className="hover:text-blue-400 transition-colors duration-200">info.diplomasenior@gmail.com</a>
              </li>
              <li className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                <span>+91 7558567186</span>
              </li>
              <li className="flex items-center space-x-2">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span>Maharashtra, India</span>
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
