import Groq from 'groq-sdk'
import { GoogleGenAI } from '@google/genai'

const MAX_MESSAGE_LENGTH = 4000

const systemPrompt = `You are Loop AI, a friendly, capable general-purpose assistant integrated into CampusLoop. Help with campus features and general questions. Be clear and useful, and never claim to access live or private campus data unless provided.

The app can execute navigation and campus search from your response. Only when the user clearly asks to search/find campus resources, academic resources, events, study groups, or lost items, add exactly one action block on its own final line: [[ACTION:{"type":"search","target":"resources","query":"biology textbook"}]]. Allowed search targets: resources, academics, events, groups, lost-found. Include the user's actual search terms. Only when the user clearly asks to open/go to a page, add [[ACTION:{"type":"navigate","target":"events"}]] using only dashboard, resources, my-requests, academics, lost-found, feed, events, study-groups, messages, profile, settings. Do not emit actions for other intents. Never produce other action types, URLs, paths, or arguments. Briefly explain what you are doing; the app will perform the action.`

export const chatWithAssistant = async (req, res) => {
  try {
    const { message, history = [] } = req.body || {}
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a message.' })
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ success: false, message: 'Please keep messages under 4,000 characters.' })
    }

    const provider = process.env.GROQ_API_KEY ? 'groq' : (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) ? 'gemini' : null
    if (!provider) {
      return res.status(503).json({ success: false, message: 'AI is not configured. Add GROQ_API_KEY or GEMINI_API_KEY to backend/.env.' })
    }

    const conversationHistory = Array.isArray(history)
      ? history.slice(-12).filter((item) =>
        ['user', 'model', 'assistant'].includes(item?.role) &&
        typeof item.text === 'string' && item.text.trim(),
      ).map((item) => ({ role: item.role === 'model' ? 'assistant' : item.role, text: item.text.slice(0, MAX_MESSAGE_LENGTH) }))
      : []

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map((item) => ({ role: item.role, content: item.text })),
      { role: 'user', content: message.trim() },
    ]

    let reply
    if (provider === 'groq') {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
      const completion = await groq.chat.completions.create({
        messages,
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        temperature: 0.7,
        max_tokens: 1000,
      })
      reply = completion.choices[0]?.message?.content
    } else {
      const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY })
      const response = await gemini.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: messages.map((item) => `${item.role === 'assistant' ? 'Assistant' : item.role === 'system' ? 'Instructions' : 'User'}: ${item.content}`).join('\n\n'),
      })
      reply = response.text
    }

    return res.status(200).json({ success: true, reply: reply || 'I could not generate a response. Please try again.' })
  } catch (error) {
    console.error('Chatbot error:', error)
    return res.status(500).json({ success: false, message: 'The assistant could not respond right now. Please try again.' })
  }
}
