import React, { useState, useEffect } from 'react';
import { generateHomework } from '../services/gemini';
import { playSoundEffect } from '../services/audio';
import { HomeworkTask } from '../types';

interface HomeworkViewProps {
  unitName: string;
  onComplete: (xp: number) => void;
}

const HomeworkView: React.FC<HomeworkViewProps> = ({ unitName, onComplete }) => {
  const [tasks, setTasks] = useState<HomeworkTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, 'correct' | 'wrong' | null>>({});

  useEffect(() => {
    const fetchHomework = async () => {
      setLoading(true);
      const data = await generateHomework(unitName);
      setTasks((Array.isArray(data) ? data : []).map((t: any) => ({ ...t, completed: false })));
      setLoading(false);
    };
    fetchHomework();
  }, [unitName]);

  const checkTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const isCorrect = userAnswers[taskId]?.toLowerCase().trim() === task.correctAnswer.toLowerCase().trim();
    
    setFeedback(prev => ({ ...prev, [taskId]: isCorrect ? 'correct' : 'wrong' }));
    
    if (isCorrect) {
      playSoundEffect('correct');
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: true } : t));
      onComplete(50);
    } else {
      playSoundEffect('wrong');
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-40 animate-pulse text-indigo-400">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-6"></div>
      <p className="font-black uppercase tracking-widest text-[10px]">ELA đang chuẩn bị bài tập...</p>
    </div>
  );

  const allCompleted = tasks.length > 0 && tasks.every(t => t.completed);

  return (
    <div className="max-w-3xl mx-auto space-y-10 animate-fadeIn pb-32 text-white">
      <div className="glass p-12 rounded-[3.5rem] relative overflow-hidden border border-white/10">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[100px] -mr-20 -mt-20"></div>
        <div className="relative z-10">
           <h2 className="text-4xl font-black mb-2 text-white tracking-tight">Thử Thách Về Nhà 🏠</h2>
           <p className="text-slate-400 font-medium">Nhiệm vụ cho: <b className="text-indigo-400">{unitName}</b></p>
        </div>
      </div>

      <div className="space-y-6">
        {tasks.map((task, index) => (
          <div key={task.id} className={`glass p-10 rounded-[3rem] border transition-all ${
            task.completed ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10'
          }`}>
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-[10px] ${
                   task.completed ? 'bg-emerald-500 text-white' : 'glass border border-indigo-500/30 text-indigo-400'
                 }`}>
                   {index + 1}
                 </span>
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                    {task.type === 'vocab' ? 'Từ vựng' : task.type === 'grammar' ? 'Ngữ pháp' : 'Dịch thuật'}
                 </span>
               </div>
               {task.completed && <span className="text-emerald-500 text-xl">✅</span>}
            </div>

            <h3 className="text-xl font-bold mb-6 leading-relaxed">{task.question}</h3>
            
            {task.hint && !task.completed && (
               <div className="mb-6 p-4 glass bg-amber-500/5 border border-amber-500/20 rounded-2xl inline-block">
                 <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">💡 Gợi ý: {task.hint}</p>
               </div>
            )}

            <div className="relative group">
              <input 
                type="text" 
                value={userAnswers[task.id] || ''}
                readOnly={task.completed}
                onChange={(e) => setUserAnswers(prev => ({ ...prev, [task.id]: e.target.value }))}
                onKeyPress={(e) => e.key === 'Enter' && !task.completed && checkTask(task.id)}
                placeholder="Nhập câu trả lời của bạn..."
                className={`w-full p-5 bg-black/30 border-2 rounded-2xl outline-none transition-all font-medium ${
                  task.completed ? 'border-emerald-500 text-emerald-400' : 
                  feedback[task.id] === 'wrong' ? 'border-rose-500 text-rose-400 animate-shake' :
                  'border-white/10 text-white focus:border-indigo-500'
                }`}
              />
              {!task.completed && (
                <button 
                  onClick={() => checkTask(task.id)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white text-slate-900 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-lg active:scale-95"
                >
                  Kiểm tra
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {allCompleted && (
        <div className="glass p-10 rounded-[3rem] border border-emerald-500/30 bg-emerald-500/5 text-center space-y-4 animate-epic-entry">
           <div className="text-6xl mb-4">🎉</div>
           <h3 className="text-2xl font-black text-white">HOÀN THÀNH XUẤT SẮC!</h3>
           <p className="text-slate-400 text-sm">Bạn đã chinh phục toàn bộ bài tập của Unit này.</p>
        </div>
      )}
    </div>
  );
};

export default HomeworkView;