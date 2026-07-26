import { useState, useEffect, useCallback } from 'react'
import { Users, BarChart2, MessageSquare, Trophy, RefreshCw, Search, ChevronDown, ChevronUp, ShieldCheck, Download, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Profile, SimulatorRun } from '../lib/supabase'
import { motion } from 'framer-motion'

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminUser extends Profile {
  email?: string
  sim_count: number
  msg_count: number
  last_active: string | null
}

interface AdminSimRun extends SimulatorRun {
  profiles?: { full_name: string } | null
}

interface AdminChatMsg {
  id: string
  user_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  profiles?: { full_name: string } | null
}

interface AdminLeader {
  id: string
  user_id: string
  farm_type: string
  stock_count: number
  revenue: number
  roi_percentage: number
  location: string
  updated_at: string
  profiles?: { full_name: string; country: string } | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

type SortDir = 'asc' | 'desc'

function SortBtn({ col, active, dir, onClick }: { col: string; active: boolean; dir: SortDir; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 hover:text-green-600 transition-colors">
      {col}
      {active
        ? dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
        : <ChevronDown size={12} className="opacity-30" />}
    </button>
  )
}

function StatCard({ icon: Icon, label, value, sub, color = 'text-green-600' }: {
  icon: typeof Users; label: string; value: string | number; sub?: string; color?: string
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md hover:border-green-300 dark:hover:border-green-600 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
          <p className={`text-3xl font-extrabold ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className="w-11 h-11 rounded-xl bg-green-50 dark:bg-green-900/20 flex items-center justify-center">
          <Icon size={22} className={color} />
        </div>
      </div>
    </div>
  )
}

function SkeletonTable({ cols, rows = 5 }: { cols: number; rows?: number }) {
  return (
    <div className="space-y-2">
      {[...Array(rows)].map((_, r) => (
        <div key={r} className="flex gap-3">
          {[...Array(cols)].map((_, c) => (
            <div key={c} className="flex-1 h-8 rounded bg-gray-100 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  )
}

function Badge({ text, color }: { text: string; color: string }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{text}</span>
}

// ─── User Detail Modal ────────────────────────────────────────────────────────

function UserDetailModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const [runs, setRuns] = useState<SimulatorRun[]>([])
  const [msgs, setMsgs] = useState<AdminChatMsg[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [runsRes, msgsRes] = await Promise.all([
        supabase.from('simulator_runs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
        supabase.from('chat_messages').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(15),
      ])
      if (runsRes.data) setRuns(runsRes.data as SimulatorRun[])
      if (msgsRes.data) setMsgs(msgsRes.data as AdminChatMsg[])
      setLoading(false)
    }
    load()
  }, [user.id])

  const initials = user.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4 py-8 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl w-full max-w-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-lg">{initials}</div>
            <div>
              <p className="font-bold text-gray-900 dark:text-white text-lg leading-tight">{user.full_name || '—'}</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">{user.country} · {user.farm_type}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-gray-900 dark:text-white">{user.sim_count}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Simulations</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-gray-900 dark:text-white">{user.msg_count}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Chat Messages</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-green-600">{Number(user.roi_percentage).toFixed(1)}%</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Best ROI</p>
            </div>
          </div>

          {loading ? (
            <SkeletonTable cols={4} rows={4} />
          ) : (
            <>
              {/* Recent sim runs */}
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-white text-sm mb-2">Recent Simulations</h4>
                {runs.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500">No simulations yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {runs.slice(0, 5).map(r => (
                      <div key={r.id} className="flex items-center justify-between text-xs bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2">
                        <span className="text-gray-600 dark:text-gray-300">{r.farm_type} · {r.starting_stock} animals · {r.grow_out_period}wk</span>
                        <span className={`font-bold ${Number(r.roi_percentage) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                          {Number(r.roi_percentage).toFixed(1)}% ROI
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent chat messages */}
              <div>
                <h4 className="font-semibold text-gray-800 dark:text-white text-sm mb-2">Recent Chat Messages</h4>
                {msgs.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500">No messages yet.</p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {msgs.map(m => (
                      <div key={m.id} className={`text-xs rounded-lg px-3 py-2 ${
                        m.role === 'user'
                          ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300'
                          : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                      }`}>
                        <span className="font-medium uppercase tracking-wide text-[10px] opacity-60">{m.role}</span>
                        <p className="mt-0.5 line-clamp-2">{m.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

// ─── Tab: Users ───────────────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortCol, setSortCol] = useState<keyof AdminUser>('joined_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [selected, setSelected] = useState<AdminUser | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .order('joined_at', { ascending: false })

    if (!profiles) { setLoading(false); return }

    // Fetch sim counts and msg counts in parallel
    const userIds = profiles.map(p => p.id)

    const [simCounts, msgCounts] = await Promise.all([
      supabase.from('simulator_runs').select('user_id').in('user_id', userIds),
      supabase.from('chat_messages').select('user_id').in('user_id', userIds),
    ])

    const simMap: Record<string, number> = {}
    const msgMap: Record<string, number> = {}
    for (const r of simCounts.data ?? []) simMap[r.user_id] = (simMap[r.user_id] ?? 0) + 1
    for (const m of msgCounts.data ?? []) msgMap[m.user_id] = (msgMap[m.user_id] ?? 0) + 1

    const enriched: AdminUser[] = profiles.map(p => ({
      ...(p as Profile),
      sim_count: simMap[p.id] ?? 0,
      msg_count: msgMap[p.id] ?? 0,
      last_active: null,
    }))

    setUsers(enriched)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function toggleSort(col: keyof AdminUser) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
  }

  const filtered = users
    .filter(u => {
      if (!search) return true
      const q = search.toLowerCase()
      return (
        u.full_name?.toLowerCase().includes(q) ||
        u.country?.toLowerCase().includes(q) ||
        u.farm_type?.toLowerCase().includes(q)
      )
    })
    .sort((a, b) => {
      const av = a[sortCol] ?? ''
      const bv = b[sortCol] ?? ''
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })

  function exportCSV() {
    const header = 'Name,Country,Farm Type,Joined,Simulations,Messages,ROI%'
    const rows = filtered.map(u =>
      `"${u.full_name}","${u.country}","${u.farm_type}","${new Date(u.joined_at).toLocaleDateString()}",${u.sim_count},${u.msg_count},${Number(u.roi_percentage).toFixed(1)}`
    )
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `flockvestai-users-${new Date().toISOString().slice(0,10)}.csv`; a.click()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search name, country, farm type…"
            className="pl-8 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 w-72"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-gray-500">{filtered.length} users</span>
          <button onClick={load} className="p-2 text-gray-400 dark:text-gray-500 hover:text-green-600 transition-colors" title="Refresh">
            <RefreshCw size={14} />
          </button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 text-xs border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg px-3 py-2 transition-colors">
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-4 py-3">
                  <SortBtn col="Name" active={sortCol === 'full_name'} dir={sortDir} onClick={() => toggleSort('full_name')} />
                </th>
                <th className="px-4 py-3">
                  <SortBtn col="Country" active={sortCol === 'country'} dir={sortDir} onClick={() => toggleSort('country')} />
                </th>
                <th className="px-4 py-3">Farm Type</th>
                <th className="px-4 py-3 text-right">
                  <SortBtn col="Joined" active={sortCol === 'joined_at'} dir={sortDir} onClick={() => toggleSort('joined_at')} />
                </th>
                <th className="px-4 py-3 text-right">
                  <SortBtn col="Sims" active={sortCol === 'sim_count'} dir={sortDir} onClick={() => toggleSort('sim_count')} />
                </th>
                <th className="px-4 py-3 text-right">
                  <SortBtn col="Msgs" active={sortCol === 'msg_count'} dir={sortDir} onClick={() => toggleSort('msg_count')} />
                </th>
                <th className="px-4 py-3 text-right">
                  <SortBtn col="ROI%" active={sortCol === 'roi_percentage'} dir={sortDir} onClick={() => toggleSort('roi_percentage')} />
                </th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3.5">
                        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500 text-sm">
                    No users found.
                  </td>
                </tr>
              ) : (
                filtered.map(u => {
                  const initials = u.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'
                  const daysAgo = Math.floor((Date.now() - new Date(u.joined_at).getTime()) / 86_400_000)
                  return (
                    <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                            {initials}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white text-sm">{u.full_name || <span className="text-gray-400 italic">No name</span>}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">{u.country || '—'}</td>
                      <td className="px-4 py-3.5">
                        <Badge text={u.farm_type || '—'} color="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" />
                      </td>
                      <td className="px-4 py-3.5 text-right text-gray-500 dark:text-gray-400 text-xs">
                        {new Date(u.joined_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        <span className="block text-gray-400 dark:text-gray-500">{daysAgo}d ago</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="font-semibold text-gray-900 dark:text-white">{u.sim_count}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="font-semibold text-gray-900 dark:text-white">{u.msg_count}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className={`font-bold ${Number(u.roi_percentage) > 0 ? 'text-green-600' : 'text-gray-400 dark:text-gray-500'}`}>
                          {Number(u.roi_percentage).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          onClick={() => setSelected(u)}
                          className="text-xs text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 font-medium hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <UserDetailModal user={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

// ─── Tab: Simulations ─────────────────────────────────────────────────────────

function SimulationsTab() {
  const [runs, setRuns] = useState<AdminSimRun[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('simulator_runs')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (data) setRuns(data as AdminSimRun[])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = runs.filter(r => {
    if (!search) return true
    const q = search.toLowerCase()
    return r.farm_type.toLowerCase().includes(q) ||
      r.profiles?.full_name?.toLowerCase().includes(q)
  })

  // Aggregates
  const avgRoi = runs.length > 0 ? runs.reduce((s, r) => s + Number(r.roi_percentage), 0) / runs.length : 0
  const profitableCount = runs.filter(r => Number(r.net_profit) > 0).length
  const farmTypeCounts = runs.reduce<Record<string, number>>((acc, r) => {
    acc[r.farm_type] = (acc[r.farm_type] ?? 0) + 1; return acc
  }, {})
  const topFarm = Object.entries(farmTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'

  return (
    <div className="space-y-4">
      {/* Mini stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Runs</p>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-0.5">{runs.length.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Avg ROI</p>
          <p className="text-2xl font-extrabold text-green-600 mt-0.5">{avgRoi.toFixed(1)}%</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Profitable Runs</p>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-0.5">{profitableCount}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Top Farm Type</p>
          <p className="text-sm font-bold text-gray-900 dark:text-white mt-1 leading-tight">{topFarm}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter by farmer or farm type…"
            className="pl-8 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 w-64"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-gray-500">{filtered.length} runs</span>
          <button onClick={load} className="p-2 text-gray-400 dark:text-gray-500 hover:text-green-600 transition-colors" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Farm Type</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Weeks</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Profit</th>
                <th className="px-4 py-3 text-right">ROI</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{r.profiles?.full_name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Badge text={r.farm_type} color="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{Number(r.starting_stock).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{r.grow_out_period}w</td>
                  <td className="px-4 py-3 text-right text-gray-900 dark:text-white font-medium">${Number(r.projected_revenue).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  <td className={`px-4 py-3 text-right font-medium ${Number(r.net_profit) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    ${Number(r.net_profit).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </td>
                  <td className={`px-4 py-3 text-right font-bold ${Number(r.roi_percentage) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {Number(r.roi_percentage).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400 dark:text-gray-500 text-xs">
                    {new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Tab: Chat Activity ───────────────────────────────────────────────────────

function ChatTab() {
  const [msgs, setMsgs] = useState<AdminChatMsg[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'assistant'>('user')

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('chat_messages')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(300)
    if (data) setMsgs(data as AdminChatMsg[])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = msgs.filter(m => {
    if (roleFilter !== 'all' && m.role !== roleFilter) return false
    if (!search) return true
    const q = search.toLowerCase()
    return m.content.toLowerCase().includes(q) || m.profiles?.full_name?.toLowerCase().includes(q)
  })

  const uniqueUsers = new Set(msgs.map(m => m.user_id)).size
  const userMsgs = msgs.filter(m => m.role === 'user').length

  return (
    <div className="space-y-4">
      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Messages</p>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-0.5">{msgs.length.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Unique Users</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-0.5">{uniqueUsers}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">User Questions</p>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-0.5">{userMsgs}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search content or farmer…"
              className="pl-8 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 w-60"
            />
          </div>
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden text-xs">
            {(['all', 'user', 'assistant'] as const).map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`px-3 py-2 capitalize transition-colors ${roleFilter === r ? 'bg-green-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-gray-500">{filtered.length} messages</span>
          <button onClick={load} className="p-2 text-gray-400 hover:text-green-600 transition-colors" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(4)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-gray-400 dark:text-gray-500 text-sm">No messages found.</td>
                </tr>
              ) : filtered.map(m => (
                <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white whitespace-nowrap">{m.profiles?.full_name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Badge
                      text={m.role}
                      color={m.role === 'user' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}
                    />
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-200 max-w-sm">
                    <p className="line-clamp-2 text-sm">{m.content}</p>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400 dark:text-gray-500 text-xs whitespace-nowrap">
                    {new Date(m.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Tab: Leaderboard ─────────────────────────────────────────────────────────

function LeaderboardTab() {
  const [entries, setEntries] = useState<AdminLeader[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('leaderboard_entries')
      .select('*, profiles(full_name, country)')
      .order('roi_percentage', { ascending: false })
    if (data) setEntries(data as AdminLeader[])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400 dark:text-gray-500">{entries.length} entries on leaderboard</span>
        <button onClick={load} className="p-2 text-gray-400 hover:text-green-600 transition-colors" title="Refresh">
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="px-4 py-3 w-10">#</th>
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Farm Type</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">ROI</th>
                <th className="px-4 py-3 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-400 dark:text-gray-500 text-sm">No leaderboard entries yet.</td>
                </tr>
              ) : entries.map((e, i) => (
                <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3 text-gray-400 dark:text-gray-500 font-medium">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{e.profiles?.full_name ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{e.profiles?.country ?? e.location}</td>
                  <td className="px-4 py-3">
                    <Badge text={e.farm_type} color="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-200">{Number(e.stock_count).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">${Number(e.revenue).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-bold ${Number(e.roi_percentage) >= 20 ? 'text-green-600' : 'text-gray-600 dark:text-gray-300'}`}>
                    {Number(e.roi_percentage).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400 dark:text-gray-500 text-xs">
                    {new Date(e.updated_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Main Admin Dashboard ─────────────────────────────────────────────────────

const TABS = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'simulations', label: 'Simulations', icon: BarChart2 },
  { id: 'chat', label: 'Chat Activity', icon: MessageSquare },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
] as const
type TabId = (typeof TABS)[number]['id']

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<TabId>('users')
  const [totals, setTotals] = useState({ users: 0, sims: 0, msgs: 0, leaders: 0 })

  useEffect(() => {
    async function loadCounts() {
      const [p, s, m, l] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('simulator_runs').select('id', { count: 'exact', head: true }),
        supabase.from('chat_messages').select('id', { count: 'exact', head: true }),
        supabase.from('leaderboard_entries').select('id', { count: 'exact', head: true }),
      ])
      setTotals({
        users: p.count ?? 0,
        sims: s.count ?? 0,
        msgs: m.count ?? 0,
        leaders: l.count ?? 0,
      })
    }
    loadCounts()
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-green-600 flex items-center justify-center">
          <ShieldCheck className="text-white" size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">FlockVestAI platform overview</p>
        </div>
      </div>

      {/* Top-level stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Users" value={totals.users.toLocaleString()} sub="registered accounts" />
        <StatCard icon={BarChart2} label="Sim Runs" value={totals.sims.toLocaleString()} sub="all time" color="text-blue-600" />
        <StatCard icon={MessageSquare} label="Chat Messages" value={totals.msgs.toLocaleString()} sub="all conversations" color="text-purple-600" />
        <StatCard icon={Trophy} label="On Leaderboard" value={totals.leaders.toLocaleString()} sub="active farmers" color="text-yellow-600" />
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'border-green-600 text-green-700 dark:text-green-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <tab.icon size={15} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'users' && <UsersTab />}
        {activeTab === 'simulations' && <SimulationsTab />}
        {activeTab === 'chat' && <ChatTab />}
        {activeTab === 'leaderboard' && <LeaderboardTab />}
      </div>
    </motion.div>
  )
}
