import { useState } from 'react';

const faqs = [
  {
    question: "What exactly does the extension track?",
    answer: "We track: URLs visited, time on each page, scroll depth (engagement), tab switches, and idle time. We never track keystrokes, form inputs, passwords, or page content."
  },
  {
    question: "Is my data private?",
    answer: "Yes. You can use Local-Only Mode where nothing leaves your device. When sync is enabled, data is encrypted and only you can access it. We never sell data."
  },
  {
    question: "How is this different from RescueTime?",
    answer: "RescueTime shows you charts and numbers. We give you an AI-written story of your day in plain English, plus unique metrics like Context Switching Score and Burnout Risk Detection."
  },
  {
    question: "Does it work in Incognito mode?",
    answer: "Only if you explicitly enable it in extension settings. By default, Incognito is not tracked."
  },
  {
    question: "Can I exclude certain websites?",
    answer: "Yes. Add any domain to your ignore list in Settings. Those sites won't be tracked at all."
  },
  {
    question: "How does the AI summary work?",
    answer: "Every night (or on-demand), we send your anonymized activity data to our AI, which writes a personalized summary. The AI never sees your actual page content — only domains, times, and engagement metrics."
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-xl text-gray-600">
            Everything you need to know about FocusLens
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div key={index} className="bg-white rounded-lg border border-gray-200">
              <button
                className="w-full text-left p-6 focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-lg"
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">
                    {faq.question}
                  </h3>
                  <span className="ml-4 flex-shrink-0">
                    <svg
                      className={`w-5 h-5 text-gray-500 transform transition-transform ${
                        openIndex === index ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </div>
              </button>
              {openIndex === index && (
                <div className="px-6 pb-6">
                  <p className="text-gray-600">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}