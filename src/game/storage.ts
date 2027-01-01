import { createDefaultSave, todayKey } from './data';
import type { BestiaryLevel, BossId, SaveData } from './types';

const STORAGE_KEY = 'realm_guardian_save_v2';

export function loadSaveData(): SaveData {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || parsed.version !== 1) return fallback;

    const merged: SaveData = {
      ...fallback,
      ...parsed,
      materials: { ...fallback.materials, ...(parsed.materials ?? {}) },
      ownedEquipment: Array.isArray(parsed.ownedEquipment) && parsed.ownedEquipment.length > 0
        ? parsed.ownedEquipment
        : fallback.ownedEquipment,
      equipmentLevels: { ...fallback.equipmentLevels, ...(parsed.equipmentLevels ?? {}) },
      loadouts: {
        SWORD: parsed.loadouts?.SWORD ?? fallback.loadouts.SWORD,
        SPEAR: parsed.loadouts?.SPEAR ?? fallback.loadouts.SPEAR,
        CROSSBOW: parsed.loadouts?.CROSSBOW ?? fallback.loadouts.CROSSBOW,
      },
      bestiaryLevels: { ...fallback.bestiaryLevels, ...(parsed.bestiaryLevels ?? {}) },
      seenBossMoves: { ...fallback.seenBossMoves, ...(parsed.seenBossMoves ?? {}) },
      unlockedBosses: Array.isArray(parsed.unlockedBosses) && parsed.unlockedBosses.length > 0
        ? parsed.unlockedBosses
        : ['boss_1'],
      defeatedCounts: { ...fallback.defeatedCounts, ...(parsed.defeatedCounts ?? {}) },
      dailyPurchase:
        parsed.dailyPurchase?.date === todayKey()
          ? parsed.dailyPurchase
          : { date: todayKey(), bought: 0 },
    };
    return merged;
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors in restricted iframes
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSaveData(fresh);
  return fresh;
}

const BESTIARY_RANK: Record<BestiaryLevel, number> = {
  UNMET: 0,
  ENCOUNTERED: 1,
  SEEN_MOVES: 2,
  DEFEATED: 3,
};

export function upgradeBestiaryLevel(save: SaveData, bossId: BossId, next: BestiaryLevel): SaveData {
  const cur = save.bestiaryLevels[bossId] ?? 'UNMET';
  if (BESTIARY_RANK[next] <= BESTIARY_RANK[cur]) return save;
  return {
    ...save,
    bestiaryLevels: { ...save.bestiaryLevels, [bossId]: next },
  };
}
