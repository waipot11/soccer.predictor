import React, { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Dices,
  ExternalLink,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Tv,
  AlertTriangle,
  X,
  BarChart3,
  Clock,
  Save,
  Swords,
  RotateCcw,
  Send,
  CalendarDays,
  Download,
} from 'lucide-react';
import {
  AccumulatorTicket,
  ActiveSyncedRoundInfo,
  BetBuilderCategory,
  BetBuilderEvaluation,
  BetBuilderLeg,
  BetBuilderPresetKey,
  BetConstructorEvaluation,
  BetConstructorFilterConfig,
  BetConstructorMarketOption,
  BetConstructorPresetKey,
  CorrectScoreTip,
  MatchFixture,
  PastMatchAudit,
  SupportedDayOffset,
} from '../types';

interface BetBuilderWorkspaceProps {
  accumulator: AccumulatorTicket;
  correctScoreTip: CorrectScoreTip | null;
  qualifiedPool: MatchFixture[];
  pastAudits: PastMatchAudit[];
  onSelectMatchDetail: (match: MatchFixture) => void;
  onSelectMatch: (matchId: string) => void;
  onRandomBestPick: () => void;
  isRandomPicking: boolean;
  onAnalyzeAI: () => void;
  isAnalyzing: boolean;
  onSyncRealSchedule: () => void;
  isSyncingReal: boolean;
  onAddCustomMatch: (customMatch: {
    homeTeam: string;
    awayTeam: string;
    league?: string;
    hdpLine1xBet?: string;
    hdpOdds1xBet?: number;
    decimalOdds?: number;
    homexG?: number;
    awayxG?: number;
  }) => Promise<void>;
  onUpdateHdpOdds: (matchId: string, hdpLine1xBet: string, hdpOdds1xBet: number) => Promise<void>;
  onCalculateBetBuilder: (
    matchId: string,
    legIds: string[],
    presetKey: BetBuilderPresetKey,
    saveAsActive?: boolean
  ) => Promise<BetBuilderEvaluation | null>;
  onCalculateBetConstructor: (
    team1SlotIds: string[],
    team2SlotIds: string[],
    marketId?: string,
    presetKey?: BetConstructorPresetKey,
    saveAsActive?: boolean,
    customMarketOdds?: number
  ) => Promise<BetConstructorEvaluation | null>;
  constructorFilter?: BetConstructorFilterConfig;
  onUpdateConstructorFilter?: (updates: Partial<BetConstructorFilterConfig>) => Promise<void>;
  onSendToTelegram: () => Promise<boolean | void>;
  onSendNextDayToTelegram: () => Promise<boolean | void>;
  isSendingTelegram: boolean;
  dayOffset: SupportedDayOffset;
  activeSyncedRound?: ActiveSyncedRoundInfo | null;
  isSwitchingDay: boolean;
  activeDateLabel?: string;
  onSwitchDay: (dayOffset: SupportedDayOffset) => Promise<void> | void;
  onDownloadSlip?: () => void;
  onNavigateToFacebook: () => void;
  onNavigateToLive: () => void;
  onNavigateToPerformance: () => void;
}

const CATEGORY_TABS: Array<{ key: 'ALL' | BetBuilderCategory; label: string }> = [
  { key: 'ALL', label: 'ทั้งหมด' },
  { key: 'RESULT_DC', label: '1X2 / 2 โอกาส' },
  { key: 'ASIAN_HDP', label: 'HDP เอเชียน' },
  { key: 'TOTAL_GOALS', label: 'สกอร์รวม' },
  { key: 'TEAM_GOALS', label: 'ประตูทีมต่อ' },
  { key: 'BTTS', label: 'ยิงทั้งคู่' },
  { key: 'CORNERS', label: 'ลูกเตะมุม' },
  { key: 'CARDS_SHOTS', label: 'ใบเหลือง / ยิงตรงกรอบ' },
];

const CONSTRUCTOR_MARKET_GROUPS: Array<{
  key: 'ALL' | BetConstructorMarketOption['marketGroup'];
  label: string;
}> = [
  { key: 'ALL', label: 'ทุกตลาด' },
  { key: '1X2', label: '1X2' },
  { key: 'DOUBLE_CHANCE', label: 'โอกาสสองเท่า' },
  { key: 'ASIAN_HDP', label: 'แฮนดิแคป' },
  { key: 'TOTAL_GOALS', label: 'สกอร์รวม' },
];

const CORRELATION_LABEL: Record<string, string> = {
  DOMINANCE: 'เสริมเกมรุกทีมต่อ',
  HIGH_TEMPO: 'เสริมเกมเปิดแลกสกอร์',
  CORNERS: 'เสริมแรงกดดันเตะมุม',
  FIRST_HALF: 'เสริมสกอร์ครึ่งแรก',
  CLEAN_SHEET: 'เสริมเกมรับคลีนชีต',
  DISCIPLINE: 'เสริมจังหวะตัดฟาวล์',
};

function deriveReference1x2Odds(match: MatchFixture): { home: number; draw: number; away: number } {
  if (
    match.homeWinOdds1xBet &&
    match.drawOdds1xBet &&
    match.awayWinOdds1xBet &&
    match.homeWinOdds1xBet > 1.01
  ) {
    return {
      home: match.homeWinOdds1xBet,
      draw: match.drawOdds1xBet,
      away: match.awayWinOdds1xBet,
    };
  }
  const isHomeFav = match.homexG >= match.awayxG;
  const favOdds = Number(Math.max(1.08, Math.min(2.6, match.decimalOdds || 1.48)).toFixed(3));
  const diff = Math.abs(match.homexG - match.awayxG);
  const drawOdds = Number(Math.max(3.1, Math.min(11.5, 3.35 + diff * 2.15)).toFixed(3));
  const dogOdds = Number(Math.max(2.6, Math.min(24.0, 2.5 + diff * 4.8)).toFixed(3));
  return {
    home: isHomeFav ? favOdds : dogOdds,
    draw: drawOdds,
    away: !isHomeFav ? favOdds : dogOdds,
  };
}

