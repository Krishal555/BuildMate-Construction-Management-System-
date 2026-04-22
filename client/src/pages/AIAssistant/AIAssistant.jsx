import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, RefreshCw, Copy, Sparkles, Calculator, Building2, Wrench, AlertTriangle, TrendingUp, BookOpen } from 'lucide-react';
import { formatNPR, BASE_RATES, NEPAL_REGIONS } from '../../services/estimatorService.js';
import axios from 'axios';

const QUICK = [
  { icon: <Calculator size={13} />, text: 'Cost of 3-storey house in Kathmandu?' },
  { icon: <Building2 size={13} />, text: 'What is RCC frame structure?' },
  { icon: <Wrench size={13} />, text: 'Steel requirement for 1000 sqft slab?' },
  { icon: <TrendingUp size={13} />, text: 'Current cement price in Nepal?' },
  { icon: <AlertTriangle size={13} />, text: 'Nepal earthquake-resistant design tips?' },
  { icon: <BookOpen size={13} />, text: 'What is NBC 105 standard?' },
];

const getAIResponse = async (message) => {
  try {
    const res = await axios.post('/api/ai/chat', { message }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return res.data.reply;
  } catch (error) {
    console.error('AI API failed:', error);
    await new Promise(r => setTimeout(r, 600));
    const status = error.response?.status;
    if (status === 401) return "Unauthorized: Please log in again to use the AI Assistant.";
    if (status === 429) return "Rate limit exceeded: You've sent too many messages. Please wait a moment.";
    if (status === 500) return "AI Server Error: Something went wrong on our end. We're looking into it.";
    return `Connection error: Unable to reach the AI engine. Please check your internet or try again later.`;
  }
};

// Simple markdown renderer
const MD = ({ text }) => {
  const html = text
    .replace(/## (.+)/g, '<h3 style="color:var(--color-foreground);font-weight:900;font-size:0.95rem;margin:0.75rem 0 0.5rem">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--color-foreground);font-weight:700">$1</strong>')
    .replace(/^- (.+)/gm, '<div style="display:flex;gap:0.5rem;margin:0.2rem 0;color:var(--color-foreground-muted);font-size:0.875rem"><span style="color:var(--color-primary)">•</span><span>$1</span></div>')
    .replace(/^> (.+)/gm, '<div style="border-left:3px solid var(--color-primary);padding:0.4rem 0.75rem;margin:0.5rem 0;background:rgba(249,115,22,0.06);border-radius:0 0.5rem 0.5rem 0;font-size:0.8rem;color:var(--color-foreground-muted)">$1</div>')
    .replace(/^❌ (.+)/gm, '<div style="color:#ef4444;font-size:0.875rem;margin:0.15rem 0">❌ $1</div>')
    .replace(/\n\n/g, '<br/>')
    .replace(/\n/g, '<br/>');
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
};

const AIAssistant = () => {
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: `## Namaste! 🏗️ Nepal Construction Assistant\n\nI'm your intelligent construction advisor, specialized in Nepal's construction industry.\n\n- Cost estimates & BOQ calculations\n- Current material rates (cement, steel, sand)\n- Nepal Building Code (NBC 105) guidance\n- Seismic & earthquake-resistant design\n- Regional cost variations across Nepal\n\n**Ask me anything about construction in Nepal!**`,
    time: new Date().toLocaleTimeString('en-NP', { hour: '2-digit', minute: '2-digit' }),
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text = input) => {
    const msg = text.trim();
    if (!msg || loading) return;
    setInput('');
    const time = new Date().toLocaleTimeString('en-NP', { hour: '2-digit', minute: '2-digit' });
    setMessages(p => [...p, { role: 'user', content: msg, time }]);
    setLoading(true);
    try {
      const res = await getAIResponse(msg);
      setMessages(p => [...p, { role: 'assistant', content: res, time: new Date().toLocaleTimeString('en-NP', { hour: '2-digit', minute: '2-digit' }) }]);
    } catch { setMessages(p => [...p, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', time }]); }
    setLoading(false);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col p-6 max-w-4xl mx-auto" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Header */}
      <div className="mb-5 shrink-0">
        <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Sparkles size={12} /> AI-Powered</p>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">Construction AI Assistant</h1>
            <p className="text-foreground-muted text-sm">Nepal construction expertise — costs, codes, BOQ, and technical guidance</p>
          </div>
          <button onClick={() => setMessages([messages[0]])}
            className="btn btn-secondary flex items-center gap-2 text-xs"><RefreshCw size={13} /> New Chat</button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-2 flex-wrap mb-4 shrink-0">
        {QUICK.map((q, i) => (
          <button key={i} onClick={() => send(q.text)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border text-foreground-muted text-xs font-semibold hover:border-primary/40 hover:text-primary transition-all">
            <span className="text-primary">{q.icon}</span>{q.text}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-2">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-1">
                <Bot size={15} className="text-primary" />
              </div>
            )}
            <div className={`max-w-[85%] ${m.role === 'user' ? 'order-1' : ''}`}>
              <div className={`rounded-2xl px-4 py-3 text-sm group relative ${m.role === 'user'
                ? 'bg-primary/15 border border-primary/25 text-foreground rounded-tr-sm'
                : 'bg-card border border-border text-foreground-muted rounded-tl-sm'
                }`}>
                {m.role === 'assistant' ? <MD text={m.content} /> : <p>{m.content}</p>}
                {m.role === 'assistant' && (
                  <button onClick={() => navigator.clipboard.writeText(m.content)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all">
                    <Copy size={11} />
                  </button>
                )}
              </div>
              {m.time && <p className="text-foreground-muted/50 text-xs mt-1 px-1">{m.time}</p>}
            </div>
            {m.role === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-foreground/10 border border-border flex items-center justify-center shrink-0 mt-1">
                <User size={15} className="text-foreground-muted" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
              <Bot size={15} className="text-primary" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3.5">
              <div className="flex gap-1.5 items-center">
                {[0, 150, 300].map(d => <div key={d} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                <span className="text-foreground-muted text-xs ml-1">Analyzing…</span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="mt-4 shrink-0">
        <div className="flex gap-3 bg-card border border-border rounded-2xl p-2 focus-within:border-primary/40 transition-all">
          <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Ask about Nepal construction costs, materials, building codes…"
            className="flex-1 bg-transparent text-foreground text-sm px-2 py-2 outline-none border-none shadow-none"
            style={{ padding: '0.5rem 0.5rem' }} />
          <button onClick={() => send()} disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl btn btn-primary flex items-center justify-center p-0 shrink-0 disabled:opacity-40">
            <Send size={15} />
          </button>
        </div>
        <p className="text-foreground-muted/50 text-xs text-center mt-2">AI estimates are approximate. Consult a licensed engineer for structural decisions.</p>
      </div>
    </div>
  );
};

export default AIAssistant;
