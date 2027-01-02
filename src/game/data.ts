import type {
  BossData,
  BossId,
  ClassData,
  EquipmentData,
  MaterialData,
  MovementParams,
  SaveData,
  WeaponLoadout,
  WeaponType,
} from './types';

// Q-64: 1 unit = 32 px
export const MOVEMENT: MovementParams = {
  unitToPx: 32.0,
  maxRunSpeed: 8.0,
  jumpHeightMax: 3.5,
  jumpHeightMin: 1.5,
  fallGravityMultiplier: 1.5,
  doubleJumpRatio: 0.7,
  dashDistance: 6.2,
  dashFrames: 13,
  dashIFrameStart: 2,
  dashIFrameEnd: 9,
  dashCooldown: 0.55,
  wallSlideSpeed: 2.0,
  wallJumpVy: 15.2, // clears 8u well smoothly across all 3 classes without dash/double jump
  wallJumpVx: 10.6,
  wallJumpLockFrames: 8,
  coyoteFrames: 6,
  jumpBufferFrames: 6,
  inputBufferFrames: 8,
  hurtInvincibilityFrames: 60,
  hurtKnockback: 2.0,
};

export const HUB_WIDTH = 2880;
export const ARENA_WIDTH = 1440;
export const GROUND_Y = 580;
export const LOGICAL_HEIGHT = 720;

export const PLAYER_SPAWN_X = 1420;

// Mirrored training zone positioned to the LEFT of playerspawn:
// | khu tập (nghịch đảo: C3 <- C2 <- C1 <- Dummy <- Switch) | playerspawn | rèn | quest board | cửa hàng | sự kiện | Gate |
export const TRAINING_ZONE = {
  x1: 60,
  x2: 1210,
};

export const BOSS_ORDER: BossId[] = ['boss_1', 'boss_2', 'boss_3', 'boss_4'];

