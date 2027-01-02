import { BOSS_DATA, CLASS_DATA, EQUIPMENT_MAP, MATERIAL_MAP } from './data';
import type { BossId, EquipmentData, EquipmentSlot, MaterialRarity, WeaponType } from './types';

export type Lang = 'vi' | 'en';

const LANG_STORAGE_KEY = 'realm_guardian_lang_v1';

let currentLang: Lang = (() => {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(LANG_STORAGE_KEY) : null;
    return saved === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
})();

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  currentLang = lang;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
  } catch {
    // ignore storage errors
  }
}

export function toggleLang(): Lang {
  const next: Lang = currentLang === 'vi' ? 'en' : 'vi';
  setLang(next);
  return next;
}

export const UI_TEXT = {
  vi: {
    langButton: 'VI',
    langMenuLabel: 'Ngôn ngữ: Tiếng Việt',
    titleSubtitle: 'Trạm Gác & Bốn Vết Nứt Cổ',
    continueBtn: 'Tiếp tục',
    newGameBtn: 'Game mới',
    soundOn: 'Âm thanh: Bật',
    soundOff: 'Âm thanh: Tắt',
    muteShort: 'Tắt',
    soundShort: 'Loa',
    zoneTraining: 'Khu Tập',
    zoneHub: 'Trạm Gác',
    dummyLabel: 'Dummy',
    on: 'BẬT',
    off: 'TẮT',
    chest: 'Rương',
    blacksmith: 'Thợ rèn',
    quest: 'Quest',
    bestiary: 'Bestiary',
    debugUnlock: 'Mở khoá 4 Boss (+500G)',
    debugGodOn: 'Bất tử: BẬT',
    debugGodOff: 'Bất tử: TẮT',
    hintMove: 'A/D Di chuyển',
    hintJump: 'Space Nhảy',
    hintLookUp: 'W Nhìn lên',
    hintInteract: 'F Tương tác',
    hintAttack: 'J / W+J Đánh',
    charge: 'Charge',
    ammoLabel: 'Sạc tên',
    arrows: 'Tên',
    missingDash: 'Khuyết',
    dashWord: 'Lướt',
    healFullTip: 'HP đang đầy',
    healNeedEnergyTip: (e: number) => `Cần ${e} Energy để hồi máu`,
    healPressTip: (e: number) => `Nhấn H để hồi máu (${e}E)`,
    closeLabel: 'F / Esc · Đóng',
    backToChest: 'Quay lại Rương',
    artifactNote: 'Artifact trang bị không làm thay đổi hình ảnh nhân vật.',
    materialTab: 'Material',
    equipmentTab: 'Equipment',
    prevPage: 'Trang trước',
    nextPage: 'Trang sau',
    materialBox: (p: number, t: number) => `Hộp nguyên liệu · Trang ${p}/${t}`,
    typeLabel: 'Loại:',
    dropsFrom: 'Rơi từ:',
    ownedQty: 'Đang có:',
    usedFor: 'Dùng cho:',
    rarityLegend: 'T = Thường · Đ = Đặc trưng · H = Hiếm',
    equippedHeading: 'Đang trang bị',
    clickToUnequip: 'Bấm để tháo trang bị',
    empty: 'Trống',
    ownedHeading: 'Đã sở hữu',
    weaponTab: 'Vũ khí',
    artifactTab: 'Artifact',
    charmTab: 'Charm',
    noEquipment: 'Chưa có trang bị nào.',
    ammoStat: 'Sạc',
    reloadStat: 'Nạp',
    arrowUnit: 'mũi',
    passiveLabel: 'Nội tại',
    traitLabel: 'Đặc tính',
    crossbowAmmoNote: (max: number, sec: number) =>
      `Thông số nạp tên do Vũ khí Nỏ quyết định (${max} mũi · ${sec}s/mũi).`,
    inAir: 'trên không',
    yes: 'Có',
    no: 'Không',
    equippedSummary: 'Trang bị đang mặc',
    questTarget: 'Mục tiêu Quest',
    realmPrefix: (r: string) => `Cõi ${r}`,
    noBestiaryEntry: 'Chưa có ghi chép Bestiary.',
    enterBattle: 'Vào trận',
    questBoard: 'Bảng Quest',
    goldWord: 'Vàng',
    defeatedCount: (n: number) => `Đã hạ ×${n}`,
    ready: 'Sẵn sàng',
    locked: 'Đã khoá',
    unlockPrevBoss: 'Hạ boss trước để mở vết nứt tiếp theo.',
    timeLimit: 'Giới hạn:',
    reward: 'Thưởng:',
    fee: 'Phí:',
    freeFirstTime: 'Miễn phí lần đầu',
    openLoadout: 'Mở Loadout',
    acceptQuest: 'Nhận quest',
    craftTab: 'Chế tạo',
    upgradeTab: 'Nâng cấp',
    buyMatTab: (rem: number, max: number) => `Mua nguyên liệu (${rem}/${max})`,
    ownedBadge: 'Đã sở hữu',
    craftedBtn: 'Đã rèn',
    craftNowBtn: 'Rèn ngay',
    maxedBtn: 'Đã tối đa',
    upgradeBtn: 'Nâng cấp',
    dailyBuyNote: (rem: number, max: number) => `Hôm nay còn ${rem}/${max} lượt mua nguyên liệu cơ bản.`,
    ownedCountShort: 'Đang có:',
    dropsFromShort: 'Rơi từ',
    lvUnmet: 'Chưa gặp',
    lvEncountered: 'Đã gặp',
    lvSeenMoves: 'Đã thấy chiêu',
    lvDefeated: 'Đã hạ',
    unmetDesc: 'Chưa chạm trán sinh vật này trong Vết Nứt.',
    hasBreakBar: 'Có Break Bar ẩn',
    noBreakBar: 'Không có Break Bar',
    defeatedTimes: (n: number) => `Đã hạ: ${n} lần`,
    movesHeading: 'Chiêu thức & Telegraph',
    unseenMove: 'Chiêu chưa quan sát',
    dropsHeading: 'Nguyên liệu rơi',
    formHintLabel: 'Gợi ý Form:',
    pauseTitle: 'Tạm dừng',
    resumeBtn: 'Tiếp tục',
    returnHubBtn: 'Về Trạm Gác',
    debugOnBtn: 'Bật Debug (F3)',
    debugOffBtn: 'Tắt Debug (F3)',
    mainMenuBtn: 'Menu chính',
    victory: 'Chiến thắng',
    timeWord: 'Thời gian',
    goldEarned: 'Vàng nhận được',
    materialsCollected: 'Nguyên liệu thu thập',
    retryBtn: (fee: number) => (fee > 0 ? `Đánh lại (${fee} G)` : 'Đánh lại (Free)'),
    comingSoon: 'Sắp mở',
    trainingBanner: 'Khu Sân Tập · Combat Bật',
    dummyParryable: 'Parry được!',
    dummyAttack: 'Dummy · Tấn công',
    dummyIdle: 'Dummy · Đứng yên',
    debugC1: 'C1 · 1.5u (Chạm)',
    debugC2: 'C2 · 3.0u (Giữ)',
    debugC3: 'C3 · 8.0u (Bám tường)',
    parryWord: 'PARRY!',
    counterWord: 'PHẢN ĐÒN!',
    outOfArrows: 'Hết sạc tên',
    hpFullFloat: 'HP đầy',
    needEnergyFloat: (e: number) => `Cần ${e}E`,
    needGroundFloat: 'Cần đứng đất',
    failTimeUp: 'Hết thời gian',
    failNoHp: 'Hết HP',
    skillFallback: 'Kỹ năng',
  },
  en: {
    langButton: 'EN',
    langMenuLabel: 'Language: English',
    titleSubtitle: 'The Outpost & Four Ancient Rifts',
    continueBtn: 'Continue',
    newGameBtn: 'New Game',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    muteShort: 'Mute',
    soundShort: 'SFX',
    zoneTraining: 'Training',
    zoneHub: 'Outpost',
    dummyLabel: 'Dummy',
    on: 'ON',
    off: 'OFF',
    chest: 'Chest',
    blacksmith: 'Blacksmith',
    quest: 'Quest',
    bestiary: 'Bestiary',
    debugUnlock: 'Unlock 4 Bosses (+500G)',
    debugGodOn: 'God Mode: ON',
    debugGodOff: 'God Mode: OFF',
    hintMove: 'A/D Move',
    hintJump: 'Space Jump',
    hintLookUp: 'W Look up',
    hintInteract: 'F Interact',
    hintAttack: 'J / W+J Attack',
    charge: 'Charge',
    ammoLabel: 'Ammo',
    arrows: 'Arrows',
    missingDash: 'No',
    dashWord: 'Dash',
    healFullTip: 'HP is full',
    healNeedEnergyTip: (e: number) => `Need ${e} Energy to heal`,
    healPressTip: (e: number) => `Press H to heal (${e}E)`,
    closeLabel: 'F / Esc · Close',
    backToChest: 'Back to Chest',
    artifactNote: 'Equipped Artifacts do not change character appearance.',
    materialTab: 'Material',
    equipmentTab: 'Equipment',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    materialBox: (p: number, t: number) => `Material Box · Page ${p}/${t}`,
    typeLabel: 'Rarity:',
    dropsFrom: 'Drops from:',
    ownedQty: 'Owned:',
    usedFor: 'Used for:',
    rarityLegend: 'C = Common · U = Uncommon · R = Rare',
    equippedHeading: 'Equipped',
    clickToUnequip: 'Click to unequip',
    empty: 'Empty',
    ownedHeading: 'Owned',
    weaponTab: 'Weapons',
    artifactTab: 'Artifact',
    charmTab: 'Charm',
    noEquipment: 'No equipment owned yet.',
    ammoStat: 'Ammo',
    reloadStat: 'Reload',
    arrowUnit: 'arrow',
    passiveLabel: 'Passive',
    traitLabel: 'Class Info',
    crossbowAmmoNote: (max: number, sec: number) =>
      `Bolt reload stats come from the equipped Crossbow (${max} bolts · ${sec}s/bolt).`,
    inAir: 'airborne',
    yes: 'Yes',
    no: 'No',
    equippedSummary: 'Active Gear',
    questTarget: 'Quest Target',
    realmPrefix: (r: string) => `${r} Realm`,
    noBestiaryEntry: 'No Bestiary entry yet.',
    enterBattle: 'Enter Fight',
    questBoard: 'Quest Board',
    goldWord: 'Gold',
    defeatedCount: (n: number) => `Slain ×${n}`,
    ready: 'Ready',
    locked: 'Locked',
    unlockPrevBoss: 'Defeat the previous boss to open the next rift.',
    timeLimit: 'Time limit:',
    reward: 'Reward:',
    fee: 'Fee:',
    freeFirstTime: 'Free first attempt',
    openLoadout: 'Open Loadout',
    acceptQuest: 'Accept Quest',
    craftTab: 'Craft',
    upgradeTab: 'Upgrade',
    buyMatTab: (rem: number, max: number) => `Buy Materials (${rem}/${max})`,
    ownedBadge: 'Owned',
    craftedBtn: 'Crafted',
    craftNowBtn: 'Craft Now',
    maxedBtn: 'Maxed',
    upgradeBtn: 'Upgrade',
    dailyBuyNote: (rem: number, max: number) => `${rem}/${max} basic material purchases left today.`,
    ownedCountShort: 'Owned:',
    dropsFromShort: 'Drops from',
    lvUnmet: 'Unseen',
    lvEncountered: 'Met',
    lvSeenMoves: 'Moves Seen',
    lvDefeated: 'Defeated',
    unmetDesc: 'You have not encountered this creature in the Rifts yet.',
    hasBreakBar: 'Has hidden Break Bar',
    noBreakBar: 'No Break Bar',
    defeatedTimes: (n: number) => `Defeated: ${n}x`,
    movesHeading: 'Moves & Telegraphs',
    unseenMove: 'Unobserved move',
    dropsHeading: 'Material Drops',
    formHintLabel: 'Form Tip:',
    pauseTitle: 'Paused',
    resumeBtn: 'Resume',
    returnHubBtn: 'Return to Outpost',
    debugOnBtn: 'Enable Debug (F3)',
    debugOffBtn: 'Disable Debug (F3)',
    mainMenuBtn: 'Main Menu',
    victory: 'Victory',
    timeWord: 'Time',
    goldEarned: 'Gold Earned',
    materialsCollected: 'Materials Collected',
    retryBtn: (fee: number) => (fee > 0 ? `Retry (${fee} G)` : 'Retry (Free)'),
    comingSoon: 'Coming soon',
    trainingBanner: 'Training Zone · Combat On',
    dummyParryable: 'Parryable!',
    dummyAttack: 'Dummy · Attacking',
    dummyIdle: 'Dummy · Idle',
    debugC1: 'C1 · 1.5u (Tap)',
    debugC2: 'C2 · 3.0u (Hold)',
    debugC3: 'C3 · 8.0u (Wall Jump)',
    parryWord: 'PARRY!',
    counterWord: 'COUNTER!',
    outOfArrows: 'No bolts left',
    hpFullFloat: 'HP Full',
    needEnergyFloat: (e: number) => `Need ${e}E`,
    needGroundFloat: 'Must be grounded',
    failTimeUp: 'Time expired',
    failNoHp: 'Out of HP',
    skillFallback: 'Skill',
  },
} as const;

