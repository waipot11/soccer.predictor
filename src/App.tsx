/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { AccumulatorSlip } from './components/AccumulatorSlip';
import { MatchDetailModal } from './components/MatchDetailModal';
import { FacebookAutomationPanel } from './components/FacebookAutomationPanel';
import { PerformanceAudit } from './components/PerformanceAudit';
import { LiveSportsChannel } from './components/LiveSportsChannel';
import { AccumulatorTicket, FacebookConfig, MatchFixture, PostLog, CorrectScoreTip, PastMatchAudit, MonthlyMarketComparisonData, RandomPickOneXBetCriteria, OneXBetFilterReport, TelegramDiagnostics } from './types';
import { CheckCircle2, AlertCircle, RefreshCw, BellRing, Send, Settings, AlertTriangle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'accumulator' | 'live' | 'facebook' | 'performance'>('accumulator');
  const [accumulator, setAccumulator] = useState<AccumulatorTicket | null>(null);
  const [correctScoreTip, setCorrectScoreTip] = useState<CorrectScoreTip | null>(null);
  const [qualifiedPool, setQualifiedPool] = useState<MatchFixture[]>([]);
  const [reserves, setReserves] = useState<MatchFixture[]>([]);
  const [pastAudits, setPastAudits] = useState<PastMatchAudit[]>([]);
  const [marketComparison, setMarketComparison] = useState<MonthlyMarketComparisonData | null>(null);
  const [fbConfig, setFbConfig] = useState<FacebookConfig | null>(null);
  const [logs, setLogs] = useState<PostLog[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<MatchFixture | null>(null);
  const [telegramDiagnostics, setTelegramDiagnostics] = useState<TelegramDiagnostics | null>(null);
  const [browserNotifyEnabled, setBrowserNotifyEnabled] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('kickai_browser_notify_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const [isSendingTelegramBanner, setIsSendingTelegramBanner] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSyncingReal, setIsSyncingReal] = useState<boolean>(false);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [isRandomPicking, setIsRandomPicking] = useState<boolean>(false);
  const [oneXBetRandomCriteria, setOneXBetRandomCriteria] = useState<RandomPickOneXBetCriteria>({
    requireQuarterLine: true,
    maxAbsHdpLine: 2.0,
    minHdpOdds: 1.65,
    maxHdpOdds: 2.15,
    minEdgePercent: 8.0,
    requireConsensus98: true,
  });
  const [oneXBetFilterReport, setOneXBetFilterReport] = useState<OneXBetFilterReport | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4500);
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
        new Notification('KickAI เปิดแจ้งเตือนบนเบราว์เซอร์แล้ว ✅', {
          body: 'เมื่อมีโพยเด็ดรอบวันหรือบอท Telegram ส่งแจ้งเตือน คุณจะเห็นป๊อปอัปบนอุปกรณ์นี้ทันทีเมื่อเปิดแอป',
        });
        showToast('เปิดแจ้งเตือนบนเบราว์เซอร์สำเร็จ!');
      } else {
        showToast('คุณยังไม่อนุญาต Notification ในเบราว์เซอร์ (กรุณากด Allow ในแถบ URL)', 'error');
      }
    } catch {
      showToast('ไม่สามารถขอสิทธิ์แจ้งเตือนบนเบราว์เซอร์นี้ได้', 'error');
    }
  };

  const handleQuickSendTelegramFromBanner = async () => {
    try {
      setIsSendingTelegramBanner(true);
      const res = await fetch('/api/telegram/send-now', { method: 'POST' });
      const data = await res.json();
      if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
      showToast(data.message || (data.success ? 'ส่งโพยเข้า Telegram สำเร็จ!' : 'ส่งไม่สำเร็จ'), data.success ? 'success' : 'error');
    } catch {
      showToast('เกิดข้อผิดพลาดในการเชื่อมต่อ Telegram API', 'error');
    } finally {
      setIsSendingTelegramBanner(false);
    }
  };

  // Initial fetch from backend (bounded with timeout & clear error state)
  const loadInitialData = async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      setIsLoading(true);
      setLoadError(null);
      const [todayRes, fbRes] = await Promise.all([
        fetch('/api/football/today', { signal: controller.signal }),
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

      if (todayData.tip) {
        setCorrectScoreTip(todayData.tip);
      }
      if (todayData.pool) {
        setQualifiedPool(todayData.pool);
      }
      if (todayData.accumulator) {
        setAccumulator(todayData.accumulator);
        setReserves(todayData.reserves || []);
      }
      if (todayData.audits) {
        setPastAudits(todayData.audits);
      }
      if (todayData.marketComparison) {
        setMarketComparison(todayData.marketComparison);
      }
      if (todayData.telegramStatus?.diagnostics) {
        setTelegramDiagnostics(todayData.telegramStatus.diagnostics);
      }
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
    loadInitialData();
  }, []);

  // Poll for background scheduler updates every 15 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/football/today');
        const data = await res.json();
        if (data.tip) {
          setCorrectScoreTip((prev) => {
            if (prev && !prev.isAutoPosted && data.tip.isAutoPosted) {
              showToast('🔥 บอทโพสต์ทีเด็ดฟันธง 1xBet HDP (>98%) อัตโนมัติแล้ว!');
            }
            return data.tip;
          });
        }
        if (data.telegramStatus?.diagnostics) {
          const nextDiag: TelegramDiagnostics = data.telegramStatus.diagnostics;
          setTelegramDiagnostics((prevDiag) => {
            if (prevDiag && !prevDiag.isSentTodayReal && nextDiag.isSentTodayReal && data.tip?.selectedMatch) {
              const m = data.tip.selectedMatch;
              triggerBrowserNotification(
                `⚽ KickAI แจ้งเตือนโพยประจำวัน (${nextDiag.scheduledTimeThai})`,
                `${m.homeTeam} vs ${m.awayTeam} | ${data.tip.marketRecommendations?.handicapPick || m.recommendedPick}`
              );
              showToast(`✈️ ส่งแจ้งเตือน Telegram จริงสำเร็จแล้ว (${m.homeTeam} vs ${m.awayTeam})`);
            }
            return nextDiag;
          });
        }
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        if (data.audits) setPastAudits(data.audits);
        if (data.marketComparison) setMarketComparison(data.marketComparison);
      } catch {
        // silent background poll
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [browserNotifyEnabled]);

  // Randomly pick the best match with factor convergence >98% AND 1xBet market criteria
  const handleRandomBestPick = async (overrideCriteria?: RandomPickOneXBetCriteria) => {
    const criteriaToUse = overrideCriteria || oneXBetRandomCriteria;
    try {
      setIsRandomPicking(true);
      const res = await fetch('/api/football/random-best-pick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excludeId: correctScoreTip?.selectedMatch?.id,
          oneXBetCriteria: criteriaToUse,
        }),
      });
      const data = await res.json();
      if (data.success && data.tip) {
        setCorrectScoreTip(data.tip);
        if (data.oneXBetFilterReport) {
          setOneXBetFilterReport(data.oneXBetFilterReport);
        }
        if (accumulator) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(`🎲 ${data.message || 'สุ่มเลือกคู่ 1xBet HDP (>98%) สำเร็จ!'}`);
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
      setIsLoading(true);
      const res = await fetch('/api/football/select-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId }),
      });
      const data = await res.json();
      if (data.success && data.tip) {
        setCorrectScoreTip(data.tip);
        if (accumulator) {
          setAccumulator({ ...accumulator, correctScoreTip: data.tip });
        }
        showToast(data.message || 'เลือกคู่เอกฟันธงสกอร์ตรงเรียบร้อย!');
      }
    } catch (err) {
      console.error('Select match error:', err);
      showToast('เกิดข้อผิดพลาดในการเลือกคู่แข่งขัน', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Sync real-world match schedules with Gemini Grounding
  const handleSyncRealSchedule = async () => {
    try {
      setIsSyncingReal(true);
      const res = await fetch('/api/football/sync-real-schedule', {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('ดึงตารางแข่งขันจริงและคำนวณ 5 ปัจจัยสกอร์ตรงสำเร็จ!');
      }
    } catch (err) {
      console.error('Error syncing real schedule:', err);
      showToast('เกิดข้อผิดพลาดในการดึงข้อมูลตารางแข่งจริง', 'error');
    } finally {
      setIsSyncingReal(false);
    }
  };

  // Force sync today's Saturday Nov 7 fixtures with auto-rollover
  const [isSyncingToday, setIsSyncingToday] = useState<boolean>(false);
  const handleSyncTodaySchedule = async () => {
    try {
      setIsSyncingToday(true);
      const res = await fetch('/api/football/sync-today-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        if (data.audits) setPastAudits(data.audits);
        showToast(data.message || '⏰ ออกโพยชุดใหม่รอบ 06:00 น. อัตโนมัติสำเร็จ! บันทึกประวัติคู่ที่แข่งจบเรียบร้อย 100%');
      }
    } catch (err) {
      console.error('Error syncing today schedule:', err);
      showToast('เกิดข้อผิดพลาดในการอัปเดตตารางแข่งวันนี้', 'error');
    } finally {
      setIsSyncingToday(false);
    }
  };

  // Add custom real-world match fixture
  const handleAddCustomMatch = async (customMatch: { homeTeam: string; awayTeam: string; league?: string; decimalOdds?: number; x2Odds1xBet?: number }) => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/football/add-custom-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customMatch),
      });
      const data = await res.json();
      if (data.success && data.accumulator) {
        setAccumulator(data.accumulator);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.tip || data.accumulator.correctScoreTip) {
          setCorrectScoreTip(data.tip || data.accumulator.correctScoreTip);
        }
        showToast(`เพิ่มคู่แข่งขันจริง ${customMatch.homeTeam} vs ${customMatch.awayTeam} สำเร็จ!`);
      } else {
        showToast(data.error || 'ไม่สามารถเพิ่มคู่แข่งขันได้', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('เกิดข้อผิดพลาดในการเพิ่มคู่แข่งขัน', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Update live 1xBet X2 odds for the active match
  const handleUpdateX2Odds = async (matchId: string, x2Odds1xBet: number) => {
    try {
      const res = await fetch('/api/football/update-x2-odds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, x2Odds1xBet }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast(data.message || `อัปเดตค่าน้ำ 1xBet X2 จริง @${x2Odds1xBet} สำเร็จ!`);
      } else {
        showToast(data.error || 'ไม่สามารถอัปเดตค่าน้ำ X2 ได้', 'error');
      }
    } catch (err) {
      console.error('Error updating 1xBet X2 odds:', err);
      showToast('เกิดข้อผิดพลาดในการอัปเดตค่าน้ำ 1xBet', 'error');
    }
  };

  // Update live 1xBet Asian Handicap line & odds for the active match
  const handleUpdateHdpOdds = async (matchId: string, hdpLine1xBet: string, hdpOdds1xBet: number) => {
    try {
      const res = await fetch('/api/football/update-hdp-odds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, hdpLine1xBet, hdpOdds1xBet }),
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

  // Trigger Gemini AI statistical analysis
  const handleAnalyzeAI = async () => {
    try {
      setIsAnalyzing(true);
      const res = await fetch('/api/football/ai-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('การวิเคราะห์ปัจจัยสกอร์ตรง (>98%) ด้วย Gemini AI + Google Search Grounding สำเร็จสมบูรณ์!');
      } else {
        showToast('การวิเคราะห์ใช้ผลลัพธ์ที่บันทึกไว้ล่าสุด', 'success');
      }
    } catch (err) {
      console.error('AI Analysis failed:', err);
      showToast('เกิดข้อผิดพลาดในการเรียก Gemini AI', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Swap leg
  const handleSwapLeg = async (currentId: string, reserveId: string) => {
    try {
      const res = await fetch('/api/football/swap-leg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentMatchId: currentId, reserveMatchId: reserveId }),
      });

      const data = await res.json();
      if (data.success) {
        setAccumulator(data.accumulator);
        setReserves(data.reserves);
        showToast('สลับคู่แข่งขันจริงเรียบร้อย');
      }
    } catch (err) {
      console.error('Swap failed:', err);
      showToast('ไม่สามารถสลับคู่แข่งขันได้', 'error');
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
        showToast(`ปรับเวลาเตะคู่แรกเป็นอีก ${hours} ชม. เพื่อทดสอบระบบบอท 6 ชม. แล้ว`);
      }
    } catch (err) {
      showToast('เกิดข้อผิดพลาดในการปรับเวลา', 'error');
    }
  };

  // Optimize to Ultra-Safe 100% Win criteria
  const [isOptimizingUltraSafe, setIsOptimizingUltraSafe] = useState<boolean>(false);
  const handleOptimizeUltraSafe = async () => {
    try {
      setIsOptimizingUltraSafe(true);
      const res = await fetch('/api/football/optimize-ultra-safe', {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success && data.accumulator) {
        setAccumulator(data.accumulator);
        if (data.reserves) setReserves(data.reserves);
        showToast('🛡️ เปิดโหมด Ultra-Safe 100% Win สำเร็จ คัดกรองคู่แข่งขันที่เสี่ยงน้อยที่สุดในตารางจริง!');
      }
    } catch (err) {
      console.error('Error optimizing ultra-safe:', err);
      showToast('เกิดข้อผิดพลาดในการปรับจูน Ultra-Safe', 'error');
    } finally {
      setIsOptimizingUltraSafe(false);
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
        if (data.log) {
          setLogs((prev) => [data.log, ...prev]);
        }
        showToast('เผยแพร่ทีเด็ดฟันธงสกอร์ตรง 100% ลง Facebook Page สำเร็จเรียบร้อย!');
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
      const res = await fetch('/api/football/reset-status', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('รีเซ็ตสถานะการโพสต์เป็นรอดำเนินการเรียบร้อย');
      }
    } catch (err) {
      showToast('เกิดข้อผิดพลาดในการรีเซ็ตสถานะ', 'error');
    }
  };

  // Auto-advance next day and schedule Facebook post 6 hours before kickoff
  const handleAutoAdvanceNextDay = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/football/auto-advance-next-day', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (data.tip) setCorrectScoreTip(data.tip);
        if (data.pool) setQualifiedPool(data.pool);
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('ระบบทำนายผลวันถัดไปอัตโนมัติสำเร็จ! ตั้งเวลาโพสต์ Facebook ล่วงหน้า 6 ชม. เรียบร้อย');
      }
    } catch (err) {
      console.error(err);
      showToast('เกิดข้อผิดพลาดในการประมวลผลวันถัดไป', 'error');
    } finally {
      setIsLoading(false);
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
        if (data.accumulator) setAccumulator(data.accumulator);
        showToast('บันทึกการตั้งค่าบอท Facebook สำเร็จ');
      }
    } catch (err) {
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
              onClick={loadInitialData}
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
              กำลังโหลดข้อมูลตารางแข่งจริงและการคำนวณสกอร์ตรง AI...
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
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold border backdrop-blur-md ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950/90 text-rose-300 border-rose-500/40'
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
        onRandomPick={() => handleRandomBestPick()}
        isAnalyzing={isAnalyzing}
        isRandomPicking={isRandomPicking}
      />

      {/* Real-Time Telegram Delivery & Sleep Diagnostic Banner */}
      {telegramDiagnostics && (!telegramDiagnostics.isSentTodayReal && telegramDiagnostics.isPastScheduledTimeThai) && (
        <div className="bg-rose-950/90 border-b border-rose-500/50 px-4 py-3 text-xs">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-rose-100">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-rose-200">
                  ⚠️ รอบแจ้งเตือน {telegramDiagnostics.scheduledTimeThai} วันนี้ยังไม่ถูกส่งเข้า Telegram จริง (เวลาไทยตอนนี้ {telegramDiagnostics.currentTimeThai})
                </div>
                <div className="text-rose-200/90 mt-0.5">
                  สาเหตุ: {telegramDiagnostics.reasonThai}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={handleQuickSendTelegramFromBanner}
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
                <span>{browserNotifyEnabled ? 'เปิดแจ้งเตือนเว็บแล้ว' : 'เปิดแจ้งเตือนเบราว์เซอร์นี้'}</span>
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
                  ? ' · บน Vercel Serverless แนะนำใส่ TELEGRAM_BOT_TOKEN ใน Vercel ENV + (เลือกเพิ่ม Upstash Redis ฟรีใน Marketplace เพื่อเก็บสถานะข้ามรอบ)'
                  : ' · ตั้งค่า Vercel Environment Variables + Vercel Cron (06:00 / 06:30 น.) ให้ส่งตรงเวลาอัตโนมัติ'}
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
          const el = document.getElementById('accumulator-slip');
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
        onRandomPick={() => handleRandomBestPick()}
        isRandomPicking={isRandomPicking}
      />

      {/* Tab Content Areas */}
      <main className="flex-1 pb-16">
        {activeTab === 'accumulator' && (
          <AccumulatorSlip
            accumulator={accumulator}
            correctScoreTip={correctScoreTip}
            qualifiedPool={qualifiedPool}
            reserves={reserves}
            pastAudits={pastAudits}
            marketComparison={marketComparison}
            onSelectMatchDetail={(m) => setSelectedMatch(m)}
            onSelectMatch={handleSelectMatch}
            onRandomBestPick={(c) => handleRandomBestPick(c)}
            isRandomPicking={isRandomPicking}
            oneXBetRandomCriteria={oneXBetRandomCriteria}
            onUpdateOneXBetRandomCriteria={setOneXBetRandomCriteria}
            oneXBetFilterReport={oneXBetFilterReport}
            onSwapLeg={handleSwapLeg}
            onAnalyzeAI={handleAnalyzeAI}
            isAnalyzing={isAnalyzing}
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
            onAdjustKickoff={handleAdjustKickoff}
            onSyncRealSchedule={handleSyncRealSchedule}
            isSyncingReal={isSyncingReal}
            onSyncTodaySchedule={handleSyncTodaySchedule}
            isSyncingToday={isSyncingToday}
            onOptimizeUltraSafe={handleOptimizeUltraSafe}
            isOptimizingUltraSafe={isOptimizingUltraSafe}
            onAddCustomMatch={handleAddCustomMatch}
            onUpdateX2Odds={handleUpdateX2Odds}
            onUpdateHdpOdds={handleUpdateHdpOdds}
          />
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
            KickAI Correct Score Tip 100% &copy; {new Date().getFullYear()} · Multi-Factor Mathematical Convergence (&gt;98%)
          </p>
          <p className="max-w-xl mx-auto text-[11px] text-slate-600">
            ระบบทำงานด้วยข้อมูลตารางแข่งขันจริง 100% (Real Fixtures Only) จัดทำขึ้นเพื่อการศึกษาทางสถิติวิทยาศาสตร์การกีฬาเท่านั้น ไม่มีเจตนาสนับสนุนการกระทำที่ผิดกฎหมายใดๆ ทั้งสิ้น
          </p>
        </div>
      </footer>
    </div>
  );
}
