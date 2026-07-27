import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import seatMatrixData from '../data/seat_matrix.json';
import cutoffData from '../data/final_json.json';
import SearchableDropdown from '../components/ui/SearchableDropdown';

// Predefined list of Maharashtra cities exactly matching Cutoffs.jsx
const MAHARASHTRA_CITIES = [
  "Ahmednagar",
  "Akola",
  "Amravati",
  "Aurangabad (Chhatrapati Sambhajinagar)",
  "Beed",
  "Bhandara",
  "Buldhana",
  "Chandrapur",
  "Dhule",
  "Gadchiroli",
  "Gondia",
  "Hingoli",
  "Jalgaon",
  "Jalna",
  "Kolhapur",
  "Latur",
  "Mumbai City",
  "Mumbai Suburban",
  "Nagpur",
  "Nanded",
  "Nandurbar",
  "Nashik",
  "Osmanabad",
  "Dharashiv",
  "Palghar",
  "Parbhani",
  "Pune",
  "Raigad",
  "Ratnagiri",
  "Sangli",
  "Satara",
  "Sindhudurg",
  "Solapur",
  "Thane",
  "Wardha",
  "Washim",
  "Yavatmal"
];

const collegeNameMap = (() => {
  const map = new Map();
  cutoffData.forEach(entry => {
    const raw = entry.college_name || "";
    const cleanName = raw.replace(/^\d+\s+/, '').trim();
    const codeMatch = raw.match(/^\d+/);
    if (codeMatch) {
      const code = codeMatch[0];
      if (!map.has(code)) {
        map.set(code, cleanName);
      }
    }
  });
  return map;
})();

function getCorrectCode(instituteCode) {
  if (!instituteCode) return "";
  if (instituteCode.length === 5 && (instituteCode.startsWith("1") || instituteCode.startsWith("2") || instituteCode.startsWith("3"))) {
    const candidate = instituteCode.slice(1);
    if (collegeNameMap.has(candidate)) {
      return candidate;
    }
  }
  return instituteCode;
}

function cleanCollegeName(collegeName) {
  if (!collegeName) return "";
  return collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
}

function getCollegeName(instituteCode, instituteName) {
  const correctedCode = getCorrectCode(instituteCode);
  if (correctedCode && collegeNameMap.has(correctedCode)) {
    return collegeNameMap.get(correctedCode);
  }
  return cleanCollegeName(instituteName);
}