export function t(lang: Lang = currentLang) {
  return UI_TEXT[lang];
}

export function getRarityGlyph(rarity: MaterialRarity, lang: Lang = currentLang): string {
  if (lang === 'en') return rarity === 'COMMON' ? 'C' : rarity === 'UNCOMMON' ? 'U' : 'R';
  return rarity === 'COMMON' ? 'T' : rarity === 'UNCOMMON' ? 'Đ' : 'H';
}

export function getRarityLabel(rarity: MaterialRarity, lang: Lang = currentLang): string {
  if (lang === 'en') return rarity === 'COMMON' ? 'Common' : rarity === 'UNCOMMON' ? 'Uncommon' : 'Rare';
  return rarity === 'COMMON' ? 'Thường' : rarity === 'UNCOMMON' ? 'Đặc trưng' : 'Hiếm';
}

export function getSlotLabel(slot: EquipmentSlot, lang: Lang = currentLang): string {
  if (slot === 'WEAPON') return lang === 'en' ? 'Weapon' : 'Vũ khí';
  if (slot === 'HEAD') return 'Artifact I';
  if (slot === 'BODY') return 'Artifact II';
  if (slot === 'LEGS') return 'Artifact III';
  if (slot === 'HANDS') return 'Artifact IV';
  return 'Charm';
}

