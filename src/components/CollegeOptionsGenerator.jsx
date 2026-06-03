import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PrioritySelector from './ui/PrioritySelector';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Import the raw data containing cutoffs
import rawData from '../data/final_json.json';

// Hardcoded list of Maharashtra districts matching Cutoffs.jsx and SeatMatrix.jsx
const MAHARASHTRA_DISTRICTS = [
  "Ahmednagar", "Akola", "Amravati", "Aurangabad (Chhatrapati Sambhajinagar)", "Beed", "Bhandara", "Buldhana",
  "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon", "Jalna",
  "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
  "Nandurbar", "Nashik", "Osmanabad", "Dharashiv", "Palghar", "Parbhani", "Pune", "Raigad",
  "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha",
  "Washim", "Yavatmal"
];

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
  for (const district of MAHARASHTRA_DISTRICTS) {
    const cleanCity = district.replace(/\(.*\)/, '').trim().toLowerCase();
    const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
    if (lowerName.includes(baseCity)) {
      return district;
    }
  }

  // Fallback: extract from address string if possible, or return first match
  const match = collegeName.match(/,\s*(.*?)\s*\(/);
  if (match) {
    const cityWithArea = match[1].trim();
    const cityOnly = cityWithArea.split(/[,;]/)[0].trim();
    const derived = cityOnly.replace(/\s+/g, ' ').trim();

    // Check if the derived city matches a district
    for (const district of MAHARASHTRA_DISTRICTS) {
      const cleanCity = district.replace(/\(.*\)/, '').trim().toLowerCase();
      const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
      if (derived.toLowerCase() === baseCity) return district;
    }
    return derived; // Return extracted city even if not a district (fallback)
  }

  return "Unknown";
}

function cleanCollegeName(collegeName) {
  // Remove the ID prefix (e.g., "1002 ", "1005 ", etc.) from college names
  return collegeName.replace(/^\d+\s+/, '').trim();
}

