import { useState } from 'react'
import { BarChart2, TrendingUp, Egg, AlertCircle } from 'lucide-react'

const FARM_TYPES = ['Broiler Chickens', 'Layers (Egg Farm)', 'Goats', 'Pigs'] as const
type FarmType = (typeof FARM_TYPES)[number]

const DEFAULTS: Record<FarmType, { stock: number; feedCostPerUnit: number; salePrice: number }> = {
  'Broiler Chickens':  { stock: 500,  feedCostPerUnit: 1.2,  salePrice: 8   },
  'Layers (Egg Farm)': { stock: 300,  feedCostPerUnit: 1.5,  salePrice: 0.3 },
  'Goats':             { stock: 50,   feedCostPerUnit: 3.0,  salePrice: 80  },
  'Pigs':              { stock: 30,   feedCostPerUnit: 5.0,  salePrice: 120 },
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className={`rounded-xl border p-5 bg-white shadow-sm`}>
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function SimulatorPage() {
  const [farmType, setFarmType] = useState<FarmType>('Broiler Chickens')
  const [stock, setStock] = useState(DEFAULTS[farmType].stock)
  const [feedCost, setFeedCost] = useState(DEFAULTS[farmType].feedCostPerUnit)
  const [salePrice, setSalePrice] = useState(DEFAULTS[farmType].salePrice)
  const [weeks, setWeeks] = useState(8)
  const [mortality, setMortality] = useState(5)

  const handleFarmChange = (type: FarmType) => {
    setFarmType(type)
    setStock(DEFAULTS[type].stock)
    setFeedCost(DEFAULTS[type].feedCostPerUnit)
    setSalePrice(DEFAULTS[type].salePrice)
  }

  const survivors = Math.round(stock * (1 - mortality / 100))
  const totalFeedCost = feedCost * stock * weeks
  const totalSetupCost = stock * 5 // estimated setup/housing per head
  const totalCost = totalFeedCost + totalSetupCost
  const revenue = survivors * salePrice * (farmType === 'Layers (Egg Farm)' ? weeks * 7 : 1)
  const profit = revenue - totalCost
  const roi = totalCost > 0 ? ((profit / totalCost) * 100).toFixed(1) : '0'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <BarChart2 className="text-green-600" size={32} />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Farm Business Simulator</h1>
          <p className="text-sm text-gray-500">Model your farm's profitability before you invest a single naira</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 text-base">Configure Your Farm</h2>

          {/* Farm type */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">Farm Type</label>
            <select
              value={farmType}
              onChange={e => handleFarmChange(e.target.value as FarmType)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {FARM_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          {/* Stock */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Starting Stock <span className="text-gray-400">({stock} animals)</span>
            </label>
            <input
              type="range" min={10} max={5000} step={10}
              value={stock}
              onChange={e => setStock(Number(e.target.value))}
              className="w-full accent-green-600"
            />
          </div>

          {/* Weeks */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Grow-out Period <span className="text-gray-400">({weeks} weeks)</span>
            </label>
            <input
              type="range" min={4} max={52} step={1}
              value={weeks}
              onChange={e => setWeeks(Number(e.target.value))}
              className="w-full accent-green-600"
            />
          </div>

          {/* Feed cost */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Feed Cost / Animal / Week ($)
            </label>
            <input
              type="number" min={0} step={0.1}
              value={feedCost}
              onChange={e => setFeedCost(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Sale price */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Sale Price / Unit ($)
            </label>
            <input
              type="number" min={0} step={0.5}
              value={salePrice}
              onChange={e => setSalePrice(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Mortality */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-700">
              Expected Mortality <span className="text-gray-400">({mortality}%)</span>
            </label>
            <input
              type="range" min={0} max={30} step={1}
              value={mortality}
              onChange={e => setMortality(Number(e.target.value))}
              className="w-full accent-red-500"
            />
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-5">
          {/* KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Projected Revenue" value={`$${revenue.toLocaleString()}`} color="text-green-700" />
            <StatCard label="Total Cost" value={`$${totalCost.toLocaleString()}`} color="text-red-600" />
            <StatCard
              label="Net Profit"
              value={`$${profit.toLocaleString()}`}
              color={profit >= 0 ? 'text-green-700' : 'text-red-600'}
            />
            <StatCard label="ROI" value={`${roi}%`} color={Number(roi) >= 0 ? 'text-blue-600' : 'text-red-600'} />
          </div>

          {/* Cost breakdown */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Cost Breakdown</h2>
            <div className="space-y-3">
              {[
                { label: 'Setup & Housing', value: totalSetupCost },
                { label: 'Feed (total cycle)', value: totalFeedCost },
                { label: 'Mortality Loss', value: (stock - survivors) * salePrice },
              ].map(({ label, value }) => {
                const pct = totalCost > 0 ? (value / (totalCost + (stock - survivors) * salePrice)) * 100 : 0
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>{label}</span>
                      <span className="font-medium">${value.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tip banner */}
          <div className={`flex gap-3 rounded-xl p-4 text-sm border ${profit >= 0 ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {profit >= 0
              ? <TrendingUp size={18} className="shrink-0 mt-0.5" />
              : <AlertCircle size={18} className="shrink-0 mt-0.5" />
            }
            <p>
              {profit >= 0
                ? `Your ${farmType} farm looks profitable! An ROI of ${roi}% over ${weeks} weeks is a solid start.`
                : `This configuration is running at a loss. Try reducing feed costs, increasing stock size, or adjusting your sale price.`
              }
            </p>
          </div>

          {/* Egg production note for layers */}
          {farmType === 'Layers (Egg Farm)' && (
            <div className="flex gap-3 rounded-xl p-4 text-sm border bg-yellow-50 border-yellow-200 text-yellow-800">
              <Egg size={18} className="shrink-0 mt-0.5" />
              <p>Layer revenue is calculated as eggs per bird per day × sale price × days. Assumes ~1 egg/bird/day.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
