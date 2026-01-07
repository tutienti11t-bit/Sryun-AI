
import React, { useEffect, useState } from 'react';
import { getRank } from '../types';

interface LevelUpModalProps {
  level: number;
  onClose: () => void;
}

const AcademicSparkles = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(30)].map((_, i) => (
        <div 
          key={i} 
          className="sparkle"
          style={{
            left: `${Math.random() * 100}%`,
            bottom: '-10px',
            width: `${Math.random() * 4 + 2}px`,
            height: `${Math.random() * 4 + 2}px`,
            background: Math.random() > 0.5 ? '#facc15' : '#818cf8',
            animationDuration: `${Math.random() * 3 + 4}s`,
            animationDelay: `${Math.random() * 5}s`,
            opacity: Math.random() * 0.5 + 0.3
          }}
        />
      ))}
    </div>
  );
};

const LevelUpModal: React.FC<LevelUpModalProps> = ({ level, onClose }) => {
  const rank = getRank(level);
  const isMaxLevel = level === 100;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl animate-fadeIn">
      <AcademicSparkles />

      <div className="relative w-full max-w-lg">
        {/* Soft Glow Background */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] rounded-full blur-[100px] opacity-40 transition-all duration-1000 ${
          isMaxLevel ? 'bg-indigo-500 animate-pulse' : 'bg-indigo-600'
        }`} />

        <div className={`relative glass-card rounded-[4rem] p-12 text-center shadow-2xl animate-epic-entry overflow-hidden ${
          isMaxLevel ? 'animate-iridescent border-indigo-400/50' : 'border-white/10'
        }`}>
          {/* Subtle Shine Effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-shine-sweep"></div>
          
          <div className="relative z-10">
            <div className="text-[12rem] mb-8 animate-float drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]">
              {rank.icon}
            </div>

            <div className="space-y-3 mb-10">
              <h2 className={`text-5xl font-black tracking-tighter ${isMaxLevel ? 'text-white' : 'text-indigo-100'}`}>
                {isMaxLevel ? 'SUPREME LEGACY' : 'NEW MILESTONE'}
              </h2>
              <div className="flex items-center justify-center gap-4">
                <div className="h-px w-8 bg-gradient-to-r from-transparent to-white/20"></div>
                <p className="text-indigo-400 font-black tracking-[0.4em] text-[10px] uppercase">
                  Level {level} Achieved
                </p>
                <div className="h-px w-8 bg-gradient-to-l from-transparent to-white/20"></div>
              </div>
            </div>

            <div className="glass p-10 rounded-[3rem] border border-white/5 mb-12 relative group bg-white/[0.02]">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 glass px-5 py-1.5 rounded-full text-[8px] font-black text-indigo-400 uppercase tracking-widest border border-white/10">
                Honorary Rank
              </div>
              <div className="space-y-2">
                <h3 className={`text-3xl font-black italic tracking-tight ${rank.color}`}>
                  {rank.title}
                </h3>
                <p className="text-slate-500 font-bold text-[11px] uppercase tracking-wider">
                  Member of the Elite Scholar Circle
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <button 
                onClick={onClose}
                className={`w-full py-6 rounded-[2.2rem] font-black uppercase tracking-[0.4em] shadow-2xl transition-all active:scale-95 text-xs ${
                  isMaxLevel 
                    ? 'bg-white text-indigo-950 hover:bg-slate-100' 
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20'
                }`}
              >
                {isMaxLevel ? 'ENTER ETERNITY 💎' : 'CONTINUE LEGACY ⚡'}
              </button>
              <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest opacity-60">
                Your progress has been recorded in the Hall of Fame
              </p>
            </div>
          </div>
        </div>

        {/* Large Ghost Number in Background */}
        <div className="absolute -bottom-20 -right-10 text-[20rem] font-black italic select-none pointer-events-none -z-10 text-white/[0.03]">
          {level}
        </div>
      </div>
    </div>
  );
};

export default LevelUpModal;
