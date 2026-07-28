import React from 'react';
import { Link } from 'react-router-dom';

export default function AboutUs() {
  return (
    <div className="pt-20 min-h-screen pb-24 bg-gradient-to-b from-blue-50 via-white to-gray-50 text-gray-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center py-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded-full mb-3">
            Our Story & Mission
          </span>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            About DiplomaSenior
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Built by Diploma Students, for Diploma Students
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-150 space-y-8">

          {/* Introduction Hero Section */}
          <div className="p-6 bg-blue-50 border border-blue-100 rounded-xl space-y-3">
            <h3 className="font-bold text-lg text-blue-900">
              Who We Are
            </h3>
            <p className="text-sm leading-relaxed text-blue-800">
              Welcome to <strong>DiplomaSenior</strong>! We are a dedicated team of <strong>diploma-passout engineering students</strong> who have walked the same path you are embarking on.
            </p>
            <p className="text-sm leading-relaxed text-blue-800">
              We know first-hand the challenges, confusion, and stress of direct second-year engineering (DSE) admissions. Having navigated the CAP rounds, cutoff percentages, seat matrices, and complicated choice codes ourselves, we built this platform to simplify the journey for you.
            </p>
          </div>

          {/* Section 1: Our Mission */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">1. Our Mission</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Our goal is to support diploma-passout students in choosing the appropriate engineering college. Direct Second Year (DSE) admissions require a strategic approach, as seat availability is limited compared to first-year admissions. By combining real-time cutoff data, AI-driven guidance, and customized options generators, we help you make informed decisions and secure the best possible college based on your merit.
            </p>
          </section>

          {/* Section 2: Why We Built This */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">2. We've Been in Your Shoes</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Every year, thousands of diploma students struggle to find clear cutoff details, official choice codes, and guidance on how to prioritize their option forms. Many make the mistake of selecting incorrect choice codes or filling out options without analyzing previous cutoff trends. Because we went through this exact process and faced these same hurdles, we designed our tools to prevent those mistakes and help you optimize your list.
            </p>
          </section>

          {/* Section 3: A Growing Student Network */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900">3. Doubts? We've Got You Covered</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              DiplomaSenior is not just a database; it is a collaborative platform. We have built a large network of seniors, mentors, and fellow students to help solve your doubts. Whether you are confused about branch selections, document verification, autonomous vs. non-autonomous colleges, or cutoff trends, our platform and team are here to help you get answers.
            </p>
          </section>

          {/* Contact / Get in touch card */}
          <section className="space-y-3 pt-4 border-t border-gray-100">
            <h2 className="text-lg font-bold text-gray-950">Get Support</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              If you have any queries, need support with your plan, or want to contribute to the platform, don't hesitate to reach out to us:
            </p>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <p className="text-sm text-gray-700">
                <strong>Email:</strong>{' '}
                <a href="mailto:info.diplomasenior@gmail.com" className="text-blue-600 hover:underline">
                  info.diplomasenior@gmail.com
                </a>
              </p>
              <div className="text-sm text-gray-700 flex items-center gap-3 pt-1">
                <span className="font-semibold text-gray-900">Social Media:</span>
                <div className="flex items-center gap-2">
                  <a
                    href="https://instagram.com/diplomaseniors"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Follow on Instagram"
                    className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:text-white hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] shadow-2xs transition-all duration-300 hover:scale-110 border border-gray-200"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>

                  <a
                    href="https://t.me/diplomasenior"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Telegram"
                    title="Join Telegram Channel"
                    className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:text-white hover:bg-[#229ED9] shadow-2xs transition-all duration-300 hover:scale-110 border border-gray-200"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.562 8.161c-.18.717-.962 4.084-1.362 5.752-.168.706-.428.943-.679.965-.547.051-.963-.36-1.493-.707-.83-.543-1.3-.879-2.106-1.41-.932-.614.168-.952.932-1.78.204-.216 3.75-3.435 3.818-3.725.008-.036.015-.17-.064-.24-.079-.07-.195-.046-.28-.027-.12.027-2.036 1.294-5.748 3.801-.543.373-1.035.556-1.476.546-.486-.011-1.422-.275-2.118-.501-.854-.278-1.533-.425-1.474-.897.031-.246.372-.498 1.024-.757 4.013-1.748 6.691-2.9 8.035-3.456 3.82-1.581 4.614-1.856 5.132-1.865.114-.002.37.027.536.162.14.113.178.266.196.375.018.11.04.354.022.548z"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </section>

        </div>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <Link to="/" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors">
            &larr; Back to Homepage
          </Link>
        </div>

      </div>
    </div>
  );
}
