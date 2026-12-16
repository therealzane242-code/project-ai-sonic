import {
  ACHIEVEMENT_LIST,
  CHARACTER_ROSTER,
  CUTSCENES,
  type AchievementId,
  type CharacterId,
  type CutsceneId,
  type GhostReplayData,
  type LevelBestRecord,
  type RankGrade,
  type SaveMode,
  type SaveProgress,
  type SaveSlotId,
} from './types';

const LEGACY_STORAGE_KEY = 'sonic_chronos_2026_progress_v2';
const SLOTS_STORAGE_KEY = 'sonic_chronos_2026_slots_v3';
const ACTIVE_SLOT_KEY = 'sonic_chronos_2026_active_slot_v3';
const IDB_NAME = 'sonic_chronos_2026_idb';
const IDB_STORE = 'saves';

const VALID_ACHIEVEMENT_IDS = new Set<string>(ACHIEVEMENT_LIST.map((a) => a.id));
const VALID_CHAR_IDS = new Set<string>(CHARACTER_ROSTER.map((c) => c.id));
const SLOT_IDS: SaveSlotId[] = ['slot1', 'slot2', 'slot3'];

export function createBlankSlot(slotId: SaveSlotId): SaveProgress {
  const num = slotId.slice(-1);
  return {
    slotId,
    slotName: `File ${num}`,
    saveMode: 'auto',
    lastLevel: 1,
    lastChar: 'sonic',
    updatedAtMs: Date.now(),
    unlockedLevel: 1,
    unlockedCutscenes: ['intro'],
    unlockedAchievements: [],
    gameBeaten: false,
    totalBoxesBroken: 0,
    bestCombo: 0,
    records: {},
    timeAttackGhosts: {},
  };
}

export function sanitizeProgress(
  raw: Partial<SaveProgress> | null | undefined,
  slotId: SaveSlotId
): SaveProgress {
  const blank = createBlankSlot(slotId);
  if (!raw || typeof raw !== 'object') return blank;

  const records: Record<string, LevelBestRecord> = {};
  let highestCleared = 0;
  let totalEmeralds = 0;
  if (raw.records && typeof raw.records === 'object') {
    for (const [k, v] of Object.entries(raw.records)) {
      const m = /^L([1-9]|1[0-9]|20)$/.exec(k);
      if (!m || !v || typeof v !== 'object') continue;
      const lvlNum = Number(m[1]);
      const cleared = Boolean(v.cleared);
      const emeraldEarned = Boolean(v.emeraldEarned);
      if (cleared && lvlNum > highestCleared) highestCleared = lvlNum;
      if (emeraldEarned) totalEmeralds++;
      records[k] = {
        bestTimeMs: Math.max(0, Math.round(Number(v.bestTimeMs) || 65000)),
        bestRank: (['S', 'A', 'B', 'C'].includes(v.bestRank) ? v.bestRank : 'C') as RankGrade,
        bestScore: Math.max(0, Math.round(Number(v.bestScore) || 0)),
        pinkOrbFound: Boolean(v.pinkOrbFound),
        emeraldEarned,
        cleared,
      };
    }
  }

  const rawUnlocked =
    typeof raw.unlockedLevel === 'number' && Number.isFinite(raw.unlockedLevel)
      ? Math.max(1, Math.min(20, Math.floor(raw.unlockedLevel)))
      : 1;
  const reconciledUnlocked = Math.min(20, Math.max(rawUnlocked, highestCleared + 1));

  const cutscenesSet = new Set<CutsceneId>(['intro']);
  if (Array.isArray(raw.unlockedCutscenes)) {
    for (const c of raw.unlockedCutscenes) {
      if (typeof c === 'string' && c in CUTSCENES) {
        cutscenesSet.add(c as CutsceneId);
      }
    }
  }

  const achievementsSet = new Set<AchievementId>();
  if (Array.isArray(raw.unlockedAchievements)) {
    for (const a of raw.unlockedAchievements) {
      if (typeof a === 'string' && VALID_ACHIEVEMENT_IDS.has(a)) {
        achievementsSet.add(a as AchievementId);
      }
    }
  }

  const gameBeaten = Boolean(raw.gameBeaten || records['L20']?.cleared);
  const saveMode: SaveMode = raw.saveMode === 'manual' ? 'manual' : 'auto';
  const lastLevelRaw =
    typeof raw.lastLevel === 'number' && Number.isFinite(raw.lastLevel)
      ? Math.floor(raw.lastLevel)
      : 1;
  const lastLevel = Math.max(1, Math.min(reconciledUnlocked, lastLevelRaw));

  let lastChar: CharacterId =
    typeof raw.lastChar === 'string' && VALID_CHAR_IDS.has(raw.lastChar)
      ? (raw.lastChar as CharacterId)
      : 'sonic';
  if (lastChar === 'super-sonic' && totalEmeralds < 5) {
    lastChar = 'sonic';
  }

  const timeAttackGhosts: Record<string, GhostReplayData> = {};
  if (raw.timeAttackGhosts && typeof raw.timeAttackGhosts === 'object') {
    for (const [k, g] of Object.entries(raw.timeAttackGhosts)) {
      if (!/^L([1-9]|1[0-9]|20)$/.test(k) || !g || typeof g !== 'object') continue;
      if (!Array.isArray(g.ghostPacked) || g.ghostPacked.length < 6) continue;
      const lvl = Math.max(1, Math.min(20, Math.floor(Number(g.levelNumber) || 1)));
      const packed = g.ghostPacked
        .slice(0, 2700)
        .map((n) => Math.round(Number(n) || 0));
      const aligned = packed.slice(0, Math.floor(packed.length / 6) * 6);
      if (aligned.length < 6) continue;
      timeAttackGhosts[k] = {
        id: String(g.id || `local-pb-L${lvl}`),
        levelNumber: lvl,
        characterId:
          typeof g.characterId === 'string' && VALID_CHAR_IDS.has(g.characterId)
            ? (g.characterId as CharacterId)
            : 'sonic',
        runnerName: String(g.runnerName || 'You (PB)').slice(0, 32),
        timeMs: Math.max(1000, Math.round(Number(g.timeMs) || 60000)),
        score: Math.max(0, Math.round(Number(g.score) || 0)),
        rank: (['S', 'A', 'B', 'C'].includes(g.rank) ? g.rank : 'A') as RankGrade,
        ghostPacked: aligned,
        source:
          g.source === 'cloud-pb' || g.source === 'global' ? g.source : 'local-pb',
        updatedAtMs: Number(g.updatedAtMs) || Date.now(),
      };
    }
  }

  return {
    slotId,
    slotName:
      typeof raw.slotName === 'string' && raw.slotName.trim().length > 0
        ? raw.slotName.trim().slice(0, 40)
        : blank.slotName,
    saveMode,
    lastLevel,
    lastChar,
    updatedAtMs:
      typeof raw.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs)
        ? raw.updatedAtMs
        : Date.now(),
    unlockedLevel: reconciledUnlocked,
    unlockedCutscenes: Array.from(cutscenesSet),
    unlockedAchievements: Array.from(achievementsSet),
    gameBeaten,
    totalBoxesBroken:
      typeof raw.totalBoxesBroken === 'number' && Number.isFinite(raw.totalBoxesBroken)
        ? Math.max(0, Math.floor(raw.totalBoxesBroken))
        : 0,
    bestCombo:
      typeof raw.bestCombo === 'number' && Number.isFinite(raw.bestCombo)
        ? Math.max(0, Math.floor(raw.bestCombo))
        : 0,
    records,
    timeAttackGhosts,
  };
}

