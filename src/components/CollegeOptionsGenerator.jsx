import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import SearchableDropdown from './ui/SearchableDropdown';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Import the same data processing functions as Cutoffs page
import rawData from '../data/final_json.json';

// Hardcoded list of Maharashtra districts
const MAHARASHTRA_DISTRICTS = [
  "Ahmednagar", "Akola", "Amravati", "Aurangabad", "Beed", "Bhandara", "Buldhana",
  "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon", "Jalna",
  "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
  "Nandurbar", "Nashik", "Osmanabad", "Palghar", "Parbhani", "Pune", "Raigad",
  "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha",
  "Washim", "Yavatmal"
];

function extractCity(collegeName) {
  // Normalize college name for checking
  const lowerName = collegeName.toLowerCase();

  // Special check for Mumbai
  if (lowerName.includes("mumbai")) {
    // We default to "Mumbai City" for general "Mumbai" unless Suburban is specified
    if (lowerName.includes("suburban")) return "Mumbai Suburban";
    return "Mumbai City";
  }

  // Check against our master list
  for (const district of MAHARASHTRA_DISTRICTS) {
    if (lowerName.includes(district.toLowerCase())) {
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
      if (derived.toLowerCase() === district.toLowerCase()) return district;
    }
    return derived; // Return extracted city even if not a district (fallback)
  }

  return "Unknown";
}

function cleanCollegeName(collegeName) {
  // Remove the ID prefix (e.g., "1002 ", "1005 ", etc.) from college names
  // Pattern: remove numbers at the beginning followed by a space
  return collegeName.replace(/^\d+\s+/, '').trim();
}

