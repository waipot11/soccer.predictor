import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Minus,
  Plus,
  RefreshCw,
  SearchCheck,
  X,
} from 'lucide-react';
import {
  BetTrackRecord,
  BetTrackSourceType,
  BetTrackStatus,
  WinLossTrackerSummary,
} from '../types';

interface WinLossTrackerCardProps {
  summary: WinLossTrackerSummary | null;
  isLoading?: boolean;
  onSettleBet: (betId: string, status: Exclude<BetTrackStatus, 'PENDING'>) => Promise<void>;
  onRecordActiveSlip: (status?: BetTrackStatus) => Promise<void>;
  onRefreshStats: () => Promise<void>;
  onAutoSettlePending?: () => Promise<void>;
}

const SOURCE_LABEL: Record<BetTrackSourceType, string> = {
  OCR_SCREENSHOT: 'สแกนภาพ 1xBet',
  SCHEDULE: 'ตารางจริง',
  CRON: 'ส่งอัตโนมัติ',
  MANUAL: 'บันทึกหน้าเว็บ',
};

function formatSignedUnits(value: number): string {
  const fixed = Math.abs(value).toFixed(2);
  if (value > 0) return `+${fixed}`;
  if (value < 0) return `-${fixed}`;
  return '0.00';
}

function formatSignedPercent(value: number): string {
  const fixed = Math.abs(value).toFixed(1);
  if (value > 0) return `+${fixed}%`;
  if (value < 0) return `-${fixed}%`;
  return '0.0%';
}

function formatShortTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  });
}

