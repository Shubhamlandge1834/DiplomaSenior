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
    <section className="relative pt-36 pb-20 min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-blue-50 via-white to-gray-50">
      {/* Content */}
      <div className="relative z-10 text-center px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        {/* Main Heading */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-gray-900 mb-6 leading-tight tracking-tight font-['Outfit']">
          Find Your Dream
          <span className="block mt-2 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 bg-clip-text text-transparent pb-4">
            Engineering College
          </span>
        </h1>

        {/* Tagline below Heading */}
        <p className="text-2xl sm:text-3xl text-blue-600 mb-12 max-w-2xl mx-auto leading-relaxed font-bold font-['Outfit'] tracking-wide">
          🎓 With Diploma Seniors
        </p>

        {/* Enhanced Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 max-w-4xl mx-auto border-t border-blue-100 pt-12 mt-12">
          <div className="text-center group">
            <div className="text-4xl font-extrabold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
              500+
            </div>
            <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Colleges</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-extrabold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
              50+
            </div>
            <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Cities</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-extrabold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
              1000+
            </div>
            <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Courses</div>
          </div>
          <div className="text-center group">
            <div className="text-4xl font-extrabold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
              24/7
            </div>
            <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Support</div>
          </div>
        </div>

      </div>
    </section>
  );
}
