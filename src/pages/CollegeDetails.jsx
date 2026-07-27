import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import rawData from '../data/final_json.json';
import seatMatrixData from '../data/seat_matrix.json';
import collegeDetailsData from '../data/college_details.json';
import feesData from '../data/fees.json';

// Helper functions (same as in Colleges.jsx)
function toTitleCase(str) {
    return str.replace(
        /\w\S*/g,
        text => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase()
    );
}

function extractCollegeCode(collegeName) {
    const match = collegeName.match(/^(\d+)/);
    return match ? match[1] : "";
}

function cleanCollegeName(collegeName) {
    const cleaned = collegeName.replace(/^\d+\s+/, '').replace(/\s+/g, ' ').trim();
    return toTitleCase(cleaned);
}

export default function CollegeDetails() {
    const { code } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');

    // Extract base college info from rawData
    const collegeInfo = useMemo(() => {
        const safeCode = String(code || "").trim();
        const row = rawData.find(r => {
            const extracted = extractCollegeCode(r.college_name || "");
            return extracted === safeCode;
        });

        if (!row) return null;
        return {
            code,
            name: cleanCollegeName(row.college_name),
            rawName: row.college_name
        };
    }, [code]);

    // Extract courses for this college
    const courses = useMemo(() => {
        if (!collegeInfo) return [];
        const courseMap = new Map();
        rawData.forEach(row => {
            if (extractCollegeCode(row.college_name || "") === code) {
                if (!courseMap.has(row.course_name)) {
                    courseMap.set(row.course_name, {
                        name: row.course_name,
                        code: row.choice_code
                    });
                }
            }
        });
        return Array.from(courseMap.values());
    }, [code, collegeInfo]);

    // Extract details strictly from scraped data or fallbacks
    const details = useMemo(() => {
        if (collegeDetailsData && collegeDetailsData[code]) {
            return collegeDetailsData[code];
        }
        // Fallback if not scraped yet
        return {
            description: `${collegeInfo?.name || 'This college'} is a reputed institution offering various engineering programs. Detailed information is currently being updated.`,
            images: [
                "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
            ],
            facilities: ["Library", "Labs", "Hostel", "Computer Center", "Sports Facilities"],
            rating: "N/A",
            placement: {
                highest_package: "Data not available",
                average_package: "Data not available",
                success_rate: "Data not available",
                top_recruiters: []
            },
            fees: {
                average: "Data not available",
                ranges: []
            },
            websites: [] // Placeholder for Official Links section
        };
    }, [code]);

    // Find fee info from fees.json
    const collegeFeeInfo = useMemo(() => {
        if (!feesData) return null;
        const safeCode = String(code || "").trim();
        const numericCode = parseInt(safeCode, 10);
        if (isNaN(numericCode)) return null;

        return feesData.find(f => parseInt(f.college_code, 10) === numericCode);
    }, [code]);

    // Calculate category-wise fee details
    const feeDetails = useMemo(() => {
        if (!collegeFeeInfo) return null;
        const tuition = collegeFeeInfo.tuition_fee || 0;
        const development = collegeFeeInfo.development_fee || 0;

        // 1. Open
        const openTuition = tuition;
        const openDev = development;
        const openTotal = tuition + development;

        // 2. OBC / EBC / SEBC / EWS
        const obcTuition = Math.round(tuition / 2);
        const obcDev = development;
        const obcTotal = obcTuition + obcDev;

        // 3. SBC, VJ, DT, NT, TFWS & Girls
        const sbcTuition = 0;
        const sbcDev = development;
        const sbcTotal = sbcTuition + sbcDev;

        // 4. SC / ST
        const scTuition = 0;
        const scDev = 0;
        const scTotal = 0;

        return {
            open: { tuition: openTuition, dev: openDev, total: openTotal },
            obc: { tuition: obcTuition, dev: obcDev, total: obcTotal },
            sbc: { tuition: sbcTuition, dev: sbcDev, total: sbcTotal },
            sc: { tuition: scTuition, dev: scDev, total: scTotal }
        };
    }, [collegeFeeInfo]);

    const formatFeeVal = (val) => {
        if (val === 0) return "—";
        return val.toLocaleString('en-IN');
    };

    // Extract specific fees website if available, or first college website
    const feeWebsiteUrl = useMemo(() => {
        if (!details || !details.websites || details.websites.length === 0) return null;
        
        // Find site with 'fee' in label or URL
        const found = details.websites.find(site => {
            if (typeof site === 'object' && site !== null) {
                const label = String(site.label || "").toLowerCase();
                const url = String(site.url || "").toLowerCase();
                return label.includes('fee') || url.includes('fee');
            } else if (typeof site === 'string') {
                return site.toLowerCase().includes('fee');
            }
            return false;
        });

        if (found) {
            return typeof found === 'object' ? found.url : found;
        }

        // Fallback to the first website
        const first = details.websites[0];
        if (first) {
            return typeof first === 'object' ? first.url : first;
        }
        return null;
    }, [details]);

    if (!collegeInfo) {
        return (
            <div className="pt-24 min-h-screen flex items-center justify-center flex-col gap-4">
                <h2 className="text-2xl font-bold text-gray-700">College not found</h2>
                <button onClick={() => navigate('/colleges')} className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                    Back to Colleges
                </button>
            </div>
        );
    }

    return (
        <div className="pt-20 min-h-screen bg-gray-50 pb-12">
            {/* Hero Section */}
            <div className="relative h-64 md:h-96 w-full bg-gray-900">
                <img
                    src={details.images[0]}
                    alt={collegeInfo.name}
                    className="w-full h-full object-cover opacity-50"
                    onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80";
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent"></div>
                <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 max-w-7xl mx-auto">
                    <button
                        onClick={() => navigate('/colleges')}
                        className="mb-4 text-white/80 hover:text-white flex items-center gap-2 text-sm font-medium transition-colors"
                    >
                        ← Back to Colleges List
                    </button>
                    <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 bg-blue-600 text-white text-sm font-bold rounded-lg shadow-sm">
                            Code: {collegeInfo.code}
                        </span>
                        {details.rating && details.rating !== "N/A" && (
                            <span className="px-3 py-1 bg-amber-500 text-white text-sm font-bold rounded-lg shadow-sm flex items-center gap-1">
                                ⭐ {details.rating}
                            </span>
                        )}
                    </div>
                    <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 leading-tight">
                        {collegeInfo.name}
                    </h1>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
                {/* Navigation Tabs */}
                <div className="bg-white rounded-xl shadow-md border border-gray-100 p-2 flex overflow-x-auto gap-2 mb-8">
                    {['overview', 'courses', 'placements', 'fees', 'links'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-3 rounded-lg font-semibold text-sm transition-all whitespace-nowrap ${activeTab === tab
                                ? 'bg-blue-50 text-blue-700 shadow-sm'
                                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                {!user && activeTab !== 'overview' && activeTab !== 'courses' ? (
                    <div className="my-8 p-8 rounded-2xl border border-blue-100/80 bg-blue-50/50 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-6 shadow-sm">
                        <div className="flex items-center gap-3 text-blue-900 font-bold text-base bg-blue-100/80 px-4 py-2.5 rounded-xl border border-blue-200/50 shadow-sm">
                            <span> </span>
                            <span>Login Required to access this</span>
                        </div>
                        <button
                            onClick={() => navigate('/login')}
                            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md hover:shadow-lg text-lg w-full"
                        >
                            Login to Continue
                        </button>
                    </div>
                ) : (
                    <>
                        {activeTab === 'overview' && (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-8">
                                    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                        <h2 className="text-2xl font-bold text-gray-900 mb-4">About the College</h2>
                                        <div className="prose max-w-none text-gray-600 leading-relaxed whitespace-pre-line">
                                            {details.description}
                                        </div>
                                    </div>

                                    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Campus Gallery</h2>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {details.images.length > 1 ? (
                                                details.images.slice(1).map((img, idx) => (
                                                    <img
                                                        key={idx}
                                                        src={img}
                                                        alt="Campus layout"
                                                        className="rounded-xl object-cover h-48 w-full shadow-sm hover:opacity-90 transition-opacity"
                                                        onError={(e) => {
                                                            e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80";
                                                        }}
                                                    />
                                                ))
                                            ) : (
                                                <div className="col-span-1 sm:col-span-2">
                                                    <img
                                                        src="https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
                                                        alt="Dummy Campus"
                                                        className="rounded-xl object-cover h-64 w-full shadow-sm border border-gray-200"
                                                    />
                                                    <p className="text-center text-sm text-gray-500 mt-2 italic">Image placeholder will be updated with actual campus photos</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg">
                                        <h3 className="text-lg font-bold mb-2">Quick Stats</h3>
                                        <div className="space-y-4 mt-6">
                                            <div>
                                                <div className="text-blue-200 text-sm">Total Programs</div>
                                                <div className="text-2xl font-semibold">{courses.length}</div>
                                            </div>
                                            <div className="w-full h-px bg-blue-500/50"></div>
                                            <div>
                                                <div className="text-blue-200 text-sm">Institution Type</div>
                                                <div className="text-lg font-medium">{collegeInfo.name.includes('Government') ? 'Government/Public' : 'Private/Un-Aided'}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'courses' && (
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-2xl font-bold text-gray-900 mb-6">Programs Offered</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {courses.map((course, idx) => (
                                        <div key={idx} className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gray-50 flex items-start gap-4">
                                            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-gray-900 leading-tight mb-1">{course.name}</h3>
                                                <div className="text-sm font-mono text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 inline-block">Choice Code: {course.code}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'placements' && (
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-2xl font-bold text-gray-900 mb-6">Placement Statistics</h2>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100 text-center">
                                        <div className="text-blue-800 text-sm font-semibold mb-2">Highest Package</div>
                                        <div className="text-3xl font-bold text-blue-600">{details.placement?.highest_package || "N/A"}</div>
                                    </div>
                                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border border-green-100 text-center">
                                        <div className="text-green-800 text-sm font-semibold mb-2">Average Package</div>
                                        <div className="text-3xl font-bold text-green-600">{details.placement?.average_package || "N/A"}</div>
                                    </div>
                                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-6 rounded-xl border border-amber-100 text-center">
                                        <div className="text-amber-800 text-sm font-semibold mb-2">Placement Rate</div>
                                        <div className="text-3xl font-bold text-amber-600">{details.placement?.success_rate || "N/A"}</div>
                                    </div>
                                </div>

                                {details.placement?.top_recruiters?.length > 0 && (
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Recruiters</h3>
                                        <div className="flex flex-wrap gap-3">
                                            {details.placement.top_recruiters.slice(0, 15).map((recruiter, idx) => (
                                                <div key={idx} className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 text-sm font-medium">
                                                    {recruiter}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {(!details.placement || (!details.placement.top_recruiters?.length && details.placement.success_rate === "Data not available")) && (
                                    <p className="text-gray-500 italic mt-6">Detailed placement records are currently being collected and will be updated soon.</p>
                                )}
                            </div>
                        )}

                        {activeTab === 'fees' && (
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                                    <h2 className="text-2xl font-bold text-gray-900">Fee Structure</h2>
                                    {collegeFeeInfo && (
                                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs md:text-sm font-bold rounded-lg shadow-sm w-fit">
                                            Fetch By : {collegeFeeInfo.year}
                                        </span>
                                    )}
                                </div>

                                {!collegeFeeInfo && (
                                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 mb-8 inline-block">
                                        <div className="text-blue-800 text-sm font-semibold mb-1">Average Yearly Fees</div>
                                        <div className="text-2xl font-bold text-blue-900">{details.fees?.average || "N/A"}</div>
                                    </div>
                                )}

                                {collegeFeeInfo && feeDetails ? (
                                    <>
                                        <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm mt-2">
                                            <table className="w-full text-left border-collapse min-w-[640px]">
                                                <thead>
                                                    <tr className="bg-gray-50 border-b border-gray-200">
                                                        <th rowSpan="2" className="px-6 py-4 text-gray-900 font-bold border-r border-gray-200 w-1/4 align-middle text-sm md:text-base">
                                                            Particulars of Fees(Rs.)
                                                        </th>
                                                        <th colSpan="4" className="px-6 py-3 text-gray-900 font-bold text-center border-b border-gray-200 text-sm md:text-base">
                                                            Category for Admission
                                                        </th>
                                                    </tr>
                                                    <tr className="bg-gray-50 border-b border-gray-200">
                                                        <th className="px-4 py-3 text-gray-800 font-semibold border-r border-gray-200 text-center text-xs md:text-sm">
                                                            Open
                                                        </th>
                                                        <th className="px-4 py-3 text-gray-800 font-semibold border-r border-gray-200 text-center text-xs md:text-sm">
                                                            OBC/ EBC /<br />SEBC / EWS
                                                        </th>
                                                        <th className="px-4 py-3 text-gray-800 font-semibold border-r border-gray-200 text-center text-xs md:text-sm">
                                                            SBC, VJ, DT,<br />NT, TFWS & Girls
                                                        </th>
                                                        <th className="px-4 py-3 text-gray-800 font-semibold text-center text-xs md:text-sm">
                                                            SC / ST
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200 bg-white">
                                                    <tr className="hover:bg-gray-50/50 transition-colors">
                                                        <td className="px-6 py-4 text-gray-700 font-semibold border-r border-gray-200 text-sm md:text-base">
                                                            Tuition Fee
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.open.tuition)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.obc.tuition)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.sbc.tuition)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.sc.tuition)}
                                                        </td>
                                                    </tr>
                                                    <tr className="hover:bg-gray-50/50 transition-colors">
                                                        <td className="px-6 py-4 text-gray-700 font-semibold border-r border-gray-200 text-sm md:text-base">
                                                            Development Fee
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.open.dev)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.obc.dev)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono border-r border-gray-200 text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.sbc.dev)}
                                                        </td>
                                                        <td className="px-6 py-4 text-gray-900 text-center font-mono text-sm md:text-base">
                                                            {formatFeeVal(feeDetails.sc.dev)}
                                                        </td>
                                                    </tr>
                                                    <tr className="bg-blue-50/40 hover:bg-blue-50/60 font-bold border-t-2 border-gray-300 transition-colors">
                                                        <td className="px-6 py-4 text-gray-950 border-r border-gray-200 text-sm md:text-base font-bold">
                                                            Total Fee
                                                        </td>
                                                        <td className="px-6 py-4 text-blue-700 text-center font-mono border-r border-gray-200 text-sm md:text-base font-bold">
                                                            {formatFeeVal(feeDetails.open.total)}
                                                        </td>
                                                        <td className="px-6 py-4 text-blue-700 text-center font-mono border-r border-gray-200 text-sm md:text-base font-bold">
                                                            {formatFeeVal(feeDetails.obc.total)}
                                                        </td>
                                                        <td className="px-6 py-4 text-blue-700 text-center font-mono border-r border-gray-200 text-sm md:text-base font-bold">
                                                            {formatFeeVal(feeDetails.sbc.total)}
                                                        </td>
                                                        <td className="px-6 py-4 text-blue-700 text-center font-mono text-sm md:text-base font-bold">
                                                            {formatFeeVal(feeDetails.sc.total)}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                        <p className="mt-4 text-xs md:text-sm text-gray-500 font-medium italic">
                                            <span className="text-blue-600 font-semibold not-italic">Note :</span> "Extra Eligibility, Exam Fees & University fees will be added according to college and University."
                                        </p>
                                        {feeWebsiteUrl && (
                                            <button
                                                onClick={() => window.open(feeWebsiteUrl, '_blank', 'noopener,noreferrer')}
                                                className="mt-4 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm hover:shadow transition-all text-xs md:text-sm flex items-center gap-2 w-fit"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                                                <span>Check fees on college site</span>
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {details.fees?.ranges?.length > 0 && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left">
                                                    <thead>
                                                        <tr className="bg-gray-50 border-b border-gray-200">
                                                            <th className="px-4 py-3 text-gray-700 font-semibold">Category / Course</th>
                                                            <th className="px-4 py-3 text-gray-700 font-semibold">Approx. Fees (1st Year)</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100">
                                                        {details.fees.ranges.map((range, idx) => (
                                                            <tr key={idx} className="hover:bg-gray-50">
                                                                <td className="px-4 py-3 text-gray-800">{range.course}</td>
                                                                <td className="px-4 py-3 text-gray-600 font-mono">{range.fee}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                        {(!details.fees?.ranges || details.fees.ranges.length === 0) && (
                                            <p className="text-gray-500 italic">Detailed course-wise fee structure is currently being updated.</p>
                                        )}
                                    </>
                                )}
                            </div>
                        )}


                        {activeTab === 'links' && (
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-2xl font-bold text-gray-900 mb-6">Official Links</h2>
                                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center">
                                    {details.websites?.length > 0 ? (
                                        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center flex-wrap">
                                            {details.websites.map((site, idx) => {
                                                const target = typeof site === 'object' && site !== null
                                                    ? site
                                                    : { 
                                                        label: site.includes('placement') 
                                                            ? 'Placement Portal' 
                                                            : site.includes('fee') 
                                                                ? 'Fee Structure' 
                                                                : 'Visit Website', 
                                                        url: site 
                                                      };
                                                return (
                                                    <button
                                                        key={idx}
                                                        onClick={() => window.open(target.url, '_blank', 'noopener,noreferrer')}
                                                        className="px-6 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-xl border border-blue-200/50 shadow-sm transition-all hover:shadow flex items-center gap-2"
                                                    >
                                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                                                        <span>{target.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center p-4">
                                            <div className="h-12 w-12 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center mb-3">
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
                                            </div>
                                            <p className="text-gray-500">Links for this college page will be updated here soon.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}


                    </>
                )}
            </div>
        </div>
    );
}
