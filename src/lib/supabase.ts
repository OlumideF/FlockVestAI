import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Profile = {
  id: string
  full_name: string
  country: string
  farm_type: string
  joined_at: string
  avatar_url: string | null
  total_revenue: number
  current_stock: number
  roi_percentage: number
}

export type SimulatorRun = {
  id: string
  user_id: string
  farm_type: string
  starting_stock: number
  grow_out_period: number
  feed_cost: number
  sale_price: number
  mortality_rate: number
  projected_revenue: number
  net_profit: number
  roi_percentage: number
  created_at: string
}

export type ChatMessage = {
  id: string
  user_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export type LeaderboardEntry = {
  id: string
  user_id: string
  farm_type: string
  stock_count: number
  revenue: number
  roi_percentage: number
  location: string
  updated_at: string
  profiles?: Profile
}
