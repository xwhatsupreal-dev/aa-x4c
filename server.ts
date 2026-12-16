import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  formatClock,
  normalizeRarity,
  SCRIPT_UPDATED_AT,
  SCRIPT_VERSION,
} from './src/data/aaCatalog.ts';
import { generateWebSyncLuaScript } from './src/utils/luaGenerator.ts';
import {
  isAllowedAaImageUrl,
  resolveAaImageUrl,
  type AaImageKind,
} from './src/utils/aaImageResolver.ts';
import { encodeRawPixelsToPng } from './src/utils/pngEncoder.ts';
import {
  fetchRobloxAvatarInfo,
  isAllowedRobloxCdnUrl,
  isBlockedRobloxPlaceholderUrl,
  resolveRobloxAssetImageUrl,
} from './src/utils/robloxAvatar.ts';
import type {
  AccountSnapshot,
  CurrencyIcons,
  DisconnectInfo,
  ExtraStats,
  InventoryItem,
  RewardEntry,
  RewardTotal,
  ShareRecord,
  StageInfo,
  SyncPayload,
  TeamUnit,
} from './src/types.ts';

interface VaultStore {
  rooms: Record<string, Record<string, AccountSnapshot>>;
  shares: Record<string, ShareRecord>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'vault-store.json');
const ASSETS_DIR = path.join(DATA_DIR, 'assets');
const uploadedAssetCache = new Map<string, Buffer>();

function resolveConfinedAssetPath(assetId: string): string | null {
  if (!/^\d{4,15}$/.test(assetId)) return null;
  const resolved = path.resolve(ASSETS_DIR, `${assetId}.png`);
  if (!resolved.startsWith(ASSETS_DIR + path.sep)) return null;
  return resolved;
}

function getUploadedAssetPng(assetId: string): Buffer | null {
  const filePath = resolveConfinedAssetPath(assetId);
  if (!filePath) return null;
  const cached = uploadedAssetCache.get(assetId);
  if (cached) return cached;
  try {
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 0) {
        uploadedAssetCache.set(assetId, buf);
        return buf;
      }
    }
  } catch {
    // ignore read errors
  }
  return null;
}

function saveUploadedAssetPng(assetId: string, pngBuf: Buffer): void {
  const filePath = resolveConfinedAssetPath(assetId);
  if (!filePath) return;
  uploadedAssetCache.set(assetId, pngBuf);
  try {
    if (!fs.existsSync(ASSETS_DIR)) {
      fs.mkdirSync(ASSETS_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, pngBuf);
  } catch (err) {
    console.error('Failed to persist uploaded asset PNG:', err);
  }
}

function loadStore(): VaultStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as VaultStore;
      if (parsed && typeof parsed.rooms === 'object' && typeof parsed.shares === 'object') {
        // Strip any legacy demo room if present
        delete parsed.rooms['demo-aa-2k'];
        return parsed;
      }
    }
  } catch {
    // Fall back to clean empty store
  }
  return {
    rooms: {},
    shares: {},
  };
}

let store: VaultStore = loadStore();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist vault store:', err);
    }
  }, 300);
}

// SSE client registry by syncKey
const sseClients = new Map<string, Set<Response>>();

