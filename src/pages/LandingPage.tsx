import { Link } from 'react-router-dom'
import { BarChart2, MessageSquare, Trophy, ArrowRight, TrendingUp, Shield, Globe } from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: BarChart2,
    emoji: '📊',
    title: 'Farm Business Simulator',
    description: 'Model your farm profitability before you invest a single naira. Run scenarios for broilers, layers, goats, pigs, catfish, and quail.',
    color: 'text-green-700',
    bg: 'bg-green-100 dark:bg-green-900/30',
    border: 'border-green-200 dark:border-green-700',
  },
  {
    icon: MessageSquare,
    emoji: '🤖',
    title: 'AI Farm Manager',
    description: 'Ask our expert AI anything about breeds, diseases, feed formulation, and investment planning. Available 24/7.',
    color: 'text-blue-700',
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    border: 'border-blue-200 dark:border-blue-700',
  },
  {
    icon: Trophy,
    emoji: '🏆',
    title: 'Community Leaderboard',
    description: 'See how top farmers around the world are performing. Compete, earn badges, and learn from the best in your region.',
    color: 'text-amber-700',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    border: 'border-amber-200 dark:border-amber-700',
  },
]

const stats = [
  { value: '10,000+', label: 'Farmers Helped', emoji: '👨‍🌾' },
  { value: '6', label: 'Farm Types', emoji: '🐔' },
  { value: '40%', label: 'Avg. ROI Improvement', emoji: '📈' },
  { value: '30+', label: 'Countries & Regions', emoji: '🌍' },
]

const livestockIcons = ['🐔', '🐐', '🐷', '🐟', '🥚', '🪶']

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-green-950 via-green-900 to-gray-900 text-white">
        {/* Decorative livestock icons */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden opacity-[0.07]" aria-hidden="true">
          {livestockIcons.map((icon, i) => (
            <span
              key={i}
              className="absolute text-6xl"
              style={{
                top: `${[15, 55, 80, 20, 65, 40][i]}%`,
                left: `${[5, 12, 85, 92, 50, 70][i]}%`,
                transform: `rotate(${[-10, 15, -5, 20, -15, 10][i]}deg)`,
              }}
            >{icon}</span>
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-green-800/50 border border-green-600/50 rounded-full px-4 py-1.5 text-sm text-green-300 mb-8 font-semibold">
              <span>🌾</span>
              <span>AI-Powered Livestock & Farm Management</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold mb-4 sm:mb-6 leading-tight tracking-tight">
              Start Small.{' '}
              <span className="text-green-400">Scale Smart.</span>
            </h1>
            <p className="text-base sm:text-xl text-green-100 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed px-2">
              FlockVestAI gives smallholder and first-time farmers worldwide the tools, data, and AI guidance
              to build profitable farms — from day one.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center px-4 sm:px-0">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white font-extrabold rounded-2xl px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base transition-colors shadow-lg"
              >
                Get Started Free <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base transition-colors border-2 border-white/20"
              >
                Sign In
              </Link>
            </div>

            {/* Livestock emoji row */}
            <div className="flex items-center justify-center gap-3 sm:gap-4 mt-8 sm:mt-12 text-2xl sm:text-3xl">
              {livestockIcons.map((icon, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  className="hover:scale-125 transition-transform cursor-default"
                >
                  {icon}
                </motion.span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Stats bar ────────────────────────────────────────────────────── */}
      <div className="bg-green-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center text-white">
            {stats.map(s => (
              <div key={s.label} className="space-y-1">
                <p className="text-2xl">{s.emoji}</p>
                <p className="text-2xl font-extrabold">{s.value}</p>
                <p className="text-sm text-green-100 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-amber-600 dark:text-amber-400 text-sm font-bold uppercase tracking-widest mb-3">What We Offer</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-3">
            Everything you need to run a profitable farm
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto leading-relaxed">
            Three powerful tools, one platform. Built for smallholder and first-time farmers globally.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className={`bg-white dark:bg-gray-800 border-2 ${f.border} rounded-2xl p-6 hover:shadow-lg transition-all flex flex-col`}
            >
              <div className={`w-14 h-14 rounded-2xl ${f.bg} flex items-center justify-center mb-4 text-2xl shrink-0`}>
                {f.emoji}
              </div>
              <h3 className="font-extrabold text-gray-900 dark:text-white text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed flex-1">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ── Why FlockVestAI ───────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-gray-50 to-green-50 dark:from-gray-900 dark:to-green-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="grid md:grid-cols-2 xl:grid-cols-[1fr_480px] gap-10 sm:gap-12 items-center">
            <div>
              <p className="text-amber-600 dark:text-amber-400 text-sm font-bold uppercase tracking-widest mb-4">Why FlockVestAI</p>
              <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-6 leading-tight">
                Built for farmers worldwide, by people who understand the market
              </h2>
              <div className="space-y-5">
                {[
                  { icon: TrendingUp, emoji: '📈', title: 'Real ROI projections', desc: 'Model multiple scenarios before spending a cent, naira, rupee, or real.' },
                  { icon: Shield, emoji: '🩺', title: 'Disease & health guidance', desc: 'AI-powered diagnostics and prevention protocols for your specific livestock.' },
                  { icon: Globe, emoji: '🌍', title: 'Multi-currency support', desc: 'View all numbers in USD, GBP, EUR, NGN, GHS, KES, INR, BRL, PHP, IDR, AUD, CAD and more.' },
                ].map(item => (
                  <div key={item.title} className="flex gap-4">
                    <div className="w-11 h-11 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center shrink-0 text-xl">
                      {item.emoji}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">{item.title}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA card */}
            <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-2xl p-8 text-white relative overflow-hidden">
              {/* Decorative */}
              <div className="absolute -top-4 -right-4 text-8xl opacity-10" aria-hidden="true">🐔</div>
              <div className="relative">
                <p className="text-lg font-bold mb-2">Ready to grow your farm?</p>
                <p className="text-green-100 text-sm mb-6 leading-relaxed">
                  Join thousands of farmers from over 30 countries already using FlockVestAI to make smarter decisions.
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 bg-white text-green-700 font-extrabold rounded-xl px-6 py-3 text-sm hover:bg-green-50 transition-colors shadow-md"
                >
                  Create Free Account <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t-2 border-green-100 dark:border-green-900/30 bg-white dark:bg-gray-900 py-8 text-center">
        <p className="text-sm text-gray-400 dark:text-gray-500">
          © {new Date().getFullYear()} <span className="text-green-600 font-bold">FlockVestAI</span>
          <span className="mx-2 text-amber-500">·</span>
          Built for farmers worldwide
        </p>
      </footer>
    </div>
  )
}