export function getRealmLabel(realm: string, lang: Lang = currentLang): string {
  if (lang === 'en') {
    return realm === 'ELEMENT' ? 'Elemental' : realm === 'CHAOS' ? 'Chaos' : realm === 'CYBER' ? 'Cyber' : 'Void';
  }
  return realm === 'ELEMENT' ? 'Nguyên Tố' : realm === 'CHAOS' ? 'Hỗn Loạn' : realm === 'CYBER' ? 'Cyber' : 'Hư Vô';
}

export function getTelegraphLabel(type: 'YELLOW' | 'RED' | 'BLUE', lang: Lang = currentLang): string {
  if (lang === 'en') {
    return type === 'YELLOW' ? 'Yellow · Normal' : type === 'RED' ? 'Red · Unblockable' : 'Blue · Parryable';
  }
  return type === 'YELLOW' ? 'Vàng · Đòn thường' : type === 'RED' ? 'Đỏ · Không đỡ được' : 'Xanh · Phản đòn được';
}

const STATION_EN: Record<string, { label: string; prompt?: string }> = {
  DUMMY_SWITCH: { label: 'Dummy', prompt: '[F] Toggle Dummy' },
  CHEST: { label: 'Chest', prompt: '[F] Open Chest' },
  BLACKSMITH: { label: 'Forge', prompt: '[F] Blacksmith' },
  QUEST_BOARD: { label: 'Quest Board', prompt: '[F] Quest Board' },
  SHOP: { label: 'Shop' },
  EVENT: { label: 'Event' },
  PORTAL: { label: 'Gate', prompt: '[F] Select Quest' },
};

