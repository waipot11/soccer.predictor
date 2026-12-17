/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { BetBuilderWorkspace } from './components/BetBuilderWorkspace';
import { MatchDetailModal } from './components/MatchDetailModal';
import { FacebookAutomationPanel } from './components/FacebookAutomationPanel';
import { PerformanceAudit } from './components/PerformanceAudit';
import { LiveSportsChannel } from './components/LiveSportsChannel';
import { WinLossTrackerCard } from './components/WinLossTrackerCard';
import {
  AccumulatorTicket,
  ActiveSyncedRoundInfo,
  BetBuilderEvaluation,
  BetBuilderPresetKey,
  BetConstructorEvaluation,
  BetConstructorFilterConfig,
  BetConstructorPresetKey,
  BetTrackStatus,
  FacebookConfig,
  MatchFixture,
  PostLog,
  CorrectScoreTip,
  PastMatchAudit,
  MonthlyMarketComparisonData,
  RandomPickOneXBetCriteria,
  SupportedDayOffset,
  TelegramDiagnostics,
  WinLossTrackerSummary,
} from './types';
import { CheckCircle2, AlertCircle, RefreshCw, BellRing, Send, Settings, AlertTriangle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'accumulator' | 'live' | 'facebook' | 'performance'>('accumulator');
  const [accumulator, setAccumulator] = useState<AccumulatorTicket | null>(null);
  const [correctScoreTip, setCorrectScoreTip] = useState<CorrectScoreTip | null>(null);
  const [qualifiedPool, setQualifiedPool] = useState<MatchFixture[]>([]);
  const [pastAudits, setPastAudits] = useState<PastMatchAudit[]>([]);
  const [marketComparison, setMarketComparison] = useState<MonthlyMarketComparisonData | null>(null);
  const [fbConfig, setFbConfig] = useState<FacebookConfig | null>(null);
  const [logs, setLogs] = useState<PostLog[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<MatchFixture | null>(null);
  const [telegramDiagnostics, setTelegramDiagnostics] = useState<TelegramDiagnostics | null>(null);
  const [winLossTracker, setWinLossTracker] = useState<WinLossTrackerSummary | null>(null);
  const [browserNotifyEnabled, setBrowserNotifyEnabled] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('kickai_browser_notify_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const [isSendingTelegramBanner, setIsSendingTelegramBanner] = useState<boolean>(false);
  const [selectedDayOffset, setSelectedDayOffset] = useState<SupportedDayOffset>(0);
  const [activeSyncedRound, setActiveSyncedRound] = useState<ActiveSyncedRoundInfo | null>(null);
  const [isSwitchingDay, setIsSwitchingDay] = useState<boolean>(false);
  const [constructorFilter, setConstructorFilter] = useState<BetConstructorFilterConfig>({
    minOdds: 1.70,
    majorLeaguesOnly: true,
  });
  const [activeThaiDateInfo, setActiveThaiDateInfo] = useState<{
    dateKey: string;
    fullThaiDateString: string;
    shortThaiDateString: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSyncingReal, setIsSyncingReal] = useState<boolean>(false);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [isRandomPicking, setIsRandomPicking] = useState<boolean>(false);
  const [oneXBetRandomCriteria] = useState<RandomPickOneXBetCriteria>({
    requireQuarterLine: true,
    maxAbsHdpLine: 2.0,
    minHdpOdds: 1.65,
    maxHdpOdds: 2.15,
    minEdgePercent: 8.0,
    requireConsensus98: true,
  });
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 5000);
  };

  const triggerBrowserNotification = (title: string, body: string) => {
    try {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        browserNotifyEnabled
      ) {
        new Notification(title, { body, tag: 'kickai-daily-alert' });
      }
    } catch {
      // ignore Notification constructor restrictions on mobile webviews
    }
  };

  const handleToggleBrowserNotify = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน Push Notification', 'error');
      return;
    }
    if (browserNotifyEnabled) {
      localStorage.setItem('kickai_browser_notify_enabled', 'false');
      setBrowserNotifyEnabled(false);
      showToast('ปิดการแจ้งเตือนบนเบราว์เซอร์นี้แล้ว');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        localStorage.setItem('kickai_browser_notify_enabled', 'true');
        setBrowserNotifyEnabled(true);
        new Notification('KickAI เปิดแจ้งเตือนบนเบราว์เซอร์แล้ว', {
          body: 'เมื่อมีบิล 1xBet Bet Builder รอบวันหรือบอท Telegram ส่งแจ้งเตือน คุณจะเห็นป๊อปอัปบนอุปกรณ์นี้ทันที',
        });
        showToast('เปิดแจ้งเตือนบนเบราว์เซอร์สำเร็จ!');
      } else {
        showToast('คุณยังไม่อนุญาต Notification ในเบราว์เซอร์ (กรุณากด Allow ในแถบ URL)', 'error');
      }
    } catch {
      showToast('ไม่สามารถขอสิทธิ์แจ้งเตือนบนเบราว์เซอร์นี้ได้', 'error');
    }
  };

  const handleRefreshTrackerStats = async () => {
    try {
      const res = await fetch('/api/tracker/stats');
      const data = await res.json();
      if (data?.success && data.summary) {
        setWinLossTracker(data.summary);
      }
    } catch {
      showToast('ไม่สามารถรีเฟรชข้อมูลสถิติ Win/Loss ได้', 'error');
    }
  };

  const handleSettleTrackedBet = async (
    betId: string,
    status: Exclude<BetTrackStatus, 'PENDING'>
  ) => {
    try {
      const res = await fetch('/api/tracker/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ betId, status }),
      });
      const data = await res.json();
      if (data?.summary) setWinLossTracker(data.summary);
      showToast(
        data?.message || (res.ok ? `บันทึกผลโพย ${betId} สำเร็จ` : 'บันทึกผลไม่สำเร็จ'),
        res.ok ? 'success' : 'error'
      );
    } catch {
      showToast('เกิดข้อผิดพลาดในการบันทึกผลโพย', 'error');
    }
  };

  const handleRecordActiveSlip = async (status?: BetTrackStatus) => {
    try {
      const res = await fetch('/api/tracker/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CREATE_FROM_ACTIVE', status: status || 'PENDING' }),
      });
      const data = await res.json();
      if (data?.summary) setWinLossTracker(data.summary);
      showToast(
        data?.message || (res.ok ? 'บันทึกโพยปัจจุบันเข้าระบบสถิติแล้ว' : 'บันทึกโพยไม่สำเร็จ'),
        res.ok ? 'success' : 'error'
      );
    } catch {
      showToast('เกิดข้อผิดพลาดในการบันทึกโพย', 'error');
    }
  };

  const handleAutoSettlePending = async () => {
    try {
      const res = await fetch('/api/tracker/settle-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notifyTelegram: true }),
      });
      const data = await res.json();
      if (data?.summary) setWinLossTracker(data.summary);
      showToast(
        data?.message || (res.ok ? 'ตรวจผลโพยค้างเรียบร้อยแล้ว' : 'ตรวจผลโพยไม่สำเร็จ'),
        res.ok ? 'success' : 'error'
      );
    } catch {
      showToast('เกิดข้อผิดพลาดในการตรวจผลโพยอัตโนมัติ', 'error');
    }
  };

  const handleQuickSendTelegramFromBanner = async (overrideDayOffset?: SupportedDayOffset): Promise<boolean> => {
    const targetDayOffset = overrideDayOffset ?? selectedDayOffset;
    try {
      setIsSendingTelegramBanner(true);
      const res = await fetch('/api/telegram/send-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayOffset: targetDayOffset }),
      });
      const data = await res.json();
      if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
      if (data.success) {
        await handleRefreshTrackerStats();
      }
      showToast(data.message || (data.success ? 'ส่งโพยเข้า Telegram สำเร็จ!' : 'ส่งไม่สำเร็จ'), data.success ? 'success' : 'error');
      return Boolean(data.success);
    } catch {
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อ Telegram API', 'error');
      return false;
    } finally {
      setIsSendingTelegramBanner(false);
    }
  };

  // Initial fetch from backend (dayOffset='auto' picks up the latest round synced from Telegram or Web)
  const loadInitialData = async (dayOffsetOverride?: SupportedDayOffset | 'auto') => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      setIsLoading(true);
      setLoadError(null);
      const requestedOffset = dayOffsetOverride ?? 'auto';
      const [todayRes, fbRes] = await Promise.all([
        fetch(`/api/football/today?dayOffset=${requestedOffset}`, { signal: controller.signal }),
        fetch('/api/facebook/config', { signal: controller.signal }),
      ]);

      if (!todayRes.ok || !fbRes.ok) {
        const badRes = !todayRes.ok ? todayRes : fbRes;
        const errBody = await badRes.text().catch(() => '');
        throw new Error(
          `API ตอบกลับ HTTP ${badRes.status} (${badRes.url.replace(window.location.origin, '')})${errBody ? ` — ${errBody.slice(0, 120)}` : ''}`
        );
      }

      const todayData = await todayRes.json();
      const fbData = await fbRes.json();

      if (!todayData?.accumulator || !fbData?.config) {
        throw new Error('ข้อมูล API ไม่สมบูรณ์ (ไม่พบ accumulator หรือ config จากเซิร์ฟเวอร์)');
      }

      if (todayData.dayOffset === 0 || todayData.dayOffset === 1 || todayData.dayOffset === 2) {
        setSelectedDayOffset(todayData.dayOffset);
      }
      if (todayData.activeSyncedRound) setActiveSyncedRound(todayData.activeSyncedRound);
      if (todayData.thaiDateInfo) setActiveThaiDateInfo(todayData.thaiDateInfo);
      if (todayData.tip) setCorrectScoreTip(todayData.tip);
      if (todayData.pool) setQualifiedPool(todayData.pool);
      if (todayData.accumulator) setAccumulator(todayData.accumulator);
      if (todayData.audits) setPastAudits(todayData.audits);
      if (todayData.marketComparison) setMarketComparison(todayData.marketComparison);
      if (todayData.constructorFilter) setConstructorFilter(todayData.constructorFilter);
      if (todayData.winLossTracker) setWinLossTracker(todayData.winLossTracker);
      if (todayData.telegramStatus?.diagnostics) setTelegramDiagnostics(todayData.telegramStatus.diagnostics);
      if (fbData.config) {
        setFbConfig(fbData.config);
        setLogs(fbData.logs || []);
      }
    } catch (err: any) {
      console.error('Error fetching initial data:', err);
      const errMsg =
        err?.name === 'AbortError'
          ? 'เซิร์ฟเวอร์ตอบสนองช้าเกิน 12 วินาที (Request Timeout) — กรุณากดลองใหม่อีกครั้ง'
          : err?.message || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ API ได้';
      setLoadError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData('auto');
  }, []);

  // Poll for background updates & Telegram-triggered round sync every 15 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/football/today?dayOffset=auto');
        const data = await res.json();
        const incomingSync: ActiveSyncedRoundInfo | undefined = data.activeSyncedRound;
        if (incomingSync) {
          setActiveSyncedRound((prevSync) => {
            if (
              prevSync &&
              incomingSync.lastSyncedAt !== prevSync.lastSyncedAt &&
              incomingSync.lastSyncedBy === 'TELEGRAM'
            ) {
              if (incomingSync.sourceType === 'OCR_SCREENSHOT') {
                showToast(
                  `นำเข้าคู่แข่งขัน ${incomingSync.ocrMatchCount ? `${incomingSync.ocrMatchCount} คู่` : ''}จากรูปภาพ 1xBet ผ่าน Telegram เข้าหน้าเว็บแล้ว!`
                );
              } else {
                showToast(`ซิงค์${incomingSync.summaryLabelThai || 'ข้อมูลรอบใหม่'}จาก Telegram เข้าหน้าเว็บอัตโนมัติแล้ว!`);
              }
            }
            return incomingSync;
          });
        }
        if (data.dayOffset === 0 || data.dayOffset === 1 || data.dayOffset === 2) {
          setSelectedDayOffset(data.dayOffset);
        }
        if (data.thaiDateInfo) setActiveThaiDateInfo(data.thaiDateInfo);
        if (data.tip) {
          setCorrectScoreTip((prev) => {
            if (prev && !prev.isAutoPosted && data.tip.isAutoPosted) {
              showToast('บอทเผยแพร่บิล 1xBet Bet Builder (>98%) อัตโนมัติแล้ว!');
            }
            return data.tip;
          });
        }
        if (data.telegramStatus?.diagnostics) {
          const nextDiag: TelegramDiagnostics = data.telegramStatus.diagnostics;
          setTelegramDiagnostics((prevDiag) => {
            if (prevDiag && !prevDiag.isSentTodayReal && nextDiag.isSentTodayReal && data.tip?.selectedMatch) {
              const m = data.tip.selectedMatch;
              const slip = data.tip.betBuilderSlip;
              triggerBrowserNotification(
                `KickAI · 1xBet Bet Builder (${nextDiag.scheduledTimeThai})`,
                `${m.homeTeam} vs ${m.awayTeam} | ${slip ? `${slip.selectedLegs.length} ขา @${slip.combinedOdds.toFixed(2)}` : m.recommendedPick}`
              );
              showToast(`ส่งแจ้งเตือน Telegram จริงสำเร็จแล้ว (${m.homeTeam} vs ${m.awayTeam})`);
            }
            return nextDiag;
          });
        }
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        if (data.audits) setPastAudits(data.audits);
        if (data.marketComparison) setMarketComparison(data.marketComparison);
        if (data.constructorFilter) setConstructorFilter(data.constructorFilter);
        if (data.winLossTracker) setWinLossTracker(data.winLossTracker);
      } catch {
        // silent background poll
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [browserNotifyEnabled]);

  // Switch between Today (0), Next Day (+1), and Day +2 (syncs central backend activeSyncedRound)
  const handleSwitchDay = async (targetOffset: SupportedDayOffset) => {
    try {
      setIsSwitchingDay(true);
      const res = await fetch(`/api/football/today?dayOffset=${targetOffset}&sync=1`);
      const data = await res.json();
      if (!res.ok || !data?.tip) {
        showToast('ไม่สามารถโหลดตารางแข่งขันของวันที่เลือกได้', 'error');
        return;
      }
      setSelectedDayOffset(targetOffset);
      if (data.activeSyncedRound) setActiveSyncedRound(data.activeSyncedRound);
      if (data.thaiDateInfo) setActiveThaiDateInfo(data.thaiDateInfo);
      if (data.tip) setCorrectScoreTip(data.tip);
      if (data.pool) setQualifiedPool(data.pool);
      if (data.accumulator) setAccumulator(data.accumulator);
      if (data.constructorFilter) setConstructorFilter(data.constructorFilter);
      if (data.winLossTracker) setWinLossTracker(data.winLossTracker);
      const label =
        data.thaiDateInfo?.fullThaiDateString ||
        (targetOffset === 2 ? 'มะรืน (+2 วัน)' : targetOffset === 1 ? 'วันถัดไป (+1 วัน)' : 'วันนี้');
      const validCount = Array.isArray(data.pool)
        ? data.pool.filter((m: MatchFixture) => !m.id.startsWith('needs-live-sync-')).length
        : 0;
      showToast(
        targetOffset === 2
          ? `สลับเป็นตารางมะรืน +2 วัน (${label}) — พบ ${validCount} คู่จริง`
          : targetOffset === 1
          ? `สลับเป็นตารางวันถัดไป +1 วัน (${label}) — พบ ${validCount} คู่จริง`
          : `กลับมาแสดงตารางวันนี้ (${label}) — พบ ${validCount} คู่จริง`
      );
    } catch (err) {
      console.error('Switch day error:', err);
      showToast('เกิดข้อผิดพลาดในการสลับวัน', 'error');
    } finally {
      setIsSwitchingDay(false);
    }
  };

  // Download active round Bet Constructor slip & real fixture list as .txt
  const handleDownloadRoundSlip = () => {
    const tip = correctScoreTip || accumulator?.correctScoreTip;
    const bc = tip?.betConstructor;
    const realList = qualifiedPool.filter((m) => !m.id.startsWith('needs-live-sync-'));
    const dateKey = activeThaiDateInfo?.dateKey || new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const dateLabel = activeThaiDateInfo?.fullThaiDateString || tip?.date || accumulator?.date || dateKey;

    const lines: string[] = [
      `============================================================`,
      `KickAI · 1xBet ตัวสร้างเดิมพัน (Bet Constructor)`,
      `รอบ: ${selectedDayOffset === 2 ? 'รอบมะรืน (+2 วัน)' : selectedDayOffset === 1 ? 'รอบถัดไป (+1 วัน)' : 'รอบวันนี้'} · ${dateLabel}`,
      `============================================================`,
      ``,
    ];

    if (bc && bc.isValid) {
      lines.push(`สูตรจัดทีม: ${bc.presetLabelThai}`);
      lines.push(`ฝั่ง ทีม 1 (ฝั่งต่อ · รวม ${bc.team1TotalXg.toFixed(2)} xG):`);
      bc.team1.forEach((t, i) => {
        lines.push(`  ${i + 1}. ${t.teamName} (คู่ vs ${t.opponentName} · xG ${t.expectedGoals.toFixed(2)})`);
      });
      lines.push(`ฝั่ง ทีม 2 (ฝั่งรอง · รวม ${bc.team2TotalXg.toFixed(2)} xG):`);
      bc.team2.forEach((t, i) => {
        lines.push(`  ${i + 1}. ${t.teamName} (คู่ vs ${t.opponentName} · xG ${t.expectedGoals.toFixed(2)})`);
      });
      lines.push(``);
      lines.push(`ตลาดแนะนำ: ${bc.primaryMarket.labelThai}`);
      lines.push(
        `ค่าน้ำ: @${bc.primaryMarket.odds.toFixed(2)} | โอกาสเข้า: ${bc.primaryMarket.probability}% | คาดสกอร์: ${bc.expectedVirtualScore}`
      );
      lines.push(`ฉันทามติ 100 สถาบัน: ${bc.consensusRate}%`);
      lines.push(``);
      lines.push(`วิธีวางเดิมพันบนแอป 1xBet:`);
      bc.howToPlace1xBetThai.forEach((step, idx) => lines.push(`  ${idx + 1}. ${step}`));
    } else {
      lines.push(`ยังไม่พบโพยตัวสร้างเดิมพันที่สมบูรณ์ในรอบนี้`);
    }

    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`ตารางแข่งขันจริงที่ยืนยันในรอบนี้ (${realList.length} คู่):`);
    realList.forEach((m, idx) => {
      const kick = new Date(m.kickOffTime).toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Bangkok',
      });
      lines.push(
        `  ${idx + 1}. [${m.league}] ${m.homeTeam} vs ${m.awayTeam} (${kick} น.) | xG ${m.homexG.toFixed(2)} vs ${m.awayxG.toFixed(2)}`
      );
    });
    lines.push(`============================================================`);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kickai-1xbet-${selectedDayOffset === 2 ? 'day2-' : selectedDayOffset === 1 ? 'nextday-' : ''}${dateKey}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      `ดาวน์โหลดโพย ${selectedDayOffset === 2 ? 'รอบมะรืน (+2 วัน)' : selectedDayOffset === 1 ? 'รอบถัดไป (+1 วัน)' : 'รอบวันนี้'} (${dateKey}) สำเร็จ!`
    );
  };

  // Randomly pick a match with factor convergence >98% & 1xBet Bet Builder synergy
  const handleRandomBestPick = async () => {
    try {
      setIsRandomPicking(true);
      const res = await fetch('/api/football/random-best-pick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excludeId: correctScoreTip?.selectedMatch?.id,
          oneXBetCriteria: oneXBetRandomCriteria,
          dayOffset: selectedDayOffset,
        }),
      });
      const data = await res.json();
      if (data.success && data.tip) {
        setCorrectScoreTip(data.tip);
        if (accumulator) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(data.message || 'สุ่มเลือกคู่ 1xBet Bet Builder (>98%) สำเร็จ!');
      } else {
        showToast(data.error || 'ไม่สามารถสุ่มเลือกคู่แข่งขันได้', 'error');
      }
    } catch (err) {
      console.error('Random pick error:', err);
      showToast('เกิดข้อผิดพลาดในการสุ่มเลือกคู่แข่งขัน', 'error');
    } finally {
      setIsRandomPicking(false);
    }
  };

  // Select a specific real match from the qualified pool
  const handleSelectMatch = async (matchId: string) => {
    try {
      const res = await fetch('/api/football/select-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (data.success && data.tip) {
        setCorrectScoreTip(data.tip);
        if (accumulator) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(data.message || 'เปิดคู่ 1xBet Bet Builder เรียบร้อย!');
      }
    } catch (err) {
      console.error('Select match error:', err);
      showToast('เกิดข้อผิดพลาดในการเลือกคู่แข่งขัน', 'error');
    }
  };

  // Calculate or Save 1xBet Bet Builder Slip
  const handleCalculateBetBuilder = async (
    matchId: string,
    legIds: string[],
    presetKey: BetBuilderPresetKey,
    saveAsActive: boolean = false
  ): Promise<BetBuilderEvaluation | null> => {
    try {
      const res = await fetch('/api/football/bet-builder/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, legIds, presetKey, saveAsActive, dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถคำนวณบิล 1xBet Bet Builder ได้', 'error');
        return null;
      }
      if (saveAsActive) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (accumulator && data.tip) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(data.message || 'บันทึกบิล 1xBet Bet Builder เป็นโพยหลักเรียบร้อย!');
      }
      return data.evaluation as BetBuilderEvaluation;
    } catch (err) {
      console.error('Bet Builder calculate error:', err);
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อคำนวณ Bet Builder', 'error');
      return null;
    }
  };

  // Calculate or Save 1xBet Bet Constructor (Team 1 vs Team 2)
  const handleCalculateBetConstructor = async (
    team1SlotIds: string[],
    team2SlotIds: string[],
    marketId?: string,
    presetKey: BetConstructorPresetKey = 'CUSTOM',
    saveAsActive: boolean = false,
    customMarketOdds?: number
  ): Promise<BetConstructorEvaluation | null> => {
    try {
      const res = await fetch('/api/football/bet-constructor/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team1SlotIds,
          team2SlotIds,
          marketId,
          presetKey,
          saveAsActive,
          dayOffset: selectedDayOffset,
          customMarketOdds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถคำนวณตัวสร้างเดิมพันได้', 'error');
        return null;
      }
      if (saveAsActive && data.tip) {
        setCorrectScoreTip(data.tip);
        if (accumulator) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(data.message || 'บันทึกบิล ตัวสร้างเดิมพัน เป็นโพยหลักเรียบร้อย!');
      }
      return data.evaluation as BetConstructorEvaluation;
    } catch (err) {
      console.error('Bet Constructor calculate error:', err);
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อคำนวณตัวสร้างเดิมพัน', 'error');
      return null;
    }
  };

  const handleUpdateConstructorFilter = async (updates: Partial<BetConstructorFilterConfig>) => {
    try {
      const res = await fetch('/api/football/constructor-filter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถอัปเดตตัวกรองได้', 'error');
        return;
      }
      if (data.constructorFilter) setConstructorFilter(data.constructorFilter);
      if (data.tip) setCorrectScoreTip(data.tip);
      if (data.pool) setQualifiedPool(data.pool);
      if (data.accumulator) setAccumulator(data.accumulator);
      showToast(data.message || 'อัปเดตตัวกรองเรียบร้อย!');
    } catch (err) {
      console.error('Filter update error:', err);
      showToast('เกิดข้อผิดพลาดในการอัปเดตตัวกรอง', 'error');
    }
  };

  const handleClearOcrData = async () => {
    try {
      const res = await fetch('/api/ocr/clear', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถล้างข้อมูลสแกนได้', 'error');
        return;
      }
      if (data.tip) setCorrectScoreTip(data.tip);
      if (data.pool) setQualifiedPool(data.pool);
      if (data.accumulator) setAccumulator(data.accumulator);
      if (data.activeSyncedRound) setActiveSyncedRound(data.activeSyncedRound);
      setSelectedDayOffset(0);
      showToast(data.message || 'ล้างข้อมูลจากการสแกนรูป 1xBet เรียบร้อยแล้ว');
    } catch (err) {
      console.error('Clear OCR error:', err);
      showToast('เกิดข้อผิดพลาดในการล้างข้อมูลสแกน', 'error');
    }
  };

  // Sync real-world match schedules with ESPN / Gemini (respects selectedDayOffset)
  const handleSyncRealSchedule = async () => {
    try {
      setIsSyncingReal(true);
      const res = await fetch('/api/football/sync-real-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถดึงตารางแข่งจริงจาก AI ได้', 'error');
        return;
      }
      if (data.tip) setCorrectScoreTip(data.tip);
      if (data.pool) setQualifiedPool(data.pool);
      if (data.accumulator) setAccumulator(data.accumulator);
      showToast(data.message || 'อัปเดตตารางแข่งขันจริงและสร้างบิล 1xBet Bet Builder สำเร็จ!');
    } catch (err) {
      console.error('Error syncing real schedule:', err);
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อดึงข้อมูลตารางแข่งจริง', 'error');
    } finally {
      setIsSyncingReal(false);
    }
  };

  // Add custom real-world match fixture from 1xBet
  const handleAddCustomMatch = async (customMatch: {
    homeTeam: string;
    awayTeam: string;
    league?: string;
    hdpLine1xBet?: string;
    hdpOdds1xBet?: number;
    decimalOdds?: number;
    homexG?: number;
    awayxG?: number;
  }) => {
    try {
      const res = await fetch('/api/football/add-custom-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customMatch, dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (data.success && data.accumulator) {
        setAccumulator(data.accumulator);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.tip || data.accumulator.correctScoreTip) {
          setCorrectScoreTip(data.tip || data.accumulator.correctScoreTip);
        }
        showToast(data.message || `เพิ่มคู่แข่งขันจริง ${customMatch.homeTeam} vs ${customMatch.awayTeam} สำเร็จ!`);
      } else {
        showToast(data.error || 'ไม่สามารถเพิ่มคู่แข่งขันได้', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('เกิดข้อผิดพลาดในการเพิ่มคู่แข่งขัน', 'error');
    }
  };

  // Update live 1xBet Asian Handicap line & odds for the active match
  const handleUpdateHdpOdds = async (matchId: string, hdpLine1xBet: string, hdpOdds1xBet: number) => {
    try {
      const res = await fetch('/api/football/update-hdp-odds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, hdpLine1xBet, hdpOdds1xBet, dayOffset: selectedDayOffset }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast(data.message || `อัปเดตราคา 1xBet HDP (${hdpLine1xBet} @${hdpOdds1xBet}) สำเร็จ!`);
      } else {
        showToast(data.error || 'ไม่สามารถอัปเดตราคา HDP ได้', 'error');
      }
    } catch (err) {
      console.error('Error updating 1xBet HDP odds:', err);
      showToast('เกิดข้อผิดพลาดในการอัปเดตราคา HDP 1xBet', 'error');
    }
  };

  // Trigger Gemini AI Bet Builder Correlation Analysis
  const handleAnalyzeAI = async () => {
    try {
      setIsAnalyzing(true);
      const res = await fetch('/api/football/ai-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'ไม่สามารถวิเคราะห์ด้วย Gemini AI ได้ในขณะนี้', 'error');
        return;
      }
      if (data.tip) setCorrectScoreTip(data.tip);
      if (data.accumulator) setAccumulator(data.accumulator);
      showToast('วิเคราะห์ความสัมพันธ์ขาใน 1xBet Bet Builder ด้วย AI สำเร็จ!');
    } catch (err) {
      console.error('AI Analysis failed:', err);
      showToast('เกิดข้อผิดพลาดในการเรียก Gemini AI', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Adjust kickoff hours (to test 6h rule)
  const handleAdjustKickoff = async (hours: number) => {
    try {
      const res = await fetch('/api/football/adjust-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offsetHours: hours }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast(`ปรับเวลาเตะเป็นอีก ${hours} ชม. เพื่อทดสอบระบบบอท 6 ชม. แล้ว`);
      }
    } catch {
      showToast('เกิดข้อผิดพลาดในการปรับเวลา', 'error');
    }
  };

  // Facebook post now
  const handlePostNow = async () => {
    try {
      setIsPosting(true);
      const res = await fetch('/api/facebook/post-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.accumulator) setAccumulator(data.accumulator);
        if (data.log) setLogs((prev) => [data.log, ...prev]);
        showToast('เผยแพร่บิล 1xBet Bet Builder ลง Facebook Page สำเร็จ!');
      }
    } catch (err) {
      console.error('Post now failed:', err);
      showToast('เกิดข้อผิดพลาดในการโพสต์', 'error');
    } finally {
      setIsPosting(false);
    }
  };

  // Reset post status
  const handleResetStatus = async () => {
    try {
      const res = await fetch('/api/facebook/reset-status', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('รีเซ็ตสถานะการโพสต์เป็นรอดำเนินการเรียบร้อย');
      }
    } catch {
      showToast('เกิดข้อผิดพลาดในการรีเซ็ตสถานะ', 'error');
    }
  };

  // Auto-advance next day
  const handleAutoAdvanceNextDay = async () => {
    try {
      setIsSwitchingDay(true);
      const res = await fetch('/api/football/auto-advance-next-day', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSelectedDayOffset(1);
        if (data.thaiDateInfo) setActiveThaiDateInfo(data.thaiDateInfo);
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast(data.message || 'ซิงค์รอบวันถัดไปอัตโนมัติสำเร็จ!');
      }
    } catch (err) {
      console.error(err);
      showToast('เกิดข้อผิดพลาดในการประมวลผลวันถัดไป', 'error');
    } finally {
      setIsSwitchingDay(false);
    }
  };

  // Update Facebook Config
  const handleSaveFbConfig = async (updated: Partial<FacebookConfig>) => {
    try {
      const res = await fetch('/api/facebook/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });

      const data = await res.json();
      if (data.success) {
        setFbConfig(data.config);
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('บันทึกการตั้งค่าบอท Facebook สำเร็จ');
      }
    } catch {
      showToast('เกิดข้อผิดพลาดในการบันทึกการตั้งค่า', 'error');
    }
  };

  if (isLoading || !accumulator || !fbConfig) {
    const hasFailed = !isLoading && (Boolean(loadError) || !accumulator || !fbConfig);
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white px-4">
        {hasFailed ? (
          <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-white">ไม่สามารถโหลดข้อมูลจากเซิร์ฟเวอร์ API ได้</h2>
              <p className="text-xs text-rose-300 leading-relaxed break-words">
                {loadError || 'API ตอบกลับไม่สมบูรณ์ กรุณาลองโหลดใหม่อีกครั้ง'}
              </p>
            </div>
            <button
              onClick={() => loadInitialData(selectedDayOffset)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>โหลดข้อมูลใหม่อีกครั้ง</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-4 text-center">
            <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
            <div className="text-sm font-semibold tracking-wide text-slate-300">
              กำลังโหลดข้อมูล 1xBet Bet Builder &amp; ตารางแข่งจริง...
            </div>
            <div className="text-[11px] text-slate-500">
              กำลังเชื่อมต่อ API (ไม่เกิน 12 วินาที)
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col antialiased selection:bg-emerald-500 selection:text-slate-950">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom duration-300">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold border backdrop-blur-md max-w-md ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/95 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950/95 text-rose-300 border-rose-500/40'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Top Bar Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAnalyzeAI={handleAnalyzeAI}
        onRandomPick={handleRandomBestPick}
        isAnalyzing={isAnalyzing}
        isRandomPicking={isRandomPicking}
      />

      {/* Real-Time Telegram Delivery Diagnostic Banner */}
      {telegramDiagnostics && (!telegramDiagnostics.isSentTodayReal && telegramDiagnostics.isPastScheduledTimeThai) && (
        <div className="bg-rose-950/90 border-b border-rose-500/50 px-4 py-3 text-xs">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-rose-100">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-rose-200">
                  รอบแจ้งเตือน {telegramDiagnostics.scheduledTimeThai} วันนี้ยังไม่ถูกส่งเข้า Telegram จริง (เวลาไทย {telegramDiagnostics.currentTimeThai})
                </div>
                <div className="text-rose-200/90 mt-0.5">
                  สาเหตุ: {telegramDiagnostics.reasonThai}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => handleQuickSendTelegramFromBanner()}
                disabled={isSendingTelegramBanner}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingTelegramBanner ? 'กำลังลองส่ง...' : 'ลองส่ง Telegram ทันที'}</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('facebook');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-rose-400/50 text-rose-100 hover:bg-slate-800 font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>ตั้งค่า Token &amp; Vercel Cron</span>
              </button>
              <button
                onClick={handleToggleBrowserNotify}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{browserNotifyEnabled ? 'เปิดแจ้งเตือนเว็บแล้ว' : 'เปิดแจ้งเตือนเบราว์เซอร์'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {telegramDiagnostics && telegramDiagnostics.isSentTodayReal && (telegramDiagnostics.isEphemeralDataDir || (telegramDiagnostics.credentialsSource !== 'SERVER_ENV' && telegramDiagnostics.credentialsSource !== 'RENDER_ENV')) && (
        <div className="bg-amber-950/50 border-b border-amber-500/30 px-4 py-2 text-[11px]">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-amber-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {telegramDiagnostics.reasonThai}
                {telegramDiagnostics.isEphemeralDataDir
                  ? ' · บน Vercel Serverless แนะนำใส่ TELEGRAM_BOT_TOKEN ใน Vercel ENV และเชื่อม Upstash Redis เพื่อเก็บตารางแข่งที่ซิงค์แล้วข้าม Container'
                  : ' · ตั้งค่า Vercel ENV + Vercel Cron (06:00 / 06:30 น.) ให้ส่งตรงเวลาอัตโนมัติ'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleToggleBrowserNotify}
                className="px-2.5 py-1 rounded bg-slate-900 border border-amber-500/40 text-amber-200 hover:bg-slate-800 font-semibold cursor-pointer flex items-center gap-1"
              >
                <BellRing className="w-3 h-3" />
                <span>{browserNotifyEnabled ? 'แจ้งเตือนเบราว์เซอร์: เปิด' : 'เปิดแจ้งเตือนเบราว์เซอร์'}</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('facebook');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 font-semibold cursor-pointer"
              >
                เช็คสถานะ Vercel / Bot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Presentation */}
      <HeroBanner
        accumulator={accumulator}
        correctScoreTip={correctScoreTip}
        onScrollToSlip={() => {
          setActiveTab('accumulator');
          const el = document.getElementById('bet-builder-workspace');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenFacebook={() => {
          setActiveTab('facebook');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenLive={() => {
          setActiveTab('live');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onRandomPick={handleRandomBestPick}
        isRandomPicking={isRandomPicking}
        dayOffset={selectedDayOffset}
        activeSyncedRound={activeSyncedRound}
        isSwitchingDay={isSwitchingDay}
        onSwitchDay={handleSwitchDay}
        onDownloadSlip={handleDownloadRoundSlip}
        onClearOcr={handleClearOcrData}
        constructorFilter={constructorFilter}
      />

      {/* Tab Content Areas */}
      <main className="flex-1 pb-16">
        {activeTab === 'accumulator' && (
          <>
            <BetBuilderWorkspace
              accumulator={accumulator}
              correctScoreTip={correctScoreTip}
              qualifiedPool={qualifiedPool}
              pastAudits={pastAudits}
              onSelectMatchDetail={(m) => setSelectedMatch(m)}
              onSelectMatch={handleSelectMatch}
              onRandomBestPick={handleRandomBestPick}
              isRandomPicking={isRandomPicking}
              onAnalyzeAI={handleAnalyzeAI}
              isAnalyzing={isAnalyzing}
              onSyncRealSchedule={handleSyncRealSchedule}
              isSyncingReal={isSyncingReal}
              onAddCustomMatch={handleAddCustomMatch}
              onUpdateHdpOdds={handleUpdateHdpOdds}
              onCalculateBetBuilder={handleCalculateBetBuilder}
              onCalculateBetConstructor={handleCalculateBetConstructor}
              constructorFilter={constructorFilter}
              onUpdateConstructorFilter={handleUpdateConstructorFilter}
              onSendToTelegram={() => handleQuickSendTelegramFromBanner()}
              onSendNextDayToTelegram={() => handleQuickSendTelegramFromBanner(selectedDayOffset === 2 ? 2 : 1)}
              isSendingTelegram={isSendingTelegramBanner}
              dayOffset={selectedDayOffset}
              activeSyncedRound={activeSyncedRound}
              isSwitchingDay={isSwitchingDay}
              activeDateLabel={activeThaiDateInfo?.fullThaiDateString}
              onSwitchDay={handleSwitchDay}
              onDownloadSlip={handleDownloadRoundSlip}
              onNavigateToFacebook={() => {
                setActiveTab('facebook');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigateToLive={() => {
                setActiveTab('live');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigateToPerformance={() => {
                setActiveTab('performance');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            <WinLossTrackerCard
              summary={winLossTracker}
              isLoading={isLoading}
              onSettleBet={handleSettleTrackedBet}
              onRecordActiveSlip={handleRecordActiveSlip}
              onRefreshStats={handleRefreshTrackerStats}
              onAutoSettlePending={handleAutoSettlePending}
            />
          </>
        )}

        {activeTab === 'live' && (
          <LiveSportsChannel
            correctScoreTip={correctScoreTip}
          />
        )}

        {activeTab === 'facebook' && (
          <FacebookAutomationPanel
            accumulator={accumulator}
            correctScoreTip={correctScoreTip}
            config={fbConfig}
            logs={logs}
            onSaveConfig={handleSaveFbConfig}
            onPostNow={handlePostNow}
            onResetStatus={handleResetStatus}
            onAdjustKickoff={handleAdjustKickoff}
            isPosting={isPosting}
            dayOffset={selectedDayOffset}
            onSwitchDay={handleSwitchDay}
            isSwitchingDay={isSwitchingDay}
          />
        )}

        {activeTab === 'performance' && (
          <PerformanceAudit
            onAdvanceNextDay={handleAutoAdvanceNextDay}
          />
        )}
      </main>

      {/* Tactical Dossier Modal */}
      <MatchDetailModal
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-8 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="font-medium text-slate-400">
            KickAI 1xBet Bet Builder Studio &copy; {new Date().getFullYear()} · Same-Game Correlation &amp; 100-Institute Consensus (&gt;98%)
          </p>
          <p className="max-w-xl mx-auto text-[11px] text-slate-600">
            ระบบทำงานด้วยข้อมูลตารางแข่งขันจริง 100% (Real Fixtures Only) จัดทำขึ้นเพื่อการศึกษาทางสถิติวิทยาศาสตร์การกีฬาเท่านั้น
          </p>
        </div>
      </footer>
    </div>
  );
}