function broadcastRoomUpdate(syncKey: string, eventType: string, data: unknown) {
  const clients = sseClients.get(syncKey);
  if (!clients || clients.size === 0) return;
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function sanitizeKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function normalizeTraits(traits: unknown): string[] {
  if (Array.isArray(traits)) {
    return traits.map((t) => String(t)).filter(Boolean);
  }
  if (typeof traits === 'string' && traits.trim()) {
    return traits
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (traits && typeof traits === 'object') {
    return Object.entries(traits as Record<string, unknown>)
      .map(([k, v]) => (typeof v === 'string' ? v : k))
      .filter(Boolean);
  }
  return [];
}

function cleanAssetId(raw: unknown): string | undefined {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  return String(raw).match(/\d{4,15}/)?.[0];
}

function optStr(raw: unknown, maxLen = 80): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  return s ? s.slice(0, maxLen) : undefined;
}

function optNum(raw: unknown): number | undefined {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

function sanitizeStage(raw: unknown, fallback?: StageInfo): StageInfo | undefined {
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw as Record<string, unknown>;
  const rawName = optStr(s.name, 80);
  const rawId = optStr(s.id, 64);
  const rawWorld = optStr(s.world, 64);
  const wave = optNum(s.wave);
  const enemiesLeft = optStr(s.enemiesLeft, 24);
  const bossLeft = optStr(s.bossLeft, 24);
  const hasActiveStageData =
    (wave !== undefined && wave > 0) ||
    Boolean(enemiesLeft) ||
    Boolean(bossLeft) ||
    (Boolean(rawName) &&
      rawName !== 'ล็อบบี้' &&
      rawName!.toLowerCase() !== 'lobby' &&
      rawId?.toLowerCase() !== 'lobby' &&
      rawWorld?.toLowerCase() !== 'lobby');
  const inLobby = hasActiveStageData ? false : Boolean(s.inLobby);
  return {
    inLobby,
    name: rawName || (inLobby ? 'ล็อบบี้' : 'กำลังเล่นในด่าน'),
    id: rawId,
    world: rawWorld,
    map: optStr(s.map, 64),
    gamemode: optStr(s.gamemode, 48),
    difficulty: optStr(s.difficulty, 48),
    locationName: optStr(s.locationName, 64),
    boss: optStr(s.boss, 64),
    wave,
    isLastWave: Boolean(s.isLastWave),
    enemiesLeft,
    bossLeft,
    mapImageId: cleanAssetId(s.mapImageId),
  };
}

function optTier(raw: unknown, itemId?: string, itemName?: string): string | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1 && raw <= 99) {
    return `Tier ${Math.floor(raw)}`;
  }
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (s) {
      const mNum = s.match(/^(?:tier\s*)?(\d{1,2})$/i);
      if (mNum) return `Tier ${Number(mNum[1])}`;
      if (/^tier\s+/i.test(s)) return s.slice(0, 24);
      if (/^[IVXS]{1,4}[+-]?$/i.test(s)) return `Tier ${s.toUpperCase()}`;
      return s.slice(0, 24);
    }
  }
  const idStr = String(itemId || '');
  const mId =
    idStr.match(/(?:charm|portal)[_-]+(\d{1,2})$/i) ||
    idStr.match(/[_-]tier[_-]*(\d{1,2})$/i) ||
    idStr.match(/[_-]t(\d{1,2})$/i);
  if (mId) return `Tier ${Number(mId[1])}`;
  const nameStr = String(itemName || '');
  const mName = nameStr.match(/\btier\s*(\d{1,2})\b/i);
  if (mName) return `Tier ${Number(mName[1])}`;
  return undefined;
}

function classifyInventoryGroup(rawGroup: string, id: string, name: string, kind: string): string {
  if (kind === 'unit') return 'Units';
  const g = (rawGroup || '').trim();
  const lowG = g.toLowerCase();
  const hay = `${id} ${name}`.toLowerCase();
  if (lowG.includes('portal') || hay.includes('portal')) return 'Portals';
  if (lowG.includes('charm') || hay.includes('charm')) return 'Charms';
  return g || 'Other';
}

function sanitizeCurrencyIcons(raw: unknown, fallback?: CurrencyIcons): CurrencyIcons | undefined {
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw as Record<string, unknown>;
  const out: CurrencyIcons = {
    gold: cleanAssetId(s.gold) || fallback?.gold,
    gems: cleanAssetId(s.gems) || fallback?.gems,
    summerPearls: cleanAssetId(s.summerPearls) || fallback?.summerPearls,
    halloweenCandies: cleanAssetId(s.halloweenCandies) || fallback?.halloweenCandies,
    traitReroll: cleanAssetId(s.traitReroll) || fallback?.traitReroll,
  };
  return out.gold || out.gems || out.summerPearls || out.halloweenCandies || out.traitReroll ? out : fallback;
}

function sanitizeDisconnectInfo(raw: unknown, now: number): DisconnectInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const message = optStr(s.message, 320);
  const title = optStr(s.title, 80) || 'Disconnected';
  const rawCode = s.errorCode;
  const codeFromField =
    typeof rawCode === 'number' && Number.isFinite(rawCode) && rawCode > 0
      ? String(Math.floor(rawCode))
      : typeof rawCode === 'string'
        ? rawCode.match(/\d{2,4}/)?.[0]
        : undefined;
  const codeFromMsg = message?.match(/Error Code:\s*(\d{2,4})/i)?.[1];
  const errorCode = codeFromField || codeFromMsg;
  if (!message && !errorCode) return null;
  const atRaw = Number(s.at);
  return {
    title,
    message: message || (errorCode ? `Disconnected (Error Code: ${errorCode})` : 'Disconnected'),
    errorCode,
    at: Number.isFinite(atRaw) && atRaw > 1_000_000_000_000 ? Math.floor(atRaw) : now,
  };
}

