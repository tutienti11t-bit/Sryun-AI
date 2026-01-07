import React, { useState, useEffect } from 'react';
import { generateQuizQuestions } from '../services/gemini';
import { playSoundEffect } from '../services/audio';
import { QuizQuestion } from '../types';

interface GatewayTestProps {
  unit: number;
  onSuccess: (score: number) => void;
  onBack: () => void;
}

const GatewayTest: React.FC<GatewayTestProps> = ({ unit, onSuccess, onBack }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuestions = async () => {
      setIsLoading(true);
      const data = await generateQuizQuestions(`Unit ${unit} tiếng Anh lớp 10 (cả từ vựng và ngữ pháp) - 10 questions`);
      setQuestions(data.slice(0, 10));
      setIsLoading(false);
    };
    fetchQuestions();
  }, [unit]);

  const handleAnswer = (ans: string) => {
    if (selectedAnswer) return;
    setSelectedAnswer(ans);
    
    if (ans === questions[currentIdx].correctAnswer) {
      setScore(s => s + 1);
      playSoundEffect('correct');
    } else {
      playSoundEffect('wrong');
    }

    setTimeout(() => {
      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(c => c + 1);
        setSelectedAnswer(null);
      } else {
        setFinished(true);
      }
    }, 1000);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 animate-fadeIn text-indigo-400">
        <div className="relative w-24 h-24 mb-8">
          <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center text-3xl">⚔️</div>
        </div>
        <h3 className="text-xl font-black text-white mb-2 uppercase tracking-tighter">Đang khởi tạo thử thách</h3>
        <p className="text-slate-500 font-bold text-xs uppercase tracking-widest animate-pulse">ELA đang chuẩn bị 10 câu hỏi cho Unit {unit}...</p>
      </div>
    );
  }

  if (finished) {
    const passed = score >= 5;
    let resultEmoji = '🎉';
    let resultTitle = 'BẠN ĐÃ VƯỢT QUA!';
    let resultColor = 'text-emerald-400';
    let resultAura = 'aura-gold';

    if (score === 10) {
      resultEmoji = '👑';
      resultTitle = 'HUYỀN THOẠI UNIT ' + unit;
      resultColor = 'text-rainbow font-black';
      resultAura = 'animate-rainbow-card';
    } else if (!passed) {
      resultEmoji = '📚';
      resultTitle = 'CHƯA ĐẠT CHUẨN';
      resultColor = 'text-rose-400';
      resultAura = '';
    }

    return (
      <div className="max-w-xl mx-auto animate-epic-entry px-4">
        <div className={`glass-card p-10 md:p-12 rounded-[3.5rem] text-center relative overflow-hidden border border-white/10 ${resultAura}`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[100px] -mr-20 -mt-20"></div>
          
          <div className="relative z-10">
            <div className="text-8xl mb-8 animate-float">{resultEmoji}</div>
            <h2 className={`text-3xl md:text-4xl font-black mb-2 tracking-tighter uppercase ${resultColor}`}>
              {resultTitle}
            </h2>
            <p className="text-slate-400 font-bold mb-10 italic">"Kiến thức là chìa khóa mở cánh cửa tương lai."</p>
            
            <div className="glass p-8 rounded-[2.5rem] border border-white/5 mb-10 relative">
               <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-4 py-1 rounded-full text-[9px] font-black text-slate-900 uppercase">Score Report</div>
               <div className="text-6xl font-black text-white">{score}<span className="text-2xl text-slate-500">/10</span></div>
               <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mt-2">Đúng {score} câu hỏi</p>
            </div>
            
            {passed ? (
              <div className="space-y-6">
                <button 
                  onClick={() => onSuccess(score)}
                  className="w-full py-6 bg-white text-slate-900 hover:bg-indigo-50 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-[0_20px_40px_rgba(255,255,255,0.1)] active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  XÁC NHẬN HOÀN TẤT ⚡
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <button 
                  onClick={() => window.location.reload()}
                  className="w-full py-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
                >
                  LÀM LẠI BÀI THI 🔄
                </button>
                <button 
                  onClick={onBack}
                  className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-white transition-colors"
                >
                  Quay lại ôn tập thêm
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIdx];

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fadeIn text-white px-4 pb-20">
      {/* Header Info */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center font-black text-indigo-400 border border-indigo-500/20 shadow-lg">
            {currentIdx + 1}
          </div>
          <div>
            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Gateway Test: Unit {unit}</h4>
            <p className="text-xs font-bold text-slate-400">Tiến độ: {currentIdx + 1}/10</p>
          </div>
        </div>
        <div className="w-32 md:w-48 h-2 glass rounded-full overflow-hidden p-0.5 border border-white/5">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-700 ease-out" 
            style={{ width: `${((currentIdx + 1) / 10) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Question Card */}
      <div className="glass-card p-8 md:p-12 rounded-[3rem] border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500/50 via-purple-500/50 to-transparent"></div>
        
        <h3 className="text-xl md:text-2xl font-bold text-white leading-relaxed mb-12 text-center">
          {currentQ?.question}
        </h3>

        <div className="grid gap-4">
          {currentQ?.options.map((opt, i) => {
            let statusClass = "glass border-white/10 hover:border-indigo-500/50 hover:bg-white/10";

            if (selectedAnswer) {
              if (opt === currentQ.correctAnswer) {
                statusClass = "border-emerald-500 bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-500/20 scale-[1.02] shadow-[0_0_30px_rgba(16,185,129,0.2)]";
              } else if (selectedAnswer === opt) {
                statusClass = "border-rose-500 bg-rose-500/20 text-rose-400 animate-shake-lite shadow-[0_0_30px_rgba(244,63,94,0.2)]";
              } else {
                statusClass = "opacity-30 grayscale border-white/5";
              }
            }

            return (
              <button
                key={i}
                onClick={() => handleAnswer(opt)}
                disabled={!!selectedAnswer}
                className={`w-full p-5 md:p-6 rounded-2xl md:rounded-3xl border-2 text-left font-bold transition-all flex items-center gap-4 group ${statusClass}`}
              >
                <span className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center text-xs font-black transition-all shrink-0 ${
                  selectedAnswer && opt === currentQ.correctAnswer 
                    ? 'bg-emerald-500 text-white' 
                    : 'glass text-slate-500 group-hover:text-indigo-400 group-hover:scale-110'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-sm md:text-base">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>
      
      <p className="text-center text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] opacity-50">
        Cố gắng đạt trên 5 câu đúng để mở khóa Unit tiếp theo
      </p>
    </div>
  );
};

export default GatewayTest;