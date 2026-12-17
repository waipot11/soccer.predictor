export interface ConvergenceFactor {
  id: string;
  name: string;
  englishName: string;
  score: number;
  threshold: number;
  isPassed: boolean;
  weight: string;
  detail: string;
}

export interface CorrectScoreMatrixItem {
  score: string;
  probability: number;
  odds: number;
  isPrimary: boolean;
  isSecondaryHedge?: boolean;
}

export interface ConsensusInstitute {
  id: string;
  name: string;
  shortName: string;
  country: string;
  flag: string;
  coreMetric: string;
  metricValue: string;
  analysisCategory: 'TACTICAL' | 'XG_MODEL' | 'MARKET_LIQUIDITY' | 'SQUAD_FITNESS' | 'AI_SIMULATION';
  predictedScore: string;
  agreementScore: number;
  threshold: number;
  isPassed: boolean;
  keyInsight: string;
  tier?: 'GLOBAL_TIER1' | 'SPECIALIST_QUANT' | 'SPORTS_ACADEMIA' | 'MARKET_INSIDERS';
}

export interface TacticalAnalysis {
  homeFormation: string;
  awayFormation: string;
  homePpda: number;
  awayPpda: number;
  fieldTiltPercent: number;
  openPlayXg: { home: number; away: number };
  setPieceXg: { home: number; away: number };
  refereeProfile: {
    name: string;
    avgYellows?: number;
    penaltyFreq?: string;
  };
  varianceRiskRating: 'ULTRA_LOW' | 'LOW' | 'MODERATE';
  varianceAuditNotes: string;
  timeLockVerification?: string;
  expectedCorners?: { home: number; away: number; total: number };
  expectedYellowCards?: { home: number; away: number; total: number };
  expectedShotsOnTarget?: { home: number; away: number; total: number };
}

export type MatchStatus = 'UPCOMING' | 'LIVE' | 'FINISHED' | 'POSTPONED';

// --- 1XBET BET BUILDER TYPES ---

export type BetBuilderCategory =
  | 'RESULT_DC'
  | 'ASIAN_HDP'
  | 'TOTAL_GOALS'
  | 'TEAM_GOALS'
  | 'BTTS'
  | 'CORNERS'
  | 'CARDS_SHOTS';

export type BetBuilderPresetKey = 'SAFE_SHIELD' | 'GOLDEN_CORE' | 'HIGH_VALUE' | 'CUSTOM';

export type BetBuilderCorrelationTag =
  | 'DOMINANCE'
  | 'HIGH_TEMPO'
  | 'CLEAN_SHEET'
  | 'DISCIPLINE'
  | 'FIRST_HALF';

export interface BetBuilderLeg {
  id: string;
  category: BetBuilderCategory;
  categoryLabelThai: string;
  conflictGroup: string;
  oneXBetMarketName: string;
  selection: string;
  labelThai: string;
  odds: number;
  probability: number;
  correlationTag: BetBuilderCorrelationTag;
  rationaleThai: string;
  isRecommendedCore?: boolean;
}

export interface BetBuilderEvaluation {
  presetKey: BetBuilderPresetKey;
  presetLabelThai: string;
  selectedLegs: BetBuilderLeg[];
  rawProductOdds: number;
  correlationFactor: number;
  combinedOdds: number;
  estimatedHitProb: number;
  breakEvenRate: number;
  edgePercent: number;
  correlationNoteThai: string;
  conflicts: string[];
  isValid: boolean;
}

export interface BetBuilderPresets {
  SAFE_SHIELD: BetBuilderEvaluation;
  GOLDEN_CORE: BetBuilderEvaluation;
  HIGH_VALUE: BetBuilderEvaluation;
}

// --- 1XBET BET CONSTRUCTOR (ตัวสร้างเดิมพัน: ทีม 1 VS ทีม 2) ---
export interface BetConstructorFilterConfig {
  minOdds: number;
  majorLeaguesOnly: boolean;
}

