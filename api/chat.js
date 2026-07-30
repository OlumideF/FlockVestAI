/**
 * Vercel Serverless Function — /api/chat
 * Secure server-side proxy to IBM watsonx.ai (Granite model).
 * IBM credentials never leave the server; only this function
 * sees WATSONX_API_KEY, WATSONX_PROJECT_ID, WATSONX_URL.
 */

const WATSONX_URL    = process.env.WATSONX_URL    || 'https://us-south.ml.cloud.ibm.com'
const WATSONX_APIKEY = process.env.WATSONX_API_KEY
const PROJECT_ID     = process.env.WATSONX_PROJECT_ID

// Preferred model; Vercel env var MODEL_ID overrides for easy switching.
const MODEL_ID = process.env.WATSONX_MODEL_ID || 'ibm/granite-13b-chat-v2'

const SYSTEM_PROMPT =
  'You are FlockVestAI\'s expert farm advisor. You specialize in poultry farming ' +
  '(broilers, layers, quail), livestock (goats, pigs, catfish), farm economics, ' +
  'disease prevention, feed optimization, and investment planning for smallholder ' +
  'farmers in Africa and developing markets. Always give practical, actionable advice. ' +
  'When diagnosing diseases, list the top 2-3 likely causes and recommend a vet visit ' +
  'for serious symptoms. When giving financial advice, use simple numbers a first-time ' +
  'farmer can understand. Keep responses concise but thorough. End every response with ' +
  'one follow-up question to keep the farmer engaged.'

// ── IAM token cache ──────────────────────────────────────────────────────────
let _iamToken   = null
let _iamExpires = 0

async function getIAMToken() {
  if (_iamToken && Date.now() < _iamExpires - 60_000) return _iamToken

  const res = await fetch('https://iam.cloud.ibm.com/identity/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
      apikey: WATSONX_APIKEY,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`IAM token error ${res.status}: ${err}`)
  }

  const json = await res.json()
  _iamToken   = json.access_token
  // expires_in is in seconds; convert to ms
  _iamExpires = Date.now() + (json.expires_in || 3600) * 1000
  return _iamToken
}

// ── Build a single prompt string from conversation history ───────────────────
function buildPrompt(messages) {
  let prompt = `<|system|>\n${SYSTEM_PROMPT}\n`
  for (const msg of messages) {
    if (msg.role === 'user') {
      prompt += `<|user|>\n${msg.content}\n`
    } else if (msg.role === 'assistant') {
      prompt += `<|assistant|>\n${msg.content}\n`
    }
  }
  prompt += '<|assistant|>\n'
  return prompt
}

// ── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!WATSONX_APIKEY || !PROJECT_ID) {
    return res.status(500).json({
      reply: 'Server configuration error: IBM watsonx credentials are not set. Please contact the administrator.',
    })
  }

  const { messages = [], userMessage = '' } = req.body || {}

  // Build history: include previous messages + the new user message
  const history = [
    ...messages.slice(-10),
    ...(userMessage ? [{ role: 'user', content: userMessage }] : []),
  ]

  try {
    const token  = await getIAMToken()
    const prompt = buildPrompt(history)

    const wxRes = await fetch(
      `${WATSONX_URL}/ml/v1/text/generation?version=2023-05-29`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model_id: MODEL_ID,
          project_id: PROJECT_ID,
          input: prompt,
          parameters: {
            decoding_method: 'greedy',
            max_new_tokens: 600,
            repetition_penalty: 1.1,
            stop_sequences: ['<|user|>', '<|system|>'],
          },
        }),
      },
    )

    if (!wxRes.ok) {
      const errBody = await wxRes.text()
      console.error('watsonx error', wxRes.status, errBody)

      // If preferred model unavailable, surface a helpful message
      if (wxRes.status === 404 || wxRes.status === 422) {
        return res.status(200).json({
          reply:
            "I'm having trouble connecting to the AI engine right now. Please try again in a moment, or contact support if the issue persists.",
        })
      }
      throw new Error(`watsonx ${wxRes.status}`)
    }

    const data  = await wxRes.json()
    const reply = data?.results?.[0]?.generated_text?.trim() || ''

    if (!reply) throw new Error('Empty response from watsonx')

    return res.status(200).json({ reply })
  } catch (err) {
    console.error('chat handler error:', err)
    return res.status(200).json({
      reply:
        "I'm sorry, I couldn't process your request right now. Please check your connection and try again. If you need urgent help, consult your local agricultural extension officer.",
    })
  }
}