export function getStationText(
  station: { id: string; label: string; prompt?: string },
  lang: Lang = currentLang
): { label: string; prompt?: string } {
  if (lang === 'vi') return { label: station.label, prompt: station.prompt };
  return STATION_EN[station.id] ?? { label: station.label, prompt: station.prompt };
}

const CLASS_EN: Record<
  WeaponType,
  {
    displayName: string;
    weaponLabel: string;
    ultName: string;
    ultSummary: string;
    lostTraitLabel: string;
    forms: Record<string, { label: string; summary: string }>;
  }
> = {
  SWORD: {
    displayName: 'Sword',
    weaponLabel: 'Sword',
    ultName: 'By Ultimate Form',
    ultSummary: 'F1 fires a massive piercing wave · F2 dashes with a 2-hit Heavenly Slash (100 Energy).',
    lostTraitLabel: 'No Double Jump',
    forms: {
      skill_f1: { label: 'F1 · Backstep Slash', summary: 'Dash backward with a wide slash, clearing normal projectiles & leaving afterimages.' },
      skill_f2: { label: 'F2 · Parry', summary: 'Raise a wide guard (35f, max 2 stacks); successful Parry counters hard & deals heavy Break.' },
      ult_f1: { label: 'F1 · Void Judgment', summary: 'Stand and fire a huge armor-piercing blade wave (100 Energy).' },
      ult_f2: { label: 'F2 · Heavenly Slash', summary: 'Dash forward through enemies with 2 rapid slashes, clearing projectiles (100 Energy).' },
    },
  },
  SPEAR: {
    displayName: 'Spear',
    weaponLabel: 'Spear',
    ultName: 'Cyclone Deflect',
    ultSummary: 'Spin continuously with full i-frames & slice enemy projectiles (60 Energy).',
    lostTraitLabel: 'No Dash',
    forms: {
      charge_f1: { label: 'F1 · Piercing Thrust', summary: 'Hold at least 1.0s to unleash a heavy piercing thrust.' },
      charge_f2: { label: 'F2 · 3-Spin Slash', summary: 'Under 1s = normal attack; 1s/2s/3s = 1/2/3 spin slashes around you (ground only; jump cancels).' },
      skill_f1: { label: 'F1 · Dash Thrust', summary: 'Thrust forward across the same distance as Dash, piercing targets.' },
      skill_f2: { label: 'F2 · Jumping Spin', summary: 'Jump up and perform 1 spin slash that clears projectiles (max 2 stacks).' },
    },
  },
  CROSSBOW: {
    displayName: 'Crossbow',
    weaponLabel: 'Crossbow',
    ultName: 'Colossal Bolt',
    ultSummary: 'Refill bolts & fire 1 giant piercing bolt along your aim direction that destroys enemy projectiles (100 Energy).',
    lostTraitLabel: 'No Charge · HP ×0.7',
    forms: {
      normal_f1: { label: 'F1 · Arc Volley', summary: 'Fire all loaded piercing bolts in an arc along your aim direction (forward / up / down).' },
      normal_f2: { label: 'F2 · Piercing Bolt', summary: 'Fire 1 piercing bolt along your aim direction with high damage & Break.' },
      skill_f1: { label: 'F1 · Kickup', summary: 'Launch upward & reset Dash / Double Jump (no damage).' },
      skill_f2: { label: 'F2 · Retreat Shot', summary: 'Hop backward firing 3 bolts & restore ceil(max ammo / 2) bolts.' },
    },
  },
};

