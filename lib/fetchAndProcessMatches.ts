import fs from 'fs';
import path from 'path';
import type {
  ActiveSyncedRoundInfo,
  MatchFixture,
  CorrectScoreTip,
  AccumulatorTicket,
  ServerEnvStatus,
  SupportedDayOffset,
} from '../src/types.js';

export type { SupportedDayOffset };

export interface ThaiBettingDateSummary {
  dateKey: string;
  yearCE: number;
  monthIndex: number;
  dayOfMonth: number;
  dayOfWeekNameThai: string;
  shortThaiDateString: string;
  fullThaiDateString: string;
}

export interface ServerEnvConfig {
  telegramBotToken: string;
  telegramChatId: string;
  telegramWebhookUrl: string;
  geminiApiKey: string;
  footballApiKey: string;
  kvRestUrl: string;
  kvRestToken: string;
  cronSecret: string;
  hasKvStore: boolean;
  hasEnvBotToken: boolean;
  hasEnvChatId: boolean;
  hasEnvWebhookUrl: boolean;
  hasEnvGeminiKey: boolean;
  hasEnvFootballApiKey: boolean;
}

export interface FetchAndProcessOptions {
  forceRefresh?: boolean;
  skipLiveSync?: boolean;
  syncActiveRound?: boolean;
  bypassOcrLock?: boolean;
  triggeredBy?: 'TELEGRAM' | 'WEB' | 'CRON';
}

export interface ProcessedRoundResult {
  dayOffset: SupportedDayOffset;
  thaiInfo: ThaiBettingDateSummary;
  matches: MatchFixture[];
  pool: MatchFixture[];
  tip: CorrectScoreTip;
  accumulator: AccumulatorTicket;
  reserves: MatchFixture[];
  verificationSource: 'VERIFIED_CATALOG' | 'GEMINI_GOOGLE_SEARCH' | 'MANUAL_VERIFIED' | 'NEEDS_LIVE_SYNC';
  verificationNote: string;
  fetchedAt: string;
  activeSyncedRound: ActiveSyncedRoundInfo;
}

export interface MatchSyncAdapter {
  resolveRound: (
    dayOffset: SupportedDayOffset,
    options: FetchAndProcessOptions
  ) => Promise<ProcessedRoundResult>;
}

export function parseDayOffset(val: unknown): SupportedDayOffset {
  const num = Number(val);
  if (num === 1) return 1;
  if (num === 2) return 2;
  return 0;
}

