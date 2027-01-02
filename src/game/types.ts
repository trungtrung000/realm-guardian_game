import type { Lang } from './i18n';
// Enums & shared types aligned with /plan&design/Realm_Guardian_Class_Design_DRAFT

export type PlayerState =
  | 'IDLE_RUN'
  | 'JUMP_FALL'
  | 'DOUBLE_JUMP'
  | 'DASH'
  | 'WALL'
  | 'ATTACK'
  | 'CHARGE_HOLD'
  | 'SKILL'
  | 'ULTIMATE'
  | 'HEAL'
  | 'HURT'
  | 'DEAD';

export type InputSlot = 'NORMAL' | 'CHARGE' | 'MID_AIR' | 'SKILL' | 'ULTIMATE' | 'HEAL';
export type PogoType = 'NONE' | 'STRAIGHT' | 'DIAGONAL' | 'KICKUP';
export type HealType = 'FOCUS' | 'INSTANT';
export type DamageTier = 'LIGHT' | 'MEDIUM' | 'HEAVY' | 'CRITICAL';
export type BreakState = 'NORMAL' | 'STAGGERED' | 'IMMUNE';
export type Realm = 'ELEMENT' | 'CHAOS' | 'CYBER' | 'VOID';
export type WeaponType = 'SWORD' | 'SPEAR' | 'CROSSBOW';
export type EquipmentSlot = 'WEAPON' | 'HEAD' | 'BODY' | 'HANDS' | 'LEGS' | 'CHARM';
export type MaterialRarity = 'COMMON' | 'UNCOMMON' | 'RARE'; // T / Đ / H
export type BestiaryLevel = 'UNMET' | 'ENCOUNTERED' | 'SEEN_MOVES' | 'DEFEATED';
export type QuestStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export type BossId = 'boss_1' | 'boss_2' | 'boss_3' | 'boss_4';

export type GameMode =
  | 'TITLE_MENU'
  | 'HUB'
  | 'ARENA'
  | 'PAUSED'
  | 'RESULT';

export type HubOverlay =
  | 'NONE'
  | 'CHEST'
  | 'LOADOUT'
  | 'QUEST'
  | 'BLACKSMITH'
  | 'BESTIARY';

export type HubStationId =
  | 'EVENT'
  | 'SHOP'
  | 'CHEST'
  | 'DUMMY_SWITCH'
  | 'BLACKSMITH'
  | 'BUFF'
  | 'QUEST_BOARD'
  | 'BESTIARY'
  | 'PORTAL';

export interface MovementParams {
  unitToPx: number; // 32.0 (Q-64)
  maxRunSpeed: number; // 8.0 u/s
  jumpHeightMax: number; // 3.5 u
  jumpHeightMin: number; // 1.5 u
  fallGravityMultiplier: number; // 1.5
  doubleJumpRatio: number; // 0.7
  dashDistance: number; // 4.0 u
  dashFrames: number; // 12
  dashIFrameStart: number; // 2
  dashIFrameEnd: number; // 8
  dashCooldown: number; // 0.6s
  wallSlideSpeed: number; // 2.0 u/s
  wallJumpVy: number; // vertical impulse
  wallJumpVx: number; // horizontal impulse
  wallJumpLockFrames: number; // 8
  coyoteFrames: number; // 6
  jumpBufferFrames: number; // 6
  inputBufferFrames: number; // 8
  hurtInvincibilityFrames: number; // 60
  hurtKnockback: number; // 2.0 u
}

export interface HealData {
  healType: HealType;
  channelSeconds: number;
  hpRestored: number;
  energyCost: number;
  usableInAir: boolean;
}

export interface FormOption {
  id: string;
  label: string;
  summary: string;
  cooldownSeconds?: number;
  maxCharges?: number;
  parryWindowFrames?: number;
}

export interface ClassData {
  id: WeaponType;
  displayName: string;
  weaponLabel: string;
  maxHpRatio: number;
  runSpeedRatio: number;
  defRatio: number;
  hasDash: boolean;
  hasDoubleJump: boolean;
  hasWallCling: boolean;
  hasCharge: boolean;
  pogoType: PogoType;
  healData: HealData;
  passiveName: string;
  passiveDesc: string;
  ultName: string;
  ultSummary: string;
  switchableInputs: InputSlot[];
  forms: Partial<Record<InputSlot, FormOption[]>>;
  lostTraitLabel: string;
  accent: string;
}

export interface MaterialData {
  id: string;
  name: string;
  rarity: MaterialRarity; // T = COMMON, Đ = UNCOMMON, H = RARE
  sourceBossId: BossId;
  usedFor: string;
}