export const CLASS_DATA: Record<WeaponType, ClassData> = {
  SWORD: {
    id: 'SWORD',
    displayName: 'Kiếm',
    weaponLabel: 'Kiếm',
    maxHpRatio: 1.0,
    runSpeedRatio: 1.0,
    defRatio: 1.0,
    hasDash: true,
    hasDoubleJump: false,
    hasWallCling: true,
    hasCharge: true,
    pogoType: 'STRAIGHT',
    healData: {
      healType: 'FOCUS',
      channelSeconds: 1.2,
      hpRestored: 25,
      energyCost: 40,
      usableInAir: false,
    },
    passiveName: '',
    passiveDesc: '',
    ultName: 'Theo Form Ultimate',
    ultSummary: 'F1 phóng kiếm khí cực đại · F2 lướt Thiên Trảm 2 nhịp xuyên đòn (100 Energy).',
    switchableInputs: ['SKILL', 'ULTIMATE'],
    lostTraitLabel: 'Khuyết Nhảy kép',
    accent: '#5ce1e6',
    forms: {
      SKILL: [
        { id: 'skill_f1', label: 'F1 · Lướt Lùi Chém', summary: 'Lướt lùi về sau chém rộng, xoá đạn thường & để lại dư ảnh.', cooldownSeconds: 4.5, maxCharges: 2 },
        { id: 'skill_f2', label: 'F2 · Phản Đòn', summary: 'Dựng kiếm chắn tầm rộng (35 frame, tối đa 2 stack); Parry thành công tự phản chém mạnh & gây Break lớn.', cooldownSeconds: 3.0, maxCharges: 2, parryWindowFrames: 35 },
      ],
      ULTIMATE: [
        { id: 'ult_f1', label: 'F1 · Phán Quyết Hư Không', summary: 'Đứng phóng kiếm khí cực đại xuyên giáp (100 Energy).' },
        { id: 'ult_f2', label: 'F2 · Thiên Trảm', summary: 'Lướt nhanh về trước chém 2 phát liên tiếp, xoá đạn (100 Energy).' },
      ],
    },
  },
  SPEAR: {
    id: 'SPEAR',
    displayName: 'Thương',
    weaponLabel: 'Thương',
    maxHpRatio: 1.0,
    runSpeedRatio: 1.1,
    defRatio: 0.9,
    hasDash: false,
    hasDoubleJump: true,
    hasWallCling: true,
    hasCharge: true,
    pogoType: 'DIAGONAL',
    healData: {
      healType: 'FOCUS',
      channelSeconds: 1.0,
      hpRestored: 20,
      energyCost: 35,
      usableInAir: false,
    },
    passiveName: '',
    passiveDesc: '',
    ultName: 'Xoay Vòng Phá Đạn',
    ultSummary: 'Xoay vòng liên tục quanh thân, bất tử (i-frame) & chém phá đạn thường (60 Energy).',
    switchableInputs: ['CHARGE', 'SKILL'],
    lostTraitLabel: 'Khuyết Dash',
    accent: '#e5a93c',
    forms: {
      CHARGE: [
        { id: 'charge_f1', label: 'F1 · Đâm Xuyên', summary: 'Giữ tối thiểu 1.0s phóng mũi đâm xuyên lực lớn.' },
        { id: 'charge_f2', label: 'F2 · Chém Xoay 3 Vòng', summary: 'Dưới 1s = đánh thường; 1s/2s/3s = xoay 1/2/3 vòng quanh thân (chỉ trên đất, nhảy để huỷ).' },
      ],
      SKILL: [
        { id: 'skill_f1', label: 'F1 · Đâm Lướt', summary: 'Đâm lướt về trước (độ dài lướt ngang với Dash), xuyên qua mục tiêu.', cooldownSeconds: 4.2, maxCharges: 2 },
        { id: 'skill_f2', label: 'F2 · Nhảy Xoay', summary: 'Nhảy lên và chém xoay 1 lần quanh thân, phá đạn thường (tối đa 2 stack).', cooldownSeconds: 4.8, maxCharges: 2 },
      ],
    },
  },
  CROSSBOW: {
    id: 'CROSSBOW',
    displayName: 'Nỏ',
    weaponLabel: 'Nỏ',
    maxHpRatio: 0.7,
    runSpeedRatio: 1.05,
    defRatio: 1.0,
    hasDash: true,
    hasDoubleJump: true,
    hasWallCling: true,
    hasCharge: false,
    pogoType: 'NONE',
    healData: {
      healType: 'INSTANT',
      channelSeconds: 0.3,
      hpRestored: 10,
      energyCost: 25,
      usableInAir: true,
    },
    passiveName: '',
    passiveDesc: '',
    ultName: 'Đại Tiễn Phá Không',
    ultSummary: 'Nạp đầy sạc tên & bắn 1 mũi tên khổng lồ xuyên theo hướng nhìn, xoá projectile địch chạm phải (100 Energy).',
    switchableInputs: ['NORMAL', 'SKILL'],
    lostTraitLabel: 'Khuyết Charge · HP ×0.7',
    accent: '#7ce868',
    forms: {
      NORMAL: [
        { id: 'normal_f1', label: 'F1 · Loạt Tên', summary: 'Bắn hết toàn bộ sạc tên xuyên mục tiêu thành vòng cung theo hướng nhìn (ngang / lên / xuống).' },
        { id: 'normal_f2', label: 'F2 · Tên Xuyên', summary: 'Bắn 1 mũi xuyên mục tiêu theo hướng nhìn, sát thương & Break cao.' },
      ],
      SKILL: [
        { id: 'skill_f1', label: 'F1 · Đá Bật Lên (KICKUP)', summary: 'Bật người lên không + reset hồi Dash/Nhảy kép (không gây sát thương).', cooldownSeconds: 3.5, maxCharges: 2 },
        { id: 'skill_f2', label: 'F2 · Lùi Bắn Nhanh', summary: 'Nhảy lùi bắn 3 mũi tên xòe & hồi ceil(sạc tối đa / 2) tên.', cooldownSeconds: 4.6, maxCharges: 1 },
      ],
    },
  },
};

