import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

const COUNTRIES = [
  'Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'South Africa',
  'Ethiopia', 'Senegal', 'Egypt', 'Cameroon', 'Other',
]

const FARM_TYPES = [
  'Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs',
  'Catfish', 'Quail', 'Not started yet',
]

const FARM_EMOJIS: Record<string, string> = {
  'Broiler Chickens': '🐔',
  'Layers (Egg Farm)': '🥚',
  'Goats': '🐐',
  'Pigs': '🐷',
  'Catfish': '🐟',
  'Quail': '🪶',
  'Not started yet': '🌱',
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [form, setForm] = useState({
    fullName: '', email: '', password: '',
    country: '', farmType: 'Not started yet',
  })

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.fullName || !form.email || !form.password || !form.country) {
      toast.error('Please fill in all fields')
      return
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name: form.fullName,
          country: form.country,
          farm_type: form.farmType,
        },
      },
    })
    setLoading(false)
    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Account created! Welcome to FlockVestAI 🐔')
      navigate('/simulator')
    }
  }

  const inputCls = "w-full border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-green-400 transition-colors"

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-amber-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-900 flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex flex-col items-center gap-2 justify-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-lg mx-auto">
              <svg viewBox="0 0 20 20" fill="none" className="w-8 h-8 text-white" aria-hidden="true">
                <circle cx="13" cy="5.5" r="2.5" fill="currentColor" />
                <path d="M4 16 C4 12 7 9 10 9 C13 9 15 11 15 14 L15 16 Z" fill="currentColor" opacity="0.85" />
                <path d="M10 9 C11 7 13 6 13 8" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </svg>
            </div>
            <span className="font-extrabold text-2xl text-gray-900 dark:text-white">
              FlockVest<span className="text-green-600">AI</span>
            </span>
          </Link>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm font-medium">Create your free farm account</p>
          <div className="flex items-center justify-center gap-3 mt-3 text-xl">
            <span>🐔</span><span>🐐</span><span>🐷</span><span>🐟</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Full Name</label>
              <input
                type="text" value={form.fullName} onChange={e => set('fullName', e.target.value)}
                placeholder="Amara Okafor"
                className={inputCls}
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Email</label>
              <input
                type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="amara@example.com"
                className={inputCls}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)}
                  placeholder="Min. 6 characters"
                  className={inputCls + ' pr-10'}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Country */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Country</label>
              <select
                value={form.country} onChange={e => set('country', e.target.value)}
                className={inputCls}
              >
                <option value="">Select your country…</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Farm Type — pill grid */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Farm Type Interest</label>
              <div className="grid grid-cols-2 gap-2">
                {FARM_TYPES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set('farmType', t)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-semibold transition-all text-left ${
                      form.farmType === t
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300'
                        : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-green-300 dark:hover:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/10'
                    }`}
                  >
                    <span className="text-base">{FARM_EMOJIS[t]}</span>
                    <span className="leading-tight">{t.replace(' (Egg Farm)', '')}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold rounded-xl py-3 text-sm transition-colors flex items-center justify-center gap-2 mt-2 shadow-sm"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Creating account…</> : '🚀 Create Free Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-green-600 font-bold hover:underline">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