export const BetBuilderWorkspace: React.FC<BetBuilderWorkspaceProps> = ({
  accumulator,
  correctScoreTip,
  qualifiedPool,
  pastAudits,
  onSelectMatchDetail,
  onSelectMatch,
  onRandomBestPick,
  isRandomPicking,
  onAnalyzeAI,
  isAnalyzing,
  onSyncRealSchedule,
  isSyncingReal,
  onAddCustomMatch,
  onUpdateHdpOdds,
  onCalculateBetBuilder,
  onCalculateBetConstructor,
  constructorFilter,
  onUpdateConstructorFilter,
  onSendToTelegram,
  onSendNextDayToTelegram,
  isSendingTelegram,
  dayOffset,
  activeSyncedRound,
  isSwitchingDay,
  activeDateLabel,
  onSwitchDay,
  onDownloadSlip,
  onNavigateToFacebook,
  onNavigateToLive,
  onNavigateToPerformance,
}) => {
  const tip = correctScoreTip || accumulator.correctScoreTip;
  const realMatches = qualifiedPool.filter((m) => !m.id.startsWith('needs-live-sync-'));
  const isMajorMatchFn = (m: MatchFixture): boolean => {
    if (m.id?.startsWith('custom-')) return true;
    if (typeof m.isMajorLeague === 'boolean') return m.isMajorLeague;
    if (m.leagueSlug) {
      return ['uefa.champions', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].includes(m.leagueSlug);
    }
    return /^(UEFA Champions League|Premier League|La Liga|Serie A|Bundesliga|Ligue 1)\b/i.test(m.league || '');
  };
  const majorLeagueMatches = realMatches.filter(isMajorMatchFn);
  const majorLeaguesOnly = constructorFilter?.majorLeaguesOnly ?? true;
  const usedMajorFallback = majorLeaguesOnly && majorLeagueMatches.length < 2 && realMatches.length >= 2;
  const visibleConstructorMatches =
    majorLeaguesOnly && majorLeagueMatches.length >= 2 ? majorLeagueMatches : realMatches;
  const activeMinOdds = constructorFilter?.minOdds ?? tip?.betConstructor?.minOddsApplied ?? 1.70;

  const activeMatch = tip?.selectedMatch || realMatches[0] || qualifiedPool[0] || accumulator.matches[0];
  const isNeedsLiveSync = Boolean(
    activeMatch?.id?.startsWith('needs-live-sync-') ||
      tip?.verificationSource === 'NEEDS_LIVE_SYNC' ||
      realMatches.length === 0
  );

  // Mode Toggle: Primary 'CONSTRUCTOR' (ตัวสร้างเดิมพัน ทีม 1 VS ทีม 2) vs Secondary 'SAME_GAME' (Bet Builder ในคู่เดียว)
  const [workspaceMode, setWorkspaceMode] = useState<'CONSTRUCTOR' | 'SAME_GAME'>('CONSTRUCTOR');

  // --- CONSTRUCTOR STATE (1xBet ตัวสร้างเดิมพัน: ทีม 1 VS ทีม 2) ---
  const serverConstructor = tip?.betConstructor;
  const [team1SlotIds, setTeam1SlotIds] = useState<string[]>(
    () => serverConstructor?.team1.map((t) => t.slotId) || []
  );
  const [team2SlotIds, setTeam2SlotIds] = useState<string[]>(
    () => serverConstructor?.team2.map((t) => t.slotId) || []
  );
  const [constructorPreset, setConstructorPreset] = useState<BetConstructorPresetKey>(
    () => serverConstructor?.presetKey || '1V1_DUEL'
  );
  const [workingConstructor, setWorkingConstructor] = useState<BetConstructorEvaluation | null>(
    () => serverConstructor || null
  );
  const [constructorMarketGroup, setConstructorMarketGroup] = useState<
    'ALL' | BetConstructorMarketOption['marketGroup']
  >('ALL');
  const [isCalculatingConstructor, setIsCalculatingConstructor] = useState<boolean>(false);
  const [isSavingConstructor, setIsSavingConstructor] = useState<boolean>(false);
  const [copiedConstructor, setCopiedConstructor] = useState<boolean>(false);
  const [liveMarketOddsInput, setLiveMarketOddsInput] = useState<string>(
    () =>
      serverConstructor?.primaryMarket?.odds
        ? serverConstructor.primaryMarket.odds.toFixed(2)
        : ''
  );
  const [minOddsInput, setMinOddsInput] = useState<string>(() => (constructorFilter?.minOdds ?? 1.70).toFixed(2));
  const [isUpdatingFilter, setIsUpdatingFilter] = useState<boolean>(false);

  useEffect(() => {
    if (constructorFilter?.minOdds !== undefined) {
      setMinOddsInput(constructorFilter.minOdds.toFixed(2));
    }
  }, [constructorFilter?.minOdds]);

  const applyFilterUpdate = async (updates: Partial<BetConstructorFilterConfig>) => {
    if (!onUpdateConstructorFilter) return;
    setIsUpdatingFilter(true);
    await onUpdateConstructorFilter(updates);
    setIsUpdatingFilter(false);
  };

  // --- SAME-GAME BET BUILDER STATE ---
  const catalog: BetBuilderLeg[] = tip?.betBuilderCatalog || activeMatch?.betBuilderCatalog || [];
  const serverActiveSlip: BetBuilderEvaluation | undefined =
    tip?.betBuilderSlip || activeMatch?.activeBetBuilder;

  const [selectedLegIds, setSelectedLegIds] = useState<string[]>(
    () => serverActiveSlip?.selectedLegs.map((l) => l.id) || []
  );
  const [activePreset, setActivePreset] = useState<BetBuilderPresetKey>(
    () => serverActiveSlip?.presetKey || 'GOLDEN_CORE'
  );
  const [workingSlip, setWorkingSlip] = useState<BetBuilderEvaluation | null>(
    () => serverActiveSlip || null
  );
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [isSavingSlip, setIsSavingSlip] = useState<boolean>(false);

  const [activeCategory, setActiveCategory] = useState<'ALL' | BetBuilderCategory>('ALL');
  const [proofTab, setProofTab] = useState<'consensus' | 'tactical' | 'audits'>('consensus');
  const [instituteSearch, setInstituteSearch] = useState<string>('');
  const [stakeAmount, setStakeAmount] = useState<number>(1000);
  const [copiedSlip, setCopiedSlip] = useState<boolean>(false);

  // Add Custom 1xBet Match Modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [customLeague, setCustomLeague] = useState<string>('Premier League');
  const [customHome, setCustomHome] = useState<string>('');
  const [customAway, setCustomAway] = useState<string>('');
  const [customHdpLine, setCustomHdpLine] = useState<string>('-0.75');
  const [customHdpOdds, setCustomHdpOdds] = useState<string>('1.84');
  const [customWinOdds, setCustomWinOdds] = useState<string>('1.56');
  const [customHomexG, setCustomHomexG] = useState<string>('2.15');
  const [customAwayxG, setCustomAwayxG] = useState<string>('0.72');
  const [isAddingMatch, setIsAddingMatch] = useState<boolean>(false);

  // Quick 1xBet HDP Update inside tactical tab
  const [editHdpLine, setEditHdpLine] = useState<string>(activeMatch?.hdpLine1xBet || '-0.75');
  const [editHdpOdds, setEditHdpOdds] = useState<string>(
    String(activeMatch?.hdpOdds1xBet || activeMatch?.hdpEstimatedOdds || '1.84')
  );
  const [isUpdatingHdp, setIsUpdatingHdp] = useState<boolean>(false);

  // Sync Same-Game slip when tip/match changes
  useEffect(() => {
    const nextSlip = tip?.betBuilderSlip || activeMatch?.activeBetBuilder || null;
    setWorkingSlip(nextSlip);
    setSelectedLegIds(nextSlip?.selectedLegs.map((l) => l.id) || []);
    setActivePreset(nextSlip?.presetKey || 'GOLDEN_CORE');
    setEditHdpLine(activeMatch?.hdpLine1xBet || '-0.75');
    setEditHdpOdds(String(activeMatch?.hdpOdds1xBet || activeMatch?.hdpEstimatedOdds || '1.84'));
  }, [activeMatch?.id, tip?.tipId, tip?.betBuilderSlip?.combinedOdds, tip?.betBuilderSlip?.selectedLegs.length]);

  // Sync Bet Constructor slip when server updates active betConstructor
  const serverBcSig = serverConstructor
    ? `${serverConstructor.team1.map((t) => t.slotId).join(',')}|${serverConstructor.team2
        .map((t) => t.slotId)
        .join(',')}|${serverConstructor.primaryMarket?.id || ''}|${
        serverConstructor.customOddsOverride ?? serverConstructor.primaryMarket?.odds ?? ''
      }`
    : '';

  useEffect(() => {
    if (serverConstructor) {
      setWorkingConstructor(serverConstructor);
      setTeam1SlotIds(serverConstructor.team1.map((t) => t.slotId));
      setTeam2SlotIds(serverConstructor.team2.map((t) => t.slotId));
      setConstructorPreset(serverConstructor.presetKey);
      if (serverConstructor.primaryMarket?.odds) {
        setLiveMarketOddsInput(serverConstructor.primaryMarket.odds.toFixed(2));
      }
    }
  }, [tip?.tipId, serverBcSig]);

  // --- CONSTRUCTOR HANDLERS ---
  const handleToggleTeamSlot = async (slotId: string, targetSide: 1 | 2) => {
    if (isNeedsLiveSync) return;
    let nextT1 = [...team1SlotIds];
    let nextT2 = [...team2SlotIds];

    if (targetSide === 1) {
      if (nextT1.includes(slotId)) {
        nextT1 = nextT1.filter((id) => id !== slotId);
      } else {
        nextT2 = nextT2.filter((id) => id !== slotId);
        nextT1 = [...nextT1, slotId];
      }
    } else {
      if (nextT2.includes(slotId)) {
        nextT2 = nextT2.filter((id) => id !== slotId);
      } else {
        nextT1 = nextT1.filter((id) => id !== slotId);
        nextT2 = [...nextT2, slotId];
      }
    }

    setTeam1SlotIds(nextT1);
    setTeam2SlotIds(nextT2);
    setConstructorPreset('CUSTOM');
    setIsCalculatingConstructor(true);
    const evalResult = await onCalculateBetConstructor(
      nextT1,
      nextT2,
      workingConstructor?.primaryMarket?.id,
      'CUSTOM',
      false
    );
    if (evalResult) {
      setWorkingConstructor(evalResult);
    }
    setIsCalculatingConstructor(false);
  };

  const handleApplyConstructorPreset = async (presetKey: Exclude<BetConstructorPresetKey, 'CUSTOM'>) => {
    if (isNeedsLiveSync) return;
    setIsCalculatingConstructor(true);
    setConstructorPreset(presetKey);
    const evalResult = await onCalculateBetConstructor(
      undefined as unknown as string[],
      undefined as unknown as string[],
      undefined,
      presetKey,
      false
    );
    if (evalResult) {
      setWorkingConstructor(evalResult);
      setTeam1SlotIds(evalResult.team1.map((t) => t.slotId));
      setTeam2SlotIds(evalResult.team2.map((t) => t.slotId));
      if (evalResult.primaryMarket?.odds) {
        setLiveMarketOddsInput(evalResult.primaryMarket.odds.toFixed(2));
      }
    }
    setIsCalculatingConstructor(false);
  };

  const handleClearConstructor = async () => {
    setTeam1SlotIds([]);
    setTeam2SlotIds([]);
    setConstructorPreset('CUSTOM');
    setIsCalculatingConstructor(true);
    const evalResult = await onCalculateBetConstructor([], [], undefined, 'CUSTOM', false);
    if (evalResult) {
      setWorkingConstructor(evalResult);
    }
    setIsCalculatingConstructor(false);
  };

  const handleSelectConstructorMarket = async (marketId: string) => {
    if (isNeedsLiveSync) return;
    setIsCalculatingConstructor(true);
    const evalResult = await onCalculateBetConstructor(
      team1SlotIds,
      team2SlotIds,
      marketId,
      constructorPreset,
      false
    );
    if (evalResult) {
      setWorkingConstructor(evalResult);
      if (evalResult.primaryMarket?.odds) {
        setLiveMarketOddsInput(evalResult.primaryMarket.odds.toFixed(2));
      }
    }
    setIsCalculatingConstructor(false);
  };

  const handleApplyLiveMarketOdds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workingConstructor || !workingConstructor.isValid || isNeedsLiveSync) return;
    const parsed = Number(liveMarketOddsInput);
    if (!Number.isFinite(parsed) || parsed < 1.02 || parsed > 50) return;
    setIsCalculatingConstructor(true);
    const evalResult = await onCalculateBetConstructor(
      workingConstructor.team1.map((t) => t.slotId),
      workingConstructor.team2.map((t) => t.slotId),
      workingConstructor.primaryMarket.id,
      constructorPreset,
      true,
      parsed
    );
    if (evalResult) {
      setWorkingConstructor(evalResult);
      setLiveMarketOddsInput(evalResult.primaryMarket.odds.toFixed(2));
    }
    setIsCalculatingConstructor(false);
  };

  const handleResetLiveMarketOdds = async () => {
    if (!workingConstructor || !workingConstructor.isValid || isNeedsLiveSync) return;
    setIsCalculatingConstructor(true);
    const evalResult = await onCalculateBetConstructor(
      workingConstructor.team1.map((t) => t.slotId),
      workingConstructor.team2.map((t) => t.slotId),
      workingConstructor.primaryMarket.id,
      constructorPreset,
      true,
      undefined
    );
    if (evalResult) {
      setWorkingConstructor(evalResult);
      setLiveMarketOddsInput(evalResult.primaryMarket.odds.toFixed(2));
    }
    setIsCalculatingConstructor(false);
  };

  const handleSaveConstructorSlip = async () => {
    if (!workingConstructor || !workingConstructor.isValid) return;
    setIsSavingConstructor(true);
    const saved = await onCalculateBetConstructor(
      workingConstructor.team1.map((t) => t.slotId),
      workingConstructor.team2.map((t) => t.slotId),
      workingConstructor.primaryMarket.id,
      constructorPreset,
      true,
      workingConstructor.customOddsOverride
    );
    if (saved) {
      setWorkingConstructor(saved);
      if (saved.primaryMarket?.odds) {
        setLiveMarketOddsInput(saved.primaryMarket.odds.toFixed(2));
      }
    }
    setIsSavingConstructor(false);
  };

  const handleSendConstructorToTelegram = async () => {
    if (!workingConstructor || !workingConstructor.isValid) return;
    if (isConstructorDirty) {
      await handleSaveConstructorSlip();
    }
    await onSendToTelegram();
  };

  const handleSendSameGameToTelegram = async () => {
    if (!activeMatch || !workingSlip || !workingSlip.isValid) return;
    if (isDirtyVsServer) {
      await handleSaveAsActiveSlip();
    }
    await onSendToTelegram();
  };

  const handleCopyConstructorSlip = () => {
    if (!workingConstructor || !workingConstructor.isValid) return;
    const t1Names = workingConstructor.team1.map((t) => `${t.teamName} (คู่ ${t.opponentName})`).join(' + ');
    const t2Names = workingConstructor.team2.map((t) => `${t.teamName} (คู่ ${t.opponentName})`).join(' + ');
    const lines = [
      `🧩 KickAI · 1xBet ตัวสร้างเดิมพัน (Bet Constructor)`,
      `📅 รอบวัน: ${tip?.date || accumulator.date} | สูตร: ${workingConstructor.presetLabelThai}`,
      `────────────────────────`,
      `🟦 ทีม 1 (ฝั่งต่อ): ${t1Names} [รวม ${workingConstructor.team1TotalXg.toFixed(2)} xG]`,
      `🟧 ทีม 2 (ฝั่งรอง): ${t2Names} [รวม ${workingConstructor.team2TotalXg.toFixed(2)} xG]`,
      `────────────────────────`,
      `🎯 เลือกแทง: ${workingConstructor.primaryMarket.labelThai} (@${workingConstructor.primaryMarket.odds.toFixed(2)})`,
      `📊 โอกาสเข้าเป้า ${workingConstructor.primaryMarket.probability}% | สกอร์เสมือนคาด: ${workingConstructor.expectedVirtualScore}`,
      `💵 ทุน ${stakeAmount.toLocaleString()} บ. → รับคืน ${Math.round(
        stakeAmount * workingConstructor.primaryMarket.odds
      ).toLocaleString()} บ.`,
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedConstructor(true);
    setTimeout(() => setCopiedConstructor(false), 2500);
  };

  // --- SAME-GAME BET BUILDER HANDLERS ---
  const handleToggleLeg = async (leg: BetBuilderLeg) => {
    if (!activeMatch || isNeedsLiveSync) return;
    const isAlreadySelected = selectedLegIds.includes(leg.id);
    let nextIds: string[];

    if (isAlreadySelected) {
      nextIds = selectedLegIds.filter((id) => id !== leg.id);
    } else {
      const conflictingIds = new Set(
        catalog.filter((c) => c.conflictGroup === leg.conflictGroup && c.id !== leg.id).map((c) => c.id)
      );
      nextIds = [...selectedLegIds.filter((id) => !conflictingIds.has(id)), leg.id];
    }

    setSelectedLegIds(nextIds);
    setActivePreset('CUSTOM');
    setIsCalculating(true);
    const evalResult = await onCalculateBetBuilder(activeMatch.id, nextIds, 'CUSTOM', false);
    if (evalResult) {
      setWorkingSlip(evalResult);
    }
    setIsCalculating(false);
  };

  const handleApplyPreset = async (presetKey: Exclude<BetBuilderPresetKey, 'CUSTOM'>) => {
    if (!activeMatch || isNeedsLiveSync) return;
    setIsCalculating(true);
    setActivePreset(presetKey);
    const evalResult = await onCalculateBetBuilder(activeMatch.id, [], presetKey, false);
    if (evalResult) {
      setWorkingSlip(evalResult);
      setSelectedLegIds(evalResult.selectedLegs.map((l) => l.id));
    }
    setIsCalculating(false);
  };

  const handleSaveAsActiveSlip = async () => {
    if (!activeMatch || !workingSlip || !workingSlip.isValid) return;
    setIsSavingSlip(true);
    const saved = await onCalculateBetBuilder(
      activeMatch.id,
      workingSlip.selectedLegs.map((l) => l.id),
      activePreset,
      true
    );
    if (saved) {
      setWorkingSlip(saved);
    }
    setIsSavingSlip(false);
  };

  const handleCopySlip = () => {
    if (!activeMatch || !workingSlip) return;
    const lines = [
      `🧩 KickAI · 1xBet Bet Builder (${workingSlip.presetLabelThai})`,
      `⚽ [${activeMatch.league}] ${activeMatch.homeTeam} vs ${activeMatch.awayTeam}`,
      `🛡️ Consensus 100 สถาบัน: ${activeMatch.consensusAgreementRate}% (>98%)`,
      `────────────────────────`,
      ...workingSlip.selectedLegs.map(
        (leg, i) => `${i + 1}) ${leg.labelThai} (${leg.oneXBetMarketName}) — @${leg.odds.toFixed(2)}`
      ),
      `────────────────────────`,
      `💰 ราคารวม Bet Builder: @${workingSlip.combinedOdds.toFixed(2)} (Correlation ${workingSlip.correlationFactor.toFixed(2)}x)`,
      `📊 โอกาสเข้าเป้า ${workingSlip.estimatedHitProb}% | Edge ${workingSlip.edgePercent >= 0 ? `+${workingSlip.edgePercent}%` : `${workingSlip.edgePercent}%`}`,
      `💵 ทุน ${stakeAmount.toLocaleString()} บ. → รับคืน ${Math.round(stakeAmount * workingSlip.combinedOdds).toLocaleString()} บ.`,
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 2500);
  };

  const handleSubmitCustomMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customHome.trim() || !customAway.trim()) return;
    setIsAddingMatch(true);
    await onAddCustomMatch({
      homeTeam: customHome.trim(),
      awayTeam: customAway.trim(),
      league: customLeague.trim() || '1xBet คู่แข่งขันจริงวันนี้',
      hdpLine1xBet: customHdpLine.trim() || '-0.75',
      hdpOdds1xBet: Number(customHdpOdds) || 1.84,
      decimalOdds: Number(customWinOdds) || 1.56,
      homexG: Number(customHomexG) || 2.15,
      awayxG: Number(customAwayxG) || 0.72,
    });
    setIsAddingMatch(false);
    setShowAddModal(false);
    setCustomHome('');
    setCustomAway('');
  };

  const handleSaveHdp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    const parsedOdds = Number(editHdpOdds);
    if (!parsedOdds || parsedOdds < 1.15) return;
    setIsUpdatingHdp(true);
    await onUpdateHdpOdds(activeMatch.id, editHdpLine.trim(), parsedOdds);
    setIsUpdatingHdp(false);
  };

  const filteredCatalog =
    activeCategory === 'ALL' ? catalog : catalog.filter((leg) => leg.category === activeCategory);

  const filteredConstructorMarkets = workingConstructor
    ? constructorMarketGroup === 'ALL'
      ? workingConstructor.allMarkets
      : workingConstructor.allMarkets.filter((m) => m.marketGroup === constructorMarketGroup)
    : [];

  const institutes = activeMatch?.consensusInstitutes || [];
  const filteredInstitutes = instituteSearch.trim()
    ? institutes.filter(
        (inst) =>
          inst.name.toLowerCase().includes(instituteSearch.toLowerCase()) ||
          inst.country.toLowerCase().includes(instituteSearch.toLowerCase()) ||
          inst.keyInsight.toLowerCase().includes(instituteSearch.toLowerCase())
      )
    : institutes;

  const isDirtyVsServer =
    Boolean(workingSlip && serverActiveSlip) &&
    workingSlip!.selectedLegs.map((l) => l.id).join(',') !==
      serverActiveSlip!.selectedLegs.map((l) => l.id).join(',');

  const currentBcSig = workingConstructor
    ? `${workingConstructor.team1.map((t) => t.slotId).join(',')}|${workingConstructor.team2
        .map((t) => t.slotId)
        .join(',')}|${workingConstructor.primaryMarket?.id || ''}|${
        workingConstructor.customOddsOverride ?? workingConstructor.primaryMarket?.odds ?? ''
      }`
    : '';
  const isConstructorDirty = Boolean(workingConstructor && currentBcSig !== serverBcSig);

  return (
    <section id="bet-builder-workspace" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Studio Header & Mode Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
              <span className="text-emerald-400 font-semibold">
                {workspaceMode === 'CONSTRUCTOR'
                  ? '1xBet ตัวสร้างเดิมพัน (Bet Constructor)'
                  : '1xBet Bet Builder (สเต็ปในคู่เดียว)'}
              </span>
              <span aria-hidden="true">·</span>
              <span className={dayOffset > 0 ? 'text-amber-300 font-semibold' : ''}>
                {activeDateLabel || tip?.date || accumulator.date}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-300 tabular-nums">
                {dayOffset === 2
                  ? 'คู่วันมะรืน (+2 วัน)'
                  : dayOffset === 1
                  ? 'คู่วันถัดไป (+1 วัน)'
                  : 'คู่แข่งจริงวันนี้'}{' '}
                {realMatches.length} คู่
              </span>
              {activeSyncedRound?.lastSyncedBy === 'TELEGRAM' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300 font-semibold">ซิงค์จาก Telegram ล่าสุด</span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {workspaceMode === 'CONSTRUCTOR'
                ? 'ตัวสร้างเดิมพัน 1xBet — เลือกอย่างน้อย 2 ทีม (ทีม 1 VS ทีม 2)'
                : 'จัดบิล 1xBet Bet Builder (สร้างสเต็ปในคู่เดียว)'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Day Switcher: Today (0) / +1 วัน / +2 วัน */}
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => onSwitchDay(0)}
                disabled={isSwitchingDay}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60 ${
                  dayOffset === 0
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5 text-emerald-400" />
                <span>คู่วันนี้</span>
              </button>
              <button
                onClick={() => onSwitchDay(1)}
                disabled={isSwitchingDay}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60 ${
                  dayOffset === 1
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-amber-300 hover:bg-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>{isSwitchingDay && dayOffset !== 1 ? 'กำลังโหลด...' : '+1 วัน'}</span>
              </button>
              <button
                onClick={() => onSwitchDay(2)}
                disabled={isSwitchingDay}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60 ${
                  dayOffset === 2
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-cyan-300 hover:bg-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>+2 วัน</span>
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => setWorkspaceMode('CONSTRUCTOR')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  workspaceMode === 'CONSTRUCTOR'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>ตัวสร้างเดิมพัน (ทีม 1 vs 2)</span>
              </button>
              <button
                onClick={() => setWorkspaceMode('SAME_GAME')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  workspaceMode === 'SAME_GAME'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>สเต็ปในคู่เดียว</span>
              </button>
            </div>

            <button
              onClick={onSyncRealSchedule}
              disabled={isSyncingReal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingReal ? 'animate-spin' : ''}`} />
              <span>{isSyncingReal ? 'กำลังซิงค์ตารางจริง...' : 'ซิงค์ตารางจริงสด'}</span>
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มคู่จริง 1xBet</span>
            </button>

            <button
              onClick={onRandomBestPick}
              disabled={isRandomPicking}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Dices className={`w-3.5 h-3.5 ${isRandomPicking ? 'animate-spin' : ''}`} />
              <span>สุ่มคู่เด่น</span>
            </button>
          </div>
        </div>

        {/* Mode-specific Top Bar: Preset Picks + Min Odds / Major League Filters */}
        {workspaceMode === 'CONSTRUCTOR' && !isNeedsLiveSync ? (
          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-400 mr-1">สูตรจัด ทีม 1 vs ทีม 2 อัตโนมัติ:</span>
                {(
                  [
                    { key: '1V1_DUEL', label: '1 vs 1 คู่เด็ด', desc: 'เลือก 2 ทีมจากคนละคู่' },
                    { key: '2V2_SUPER98', label: '2 vs 2 Super 98%+', desc: '2 ทีมต่อ ปะทะ 2 ทีมรอง' },
                    { key: '3V3_FORTRESS', label: '3 vs 3 กำแพงเหล็ก', desc: '3 ทีมต่อ ปะทะ 3 ทีมรอง' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.key}
                    onClick={() => handleApplyConstructorPreset(p.key)}
                    className={`px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                      constructorPreset === p.key
                        ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">({p.desc})</span>
                  </button>
                ))}
              </div>

              {(team1SlotIds.length > 0 || team2SlotIds.length > 0) && (
                <button
                  onClick={handleClearConstructor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ล้างทีมที่เลือก</span>
                </button>
              )}
            </div>

            {/* Min Odds (>= 1.70 Default) + Core 6 Major Leagues vs All Leagues Toggle */}
            {onUpdateConstructorFilter && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-cyan-300">กรองค่าน้ำขั้นต่ำ (Min Odds):</span>
                  {[1.5, 1.7, 1.85].map((presetOdd) => {
                    const isActive = Math.abs(activeMinOdds - presetOdd) < 0.01;
                    return (
                      <button
                        key={presetOdd}
                        onClick={() => applyFilterUpdate({ minOdds: presetOdd })}
                        disabled={isUpdatingFilter}
                        className={`px-2.5 py-1 rounded-lg font-mono font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                          isActive
                            ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-400/50'
                        }`}
                      >
                        ≥ {presetOdd.toFixed(2)}
                      </button>
                    );
                  })}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(minOddsInput);
                      if (Number.isFinite(val) && val >= 1.05 && val <= 3.5) {
                        applyFilterUpdate({ minOdds: val });
                      }
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="number"
                      step="0.05"
                      min="1.05"
                      max="3.50"
                      value={minOddsInput}
                      onChange={(e) => setMinOddsInput(e.target.value)}
                      className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="submit"
                      disabled={isUpdatingFilter}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      ตั้งค่า
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400 font-semibold">ลีกที่ใช้คัด:</span>
                  <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      onClick={() => applyFilterUpdate({ majorLeaguesOnly: true })}
                      disabled={isUpdatingFilter}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                        majorLeaguesOnly
                          ? 'bg-emerald-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      เฉพาะ 6 ลีกหลัก ({majorLeagueMatches.length})
                    </button>
                    <button
                      onClick={() => applyFilterUpdate({ majorLeaguesOnly: false })}
                      disabled={isUpdatingFilter}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                        !majorLeaguesOnly
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      เปิดดูทุกลีก ({realMatches.length})
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : workspaceMode === 'SAME_GAME' ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-slate-800/80">
            {qualifiedPool.map((m) => {
              const isSelected = activeMatch?.id === m.id;
              const slipOdds = m.activeBetBuilder?.combinedOdds || m.decimalOdds;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectMatch(m.id)}
                  className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="truncate max-w-[140px]">
                      {m.leagueFlag} {m.league}
                    </span>
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">
                      @{slipOdds.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs font-bold mt-0.5 whitespace-nowrap">
                    {m.homeTeam} vs {m.awayTeam}
                  </div>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Main Content Area */}
      {isNeedsLiveSync ? (
        <div className="rounded-2xl border border-amber-500/40 bg-slate-900 p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h3 className="text-lg font-extrabold text-white">
              ยังไม่พบโปรแกรมแข่งจริงที่ยืนยันสำหรับวันนี้ (NEEDS_LIVE_SYNC)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              ระบบยึดนโยบาย 100% Real Fixtures Only — ไม่สร้างคู่แข่งสมมติหรือค่าน้ำปลอม กดปุ่ม{' '}
              <strong className="text-cyan-300">ซิงค์ตารางจริงสด</strong> หรือกด{' '}
              <strong className="text-emerald-300">เพิ่มคู่จริง 1xBet</strong> เพื่อเลือก 2 ทีมเข้า{' '}
              <strong className="text-white">ตัวสร้างเดิมพัน</strong> ทันที
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={onSyncRealSchedule}
              disabled={isSyncingReal}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingReal ? 'animate-spin' : ''}`} />
              <span>{isSyncingReal ? 'กำลังซิงค์ตารางจริง...' : 'ซิงค์ตารางจริงสดทันที'}</span>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคู่จริงจาก 1xBet เอง</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7 cols): Constructor Match Picker OR Same-Game Market Grid + Proof Tabs */}
          <div className="lg:col-span-7 space-y-6">
            {workspaceMode === 'CONSTRUCTOR' ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      เลือกทีมเข้า &quot;ทีม 1&quot; และ &quot;ทีม 2&quot; จากคู่แข่งจริง ({visibleConstructorMatches.length} คู่)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {usedMajorFallback ? (
                        <span className="text-amber-300">
                          วันบอลถ้วยกลางสัปดาห์: 6 ลีกหลักมีน้อยกว่า 2 คู่ — ขยายแสดงคู่จากทุกลีกให้อัตโนมัติ
                        </span>
                      ) : majorLeaguesOnly ? (
                        <span>
                          กำลังคัดเฉพาะ <strong className="text-emerald-300">6 ลีกหลัก</strong> (UCL / พรีเมียร์ลีก / ลาลีกา / เซเรียอา / บุนเดสลีกา / ลีกเอิง) · กด &quot;เปิดดูทุกลีก&quot; ด้านบนเพื่อดูรายการอื่นเพิ่มเติม
                        </span>
                      ) : (
                        <span>
                          แสดงคู่แข่งจริง <strong className="text-amber-300">ทุกลีกที่เปิดรับ</strong> ({visibleConstructorMatches.length} คู่)
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums shrink-0 text-right">
                    <span className="text-emerald-400 font-bold">ทีม 1: {team1SlotIds.length}</span>
                    <span className="text-slate-600 mx-1.5">|</span>
                    <span className="text-amber-300 font-bold">ทีม 2: {team2SlotIds.length}</span>
                  </div>
                </div>

                {/* 1xBet Bet Constructor Match Cards */}
                <div className="space-y-3">
                  {visibleConstructorMatches.map((m) => {
                    const homeSlotId = `${m.id}:HOME`;
                    const awaySlotId = `${m.id}:AWAY`;
                    const homeSide: 1 | 2 | null = team1SlotIds.includes(homeSlotId)
                      ? 1
                      : team2SlotIds.includes(homeSlotId)
                      ? 2
                      : null;
                    const awaySide: 1 | 2 | null = team1SlotIds.includes(awaySlotId)
                      ? 1
                      : team2SlotIds.includes(awaySlotId)
                      ? 2
                      : null;
                    const refOdds = deriveReference1x2Odds(m);
                    const isFocusedMatch = activeMatch?.id === m.id;

                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl border p-4 space-y-3 transition-colors ${
                          homeSide || awaySide
                            ? 'bg-slate-950 border-emerald-500/50'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {/* Top Row: Add buttons + League/Kickoff */}
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0 text-slate-400">
                            <span>{m.leagueFlag}</span>
                            <span className="font-semibold text-slate-300 truncate">{m.league}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-400 shrink-0">
                              {m.kickOffTime}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              onSelectMatch(m.id);
                              onSelectMatchDetail(m);
                            }}
                            className={`text-[11px] font-medium flex items-center gap-1 cursor-pointer shrink-0 ${
                              isFocusedMatch ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>ข้อมูล 5 มิติ</span>
                          </button>
                        </div>

                        {/* Teams Row with +ทีม 1 / +ทีม 2 controls */}
                        <div className="grid grid-cols-11 gap-2 items-center">
                          {/* Home Team */}
                          <div className="col-span-5 space-y-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleToggleTeamSlot(homeSlotId, 1)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  homeSide === 1
                                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                                    : 'bg-slate-900 text-emerald-300 border-slate-700 hover:border-emerald-400/60'
                                }`}
                              >
                                {homeSide === 1 ? '✓ ทีม 1' : '+ ทีม 1'}
                              </button>
                              <button
                                onClick={() => handleToggleTeamSlot(homeSlotId, 2)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  homeSide === 2
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-slate-900 text-amber-300 border-slate-700 hover:border-amber-400/60'
                                }`}
                              >
                                {homeSide === 2 ? '✓ ทีม 2' : '+ ทีม 2'}
                              </button>
                            </div>
                            <div
                              onClick={() => onSelectMatch(m.id)}
                              className="cursor-pointer"
                            >
                              <div className="text-sm font-extrabold text-white truncate">
                                {m.homeTeam}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                xG {m.homexG.toFixed(2)} · ฟอร์ม {m.homeForm.slice(0, 5).join('')}
                              </div>
                            </div>
                          </div>

                          {/* VS */}
                          <div className="col-span-1 text-center text-xs font-black text-slate-500">
                            VS
                          </div>

                          {/* Away Team */}
                          <div className="col-span-5 space-y-2 text-right">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleToggleTeamSlot(awaySlotId, 1)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  awaySide === 1
                                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                                    : 'bg-slate-900 text-emerald-300 border-slate-700 hover:border-emerald-400/60'
                                }`}
                              >
                                {awaySide === 1 ? '✓ ทีม 1' : '+ ทีม 1'}
                              </button>
                              <button
                                onClick={() => handleToggleTeamSlot(awaySlotId, 2)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  awaySide === 2
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-slate-900 text-amber-300 border-slate-700 hover:border-amber-400/60'
                                }`}
                              >
                                {awaySide === 2 ? '✓ ทีม 2' : '+ ทีม 2'}
                              </button>
                            </div>
                            <div
                              onClick={() => onSelectMatch(m.id)}
                              className="cursor-pointer"
                            >
                              <div className="text-sm font-extrabold text-white truncate">
                                {m.awayTeam}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                xG {m.awayxG.toFixed(2)} · ฟอร์ม {m.awayForm.slice(0, 5).join('')}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 1xBet Match Reference Odds (1 X 2) */}
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                          <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">ทีม 1 ชนะ</span>
                            <span className="font-mono font-bold text-slate-100 tabular-nums">
                              {refOdds.home.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}
                            </span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">เสมอ</span>
                            <span className="font-mono font-bold text-slate-100 tabular-nums">
                              {refOdds.draw.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}
                            </span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">ทีม 2 ชนะ</span>
                            <span className="font-mono font-bold text-slate-100 tabular-nums">
                              {refOdds.away.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* SAME_GAME Market Selector Panel */
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      ตลาดทั้งหมดใน 1xBet Bet Builder ({catalog.length} ตลาด)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      คลิกเลือกหรือสลับตลาดในคู่{' '}
                      <strong className="text-slate-200">
                        {activeMatch?.homeTeam} vs {activeMatch?.awayTeam}
                      </strong>{' '}
                      เพื่อคำนวณค่าน้ำรวมสหสัมพันธ์ทันที
                    </p>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 font-bold tabular-nums shrink-0">
                    เลือกแล้ว {selectedLegIds.length} ขา
                  </span>
                </div>

                {/* Category Filter Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {CATEGORY_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveCategory(tab.key)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        activeCategory === tab.key
                          ? 'bg-emerald-400 text-slate-950 font-bold'
                          : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Market Legs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredCatalog.map((leg) => {
                    const isSelected = selectedLegIds.includes(leg.id);
                    const conflictingSelected = !isSelected
                      ? catalog.find(
                          (c) => c.conflictGroup === leg.conflictGroup && selectedLegIds.includes(c.id)
                        )
                      : undefined;

                    return (
                      <button
                        key={leg.id}
                        onClick={() => handleToggleLeg(leg)}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-emerald-500/12 border-emerald-400 text-white'
                            : conflictingSelected
                            ? 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-amber-500/50'
                            : 'bg-slate-950/80 border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-400 truncate">
                              {leg.oneXBetMarketName}
                            </div>
                            <div className="text-sm font-bold text-white mt-0.5 leading-snug">
                              {leg.labelThai}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-base font-black font-mono text-emerald-400 tabular-nums">
                              @{leg.odds.toFixed(2)}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                              เข้า {leg.probability}%
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                          {leg.rationaleThai}
                        </p>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                          <span className="text-slate-400">
                            {CORRELATION_LABEL[leg.correlationTag] || leg.correlationTag}
                          </span>
                          <span
                            className={`font-semibold flex items-center gap-1 ${
                              isSelected
                                ? 'text-emerald-400'
                                : conflictingSelected
                                ? 'text-amber-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>อยู่ในบิล</span>
                              </>
                            ) : conflictingSelected ? (
                              <span>สลับแทน {conflictingSelected.labelThai}</span>
                            ) : (
                              <span>+ เพิ่มเข้าบิล</span>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Proof & Tactical Sub-Tabs (shared across both modes for the focused real fixture) */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
                <button
                  onClick={() => setProofTab('consensus')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    proofTab === 'consensus'
                      ? 'bg-slate-800 text-emerald-400 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ฉันทามติ 100 สถาบัน ({activeMatch?.consensusAgreementRate}%)
                </button>
                <button
                  onClick={() => setProofTab('tactical')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    proofTab === 'tactical'
                      ? 'bg-slate-800 text-cyan-400 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  สถิติ xG &amp; อัปเดต HDP 1xBet
                </button>
                <button
                  onClick={() => setProofTab('audits')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    proofTab === 'audits'
                      ? 'bg-slate-800 text-amber-400 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ประวัติผลจริงล่าสุด ({pastAudits.length})
                </button>
              </div>

              {proofTab === 'consensus' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-emerald-400 font-bold">
                        วิเคราะห์คู่ {activeMatch?.homeTeam} vs {activeMatch?.awayTeam}:{' '}
                      </span>
                      {tip?.summaryThai || activeMatch?.aiRationale}
                    </div>
                    <button
                      onClick={onAnalyzeAI}
                      disabled={isAnalyzing}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      <span>{isAnalyzing ? 'กำลังวิเคราะห์...' : 'เจาะลึก AI'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(activeMatch?.convergenceFactors || []).map((f) => (
                      <div
                        key={f.id}
                        className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-slate-200 truncate">{f.englishName}</span>
                          <span className="font-mono text-emerald-400 tabular-nums">{f.score}%</span>
                        </div>
                        <p className="text-[11px] text-slate-400">{f.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={instituteSearch}
                        onChange={(e) => setInstituteSearch(e.target.value)}
                        placeholder={`ค้นหาจาก ${institutes.length} สถาบัน (เช่น Opta, StatsBomb, Understat...)`}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {filteredInstitutes.slice(0, 24).map((inst) => (
                        <div
                          key={inst.id}
                          className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-200 truncate">
                              {inst.flag} {inst.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {inst.coreMetric}: {inst.metricValue}
                            </div>
                          </div>
                          <span className="font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                            {inst.agreementScore}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {proofTab === 'tactical' && activeMatch?.tacticalAnalysis && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">Expected Goals (xG)</div>
                      <div className="text-base font-black font-mono text-white tabular-nums mt-1">
                        {activeMatch.homexG.toFixed(2)} - {activeMatch.awayxG.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-emerald-400 mt-0.5 tabular-nums">
                        รวม {(activeMatch.homexG + activeMatch.awayxG).toFixed(2)} ประตู
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">ลูกเตะมุมคาดการณ์</div>
                      <div className="text-base font-black font-mono text-cyan-300 tabular-nums mt-1">
                        {activeMatch.tacticalAnalysis.expectedCorners?.total.toFixed(1) || '9.5'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {activeMatch.tacticalAnalysis.expectedCorners?.home.toFixed(1)} vs{' '}
                        {activeMatch.tacticalAnalysis.expectedCorners?.away.toFixed(1)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">ยิงตรงกรอบคาดการณ์</div>
                      <div className="text-base font-black font-mono text-emerald-300 tabular-nums mt-1">
                        {activeMatch.tacticalAnalysis.expectedShotsOnTarget?.total.toFixed(1) || '8.0'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {activeMatch.tacticalAnalysis.expectedShotsOnTarget?.home.toFixed(1)} vs{' '}
                        {activeMatch.tacticalAnalysis.expectedShotsOnTarget?.away.toFixed(1)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">ใบเหลืองคาดการณ์</div>
                      <div className="text-base font-black font-mono text-amber-300 tabular-nums mt-1">
                        {activeMatch.tacticalAnalysis.expectedYellowCards?.total.toFixed(1) || '3.8'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                        {activeMatch.tacticalAnalysis.refereeProfile.name}
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSaveHdp}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-end gap-3 text-xs"
                  >
                    <div className="flex-1">
                      <label className="block text-slate-400 mb-1">
                        อัปเดตราคา HDP 1xBet สดสำหรับ {activeMatch.homeTeam} vs {activeMatch.awayTeam}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editHdpLine}
                          onChange={(e) => setEditHdpLine(e.target.value)}
                          placeholder="-0.75"
                          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={editHdpOdds}
                          onChange={(e) => setEditHdpOdds(e.target.value)}
                          placeholder="1.84"
                          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300 font-mono"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isUpdatingHdp}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isUpdatingHdp ? 'กำลังปรับราคา...' : 'อัปเดตค่าน้ำ HDP 1xBet'}
                    </button>
                  </form>
                </div>
              )}

              {proofTab === 'audits' && (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {pastAudits.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {a.homeTeam} vs {a.awayTeam} ({a.league})
                        </span>
                        <span
                          className={`font-mono font-bold shrink-0 ${
                            a.resultStatus === 'WON' || a.resultStatus === 'HEDGE_HIT'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        >
                          FT {a.actualScore} ·{' '}
                          {a.resultStatus === 'WON'
                            ? 'เข้าเป้า'
                            : a.resultStatus === 'HEDGE_HIT'
                            ? 'เข้าแผนกันทุน'
                            : 'บันทึกตามจริง'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {a.matchDate} · คาดการณ์: {a.predictedScore}
                      </div>
                      <p className="text-[11px] text-slate-300">{a.auditReason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (5 cols, sticky): Sticky Slip */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            {workspaceMode === 'CONSTRUCTOR' ? (
              /* STICKY 1xBET BET CONSTRUCTOR SLIP (ทีม 1 VS ทีม 2) */
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Swords className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        สลิป ตัวสร้างเดิมพัน 1xBet (ทีม 1 VS ทีม 2)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {workingConstructor?.presetLabelThai || 'เลือกอย่างน้อยฝั่งละ 1 ทีม (รวม >= 2 ทีม)'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                    {isCalculatingConstructor
                      ? 'กำลังคำนวณ...'
                      : `${team1SlotIds.length}V${team2SlotIds.length}`}
                  </span>
                </div>

                {/* Team 1 vs Team 2 Side-by-Side Containers */}
                <div className="grid grid-cols-2 gap-3">
                  {/* ทีม 1 */}
                  <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/40 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-emerald-300">ทีม 1 (ฝั่งต่อ)</span>
                      <span className="font-mono text-[11px] text-emerald-200 tabular-nums">
                        {workingConstructor ? `${workingConstructor.team1TotalXg.toFixed(2)} xG` : '0.00 xG'}
                      </span>
                    </div>
                    {workingConstructor && workingConstructor.team1.length > 0 ? (
                      <div className="space-y-1.5">
                        {workingConstructor.team1.map((t) => (
                          <div
                            key={t.slotId}
                            className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{t.teamName}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                vs {t.opponentName} · {t.expectedGoals.toFixed(2)}
                              </div>
                            </div>
                            <button
                              onClick={() => handleToggleTeamSlot(t.slotId, 1)}
                              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer shrink-0"
                              title="นำออกจากทีม 1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-950/60 border border-dashed border-slate-800 text-[11px] text-slate-500 text-center">
                        กด + ทีม 1 ด้านซ้าย
                      </div>
                    )}
                  </div>

                  {/* ทีม 2 */}
                  <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-amber-300">ทีม 2 (ฝั่งรอง)</span>
                      <span className="font-mono text-[11px] text-amber-200 tabular-nums">
                        {workingConstructor ? `${workingConstructor.team2TotalXg.toFixed(2)} xG` : '0.00 xG'}
                      </span>
                    </div>
                    {workingConstructor && workingConstructor.team2.length > 0 ? (
                      <div className="space-y-1.5">
                        {workingConstructor.team2.map((t) => (
                          <div
                            key={t.slotId}
                            className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{t.teamName}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                vs {t.opponentName} · {t.expectedGoals.toFixed(2)}
                              </div>
                            </div>
                            <button
                              onClick={() => handleToggleTeamSlot(t.slotId, 2)}
                              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer shrink-0"
                              title="นำออกจากทีม 2"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-950/60 border border-dashed border-slate-800 text-[11px] text-slate-500 text-center">
                        กด + ทีม 2 ด้านซ้าย
                      </div>
                    )}
                  </div>
                </div>

                {/* Validation / Conflict Warning */}
                {workingConstructor && workingConstructor.conflicts.length > 0 && (
                  <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>{workingConstructor.conflicts.join(' · ')}</div>
                  </div>
                )}

                {/* Virtual Match Metrics & Primary Selected Market */}
                {workingConstructor && workingConstructor.isValid && (
                  <>
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-400">
                            {workingConstructor.primaryMarket.marketLabelThai}
                          </div>
                          <div className="text-base font-extrabold text-emerald-300 mt-0.5 truncate">
                            {workingConstructor.primaryMarket.labelThai}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                            สกอร์เสมือนคาด {workingConstructor.expectedVirtualScore} · xG รวม{' '}
                            {workingConstructor.team1TotalXg.toFixed(2)} vs{' '}
                            {workingConstructor.team2TotalXg.toFixed(2)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-3xl font-black font-mono tabular-nums ${
                              workingConstructor.primaryMarket.isLowYieldWarning ||
                              workingConstructor.primaryMarket.odds < 1.38
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            @{workingConstructor.primaryMarket.odds.toFixed(2)}
                          </div>
                          {workingConstructor.customOddsOverride && (
                            <div className="text-[10px] font-semibold text-cyan-300">
                              ค่าน้ำจริง 1xBet
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-400">โอกาสเข้าปัวซอง</div>
                          <div className="font-mono font-bold text-white tabular-nums">
                            {workingConstructor.primaryMarket.probability}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400">จุดคุ้มทุน</div>
                          <div className="font-mono font-bold text-slate-300 tabular-nums">
                            {workingConstructor.primaryMarket.breakEvenRate}%
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">Edge</div>
                          <div
                            className={`font-mono font-bold tabular-nums ${
                              workingConstructor.primaryMarket.edgePercent >= 0
                                ? 'text-amber-300'
                                : 'text-rose-400'
                            }`}
                          >
                            {workingConstructor.primaryMarket.edgePercent >= 0
                              ? `+${workingConstructor.primaryMarket.edgePercent}%`
                              : `${workingConstructor.primaryMarket.edgePercent}%`}
                          </div>
                        </div>
                      </div>

                      {workingConstructor.selectionReasonThai && (
                        <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-slate-200 leading-relaxed">
                          <span className="font-bold text-emerald-300">เหตุผลการคัดคู่ (1xBet Logic): </span>
                          {workingConstructor.selectionReasonThai}
                        </div>
                      )}

                      {(workingConstructor.primaryMarket.isSkippedByMinOdds ||
                        workingConstructor.primaryMarket.odds < (workingConstructor.minOddsApplied ?? activeMinOdds)) && (
                        <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 text-[11px] text-rose-200 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-rose-300">ต่ำกว่าเกณฑ์ Min Odds (@{(workingConstructor.minOddsApplied ?? activeMinOdds).toFixed(2)}):</strong>{' '}
                            ตลาดนี้จ่ายเพียง{' '}
                            <span className="font-mono font-bold">
                              @{workingConstructor.primaryMarket.odds.toFixed(2)}
                            </span>{' '}
                            ระบบคัดกรองแนะนำเลือกตลาดด้านล่างที่ค่าน้ำ ≥ @{(workingConstructor.minOddsApplied ?? activeMinOdds).toFixed(2)} เช่น{' '}
                            <strong className="text-emerald-300">ต่อ ทีม 1 (-1.0 / -1.5)</strong> หรือ <strong className="text-emerald-300">Over 2.5</strong>
                          </span>
                        </div>
                      )}

                      <form
                        onSubmit={handleApplyLiveMarketOdds}
                        className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs"
                      >
                        <label className="text-[11px] text-slate-400 shrink-0">
                          ค่าน้ำจริงบน 1xBet:
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1.02"
                          max="50"
                          value={liveMarketOddsInput}
                          onChange={(e) => setLiveMarketOddsInput(e.target.value)}
                          placeholder="1.75"
                          className="w-24 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300 font-mono font-bold tabular-nums focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          type="submit"
                          disabled={isCalculatingConstructor}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 font-bold cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          อัปเดตค่าน้ำ
                        </button>
                        {workingConstructor.customOddsOverride && (
                          <button
                            type="button"
                            onClick={handleResetLiveMarketOdds}
                            disabled={isCalculatingConstructor}
                            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-[11px] cursor-pointer shrink-0"
                          >
                            รีเซ็ต
                          </button>
                        )}
                      </form>
                    </div>

                    {/* Interactive Virtual Duel Market Picker */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-300">เลือกตลาดดวล ทีม 1 vs ทีม 2</span>
                      </div>
                      <div className="flex items-center gap-1 overflow-x-auto pb-1">
                        {CONSTRUCTOR_MARKET_GROUPS.map((g) => (
                          <button
                            key={g.key}
                            onClick={() => setConstructorMarketGroup(g.key)}
                            className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                              constructorMarketGroup === g.key
                                ? 'bg-slate-800 text-emerald-300 font-bold'
                                : 'bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                        {filteredConstructorMarkets.map((mkt) => {
                          const isActive = mkt.id === workingConstructor.primaryMarket.id;
                          const isSkipped = Boolean(
                            mkt.isSkippedByMinOdds || mkt.odds < (workingConstructor.minOddsApplied ?? activeMinOdds)
                          );
                          return (
                            <button
                              key={mkt.id}
                              onClick={() => handleSelectConstructorMarket(mkt.id)}
                              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-500/15 border-emerald-400 text-white'
                                  : isSkipped
                                  ? 'bg-slate-950/50 border-slate-800/70 text-slate-500 hover:border-amber-500/40'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold truncate">{mkt.labelThai}</span>
                                <span
                                  className={`font-mono font-bold text-xs tabular-nums shrink-0 ${
                                    isSkipped ? 'text-amber-400/80' : 'text-emerald-400'
                                  }`}
                                >
                                  @{mkt.odds.toFixed(2)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 font-mono tabular-nums">
                                <span>เข้า {mkt.probability}%</span>
                                <span className={isSkipped ? 'text-rose-400 font-sans' : ''}>
                                  {isSkipped
                                    ? `ต่ำกว่า @${(workingConstructor.minOddsApplied ?? activeMinOdds).toFixed(2)}`
                                    : mkt.edgePercent >= 0
                                    ? `+${mkt.edgePercent}%`
                                    : `${mkt.edgePercent}%`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* How to place on 1xBet app */}
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-[11px] text-slate-300">
                      <div className="font-bold text-cyan-300">ขั้นตอนกดจริงบนแอป 1xBet:</div>
                      {workingConstructor.howToPlace1xBetThai.map((step, idx) => (
                        <div key={idx} className="leading-relaxed">
                          {idx + 1}. {step}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Stake Simulator */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>จำลองเงินลงทุน (บาท)</span>
                    <div className="flex items-center gap-1">
                      {[100, 500, 1000, 5000].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => setStakeAmount(amt)}
                          className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                            stakeAmount === amt
                              ? 'bg-emerald-400 text-slate-950 font-bold'
                              : 'bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {amt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="number"
                      min={10}
                      step={50}
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(Math.max(0, Number(e.target.value)))}
                      className="w-32 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono font-bold tabular-nums focus:outline-none focus:border-emerald-500"
                    />
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">รับคืนรวม (กำไรสุทธิ)</div>
                      <div className="text-base font-black font-mono text-amber-300 tabular-nums">
                        {workingConstructor?.isValid
                          ? `${Math.round(
                              stakeAmount * workingConstructor.primaryMarket.odds
                            ).toLocaleString()} บ. (+${Math.round(
                              stakeAmount * workingConstructor.primaryMarket.odds - stakeAmount
                            ).toLocaleString()})`
                          : '--'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleSaveConstructorSlip}
                    disabled={isSavingConstructor || !workingConstructor?.isValid}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    <Save className={`w-4 h-4 ${isSavingConstructor ? 'animate-spin' : ''}`} />
                    <span>
                      {isSavingConstructor
                        ? 'กำลังบันทึก ตัวสร้างเดิมพัน...'
                        : isConstructorDirty
                        ? 'บันทึก ทีม 1 vs ทีม 2 เป็นโพยหลัก (Telegram 06:30 / FB)'
                        : 'บันทึกเป็นโพยหลัก ตัวสร้างเดิมพัน แล้ว ✓'}
                    </span>
                  </button>

                  <button
                    onClick={handleSendConstructorToTelegram}
                    disabled={isSendingTelegram || isSavingConstructor || !workingConstructor?.isValid}
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    <Send className={`w-4 h-4 ${isSendingTelegram ? 'opacity-70' : ''}`} />
                    <span>
                      {isSendingTelegram
                        ? 'กำลังส่งโพยเข้า Telegram...'
                        : dayOffset === 2
                        ? 'ส่งโพยรอบมะรืน (+2 วัน) เข้า Telegram'
                        : dayOffset === 1
                        ? 'ส่งโพยวันถัดไป (+1 วัน) เข้า Telegram'
                        : 'ส่งโพยวันนี้เข้า Telegram'}
                    </span>
                  </button>

                  {dayOffset === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        onClick={() => onSwitchDay(1)}
                        disabled={isSwitchingDay}
                        className="py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-45"
                      >
                        <CalendarDays className="w-4 h-4" />
                        <span>{isSwitchingDay ? 'กำลังโหลด...' : 'โหลดรอบต่อไป (+1 วัน)'}</span>
                      </button>
                      <button
                        onClick={onSendNextDayToTelegram}
                        disabled={isSendingTelegram || isSwitchingDay}
                        className="py-2 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/40 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-45"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>ส่งรอบต่อไปเข้า Telegram</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => onSwitchDay(0)}
                      disabled={isSwitchingDay}
                      className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>กลับไปดูคู่วันนี้</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      onClick={handleCopyConstructorSlip}
                      disabled={!workingConstructor?.isValid}
                      className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-45"
                    >
                      {copiedConstructor ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>
                        {copiedConstructor ? 'คัดลอกโพยแล้ว!' : 'คัดลอกโพย 1xBet'}
                      </span>
                    </button>

                    {onDownloadSlip && (
                      <button
                        onClick={onDownloadSlip}
                        className="py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-4 h-4" />
                        <span>ดาวน์โหลดโพย (.txt)</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <button
                      onClick={onNavigateToFacebook}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sky-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Telegram</span>
                    </button>
                    <button
                      onClick={onNavigateToLive}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-rose-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Tv className="w-3.5 h-3.5" />
                      <span>ดู LIVE</span>
                    </button>
                    <button
                      onClick={onNavigateToPerformance}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>สถิติ 30 วัน</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* STICKY SAME-GAME 1xBET BET BUILDER SLIP */
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-extrabold text-white">สลิป 1xBet Bet Builder</h3>
                      <p className="text-[11px] text-slate-400">
                        {activeMatch?.homeTeam} vs {activeMatch?.awayTeam}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                    {isCalculating ? 'กำลังคำนวณ...' : `${workingSlip?.selectedLegs.length || 0} ขา`}
                  </span>
                </div>

                {/* Preset Switcher */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">
                    เลือกสูตรสำเร็จ 1xBet Bet Builder (หรือคลิกปรับขาเองด้านซ้าย)
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        { key: 'SAFE_SHIELD', label: 'Safe Shield', sub: '3 ขาเซฟตี้' },
                        { key: 'GOLDEN_CORE', label: 'Golden Core', sub: '4 ขาแนะนำ' },
                        { key: 'HIGH_VALUE', label: 'Sniper High', sub: '4 ขาคูณสูง' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.key}
                        onClick={() => handleApplyPreset(p.key)}
                        className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          activePreset === p.key
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="font-bold text-[11px] truncate">{p.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">{p.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Legs */}
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {workingSlip && workingSlip.selectedLegs.length > 0 ? (
                    workingSlip.selectedLegs.map((leg, idx) => (
                      <div
                        key={leg.id}
                        className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">
                            {idx + 1}. {leg.labelThai}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {leg.oneXBetMarketName} · เข้า {leg.probability}%
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-emerald-400 tabular-nums">
                            @{leg.odds.toFixed(2)}
                          </span>
                          <button
                            onClick={() => handleToggleLeg(leg)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="ลบขานี้ออก"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                      เลือกอย่างน้อย 2 ตลาดจากรายการด้านซ้ายเพื่อสร้างบิล Bet Builder
                    </div>
                  )}
                </div>

                {workingSlip && workingSlip.conflicts.length > 0 && (
                  <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>{workingSlip.conflicts.join(' · ')}</div>
                  </div>
                )}

                {workingSlip && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-slate-400">ราคารวม 1xBet Bet Builder</div>
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                          คูณดิบ @{workingSlip.rawProductOdds.toFixed(2)} × สหสัมพันธ์{' '}
                          {workingSlip.correlationFactor.toFixed(2)}x
                        </div>
                      </div>
                      <div className="text-3xl font-black font-mono text-emerald-400 tabular-nums">
                        @{workingSlip.combinedOdds.toFixed(2)}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">โอกาสเข้าเป้า</div>
                        <div className="font-mono font-bold text-white tabular-nums">
                          {workingSlip.estimatedHitProb}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">จุดคุ้มทุน</div>
                        <div className="font-mono font-bold text-slate-300 tabular-nums">
                          {workingSlip.breakEvenRate}%
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Edge</div>
                        <div
                          className={`font-mono font-bold tabular-nums ${
                            workingSlip.edgePercent >= 0 ? 'text-amber-300' : 'text-rose-400'
                          }`}
                        >
                          {workingSlip.edgePercent >= 0
                            ? `+${workingSlip.edgePercent}%`
                            : `${workingSlip.edgePercent}%`}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stake & Payout Simulator */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>จำลองเงินลงทุน (บาท)</span>
                    <div className="flex items-center gap-1">
                      {[100, 500, 1000, 5000].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => setStakeAmount(amt)}
                          className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                            stakeAmount === amt
                              ? 'bg-emerald-400 text-slate-950 font-bold'
                              : 'bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {amt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="number"
                      min={10}
                      step={50}
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(Math.max(0, Number(e.target.value)))}
                      className="w-32 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono font-bold tabular-nums focus:outline-none focus:border-emerald-500"
                    />
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">รับคืนรวม (กำไรสุทธิ)</div>
                      <div className="text-base font-black font-mono text-amber-300 tabular-nums">
                        {workingSlip
                          ? `${Math.round(stakeAmount * workingSlip.combinedOdds).toLocaleString()} บ. (+${Math.round(
                              stakeAmount * workingSlip.combinedOdds - stakeAmount
                            ).toLocaleString()})`
                          : '--'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleSaveAsActiveSlip}
                    disabled={isSavingSlip || !workingSlip?.isValid}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    <Save className={`w-4 h-4 ${isSavingSlip ? 'animate-spin' : ''}`} />
                    <span>
                      {isSavingSlip
                        ? 'กำลังบันทึกบิลหลัก...'
                        : isDirtyVsServer
                        ? 'บันทึกบิลนี้เป็นโพยหลัก (Sync Telegram 06:30 / FB)'
                        : 'บันทึกบิลเป็นโพยหลักประจำวันแล้ว ✓'}
                    </span>
                  </button>

                  <button
                    onClick={handleSendSameGameToTelegram}
                    disabled={isSendingTelegram || isSavingSlip || !workingSlip?.isValid}
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    <Send className={`w-4 h-4 ${isSendingTelegram ? 'opacity-70' : ''}`} />
                    <span>
                      {isSendingTelegram
                        ? 'กำลังส่งโพยเข้า Telegram...'
                        : dayOffset === 2
                        ? 'ส่งโพยรอบมะรืน (+2 วัน) เข้า Telegram'
                        : dayOffset === 1
                        ? 'ส่งโพยวันถัดไป (+1 วัน) เข้า Telegram'
                        : 'ส่งโพยวันนี้เข้า Telegram'}
                    </span>
                  </button>

                  {dayOffset === 0 && (
                    <button
                      onClick={onSendNextDayToTelegram}
                      disabled={isSendingTelegram || isSwitchingDay}
                      className="w-full py-2 px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/40 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>ส่งข้อมูลวันถัดไป (+1 วัน) เข้า Telegram</span>
                    </button>
                  )}

                  <button
                    onClick={handleCopySlip}
                    disabled={!workingSlip?.isValid}
                    className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    {copiedSlip ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedSlip ? 'คัดลอกโพย Bet Builder เรียบร้อย!' : 'คัดลอกโพย 1xBet Bet Builder'}</span>
                  </button>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <button
                      onClick={onNavigateToFacebook}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sky-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Telegram</span>
                    </button>
                    <button
                      onClick={onNavigateToLive}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-rose-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Tv className="w-3.5 h-3.5" />
                      <span>ดู LIVE</span>
                    </button>
                    <button
                      onClick={onNavigateToPerformance}
                      className="py-2 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 font-medium cursor-pointer flex items-center justify-center gap-1"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>สถิติ 30 วัน</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Custom Real 1xBet Match Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">
                เพิ่มคู่แข่งขันจริงจาก 1xBet เพื่อเข้าตัวสร้างเดิมพัน
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCustomMatch} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">รายการแข่งขัน (League)</label>
                <input
                  type="text"
                  value={customLeague}
                  onChange={(e) => setCustomLeague(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">ทีมเหย้า (Home)</label>
                  <input
                    type="text"
                    value={customHome}
                    onChange={(e) => setCustomHome(e.target.value)}
                    placeholder="เช่น Manchester City"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">ทีมเยือน (Away)</label>
                  <input
                    type="text"
                    value={customAway}
                    onChange={(e) => setCustomAway(e.target.value)}
                    placeholder="เช่น Bradford City"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">เส้น HDP 1xBet</label>
                  <input
                    type="text"
                    value={customHdpLine}
                    onChange={(e) => setCustomHdpLine(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">ค่าน้ำ HDP</label>
                  <input
                    type="number"
                    step="0.01"
                    value={customHdpOdds}
                    onChange={(e) => setCustomHdpOdds(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">ค่าน้ำทีมต่อชนะ</label>
                  <input
                    type="number"
                    step="0.01"
                    value={customWinOdds}
                    onChange={(e) => setCustomWinOdds(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">xG ทีมเหย้าคาดการณ์</label>
                  <input
                    type="number"
                    step="0.05"
                    value={customHomexG}
                    onChange={(e) => setCustomHomexG(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">xG ทีมเยือนคาดการณ์</label>
                  <input
                    type="number"
                    step="0.05"
                    value={customAwayxG}
                    onChange={(e) => setCustomAwayxG(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isAddingMatch}
                  className="px-5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold cursor-pointer disabled:opacity-50"
                >
                  {isAddingMatch ? 'กำลังเพิ่มคู่...' : 'เพิ่มคู่ลงตาราง 1xBet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
