import { Button } from './ui/Button';

export default function CTA() {
  return (
    <section className="py-24 bg-emerald-600">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
          Ready to understand your online time?
        </h2>
        <p className="text-xl text-emerald-100 mb-8">
          Join 10,000+ people who finally know where their day goes
        </p>
        <Button size="lg" className="bg-white text-emerald-600 hover:bg-gray-100 px-8 py-4 text-lg">
          Add to Chrome — Free
        </Button>
        <p className="text-emerald-200 mt-4 text-sm">
          Questions? Contact us at hello@focuslens.app
        </p>
      </div>
    </section>
  );
}