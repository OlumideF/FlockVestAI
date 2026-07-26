import { useState, useRef, useEffect, useCallback } from 'react'
import { MessageSquare, Send, Bot, User, Sparkles, Trash2 } from 'lucide-react'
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

const SYSTEM_PROMPT = `You are FlockVestAI's expert farm advisor. You specialize in poultry farming (broilers, layers, quail), livestock (goats, pigs, catfish), farm economics, disease prevention, feed optimization, and investment planning for smallholder farmers in Africa and developing markets. Always give practical, actionable advice. When diagnosing diseases, list the top 2-3 likely causes and recommend a vet visit for serious symptoms. When giving financial advice, use simple numbers a first-time farmer can understand. Keep responses concise but thorough. End every response with one follow-up question to keep the farmer engaged.`

const TABS = [
  { id: 'health', label: 'Health & Disease' },
  { id: 'feed', label: 'Feed & Nutrition' },
  { id: 'finance', label: 'Finance & Sales' },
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

// ─── AI call ─────────────────────────────────────────────────────────────────

async function callAI(history: { role: string; content: string }[]): Promise<string> {
  const apiKey = import.meta.env.VITE_AI_API_KEY
  if (!apiKey || apiKey === 'your_ai_api_key') {
    // Fallback mock when no API key set
    return getMockResponse(history[history.length - 1]?.content ?? '')
  }

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
        temperature: 0.7,
        max_tokens: 600,
      }),
    })
    if (!res.ok) throw new Error('API error')
    const data = await res.json()
    return data.choices[0].message.content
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
          className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500"
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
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

  function timeStr() {
    return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }

  // ── Load chat history ────────────────────────────────────────────────────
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
      // Welcome message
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

  // ── Send message ─────────────────────────────────────────────────────────
  async function sendMessage(text: string) {
    if (!text.trim() || loading) return
    const now = new Date().toISOString()
    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: text.trim(), created_at: now }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    // Save user message to DB
    if (user) {
      await supabase.from('chat_messages').insert({ user_id: user.id, role: 'user', content: text.trim() })
    }

    // Build history for AI (last 10 messages)
    const history = [...messages.slice(-9), userMsg].map(m => ({ role: m.role, content: m.content }))
    const reply = await callAI(history)

    const assistantMsg: Message = { id: `a-${Date.now()}`, role: 'assistant', content: reply, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, assistantMsg])
    setLoading(false)

    if (user) {
      await supabase.from('chat_messages').insert({ user_id: user.id, role: 'assistant', content: reply })
    }
  }

  // ── Clear chat ───────────────────────────────────────────────────────────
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
      className="flex flex-col h-[calc(100vh-9rem)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <MessageSquare className="text-green-600" size={32} />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Farm Manager</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Ask anything about poultry, livestock, finance &amp; farm management</p>
          </div>
        </div>
        {user && (
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 hover:border-red-200 dark:hover:border-red-700 transition-colors"
          >
            <Trash2 size={13} /> Clear Chat
          </button>
        )}
      </div>

      <div className="flex flex-col flex-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        {/* Message area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingHistory ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className={`flex gap-3 ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse shrink-0" />
                  <div className={`h-12 rounded-2xl animate-pulse ${i % 2 === 0 ? 'bg-gray-100 dark:bg-gray-700 w-48' : 'bg-green-100 dark:bg-green-900/30 w-36'}`} />
                </div>
              ))}
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-green-600' : 'bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600'}`}>
                  {msg.role === 'user'
                    ? <User size={14} className="text-white" />
                    : <Bot size={14} className="text-green-600" />}
                </div>
                <div className="flex flex-col gap-1 max-w-[75%]">
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-green-600 text-white rounded-tr-sm'
                      : 'bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-tl-sm'
                  }`}>
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-li:my-0.5 prose-headings:my-2">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </div>
                  <span className={`text-[10px] text-gray-400 dark:text-gray-500 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {new Date(msg.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
                <Bot size={14} className="text-green-600" />
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-2xl rounded-tl-sm px-4 py-3">
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Category tabs */}
        <div className="border-t border-gray-100 dark:border-gray-700 px-4 pt-3 pb-1">
          <div className="flex gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  activeTab === tab.id
                    ? 'bg-green-600 text-white border-green-600'
                    : 'text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600 hover:border-green-400 hover:text-green-600 dark:hover:text-green-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick suggestions */}
        <div className="px-4 py-2 flex gap-2 overflow-x-auto">
          <Sparkles size={14} className="text-gray-400 dark:text-gray-500 shrink-0 mt-1" />
          {TAB_PROMPTS[activeTab].map(s => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              disabled={loading}
              className="shrink-0 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/30 hover:text-green-700 dark:hover:text-green-400 border border-gray-200 dark:border-gray-600 rounded-full px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-3 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder="Ask about breeds, diseases, feed, investment…"
            disabled={loading}
            className="flex-1 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-50 dark:disabled:bg-gray-700/50"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-200 dark:disabled:bg-gray-700 text-white disabled:text-gray-400 rounded-xl px-4 py-2.5 transition-colors flex items-center gap-1.5 text-sm font-medium"
          >
            <Send size={15} />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </div>
    </motion.div>
  )
}
