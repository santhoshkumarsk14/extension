export default function Problem() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-8">
            Time tracking tools show you data. We show you understanding.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
            <div className="text-center">
              <div className="text-6xl mb-4">📊</div>
              <h3 className="text-xl font-semibold mb-2">Other tools show hours</h3>
              <p className="text-gray-600">They give you raw numbers and confusing charts that don't help you actually improve.</p>
            </div>
            <div className="text-center">
              <div className="text-6xl mb-4">🤖</div>
              <h3 className="text-xl font-semibold mb-2">We explain what was actually useful</h3>
              <p className="text-gray-600">AI analyzes your browsing patterns and tells you what truly moved your goals forward.</p>
            </div>
            <div className="text-center">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold mb-2">We write you a daily story</h3>
              <p className="text-gray-600">Get a personalized narrative of your day in plain English, not just cold statistics.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}