export interface BonusEntry {
  stat: 'ATK_PCT' | 'DEF_PCT' | 'BREAK_PCT' | 'ENERGY_REGEN' | 'HP_FLAT';
  value: number;
  label: string;
}

export interface EquipmentData {
  id: string;
  name: string;
  slot: EquipmentSlot;
  weaponType?: WeaponType;
  tier: number;
  atk?: number;
  def?: number;
  maxAmmo?: number;
  rechargePerArrow?: number;
  bonuses: BonusEntry[];
  recipe?: {
    goldCost: number;
    materials: Record<string, number>;
  };
  buyPrice?: number;
}

export interface WeaponLoadout {
  weaponType: WeaponType;
  formChoices: Partial<Record<InputSlot, string>>;
  equipped: Record<EquipmentSlot, string | null>;
}

export interface BossMoveInfo {
  id: string;
  name: string;
  telegraphType: 'YELLOW' | 'RED' | 'BLUE'; // vàng=thường, đỏ=không đỡ được, xanh=phản đòn được
}

export interface BossData {
  id: BossId;
  displayName: string;
  realm: Realm;
  lore: string;
  bestiaryDescription: string;
  formHint: string;
  maxHp: number;
  damageReduction: number;
  breakEnabled: boolean;
  breakMax: number;
  staggerSeconds: number;
  staggerExtension: number;
  immunitySeconds: number;
  isFlying: boolean;
  entryFeeGold: number;
  completionGold: number;
  timeLimitSeconds: number;
  accent: string;
  secondary: string;
  w: number;
  h: number;
  drops: Array<{ materialId: string; min: number; max: number; chance: number }>;
  moves: BossMoveInfo[];
}

export interface SaveData {
  version: number;
  hasStarted: boolean;
  gold: number;
  materials: Record<string, number>;
  ownedEquipment: string[];
  equipmentLevels: Record<string, number>;
  loadouts: Record<WeaponType, WeaponLoadout>;
  activeWeapon: WeaponType;
  bestiaryLevels: Record<BossId, BestiaryLevel>;
  seenBossMoves: Record<BossId, string[]>;
  unlockedBosses: BossId[];
  defeatedCounts: Record<BossId, number>;
  dailyPurchase: { date: string; bought: number };
  blacksmithMet: boolean;
  chestOpenedOnce: boolean;
  muted: boolean;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  climbable?: boolean;
  label?: string;
  style: 'stone' | 'climb' | 'wood' | 'wood_climb' | 'astral' | 'void_temp';
  active?: boolean;
  timer?: number;
  phaseOffset?: number;
}

export interface HubStation {
  id: HubStationId;
  x: number;
  w: number;
  label: string;
  prompt?: string;
  comingSoon?: boolean;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  onWallDir: -1 | 0 | 1;
  jumpsLeft: number;
  airDashLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackBufferTimer: number;
  wallJumpLockTimer: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  state: PlayerState;
  stateTimer: number;
  animTime: number;
  comboStep: 0 | 1 | 2;
  comboResetTimer: number;
  attackSlot: InputSlot | null;
  attackFormId: string;
  attackDuration: number;
  attackActiveStart: number;
  attackActiveEnd: number;
  attackHitIds: Set<string>;
  attackRange: number;
  attackDmgMult: number;
  attackBreakPower: number;
  attackEnergyGain: number;
  attackClearsProjectiles: boolean;
  attackPogoType: PogoType;
  parryWindowTimer: number;
  aimDown: boolean;
  aimUp: boolean;
  attackAimDown: boolean;
  attackAimUp: boolean;
  attackImpulseTimer: number;
  attackExactDash: boolean;
  attackSecondHitDone: boolean;
  attackIsSpin: boolean;
  attackSpinRadius: number;
  attackSpinTicksTotal: number;
  attackSpinTicksDone: number;
  attackDiveThrust: boolean;
  chargeTime: number;
  chargeMilestonesReached: number;
  dashTimer: number;
  dashCooldown: number;
  dashIFrameActive: boolean;
  perfectDodgeTriggered: boolean;
  invulnTimer: number;
  hurtTimer: number;
  healChannelTimer: number;
  skillCharges: number;
  skillMaxCharges: number;
  skillRechargeTimer: number;
  skillRechargeDuration: number;
  arrowAmmo: number;
  arrowMaxAmmo: number;
  arrowRechargeTimer: number;
  arrowRechargeDuration: number;
  afterimages: Array<{ x: number; y: number; facing: 1 | -1; alpha: number }>;
  pogoBounceCooldown: number;
}

