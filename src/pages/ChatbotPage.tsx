import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Sparkles, Trash2, Stethoscope, Wheat, TrendingUp } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

// ─── Types & Constants ────────────────────────────────────────────────────────

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

const TABS = [
  { id: 'health',   label: 'Health & Disease', icon: Stethoscope, emoji: '🩺' },
  { id: 'feed',     label: 'Feed & Nutrition',  icon: Wheat,        emoji: '🌾' },
  { id: 'finance',  label: 'Finance & Sales',   icon: TrendingUp,   emoji: '💰' },
] as const
type Tab = (typeof TABS)[number]['id']

const TAB_PROMPTS: Record<Tab, string[]> = {
  health: [
    'How do I prevent Newcastle disease?',
    'My chickens have diarrhea — what could it be?',
    'What vaccinations do layers need?',
    'Signs of African Swine Fever in pigs?',
  ],
  feed: [
    'What is the best feed for broilers in week 1?',
    'How to reduce feed costs without losing weight gain?',
    'Ideal feed conversion ratio for layers?',
    'Can I use fermented feed for catfish?',
  ],
  finance: [
    'How much capital do I need for 500 broilers?',
    'When is the best time to sell broilers for max profit?',
    'How do I price my eggs competitively?',
    'How to get farm loans in Nigeria?',
  ],
}

// ─── AI call ──────────────────────────────────────────────────────────────────

async function callAI(history: { role: string; content: string }[]): Promise<string> {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    })
    if (!res.ok) throw new Error(`proxy ${res.status}`)
    const data = await res.json()
    return data.reply || getMockResponse(history[history.length - 1]?.content ?? '')
  } catch {
    return getMockResponse(history[history.length - 1]?.content ?? '')
  }
}