export const WinLossTrackerCard: React.FC<WinLossTrackerCardProps> = ({
  summary,
  isLoading = false,
  onSettleBet,
  onRecordActiveSlip,
  onRefreshStats,
  onAutoSettlePending,
}) => {
  const [periodMode, setPeriodMode] = useState<'WEEKLY' | 'ALL_TIME'>('WEEKLY');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BetTrackStatus>('ALL');
  const [busyBetId, setBusyBetId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [isAutoSettling, setIsAutoSettling] = useState<boolean>(false);

  const activeStats = useMemo(() => {
    if (!summary) return null;
    return periodMode === 'WEEKLY' ? summary.weekly : summary.allTime;
  }, [summary, periodMode]);

  const secondaryStats = useMemo(() => {
    if (!summary) return null;
    return periodMode === 'WEEKLY' ? summary.allTime : summary.weekly;
  }, [summary, periodMode]);

  const filteredRecords = useMemo(() => {
    const records = summary?.recentRecords || [];
    if (statusFilter === 'ALL') return records;
    return records.filter((r) => r.status === statusFilter);
  }, [summary, statusFilter]);

  const maxAbsDailyUnits = useMemo(() => {
    if (!summary?.dailySeries?.length) return 1;
    return Math.max(
      1,
      ...summary.dailySeries.map((d) => Math.abs(d.netUnits))
    );
  }, [summary]);

  const handleSettleClick = async (
    betId: string,
    status: Exclude<BetTrackStatus, 'PENDING'>
  ) => {
    try {
      setBusyBetId(`${betId}:${status}`);
      await onSettleBet(betId, status);
    } finally {
      setBusyBetId(null);
    }
  };

  const handleRefreshClick = async () => {
    try {
      setIsRefreshing(true);
      await onRefreshStats();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreateActiveClick = async () => {
    try {
      setIsCreating(true);
      await onRecordActiveSlip('PENDING');
    } finally {
      setIsCreating(false);
    }
  };

  const handleAutoSettleClick = async () => {
    if (!onAutoSettlePending) return;
    try {
      setIsAutoSettling(true);
      await onAutoSettlePending();
    } finally {
      setIsAutoSettling(false);
    }
  };

  if (isLoading && !summary) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="h-6 w-72 bg-slate-800 rounded animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-950/60 border border-slate-800 rounded-lg animate-pulse" />
            ))}
          </div>
          <div className="h-24 bg-slate-950/60 border border-slate-800 rounded-lg animate-pulse" />
        </div>
      </section>
    );
  }

  const isBeatingBreakEven =
    Boolean(activeStats) &&
    activeStats!.decidedBets > 0 &&
    activeStats!.winRatePercent >= activeStats!.breakEvenPercent;

  return (
    <section
      id="win-loss-tracker-section"
      aria-label="สถิติความแม่นยำจริง Win/Loss Tracker"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
    >
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                สถิติความแม่นยำจริง (Win/Loss Tracker)
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              บันทึกผลจากปุ่มใต้โพย Telegram (/stats) และหน้าเว็บ · คำนวณกำไร/ขาดทุนสุทธิแบบ 1 หน่วยต่อโพย
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Period Switch */}
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => setPeriodMode('WEEKLY')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  periodMode === 'WEEKLY'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                7 วันล่าสุด
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('ALL_TIME')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  periodMode === 'ALL_TIME'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                สะสมทั้งหมด
              </button>
            </div>

            {onAutoSettlePending && (
              <button
                type="button"
                onClick={handleAutoSettleClick}
                disabled={isAutoSettling || !activeStats || activeStats.pendingBets === 0}
                title="ตรวจผลบอลจริงและเคลียร์โพยที่รอผล"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <SearchCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isAutoSettling ? 'กำลังตรวจผล...' : 'ตรวจผลโพยค้าง'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCreateActiveClick}
              disabled={isCreating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreating ? 'กำลังบันทึก...' : 'บันทึกโพยปัจจุบัน'}</span>
            </button>

            <button
              type="button"
              onClick={handleRefreshClick}
              disabled={isRefreshing}
              title="รีเฟรชข้อมูลจาก Telegram"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">ซิงค์สถิติ</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        {activeStats && secondaryStats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 border-b border-slate-800 bg-slate-950/40">
            <div className="p-4 space-y-1">
              <div className="text-[11px] font-medium text-slate-400">
                Win Rate จริง ({periodMode === 'WEEKLY' ? '7 วัน' : 'สะสม'})
              </div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums ${
                  activeStats.decidedBets === 0
                    ? 'text-slate-200'
                    : isBeatingBreakEven
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {activeStats.winRatePercent.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {activeStats.avgOdds > 0
                  ? `จุดคุ้มทุน ${activeStats.breakEvenPercent.toFixed(1)}% · ค่าน้ำเฉลี่ย @${activeStats.avgOdds.toFixed(2)}`
                  : 'ยังไม่มีโพยที่ปิดผล'}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-[11px] font-medium text-slate-400">
                กำไร / ขาดทุนสุทธิ
              </div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums ${
                  activeStats.netUnits > 0
                    ? 'text-emerald-400'
                    : activeStats.netUnits < 0
                    ? 'text-rose-400'
                    : 'text-slate-200'
                }`}
              >
                {formatSignedUnits(activeStats.netUnits)} <span className="text-xs font-medium text-slate-400">หน่วย</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                ROI {formatSignedPercent(activeStats.roiPercent)} · จาก {activeStats.decidedBets} โพยตัดสินผล
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-[11px] font-medium text-slate-400">
                รายละเอียด เข้า / หลุด / ยก
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-white flex items-baseline gap-2 flex-wrap">
                <span className="text-emerald-400">{activeStats.wins} เข้า</span>
                <span className="text-slate-600">·</span>
                <span className="text-rose-400">{activeStats.losses} หลุด</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300">{activeStats.voids} ยก</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                รอผล {activeStats.pendingBets} โพย
                {summary && summary.currentStreak !== 0
                  ? ` · ${
                      summary.currentStreak > 0
                        ? `ชนะต่อเนื่อง ${summary.currentStreak} โพย`
                        : `หลุดต่อเนื่อง ${Math.abs(summary.currentStreak)} โพย`
                    }`
                  : ''}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-[11px] font-medium text-slate-400">
                {periodMode === 'WEEKLY' ? 'ภาพรวมสะสมทั้งหมด' : 'เปรียบเทียบ 7 วันล่าสุด'}
              </div>
              <div
                className={`text-xl font-bold font-mono tabular-nums ${
                  secondaryStats.netUnits > 0
                    ? 'text-emerald-400'
                    : secondaryStats.netUnits < 0
                    ? 'text-rose-400'
                    : 'text-slate-200'
                }`}
              >
                {formatSignedUnits(secondaryStats.netUnits)} <span className="text-xs font-medium text-slate-400">หน่วย</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                Win Rate {secondaryStats.winRatePercent.toFixed(1)}% · บันทึกแล้ว {secondaryStats.settledBets} โพย
              </div>
            </div>
          </div>
        )}

        {/* 7-Day Daily Breakdown Chart Strip */}
        {summary && summary.dailySeries.length > 0 && (
          <div className="px-4 sm:px-6 py-4 border-b border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-300">
                ผลประกอบการรายวัน 7 วันล่าสุด (หน่วยสุทธิ)
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums">
                เข้า (+ค่าน้ำ-1) · หลุด (-1.00) · ยก (0.00)
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {summary.dailySeries.map((day) => {
                const ratio = Math.min(100, Math.round((Math.abs(day.netUnits) / maxAbsDailyUnits) * 100));
                const isPos = day.netUnits > 0;
                const isNeg = day.netUnits < 0;
                const hasActivity = day.wins + day.losses + day.voids + day.pending > 0;

                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col justify-between border border-slate-800/80 bg-slate-950/60 rounded-lg p-2 min-h-[96px]"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                      <span className="truncate">{day.shortDateThai}</span>
                    </div>

                    <div className="h-9 flex items-end justify-center py-1">
                      {hasActivity && (day.wins + day.losses > 0) ? (
                        <div
                          className={`w-full max-w-[28px] rounded-sm transition-all ${
                            isPos
                              ? 'bg-emerald-500/85'
                              : isNeg
                              ? 'bg-rose-500/85'
                              : 'bg-slate-600'
                          }`}
                          style={{ height: `${Math.max(18, ratio)}%` }}
                          title={`${day.shortDateThai}: ${formatSignedUnits(day.netUnits)} หน่วย (${day.wins}W / ${day.losses}L)`}
                        />
                      ) : (
                        <div className="w-full max-w-[28px] h-[2px] bg-slate-800 rounded" />
                      )}
                    </div>

                    <div className="text-center space-y-0.5">
                      <div
                        className={`text-[11px] font-bold font-mono tabular-nums ${
                          isPos
                            ? 'text-emerald-400'
                            : isNeg
                            ? 'text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {hasActivity ? formatSignedUnits(day.netUnits) : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {day.wins + day.losses + day.voids > 0
                          ? `${day.wins}W/${day.losses}L`
                          : day.pending > 0
                          ? `รอ ${day.pending}`
                          : '0 โพย'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent Tracked Slips Table */}
        <div>
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/30">
            <span className="text-xs font-semibold text-slate-200">
              ประวัติโพยล่าสุด ({filteredRecords.length} รายการ)
            </span>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { key: 'ALL', label: 'ทั้งหมด' },
                  { key: 'WIN', label: 'เข้า' },
                  { key: 'LOSS', label: 'หลุด' },
                  { key: 'VOID', label: 'ยก/คืนทุน' },
                  { key: 'PENDING', label: 'รอผล' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStatusFilter(item.key)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === item.key
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="px-6 py-8 text-center space-y-3">
              <p className="text-xs sm:text-sm text-slate-300 font-medium">
                {summary && summary.recentRecords.length > 0
                  ? 'ไม่พบรายการโพยในตัวกรองสถานะที่เลือก'
                  : 'ยังไม่มีประวัติโพยที่บันทึกในระบบ Win/Loss Tracker'}
              </p>
              <p className="text-xs text-slate-500 max-w-xl mx-auto">
                ส่งรูปภาพ 1xBet หรือกด /today · /next ใน Telegram บอทจะสร้างรหัสโพยพร้อมปุ่ม เข้า / หลุด / ยก ด้านล่างโพย หรือกดปุ่มบันทึกโพยปัจจุบันด้านขวาบนเพื่อเริ่มติดตามผลทันที
              </p>
              {(!summary || summary.recentRecords.length === 0) && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleCreateActiveClick}
                    disabled={isCreating}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>บันทึกโพยแรกเข้าระบบ</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-slate-950/50">
                    <th className="py-2.5 px-4 whitespace-nowrap">รหัสโพย &amp; เวลา</th>
                    <th className="py-2.5 px-4">คู่จัดตัวสร้างเดิมพัน · ตลาด 1xBet</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">ค่าน้ำ</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">สถานะ / บันทึกผล</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">กำไร (หน่วย)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredRecords.slice(0, 12).map((rec: BetTrackRecord) => {
                    const isSettling = busyBetId?.startsWith(`${rec.betId}:`);
                    return (
                      <tr
                        key={rec.betId}
                        className="hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-2.5 px-4 align-top whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-mono font-semibold text-slate-200 tabular-nums">
                            <span>{rec.betId}</span>
                            {rec.strategyTier === 'SAFE' && (
                              <span className="font-sans text-[11px] font-semibold text-emerald-400">
                                · เน้นชัวร์
                              </span>
                            )}
                            {rec.strategyTier === 'VALUE' && (
                              <span className="font-sans text-[11px] font-semibold text-amber-400">
                                · ค่าน้ำสูง
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {formatShortTime(rec.createdAt)} · {SOURCE_LABEL[rec.sourceType]}
                            {rec.settledBy === 'AUTO_CRON' ? ' · ตรวจอัตโนมัติ' : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 align-top min-w-[240px]">
                          <div className="font-medium text-slate-100 leading-snug">
                            {rec.matchupSummary}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {rec.marketLabelThai}
                            {rec.presetLabelThai ? ` · ${rec.presetLabelThai}` : ''}
                          </div>
                          {rec.settledScoreSummary && (
                            <div className="text-[11px] text-slate-300 font-mono tabular-nums mt-0.5">
                              สกอร์จริง: {rec.settledScoreSummary}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 align-top text-right font-mono font-semibold text-amber-300 tabular-nums whitespace-nowrap">
                          @{rec.odds.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 align-top whitespace-nowrap">
                          {rec.status === 'PENDING' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={Boolean(isSettling)}
                                onClick={() => handleSettleClick(rec.betId, 'WIN')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>เข้า</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(isSettling)}
                                onClick={() => handleSettleClick(rec.betId, 'LOSS')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <X className="w-3 h-3" />
                                <span>หลุด</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(isSettling)}
                                onClick={() => handleSettleClick(rec.betId, 'VOID')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Minus className="w-3 h-3" />
                                <span>ยก</span>
                              </button>
                            </div>
                          ) : rec.status === 'WIN' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                              <Check className="w-3.5 h-3.5" />
                              เข้า (Win)
                            </span>
                          ) : rec.status === 'LOSS' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
                              <X className="w-3.5 h-3.5" />
                              หลุด (Loss)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
                              <Minus className="w-3.5 h-3.5" />
                              ยก/คืนทุน (Void)
                            </span>
                          )}
                        </td>
                        <td
                          className={`py-2.5 px-4 align-top text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                            rec.status === 'PENDING'
                              ? 'text-slate-500'
                              : rec.profitUnits > 0
                              ? 'text-emerald-400'
                              : rec.profitUnits < 0
                              ? 'text-rose-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {rec.status === 'PENDING'
                            ? 'รอผล'
                            : `${formatSignedUnits(rec.profitUnits)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
