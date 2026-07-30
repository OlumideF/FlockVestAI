import { useState, useEffect, useCallback, useRef } from 'react'
import { BarChart2, TrendingUp, Egg, AlertCircle, DollarSign, Share2, Save, Clock, RotateCcw, Search } from 'lucide-react'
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

const FARM_ICONS: Record<FarmType, string> = {
  'Broiler Chickens':  '🐔',
  'Layers (Egg Farm)': '🥚',
  'Goats':             '🐐',
  'Pigs':              '🐷',
  'Catfish':           '🐟',
  'Quail':             '🪶',
}

const DEFAULTS: Record<FarmType, { stock: number; feedCostPerUnit: number; salePrice: number }> = {
  'Broiler Chickens':  { stock: 500,  feedCostPerUnit: 1.2,  salePrice: 8   },
  'Layers (Egg Farm)': { stock: 300,  feedCostPerUnit: 1.5,  salePrice: 0.3 },
  'Goats':             { stock: 50,   feedCostPerUnit: 3.0,  salePrice: 80  },
  'Pigs':              { stock: 30,   feedCostPerUnit: 5.0,  salePrice: 120 },
  'Catfish':           { stock: 1000, feedCostPerUnit: 0.5,  salePrice: 3   },
  'Quail':             { stock: 200,  feedCostPerUnit: 0.4,  salePrice: 4   },
}

const CURRENCIES = ['USD', 'GBP', 'EUR', 'NGN', 'GHS', 'KES', 'INR', 'BRL', 'PHP', 'IDR', 'AUD', 'CAD'] as const
type Currency = (typeof CURRENCIES)[number]

