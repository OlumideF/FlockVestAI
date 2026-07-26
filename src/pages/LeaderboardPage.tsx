import { useState, useEffect, useCallback } from 'react'
import { Trophy, TrendingUp, MapPin, Bird, Filter, RefreshCw, Edit3, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeaderEntry {
  id: string
  user_id: string
  farm_type: string
  stock_count: number
  revenue: number
  roi_percentage: number
  location: string
  updated_at: string
  profiles: {
    full_name: string
    country: string
    joined_at: string
  } | null
}

function getBadges(entry: LeaderEntry, rank: number): string[] {
  const badges: string[] = ['🌱']
  if (Number(entry.roi_percentage) > 20) badges.push('📈')
  if (rank <= 3) badges.push('🏆')
  if (Number(entry.revenue) > 10000) badges.push('💰')
  return badges
}

const FARM_FILTERS = ['All', 'Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs', 'Catfish', 'Quail']
const COUNTRIES = ['All', 'Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'South Africa', 'Ethiopia', 'Senegal', 'Egypt', 'Other']

function SkeletonRow() {
  return (
    <tr>
      {[...Array(7)].map((_, i) => (
        <td key={i} className="px-5 py-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  )
}

// ─── Update Modal ─────────────────────────────────────────────────────────────

function UpdateModal({ onClose, onSaved, existing }: {
  onClose: () => void
  onSaved: () => void
  existing: LeaderEntry | null
}) {
  const { user, profile } = useAuth()
  const [farmType, setFarmType] = useState(existing?.farm_type ?? profile?.farm_type ?? 'Broiler Chickens')
  const [stockCount, setStockCount] = useState(existing?.stock_count ?? 0)
  const [revenue, setRevenue] = useState(existing?.revenue ?? 0)
  const [roiPct, setRoiPct] = useState(existing?.roi_percentage ?? 0)
  const [location, setLocation] = useState(existing?.location ?? (profile ? `${profile.country}` : ''))
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!user) return
    setSaving(true)
    const payload = { user_id: user.id, farm_type: farmType, stock_count: stockCount, revenue, roi_percentage: roiPct, location, updated_at: new Date().toISOString() }
    const { error } = existing
      ? await supabase.from('leaderboard_entries').update(payload).eq('user_id', user.id)
      : await supabase.from('leaderboard_entries').upsert(payload, { onConflict: 'user_id' })
    setSaving(false)
    if (error) { toast.error('Failed to save: ' + error.message); return }
    toast.success('Leaderboard stats updated! 🏆')
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-md shadow-xl"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-gray-900 dark:text-white">Update My Farm Stats</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X size={18} /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Farm Type</label>
            <select value={farmType} onChange={e => setFarmType(e.target.value)}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
              {FARM_FILTERS.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Current Stock Count</label>
            <input type="number" min={0} value={stockCount} onChange={e => setStockCount(Number(e.target.value))}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Total Revenue Earned (USD)</label>
            <input type="number" min={0} value={revenue} onChange={e => setRevenue(Number(e.target.value))}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">ROI (%)</label>
            <input type="number" min={0} step={0.1} value={roiPct} onChange={e => setRoiPct(Number(e.target.value))}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Location (City, Country)</label>
            <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="Lagos, NG"
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <button onClick={save} disabled={saving}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-xl py-3 text-sm transition-colors">
            {saving ? 'Saving…' : 'Save to Leaderboard'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function LeaderboardPage() {
  const { user } = useAuth()
  const [entries, setEntries] = useState<LeaderEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [countryFilter, setCountryFilter] = useState('All')
  const [sortBy, setSortBy] = useState<'roi_percentage' | 'revenue'>('roi_percentage')
  const [showModal, setShowModal] = useState(false)
  const [myEntry, setMyEntry] = useState<LeaderEntry | null>(null)

  const loadEntries = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .select(`*, profiles(full_name, country, joined_at)`)
      .order(sortBy, { ascending: false })
      .limit(50)

    if (!error && data) {
      setEntries(data as LeaderEntry[])
      if (user) {
        const mine = (data as LeaderEntry[]).find(e => e.user_id === user.id) ?? null
        setMyEntry(mine)
      }
    }
    setLoading(false)
  }, [sortBy, user])

  useEffect(() => { loadEntries() }, [loadEntries])

  const filtered = entries
    .filter(e => filter === 'All' || e.farm_type === filter)
    .filter(e => {
      if (countryFilter === 'All') return true
      return e.profiles?.country === countryFilter || e.location.includes(countryFilter)
    })

  // My rank among full unfiltered list
  const myRank = entries.findIndex(e => e.user_id === user?.id) + 1

  const topThree = entries.slice(0, 3)

  const podiumOrder = topThree.length === 3
    ? [topThree[1], topThree[0], topThree[2]]
    : topThree

  const heights = ['h-28', 'h-36', 'h-24']
  const podiumColors = ['bg-gray-300 dark:bg-gray-500', 'bg-yellow-400', 'bg-orange-300']
  const podiumPos = [2, 1, 3]

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Trophy className="text-yellow-500" size={32} />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Community Leaderboard</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Top-performing FlockVestAI farmers — ranked by ROI &amp; revenue</p>
          </div>
        </div>
        {user && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
          >
            <Edit3 size={14} /> Update My Farm Stats
          </button>
        )}
      </div>

      {/* My rank banner */}
      {user && myEntry && myRank > 0 && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-sm">
              #{myRank}
            </div>
            <div>
              <p className="font-semibold text-green-800 dark:text-green-200 text-sm">Your Leaderboard Position</p>
              <p className="text-xs text-green-600 dark:text-green-400">{myEntry.farm_type} · {myEntry.location}</p>
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <div className="text-center">
              <p className="font-bold text-green-800 dark:text-green-200">{Number(myEntry.roi_percentage).toFixed(1)}%</p>
              <p className="text-xs text-green-600 dark:text-green-400">ROI</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-green-800 dark:text-green-200">${Number(myEntry.revenue).toLocaleString()}</p>
              <p className="text-xs text-green-600 dark:text-green-400">Revenue</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-green-800 dark:text-green-200">{myEntry.stock_count.toLocaleString()}</p>
              <p className="text-xs text-green-600 dark:text-green-400">Stock</p>
            </div>
          </div>
        </div>
      )}

      {/* Top 3 podium */}
      {!loading && topThree.length >= 3 && (
        <div className="grid grid-cols-3 gap-4">
          {podiumOrder.map((f, i) => (
            <div key={f.id} className="flex flex-col items-center gap-2">
              <div className="text-center">
                <p className="font-semibold text-gray-900 dark:text-white text-sm">{f.profiles?.full_name ?? 'Farmer'}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{f.farm_type}</p>
                <p className="text-sm font-bold text-green-700 dark:text-green-400">{Number(f.roi_percentage).toFixed(1)}% ROI</p>
              </div>
              <div className={`w-full ${heights[i]} rounded-t-xl flex items-end justify-center pb-3 font-bold text-white text-xl ${podiumColors[i]}`}>
                {podiumPos[i] === 1 ? '🥇' : podiumPos[i] === 2 ? '🥈' : '🥉'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter + sort bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <Filter size={15} className="text-gray-400 dark:text-gray-500" />
          {FARM_FILTERS.map(ft => (
            <button
              key={ft}
              onClick={() => setFilter(ft)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                filter === ft
                  ? 'bg-green-600 text-white border-green-600'
                  : 'text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-green-400 hover:text-green-700 dark:hover:text-green-400'
              }`}
            >
              {ft}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-gray-400 dark:text-gray-500" />
            <select
              value={countryFilter}
              onChange={e => setCountryFilter(e.target.value)}
              className="text-xs border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="roi_percentage">Sort by ROI</option>
              <option value="revenue">Sort by Revenue</option>
            </select>
            <button onClick={loadEntries} className="text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400 transition-colors" title="Refresh">
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-5 py-3 w-12">#</th>
                <th className="px-5 py-3">Farmer</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Farm Type</th>
                <th className="px-5 py-3 text-right">Stock</th>
                <th className="px-5 py-3 text-right">Revenue</th>
                <th className="px-5 py-3 text-right">ROI</th>
                <th className="px-5 py-3">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-gray-400 dark:text-gray-500 text-sm">
                    No farmers found. Be the first to add your farm stats!
                  </td>
                </tr>
              ) : (
                filtered.map((f, idx) => {
                  const rank = idx + 1
                  const isMe = f.user_id === user?.id
                  const badges = getBadges(f, rank)
                  return (
                    <tr
                      key={f.id}
                      className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${isMe ? 'bg-green-50 dark:bg-green-900/20' : ''}`}
                    >
                      <td className="px-5 py-4 font-medium text-gray-400 dark:text-gray-500">
                        {rank <= 3
                          ? <span className="text-lg">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
                          : <span>#{rank}</span>
                        }
                      </td>
                      <td className="px-5 py-4">
                        <p className={`font-semibold ${isMe ? 'text-green-700 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
                          {f.profiles?.full_name ?? 'Anonymous Farmer'} {isMe && '(You)'}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          {f.profiles?.joined_at
                            ? `Joined ${new Date(f.profiles.joined_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`
                            : ''}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                          <MapPin size={12} className="text-gray-400 dark:text-gray-500" />{f.location}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                          <Bird size={13} className="text-green-500" />{f.farm_type}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-gray-700 dark:text-gray-200">{Number(f.stock_count).toLocaleString()}</td>
                      <td className="px-5 py-4 text-right font-medium text-gray-900 dark:text-white">${Number(f.revenue).toLocaleString()}</td>
                      <td className="px-5 py-4 text-right">
                        <span className={`inline-flex items-center gap-1 font-bold ${Number(f.roi_percentage) >= 30 ? 'text-green-700 dark:text-green-400' : Number(f.roi_percentage) >= 20 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300'}`}>
                          <TrendingUp size={13} />{Number(f.roi_percentage).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex gap-1 text-base" title={badges.join(' ')}>
                          {badges.map((b, i) => <span key={i}>{b}</span>)}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-gray-100 dark:border-gray-700 px-5 py-3 text-xs text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-900/30">
          Showing {filtered.length} of {entries.length} farmers · Rankings update in real-time
          <br className="sm:hidden" />
          <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">
            Badges: 🌱 Starter · 📈 Profitable (ROI&gt;20%) · 🏆 Top 3 · 💰 High Earner ($10k+)
          </span>
        </div>
      </div>

      {showModal && (
        <UpdateModal
          onClose={() => setShowModal(false)}
          onSaved={loadEntries}
          existing={myEntry}
        />
      )}
    </motion.div>
  )
}