export interface BetConstructorTeamSlot {
  slotId: string;
  matchId: string;
  teamName: string;
  opponentName: string;
  side: 'HOME' | 'AWAY';
  league: string;
  leagueSlug?: string;
  isMajorLeague?: boolean;
  leagueFlag: string;
  kickOffTime: string;
  expectedGoals: number;
  teamWinOdds: number;
  impliedWinProb?: number;
  impliedScoreProb?: number;
  hdpSpreadAbs?: number;
  form: string[];
}

export interface BetConstructorMarketOption {
  id: string;
  marketGroup: '1X2' | 'DOUBLE_CHANCE' | 'ASIAN_HDP' | 'TOTAL_GOALS';
  marketLabelThai: string;
  selection: string;
  labelThai: string;
  odds: number;
  probability: number;
  breakEvenRate: number;
  edgePercent: number;
  isRecommended?: boolean;
  isLowYieldWarning?: boolean;
  isSkippedByMinOdds?: boolean;
}

export type BetConstructorPresetKey = '1V1_DUEL' | '2V2_SUPER98' | '3V3_FORTRESS' | 'CUSTOM';

export interface BetConstructorEvaluation {
  presetKey: BetConstructorPresetKey;
  presetLabelThai: string;
  team1: BetConstructorTeamSlot[];
  team2: BetConstructorTeamSlot[];
  team1TotalXg: number;
  team2TotalXg: number;
  expectedVirtualScore: string;
  primaryMarket: BetConstructorMarketOption;
  allMarkets: BetConstructorMarketOption[];
  consensusRate: number;
  conflicts: string[];
  isValid: boolean;
  howToPlace1xBetThai: string[];
  customOddsOverride?: number;
  minOddsApplied?: number;
  majorLeaguesOnlyApplied?: boolean;
  usedSecondaryLeagueFallback?: boolean;
  isOcrSource?: boolean;
  selectionReasonThai?: string;
  skippedAllByMinOdds?: boolean;
}

export interface BetConstructorPresets {
  '1V1_DUEL': BetConstructorEvaluation;
  '2V2_SUPER98': BetConstructorEvaluation;
  '3V3_FORTRESS': BetConstructorEvaluation;
}

export interface PastMatchAudit {
  id: string;
  matchId: string;
  matchDate: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  predictedScore: string;
  actualScore: string;
  resultStatus: 'WON' | 'LOST' | 'HEDGE_HIT';
  auditReason: string;
}

export interface MatchFixture {
  id: string;
  league: string;
  leagueSlug?: string;
  isMajorLeague?: boolean;
  leagueFlag: string;
  homeTeam: string;
  awayTeam: string;
  kickOffTime: string;
  stadium: string;
  matchStatus: MatchStatus;
  actualScore?: string;
  actualResult?: 'WIN' | 'LOSS' | 'VOID' | 'PENDING';
  h2hSummary: string;
  homeForm: string[];
  awayForm: string[];
  homexG: number;
  awayxG: number;
  keyInjuries: string;
  recommendedPick: string;
  marketType: string;
  individualWinProbability: number;
  decimalOdds: number;
  aiRationale: string;
  riskRating: 'Ultra-Low' | 'Low' | 'Moderate';
  isRealGrounding?: boolean;

  predictedExactScore: string;
  secondaryExactScore?: string;
  exactScoreOdds: number;
  secondaryOdds?: number;
  convergenceRate: number;
  poissonPrimaryProb: number;
  convergenceFactors: ConvergenceFactor[];
  scoreMatrix: CorrectScoreMatrixItem[];

  consensusAgreementRate: number;
  consensusInstitutes: ConsensusInstitute[];
  isConsensusPassed: boolean;
  superGoldenSealNumber: string;

  oneXBetVerified?: {
    isCrossChecked: boolean;
    kickOffDisplay1xBet: string;
    marketName: string;
    exactScoresOdds1xBet: { score: string; odds: number }[];
    verificationNote: string;
  };

  x2Odds1xBet?: number;
  x2EstimatedOdds?: number;
  x2EstimatedProb?: number;
  x2BreakEvenRate?: number;
  isValueX2Qualified?: boolean;
  hdpLine1xBet?: string;
  hdpOdds1xBet?: number;
  hdpEstimatedOdds?: number;
  hdpEstimatedProb?: number;
  hdpBreakEvenRate?: number;
  hdpEdgePercent?: number;
  isValueHdpQualified?: boolean;

