import React, { useState } from 'react';

export default function Guide() {
  const [activeTab, setActiveTab] = useState('process');
  const [docCategory, setDocCategory] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);

  const steps = [
    {
      num: '1',
      title: 'Registration & Uploads',
      subtitle: 'Official CET Portal',
      description: 'Create an account on the official MahaCET DSE portal, enter academic details (SSC/Diploma marks), and upload scan copies of required certificates.',
      details: ['Registration fee is ₹800 (General) or ₹600 (Reserved Categories).', 'Double check your full name matches your marksheets exactly.']
    },
    {
      num: '2',
      title: 'Scrutiny & Verification',
      subtitle: 'Online (E-Scrutiny) or Physical',
      description: 'Choose your scrutiny method. Officers verify uploaded credentials against requirements. Check notifications for correction requests.',
      details: ['Keep an eye on the grievance portal to resolve any query in 24-48 hours.', 'An Acknowledgement Receipt will be generated once verified.']
    },
    {
      num: '3',
      title: 'Merit Lists & Grievances',
      subtitle: 'Provisional & Final Merit Rank',
      description: 'MahaCET publishes provisional merit ranks. Review your state level rank, category rank, and marks representation.',
      details: ['Raise complaints if category, names, or marks are wrongfully listed.', 'Final merit ranks are released showing confirmed CAP ranks.']
    },
    {
      num: '4',
      title: 'Option Form Submission',
      subtitle: 'CAP Round Choice Codes',
      description: 'Enter your preferred college-branch choices using the 9-digit DTE Choice Codes. Place your dream colleges highest in your priority list.',
      details: ['Use our Option Form Generator to curate list and check previous cutoffs.', 'You can select up to 300 options. Confirm and lock the form with OTP.']
    },
    {
      num: '5',
      title: 'Seat Allotment & Action',
      subtitle: 'Freeze / Betterment Choice',
      description: 'Allotment is announced based on merit and choice preferences. Log in to claim seat and decide whether to freeze or choose betterment.',
      details: ['Freeze: Accept seat, pay ₹1,000 acceptance fee, and report to college.', 'Betterment: Accept seat, pay ₹1,000 fee, and opt to float for next CAP Round.']
    },
    {
      num: '6',
      title: 'Institute Admission',
      subtitle: 'Physical Reporting & Verification',
      description: 'Report physically to the allotted college with original certificates, copies, fee demand drafts, and passport photos.',
      details: ['Report within the specified deadline to secure your admission.', 'Failing to report will result in cancellation of the allotted seat.']
    }
  ];

  const documents = [
    { name: 'SSC (10th) Marksheet', categories: ['all'], mandatory: true, remarks: 'Proof of date of birth and basic details.' },
    { name: 'Diploma Marksheet (All Semesters / Equivalency)', categories: ['all'], mandatory: true, remarks: 'Confirmed aggregate marks proof.' },
    { name: 'Leaving Certificate (TC)', categories: ['all'], mandatory: true, remarks: 'From the institute last attended.' },
    { name: 'Domicile / Birth Certificate', categories: ['all'], mandatory: true, remarks: 'Required for Maharashtra State candidacy.' },
    { name: 'Caste Certificate', categories: ['obc', 'scst'], mandatory: true, remarks: 'Issued by competent authority in Maharashtra.' },
    { name: 'Caste Validity Certificate', categories: ['obc', 'scst'], mandatory: true, remarks: 'Mandatory verification document for reservations.' },
    { name: 'Non-Creamy Layer Certificate (NCL)', categories: ['obc'], mandatory: true, remarks: 'Must be valid up to March 31, 2026.' },
    { name: 'EWS Eligibility Certificate', categories: ['ews'], mandatory: true, remarks: 'Valid for the current financial year.' },
    { name: 'Income Certificate (Parent)', categories: ['tfws'], mandatory: true, remarks: 'Annual family income must be less than ₹8 Lakhs.' },
    { name: 'Equivalence Certificate', categories: ['other'], mandatory: false, remarks: 'For students from boards outside MSBTE.' },
    { name: 'Provisional Passing Certificate', categories: ['all'], mandatory: false, remarks: 'Issued by MSBTE / college board.' }
  ];

  const resources = [
    {
      title: 'DSE Admission Portal 2026',
      url: 'https://dse2026.mahacet.org/',
      type: 'CAP Admission System',
      desc: 'Specific site for filling registration, checking merit list, and option forms for DSE.',
      action: 'Go to DSE Portal'
    },
    {
      title: 'Facilitation Center (FC) Locator',
      url: 'https://dse2025.mahacet.org.in/dse25/index.php/hp_controller/arcs',
      type: 'Verification Centers',
      desc: 'Official list of Facilitation Centers across Maharashtra for document verification.',
      action: 'Find FC Center'
    }
  ];

  const faqs = [
    {
      q: 'What is a DTE Choice Code?',
      a: 'A Choice Code is a unique 9-digit alphanumeric key assigned to every specific department in every college in Maharashtra. The first 4 digits are college code (e.g. 6272), next 3 digits represent the engineering discipline code (e.g. 242 for Computer Engineering), and the last 2 digits indicate course shift or reservation category (e.g. 10 for normal un-aided, 20 for TFWS).'
    },
    {
      q: 'What is the difference between Freeze and Betterment?',
      a: 'Freeze means you accept the allotted seat and exit the admission rounds to secure your seat. Betterment means you accept the current seat by paying the seat acceptance fee, but want to compete in subsequent CAP rounds for a higher preference. If you get a better seat, your old seat is auto-cancelled; otherwise, your old seat is preserved.'
    },
    {
      q: 'Is Caste Validity mandatory at the time of form filling?',
      a: 'Yes, Caste Validity is mandatory for claiming reservation category seats. If you do not have it yet, you must upload the application token receipt, but you must submit the original Caste Validity certificate before the deadline of the CAP Round reporting to save your seat.'
    },
    {
      q: 'What is E-Scrutiny?',
      a: 'E-Scrutiny is the online scrutiny option where candidates upload documents from home, and scrutiny officers verify them online. You do not need to physically visit a Facilitation Center unless a discrepancy is marked on your login dashboard which cannot be corrected online.'
    }
  ];

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const filteredDocs = docCategory === 'all'
    ? documents
    : documents.filter(doc => doc.categories.includes(docCategory) || doc.categories.includes('all'));

  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Hero Header */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            🎓 Admission Guidance Portal
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl">
            Maharashtra DSE Admission Guide 2026
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-base text-gray-600">
            A comprehensive roadmap, verified document checklist, official portals directory, and expert advice to guide you through the Direct Second Year Engineering (DSE) admission process.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex flex-wrap justify-center gap-2 border-b border-gray-200 pb-3 mb-8">
          <button
            onClick={() => setActiveTab('process')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'process'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
             CAP Process Flow
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'documents'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
             Document Checklist
          </button>
          <button
            onClick={() => setActiveTab('resources')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'resources'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
             Official Resources & Links
          </button>
          <button
            onClick={() => setActiveTab('faqs')}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              activeTab === 'faqs'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
             FAQs Helpdesk
          </button>
        </div>

        {/* Tab Contents */}
        <div className="space-y-6">
          
          {/* TAB 1: PROCESS ROADMAP */}
          {activeTab === 'process' && (
            <div className="space-y-8 relative before:absolute before:inset-0 before:left-4 sm:before:left-1/2 before:w-0.5 before:bg-blue-200">
              {steps.map((step, idx) => (
                <div key={step.num} className={`flex flex-col sm:flex-row relative ${idx % 2 === 0 ? 'sm:flex-row-reverse' : ''}`}>
                  
                  {/* Step Pin */}
                  <div className="absolute left-4 sm:left-1/2 transform -translate-x-1/2 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md border-4 border-white z-10">
                    {step.num}
                  </div>

                  {/* Step Card */}
                  <div className="pl-10 sm:pl-0 w-full sm:w-[46%]">
                    <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-150 transition-all hover:shadow-lg">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-bold text-lg text-gray-900">{step.title}</h3>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-100">
                          {step.subtitle}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-4">{step.description}</p>
                      <div className="border-t border-gray-100 pt-3 space-y-1.5">
                        {step.details.map((detail, dIdx) => (
                          <div key={dIdx} className="flex gap-2 text-xs text-gray-500">
                            <span>🔹</span>
                            <span>{detail}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Empty spacer for grid alignment */}
                  <div className="hidden sm:block w-[8%]" />
                  <div className="hidden sm:block w-[46%]" />
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: DOCUMENT CHECKLIST */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-6">
              
              {/* Category selector */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-gray-700">Filter Category:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All Candidates' },
                    { id: 'obc', label: 'OBC / VJ / NT / SBC' },
                    { id: 'scst', label: 'SC / ST' },
                    { id: 'ews', label: 'EWS candidates' },
                    { id: 'tfws', label: 'TFWS scheme' },
                    { id: 'other', label: 'Other Boards' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setDocCategory(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                        docCategory === cat.id
                          ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Document table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider font-semibold text-gray-600">
                      <th className="p-4">Document Name</th>
                      <th className="p-4 w-28">Type</th>
                      <th className="p-4">Remarks & Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150">
                    {filteredDocs.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 text-sm">
                        <td className="p-4 font-semibold text-gray-900 flex items-center gap-2">
                          <span className="text-green-500 text-base">✓</span>
                          {doc.name}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            doc.mandatory
                              ? 'bg-rose-50 text-rose-700 border border-rose-100'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {doc.mandatory ? 'Mandatory' : 'Optional'}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-gray-600">{doc.remarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: OFFICIAL RESOURCES */}
          {activeTab === 'resources' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {resources.map((res, idx) => (
                <div key={idx} className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 flex flex-col justify-between hover:shadow-lg transition-all">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-purple-50 text-purple-700 rounded border border-purple-100">
                        {res.type}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-gray-900">{res.title}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{res.desc}</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {res.action} <span className="text-sm">↗</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: FAQS ACCORDION */}
          {activeTab === 'faqs' && (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx} className="border border-gray-150 rounded-xl overflow-hidden">
                      <button
                        onClick={() => toggleFaq(idx)}
                        className="w-full flex justify-between items-center p-4 bg-gray-50/50 hover:bg-gray-50 text-left font-semibold text-gray-900 transition-colors"
                      >
                        <span>{faq.q}</span>
                        <span className="text-lg text-gray-400 font-bold transition-transform duration-200">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="p-4 border-t border-gray-150 text-sm text-gray-600 bg-white leading-relaxed">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Pro Tip Card */}
        <div className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-bold"> Shortlist Smartly with Cutoffs Search</h3>
            <p className="text-xs text-blue-100">Use our state-of-the-art filter options to search colleges by your branch and district, verify seat matrix details, and download options sheets.</p>
          </div>
          <a
            href="/cutoffs"
            className="px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl text-sm transition-all shadow-md shrink-0"
          >
            Search Cutoffs Now
          </a>
        </div>

      </div>
    </div>
  );
}