function getMockResponse(input: string): string {
  const lower = input.toLowerCase()
  if (lower.includes('breed') || lower.includes('broiler'))
    return `For broilers, **Ross 308** and **Cobb 500** are the top commercial breeds — fast growth, good feed conversion, and widely available.\n\n**For free-range**, try **Kuroiler** or local dual-purpose breeds which are more disease-resistant and need less commercial feed.\n\n**What is your farm size so I can recommend the best breed for your budget?**`
  if (lower.includes('newcastle') || lower.includes('disease'))
    return `Newcastle Disease is one of the deadliest poultry threats. Vaccination protocol:\n\n1. **Day 1** — HB1 (via eye drop or drinking water)\n2. **Day 14** — Lasota booster\n3. **Day 28** — IV strain booster\n4. Every **3 months** — ongoing boosters\n\n> ⚠️ If birds are already showing symptoms, consult a vet immediately.\n\n**Have you vaccinated your current flock this cycle?**`
  if (lower.includes('capital') || lower.includes('cost') || lower.includes('money'))
    return `A 500-bird broiler operation budget:\n\n| Item | Est. Cost |\n|---|---|\n| Pen construction | $800–$1,200 |\n| Day-old chicks (500) | $250–$400 |\n| Feed (starter + grower) | $600–$900 |\n| Vaccines & meds | $80–$120 |\n| Equipment | $150–$250 |\n| **Total** | **~$1,900–$2,870** |\n\nExpected revenue at 8 weeks: **$3,500–$4,500** → ROI of 20–40%.\n\n**Would you like a breakdown for a different farm size or type?**`
  return `Great question! As your AI Farm Manager, here's what I recommend:\n\n- Start with a **small, manageable flock** to learn the basics before scaling.\n- Keep **detailed records** of feed intake, mortality, and expenses from day one.\n- Build relationships with a **local veterinarian** — prevention is far cheaper than treatment.\n- Join a **local farmer cooperative** for bulk feed discounts and market access.\n\n**What specific aspect of farm management would you like to explore first — health, feed, or finances?**`
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex gap-1.5 items-center py-1">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-green-400 dark:bg-green-500"
          animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ChatbotPage() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('health')
  const bottomRef = useRef<HTMLDivElement>(null)

  const loadHistory = useCallback(async () => {
    if (!user) return
    setLoadingHistory(true)
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(20)

    if (data && data.length > 0) {
      setMessages(data as Message[])
    } else {
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: "👋 Hi! I'm your AI Farm Manager. I can help you with breed selection, disease prevention, feed formulation, investment planning, and anything else about running a profitable farm. What would you like to know?",
        created_at: new Date().toISOString(),
      }])
    }
    setLoadingHistory(false)
  }, [user])

  useEffect(() => { loadHistory() }, [loadHistory])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return
    const now = new Date().toISOString()
    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: text.trim(), created_at: now }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    if (user) {
      await supabase.from('chat_messages').insert({ user_id: user.id, role: 'user', content: text.trim() })
    }

    const history = [...messages.slice(-9), userMsg].map(m => ({ role: m.role, content: m.content }))
    const reply = await callAI(history)

    const assistantMsg: Message = { id: `a-${Date.now()}`, role: 'assistant', content: reply, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, assistantMsg])
    setLoading(false)

    if (user) {
      await supabase.from('chat_messages').insert({ user_id: user.id, role: 'assistant', content: reply })
    }
  }

  async function clearChat() {
    if (!user) return
    await supabase.from('chat_messages').delete().eq('user_id', user.id)
    setMessages([{
      id: 'welcome-new',
      role: 'assistant',
      content: "Chat cleared! How can I help you today? 🌱",
      created_at: new Date().toISOString(),
    }])
    toast.success('Chat history cleared')
  }



  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col h-chat"
    >
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-md shrink-0">
            <Bot size={20} className="text-white sm:hidden" />
            <Bot size={24} className="text-white hidden sm:block" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold text-gray-900 dark:text-white leading-tight truncate">AI Farm Manager</h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 hidden sm:block">Ask anything about poultry, livestock, finance &amp; farm management</p>
          </div>
        </div>
        {user && (
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 border-2 border-gray-200 dark:border-gray-700 rounded-xl px-2.5 sm:px-3 py-2 hover:border-red-200 dark:hover:border-red-800 transition-colors shrink-0 min-h-[36px]"
          >
            <Trash2 size={13} />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        )}
      </div>

      <div className="flex flex-col flex-1 bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {/* ── Message area ────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
          {loadingHistory ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className={`flex gap-3 ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse shrink-0" />
                  <div className={`h-14 rounded-2xl animate-pulse ${i % 2 === 0 ? 'bg-gray-100 dark:bg-gray-700 w-52' : 'bg-green-100 dark:bg-green-900/30 w-40'}`} />
                </div>
              ))}
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`flex gap-2 sm:gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-green-500 to-green-700'
                    : 'bg-white dark:bg-gray-700 border-2 border-green-200 dark:border-green-700'
                }`}>
                  {msg.role === 'user'
                    ? <User size={12} className="text-white" />
                    : <Bot size={13} className="text-green-600 dark:text-green-400" />}
                </div>
                <div className="flex flex-col gap-1 max-w-[82%] sm:max-w-[76%]">
                  <div className={`rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-green-600 text-white rounded-tr-sm shadow-sm'
                      : 'bg-gray-50 dark:bg-gray-700/80 text-gray-800 dark:text-gray-100 border-2 border-gray-100 dark:border-gray-600 rounded-tl-sm'
                  }`}>
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-li:my-0.5 prose-headings:my-2 prose-headings:font-bold">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </div>
                  <span className={`text-[10px] font-medium text-gray-400 dark:text-gray-500 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {new Date(msg.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex gap-3">
              <div className="w-9 h-9 rounded-full bg-white dark:bg-gray-700 border-2 border-green-200 dark:border-green-700 flex items-center justify-center shadow-sm">
                <Bot size={15} className="text-green-600 dark:text-green-400" />
              </div>
              <div className="bg-gray-50 dark:bg-gray-700/80 border-2 border-gray-100 dark:border-gray-600 rounded-2xl rounded-tl-sm px-4 py-3">
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* ── Category tabs ────────────────────────────────────────────────── */}
        <div className="border-t-2 border-gray-100 dark:border-gray-700 px-3 sm:px-4 pt-2.5 pb-2 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex gap-1.5 sm:gap-2">
            {TABS.map(tab => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 sm:flex-none flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-xl border-2 text-xs font-bold transition-all min-h-[36px] ${
                    isActive
                      ? 'bg-green-600 text-white border-green-600 shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600 hover:border-green-400 hover:text-green-700 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/10'
                  }`}
                >
                  <span className="text-sm">{tab.emoji}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden text-[10px] leading-tight text-center">{tab.label.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Quick suggestions ────────────────────────────────────────────── */}
        <div className="px-3 sm:px-4 py-2 flex gap-1.5 sm:gap-2 overflow-x-auto bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700/50 scrollbar-hide">
          <Sparkles size={12} className="text-amber-500 dark:text-amber-400 shrink-0 mt-1.5" />
          {TAB_PROMPTS[activeTab].map(s => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              disabled={loading}
              className="shrink-0 text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400 border-2 border-gray-200 dark:border-gray-600 hover:border-green-300 dark:hover:border-green-600 rounded-xl px-2.5 sm:px-3 py-1.5 transition-colors disabled:opacity-50 min-h-[32px]"
            >
              {s}
            </button>
          ))}
        </div>

        {/* ── Input bar — pb-safe keeps it above the keyboard on iOS ───────── */}
        <div className="border-t-2 border-gray-100 dark:border-gray-700 p-2.5 sm:p-3 flex gap-2 bg-white dark:bg-gray-800 pb-safe">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder="Ask about breeds, diseases, feed…"
            disabled={loading}
            className="flex-1 border-2 border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-3 sm:px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-green-400 transition-colors disabled:opacity-60"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-200 dark:disabled:bg-gray-700 text-white disabled:text-gray-400 rounded-xl px-3 sm:px-4 py-2.5 transition-colors flex items-center gap-1.5 text-sm font-bold shadow-sm disabled:shadow-none min-w-[44px] justify-center"
          >
            <Send size={15} />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </div>
    </motion.div>
  )
}