function sanitizeExtraStats(
  raw: unknown,
  fallback?: ExtraStats,
  preserveBagDerived = false
): ExtraStats | undefined {
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw as Record<string, unknown>;
  let eventResources: Record<string, number> | undefined;
  if (s.eventResources && typeof s.eventResources === 'object' && !Array.isArray(s.eventResources)) {
    const out: Record<string, number> = {};
    let count = 0;
    for (const [k, v] of Object.entries(s.eventResources as Record<string, unknown>)) {
      if (count >= 24) break;
      const key = String(k).trim().slice(0, 48);
      const val = optNum(v);
      if (key && val !== undefined) {
        out[key] = val;
        count++;
      }
    }
    if (count > 0) eventResources = out;
  }
  const incTrait = optNum(s.traitTokens);
  const incCurse = optNum(s.curseTokens);
  const incStarRem = optNum(s.starRemnants);
  const incStarRemLtd = optNum(s.starRemnantsLimited);
  const incBrokenStars = optNum(s.brokenStars);
  const incStatCubes = optNum(s.statCubes);
  const incPerfCubes = optNum(s.perfectStatCubes);
  return {
    playerXp: optNum(s.playerXp) ?? fallback?.playerXp,
    resource: optNum(s.resource) ?? fallback?.resource,
    summerPearls: optNum(s.summerPearls) ?? fallback?.summerPearls,
    halloweenCandies: optNum(s.halloweenCandies) ?? fallback?.halloweenCandies,
    trophies: optNum(s.trophies) ?? fallback?.trophies,
    rebirthTokens: optNum(s.rebirthTokens) ?? fallback?.rebirthTokens,
    behelitXp: optNum(s.behelitXp) ?? fallback?.behelitXp,
    curseTokens:
      preserveBagDerived && (!incCurse || incCurse === 0) && (fallback?.curseTokens ?? 0) > 0
        ? fallback?.curseTokens
        : incCurse ?? fallback?.curseTokens,
    traitTokens:
      preserveBagDerived && (!incTrait || incTrait === 0) && (fallback?.traitTokens ?? 0) > 0
        ? fallback?.traitTokens
        : incTrait ?? fallback?.traitTokens,
    starRemnants:
      preserveBagDerived && (!incStarRem || incStarRem === 0) && (fallback?.starRemnants ?? 0) > 0
        ? fallback?.starRemnants
        : incStarRem ?? fallback?.starRemnants,
    starRemnantsLimited:
      preserveBagDerived &&
      (!incStarRemLtd || incStarRemLtd === 0) &&
      (fallback?.starRemnantsLimited ?? 0) > 0
        ? fallback?.starRemnantsLimited
        : incStarRemLtd ?? fallback?.starRemnantsLimited,
    brokenStars:
      preserveBagDerived &&
      (!incBrokenStars || incBrokenStars === 0) &&
      (fallback?.brokenStars ?? 0) > 0
        ? fallback?.brokenStars
        : incBrokenStars ?? fallback?.brokenStars,
    statCubes:
      preserveBagDerived && (!incStatCubes || incStatCubes === 0) && (fallback?.statCubes ?? 0) > 0
        ? fallback?.statCubes
        : incStatCubes ?? fallback?.statCubes,
    perfectStatCubes:
      preserveBagDerived &&
      (!incPerfCubes || incPerfCubes === 0) &&
      (fallback?.perfectStatCubes ?? 0) > 0
        ? fallback?.perfectStatCubes
        : incPerfCubes ?? fallback?.perfectStatCubes,
    eventResources: eventResources ?? fallback?.eventResources,
  };
}