export function getClassText(weaponType: WeaponType, lang: Lang = currentLang) {
  const base = CLASS_DATA[weaponType];
  if (lang === 'vi') {
    return {
      displayName: base.displayName,
      weaponLabel: base.weaponLabel,
      ultName: base.ultName,
      ultSummary: base.ultSummary,
      lostTraitLabel: base.lostTraitLabel,
    };
  }
  const en = CLASS_EN[weaponType];
  return {
    displayName: en.displayName,
    weaponLabel: en.weaponLabel,
    ultName: en.ultName,
    ultSummary: en.ultSummary,
    lostTraitLabel: en.lostTraitLabel,
  };
}

export function getFormText(
  weaponType: WeaponType,
  form: { id: string; label: string; summary: string },
  lang: Lang = currentLang
): { label: string; summary: string } {
  if (lang === 'vi') return { label: form.label, summary: form.summary };
  return CLASS_EN[weaponType]?.forms[form.id] ?? { label: form.label, summary: form.summary };
}

const MATERIAL_EN: Record<string, { name: string; usedFor: string }> = {
  mat_earth_shard: { name: 'Ancient Stone Shard', usedFor: 'Craft & upgrade Sword / Earth Artifacts' },
  mat_earth_core: { name: 'Seismic Core', usedFor: 'Craft T2 Weapons & Relics' },
  mat_earth_heart: { name: 'Golem Heart', usedFor: 'Craft Guardian Artifact & Earth Charm' },
  mat_crow_feather: { name: 'Black Crow Feather', usedFor: 'Craft & upgrade Crossbow / Chaos Artifacts' },
  mat_crow_ash: { name: 'Blood-Sigil Ash', usedFor: 'Craft T2 Weapons' },
  mat_crow_sigil: { name: 'Necro Sigil', usedFor: 'Craft Blood-Sigil Charm' },
  mat_cyber_bolt: { name: 'Cold Steel Core', usedFor: 'Craft & upgrade Cyber Weapons' },
  mat_cyber_coil: { name: 'Plasma Coil', usedFor: 'Craft Pulse Crossbow' },
  mat_cyber_chip: { name: 'Ancient Mainboard', usedFor: 'Craft Overclock Charm' },
  mat_void_dust: { name: 'Void Dust', usedFor: 'High-tier upgrades' },
  mat_void_lens: { name: 'Warped Lens', usedFor: 'Craft Void Weapons' },
  mat_void_eye: { name: 'Rift Pupil', usedFor: 'Craft Rift Charm' },
};