  homeWinOdds1xBet?: number;
  drawOdds1xBet?: number;
  awayWinOdds1xBet?: number;

  // Bet Builder Catalog & Active Slip for this match
  betBuilderCatalog?: BetBuilderLeg[];
  betBuilderPresets?: BetBuilderPresets;
  activeBetBuilder?: BetBuilderEvaluation;

  tacticalAnalysis?: TacticalAnalysis;
}

export interface CorrectScoreTip {
  tipId: string;
  date: string;
  selectedMatch: MatchFixture;
  qualifiedPool: MatchFixture[];
  primaryScore: string;
  secondaryScore: string;
  primaryOdds: number;
  secondaryOdds: number;
  overallConvergenceRate: number;
  confidenceScore: number;
  earliestKickOff: string;
  autoPostScheduledTime: string;
  isAutoPosted: boolean;
  postedAt?: string;
  fbPostId?: string;
  summaryThai: string;
  isRealMatchSchedule: boolean;
  dataSource: string;

  // Primary Bet Builder Slip & 1xBet Bet Constructor (ทีม 1 vs ทีม 2) attached to Tip
  betBuilderSlip?: BetBuilderEvaluation;
  betBuilderCatalog?: BetBuilderLeg[];
  betBuilderPresets?: BetBuilderPresets;
  betConstructor?: BetConstructorEvaluation;
  betConstructorPresets?: BetConstructorPresets;

  safeBankerPick?: {
    team?: string;
    selection?: string;
    market?: string;
    odds: number;
    winProbability?: number;
    rationale?: string;
    coverage?: number;
  };
  dualScoreCoverage?: number;
  hedgingRatio?: {
    primaryStakePercent: number;
    secondaryStakePercent: number;
    primaryReturnOn1000: number;
    secondaryReturnOn1000: number;
  };
  todayDayLabel?: string;

  consensusAgreementRate: number;
  consensusInstitutes: ConsensusInstitute[];
  superGoldenSlipTitle: string;
  superGoldenSlipSubtitle: string;
  certifiedStampDate: string;

  matchStatus: MatchStatus;
  isUpcomingLocked: boolean;
  minutesUntilKickoff: number;
  verificationSource?: 'VERIFIED_CATALOG' | 'GEMINI_GOOGLE_SEARCH' | 'MANUAL_VERIFIED' | 'NEEDS_LIVE_SYNC';
  verificationNote?: string;

  marketRecommendations?: {
    x2Pick: string;
    x2Odds: number;
    x2OddsDisplay?: string;
    isVerified1xBetQuote?: boolean;
    x2Prob: number;
    x2BreakEvenWinRate: number;
    isValueX2Qualified: boolean;
    x2FilterNote: string;
    handicapPick: string;
    handicapOdds: number;
    handicapLine?: string;
    handicapProb: number;
    handicapBreakEvenWinRate?: number;
    handicapEdgePercent?: number;
    isVerified1xBetHdp?: boolean;
    isValueHdpQualified?: boolean;
    hdpFilterNote?: string;
    overScorePick: string;
    overScoreOdds: number;
    overScoreProb: number;
    over15Pick?: string;
    over15Odds?: number;
    over15Prob?: number;
  };

  strategyAuditInsight?: {
    missedConsecutiveDays: number;
    reasoning: string;
    bankerWinRatePast3Days: number;
    exactScoreWinRatePast3Days: number;
    actionTaken: string;
  };
  dutchedThreeScores?: {
    scores: Array<{
      score: string;
      odds: number;
      stakeRatio?: number;
      allocationPercent?: number;
      returnOn1000?: number;
      returnAmount?: number;
    }>;
    totalCoverage?: number;
    totalCoveragePercent?: number;
    combinedOddsEquivalent?: number;
    rationale?: string;
  };

  dailyReleaseInfo?: {
    scheduledReleaseTimeThai: string;
    releasedAtThai: string;
    nextReleaseTimeThai: string;
    hoursUntilNextRelease: number;
    minutesUntilNextRelease: number;
    isFreshDailyRelease: boolean;
    autoRolloverRules: string;
  };
}