export interface TrainingDummy {
  x: number;
  y: number;
  w: number;
  h: number;
  attackEnabled: boolean;
  state: 'IDLE' | 'TELEGRAPH' | 'ACTIVE' | 'RECOVERY';
  stateTimer: number;
  hitFlash: number;
  shakeTimer: number;
  didHitPlayer: boolean;
  lastHitDmg: number;
  comboHits: number;
  comboDecayTimer: number;
}

export interface Minion {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  hitFlash: number;
  attackTimer: number;
  bobPhase: number;
}

export interface Boss {
  id: BossId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  breakValue: number;
  breakMax: number;
  breakState: BreakState;
  breakTimer: number;
  staggerExtensionsUsed: number;
  state: 'INTRO' | 'CHASE' | 'TELEGRAPH' | 'ACTIVE' | 'RECOVERY' | 'STAGGERED' | 'TELEPORT_OUT' | 'TELEPORT_IN' | 'DEAD';
  stateTimer: number;
  currentMoveId: string;
  telegraphType: 'YELLOW' | 'RED' | 'BLUE';
  moveIndex: number;
  lastMoveId: string;
  repeatCount: number;
  lastWasHeavy: boolean;
  playerIdleTimer: number;
  attackCooldown: number;
  hitFlash: number;
  animTime: number;
  grounded: boolean;
  invuln: boolean;
  didHitPlayer: boolean;
  targetX: number;
  targetY: number;
  deathTimer: number;
  minionSummonTimer: number;
  beamAngle: number;
  beamActive: boolean;
}

export interface Projectile {
  id: string;
  owner: 'PLAYER' | 'BOSS';
  kind: 'VOID_WAVE' | 'SPEAR_SPIRAL' | 'ARROW' | 'GIANT_ARROW' | 'BOSS_ORB' | 'ROCK_FALL' | 'SHOCKWAVE' | 'PLASMA_BOLT';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  w?: number;
  h?: number;
  damage: number;
  damageTier?: DamageTier;
  breakPower?: number;
  life: number;
  maxLife: number;
  color: string;
  isUnblockable?: boolean;
  homing?: boolean;
  pierce?: boolean;
  telegraph?: number;
  hitIds: Set<string>;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  comboStep: 0 | 1 | 2;
  life: number;
  maxLife: number;
  heavy?: boolean;
  weaponType: WeaponType;
  angle?: number;
  scale?: number;
  followPlayer?: boolean;
  kind?: 'SHEET' | 'POGO_ARC' | 'UP_ARC' | 'THRUST' | 'SPIN';
  spinTurns?: number;
  persistentDive?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  kind?: 'SPARK' | 'RING' | 'SPLINTER' | 'CRACK';
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ResultSummary {
  won: boolean;
  bossId: BossId;
  bossName: string;
  reason?: string;
  elapsedSeconds: number;
  goldEarned: number;
  drops: Record<string, number>;
  entryFeeForRetry: number;
}

export interface DebugSnapshot {
  enabled: boolean;
  godMode: boolean;
  playerState: string;
  playerFrame: string;
  bossHp: number;
  bossMaxHp: number;
  bossBreak: number;
  bossBreakMax: number;
  bossBreakState: string;
  bossState: string;
  minionCount: number;
}

export interface HudSnapshot {
  mode: GameMode;
  overlay: HubOverlay;
  inTrainingZone: boolean;
  playerHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  activeWeapon: WeaponType;
  skillName: string;
  skillCharges: number;
  skillMaxCharges: number;
  skillRechargePct: number;
  skillCooldownRemaining: number;
  skillCooldownDuration: number;
  ultName: string;
  ultEnergyCost: number;
  arrowAmmo: number;
  arrowMaxAmmo: number;
  arrowRechargePct: number;
  chargePct: number;
  chargeMilestones: number;
  dashReady: boolean;
  dashCooldownRemaining: number;
  dashCooldownDuration: number;
  healCost: number;
  isHealing: boolean;
  healPct: number;
  healUsableInAir: boolean;
  dummyAttackEnabled: boolean;
  dummyState: string;
  dummyCombo: number;
  nearbyPrompt: { stationId: HubStationId; text: string; comingSoon?: boolean } | null;
  activeBossId: BossId | null;
  activeBossName: string;
  questTimeRemaining: number | null;
  blacksmithLine: string;
  saveData: SaveData;
  result: ResultSummary | null;
  debug: DebugSnapshot;
  muted: boolean;
  lang: Lang;
  notice: string | null;
}
