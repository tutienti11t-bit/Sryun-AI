import React, { useState } from 'react';
import { generateSentencesForGame } from '../services/gemini';
import { speakWithAI, playSoundEffect } from '../services/audio';

const QUICK_TOPICS = [
  { label: 'Family Life', emoji: '🏠' },
  { label: 'Environment', emoji: '🌱' },
  { label: 'Music', emoji: '🎵' },
  { label: 'Technology', emoji: '💻' },
  { label: 'Inventions', emoji: '💡' },
  { label: 'Grammar U1-3', emoji: '📝' }
];

const ListeningHero: React.FC<{ onComplete: (xp: number) => void }> = ({ onComplete }) => {
  const [topic, setTopic] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | 'reveal' | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState(0);

  const normalizeText = (text: string) => {
    return text.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()'"?]/g, "").replace(/['’]/g, "").replace(/\s{2,}/g, " ").trim();
  };

  const startNewGame = async (selectedTopic?: string) => {
    const finalTopic = selectedTopic || topic;
    if (!finalTopic.trim()) return;
    setLoading(true);
    setTopic(finalTopic);
    const result = await generateSentencesForGame(finalTopic);
    if (result.length > 0) {
      setData(result);
      setCurrentIdx(0);
      setWrongAttempts(0);
      setFeedback(null);
      setUserInput('');
    }
    setLoading(false);
  };

  const handleSpeak = async () => {
    if (!data[currentIdx]) return;
    setIsSpeaking(true);
    await speakWithAI(data[currentIdx].sentence);
    setIsSpeaking(false);
  };

  const checkAnswer = () => {
    if (!data[currentIdx]) return;
    const target = normalizeText(data[currentIdx].sentence);
    const input = normalizeText(userInput);
    if (target === input) {
      setFeedback('correct');
      setWrongAttempts(0);
      playSoundEffect('correct');
    } else {
      const newAttempts = wrongAttempts + 1;
      setWrongAttempts(newAttempts);
      setFeedback('wrong');
      playSoundEffect('wrong');
      if (newAttempts >= 3) {
        setFeedback('reveal');
        setUserInput(data[currentIdx].sentence);
      } else {
        setTimeout(() => setFeedback(null), 1000);
      }
    }
  };

  const proceed = () => {
    if (currentIdx + 1 < data.length) {
      setCurrentIdx(prev => prev + 1);
      setUserInput('');
      setFeedback(null);
      setWrongAttempts(0);
    } else {
      setFinished(true);
      onComplete(120); 
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 animate-pulse text-indigo-400">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-6"></div>
      <p className="font-black uppercase tracking-widest text-[10px]">ELA đang chuẩn bị âm thanh...</p>
    </div>
  );

  if (finished) return (
    <div className="glass p-12 rounded-[3rem] shadow-2xl text-center border border-white/10 animate-fadeIn text-white relative overflow-hidden">
      <div className="relative z-10">
        <div className="text-8xl mb-6 animate-bounce">👂</div>
        <h2 className="text-3xl font-black mb-2 tracking-tight">Listening Hero!</h2>
        <div className="glass bg-emerald-500/10 border border-emerald-500/30 p-6 rounded-3xl mb-10">
          <div className="text-4xl font-black text-white">+120 XP</div>
        </div>
        <button onClick={() => { setData([]); setTopic(''); setFinished(false); setCurrentIdx(0); }} className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-lg active:scale-95">Chơi tiếp</button>
      </div>
    </div>
  );

  if (data.length === 0) return (
    <div className="max-w-xl mx-auto glass p-10 rounded-[3rem] shadow-2xl border border-white/10 text-center animate-fadeIn text-white">
      <div className="text-6xl mb-6">🎧</div>
      <h2 className="text-3xl font-black mb-4">Listening Hero</h2>
      <div className="flex flex-wrap justify-center gap-3 mb-10">
        {QUICK_TOPICS.map((item) => (
          <button key={item.label} onClick={() => startNewGame(item.label)} className="px-5 py-3 glass hover:bg-indigo-600/20 border border-white/10 rounded-2xl transition-all flex items-center gap-2 group">
            <span className="text-lg group-hover:scale-125 transition-transform">{item.emoji}</span>
            <span className="text-xs font-black text-slate-300 group-hover:text-white uppercase tracking-wider">{item.label}</span>
          </button>
        ))}
      </div>
      <input type="text" placeholder="Chủ đề: Daily life, Music, Nature..." value={topic} onChange={e => setTopic(e.target.value)} className="w-full p-5 glass rounded-[2rem] border border-white/10 focus:border-indigo-500 mb-6 text-center font-bold text-white outline-none" />
      <button onClick={() => startNewGame()} className="w-full py-5 bg-white text-slate-900 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl active:scale-95">Bắt đầu nghe</button>
    </div>
  );

  const wordCount = data[currentIdx]?.sentence ? data[currentIdx].sentence.split(' ').length : 0;
  const isCorrect = feedback === 'correct';
  const isReveal = feedback === 'reveal';
  const isWrong = feedback === 'wrong';

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fadeIn text-white pb-20">
      <div className={`glass p-10 rounded-[3.5rem] border shadow-2xl text-center transition-all duration-500 relative overflow-hidden ${isCorrect ? 'border-emerald-500/50 shadow-[0_0_50px_rgba(16,185,129,0.2)]' : isReveal ? 'border-amber-500/50 shadow-[0_0_50px_rgba(245,158,11,0.2)]' : 'border-white/10'}`}>
        <div className="flex justify-between items-center mb-8 px-2">
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest glass px-3 py-1 rounded-full">Câu {currentIdx + 1}/{data.length}</span>
           <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest glass px-3 py-1 rounded-full border border-indigo-500/20">📝 {wordCount} Words</span>
        </div>
        <div className="mb-8 relative group inline-block">
          <button onClick={handleSpeak} disabled={isSpeaking || isReveal} className={`relative w-28 h-28 rounded-full flex items-center justify-center text-4xl shadow-2xl transition-all border-4 ${isSpeaking ? 'bg-indigo-600 border-indigo-400 text-white scale-110' : isReveal ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-br from-indigo-600 to-purple-700 text-white hover:scale-105'}`}>{isSpeaking ? '🔊' : '▶️'}</button>
        </div>
        <div className="min-h-[24px] mb-4">
          {wrongAttempts > 0 && !isReveal && !isCorrect && <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest">⚠️ Sai {wrongAttempts}/3</p>}
          {isCorrect && <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">🎉 Chính xác!</p>}
        </div>
        {isReveal && (
          <div className="mb-8 p-6 glass bg-amber-500/10 rounded-2xl border border-amber-500/30 animate-fadeIn">
            <h5 className="text-[9px] font-black text-amber-500 uppercase tracking-[0.2em] mb-2">Đáp án đúng là:</h5>
            <p className="text-lg font-bold text-white italic">"{data[currentIdx]?.sentence}"</p>
          </div>
        )}
        <div className="relative mb-8 group">
          <input type="text" value={userInput} readOnly={isCorrect || isReveal} onChange={e => setUserInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && !isCorrect && !isReveal && checkAnswer()} placeholder="Gõ lại câu bạn nghe được..." className={`w-full p-6 rounded-[2rem] border-2 text-center text-lg font-bold transition-all outline-none bg-black/20 ${isCorrect ? 'border-emerald-500 text-emerald-400' : isWrong ? 'border-rose-500 text-rose-400 animate-shake' : isReveal ? 'border-amber-500/50 text-slate-400' : 'border-white/10 text-white focus:border-indigo-500'}`} />
        </div>
        {isCorrect || isReveal ? (
          <button onClick={proceed} className="w-full py-5 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 animate-fadeIn bg-emerald-600 text-white"><span>Câu tiếp theo</span><span>➡️</span></button>
        ) : (
          <button onClick={checkAnswer} className="w-full py-5 bg-white text-slate-900 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl hover:bg-indigo-50 transition-all active:scale-95">Kiểm tra</button>
        )}
      </div>
    </div>
  );
};

export default ListeningHero;