export function loadActiveSlotId(): SaveSlotId {
  try {
    const val = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (val === 'slot1' || val === 'slot2' || val === 'slot3') return val;
  } catch {
    // Ignore storage access errors
  }
  return 'slot1';
}

export function saveActiveSlotId(slotId: SaveSlotId): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
  } catch {
    // Ignore storage access errors
  }
}

export function loadAllSlotsLocal(): Record<SaveSlotId, SaveProgress> {
  const result: Record<SaveSlotId, SaveProgress> = {
    slot1: createBlankSlot('slot1'),
    slot2: createBlankSlot('slot2'),
    slot3: createBlankSlot('slot3'),
  };

  try {
    const rawSlots = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (rawSlots) {
      const parsed = JSON.parse(rawSlots) as Partial<Record<SaveSlotId, Partial<SaveProgress>>>;
      for (const id of SLOT_IDS) {
        if (parsed && parsed[id]) {
          result[id] = sanitizeProgress(parsed[id], id);
        }
      }
      return result;
    }

    // Migrate legacy v2 single save into slot1 if present
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw) as Partial<SaveProgress>;
      result.slot1 = sanitizeProgress(parsedLegacy, 'slot1');
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(result));
    }
  } catch {
    // Ignore parse errors
  }

  return result;
}

function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeSlotsToIdb(slots: Record<SaveSlotId, SaveProgress>): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(slots, 'all_slots_v3');
    db.close();
  } catch {
    db.close();
  }
}

export async function readSlotsFromIdb(): Promise<Record<SaveSlotId, SaveProgress> | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('all_slots_v3');
      req.onsuccess = () => {
        db.close();
        const val = req.result as Partial<Record<SaveSlotId, Partial<SaveProgress>>> | undefined;
        if (!val || typeof val !== 'object') {
          resolve(null);
          return;
        }
        resolve({
          slot1: sanitizeProgress(val.slot1, 'slot1'),
          slot2: sanitizeProgress(val.slot2, 'slot2'),
          slot3: sanitizeProgress(val.slot3, 'slot3'),
        });
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function saveSlotLocally(
  progress: SaveProgress
): { ok: boolean; slots: Record<SaveSlotId, SaveProgress>; error?: string } {
  const sanitized = sanitizeProgress(
    { ...progress, updatedAtMs: Date.now() },
    progress.slotId
  );
  const all = loadAllSlotsLocal();
  all[sanitized.slotId] = sanitized;

  try {
    localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(all));
    // Also mirror slot1 to legacy key so nothing ever regresses
    if (sanitized.slotId === 'slot1') {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(sanitized));
    }
    void writeSlotsToIdb(all);
    return { ok: true, slots: all };
  } catch (err) {
    // Fallback to IndexedDB even if localStorage quota fails
    void writeSlotsToIdb(all);
    return {
      ok: false,
      slots: all,
      error: err instanceof Error ? err.message : 'Local storage write failed',
    };
  }
}

export function saveAllSlotsLocally(
  slots: Record<SaveSlotId, SaveProgress>
): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(slots));
    void writeSlotsToIdb(slots);
    return { ok: true };
  } catch (err) {
    void writeSlotsToIdb(slots);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to persist slots',
    };
  }
}

export function exportSlotJson(progress: SaveProgress): string {
  return JSON.stringify(
    {
      format: 'sonic-chronos-2026-save-v3',
      exportedAt: new Date().toISOString(),
      data: sanitizeProgress(progress, progress.slotId),
    },
    null,
    2
  );
}

export function importSlotJson(jsonText: string, targetSlotId: SaveSlotId): SaveProgress {
  const parsed = JSON.parse(jsonText) as { format?: string; data?: Partial<SaveProgress> } & Partial<SaveProgress>;
  const raw = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  return sanitizeProgress({ ...raw, slotId: targetSlotId, updatedAtMs: Date.now() }, targetSlotId);
}
