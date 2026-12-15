import React from 'react';
import { Sparkles, Dices, Layers } from 'lucide-react';

interface HeaderProps {
  activeTab: 'accumulator' | 'live' | 'facebook' | 'performance';
  onTabChange: (tab: 'accumulator' | 'live' | 'facebook' | 'performance') => void;
  onAnalyzeAI: () => void;
  onRandomPick?: () => void;
  isAnalyzing: boolean;
  isRandomPicking?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onAnalyzeAI,
  onRandomPick,
  isAnalyzing,
  isRandomPicking = false,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onTabChange('accumulator')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 transition-transform group-hover:scale-105">
              <Layers className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-tight text-white group-hover:text-emerald-400 transition-colors leading-tight">
                KickAI · 1xBet ตัวสร้างเดิมพัน
              </div>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5 tabular-nums">
                Bet Constructor (ทีม 1 VS ทีม 2) · 98%+
              </p>
            </div>
          </button>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium">
          <button
            onClick={() => onTabChange('accumulator')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === 'accumulator'
                ? 'text-emerald-400 border-emerald-400 font-bold'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            ตัวสร้างเดิมพัน 1xBet
          </button>

          <button
            onClick={() => onTabChange('live')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === 'live'
                ? 'text-rose-400 border-rose-400 font-bold'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            LIVE สดกีฬา
          </button>

          <button
            onClick={() => onTabChange('facebook')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === 'facebook'
                ? 'text-sky-400 border-sky-400 font-bold'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            Telegram 06:30 &amp; Vercel
          </button>

          <button
            onClick={() => onTabChange('performance')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === 'performance'
                ? 'text-amber-400 border-amber-400 font-bold'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            สถิติย้อนหลัง 30 วัน
          </button>
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onRandomPick && (
            <button
              onClick={onRandomPick}
              disabled={isRandomPicking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              title="สุ่มคัดเลือกคู่ที่ผ่านเกณฑ์ 1xBet + ฉันทามติ >98%"
            >
              <Dices className={`w-3.5 h-3.5 text-amber-400 ${isRandomPicking ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">สุ่มคู่ 1xBet</span>
            </button>
          )}

          <button
            onClick={onAnalyzeAI}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'กำลังวิเคราะห์...' : 'วิเคราะห์ Bet Builder AI'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
        {(
          [
            { key: 'accumulator', label: 'Bet Builder' },
            { key: 'live', label: 'LIVE สด' },
            { key: 'facebook', label: 'Telegram & Vercel' },
            { key: 'performance', label: 'สถิติ 30 วัน' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            onClick={() => onTabChange(item.key)}
            className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 cursor-pointer ${
              activeTab === item.key
                ? 'text-emerald-400 border-emerald-400 font-bold'
                : 'text-slate-400 border-transparent'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
