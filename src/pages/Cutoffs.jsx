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

export default function Cutoffs() {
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
  }, [data, filters]);

  // Get unique values for dropdowns
  // Deduplicate colleges by code to ensure uniqueness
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

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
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
      sortOrder: "desc",
    });
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 min-h-screen px-4 pb-24 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">College Cutoffs</h1>
          <p className="text-gray-600">Search and filter college cutoff data to find your perfect match</p>
        </div>

        {/* Filters Section */}
        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <Input
                placeholder="Search colleges, courses..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
              />
            </div>

            {/* College */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">College</label>
              <SearchableDropdown
                options={uniqueColleges}
                value={filters.college}
                onChange={(value) => handleFilterChange("college", value)}
                placeholder="Select College"
              />
            </div>

            {/* Course */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Course</label>
              <Select value={filters.course} onValueChange={(value) => handleFilterChange("course", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Courses</SelectItem>
                  {uniqueCourses.map((course) => (
                    <SelectItem key={course} value={course}>
                      {course}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
              <Select value={filters.city} onValueChange={(value) => handleFilterChange("city", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select City" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Cities</SelectItem>
                  {MAHARASHTRA_CITIES.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <Select
                value={filters.category}
                onValueChange={(value) => handleFilterChange("category", value)}
                disabled={categoryLocked}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {uniqueCategories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cutoff */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Min Cutoff %</label>
              <Input
                type="number"
                placeholder="Enter minimum cutoff"
                value={filters.cutoff}
                onChange={(e) => handleFilterChange("cutoff", e.target.value)}
              />
            </div>

            {/* Stage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Stage</label>
              <Select value={filters.stage} onValueChange={(value) => handleFilterChange("stage", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Stages</SelectItem>
                  {uniqueStages.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      {stage}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Year */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <Select value={filters.cutoffYear} onValueChange={(value) => handleFilterChange("cutoffYear", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Years</SelectItem>
                  {uniqueYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Sort and Clear */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t">
            <div className="flex items-center gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sort By</label>
                <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange("sortBy", value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cutoff">Cutoff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
                <Select value={filters.sortOrder} onValueChange={(value) => handleFilterChange("sortOrder", value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Descending</SelectItem>
                    <SelectItem value="asc">Ascending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Clear Filters
            </button>
          </div>
        </Card>

        {/* Results */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Results ({isLoggedIn ? filteredData.length : `${displayData.length} of ${filteredData.length}`} colleges found)
            </h2>
            {!isLoggedIn && (
              <div className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                <button onClick={() => navigate('/login')} className="underline">
                  Login to see all results
                </button>
              </div>
            )}
          </div>

          {/* Results Grid */}
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentData.map((item, index) => (
                <Card key={index} className={`p-4 hover:shadow-lg transition-shadow ${!isLoggedIn && index >= 3 ? 'blur-sm' : ''}`}>
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-gray-900 text-sm flex-1">{item.college}</h3>
                      <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                        {item.collegeCode}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm">{item.course}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-600 font-bold">{item.cutoff}%</span>

                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span>{item.city}</span>
                      <span>{item.category}</span>
                    </div>
                    <div className="text-xs text-gray-400">
                      {item.stage} • {item.cutoffYear}
                    </div>
                  </div>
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-6">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className={`px-4 py-2 rounded-lg border ${currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                  }`}
              >
                ← Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className={`px-4 py-2 rounded-lg border ${currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-blue-300'
                  }`}
              >
                Next →
              </button>
            </div>
          )}
        </div>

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
    </div>
  );
}