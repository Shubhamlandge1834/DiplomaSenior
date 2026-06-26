import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import seatMatrixData from '../data/seat_matrix.json';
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

function toTitleCase(str) {
  if (!str) return "";
  return str.replace(
    /\w\S*/g,
    text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
  );
}

function cleanCollegeName(collegeName) {
  if (!collegeName) return "";
  const cleaned = collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
  return toTitleCase(cleaned);
}

export default function SeatMatrix() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [seatMatrixPage, setSeatMatrixPage] = useState(1);
  const perPage = 5; // DTE styled cards are large, showing 5 per page is perfect for readability

  const [selectedColleges, setSelectedColleges] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showFullResults, setShowFullResults] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      try {
        const res = await fetch('/api/profile', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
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
      const code = item.instituteCode;
      const name = cleanCollegeName(item.instituteName);
      if (code) {
        collegesMap.set(code, name);
      } else {
        collegesMap.set(item.instituteName, name);
      }
      if (item.courseName) {
        courses.add(item.courseName);
      }
      if (item.seatMatrix) {
        Object.keys(item.seatMatrix).forEach(cat => {
          categories.add(cat);
        });
      }
    });

    const colleges = Array.from(collegesMap.entries())
      .map(([code, name]) => `${code} - ${name}`)
      .sort();

    return {
      colleges,
      courses: Array.from(courses).sort(),
      cities: MAHARASHTRA_CITIES,
      categories: Array.from(categories).sort()
    };
  }, [cleanSeatMatrixData]);

  const filteredSeatMatrix = useMemo(() => {
    return cleanSeatMatrixData.filter(item => {
      if (selectedColleges.length > 0) {
        const itemCode = item.instituteCode;
        const isSelected = selectedColleges.some(selected => {
          const selectedCode = selected.split(' - ')[0];
          return itemCode === selectedCode;
        });
        if (!isSelected) return false;
      }
      if (selectedCourses.length > 0 && !selectedCourses.includes(item.courseName)) {
        return false;
      }
      if (selectedCities.length > 0) {
        const isMatched = selectedCities.some(city => {
          const sCity = city.toLowerCase();
          const isAurangabadGroup = (name) => {
            return name.includes("aurangabad") || name.includes("sambhajinagar");
          };
          const isOsmanabadGroup = (name) => {
            return name.includes("osmanabad") || name.includes("dharashiv");
          };

          const collegeNameLower = (item.instituteName || "").toLowerCase();

          if (isAurangabadGroup(sCity)) {
            return isAurangabadGroup(collegeNameLower);
          }
          if (isOsmanabadGroup(sCity)) {
            return isOsmanabadGroup(collegeNameLower);
          }

          const cleanCity = city.replace(/\(.*\)/, '').trim().toLowerCase();
          const baseCity = cleanCity.replace("city", "").replace("suburban", "").trim();
          return collegeNameLower.includes(baseCity);
        });
        if (!isMatched) return false;
      }
      if (selectedCategories.length > 0) {
        const hasCategory = selectedCategories.some(cat => {
          if (!item.seatMatrix || !item.seatMatrix[cat]) return false;
          const catData = item.seatMatrix[cat];
          return (catData.G > 0 || catData.L > 0);
        });
        if (!hasCategory) return false;
      }
      return true;
    });
  }, [cleanSeatMatrixData, selectedColleges, selectedCourses, selectedCities, selectedCategories]);

  const displaySeatMatrix = useMemo(() => {
    if (!user) {
      return filteredSeatMatrix.slice(0, 3);
    }
    return filteredSeatMatrix;
  }, [filteredSeatMatrix, user]);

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

  return (
    <div className="pt-20 min-h-screen px-4 pb-20 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Seat Matrix</h1>
          <p className="text-gray-600">Explore participating colleges and check seat availability</p>
          <p className="text-[10px] text-gray-400 mt-2 max-w-xl mx-auto leading-relaxed">
            Data Disclaimer: All seat matrix numbers are sourced from the official MahaCET DSE portal (dse2025.mahacet.org) and are provided for guidance purposes only.
          </p>
        </div>

        {/* Filters Panel */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-4 relative">
          {!user && (
            <div
              className="absolute inset-0 z-20 cursor-pointer rounded-2xl"
              onClick={() => setShowLoginModal(true)}
            />
          )}
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Seat Matrix Filters</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">College Name</label>
              <SearchableDropdown
                options={filterOptions.colleges}
                selected={selectedColleges}
                onChange={setSelectedColleges}
                placeholder="Select colleges..."
                multiple={true}
              />
              <p className="text-xs text-gray-500 mt-1">Search by Code or Name</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Course Name</label>
              <SearchableDropdown
                options={filterOptions.courses}
                selected={selectedCourses}
                onChange={setSelectedCourses}
                placeholder="Select courses..."
                multiple={true}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
              <SearchableDropdown
                options={filterOptions.cities}
                selected={selectedCities}
                onChange={setSelectedCities}
                placeholder="Select cities..."
                multiple={true}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <SearchableDropdown
                options={filterOptions.categories}
                selected={selectedCategories}
                onChange={setSelectedCategories}
                placeholder="Select categories..."
                multiple={true}
              />
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center pt-2">
            <button
              onClick={() => {
                setSelectedColleges([]);
                setSelectedCourses([]);
                setSelectedCities([]);
                setSelectedCategories([]);
              }}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Clear All Filters
            </button>
            <span className="text-sm text-gray-600 font-medium">
              {filteredSeatMatrix.length} results found
            </span>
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
            currentSeatMatrix.map((item, index) => {
              const isLocked = !user;
              const isBlurred = isLocked && index >= 3;
              const collegeName = cleanCollegeName(item.instituteName);

              return (
                <div 
                  key={item.choiceCode} 
                  className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-300 text-gray-800 transition-all ${
                    isBlurred ? 'blur-sm select-none pointer-events-none' : ''
                  }`}
                >
                  
                  {/* Top Header Grid */}
                  <div className="w-full text-xs font-mono border-b border-gray-300">
                    {/* Row 1 */}
                    <div className="flex border-b border-gray-300">
                      <div className="w-24 bg-gray-100 p-2.5 font-bold border-r border-gray-300 text-center">Sr No : {item.srNo}</div>
                      <div className="flex-1 p-2.5 font-bold text-gray-900">
                        Institute Code & Name : <span className="bg-amber-100 px-1 py-0.5 rounded border border-amber-300 text-amber-950 font-bold">{item.instituteCode}</span> - {collegeName}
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

          {/* Locked Overlay for Premium Access */}
          {!user && filteredSeatMatrix.length > 3 && (
            <div className="p-6 rounded-2xl border border-blue-100 bg-blue-50 text-blue-900 text-center space-y-3 max-w-xl mx-auto shadow-md">
              <div className="font-semibold text-lg">🔒 Login Required for Full Results</div>
              <div className="text-sm">
                Showing first 3 official seat matrix sheets. Login to unlock all <strong className="text-blue-700">{filteredSeatMatrix.length}</strong> allocation sheets.
              </div>
              <button
                onClick={handleShowFullResults}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-all shadow-md hover:shadow-lg"
              >
                Login to Continue
              </button>
            </div>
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

      {/* Login Prompt Modal with Blur Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Login Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please log in to unlock college search, custom course filters, city selections, and category seat matrix.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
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
    </div>
  );
}