export function maskSecret(value: string): string {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function resolveServerEnv(): ServerEnvConfig {
  const telegramBotToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const telegramChatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();
  const telegramWebhookUrl = String(process.env.TELEGRAM_WEBHOOK_URL || '').trim();
  const rawGeminiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const geminiApiKey = rawGeminiKey && rawGeminiKey !== 'MY_GEMINI_API_KEY' ? rawGeminiKey : '';
  const footballApiKey = String(process.env.FOOTBALL_API_KEY || '').trim();
  const kvRestUrl = String(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const kvRestToken = String(process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  const cronSecret = String(process.env.CRON_SECRET || '').trim();

  return {
    telegramBotToken,
    telegramChatId,
    telegramWebhookUrl,
    geminiApiKey,
    footballApiKey,
    kvRestUrl,
    kvRestToken,
    cronSecret,
    hasKvStore: Boolean(kvRestUrl && kvRestToken),
    hasEnvBotToken: Boolean(telegramBotToken),
    hasEnvChatId: Boolean(telegramChatId),
    hasEnvWebhookUrl: Boolean(telegramWebhookUrl),
    hasEnvGeminiKey: Boolean(geminiApiKey),
    hasEnvFootballApiKey: Boolean(footballApiKey),
  };
}

export function buildServerEnvStatus(fallbackChatId?: string): ServerEnvStatus {
  const env = resolveServerEnv();
  return {
    hasEnvBotToken: env.hasEnvBotToken,
    hasEnvChatId: env.hasEnvChatId,
    hasEnvWebhookUrl: env.hasEnvWebhookUrl,
    hasEnvGeminiKey: env.hasEnvGeminiKey,
    hasEnvFootballApiKey: env.hasEnvFootballApiKey,
    hasKvStore: env.hasKvStore,
    botTokenMasked: env.hasEnvBotToken ? maskSecret(env.telegramBotToken) : undefined,
    chatIdDisplay: env.telegramChatId || (fallbackChatId ? maskSecret(fallbackChatId) : undefined),
  };
}

export interface FootballApiExternalFixture {
  fixtureId: number;
  leagueName: string;
  leagueCountry: string;
  homeTeam: string;
  awayTeam: string;
  kickOffIso: string;
  venue: string;
  statusShort: string;
}

/**
 * Optional supplemental fixture enrichment from API-Football (v3.football.api-sports.io)
 * when FOOTBALL_API_KEY is configured in process.env. Never throws if key is absent.
 */
export async function fetchAdditionalFixturesFromFootballApi(
  dateIso: string,
  footballApiKey: string
): Promise<FootballApiExternalFixture[]> {
  const key = String(footballApiKey || '').trim();
  if (!key) return [];
  try {
    const resp = await fetch(
      `https://v3.football.api-sports.io/fixtures?date=${encodeURIComponent(dateIso)}&timezone=Asia/Bangkok`,
      {
        headers: {
          'x-apisports-key': key,
          'User-Agent': 'KickAI/2.0',
        },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!resp.ok) return [];
    const json: any = await resp.json().catch(() => null);
    const list: any[] = Array.isArray(json?.response) ? json.response : [];
    return list
      .filter((item) => item?.teams?.home?.name && item?.teams?.away?.name && item?.fixture?.date)
      .slice(0, 24)
      .map((item) => ({
        fixtureId: Number(item.fixture?.id) || 0,
        leagueName: String(item.league?.name || 'Football'),
        leagueCountry: String(item.league?.country || ''),
        homeTeam: String(item.teams.home.name),
        awayTeam: String(item.teams.away.name),
        kickOffIso: String(item.fixture.date),
        venue: String(item.fixture?.venue?.name || ''),
        statusShort: String(item.fixture?.status?.short || 'NS'),
      }));
  } catch {
    return [];
  }
}

let registeredAdapter: MatchSyncAdapter | null = null;

export function registerMatchSyncAdapter(adapter: MatchSyncAdapter): void {
  registeredAdapter = adapter;
}

/**
 * Persist fallback snapshot directly if invoked outside server bootstrap.
 */
async function persistStandaloneRoundFallback(roundKey: string, payload: unknown): Promise<void> {
  const env = resolveServerEnv();
  const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION);
  const dataDir = process.env.DATA_DIR || (isVercel ? '/tmp/kickai-data' : path.resolve(process.cwd(), '.kickai-data'));
  const filePath = path.join(dataDir, `round-${roundKey}.json`);
  const jsonStr = JSON.stringify(payload, null, 2);
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(filePath, jsonStr, 'utf-8');
  } catch {
    // ignore read-only disk outside /tmp
  }
  if (env.hasKvStore) {
    await fetch(`${env.kvRestUrl}/set/kickai_round_${encodeURIComponent(roundKey)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.kvRestToken}`,
        'Content-Type': 'application/json',
      },
      body: jsonStr,
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
  }
}

/**
 * Central Backend Function:
 * 1) Fetches schedules & odds for dayOffset (0 = วันนี้, 1 = พรุ่งนี้/+1 วัน, 2 = มะรืน/+2 วัน)
 * 2) Filters & pairs Team 1 vs Team 2 (1xBet Bet Constructor) + Poisson odds
 * 3) Saves the processed slate & activeSyncedRound pointer into central KV / JSON storage
 */
export async function fetchAndProcessMatches(
  dayOffset: number = 0,
  options: FetchAndProcessOptions = {}
): Promise<ProcessedRoundResult> {
  const safeOffset = parseDayOffset(dayOffset);
  if (!registeredAdapter) {
    const fallbackNow = new Date();
    const fallbackKey = fallbackNow.toISOString().slice(0, 10).replace(/-/g, '');
    await persistStandaloneRoundFallback(fallbackKey, {
      dayOffset: safeOffset,
      syncedAt: fallbackNow.toISOString(),
    });
    throw new Error('MatchSyncAdapter is not registered yet.');
  }
  return registeredAdapter.resolveRound(safeOffset, options);
}
