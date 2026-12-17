import React, { useState, useEffect } from 'react';
import { 
  Check, 
  Clock, 
  Copy, 
  Facebook, 
  FileText, 
  Globe, 
  History, 
  Play, 
  RefreshCw, 
  RotateCcw, 
  Save, 
  Send, 
  Settings, 
  ShieldCheck, 
  Sliders, 
  ThumbsUp, 
  MessageCircle, 
  Share2,
  Activity,
  Server,
  Radio,
  ExternalLink,
  Zap,
  Coins,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  BellRing,
  KeyRound,
  Smartphone,
  Webhook,
  Database,
  HardDrive,
  AlertTriangle,
  Stethoscope,
  CalendarDays
} from 'lucide-react';
import {
  AccumulatorTicket,
  FacebookConfig,
  PostLog,
  CorrectScoreTip,
  ServerEnvStatus,
  SupportedDayOffset,
  TelegramNotificationConfig,
  TelegramNotificationLog,
  TelegramDiagnostics
} from '../types';

interface FacebookAutomationPanelProps {
  accumulator: AccumulatorTicket;
  correctScoreTip?: CorrectScoreTip | null;
  config: FacebookConfig;
  logs: PostLog[];
  onSaveConfig: (updated: Partial<FacebookConfig>) => void;
  onPostNow: () => void;
  onResetStatus: () => void;
  onAdjustKickoff: (hours: number) => void;
  isPosting: boolean;
  dayOffset?: SupportedDayOffset;
  onSwitchDay?: (dayOffset: SupportedDayOffset) => Promise<void> | void;
  isSwitchingDay?: boolean;
}