const FX: Record<Currency, { symbol: string; rate: number; label: string }> = {
  USD: { symbol: '$',    rate: 1,       label: 'USD – US Dollar'         },
  GBP: { symbol: '£',   rate: 0.79,    label: 'GBP – British Pound'     },
  EUR: { symbol: '€',   rate: 0.92,    label: 'EUR – Euro'               },
  NGN: { symbol: '₦',   rate: 1580,    label: 'NGN – Nigerian Naira'    },
  GHS: { symbol: 'GH₵', rate: 14.5,   label: 'GHS – Ghanaian Cedi'     },
  KES: { symbol: 'KSh', rate: 130,    label: 'KES – Kenyan Shilling'   },
  INR: { symbol: '₹',   rate: 83.5,   label: 'INR – Indian Rupee'      },
  BRL: { symbol: 'R$',  rate: 5.0,    label: 'BRL – Brazilian Real'    },
  PHP: { symbol: '₱',   rate: 56.5,   label: 'PHP – Philippine Peso'   },
  IDR: { symbol: 'Rp',  rate: 15700,  label: 'IDR – Indonesian Rupiah' },
  AUD: { symbol: 'A$',  rate: 1.54,   label: 'AUD – Australian Dollar' },
  CAD: { symbol: 'C$',  rate: 1.36,   label: 'CAD – Canadian Dollar'   },
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 sm:p-5 bg-white dark:bg-gray-800 hover:border-green-200 dark:hover:border-green-700 transition-all">
      <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1.5 truncate">{label}</p>
      <p className={`text-xl sm:text-2xl xl:text-3xl font-extrabold ${color} truncate`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</p>}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-5 bg-white dark:bg-gray-800 animate-pulse">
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
  const [currencySearch, setCurrencySearch] = useState('')
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const currencyRef = useRef<HTMLDivElement>(null)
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
      : (wk === weeks ? revenue : 0)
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

  useEffect(() => {
    if (!currencyOpen) return
    function handleOutside(e: MouseEvent) {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [currencyOpen])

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
    }, 3000)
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

  const isProfitable = profit >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 sm:space-y-6"
    >
      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-md shrink-0">
            <BarChart2 size={20} className="text-white sm:hidden" />
            <BarChart2 size={24} className="text-white hidden sm:block" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white leading-tight">Farm Business Simulator</h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 hidden sm:block">
              Model your farm's profitability before you invest — for smallholder &amp; first-time farmers globally
            </p>
          </div>
        </div>

        {/* Currency selector */}
        <div className="relative flex items-center gap-2">
          <DollarSign size={14} className="text-gray-400 shrink-0" />
          <div className="relative" ref={currencyRef}>
            <button
              onClick={() => { setCurrencyOpen(o => !o); setCurrencySearch('') }}
              className="flex items-center gap-2 border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl px-3 py-2 text-sm font-medium focus:outline-none focus:border-green-400 min-w-[120px] sm:min-w-[160px] hover:border-green-300 transition-colors"
            >
              <span className="font-bold text-green-700 dark:text-green-400">{currency}</span>
              <span className="text-gray-400 text-xs flex-1 text-left truncate hidden sm:block">{FX[currency].label.split('–')[1]?.trim()}</span>
              <svg className="w-3 h-3 text-gray-400 shrink-0" fill="none" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>

            {currencyOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 w-56 sm:w-60 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-2xl shadow-xl overflow-hidden">
                <div className="p-2 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50">
                  <Search size={13} className="text-gray-400 shrink-0" />
                  <input
                    autoFocus
                    value={currencySearch}
                    onChange={e => setCurrencySearch(e.target.value)}
                    placeholder="Search currency…"
                    className="flex-1 text-sm bg-transparent text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>
                <ul className="max-h-52 overflow-y-auto py-1">
                  {CURRENCIES
                    .filter(c => FX[c].label.toLowerCase().includes(currencySearch.toLowerCase()))
                    .map(c => (
                      <li key={c}>
                        <button
                          onClick={() => { setCurrency(c as Currency); setCurrencyOpen(false) }}
                          className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors ${currency === c ? 'text-green-700 dark:text-green-400 font-bold bg-green-50 dark:bg-green-900/10' : 'text-gray-800 dark:text-gray-200'}`}
                        >
                          <span className="font-bold w-8 shrink-0 text-green-700 dark:text-green-400">{c}</span>
                          <span className="text-gray-500 dark:text-gray-400 text-xs truncate">{FX[c as Currency].label.split('–')[1]?.trim()}</span>
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr] gap-4 sm:gap-6">
        {/* ── Controls panel — fixed width, never too wide ─────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Section label */}
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <span className="text-xl">{FARM_ICONS[farmType]}</span>
            <h2 className="font-bold text-gray-900 dark:text-white text-base">Configure Your Farm</h2>
          </div>

          {/* Farm type selector — pill buttons */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Farm Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FARM_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => handleFarmChange(t)}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border-2 text-xs font-semibold transition-all text-left ${
                    farmType === t
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300'
                      : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-green-300 dark:hover:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/10'
                  }`}
                >
                  <span className="text-base">{FARM_ICONS[t]}</span>
                  <span className="leading-tight">{t.replace(' (Egg Farm)', '')}</span>
                  {BEGINNER_FRIENDLY.includes(t) && <span className="ml-auto text-amber-500">⭐</span>}
                </button>
              ))}
            </div>
            {BEGINNER_FRIENDLY.includes(farmType) && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-full px-3 py-1 font-semibold">
                ⭐ Recommended for Beginners
              </span>
            )}
          </div>

          {/* Stock slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Starting Stock</label>
              <span className="text-sm font-extrabold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-lg px-2 py-0.5">{stock.toLocaleString()}</span>
            </div>
            <input type="range" min={10} max={5000} step={10} value={stock}
              onChange={e => setStock(Number(e.target.value))}
              className="w-full accent-green-600" />
            <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
              <span>10</span><span>5,000 animals</span>
            </div>
          </div>

          {/* Weeks slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Grow-out Period</label>
              <span className="text-sm font-extrabold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-lg px-2 py-0.5">{weeks} wks</span>
            </div>
            <input type="range" min={4} max={52} step={1} value={weeks}
              onChange={e => setWeeks(Number(e.target.value))}
              className="w-full accent-green-600" />
            <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
              <span>4 wks</span><span>52 wks</span>
            </div>
          </div>

          {/* Feed cost */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Feed Cost / Animal / Week (USD)
            </label>
            <input type="number" min={0} step={0.1} value={feedCost}
              onChange={e => setFeedCost(Number(e.target.value))}
              className="w-full border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2.5 text-sm font-semibold focus:outline-none focus:border-green-400 transition-colors" />
          </div>

          {/* Sale price */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Sale Price / Unit (USD)
            </label>
            <input type="number" min={0} step={0.5} value={salePrice}
              onChange={e => setSalePrice(Number(e.target.value))}
              className="w-full border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 py-2.5 text-sm font-semibold focus:outline-none focus:border-green-400 transition-colors" />
          </div>

          {/* Mortality */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Expected Mortality</label>
              <span className={`text-sm font-extrabold rounded-lg px-2 py-0.5 ${mortality > 10 ? 'text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-900/20' : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20'}`}>{mortality}%</span>
            </div>
            <input type="range" min={0} max={30} step={1} value={mortality}
              onChange={e => setMortality(Number(e.target.value))}
              className="w-full accent-red-500" />
            <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500">
              <span>0%</span><span>30%</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={saveToFarm}
              disabled={saving || !user}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-bold bg-green-600 hover:bg-green-700 disabled:bg-gray-200 dark:disabled:bg-gray-700 text-white disabled:text-gray-400 rounded-xl py-3 transition-colors shadow-sm"
            >
              <Save size={13} /> {saving ? 'Saving…' : 'Save to My Farm'}
            </button>
            <button
              onClick={shareResults}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-bold border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-green-400 dark:hover:border-green-500 hover:text-green-700 dark:hover:text-green-400 rounded-xl py-3 transition-colors"
            >
              <Share2 size={13} /> Share Results
            </button>
          </div>
        </div>

        {/* ── Results panel — expands to fill all remaining space ──────────── */}
        <div className="min-w-0 space-y-4 sm:space-y-5">
          {/* KPI cards — 2 cols on mobile, 4 on sm+ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <StatCard label="Projected Revenue" value={fmt(revenue)} color="text-green-700 dark:text-green-400" />
            <StatCard label="Total Cost" value={fmt(totalCost)} color="text-red-600 dark:text-red-400" />
            <StatCard
              label="Net Profit"
              value={fmt(profit)}
              color={isProfitable ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
            />
            <StatCard
              label="ROI"
              value={`${roiStr}%`}
              color={Number(roiStr) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}
            />
          </div>

          {/* Profit chart */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-3 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800 dark:text-white text-sm">
                📈 Projected Cumulative Profit <span className="text-green-600 dark:text-green-400">({currency})</span>
              </h2>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isProfitable ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'}`}>
                {isProfitable ? '✓ Profitable' : '⚠ At Loss'}
              </span>
            </div>
            <Line
              data={{
                labels: chartLabels,
                datasets: [{
                  label: `Profit (${fx.symbol})`,
                  data: chartData,
                  borderColor: isProfitable ? '#16a34a' : '#dc2626',
                  backgroundColor: isProfitable ? 'rgba(22,163,74,0.07)' : 'rgba(220,38,38,0.05)',
                  fill: true,
                  tension: 0.4,
                  pointRadius: 3,
                  pointHoverRadius: 6,
                  borderWidth: 2.5,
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
                    grid: { color: 'rgba(0,0,0,0.04)' },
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
          <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 sm:p-6">
            <h2 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <span>💰</span> Cost Breakdown
            </h2>
            <div className="space-y-4">
              {[
                { label: 'Setup & Housing', value: totalSetupCost, color: 'bg-green-500', emoji: '🏠' },
                { label: 'Feed (total cycle)', value: totalFeedCost, color: 'bg-amber-500', emoji: '🌾' },
                { label: 'Mortality Loss', value: (stock - survivors) * salePrice, color: 'bg-red-400', emoji: '⚠️' },
              ].map(({ label, value, color, emoji }) => {
                const total = totalCost + (stock - survivors) * salePrice
                const pct = total > 0 ? (value / total) * 100 : 0
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex justify-between text-sm text-gray-700 dark:text-gray-300">
                      <span className="flex items-center gap-1.5 font-medium"><span>{emoji}</span>{label}</span>
                      <span className="font-bold">{fmt(value)}</span>
                    </div>
                    <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 text-right">{pct.toFixed(0)}% of total</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tip banner */}
          <div className={`flex gap-3 rounded-2xl p-4 text-sm border-2 font-medium ${isProfitable
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700 text-green-800 dark:text-green-300'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-800 dark:text-red-300'}`}>
            {isProfitable
              ? <TrendingUp size={18} className="shrink-0 mt-0.5" />
              : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
            <p>
              {isProfitable
                ? `Your ${farmType} farm looks profitable! An ROI of ${roiStr}% over ${weeks} weeks is a solid start.`
                : `This configuration is running at a loss. Try reducing feed costs, increasing stock size, or adjusting your sale price.`}
            </p>
          </div>

          {farmType === 'Layers (Egg Farm)' && (
            <div className="flex gap-3 rounded-2xl p-4 text-sm border-2 bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300">
              <Egg size={18} className="shrink-0 mt-0.5" />
              <p>Layer revenue is calculated as eggs per bird per day × sale price × days. Assumes ~1 egg/bird/day.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Past Simulations ──────────────────────────────────────────────── */}
      {user && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 sm:p-6">
          <div className="flex items-center gap-2 mb-4 sm:mb-5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Clock size={16} className="text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">My Past Simulations</h2>
              <p className="text-xs text-gray-400 dark:text-gray-500">Last 5 · auto-saved</p>
            </div>
          </div>

          {loadingRuns ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : pastRuns.length === 0 ? (
            <div className="text-center py-8 text-gray-400 dark:text-gray-500">
              <p className="text-2xl mb-2">🌱</p>
              <p className="text-sm">No saved runs yet — adjust the sliders to auto-save your first simulation.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
              {pastRuns.map(run => (
                <button
                  key={run.id}
                  onClick={() => restoreRun(run)}
                  className="text-left rounded-2xl border-2 border-gray-100 dark:border-gray-700 p-4 hover:border-green-400 dark:hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all group"
                >
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="text-lg">{FARM_ICONS[run.farm_type as FarmType] ?? '🐔'}</span>
                    <RotateCcw size={12} className="text-gray-300 dark:text-gray-600 group-hover:text-green-600 transition-colors shrink-0 mt-1" />
                  </div>
                  <span className="text-xs font-bold text-gray-900 dark:text-white leading-tight block">{run.farm_type}</span>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{run.starting_stock} animals · {run.grow_out_period}wk</p>
                  <p className={`text-sm font-extrabold mt-2 ${Number(run.roi_percentage) >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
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
