import React, { useState, useRef, useEffect } from 'react';
import { getAITutorResponse } from '../services/gemini';
import { ChatMessage } from '../types';

interface AITutorProps {
  history: ChatMessage[];
  onUpdate: (newHistory: ChatMessage[]) => void;
}

// Helper: Parse Bold text
const formatInline = (text: string) => {
  // Split by **bold**
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-black text-indigo-200">{part.slice(2, -2)}</strong>;
    }
    // Handle *italic* if needed, but keeping it simple usually works best
    return part;
  });
};

// Component: Markdown Renderer
const MarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        
        // Headers
        if (trimmed.startsWith('### ')) {
          return <h3 key={index} className="text-base font-black text-white mt-3 mb-1 uppercase tracking-wide">{formatInline(trimmed.slice(4))}</h3>;
        }
        if (trimmed.startsWith('## ')) {
          return <h2 key={index} className="text-lg font-black text-white mt-4 mb-2 uppercase tracking-wide">{formatInline(trimmed.slice(3))}</h2>;
        }

        // Bullet Lists
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          return (
            <div key={index} className="flex gap-2 pl-2">
              <span className="text-indigo-400 font-bold">•</span>
              <span className="text-slate-200">{formatInline(trimmed.slice(2))}</span>
            </div>
          );
        }

        // Numbered Lists
        if (/^\d+\.\s/.test(trimmed)) {
          const splitIdx = trimmed.indexOf(' ');
          const number = trimmed.slice(0, splitIdx);
          const text = trimmed.slice(splitIdx + 1);
          return (
            <div key={index} className="flex gap-2 pl-2">
              <span className="text-indigo-400 font-bold">{number}</span>
              <span className="text-slate-200">{formatInline(text)}</span>
            </div>
          );
        }

        // Empty line
        if (!trimmed) return <div key={index} className="h-2"></div>;

        // Standard Paragraph
        return <p key={index} className="text-slate-200 leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
};

const AITutor: React.FC<AITutorProps> = ({ history, onUpdate }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    
    const newHistory = [...history, { role: 'user', text: userMsg } as ChatMessage];
    onUpdate(newHistory);
    setIsLoading(true);

    const response = await getAITutorResponse(userMsg);
    onUpdate([...newHistory, { role: 'ai', text: response } as ChatMessage]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto glass-card rounded-[3rem] border border-white/10 overflow-hidden shadow-2xl">
      <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5 backdrop-blur-xl sticky top-0 z-10">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 glass border border-indigo-500/30 rounded-full flex items-center justify-center text-3xl shadow-xl">🤖</div>
          <div>
            <h2 className="font-black text-white text-lg tracking-tight">ELA</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Always Active</span>
            </div>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
        {history.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
            <div className={`max-w-[85%] px-6 py-4 rounded-[2rem] border transition-all ${
              m.role === 'user' 
                ? 'bg-indigo-600 text-white border-indigo-400/30 rounded-tr-none shadow-lg' 
                : 'glass border-white/10 rounded-tl-none font-medium leading-relaxed'
            }`}>
              {m.role === 'ai' ? (
                <MarkdownContent content={m.text} />
              ) : (
                <p className="text-sm whitespace-pre-wrap">{m.text}</p>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start animate-fadeIn">
            <div className="glass px-6 py-4 rounded-[2rem] rounded-tl-none flex gap-1.5 items-center border border-white/5">
              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
      </div>

      <div className="p-8 bg-white/5 border-t border-white/5">
        <div className="flex gap-3 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ví dụ: Giải thích câu điều kiện loại 1..."
            className="flex-1 px-8 py-5 glass border border-white/10 rounded-[2rem] focus:border-indigo-500 focus:ring-0 outline-none text-white font-bold placeholder:text-slate-600 shadow-inner transition-all"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-indigo-600 hover:bg-indigo-50 text-white w-16 h-16 rounded-[2rem] flex items-center justify-center transition-all disabled:opacity-30 shadow-xl active:scale-95"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <p className="text-[9px] text-center text-slate-500 mt-4 font-black uppercase tracking-[0.2em] opacity-50">
          ELA is an assistant. Cross-check facts for accuracy!
        </p>
      </div>
    </div>
  );
};

export default AITutor;