export default function CollegeOptionsGenerator() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [options, setOptions] = useState([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [allData, setAllData] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);

  const isPremium = user?.isPremium || profile?.is_premium;
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  useEffect(() => {
    // Do not force navigation for guests; allow viewing the page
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
      // Use the same data processing as Cutoffs page
      const transformed = rawData.map((entry) => {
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

      console.log('Loaded cities:', cities);
      console.log('Loaded courses:', courses);
    } catch (error) {
      console.error('Error loading college data:', error);
      // Fallback to mock data if JSON files can't be loaded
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

    // 2) Require premium next
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }

    // 3) Require completed profile for marks/category
    if (!profile) {
      alert('Please complete your profile first');
      navigate('/profile');
      return;
    }

    setIsGenerating(true);
    try {
      const userMarks = Number(profile?.percentage || profile?.obtained_marks || 0);
      const userCategory = profile?.category || 'Open';

      console.log('User marks:', userMarks, 'User category:', userCategory);
      console.log('Selected cities:', selectedCities);
      console.log('Selected courses:', selectedCourses);

      // Filter data based on user criteria using the same logic as Cutoffs page
      let filteredData = allData.filter(item => {
        // Filter by marks (show options with cutoffs 15% below user marks and above, up to highest marks)
        if (item.cutoff < (userMarks - 15)) {
          console.log('Filtered out by marks:', item.college, 'cutoff:', item.cutoff);
          return false;
        }

        // Filter by category if available
        if (item.category && item.category !== userCategory) {
          console.log('Filtered out by category:', item.college, 'category:', item.category);
          return false;
        }

        // Filter by selected cities
        if (selectedCities.length > 0) {
          if (!selectedCities.includes(item.city)) {
            console.log('Filtered out by city:', item.college, 'city:', item.city);
            return false;
          }
        }

        // Filter by selected courses
        if (selectedCourses.length > 0) {
          if (!selectedCourses.includes(item.course)) {
            console.log('Filtered out by course:', item.college, 'course:', item.course);
            return false;
          }
        }

        return true;
      });

      console.log('Filtered data count:', filteredData.length);

      // Transform data to consistent format for display
      const transformedData = filteredData.map(item => ({
        choice_code: item.choiceCode,
        college_name: item.college,
        department_name: item.course,
        city: item.city,
        last_year_cutoff: item.cutoff,
        last_year_rank: item.rank,
        category: item.category
      }));

      // Sort by cutoff (descending)
      transformedData.sort((a, b) => b.last_year_cutoff - a.last_year_cutoff);

      setOptions(transformedData);
      setHasGenerated(true);
    } catch (error) {
      console.error('Error generating options:', error);
      // Fallback to mock data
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
        city: "Mumbai",
        last_year_cutoff: Math.max(marks - 5, Math.min(marks, Math.round(marks - 3 + Math.random() * 6))),
        last_year_rank: Math.floor(Math.random() * 10000) + 1,
        category: category
      },
      {
        choice_code: "100224210",
        college_name: "Pune Institute of Technology",
        department_name: "Information Technology",
        city: "Pune",
        last_year_cutoff: Math.max(marks - 5, Math.min(marks, Math.round(marks - 2 + Math.random() * 4))),
        last_year_rank: Math.floor(Math.random() * 8000) + 1,
        category: category
      },
      {
        choice_code: "100224610",
        college_name: "Nagpur Engineering College",
        department_name: "Electronics & Telecommunication",
        city: "Nagpur",
        last_year_cutoff: Math.max(marks - 5, Math.min(marks, Math.round(marks - 1 + Math.random() * 3))),
        last_year_rank: Math.floor(Math.random() * 6000) + 1,
        category: category
      },
      {
        choice_code: "100229310",
        college_name: "Nashik Technical Institute",
        department_name: "Mechanical Engineering",
        city: "Nashik",
        last_year_cutoff: Math.max(marks - 5, Math.min(marks, Math.round(marks + Math.random() * 2))),
        last_year_rank: Math.floor(Math.random() * 4000) + 1,
        category: category
      },
      {
        choice_code: "100237210",
        college_name: "Aurangabad Polytechnic",
        department_name: "Civil Engineering",
        city: "Aurangabad",
        last_year_cutoff: Math.max(marks - 5, Math.min(marks, Math.round(marks + 1 + Math.random() * 1))),
        last_year_rank: Math.floor(Math.random() * 3000) + 1,
        category: category
      }
    ];

    // Filter based on selected cities and courses
    let filtered = mockOptions;
    if (selectedCities.length > 0) {
      filtered = filtered.filter(option => selectedCities.includes(option.city));
    }
    if (selectedCourses.length > 0) {
      filtered = filtered.filter(option => selectedCourses.includes(option.department_name));
    }

    // Sort by cutoff (descending)
    filtered.sort((a, b) => b.last_year_cutoff - a.last_year_cutoff);

    setOptions(filtered);
  };

  const downloadPdf = () => {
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

          // Clickable website link on the top right corner with low opacity blue
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(59, 130, 246); // Clean clickable blue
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
      doc.text("Maharashtra State Diploma Admission - Personalized College Recommendations", 10, 28);
      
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

      // Table columns & rows
      const headers = [["S.No.", "Choice Code", "College Name", "Department / Course", "District", "Cutoff (%)", "Last Year Rank"]];
      const rows = options.map((opt, idx) => [
        idx + 1,
        opt.choice_code,
        opt.college_name,
        opt.department_name,
        opt.city,
        opt.last_year_cutoff,
        opt.last_year_rank
      ]);
      
      // Render beautiful autoTable using direct function call
      autoTable(doc, {
        head: headers,
        body: rows,
        startY: 70,
        theme: 'striped',
        headStyles: {
          fillColor: [37, 99, 235], // Blue
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: 'bold'
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [55, 65, 81]
        },
        columnStyles: {
          0: { cellWidth: 10 },  // S.No.
          1: { cellWidth: 25 },  // Choice Code
          2: { cellWidth: 70 },  // College Name
          3: { cellWidth: 40 },  // Department
          4: { cellWidth: 20 },  // District
          5: { cellWidth: 15, fontStyle: 'bold', textColor: [37, 99, 235] }, // Cutoff
          6: { cellWidth: 15 }   // Rank
        },
        alternateRowStyles: {
          fillColor: [243, 244, 246]
        },
        margin: { top: 20, bottom: 20, left: 10, right: 10 }
      });
      
      // Render headers, footers & watermarks across all pages
      addHeaderFooter();
      
      // Save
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



  // Restriction for Pursuing students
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
          <p className="text-gray-600">Get personalized college recommendations based on your marks and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Controls */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Your Profile</h2>

            {/* Read-only profile info */}
            <div className="space-y-3 mb-6">
              <div>
                <div className="text-xs text-gray-500 mb-1">Category</div>
                <div className="px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-800">
                  {loading ? 'Loading...' : (profile?.category || 'Login to set')}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Marks</div>
                <div className="px-3 py-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-800">
                  {loading ? 'Loading...' : (profile?.percentage ? `${profile.percentage}%` : (profile ? `${profile?.obtained_marks}/${profile?.total_marks}` : 'Login to set'))}
                </div>
              </div>
            </div>

            <h2 className="text-xl font-bold mb-4 text-gray-900">Preferences</h2>

            {/* City Selection */}
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-900 mb-3">Preferred Districts</div>
              <SearchableDropdown
                options={availableCities}
                value={selectedCities}
                onChange={setSelectedCities}
                placeholder="Search and select districts..."
                disabled={loading}
                multiple={true}
              />
            </div>

            {/* Course Selection */}
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-900 mb-3">Preferred Courses</div>
              <SearchableDropdown
                options={availableCourses}
                value={selectedCourses}
                onChange={setSelectedCourses}
                placeholder="Search and select courses..."
                disabled={loading}
                multiple={true}
              />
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
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      Sorted by cutoff (descending)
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
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">Last Year Cutoff</th>
                          <th className="text-left px-4 py-3 text-gray-700 font-semibold">Last Year Rank</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(isPremium ? options : options.slice(0, 3)).map((option, idx) => (
                          <tr key={idx} className={`border-t border-gray-100 ${!isPremium && idx >= 3 ? 'blur-sm' : ''}`}>
                            <td className="px-4 py-3 text-gray-500 font-semibold">{idx + 1}</td>
                            <td className="px-4 py-3 text-gray-900 font-mono">{option.choice_code}</td>
                            <td className="px-4 py-3 text-gray-900">{option.college_name}</td>
                            <td className="px-4 py-3 text-gray-700">{option.department_name}</td>
                            <td className="px-4 py-3 text-gray-700">{option.city}</td>
                            <td className="px-4 py-3 font-semibold text-blue-700">{option.last_year_cutoff}</td>
                            <td className="px-4 py-3 text-gray-600">{option.last_year_rank}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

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
      {/* Login Prompt Modal with Blur Overlay */}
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

      {/* Premium Prompt Modal with Blur Overlay */}
      {showPremiumModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner animate-pulse">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Premium Access Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Upgrade to Premium to generate and customize your official AI-based college Option Form with our premium algorithm.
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
