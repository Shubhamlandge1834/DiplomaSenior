import React, { useEffect, useState, useMemo } from "react";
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

function extractCourse(choiceCode) {
  const match = choiceCode.match(/Course Name\s*:\s*(.*)/);
  return match ? match[1].trim() : "Unknown";
}

function extractCity(collegeName) {
  const lowerName = collegeName.toLowerCase();

  // Special check for Mumbai
  if (lowerName.includes("mumbai")) {
    if (lowerName.includes("suburban")) return "Mumbai Suburban";
    return "Mumbai City";
  }

  // Special check for Aurangabad / Chhatrapati Sambhajinagar
  if (lowerName.includes("aurangabad") || lowerName.includes("sambhajinagar")) {
    return "Aurangabad (Chhatrapati Sambhajinagar)";
  }

  // Special check for Osmanabad / Dharashiv
  if (lowerName.includes("osmanabad")) {
    return "Osmanabad";
  }
  if (lowerName.includes("dharashiv")) {
    return "Dharashiv";
  }

  // Check against our master list
  for (const city of MAHARASHTRA_CITIES) {
    const cleanCity = city.replace(/\(.*\)/, '').trim().toLowerCase();
    const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
    if (lowerName.includes(baseCity)) {
      return city;
    }
  }

  // Fallback: extract from address string if possible, or return first match
  const match = collegeName.match(/,\s*(.*?)\s*\(/);
  if (match) {
    const cityWithArea = match[1].trim();
    const cityOnly = cityWithArea.split(/[,;]/)[0].trim();
    const derived = cityOnly.replace(/\s+/g, ' ').trim();

    // Check if the derived city matches a district
    for (const city of MAHARASHTRA_CITIES) {
      const cleanCity = city.replace(/\(.*\)/, '').trim().toLowerCase();
      const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
      if (derived.toLowerCase() === baseCity) return city;
    }
    return derived; // Return extracted city even if not a district (fallback)
  }

  return "Unknown";
}

function cleanCollegeName(collegeName) {
  return collegeName.replace(/^\d+\s+/, '').trim();
}

const itemsPerPage = 12;

export default function Cutoffs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [profileComplete, setProfileComplete] = useState(false);
  const [categoryLocked, setCategoryLocked] = useState(false);
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Replaced Priority selections with simple standard state fields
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

  useEffect(() => {
    async function checkProfile() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const resJson = await res.json();
          if (resJson.profile) {
            setProfile(resJson.profile);
            setProfileComplete(true);
            // Pre-fill and lock category to student's category as required
            if (resJson.profile.category) {
              setFilters((prev) => ({ ...prev, category: resJson.profile.category }));
              setCategoryLocked(true);
            }
          }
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

      const codeMatch = collegeRaw.match(/^\d+/) || (entry["choice_code"] ? String(entry["choice_code"]).match(/^\d+/) : null);
      const collegeCode = codeMatch ? codeMatch[0] : (entry["choice_code"] ? String(entry["choice_code"]).slice(0, 4) : "Unknown");

      return {
        collegeCode,
        college: cleanCollegeName(collegeRaw),
        originalCollege: collegeRaw,
        course: courseRaw,
        cutoff,
        city: extractCity(collegeRaw),
        category: entry["category"] || "",

        choiceCode: entry["choice_code"] || `${entry["college_name"]} - ${entry["course_name"]}`,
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
    setLoading(false);
  }, []);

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
        (item.college || "").toLowerCase().includes(filters.search.toLowerCase()) ||
        (item.originalCollege || "").toLowerCase().includes(filters.search.toLowerCase()) ||
        (item.collegeCode || "").includes(filters.search) ||
        (item.course || "").toLowerCase().includes(filters.search.toLowerCase());

      const matchesCity = (() => {
        if (!filters.city) return true;
        const sCity = filters.city.toLowerCase();

        const isAurangabadGroup = (name) => {
          return name.includes("aurangabad") || name.includes("sambhajinagar");
        };

        const isOsmanabadGroup = (name) => {
          return name.includes("osmanabad") || name.includes("dharashiv");
        };

        const itemCity = (item.city || "").toLowerCase();
        const itemCollege = (item.college || "").toLowerCase();
        const itemOriginalCollege = (item.originalCollege || "").toLowerCase();

        if (isAurangabadGroup(sCity)) {
          return isAurangabadGroup(itemCity) || isAurangabadGroup(itemCollege) || isAurangabadGroup(itemOriginalCollege);
        }
        if (isOsmanabadGroup(sCity)) {
          return isOsmanabadGroup(itemCity) || isOsmanabadGroup(itemCollege) || isOsmanabadGroup(itemOriginalCollege);
        }

        return itemCollege.includes(sCity) ||
          itemOriginalCollege.includes(sCity) ||
          itemCity.includes(sCity);
      })();

      const matchesCategory = (() => {
        if (!filters.category || filters.category === "All Categories") return true;

        const filterCatRaw = String(filters.category).trim().toUpperCase();

        // Normalize filter string to base DTE category
        let base = filterCatRaw;
        if (base.includes("OPEN") || base.includes("GENERAL")) base = "OPEN";
        else if (base.includes("OBC")) base = "OBC";
        else if (base.includes("SEBC")) base = "SEBC";
        else if (base.includes("SC")) base = "SC";
        else if (base.includes("ST")) base = "ST";
        else if (base.includes("EWS")) base = "EWS";
        else if (base.includes("TFWS")) base = "TFWS";
        else if (base.includes("VJ") || base.includes("NT-A") || base.includes("NTA")) base = "NTA";
        else if (base.includes("NT-B") || base.includes("NTB")) base = "NTB";
        else if (base.includes("NT-C") || base.includes("NTC")) base = "NTC";
        else if (base.includes("NT-D") || base.includes("NTD")) base = "NTD";

        const itemCat = String(item.category || "").trim().toUpperCase();

        if (itemCat === filterCatRaw || itemCat === base) return true;
        if (itemCat.includes(base)) return true;
        return false;
      })();

      // Filter by college code if a college is selected (format: "Code - Name")
      const selectedCollegeCode = filters.college ? filters.college.split(' - ')[0] : "";

      return (
        matchesSearch &&
        matchesCity &&
        matchesCategory &&
        (!selectedCollegeCode || item.collegeCode === selectedCollegeCode) &&
        (!filters.course || item.course === filters.course) &&
        (!filters.cutoff || item.cutoff >= parseFloat(filters.cutoff)) &&
        (!filters.stage || item.stage === filters.stage) &&
        (!filters.cutoffYear || item.cutoffYear === filters.cutoffYear)
      );
    });

    const sortedResults = sortData(results, filters.sortBy, filters.sortOrder);
    setFilteredData(sortedResults);
    setCurrentPage(1);
  }, [data, filters]);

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

  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city && filters.city !== "All Cities") count++;
    if (filters.college && filters.college !== "All Colleges") count++;
    if (filters.course && filters.course !== "All Courses") count++;
    if (filters.category && filters.category !== "All Categories") count++;
    if (filters.stage && filters.stage !== "All Stages") count++;
    if (filters.cutoffYear && filters.cutoffYear !== "All Years") count++;
    return count;
  }, [filters]);

  const displayData = filteredData;
  const totalPages = Math.ceil(displayData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = displayData.slice(startIndex, endIndex);

  const handleFilterChange = (key, value) => {
    if (value && (value === "All Cities" || value === "All Colleges" || value === "All Courses" || value.startsWith("All "))) {
      setFilters(prev => ({ ...prev, [key]: "" }));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
    }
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

  const [showMobileSuggestions, setShowMobileSuggestions] = useState(false);

  const mobileCollegeSuggestions = useMemo(() => {
    if (!filters.search || filters.search.trim().length < 2) return [];
    const query = filters.search.toLowerCase();
    return uniqueColleges
      .filter(col => col.toLowerCase().includes(query))
      .slice(0, 8);
  }, [filters.search, uniqueColleges]);

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="pt-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">College Cutoffs Search</h1>
          {/* <p className="text-gray-600">Browse and filter previous year diploma cutoff percentages</p> */}
          <p className="text-[10px] text-gray-400 mt-2 max-w-xl mx-auto leading-relaxed">
            Data Disclaimer: All cutoff metrics are sourced from the official MahaCET DSE portal (dse2025.mahacet.org) and are provided for guidance purposes only.
          </p>
        </div>

        {/* Filters Card */}
        <Card className="p-4 sm:p-6 mb-8 bg-white shadow-md border-gray-150 rounded-2xl">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Cutoff Search Filters</h2>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200/80 inline-flex items-center gap-1.5">
              Note: Select at least one filter
            </span>
          </div>

          {/* MOBILE ONLY: Search Bar + More Filters Toggle + College Autocomplete */}
          <div className="block md:hidden space-y-3 mb-4">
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
            <div className="block md:hidden pt-2 grid grid-cols-1 gap-4 animate-fadeIn mb-4">
              <div className="bg-blue-50/90 border border-blue-200 text-blue-900 text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-2">

                <span>Use Desktop mode for better selection.</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">District / City</label>
                <SearchableDropdown
                  options={["All Cities", ...MAHARASHTRA_CITIES]}
                  value={filters.city}
                  onChange={(value) => handleFilterChange("city", value)}
                  placeholder="Select District"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">College</label>
                <SearchableDropdown
                  options={["All Colleges", ...uniqueColleges]}
                  value={filters.college}
                  onChange={(value) => handleFilterChange("college", value)}
                  placeholder="Select College"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Course / Department</label>
                <SearchableDropdown
                  options={["All Courses", ...uniqueCourses]}
                  value={filters.course}
                  onChange={(value) => handleFilterChange("course", value)}
                  placeholder="Select Course"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <Select
                  value={filters.category}
                  onValueChange={(value) => handleFilterChange("category", value)}
                  disabled={categoryLocked}
                >
                  <SelectTrigger className={categoryLocked ? "bg-gray-50 border-gray-200 cursor-not-allowed font-medium text-gray-700" : ""}>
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
          )}

          {/* DESKTOP FULL FILTER GRID (UNTOUCHED FOR DESKTOP) */}
          <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

            {/* City/District Select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">District / City</label>
              <SearchableDropdown
                options={["All Cities", ...MAHARASHTRA_CITIES]}
                value={filters.city}
                onChange={(value) => handleFilterChange("city", value)}
                placeholder="Select District"
              />
            </div>

            {/* College Select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">College</label>
              <SearchableDropdown
                options={["All Colleges", ...uniqueColleges]}
                value={filters.college}
                onChange={(value) => handleFilterChange("college", value)}
                placeholder="Select College"
              />
            </div>

            {/* Course Select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Course / Department</label>
              <SearchableDropdown
                options={["All Courses", ...uniqueCourses]}
                value={filters.course}
                onChange={(value) => handleFilterChange("course", value)}
                placeholder="Select Course"
              />
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <Select
                value={filters.category}
                onValueChange={(value) => handleFilterChange("category", value)}
                disabled={categoryLocked}
              >
                <SelectTrigger className={categoryLocked ? "bg-gray-50 border-gray-200 cursor-not-allowed font-medium text-gray-700" : ""}>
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

          {/* Clear Filters & Status */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
            >
              Clear Filters
            </button>
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full border border-blue-200 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
              Auto Results On..
            </span>
          </div>
        </Card>

        {/* Results */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Results ({filteredData.length} options found)
            </h2>
          </div>

          {/* Results Grid */}
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentData.map((item, index) => (
                <Card key={index} className="p-4 hover:shadow-lg transition-shadow">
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
      </div>
    </div>
  );
}






