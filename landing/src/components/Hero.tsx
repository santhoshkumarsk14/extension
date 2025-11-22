import { Button } from './ui/Button';
import { Chrome, Sparkles } from 'lucide-react';

export default function Hero() {
  return (
    <section className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      <div className="absolute inset-0 bg-black/20"></div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <div className="text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
            Finally understand how you
            <span className="block text-emerald-400">spend your time online</span>
          </h1>

          <p className="text-xl sm:text-2xl text-slate-300 mb-8 max-w-3xl mx-auto">
            AI-powered browser tracking that explains your day in plain English — not just charts and numbers.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 text-lg">
              <Chrome className="mr-2 h-5 w-5" />
              Add to Chrome — It's Free
            </Button>
            <Button variant="outline" size="lg" className="border-slate-400 text-slate-300 hover:bg-slate-800 px-8 py-4 text-lg">
              <Sparkles className="mr-2 h-5 w-5" />
              See Demo Report
            </Button>
          </div>

          {/* Mock dashboard preview */}
          <div className="relative mx-auto max-w-4xl">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 p-8 shadow-2xl">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-emerald-400">72</div>
                  <div className="text-sm text-slate-400">Usefulness Score</div>
                </div>
                <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-blue-400">65</div>
                  <div className="text-sm text-slate-400">Focus Score</div>
                </div>
                <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-orange-400">34</div>
                  <div className="text-sm text-slate-400">Tab Switches</div>
                </div>
                <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-purple-400">4.3h</div>
                  <div className="text-sm text-slate-400">Total Tracked</div>
                </div>
              </div>
              <div className="bg-slate-700/30 rounded-lg p-4">
                <h3 className="font-semibold mb-2 text-emerald-400">Your Day in Review</h3>
                <p className="text-sm text-slate-300">
                  Today was a solid day of deep work! You spent 2.5 hours coding on GitHub with minimal distractions.
                  Your focus was strongest between 9-11 AM. Consider taking shorter breaks to maintain momentum...
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}