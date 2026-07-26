import { Link } from 'react-router-dom'
import { Bird, BarChart2, MessageSquare, Trophy, ArrowRight, TrendingUp, Shield, Globe } from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: BarChart2,
    title: 'Farm Business Simulator',
    description: 'Model your farm profitability before you invest a single naira. Run scenarios for broilers, layers, goats, pigs, catfish, and quail.',
    color: 'text-green-600',
    bg: 'bg-green-50 dark:bg-green-900/20',
  },
  {
    icon: MessageSquare,
    title: 'AI Farm Manager',
    description: 'Ask our expert AI anything about breeds, diseases, feed formulation, and investment planning. Available 24/7.',
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
  },
  {
    icon: Trophy,
    title: 'Community Leaderboard',
    description: 'See how Africa\'s top farmers are performing. Compete, earn badges, and learn from the best in your region.',
    color: 'text-yellow-600',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
  },
]

const stats = [
  { value: '10,000+', label: 'Farmers Helped' },
  { value: '6', label: 'Farm Types' },
  { value: '40%', label: 'Avg. ROI Improvement' },
  { value: '15+', label: 'African Countries' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Hero */}
      <div className="bg-gradient-to-br from-gray-900 via-green-950 to-gray-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-green-900/40 border border-green-700/50 rounded-full px-4 py-1.5 text-sm text-green-300 mb-8">
              <Bird size={14} />
              <span>AI-Powered Farm Management</span>
            </div>

            <h1 className="text-5xl md:text-6xl font-extrabold mb-6 leading-tight">
              Start Small.{' '}
              <span className="text-green-400">Scale Smart.</span>
            </h1>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-10">
              FlockVestAI gives smallholder farmers in Africa the tools, data, and AI guidance
              to build profitable farms — from day one.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white font-bold rounded-xl px-8 py-4 text-base transition-colors"
              >
                Get Started Free <ArrowRight size={18} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl px-8 py-4 text-base transition-colors border border-white/20"
              >
                Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Stats bar */}
      <div className="bg-green-600">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center text-white">
            {stats.map(s => (
              <div key={s.label}>
                <p className="text-2xl font-extrabold">{s.value}</p>
                <p className="text-sm text-green-100">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
            Everything you need to run a profitable farm
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
            Three powerful tools, one platform. Built for Africa's smallholder farmers.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 hover:shadow-md hover:border-green-300 dark:hover:border-green-700 transition-all"
            >
              <div className={`w-12 h-12 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                <f.icon className={f.color} size={24} />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Why FlockVestAI */}
      <div className="bg-gray-50 dark:bg-gray-900">
        <div className="max-w-6xl mx-auto px-4 py-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
                Built for African farmers, by people who understand the market
              </h2>
              <div className="space-y-4">
                {[
                  { icon: TrendingUp, title: 'Real ROI projections', desc: 'Model multiple scenarios before spending a single naira or cedi.' },
                  { icon: Shield, title: 'Disease & health guidance', desc: 'AI-powered diagnostics and prevention protocols for your specific livestock.' },
                  { icon: Globe, title: 'Multi-currency support', desc: 'View all numbers in USD, NGN, GHS, KES, or UGX.' },
                ].map(item => (
                  <div key={item.title} className="flex gap-4">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center shrink-0">
                      <item.icon className="text-green-600" size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white text-sm">{item.title}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-2xl p-8 text-white">
              <p className="text-lg font-semibold mb-2">Ready to grow your farm?</p>
              <p className="text-green-100 text-sm mb-6">Join thousands of farmers already using FlockVestAI to make smarter decisions.</p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-white text-green-700 font-bold rounded-xl px-6 py-3 text-sm hover:bg-green-50 transition-colors"
              >
                Create Free Account <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} FlockVestAI · Built for Africa's farmers
      </footer>
    </div>
  )
}