export const MATERIALS: MaterialData[] = [
  // Boss 1: Golem Đất
  { id: 'mat_earth_shard', name: 'Mảnh Đá Cổ', rarity: 'COMMON', sourceBossId: 'boss_1', usedFor: 'Rèn & nâng cấp Kiếm / Artifact Đất' },
  { id: 'mat_earth_core', name: 'Lõi Địa Chấn', rarity: 'UNCOMMON', sourceBossId: 'boss_1', usedFor: 'Rèn Vũ khí T2 & Cổ vật' },
  { id: 'mat_earth_heart', name: 'Trái Tim Golem', rarity: 'RARE', sourceBossId: 'boss_1', usedFor: 'Rèn Artifact Hộ Thành & Charm Đất' },
  // Boss 2: Pháp Sư Quạ
  { id: 'mat_crow_feather', name: 'Lông Quạ Đen', rarity: 'COMMON', sourceBossId: 'boss_2', usedFor: 'Rèn & nâng cấp Nỏ / Artifact Hỗn Loạn' },
  { id: 'mat_crow_ash', name: 'Tro Tàn Huyết Ấn', rarity: 'UNCOMMON', sourceBossId: 'boss_2', usedFor: 'Rèn Vũ khí T2' },
  { id: 'mat_crow_sigil', name: 'Ấn Ký Tử Ngữ', rarity: 'RARE', sourceBossId: 'boss_2', usedFor: 'Rèn Charm Huyết Ấn' },
  // Boss 3: Drone Chiến Đấu
  { id: 'mat_cyber_bolt', name: 'Lõi Thép Lạnh', rarity: 'COMMON', sourceBossId: 'boss_3', usedFor: 'Rèn & nâng cấp Vũ khí Cyber' },
  { id: 'mat_cyber_coil', name: 'Cuộn Plasma', rarity: 'UNCOMMON', sourceBossId: 'boss_3', usedFor: 'Rèn Nỏ Xung Điện' },
  { id: 'mat_cyber_chip', name: 'Mạch Chủ Cổ', rarity: 'RARE', sourceBossId: 'boss_3', usedFor: 'Rèn Charm Quá Tải' },
  // Boss 4: Fly Eyes
  { id: 'mat_void_dust', name: 'Bụi Hư Vô', rarity: 'COMMON', sourceBossId: 'boss_4', usedFor: 'Nâng cấp cấp cao' },
  { id: 'mat_void_lens', name: 'Thấu Kính Lệch', rarity: 'UNCOMMON', sourceBossId: 'boss_4', usedFor: 'Rèn Vũ khí Hư Vô' },
  { id: 'mat_void_eye', name: 'Đồng Tử Vết Nứt', rarity: 'RARE', sourceBossId: 'boss_4', usedFor: 'Rèn Charm Vết Nứt' },
];

export const MATERIAL_MAP: Record<string, MaterialData> = Object.fromEntries(
  MATERIALS.map((m) => [m.id, m])
);

export const BUYABLE_MATERIALS: Array<{ id: string; price: number }> = [
  { id: 'mat_earth_shard', price: 35 },
  { id: 'mat_crow_feather', price: 45 },
  { id: 'mat_cyber_bolt', price: 55 },
  { id: 'mat_void_dust', price: 65 },
];

export const DAILY_BUY_LIMIT = 5;

