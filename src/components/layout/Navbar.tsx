import { NavLink } from 'react-router-dom'
import { BarChart2, MessageSquare, Trophy, Bird } from 'lucide-react'

const navItems = [
  { to: '/simulator', label: 'Farm Simulator', icon: BarChart2 },
  { to: '/chatbot', label: 'AI Farm Manager', icon: MessageSquare },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
]

export default function Navbar() {
  return (
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <Bird className="text-green-600" size={28} />
          <span className="font-bold text-xl tracking-tight text-gray-900">
            FlockVest<span className="text-green-600">AI</span>
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-green-50 text-green-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                ].join(' ')
              }
            >
              <Icon size={16} />
              <span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
