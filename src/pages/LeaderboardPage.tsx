import { useState } from 'react'
import { Trophy, TrendingUp, MapPin, Bird, Filter } from 'lucide-react'

interface Farmer {
  rank: number
  name: string
  location: string
  farmType: string
  roi: number
  revenue: number
  stock: number
  joined: string
  badge: 'gold' | 'silver' | 'bronze' | null
}

const FARMERS: Farmer[] = [
  { rank: 1,  name: 'Amara Okafor',    location: 'Lagos, NG',      farmType: 'Broiler Chickens',  roi: 42, revenue: 28400, stock: 2000, joined: 'Jan 2023',  badge: 'gold'   },
  { rank: 2,  name: 'Kwame Asante',    location: 'Accra, GH',      farmType: 'Layers (Egg Farm)', roi: 38, revenue: 22100, stock: 1500, joined: 'Mar 2023',  badge: 'silver' },
  { rank: 3,  name: 'Fatima Hassan',   location: 'Abuja, NG',      farmType: 'Goats',             roi: 35, revenue: 19500, stock: 120,  joined: 'Feb 2023',  badge: 'bronze' },
  { rank: 4,  name: 'Chidi Nwosu',     location: 'Enugu, NG',      farmType: 'Pigs',              roi: 31, revenue: 17200, stock: 80,   joined: 'Jun 2023',  badge: null     },
  { rank: 5,  name: 'Nia Mwangi',      location: 'Nairobi, KE',    farmType: 'Broiler Chickens',  roi: 29, revenue: 15800, stock: 1200, joined: 'Apr 2023',  badge: null     },
  { rank: 6,  name: 'Kofi Mensah',     location: 'Kumasi, GH',     farmType: 'Layers (Egg Farm)', roi: 27, revenue: 13600, stock: 900,  joined: 'Jul 2023',  badge: null     },
  { rank: 7,  name: 'Adaeze Eze',      location: 'Port Harcourt',  farmType: 'Goats',             roi: 25, revenue: 12400, stock: 90,   joined: 'May 2023',  badge: null     },
  { rank: 8,  name: 'Tariq Al-Sayed',  location: 'Cairo, EG',      farmType: 'Broiler Chickens',  roi: 23, revenue: 11200, stock: 800,  joined: 'Aug 2023',  badge: null     },
  { rank: 9,  name: 'Lupita Wambui',   location: 'Kampala, UG',    farmType: 'Pigs',              roi: 21, revenue: 9800,  stock: 55,   joined: 'Sep 2023',  badge: null     },
  { rank: 10, name: 'Ibrahim Diallo',  location: 'Dakar, SN',      farmType: 'Broiler Chickens',  roi: 18, revenue: 8300,  stock: 600,  joined: 'Oct 2023',  badge: null     },
]

const BADGE_STYLES: Record<string, string> = {
  gold:   'bg-yellow-50 border-yellow-300 text-yellow-700',
  silver: 'bg-gray-50 border-gray-300 text-gray-600',
  bronze: 'bg-orange-50 border-orange-300 text-orange-700',
}

const BADGE_LABELS: Record<string, string> = {
  gold: '🥇', silver: '🥈', bronze: '🥉',
}

const FARM_FILTERS = ['All', 'Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs']

export default function LeaderboardPage() {
  const [filter, setFilter] = useState('All')
  const [sortBy, setSortBy] = useState<'roi' | 'revenue'>('roi')

  const filtered = FARMERS
    .filter(f => filter === 'All' || f.farmType === filter)
    .sort((a, b) => b[sortBy] - a[sortBy])
    .map((f, i) => ({ ...f, displayRank: i + 1 }))

  const topThree = FARMERS.sort((a, b) => b.roi - a.roi).slice(0, 3)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Trophy className="text-yellow-500" size={32} />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Community Leaderboard</h1>
          <p className="text-sm text-gray-500">Top-performing FlockVestAI farmers — ranked by ROI &amp; revenue</p>
        </div>
      </div>

      {/* Top 3 podium */}
      <div className="grid grid-cols-3 gap-4">
        {[topThree[1], topThree[0], topThree[2]].map((f, i) => {
          const positions = [2, 1, 3]
          const heights = ['h-28', 'h-36', 'h-24']
          const pos = positions[i]
          return (
            <div key={f.rank} className="flex flex-col items-center gap-2">
              <div className="text-center">
                <p className="font-semibold text-gray-900 text-sm">{f.name}</p>
                <p className="text-xs text-gray-500">{f.farmType}</p>
                <p className="text-sm font-bold text-green-700">{f.roi}% ROI</p>
              </div>
              <div className={`w-full ${heights[i]} rounded-t-xl flex items-end justify-center pb-3 font-bold text-white text-xl ${pos === 1 ? 'bg-yellow-400' : pos === 2 ? 'bg-gray-300' : 'bg-orange-300'}`}>
                {BADGE_LABELS[f.badge!] ?? `#${pos}`}
              </div>
            </div>
          )
        })}
      </div>

      {/* Filter + sort bar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={15} className="text-gray-400" />
          {FARM_FILTERS.map(ft => (
            <button
              key={ft}
              onClick={() => setFilter(ft)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                filter === ft
                  ? 'bg-green-600 text-white border-green-600'
                  : 'text-gray-600 border-gray-200 hover:border-green-400 hover:text-green-700'
              }`}
            >
              {ft}
            </button>
          ))}
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value as 'roi' | 'revenue')}
          className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="roi">Sort by ROI</option>
          <option value="revenue">Sort by Revenue</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3 w-12">#</th>
                <th className="px-5 py-3">Farmer</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Farm Type</th>
                <th className="px-5 py-3 text-right">Stock</th>
                <th className="px-5 py-3 text-right">Revenue</th>
                <th className="px-5 py-3 text-right">ROI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(f => (
                <tr key={f.rank} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4 font-medium text-gray-400">
                    {f.badge
                      ? <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-base ${BADGE_STYLES[f.badge]}`}>{BADGE_LABELS[f.badge]}</span>
                      : <span className="text-gray-400">#{f.displayRank}</span>
                    }
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900">{f.name}</p>
                    <p className="text-xs text-gray-400">Joined {f.joined}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="flex items-center gap-1 text-gray-600">
                      <MapPin size={12} className="text-gray-400" />{f.location}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="flex items-center gap-1.5 text-gray-600">
                      <Bird size={13} className="text-green-500" />{f.farmType}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right text-gray-700">{f.stock.toLocaleString()}</td>
                  <td className="px-5 py-4 text-right font-medium text-gray-900">${f.revenue.toLocaleString()}</td>
                  <td className="px-5 py-4 text-right">
                    <span className={`inline-flex items-center gap-1 font-bold ${f.roi >= 30 ? 'text-green-700' : f.roi >= 20 ? 'text-blue-600' : 'text-gray-600'}`}>
                      <TrendingUp size={13} />{f.roi}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-400 bg-gray-50">
          Showing {filtered.length} of {FARMERS.length} farmers · Rankings update daily
        </div>
      </div>
    </div>
  )
}