export interface AccumulatorTicket {
  ticketId: string;
  date: string;
  status: 'PENDING' | 'POSTED_TO_FACEBOOK' | 'WON' | 'IN_PROGRESS';
  matches: MatchFixture[];
  combinedOdds: number;
  compoundProbability: number;
  earliestKickOff: string;
  autoPostScheduledTime: string;
  isAutoPosted: boolean;
  postedAt?: string;
  fbPostId?: string;
  summaryThai: string;
  confidenceScore: number;
  isRealMatchSchedule?: boolean;
  dataSource?: string;
  isUltraSafeOptimized?: boolean;
  safetyScore?: number;
  correctScoreTip?: CorrectScoreTip;
}

export interface FacebookConfig {
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  autoPostLeadHours: number;
  isEnabled: boolean;
  hashtags: string[];
  customFooter: string;
  notifyOnSuccess: boolean;
}

export interface PostLog {
  id: string;
  timestamp: string;
  triggerType: 'AUTOMATIC_SCHEDULER' | 'MANUAL_DISPATCH';
  ticketId: string;
  status: 'SUCCESS' | 'FAILED';
  pageId: string;
  fbPostId: string;
  leadTimeHours: number;
  postContent: string;
  apiResponseMsg: string;
}

// --- TELEGRAM BOT 06:30 AM THAI TIME DAILY NOTIFICATION TYPES ---

export interface TelegramDiagnostics {
  code: 'SENT_TODAY' | 'WAITING' | 'MISSING_CREDENTIALS' | 'NEEDS_LIVE_SYNC' | 'TELEGRAM_API_ERROR' | 'DISABLED';
  hostingPlatform?: 'VERCEL' | 'RENDER' | 'LOCAL_NODE';
  hasKvStore?: boolean;
  isSentTodayReal: boolean;
  hasBotToken: boolean;
  hasChatId: boolean;
  hasWebhook: boolean;
  credentialsSource: 'SERVER_ENV' | 'RENDER_ENV' | 'LOCAL_FILE_STATE' | 'NONE';
  isEphemeralDataDir: boolean;
  isPastScheduledTimeThai: boolean;
  currentTimeThai: string;
  scheduledTimeThai: string;
  lastSentAt?: string;
  lastSentDateKey?: string;
  lastErrorDetail?: string;
  reasonThai: string;
  actionStepsThai: string[];
}

export type SupportedDayOffset = 0 | 1 | 2;

export interface ActiveSyncedRoundInfo {
  activeDayOffset: SupportedDayOffset;
  activeDateKey: string;
  lastSyncedAt: string;
  lastSyncedBy: 'TELEGRAM' | 'WEB' | 'CRON';
  summaryLabelThai?: string;
  sourceType?: 'SCHEDULE' | 'OCR_SCREENSHOT';
  ocrMatchCount?: number;
}

export interface ServerEnvStatus {
  hasEnvBotToken: boolean;
  hasEnvChatId: boolean;
  hasEnvWebhookUrl: boolean;
  hasEnvGeminiKey: boolean;
  hasEnvFootballApiKey: boolean;
  hasKvStore: boolean;
  botTokenMasked?: string;
  chatIdDisplay?: string;
}

export interface TelegramNotificationConfig {
  isEnabled: boolean;
  sendTimeThai: string;
  botToken: string;
  chatId: string;
  customWebhookUrl?: string;
  includeMarketComparison: boolean;
  lastSentDateKey: string;
  lastSentAt?: string;
  lastRealSentDateKey?: string;
  lastSimulatedDateKey?: string;
  lastBlockedAlertDateKey?: string;
  lastBlockedReason?: string;
  lastErrorDetail?: string;
  lastReminderDateKey?: string;
  lastReminderAt?: string;
}

export interface TelegramNotificationLog {
  id: string;
  timestamp: string;
  dateKey: string;
  triggerType: 'DAILY_0630_CRON' | 'MANUAL_TEST' | 'UPTIMEROBOT_CRON' | 'TOTO_REMINDER_1H';
  status: 'SUCCESS' | 'SIMULATED' | 'FAILED';
  chatId: string;
  matchTitle: string;
  messagePreview: string;
  apiResponseMsg: string;
}

// --- 1-MONTH BET BUILDER & MARKET COMPARISON TYPES ---

