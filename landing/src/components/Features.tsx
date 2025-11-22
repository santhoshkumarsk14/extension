import { Sparkles, Shuffle, Target, Eye, Clock, Shield } from 'lucide-react';

const features = [
  {
    icon: Sparkles,
    title: "AI-Written Daily Report",
    description: "Every evening, get a friendly 400-word summary of your day. Not charts — actual sentences explaining what you did, what worked, and what didn't."
  },
  {
    icon: Shuffle,
    title: "Context Switching Detection",
    description: "See exactly how often you jump between tabs. Understand when fragmented attention is killing your deep work."
  },
  {
    icon: Target,
    title: "Usefulness Score (0-100)",
    description: "Not just 'productive vs unproductive' — we measure how useful each activity actually was to your goals."
  },
  {
    icon: Eye,
    title: "Focus Score (0-100)",
    description: "Based on session length, interruptions, and sustained attention. Know when you're in flow state."
  },
  {
    icon: Clock,
    title: "Deep Work Sessions",
    description: "AI automatically identifies your focused work periods. See when you achieved flow and what enabled it."
  },
  {
    icon: Shield,
    title: "Privacy-First",
    description: "Keep everything on your device. Enable cloud sync only when you're ready. Your data, your choice."
  }
];

export default function Features() {
  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Why developers, students, and freelancers love FocusLens
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Stop guessing how you spend your time. Get clear, actionable insights that actually help you improve.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4">
                <feature.icon className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {feature.title}
              </h3>
              <p className="text-gray-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}