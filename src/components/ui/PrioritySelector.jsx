import React, { useState, useRef, useEffect } from 'react';

export default function PrioritySelector({
  options = [],
  selected = [],
  onChange,
  placeholder = "Search and select...",
  disabled = false,
  maxItems = 10
}) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    if (selected.length >= maxItems) {
      alert(`You can select a maximum of ${maxItems} priorities.`);
      return;
    }
    if (!selected.includes(option)) {
      const newSelected = [...selected, option];
      onChange(newSelected);
      setSearch("");
      setIsOpen(false);
    }
  };

  const handleRemove = (option) => {
    const newSelected = selected.filter(item => item !== option);
    onChange(newSelected);
  };

  const moveUp = (index) => {
    if (index === 0) return;
    const newSelected = [...selected];
    const temp = newSelected[index];
    newSelected[index] = newSelected[index - 1];
    newSelected[index - 1] = temp;
    onChange(newSelected);
  };

  const moveDown = (index) => {
    if (index === selected.length - 1) return;
    const newSelected = [...selected];
    const temp = newSelected[index];
    newSelected[index] = newSelected[index + 1];
    newSelected[index + 1] = temp;
    onChange(newSelected);
  };

  const filteredOptions = options.filter(opt => 
    !selected.includes(opt) && 
    opt.toLowerCase().includes(search.toLowerCase())
  );

  const getOrdinal = (n) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative">
        <div className="flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent bg-white overflow-hidden">
          <input
            type="text"
            placeholder={selected.length >= maxItems ? `Maximum of ${maxItems} items selected` : placeholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            disabled={disabled || selected.length >= maxItems}
            className="w-full px-3 py-2 text-sm outline-none border-none disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              type="button"
              className="px-2 text-gray-400 hover:text-gray-600 text-sm font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {isOpen && !disabled && selected.length < maxItems && (
          <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto text-sm text-gray-700">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-gray-500 italic">No options found</li>
            ) : (
              filteredOptions.map((opt, idx) => (
                <li
                  key={idx}
                  onClick={() => handleSelect(opt)}
                  className="px-3 py-2 hover:bg-blue-50 hover:text-blue-700 cursor-pointer transition-colors"
                >
                  {opt}
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {selected.length > 0 && (
        <div className="space-y-2">
          {selected.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 shadow-sm transition-all text-sm"
            >
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  {getOrdinal(idx + 1)}
                </span>
                <span className="font-semibold text-gray-800 truncate max-w-[150px]" title={item}>
                  {item}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveUp(idx)}
                  disabled={idx === 0}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Move Up"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => moveDown(idx)}
                  disabled={idx === selected.length - 1}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Move Down"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(item)}
                  className="p-1 ml-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
