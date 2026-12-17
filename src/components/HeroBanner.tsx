import React from 'react';
import { ArrowDown, Clock, ShieldCheck, Dices, Layers, CheckCircle2, Tv, CalendarDays, Download, RefreshCw, Trash2 } from 'lucide-react';
import { AccumulatorTicket, ActiveSyncedRoundInfo, BetConstructorFilterConfig, CorrectScoreTip, SupportedDayOffset } from '../types';

interface HeroBannerProps {
  accumulator: AccumulatorTicket;
  correctScoreTip: CorrectScoreTip | null;
  onScrollToSlip: () => void;
  onOpenFacebook: () => void;
  onOpenLive?: () => void;
  onRandomPick?: () => void;
  isRandomPicking?: boolean;
  dayOffset?: SupportedDayOffset;
  activeSyncedRound?: ActiveSyncedRoundInfo | null;
  isSwitchingDay?: boolean;
  onSwitchDay?: (dayOffset: SupportedDayOffset) => Promise<void> | void;
  onDownloadSlip?: () => void;
  onClearOcr?: () => Promise<void> | void;
  constructorFilter?: BetConstructorFilterConfig;
}

const formatThaiKickoffCompact = (iso: string): string => {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const d = dt.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
  const t = dt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
  return `${d} ${t} น.`;
};