export default function CollegeOptionsGenerator() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [priorityMode, setPriorityMode] = useState("district");
  const [options, setOptions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [allData, setAllData] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);

  const isPremium = user?.isPremium || profile?.is_premium;
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (user) {
        await fetchProfile();
      } else {
        setLoading(false);
      }
      await loadCollegeData();
    };
    init();
  }, [user]);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/profile', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCollegeData = async () => {
    try {
      // Filter the data at load time to only include 2024-25 year records
      const filteredRawData = rawData.filter((entry) => entry["year"] === "2024-25");

      const transformed = filteredRawData.map((entry) => {
        const percentRaw = entry["percent"];
        const rankRaw = entry["rank"];
        const collegeRaw = entry["college_name"] || "";
        const courseRaw = entry["course_name"] || "";

        const cutoff = (() => {
          const numeric = parseFloat(String(percentRaw).replace(/[^\d.]/g, ""));
          return Number.isFinite(numeric) ? numeric : 0;
        })();

        const rank = (() => {
          const numeric = parseInt(String(rankRaw).replace(/[^\d]/g, ""), 10);
          return Number.isFinite(numeric) ? numeric : 999999;
        })();

        return {
          college: cleanCollegeName(collegeRaw),
          originalCollege: collegeRaw,
          course: courseRaw,
          cutoff,
          city: extractCity(collegeRaw),
          category: entry["category"],
          rank,
          choiceCode: entry["choice_code"] || `${entry["college_name"]} - ${entry["course_name"]}`,
          cutoffYear: entry["year"],
          stage: entry["stage"] || "Unknown",
        };
      });

      // Use the master list for the dropdown options
      const cities = MAHARASHTRA_DISTRICTS.sort();
      const courses = [...new Set(transformed.map(item => item.course).filter(course => course && course.length > 0))].sort();

      setAllData(transformed);
      setAvailableCities(cities);
      setAvailableCourses(courses);

      console.log('Loaded 2024-25 cities:', cities);
      console.log('Loaded 2024-25 courses:', courses);
    } catch (error) {
      console.error('Error loading college data:', error);
      setAvailableCities(MAHARASHTRA_DISTRICTS.sort());
      setAvailableCourses(['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering']);
    }
  };

  const generateOptions = async (e) => {
    e?.preventDefault();

    // 1) Require login first
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    // 2) Require completed profile for marks/category
    if (!profile) {
      alert('Please complete your profile first');
      navigate('/profile');
      return;
    }

    setIsGenerating(true);
    setCurrentPage(1);
    try {
      // Safe userMarks computation
      let userMarks = Number(profile?.percentage || 0);
      if ((!userMarks || userMarks > 100) && profile?.obtained_marks && profile?.total_marks) {
        userMarks = (Number(profile.obtained_marks) / Number(profile.total_marks)) * 100;
      }
      if (userMarks > 100) {
        userMarks = 100;
      }

      const userCategory = profile?.category || 'Open';

      console.log('User marks:', userMarks, 'User category:', userCategory);
      console.log('Selected cities:', selectedCities);
      console.log('Selected courses:', selectedCourses);

      // Filter data based on user criteria
      let filteredData = allData.filter(item => {
        // Filter by marks (show options with cutoffs 15% below user marks and above)
        if (item.cutoff < (userMarks - 15)) {
          return false;
        }

        // Filter by selected cities (with group equivalence logic)
        if (selectedCities.length > 0) {
          const isMatched = selectedCities.some(city => {
            const sCity = city.toLowerCase();
            const cCity = (item.city || "").toLowerCase();

            const isAurangabadGroup = (name) => {
              return name.includes("aurangabad") || name.includes("sambhajinagar");
            };
            const isOsmanabadGroup = (name) => {
              return name.includes("osmanabad") || name.includes("dharashiv");
            };

            if (isAurangabadGroup(sCity)) {
              return isAurangabadGroup(cCity);
            }
            if (isOsmanabadGroup(sCity)) {
              return isOsmanabadGroup(cCity);
            }

            return sCity === cCity;
          });

          if (!isMatched) return false;
        }

        // Filter by selected courses
        if (selectedCourses.length > 0) {
          if (!selectedCourses.includes(item.course)) {
            return false;
          }
        }

        return true;
      });

      // Deduplicate by choiceCode, keeping the entry with the highest cutoff percentage
      const deduplicatedMap = new Map();
      for (const item of filteredData) {
        const code = item.choiceCode;
        if (!deduplicatedMap.has(code)) {
          deduplicatedMap.set(code, item);
        } else {
          const existing = deduplicatedMap.get(code);
          if (item.cutoff > existing.cutoff) {
            deduplicatedMap.set(code, item);
          }
        }
      }
      filteredData = Array.from(deduplicatedMap.values());

      // Transform data to consistent format for display
      const transformedData = filteredData.map(item => ({
        choice_code: item.choiceCode,
        college_name: item.college,
        department_name: item.course,
        city: item.city,
        last_year_cutoff: item.cutoff,
        last_year_rank: item.rank,
        category: userCategory // Show user's category on the frontend
      }));

      // Sort according to selected priorityMode
      transformedData.sort((a, b) => {
        const aCityLower = (a.city || "").toLowerCase();
        const bCityLower = (b.city || "").toLowerCase();
        const aCourse = a.department_name;
        const bCourse = b.department_name;

        // Custom helpers for group equivalence checking
        const isAurangabadGroup = (name) => name.includes("aurangabad") || name.includes("sambhajinagar");
        const isOsmanabadGroup = (name) => name.includes("osmanabad") || name.includes("dharashiv");

        // Helper to find index in preferred list
        const getCityIndex = (cityVal) => {
          return selectedCities.findIndex(c => {
            const sc = c.toLowerCase();
            if (isAurangabadGroup(sc)) return isAurangabadGroup(cityVal);
            if (isOsmanabadGroup(sc)) return isOsmanabadGroup(cityVal);
            return sc === cityVal;
          });
        };

        const getCourseIndex = (courseVal) => {
          return selectedCourses.indexOf(courseVal);
        };

        const aCityIndex = getCityIndex(aCityLower);
        const bCityIndex = getCityIndex(bCityLower);
        const aCourseIndex = getCourseIndex(aCourse);
        const bCourseIndex = getCourseIndex(bCourse);

        const aCityRank = aCityIndex !== -1 ? aCityIndex : Infinity;
        const bCityRank = bCityIndex !== -1 ? bCityIndex : Infinity;
        const aCourseRank = aCourseIndex !== -1 ? aCourseIndex : Infinity;
        const bCourseRank = bCourseIndex !== -1 ? bCourseIndex : Infinity;

        if (priorityMode === 'district') {
          // District priority first
          if (aCityRank !== bCityRank) return aCityRank - bCityRank;
          // Course priority next
          if (aCourseRank !== bCourseRank) return aCourseRank - bCourseRank;
        } else if (priorityMode === 'course') {
          // Course priority first
          if (aCourseRank !== bCourseRank) return aCourseRank - bCourseRank;
          // District priority next
          if (aCityRank !== bCityRank) return aCityRank - bCityRank;
        } else if (priorityMode === 'mix') {
          // Mix priority: sort strictly by marks (cutoff) descending
          return b.last_year_cutoff - a.last_year_cutoff;
        }

        // Default fallback: sort by cutoff (descending)
        return b.last_year_cutoff - a.last_year_cutoff;
      });

      setOptions(transformedData);
      setHasGenerated(true);
    } catch (error) {
      console.error('Error generating options:', error);
      // Fallback to mock options
      generateMockOptions();
    } finally {
      setIsGenerating(false);
    }
  };

  const generateMockOptions = () => {
    const marks = Number(profile?.percentage || profile?.obtained_marks || 0);
    const category = profile?.category || 'Open';

    const mockOptions = [
      {
        choice_code: "100219110",
        college_name: "Government Polytechnic, Mumbai",
        department_name: "Computer Engineering",
        city: "Mumbai City",
        last_year_cutoff: 88.5,
        last_year_rank: 1245,
        category: category
      },
      {
        choice_code: "100224210",
        college_name: "Pune Institute of Technology",
        department_name: "Information Technology",
        city: "Pune",
        last_year_cutoff: 85.2,
        last_year_rank: 2132,
        category: category
      },
      {
        choice_code: "100224610",
        college_name: "Nagpur Engineering College",
        department_name: "Electronics & Telecommunication",
        city: "Nagpur",
        last_year_cutoff: 82.1,
        last_year_rank: 3412,
        category: category
      }
    ];

    setOptions(mockOptions);
    setHasGenerated(true);
  };

  const downloadPdf = () => {
    // Standard users are blocked from downloading PDFs
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }

    try {
      const doc = new jsPDF();
      
      const addHeaderFooter = () => {
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          doc.setPage(i);
          
          // Logo text on the top left corner (with low opacity)
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(180, 185, 190);
          doc.text("DiplomaSenior", 10, 14);

          // Clickable website link on the top right corner
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(59, 130, 246);
          doc.text("www.diplomasenior.com", 195, 14, { 
            align: 'right', 
            link: { url: 'https://www.diplomasenior.com' } 
          });
          
          // Subtle blue horizontal header line
          doc.setFillColor(37, 99, 235);
          doc.rect(10, 5, 190, 2.5, 'F');
          
          // Footer
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(156, 163, 175);
          doc.text(`Page ${i} of ${totalPages}`, 105, 287, { align: 'center' });
          doc.text("Generated by DiplomaSenior College Option Form system", 10, 287);
        }
      };

      // Title & Header on the first page
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(17, 24, 39);
      doc.text("OFFICIAL RECOMMENDED OPTION LIST", 10, 22);
      
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(75, 85, 99);
      doc.text("Maharashtra State Diploma Admission - Personalized College Recommendations (2024-25 Cutoffs)", 10, 28);
      
      // Divider
      doc.setDrawColor(229, 231, 235);
      doc.line(10, 32, 200, 32);
      
      // Student Details Block
      doc.setFillColor(249, 250, 251);
      doc.rect(10, 36, 190, 28, 'F');
      doc.setDrawColor(229, 231, 235);
      doc.rect(10, 36, 190, 28, 'S');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(55, 65, 81);
      doc.text("STUDENT INFORMATION PROFILE", 15, 42);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Name: ${user?.fullName || profile?.name || 'N/A'}`, 15, 48);
      doc.text(`Email: ${user?.email || 'N/A'}`, 15, 54);
      doc.text(`Category: ${profile?.category || 'N/A'}`, 110, 48);
      doc.text(`Diploma Percentage: ${profile?.percentage ? `${profile.percentage}%` : (profile ? `${profile?.obtained_marks}/${profile?.total_marks}` : 'N/A')}`, 110, 54);
      doc.text(`Generated On: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 15, 59);

      // Table columns & rows - hiding Cutoff and Rank as requested
      const headers = [["S.No.", "Choice Code", "College Name", "Department / Course", "District"]];
      const rows = options.map((opt, idx) => [
        idx + 1,
        opt.choice_code,
        opt.college_name,
        opt.department_name,
        opt.city
      ]);
      
      autoTable(doc, {
        head: headers,
        body: rows,
        startY: 70,
        theme: 'striped',
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: 'bold'
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [55, 65, 81]
        },
        columnStyles: {
          0: { cellWidth: 15 },  // S.No.
          1: { cellWidth: 35 },  // Choice Code
          2: { cellWidth: 80 },  // College Name
          3: { cellWidth: 50 },  // Department
          4: { cellWidth: 30 }   // District
        },
        alternateRowStyles: {
          fillColor: [243, 244, 246]
        },
        margin: { top: 20, bottom: 20, left: 10, right: 10 }
      });
      
      addHeaderFooter();
      doc.save(`DiplomaSenior_Option_List_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("PDF Generation error:", err);
      alert("Failed to generate PDF. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (profile?.diploma_status === 'Pursuing') {
    return (
      <div className="pt-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center border border-gray-100">
          <div className="mb-4">
            <span className="text-4xl">🎓</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Feature Locked</h2>
          <p className="text-gray-600 mb-6">
            You will get this Enable when you complete you diploma and till chat with our AI agent
          </p>
          <button
            onClick={() => navigate('/ai')}
            className="w-full px-6 py-3 rounded-xl text-white font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-lg shadow-purple-200 transition-all"
          >
            ASK TO AI
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 min-h-screen bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Generate Your Option Form</h1>
          <p className="text-gray-600">Get personalized college recommendations based on your marks and preferences (2024-25 dataset)</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Controls */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Your Profile</h2>

            {/* Read-only profile info */}
            <div className="space-y-3 mb-6">
              <div>
                <div className="text-xs text-gray-500 mb-1">Category</div>
                <div className="px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-800 font-medium">
                  {loading ? 'Loading...' : (profile?.category || 'Login to set')}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Marks</div>
                <div className="px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-800 font-medium">
                  {loading ? 'Loading...' : (profile?.percentage ? `${profile.percentage}%` : (profile ? `${profile?.obtained_marks}/${profile?.total_marks}` : 'Login to set'))}
                </div>
              </div>
            </div>

            <h2 className="text-xl font-bold mb-4 text-gray-900">Preferences</h2>

            {/* City/District Selection */}
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-900 mb-2">Preferred Districts (Rank by priority)</div>
              <PrioritySelector
                options={availableCities}
                selected={selectedCities}
                onChange={setSelectedCities}
                placeholder="Search and add districts..."
                disabled={loading}
                maxItems={10}
              />
            </div>

            {/* Course/Department Selection */}
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-900 mb-2">Preferred Departments (Rank by priority)</div>
              <PrioritySelector
                options={availableCourses}
                selected={selectedCourses}
                onChange={setSelectedCourses}
                placeholder="Search and add departments..."
                disabled={loading}
                maxItems={10}
              />
            </div>

            {/* Priority Mode Selector */}
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-900 mb-2">Sort Priority Mode</div>
              <select
                value={priorityMode}
                onChange={(e) => setPriorityMode(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white"
              >
                <option value="district">District-wise Priority (District first, then Department)</option>
                <option value="course">Department-wise Priority (Department first, then District)</option>
                <option value="mix">Mix Priority (Sorted by Marks Descending)</option>
              </select>
              <p className="text-[11px] text-gray-500 mt-1">
                Choose whether you want to prioritize your preferred districts, preferred departments, or simply sort by last year's cutoff marks (descending).
              </p>
            </div>

            <button
              onClick={generateOptions}
              disabled={isGenerating}
              className={`w-full px-4 py-3 rounded-xl text-white font-bold transition-all shadow-md hover:shadow-lg ${isGenerating
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                }`}
            >
              {isGenerating ? 'Generating...' : 'Generate Option Form'}
            </button>
          </div>

          {/* Right Panel - Results */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h2 className="text-xl font-bold text-gray-900">Your Option Form</h2>
                <div className="flex items-center gap-2 flex-wrap">
                  {hasGenerated && options.length > 0 && (
                    <button
                      onClick={downloadPdf}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 active:scale-95"
                    >
                      📥 Download Option List
                    </button>
                  )}
                  {hasGenerated && (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                      Sorted by: {
                        priorityMode === 'district' ? 'District Priority' :
                        priorityMode === 'course' ? 'Department Priority' :
                        'Mix Priority'
                      }
                    </span>
                  )}
                </div>
              </div>

              {!hasGenerated ? (
                <div className="h-64 flex items-center justify-center text-gray-500">
                  Select your preferences and click Generate to see your options.
                </div>
              ) : options.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-500">
                  No options found for your current preferences. Try adjusting your filters.
                </div>
              ) : (
                <div className="relative">
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">S.No.</th>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">Choice Code</th>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">College Name</th>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">Department</th>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">District</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const currentOptions = isPremium
                            ? options.slice((currentPage - 1) * 10, currentPage * 10)
                            : options.slice(0, 3);

                          return currentOptions.map((option, idx) => {
                            const serialNo = isPremium
                              ? ((currentPage - 1) * 10 + idx + 1)
                              : (idx + 1);

                            return (
                              <tr key={idx} className={`border-t border-gray-100 ${!isPremium && idx >= 3 ? 'blur-sm' : ''}`}>
                                <td className="px-4 py-3 text-gray-500 font-semibold">{serialNo}</td>
                                <td className="px-4 py-3 text-gray-900 font-mono">{option.choice_code}</td>
                                <td className="px-4 py-3 text-gray-900">{option.college_name}</td>
                                <td className="px-4 py-3 text-gray-700">{option.department_name}</td>
                                <td className="px-4 py-3 text-gray-700">{option.city}</td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls */}
                  {isPremium && options.length > 10 && (
                    <div className="flex items-center justify-between mt-4 px-1 py-3 border-t border-gray-150 flex-wrap gap-2">
                      <div className="text-xs text-gray-500">
                        Showing <span className="font-semibold">{(currentPage - 1) * 10 + 1}</span> to{' '}
                        <span className="font-semibold">{Math.min(currentPage * 10, options.length)}</span> of{' '}
                        <span className="font-semibold">{options.length}</span> results
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                            currentPage === 1
                              ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 active:scale-95'
                          }`}
                        >
                          Previous
                        </button>
                        <span className="text-xs text-gray-600 font-medium">
                          Page {currentPage} of {Math.ceil(options.length / 10)}
                        </span>
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(options.length / 10)))}
                          disabled={currentPage === Math.ceil(options.length / 10)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                            currentPage === Math.ceil(options.length / 10)
                              ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 active:scale-95'
                          }`}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}

                  {!isPremium && options.length > 3 && (
                    <div className="mt-6 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
                      <div className="font-semibold mb-2">🔒 Unlock Full Results</div>
                      <div className="text-sm mb-3">Upgrade to Premium to view all {options.length} options</div>
                      <button
                        onClick={() => navigate('/subscription')}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-all shadow-md hover:shadow-lg animate-pulse"
                      >
                        Get Premium Access
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Login Prompt Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner animate-pulse">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Login Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please log in to customize and generate your official AI-based college Option Form.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 transform hover:scale-[1.02]"
              >
                Login to Continue
              </button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Prompt Modal */}
      {showPremiumModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner animate-pulse">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Premium Access Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Upgrade to Premium to download your personalized AI-based college Option Form PDF report.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/subscription')}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 transform hover:scale-[1.02]"
              >
                Upgrade to Premium
              </button>
              <button
                onClick={() => setShowPremiumModal(false)}
                className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