export type MarketStrategyKey = 'X2_DC' | 'HANDICAP' | 'OVER_SCORE' | 'DUTCHING_3SCORE' | 'CORRECT_SCORE';

export interface MarketStrategyOutcome {
  pick: string;
  odds: number;
  result: 'WIN' | 'HALF_WIN' | 'PUSH' | 'HALF_LOSS' | 'LOSS';
  profitOn1000: number;
}

export interface MonthlyBacktestMatch {
  id: string;
  date: string;
  isoDate: string;
  league: string;
  leagueFlag: string;
  homeTeam: string;
  awayTeam: string;
  actualScore: string;
  x2Outcome: MarketStrategyOutcome;
  handicapOutcome: MarketStrategyOutcome;
  overScoreOutcome: MarketStrategyOutcome;
  dutchingOutcome: MarketStrategyOutcome;
  correctScoreOutcome: MarketStrategyOutcome;
}

export interface MarketStrategySummary {
  key: MarketStrategyKey;
  labelThai: string;
  shortLabel: string;
  descriptionThai: string;
  totalMatches: number;
  wins: number;
  pushes: number;
  losses: number;
  winRatePercent: number;
  avgOdds: number;
  netProfitOn1000PerMatch: number;
  roiPercent: number;
  maxLosingStreak: number;
  riskLevel: 'ULTRA_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';
  riskLabelThai: string;
  efficiencyScore: number;
  recommendedAllocationPercent: number;
  isTopWinRate?: boolean;
  isBestRiskReward?: boolean;
}

export interface MonthlyMarketTimelinePoint {
  dayIndex: number;
  date: string;
  matchLabel: string;
  x2Profit: number;
  handicapProfit: number;
  overScoreProfit: number;
  dutchingProfit: number;
  correctScoreProfit: number;
}

export interface MonthlyMarketComparisonData {
  periodLabelThai: string;
  totalMatchesEvaluated: number;
  summaries: MarketStrategySummary[];
  cumulativeProfitTimeline: MonthlyMarketTimelinePoint[];
  matches: MonthlyBacktestMatch[];
  optimalPortfolio: {
    title: string;
    rationaleThai: string;
    expectedMonthlyWinRate: number;
    expectedMonthlyRoi: number;
    allocations: Array<{
      marketKey: MarketStrategyKey;
      label: string;
      percent: number;
      roleThai: string;
    }>;
  };
}

export interface RealMatchRecord {
  id: string;
  date: string;
  ticketId: string;
  matchIndex: number;
  league: string;
  leagueFlag: string;
  homeTeam: string;
  awayTeam: string;
  pick: string;
  odds: number;
  predictedWinRate: number;
  actualScore: string;
  actualResult: 'WIN' | 'LOSS' | 'VOID' | 'PENDING';
  profitUnits: number;
}

export interface RollingTimelinePoint {
  matchIndex: number;
  label: string;
  shortName: string;
  date: string;
  league: string;
  actualResult: 'WIN' | 'LOSS' | 'VOID' | 'PENDING';
  odds: number;
  winRate: number;
  targetThreshold: number;
  resultText: string;
}

export interface LeagueBreakdownItem {
  league: string;
  flag: string;
  totalMatches: number;
  wonMatches: number;
  winRate: number;
}

export interface RealWinStats {
  totalMatches: number;
  wonMatches: number;
  lostMatches: number;
  realLegWinRate: number;
  currentStreak: number;
  maxStreak: number;
  trebleSweepRate: number;
  wonTickets: number;
  totalTickets: number;
  totalNetProfit: number;
  rollingTimeline: RollingTimelinePoint[];
  leagueBreakdown: LeagueBreakdownItem[];
}

// --- LIVE SPORTS BROADCAST & TRACKER TYPES ---

export interface LiveCommentaryItem {
  id: string;
  minute: number;
  type: 'GOAL' | 'CHANCE' | 'YELLOW_CARD' | 'RED_CARD' | 'SUB' | 'VAR' | 'WHISTLE';
  text: string;
  team?: string;
  player?: string;
}

