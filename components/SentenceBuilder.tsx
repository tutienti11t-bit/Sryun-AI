import React, { useState, useEffect } from 'react';
import { generateSentencesForGame } from '../services/gemini';
import { playSoundEffect } from '../services/audio';

interface SentenceItem {
  sentence: string;
  meaning: string;
}

const QUICK_TOPICS = [
  { label: 'Family Life', emoji: '🏠' },
  { label: 'Environment', emoji: '🌱' },
  { label: 'Music', emoji: '🎵' },
  { label: 'Technology', emoji: '💻' },
  { label: 'Inventions', emoji: '💡' },
  { label: 'Grammar U1-3', emoji: '📝' }
];

const SentenceBuilder: React.FC<{ onComplete: (xp: number) => void }> = ({ onComplete }) => {
  const [topic, setTopic] = useState('');
  const [data, setData] = useState<SentenceItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userWords, setUserWords] = useState<string[]>([]);
  const [shuffledWords, setShuffledWords] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | 'failed' | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [score, setScore] = useState(0);

  const startNewGame = async (selectedTopic?: string) => {
    const finalTopic = selectedTopic || topic;
    if (!finalTopic.trim()) return;
    setLoading(true);
    setTopic(finalTopic);
    const result = await generateSentencesForGame(finalTopic);
    if (result.length > 0) {
      setData(result);
      setScore(0);
      setupLevel(result[0]);
    }
    setLoading(false);
  };

  const setupLevel = (item: SentenceItem) => {
    const words = item.sentence.split(' ');
    setShuffledWords([...words].sort(() => Math.random() - 0.5));
    setUserWords([]);
    setFeedback(null);
    setWrongAttempts(0);
  };

  const handleWordClick = (word: string, index: number) => {
    if (feedback === 'correct' || feedback === 'failed') return;
    setUserWords(prev => [...prev, word]);
    setShuffledWords(prev => prev.filter((_, i) => i !== index));
  };

  const undoWord = (word: string, index: number) => {
    if (feedback === 'correct' || feedback === 'failed') return;
    setShuffledWords(prev => [...prev, word]);
    setUserWords(prev => prev.filter((_, i) => i !== index));
  };

  const checkAnswer = () => {
    if (!data[currentIdx]) return;
    const currentSentence = data[currentIdx].sentence;
    
    if (userWords.join(' ') === currentSentence) {
      setFeedback('correct');
      setScore(s => s + 20); 
      setWrongAttempts(0);
      playSoundEffect('correct');
      setTimeout(() => proceedToNext(), 1500);
    } else {
      const newAttempts = wrongAttempts + 1;
      setWrongAttempts(newAttempts);
      playSoundEffect('wrong');
      
      if (newAttempts >= 3) {
        setFeedback('failed');
      } else {
        setFeedback('wrong');
        setTimeout(() => setFeedback(null), 1000);
      }
    }
  };

  const proceedToNext = () => {
    if (currentIdx + 1 < data.length) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setupLevel(data[nextIdx]);
    } else {
      setFinished(true);
      onComplete(score);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center py-20 text-white">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-4 font-bold text-slate-400">ELA đang trộn từ cho bạn...</p>
    </div>
  );

  if (finished) return (
    <div className="glass p-12 rounded-[3rem] shadow-sm text-center border border-white/10 animate-fadeIn text-white">
      <div className="text-6xl mb-4">🏗️</div>
      <h2 className="text-2xl font-black mb-2">Hoàn Thành Nhiệm Vụ!</h2>
      <div className="glass p-6 rounded-3xl border border-white/5 mb-8 inline-block min-w-[200px]">
        <div className="text-4xl font-black text-indigo-400">+{score} XP</div>
      </div>
      <button onClick={() => { setData([]); setTopic(''); setFinished(false); setCurrentIdx(0); setScore(0); }} className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-widest transition-all">Chơi tiếp</button>
    </div>
  );

  if (data.length === 0) return (
    <div className="max-w-xl mx-auto glass p-10 rounded-[3rem] shadow-sm border border-white/10 text-center animate-fadeIn text-white">
      <div className="text-5xl mb-6">🏗️</div>
      <h2 className="text-2xl font-black mb-2">Sentence Builder</h2>
      <div className="flex flex-wrap justify-center gap-3 mb-10">
        {QUICK_TOPICS.map((item) => (
          <button key={item.label} onClick={() => startNewGame(item.label)} className="px-5 py-3 glass hover:bg-indigo-600/20 border border-white/10 rounded-2xl transition-all flex items-center gap-2 group">
            <span className="text-lg group-hover:scale-125 transition-transform">{item.emoji}</span>
            <span className="text-xs font-black text-slate-300 group-hover:text-white uppercase tracking-wider">{item.label}</span>
          </button>
        ))}
      </div>
      <input type="text" placeholder="Chủ đề: Travel, Family, Tech..." value={topic} onChange={e => setTopic(e.target.value)} className="w-full p-4 glass rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 mb-6 text-center font-bold text-white outline-none" />
      <button onClick={() => startNewGame()} className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-widest shadow-lg">Bắt đầu xây dựng</button>
    </div>
  );

  if (!data[currentIdx]) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fadeIn text-white">
      <div className="flex justify-between items-center px-4">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Câu số {currentIdx + 1}/{data.length}</span>
        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Score: {score}</span>
      </div>
      
      <div className="text-center">
        <h3 className="text-lg font-bold text-slate-200 mt-2">"{data[currentIdx].meaning}"</h3>
      </div>

      <div className={`min-h-[120px] p-6 glass rounded-[2rem] border-2 border-dashed flex flex-wrap gap-2 items-center justify-center transition-all ${
        feedback === 'correct' ? 'border-emerald-500 bg-emerald-500/10' : 
        feedback === 'wrong' ? 'border-rose-500 bg-rose-500/10 animate-shake-lite' : 
        feedback === 'failed' ? 'border-rose-500/50 bg-rose-900/20' : 
        'border-white/10'
      }`}>
        {userWords.length === 0 && <span className="text-slate-500 font-medium italic">Nhấn vào từ bên dưới để ghép câu...</span>}
        {userWords.map((w, i) => (
          <button key={i} onClick={() => undoWord(w, i)} disabled={feedback === 'failed' || feedback === 'correct'} className={`px-4 py-2 rounded-xl shadow-sm font-bold transition-all ${feedback === 'failed' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-white text-slate-900 hover:bg-slate-100'}`}>{w}</button>
        ))}
      </div>

      <div className="min-h-[20px] text-center">
        {feedback === 'failed' && (
           <div className="glass bg-rose-500/10 border border-rose-500/30 p-6 rounded-2xl animate-fadeIn">
             <h5 className="text-[9px] font-black text-rose-500 uppercase tracking-[0.2em] mb-2">Đáp án đúng là:</h5>
             <p className="text-lg font-bold text-white italic">"{data[currentIdx].sentence}"</p>
           </div>
        )}
      </div>

      <div className={`flex flex-wrap gap-2 justify-center py-4 ${feedback === 'failed' ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
        {shuffledWords.map((w, i) => (
          <button key={i} onClick={() => handleWordClick(w, i)} className="px-4 py-3 glass border border-indigo-500/30 text-indigo-400 rounded-xl font-bold hover:bg-indigo-600 hover:text-white active:scale-95 transition-all shadow-sm">{w}</button>
        ))}
      </div>

      {feedback === 'failed' ? (
        <button onClick={proceedToNext} className="w-full py-5 bg-slate-700 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl active:scale-95 flex items-center justify-center gap-2 animate-fadeIn"><span>Câu tiếp theo</span> <span>➡️</span></button>
      ) : (
        shuffledWords.length === 0 && feedback !== 'correct' && (
          <button onClick={checkAnswer} className="w-full py-5 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl active:scale-95">Kiểm tra</button>
        )
      )}
    </div>
  );
};

export default SentenceBuilder;