import React from 'react';
import { Link } from 'react-router-dom';

export default function FeaturesSection() {
  const features = [
    {
      icon: "🏫",
      title: "Explore Colleges",
      description: "Browse through our comprehensive list of diploma engineering colleges across Maharashtra.",
      color: "from-blue-500 to-cyan-500",
      link: "/colleges",
      buttonText: "View Colleges"
    },
    {
      icon: "💺",
      title: "Seat Matrix",
      description: "Check the availability and distribution of seats across various categories for all branches.",
      color: "from-purple-500 to-indigo-500",
      link: "/seat-matrix",
      buttonText: "Check Seats"
    },
    {
      icon: "📊",
      title: "Cutoff Analysis",
      description: "Analyze previous year cutoffs to estimate your admission chances in top institutions.",
      color: "from-rose-500 to-pink-500",
      link: "/courses",
      buttonText: "View Cutoffs"
    },
    {
      icon: "📚",
      title: "Admission Guide",
      description: "Step-by-step guidance for the CAP rounds, document verification, and admission process.",
      color: "from-amber-500 to-orange-500",
      link: "/guide",
      buttonText: "Read Guide"
    },
    {
      icon: "📝",
      title: "Option Form Generator",
      description: "Intelligently generate your DTE option form preferences based on your merit score.",
      color: "from-emerald-500 to-teal-500",
      link: "/about",
      buttonText: "Generate Form",
      // premium: true
    },
    {
      icon: "🤖",
      title: "Smart AI Assistant",
      description: "Chat with our intelligent AI mentor to resolve all your admission and college queries instantly.",
      color: "from-fuchsia-500 to-purple-600",
      link: "/ai",
      buttonText: "Chat with AI",
      // premium: true
    },
    {
      icon: "👥",
      title: "Whatsapp Community Access",
      description: "Interact directly with seniors and alumni of respective colleges to get real-world insights for your college-related queries.",
      color: "from-cyan-500 to-blue-600",
      link: "/colleges",
      buttonText: "Join Community",
      // premium: true
    },
    {
      icon: "🧑‍🏫",
      title: "1:1 Counselling",
      description: "One specialized mentor will be allocated for your personalized guidance and queries.",
      color: "from-rose-500 to-red-500",
      link: "/Subscription",
      buttonText: "Book Session",
      
    }
  ];

  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-6 font-['Outfit']">
            Everything You Need For Admissions
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto font-['Inter'] font-light">
            We provide all the tools and data you need to make an informed decision for your diploma engineering career.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative bg-white rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col h-full overflow-hidden"
            >
              {/* Premium Badge */}
              {feature.premium && (
                <div className="absolute top-4 right-4 bg-gradient-to-r from-yellow-400 to-amber-500 text-white text-[10px] uppercase tracking-wider px-3 py-1 rounded-full font-bold shadow-sm">
                  Premium
                </div>
              )}

              {/* Icon */}
              <div className="w-16 h-16 mb-6 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-3xl shadow-md transform group-hover:scale-110 group-hover:rotate-3 group-hover:bg-blue-600 group-hover:border-blue-600 transition-all duration-300">
                {feature.icon}
              </div>

              {/* Content */}
              <h3 className="text-2xl font-bold text-gray-900 mb-4 font-['Outfit'] group-hover:text-blue-600 transition-colors">
                {feature.title}
              </h3>
              <p className="text-gray-600 leading-relaxed font-['Inter'] font-light mb-8 flex-1">
                {feature.description}
              </p>

              {/* Action Button */}
              <div className="mt-auto">
                <Link
                  to={feature.link}
                  className={`block w-full text-center px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                    feature.premium
                      ? 'bg-purple-50 text-purple-600 hover:bg-blue-600 hover:text-white'
                      : 'bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  {feature.buttonText}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
