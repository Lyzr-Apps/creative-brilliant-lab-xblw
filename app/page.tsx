'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Loader2, Activity } from 'lucide-react'
import { IoSend, IoRestaurant, IoChevronDown, IoWarning, IoPersonCircle } from 'react-icons/io5'
import { GiCookingPot } from 'react-icons/gi'

const AGENT_ID = '69944702a85bf3e9587ef9e4'
const AGENT_NAME = 'Chef Buddy Agent'

const THEME_VARS = {
  '--background': '40 30% 96%',
  '--foreground': '30 25% 18%',
  '--card': '40 35% 98%',
  '--card-foreground': '30 25% 18%',
  '--primary': '25 55% 40%',
  '--primary-foreground': '40 30% 98%',
  '--secondary': '40 25% 90%',
  '--secondary-foreground': '30 25% 22%',
  '--accent': '15 60% 45%',
  '--accent-foreground': '40 30% 98%',
  '--muted': '40 20% 88%',
  '--muted-foreground': '30 15% 45%',
  '--border': '35 25% 82%',
  '--input': '35 20% 75%',
  '--ring': '25 55% 40%',
  '--radius': '0.5rem',
} as React.CSSProperties

interface ChatMessage {
  role: 'user' | 'chef' | 'error'
  content: string
}

const SAMPLE_MESSAGES: ChatMessage[] = [
  { role: 'user', content: 'I have chicken, garlic, and lemon in my fridge. What can I make?' },
  { role: 'chef', content: '## Lemon Garlic Chicken\n\nGreat ingredients! Here\'s a simple yet delicious recipe:\n\n### Ingredients\n- 4 chicken thighs (bone-in, skin-on)\n- 4 cloves garlic, minced\n- 2 lemons (juice of both, zest of one)\n- 2 tablespoons olive oil\n- Salt and pepper to taste\n- Fresh herbs (optional: thyme or rosemary)\n\n### Instructions\n1. Preheat your oven to 400F (200C).\n2. Pat the chicken thighs dry and season generously with salt and pepper.\n3. In a small bowl, mix the minced garlic, lemon juice, lemon zest, and olive oil.\n4. Place the chicken in a baking dish and pour the lemon garlic mixture over it.\n5. Roast for 35-40 minutes until the skin is golden and crispy.\n6. Let rest for 5 minutes before serving.\n\n### Tips\n- **Crispy skin:** Make sure the chicken is dry before seasoning.\n- **Extra flavor:** Add a splash of white wine to the pan before roasting.\n- **Serving:** Pairs beautifully with roasted vegetables or a simple green salad.' },
  { role: 'user', content: 'How do I know when the chicken is fully cooked?' },
  { role: 'chef', content: '## Checking Chicken Doneness\n\nGreat question -- food safety is important! Here are reliable methods:\n\n### The Best Way: Use a Meat Thermometer\n- Insert into the **thickest part** of the thigh, avoiding bone\n- Target temperature: **165F (74C)**\n- This is the most accurate and safest method\n\n### Visual Cues\n- **Juices run clear** when you pierce the thickest part (not pink or red)\n- **Meat is opaque** all the way through with no pink areas\n- **Joints move easily** -- the leg should wiggle freely at the joint\n- **Skin is golden brown** and crispy\n\n### Common Mistakes to Avoid\n1. Cutting into the meat too early -- this releases juices and dries it out\n2. Relying only on cooking time -- oven temperatures vary\n3. Not letting it rest -- always rest 5 minutes after cooking\n\n**Pro tip:** Invest in an instant-read thermometer. It\'s the single best kitchen tool for perfectly cooked proteins every time!' },
]

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2" style={{ lineHeight: '1.65' }}>
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1" style={{ color: 'hsl(15, 60%, 45%)' }}>
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1" style={{ color: 'hsl(25, 55%, 40%)' }}>
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2" style={{ color: 'hsl(25, 55%, 40%)' }}>
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm" style={{ color: 'hsl(30, 25%, 18%)' }}>
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm" style={{ color: 'hsl(30, 25%, 18%)' }}>
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm" style={{ color: 'hsl(30, 25%, 18%)' }}>
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    return part
  })
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 max-w-[85%]">
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'hsl(15, 60%, 45%)' }}>
        <GiCookingPot className="w-4 h-4" style={{ color: 'hsl(40, 30%, 98%)' }} />
      </div>
      <div className="rounded-2xl rounded-tl-sm px-4 py-3 shadow-md" style={{ backgroundColor: 'hsl(40, 35%, 98%)', border: '1px solid hsl(35, 25%, 82%)' }}>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'hsl(25, 55%, 40%)', animationDelay: '0ms' }} />
            <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'hsl(25, 55%, 40%)', animationDelay: '150ms' }} />
            <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'hsl(25, 55%, 40%)', animationDelay: '300ms' }} />
          </div>
          <span className="text-xs ml-1" style={{ color: 'hsl(30, 15%, 45%)' }}>
            Chef Buddy is cooking up a response...
          </span>
        </div>
      </div>
    </div>
  )
}

