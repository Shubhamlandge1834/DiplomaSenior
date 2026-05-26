import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function HeroSection({ onSearch }) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (onSearch && searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  return (
    <section className="relative pt-32 pb-20 min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-purple-900">
      {/* Enhanced Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500 rounded-full mix-blend-screen filter blur-[100px] opacity-20"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-screen filter blur-[100px] opacity-20"></div>
        <div className="absolute top-1/2 left-1/4 w-72 h-72 bg-emerald-500 rounded-full mix-blend-screen filter blur-[100px] opacity-10"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        {/* Main Heading */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 leading-tight tracking-tight font-['Outfit'] drop-shadow-md">
          Find Your Dream
          <span className="block mt-2 bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent drop-shadow-sm pb-4">
            Engineering College
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-2xl sm:text-3xl text-blue-100 mb-12 max-w-2xl mx-auto leading-relaxed font-light font-['Inter'] italic">
          With Diploma Seniors
        </p>

        {/* Enhanced Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 max-w-4xl mx-auto border-t border-white/10 pt-12 mt-12">
          <div className="text-center group">
            <div className="text-4xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors duration-300">
              500+
            </div>
            <div className="text-gray-400 text-sm font-medium uppercase tracking-wider">Colleges</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors duration-300">
              50+
            </div>
            <div className="text-gray-400 text-sm font-medium uppercase tracking-wider">Cities</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors duration-300">
              1000+
            </div>
            <div className="text-gray-400 text-sm font-medium uppercase tracking-wider">Courses</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors duration-300">
              24/7
            </div>
            <div className="text-gray-400 text-sm font-medium uppercase tracking-wider">Support</div>
          </div>
        </div>

      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce opacity-70">
        <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center p-1">
          <div className="w-1.5 h-3 bg-white rounded-full animate-pulse"></div>
        </div>
      </div>
    </section>
  );
}
