import { useState, useEffect, useCallback } from 'react'
import { BarChart2, TrendingUp, Egg, AlertCircle, DollarSign, Share2, Save, Clock, RotateCcw } from 'lucide-react'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { SimulatorRun } from '../lib/supabase'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

// ─── Types & Constants ────────────────────────────────────────────────────────

const FARM_TYPES = [
  'Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs', 'Catfish', 'Quail',
] as const
type FarmType = (typeof FARM_TYPES)[number]

const BEGINNER_FRIENDLY: FarmType[] = ['Broiler Chickens', 'Quail']

const DEFAULTS: Record<FarmType, { stock: number; feedCostPerUnit: number; salePrice: number }> = {
  'Broiler Chickens':  { stock: 500,  feedCostPerUnit: 1.2,  salePrice: 8   },
  'Layers (Egg Farm)': { stock: 300,  feedCostPerUnit: 1.5,  salePrice: 0.3 },
  'Goats':             { stock: 50,   feedCostPerUnit: 3.0,  salePrice: 80  },
  'Pigs':              { stock: 30,   feedCostPerUnit: 5.0,  salePrice: 120 },
  'Catfish':           { stock: 1000, feedCostPerUnit: 0.5,  salePrice: 3   },
  'Quail':             { stock: 200,  feedCostPerUnit: 0.4,  salePrice: 4   },
}

const CURRENCIES = ['USD', 'NGN', 'GHS', 'KES', 'UGX'] as const
type Currency = (typeof CURRENCIES)[number]

