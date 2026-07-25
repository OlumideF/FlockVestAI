import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Bot, User, Loader2, Sparkles } from 'lucide-react'

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
}

const SUGGESTIONS = [
  'What is the best breed of broiler chicken for beginners?',
  'How do I prevent Newcastle disease in my flock?',
  'What is a good feed conversion ratio for pigs?',
  'How much capital do I need to start a 500-bird poultry farm?',
  'What vaccinations does my goat herd need?',
]

const MOCK_RESPONSES: Record<string, string> = {
  default: `Great question! As your AI Farm Manager, here's what I recommend:\n\n• Start with a small, manageable flock to learn the basics before scaling.\n• Keep detailed records of feed intake, mortality, and expenses from day one.\n• Build relationships with a local veterinarian — prevention is far cheaper than treatment.\n• Join a local farmer cooperative for bulk feed discounts and market access.\n\nFeel free to ask me about specific breeds, diseases, feed formulation, or financial planning!`,
}

function getResponse(input: string): Promise<string> {
  return new Promise(resolve => {
    setTimeout(() => {
      const lower = input.toLowerCase()
      if (lower.includes('breed') || lower.includes('broiler'))
        resolve('For broilers, **Ross 308** and **Cobb 500** are the top commercial breeds — fast growth, good feed conversion, and widely available. For free-range, try **Kuroiler** or local dual-purpose breeds which are more disease-resistant and need less commercial feed.')
      else if (lower.includes('newcastle') || lower.includes('disease') || lower.includes('vaccin'))
        resolve('Newcastle Disease is one of the deadliest poultry threats. Vaccination protocol:\n\n1. **Day 1** — HB1 (via eye drop or drinking water)\n2. **Day 14** — Lasota booster\n3. **Day 28** — IV strain booster\n4. Every **3 months** — ongoing boosters\n\nAlso maintain strict biosecurity: disinfect footbaths, limit visitors, and quarantine new birds for 2 weeks.')
      else if (lower.includes('feed conversion') || lower.includes('fcr') || lower.includes('pig'))
        resolve('A good Feed Conversion Ratio (FCR) for pigs is **2.5–3.0** (kg feed per kg weight gain). For broilers target **1.8–2.0**. FCR improves with:\n• Quality balanced feed\n• Good water access (ad-lib)\n• Stress-free environment\n• Disease control\n\nTrack your FCR weekly — a rising FCR is an early warning sign of a health or management problem.')
      else if (lower.includes('capital') || lower.includes('cost') || lower.includes('invest') || lower.includes('money'))
        resolve('A 500-bird broiler operation budget (approximate):\n\n| Item | Est. Cost |\n|---|---|\n| Pen construction | $800–$1,200 |\n| Day-old chicks (500) | $250–$400 |\n| Starter + grower feed | $600–$900 |\n| Vaccines & medications | $80–$120 |\n| Equipment (feeders, drinkers) | $150–$250 |\n| **Total** | **~$1,900–$2,870** |\n\nExpected revenue at 8 weeks: $3,500–$4,500. ROI of 20–40% per cycle is realistic for well-managed flocks.')
      else if (lower.includes('goat') || lower.includes('vaccination'))
        resolve('Core goat vaccination schedule:\n\n• **PPR (Peste des Petits Ruminants)** — Every 3 years (or annually in endemic areas)\n• **FMD** — Twice yearly in endemic zones\n• **Enterotoxemia (CD&T)** — Annually, plus booster before kidding\n• **Anthrax** — Annually in risk areas\n\nAlso deworm every 3–4 months and do annual hoof trimming. Kids need vaccines at 4–6 weeks old.')
      else
        resolve(MOCK_RESPONSES.default)
    }, 1200)
  })
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      text: "👋 Hi! I'm your AI Farm Manager. I can help you with breed selection, disease prevention, feed formulation, investment planning, and anything else about running a profitable poultry or livestock farm. What would you like to know?",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return
    const userMsg: Message = { id: Date.now(), role: 'user', text: text.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    const reply = await getResponse(text)
    setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: reply }])
    setLoading(false)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <MessageSquare className="text-green-600" size={32} />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Farm Manager</h1>
          <p className="text-sm text-gray-500">Ask anything about poultry, livestock, finance &amp; farm management</p>
        </div>
      </div>

      <div className="flex flex-col flex-1 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Message area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-green-600' : 'bg-gray-100 border border-gray-200'}`}>
                {msg.role === 'user'
                  ? <User size={14} className="text-white" />
                  : <Bot size={14} className="text-green-600" />
                }
              </div>
              {/* Bubble */}
              <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-green-600 text-white rounded-tr-sm'
                  : 'bg-gray-50 text-gray-800 border border-gray-200 rounded-tl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center">
                <Bot size={14} className="text-green-600" />
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 text-gray-400 text-sm">
                <Loader2 size={14} className="animate-spin" />
                Thinking…
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick suggestions */}
        <div className="border-t border-gray-100 px-4 py-2 flex gap-2 overflow-x-auto scrollbar-hide">
          <Sparkles size={14} className="text-gray-400 shrink-0 mt-1" />
          {SUGGESTIONS.map(s => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              disabled={loading}
              className="shrink-0 text-xs text-gray-600 bg-gray-50 hover:bg-green-50 hover:text-green-700 border border-gray-200 rounded-full px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="border-t border-gray-200 p-3 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
            placeholder="Ask about breeds, diseases, feed, investment…"
            disabled={loading}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-50"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-200 text-white rounded-xl px-4 py-2.5 transition-colors flex items-center gap-1.5 text-sm font-medium"
          >
            <Send size={15} />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </div>
    </div>
  )
}
