import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import SearchableDropdown from "@/components/ui/SearchableDropdown";

import rawData from "../data/final_json.json";

// Predefined list of Maharashtra cities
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
  "Osmanabad (Dharashiv)",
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

function extractCourse(choiceCode) {
  const match = choiceCode.match(/Course Name\s*:\s*(.*)/);
  return match ? match[1].trim() : "Unknown";
}

function extractCity(collegeName) {
  // Extract city name from college address
  // Pattern: look for text after comma and before parentheses, then take the first part (main city)
  const match = collegeName.match(/,\s*(.*?)\s*\(/);
  if (match) {
    const cityWithArea = match[1].trim();
    // Split by comma, semicolon, or other separators and take the first part (main city)
    const cityOnly = cityWithArea.split(/[,;]/)[0].trim();
    // Clean up any extra spaces and return the clean city name
    return cityOnly.replace(/\s+/g, ' ').trim();
  }
  return "Unknown";
}

function toTitleCase(str) {
  return str.replace(
    /\w\S*/g,
    text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
  );
}

function extractCollegeCode(collegeName) {
  // Extract number at the beginning
  const match = collegeName.match(/^(\d+)/);
  return match ? match[1] : "";
}

function cleanCollegeName(collegeName) {
  // Remove the ID prefix (e.g., "1002 ", "1005 ", etc.) from college names
  // Pattern: remove numbers at the beginning followed by a space
  const cleaned = collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
  return toTitleCase(cleaned);
}

export default function DiplomaSearchPage() {
  const [data, setData] = useState([]);
  const [filters, setFilters] = useState({
    college: "",
    course: "",
    city: "",
    cutoff: "",
    category: "",
    stage: "",
    cutoffYear: "",
    search: "",
    sortBy: "cutoff",
    sortOrder: "desc",
  });
  const [filteredData, setFilteredData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(9);
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [profileComplete, setProfileComplete] = useState(true);
  const [categoryLocked, setCategoryLocked] = useState(false);

  useEffect(() => {
    async function checkProfile() {
      try {
        if (!user) { setProfileComplete(false); return; }
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (!res.ok) { setProfileComplete(false); return; }
        const data = await res.json().catch(() => ({}));
        setProfileComplete(Boolean(data.profile && data.profile.diploma_college));
        // Prefill and lock category from profile
        if (data.profile?.category) {
          setFilters(prev => ({ ...prev, category: data.profile.category }));
          setCategoryLocked(true);
        } else {
          setCategoryLocked(false);
        }
      } catch {
        setProfileComplete(false);
      }
    }
    checkProfile();
  }, [user]);

  useEffect(() => {
    const transformed = rawData.map((entry) => {
      const percentRaw = entry["percent"];
      const collegeRaw = entry["college_name"] || "";
      const courseRaw = entry["course_name"] || "";

      const cutoff = (() => {
        const numeric = parseFloat(String(percentRaw).replace(/[^\d.]/g, ""));
        return Number.isFinite(numeric) ? numeric : 0;
      })();


      return {
        collegeCode: extractCollegeCode(collegeRaw),
        college: cleanCollegeName(collegeRaw),
        originalCollege: collegeRaw,
        course: courseRaw,
        cutoff,
        city: extractCity(collegeRaw),
        category: entry["category"],
        choiceCode: `${entry["college_name"]} - ${entry["course_name"]}`,
        cutoffYear: entry["year"],
        stage: entry["stage"] || "Unknown",
      };
    });

    // Sort the data initially by cutoff percentage (highest first)
    const sortedData = transformed.sort(
      (a, b) => (Number.isFinite(b.cutoff) ? b.cutoff : -Infinity) - (Number.isFinite(a.cutoff) ? a.cutoff : -Infinity)
    );
    setData(sortedData);
    setFilteredData(sortedData);
  }, []);

  // Function to sort data based on selected criteria
  const sortData = (dataToSort, sortBy, sortOrder) => {
    return [...dataToSort].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "cutoff": {
          const aNum = Number.isFinite(a.cutoff) ? a.cutoff : (sortOrder === "desc" ? -Infinity : Infinity);
          const bNum = Number.isFinite(b.cutoff) ? b.cutoff : (sortOrder === "desc" ? -Infinity : Infinity);
          comparison = aNum - bNum;
          break;
        }
        case "college":
          comparison = (a.college || "").localeCompare(b.college || "");
          break;
        case "course":
          comparison = (a.course || "").localeCompare(b.course || "");
          break;
        case "city":
          comparison = (a.city || "").localeCompare(b.city || "");
          break;
        case "category":
          comparison = (a.category || "").localeCompare(b.category || "");
          break;
        case "stage":
          comparison = (a.stage || "").localeCompare(b.stage || "");
          break;
        case "cutoffYear":
          comparison = (a.cutoffYear || 0) - (b.cutoffYear || 0);
          break;
        default: {
          const aNum = Number.isFinite(a.cutoff) ? a.cutoff : (sortOrder === "desc" ? -Infinity : Infinity);
          const bNum = Number.isFinite(b.cutoff) ? b.cutoff : (sortOrder === "desc" ? -Infinity : Infinity);
          comparison = aNum - bNum;
        }
      }

      if (comparison === 0) {
        comparison = (a.college || "").localeCompare(b.college || "") || (a.course || "").localeCompare(b.course || "");
      }

      return sortOrder === "desc" ? -comparison : comparison;
    });
  };

  useEffect(() => {
    const results = data.filter((item) => {
      const matchesSearch = !filters.search ||
        item.college.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.originalCollege.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.collegeCode.includes(filters.search) ||
        item.course.toLowerCase().includes(filters.search.toLowerCase());

      const matchesCity = !filters.city ||
        item.college.toLowerCase().includes(filters.city.toLowerCase()) ||
        item.originalCollege.toLowerCase().includes(filters.city.toLowerCase()) ||
        item.city.toLowerCase().includes(filters.city.toLowerCase());

      // Filter by college code if a college is selected (format: "Code - Name")
      const selectedCollegeCode = filters.college ? filters.college.split(' - ')[0] : "";

      return (
        matchesSearch &&
        matchesCity &&
        (!selectedCollegeCode || item.collegeCode === selectedCollegeCode) &&
        (!filters.course || item.course === filters.course) &&
        (!filters.cutoff || item.cutoff >= parseFloat(filters.cutoff)) &&
        (!filters.category || item.category === filters.category) &&
        (!filters.stage || item.stage === filters.stage) &&
        (!filters.cutoffYear || item.cutoffYear === filters.cutoffYear)
      );
    });

    // Apply sorting to filtered results
    const sortedResults = sortData(results, filters.sortBy, filters.sortOrder);
    setFilteredData(sortedResults);
    setCurrentPage(1);
  }, [filters, data]);

  // Use Map to deduplicate colleges by collegeCode
  const collegeMap = new Map();
  data.forEach(item => {
    if (item.collegeCode && !collegeMap.has(item.collegeCode)) {
      collegeMap.set(item.collegeCode, item.college);
    }
  });

  const uniqueColleges = Array.from(collegeMap.entries())
    .map(([code, name]) => `${code} - ${name}`)
    .sort();

  const uniqueCourses = [...new Set(data.map(item => item.course))].sort();
  const uniqueCategories = [...new Set(data.map(item => item.category))].sort();
  const uniqueStages = [...new Set(data.map(item => item.stage))].sort();
  const uniqueYears = [...new Set(data.map(item => item.cutoffYear))].sort();

  // Calculate pagination with premium gating
  const isLoggedIn = !!user;
  const displayData = isLoggedIn ? filteredData : filteredData.slice(0, 3);
  const totalPages = Math.ceil(displayData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = displayData.slice(startIndex, endIndex);

  const handleSortChange = (sortBy) => {
    if (!loading && !user) { navigate('/login', { state: { reason: 'filters' } }); return; }
    if (!profileComplete) { navigate('/onboarding'); return; }
    setFilters(prev => {
      const isSameKey = prev.sortBy === sortBy;
      const defaultOrder = sortBy === "cutoff" || sortBy === "cutoffYear" ? "desc" : "asc";
      return {
        ...prev,
        sortBy,
        sortOrder: isSameKey ? (prev.sortOrder === "desc" ? "asc" : "desc") : defaultOrder,
      };
    });
    setCurrentPage(1);
  };

  const guardFilter = (fn) => (value) => {
    if (!loading && !user) { navigate('/login', { state: { reason: 'filters' } }); return; }
    if (!profileComplete) { navigate('/onboarding'); return; }
    fn(value);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const clearAllFilters = () => {
    setFilters({
      college: "",
      course: "",
      city: "",
      cutoff: "",
      category: categoryLocked ? filters.category : "",
      stage: "",
      cutoffYear: "",
      search: "",
      sortBy: "cutoff",
      sortOrder: "desc"
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Search Section Header */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-center py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">College Cut-off Search</h1>
          <p className="text-xl mb-8 text-blue-100">
            Find comprehensive cut-off information for top diploma educational institutions across Maharashtra
          </p>
          <div className="max-w-xl mx-auto">
            <Input
              className="text-black text-lg"
              placeholder="Search college or course..."
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-4 shadow-sm">
        <div className="flex flex-wrap gap-4 justify-center md:justify-start">
          <button
            onClick={clearAllFilters}
            className="px-4 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white border border-transparent rounded-lg hover:from-red-600 hover:to-pink-600 transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg font-medium text-sm"
          >
            🗑️ Clear All Filters
          </button>
          <div className="flex flex-col">
            <div className="w-52">
              <SearchableDropdown
                options={uniqueColleges}
                value={filters.college}
                onChange={guardFilter((value) => setFilters({ ...filters, college: value }))}
                placeholder="Select College"
                className="w-full"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Search by Code or Name
            </p>
            <p className="text-xs mt-1">
              <a href="#search-section" onClick={() => document.getElementById('search-section')?.scrollIntoView({ behavior: 'smooth' })} className="text-blue-600 hover:underline">Search Colleges</a>
            </p>
          </div>

          <Select
            onValueChange={guardFilter((value) => setFilters({ ...filters, course: value }))}
            value={filters.course}
          >
            <SelectTrigger className="w-52" placeholder="Select Course">
              <SelectValue placeholder="Select Course" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              {uniqueCourses.map((course) => (
                <SelectItem key={course} value={course}>
                  {course}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            onValueChange={guardFilter((value) => setFilters({ ...filters, city: value }))}
            value={filters.city}
          >
            <SelectTrigger className="w-52" placeholder="Select City">
              <SelectValue placeholder="Select City" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              {MAHARASHTRA_CITIES.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            onValueChange={guardFilter((value) => setFilters({ ...filters, cutoff: value }))}
            value={filters.cutoff}
          >
            <SelectTrigger className="w-52" placeholder="Min % Cutoff">
              <SelectValue placeholder="Min % Cutoff" />
            </SelectTrigger>
            <SelectContent>
              {["60", "70", "80", "85", "90", "95"].map((val) => (
                <SelectItem key={val} value={val}>
                  {val}%
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            onValueChange={guardFilter((value) => setFilters({ ...filters, category: value }))}
            value={filters.category}
          >
            <SelectTrigger className="w-52" placeholder="Select Category" disabled={categoryLocked}>
              <SelectValue placeholder="Select Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              {uniqueCategories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {categoryLocked && (
            <p className="text-xs text-gray-500 mt-1">Category is set from your profile and cannot be changed here.</p>
          )}

          <Select
            onValueChange={guardFilter((value) => setFilters({ ...filters, stage: value }))}
            value={filters.stage}
          >
            <SelectTrigger className="w-52" placeholder="Select Stage">
              <SelectValue placeholder="Select Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              {uniqueStages.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {stage}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex flex-col">
            <Select
              onValueChange={guardFilter((value) => setFilters({ ...filters, cutoffYear: value }))}
              value={filters.cutoffYear}
            >
              <SelectTrigger className="w-52" placeholder="Select Cutoff Year">
                <SelectValue placeholder="Select Cutoff Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Years</SelectItem>
                {uniqueYears
                  .map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500 mt-1">
              {uniqueYears.length} year{uniqueYears.length !== 1 ? 's' : ''} available
            </p>
          </div>
        </div>
      </section>

      <main className="flex-grow px-4 pt-10 pb-24 bg-gradient-to-b from-blue-50 to-white">
        <div className="fade-in-up flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
          <h2 className="text-lg font-semibold mb-2 md:mb-0">
            Cut-off Information ({isLoggedIn ? filteredData.length : `${displayData.length} of ${filteredData.length}`} results)
            {displayData.length > 0 && (
              <span className="text-sm text-gray-600 font-normal ml-2">
                Showing {startIndex + 1}-{Math.min(endIndex, displayData.length)} of {displayData.length}
              </span>
            )}
          </h2>

          {/* Sorting Controls */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-gray-600 mr-2">Sort by:</span>
            {[
              { key: "cutoff", label: "Cutoff %", icon: "📊" }
            ].map((sortOption) => (
              <button
                key={sortOption.key}
                onClick={() => handleSortChange(sortOption.key)}
                className={`px-4 py-2 text-sm rounded-lg border transition-all duration-200 transform hover:scale-105 ${filters.sortBy === sortOption.key
                    ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white border-transparent shadow-lg"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300 hover:shadow-md"
                  }`}
              >
                <span className="mr-2">{sortOption.icon}</span>
                {sortOption.label}
                {filters.sortBy === sortOption.key && (
                  <span className="ml-2 text-lg">
                    {filters.sortOrder === "desc" ? "↓" : "↑"}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {displayData.length > 0 ? (
          <>
            <div className="fade-in-up relative">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {currentData.map((item, index) => (
                  <Card
                    key={`${item.choiceCode}-${startIndex + index}`}
                    className={`p-4 card-hover bg-white border border-gray-200 rounded-xl overflow-hidden group ${!isLoggedIn && index >= 3 ? 'blur-sm' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h3
                        className="font-semibold text-blue-700 text-sm leading-tight cursor-help group-hover:text-blue-800 transition-colors duration-200 flex-1"
                        title={`${item.originalCollege}`}
                      >
                        {item.college}
                      </h3>
                      <div className="ml-2 flex flex-col items-end gap-1">
                        <span className={`px-3 py-1 text-xs rounded-full font-medium shadow-sm transition-all duration-200 group-hover:scale-105 ${item.cutoff >= 90 ? "bg-green-100 text-green-800 border border-green-200" :
                            item.cutoff >= 80 ? "bg-blue-100 text-blue-800 border border-blue-200" :
                              item.cutoff >= 70 ? "bg-yellow-100 text-yellow-800 border border-yellow-200" :
                                "bg-red-100 text-red-800 border border-red-200"
                          }`}>
                          {item.cutoff}%
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                          {item.collegeCode}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 font-medium mb-3 group-hover:text-gray-900 transition-colors duration-200">{item.course}</p>
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                        <span>Category: <span className="font-medium">{item.category}</span></span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                        <span>City: <span className="font-medium">{item.city}</span></span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
                        <span>Stage: <span className="font-medium">{item.stage}</span></span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                        <span>Year: <span className="font-medium">{item.cutoffYear}</span></span>
                      </div>
                    </div>

                    {/* Hover overlay effect */}
                    <div className="absolute inset-0 bg-gradient-to-t from-blue-50/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </Card>
                ))}
              </div>

              {/* Premium Lock for Non-Logged Users */}
              {!isLoggedIn && filteredData.length > 3 && (
                <div className="mt-6 p-6 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
                  <div className="font-semibold mb-2 text-lg">🔒 Unlock Full Results</div>
                  <div className="text-sm mb-4">Login to access all {filteredData.length} college cutoff results</div>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      onClick={() => navigate('/login')}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
                    >
                      Login to Continue
                    </button>
                    <button
                      onClick={() => navigate('/subscription')}
                      className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg hover:from-yellow-600 hover:to-orange-600 font-semibold"
                    >
                      Get Premium Access
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2 mt-8">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className={`px-4 py-2 rounded-lg border transition-all duration-200 ${currentPage === 1
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300 hover:shadow-md transform hover:scale-105"
                    }`}
                >
                  ← Previous
                </button>

                {/* Page Numbers */}
                <div className="flex space-x-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-2 rounded-lg border transition-all duration-200 transform hover:scale-105 ${currentPage === pageNum
                            ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white border-transparent shadow-lg"
                            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300 hover:shadow-md"
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className={`px-4 py-2 rounded-lg border transition-all duration-200 ${currentPage === totalPages
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300 hover:shadow-md transform hover:scale-105"
                    }`}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <Card className="fade-in-up p-8 flex flex-col items-center justify-center text-center text-gray-500 border-dashed border-2 border-gray-300 bg-gradient-to-br from-gray-50 to-white">
            <div className="text-6xl mb-4 animate-bounce">📖</div>
            <p className="text-xl font-medium mb-2">No results found</p>
            <p className="text-sm text-gray-600 mb-4">Try adjusting your search criteria or filters to find more institutions.</p>
            <button
              onClick={clearAllFilters}
              className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:from-blue-600 hover:to-purple-600 transform hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg"
            >
              Reset Filters
            </button>
          </Card>
        )}
      </main>

      {/* New Premium Sections after results */}
      <div className="max-w-7xl mx-auto mt-12 mb-16 grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* AI Premium Section */}
        <div className="relative overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-br from-purple-50 via-white to-purple-100 shadow-md">
          <div className="absolute inset-0 pointer-events-none opacity-40" style={{ background: 'radial-gradient(1000px 400px at 100% 0%, rgba(147,51,234,0.18), transparent 60%)' }}></div>
          <div className="p-10 relative min-h-[220px] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 text-[11px] uppercase tracking-wider bg-yellow-400 text-black rounded-full">Premium</span>
                <span className="text-base text-purple-700 font-semibold">AI Assistant</span>
              </div>
              <h3 className="text-2xl lg:text-3xl font-extrabold text-gray-900 leading-tight">Chat 1:1 with our AI guide</h3>
              <p className="text-base text-gray-600 mt-3">Get college suggestions, answers and more.</p>
            </div>
            <div className="mt-6">
              <button
                onClick={() => { if (!user) { navigate('/login'); } else { navigate('/subscription'); } }}
                className="px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold shadow hover:bg-purple-700 text-base"
              >
                Proceed
              </button>
            </div>
          </div>
        </div>
      </div>


    </div>
  );
}