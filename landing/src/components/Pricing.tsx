import { useState } from 'react';
import { Button } from './ui/Button';
import { Check, X } from 'lucide-react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Perfect for getting started',
    features: [
      { text: 'Basic activity tracking', included: true },
      { text: '7-day history', included: true },
      { text: 'Daily usefulness score', included: true },
      { text: 'Focus score', included: true },
      { text: 'Context switching count', included: true },
      { text: 'Top domains list', included: true },
      { text: 'AI daily summaries', included: false },
      { text: 'Deep work detection', included: false },
      { text: 'Weekly insights', included: false },
      { text: 'Export reports', included: false }
    ],
    cta: 'Start Free',
    popular: false
  },
  {
    name: 'Pro',
    price: '$5',
    period: 'month',
    description: 'Unlock the full power of AI insights',
    features: [
      { text: 'Everything in Free', included: true },
      { text: 'AI daily summary (400-700 words)', included: true },
      { text: 'Deep work session detection', included: true },
      { text: 'Distraction timeline', included: true },
      { text: 'Tomorrow\'s improvement plan', included: true },
      { text: 'Weekly AI insights', included: true },
      { text: 'Burnout risk detection', included: true },
      { text: 'Optimal focus window discovery', included: true },
      { text: 'Unlimited history', included: true },
      { text: 'PDF export', included: true }
    ],
    cta: 'Start 7-Day Free Trial',
    popular: true
  }
];

export default function Pricing() {
  const [isYearly, setIsYearly] = useState(false);

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Start free, upgrade when you're ready
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center space-x-4 mb-8">
            <span className={!isYearly ? 'text-gray-900 font-medium' : 'text-gray-500'}>
              Monthly
            </span>
            <button
              onClick={() => setIsYearly(!isYearly)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isYearly ? 'bg-emerald-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isYearly ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={isYearly ? 'text-gray-900 font-medium' : 'text-gray-500'}>
              Yearly
              <span className="ml-2 text-sm text-emerald-600 font-medium">Save 20%</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl border p-8 ${
                plan.popular
                  ? 'border-emerald-200 bg-emerald-50 shadow-lg'
                  : 'border-gray-200 bg-white'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-emerald-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">
                    {plan.name === 'Pro' && isYearly ? '$48' : plan.price}
                  </span>
                  <span className="text-gray-600">
                    /{plan.name === 'Pro' && isYearly ? 'year' : plan.period}
                  </span>
                </div>
                <p className="text-gray-600">{plan.description}</p>
              </div>

              <ul className="space-y-4 mb-8">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-center">
                    {feature.included ? (
                      <Check className="h-5 w-5 text-emerald-500 mr-3 flex-shrink-0" />
                    ) : (
                      <X className="h-5 w-5 text-gray-400 mr-3 flex-shrink-0" />
                    )}
                    <span className={feature.included ? 'text-gray-900' : 'text-gray-500'}>
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full ${
                  plan.popular
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-gray-900 hover:bg-gray-800 text-white'
                }`}
                size="lg"
              >
                {plan.cta}
              </Button>

              {plan.name === 'Pro' && (
                <p className="text-xs text-gray-500 text-center mt-4">
                  No credit card required for trial
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}