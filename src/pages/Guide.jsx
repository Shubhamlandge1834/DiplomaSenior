import React from 'react';

export default function Guide() {
  const steps = [
    { title: 'Eligibility & Documents', color: 'from-pink-500 to-rose-500', points: ['Check eligibility criteria (branch, domicile, category).', 'Gather documents: SSC/HSC/Diploma marksheets, category certificate, EWS/TFWS if applicable, domicile, photo & signature.'] },
    { title: 'Registration on dse2025.mahacet.org', color: 'from-blue-500 to-indigo-600', points: ['Create account on the official portal.', 'Fill personal, academic, and reservation details carefully.', 'Verify with OTP and submit.'] },
    { title: 'Document Verification', color: 'from-emerald-500 to-green-600', points: ['Upload required documents as per format.', 'Track e-scrutiny status on dashboard and resolve queries.'] },
    { title: 'Choice Filling', color: 'from-amber-500 to-orange-600', points: ['Use cut-off search to shortlist colleges and branches.', 'Arrange preferences from most to least preferred.'] },
    { title: 'CAP Rounds & Allotment', color: 'from-purple-500 to-fuchsia-600', points: ['Check CAP round schedule and result.', 'Accept the seat and pay fees within timeline.'] },
    { title: 'Reporting', color: 'from-cyan-500 to-sky-600', points: ['Report to allotted institute with originals.', 'Complete admission formalities.'] },
  ];

  return (
    <div className="pt-20 min-h-screen px-4 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Admission Guide (Maharashtra DSE 2025)</h1>
        <p className="text-gray-600 mb-6">Based on the official process at dse2025.mahacet.org. Always verify dates and notices on the official website.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {steps.map((s) => (
            <div key={s.title} className={`p-5 rounded-xl border border-gray-200 bg-white relative overflow-hidden`}>
              <div className={`absolute inset-0 opacity-10 bg-gradient-to-r ${s.color}`}></div>
              <h3 className="font-semibold text-gray-900 mb-2">{s.title}</h3>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                {s.points.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl">
          <h2 className="text-xl font-semibold mb-1">Pro tip</h2>
          <p className="text-sm">Use our filters to create a realistic preference list before locking choices.</p>
        </div>
      </div>
    </div>
  );
}


