import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const CAROUSEL_OPTIONS = [
  { icon: "🏫", title: "Explore Colleges", description: "Browse through our comprehensive list of diploma educational colleges", link: "/colleges" },
  { icon: "💺", title: "Seat Matrix", description: "Check availability and distribution of seats for various categories", link: "/seat-matrix" },
  { icon: "📊", title: "Cutoff Analysis", description: "Analyze previous year cutoffs to estimate admission chances", link: "/courses" },
  { icon: "📚", title: "Admission Guide", description: "Step-by-step guidance for CAP rounds and DTE process", link: "/guide" },
  { icon: "📝", title: "Option Form Generator", description: "Intelligently generate preference form based on merit score", link: "/about" },
  { icon: "🤖", title: "Smart AI Assistant", description: "Chat with our intelligent AI admission mentor instantly", link: "/ai" },
];

function OptionsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const autoplayRef = useRef(null);

  const changeSlide = (newIndex) => {
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveIndex(newIndex);
      setIsTransitioning(false);
    }, 200);
  };

  const nextSlide = () => {
    changeSlide((activeIndex + 1) % CAROUSEL_OPTIONS.length);
  };

  const prevSlide = () => {
    changeSlide((activeIndex - 1 + CAROUSEL_OPTIONS.length) % CAROUSEL_OPTIONS.length);
  };

  const startAutoplay = () => {
    stopAutoplay();
    autoplayRef.current = setInterval(nextSlide, 2000);
  };

  const stopAutoplay = () => {
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
    }
  };

  useEffect(() => {
    startAutoplay();
    return () => stopAutoplay();
  }, [activeIndex]);

  const activeItem = CAROUSEL_OPTIONS[activeIndex];

  return (
    <div 
      className="relative max-w-xl mx-auto mt-6 sm:mt-8 px-2 sm:px-12 group/carousel"
      onMouseEnter={stopAutoplay}
      onMouseLeave={startAutoplay}
    >
      {/* Carousel Window */}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-blue-500/5 via-cyan-500/5 to-blue-500/5 border border-blue-100/80 p-1 shadow-sm hover:shadow-lg transition-all duration-300">
        <Link 
          to={activeItem.link}
          className={`flex items-center gap-3 sm:gap-6 bg-white rounded-[22px] p-3.5 sm:p-6 min-h-[90px] sm:min-h-[120px] transition-all duration-200 group cursor-pointer hover:bg-gradient-to-br hover:from-white hover:to-blue-50/30 ${
            isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
          }`}
        >
          {/* Logo / Icon */}
          <div className="w-12 h-12 sm:w-20 sm:h-20 flex-shrink-0 flex items-center justify-center text-2xl sm:text-5xl bg-blue-50 rounded-2xl border border-blue-100/50 shadow-sm transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
            {activeItem.icon}
          </div>

          {/* Main Line & Description */}
          <div className="text-left flex-1 min-w-0">
            <h3 className="text-base sm:text-2xl font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors duration-300 font-['Outfit'] truncate">
              {activeItem.title}
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 font-['Inter'] line-clamp-2 leading-relaxed">
              {activeItem.description}
            </p>
          </div>
          
          {/* Link Arrow */}
          <div className="flex-shrink-0 text-blue-500 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </div>
        </Link>
      </div>

      {/* Navigation Buttons */}
      <button 
        onClick={prevSlide}
        className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-white border border-blue-100 text-blue-600 shadow-md hover:bg-blue-50 active:scale-95 transition-all duration-200 z-10 md:opacity-0 group-hover/carousel:opacity-100 focus:outline-none"
        aria-label="Previous option"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>
      <button 
        onClick={nextSlide}
        className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-white border border-blue-100 text-blue-600 shadow-md hover:bg-blue-50 active:scale-95 transition-all duration-200 z-10 md:opacity-0 group-hover/carousel:opacity-100 focus:outline-none"
        aria-label="Next option"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

      {/* Slide Indicators */}
      <div className="flex justify-center gap-1.5 mt-4">
        {CAROUSEL_OPTIONS.map((_, index) => (
          <button
            key={index}
            onClick={() => changeSlide(index)}
            className={`h-1.5 rounded-full transition-all duration-300 focus:outline-none ${
              index === activeIndex ? 'w-6 bg-blue-600' : 'w-1.5 bg-blue-200 hover:bg-blue-300'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function HeroSection({ onSearch }) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (onSearch && searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  return (
    <section className="relative pt-24 pb-12 sm:pt-36 sm:pb-20 min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-blue-50 via-white to-gray-50">
      {/* Content */}
      <div className="relative z-10 text-center px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        {/* Main Heading */}
        <h1 className="text-3xl sm:text-6xl lg:text-7xl font-extrabold text-gray-900 mb-4 sm:mb-6 leading-tight tracking-tight font-['Outfit'] break-words">
          Find Your College
          <span className="block mt-2 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 bg-clip-text text-transparent pb-2 sm:pb-4">
            After Diploma
          </span>
        </h1>

        {/* Tagline below Heading */}
        <p className="text-lg sm:text-3xl text-blue-600 mb-6 sm:mb-8 max-w-2xl mx-auto leading-relaxed font-bold font-['Outfit'] tracking-wide">
          🎓 With Diploma Seniors
        </p>

        {/* Enhanced Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8 max-w-4xl mx-auto border-t border-blue-100 pt-6 mt-6 sm:pt-10 sm:mt-10">
          <div className="text-center group">
            <div className="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-1 sm:mb-2 group-hover:text-blue-600 transition-colors duration-300">
              300+
            </div>
            <div className="text-gray-500 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Colleges</div>
          </div>
          <div className="text-center group">
            <div className="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-1 sm:mb-2 group-hover:text-blue-600 transition-colors duration-300">
              35+
            </div>
            <div className="text-gray-500 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Cities</div>
          </div>
          <div className="text-center group">
            <div className="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-1 sm:mb-2 group-hover:text-blue-600 transition-colors duration-300">
              95+
            </div>
            <div className="text-gray-500 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Courses</div>
          </div>
          <div className="text-center group">
            <div className="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-1 sm:mb-2 group-hover:text-blue-600 transition-colors duration-300">
              24/7
            </div>
            <div className="text-gray-500 text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Support</div>
          </div>
        </div>

        {/* Options Carousel */}
        <OptionsCarousel />

      </div>
    </section>
  );
}