export const EQUIPMENT: EquipmentData[] = [
  // Starter weapons (owned at start)
  {
    id: 'sword_iron',
    name: 'Kiếm Sắt Trạm Gác',
    slot: 'WEAPON',
    weaponType: 'SWORD',
    tier: 1,
    atk: 30,
    bonuses: [],
  },
  {
    id: 'spear_iron',
    name: 'Thương Thép Cũ',
    slot: 'WEAPON',
    weaponType: 'SPEAR',
    tier: 1,
    atk: 32,
    bonuses: [],
  },
  {
    id: 'crossbow_iron',
    name: 'Nỏ Gỗ Cứng',
    slot: 'WEAPON',
    weaponType: 'CROSSBOW',
    tier: 1,
    atk: 19,
    maxAmmo: 5,
    rechargePerArrow: 0.8,
    bonuses: [],
  },
  // Craftable T2 weapons
  {
    id: 'sword_golem',
    name: 'Kiếm Nham Thạch',
    slot: 'WEAPON',
    weaponType: 'SWORD',
    tier: 2,
    atk: 46,
    bonuses: [{ stat: 'BREAK_PCT', value: 0.2, label: '+20% Break Power' }],
    recipe: { goldCost: 120, materials: { mat_earth_shard: 3, mat_earth_core: 1 } },
  },
  {
    id: 'spear_crow',
    name: 'Thương Huyết Quạ',
    slot: 'WEAPON',
    weaponType: 'SPEAR',
    tier: 2,
    atk: 48,
    bonuses: [{ stat: 'ATK_PCT', value: 0.15, label: '+15% ATK' }],
    recipe: { goldCost: 140, materials: { mat_crow_feather: 3, mat_crow_ash: 1 } },
  },
  {
    id: 'crossbow_cyber',
    name: 'Nỏ Xung Điện',
    slot: 'WEAPON',
    weaponType: 'CROSSBOW',
    tier: 2,
    atk: 26,
    maxAmmo: 7,
    rechargePerArrow: 0.65,
    bonuses: [{ stat: 'ENERGY_REGEN', value: 0.25, label: '+25% Energy hồi' }],
    recipe: { goldCost: 160, materials: { mat_cyber_bolt: 3, mat_cyber_coil: 1 } },
  },
  // Artifacts (4 slots — do not alter character sprite appearance)
  {
    id: 'head_warden',
    name: 'Ấn Đá Golem',
    slot: 'HEAD',
    tier: 1,
    def: 12,
    bonuses: [{ stat: 'HP_FLAT', value: 20, label: '+20 HP tối đa' }],
    recipe: { goldCost: 80, materials: { mat_earth_shard: 2 } },
  },
  {
    id: 'body_warden',
    name: 'Cổ Vật Trạm Gác',
    slot: 'BODY',
    tier: 1,
    def: 18,
    bonuses: [{ stat: 'DEF_PCT', value: 0.08, label: '+8% Giảm sát thương' }],
    recipe: { goldCost: 100, materials: { mat_earth_shard: 3, mat_earth_core: 1 } },
  },
  {
    id: 'hands_crow',
    name: 'Vuốt Bóng Quạ',
    slot: 'HANDS',
    tier: 2,
    def: 10,
    bonuses: [{ stat: 'ATK_PCT', value: 0.12, label: '+12% ATK' }],
    recipe: { goldCost: 90, materials: { mat_crow_feather: 2 } },
  },
  {
    id: 'legs_cyber',
    name: 'Lõi Phản Lực Cổ',
    slot: 'LEGS',
    tier: 2,
    def: 12,
    bonuses: [{ stat: 'ENERGY_REGEN', value: 0.2, label: '+20% Energy hồi' }],
    recipe: { goldCost: 95, materials: { mat_cyber_bolt: 2 } },
  },
  // Charms
  {
    id: 'charm_breaker',
    name: 'Bùa Phá Giáp',
    slot: 'CHARM',
    tier: 2,
    bonuses: [{ stat: 'BREAK_PCT', value: 0.35, label: '+35% Break Power' }],
    recipe: { goldCost: 110, materials: { mat_earth_heart: 1 } },
  },
  {
    id: 'charm_rift',
    name: 'Mắt Vết Nứt',
    slot: 'CHARM',
    tier: 3,
    bonuses: [
      { stat: 'ATK_PCT', value: 0.2, label: '+20% ATK' },
      { stat: 'ENERGY_REGEN', value: 0.3, label: '+30% Energy hồi' },
    ],
    recipe: { goldCost: 220, materials: { mat_void_eye: 1, mat_void_lens: 1 } },
  },
];