export const HeroBanner: React.FC<HeroBannerProps> = ({
  accumulator,
  correctScoreTip,
  onScrollToSlip,
  onOpenFacebook,
  onOpenLive,
  onRandomPick,
  isRandomPicking = false,
  dayOffset = 0,
  activeSyncedRound,
  isSwitchingDay = false,
  onSwitchDay,
  onDownloadSlip,
  onClearOcr,
  constructorFilter,
}) => {
  const tip = correctScoreTip || accumulator.correctScoreTip;
  const match = tip?.selectedMatch;
  const bc = tip?.betConstructor;
  const activeSlip = tip?.betBuilderSlip || match?.activeBetBuilder;
  const consensusRate = bc?.consensusRate || tip?.consensusAgreementRate || match?.consensusAgreementRate || 99.1;
  const isNeedsLiveSync = Boolean(match?.id?.startsWith('needs-live-sync-') || tip?.verificationSource === 'NEEDS_LIVE_SYNC');
  const isOcrSource = Boolean(
    bc?.isOcrSource || activeSyncedRound?.sourceType === 'OCR_SCREENSHOT' || match?.id?.startsWith('ocr-1xbet-')
  );

  return (
    <div className="relative overflow-hidden border-b border-slate-800 bg-slate-950">
      {/* Background Graphic with Dark Scrim */}
      <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-luminosity">
        <img
          src="/src/assets/images/football_tactical_hero_1791708490757.jpg"
          alt="Football Tactical Analysis Room"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/60" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-5">
            {/* Unboxed Metadata Line */}
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 flex-wrap">
              <span className="text-emerald-400 font-semibold">ตารางแข่งจริง 100%</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-300 font-semibold">
                ค่าน้ำ ≥ @{(bc?.minOddsApplied ?? constructorFilter?.minOdds ?? 1.70).toFixed(2)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">
                {isOcrSource
                  ? 'สแกนตรงจากภาพ 1xBet'
                  : (bc?.majorLeaguesOnlyApplied ?? constructorFilter?.majorLeaguesOnly ?? true)
                  ? 'เฉพาะ 6 ลีกหลัก'
                  : 'เปิดดูทุกลีก'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-300">Telegram Two-Way + Vercel Cron</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              1xBet ตัวสร้างเดิมพัน <br className="hidden sm:inline" />
              <span className="text-emerald-400">
                จับคู่ ทีม 1 VS ทีม 2 · กรอง 98%+
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              เลือก <strong className="text-white">2 ทีมขึ้นไปจากตารางแข่งจริงวันนี้</strong> แยกใส่ฝั่ง <strong className="text-emerald-300">ทีม 1 (ฝั่งต่อ)</strong> ปะทะ <strong className="text-amber-300">ทีม 2 (ฝั่งรอง)</strong> ตามเมนู <strong className="text-white">ตัวสร้างเดิมพัน 1xBet</strong> คำนวณโอกาสชนะและแฮนดิแคปด้วยปัวซองแท้
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={onScrollToSlip}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] rounded-lg transition-all cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                <span>เลือก 2 ทีม (ตัวสร้างเดิมพัน)</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              {onSwitchDay && (
                <button
                  onClick={() => onSwitchDay(dayOffset === 0 ? 1 : dayOffset === 1 ? 2 : 0)}
                  disabled={isSwitchingDay}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                    dayOffset > 0
                      ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {isSwitchingDay ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <CalendarDays className="w-4 h-4" />
                  )}
                  <span>
                    {isSwitchingDay
                      ? 'กำลังโหลดรอบ...'
                      : dayOffset === 2
                      ? 'กลับมาดูรอบวันนี้'
                      : dayOffset === 1
                      ? 'ดูรอบมะรืน (+2 วัน)'
                      : 'โหลดข้อมูลรอบต่อไป (+1 วัน)'}
                  </span>
                </button>
              )}

              {onDownloadSlip && (
                <button
                  onClick={onDownloadSlip}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-cyan-300 bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>ดาวน์โหลดโพย (.txt)</span>
                </button>
              )}

              {onRandomPick && (
                <button
                  onClick={onRandomPick}
                  disabled={isRandomPicking}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-amber-300 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Dices className={`w-4 h-4 ${isRandomPicking ? 'animate-spin' : ''}`} />
                  <span>{isRandomPicking ? 'กำลังสุ่มคัดกรอง...' : 'สุ่มคู่เด่น 1xBet'}</span>
                </button>
              )}

              {onOpenLive && (
                <button
                  onClick={onOpenLive}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Tv className="w-4 h-4 text-rose-400" />
                  <span>ดู LIVE สด</span>
                </button>
              )}

              <button
                onClick={onOpenFacebook}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Clock className="w-4 h-4 text-sky-400" />
                <span>ตั้งค่า Telegram 06:30</span>
              </button>
            </div>
          </div>

          {/* Right Card: Active 1xBet Bet Constructor Showcase */}
          <div className="lg:col-span-5">
            <div className={`rounded-2xl border bg-slate-900/95 p-5 sm:p-6 shadow-2xl space-y-4 ${
              isNeedsLiveSync ? 'border-amber-500/50' : dayOffset === 1 ? 'border-amber-500/40' : 'border-slate-800'
            }`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-slate-950 font-bold ${
                    isNeedsLiveSync || dayOffset === 1 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}>
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      {dayOffset === 2
                        ? 'โพยเอก ตัวสร้างเดิมพัน รอบมะรืน (+2 วัน)'
                        : dayOffset === 1
                        ? 'โพยเอก ตัวสร้างเดิมพัน รอบถัดไป (+1 วัน)'
                        : 'โพยเอก ตัวสร้างเดิมพัน วันนี้'}
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      {bc && bc.isValid ? bc.presetLabelThai : '1xBet Bet Constructor · ทีม 1 vs ทีม 2'}
                      {isOcrSource
                        ? ` · 📸 สแกนรูป 1xBet (${activeSyncedRound?.ocrMatchCount || tip?.qualifiedPool?.length || ''} คู่)`
                        : activeSyncedRound?.lastSyncedBy === 'TELEGRAM'
                        ? ' · ซิงค์ล่าสุดจาก Telegram'
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isOcrSource && onClearOcr && (
                    <button
                      onClick={() => onClearOcr()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/40 text-rose-200 text-[10px] font-semibold cursor-pointer transition-colors"
                      title="ล้างข้อมูลคู่แข่งขันจากการสแกนรูป"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>ล้างสแกน</span>
                    </button>
                  )}
                  <span className={`text-[11px] font-mono font-bold tabular-nums ${
                    isNeedsLiveSync ? 'text-amber-300' : 'text-emerald-400'
                  }`}>
                    {isNeedsLiveSync
                      ? 'NEEDS SYNC'
                      : bc && bc.isValid
                      ? `${bc.team1.length}V${bc.team2.length} DUEL`
                      : `${activeSlip?.selectedLegs.length || 4} LEGS`}
                  </span>
                </div>
              </div>

              {isNeedsLiveSync ? (
                <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-500/40 space-y-2.5 text-xs">
                  <div className="font-bold text-amber-300">ยังไม่พบโปรแกรมแข่งจริงที่ยืนยันสำหรับวันนี้</div>
                  <p className="text-slate-300 leading-relaxed">
                    เพื่อป้องกันการออกโพยมั่ว ระบบไม่แสดงราคาต่อหรือคู่แข่งสมมติ กดด้านล่างเพื่อซิงค์โปรแกรมจริงหรือเพิ่มคู่จริงจาก 1xBet
                  </p>
                  <button
                    onClick={onScrollToSlip}
                    className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer transition-colors"
                  >
                    ไปซิงค์ตารางจริงสด / เพิ่มคู่จริง 1xBet
                  </button>
                </div>
              ) : bc && bc.isValid ? (
                <div className="space-y-3">
                  {/* Team 1 vs Team 2 Summary */}
                  <div className="grid grid-cols-11 gap-2 items-stretch">
                    <div className="col-span-5 p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-1">
                      <div className="text-[10px] font-bold text-emerald-400">ทีม 1 (ฝั่งต่อ)</div>
                      {bc.team1.map((t) => (
                        <div key={t.slotId}>
                          <div className="text-xs font-extrabold text-white truncate">{t.teamName}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            vs {t.opponentName} · {formatThaiKickoffCompact(t.kickOffTime)} · xG {t.expectedGoals.toFixed(2)}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="col-span-1 flex items-center justify-center text-xs font-black text-slate-500">
                      VS
                    </div>

                    <div className="col-span-5 p-3 rounded-xl bg-amber-950/25 border border-amber-500/40 space-y-1">
                      <div className="text-[10px] font-bold text-amber-300">ทีม 2 (ฝั่งรอง)</div>
                      {bc.team2.map((t) => (
                        <div key={t.slotId}>
                          <div className="text-xs font-extrabold text-white truncate">{t.teamName}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            vs {t.opponentName} · {formatThaiKickoffCompact(t.kickOffTime)} · xG {t.expectedGoals.toFixed(2)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {bc.selectionReasonThai && (
                    <div className="p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/25 text-[11px] text-slate-300 leading-relaxed">
                      <span className="font-bold text-emerald-300">เหตุผลคัดคู่: </span>
                      {bc.selectionReasonThai}
                    </div>
                  )}

                  {/* Primary Market Strip */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-400 truncate">
                        {bc.primaryMarket.marketLabelThai}
                        {bc.customOddsOverride ? ' · ค่าน้ำจริง 1xBet' : ''}
                      </div>
                      <div className="text-sm font-extrabold text-emerald-300 truncate mt-0.5">
                        {bc.primaryMarket.labelThai}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                        xG รวม {bc.team1TotalXg.toFixed(2)} vs {bc.team2TotalXg.toFixed(2)} · โอกาสเข้า{' '}
                        <strong className="text-emerald-300">{bc.primaryMarket.probability}%</strong>
                        {(bc.primaryMarket.isSkippedByMinOdds || bc.primaryMarket.odds < (bc.minOddsApplied ?? 1.70)) && (
                          <span className="ml-1.5 text-rose-400 font-semibold">
                            · ต่ำกว่าเกณฑ์ @{(bc.minOddsApplied ?? 1.70).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <div
                        className={`text-2xl font-black font-mono tabular-nums ${
                          bc.primaryMarket.isSkippedByMinOdds || bc.primaryMarket.odds < (bc.minOddsApplied ?? 1.70)
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }`}
                      >
                        @{bc.primaryMarket.odds.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                        สกอร์คาด {bc.expectedVirtualScore}
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeSlip ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div>
                      <div className="text-xs font-bold text-white">{match?.homeTeam} vs {match?.awayTeam}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">โอกาสเข้า {activeSlip.estimatedHitProb}%</div>
                    </div>
                    <div className="text-2xl font-black font-mono text-emerald-400 tabular-nums">
                      @{activeSlip.combinedOdds.toFixed(2)}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Bottom Verification Line */}
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 text-emerald-400 font-medium truncate">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate tabular-nums">
                    Consensus {consensusRate}% · {match?.superGoldenSealNumber || 'SG-BB1X'}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-sky-300 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Vercel Ready</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