export function getMaterialText(id: string, lang: Lang = currentLang): { name: string; usedFor: string } {
  const base = MATERIAL_MAP[id];
  if (!base) return { name: id, usedFor: '' };
  if (lang === 'vi') return { name: base.name, usedFor: base.usedFor };
  return MATERIAL_EN[id] ?? { name: base.name, usedFor: base.usedFor };
}

const EQUIPMENT_EN: Record<string, string> = {
  sword_iron: 'Outpost Iron Sword',
  spear_iron: 'Old Steel Spear',
  crossbow_iron: 'Hardwood Crossbow',
  sword_golem: 'Magma Blade',
  spear_crow: 'Crowblood Spear',
  crossbow_cyber: 'Pulse Crossbow',
  head_warden: 'Golem Stone Seal',
  body_warden: 'Outpost Relic',
  hands_crow: 'Crowshadow Claw',
  legs_cyber: 'Ancient Thruster Core',
  charm_breaker: 'Armorbreaker Charm',
  charm_rift: 'Eye of the Rift',
};

export function getEquipmentName(id: string, lang: Lang = currentLang): string {
  const base = EQUIPMENT_MAP[id];
  if (!base) return id;
  if (lang === 'vi') return base.name;
  return EQUIPMENT_EN[id] ?? base.name;
}

export function getBonusLabel(bonus: EquipmentData['bonuses'][number], lang: Lang = currentLang): string {
  if (lang === 'vi') return bonus.label;
  const pct = Math.round(bonus.value * 100);
  if (bonus.stat === 'HP_FLAT') return `+${bonus.value} Max HP`;
  if (bonus.stat === 'ATK_PCT') return `+${pct}% ATK`;
  if (bonus.stat === 'BREAK_PCT') return `+${pct}% Break Power`;
  if (bonus.stat === 'DEF_PCT') return `+${pct}% Damage Reduction`;
  if (bonus.stat === 'ENERGY_REGEN') return `+${pct}% Energy Regen`;
  return bonus.label;
}

const BOSS_EN: Record<
  BossId,
  {
    displayName: string;
    lore: string;
    bestiaryDescription: string;
    formHint: string;
    moves: Record<string, string>;
  }