export const EQUIPMENT_MAP: Record<string, EquipmentData> = Object.fromEntries(
  EQUIPMENT.map((e) => [e.id, e])
);

export const BOSS_DATA: Record<BossId, BossData> = {
  boss_1: {
    id: 'boss_1',
    displayName: 'Golem Đất',
    realm: 'ELEMENT',
    lore: 'Tượng canh cổ bị vết nứt đánh thức, coi mọi thứ chuyển động là kẻ xâm phạm.',
    bestiaryDescription: 'Chậm nhưng nặng. Mặt đất rung trước khi nó ra đòn lớn.',
    formHint: 'Dùng Kiếm F2 Phản Đòn hoặc Charge Thương để tích Break Bar nhanh.',
    maxHp: 560,
    damageReduction: 0.12,
    breakEnabled: true,
    breakMax: 100,
    staggerSeconds: 3.0,
    staggerExtension: 1.0,
    immunitySeconds: 5.0,
    isFlying: false,
    entryFeeGold: 25,
    completionGold: 120,
    timeLimitSeconds: 180,
    accent: '#5ce1e6',
    secondary: '#e5a93c',
    w: 92,
    h: 118,
    drops: [
      { materialId: 'mat_earth_shard', min: 2, max: 3, chance: 1 },
      { materialId: 'mat_earth_core', min: 1, max: 2, chance: 0.85 },
      { materialId: 'mat_earth_heart', min: 1, max: 1, chance: 0.45 },
    ],
    moves: [
      { id: 'slam', name: 'Đập 1 tay', telegraphType: 'BLUE' },
      { id: 'rush', name: 'Húc tới', telegraphType: 'RED' },
      { id: 'rocks', name: 'Đá rơi & Sóng chấn', telegraphType: 'YELLOW' },
    ],
  },
  boss_2: {
    id: 'boss_2',
    displayName: 'Pháp Sư Quạ',
    realm: 'CHAOS',
    lore: 'Học giả đổi tiếng nói của mình lấy bầy tôi tớ từ cõi chết.',
    bestiaryDescription: 'Không chiến đấu một mình. Không có Break Bar.',
    formHint: 'Ưu tiên Kiếm F1 Chém Xoáy hoặc Thương F2 Quét Gió để dọn quạ & đạn.',
    maxHp: 640,
    damageReduction: 0.08,
    breakEnabled: false,
    breakMax: 0,
    staggerSeconds: 0,
    staggerExtension: 0,
    immunitySeconds: 0,
    isFlying: false,
    entryFeeGold: 40,
    completionGold: 165,
    timeLimitSeconds: 210,
    accent: '#d94848',
    secondary: '#ffb3b3',
    w: 72,
    h: 116,
    drops: [
      { materialId: 'mat_crow_feather', min: 2, max: 4, chance: 1 },
      { materialId: 'mat_crow_ash', min: 1, max: 2, chance: 0.85 },
      { materialId: 'mat_crow_sigil', min: 1, max: 1, chance: 0.45 },
    ],
    moves: [
      { id: 'summon', name: 'Triệu hồi Quạ', telegraphType: 'YELLOW' },
      { id: 'orbs', name: 'Cầu Huyết Ấn', telegraphType: 'BLUE' },
      { id: 'rush_slash', name: 'Lướt Đoạt Hồn', telegraphType: 'RED' },
    ],
  },
  boss_3: {
    id: 'boss_3',
    displayName: 'Drone Chiến Đấu',
    realm: 'CYBER',
    lore: 'Cỗ máy tuần tra vẫn thi hành lệnh cuối của một thành phố đã tắt.',
    bestiaryDescription: 'Giữ khoảng cách và khoá mục tiêu trước khi bổ xuống.',
    formHint: 'Dùng Nỏ để cấu rỉa liên tục khi Drone bay, hoặc bật Pogo khi nó bổ xuống.',
    maxHp: 690,
    damageReduction: 0.14,
    breakEnabled: true,
    breakMax: 110,
    staggerSeconds: 3.0,
    staggerExtension: 1.0,
    immunitySeconds: 5.0,
    isFlying: true,
    entryFeeGold: 55,
    completionGold: 210,
    timeLimitSeconds: 210,
    accent: '#7ce868',
    secondary: '#5ce1e6',
    w: 118,
    h: 82,
    drops: [
      { materialId: 'mat_cyber_bolt', min: 2, max: 3, chance: 1 },
      { materialId: 'mat_cyber_coil', min: 1, max: 2, chance: 0.8 },
      { materialId: 'mat_cyber_chip', min: 1, max: 1, chance: 0.45 },
    ],
    moves: [
      { id: 'volley', name: 'Loạt đạn Plasma', telegraphType: 'YELLOW' },
      { id: 'dive', name: 'Khoá mục tiêu & Bổ xuống', telegraphType: 'RED' },
      { id: 'sweep', name: 'Lướt ngang xả tia', telegraphType: 'BLUE' },
    ],
  },
  boss_4: {
    id: 'boss_4',
    displayName: 'Fly Eyes',
    realm: 'VOID',
    lore: 'Con mắt của hư vô, nhìn thấy nơi nó sẽ đến trước khi đến.',
    bestiaryDescription: 'Hãy nhìn chỗ không gian méo đi.',
    formHint: 'Chú ý các bục Hư Vô xuất hiện/biến mất và phản ứng khi tia đỏ báo hiệu.',
    maxHp: 780,
    damageReduction: 0.16,
    breakEnabled: true,
    breakMax: 120,
    staggerSeconds: 3.0,
    staggerExtension: 1.0,
    immunitySeconds: 5.0,
    isFlying: true,
    entryFeeGold: 70,
    completionGold: 280,
    timeLimitSeconds: 240,
    accent: '#2ce0c2',
    secondary: '#e879f9',
    w: 96,
    h: 96,
    drops: [
      { materialId: 'mat_void_dust', min: 2, max: 4, chance: 1 },
      { materialId: 'mat_void_lens', min: 1, max: 2, chance: 0.8 },
      { materialId: 'mat_void_eye', min: 1, max: 1, chance: 0.5 },
    ],
    moves: [
      { id: 'teleport_dive', name: 'Dịch chuyển Bổ xuống', telegraphType: 'RED' },
      { id: 'optic_beam', name: 'Tia Hư Vô', telegraphType: 'RED' },
      { id: 'radial', name: 'Mưa Nhãn Cầu', telegraphType: 'BLUE' },
    ],
  },
};

