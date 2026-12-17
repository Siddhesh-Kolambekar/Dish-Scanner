import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ABOUT_TABS,
  FAQ_ITEMS,
  FEATURES,
  HOW_IT_WORKS_STEPS,
  TECHNICAL_DETAILS,
} from "./about-content";
import { PATHS } from "../../app/paths";

function FeatureCard({ icon: Icon, title, description, highlights }) {
  return (
    <div className="group bg-white rounded-xl p-8 shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <div className="mb-6">
        <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-600 transition-colors duration-300">
          <Icon className="w-8 h-8 text-blue-600 group-hover:text-white" />
        </div>
      </div>
      <h2 className="text-2xl font-semibold mb-4">{title}</h2>
      <p className="text-gray-600 leading-relaxed">{description}</p>
      <ul className="mt-4 space-y-2 text-gray-600">
        {highlights.map(({ icon: HighlightIcon, text }) => (
          <li key={text} className="flex items-center space-x-2">
            <HighlightIcon className="w-4 h-4 text-blue-600" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HowItWorks() {
  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-semibold mb-4">How It Works</h2>
      <p className="text-gray-600 mb-4">
        Our Smart Calorie Tracker allows you to instantly calculate and track
        the calorie content of your meals with just a QR code scan. Here&apos;s
        how it works:
      </p>
      <ol className="space-y-4 text-gray-600">
        {HOW_IT_WORKS_STEPS.map(({ icon: Icon, label, text }) => (
          <li key={label} className="flex items-center space-x-2">
            <Icon className="w-6 h-6 text-blue-600" />
            <span>
              <strong>{label}</strong> {text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TechnicalOverview() {
  return (
    <div className="bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-3xl font-semibold mb-4">Technical Overview</h2>
      <p className="text-gray-600">
        Our Smart Calorie Tracker app is built using modern technologies to
        ensure reliability, scalability, and ease of use. Here&apos;s a brief
        overview of the technical aspects:
      </p>
      <ul className="space-y-4 text-gray-600">
        {TECHNICAL_DETAILS.map(({ label, text }) => (
          <li key={label}>
            <strong>{label}</strong> {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Faq({ expandedIndex, onToggle }) {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {FAQ_ITEMS.map((item, index) => {
        const isExpanded = expandedIndex === index;

        return (
          <div
            key={index}
            className="bg-white rounded-lg shadow-md overflow-hidden"
          >
            <button
              onClick={() => onToggle(isExpanded ? null : index)}
              className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-50"
            >
              <span className="font-medium">{item.question}</span>
              <ChevronDown
                className={`w-5 h-5 text-gray-500 transition-transform duration-300
                      ${isExpanded ? "transform rotate-180" : ""}`}
              />
            </button>
            <div
              className={`px-6 transition-all duration-300 ease-in-out
                    ${
                      isExpanded
                        ? "max-h-48 py-4 opacity-100"
                        : "max-h-0 py-0 opacity-0"
                    }`}
            >
              <p className="text-gray-600">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FeaturesGrid() {
  return (
    <div className="grid  md:grid-cols-2 lg:grid-cols-3 gap-8">
      {FEATURES.map((feature) => (
        <FeatureCard key={feature.title} {...feature} />
      ))}
    </div>
  );
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const AboutPage = () => {
  const [activeTab, setActiveTab] = useState("features");
  // Kept here so the open answer survives switching tabs.
  const [expandedFaq, setExpandedFaq] = useState(null);
  const navigate = useNavigate();

  return (
    <div className=" mt-1 min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-24 overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.2] bg-grid-white/[0.2]" />
        <div className="container mx-auto px-4 relative">
          <h1 className="text-5xl font-bold mb-6 leading-tight">
            Smart Calorie Tracker
            <span className="block text-blue-200">
              Powered by QR Technology
            </span>
          </h1>
          <p className="text-xl opacity-90 max-w-2xl leading-relaxed">
            Transform your dining experience with instant nutritional insights.
            Our advanced QR scanning technology puts detailed calorie
            information at your fingertips, making healthy choices effortless.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className=" bg-orange-50 shadow-md sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex space-x-6 overflow-x-auto">
            {ABOUT_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-2 font-medium transition-colors duration-300 border-b-2 whitespace-nowrap
                  ${
                    activeTab === tab
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-gray-600 hover:text-blue-600"
                  }`}
              >
                {capitalize(tab)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className=" bg-orange-50  container mx-auto px-4 py-16 ">
        {activeTab === "features" && <FeaturesGrid />}
        {activeTab === "how it works" && <HowItWorks />}
        {activeTab === "technical" && <TechnicalOverview />}
        {activeTab === "faq" && (
          <Faq expandedIndex={expandedFaq} onToggle={setExpandedFaq} />
        )}
      </div>

      {/* Footer CTA */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of users who are already tracking their nutrition
            smarter.
          </p>
          <button
            className="bg-white text-blue-600 px-8 py-3 rounded-lg font-medium hover:bg-blue-50 transition-colors duration-300"
            onClick={() => navigate(PATHS.SIGNUP)}
          >
            Register Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
