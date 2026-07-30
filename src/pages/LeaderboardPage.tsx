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
const FARM_EMOJIS: Record<string, string> = {
  'All': '🌾',
  'Broiler Chickens': '🐔',
  'Layers (Egg Farm)': '🥚',
  'Goats': '🐐',
  'Pigs': '🐷',
  'Catfish': '🐟',
  'Quail': '🪶',
}

const REGIONS = [
  'All',
  'Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'South Africa', 'Ethiopia', 'Senegal', 'Egypt', 'Rwanda', 'Zambia',
  'USA', 'Canada', 'Mexico',
  'Brazil', 'Colombia', 'Argentina', 'Peru',
  'UK', 'Germany', 'France', 'Netherlands', 'Poland',
  'India', 'China', 'Bangladesh', 'Pakistan', 'Nepal',
  'Philippines', 'Indonesia', 'Vietnam', 'Thailand', 'Malaysia',
  'Australia', 'New Zealand',
  'Other',
]

function SkeletonRow() {
  return (
    <tr>
      {[...Array(7)].map((_, i) => (
        <td key={i} className="px-3 sm:px-5 py-3 sm:py-4">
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

  const inputCls = "w-full border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-green-400 transition-colors"

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 p-6 w-full max-w-md shadow-2xl"
      >
        {/* Modal header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Edit3 size={16} className="text-green-700 dark:text-green-400" />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white">Update My Farm Stats</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Farm Type</label>
            <select value={farmType} onChange={e => setFarmType(e.target.value)} className={inputCls}>
              {FARM_FILTERS.slice(1).map(t => <option key={t} value={t}>{FARM_EMOJIS[t]} {t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Current Stock Count</label>
            <input type="number" min={0} value={stockCount} onChange={e => setStockCount(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Total Revenue Earned (USD)</label>
            <input type="number" min={0} value={revenue} onChange={e => setRevenue(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">ROI (%)</label>
            <input type="number" min={0} step={0.1} value={roiPct} onChange={e => setRoiPct(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Location (City, Country)</label>
            <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="Lagos, NG" className={inputCls} />
          </div>
          <button onClick={save} disabled={saving}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold rounded-xl py-3 text-sm transition-colors shadow-sm mt-2">
            {saving ? 'Saving…' : '🚀 Save to Leaderboard'}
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
  const [regionSearch, setRegionSearch] = useState('')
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

  const myRank = entries.findIndex(e => e.user_id === user?.id) + 1
  const topThree = entries.slice(0, 3)
  const podiumOrder = topThree.length === 3 ? [topThree[1], topThree[0], topThree[2]] : topThree
  const heights = ['h-28', 'h-36', 'h-24']
  const podiumColors = ['bg-gray-300 dark:bg-gray-500', 'bg-amber-400', 'bg-orange-300']
  const podiumPos = [2, 1, 3]

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 sm:space-y-6"
    >
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-md shrink-0">
            <Trophy size={20} className="text-white sm:hidden" />
            <Trophy size={24} className="text-white hidden sm:block" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white leading-tight">Community Leaderboard</h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 hidden sm:block">Top-performing FlockVestAI farmers globally — ranked by ROI &amp; revenue</p>
          </div>
        </div>
        {user && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-xl px-3 sm:px-4 py-2.5 transition-colors shadow-sm min-h-[40px]"
          >
            <Edit3 size={14} />
            <span className="hidden xs:inline sm:inline">Update My Farm Stats</span>
            <span className="xs:hidden sm:hidden">Update Stats</span>
          </button>
        )}
      </div>

      {/* ── My rank banner ────────────────────────────────────────────────── */}
      {user && myEntry && myRank > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-amber-50 dark:from-green-900/20 dark:to-amber-900/10 border-2 border-green-200 dark:border-green-700 rounded-2xl p-4 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-green-600 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
              #{myRank}
            </div>
            <div>
              <p className="font-bold text-green-800 dark:text-green-200 text-sm">Your Leaderboard Position</p>
              <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                <Bird size={11} />{myEntry.farm_type} · <MapPin size={10} />{myEntry.location}
              </p>
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <div className="text-center">
              <p className="font-extrabold text-green-800 dark:text-green-200 text-lg">{Number(myEntry.roi_percentage).toFixed(1)}%</p>
              <p className="text-xs text-green-600 dark:text-green-400 font-medium uppercase tracking-wide">ROI</p>
            </div>
            <div className="text-center">
              <p className="font-extrabold text-green-800 dark:text-green-200 text-lg">${Number(myEntry.revenue).toLocaleString()}</p>
              <p className="text-xs text-green-600 dark:text-green-400 font-medium uppercase tracking-wide">Revenue</p>
            </div>
            <div className="text-center">
              <p className="font-extrabold text-green-800 dark:text-green-200 text-lg">{myEntry.stock_count.toLocaleString()}</p>
              <p className="text-xs text-green-600 dark:text-green-400 font-medium uppercase tracking-wide">Stock</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Top 3 podium ──────────────────────────────────────────────────── */}
      {!loading && topThree.length >= 3 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 sm:p-6">
          <h2 className="font-bold text-gray-700 dark:text-gray-300 text-sm uppercase tracking-wider mb-4 sm:mb-5 text-center flex items-center justify-center gap-2">
            <span>🏆</span> Top 3 Farmers
          </h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {podiumOrder.map((f, i) => (
              <div key={f.id} className="flex flex-col items-center gap-2">
                <div className="text-center px-1">
                  <p className="font-bold text-gray-900 dark:text-white text-xs sm:text-sm truncate">{f.profiles?.full_name ?? 'Farmer'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-center gap-0.5 truncate">
                    <Bird size={10} className="text-green-500 shrink-0" /><span className="truncate">{f.farm_type.replace(' (Egg Farm)', '').replace('Broiler ', '')}</span>
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold text-green-700 dark:text-green-400 mt-0.5">{Number(f.roi_percentage).toFixed(1)}%</p>
                </div>
                <div className={`w-full ${heights[i]} rounded-t-2xl flex items-end justify-center pb-2 sm:pb-3 font-bold text-white text-lg sm:text-xl ${podiumColors[i]}`}>
                  {podiumPos[i] === 1 ? '🥇' : podiumPos[i] === 2 ? '🥈' : '🥉'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Filter + sort bar ─────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-3 sm:p-4 space-y-3">
        {/* Farm type pills — scrollable on mobile */}
        <div className="flex gap-1.5 sm:gap-2 items-center overflow-x-auto pb-1">
          <Filter size={13} className="text-gray-400 dark:text-gray-500 shrink-0" />
          {FARM_FILTERS.map(ft => (
            <button
              key={ft}
              onClick={() => setFilter(ft)}
              className={`flex items-center gap-1 sm:gap-1.5 text-xs px-2.5 sm:px-3 py-1.5 rounded-xl border-2 font-semibold transition-all shrink-0 min-h-[32px] ${
                filter === ft
                  ? 'bg-green-600 text-white border-green-600 shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-green-400 hover:text-green-700 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/10'
              }`}
            >
              <span>{FARM_EMOJIS[ft]}</span>
              <span className="hidden sm:inline">{ft}</span>
              <span className="sm:hidden">{ft === 'All' ? 'All' : ft.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Region + sort */}
        <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2 flex-wrap">
            <MapPin size={13} className="text-gray-400 dark:text-gray-500 shrink-0" />
            <select
              value={countryFilter}
              onChange={e => { setCountryFilter(e.target.value); setRegionSearch('') }}
              className="text-xs border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:border-green-400 max-w-[140px] sm:max-w-[180px] font-medium min-h-[36px]"
            >
              {REGIONS
                .filter(r => r === 'All' || regionSearch === '' || r.toLowerCase().includes(regionSearch.toLowerCase()))
                .map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              value={regionSearch}
              onChange={e => setRegionSearch(e.target.value)}
              placeholder="Filter region…"
              className="text-xs border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl px-3 py-2 focus:outline-none focus:border-green-400 w-24 sm:w-28 font-medium min-h-[36px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl px-3 py-2 focus:outline-none focus:border-green-400 font-semibold min-h-[36px]"
            >
              <option value="roi_percentage">📈 Sort by ROI</option>
              <option value="revenue">💰 Sort by Revenue</option>
            </select>
            <button onClick={loadEntries} className="w-9 h-9 flex items-center justify-center rounded-xl border-2 border-gray-200 dark:border-gray-600 text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400 hover:border-green-300 transition-colors" title="Refresh">
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Table — horizontal scroll on mobile ───────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="border-b-2 border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <th className="px-3 sm:px-5 py-3.5 text-left w-10 sm:w-12 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">#</th>
                <th className="px-3 sm:px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Farmer</th>
                <th className="px-3 sm:px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Location</th>
                <th className="px-3 sm:px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Farm</th>
                <th className="px-3 sm:px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Revenue</th>
                <th className="px-3 sm:px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">ROI</th>
                <th className="px-3 sm:px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">🏅</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {loading ? (
                [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <p className="text-3xl mb-3">🌾</p>
                    <p className="text-gray-400 dark:text-gray-500 text-sm font-medium">No farmers found. Be the first to add your farm stats!</p>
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
                      className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors ${isMe ? 'bg-green-50/60 dark:bg-green-900/10' : ''}`}
                    >
                      <td className="px-3 sm:px-5 py-3 sm:py-4 font-medium text-gray-400 dark:text-gray-500">
                        {rank <= 3
                          ? <span className="text-base sm:text-lg">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
                          : <span className="text-xs sm:text-sm font-bold">#{rank}</span>
                        }
                      </td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4">
                        <p className={`font-bold text-xs sm:text-sm truncate max-w-[120px] ${isMe ? 'text-green-700 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
                          {f.profiles?.full_name ?? 'Anonymous'} {isMe && <span className="text-green-600 dark:text-green-400">(You)</span>}
                        </p>
                        <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 mt-0.5 hidden sm:block">
                          {f.profiles?.joined_at
                            ? `Joined ${new Date(f.profiles.joined_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`
                            : ''}
                        </p>
                      </td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4">
                        <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300 text-xs font-medium truncate max-w-[100px]">
                          <MapPin size={10} className="text-gray-400 dark:text-gray-500 shrink-0" />{f.location}
                        </span>
                      </td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4">
                        <span className="flex items-center gap-1 text-gray-700 dark:text-gray-200 text-xs font-semibold truncate max-w-[100px]">
                          <Bird size={11} className="text-green-500 shrink-0" />{f.farm_type.replace(' (Egg Farm)', '')}
                        </span>
                      </td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right font-bold text-gray-900 dark:text-white text-xs sm:text-sm">${Number(f.revenue).toLocaleString()}</td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right">
                        <span className={`inline-flex items-center gap-0.5 font-extrabold text-xs sm:text-sm ${Number(f.roi_percentage) >= 30 ? 'text-green-700 dark:text-green-400' : Number(f.roi_percentage) >= 20 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300'}`}>
                          <TrendingUp size={10} />{Number(f.roi_percentage).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-3 sm:px-5 py-3 sm:py-4">
                        <span className="flex gap-0.5 text-sm sm:text-base" title={badges.join(' ')}>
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
        <div className="border-t-2 border-gray-100 dark:border-gray-700 px-3 sm:px-5 py-3 bg-gray-50 dark:bg-gray-900/30 flex flex-wrap gap-1 sm:gap-2 justify-between items-center">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            <span className="font-bold text-gray-700 dark:text-gray-200">{filtered.length}</span> of <span className="font-bold text-gray-700 dark:text-gray-200">{entries.length}</span> farmers
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 hidden sm:block">
            🌱 Starter · 📈 Profitable (ROI&gt;20%) · 🏆 Top 3 · 💰 High Earner ($10k+)
          </p>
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