export const BLACKSMITH_LINES = {
  firstMeet: 'Còn sống là tốt. Mang đồ về đây, ta rèn.',
  missingMaterials: 'Chưa đủ. Đi săn thêm đi.',
  afterBoss: 'Vết nứt im hơn rồi. Đừng chủ quan.',
  crafted: 'Đồ mới chắc tay đấy. Thử ngay đi.',
};

export function createDefaultLoadout(weaponType: WeaponType): WeaponLoadout {
  const weaponId =
    weaponType === 'SWORD' ? 'sword_iron' : weaponType === 'SPEAR' ? 'spear_iron' : 'crossbow_iron';
  const formChoices: WeaponLoadout['formChoices'] =
    weaponType === 'SWORD'
      ? { SKILL: 'skill_f1', ULTIMATE: 'ult_f1' }
      : weaponType === 'SPEAR'
      ? { CHARGE: 'charge_f1', SKILL: 'skill_f1' }
      : { NORMAL: 'normal_f1', SKILL: 'skill_f1' };
  return {
    weaponType,
    formChoices,
    equipped: {
      WEAPON: weaponId,
      HEAD: null,
      BODY: null,
      HANDS: null,
      LEGS: null,
      CHARM: null,
    },
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    hasStarted: false,
    gold: 100,
    materials: {},
    ownedEquipment: ['sword_iron', 'spear_iron', 'crossbow_iron'],
    equipmentLevels: { sword_iron: 1, spear_iron: 1, crossbow_iron: 1 },
    loadouts: {
      SWORD: createDefaultLoadout('SWORD'),
      SPEAR: createDefaultLoadout('SPEAR'),
      CROSSBOW: createDefaultLoadout('CROSSBOW'),
    },
    activeWeapon: 'SWORD',
    bestiaryLevels: {
      boss_1: 'UNMET',
      boss_2: 'UNMET',
      boss_3: 'UNMET',
      boss_4: 'UNMET',
    },
    seenBossMoves: {
      boss_1: [],
      boss_2: [],
      boss_3: [],
      boss_4: [],
    },
    unlockedBosses: ['boss_1'],
    defeatedCounts: {
      boss_1: 0,
      boss_2: 0,
      boss_3: 0,
      boss_4: 0,
    },
    dailyPurchase: { date: todayKey(), bought: 0 },
    blacksmithMet: false,
    chestOpenedOnce: false,
    muted: false,
  };
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeLoadoutStats(save: SaveData, weaponType: WeaponType): {
  maxHp: number;
  baseAtk: number;
  defReduction: number;
  bonusAtkPct: number;
  breakBonusPct: number;
  energyRegenMult: number;
  maxAmmo: number;
  rechargePerArrow: number;
} {
  const cls = CLASS_DATA[weaponType];
  const loadout = save.loadouts[weaponType];
  let flatHp = 0;
  let baseAtk = weaponType === 'CROSSBOW' ? 19 : 30;
  let defSum = 0;
  let bonusAtkPct = 0;
  let breakBonusPct = 0;
  let defPctBonus = 0;
  let energyRegenAdd = 0;
  let maxAmmo = 5;
  let rechargePerArrow = 0.8;

  for (const slot of ['WEAPON', 'HEAD', 'BODY', 'HANDS', 'LEGS', 'CHARM'] as const) {
    const id = loadout.equipped[slot];
    if (!id) continue;
    const eq = EQUIPMENT_MAP[id];
    if (!eq) continue;
    const lv = save.equipmentLevels[id] ?? 1;
    const lvScale = 1 + (lv - 1) * 0.1;

    if (eq.slot === 'WEAPON') {
      baseAtk = Math.round((eq.atk ?? 28) * lvScale);
      if (eq.maxAmmo) maxAmmo = eq.maxAmmo;
      if (eq.rechargePerArrow) rechargePerArrow = eq.rechargePerArrow;
    }
    if (eq.def) {
      defSum += eq.def * lvScale;
    }
    for (const b of eq.bonuses) {
      if (b.stat === 'HP_FLAT') flatHp += b.value;
      if (b.stat === 'ATK_PCT') bonusAtkPct += b.value;
      if (b.stat === 'BREAK_PCT') breakBonusPct += b.value;
      if (b.stat === 'DEF_PCT') defPctBonus += b.value;
      if (b.stat === 'ENERGY_REGEN') energyRegenAdd += b.value;
    }
  }

  const maxHp = Math.max(40, Math.round((120 + flatHp) * cls.maxHpRatio));
  const rawDefReduction = (defSum / (defSum + 100)) + defPctBonus;
  return {
    maxHp,
    baseAtk,
    defReduction: Math.min(0.6, rawDefReduction * (2 - cls.defRatio > 1 ? cls.defRatio : 1)),
    bonusAtkPct: Math.min(1.5, bonusAtkPct),
    breakBonusPct: Math.min(1.0, breakBonusPct),
    energyRegenMult: 1 + energyRegenAdd,
    maxAmmo,
    rechargePerArrow,
  };
}