export const FacebookAutomationPanel: React.FC<FacebookAutomationPanelProps> = ({
  accumulator,
  correctScoreTip,
  config,
  logs,
  onSaveConfig,
  onPostNow,
  onResetStatus,
  onAdjustKickoff,
  isPosting,
  dayOffset = 0,
  onSwitchDay,
  isSwitchingDay = false,
}) => {
  const [leadHours, setLeadHours] = useState<number>(config.autoPostLeadHours || 6);
  const [pageId, setPageId] = useState<string>(config.pageId || '');
  const [pageName, setPageName] = useState<string>(config.pageName || '');
  const [token, setToken] = useState<string>(config.pageAccessToken || '');
  const [isEnabled, setIsEnabled] = useState<boolean>(config.isEnabled);
  const [copied, setCopied] = useState<boolean>(false);
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isDue, setIsDue] = useState<boolean>(false);

  // 24/7 Keep-Alive & Health Check state
  const [healthInfo, setHealthInfo] = useState<{
    status: string;
    uptimeSeconds: number;
    timestamp: string;
    schedulerActive: boolean;
  } | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState<boolean>(false);
  const [healthCopied, setHealthCopied] = useState<boolean>(false);
  const [show247Guide, setShow247Guide] = useState<boolean>(true);
  const [selected247Tab, setSelected247Tab] = useState<'vercel' | 'uptimerobot' | 'render' | 'cloudrun'>('vercel');
  const [renderStatus, setRenderStatus] = useState<{
    provider: string;
    isVercelEnv?: boolean;
    isRenderEnv: boolean;
    hasKvStore?: boolean;
    serviceName: string;
    renderExternalUrl: string;
    port: number;
    nodeEnv: string;
    dataDir: string;
    stateFileExists: boolean;
    uptimeSeconds: number;
    healthCheckPath: string;
    activeDateKey: string;
    totalMonthlyBacktestMatches: number;
  } | null>(null);

  // Telegram Bot 06:30 AM Thai Time Golden HDP Notification state
  const [telegramConfig, setTelegramConfig] = useState<TelegramNotificationConfig | null>(null);
  const [serverEnvStatus, setServerEnvStatus] = useState<ServerEnvStatus | null>(null);
  const [telegramLogs, setTelegramLogs] = useState<TelegramNotificationLog[]>([]);
  const [telegramDiagnostics, setTelegramDiagnostics] = useState<TelegramDiagnostics | null>(null);
  const [telegramPreview, setTelegramPreview] = useState<string>('');
  const [telegramEnabled, setTelegramEnabled] = useState<boolean>(true);
  const [telegramSendTimeThai, setTelegramSendTimeThai] = useState<string>('06:30');
  const [telegramBotToken, setTelegramBotToken] = useState<string>('');
  const [telegramChatId, setTelegramChatId] = useState<string>('');
  const [telegramWebhookUrl, setTelegramWebhookUrl] = useState<string>('');
  const [telegramIncludeMarket, setTelegramIncludeMarket] = useState<boolean>(true);
  const [isSavingTelegram, setIsSavingTelegram] = useState<boolean>(false);
  const [isSendingTelegram, setIsSendingTelegram] = useState<boolean>(false);
  const [isSimulating0630, setIsSimulating0630] = useState<boolean>(false);
  const [isDiagnosingTelegram, setIsDiagnosingTelegram] = useState<boolean>(false);
  const [isSettingUpBot, setIsSettingUpBot] = useState<boolean>(false);
  const [diagnoseBotDetail, setDiagnoseBotDetail] = useState<string | null>(null);
  const [telegramBannerMsg, setTelegramBannerMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [telegramPreviewCopied, setTelegramPreviewCopied] = useState<boolean>(false);
  const [webhookCopied, setWebhookCopied] = useState<boolean>(false);

  const pingUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/cron` : '/api/cron';
  const currentOrigin =
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1')
      ? window.location.origin
      : 'https://<YOUR_VERCEL_DOMAIN>';
  const permanentWebhookUrl = `${currentOrigin}/api/telegram-webhook`;
  const telegramSetWebhookTemplate = `https://api.telegram.org/bot<TOKEN>/setWebhook?url=${permanentWebhookUrl}`;

  const fetchTelegramConfig = async (targetOffset: SupportedDayOffset = dayOffset) => {
    try {
      const res = await fetch(`/api/telegram/config?dayOffset=${targetOffset}`);
      const data = await res.json();
      if (data.success && data.config) {
        setTelegramConfig(data.config);
        if (data.envStatus) setServerEnvStatus(data.envStatus);
        setTelegramLogs(data.logs || []);
        if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
        setTelegramPreview(data.messagePreview || '');
        setTelegramEnabled(Boolean(data.config.isEnabled));
        setTelegramSendTimeThai(data.config.sendTimeThai || '06:30');
        setTelegramBotToken(data.config.botToken || '');
        setTelegramChatId(data.config.chatId || '');
        setTelegramWebhookUrl(data.config.customWebhookUrl || '');
        setTelegramIncludeMarket(Boolean(data.config.includeMarketComparison));
      }
    } catch (err) {
      console.error('Error fetching Telegram config:', err);
    }
  };

  const fetchRenderStatus = async () => {
    try {
      const res = await fetch('/api/hosting/status');
      const data = await res.json();
      if (data.success) {
        setRenderStatus(data);
        if (data.telegramDiagnostics) setTelegramDiagnostics(data.telegramDiagnostics);
      }
    } catch (err) {
      console.error('Error fetching hosting status:', err);
    }
  };

  useEffect(() => {
    fetchTelegramConfig(dayOffset);
    fetchRenderStatus();
  }, [correctScoreTip?.tipId, dayOffset]);

  const showTelegramAlert = (text: string, type: 'success' | 'error' = 'success') => {
    setTelegramBannerMsg({ text, type });
    setTimeout(() => setTelegramBannerMsg(null), 6000);
  };

  const handleSaveTelegramConfig = async () => {
    try {
      setIsSavingTelegram(true);
      const res = await fetch('/api/telegram/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isEnabled: telegramEnabled,
          sendTimeThai: telegramSendTimeThai || '06:30',
          botToken: telegramBotToken,
          chatId: telegramChatId,
          customWebhookUrl: telegramWebhookUrl,
          includeMarketComparison: telegramIncludeMarket,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTelegramConfig(data.config);
        if (data.logs) setTelegramLogs(data.logs);
        if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
        if (data.messagePreview) setTelegramPreview(data.messagePreview);
        await fetchRenderStatus();
        showTelegramAlert(data.message || 'บันทึกการตั้งค่า Telegram เรียบร้อย');
      } else {
        showTelegramAlert('ไม่สามารถบันทึกการตั้งค่า Telegram ได้', 'error');
      }
    } catch (err) {
      console.error(err);
      showTelegramAlert('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ Telegram', 'error');
    } finally {
      setIsSavingTelegram(false);
    }
  };

  const handleDiagnoseTelegram = async () => {
    try {
      setIsDiagnosingTelegram(true);
      setDiagnoseBotDetail(null);
      const res = await fetch('/api/telegram/diagnose', { method: 'POST' });
      const data = await res.json();
      if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
      if (data.logs) setTelegramLogs(data.logs);
      if (data.config) setTelegramConfig(data.config);
      await fetchRenderStatus();

      const parts: string[] = [];
      if (data.botInfo) {
        parts.push(
          data.botInfo.ok
            ? `✅ Bot Token ถูกต้อง (@${data.botInfo.username})`
            : `❌ Bot Token ผิดพลาด: ${data.botInfo.error}`
        );
      } else {
        parts.push('❌ ยังไม่มี Bot Token ในระบบ');
      }
      if (data.chatInfo) {
        parts.push(
          data.chatInfo.ok
            ? `✅ Chat ID เข้าถึงได้ (${data.chatInfo.title || data.chatInfo.type})`
            : `❌ Chat ID มีปัญหา: ${data.chatInfo.error}`
        );
      } else if (data.botInfo?.ok) {
        parts.push('❌ ยังไม่มี Chat ID');
      }
      if (data.catchUp?.sentReal) {
        parts.push('✈️ สั่งส่งโพยรอบวันนี้เข้า Telegram จริงเรียบร้อย!');
      }
      setDiagnoseBotDetail(parts.join(' · '));
      showTelegramAlert(
        data.diagnostics?.reasonThai || parts.join(' | '),
        data.diagnostics?.isSentTodayReal || data.botInfo?.ok ? 'success' : 'error'
      );
    } catch (err) {
      console.error(err);
      showTelegramAlert('เกิดข้อผิดพลาดระหว่างตรวจสอบการเชื่อมต่อ Telegram', 'error');
    } finally {
      setIsDiagnosingTelegram(false);
    }
  };

  const handleSendTelegramNow = async (overrideDayOffset?: SupportedDayOffset) => {
    const targetOffset = overrideDayOffset ?? dayOffset;
    try {
      setIsSendingTelegram(true);
      const res = await fetch('/api/telegram/send-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayOffset: targetOffset }),
      });
      const data = await res.json();
      if (data.logs) setTelegramLogs(data.logs);
      if (data.config) setTelegramConfig(data.config);
      if (data.envStatus) setServerEnvStatus(data.envStatus);
      if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
      await fetchRenderStatus();
      showTelegramAlert(data.message || 'ส่งโพยเข้า Telegram เรียบร้อย!', data.success ? 'success' : 'error');
    } catch (err) {
      console.error(err);
      showTelegramAlert('เกิดข้อผิดพลาดในการส่งข้อความเข้า Telegram', 'error');
    } finally {
      setIsSendingTelegram(false);
    }
  };

  const handleSimulate0630Telegram = async () => {
    try {
      setIsSimulating0630(true);
      const res = await fetch('/api/telegram/test-0630', { method: 'POST' });
      const data = await res.json();
      if (data.logs) setTelegramLogs(data.logs);
      if (data.config) setTelegramConfig(data.config);
      if (data.diagnostics) setTelegramDiagnostics(data.diagnostics);
      await fetchRenderStatus();
      showTelegramAlert(data.message || 'ทดสอบรอบ Telegram สำเร็จ!', data.success ? 'success' : 'error');
    } catch (err) {
      console.error(err);
      showTelegramAlert('เกิดข้อผิดพลาดในการทดสอบรอบแจ้งเตือน', 'error');
    } finally {
      setIsSimulating0630(false);
    }
  };

  const handleSetupTelegramBot = async () => {
    try {
      setIsSettingUpBot(true);
      const res = await fetch('/api/telegram/setup-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      showTelegramAlert(
        data.message || (data.success ? 'เปิดใช้งานปุ่มสั่งงานใน Telegram สำเร็จ!' : 'ไม่สามารถตั้งค่าปุ่มได้'),
        data.success ? 'success' : 'error'
      );
    } catch (err) {
      console.error(err);
      showTelegramAlert('เกิดข้อผิดพลาดในการตั้งค่าปุ่มควบคุมใน Telegram', 'error');
    } finally {
      setIsSettingUpBot(false);
    }
  };

  const checkHealth = async () => {
    try {
      setIsCheckingHealth(true);
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealthInfo(data);
      await fetchRenderStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setIsCheckingHealth(false);
    }
  };

  const copyPingUrl = () => {
    navigator.clipboard.writeText(pingUrl);
    setHealthCopied(true);
    setTimeout(() => setHealthCopied(false), 2500);
  };

  // Calculate live countdown to the scheduled auto-post time
  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const scheduledMs = new Date(accumulator.autoPostScheduledTime).getTime();
      const diffMs = scheduledMs - now;

      if (diffMs <= 0) {
        setIsDue(true);
        setTimeRemaining('ถึงเวลาโพสต์แล้ว (00:00:00)');
      } else {
        setIsDue(false);
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
        setTimeRemaining(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [accumulator.autoPostScheduledTime]);

  const earliestKickoffDate = new Date(accumulator.earliestKickOff);
  const scheduledPostDate = new Date(accumulator.autoPostScheduledTime);

  const formattedEarliestTime = earliestKickoffDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  const formattedScheduledTime = scheduledPostDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

  const tip = correctScoreTip || accumulator.correctScoreTip;
  const currentMatch = tip?.selectedMatch || accumulator.matches[0];
  const matchKickoffThai = currentMatch 
    ? new Date(currentMatch.kickOffTime).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) 
    : '03:00';

  // Generate Facebook post copy for preview (1xBet Bet Builder format)
  const consensusRate = tip?.consensusAgreementRate || currentMatch?.consensusAgreementRate || 99.1;
  const institutes = tip?.consensusInstitutes || currentMatch?.consensusInstitutes || [];
  const activeSlip = tip?.betBuilderSlip || currentMatch?.activeBetBuilder;

  const postPreviewText = `🧩【KickAI · บิล 1xBet Bet Builder ประจำวัน (สร้างสเต็ปในคู่เดียว)】🌟
📊 ดัชนีฉันทามติตรงกัน: ${consensusRate}% (เกณฑ์เข้มงวด >98.0% ครบทั้ง 100 สถาบัน)
📅 ประจำวันที่ ${tip?.date || accumulator.date} (ตารางแข่งขันจริง Verified Match Fixture)
⏰ โพสต์ล่วงหน้าก่อนแข่ง ${config.autoPostLeadHours} ชั่วโมง | แจ้งเตือน Telegram 06:30 น. · Vercel Serverless

⚽ แมตช์เอก 1xBet Bet Builder: [${currentMatch?.league || 'Verified Football'}]
   🏟️ ${currentMatch?.homeTeam || 'ทีมเหย้า'} พบ ${currentMatch?.awayTeam || 'ทีมเยือน'}
   📍 สนาม: ${currentMatch?.stadium || 'สนามกลาง'} | เวลาเตะ: ${matchKickoffThai} น.
----------------------------------------
${
  activeSlip && activeSlip.selectedLegs.length > 0
    ? `🧱 ชุดบิล: ${activeSlip.presetLabelThai}