function WelcomeCard({ onSuggestionClick }: { onSuggestionClick: (text: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-12">
      <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-lg" style={{ backgroundColor: 'hsl(15, 60%, 45%)' }}>
        <GiCookingPot className="w-10 h-10" style={{ color: 'hsl(40, 30%, 98%)' }} />
      </div>
      <h2 className="text-2xl font-bold mb-3 text-center font-sans" style={{ color: 'hsl(25, 55%, 40%)' }}>
        Welcome to Chef Buddy
      </h2>
      <p className="text-center max-w-md leading-relaxed text-base font-sans" style={{ color: 'hsl(30, 15%, 45%)', lineHeight: '1.65' }}>
        Hey there! I am your kitchen buddy. Tell me what you are craving or what is in your fridge, and let us cook something wonderful together!
      </p>
      <div className="mt-8 flex flex-wrap gap-2 justify-center max-w-lg">
        {[
          'What can I make with pasta and tomatoes?',
          'Give me a quick 15-minute dinner idea',
          'How do I make fluffy pancakes?',
          'What spices go well with salmon?',
        ].map((suggestion, idx) => (
          <button key={idx} onClick={() => onSuggestionClick(suggestion)} className="px-3 py-2 rounded-full text-xs font-medium cursor-pointer shadow-sm transition-all duration-200 hover:shadow-md hover:scale-105" style={{ backgroundColor: 'hsl(40, 25%, 90%)', color: 'hsl(30, 25%, 22%)', border: '1px solid hsl(35, 25%, 82%)' }}>
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  )
}

function AgentInfoBar({ activeAgentId, isLoading }: { activeAgentId: string | null; isLoading: boolean }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs" style={{ backgroundColor: 'hsl(40, 20%, 88%)', borderBottom: '1px solid hsl(35, 25%, 82%)' }}>
      <GiCookingPot className="w-3.5 h-3.5" style={{ color: 'hsl(15, 60%, 45%)' }} />
      <span className="font-medium" style={{ color: 'hsl(30, 25%, 18%)' }}>{AGENT_NAME}</span>
      <span style={{ color: 'hsl(30, 15%, 45%)' }}>|</span>
      <span className="font-mono text-[10px]" style={{ color: 'hsl(30, 15%, 45%)' }}>{AGENT_ID}</span>
      <div className="ml-auto flex items-center gap-1.5">
        {isLoading ? (
          <>
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'hsl(25, 55%, 40%)' }} />
            <span style={{ color: 'hsl(25, 55%, 40%)' }}>Active</span>
          </>
        ) : (
          <>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'hsl(140, 50%, 45%)' }} />
            <span style={{ color: 'hsl(30, 15%, 45%)' }}>Ready</span>
          </>
        )}
      </div>
    </div>
  )
}