function buildSnapshotFromPayload(payload: SyncPayload, existing?: AccountSnapshot): AccountSnapshot {
  const username = String(payload.username || 'UnknownPlayer').trim().slice(0, 64);
  const accountId = username.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'player';
  const now = Date.now();
  const isDisconnected = payload.disconnected === true;
  const disconnectInfo = isDisconnected
    ? sanitizeDisconnectInfo(payload.disconnectInfo, now) ?? {
        title: 'Disconnected',
        message: 'Disconnected from Roblox server',
        at: now,
      }
    : null;

  const incomingEquipped: TeamUnit[] | undefined = Array.isArray(payload.equipped)
    ? payload.equipped.slice(0, 6).map((u, idx) => ({
        slot: typeof u.slot === 'number' ? u.slot : idx + 1,
        id: String(u.id || `unit_${idx + 1}`),
        name: String(u.name || u.id || `Unit ${idx + 1}`),
        rarity: normalizeRarity(u.rarity),
        level: typeof u.level === 'number' ? u.level : undefined,
        shiny: Boolean(u.shiny),
        iconId: cleanAssetId(u.iconId),
        traits: normalizeTraits(u.traits),
        stats: u.stats,
      }))
    : undefined;

  const incomingInventory: InventoryItem[] | undefined = Array.isArray(payload.inventory)
    ? payload.inventory
        .filter((it) => it && it.id)
        .map((it): InventoryItem => {
          const id = String(it.id);
          const name = String(it.name || it.id);
          const kind: 'normal' | 'unique' | 'unit' =
            it.kind === 'unique' ? 'unique' : it.kind === 'unit' ? 'unit' : 'normal';
          return {
            id,
            name,
            rarity: normalizeRarity(it.rarity),
            group: classifyInventoryGroup(String(it.group || 'Other'), id, name, kind),
            qty: Math.max(0, Number(it.qty) || 0),
            kind,
            iconId: cleanAssetId(it.iconId),
            tier: optTier(it.tier, id, name),
          };
        })
        .filter((it) => it.qty > 0)
    : undefined;

  const incomingGold = typeof payload.gold === 'number' && Number.isFinite(payload.gold) ? payload.gold : undefined;
  const incomingGems = typeof payload.gems === 'number' && Number.isFinite(payload.gems) ? payload.gems : undefined;
  const incomingLevel = typeof payload.level === 'number' && Number.isFinite(payload.level) && payload.level > 0 ? payload.level : undefined;
  const incomingEx = payload.extraStats;
  const incomingHasCoreNumbers =
    (incomingGold ?? 0) > 0 ||
    (incomingGems ?? 0) > 0 ||
    (incomingLevel ?? 0) > 0 ||
    (incomingEx?.summerPearls ?? 0) > 0 ||
    (incomingEx?.halloweenCandies ?? 0) > 0 ||
    (incomingEx?.traitTokens ?? 0) > 0 ||
    (incomingEx?.curseTokens ?? 0) > 0 ||
    (incomingEx?.playerXp ?? 0) > 0;

  const existingHasCoreNumbers =
    Boolean(existing) &&
    ((existing!.gold ?? 0) > 0 ||
      (existing!.gems ?? 0) > 0 ||
      (existing!.level ?? 0) > 0 ||
      (existing!.extraStats?.summerPearls ?? 0) > 0 ||
      (existing!.extraStats?.halloweenCandies ?? 0) > 0 ||
      (existing!.extraStats?.traitTokens ?? 0) > 0 ||
      (existing!.extraStats?.playerXp ?? 0) > 0);

  // Server-hop / teleport zero-reset protection: keep remembered values until new server finishes loading
  const preserveAll =
    Boolean(existing) &&
    (isDisconnected ||
      payload.dataReady === false ||
      (!incomingHasCoreNumbers &&
        (!incomingEquipped || incomingEquipped.length === 0) &&
        (!incomingInventory || incomingInventory.length === 0)));

  const preserveTeam =
    preserveAll ||
    (Boolean(existing?.equipped?.length) &&
      (!incomingEquipped || (incomingEquipped.length === 0 && payload.teamLoaded !== true)));

  const preserveBag =
    preserveAll ||
    (Boolean(existing?.inventory?.length) &&
      (!incomingInventory || (incomingInventory.length === 0 && payload.bagLoaded !== true)));

  const preserveStats =
    preserveAll || (existingHasCoreNumbers && !incomingHasCoreNumbers);

  const equipped: TeamUnit[] = preserveTeam ? existing!.equipped : incomingEquipped ?? existing?.equipped ?? [];
  const inventory: InventoryItem[] = preserveBag ? existing!.inventory : incomingInventory ?? existing?.inventory ?? [];

  const incomingRewards: RewardEntry[] = Array.isArray(payload.rewards)
    ? payload.rewards
        .filter((r) => r && r.id)
        .map((r): RewardEntry => {
          const hasTs = typeof r.ts === 'number' && r.ts > 0;
          const ts = hasTs ? r.ts! : now;
          const id = String(r.id);
          const name = String(r.name || r.id);
          return {
            t: hasTs ? formatClock(ts) : r.t || formatClock(ts),
            ts,
            kind: r.kind === 'unit' ? 'unit' : r.kind === 'currency' ? 'currency' : 'item',
            id,
            name,
            rarity: normalizeRarity(r.rarity),
            qty: Math.max(1, Number(r.qty) || 1),
            src: String(r.src || 'sync'),
            iconId: cleanAssetId(r.iconId),
            tier: optTier(r.tier, id, name),
            runId: optStr(r.runId, 48),
            stageName: optStr(r.stageName, 80),
            stageWorld: optStr(r.stageWorld, 64),
            stageMap: optStr(r.stageMap, 64),
            stageDifficulty: optStr(r.stageDifficulty, 48),
            stageGamemode: optStr(r.stageGamemode, 48),
            stageWaves: optStr(r.stageWaves, 32),
            stageTimer: optStr(r.stageTimer, 32),
            stageImageId: cleanAssetId(r.stageImageId),
          };
        })
    : [];

  const mergedRewards: RewardEntry[] = existing ? existing.rewards.map((r) => ({ ...r })) : [];
  const rewardSig = (r: RewardEntry) =>
    `${r.runId || r.t}|${r.kind}|${r.id}|${r.tier || ''}|${r.qty}|${r.src}`;
  const runItemKey = (r: RewardEntry) =>
    r.runId ? `${r.runId}|${r.kind}|${r.id}|${r.tier || ''}` : '';
  const seenSig = new Set(mergedRewards.map(rewardSig));
  const runKeyIndex = new Map<string, number>();
  mergedRewards.forEach((r, idx) => {
    const rk = runItemKey(r);
    if (rk) runKeyIndex.set(rk, idx);
  });
  const newlyAdded: RewardEntry[] = [];

  for (const r of incomingRewards) {
    const rk = runItemKey(r);
    if (rk && runKeyIndex.has(rk)) {
      const idx = runKeyIndex.get(rk)!;
      const cur = mergedRewards[idx];
      if (r.qty > cur.qty) cur.qty = r.qty;
      if (!cur.iconId && r.iconId) cur.iconId = r.iconId;
      if (!cur.stageImageId && r.stageImageId) cur.stageImageId = r.stageImageId;
      continue;
    }
    const sig = rewardSig(r);
    if (!seenSig.has(sig)) {
      seenSig.add(sig);
      newlyAdded.push(r);
    }
  }

  const finalRewards = [...newlyAdded, ...mergedRewards].sort((a, b) => b.ts - a.ts);
  const totals = recomputeTotals(finalRewards);

  const uniqueCount = preserveBag
    ? existing!.uniqueCount
    : typeof payload.uniqueCount === 'number'
      ? payload.uniqueCount
      : inventory.filter((i) => i.kind === 'unique').reduce((sum, i) => sum + i.qty, 0);

  const normalKindCount = preserveBag
    ? existing!.normalKindCount
    : typeof payload.normalKindCount === 'number'
      ? payload.normalKindCount
      : inventory.filter((i) => i.kind === 'normal').length;

  const ownedUnitsCount = preserveBag
    ? existing!.ownedUnitsCount
    : typeof payload.ownedUnitsCount === 'number'
      ? Math.max(0, Math.floor(payload.ownedUnitsCount))
      : inventory.filter((i) => i.kind === 'unit').reduce((sum, i) => sum + i.qty, 0) ||
        existing?.ownedUnitsCount;

  return {
    accountId,
    username,
    displayName: String(payload.displayName || existing?.displayName || username),
    userId: typeof payload.userId === 'number' ? payload.userId : existing?.userId,
    avatar: payload.avatar ?? existing?.avatar,
    gold: preserveStats ? existing!.gold : incomingGold ?? existing?.gold ?? 0,
    gems: preserveStats ? existing!.gems : incomingGems ?? existing?.gems ?? 0,
    level: preserveStats ? existing!.level : incomingLevel ?? existing?.level,
    currencyIcons: sanitizeCurrencyIcons(payload.currencyIcons, existing?.currencyIcons),
    extraStats: preserveStats
      ? existing!.extraStats
      : sanitizeExtraStats(payload.extraStats, existing?.extraStats, preserveBag),
    currentStage: isDisconnected
      ? existing?.currentStage ?? sanitizeStage(payload.currentStage)
      : sanitizeStage(payload.currentStage, existing?.currentStage),
    equipped,
    inventory,
    rewards: finalRewards,
    totals,
    uniqueCount,
    normalKindCount,
    ownedUnitsCount,
    lastSyncedAt: now,
    disconnected: isDisconnected,
    disconnectInfo,
    scriptVersion:
      typeof payload.scriptVersion === 'string' && payload.scriptVersion.trim()
        ? payload.scriptVersion.trim().slice(0, 24)
        : existing?.scriptVersion,
    syncIntervalSec:
      typeof payload.syncIntervalSec === 'number' && Number.isFinite(payload.syncIntervalSec)
        ? Math.min(600, Math.max(5, Math.round(payload.syncIntervalSec)))
        : existing?.syncIntervalSec,
    source: 'lua',
  };
}

