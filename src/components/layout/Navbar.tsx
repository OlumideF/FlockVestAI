import { useState, useRef, useEffect } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { BarChart2, MessageSquare, Trophy, Sun, Moon, Menu, X, User, ChevronDown, LogOut, Settings, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/simulator', label: 'Farm Simulator', icon: BarChart2 },
  { to: '/chatbot', label: 'AI Farm Manager', icon: MessageSquare },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
]

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem('darkMode')
    return stored ? stored === 'true' : false
  })

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('darkMode', String(dark))
  }, [dark])

  return [dark, setDark] as const
}

export default function Navbar() {
  const { user, profile, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [dark, setDark] = useDarkMode()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function handleSignOut() {
    await signOut()
    toast.success('Signed out successfully')
    navigate('/')
    setDropOpen(false)
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() ?? 'U'

  return (
    <header className="bg-white dark:bg-gray-900 border-b-2 border-green-100 dark:border-green-900/40 shadow-sm sticky top-0 z-50 px-safe">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">

        {/* Brand */}
        <Link to={user ? '/simulator' : '/'} className="flex items-center gap-2 sm:gap-2.5 shrink-0 group min-w-0">
          {/* Livestock brand mark */}
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow shrink-0">
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5 text-white" aria-hidden="true">
              {/* Simple stylised chicken / bird silhouette */}
              <circle cx="13" cy="5.5" r="2.5" fill="currentColor" />
              <path d="M4 16 C4 12 7 9 10 9 C13 9 15 11 15 14 L15 16 Z" fill="currentColor" opacity="0.85" />
              <path d="M10 9 C11 7 13 6 13 8" stroke="currentColor" strokeWidth="1.2" fill="none" />
              <ellipse cx="7" cy="15.5" rx="3" ry="1" fill="currentColor" opacity="0.4" />
            </svg>
          </div>
          <div className="leading-none min-w-0">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-gray-900 dark:text-white truncate block">
              FlockVest<span className="text-green-600">AI</span>
            </span>
            <p className="text-[9px] tracking-widest uppercase text-amber-600 dark:text-amber-400 font-semibold leading-none mt-0.5 hidden sm:block">
              Livestock Intelligence
            </p>
          </div>
        </Link>

        {/* Desktop nav */}
        {user && (
          <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-1.5 lg:gap-2 px-3 lg:px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-150 whitespace-nowrap',
                    isActive
                      ? 'bg-green-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400',
                  ].join(' ')
                }
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right side */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Dark mode toggle */}
          <button
            onClick={() => setDark(!dark)}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Toggle dark mode"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {user ? (
            <div className="relative" ref={dropRef}>
              <button
                onClick={() => setDropOpen(!dropOpen)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                  {initials}
                </div>
                <span className="hidden sm:block text-sm font-semibold text-gray-700 dark:text-gray-200 max-w-[120px] truncate">
                  {profile?.full_name || user.email}
                </span>
                <ChevronDown size={13} className={`text-gray-400 hidden sm:block transition-transform ${dropOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropOpen && (
                <div className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl py-1.5 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-green-50 dark:bg-green-900/20">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{profile?.full_name}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setDropOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <User size={15} className="text-green-600" /> My Profile
                  </Link>
                  <Link
                    to="/simulator"
                    onClick={() => setDropOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Settings size={15} className="text-green-600" /> My Farm
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setDropOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
                    >
                      <ShieldCheck size={15} /> Admin Dashboard
                    </Link>
                  )}
                  <div className="border-t border-gray-100 dark:border-gray-700 mt-1 pt-1">
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-green-700 dark:hover:text-green-400 px-3 py-2 rounded-xl hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-bold bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl transition-colors shadow-sm"
              >
                Get Started Free
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          {user && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav drawer */}
      {user && mobileOpen && (
        <div className="md:hidden border-t-2 border-green-100 dark:border-green-900/40 bg-white dark:bg-gray-900 px-4 py-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-green-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400',
                ].join(' ')
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  )
}