export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const [showScrollButton, setShowScrollButton] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [showActivityPanel, setShowActivityPanel] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatContainerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const agentActivity = useLyzrAgentEvents(sessionId)

  const displayMessages = showSampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [displayMessages, isLoading, scrollToBottom])

  const handleScroll = useCallback(() => {
    const container = chatContainerRef.current
    if (!container) return
    const { scrollTop, scrollHeight, clientHeight } = container
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 120
    setShowScrollButton(!isNearBottom)
  }, [])

  const handleSend = async () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isLoading) return

    const userMsg: ChatMessage = { role: 'user', content: trimmed }
    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsLoading(true)

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    agentActivity.setProcessing(true)

    try {
      const result = await callAIAgent(trimmed, AGENT_ID)

      if (result?.session_id && !sessionId) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const chefMessage = result?.response?.result?.message || result?.response?.result?.text || result?.response?.message || ''
        if (chefMessage) {
          setMessages(prev => [...prev, { role: 'chef', content: chefMessage }])
        } else {
          setMessages(prev => [...prev, { role: 'chef', content: 'I processed your request but got an empty response. Could you try rephrasing?' }])
        }
      } else {
        const errorMsg = result?.error || result?.response?.message || 'Something went wrong.'
        setMessages(prev => [...prev, { role: 'error', content: `Oops, the kitchen got a bit smoky! ${errorMsg}. Try again.` }])
      }
    } catch {
      setMessages(prev => [...prev, { role: 'error', content: 'Oops, the kitchen got a bit smoky! A network error occurred. Try again.' }])
    } finally {
      setIsLoading(false)
      agentActivity.setProcessing(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    const target = e.target
    target.style.height = 'auto'
    target.style.height = Math.min(target.scrollHeight, 140) + 'px'
  }

  const handleSuggestionClick = (text: string) => {
    setInputValue(text)
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 50)
  }

  return (
    <div className="h-screen flex flex-col font-sans" style={{ ...THEME_VARS, backgroundColor: 'hsl(40, 30%, 96%)', color: 'hsl(30, 25%, 18%)' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 shadow-sm flex-shrink-0" style={{ backgroundColor: 'hsl(40, 35%, 98%)', borderBottom: '1px solid hsl(35, 25%, 82%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: 'hsl(25, 55%, 40%)' }}>
            <IoRestaurant className="w-5 h-5" style={{ color: 'hsl(40, 30%, 98%)' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold font-sans" style={{ color: 'hsl(25, 55%, 40%)' }}>
              Chef Buddy
            </h1>
            <p className="text-[11px] leading-none" style={{ color: 'hsl(30, 15%, 45%)' }}>
              Your AI Kitchen Companion
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowActivityPanel(prev => !prev)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 hover:shadow-sm" style={{ backgroundColor: showActivityPanel ? 'hsl(25, 55%, 40%)' : 'hsl(40, 25%, 90%)', color: showActivityPanel ? 'hsl(40, 30%, 98%)' : 'hsl(30, 25%, 22%)', border: '1px solid hsl(35, 25%, 82%)' }}>
            <Activity className="w-3.5 h-3.5" />
            Agent Activity
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'hsl(30, 15%, 45%)' }}>Sample Data</span>
            <Switch checked={showSampleData} onCheckedChange={setShowSampleData} />
          </div>
        </div>
      </header>

      {/* Agent Info Bar */}
      <AgentInfoBar activeAgentId={AGENT_ID} isLoading={isLoading} />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <div ref={chatContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 py-4 md:px-8 relative" style={{ backgroundColor: 'hsl(40, 30%, 96%)' }}>
            {displayMessages.length === 0 && !isLoading ? (
              <WelcomeCard onSuggestionClick={handleSuggestionClick} />
            ) : (
              <div className="max-w-3xl mx-auto space-y-4">
                {displayMessages.map((msg, idx) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={idx} className="flex items-start gap-3 justify-end">
                        <div className="max-w-[80%] rounded-2xl rounded-tr-sm px-4 py-3 shadow-md" style={{ backgroundColor: 'hsl(40, 25%, 90%)', border: '1px solid hsl(35, 25%, 82%)' }}>
                          <p className="text-sm whitespace-pre-wrap" style={{ color: 'hsl(30, 25%, 22%)', lineHeight: '1.65' }}>
                            {msg.content}
                          </p>
                        </div>
                        <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'hsl(25, 55%, 40%)' }}>
                          <IoPersonCircle className="w-5 h-5" style={{ color: 'hsl(40, 30%, 98%)' }} />
                        </div>
                      </div>
                    )
                  }
                  if (msg.role === 'error') {
                    return (
                      <div key={idx} className="flex items-start gap-3 max-w-[85%]">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'hsl(0, 60%, 50%)' }}>
                          <IoWarning className="w-4 h-4" style={{ color: 'hsl(40, 30%, 98%)' }} />
                        </div>
                        <div className="rounded-2xl rounded-tl-sm px-4 py-3 shadow-md" style={{ backgroundColor: 'hsl(0, 40%, 97%)', border: '1px solid hsl(0, 30%, 85%)' }}>
                          <p className="text-sm" style={{ color: 'hsl(0, 50%, 35%)', lineHeight: '1.65' }}>
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    )
                  }
                  return (
                    <div key={idx} className="flex items-start gap-3 max-w-[85%]">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'hsl(15, 60%, 45%)' }}>
                        <GiCookingPot className="w-4 h-4" style={{ color: 'hsl(40, 30%, 98%)' }} />
                      </div>
                      <div className="rounded-2xl rounded-tl-sm px-4 py-3 shadow-lg" style={{ backgroundColor: 'hsl(40, 35%, 98%)', border: '1px solid hsl(35, 25%, 82%)' }}>
                        {renderMarkdown(msg.content)}
                      </div>
                    </div>
                  )
                })}
                {isLoading && <TypingIndicator />}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Scroll to bottom button */}
            {showScrollButton && (
              <button onClick={scrollToBottom} className="fixed bottom-24 right-8 w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:shadow-xl z-10" style={{ backgroundColor: 'hsl(25, 55%, 40%)', color: 'hsl(40, 30%, 98%)' }}>
                <IoChevronDown className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Input Bar */}
          <div className="flex-shrink-0 px-4 py-3 md:px-8" style={{ backgroundColor: 'hsl(40, 35%, 98%)', borderTop: '1px solid hsl(35, 25%, 82%)' }}>
            <div className="max-w-3xl mx-auto flex items-end gap-3">
              <div className="flex-1 rounded-xl shadow-sm overflow-hidden" style={{ border: '1px solid hsl(35, 20%, 75%)', backgroundColor: 'hsl(40, 30%, 96%)' }}>
                <textarea ref={textareaRef} value={inputValue} onChange={handleTextareaChange} onKeyDown={handleKeyDown} placeholder="Ask me anything about cooking..." rows={1} disabled={isLoading} className="w-full px-4 py-3 text-sm resize-none focus:outline-none disabled:opacity-50 font-sans" style={{ backgroundColor: 'transparent', color: 'hsl(30, 25%, 18%)', lineHeight: '1.65', maxHeight: '140px' }} />
              </div>
              <Button onClick={handleSend} disabled={isLoading || !inputValue.trim()} className="flex-shrink-0 w-11 h-11 rounded-xl shadow-md transition-all duration-200 hover:shadow-lg disabled:opacity-40" style={{ backgroundColor: 'hsl(25, 55%, 40%)', color: 'hsl(40, 30%, 98%)' }}>
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <IoSend className="w-5 h-5" />
                )}
              </Button>
            </div>
            <p className="text-center mt-2 text-[10px]" style={{ color: 'hsl(30, 15%, 45%)' }}>
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>

        {/* Agent Activity Panel */}
        {showActivityPanel && (
          <div className="w-80 flex-shrink-0 border-l overflow-hidden" style={{ borderColor: 'hsl(35, 25%, 82%)' }}>
            <AgentActivityPanel
              isConnected={agentActivity.isConnected}
              events={agentActivity.events}
              thinkingEvents={agentActivity.thinkingEvents}
              lastThinkingMessage={agentActivity.lastThinkingMessage}
              activeAgentId={agentActivity.activeAgentId}
              activeAgentName={agentActivity.activeAgentName}
              isProcessing={agentActivity.isProcessing}
              className="h-full rounded-none border-0"
            />
          </div>
        )}
      </div>
    </div>
  )
}