export default function SeatMatrix() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [seatMatrixPage, setSeatMatrixPage] = useState(1);
  const perPage = 5; // DTE styled cards are large, showing 5 per page is perfect for readability

  const [filters, setFilters] = useState({
    search: "",
    college: "",
    course: "",
    city: "",
    category: ""
  });
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [showFullResults, setShowFullResults] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
          if (data.profile?.category) {
            setFilters(prev => ({ ...prev, category: data.profile.category }));
          }
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };
    loadProfile();
  }, [user]);

  // Exclude placeholder item with srNo = 0
  const cleanSeatMatrixData = useMemo(() => {
    return seatMatrixData.filter(item => item.srNo > 0 && item.choiceCode);
  }, []);

  const filterOptions = useMemo(() => {
    const collegesMap = new Map();
    const courses = new Set();
    const categories = new Set();

    cleanSeatMatrixData.forEach(item => {
      const code = getCorrectCode(item.instituteCode);
      const name = getCollegeName(item.instituteCode, item.instituteName);
      if (code) {
        collegesMap.set(code, name);
      } else {
        collegesMap.set(item.instituteName, name);
      }
      if (item.courseName) {
        courses.add(item.courseName);
      }
    });

    cutoffData.forEach(item => {
      if (item.category) {
        categories.add(item.category);
      }
    });

    const colleges = Array.from(collegesMap.entries())
      .map(([code, name]) => `${code} - ${name}`)
      .sort();

    return {
      colleges: ["All Colleges", ...colleges],
      courses: ["All Courses", ...Array.from(courses).sort()],
      cities: ["All Cities", ...MAHARASHTRA_CITIES],
      categories: ["All Categories", ...Array.from(categories).sort()]
    };
  }, [cleanSeatMatrixData]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.college && filters.college !== "All Colleges") count++;
    if (filters.course && filters.course !== "All Courses") count++;
    if (filters.city && filters.city !== "All Cities") count++;
    if (filters.category && filters.category !== "All Categories") count++;
    return count;
  }, [filters]);

  const filteredSeatMatrix = useMemo(() => {
    return cleanSeatMatrixData.filter(item => {
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const code = getCorrectCode(item.instituteCode).toLowerCase();
        const name = (item.instituteName || "").toLowerCase();
        const course = (item.courseName || "").toLowerCase();
        if (!code.includes(query) && !name.includes(query) && !course.includes(query)) {
          return false;
        }
      }
      if (filters.college && filters.college !== "All Colleges") {
        const selectedCollegeCode = filters.college.split(' - ')[0];
        const itemCorrectCode = getCorrectCode(item.instituteCode);
        if (itemCorrectCode !== selectedCollegeCode) return false;
      }
      if (filters.course && filters.course !== "All Courses" && item.courseName !== filters.course) {
        return false;
      }
      if (filters.city && filters.city !== "All Cities") {
        const city = filters.city;
        const sCity = city.toLowerCase();
        const isAurangabadGroup = (name) => {
          return name.includes("aurangabad") || name.includes("sambhajinagar");
        };
        const isOsmanabadGroup = (name) => {
          return name.includes("osmanabad") || name.includes("dharashiv");
        };

        const collegeNameLower = (item.instituteName || "").toLowerCase();

        const isMatched = (() => {
          if (isAurangabadGroup(sCity)) {
            return isAurangabadGroup(collegeNameLower);
          }
          if (isOsmanabadGroup(sCity)) {
            return isOsmanabadGroup(collegeNameLower);
          }

          const cleanCity = city.replace(/\(.*\)/, '').trim().toLowerCase();
          const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
          return collegeNameLower.includes(baseCity);
        })();

        if (!isMatched) return false;
      }
      if (filters.category && filters.category !== "All Categories") {
        const cat = filters.category.toUpperCase();

        // Handle EWS
        if (cat === 'EWS') {
          return item.ews && item.ews.total > 0;
        }

        // Handle ORPHAN
        if (cat === 'ORPHAN') {
          return item.orphan && item.orphan > 0;
        }

        // Handle PWD
        if (cat.startsWith('PWD')) {
          return item.pwd && item.pwd.totalSeats > 0;
        }

        // Handle DEF
        if (cat.startsWith('DEF')) {
          return item.def && item.def.totalSeats > 0;
        }

        // Handle TFWS
        if (cat === 'TFWS') {
          return item.vacantSeatsWithinSI > 0;
        }

        let isLadies = false;
        let baseCat = cat;

        if (cat.startsWith('G')) {
          isLadies = false;
          baseCat = cat.slice(1);
        } else if (cat.startsWith('L')) {
          isLadies = true;
          baseCat = cat.slice(1);
        }

        // Standardise nomenclature
        if (baseCat === 'NTA' || baseCat === 'NT-A' || baseCat === 'VJDT' || baseCat === 'VJ/DT' || baseCat === 'VJ') {
          baseCat = 'VJDT';
        }
        if (baseCat === 'NTB' || baseCat === 'NT-B') {
          baseCat = 'NTB';
        }
        if (baseCat === 'NTC' || baseCat === 'NT-C') {
          baseCat = 'NTC';
        }
        if (baseCat === 'NTD' || baseCat === 'NT-D') {
          baseCat = 'NTD';
        }

        if (!item.seatMatrix || !item.seatMatrix[baseCat]) return false;
        const catData = item.seatMatrix[baseCat];
        if (isLadies) {
          return catData.L > 0;
        } else {
          return catData.G > 0 || catData.L > 0;
        }
      }
      return true;
    });
  }, [cleanSeatMatrixData, filters]);

  const displaySeatMatrix = useMemo(() => {
    return filteredSeatMatrix;
  }, [filteredSeatMatrix]);

  const totalSeatMatrixPages = Math.ceil(displaySeatMatrix.length / perPage);
  const currentSeatMatrix = displaySeatMatrix.slice(
    (seatMatrixPage - 1) * perPage,
    seatMatrixPage * perPage
  );

  useEffect(() => { setSeatMatrixPage(1); }, [displaySeatMatrix]);

  const handleShowFullResults = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setShowFullResults(true);
  };

  const handleFilterChange = (key, value) => {
    if (value && (value === "All Colleges" || value === "All Courses" || value === "All Cities" || value === "All Categories")) {
      setFilters(prev => ({ ...prev, [key]: "" }));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      college: "",
      course: "",
      city: "",
      category: ""
    });
  };

  const [showMobileSuggestions, setShowMobileSuggestions] = useState(false);

  const mobileCollegeSuggestions = useMemo(() => {
    if (!filters.search || filters.search.trim().length < 2) return [];
    const query = filters.search.toLowerCase();
    return filterOptions.colleges
      .filter(c => c !== "All Colleges")
      .filter(col => col.toLowerCase().includes(query))
      .slice(0, 8);
  }, [filters.search, filterOptions.colleges]);

  return (
    <div className="pt-20 min-h-screen px-4 pb-20 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Seat Matrix</h1>
          {/* <p className="text-gray-600">Explore participating colleges and check seat availability</p> */}
          <p className="text-[10px] text-gray-400 mt-2 max-w-xl mx-auto leading-relaxed">
            Data Disclaimer: All seat matrix numbers are sourced from the official MahaCET DSE portal (dse2025.mahacet.org) and are provided for guidance purposes only.
          </p>
        </div>

        {/* Filters Panel */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 space-y-4 relative">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Seat Matrix Filters</h2>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200/80 inline-flex items-center gap-1.5">
              Note: Select at least one filter
            </span>
          </div>

          {/* MOBILE ONLY: Search Bar + More Filters Toggle + College Autocomplete */}
          <div className="block md:hidden space-y-3">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search by college name or code..."
                value={filters.search}
                onFocus={() => setShowMobileSuggestions(true)}
                onChange={(e) => {
                  handleFilterChange("search", e.target.value);
                  setShowMobileSuggestions(true);
                }}
                className="w-full pl-10 pr-9 py-3 text-sm text-gray-900 bg-gray-50 rounded-xl border border-gray-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
              {filters.search && (
                <button
                  onClick={() => {
                    handleFilterChange("search", "");
                    setShowMobileSuggestions(false);
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 text-sm font-bold"
                >
                  ✕
                </button>
              )}

              {showMobileSuggestions && mobileCollegeSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-blue-100 z-50 max-h-60 overflow-y-auto divide-y divide-gray-100 animate-fadeIn">
                  {mobileCollegeSuggestions.map((collegeStr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        handleFilterChange("college", collegeStr);
                        handleFilterChange("search", "");
                        setShowMobileSuggestions(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/80 active:bg-blue-100 transition-colors flex items-center gap-2"
                    >
                      <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 shrink-0">
                        {collegeStr.split(' - ')[0]}
                      </span>
                      <span className="text-xs font-medium text-gray-800 line-clamp-1 flex-1">
                        {collegeStr.split(' - ').slice(1).join(' - ')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowMoreFilters(!showMoreFilters)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800 underline underline-offset-4 transition-colors cursor-pointer"
              >

                <span>{showMoreFilters ? 'Hide Additional Filters' : 'More Filters'}</span>
                {activeFilterCount > 0 && (
                  <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold no-underline">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* MOBILE EXPANDABLE FILTERS */}
          {showMoreFilters && (
            <div className="block md:hidden pt-2 grid grid-cols-1 gap-4 animate-fadeIn">
              <div className="bg-blue-50/90 border border-blue-200 text-blue-900 text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-2">

                <span>Use Desktop mode for better selection.</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">College Name</label>
                <SearchableDropdown
                  options={filterOptions.colleges}
                  value={filters.college}
                  onChange={(value) => handleFilterChange("college", value)}
                  placeholder="Select college..."
                />
                <p className="text-xs text-gray-500 mt-1">Search by Code or Name</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Course Name</label>
                <SearchableDropdown
                  options={filterOptions.courses}
                  value={filters.course}
                  onChange={(value) => handleFilterChange("course", value)}
                  placeholder="Select course..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                <SearchableDropdown
                  options={filterOptions.cities}
                  value={filters.city}
                  onChange={(value) => handleFilterChange("city", value)}
                  placeholder="Select city..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <SearchableDropdown
                  options={filterOptions.categories}
                  value={filters.category}
                  onChange={(value) => handleFilterChange("category", value)}
                  placeholder="Select category..."
                />
              </div>
            </div>
          )}

          {/* DESKTOP FULL FILTER GRID (UNTOUCHED FOR DESKTOP) */}
          <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">College Name</label>
              <SearchableDropdown
                options={filterOptions.colleges}
                value={filters.college}
                onChange={(value) => handleFilterChange("college", value)}
                placeholder="Select college..."
              />
              <p className="text-xs text-gray-500 mt-1">Search by Code or Name</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Course Name</label>
              <SearchableDropdown
                options={filterOptions.courses}
                value={filters.course}
                onChange={(value) => handleFilterChange("course", value)}
                placeholder="Select course..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
              <SearchableDropdown
                options={filterOptions.cities}
                value={filters.city}
                onChange={(value) => handleFilterChange("city", value)}
                placeholder="Select city..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <SearchableDropdown
                options={filterOptions.categories}
                value={filters.category}
                onChange={(value) => handleFilterChange("category", value)}
                placeholder="Select category..."
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={clearFilters}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all font-bold shadow-sm active:scale-95 flex items-center gap-1.5"
            >
              Clear Filters
            </button>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600 font-medium">
                {filteredSeatMatrix.length} results found
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full border border-blue-200 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                Auto Results On..
              </span>
            </div>
          </div>
        </div>

        {/* Results Container */}
        <div className="space-y-6">
          {filteredSeatMatrix.length === 0 ? (
            <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border border-gray-200">
              <p className="text-lg mb-2">No seats found matching your criteria</p>
              <p className="text-sm">Try adjusting your filters to see more results</p>
            </div>
          ) : (
            currentSeatMatrix.map((item) => {
              const collegeName = getCollegeName(item.instituteCode, item.instituteName);
              const correctedCode = getCorrectCode(item.instituteCode);
              return (
                <div
                  key={item.choiceCode}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-300 text-gray-800 transition-all"
                >

                  {/* Top Header Grid */}
                  <div className="w-full text-xs font-mono border-b border-gray-300">
                    {/* Row 1 */}
                    <div className="flex border-b border-gray-300">
                      <div className="w-24 bg-gray-100 p-2.5 font-bold border-r border-gray-300 text-center">Sr No : {item.srNo}</div>
                      <div className="flex-1 p-2.5 font-bold text-gray-900">
                        Institute Code & Name : <span className="bg-amber-100 px-1 py-0.5 rounded border border-amber-300 text-amber-950 font-bold">{correctedCode}</span> - {collegeName}
                      </div>
                    </div>
                    {/* Row 2 */}
                    <div className="flex border-b border-gray-300 bg-gray-50/50">
                      <div className="w-1/2 p-2.5 border-r border-gray-300">
                        Choice Code : <strong className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-bold font-sans text-sm">{item.choiceCode}</strong>
                      </div>
                      <div className="w-1/2 p-2.5">
                        Course Name : <strong className="text-gray-900 font-sans text-[13px]">{item.courseName}</strong>
                      </div>
                    </div>
                    {/* Row 3 */}
                    <div className="flex bg-gray-100/50">
                      <div className="w-1/4 p-2 border-r border-gray-300">Status : <span className="font-semibold text-gray-700">{item.status}</span></div>
                      <div className="w-1/4 p-2 border-r border-gray-300 text-center">Vacant Seats within SI : <strong className="text-blue-800">{item.vacantSeatsWithinSI ?? 0}</strong></div>
                      <div className="w-1/4 p-2 border-r border-gray-300 text-center">Lateral Entry : <strong className="text-violet-800">{item.lateralEntry ?? 0}</strong></div>
                      <div className="w-1/4 p-2 text-center">Orphan : <strong className="text-gray-800">{item.orphan ?? 0}</strong></div>
                    </div>
                  </div>

                  {/* Dense Sheet Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse text-center">
                      <thead>
                        {/* Headers */}
                        <tr className="bg-gray-100 font-bold border-b border-gray-300 text-gray-800">
                          <th className="p-2 border-r border-gray-300 w-32 font-bold" rowSpan={2}>Non-Minority Seats</th>
                          <th className="p-2 border-r border-gray-300 w-32 font-bold" rowSpan={2}>Minority Seats</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>OPEN</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>SC</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>ST</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>VJ/DT</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>NTB</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>NTC</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>NTD</th>
                          <th className="p-2 border-r border-gray-300 font-bold" colSpan={2}>OBC</th>
                          <th className="p-2 font-bold" colSpan={2}>SEBC</th>
                        </tr>
                        <tr className="bg-gray-50 font-bold border-b border-gray-300 text-gray-600">
                          {/* G/L Labels */}
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">L</th>
                          <th className="p-1.5 border-r border-gray-300 w-10 font-bold">G</th>
                          <th className="p-1.5 w-10 font-bold">L</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Seat Values */}
                        <tr className="border-b border-gray-300 font-mono text-sm font-semibold text-gray-800">
                          <td className="p-3 border-r border-gray-300 font-sans text-xs bg-gray-50 font-bold">{item.nonMinoritySeats ?? 0}</td>
                          <td className="p-3 border-r border-gray-300 font-sans text-xs bg-gray-50 font-bold">{item.minoritySeats ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.OPEN?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.OPEN?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.SC?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.SC?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.ST?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.ST?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.VJDT?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.VJDT?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.NTB?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.NTB?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.NTC?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.NTC?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.NTD?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.NTD?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.OBC?.G ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 bg-rose-50/20">{item.seatMatrix?.OBC?.L ?? 0}</td>

                          <td className="p-2 border-r border-gray-300">{item.seatMatrix?.SEBC?.G ?? 0}</td>
                          <td className="p-2 bg-rose-50/20">{item.seatMatrix?.SEBC?.L ?? 0}</td>
                        </tr>

                        {/* PWD Seats Row */}
                        <tr className="border-b border-gray-300 bg-gray-50/40 text-xs">
                          <td className="p-2 border-r border-gray-300 text-left font-bold text-gray-800" colSpan={2}>
                            Total Seats For PWD : <span className="text-blue-700 font-bold">{item.pwd?.totalSeats ?? 0}</span>
                          </td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.OPEN ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.SC ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.ST ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.VJDT ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.NTB ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.NTC ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.NTD ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.OBC ?? 0}</td>
                          <td className="p-2 font-mono font-semibold" colSpan={2}>{item.pwd?.categoryData?.SEBC ?? 0}</td>
                        </tr>

                        {/* PWD Common Row */}
                        <tr className="border-b border-gray-300 bg-gray-100/30 text-left text-xs font-semibold text-gray-700">
                          <td className="p-2" colSpan={20}>
                            ℹ️ PWD Reserved Common : <strong className="text-blue-700 font-mono">{item.pwd?.reservedCommon ?? 0}</strong>
                          </td>
                        </tr>

                        {/* DEF Seats Row */}
                        <tr className="border-b border-gray-300 bg-gray-50/40 text-xs">
                          <td className="p-2 border-r border-gray-300 text-left font-bold text-gray-800" colSpan={2}>
                            Total Seats For DEF : <span className="text-blue-700 font-bold">{item.def?.totalSeats ?? 0}</span>
                          </td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.OPEN ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.SC ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.ST ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.VJDT ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.NTB ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.NTC ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.NTD ?? 0}</td>
                          <td className="p-2 border-r border-gray-300 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.OBC ?? 0}</td>
                          <td className="p-2 font-mono font-semibold" colSpan={2}>{item.def?.categoryData?.SEBC ?? 0}</td>
                        </tr>

                        {/* DEF Common Row */}
                        <tr className="border-b border-gray-300 bg-gray-100/30 text-left text-xs font-semibold text-gray-700">
                          <td className="p-2" colSpan={20}>
                            ℹ️ DEF Reserved Common : <strong className="text-blue-700 font-mono">{item.def?.reservedCommon ?? 0}</strong>
                          </td>
                        </tr>

                        {/* EWS Row */}
                        <tr className="bg-gray-100 text-left text-xs font-semibold text-gray-800">
                          <td className="p-2.5" colSpan={20}>
                            💼 Total EWS : <strong className="text-blue-900 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-mono font-bold text-[13px]">{item.ews?.total ?? 0}</strong>
                            <span className="text-gray-500 font-normal ml-2">
                              [Calculated EWS: {item.ews?.calculatedEWS ?? 0} + Carry Forward First Year EWS Vacancy from AY 2024-25: {item.ews?.carryForward ?? 0}]
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}



          {/* Pagination */}
          {totalSeatMatrixPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-6">
              <button
                disabled={seatMatrixPage === 1}
                onClick={() => setSeatMatrixPage(p => Math.max(1, p - 1))}
                className={`px-4 py-2 rounded-lg border transition-colors ${seatMatrixPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                  }`}
              >
                ← Previous
              </button>
              <span className="text-sm text-gray-600 font-mono">
                Page {seatMatrixPage} of {totalSeatMatrixPages}
              </span>
              <button
                disabled={seatMatrixPage === totalSeatMatrixPages}
                onClick={() => setSeatMatrixPage(p => Math.min(totalSeatMatrixPages, p + 1))}
                className={`px-4 py-2 rounded-lg border transition-colors ${seatMatrixPage === totalSeatMatrixPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                  }`}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>


    </div>
  );
}
