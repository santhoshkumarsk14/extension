export default function SampleReport() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            See what your daily report looks like
          </h2>
          <p className="text-xl text-gray-600">
            No more confusing charts. Get clear, actionable insights.
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-8 border">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-emerald-600">72</div>
              <div className="text-sm text-gray-600">Usefulness Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">65</div>
              <div className="text-sm text-gray-600">Focus Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">34</div>
              <div className="text-sm text-gray-600">Tab Switches</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">4.3h</div>
              <div className="text-sm text-gray-600">Total Tracked</div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 mb-6">
            <h3 className="font-semibold text-lg mb-3 text-emerald-600">Your Day in Review</h3>
            <p className="text-gray-700 leading-relaxed">
              Today was a productive day overall! You spent 2.5 hours deeply focused on coding GitHub,
              which was your most useful activity. Your focus was strongest between 9-11 AM when you
              achieved a solid flow state. However, you had 34 tab switches throughout the day,
              which might be fragmenting your attention. Consider batching similar tasks together
              and using website blockers during your peak focus hours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Most Useful Today</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>github.com</span>
                  <span className="text-emerald-600">2.5h</span>
                </div>
                <div className="flex justify-between">
                  <span>stackoverflow.com</span>
                  <span className="text-emerald-600">45m</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Most Time Spent</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>twitter.com</span>
                  <span className="text-orange-600">1.2h</span>
                </div>
                <div className="flex justify-between">
                  <span>youtube.com</span>
                  <span className="text-orange-600">52m</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}