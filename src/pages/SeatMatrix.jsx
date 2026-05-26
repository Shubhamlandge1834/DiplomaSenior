import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import seatMatrixData from '../data/seat_matrix.json';
import SearchableDropdown from '../components/ui/SearchableDropdown';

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
  const cleaned = collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
  return toTitleCase(cleaned);
}

export default function SeatMatrix() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [seatMatrixPage, setSeatMatrixPage] = useState(1);
  const perPage = 10;

  const [selectedColleges, setSelectedColleges] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showFullResults, setShowFullResults] = useState(false);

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

  const filterOptions = useMemo(() => {
    const collegesMap = new Map();
    const courses = new Set();
    const cities = new Set();
    const categories = new Set();

    seatMatrixData.forEach(item => {
      const code = extractCollegeCode(item.college_name);
      const name = cleanCollegeName(item.college_name);
      if (code) {
        collegesMap.set(code, name);
      } else {
        collegesMap.set(item.college_name, name);
      }
      courses.add(item.course_name);
      const cityMatch = item.college_name.match(/,\s*([^,]+)$/);
      if (cityMatch) {
        cities.add(cityMatch[1].trim());
      }
      Object.keys(item.categories).forEach(cat => {
        if (cat !== 'PWD' && cat !== 'DEF') {
          categories.add(cat);
        }
      });
    });

    const colleges = Array.from(collegesMap.entries())
      .map(([code, name]) => `${code} - ${name}`)
      .sort();

    return {
      colleges,
      courses: Array.from(courses).sort(),
      cities: Array.from(cities).sort(),
      categories: Array.from(categories).sort()
    };
  }, []);

  const filteredSeatMatrix = useMemo(() => {
    return seatMatrixData.filter(item => {
      if (selectedColleges.length > 0) {
        const itemCode = extractCollegeCode(item.college_name);
        const isSelected = selectedColleges.some(selected => {
          const selectedCode = selected.split(' - ')[0];
          return itemCode === selectedCode;
        });
        if (!isSelected) return false;
      }
      if (selectedCourses.length > 0 && !selectedCourses.includes(item.course_name)) {
        return false;
      }
      if (selectedCities.length > 0) {
        const cityMatch = item.college_name.match(/,\s*([^,]+)$/);
        const city = cityMatch ? cityMatch[1].trim() : '';
        if (!selectedCities.includes(city)) {
          return false;
        }
      }
      if (selectedCategories.length > 0) {
        const hasCategory = selectedCategories.some(cat =>
          item.categories[cat] &&
          (typeof item.categories[cat] === 'object' ?
            (item.categories[cat].G > 0 || item.categories[cat].L > 0) :
            item.categories[cat] > 0)
        );
        if (!hasCategory) {
          return false;
        }
      }
      return true;
    });
  }, [selectedColleges, selectedCourses, selectedCities, selectedCategories]);

  const displaySeatMatrix = useMemo(() => {
    if (!user || !showFullResults) {
      return filteredSeatMatrix.slice(0, 3);
    }
    return filteredSeatMatrix;
  }, [filteredSeatMatrix, user, showFullResults]);

  const totalSeatMatrixPages = Math.ceil(displaySeatMatrix.length / perPage);
  const currentSeatMatrix = displaySeatMatrix.slice(
    (seatMatrixPage - 1) * perPage,
    seatMatrixPage * perPage
  );

  useEffect(() => { setSeatMatrixPage(1); }, [displaySeatMatrix]);

  const userGender = profile?.gender || 'male';
  const isFemale = userGender.toLowerCase() === 'female';

  const getSeatsForGender = (categoryData) => {
    if (typeof categoryData === 'object' && categoryData.G !== undefined) {
      return isFemale ? (categoryData.L || 0) : (categoryData.G || 0);
    }
    return categoryData || 0;
  };

  const handleShowFullResults = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setShowFullResults(true);
  };

  return (
    <div className="pt-20 min-h-screen px-4 pb-20 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Seat Matrix</h1>
          <p className="text-gray-600">Explore participating colleges and check seat availability</p>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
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

            {user && profile && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Your Profile</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700">Category:</span>
                    <span className="ml-2 font-medium">{profile.category || 'Not set'}</span>
                  </div>
                  <div>
                    <span className="text-blue-700">Gender:</span>
                    <span className="ml-2 font-medium">{profile.gender || 'Not set'}</span>
                  </div>
                  <div>
                    <span className="text-blue-700">Marks:</span>
                    <span className="ml-2 font-medium">
                      {profile.percentage ? `${profile.percentage}%` :
                        profile.obtained_marks ? `${profile.obtained_marks}/${profile.total_marks}` : 'Not set'}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Seat Type:</span>
                    <span className="ml-2 font-medium">{isFemale ? 'L (Female)' : 'G (Male)'}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex justify-between items-center">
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
              <span className="text-sm text-gray-600">
                {filteredSeatMatrix.length} results found
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Seat Matrix Results</h2>

            {filteredSeatMatrix.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-lg mb-2">No seats found matching your criteria</p>
                <p className="text-sm">Try adjusting your filters to see more results</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-3 text-gray-700 font-semibold">College</th>
                      <th className="text-left px-4 py-3 text-gray-700 font-semibold">Course</th>
                      <th className="text-left px-4 py-3 text-gray-700 font-semibold">Choice Code</th>
                      <th className="text-left px-4 py-3 text-gray-700 font-semibold">Status</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">OPEN</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">SC</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">ST</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">EWS</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">OBC</th>
                      <th className="text-center px-4 py-3 text-gray-700 font-semibold" colSpan="2">SEBC</th>
                    </tr>
                    <tr>
                      <th></th>
                      <th></th>
                      <th></th>
                      <th></th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">G</th>
                      <th className="text-center px-2 py-2 text-xs text-gray-600">L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentSeatMatrix.map((item, idx) => {
                      const isLocked = !user || !showFullResults;
                      const isBlurred = isLocked && idx >= 3;
                      const code = extractCollegeCode(item.college_name);
                      const name = cleanCollegeName(item.college_name);

                      return (
                        <tr key={idx} className={`border-t border-gray-100 hover:bg-gray-50 ${isBlurred ? 'blur-sm' : ''}`}>
                          <td className="px-4 py-3 text-gray-900 font-medium">
                            <div className="flex flex-col">
                              <span className="text-[10px] text-gray-500 font-mono bg-gray-100 px-1.5 py-0.5 rounded w-fit mb-1">{code}</span>
                              <div className="max-w-xs truncate" title={item.college_name}>
                                {name}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-800">
                            <div className="max-w-xs truncate" title={item.course_name}>
                              {item.course_name}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-blue-600 font-mono">{item.choice_code}</td>
                          <td className="px-4 py-3 text-gray-600 text-xs">{item.status}</td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.OPEN) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.OPEN === 'object' ? (item.categories.OPEN.G || 0) : (isFemale ? 0 : (item.categories.OPEN || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.OPEN) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.OPEN === 'object' ? (item.categories.OPEN.L || 0) : (isFemale ? (item.categories.OPEN || 0) : 0)}
                          </td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.SC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.SC === 'object' ? (item.categories.SC.G || 0) : (isFemale ? 0 : (item.categories.SC || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.SC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.SC === 'object' ? (item.categories.SC.L || 0) : (isFemale ? (item.categories.SC || 0) : 0)}
                          </td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.ST) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.ST === 'object' ? (item.categories.ST.G || 0) : (isFemale ? 0 : (item.categories.ST || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.ST) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.ST === 'object' ? (item.categories.ST.L || 0) : (isFemale ? (item.categories.ST || 0) : 0)}
                          </td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.EWS) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.EWS === 'object' ? (item.categories.EWS.G || 0) : (isFemale ? 0 : (item.categories.EWS || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.EWS) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.EWS === 'object' ? (item.categories.EWS.L || 0) : (isFemale ? (item.categories.EWS || 0) : 0)}
                          </td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.OBC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.OBC === 'object' ? (item.categories.OBC.G || 0) : (isFemale ? 0 : (item.categories.OBC || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.OBC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.OBC === 'object' ? (item.categories.OBC.L || 0) : (isFemale ? (item.categories.OBC || 0) : 0)}
                          </td>

                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.SEBC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.SEBC === 'object' ? (item.categories.SEBC.G || 0) : (isFemale ? 0 : (item.categories.SEBC || 0))}
                          </td>
                          <td className={`text-center px-2 py-3 text-gray-800 font-medium ${getSeatsForGender(item.categories.SEBC) > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                            {typeof item.categories.SEBC === 'object' ? (item.categories.SEBC.L || 0) : (isFemale ? (item.categories.SEBC || 0) : 0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {(!user || !showFullResults) && filteredSeatMatrix.length > 3 && (
              <div className="mt-6 p-6 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-center">
                <div className="font-semibold mb-2">🔒 Login Required for Full Results</div>
                <div className="text-sm mb-4">
                  Showing first 3 results. Login to view all {filteredSeatMatrix.length} results.
                </div>
                <button
                  onClick={handleShowFullResults}
                  className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg hover:from-yellow-600 hover:to-orange-600 font-semibold transition-all"
                >
                  {user ? 'Show Full Results' : 'Login to Continue'}
                </button>
              </div>
            )}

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
                <span className="text-sm text-gray-600">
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
    </div>
  );
}