const FX: Record<Currency, { symbol: string; rate: number }> = {
  USD: { symbol: '$',  rate: 1 },
  NGN: { symbol: '₦',  rate: 1580 },
  GHS: { symbol: 'GH₵', rate: 14.5 },
  KES: { symbol: 'KSh', rate: 130 },
  UGX: { symbol: 'USh', rate: 3750 },
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-5 bg-white dark:bg-gray-800 shadow-sm hover:shadow-md hover:border-green-300 dark:hover:border-green-600 transition-all">
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</p>}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-5 bg-white dark:bg-gray-800 animate-pulse">
      <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-24 mb-3" />
      <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-32" />
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SimulatorPage() {
  const { user } = useAuth()
  const [farmType, setFarmType] = useState<FarmType>('Broiler Chickens')
  const [stock, setStock] = useState(DEFAULTS[farmType].stock)
  const [feedCost, setFeedCost] = useState(DEFAULTS[farmType].feedCostPerUnit)
  const [salePrice, setSalePrice] = useState(DEFAULTS[farmType].salePrice)
  const [weeks, setWeeks] = useState(8)
  const [mortality, setMortality] = useState(5)
  const [currency, setCurrency] = useState<Currency>('USD')
  const [pastRuns, setPastRuns] = useState<SimulatorRun[]>([])
  const [loadingRuns, setLoadingRuns] = useState(false)
  const [saving, setSaving] = useState(false)

  // ── Calculations (preserve original logic) ──────────────────────────────
  const survivors = Math.round(stock * (1 - mortality / 100))
  const totalFeedCost = feedCost * stock * weeks
  const totalSetupCost = stock * 5
  const totalCost = totalFeedCost + totalSetupCost
  const revenue = survivors * salePrice * (farmType === 'Layers (Egg Farm)' ? weeks * 7 : 1)
  const profit = revenue - totalCost
  const roi = totalCost > 0 ? ((profit / totalCost) * 100) : 0
  const roiStr = roi.toFixed(1)

  // ── Currency conversion ──────────────────────────────────────────────────
  const fx = FX[currency]
  function fmt(usd: number) {
    const val = usd * fx.rate
    if (val >= 1_000_000) return `${fx.symbol}${(val / 1_000_000).toFixed(2)}M`
    if (val >= 1_000) return `${fx.symbol}${(val / 1_000).toFixed(1)}K`
    return `${fx.symbol}${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  }

  // ── Chart data (week-by-week projected cumulative profit) ─────────────
  const chartLabels = Array.from({ length: weeks }, (_, i) => `Wk ${i + 1}`)
  const weeklyRevenue = farmType === 'Layers (Egg Farm)' ? (survivors * salePrice * 7) : 0
  const weeklyCost = feedCost * stock
  const chartData = chartLabels.map((_, i) => {
    const wk = i + 1
    const cumulativeRevenue = farmType === 'Layers (Egg Farm)'
      ? weeklyRevenue * wk
      : (wk === weeks ? revenue : 0) // broilers/others: revenue only at end
    const cumulativeCost = totalSetupCost + weeklyCost * wk
    return Number(((cumulativeRevenue - cumulativeCost) * fx.rate).toFixed(0))
  })

  // ── Load past runs ───────────────────────────────────────────────────────
  const loadPastRuns = useCallback(async () => {
    if (!user) return
    setLoadingRuns(true)
    const { data } = await supabase
      .from('simulator_runs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    if (data) setPastRuns(data as SimulatorRun[])
    setLoadingRuns(false)
  }, [user])

  useEffect(() => { loadPastRuns() }, [loadPastRuns])

  // ── Auto-save on any change ──────────────────────────────────────────────
  useEffect(() => {
    if (!user) return
    const timer = setTimeout(async () => {
      await supabase.from('simulator_runs').insert({
        user_id: user.id,
        farm_type: farmType,
        starting_stock: stock,
        grow_out_period: weeks,
        feed_cost: feedCost,
        sale_price: salePrice,
        mortality_rate: mortality,
        projected_revenue: revenue,
        net_profit: profit,
        roi_percentage: roi,
      })
      loadPastRuns()
    }, 3000) // debounce 3s
    return () => clearTimeout(timer)
  }, [farmType, stock, weeks, feedCost, salePrice, mortality]) // eslint-disable-line

  function handleFarmChange(type: FarmType) {
    setFarmType(type)
    setStock(DEFAULTS[type].stock)
    setFeedCost(DEFAULTS[type].feedCostPerUnit)
    setSalePrice(DEFAULTS[type].salePrice)
  }

  function restoreRun(run: SimulatorRun) {
    setFarmType(run.farm_type as FarmType)
    setStock(run.starting_stock)
    setWeeks(run.grow_out_period)
    setFeedCost(Number(run.feed_cost))
    setSalePrice(Number(run.sale_price))
    setMortality(Number(run.mortality_rate))
    toast.success('Run restored!')
  }

  async function saveToFarm() {
    if (!user) { toast.error('Sign in to save'); return }
    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({
        farm_type: farmType,
        current_stock: stock,
        total_revenue: revenue,
        roi_percentage: roi,
      })
      .eq('id', user.id)
    setSaving(false)
    if (error) toast.error('Failed to save')
    else toast.success('Farm profile updated! ✅')
  }

  function shareResults() {
    const text = `🌾 FlockVestAI Farm Report\n\nFarm Type: ${farmType}\nStock: ${stock} animals\nROI: ${roiStr}%\nNet Profit: ${fmt(profit)}\nProjected Revenue: ${fmt(revenue)}\n\nPlan your farm at FlockVestAI 🐔`
    navigator.clipboard.writeText(text)
    toast.success('Results copied! Ready to share on WhatsApp 📋')
  }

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
          <BarChart2 className="text-green-600" size={32} />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Farm Business Simulator</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Model your farm's profitability before you invest a single naira</p>
          </div>
        </div>

        {/* Currency selector */}
        <div className="flex items-center gap-2">
          <DollarSign size={14} className="text-gray-400" />
          <select
            value={currency}
            onChange={e => setCurrency(e.target.value as Currency)}
            className="border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="lg:col-span-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 dark:text-white text-base">Configure Your Farm</h2>

          {/* Farm type */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Farm Type</label>
            <select
              value={farmType}
              onChange={e => handleFarmChange(e.target.value as FarmType)}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {FARM_TYPES.map(t => (
                <option key={t} value={t}>
                  {t}{BEGINNER_FRIENDLY.includes(t) ? ' ⭐' : ''}
                </option>
              ))}
            </select>
            {BEGINNER_FRIENDLY.includes(farmType) && (
              <span className="inline-flex items-center gap-1 text-xs text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-full px-2.5 py-0.5">
                ⭐ Recommended for Beginners
              </span>
            )}
          </div>

          {/* Stock */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Starting Stock <span className="text-gray-400">({stock.toLocaleString()} animals)</span>
            </label>
            <input type="range" min={10} max={5000} step={10} value={stock}
              onChange={e => setStock(Number(e.target.value))}
              className="w-full accent-green-600" />
          </div>

          {/* Weeks */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Grow-out Period <span className="text-gray-400">({weeks} weeks)</span>
            </label>
            <input type="range" min={4} max={52} step={1} value={weeks}
              onChange={e => setWeeks(Number(e.target.value))}
              className="w-full accent-green-600" />
          </div>

          {/* Feed cost */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Feed Cost / Animal / Week (USD)
            </label>
            <input type="number" min={0} step={0.1} value={feedCost}
              onChange={e => setFeedCost(Number(e.target.value))}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>

          {/* Sale price */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Sale Price / Unit (USD)
            </label>
            <input type="number" min={0} step={0.5} value={salePrice}
              onChange={e => setSalePrice(Number(e.target.value))}
              className="w-full border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>

          {/* Mortality */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Expected Mortality <span className="text-gray-400">({mortality}%)</span>
            </label>
            <input type="range" min={0} max={30} step={1} value={mortality}
              onChange={e => setMortality(Number(e.target.value))}
              className="w-full accent-red-500" />
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={saveToFarm}
              disabled={saving || !user}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-green-600 hover:bg-green-700 disabled:bg-gray-200 dark:disabled:bg-gray-700 text-white disabled:text-gray-400 rounded-lg py-2.5 transition-colors"
            >
              <Save size={13} /> {saving ? 'Saving…' : 'Save to My Farm'}
            </button>
            <button
              onClick={shareResults}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg py-2.5 transition-colors"
            >
              <Share2 size={13} /> Share Results
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-5">
          {/* KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Projected Revenue" value={fmt(revenue)} color="text-green-700 dark:text-green-400" />
            <StatCard label="Total Cost" value={fmt(totalCost)} color="text-red-600 dark:text-red-400" />
            <StatCard
              label="Net Profit"
              value={fmt(profit)}
              color={profit >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
            />
            <StatCard label="ROI" value={`${roiStr}%`} color={Number(roiStr) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'} />
          </div>

          {/* Profit chart */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-4 text-sm">Projected Cumulative Profit ({currency})</h2>
            <Line
              data={{
                labels: chartLabels,
                datasets: [{
                  label: `Profit (${fx.symbol})`,
                  data: chartData,
                  borderColor: '#16a34a',
                  backgroundColor: 'rgba(22,163,74,0.08)',
                  fill: true,
                  tension: 0.4,
                  pointRadius: 3,
                  pointHoverRadius: 5,
                }],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                  tooltip: { mode: 'index', intersect: false },
                },
                scales: {
                  y: {
                    grid: { color: 'rgba(0,0,0,0.05)' },
                    ticks: {
                      callback: v => `${fx.symbol}${Number(v).toLocaleString()}`,
                      font: { size: 10 },
                    },
                  },
                  x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                },
              }}
            />
          </div>

          {/* Cost breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Cost Breakdown</h2>
            <div className="space-y-3">
              {[
                { label: 'Setup & Housing', value: totalSetupCost },
                { label: 'Feed (total cycle)', value: totalFeedCost },
                { label: 'Mortality Loss', value: (stock - survivors) * salePrice },
              ].map(({ label, value }) => {
                const total = totalCost + (stock - survivors) * salePrice
                const pct = total > 0 ? (value / total) * 100 : 0
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                      <span>{label}</span>
                      <span className="font-medium">{fmt(value)}</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tip banner */}
          <div className={`flex gap-3 rounded-xl p-4 text-sm border ${profit >= 0
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700 text-green-800 dark:text-green-300'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-800 dark:text-red-300'}`}>
            {profit >= 0
              ? <TrendingUp size={18} className="shrink-0 mt-0.5" />
              : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
            <p>
              {profit >= 0
                ? `Your ${farmType} farm looks profitable! An ROI of ${roiStr}% over ${weeks} weeks is a solid start.`
                : `This configuration is running at a loss. Try reducing feed costs, increasing stock size, or adjusting your sale price.`}
            </p>
          </div>

          {farmType === 'Layers (Egg Farm)' && (
            <div className="flex gap-3 rounded-xl p-4 text-sm border bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300">
              <Egg size={18} className="shrink-0 mt-0.5" />
              <p>Layer revenue is calculated as eggs per bird per day × sale price × days. Assumes ~1 egg/bird/day.</p>
            </div>
          )}
        </div>
      </div>

      {/* Past Simulations Panel */}
      {user && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-gray-500 dark:text-gray-400" />
            <h2 className="font-semibold text-gray-800 dark:text-white">My Past Simulations</h2>
            <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">(last 5 · auto-saved)</span>
          </div>

          {loadingRuns ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : pastRuns.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">No saved runs yet — adjust the sliders to auto-save your first simulation.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {pastRuns.map(run => (
                <button
                  key={run.id}
                  onClick={() => restoreRun(run)}
                  className="text-left rounded-xl border border-gray-200 dark:border-gray-700 p-3.5 hover:border-green-400 dark:hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all group"
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">{run.farm_type}</span>
                    <RotateCcw size={11} className="text-gray-300 dark:text-gray-600 group-hover:text-green-600 transition-colors shrink-0 mt-0.5" />
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{run.starting_stock} animals · {run.grow_out_period}wk</p>
                  <p className={`text-sm font-bold mt-1.5 ${Number(run.roi_percentage) >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {Number(run.roi_percentage).toFixed(1)}% ROI
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                    {new Date(run.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}