> = {
  boss_1: {
    displayName: 'Earth Golem',
    lore: 'An ancient sentinel awakened by the rift, treating every moving thing as an intruder.',
    bestiaryDescription: 'Slow but heavy. The ground shakes right before its big blows.',
    formHint: 'Use Sword F2 Parry or Spear Charge to fill the Break Bar rapidly.',
    moves: {
      slam: 'One-Hand Slam',
      rush: 'Bull Rush',
      rocks: 'Falling Rocks & Shockwave',
    },
  },
  boss_2: {
    displayName: 'Crow Necromancer',
    lore: 'A scholar who traded his voice for a flock of servants from beyond.',
    bestiaryDescription: 'Never fights alone. Has no Break Bar.',
    formHint: 'Favor wide Sword slashes or Spear F2 Gale Sweep to clear crows & orbs.',
    moves: {
      summon: 'Summon Crows',
      orbs: 'Blood-Sigil Orbs',
      rush_slash: 'Soul-Reap Dash',
    },
  },
  boss_3: {
    displayName: 'Combat Drone',
    lore: 'A patrol machine still executing the final order of a silent city.',
    bestiaryDescription: 'Keeps its distance and locks on before diving down.',
    formHint: 'Use the Crossbow to chip it down while airborne, or pogo as it dives.',
    moves: {
      volley: 'Plasma Volley',
      dive: 'Target Lock & Dive',
      sweep: 'Strafing Laser Sweep',
    },
  },
  boss_4: {
    displayName: 'Fly Eyes',
    lore: 'The eye of the void, seeing where it will arrive before it moves.',
    bestiaryDescription: 'Watch where space distorts.',
    formHint: 'Keep moving and react quickly when red beams telegraph.',
    moves: {
      teleport_dive: 'Teleport Dive',
      optic_beam: 'Void Optic Beam',
      radial: 'Eyeball Barrage',
    },
  },
};

export function getBossText(bossId: BossId, lang: Lang = currentLang) {
  const base = BOSS_DATA[bossId];
  if (lang === 'vi') {
    return {
      displayName: base.displayName,
      lore: base.lore,
      bestiaryDescription: base.bestiaryDescription,
      formHint: base.formHint,
    };
  }
  const en = BOSS_EN[bossId];
  return {
    displayName: en.displayName,
    lore: en.lore,
    bestiaryDescription: en.bestiaryDescription,
    formHint: en.formHint,
  };
}

export function getMoveName(bossId: BossId, moveId: string, fallback: string, lang: Lang = currentLang): string {
  if (lang === 'vi') return fallback;
  return BOSS_EN[bossId]?.moves[moveId] ?? fallback;
}

export const BLACKSMITH_LINES_I18N: Record<
  'firstMeet' | 'missingMaterials' | 'afterBoss' | 'crafted' | 'dailyLimit' | 'bought',
  Record<Lang, string>
> = {
  firstMeet: {
    vi: 'Còn sống là tốt. Mang đồ về đây, ta rèn.',
    en: 'Still breathing? Good. Bring me the scraps and I will forge them.',
  },
  missingMaterials: {
    vi: 'Chưa đủ. Đi săn thêm đi.',
    en: 'Not enough. Go hunt some more.',
  },
  afterBoss: {
    vi: 'Vết nứt im hơn rồi. Đừng chủ quan.',
    en: 'The rift sounds quieter now. Do not get careless.',
  },
  crafted: {
    vi: 'Đồ mới chắc tay đấy. Thử ngay đi.',
    en: 'Solid new gear. Go test it out.',
  },
  dailyLimit: {
    vi: 'Hôm nay hết lượt mua nguyên liệu rồi.',
    en: 'All out of material stock for today.',
  },
  bought: {
    vi: 'Cầm lấy, mai quay lại nếu còn cần.',
    en: 'Take it. Come back tomorrow if you need more.',
  },
};

export function getBlacksmithUpgradedLine(name: string, level: number, lang: Lang = currentLang): string {
  return lang === 'en' ? `Upgraded ${name} to Lv.${level}.` : `Đã nâng ${name} lên cấp ${level}.`;
}
