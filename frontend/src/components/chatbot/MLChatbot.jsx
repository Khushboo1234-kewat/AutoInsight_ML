import { Bot, Send, X, Minimize2, Maximize2, RefreshCw } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import chatService from '../../services/chatService';

const SUGGESTIONS = [
  'List my datasets', 'What is my best model?',
  'Explain overfitting', 'What is SHAP?',
  'How do I train a model?', 'What is AutoML?',
];

// Simple markdown-ish renderer: bold **text**, bullet lines
function BotMessage({ text }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1 text-sm leading-relaxed text-slate-700">
      {lines.map((line, i) => {
        // Bullet points
        if (line.startsWith('•')) {
          const content = line.slice(1).trim();
          return (
            <div key={i} className="flex items-start gap-2">
              <span className="text-blue-400 mt-0.5 flex-shrink-0">•</span>
              <span dangerouslySetInnerHTML={{ __html: renderBold(content) }} />
            </div>
          );
        }
        // Empty line = spacer
        if (!line.trim()) return <div key={i} className="h-1" />;
        // Normal line
        return (
          <p key={i} dangerouslySetInnerHTML={{ __html: renderBold(line) }} />
        );
      })}
    </div>
  );
}

function renderBold(text) {
  return text.replace(/\*\*(.+?)\*\*/g, '<strong class="text-slate-900 font-semibold">$1</strong>');
}

function formatTime(date) {
  return date instanceof Date
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—';
}

export default function MLChatbot() {
  const [open, setOpen]           = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput]         = useState('');
  const [typing, setTyping]       = useState(false);
  const [messages, setMessages]   = useState([
    {
      id: 1, from: 'bot',
      text: "Hi! I'm your AutoInsight ML Assistant 🤖\n\nAsk me about your **datasets**, **models**, or any **ML concept** — or pick a suggestion below!",
      time: new Date(),
    }
  ]);

  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);
  useEffect(() => { if (open && !minimized) inputRef.current?.focus(); }, [open, minimized]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg) return;
    setInput('');

    const userMsg = { id: Date.now(), from: 'user', text: msg, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setTyping(true);

    try {
      const result = await chatService.query(msg);
      setTyping(false);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        from: 'bot',
        text: result.reply || 'No response received.',
        time: new Date(),
      }]);
    } catch {
      setTyping(false);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        from: 'bot',
        text: "⚠️ Can't reach the backend right now.\n\nMake sure the backend server is running:\n**cd backend && python main.py**",
        time: new Date(),
      }]);
    }
  };

  const clearChat = () => setMessages([{
    id: Date.now(), from: 'bot',
    text: "Chat cleared! Ask me anything 🤖",
    time: new Date(),
  }]);

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 group"
          title="ML Assistant"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-25" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-pink-500 shadow-2xl shadow-blue-500/40 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Bot size={28} className="text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-400 rounded-full border-2 border-white flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            </div>
          </div>
          <div className="absolute bottom-full right-0 mb-2 px-3 py-1 bg-slate-800 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            ML Assistant — Ask anything!
          </div>
        </button>
      )}

      {/* Chat Window */}
      {open && (
        <div className={`fixed bottom-6 right-6 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-blue-100 flex flex-col transition-all duration-300 ${minimized ? 'h-16' : 'h-[580px]'}`}>
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-500 to-pink-500 rounded-t-2xl flex-shrink-0">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <Bot size={18} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm">ML Assistant</p>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-green-300 rounded-full animate-pulse" />
                <p className="text-blue-100 text-xs">Always online</p>
              </div>
            </div>
            <button onClick={clearChat} title="Clear chat" className="text-white/70 hover:text-white transition-colors p-1">
              <RefreshCw size={14} />
            </button>
            <button onClick={() => setMinimized(!minimized)} className="text-white/70 hover:text-white transition-colors p-1">
              {minimized ? <Maximize2 size={15} /> : <Minimize2 size={15} />}
            </button>
            <button onClick={() => setOpen(false)} className="text-white/70 hover:text-white transition-colors p-1">
              <X size={15} />
            </button>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-blue-50/40 to-white">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'} gap-2`}>
                    {msg.from === 'bot' && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-pink-500 flex items-center justify-center flex-shrink-0 mt-1">
                        <Bot size={13} className="text-white" />
                      </div>
                    )}
                    <div className={`max-w-[82%] flex flex-col gap-1 ${msg.from === 'user' ? 'items-end' : 'items-start'}`}>
                      {msg.from === 'user' ? (
                        <div className="px-3 py-2 rounded-2xl rounded-br-sm bg-gradient-to-r from-blue-500 to-pink-500 text-white text-sm whitespace-pre-wrap leading-relaxed">
                          {msg.text}
                        </div>
                      ) : (
                        <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white border border-blue-100 shadow-sm">
                          <BotMessage text={msg.text} />
                        </div>
                      )}
                      <span className="text-[10px] text-slate-400 px-1">{formatTime(msg.time)}</span>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
                {typing && (
                  <div className="flex justify-start gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                      <Bot size={13} className="text-white" />
                    </div>
                    <div className="bg-white border border-blue-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                      <div className="flex gap-1 items-center h-4">
                        {[0, 150, 300].map(delay => (
                          <div key={delay} className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Quick suggestions */}
              <div className="px-3 pt-2 pb-1 border-t border-blue-50 flex gap-2 overflow-x-auto scrollbar-hide flex-shrink-0">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="flex-shrink-0 px-3 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-full border border-blue-200 transition-colors whitespace-nowrap"
                  >
                    {s}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className="p-3 border-t border-blue-50 flex-shrink-0">
                <div className="flex gap-2 items-end">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder="Ask about your data, models, or ML..."
                    rows={1}
                    className="flex-1 px-3 py-2 text-sm border border-blue-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent bg-blue-50/50 text-slate-700 placeholder-slate-400"
                    style={{ maxHeight: '80px' }}
                  />
                  <button
                    onClick={() => sendMessage()}
                    disabled={!input.trim() || typing}
                    className="w-9 h-9 rounded-xl bg-gradient-to-r from-blue-500 to-pink-500 flex items-center justify-center text-white disabled:opacity-40 hover:shadow-lg hover:scale-105 transition-all flex-shrink-0"
                  >
                    <Send size={14} />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 text-center">Enter to send · Shift+Enter for new line</p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