export interface LiveChatMessage {
  id: string;
  userName: string;
  userBadge: 'VIP Gold' | 'สมาชิกพรีเมียม' | 'กูรูสถิติ' | 'แอดมินระบบ';
  avatarBg: string;
  message: string;
  timestamp: string;
  likes?: number;
}

export interface LiveChannel {
  id: string;
  channelNumber: number;
  name: string;
  league: string;
  leagueFlag: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  minute: number;
  status: 'LIVE' | 'HALFTIME' | 'UPCOMING' | 'FULLTIME';
  streamQuality: '1080p60 HD' | '720p HD' | '4K UHD';
  isGoldenSlipMatch: boolean;
  predictedScore: string;
  goldenSlipStatus: 'ON_TRACK' | 'HEDGE_ACTIVE' | 'PENDING';
  possession: { home: number; away: number };
  shotsOnTarget: { home: number; away: number };
  corners: { home: number; away: number };
  xgLive: { home: number; away: number };
  dangerousAttacks: { home: number; away: number };
  currentAttackingTeam: 'HOME' | 'AWAY' | 'MIDFIELD';
  commentary: LiveCommentaryItem[];
  videoUrl?: string;
  customEmbedUrl?: string;
  streamSourceType?: 'VIDEO' | 'EMBED' | 'RADAR';
  kickoffTime?: string;
}

export interface RandomPickOneXBetCriteria {
  requireQuarterLine: boolean;
  maxAbsHdpLine: number;
  minHdpOdds: number;
  maxHdpOdds: number;
  minEdgePercent: number;
  requireConsensus98: boolean;
}

export interface OneXBetFilterReport {
  criteriaUsed: RandomPickOneXBetCriteria;
  totalEvaluated: number;
  qualifiedCount: number;
  qualifiedIds: string[];
  excludedDetails: {
    matchId: string;
    matchLabel: string;
    hdpLine: string;
    hdpOdds: number;
    edgePercent: number;
    reasonThai: string;
  }[];
  fallbackUsed: boolean;
}

// --- TELEGRAM & WEB WIN/LOSS TRACKER TYPES ---
export type BetTrackStatus = 'PENDING' | 'WIN' | 'LOSS' | 'VOID';
export type BetTrackSourceType = 'OCR_SCREENSHOT' | 'SCHEDULE' | 'CRON' | 'MANUAL';
export type BetTrackStrategyTier = 'SAFE' | 'VALUE' | 'STANDARD';

export interface BetTrackTeamFixtureRef {
  teamName: string;
  opponentName: string;
  side: 'HOME' | 'AWAY';
  kickOffTime?: string;
}

export interface BetTrackRecord {
  betId: string;
  strategyTier?: BetTrackStrategyTier;
  pairedBetId?: string;
  dateKey: string;
  createdAt: string;
  settledAt?: string;
  settledBy?: 'TELEGRAM' | 'WEB' | 'AUTO_CRON';
  settledScoreSummary?: string;
  matchupSummary: string;
  team1Names: string[];
  team2Names: string[];
  team1Fixtures?: BetTrackTeamFixtureRef[];
  team2Fixtures?: BetTrackTeamFixtureRef[];
  marketId?: string;
  marketLabelThai: string;
  presetLabelThai?: string;
  odds: number;
  expectedHitProb?: number;
  sourceType: BetTrackSourceType;
  status: BetTrackStatus;
  profitUnits: number;
  telegramChatId?: string;
  telegramMessageId?: number;
  telegramMessageHtml?: string;
}

export interface WinLossPeriodStats {
  labelThai: string;
  totalBets: number;
  settledBets: number;
  decidedBets: number;
  pendingBets: number;
  wins: number;
  losses: number;
  voids: number;
  winRatePercent: number;
  avgOdds: number;
  breakEvenPercent: number;
  netUnits: number;
  roiPercent: number;
}

export interface WinLossDailyBucket {
  dateKey: string;
  shortDateThai: string;
  wins: number;
  losses: number;
  voids: number;
  pending: number;
  netUnits: number;
}

export interface WinLossTrackerSummary {
  weekly: WinLossPeriodStats;
  allTime: WinLossPeriodStats;
  dailySeries: WinLossDailyBucket[];
  recentRecords: BetTrackRecord[];
  currentStreak: number;
}

