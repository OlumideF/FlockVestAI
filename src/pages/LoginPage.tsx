import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as any)?.from?.pathname || '/simulator'
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      toast.error('Please enter your email and password')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Welcome back! 🌱')
      navigate(from, { replace: true })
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
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm font-medium">Sign in to your farm account</p>
          <div className="flex items-center justify-center gap-3 mt-3 text-xl">
            <span>🐔</span><span>🐐</span><span>🐷</span><span>🐟</span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="amara@example.com" autoComplete="email"
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Password</label>
                <Link to="/forgot-password" className="text-xs text-green-600 font-semibold hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete="current-password"
                  className={inputCls + ' pr-10'}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold rounded-xl py-3 text-sm transition-colors flex items-center justify-center gap-2 mt-2 shadow-sm"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Signing in…</> : '🌱 Sign In'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-green-600 font-bold hover:underline">Create one free</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
