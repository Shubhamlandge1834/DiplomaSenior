import React, { useState, useRef, useEffect } from 'react';

export function Select({ children, onValueChange, value }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (selectedValue) => {
    onValueChange(selectedValue);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {React.Children.map(children, child => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { 
            isOpen, 
            setIsOpen, 
            searchTerm, 
            setSearchTerm, 
            handleSelect,
            value 
          });
        }
        return child;
      })}
    </div>
  );
}

export function SelectTrigger({ children, className, isOpen, setIsOpen, value, placeholder }) {
  return (
    <button
      type="button"
      className={`border border-gray-300 px-4 py-2 rounded w-full text-left bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center ${className}`}
      onClick={() => setIsOpen(!isOpen)}
    >
      <span className={value ? 'text-gray-900' : 'text-gray-500'}>
        {value || placeholder}
      </span>
      <svg
        className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
}

export function SelectContent({ children, isOpen, searchTerm, setSearchTerm, handleSelect, maxHeight = "300px" }) {
  if (!isOpen) return null;

  return (
    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-96 overflow-hidden">
      {/* Search Input */}
      <div className="p-3 border-b border-gray-200">
        <input
          type="text"
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          autoFocus
        />
      </div>
      
      {/* Options List */}
      <div className="max-h-64 overflow-y-auto">
        {React.Children.map(children, child => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child, { handleSelect, searchTerm });
          }
          return child;
        })}
      </div>
    </div>
  );
}

export function SelectItem({ value, children, handleSelect, searchTerm }) {
  // Filter items based on search term
  if (searchTerm && !children.toLowerCase().includes(searchTerm.toLowerCase())) {
    return null;
  }

  return (
    <button
      type="button"
      className="w-full px-3 py-2 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none text-sm border-b border-gray-100 last:border-b-0"
      onClick={() => handleSelect(value)}
    >
      {children}
    </button>
  );
}

export function SelectValue({ placeholder }) {
  return placeholder;
}
