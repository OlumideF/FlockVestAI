import { useState, useEffect } from 'react'
import { User, MapPin, Calendar, BarChart2, TrendingUp, Edit3, Trash2, X, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { SimulatorRun } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

const FARM_TYPES = ['Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs', 'Catfish', 'Quail', 'Not started yet']
const COUNTRIES = ['Nigeria', 'Ghana', 'Kenya', 'Uganda', 'Tanzania', 'South Africa', 'Ethiopia', 'Senegal', 'Egypt', 'Other']

function getBadges(profile: ReturnType<typeof useAuth>['profile'], simCount: number, bestRoi: number) {
  const badges: { icon: string; label: string; earned: boolean }[] = [
    { icon: '🌱', label: 'Starter', earned: true },
    { icon: '📈', label: 'Profitable', earned: bestRoi > 20 },
    { icon: '🔬', label: 'Analyst', earned: simCount >= 5 },
    { icon: '💰', label: 'High Earner', earned: Number(profile?.total_revenue ?? 0) > 10000 },
    { icon: '🌍', label: 'Global Farmer', earned: Boolean(profile?.country) },
  ]
  return badges
}

function StatCard({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 text-center hover:shadow-md hover:border-green-300 dark:hover:border-green-600 transition-all">
      <Icon size={20} className="text-green-600 mx-auto mb-2" />
      <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  )
}

export default function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [simRuns, setSimRuns] = useState<SimulatorRun[]>([])
  const [loadingRuns, setLoadingRuns] = useState(true)
  const [showEdit, setShowEdit] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Edit form state
  const [editName, setEditName] = useState(profile?.full_name ?? '')
  const [editCountry, setEditCountry] = useState(profile?.country ?? '')
  const [editFarmType, setEditFarmType] = useState(profile?.farm_type ?? '')

  useEffect(() => {
    if (profile) {
      setEditName(profile.full_name)
      setEditCountry(profile.country)
      setEditFarmType(profile.farm_type)
    }
  }, [profile])

  useEffect(() => {
    async function load() {
      if (!user) return
      setLoadingRuns(true)
      const { data } = await supabase
        .from('simulator_runs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5)
      if (data) setSimRuns(data as SimulatorRun[])
      setLoadingRuns(false)
    }
    load()
  }, [user])

  if (!user || !profile) return null

  const simCount = simRuns.length
  const bestRoi = simRuns.length > 0 ? Math.max(...simRuns.map(r => Number(r.roi_percentage))) : 0
  const daysOnPlatform = Math.floor((Date.now() - new Date(profile.joined_at).getTime()) / 86_400_000)
  const badges = getBadges(profile, simCount, bestRoi)

  const initials = profile.full_name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  async function saveEdit() {
    if (!user) return
    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: editName, country: editCountry, farm_type: editFarmType })
      .eq('id', user.id)
    setSaving(false)
    if (error) { toast.error('Failed to save'); return }
    await refreshProfile()
    toast.success('Profile updated! ✅')
    setShowEdit(false)
  }

  async function deleteAccount() {
    if (!user) return
    setDeleting(true)
    // Delete all user data then sign out
    await supabase.from('chat_messages').delete().eq('user_id', user.id)
    await supabase.from('simulator_runs').delete().eq('user_id', user.id)
    await supabase.from('leaderboard_entries').delete().eq('user_id', user.id)
    await supabase.from('profiles').delete().eq('id', user.id)
    await signOut()
    setDeleting(false)
    toast.success('Account deleted')
    navigate('/')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-3xl mx-auto space-y-8"
    >
      {/* Profile Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {initials}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{profile.full_name}</h1>
            <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <MapPin size={14} className="text-gray-400 dark:text-gray-500" />
                {profile.country || 'No country set'}
              </span>
              <span className="flex items-center gap-1">
                <Calendar size={14} className="text-gray-400 dark:text-gray-500" />
                Joined {new Date(profile.joined_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </span>
              <span className="flex items-center gap-1">
                <BarChart2 size={14} className="text-gray-400 dark:text-gray-500" />
                {profile.farm_type}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowEdit(true)}
            className="flex items-center gap-2 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg px-4 py-2 text-sm transition-colors"
          >
            <Edit3 size={14} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={BarChart2} label="Simulations Run" value={String(simCount)} />
        <StatCard icon={TrendingUp} label="Best ROI" value={bestRoi > 0 ? `${bestRoi.toFixed(1)}%` : '—'} />
        <StatCard icon={User} label="Farm Type" value={profile.farm_type.split(' ')[0]} />
        <StatCard icon={Calendar} label="Days on Platform" value={String(daysOnPlatform)} />
      </div>

      {/* Badges */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
        <h2 className="font-bold text-gray-900 dark:text-white mb-4">My Badges</h2>
        <div className="flex flex-wrap gap-3">
          {badges.map(b => (
            <div
              key={b.label}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${
                b.earned
                  ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300'
                  : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-400 dark:text-gray-500 opacity-50'
              }`}
            >
              <span className="text-base">{b.icon}</span>
              <span className="font-medium">{b.label}</span>
              {!b.earned && <span className="text-xs">(locked)</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Simulator Runs */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
        <h2 className="font-bold text-gray-900 dark:text-white mb-4">Recent Simulator Runs</h2>
        {loadingRuns ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : simRuns.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">No simulations yet. <a href="/simulator" className="text-green-600 hover:underline">Run your first simulation</a></p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Farm Type</th>
                  <th className="pb-2 font-medium text-right">Stock</th>
                  <th className="pb-2 font-medium text-right">Net Profit</th>
                  <th className="pb-2 font-medium text-right">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                {simRuns.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="py-3 text-gray-500 dark:text-gray-400">
                      {new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
                    </td>
                    <td className="py-3 text-gray-900 dark:text-white">{r.farm_type}</td>
                    <td className="py-3 text-right text-gray-600 dark:text-gray-300">{Number(r.starting_stock).toLocaleString()}</td>
                    <td className={`py-3 text-right font-medium ${Number(r.net_profit) >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      ${Number(r.net_profit).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </td>
                    <td className={`py-3 text-right font-bold ${Number(r.roi_percentage) >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {Number(r.roi_percentage).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Danger zone */}
      <div className="bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-200 dark:border-red-700 p-6">
        <h2 className="font-bold text-red-700 dark:text-red-400 mb-2">Danger Zone</h2>
        <p className="text-sm text-red-600 dark:text-red-400 mb-4">Permanently delete your account and all associated data. This cannot be undone.</p>
        <button
          onClick={() => setShowDelete(true)}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        >
          <Trash2 size={14} /> Delete My Account
        </button>
      </div>

      {/* Edit Profile Modal */}
      {showEdit && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-md shadow-xl"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900 dark:text-white">Edit Profile</h3>
              <button onClick={() => setShowEdit(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Full Name</label>
                <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Country</label>
                <select value={editCountry} onChange={e => setEditCountry(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                  <option value="">Select country…</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Farm Type</label>
                <select value={editFarmType} onChange={e => setEditFarmType(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                  {FARM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <button onClick={saveEdit} disabled={saving}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-xl py-3 text-sm transition-colors flex items-center justify-center gap-2">
                {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Save Changes'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-sm shadow-xl text-center"
          >
            <div className="w-14 h-14 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="text-red-600 dark:text-red-400" size={24} />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">Delete Account?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">All your data, simulations, and chat history will be permanently deleted. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowDelete(false)}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl py-3 text-sm font-medium transition-colors">
                Cancel
              </button>
              <button onClick={deleteAccount} disabled={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl py-3 text-sm font-semibold transition-colors flex items-center justify-center gap-2">
                {deleting ? <Loader2 size={15} className="animate-spin" /> : null}
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
