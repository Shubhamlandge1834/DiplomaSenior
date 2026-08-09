import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PrioritySelector from './ui/PrioritySelector';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Import the raw data containing cutoffs
import rawData from '../data/final_json.json';
import collegeRanks from '../data/ranks.json';

// Build a map of college codes to ranks (lower rank = higher priority)
const collegeRankMap = new Map();
collegeRanks.forEach(item => {
  if (item.code && item.rank != null) {
    collegeRankMap.set(String(item.code).trim(), Number(item.rank));
  }
});

function getCollegeRank(originalCollege, choiceCode) {
  if (originalCollege) {
    const match = String(originalCollege).match(/^(\d+)/);
    if (match && collegeRankMap.has(match[1])) {
      return collegeRankMap.get(match[1]);
    }
  }

  if (choiceCode) {
    const choiceMatch = String(choiceCode).match(/^(\d+)/);
    if (choiceMatch) {
      const digits = choiceMatch[1];
      for (let len = digits.length; len >= 1; len--) {
        const prefix = digits.substring(0, len);
        if (collegeRankMap.has(prefix)) {
          return collegeRankMap.get(prefix);
        }
      }
    }
  }

  return 999999;
}

function getBranchTier(courseName) {
  if (!courseName) return 99;
  const name = String(courseName).toLowerCase().trim();

  // Sub-branch keywords for AI, ML, DS, Cyber Security, IoT, Software Engg
  const isSubBranchTech = name.includes('data science') ||
    name.includes('artificial intelligence') ||
    name.includes('machine learning') ||
    /\b(ai|ml|ds|iot)\b/.test(name) ||
    name.includes('cyber') ||
    name.includes('block chain') ||
    name.includes('internet of things') ||
    name.includes('software');

  // Check for core Computer Science / Computer Engineering / CSE / IT
  const isCoreCsIt = /\b(computer|cse|cs|information technology|it)\b/.test(name) || name.includes('computer');

  // Tier 1: Core CS & IT (Computer Engineering, Computer Science, CSE, IT, Computer Technology)
  if (!isSubBranchTech && isCoreCsIt && !name.includes('electronic') && !name.includes('mechatronic') && !name.includes('robotic')) {
    return 1;
  }

  // Tier 2: AI, ML, Data Science, Cyber Security, Software Engg, IoT, Data Engg
  if (isSubBranchTech || name.includes('data engineering')) {
    return 2;
  }

  // Tier 3: E&TC (3.1) and Electrical (3.2)
  if (name.includes('telecommunication') || name.includes('e & tc') || name.includes('e&tc') || name.includes('entc') || name.includes('electronics') || name.includes('electronic') || name.includes('5g')) {
    return 3.1;
  }
  if (name.includes('electrical')) {
    return 3.2;
  }

  // Tier 4: Mechanical (4.1) & Mechatronics / Automation / Robotics / Automobile (4.2)
  if (name.includes('mechanical')) {
    return 4.1;
  }
  if (name.includes('mechatronic') || name.includes('automation') || name.includes('robotic') || name.includes('automobile') || name.includes('manufacturing')) {
    return 4.2;
  }

  // Tier 5: Civil & Structural
  if (name.includes('civil') || name.includes('structural')) {
    return 5;
  }

  // Tier 6: Chemical, Instrumentation, Production & other sub-branches
  if (name.includes('chemical') || name.includes('instrumentation') || name.includes('production') || name.includes('metallurgy') || name.includes('textile') || name.includes('petro') || name.includes('paint')) {
    return 6;
  }

  return 7;
}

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
  const [priorityMode, setPriorityMode] = useState("");
  const [selectAllDistrictColleges, setSelectAllDistrictColleges] = useState(false);
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState('all');
  const [options, setOptions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [allData, setAllData] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [departmentSearchQuery, setDepartmentSearchQuery] = useState('');
  const [districtSearchQuery, setDistrictSearchQuery] = useState('');
  const [aiGeneratingStep, setAiGeneratingStep] = useState('');

  const isPremium = !!user && (user.membershipType === 'silver' || user.membershipType === 'gold');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(null); // { message, type }
  const [optionFormStatus, setOptionFormStatus] = useState(null);
  const [showMobileTip, setShowMobileTip] = useState(true);
  const [desktopActiveTab, setDesktopActiveTab] = useState(3);

  const fetchOptionFormStatus = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/option-form/status', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setOptionFormStatus(data);
      }
    } catch (e) {
      console.error('Error fetching option form status:', e);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (user) {
        await fetchProfile();
        await fetchOptionFormStatus();
      } else {
        setLoading(false);
      }
      await loadCollegeData();
    };
    init();
  }, [user]);

  useEffect(() => {
    if (selectedCities.length === 0 || (!selectAllDistrictColleges && selectedCourses.length === 0) || !priorityMode) {
      setHasGenerated(false);
      setOptions([]);
    }
  }, [selectedCities, selectedCourses, priorityMode, selectAllDistrictColleges]);

  const autoGeneratedRef = React.useRef(false);

  // URL Query Parameters pre-fill effect from AI Chat link
  useEffect(() => {
    if (availableCities.length === 0 && availableCourses.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    const paramDistricts = params.get('districts');
    const paramCourses = params.get('courses');
    const paramPriority = params.get('priority');

    if (paramDistricts) {
      const inputDists = paramDistricts.split(',').map(d => d.trim().toLowerCase());
      const exactDists = availableCities.filter(ac =>
        inputDists.some(id => ac.toLowerCase() === id)
      );
      if (exactDists.length > 0) {
        setSelectedCities(exactDists);
      } else {
        const matchedDists = availableCities.filter(ac =>
          inputDists.some(id => ac.toLowerCase().includes(id) || id.includes(ac.toLowerCase()))
        );
        if (matchedDists.length > 0) {
          setSelectedCities(matchedDists);
        }
      }
    }

    if (paramCourses) {
      const inputCourses = paramCourses.split(',').map(c => c.trim().toLowerCase());
      const resolvedCourses = [];

      inputCourses.forEach(ic => {
        if (!ic) return;

        // Tier 1: Exact match
        const exact = availableCourses.find(ac => ac.toLowerCase() === ic);
        if (exact) {
          if (!resolvedCourses.includes(exact)) resolvedCourses.push(exact);
          return;
        }

        // Tier 2: Core branch keyword mapping
        if (ic === 'computer' || ic === 'comp' || ic === 'cs' || ic === 'cse') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'computer engineering' || ac.toLowerCase() === 'computer science and engineering');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'it' || ic === 'infotech' || ic === 'information technology') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'information technology');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'artificial intelligence' || ic === 'ai') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'artificial intelligence' || ac.toLowerCase() === 'artificial intelligence and data science' || ac.toLowerCase() === 'artificial intelligence (ai) and data science');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'civil') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'civil engineering');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'mechanical' || ic === 'mech') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'mechanical engineering');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'electrical' || ic === 'elec') {
          const core = availableCourses.find(ac => ac.toLowerCase() === 'electrical engineering');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }
        if (ic === 'electronics' || ic === 'entc' || ic === 'extc' || ic === 'e&tc') {
          const core = availableCourses.find(ac => ac.toLowerCase().includes('telecommunication') || ac.toLowerCase() === 'electronics engineering');
          if (core && !resolvedCourses.includes(core)) {
            resolvedCourses.push(core);
            return;
          }
        }

        // Tier 3: Substring fallback
        const matches = availableCourses.filter(ac => {
          const acL = ac.toLowerCase();
          return acL.includes(ic) || ic.includes(acL);
        });
        matches.forEach(m => {
          if (!resolvedCourses.includes(m)) resolvedCourses.push(m);
        });
      });

      if (resolvedCourses.length > 0) {
        setSelectedCourses(resolvedCourses);
      }
    }

    if (paramPriority) {
      const p = paramPriority.toLowerCase();
      if (p.includes('district') || p.includes('cutoff') || p === '1') setPriorityMode('district');
      else if (p.includes('department') || p.includes('course') || p.includes('fee') || p === '2') setPriorityMode('course');
      else if (p.includes('ai') || p.includes('suggestion') || p.includes('place') || p.includes('mix') || p === '3') setPriorityMode('mix');
    }
  }, [availableCities, availableCourses]);

  // Auto-generate Option Form list when redirected from AI Chat with URL search params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hasParams = params.get('districts') || params.get('courses') || params.get('priority');
    if (!hasParams) return;

    if (
      !autoGeneratedRef.current &&
      !loading &&
      allData.length > 0 &&
      selectedCities.length > 0 &&
      (selectedCourses.length > 0 || selectAllDistrictColleges) &&
      priorityMode &&
      user &&
      profile
    ) {
      autoGeneratedRef.current = true;
      console.log("[AutoGenerate] Generating Option Form list automatically from AI Chat redirect params...");
      generateOptions();
    }
  }, [selectedCities, selectedCourses, priorityMode, selectAllDistrictColleges, loading, allData, user, profile]);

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

        const collegeRank = getCollegeRank(collegeRaw, entry["choice_code"]);

        return {
          college: cleanCollegeName(collegeRaw),
          originalCollege: collegeRaw,
          course: courseRaw,
          cutoff,
          city: extractCity(collegeRaw),
          category: entry["category"],
          rank,
          collegeRank,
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

    // 3) Require both city (district) and department (course) selections
    if (selectedCities.length === 0 && selectedCourses.length === 0 && !selectAllDistrictColleges) {
      alert('Please select both your preferred district(s) and department(s) before generating your Option Form.');
      setDesktopActiveTab(3);
      setHasGenerated(false);
      setOptions([]);
      return;
    }
    if (selectedCities.length === 0) {
      alert('Please select at least one preferred district (city) before generating your Option Form.');
      setDesktopActiveTab(3);
      setHasGenerated(false);
      setOptions([]);
      return;
    }
    if (!selectAllDistrictColleges && selectedCourses.length === 0) {
      alert('Please select at least one preferred department (course) or check "Select all colleges of selected districts".');
      setDesktopActiveTab(4);
      setHasGenerated(false);
      setOptions([]);
      return;
    }
    if (!priorityMode) {
      alert('Please select a Sort Priority Mode before generating your Option Form.');
      setDesktopActiveTab(5);
      setHasGenerated(false);
      setOptions([]);
      return;
    }

    if (!user) {
      setShowLoginModal(true);
      return;
    }
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }

    // Check & track option form generation limit for Silver members
    try {
      const trackRes = await fetch('/api/option-form/track-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      const trackData = await trackRes.json().catch(() => ({}));
      if (!trackRes.ok) {
        setShowLimitModal({
          type: 'generation',
          message: trackData.error || 'Option form generation limit reached (5/5) for Silver plan. Upgrade to Gold for unlimited option forms!'
        });
        return;
      }
      fetchOptionFormStatus();
    } catch (e) {
      console.error('Option form generation tracking error:', e);
    }

    setIsGenerating(true);
    setAiGeneratingStep("⚡ AI Analyzing cutoffs & district preferences...");
    setCurrentPage(1);
    setSelectedDistrictFilter('all');

    try {
      // 3-second AI generation simulation
      await new Promise(resolve => setTimeout(resolve, 1000));
      setAiGeneratingStep("🤖 Calculating optimal college priority ranks...");

      await new Promise(resolve => setTimeout(resolve, 1000));
      setAiGeneratingStep("✨ Finalizing your personalized Option Form...");

      await new Promise(resolve => setTimeout(resolve, 1000));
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
      console.log('Selected courses:', selectedCourses, 'Select All District Colleges:', selectAllDistrictColleges);

      // Filter data based on user criteria
      const isMale = profile?.gender?.toLowerCase() === 'male';
      const womenCollegeCodes = ['6285', '4304', '6276', '3035', '6938'];

      let filteredData = allData.filter(item => {
        // Filter out women-only colleges for male candidates
        if (isMale) {
          const isWomenOnly = womenCollegeCodes.some(code =>
            String(item.choiceCode).startsWith(code)
          );
          if (isWomenOnly) {
            return false;
          }
        }

        // Filter by marks (show options with cutoffs 15% below user marks and above, unless selectAllDistrictColleges is checked)
        if (!selectAllDistrictColleges) {
          if (item.cutoff < (userMarks - 15)) {
            return false;
          }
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

        // Filter by selected courses (strictly respects user's department selections if any are selected)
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
        college_rank: item.collegeRank,
        category: userCategory // Show user's category on the frontend
      }));

      // Sort according to selected priorityMode and official College Ranks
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
          // College Rank next (ascending: Rank 1 top)
          if (a.college_rank !== b.college_rank) return a.college_rank - b.college_rank;
          // Cutoff percentage next (descending)
          return b.last_year_cutoff - a.last_year_cutoff;
        } else if (priorityMode === 'course') {
          // Course priority first
          if (aCourseRank !== bCourseRank) return aCourseRank - bCourseRank;
          // District priority next
          if (aCityRank !== bCityRank) return aCityRank - bCityRank;
          // College Rank next (ascending: Rank 1 top)
          if (a.college_rank !== b.college_rank) return a.college_rank - b.college_rank;
          // Cutoff percentage next (descending)
          return b.last_year_cutoff - a.last_year_cutoff;
        } else if (priorityMode === 'mix') {
          // DiplomaSenior Suggestion Mode:
          // 1. Official College Rank (ascending: Rank 1 COEP/VJTI top, Rank 2...) across all selected districts
          if (a.college_rank !== b.college_rank) return a.college_rank - b.college_rank;

          // 2. Preferred Course index (if specific courses selected by user)
          if (aCourseRank !== bCourseRank) return aCourseRank - bCourseRank;

          // 3. Branch Tier sequence rule (Tier 1: CS/IT -> Tier 2: AI/DS/Cyber -> Tier 3: E&TC/Electrical -> Tier 4: Mechanical -> Tier 5: Civil -> Tier 6: Other)
          const aBranchTier = getBranchTier(a.department_name);
          const bBranchTier = getBranchTier(b.department_name);
          if (aBranchTier !== bBranchTier) return aBranchTier - bBranchTier;

          // 4. Preferred District index as tie-breaker
          if (aCityRank !== bCityRank) return aCityRank - bCityRank;

          // 5. Cutoff percentage (descending)
          return b.last_year_cutoff - a.last_year_cutoff;
        }

        // Default fallback: sort by College Rank (ascending), then cutoff percentage (descending)
        if (a.college_rank !== b.college_rank) return a.college_rank - b.college_rank;
        return b.last_year_cutoff - a.last_year_cutoff;
      });

      setOptions(transformedData);
      setHasGenerated(true);
      setTimeout(() => {
        const el = document.getElementById('results-section') || document.getElementById('results-section-mobile');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } catch (error) {
      console.error('Error generating options:', error);
      // Fallback to mock options
      generateMockOptions();
    } finally {
      setIsGenerating(false);
      setAiGeneratingStep('');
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

  const downloadPdf = async () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    // Standard users are blocked from downloading PDFs
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }

    // Check & track option form download limit for Silver members
    try {
      const trackRes = await fetch('/api/option-form/track-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      const trackData = await trackRes.json().catch(() => ({}));
      if (!trackRes.ok) {
        setShowLimitModal({
          type: 'download',
          message: trackData.error || 'Option form PDF download limit reached (5/5) for Silver plan. Upgrade to Gold for unlimited downloads!'
        });
        return;
      }
      fetchOptionFormStatus();
    } catch (e) {
      console.error('Option form download tracking error:', e);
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

      // AI Disclaimer Box in PDF
      doc.setFillColor(254, 243, 199);
      doc.rect(10, 66, 190, 7, 'F');
      doc.setDrawColor(251, 191, 36);
      doc.rect(10, 66, 190, 7, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(146, 64, 14);
      doc.text("NOTE: This list is AI-generated for guidance. Please cross-verify choice codes before final CAP submission.", 13, 70.5);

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
        startY: 76,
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
        </div>

        {/* ========================================================================= */}
        {/* MOBILE VIEW (Visible on mobile, hidden on desktop/tablet) */}
        {/* ========================================================================= */}
        <div className="block md:hidden">
          {showMobileTip && (
            <div className="mb-6 bg-gradient-to-r from-blue-50 to-blue-100/60 border border-blue-200 rounded-xl p-4 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="text-lg"></span>
                <p className="text-sm font-bold text-blue-900">
                  Note: Use Desktop or Desktop mode for better selection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileTip(false)}
                className="text-blue-500 hover:text-blue-700 font-bold text-xl px-2 focus:outline-none"
              >
                &times;
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6">
            {/* Mobile Controls */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold mb-4 text-gray-900">Your Profile</h2>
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

              <div className="mb-6">
                <div className="text-sm font-semibold text-gray-900 mb-2">Sort Priority Mode</div>
                <select
                  value={priorityMode}
                  onChange={(e) => setPriorityMode(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white mb-3"
                >
                  <option value="">-- Select Sort Priority Mode --</option>
                  <option value="district">District-wise Priority (District first, then Department)</option>
                  <option value="course">Department-wise Priority (Department first, then District)</option>
                  <option value="mix">DiplomaSenior Suggestion (Recommended Priority)</option>
                </select>

                {/* Checkbox for selecting all colleges of selected districts */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={selectAllDistrictColleges}
                    onChange={(e) => setSelectAllDistrictColleges(e.target.checked)}
                    className="w-4 h-4 mt-0.5 text-blue-600 rounded focus:ring-blue-500 border-gray-300 cursor-pointer shrink-0"
                  />
                  <div>
                    <div className="text-xs font-bold text-gray-900">
                      Select all colleges of selected districts
                    </div>
                    <div className="text-[11px] text-gray-600 mt-0.5 leading-tight">
                      Includes all engineering colleges across your selected district(s) matching your chosen department(s), ordered by ranks & priority.
                    </div>
                  </div>
                </label>

                {selectedCities.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                    {selectedCities.map((city, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                        📍 {city}
                      </span>
                    ))}
                  </div>
                )}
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

            {/* Mobile Results (Visible only when hasGenerated is true) */}
            {hasGenerated && (
              <div id="results-section-mobile" className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 mt-6">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                  <h2 className="text-xl font-bold text-gray-900">Your Option Form</h2>
                  {options.length > 0 && (
                    <button
                      onClick={downloadPdf}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 active:scale-95"
                    >
                      📥 Download Option List
                    </button>
                  )}
                </div>

                {options.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    No options found for your current preferences. Try adjusting your filters.
                  </div>
                ) : (
                  <div className="relative">
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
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
                          {(isPremium ? options.slice((currentPage - 1) * 10, currentPage * 10) : options.slice(0, 3)).map((option, idx) => (
                            <tr key={idx} className="border-t border-gray-100">
                              <td className="px-4 py-3 text-gray-500 font-semibold">{isPremium ? ((currentPage - 1) * 10 + idx + 1) : (idx + 1)}</td>
                              <td className="px-4 py-3 text-gray-900 font-mono">{option.choice_code}</td>
                              <td className="px-4 py-3 text-gray-900">{option.college_name}</td>
                              <td className="px-4 py-3 text-gray-700">{option.department_name}</td>
                              <td className="px-4 py-3 text-gray-700">{option.city}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {isPremium && options.length > 10 && (
                      <div className="flex items-center justify-between mt-4 px-1 py-3 border-t border-gray-150 flex-wrap gap-2">
                        <div className="text-xs text-gray-500">
                          Showing <strong>{(currentPage - 1) * 10 + 1}</strong> to{' '}
                          <strong>{Math.min(currentPage * 10, options.length)}</strong> of{' '}
                          <strong>{options.length}</strong> results
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white text-gray-700 border-gray-300"
                          >
                            Previous
                          </button>
                          <span className="text-xs text-gray-600 font-medium">Page {currentPage} of {Math.ceil(options.length / 10)}</span>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(options.length / 10)))}
                            disabled={currentPage === Math.ceil(options.length / 10)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white text-gray-700 border-gray-300"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}

                    {!isPremium && options.length > 3 && (
                      <div className="mt-6 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
                        <div className="font-semibold mb-2">🔒 Unlock Full Results</div>
                        <button onClick={() => navigate('/subscription')} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-all shadow-md">
                          Get Premium Access
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* DESKTOP VIEW (Visible on desktop/tablet, hidden on mobile) */}
        {/* ========================================================================= */}
        <div className="hidden md:block">
          {/* Top Row with 5 numbered boxes */}
          <div className="grid grid-cols-5 gap-4 mb-8">
            {/* Step 1: Category (Frozen) */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">1. Category</div>
              <div className="text-sm font-semibold text-gray-500 truncate">
                {loading ? 'Loading...' : (profile?.category || 'Not logged in')}
              </div>
              <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-xs font-extrabold mx-auto mt-2">
                1
              </div>
            </div>

            {/* Step 2: Marks (Frozen) */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">2. Marks</div>
              <div className="text-sm font-semibold text-gray-500 truncate">
                {loading ? 'Loading...' : (profile?.percentage ? `${profile.percentage}%` : (profile ? `${profile?.obtained_marks}/${profile?.total_marks}` : 'Not logged in'))}
              </div>
              <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-xs font-extrabold mx-auto mt-2">
                2
              </div>
            </div>

            {/* Step 3: Preferred Districts */}
            <button
              onClick={() => setDesktopActiveTab(3)}
              className={`border rounded-xl p-4 text-center transition-all ${desktopActiveTab === 3
                ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-100'
                : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
            >
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">3. Districts</div>
              <div className="text-sm font-semibold text-blue-600">
                {selectedCities.length > 0 ? `${selectedCities.length} Selected` : 'Select Districts'}
              </div>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold mx-auto mt-2 transition-all ${desktopActiveTab === 3
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border-2 border-blue-600 text-blue-600'
                }`}>
                3
              </div>
            </button>

            {/* Step 4: Preferred Departments */}
            <button
              onClick={() => setDesktopActiveTab(4)}
              className={`border rounded-xl p-4 text-center transition-all ${desktopActiveTab === 4
                ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-100'
                : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
            >
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">4. Departments</div>
              <div className="text-sm font-semibold text-blue-600">
                {selectedCourses.length > 0 ? `${selectedCourses.length} Selected` : 'Select Courses'}
              </div>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold mx-auto mt-2 transition-all ${desktopActiveTab === 4
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border-2 border-blue-600 text-blue-600'
                }`}>
                4
              </div>
            </button>

            {/* Step 5: Priority Mode */}
            <button
              onClick={() => setDesktopActiveTab(5)}
              className={`border rounded-xl p-4 text-center transition-all ${desktopActiveTab === 5
                ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-100'
                : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
            >
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">5. Sort Priority</div>
              <div className="text-sm font-semibold text-blue-600 truncate">
                {priorityMode === 'district' ? 'District-wise' : priorityMode === 'course' ? 'Department-wise' : priorityMode === 'mix' ? 'DiplomaSenior Suggestion' : 'Select Priority'}
              </div>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold mx-auto mt-2 transition-all ${desktopActiveTab === 5
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border-2 border-blue-600 text-blue-600'
                }`}>
                5
              </div>
            </button>
          </div>

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Control Panel */}
            <div className={desktopActiveTab === 5 ? "lg:col-span-2 bg-white rounded-2xl shadow-lg border border-gray-200 p-6" : "lg:col-span-3 bg-white rounded-2xl shadow-lg border border-gray-200 p-6"}>
              {desktopActiveTab === 3 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Select Districts</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Click on districts to select them and set priority ranks.</p>
                    </div>
                    {selectedCities.length > 0 && (
                      <button
                        onClick={() => setSelectedCities([])}
                        className="px-3 py-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-all"
                      >
                        Clear Selections
                      </button>
                    )}
                  </div>

                  {/* Search Input for Districts */}
                  <div className="relative mb-4">
                    <input
                      type="text"
                      value={districtSearchQuery}
                      onChange={(e) => setDistrictSearchQuery(e.target.value)}
                      placeholder="Search districts..."
                      className="w-full px-4 py-2.5 pl-10 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-gray-900 placeholder-gray-400 font-medium"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">🔍</span>
                    {districtSearchQuery && (
                      <button
                        onClick={() => setDistrictSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs bg-gray-200 hover:bg-gray-300 w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[30rem] overflow-y-auto pr-1">
                    {availableCities.filter(city => city.toLowerCase().includes(districtSearchQuery.toLowerCase().trim())).length === 0 ? (
                      <div className="col-span-full py-8 text-center text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        No districts matching "{districtSearchQuery}"
                      </div>
                    ) : (
                      availableCities.filter(city => city.toLowerCase().includes(districtSearchQuery.toLowerCase().trim())).map((city, idx) => {
                        const rankIndex = selectedCities.indexOf(city);
                        const isSelected = rankIndex !== -1;
                        return (
                          <button
                            key={idx}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedCities(selectedCities.filter(c => c !== city));
                              } else {
                                setSelectedCities([...selectedCities, city]);
                              }
                            }}
                            className={`flex items-center px-4 py-3 rounded-xl border text-sm font-semibold transition-all active:scale-95 text-left ${isSelected
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                              }`}
                          >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-extrabold mr-2.5 shrink-0 transition-all ${isSelected ? 'bg-white text-blue-600 shadow-sm' : 'bg-gray-200 text-gray-500'
                              }`}>
                              {isSelected ? rankIndex + 1 : '+'}
                            </span>
                            <span className="leading-tight text-left break-words">{city}</span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => setDesktopActiveTab(4)}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 active:scale-95"
                    >
                      Next: Select Departments &rarr;
                    </button>
                  </div>
                </div>
              )}

              {desktopActiveTab === 4 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Select Departments</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Click on departments to select them and set priority ranks.</p>
                    </div>
                    {selectedCourses.length > 0 && (
                      <button
                        onClick={() => setSelectedCourses([])}
                        className="px-3 py-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-all"
                      >
                        Clear Selections
                      </button>
                    )}
                  </div>

                  {/* Search Input for Departments */}
                  <div className="relative mb-4">
                    <input
                      type="text"
                      value={departmentSearchQuery}
                      onChange={(e) => setDepartmentSearchQuery(e.target.value)}
                      placeholder="Search departments..."
                      className="w-full px-4 py-2.5 pl-10 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-gray-900 placeholder-gray-400 font-medium"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">🔍</span>
                    {departmentSearchQuery && (
                      <button
                        onClick={() => setDepartmentSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs bg-gray-200 hover:bg-gray-300 w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[30rem] overflow-y-auto pr-1">
                    {availableCourses.filter(course => course.toLowerCase().includes(departmentSearchQuery.toLowerCase().trim())).length === 0 ? (
                      <div className="col-span-full py-8 text-center text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        No departments matching "{departmentSearchQuery}"
                      </div>
                    ) : (
                      availableCourses.filter(course => course.toLowerCase().includes(departmentSearchQuery.toLowerCase().trim())).map((course, idx) => {
                        const rankIndex = selectedCourses.indexOf(course);
                        const isSelected = rankIndex !== -1;
                        return (
                          <button
                            key={idx}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedCourses(selectedCourses.filter(c => c !== course));
                              } else {
                                setSelectedCourses([...selectedCourses, course]);
                              }
                            }}
                            className={`flex items-center px-4 py-3 rounded-xl border text-sm font-semibold transition-all active:scale-95 text-left ${isSelected
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                              }`}
                          >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-extrabold mr-2.5 shrink-0 transition-all ${isSelected ? 'bg-white text-blue-600 shadow-sm' : 'bg-gray-200 text-gray-500'
                              }`}>
                              {isSelected ? rankIndex + 1 : '+'}
                            </span>
                            <span className="leading-tight text-left break-words" title={course}>{course}</span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => setDesktopActiveTab(5)}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 active:scale-95"
                    >
                      Next: Choose Sort Priority &rarr;
                    </button>
                  </div>
                </div>
              )}

              {desktopActiveTab === 5 && (
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Choose Sort Priority</h2>
                  <p className="text-xs text-gray-500 mb-6">Select how you want to prioritize and sort your recommended colleges list.</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Mode 1 */}
                    <button
                      onClick={() => setPriorityMode('district')}
                      className={`flex flex-col items-center p-5 rounded-2xl border text-center transition-all active:scale-95 ${priorityMode === 'district'
                        ? 'border-blue-500 bg-blue-50/40 ring-4 ring-blue-50 shadow-sm'
                        : 'border-gray-200 hover:bg-gray-50 bg-white'
                        }`}
                    >
                      <span className="text-3xl mb-3">📍</span>
                      <span className="font-bold text-gray-900 text-sm">District Priority</span>
                      <span className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Prioritize your preferred districts first, then your preferred departments.
                      </span>
                    </button>

                    {/* Mode 2 */}
                    <button
                      onClick={() => setPriorityMode('course')}
                      className={`flex flex-col items-center p-5 rounded-2xl border text-center transition-all active:scale-95 ${priorityMode === 'course'
                        ? 'border-blue-500 bg-blue-50/40 ring-4 ring-blue-50 shadow-sm'
                        : 'border-gray-200 hover:bg-gray-50 bg-white'
                        }`}
                    >
                      <span className="text-3xl mb-3">💻</span>
                      <span className="font-bold text-gray-900 text-sm">Department Priority</span>
                      <span className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Prioritize your preferred departments first, then your preferred districts.
                      </span>
                    </button>

                    {/* Mode 3 */}
                    <button
                      onClick={() => setPriorityMode('mix')}
                      className={`flex flex-col items-center p-5 rounded-2xl border text-center transition-all active:scale-95 ${priorityMode === 'mix'
                        ? 'border-blue-500 bg-blue-50/40 ring-4 ring-blue-50 shadow-sm'
                        : 'border-gray-200 hover:bg-gray-50 bg-white'
                        }`}
                    >
                      <span className="text-3xl mb-3">💡</span>
                      <span className="font-bold text-gray-900 text-sm">DiplomaSenior Suggestion</span>
                      <span className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Smart AI Sequence: Groups top colleges by core CS/IT, AI/DS, E&TC, Mechanical & Civil branch tiers.
                      </span>
                    </button>
                  </div>

                  {/* Selection Checkbox for all colleges of selected districts & District Tabs */}
                  <div className="mt-6 pt-5 border-t border-gray-150">
                    <label className="flex items-start gap-3 p-4 rounded-2xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 cursor-pointer transition-all shadow-xs">
                      <input
                        type="checkbox"
                        checked={selectAllDistrictColleges}
                        onChange={(e) => setSelectAllDistrictColleges(e.target.checked)}
                        className="w-5 h-5 mt-0.5 text-blue-600 rounded focus:ring-blue-500 border-gray-300 cursor-pointer shrink-0"
                      />
                      <div>
                        <div className="text-sm font-bold text-gray-900 flex items-center gap-2">
                          Select all colleges of selected districts
                          <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide bg-blue-600 text-white rounded-full">New</span>
                        </div>
                        <div className="text-xs text-gray-600 mt-1 leading-relaxed">
                          When checked, displays <strong>all engineering colleges</strong> within your selected district(s) matching your chosen department(s), automatically ordered by official ranks and your selected sort priority mode.
                        </div>
                      </div>
                    </label>

                    {/* Little Tabs for Selected Districts */}
                    {selectedCities.length > 0 && (
                      <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-xl">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Selected District Tabs ({selectedCities.length}):</div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {selectedCities.map((city, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-blue-700 border border-blue-200 shadow-xs"
                            >
                              <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-extrabold">{idx + 1}</span>
                              📍 {city}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar Summary (Column 3) - ONLY visible in Tab 5 */}
            {desktopActiveTab === 5 && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-2 mb-4">Selection Summary</h2>

                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-semibold text-gray-400 uppercase">Profile Details</div>
                      <div className="flex gap-2 mt-1">
                        <span className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs text-gray-700 font-medium">
                          Category: {loading ? '...' : (profile?.category || 'Not set')}
                        </span>
                        <span className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs text-gray-700 font-medium">
                          Marks: {loading ? '...' : (profile?.percentage ? `${profile.percentage}%` : 'Not set')}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-gray-400 uppercase">Districts ({selectedCities.length})</div>
                      {selectedCities.length === 0 ? (
                        <div className="text-xs text-amber-600 font-semibold italic mt-1 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                          ⚠️ Please select at least 1 district
                        </div>
                      ) : (
                        <div className="space-y-1.5 mt-1.5 max-h-36 overflow-y-auto pr-1">
                          {selectedCities.map((city, idx) => (
                            <div key={idx} className="flex items-center justify-between px-2.5 py-1.5 bg-blue-50 text-blue-800 border border-blue-150 rounded-lg text-xs font-medium">
                              <span className="truncate mr-2">{idx + 1}. {city}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (idx === 0) return;
                                    const newCities = [...selectedCities];
                                    const temp = newCities[idx];
                                    newCities[idx] = newCities[idx - 1];
                                    newCities[idx - 1] = temp;
                                    setSelectedCities(newCities);
                                  }}
                                  disabled={idx === 0}
                                  className="p-0.5 hover:bg-blue-150 rounded text-[10px] text-blue-600 disabled:opacity-30"
                                  title="Move Up"
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (idx === selectedCities.length - 1) return;
                                    const newCities = [...selectedCities];
                                    const temp = newCities[idx];
                                    newCities[idx] = newCities[idx + 1];
                                    newCities[idx + 1] = temp;
                                    setSelectedCities(newCities);
                                  }}
                                  disabled={idx === selectedCities.length - 1}
                                  className="p-0.5 hover:bg-blue-150 rounded text-[10px] text-blue-600 disabled:opacity-30"
                                  title="Move Down"
                                >
                                  ▼
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCities(selectedCities.filter(c => c !== city))}
                                  className="p-0.5 hover:bg-red-100 text-red-500 hover:text-red-700 rounded text-[10px]"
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

                    <div>
                      <div className="text-xs font-semibold text-gray-400 uppercase">Departments ({selectedCourses.length})</div>
                      {selectedCourses.length === 0 ? (
                        <div className="text-xs text-amber-600 font-semibold italic mt-1 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                          ⚠️ Please select at least 1 department
                        </div>
                      ) : (
                        <div className="space-y-1.5 mt-1.5 max-h-36 overflow-y-auto pr-1">
                          {selectedCourses.map((course, idx) => (
                            <div key={idx} className="flex items-center justify-between px-2.5 py-1.5 bg-indigo-50 text-indigo-800 border border-indigo-150 rounded-lg text-xs font-medium">
                              <span className="truncate mr-2" title={course}>{idx + 1}. {course}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (idx === 0) return;
                                    const newCourses = [...selectedCourses];
                                    const temp = newCourses[idx];
                                    newCourses[idx] = newCourses[idx - 1];
                                    newCourses[idx - 1] = temp;
                                    setSelectedCourses(newCourses);
                                  }}
                                  disabled={idx === 0}
                                  className="p-0.5 hover:bg-indigo-150 rounded text-[10px] text-indigo-600 disabled:opacity-30"
                                  title="Move Up"
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (idx === selectedCourses.length - 1) return;
                                    const newCourses = [...selectedCourses];
                                    const temp = newCourses[idx];
                                    newCourses[idx] = newCourses[idx + 1];
                                    newCourses[idx + 1] = temp;
                                    setSelectedCourses(newCourses);
                                  }}
                                  disabled={idx === selectedCourses.length - 1}
                                  className="p-0.5 hover:bg-indigo-150 rounded text-[10px] text-indigo-600 disabled:opacity-30"
                                  title="Move Down"
                                >
                                  ▼
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCourses(selectedCourses.filter(c => c !== course))}
                                  className="p-0.5 hover:bg-red-100 text-red-500 hover:text-red-700 rounded text-[10px]"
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

                    <div>
                      <div className="text-xs font-semibold text-gray-400 uppercase">Priority Sort</div>
                      {!priorityMode ? (
                        <div className="text-xs text-amber-600 font-semibold italic mt-1 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                          ⚠️ Please select a priority mode
                        </div>
                      ) : (
                        <div className="text-xs text-gray-800 font-medium mt-1">
                          {priorityMode === 'district' ? 'District-wise' : priorityMode === 'course' ? 'Department-wise' : 'DiplomaSenior Suggestion'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={generateOptions}
                  disabled={isGenerating}
                  className={`w-full mt-6 px-4 py-3.5 rounded-xl text-white font-bold transition-all shadow-md hover:shadow-lg ${isGenerating
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 active:scale-95 cursor-pointer'
                    }`}
                >
                  {isGenerating ? (aiGeneratingStep || 'Generating Option Form...') : 'Generate Option Form'}
                </button>

                {isGenerating && (
                  <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200/90 rounded-2xl text-center shadow-xs transition-all">
                    <div className="flex items-center justify-center gap-2.5 mb-1.5">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0"></div>
                      <span className="text-xs font-extrabold text-blue-900 tracking-wide uppercase">
                        🤖 AI Option Form Generator
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-blue-800">
                      {aiGeneratingStep || "Analyzing cutoff trends & ranking optimal colleges..."}
                    </p>
                  </div>
                )}

                {user && user.membershipType === 'silver' && optionFormStatus && (
                  <div className="mt-3 p-2.5 bg-blue-50/80 border border-blue-200 rounded-xl text-center text-xs font-semibold text-blue-800 flex items-center justify-center gap-1.5">
                    <span>✨ Silver Plan Usage:</span>
                    <span className="font-extrabold text-blue-900">{optionFormStatus.generationsLeft}/5 Generations Left</span>
                    <span>•</span>
                    <span className="font-extrabold text-blue-900">{optionFormStatus.downloadsLeft}/5 Downloads Left</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Results Table (Visible only when hasGenerated is true) */}
          {hasGenerated && (
            <div id="results-section" className="mt-8 bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h2 className="text-xl font-bold text-gray-900">Your Option Form</h2>
                <div className="flex items-center gap-2">
                  {options.length > 0 && (
                    <button
                      onClick={downloadPdf}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      📥 Download Option List
                    </button>
                  )}
                  <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                    Sorted by: {
                      priorityMode === 'district' ? 'District Priority' :
                        priorityMode === 'course' ? 'Department Priority' :
                          'DiplomaSenior Suggestion'
                    }
                  </span>
                </div>
              </div>

              {/* AI Disclaimer Tip Banner */}
              <div className="mb-4 px-3.5 py-2.5 bg-amber-50/90 border border-amber-200/90 rounded-xl text-amber-900 text-xs font-medium flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="text-base shrink-0"></span>
                  <span><strong>AI Note:</strong> This list is AI-generated for reference. Please cross-verify choice codes before final CAP submission.</span>
                </div>
              </div>

              {options.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-500">
                  No options found for your current preferences. Try adjusting your selections.
                </div>
              ) : (
                <div className="relative">
                  {/* Interactive District Filter Tabs */}
                  {selectedCities.length > 0 && (
                    <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1.5 pt-1">
                      <span className="text-xs font-bold text-gray-500 uppercase shrink-0">Filter District:</span>
                      <button
                        onClick={() => { setSelectedDistrictFilter('all'); setCurrentPage(1); }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${selectedDistrictFilter === 'all'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                          }`}
                      >
                        All Selected Districts ({options.length})
                      </button>
                      {selectedCities.map((city, idx) => {
                        const isAurangabadGroup = (name) => name.includes("aurangabad") || name.includes("sambhajinagar");
                        const isOsmanabadGroup = (name) => name.includes("osmanabad") || name.includes("dharashiv");

                        const count = options.filter(o => {
                          const cCity = (o.city || "").toLowerCase();
                          const sCity = city.toLowerCase();
                          if (isAurangabadGroup(sCity)) return isAurangabadGroup(cCity);
                          if (isOsmanabadGroup(sCity)) return isOsmanabadGroup(cCity);
                          return cCity.includes(sCity) || sCity.includes(cCity);
                        }).length;

                        return (
                          <button
                            key={idx}
                            onClick={() => { setSelectedDistrictFilter(city); setCurrentPage(1); }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${selectedDistrictFilter === city
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                              }`}
                          >
                            📍 {city} <span className="opacity-80">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-xl border border-gray-100">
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
                          const displayedOptions = options.filter(option => {
                            if (selectedDistrictFilter === 'all') return true;
                            const sCity = selectedDistrictFilter.toLowerCase();
                            const cCity = (option.city || "").toLowerCase();
                            const isAurangabadGroup = (name) => name.includes("aurangabad") || name.includes("sambhajinagar");
                            const isOsmanabadGroup = (name) => name.includes("osmanabad") || name.includes("dharashiv");
                            if (isAurangabadGroup(sCity)) return isAurangabadGroup(cCity);
                            if (isOsmanabadGroup(sCity)) return isOsmanabadGroup(cCity);
                            return cCity.includes(sCity) || sCity.includes(cCity);
                          });

                          const pageSlice = isPremium
                            ? displayedOptions.slice((currentPage - 1) * 10, currentPage * 10)
                            : displayedOptions.slice(0, 3);

                          return pageSlice.map((option, idx) => (
                            <tr key={idx} className="border-t border-gray-100 hover:bg-blue-50/20">
                              <td className="px-4 py-3 text-gray-500 font-semibold">{isPremium ? ((currentPage - 1) * 10 + idx + 1) : (idx + 1)}</td>
                              <td className="px-4 py-3 text-gray-900 font-mono font-semibold">{option.choice_code}</td>
                              <td className="px-4 py-3 text-gray-900 font-medium">{option.college_name}</td>
                              <td className="px-4 py-3 text-gray-700">{option.department_name}</td>
                              <td className="px-4 py-3 text-gray-700">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                                  📍 {option.city}
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>

                  {(() => {
                    const filteredLength = options.filter(option => {
                      if (selectedDistrictFilter === 'all') return true;
                      const sCity = selectedDistrictFilter.toLowerCase();
                      const cCity = (option.city || "").toLowerCase();
                      const isAurangabadGroup = (name) => name.includes("aurangabad") || name.includes("sambhajinagar");
                      const isOsmanabadGroup = (name) => name.includes("osmanabad") || name.includes("dharashiv");
                      if (isAurangabadGroup(sCity)) return isAurangabadGroup(cCity);
                      if (isOsmanabadGroup(sCity)) return isOsmanabadGroup(cCity);
                      return cCity.includes(sCity) || sCity.includes(cCity);
                    }).length;

                    const totalPages = Math.max(1, Math.ceil(filteredLength / 10));

                    if (!isPremium || filteredLength <= 10) return null;

                    return (
                      <div className="flex items-center justify-between mt-4 px-1 py-3 border-t border-gray-150">
                        <div className="text-xs text-gray-500">
                          Showing <strong>{(currentPage - 1) * 10 + 1}</strong> to{' '}
                          <strong>{Math.min(currentPage * 10, filteredLength)}</strong> of{' '}
                          <strong>{filteredLength}</strong> results
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white text-gray-700 border-gray-300 disabled:opacity-40"
                          >
                            Previous
                          </button>
                          <span className="text-xs text-gray-600 font-medium">Page {currentPage} of {totalPages}</span>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white text-gray-700 border-gray-300 disabled:opacity-40"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {!isPremium && options.length > 3 && (
                    <div className="mt-6 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
                      <div className="font-semibold mb-2">🔒 Unlock Full Results</div>
                      <button onClick={() => navigate('/subscription')} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-all shadow-md">
                        Get Premium Access
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Login Prompt Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-6">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl">🔒</div>
            <h2 className="text-2xl font-bold text-gray-900">Login Required</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Please log in to customize and generate your official AI-based college Option Form.
            </p>
            <button onClick={() => navigate('/login')} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold">Login to Continue</button>
            <button onClick={() => setShowLoginModal(false)} className="w-full py-3 bg-gray-50 text-gray-600 rounded-xl font-semibold">Cancel</button>
          </div>
        </div>
      )}

      {/* Premium Prompt Modal */}
      {showPremiumModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-6">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-3xl">🔒</div>
            <h2 className="text-2xl font-bold text-gray-900">Premium Access Required</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Upgrade to Premium to download your personalized AI-based college Option Form PDF report.
            </p>
            <button onClick={() => navigate('/subscription')} className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold">Upgrade to Premium</button>
            <button onClick={() => setShowPremiumModal(false)} className="w-full py-3 bg-gray-50 text-gray-600 rounded-xl font-semibold">Cancel</button>
          </div>
        </div>
      )}

      {/* Silver Plan Limit Reached Modal */}
      {showLimitModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl border border-gray-100">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-3xl">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900">Limit Reached</h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              {showLimitModal.message}
            </p>
            <div className="space-y-3 pt-2">
              <button
                onClick={() => {
                  setShowLimitModal(null);
                  navigate('/subscription');
                }}
                className="w-full py-3.5 bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02]"
              >
                👑 Upgrade to Gold Plan (Unlimited)
              </button>
              <button
                onClick={() => setShowLimitModal(null)}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