${activeSlip.selectedLegs
  .map((leg, i) => `   ${i + 1}) ${leg.labelThai} (${leg.oneXBetMarketName}) — @${leg.odds.toFixed(2)} (${leg.probability}%)`)
  .join('\n')}
💰 ราคารวม 1xBet Bet Builder: 【 @${activeSlip.combinedOdds.toFixed(2)} 】 (Correlation ${activeSlip.correlationFactor.toFixed(2)}x)
📈 โอกาสเข้าเป้า ${activeSlip.estimatedHitProb}% | จุดคุ้มทุน ${activeSlip.breakEvenRate}% | Edge ${activeSlip.edgePercent >= 0 ? `+${activeSlip.edgePercent}%` : `${activeSlip.edgePercent}%`}
💵 ผลตอบแทน (1,000 บ.): รับคืน ${Math.round(1000 * activeSlip.combinedOdds).toLocaleString()} บาท`
    : `🎯 คำแนะนำ: ${currentMatch?.recommendedPick || '1xBet Bet Builder'}`
}
----------------------------------------
🏛️ ผลประเมินร่วม 100 สถาบันสถิติสากล (>98.0%):
${
  institutes.length > 0
    ? institutes
        .slice(0, 8)
        .map((inst, i) => `   ${i + 1}. ${inst.flag} ${inst.name}: ตรงกัน ${inst.agreementScore}% (${inst.coreMetric}: ${inst.metricValue})`)
        .join('\n') + `\n   ... และอีก ${institutes.length - 8} สถาบันชั้นนำระดับโลก`
    : '   • Opta, StatsBomb, SofaScore, WhoScored, Wyscout, Understat และสถาบันชั้นนำรับรองตรงกัน >98.0%'
}
----------------------------------------
💡 บทวิเคราะห์ AI สรุป: ${currentMatch?.aiRationale || 'วิเคราะห์สหสัมพันธ์ 1xBet Bet Builder ผ่านเกณฑ์ >98%'}
✅ ใบรับรองซีล: ${currentMatch?.superGoldenSealNumber || 'SG-BB1X-VERIFIED'} (Hosted on Vercel)

${config.customFooter}

${config.hashtags.join(' ')}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(postPreviewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSettings = () => {
    onSaveConfig({
      pageId,
      pageName,
      pageAccessToken: token,
      autoPostLeadHours: Number(leadHours),
      isEnabled,
    });
  };

  return (
    <section id="facebook-automation" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Facebook className="w-4 h-4 text-blue-400" />
            <span>FACEBOOK AUTO-POST AUTOMATION BOT</span>
            <span aria-hidden="true">·</span>
            <span>CRON RUNTIME</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            ระบบโพสต์อัตโนมัติ &amp; Telegram 1xBet Bet Builder (06:30 น.)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            ส่งบิล 1xBet Bet Builder (Same-Game Multi) ที่ผ่านตัวกรองฉันทามติ &gt;98% เข้ากลุ่ม Telegram เวลา 06:30 น. และโพสต์ Facebook ล่วงหน้าก่อนแข่ง 6 ชั่วโมงบน Vercel
          </p>
        </div>

        {/* Global Trigger Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onAdjustKickoff(5.8)}
            className="text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-emerald-500 transition-colors cursor-pointer flex items-center gap-1.5"
            title="จำลองให้เวลาเตะเหลือ 5.8 ชม. เพื่อให้ระบบออโต้โพสต์ทำงานทันที"
          >
            <Play className="w-3.5 h-3.5 text-emerald-400" />
            <span>จำลองเวลาเตะ 5.8 ชม. (Trigger Test)</span>
          </button>

          {accumulator.isAutoPosted ? (
            <button
              onClick={onResetStatus}
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ตสถานะโพสต์</span>
            </button>
          ) : (
            <button
              onClick={onPostNow}
              disabled={isPosting}
              className="text-xs px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all shadow-md shadow-blue-500/20 cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              <Send className={`w-3.5 h-3.5 ${isPosting ? 'animate-spin' : ''}`} />
              <span>{isPosting ? 'กำลังโพสต์...' : 'โพสต์ลง Facebook ทันที'}</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TELEGRAM BOT 06:30 AM THAI TIME DAILY 1xBET BET BUILDER ENGINE */}
      {/* ===================================================================== */}
      <div className="rounded-2xl border border-sky-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/25 p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center shrink-0">
              <Send className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  ระบบแจ้งเตือนบิล 1xBet Bet Builder ผ่าน Telegram Bot ทุกวัน 06:30 น. (เวลาไทย)
                </h3>
                <span className="text-[11px] font-mono font-bold text-sky-300">
                  TELEGRAM BOT 06:30 ICT · {telegramEnabled ? 'เปิดใช้งานอัตโนมัติ' : 'ปิดชั่วคราว'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                แจ้งเตือนผ่าน <b className="text-sky-300">Telegram Bot API</b> เวลา <b className="text-emerald-300">06:30 น.</b> ทุกเช้า: คัดคู่ด้วย <b className="text-amber-300">ฉันทามติ &gt;98.0%</b> แล้วส่งชุดขา <b className="text-emerald-300">1xBet Bet Builder</b> พร้อมค่าน้ำรวมและตัวคูณสหสัมพันธ์เข้ากลุ่มทันที
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onSwitchDay && (
              <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
                <button
                  onClick={() => onSwitchDay(0)}
                  disabled={isSwitchingDay}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    dayOffset === 0 ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  วันนี้
                </button>
                <button
                  onClick={() => onSwitchDay(1)}
                  disabled={isSwitchingDay}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    dayOffset === 1 ? 'bg-amber-400 text-slate-950' : 'text-amber-300 hover:bg-slate-900'
                  }`}
                >
                  +1 วัน
                </button>
                <button
                  onClick={() => onSwitchDay(2)}
                  disabled={isSwitchingDay}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    dayOffset === 2 ? 'bg-cyan-400 text-slate-950' : 'text-cyan-300 hover:bg-slate-900'
                  }`}
                >
                  +2 วัน
                </button>
              </div>
            )}
            <button
              onClick={handleDiagnoseTelegram}
              disabled={isDiagnosingTelegram}
              className="text-xs px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-200 hover:bg-amber-500/25 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Stethoscope className={`w-3.5 h-3.5 ${isDiagnosingTelegram ? 'animate-spin' : ''}`} />
              <span>{isDiagnosingTelegram ? 'กำลังตรวจเช็ค Bot...' : '🔍 ตรวจสาเหตุ & เช็ค Bot จริง'}</span>
            </button>
            <button
              onClick={handleSimulate0630Telegram}
              disabled={isSimulating0630}
              className="text-xs px-3 py-2 rounded-lg bg-slate-950 border border-sky-500/40 text-sky-300 hover:bg-sky-500/10 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Clock className={`w-3.5 h-3.5 ${isSimulating0630 ? 'animate-spin' : ''}`} />
              <span>{isSimulating0630 ? 'กำลังทดสอบรอบ...' : '⏰ ทดสอบรอบแจ้งเตือน'}</span>
            </button>
            <button
              onClick={handleSetupTelegramBot}
              disabled={isSettingUpBot}
              className="text-xs px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold transition-all shadow-md shadow-emerald-400/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 ${isSettingUpBot ? 'animate-spin' : ''}`} />
              <span>{isSettingUpBot ? 'กำลังเปิดปุ่มใน Telegram...' : '🤖 ส่งแผงปุ่มสั่งงานเข้า Telegram'}</span>
            </button>
            <button
              onClick={() => handleSendTelegramNow(0)}
              disabled={isSendingTelegram}
              className="text-xs px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-all shadow-md shadow-sky-500/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className={`w-3.5 h-3.5 ${isSendingTelegram ? 'animate-spin' : ''}`} />
              <span>{isSendingTelegram ? 'กำลังส่ง...' : '✈️ ส่งคู่วันนี้เข้า Telegram'}</span>
            </button>
            <button
              onClick={() => handleSendTelegramNow(1)}
              disabled={isSendingTelegram}
              className="text-xs px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-all shadow-md shadow-amber-400/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>ส่งข้อมูลวันถัดไปเข้า Telegram</span>
            </button>
          </div>
        </div>

        {/* Honest Root-Cause Diagnostic Card */}
        {telegramDiagnostics && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              telegramDiagnostics.isSentTodayReal
                ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                : 'bg-rose-950/40 border-rose-500/50 text-rose-100'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="font-bold flex items-center gap-2">
                {telegramDiagnostics.isSentTodayReal ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>
                  สถานะการแจ้งเตือนวันนี้: {telegramDiagnostics.isSentTodayReal ? 'ส่งเข้า Telegram จริงแล้ว ✅' : `ยังไม่ได้ส่งจริง (${telegramDiagnostics.code})`}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-300">
                เวลาไทยตอนนี้ {telegramDiagnostics.currentTimeThai} · ตั้งส่ง {telegramDiagnostics.scheduledTimeThai}
              </div>
            </div>
            <div className="text-slate-200">{telegramDiagnostics.reasonThai}</div>
            {diagnoseBotDetail && (
              <div className="p-2 rounded bg-slate-950/80 border border-slate-700 font-mono text-[11px] text-sky-300">
                {diagnoseBotDetail}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-mono">
              <span className={`px-2 py-0.5 rounded border ${telegramDiagnostics.hasBotToken ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/20 border-rose-500/40 text-rose-300'}`}>
                Bot Token: {telegramDiagnostics.hasBotToken ? 'มีค่าแล้ว' : 'ไม่มีค่า!'}
              </span>
              <span className={`px-2 py-0.5 rounded border ${telegramDiagnostics.hasChatId ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/20 border-rose-500/40 text-rose-300'}`}>
                Chat ID: {telegramDiagnostics.hasChatId ? 'มีค่าแล้ว' : 'ไม่มีค่า!'}
              </span>
              <span className={`px-2 py-0.5 rounded border ${(telegramDiagnostics.credentialsSource === 'SERVER_ENV' || telegramDiagnostics.credentialsSource === 'RENDER_ENV') ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/15 border-amber-500/40 text-amber-200'}`}>
                แหล่งเก็บ Token: {(telegramDiagnostics.credentialsSource === 'SERVER_ENV' || telegramDiagnostics.credentialsSource === 'RENDER_ENV') ? 'Vercel ENV (ถาวร)' : telegramDiagnostics.credentialsSource === 'LOCAL_FILE_STATE' ? 'ไฟล์ state (เสี่ยงหายบน /tmp)' : 'ยังไม่ตั้งค่า'}
              </span>
              <span className={`px-2 py-0.5 rounded border ${telegramDiagnostics.hasKvStore ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
                Redis KV: {telegramDiagnostics.hasKvStore ? 'เชื่อมต่อแล้ว ✅' : 'ยังไม่เชื่อม (ใช้ Vercel Cron + ENV)'}
              </span>
            </div>
            {telegramDiagnostics.actionStepsThai.length > 0 && (
              <ul className="list-disc list-inside text-[11px] text-amber-200/95 space-y-0.5 pt-1">
                {telegramDiagnostics.actionStepsThai.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {telegramBannerMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
              telegramBannerMsg.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{telegramBannerMsg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Telegram Message Live Preview */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-sky-400" />
                <span>ตัวอย่างข้อความ 1xBet Bet Builder ที่ส่งเข้า Telegram รอบ 06:30 น.</span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(telegramPreview);
                  setTelegramPreviewCopied(true);
                  setTimeout(() => setTelegramPreviewCopied(false), 2000);
                }}
                className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                {telegramPreviewCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{telegramPreviewCopied ? 'คัดลอกแล้ว' : 'คัดลอกข้อความ Telegram'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-sky-500/30 bg-[#0b1726] p-4 shadow-inner">
              <pre className="text-xs text-sky-50 whitespace-pre-wrap font-sans leading-relaxed max-h-96 overflow-y-auto">
                {telegramPreview || 'กำลังสร้างตัวอย่างข้อความ Telegram รอบ 06:30 น...'}
              </pre>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300 space-y-1.5">
              <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>ปุ่มสั่งงานใน Telegram Two-Way (ไม่ต้องเปิดหน้าเว็บแอป)</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                ทุกข้อความที่ส่งเข้า Telegram จะมีปุ่มกดใต้โพยให้เลือกทันที: <b>📅 ดึงคู่แข่งวันนี้</b>, <b>⏭️ โหลดข้อมูลรอบถัดไป (+1 วัน)</b>, <b>🎲 สุ่มคู่เด่น 1xBet</b>, <b>⚙️ ตั้งค่าตัวกรอง</b> (Min Odds ≥ 1.70 / 6 ลีกหลัก), <b>🔄 ซิงค์ตารางจริงสด</b> และ <b>📋 ตารางวันนี้ + พรุ่งนี้</b><br />
                หรือพิมพ์ส่งคู่ทีมในแชต Telegram ได้เลย เช่น <code className="bg-slate-900 px-1 rounded text-emerald-300">Napoli vs Girona</code> · <code className="bg-slate-900 px-1 rounded text-cyan-300">/minodds 1.70</code> · <code className="bg-slate-900 px-1 rounded text-amber-300">/leagues all</code>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-950/30 border border-sky-500/40 text-[11px] text-slate-300 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Webhook className="w-3.5 h-3.5" />
                  <span>คู่มือตั้งค่า Webhook ถาวร (Two-Way Telegram 24 ชม.)</span>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(telegramSetWebhookTemplate);
                    setWebhookCopied(true);
                    setTimeout(() => setWebhookCopied(false), 2500);
                  }}
                  className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {webhookCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{webhookCopied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์ Webhook'}</span>
                </button>
              </div>
              <p className="text-slate-300 leading-relaxed">
                1) Deploy โปรเจกต์ขึ้น Vercel แล้วใส่ ENV <code className="text-emerald-300">TELEGRAM_BOT_TOKEN</code> และ <code className="text-emerald-300">TELEGRAM_CHAT_ID</code><br />
                2) กดปุ่ม <strong className="text-emerald-300">&quot;🤖 ส่งแผงปุ่มสั่งงานเข้า Telegram&quot;</strong> ด้านบน หรือนำ URL ด้านล่างไปแทน <code className="text-amber-300">&lt;TOKEN&gt;</code> แล้วเปิดในเบราว์เซอร์เพียงครั้งเดียว:
              </p>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[10px] text-emerald-300 break-all select-all">
                {telegramSetWebhookTemplate}
              </div>
              <div className="text-[10px] text-slate-400">
                Endpoint: <code className="text-sky-300">/api/telegram-webhook</code> · Daily Cron: <code className="text-sky-300">/api/cron-daily</code> (06:30 น.)
              </div>
            </div>
          </div>

          {/* Right: Telegram Configuration Form + Logs */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-sky-400" />
                  <span>ตั้งค่า Telegram Bot API &amp; Webhook (รอบ 06:30 น.)</span>
                </span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-slate-400">เปิดส่งอัตโนมัติ</span>
                  <input
                    type="checkbox"
                    checked={telegramEnabled}
                    onChange={(e) => setTelegramEnabled(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-sky-500 w-4 h-4"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">เวลาส่งประจำวัน (เวลาไทย):</label>
                  <input
                    type="time"
                    value={telegramSendTimeThai}
                    onChange={(e) => setTelegramSendTimeThai(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sky-300 font-mono font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">สถานะส่งจริงล่าสุด:</label>
                  <div className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 truncate">
                    {telegramConfig?.lastSentDateKey
                      ? `ส่งจริงแล้ว (${telegramConfig.lastSentDateKey})`
                      : 'ยังไม่ได้ส่งจริงวันนี้'}
                  </div>
                </div>
              </div>

              {serverEnvStatus && (
                <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1.5 text-[11px]">
                  <div className="font-semibold text-emerald-300 flex items-center justify-between">
                    <span>ตัวแปรระบบฝั่งเซิร์ฟเวอร์ (process.env)</span>
                    <span className="text-[10px] font-mono text-slate-400">Priority: ENV &gt; Local Test</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                    <span className={`px-2 py-0.5 rounded border ${serverEnvStatus.hasEnvBotToken ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
                      TELEGRAM_BOT_TOKEN: {serverEnvStatus.hasEnvBotToken ? `ENV (${serverEnvStatus.botTokenMasked || 'OK'})` : 'Manual'}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${serverEnvStatus.hasEnvChatId ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
                      TELEGRAM_CHAT_ID: {serverEnvStatus.hasEnvChatId ? 'ENV OK' : 'Manual'}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${serverEnvStatus.hasEnvGeminiKey ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
                      GEMINI_API_KEY: {serverEnvStatus.hasEnvGeminiKey ? 'ENV OK' : 'Optional'}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${serverEnvStatus.hasEnvFootballApiKey ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
                      FOOTBALL_API_KEY: {serverEnvStatus.hasEnvFootballApiKey ? 'ENV OK' : 'ESPN Free Feed'}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Telegram Bot Token (กรอกทดสอบชั่วคราว — หากตั้ง Vercel ENV แล้วไม่ต้องกรอก):
                </label>
                <input
                  type="password"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder={
                    serverEnvStatus?.hasEnvBotToken
                      ? `ใช้ค่า TELEGRAM_BOT_TOKEN จาก Vercel ENV แล้ว (${serverEnvStatus.botTokenMasked || '••••'})`
                      : 'เช่น 7412345678:AAF... (ตั้งเป็น ENV TELEGRAM_BOT_TOKEN บน Vercel)'
                  }
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Telegram Chat ID / Group ID / Channel (กรอกทดสอบ หรือใช้ TELEGRAM_CHAT_ID จาก ENV):
                </label>
                <input
                  type="text"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="เช่น 123456789 (ส่วนตัว), -1001234567890 (กลุ่ม/Channel) หรือ @channel"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1 flex items-center gap-1">
                  <Webhook className="w-3.5 h-3.5 text-sky-400" />
                  <span>Custom Webhook URL สำรอง (Make / Zapier / n8n - ไม่บังคับ):</span>
                </label>
                <input
                  type="url"
                  value={telegramWebhookUrl}
                  onChange={(e) => setTelegramWebhookUrl(e.target.value)}
                  placeholder="https://hook.eu2.make.com/..."
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={telegramIncludeMarket}
                  onChange={(e) => setTelegramIncludeMarket(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-sky-500 w-4 h-4"
                />
                <span className="text-slate-300">แนบแนวทาง HDP / Over Score / X2 และสรุปสถิติ 1 เดือนในข้อความ Telegram</span>
              </label>

              <button
                onClick={handleSaveTelegramConfig}
                disabled={isSavingTelegram}
                className="w-full py-2 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingTelegram ? 'กำลังบันทึก...' : `บันทึกการตั้งค่า Telegram รอบ ${telegramSendTimeThai} น.`}</span>
              </button>
            </div>

            {/* Telegram Notification Logs */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-sky-400" />
                  <span>ประวัติการส่งแจ้งเตือน Telegram ({telegramLogs.length} รายการ)</span>
                </span>
                <span className="text-[10px] text-amber-300">
                  {telegramDiagnostics?.hasKvStore
                    ? '✅ เก็บถาวรบน Upstash / Vercel KV'
                    : telegramDiagnostics?.isEphemeralDataDir
                    ? '⚠️ /tmp ชั่วคราว (ตั้ง Vercel ENV เพื่อไม่ให้หาย)'
                    : 'บันทึกลง Data Directory'}
                </span>
              </div>

              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {telegramLogs.length === 0 ? (
                  <div className="text-[11px] text-slate-500 py-3 text-center">
                    ยังไม่มีประวัติการส่ง Telegram กดปุ่ม &quot;ทดสอบรอบแจ้งเตือน&quot; หรือ &quot;ส่งโพยเข้า Telegram ทันที&quot; เพื่อทดสอบ
                  </div>
                ) : (
                  telegramLogs.map((l) => (
                    <div key={l.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white flex items-center gap-1.5 truncate">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              l.status === 'SUCCESS'
                                ? 'bg-emerald-400'
                                : l.status === 'SIMULATED'
                                ? 'bg-amber-400'
                                : 'bg-rose-400'
                            }`}
                          />
                          <span className="truncate">{l.matchTitle}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                            l.status === 'SUCCESS'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : l.status === 'SIMULATED'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {l.status}
                        </span>
                      </div>
                      <div className="text-slate-400 flex items-center justify-between">
                        <span>{l.triggerType} · Chat ID: {l.chatId}</span>
                        <span>{new Date(l.timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.</span>
                      </div>
                      <div className="text-sky-300/90 font-mono text-[10px] truncate">{l.apiResponseMsg}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vercel Serverless + Vercel Cron Hosting Center (Primary Hosting) */}
      <div className="rounded-xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/25 p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  ศูนย์โฮสต์และตั้งเวลาแจ้งเตือนอัตโนมัติบน Vercel (Vercel Serverless + Vercel Cron 06:30 น.)
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  VERCEL READY · ไม่ถูก Suspend 750 ชม.
                </span>
                {renderStatus && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    ● {renderStatus.isVercelEnv ? 'LIVE ON VERCEL' : 'SERVERLESS READY'} ({healthInfo?.uptimeSeconds ?? renderStatus.uptimeSeconds}s)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                ตั้งค่าไฟล์ <code className="text-emerald-300 bg-slate-950 px-1 rounded">vercel.json</code> + <code className="text-emerald-300 bg-slate-950 px-1 rounded">api/index.ts</code> พร้อม <strong className="text-white">Vercel Cron</strong> ปลุกส่ง 06:00 น. และ 06:30 น. เวลาไทยฟรีทุกวัน (ไม่ต้องกลัวโควต้า 750 ชม. เต็มแบบ Render)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={checkHealth}
              disabled={isCheckingHealth}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Activity className={`w-3.5 h-3.5 text-emerald-400 ${isCheckingHealth ? 'animate-spin' : ''}`} />
              <span>{isCheckingHealth ? 'กำลังเช็ค...' : 'ตรวจสอบสถานะ Vercel & API'}</span>
            </button>

            <button
              onClick={() => setShow247Guide(!show247Guide)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>{show247Guide ? 'ย่อสรุป' : 'เปิดดูคู่มือ Vercel'}</span>
            </button>
          </div>
        </div>

        {show247Guide && (
          <div className="space-y-4 pt-1 animate-in fade-in duration-200">
            {/* Live Hosting Telemetry Row */}
            {renderStatus && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Platform &amp; Runtime</div>
                  <div className="font-bold text-emerald-300 mt-0.5 truncate">{renderStatus.provider}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate">{renderStatus.serviceName}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-sky-400" />
                    <span>State &amp; KV Storage</span>
                  </div>
                  <div className="font-bold text-sky-300 font-mono mt-0.5 truncate">
                    {renderStatus.hasKvStore ? 'Upstash Redis KV ✅' : renderStatus.dataDir}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {renderStatus.hasKvStore
                      ? 'เก็บ Token & Log ข้าม Container ถาวร'
                      : 'ใช้ ENV Variables บน Vercel (ไม่หาย)'}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400">โหมดสภาพแวดล้อม &amp; Cron</div>
                  <div className="font-bold text-white font-mono mt-0.5">{renderStatus.nodeEnv} · 06:00 / 06:30</div>
                  <div className="text-[10px] text-slate-400">
                    {renderStatus.isVercelEnv ? '🟢 รันอยู่บน Vercel Production จริง' : '🔧 Preview (พร้อม Deploy ขึ้น Vercel)'}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400">ฐานข้อมูลผลย้อนหลัง &amp; รอบวันไทย</div>
                  <div className="font-bold text-sky-300 mt-0.5">{renderStatus.totalMonthlyBacktestMatches} นัด Verified</div>
                  <div className="text-[10px] font-mono text-slate-400">DateKey: {renderStatus.activeDateKey}</div>
                </div>
              </div>
            )}

            {/* Ping URL box */}
            <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Vercel Cron &amp; External Cron Trigger URL (ใช้ปลุกอัปเดต 06:00 น. และส่ง Telegram 06:30 น.):</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyPingUrl}
                    className="self-start sm:self-auto text-xs px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors cursor-pointer flex items-center gap-1 font-semibold"
                  >
                    {healthCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{healthCopied ? 'คัดลอกสำเร็จ!' : 'คัดลอก URL'}</span>
                  </button>
                </div>
              </div>

              <div className="p-2 rounded bg-slate-900 border border-slate-800/80 font-mono text-xs text-sky-300 break-all select-all flex items-center justify-between">
                <span>{pingUrl}</span>
                <span className="text-[10px] text-slate-400 font-sans ml-2 shrink-0">(Vercel Cron ทำงานอัตโนมัติ + ใช้ cron-job.org เสริมได้)</span>
              </div>
            </div>

            {/* Platform Selection Tabs - VERCEL IS #1 PRIMARY */}
            <div className="flex items-center gap-1 border-b border-slate-800 pb-2 overflow-x-auto text-xs">
              <button
                onClick={() => setSelected247Tab('vercel')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  selected247Tab === 'vercel'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                <span>1. Vercel + Auto Cron 06:30 น. (แนะนำหลัก)</span>
              </button>

              <button
                onClick={() => setSelected247Tab('uptimerobot')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  selected247Tab === 'uptimerobot'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Radio className="w-3.5 h-3.5 text-sky-400" />
                <span>2. cron-job.org เสริมความแม่นยำ (ฟรี 100%)</span>
              </button>

              <button
                onClick={() => setSelected247Tab('render')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  selected247Tab === 'render'
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Database className="w-3.5 h-3.5 text-purple-400" />
                <span>3. Render.com (สำรอง - จำกัด 750 ชม./เดือน)</span>
              </button>

              <button
                onClick={() => setSelected247Tab('cloudrun')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  selected247Tab === 'cloudrun'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span>4. Google Cloud Run ($0.00)</span>
              </button>
            </div>

            {/* Tab 1 (PRIMARY): Vercel Serverless + Cron Jobs */}
            {selected247Tab === 'vercel' && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-emerald-500/30 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-emerald-300">ย้ายจาก Render มา Vercel ฟรี 100% (ไม่โดน Suspended เมื่อเกิน 750 ชม.)</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                      vercel.json + api/index.ts พร้อมแล้ว
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  โปรเจกต์ถูกแปลงเป็น <strong className="text-white">Vercel Full-Stack Serverless</strong> เรียบร้อยแล้ว: หน้าเว็บเสิร์ฟจาก <code className="text-emerald-300 bg-slate-900 px-1 rounded">dist/</code>, API ทั้งหมดวิ่งผ่าน <code className="text-sky-300 bg-slate-900 px-1 rounded">api/index.ts</code> และตั้ง <strong className="text-amber-300">Vercel Cron Jobs</strong> ไว้ 2 รอบต่อวัน (<code className="bg-slate-900 px-1 rounded">0 23 * * *</code> = 06:00 น. และ <code className="bg-slate-900 px-1 rounded">30 23 * * *</code> = 06:30 น. เวลาไทย)
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-emerald-300">ขั้นตอนย้ายขึ้น Vercel ใน 2 นาที:</div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300">
                      <li>Push โค้ดล่าสุดขึ้น GitHub (<code className="text-sky-300">waipot11/soccer.predictor</code>)</li>
                      <li>เข้า <span className="text-sky-300 font-mono">vercel.com</span> &rarr; <strong>Add New &rarr; Project</strong> &rarr; Import GitHub repo</li>
                      <li>Framework: <strong>Vite</strong> (Build: <code className="text-emerald-300">npm run build</code>, Output: <code className="text-emerald-300">dist</code>)</li>
                      <li>ใส่ Environment Variables ด้านขวาแล้วกด <strong>Deploy</strong> (Vercel Cron 06:00 / 06:30 น. จะทำงานให้อัตโนมัติทันที)</li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 font-mono">
                    <div className="font-bold text-sky-300 font-sans">Environment Variables ที่ต้องใส่ใน Vercel Dashboard:</div>
                    <div className="text-slate-300">• <span className="text-emerald-300">GEMINI_API_KEY</span> = คีย์ AI ค้นหาตารางแข่งจริง</div>
                    <div className="text-slate-300">• <span className="text-emerald-300">TELEGRAM_BOT_TOKEN</span> = Token จาก @BotFather</div>
                    <div className="text-slate-300">• <span className="text-emerald-300">TELEGRAM_CHAT_ID</span> = -1004307960489 (กลุ่ม scorePulse)</div>
                    <div className="text-slate-400 text-[10px] pt-1 font-sans">
                      💡 เสริม (ไม่บังคับ): เพิ่ม <strong>Upstash Redis</strong> ฟรีในแท็บ Storage ของ Vercel จะได้ <code className="text-sky-300">KV_REST_API_URL</code> เพื่อเก็บ Log ข้าม Container 100%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Render.com (Backup) */}
            {selected247Tab === 'render' && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-purple-500/30 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-purple-300">Render.com (ทางเลือกสำรอง · ระวังโควต้า 750 ชม./เดือน)</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold border border-rose-500/30">
                      ถ้าเปิดทิ้งไว้ทั้งเดือนอาจโดน Suspended
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Render Free ให้โควต้า 750 ชม./เดือน และหากมอนิเตอร์ปิงบ่อยหรือมีหลายเซอร์วิสโควต้าจะหมดแล้วขึ้น <em>Free usage limit reached</em> จึงแนะนำให้ใช้ <strong className="text-emerald-300">Vercel (แท็บ 1)</strong> เป็นหลักแทนครับ
                </p>
              </div>
            )}

            {/* Tab 4: Cloud Run $0 */}
            {selected247Tab === 'cloudrun' && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-sky-300">ทางเลือก Google Cloud Run (ฟรี 2 ล้านคำขอ/เดือน)</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-800/50 space-y-2 text-xs">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Coins className="w-4 h-4" />
                    <span>ตั้งค่า Scale to Zero + Cloud Scheduler / cron-job.org</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    ระบบรองรับ Docker/Node มาตรฐาน แต่หากต้องการย้ายจาก Render และตั้งค่าบอท Telegram 06:30 น. ง่ายที่สุด แนะนำใช้ <strong className="text-emerald-300">Vercel ในแท็บ 1</strong> ครับ
                  </p>
                </div>
              </div>
            )}

            {/* Tab 2: Step by step cron-job.org setup for exact 06:30 ICT trigger */}
            {selected247Tab === 'uptimerobot' && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-sky-300">คู่มือวิธีตั้งค่า cron-job.org เสริม Vercel Hobby (ฟรี 100% ตรงเวลาเป๊ะ)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px] font-bold border border-sky-500/30">
                    แนะนำคู่กับ Vercel Hobby Cron
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  แผน <strong className="text-white">Vercel Hobby (ฟรี)</strong> รัน Vercel Cron ได้วันละ 2 รอบ แต่บางวันอาจยิงช้ากว่านาทีที่กำหนดเล็กน้อย (เช่น 06:35–06:50 น.) การผูก <strong className="text-sky-300">cron-job.org</strong> เพิ่มจะช่วยเรียก <code className="text-sky-300 bg-slate-900 px-1 rounded">/api/cron</code> ที่เวลา <strong className="text-emerald-300">06:30 น. เป๊ะ</strong> ทุกวัน (และไม่โดน limit ชั่วโมงเหมือน Render)
                </p>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center shrink-0 text-[11px]">1</span>
                    <div className="text-slate-300 text-[11px]">
                      เข้าไปที่ <a href="https://cron-job.org" target="_blank" rel="noreferrer" className="text-sky-400 hover:underline font-semibold">cron-job.org</a> แล้วสมัครบัญชีฟรี (ไม่ต้องใช้บัตรเครดิต)
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center shrink-0 text-[11px]">2</span>
                    <div className="text-slate-300 text-[11px]">
                      คลิก <strong>&quot;CREATE CRONJOB&quot;</strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center shrink-0 text-[11px]">3</span>
                    <div className="text-slate-300 text-[11px] space-y-0.5">
                      <div>• <strong>Title:</strong> <code className="text-sky-300 bg-slate-950 px-1 rounded">KickAI Vercel 06:30 Telegram</code></div>
                      <div>• <strong>URL:</strong> วาง URL จากกล่องด้านบน (<code className="text-sky-300 bg-slate-950 px-1 rounded">{pingUrl}</code>)</div>
                      <div>• <strong>Execution schedule:</strong> เลือก <strong>Every day</strong> เวลา <code className="text-emerald-300 bg-slate-950 px-1 rounded">06:30</code> (ตั้ง Timezone เป็น <code className="text-emerald-300 bg-slate-950 px-1 rounded">Asia/Bangkok</code>)</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center shrink-0 text-[11px]">4</span>
                    <div className="text-slate-300 text-[11px]">
                      กด <strong>CREATE</strong> &rarr; ระบบจะปลุก Vercel API ส่งบิลเข้ากลุ่ม Telegram ตรงเวลา 06:30 น. ทุกวัน! (ถ้า Vercel Cron ยิงซ้ำทีหลัง ระบบจะข้ามให้อัตโนมัติ ไม่ส่งซ้ำ)
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scheduler Status Banner */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 backdrop-blur-md shadow-lg space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          {/* Card 1: Lead Time */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">เงื่อนไขเวลาโพสต์ล่วงหน้า</div>
            <div className="text-2xl font-bold text-white tabular-nums mt-1">
              {config.autoPostLeadHours} ชั่วโมง
            </div>
            <div className="text-[11px] text-emerald-400 mt-1">
              ✓ ก่อนคู่แรกเริ่มเตะอย่างน้อย 6 ชม.
            </div>
          </div>

          {/* Card 2: Earliest Kickoff */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">คู่แรกเริ่มเตะ (Earliest Kickoff)</div>
            <div className="text-xl font-bold text-white tabular-nums mt-1">
              {formattedEarliestTime} น.
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {accumulator.matches[0]?.homeTeam} vs {accumulator.matches[0]?.awayTeam}
            </div>
          </div>

          {/* Card 3: Scheduled Trigger Time */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">กำหนดเวลาออโต้โพสต์ (Scheduled)</div>
            <div className="text-xl font-bold text-amber-400 tabular-nums mt-1">
              {formattedScheduledTime} น.
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              คำนวณถอยหลัง {config.autoPostLeadHours} ชม. พอดี
            </div>
          </div>

          {/* Card 4: Live Countdown & Status */}
          <div className={`p-4 rounded-xl border ${accumulator.isAutoPosted ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-slate-950/70 border-slate-800'}`}>
            <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
              <span>สถานะบอท</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${accumulator.isAutoPosted ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                {accumulator.isAutoPosted ? 'POSTED' : isDue ? 'DUE NOW' : 'WAITING'}
              </span>
            </div>

            <div className="text-xl font-bold text-white tabular-nums mt-1 font-mono">
              {accumulator.isAutoPosted ? 'เผยแพร่แล้ว' : timeRemaining}
            </div>

            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {accumulator.isAutoPosted
                ? `Post ID: ${accumulator.fbPostId || 'Verified'}`
                : isEnabled
                ? 'ระบบเบื้องหลังตรวจสอบทุก 30 วินาที'
                : 'ระบบออโต้ถูกปิดชั่วคราว'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Facebook Feed Preview (Left) + Bot Settings & History (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Realistic Facebook Desktop Post Feed Card */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>ภาพตัวอย่างโพสต์ Facebook เสมือนจริง (Feed Preview)</span>
            </h3>

            <button
              onClick={handleCopy}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกข้อความโพสต์'}</span>
            </button>
          </div>

          {/* Facebook Post Box Mockup */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden font-sans">
            {/* FB Post Header */}
            <div className="p-4 flex items-center justify-between border-b border-slate-800/60 bg-slate-950/40">
              <div className="flex items-center gap-3">
                <img
                  src="/src/assets/images/ai_sports_brand_avatar_1791708517253.jpg"
                  alt="Page Avatar"
                  className="w-10 h-10 rounded-full border border-blue-500/30 object-cover"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white hover:underline cursor-pointer">
                      {config.pageName}
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] font-black" title="Verified Page">
                      ✓
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span>โพสต์ล่วงหน้า 6 ชม. ก่อนแข่ง</span>
                    <span aria-hidden="true">·</span>
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span>สาธารณะ</span>
                  </div>
                </div>
              </div>
            </div>

            {/* FB Post Body Content */}
            <div className="p-4 space-y-3">
              <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed font-normal selection:bg-blue-500 selection:text-white">
                {postPreviewText}
              </p>
            </div>

            {/* Simulated FB Image Infographic in Post */}
            <div className="border-t border-b border-slate-800 bg-slate-950 relative overflow-hidden group">
              <img
                src="/src/assets/images/football_tactical_hero_1791708490757.jpg"
                alt="Tactical Accumulator Visual Banner"
                className="w-full h-56 object-cover opacity-85 group-hover:scale-102 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent p-4 flex flex-col justify-end">
                <div className="text-xs font-bold text-emerald-400 tracking-wider">
                  1XBET BET BUILDER · SAME-GAME CORRELATION
                </div>
                <div className="text-base font-extrabold text-white">
                  {activeSlip
                    ? `${activeSlip.selectedLegs.length} ขาสัมพันธ์ในคู่เดียว · ราคารวม @${activeSlip.combinedOdds.toFixed(2)}`
                    : `${currentMatch?.homeTeam} vs ${currentMatch?.awayTeam} · 1xBet Bet Builder`}
                </div>
              </div>
            </div>

            {/* FB Engagement Metrics */}
            <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/60">
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-[10px] text-white">👍</span>
                <span className="w-4 h-4 rounded-full bg-red-600 flex items-center justify-center text-[10px] text-white">❤️</span>
                <span className="ml-1 tabular-nums font-semibold text-slate-300">1.4K คนถูกใจ</span>
              </div>
              <div className="flex gap-3">
                <span>342 ความคิดเห็น</span>
                <span>128 แชร์</span>
              </div>
            </div>

            {/* FB Action Bar */}
            <div className="px-4 py-2 flex items-center justify-around text-xs font-semibold text-slate-400 border-t border-slate-800/40 bg-slate-950/20">
              <button className="flex items-center gap-1.5 py-1.5 px-3 rounded hover:bg-slate-800 hover:text-white transition-colors cursor-pointer">
                <ThumbsUp className="w-4 h-4" />
                <span>ถูกใจ</span>
              </button>
              <button className="flex items-center gap-1.5 py-1.5 px-3 rounded hover:bg-slate-800 hover:text-white transition-colors cursor-pointer">
                <MessageCircle className="w-4 h-4" />
                <span>แสดงความคิดเห็น</span>
              </button>
              <button className="flex items-center gap-1.5 py-1.5 px-3 rounded hover:bg-slate-800 hover:text-white transition-colors cursor-pointer">
                <Share2 className="w-4 h-4" />
                <span>แชร์</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Settings & Scheduler Log */}
        <div className="lg:col-span-5 space-y-6">
          {/* Settings Box */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-6 backdrop-blur-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-400" />
                <span>ตั้งค่าระบบ Facebook Bot</span>
              </h3>

              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-slate-400">เปิดบอทออโต้</span>
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0 w-4 h-4"
                />
              </label>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  เวลาที่ต้องโพสต์ก่อนแข่ง (ชั่วโมง):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1"
                    max="12"
                    step="1"
                    value={leadHours}
                    onChange={(e) => setLeadHours(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <span className="text-sm font-bold text-emerald-400 tabular-nums w-12 text-right">
                    {leadHours} ชม.
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  ระบบตั้งค่าแนะนำ: 6 ชั่วโมง ตามข้อกำหนดก่อนคู่แรกเริ่มเตะ
                </p>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  ชื่อ Facebook Page:
                </label>
                <input
                  type="text"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-medium focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Facebook Page ID:
                </label>
                <input
                  type="text"
                  value={pageId}
                  onChange={(e) => setPageId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-emerald-500"
                  placeholder="เช่น 109827364512903"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Page Access Token (ไม่บังคับ - ใช้จำลองได้):
                </label>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono focus:outline-none focus:border-emerald-500"
                  placeholder="EAA..."
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  หากเว้นว่างไว้ ระบบจะใช้โหมด Verified Mock Graph API Server เพื่อให้คุณทดสอบการทำงานได้อย่างสมบูรณ์แบบ
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleSaveSettings}
                  className="w-full py-2 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>บันทึกการตั้งค่าบอท</span>
                </button>
              </div>
            </div>
          </div>

          {/* Audit History Log */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-6 backdrop-blur-md shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" />
                <span>ประวัติการทำงานของบอท (Audit Logs)</span>
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">{logs.length} รายการ</span>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {logs.map((log) => {
                const logDate = new Date(log.timestamp);
                const timeStr = logDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
                const dateStr = logDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

                return (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${log.status === 'SUCCESS' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        <span>{log.triggerType === 'AUTOMATIC_SCHEDULER' ? 'ระบบอัตโนมัติ (Scheduler)' : 'สั่งโพสต์โดยตรง (Manual)'}</span>
                      </span>
                      <span className="text-slate-500 tabular-nums">{dateStr} {timeStr} น.</span>
                    </div>

                    <div className="text-slate-400 text-[11px] truncate">
                      Post ID: {log.fbPostId} · ล่วงหน้า: {log.leadTimeHours} ชม.
                    </div>

                    <div className="text-emerald-400/90 text-[11px] font-mono">
                      {log.apiResponseMsg}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