function recomputeTotals(rewards: RewardEntry[]): Record<string, RewardTotal> {
  const totals: Record<string, RewardTotal> = {};
  for (const r of rewards) {
    const key = `${r.kind}|${r.id}|${r.tier || ''}`;
    if (!totals[key]) {
      totals[key] = {
        kind: r.kind,
        id: r.id,
        name: r.name,
        rarity: r.rarity,
        qty: 0,
        iconId: r.iconId,
        tier: r.tier,
      };
    } else if (!totals[key].iconId && r.iconId) {
      totals[key].iconId = r.iconId;
    }
    totals[key].qty += r.qty;
  }
  return totals;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb', type: ['application/json', 'application/*+json'] }));
  app.use(express.text({ limit: '5mb', type: ['text/plain', 'application/x-www-form-urlencoded', '*/*'] }));

  // Allow cross-origin POST from Roblox executors
  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  app.options(/^\/api\/.*/, (_req, res) => {
    res.sendStatus(204);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      serverless: false,
      provider: 'express',
      latestScriptVersion: SCRIPT_VERSION,
      scriptUpdatedAt: SCRIPT_UPDATED_AT,
      timestamp: Date.now(),
    });
  });

  // Resolve real Roblox character avatar + bodyColors + rig + assets (supports userId OR username)
  app.get(['/api/avatar', '/api/avatar/:userId'], async (req, res) => {
    const rawUserId =
      typeof req.params.userId === 'string' && req.params.userId
        ? req.params.userId
        : typeof req.query.userId === 'string'
          ? req.query.userId
          : '';
    const rawUsername = typeof req.query.username === 'string' ? req.query.username : '';
    const info = await fetchRobloxAvatarInfo(rawUserId, rawUsername);
    const proxyImageUrl = info.imageUrl
      ? `/api/avatar-image?url=${encodeURIComponent(info.imageUrl)}`
      : null;
    const proxyHeadshotUrl = info.headshotUrl
      ? `/api/avatar-image?url=${encodeURIComponent(info.headshotUrl)}`
      : null;
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.json({
      ...info,
      proxyImageUrl,
      proxyHeadshotUrl,
    });
  });

  // Same-origin PNG proxy strictly restricted to official Roblox CDN hosts (*.rbxcdn.com)
  app.get('/api/avatar-image', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || !isAllowedRobloxCdnUrl(rawUrl)) {
      res.status(400).end('Invalid Roblox CDN URL');
      return;
    }
    try {
      const upstream = await fetch(rawUrl);
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // Check which Roblox assetIds already have real in-game uploaded images stored on server
  app.get('/api/asset-exists', (req, res) => {
    const rawSingle = typeof req.query.id === 'string' ? req.query.id : '';
    const rawMulti = typeof req.query.ids === 'string' ? req.query.ids : '';
    const ids = `${rawSingle},${rawMulti}`
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4,15}$/.test(s))
      .slice(0, 64);
    const existing = ids.filter((id) => Boolean(getUploadedAssetPng(id)));
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, existing, exists: existing.length > 0 });
  });

  // Receive real in-game pixel/PNG captures scanned by the Lua script inside Roblox
  app.post('/api/asset-upload', (req, res) => {
    let body: Record<string, unknown> | null = null;
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      body = req.body as Record<string, unknown>;
    }

    const rawAssetId = body?.assetId ?? body?.id;
    const assetId =
      typeof rawAssetId === 'string' || typeof rawAssetId === 'number'
        ? String(rawAssetId).match(/\d{4,15}/)?.[0] || ''
        : '';
    if (!assetId) {
      res.status(400).json({ ok: false, error: 'Invalid assetId' });
      return;
    }

    try {
      let pngBuf: Buffer | null = null;

      if (typeof body?.pngBase64 === 'string' && body.pngBase64.length > 16) {
        if (body.pngBase64.length > 320_000) {
          res.status(400).json({ ok: false, error: 'PNG payload too large' });
          return;
        }
        const raw = Buffer.from(body.pngBase64, 'base64');
        const isPng =
          raw.length >= 8 &&
          raw[0] === 0x89 &&
          raw[1] === 0x50 &&
          raw[2] === 0x4e &&
          raw[3] === 0x47 &&
          raw[4] === 0x0d &&
          raw[5] === 0x0a &&
          raw[6] === 0x1a &&
          raw[7] === 0x0a;
        if (!isPng) {
          res.status(400).json({ ok: false, error: 'Invalid PNG header' });
          return;
        }
        pngBuf = raw;
      } else if (typeof body?.data === 'string' && body.data.length > 0) {
        if (body.data.length > 380_000) {
          res.status(400).json({ ok: false, error: 'Raw pixel payload too large' });
          return;
        }
        const width = Math.floor(Number(body.width) || 0);
        const height = Math.floor(Number(body.height) || 0);
        const channels = Number(body.channels) === 4 ? 4 : 3;
        if (width < 1 || height < 1 || width > 256 || height > 256) {
          res.status(400).json({ ok: false, error: 'Invalid dimensions (1..256)' });
          return;
        }
        const rawPixels = Buffer.from(body.data, 'base64');
        pngBuf = encodeRawPixelsToPng(width, height, channels, rawPixels);
      }

      if (!pngBuf || pngBuf.length < 32 || pngBuf.length > 220_000) {
        res.status(400).json({ ok: false, error: 'Invalid or oversized image payload' });
        return;
      }

      saveUploadedAssetPng(assetId, pngBuf);
      res.json({
        ok: true,
        assetId,
        bytes: pngBuf.length,
        url: `/api/asset-image?id=${assetId}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Encoding failed';
      res.status(400).json({ ok: false, error: msg });
    }
  });

  // Same-origin Roblox asset thumbnail proxy (Priority 1: real in-game uploaded PNG -> Priority 2: public Roblox thumb)
  app.get('/api/asset-image', async (req, res) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^\d{4,15}$/.test(rawId)) {
      res.status(400).end('Invalid Roblox asset ID');
      return;
    }
    const uploaded = getUploadedAssetPng(rawId);
    if (uploaded) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(uploaded);
      return;
    }
    try {
      const imageUrl = await resolveRobloxAssetImageUrl(rawId);
      if (!imageUrl || !isAllowedRobloxCdnUrl(imageUrl) || isBlockedRobloxPlaceholderUrl(imageUrl)) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).end();
        return;
      }
      const upstream = await fetch(imageUrl);
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // Same-origin Anime Adventures artwork proxy (1: real in-game uploaded PNG -> 2: public Roblox thumb -> 3: official AA Wiki)
  app.get('/api/aa-image', async (req, res) => {
    const rawKind = typeof req.query.kind === 'string' ? req.query.kind.trim().toLowerCase() : 'item';
    const kind: AaImageKind =
      rawKind === 'stage' || rawKind === 'unit' || rawKind === 'currency' || rawKind === 'item'
        ? rawKind
        : 'item';
    const name = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 96) : '';
    const id = typeof req.query.id === 'string' ? req.query.id.trim().slice(0, 64) : '';
    const world = typeof req.query.world === 'string' ? req.query.world.trim().slice(0, 64) : '';
    const map = typeof req.query.map === 'string' ? req.query.map.trim().slice(0, 64) : '';
    const assetId = typeof req.query.assetId === 'string' ? req.query.assetId.trim().slice(0, 24) : '';
    const shiny =
      req.query.shiny === '1' || req.query.shiny === 'true';

    if (!name && !id && !world && !map && !assetId) {
      res.status(400).end('Missing image query');
      return;
    }

    // Priority #1: Real in-game texture captured & uploaded by the Lua script!
    const cleanAssetId = assetId.match(/\d{4,15}/)?.[0] || '';
    if (cleanAssetId) {
      const uploaded = getUploadedAssetPng(cleanAssetId);
      if (uploaded) {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(uploaded);
        return;
      }
    }

    try {
      const imageUrl = await resolveAaImageUrl({ kind, name, id, world, map, assetId, shiny });
      if (!imageUrl || !isAllowedAaImageUrl(imageUrl)) {
        res.setHeader('Cache-Control', cleanAssetId ? 'no-store' : 'public, max-age=1800');
        res.status(404).end();
        return;
      }
      const upstream = await fetch(imageUrl, {
        headers: { 'User-Agent': 'AAVault/2.6' },
      });
      if (!upstream.ok) {
        res.setHeader('Cache-Control', 'public, max-age=600');
        res.status(404).end();
        return;
      }
      const ct = upstream.headers.get('content-type') || 'image/png';
      if (!/^image\//i.test(ct) || /svg/i.test(ct)) {
        res.status(404).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // Raw Lua loader endpoint so Roblox executors can run a 1-line loadstring(game:HttpGet(...))()
  app.get(['/api/script', '/api/script.lua'], (req, res) => {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    const origin = host ? `${proto}://${host}` : '';
    const syncKey = sanitizeKey(req.query.key) || 'main';
    const rawInterval = Number(req.query.interval);
    const intervalSec = Number.isFinite(rawInterval)
      ? Math.min(600, Math.max(5, Math.round(rawInterval)))
      : 120;
    const showGui = req.query.gui !== '0' && req.query.gui !== 'false';
    const rawEndpoint = typeof req.query.endpoint === 'string' ? req.query.endpoint.trim() : '';
    const safeEndpoint =
      /^https?:\/\/[^\s"'\\]+$/.test(rawEndpoint) ? rawEndpoint : `${origin}/api/sync`;

    const script = generateWebSyncLuaScript(safeEndpoint, syncKey, intervalSec, showGui);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(script);
  });

  // List synced accounts for a specific Sync Key
  app.get('/api/accounts', (req, res) => {
    const syncKey = sanitizeKey(req.query.key);
    if (!syncKey) {
      res.json({ syncKey: '', accounts: [] });
      return;
    }
    const room = store.rooms[syncKey] || {};
    const accounts = Object.values(room).sort((a, b) => b.lastSyncedAt - a.lastSyncedAt);
    res.json({
      syncKey,
      accounts,
      latestScriptVersion: SCRIPT_VERSION,
      scriptUpdatedAt: SCRIPT_UPDATED_AT,
    });
  });

  // Live SSE endpoint for real-time updates when Roblox Lua posts to /api/sync
  app.get('/api/events', (req, res) => {
    const syncKey = sanitizeKey(req.query.key);
    if (!syncKey) {
      res.status(400).end();
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ syncKey, ts: Date.now() })}\n\n`);

    let set = sseClients.get(syncKey);
    if (!set) {
      set = new Set();
      sseClients.set(syncKey, set);
    }
    set.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      set?.delete(res);
    });
  });

  // Primary endpoint called directly by the running Roblox Lua script
  app.post('/api/sync', (req, res) => {
    let body: SyncPayload | null = null;
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body.replace(/^AAVAULT_SYNC::/, '')) as SyncPayload;
      } catch {
        res.status(400).json({ error: 'Invalid JSON payload' });
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      body = req.body as SyncPayload;
    }

    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON payload' });
      return;
    }

    const syncKey = sanitizeKey(body.syncKey || req.query.key);
    if (!syncKey) {
      res.status(400).json({ error: 'Missing syncKey' });
      return;
    }
    if (!body.username || typeof body.username !== 'string') {
      res.status(400).json({ error: 'Missing username' });
      return;
    }

    if (!store.rooms[syncKey]) {
      store.rooms[syncKey] = {};
    }

    const tempUsername = body.username.trim();
    const accountId = tempUsername.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'player';
    const existing = store.rooms[syncKey][accountId];
    const prevSigs = new Set(
      (existing?.rewards || []).map(
        (r) => `${r.runId || r.t}|${r.kind}|${r.id}|${r.tier || ''}|${r.qty}|${r.src}`
      )
    );

    const updated = buildSnapshotFromPayload(body, existing);
    store.rooms[syncKey][updated.accountId] = updated;
    schedulePersist();

    const addedRewards = updated.rewards.filter(
      (r) => !prevSigs.has(`${r.runId || r.t}|${r.kind}|${r.id}|${r.tier || ''}|${r.qty}|${r.src}`)
    );

    broadcastRoomUpdate(syncKey, 'sync', {
      account: updated,
      newRewards: addedRewards,
    });

    res.json({
      ok: true,
      syncKey,
      accountId: updated.accountId,
      lastSyncedAt: updated.lastSyncedAt,
      newRewardsCount: addedRewards.length,
      latestScriptVersion: SCRIPT_VERSION,
      scriptUpdatedAt: SCRIPT_UPDATED_AT,
      updateAvailable: updated.scriptVersion !== SCRIPT_VERSION,
    });
  });

  // Clear reward drop history for an account
  app.post('/api/accounts/:accountId/clear-drops', (req, res) => {
    const syncKey = sanitizeKey(req.query.key || req.body?.syncKey);
    const { accountId } = req.params;
    const room = store.rooms[syncKey];
    if (!room || !room[accountId]) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    room[accountId].rewards = [];
    room[accountId].totals = {};
    schedulePersist();

    broadcastRoomUpdate(syncKey, 'sync', {
      account: room[accountId],
      newRewards: [],
    });

    res.json({ ok: true, account: room[accountId] });
  });

  // Delete an account from room
  app.delete('/api/accounts/:accountId', (req, res) => {
    const syncKey = sanitizeKey(req.query.key);
    const { accountId } = req.params;
    const room = store.rooms[syncKey];
    if (room && room[accountId]) {
      delete room[accountId];
      schedulePersist();
      broadcastRoomUpdate(syncKey, 'delete', { accountId });
    }
    res.json({ ok: true });
  });

  // Create read-only share snapshot link
  app.post('/api/share', (req, res) => {
    const syncKey = sanitizeKey(req.body?.syncKey);
    const accountId = String(req.body?.accountId || '');
    const account = store.rooms[syncKey]?.[accountId];
    if (!account) {
      res.status(404).json({ error: 'ไม่พบข้อมูลบัญชีที่ต้องการแชร์' });
      return;
    }
    const shareId = crypto.randomBytes(5).toString('hex');
    const record: ShareRecord = {
      shareId,
      createdAt: Date.now(),
      account: JSON.parse(JSON.stringify(account)) as AccountSnapshot,
    };
    store.shares[shareId] = record;
    schedulePersist();
    res.json({ ok: true, shareId, createdAt: record.createdAt });
  });

  // Fetch read-only shared snapshot
  app.get('/api/share/:shareId', (req, res) => {
    const share = store.shares[req.params.shareId];
    if (!share) {
      res.status(404).json({ error: 'ไม่พบลิ้งค์เช็คของนี้ หรือลิ้งค์หมดอายุแล้ว' });
      return;
    }
    res.json(share);
  });

  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let viteMiddlewares: ((req: express.Request, res: express.Response, next: express.NextFunction) => void) | null = null;
  let viteInitPromise: Promise<void> | null = null;

  if (process.env.NODE_ENV !== 'production') {
    app.use(async (req, res, next) => {
      if (!viteMiddlewares && viteInitPromise) {
        try {
          await viteInitPromise;
        } catch (err) {
          next(err);
          return;
        }
      }
      if (viteMiddlewares) {
        viteMiddlewares(req, res, next);
      } else {
        next();
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`AA Vault server running on http://localhost:${PORT}`);
  });

  if (process.env.NODE_ENV !== 'production') {
    viteInitPromise = createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    }).then((vs) => {
      viteServer = vs;
      viteMiddlewares = vs.middlewares;
    });
    viteInitPromise.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
    });
  }

  const shutdown = async () => {
    if (viteServer) {
      await viteServer.close().catch(() => {});
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start AA Vault server:', err);
  process.exit(1);
});
