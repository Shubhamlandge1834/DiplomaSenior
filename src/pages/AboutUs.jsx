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
              <p className="text-sm text-gray-700 flex items-center gap-3">
                <strong>Social Media:</strong>{' '}
                <a href="https://instagram.com/diplomaseniors" target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:underline font-semibold">
                  Instagram
                </a>
                <span>•</span>
                <a href="https://t.me/diplomasenior" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-semibold">
                  Telegram Channel
                </a>
              </p>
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
