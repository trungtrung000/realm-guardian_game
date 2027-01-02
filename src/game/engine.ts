import { createAssetBundle, type GameAssetBundle } from './assets';
import { SoundEngine } from './audio';
import {
  ARENA_WIDTH,
  BOSS_DATA,
  BOSS_ORDER,
  BUYABLE_MATERIALS,
  CLASS_DATA,
  computeLoadoutStats,
  DAILY_BUY_LIMIT,
  EQUIPMENT_MAP,
  GROUND_Y,
  HUB_WIDTH,
  LOGICAL_HEIGHT,
  MOVEMENT,
  PLAYER_SPAWN_X,
  todayKey,
  TRAINING_ZONE,
} from './data';
import {
  BLACKSMITH_LINES_I18N,
  getBlacksmithUpgradedLine,
  getBossText,
  getClassText,
  getEquipmentName,
  getFormText,
  getLang,
  getStationText,
  t,
  toggleLang,
} from './i18n';
import { renderGame } from './renderer';
import { loadSaveData, persistSaveData, resetSaveData, upgradeBestiaryLevel } from './storage';
import type {
  Boss,
  BossId,
  DamageTier,
  EquipmentSlot,
  FloatingText,
  GameMode,
  HubOverlay,
  HubStation,
  HudSnapshot,
  InputSlot,
  Minion,
  Particle,
  Platform,
  Player,
  Projectile,
  ResultSummary,
  SaveData,
  SlashEffect,
  TrainingDummy,
  WeaponType,
} from './types';

const MAX_DT = 0.05;
const BASE_GRAVITY = 1520;

// | khu tập (nghịch đảo: C3 <- C2 <- C1 <- Dummy <- Switch) | playerspawn (1420) | rèn | quest board | cửa hàng | sự kiện | Gate |
const HUB_STATIONS: HubStation[] = [
  { id: 'DUMMY_SWITCH', x: 1090, w: 80, label: 'Dummy', prompt: '[F] Bật/tắt dummy' },
  { id: 'CHEST', x: 1320, w: 100, label: 'Rương', prompt: '[F] Mở rương' },
  { id: 'BLACKSMITH', x: 1690, w: 120, label: 'Rèn', prompt: '[F] Thợ rèn' },
  { id: 'QUEST_BOARD', x: 1930, w: 110, label: 'Quest Board', prompt: '[F] Bảng Quest' },
  { id: 'BESTIARY', x: 2075, w: 110, label: 'Bestiary', prompt: '[F] Bestiary' },
  { id: 'SHOP', x: 2280, w: 110, label: 'Cửa hàng', comingSoon: true },
  { id: 'EVENT', x: 2490, w: 110, label: 'Sự kiện', comingSoon: true },
  { id: 'PORTAL', x: 2720, w: 110, label: 'Gate', prompt: '[F] Chọn Quest' },
];

// Mirrored training course: walk LEFT from playerspawn -> Switch -> Dummy -> C1 -> C2 -> C3 well -> Goal platform
const HUB_PLATFORMS: Platform[] = [
  // C3 bục đích trên đỉnh (phía cực trái)
  { x: 100, y: GROUND_Y - 256, w: 96, h: 20, oneWay: true, style: 'wood' },
  // C3: giếng 2 tường bám cao 8.0u = 256px, rộng trong lòng giếng 148px
  { x: 196, y: GROUND_Y - 256, w: 28, h: 256, climbable: true, style: 'wood_climb' },
  { x: 372, y: GROUND_Y - 256, w: 28, h: 256, climbable: true, style: 'wood_climb' },
  // C2: bục cao 3.0u = 96px (giữ Space)
  { x: 492, y: GROUND_Y - 96, w: 118, h: 96, style: 'wood' },
  // C1: bục cao 1.5u = 48px (chạm nhanh Space)
  { x: 672, y: GROUND_Y - 48, w: 118, h: 48, style: 'wood' },
];

function tierPct(tier: DamageTier): number {
  if (tier === 'LIGHT') return 0.08;
  if (tier === 'MEDIUM') return 0.15;
  if (tier === 'HEAVY') return 0.25;
  return 0.4;
}

export class RealmGuardianEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: GameAssetBundle;
  private sound: SoundEngine;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private time = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitFlashOverlay = 0;
  private hudEmitTimer = 0;
  private noticeTimer = 0;
  private notice: string | null = null;
  private nextId = 1;

  private mode: GameMode = 'TITLE_MENU';
  private previousMode: GameMode = 'HUB';
  private overlay: HubOverlay = 'NONE';
  private debugEnabled = false;
  private debugGodMode = false;
  private saveData: SaveData;

  private worldWidth = HUB_WIDTH;
  private platforms: Platform[] = HUB_PLATFORMS;
  private player: Player;
  private dummy: TrainingDummy | null = null;
  private boss: Boss | null = null;
  private minions: Minion[] = [];
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private inTrainingZone = false;
  private questElapsed = 0;
  private questTimeRemaining: number | null = null;
  private blacksmithLineKey: keyof typeof BLACKSMITH_LINES_I18N = 'firstMeet';
  private blacksmithUpgradedItem: { id: string; level: number } | null = null;
  private blacksmithLine = BLACKSMITH_LINES_I18N.firstMeet[getLang()];
  private result: ResultSummary | null = null;
  private lastQuestBossId: BossId = 'boss_1';

  private cameraX = 0;
  private cameraY = 0;
  private viewWidth = 1280;
  private viewHeight = 720;

  private input = {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    attackHeld: false,
  };
  private dropThroughTimer = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;
    this.assets = createAssetBundle();
    this.saveData = loadSaveData();
    this.sound = new SoundEngine(this.saveData.muted);
    this.setBlacksmithPreset(this.saveData.blacksmithMet ? 'afterBoss' : 'firstMeet');
    this.player = this.createPlayer(PLAYER_SPAWN_X, GROUND_Y);
    this.enterHub(false);
    this.handleResize();
    this.bindEvents();
    this.emitHud();
  }

  private uid(prefix: string): string {
    this.nextId += 1;
    return `${prefix}_${this.nextId}`;
  }

  private createPlayer(x: number, y: number): Player {
    const weapon = this.saveData.activeWeapon;
    const cls = CLASS_DATA[weapon];
    const stats = computeLoadoutStats(this.saveData, weapon);
    const skillFormId = this.saveData.loadouts[weapon].formChoices.SKILL ?? 'skill_f1';
    const skillOpt = cls.forms.SKILL?.find((f) => f.id === skillFormId);
    const maxCharges = skillOpt?.maxCharges ?? 1;
    const recharge = skillOpt?.cooldownSeconds ?? 4.0;

    return {
      x,
      y,
      vx: 0,
      vy: 0,
      w: 32,
      h: 62,
      facing: 1,
      grounded: true,
      onWallDir: 0,
      jumpsLeft: cls.hasDoubleJump ? 2 : 1,
      airDashLeft: cls.hasDash ? 1 : 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      attackBufferTimer: 0,
      wallJumpLockTimer: 0,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      energy: 60,
      maxEnergy: 100,
      state: 'IDLE_RUN',
      stateTimer: 0,
      animTime: 0,
      comboStep: 0,
      comboResetTimer: 0,
      attackSlot: null,
      attackFormId: '',
      attackDuration: 0.2,
      attackActiveStart: 0.04,
      attackActiveEnd: 0.14,
      attackHitIds: new Set<string>(),
      attackRange: weapon === 'SPEAR' ? 118 : 88,
      attackDmgMult: 1,
      attackBreakPower: 14,
      attackEnergyGain: 10,
      attackClearsProjectiles: false,
      attackPogoType: cls.pogoType,
      parryWindowTimer: 0,
      aimDown: false,
      aimUp: false,
      attackAimDown: false,
      attackAimUp: false,
      attackImpulseTimer: 0,
      attackExactDash: false,
      attackSecondHitDone: false,
      attackIsSpin: false,
      attackSpinRadius: 118,
      attackSpinTicksTotal: 1,
      attackSpinTicksDone: 0,
      attackDiveThrust: false,
      chargeTime: 0,
      chargeMilestonesReached: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashIFrameActive: false,
      perfectDodgeTriggered: false,
      invulnTimer: 0,
      hurtTimer: 0,
      healChannelTimer: 0,
      skillCharges: maxCharges,
      skillMaxCharges: maxCharges,
      skillRechargeTimer: 0,
      skillRechargeDuration: recharge,
      arrowAmmo: stats.maxAmmo,
      arrowMaxAmmo: stats.maxAmmo,
      arrowRechargeTimer: 0,
      arrowRechargeDuration: stats.rechargePerArrow,
      afterimages: [],
      pogoBounceCooldown: 0,
    };
  }

  private refreshPlayerLoadout(healFull: boolean): void {
    const prevX = this.player.x;
    const prevY = this.player.y;
    const prevFacing = this.player.facing;
    const next = this.createPlayer(prevX, prevY);
    next.facing = prevFacing;
    if (!healFull) {
      next.hp = Math.min(next.maxHp, this.player.hp);
      next.energy = this.player.energy;
    }
    this.player = next;
  }

  private createDummy(): TrainingDummy {
    return {
      x: 955,
      y: GROUND_Y,
      w: 42,
      h: 98,
      attackEnabled: false, // Default OFF every Hub entry
      state: 'IDLE',
      stateTimer: 0,
      hitFlash: 0,
      shakeTimer: 0,
      didHitPlayer: false,
      lastHitDmg: 0,
      comboHits: 0,
      comboDecayTimer: 0,
    };
  }

  private createBoss(bossId: BossId): Boss {
    const def = BOSS_DATA[bossId];
    return {
      id: bossId,
      x: ARENA_WIDTH - 320,
      y: def.isFlying ? 310 : GROUND_Y,
      vx: 0,
      vy: 0,
      w: def.w,
      h: def.h,
      facing: -1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      breakValue: 0,
      breakMax: def.breakMax,
      breakState: 'NORMAL',
      breakTimer: 0,
      staggerExtensionsUsed: 0,
      state: 'INTRO',
      stateTimer: 0.8,
      currentMoveId: '',
      telegraphType: 'YELLOW',
      moveIndex: 0,
      lastMoveId: '',
      repeatCount: 0,
      lastWasHeavy: false,
      playerIdleTimer: 0,
      attackCooldown: 0.7,
      hitFlash: 0,
      animTime: 0,
      grounded: !def.isFlying,
      invuln: false,
      didHitPlayer: false,
      targetX: ARENA_WIDTH - 320,
      targetY: def.isFlying ? 310 : GROUND_Y,
      deathTimer: 0,
      minionSummonTimer: 0,
      beamAngle: Math.PI,
      beamActive: false,
    };
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(MAX_DT, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
    this.sound.dispose();
  }

  // ---------- Public UI Commands ----------

  public continueGame(): void {
    this.sound.unlock();
    this.sound.playConfirm();
    this.saveData = { ...this.saveData, hasStarted: true };
    persistSaveData(this.saveData);
    this.enterHub(true);
    this.mode = 'HUB';
    this.emitHud();
  }

  public newGame(): void {
    this.sound.unlock();
    this.sound.playConfirm();
    const muted = this.saveData.muted;
    this.saveData = resetSaveData();
    this.saveData.hasStarted = true;
    this.saveData.muted = muted;
    persistSaveData(this.saveData);
    this.setBlacksmithPreset('firstMeet');
    this.enterHub(true);
    this.mode = 'HUB';
    this.emitHud();
  }

  public openOverlay(overlay: HubOverlay): void {
    this.sound.unlock();
    if (this.mode !== 'HUB') return;
    if (overlay === 'CHEST' && !this.saveData.chestOpenedOnce) {
      this.saveData = { ...this.saveData, chestOpenedOnce: true };
      persistSaveData(this.saveData);
    }
    if (overlay === 'BLACKSMITH') {
      const defeatedAny = BOSS_ORDER.some((id) => (this.saveData.defeatedCounts[id] ?? 0) > 0);
      this.setBlacksmithPreset(
        this.saveData.blacksmithMet
          ? (defeatedAny ? 'afterBoss' : 'firstMeet')
          : 'firstMeet'
      );
      if (!this.saveData.blacksmithMet) {
        this.saveData = { ...this.saveData, blacksmithMet: true };
        persistSaveData(this.saveData);
      }
    }
    this.overlay = overlay;
    this.resetInput();
    this.sound.playConfirm();
    this.emitHud();
  }

  public closeOverlay(): void {
    if (this.overlay !== 'NONE') {
      this.overlay = 'NONE';
      this.sound.playConfirm();
      this.emitHud();
    }
  }

  public selectWeapon(weapon: WeaponType): void {
    if (this.mode === 'ARENA') return;
    this.sound.playEquip();
    this.saveData = { ...this.saveData, activeWeapon: weapon };
    persistSaveData(this.saveData);
    this.refreshPlayerLoadout(true);
    this.emitHud();
  }

  public selectForm(weapon: WeaponType, slot: InputSlot, formId: string): void {
    if (this.mode === 'ARENA') return;
    this.sound.playEquip();
    const cur = this.saveData.loadouts[weapon];
    this.saveData = {
      ...this.saveData,
      loadouts: {
        ...this.saveData.loadouts,
        [weapon]: {
          ...cur,
          formChoices: { ...cur.formChoices, [slot]: formId },
        },
      },
    };
    persistSaveData(this.saveData);
    if (this.saveData.activeWeapon === weapon) {
      this.refreshPlayerLoadout(true);
    }
    this.emitHud();
  }

  public equipItem(itemId: string): void {
    if (this.mode === 'ARENA') return;
    const eq = EQUIPMENT_MAP[itemId];
    if (!eq || !this.saveData.ownedEquipment.includes(itemId)) return;
    const targetWeapon = eq.slot === 'WEAPON' && eq.weaponType ? eq.weaponType : this.saveData.activeWeapon;
    const cur = this.saveData.loadouts[targetWeapon];
    this.sound.playEquip();
    this.saveData = {
      ...this.saveData,
      activeWeapon: targetWeapon,
      loadouts: {
        ...this.saveData.loadouts,
        [targetWeapon]: {
          ...cur,
          equipped: { ...cur.equipped, [eq.slot]: itemId },
        },
      },
    };
    persistSaveData(this.saveData);
    this.refreshPlayerLoadout(true);
    this.emitHud();
  }

  public unequipSlot(slot: EquipmentSlot): void {
    if (this.mode === 'ARENA' || slot === 'WEAPON') return;
    const cur = this.saveData.loadouts[this.saveData.activeWeapon];
    this.sound.playEquip();
    this.saveData = {
      ...this.saveData,
      loadouts: {
        ...this.saveData.loadouts,
        [this.saveData.activeWeapon]: {
          ...cur,
          equipped: { ...cur.equipped, [slot]: null },
        },
      },
    };
    persistSaveData(this.saveData);
    this.refreshPlayerLoadout(true);
    this.emitHud();
  }

  public craftItem(itemId: string): void {
    const eq = EQUIPMENT_MAP[itemId];
    if (!eq || !eq.recipe || this.saveData.ownedEquipment.includes(itemId)) return;
    const hasGold = this.saveData.gold >= eq.recipe.goldCost;
    const hasMats = Object.entries(eq.recipe.materials).every(
      ([matId, need]) => (this.saveData.materials[matId] ?? 0) >= need
    );
    if (!hasGold || !hasMats) {
      this.setBlacksmithPreset('missingMaterials');
      this.sound.playBlock();
      this.emitHud();
      return;
    }
    const nextMats = { ...this.saveData.materials };
    for (const [matId, need] of Object.entries(eq.recipe.materials)) {
      nextMats[matId] = Math.max(0, (nextMats[matId] ?? 0) - need);
    }
    this.saveData = {
      ...this.saveData,
      gold: this.saveData.gold - eq.recipe.goldCost,
      materials: nextMats,
      ownedEquipment: [...this.saveData.ownedEquipment, itemId],
      equipmentLevels: { ...this.saveData.equipmentLevels, [itemId]: 1 },
    };
    this.setBlacksmithPreset('crafted');
    persistSaveData(this.saveData);
    this.sound.playVictory();
    this.emitHud();
  }

  public upgradeItem(itemId: string): void {
    const eq = EQUIPMENT_MAP[itemId];
    if (!eq || !this.saveData.ownedEquipment.includes(itemId)) return;
    const curLv = this.saveData.equipmentLevels[itemId] ?? 1;
    if (curLv >= 10) return;
    const goldCost = 40 * curLv;
    const matId = eq.tier === 1 ? 'mat_earth_shard' : eq.tier === 2 ? 'mat_crow_feather' : 'mat_void_dust';
    const matNeed = Math.max(1, Math.ceil(curLv / 2));
    if (this.saveData.gold < goldCost || (this.saveData.materials[matId] ?? 0) < matNeed) {
      this.setBlacksmithPreset('missingMaterials');
      this.sound.playBlock();
      this.emitHud();
      return;
    }
    this.saveData = {
      ...this.saveData,
      gold: this.saveData.gold - goldCost,
      materials: { ...this.saveData.materials, [matId]: (this.saveData.materials[matId] ?? 0) - matNeed },
      equipmentLevels: { ...this.saveData.equipmentLevels, [itemId]: curLv + 1 },
    };
    this.blacksmithUpgradedItem = { id: eq.id, level: curLv + 1 };
    this.blacksmithLine = getBlacksmithUpgradedLine(getEquipmentName(eq.id, getLang()), curLv + 1, getLang());
    persistSaveData(this.saveData);
    this.sound.playEquip();
    this.refreshPlayerLoadout(true);
    this.emitHud();
  }

  public buyMaterial(matId: string): void {
    const entry = BUYABLE_MATERIALS.find((m) => m.id === matId);
    if (!entry) return;
    const today = todayKey();
    const daily = this.saveData.dailyPurchase.date === today
      ? this.saveData.dailyPurchase
      : { date: today, bought: 0 };
    if (daily.bought >= DAILY_BUY_LIMIT) {
      this.setBlacksmithPreset('dailyLimit');
      this.emitHud();
      return;
    }
    if (this.saveData.gold < entry.price) {
      this.setBlacksmithPreset('missingMaterials');
      this.emitHud();
      return;
    }
    this.saveData = {
      ...this.saveData,
      gold: this.saveData.gold - entry.price,
      materials: { ...this.saveData.materials, [matId]: (this.saveData.materials[matId] ?? 0) + 1 },
      dailyPurchase: { date: today, bought: daily.bought + 1 },
    };
    this.setBlacksmithPreset('bought');
    persistSaveData(this.saveData);
    this.sound.playEquip();
    this.emitHud();
  }

  public startQuest(bossId: BossId, skipFee = false): void {
    this.sound.unlock();
    const def = BOSS_DATA[bossId];
    if (!this.saveData.unlockedBosses.includes(bossId)) return;
    const alreadyClearedOrFought = this.saveData.bestiaryLevels[bossId] !== 'UNMET';
    const fee = alreadyClearedOrFought && !skipFee ? def.entryFeeGold : 0;
    if (fee > 0 && this.saveData.gold < fee) {
      const bossName = getBossText(bossId, getLang()).displayName;
      this.showNotice(
        getLang() === 'en'
          ? `Need ${fee} Gold to re-enter (${bossName}).`
          : `Cần ${fee} Vàng để vào lại (${bossName}).`
      );
      this.sound.playBlock();
      this.emitHud();
      return;
    }
    if (fee > 0) {
      this.saveData = { ...this.saveData, gold: this.saveData.gold - fee };
    }
    this.saveData = upgradeBestiaryLevel(this.saveData, bossId, 'ENCOUNTERED');
    persistSaveData(this.saveData);

    this.lastQuestBossId = bossId;
    this.overlay = 'NONE';
    this.result = null;
    this.worldWidth = ARENA_WIDTH;
    this.platforms = [];
    this.dummy = null;
    this.minions = [];
    this.projectiles = [];
    this.slashes = [];
    this.particles = [];
    this.floatingTexts = [];
    this.inTrainingZone = false;
    this.boss = this.createBoss(bossId);
    this.player = this.createPlayer(220, GROUND_Y);
    this.questElapsed = 0;
    this.questTimeRemaining = def.timeLimitSeconds;
    this.cameraX = 0;
    this.sound.setTrack(def.realm);
    this.sound.playConfirm();
    this.mode = 'ARENA';
    this.emitHud();
  }

  public returnToHub(): void {
    this.sound.unlock();
    this.sound.playConfirm();
    this.enterHub(true);
    this.mode = 'HUB';
    this.emitHud();
  }

  public returnToTitle(): void {
    this.sound.unlock();
    this.enterHub(true);
    this.mode = 'TITLE_MENU';
    this.emitHud();
  }

  public togglePause(): void {
    if (this.overlay !== 'NONE') {
      this.closeOverlay();
      return;
    }
    if (this.mode === 'HUB' || this.mode === 'ARENA') {
      this.previousMode = this.mode;
      this.mode = 'PAUSED';
      this.resetInput();
      this.emitHud();
    } else if (this.mode === 'PAUSED') {
      this.mode = this.previousMode;
      this.emitHud();
    }
  }

  public toggleMute(): void {
    this.sound.unlock();
    const nextMuted = !this.sound.isMuted();
    this.sound.setMuted(nextMuted);
    this.saveData = { ...this.saveData, muted: nextMuted };
    persistSaveData(this.saveData);
    this.emitHud();
  }

  public toggleDebug(): void {
    this.debugEnabled = !this.debugEnabled;
    this.emitHud();
  }

  public toggleDebugGodMode(): void {
    this.debugGodMode = !this.debugGodMode;
    this.emitHud();
  }

  public debugUnlockAllBosses(): void {
    this.saveData = {
      ...this.saveData,
      unlockedBosses: [...BOSS_ORDER],
      gold: Math.max(this.saveData.gold, 500),
    };
    persistSaveData(this.saveData);
    this.showNotice(
      getLang() === 'en'
        ? 'Unlocked all 4 Bosses & granted 500 Gold for testing.'
        : 'Đã mở khoá cả 4 Boss & cấp 500 Vàng thử nghiệm.'
    );
    this.emitHud();
  }

  public triggerTouchAction(
    action: 'left' | 'right' | 'down' | 'jump' | 'attack' | 'skill' | 'ultimate' | 'dash' | 'heal' | 'interact',
    pressed: boolean
  ): void {
    this.sound.unlock();
    if (action === 'left') this.input.left = pressed;
    if (action === 'right') this.input.right = pressed;
    if (action === 'down') {
      this.input.down = pressed;
      if (pressed) this.dropThroughTimer = 0.22;
    }
    if (action === 'jump') {
      this.input.jumpHeld = pressed;
      if (pressed) this.player.jumpBufferTimer = MOVEMENT.jumpBufferFrames / 60;
    }
    if (action === 'attack') {
      this.input.attackHeld = pressed;
      if (pressed) this.player.attackBufferTimer = MOVEMENT.inputBufferFrames / 60;
    }
    if (action === 'skill' && pressed && this.isCombatActive()) this.tryUseSkill();
    if (action === 'ultimate' && pressed && this.isCombatActive()) this.tryUseUltimate();
    if (action === 'dash' && pressed) this.tryDash();
    if (action === 'heal' && pressed && this.isCombatActive()) this.tryHeal();
    if (action === 'interact' && pressed && this.mode === 'HUB') this.handleInteract();
  }

  private enterHub(resetPos: boolean): void {
    this.overlay = 'NONE';
    this.result = null;
    this.worldWidth = HUB_WIDTH;
    this.platforms = HUB_PLATFORMS;
    this.boss = null;
    this.minions = [];
    this.projectiles = [];
    this.slashes = [];
    this.particles = [];
    this.floatingTexts = [];
    this.dummy = this.createDummy();
    this.inTrainingZone = false;
    this.questTimeRemaining = null;
    if (resetPos) {
      this.player = this.createPlayer(PLAYER_SPAWN_X, GROUND_Y);
    }
    this.cameraX = Math.max(0, Math.min(this.worldWidth - this.viewWidth, this.player.x - 640));
    this.sound.setTrack('HUB');
  }

  private isCombatActive(): boolean {
    return this.mode === 'ARENA' || (this.mode === 'HUB' && this.inTrainingZone);
  }

  private showNotice(text: string): void {
    this.notice = text;
    this.noticeTimer = 2.6;
  }

  private resetInput(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.jumpHeld = false;
    this.input.attackHeld = false;
  }

  // ---------- Event Binding ----------

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.viewWidth = Math.max(320, Math.floor(rect.width));
    this.viewHeight = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.viewWidth * dpr);
    this.canvas.height = Math.floor(this.viewHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'F3'].includes(code)) {
      e.preventDefault();
    }
    this.sound.unlock();
    if (e.repeat) return;

    if (code === 'F3') {
      this.toggleDebug();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (code === 'Escape') {
      this.togglePause();
      return;
    }
    if (code === 'KeyF') {
      if (this.overlay === 'CHEST' || this.overlay === 'BLACKSMITH' || this.overlay === 'QUEST' || this.overlay === 'BESTIARY') {
        this.closeOverlay();
      } else if (this.mode === 'HUB' && this.overlay === 'NONE') {
        this.handleInteract();
      }
      return;
    }

    if ((this.mode !== 'HUB' && this.mode !== 'ARENA') || this.overlay !== 'NONE') return;

    if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') this.input.right = true;
    if (code === 'ArrowUp' || code === 'KeyW') {
      this.input.up = true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      this.input.down = true;
      this.dropThroughTimer = 0.2;
    }
    if (code === 'Space') {
      this.input.jumpHeld = true;
      this.player.jumpBufferTimer = MOVEMENT.jumpBufferFrames / 60;
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.tryDash();
    }
    if (code === 'KeyJ' || code === 'KeyZ') {
      this.input.attackHeld = true;
      if (this.isCombatActive()) {
        this.onAttackPress();
      }
    }
    if (code === 'KeyK' || code === 'KeyX') {
      if (this.isCombatActive()) this.tryUseSkill();
    }
    if (code === 'KeyL' || code === 'KeyQ') {
      if (this.isCombatActive()) this.tryUseUltimate();
    }
    if (code === 'KeyH') {
      if (this.isCombatActive()) this.tryHeal();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') this.input.right = false;
    if (code === 'ArrowUp' || code === 'KeyW') {
      this.input.up = false;
    }
    if (code === 'ArrowDown' || code === 'KeyS') this.input.down = false;
    if (code === 'Space') {
      this.input.jumpHeld = false;
      // Short hop cut for C1 (1.5u) vs C2 (3.0–3.5u)
      if (this.player.vy < -260) {
        this.player.vy *= 0.45;
      }
    }
    if (code === 'KeyJ' || code === 'KeyZ') {
      this.input.attackHeld = false;
      if (this.player.state === 'CHARGE_HOLD') {
        this.releaseChargeAttack();
      }
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if ((this.mode !== 'HUB' && this.mode !== 'ARENA') || this.overlay !== 'NONE') return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    this.sound.unlock();
    if (e.button === 0 && this.isCombatActive()) {
      this.input.attackHeld = true;
      this.onAttackPress();
    } else if (e.button === 2 && this.isCombatActive()) {
      this.tryUseSkill();
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.input.attackHeld = false;
      if (this.player.state === 'CHARGE_HOLD') {
        this.releaseChargeAttack();
      }
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'ARENA' || this.inTrainingZone) e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private getNearbyStation(): HubStation | null {
    if (this.mode !== 'HUB') return null;
    for (const s of HUB_STATIONS) {
      if (Math.abs(this.player.x - s.x) <= s.w * 0.72) {
        return s;
      }
    }
    return null;
  }

  private handleInteract(): void {
    const station = this.getNearbyStation();
    if (!station) return;
    if (station.comingSoon) {
      const stLabel = getStationText(station, getLang()).label;
      this.showNotice(
        getLang() === 'en'
          ? `${stLabel}: Coming in a future update.`
          : `${stLabel}: Sắp mở ở bản cập nhật sau.`
      );
      return;
    }
    if (station.id === 'CHEST') this.openOverlay('CHEST');
    else if (station.id === 'BLACKSMITH') this.openOverlay('BLACKSMITH');
    else if (station.id === 'QUEST_BOARD' || station.id === 'PORTAL') this.openOverlay('QUEST');
    else if (station.id === 'BESTIARY') this.openOverlay('BESTIARY');
    else if (station.id === 'DUMMY_SWITCH' && this.dummy) {
      this.dummy.attackEnabled = !this.dummy.attackEnabled;
      this.dummy.state = 'IDLE';
      this.dummy.stateTimer = 0.6;
      this.sound.playConfirm();
      this.showNotice(
        getLang() === 'en'
          ? (this.dummy.attackEnabled ? 'Dummy attacks: ON (parryable)' : 'Dummy attacks: OFF')
          : (this.dummy.attackEnabled ? 'Dummy tấn công: BẬT (parry được)' : 'Dummy tấn công: TẮT')
      );
      this.emitHud();
    }
  }

  // ---------- Main Update Loop ----------

  private update(dt: number): void {
    this.time += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.notice = null;
    }

    if (this.mode === 'TITLE_MENU') {
      this.updateCamera(dt, 620);
      return;
    }
    if (this.mode === 'PAUSED' || this.mode === 'RESULT' || this.overlay !== 'NONE') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      return;
    }

    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.hitFlashOverlay = Math.max(0, this.hitFlashOverlay - dt * 2.4);

    if (this.mode === 'ARENA') {
      this.questElapsed += dt;
      if (this.questTimeRemaining !== null) {
        this.questTimeRemaining = Math.max(0, this.questTimeRemaining - dt);
        if (this.questTimeRemaining <= 0 && this.boss && this.boss.state !== 'DEAD') {
          this.onQuestFailed(t(getLang()).failTimeUp);
          return;
        }
      }
    }

    this.updatePlayer(dt);

    // TrainingZone entry/exit rule from Hub & Tutorial Zone Design
    if (this.mode === 'HUB') {
      const inside = this.player.x >= TRAINING_ZONE.x1 && this.player.x <= TRAINING_ZONE.x2;
      if (this.inTrainingZone && !inside) {
        // Leaving zone: auto-OFF dummy + full HP/Energy restore!
        if (this.dummy) {
          this.dummy.attackEnabled = false;
          this.dummy.state = 'IDLE';
          this.dummy.stateTimer = 0;
        }
        this.player.hp = this.player.maxHp;
        this.player.energy = this.player.maxEnergy;
        this.player.state = 'IDLE_RUN';
        this.showNotice(
          getLang() === 'en'
            ? 'Left training zone · Dummy turned OFF & HP/Energy restored'
            : 'Đã rời sân tập · Dummy tự TẮT & hồi đầy HP/Energy'
        );
      }
      this.inTrainingZone = inside;
      if (this.dummy) this.updateDummy(dt);
    }

    if (this.boss) this.updateBoss(dt);
    this.updateMinions(dt);
    this.updateProjectiles(dt);
    this.updateSlashes(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateCamera(dt);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCamera(dt: number, overrideX?: number): void {
    const scale = this.viewHeight / LOGICAL_HEIGHT;
    const logicalViewW = this.viewWidth / scale;
    const maxCam = Math.max(0, this.worldWidth - logicalViewW);
    let focusX = overrideX ?? this.player.x;
    if (overrideX === undefined && this.boss && this.boss.state !== 'DEAD') {
      focusX = this.player.x * 0.65 + this.boss.x * 0.35;
    }
    const target = Math.max(0, Math.min(maxCam, focusX - logicalViewW * 0.5));
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * 6.5);
    const targetCamY = this.input.up && !this.input.down && this.player.grounded && Math.abs(this.player.vx) < 75 ? 56 : 0;
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 7.5);
  }

  // ---------- Player Physics & 3-Class Combat ----------

  private updatePlayer(dt: number): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    const cls = CLASS_DATA[weapon];
    const stats = computeLoadoutStats(this.saveData, weapon);
    const u = MOVEMENT.unitToPx;

    p.animTime += dt;
    p.energy = Math.min(p.maxEnergy, p.energy + dt * 4.5 * stats.energyRegenMult);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    p.parryWindowTimer = Math.max(0, p.parryWindowTimer - dt);
    p.attackImpulseTimer = Math.max(0, p.attackImpulseTimer - dt);
    p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    p.attackBufferTimer = Math.max(0, p.attackBufferTimer - dt);
    p.pogoBounceCooldown = Math.max(0, p.pogoBounceCooldown - dt);
    this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

    // SkillCooldown tick
    if (p.skillCharges < p.skillMaxCharges) {
      p.skillRechargeTimer += dt;
      if (p.skillRechargeTimer >= p.skillRechargeDuration) {
        p.skillRechargeTimer = 0;
        p.skillCharges += 1;
      }
    }

    // ArrowAmmo tick (Class 3 sequential recharge 0.8s/arrow)
    if (weapon === 'CROSSBOW' && p.arrowAmmo < p.arrowMaxAmmo) {
      p.arrowRechargeTimer += dt;
      if (p.arrowRechargeTimer >= p.arrowRechargeDuration) {
        p.arrowRechargeTimer = 0;
        p.arrowAmmo += 1;
      }
    }

    // Auto-fire crossbow while holding attack when ammo recharges
    if (weapon === 'CROSSBOW' && this.isCombatActive() && this.input.attackHeld && p.arrowAmmo > 0 && p.state !== 'ATTACK' && p.state !== 'SKILL' && p.state !== 'ULTIMATE' && p.state !== 'HURT' && p.state !== 'HEAL') {
      this.fireCrossbowNormal();
    }

    // Charge hold update (Sword & Spear only; Crossbow has no Charge!)
    if (p.state === 'CHARGE_HOLD') {
      const spearForm = this.saveData.loadouts.SPEAR.formChoices.CHARGE ?? 'charge_f1';
      if (weapon === 'SPEAR' && spearForm === 'charge_f2' && !p.grounded) {
        // Charge F2 is ground-only: cancel cleanly if airborne
        p.chargeTime = 0;
        p.chargeMilestonesReached = 0;
        p.state = 'JUMP_FALL';
      } else {
        p.chargeTime += dt;
        const milestones = weapon === 'SPEAR'
          ? (spearForm === 'charge_f2' ? [1.0, 2.0, 3.0] : [1.0])
          : [1.0, 2.0, 3.0];
        p.chargeMilestonesReached = milestones.filter((m) => p.chargeTime >= m).length;
        if (!this.input.attackHeld) {
          this.releaseChargeAttack();
        }
      }
    }

    // Hold J/Click enters Charge for Sword/Spear
    if (cls.hasCharge && this.isCombatActive() && this.input.attackHeld && (p.state === 'IDLE_RUN' || p.state === 'JUMP_FALL') && p.grounded) {
      // slight hold handled cleanly in onAttackPress -> enter charge only after combo? Keep simple: holding J after 0.25s starts charging
      p.chargeTime += dt;
      if (p.chargeTime > 0.28) {
        p.state = 'CHARGE_HOLD';
        p.chargeTime = 0.28;
      }
    } else if (p.state !== 'CHARGE_HOLD') {
      p.chargeTime = 0;
    }

    // Heal channel (FOCUS locks movement on ground; INSTANT allows mid-air use)
    if (p.state === 'HEAL') {
      p.healChannelTimer -= dt;
      if (cls.healData.healType === 'FOCUS') {
        p.vx = 0;
      }
      if (p.healChannelTimer <= 0) {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + cls.healData.hpRestored);
        p.energy = Math.max(0, p.energy - cls.healData.energyCost);
        p.state = p.grounded ? 'IDLE_RUN' : 'JUMP_FALL';
        this.sound.playHeal();
        this.spawnRing(p.x, p.y - 34, '#4ade80', 30);
        this.spawnBurst(p.x, p.y - 34, '#7ce868', 10, 140, 3);
        const restored = Math.ceil(p.hp - before);
        this.spawnFloatingText(p.x, p.y - 86, `+${restored > 0 ? restored : cls.healData.hpRestored} HP`, '#4ade80', 1.15);
      }
    }

    // Fade afterimages
    for (let i = p.afterimages.length - 1; i >= 0; i -= 1) {
      p.afterimages[i].alpha -= dt * 4.5;
      if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
    }

    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    // Dash movement
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const elapsedFrames = (MOVEMENT.dashFrames / 60 - p.dashTimer) * 60;
      p.dashIFrameActive = elapsedFrames >= MOVEMENT.dashIFrameStart && elapsedFrames <= MOVEMENT.dashIFrameEnd;
      if (p.dashIFrameActive) p.invulnTimer = Math.max(p.invulnTimer, 0.05);
      p.vx = p.facing * ((MOVEMENT.dashDistance * u) / (MOVEMENT.dashFrames / 60));
      p.vy = 0;
      p.state = 'DASH';
      if (Math.random() < 0.72) p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.9 });
      if (p.dashTimer <= 0) {
        p.dashIFrameActive = false;
        p.perfectDodgeTriggered = false;
        p.state = p.grounded ? 'IDLE_RUN' : 'JUMP_FALL';
      }
    } else if (p.state !== 'HEAL') {
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      p.aimDown = weapon === 'CROSSBOW' ? this.input.down && !this.input.up : this.input.down && !p.grounded;
      p.aimUp = this.input.up && !this.input.down;

      if (p.wallJumpLockTimer <= 0 && p.hurtTimer <= 0.14) {
        if (p.attackDiveThrust) {
          // Exact 45-degree diagonal dive-thrust until hitting a target or the ground
          p.vx = p.facing * 520;
          p.vy = 520;
          if (Math.random() < 0.7) p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.7 });
        } else if (p.attackImpulseTimer > 0) {
          if (!p.attackExactDash) {
            // Preserve skill/ultimate dash impulse with smoother drag so lunges cover full distance
            p.vx *= Math.pow(0.935, dt * 60);
          }
          if (p.state === 'SKILL' || p.state === 'ULTIMATE') {
            if (Math.random() < 0.78) p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.88 });
          }
        } else {
          const speedMul = p.state === 'CHARGE_HOLD' ? 0.35 : p.state === 'ATTACK' ? 0.55 : (p.state === 'SKILL' && p.attackFormId === 'skill_f2') ? (p.attackIsSpin ? 0.85 : 0.15) : 1;
          p.vx = moveDir * MOVEMENT.maxRunSpeed * u * cls.runSpeedRatio * speedMul;
          if (moveDir !== 0 && p.state !== 'ATTACK' && p.state !== 'SKILL' && p.state !== 'ULTIMATE') {
            p.facing = moveDir > 0 ? 1 : -1;
          }
        }
      }

      if (p.grounded) {
        p.coyoteTimer = MOVEMENT.coyoteFrames / 60;
        p.jumpsLeft = cls.hasDoubleJump ? 2 : 1;
        p.airDashLeft = cls.hasDash ? 1 : 0;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Jump / Double Jump / Wall Jump
      if (p.jumpBufferTimer > 0) {
        if (p.onWallDir !== 0 && !p.grounded && cls.hasWallCling) {
          // Wall jump resets both air dash and double jump (GDD 3.4)
          p.vy = -MOVEMENT.wallJumpVy * u;
          p.vx = -p.onWallDir * MOVEMENT.wallJumpVx * u;
          p.facing = (-p.onWallDir) as 1 | -1;
          p.wallJumpLockTimer = MOVEMENT.wallJumpLockFrames / 60;
          p.airDashLeft = cls.hasDash ? 1 : 0;
          p.jumpsLeft = cls.hasDoubleJump ? 1 : 0;
          p.jumpBufferTimer = 0;
          p.state = 'JUMP_FALL';
          this.sound.playJump(true);
          this.spawnRing(p.x + p.onWallDir * 14, p.y - 32, '#5ce1e6', 14);
        } else if (p.coyoteTimer > 0) {
          // Cancel Spear Charge F2 charge/spin immediately on jump
          if (
            weapon === 'SPEAR' &&
            ((p.state === 'CHARGE_HOLD' && (this.saveData.loadouts.SPEAR.formChoices.CHARGE ?? 'charge_f1') === 'charge_f2') ||
              (p.state === 'ATTACK' && p.attackSlot === 'CHARGE' && p.attackFormId === 'charge_f2' && p.attackIsSpin))
          ) {
            p.chargeTime = 0;
            p.chargeMilestonesReached = 0;
            p.attackIsSpin = false;
            p.attackSpinTicksTotal = 1;
            p.attackSpinTicksDone = 0;
            p.attackSlot = null;
            p.attackFormId = '';
            p.stateTimer = 0;
            p.attackImpulseTimer = 0;
            p.attackClearsProjectiles = false;
            this.slashes = this.slashes.filter((s) => !(s.followPlayer && s.kind === 'SPIN' && s.weaponType === 'SPEAR'));
          }
          // Full jump velocity sized for jump_height_max = 3.5u = 112px
          p.vy = -Math.sqrt(2 * BASE_GRAVITY * (MOVEMENT.jumpHeightMax * u + 10));
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpsLeft = cls.hasDoubleJump ? 1 : 0;
          p.jumpBufferTimer = 0;
          p.state = 'JUMP_FALL';
          this.sound.playJump(false);
        } else if (p.jumpsLeft > 0 && cls.hasDoubleJump) {
          p.vy = -Math.sqrt(2 * BASE_GRAVITY * MOVEMENT.jumpHeightMax * u * MOVEMENT.doubleJumpRatio);
          p.jumpsLeft -= 1;
          p.jumpBufferTimer = 0;
          p.state = 'DOUBLE_JUMP';
          this.sound.playJump(true);
          this.spawnRing(p.x, p.y - 6, cls.accent, 14);
        }
      }

      if (!p.attackDiveThrust) {
        const grav = p.vy > 0 ? BASE_GRAVITY * MOVEMENT.fallGravityMultiplier : BASE_GRAVITY;
        p.vy += grav * dt;

        // Wall slide cap
        if (p.onWallDir !== 0 && !p.grounded && p.vy > MOVEMENT.wallSlideSpeed * u) {
          p.vy = MOVEMENT.wallSlideSpeed * u;
          p.state = 'WALL';
        }
      }
    }

    // Integrate & resolve collisions
    const prevY = p.y;
    const wasGrounded = p.grounded;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(36, Math.min(this.worldWidth - 36, p.x));

    p.grounded = false;
    p.onWallDir = 0;

    for (const plat of this.platforms) {
      if (plat.style === 'void_temp' && !plat.active) continue;

      if (plat.climbable) {
        // Solid block with climbable sides (C3 well!)
        const overlapY = p.y > plat.y + 4 && p.y - p.h < plat.y + plat.h - 4;
        if (overlapY) {
          if (p.vx > 0 && p.x + p.w / 2 > plat.x && p.x - p.w / 2 < plat.x + 12) {
            p.x = plat.x - p.w / 2;
            p.onWallDir = 1;
            p.airDashLeft = cls.hasDash ? 1 : 0;
            p.jumpsLeft = cls.hasDoubleJump ? 1 : 0;
          } else if (p.vx < 0 && p.x - p.w / 2 < plat.x + plat.w && p.x + p.w / 2 > plat.x + plat.w - 12) {
            p.x = plat.x + plat.w + p.w / 2;
            p.onWallDir = -1;
            p.airDashLeft = cls.hasDash ? 1 : 0;
            p.jumpsLeft = cls.hasDoubleJump ? 1 : 0;
          } else if (p.x + p.w / 2 >= plat.x - 2 && p.x - p.w / 2 <= plat.x) {
            p.onWallDir = 1;
          } else if (p.x - p.w / 2 <= plat.x + plat.w + 2 && p.x + p.w / 2 >= plat.x + plat.w) {
            p.onWallDir = -1;
          }
        }
        // Standing on top of climbable wall
        const withinX = p.x + p.w / 2 - 2 > plat.x && p.x - p.w / 2 + 2 < plat.x + plat.w;
        if (withinX && p.vy >= 0 && prevY <= plat.y + 10 && p.y >= plat.y) {
          p.y = plat.y;
          p.vy = 0;
          p.grounded = true;
        }
      } else {
        const withinX = p.x + 14 > plat.x && p.x - 14 < plat.x + plat.w;
        const canDrop = plat.oneWay && this.dropThroughTimer > 0;
        if (!canDrop && withinX && p.vy >= 0 && prevY <= plat.y + 10 && p.y >= plat.y) {
          p.y = plat.y;
          p.vy = 0;
          p.grounded = true;
        }
      }
    }

    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
      p.grounded = true;
    }

    if (p.grounded && !wasGrounded) {
      this.sound.playLand();
    }

    // Active attack frame check
    if (p.state === 'ATTACK' || p.state === 'SKILL' || p.state === 'ULTIMATE') {
      p.stateTimer -= dt;
      const elapsed = p.attackDuration - p.stateTimer;

      // Sword Ultimate F2 (Thiên Trảm): trigger Hit 2 cross-slash midway through the forward dash
      if (
        p.state === 'ULTIMATE' &&
        p.attackFormId === 'ult_f2' &&
        !p.attackSecondHitDone &&
        elapsed >= 0.18
      ) {
        p.attackSecondHitDone = true;
        p.attackHitIds.clear();
        p.attackDmgMult = 2.4;
        p.attackBreakPower = 36;
        p.vx = p.facing * 1080;
        p.attackImpulseTimer = 0.2;
        this.slashes.push({
          x: p.x + p.facing * 36,
          y: p.y - 38,
          facing: p.facing,
          comboStep: 1,
          life: 0.28,
          maxLife: 0.28,
          heavy: true,
          weaponType: 'SWORD',
          angle: 0.52,
          scale: 1.28,
        });
        this.spawnRing(p.x + p.facing * 24, p.y - 36, '#25b2ff', 36);
        this.sound.playSlash(2);
      }

      // Stop Spear 45-degree dive-thrust cleanly on landing
      if (p.attackDiveThrust && (p.grounded || p.y >= GROUND_Y)) {
        p.attackDiveThrust = false;
        p.attackAimDown = false;
        p.attackAimUp = false;
        p.attackExactDash = false;
        p.attackImpulseTimer = 0;
        p.vx = 0;
        p.stateTimer = 0;
        p.state = 'IDLE_RUN';
        this.slashes = this.slashes.filter((s) => !s.persistentDive);
        this.spawnBurst(p.x + p.facing * 22, p.y - 6, '#e5a93c', 6, 130, 2.5);
        this.sound.playLand();
      } else {
        // Multi-tick spin slash hit resets (Charge F2: 3 spins, Ultimate: 4 spins)
        if (p.attackIsSpin && p.attackSpinTicksTotal > 1) {
          const tickInterval = p.attackDuration / p.attackSpinTicksTotal;
          const nextTick = Math.min(p.attackSpinTicksTotal - 1, Math.floor(elapsed / Math.max(0.05, tickInterval)));
          if (nextTick > p.attackSpinTicksDone) {
            p.attackSpinTicksDone = nextTick;
            p.attackHitIds.clear();
            this.sound.playSlash((nextTick % 3) as 0 | 1 | 2);
          }
        }

        // Proactive Sword F2 Parry interception across the wider 96x92 shield zone
        if (p.parryWindowTimer > 0 && p.state === 'SKILL' && this.saveData.activeWeapon === 'SWORD' && p.attackFormId === 'skill_f2') {
          this.checkActiveParryIntercept();
        }

        if (elapsed >= p.attackActiveStart && elapsed <= p.attackActiveEnd) {
          // Only run melee hitbox on offensive states (not during Sword Parry stance or Crossbow Kickup)
          const isCrossbowKickup = p.state === 'SKILL' && p.attackFormId === 'skill_f1' && this.saveData.activeWeapon === 'CROSSBOW';
          const isSwordParry = p.state === 'SKILL' && p.attackFormId === 'skill_f2' && this.saveData.activeWeapon === 'SWORD';
          if (!isSwordParry && !isCrossbowKickup) {
            this.checkMeleeHits();
          }
          if (p.attackClearsProjectiles) {
            this.clearBlockableProjectiles(p.attackIsSpin ? p.attackSpinRadius : 120);
          }
        }
        if (p.stateTimer <= 0) {
          p.attackAimDown = false;
          p.attackAimUp = false;
          p.attackSecondHitDone = false;
          p.attackIsSpin = false;
          p.attackDiveThrust = false;
          p.attackExactDash = false;
          p.attackImpulseTimer = 0;
          p.attackClearsProjectiles = false;
          p.vx = 0;
          p.state = p.grounded ? 'IDLE_RUN' : 'JUMP_FALL';
        }
      }
    } else if (p.dashTimer <= 0 && p.state !== 'CHARGE_HOLD' && p.state !== 'HEAL') {
      // Defensive reset so pogo/dive state can never leak into non-attack states
      p.attackDiveThrust = false;
      p.attackAimDown = false;
      p.attackAimUp = false;
      p.attackIsSpin = false;
      if (p.hurtTimer > 0) p.state = 'HURT';
      else if (p.onWallDir !== 0 && !p.grounded) p.state = 'WALL';
      else if (!p.grounded) p.state = 'JUMP_FALL';
      else p.state = 'IDLE_RUN';
    }
  }

  private onAttackPress(): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    if (p.state === 'ATTACK' || p.state === 'SKILL' || p.state === 'ULTIMATE' || p.state === 'HEAL' || p.state === 'HURT') return;

    if (weapon === 'CROSSBOW') {
      this.fireCrossbowNormal();
      return;
    }

    const step = p.comboStep;
    const isPogo = !p.grounded && this.input.down && CLASS_DATA[weapon].pogoType !== 'NONE';
    const isUpSlash = this.input.up && !isPogo;
    p.state = 'ATTACK';
    p.attackSlot = 'NORMAL';
    p.attackFormId = '';
    p.attackAimDown = isPogo;
    p.attackAimUp = isUpSlash;
    p.attackSecondHitDone = false;
    p.attackIsSpin = false;
    p.attackSpinTicksTotal = 1;
    p.attackSpinTicksDone = 0;
    p.attackExactDash = false;
    p.attackDiveThrust = false;
    const isSpearDive = weapon === 'SPEAR' && isPogo;
    p.attackDuration = isSpearDive ? 1.5 : isPogo || isUpSlash ? 0.22 : step === 2 ? 0.28 : 0.22;
    p.stateTimer = p.attackDuration;
    // Sync Sword hit window cleanly with Attack1 frames 3-5
    p.attackActiveStart = isSpearDive ? 0 : weapon === 'SWORD' && !isPogo && !isUpSlash ? 0.06 : 0.03;
    p.attackActiveEnd = isSpearDive ? p.attackDuration : p.attackDuration - 0.03;
    p.attackHitIds.clear();
    p.attackRange = weapon === 'SPEAR' ? 128 : 96;
    p.attackDmgMult = step === 2 ? 1.35 : 1.0;
    p.attackBreakPower = weapon === 'SPEAR' ? 18 : 14;
    p.attackEnergyGain = 10;
    p.attackClearsProjectiles = false;
    p.attackPogoType = CLASS_DATA[weapon].pogoType;
    p.comboResetTimer = 0.72;
    if (isSpearDive) {
      // Exact 45-degree diagonal dive-thrust in facing direction
      p.attackDiveThrust = true;
      p.vx = p.facing * 520;
      p.vy = 520;
    } else if (!isPogo && !isUpSlash) {
      p.vx += p.facing * (step === 2 ? 160 : 80);
    }

    // Bug 1 fix: Seeker_Void Attack1 already has a single built-in slash arc for Sword normal swings!
    // Spear uses dedicated THRUST lance VFX for normal, upward, and 45° diagonal dive-thrust pogo attacks.
    if (isPogo) {
      if (weapon === 'SWORD') {
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 0,
          life: p.attackDuration,
          maxLife: p.attackDuration,
          heavy: false,
          weaponType: 'SWORD',
          followPlayer: true,
          kind: 'POGO_ARC',
        });
      } else {
        this.slashes = this.slashes.filter((s) => !s.persistentDive);
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 0,
          life: p.attackDuration,
          maxLife: p.attackDuration,
          heavy: false,
          weaponType: weapon,
          angle: Math.PI / 4,
          scale: 1.08,
          followPlayer: true,
          kind: 'THRUST',
          persistentDive: true,
        });
      }
    } else if (isUpSlash) {
      if (weapon === 'SPEAR') {
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 0,
          life: p.attackDuration,
          maxLife: p.attackDuration,
          heavy: false,
          weaponType: 'SPEAR',
          angle: -Math.PI / 2,
          scale: 1.15,
          followPlayer: true,
          kind: 'THRUST',
        });
      } else {
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 0,
          life: p.attackDuration,
          maxLife: p.attackDuration,
          heavy: false,
          weaponType: weapon,
          followPlayer: true,
          kind: 'UP_ARC',
        });
      }
    } else if (weapon === 'SPEAR') {
      this.slashes.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        comboStep: step,
        life: p.attackDuration,
        maxLife: p.attackDuration,
        heavy: step === 2,
        weaponType: 'SPEAR',
        angle: 0,
        scale: step === 2 ? 1.22 : 1.0,
        followPlayer: true,
        kind: 'THRUST',
      });
    }
    this.sound.playSlash(step);
    p.comboStep = ((step + 1) % 3) as 0 | 1 | 2;
  }

  private releaseChargeAttack(): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    const held = p.chargeTime;
    p.chargeTime = 0;
    p.chargeMilestonesReached = 0;

    // Charge hold thresholds: Sword = 1.0s, Spear F1 = 1.0s, Spear F2 = 1.0s/2.0s/3.0s -> 1/2/3 spins
    const spearForm = this.saveData.loadouts.SPEAR.formChoices.CHARGE ?? 'charge_f1';
    const minHold = 1.0;

    if (weapon === 'CROSSBOW' || held < minHold) {
      p.state = p.grounded ? 'IDLE_RUN' : 'JUMP_FALL';
      this.onAttackPress();
      return;
    }

    if (weapon === 'SPEAR' && spearForm === 'charge_f2' && !p.grounded) {
      // Charge F2 can only be used on the ground
      p.state = 'JUMP_FALL';
      return;
    }

    const stats = computeLoadoutStats(this.saveData, weapon);
    if (weapon === 'SWORD') {
      const clampedHeld = Math.min(2.0, held);
      const powerScale = 1 + (clampedHeld - 1.0) * 1.0; // linear 1.0s -> 2.0s
      p.state = 'ATTACK';
      p.attackDuration = 0.28;
      p.stateTimer = 0.28;
      this.slashes.push({
        x: p.x + p.facing * 26,
        y: p.y - 38,
        facing: p.facing,
        comboStep: 2,
        life: 0.26,
        maxLife: 0.26,
        heavy: true,
        weaponType: 'SWORD',
      });
      this.sound.playVoidWave();
      this.projectiles.push({
        id: this.uid('swave'),
        owner: 'PLAYER',
        kind: 'VOID_WAVE',
        x: p.x + p.facing * 32,
        y: p.y - 36,
        vx: p.facing * 640,
        vy: 0,
        radius: 36,
        damage: Math.round(stats.baseAtk * 1.9 * powerScale * (1 + stats.bonusAtkPct)),
        breakPower: Math.round(28 * powerScale),
        life: 1.25,
        maxLife: 1.25,
        color: '#25b2ff',
        pierce: true,
        hitIds: new Set<string>(),
      });
    } else {
      // SPEAR charge F1 / F2
      p.state = 'ATTACK';
      p.attackSlot = 'CHARGE';
      p.attackFormId = spearForm;
      p.attackAimDown = false;
      p.attackAimUp = false;
      p.attackExactDash = false;
      p.attackDiveThrust = false;
      p.attackHitIds.clear();
      if (spearForm === 'charge_f2') {
        // 1s -> 1 spin, 2s -> 2 spins, 3s -> 3 spins (ground only; jump cancels)
        const spins = held >= 3.0 ? 3 : held >= 2.0 ? 2 : 1;
        const dur = spins * 0.22;
        p.attackDuration = dur;
        p.stateTimer = dur;
        p.attackActiveStart = 0.02;
        p.attackActiveEnd = dur - 0.02;
        p.attackIsSpin = true;
        p.attackSpinRadius = 118;
        p.attackSpinTicksTotal = spins;
        p.attackSpinTicksDone = 0;
        p.attackDmgMult = 1.25;
        p.attackBreakPower = 20;
        p.attackEnergyGain = 6;
        p.attackClearsProjectiles = false;
        this.sound.playSlash(2);
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 2,
          life: dur,
          maxLife: dur,
          heavy: true,
          weaponType: 'SPEAR',
          followPlayer: true,
          scale: 1.05,
          kind: 'SPIN',
          spinTurns: spins,
        });
        this.spawnRing(p.x, p.y - 36, '#e5a93c', 42);
      } else {
        // F1 piercing lunge (min 1.0s hold)
        p.attackDuration = 0.34;
        p.stateTimer = 0.34;
        p.attackIsSpin = false;
        p.attackSpinTicksTotal = 1;
        p.attackSpinTicksDone = 0;
        p.attackClearsProjectiles = false;
        p.vx = p.facing * 800;
        p.attackImpulseTimer = 0.28;
        p.attackRange = 152;
        p.attackDmgMult = 2.2;
        p.attackBreakPower = 42;
        p.attackActiveStart = 0.02;
        p.attackActiveEnd = 0.28;
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 2,
          life: 0.3,
          maxLife: 0.3,
          heavy: true,
          weaponType: 'SPEAR',
          angle: 0,
          scale: 1.38,
          followPlayer: true,
          kind: 'THRUST',
        });
        this.spawnBurst(p.x + p.facing * 24, p.y - 36, '#e5a93c', 10, 220, 3);
        this.sound.playSlash(2);
      }
    }
  }

  private fireCrossbowNormal(): void {
    const p = this.player;
    if (p.arrowAmmo <= 0) {
      this.spawnFloatingText(p.x, p.y - 82, t(getLang()).outOfArrows, '#94a3b8', 0.85);
      return;
    }
    const stats = computeLoadoutStats(this.saveData, 'CROSSBOW');
    const formId = this.saveData.loadouts.CROSSBOW.formChoices.NORMAL ?? 'normal_f1';
    const count = formId === 'normal_f1' ? p.arrowAmmo : 1;
    p.arrowAmmo = formId === 'normal_f1' ? 0 : p.arrowAmmo - 1;
    p.state = 'ATTACK';
    p.attackDuration = 0.16;
    p.stateTimer = 0.16;
    this.sound.playSlash(1);

    const shootUp = this.input.up && !this.input.down;
    const shootDown = this.input.down && !this.input.up;
    const aimAngle = shootUp ? -Math.PI / 2 : shootDown ? Math.PI / 2 : p.facing === 1 ? 0 : Math.PI;
    p.attackAimUp = shootUp;
    p.attackAimDown = shootDown;
    const angleStep = 0.14;
    for (let i = 0; i < count; i += 1) {
      const a = formId === 'normal_f1' ? aimAngle + (i - (count - 1) / 2) * angleStep : aimAngle;
      const spd = formId === 'normal_f2' ? (shootUp || shootDown ? 600 : 540) : 760;
      this.projectiles.push({
        id: this.uid('arrow'),
        owner: 'PLAYER',
        kind: 'ARROW',
        x: p.x + Math.cos(aimAngle) * 20 + Math.cos(a) * 10,
        y: p.y - 36 + Math.sin(aimAngle) * 18 + Math.sin(a) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 10,
        damage: Math.round(stats.baseAtk * (formId === 'normal_f2' ? 1.85 : 0.95) * (1 + stats.bonusAtkPct)),
        breakPower: formId === 'normal_f2' ? 18 : 6,
        life: 1.5,
        maxLife: 1.5,
        color: formId === 'normal_f2' ? '#e5a93c' : '#7ce868',
        pierce: true,
        hitIds: new Set<string>(),
      });
    }
  }

  private tryUseSkill(): void {
    const p = this.player;
    if (p.skillCharges <= 0 || p.state === 'HEAL' || p.state === 'HURT') return;
    const weapon = this.saveData.activeWeapon;
    const formId = this.saveData.loadouts[weapon].formChoices.SKILL ?? 'skill_f1';
    const stats = computeLoadoutStats(this.saveData, weapon);
    p.skillCharges -= 1;
    p.state = 'SKILL';
    p.attackSlot = 'SKILL';
    p.attackFormId = formId;
    p.attackAimDown = false;
    p.attackAimUp = false;
    p.attackSecondHitDone = false;
    p.attackIsSpin = false;
    p.attackSpinTicksTotal = 1;
    p.attackSpinTicksDone = 0;
    p.attackExactDash = false;
    p.attackDiveThrust = false;
    p.attackClearsProjectiles = false;
    this.slashes = this.slashes.filter((s) => !s.persistentDive);
    p.attackHitIds.clear();

    if (weapon === 'SWORD') {
      if (formId === 'skill_f2') {
        // Dedicated Parry stance: wider reach (96px ahead), 35 active frames (~0.583s), 2 stacks / 3s CD
        p.parryWindowTimer = 35 / 60;
        p.attackDuration = 0.66;
        p.stateTimer = 0.66;
        p.attackActiveStart = 99;
        p.attackActiveEnd = 99;
        p.attackClearsProjectiles = false;
        p.attackImpulseTimer = 0;
        p.vx = 0;
        this.sound.playBlock();
        this.spawnRing(p.x + p.facing * 36, p.y - 34, '#7dd3fc', 34);
        this.spawnBurst(p.x + p.facing * 40, p.y - 34, '#4da8ff', 10, 140, 3);
      } else {
        // Bug 2 fix: F1 Lướt Lùi Chém — dash smoothly backward without snapping back, slash & clear projectiles!
        p.attackDuration = 0.28;
        p.stateTimer = 0.28;
        p.attackActiveStart = 0.02;
        p.attackActiveEnd = 0.22;
        p.attackRange = 122;
        p.attackDmgMult = 1.65;
        p.attackBreakPower = 24;
        p.attackClearsProjectiles = true;
        p.vx = -p.facing * 820;
        p.attackImpulseTimer = 0.27;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.9 });
        this.slashes.push({
          x: p.x + p.facing * 28,
          y: p.y - 36,
          facing: p.facing,
          comboStep: 2,
          life: 0.28,
          maxLife: 0.28,
          heavy: true,
          weaponType: 'SWORD',
          scale: 1.15,
        });
        this.sound.playDash();
        this.sound.playSlash(2);
      }
    } else if (weapon === 'SPEAR') {
      if (formId === 'skill_f1') {
        // F1 Đâm Lướt: travel distance matches Dash identically (MOVEMENT.dashDistance over MOVEMENT.dashFrames)
        const dashDur = MOVEMENT.dashFrames / 60;
        const dashSpeed = (MOVEMENT.dashDistance * MOVEMENT.unitToPx) / dashDur;
        p.vx = p.facing * dashSpeed;
        p.vy = 0;
        p.attackExactDash = true;
        p.attackImpulseTimer = dashDur;
        p.attackDuration = dashDur + 0.04;
        p.stateTimer = p.attackDuration;
        p.attackActiveStart = 0.01;
        p.attackActiveEnd = dashDur + 0.02;
        p.attackRange = 136;
        p.attackDmgMult = 1.75;
        p.attackBreakPower = 30;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.9 });
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 1,
          life: p.attackDuration,
          maxLife: p.attackDuration,
          heavy: true,
          weaponType: 'SPEAR',
          angle: 0,
          scale: 1.32,
          followPlayer: true,
          kind: 'THRUST',
        });
        this.sound.playDash();
      } else {
        // F2 Nhảy Xoay: jump upward and perform 1 spin-slash clearing projectiles (max 2 stacks)
        p.vy = -510;
        p.grounded = false;
        p.attackDuration = 0.3;
        p.stateTimer = 0.3;
        p.attackActiveStart = 0.02;
        p.attackActiveEnd = 0.28;
        p.attackIsSpin = true;
        p.attackSpinRadius = 118;
        p.attackSpinTicksTotal = 1;
        p.attackSpinTicksDone = 0;
        p.attackDmgMult = 1.45;
        p.attackBreakPower = 22;
        p.attackClearsProjectiles = true;
        this.slashes.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          comboStep: 2,
          life: 0.3,
          maxLife: 0.3,
          heavy: true,
          weaponType: 'SPEAR',
          followPlayer: true,
          scale: 1.05,
          kind: 'SPIN',
          spinTurns: 1,
        });
        this.spawnRing(p.x, p.y - 36, '#e5a93c', 42);
        this.sound.playJump(true);
        this.sound.playSlash(2);
      }
    } else {
      // CROSSBOW
      if (formId === 'skill_f1') {
        // KICKUP bounce + reset air dash & double jump (no damage)
        p.vy = -560;
        p.grounded = false;
        p.jumpsLeft = 2;
        p.airDashLeft = 1;
        p.attackDuration = 0.22;
        p.stateTimer = 0.22;
        p.attackActiveStart = 99;
        p.attackActiveEnd = 99;
        p.attackRange = 0;
        p.attackDmgMult = 0;
        p.attackBreakPower = 0;
        p.attackPogoType = 'KICKUP';
        this.spawnBurst(p.x + p.facing * 18, p.y - 18, '#7ce868', 8, 160, 3);
        this.spawnRing(p.x, p.y - 10, '#7ce868', 24);
        this.sound.playJump(true);
      } else {
        // Lùi Bắn Nhanh: hop back, fire 3-bolt spread & restore ceil(arrowMaxAmmo / 2) bolts
        const restored = Math.ceil(p.arrowMaxAmmo / 2);
        p.arrowAmmo = Math.min(p.arrowMaxAmmo, p.arrowAmmo + restored);
        p.vx = -p.facing * 460;
        p.attackImpulseTimer = 0.2;
        p.vy = -240;
        p.attackDuration = 0.22;
        p.stateTimer = 0.22;
        this.sound.playDash();
        for (const dy of [-90, 0, 90]) {
          this.projectiles.push({
            id: this.uid('sarrow'),
            owner: 'PLAYER',
            kind: 'ARROW',
            x: p.x + p.facing * 20,
            y: p.y - 36,
            vx: p.facing * 720,
            vy: dy,
            radius: 10,
            damage: Math.round(stats.baseAtk * 1.15 * (1 + stats.bonusAtkPct)),
            breakPower: 10,
            life: 1.2,
            maxLife: 1.2,
            color: '#7ce868',
            hitIds: new Set<string>(),
          });
        }
      }
    }
  }

  private tryUseUltimate(): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    const ultCost = weapon === 'SPEAR' ? 60 : 100;
    if (p.energy < ultCost || p.state === 'HURT') return;
    p.energy = Math.max(0, p.energy - ultCost);
    const stats = computeLoadoutStats(this.saveData, weapon);
    p.state = 'ULTIMATE';
    p.attackSlot = 'ULTIMATE';
    p.attackIsSpin = false;
    p.attackSpinTicksTotal = 1;
    p.attackSpinTicksDone = 0;
    p.attackExactDash = false;
    p.attackDiveThrust = false;
    p.attackAimDown = false;
    p.attackAimUp = false;
    p.attackClearsProjectiles = false;
    this.slashes = this.slashes.filter((s) => !s.persistentDive);
    p.attackHitIds.clear();
    this.sound.playVoidWave();
    this.shake(0.28, 9);

    if (weapon === 'SWORD') {
      const ultForm = this.saveData.loadouts.SWORD.formChoices.ULTIMATE ?? 'ult_f1';
      p.attackFormId = ultForm;
      p.attackAimDown = false;
      p.attackAimUp = false;
      p.attackSecondHitDone = false;
      if (ultForm === 'ult_f2') {
        // Bug 4 fix: F2 Thiên Trảm — pure high-speed forward dash with 2 distinct cross-slash hits (NO projectile!)
        p.attackDuration = 0.4;
        p.stateTimer = 0.4;
        p.invulnTimer = Math.max(p.invulnTimer, 0.44);
        p.vx = p.facing * 1120;
        p.attackImpulseTimer = 0.36;
        p.attackActiveStart = 0.02;
        p.attackActiveEnd = 0.34;
        p.attackRange = 136;
        p.attackDmgMult = 2.2;
        p.attackBreakPower = 30;
        p.attackClearsProjectiles = true;
        p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, alpha: 1 });
        this.slashes.push({
          x: p.x + p.facing * 32,
          y: p.y - 38,
          facing: p.facing,
          comboStep: 0,
          life: 0.26,
          maxLife: 0.26,
          heavy: true,
          weaponType: 'SWORD',
          angle: -0.5,
          scale: 1.25,
        });
        this.spawnRing(p.x, p.y - 36, '#25b2ff', 44);
        this.sound.playDash();
        this.sound.playSlash(2);
      } else {
        // F1 Phán Quyết Hư Không: huge standing blue piercing void wave
        p.attackDuration = 0.36;
        p.stateTimer = 0.36;
        p.invulnTimer = Math.max(p.invulnTimer, 0.36);
        p.attackImpulseTimer = 0;
        p.vx = 0;
        this.spawnRing(p.x, p.y - 36, '#25b2ff', 44);
        this.projectiles.push({
          id: this.uid('ult'),
          owner: 'PLAYER',
          kind: 'VOID_WAVE',
          x: p.x + p.facing * 36,
          y: p.y - 40,
          vx: p.facing * 780,
          vy: 0,
          radius: 48,
          damage: Math.round(stats.baseAtk * 3.8 * (1 + stats.bonusAtkPct)),
          breakPower: 52,
          life: 1.6,
          maxLife: 1.6,
          color: '#25b2ff',
          pierce: true,
          hitIds: new Set<string>(),
        });
      }
    } else if (weapon === 'SPEAR') {
      // Xoay Vòng Phá Đạn: 2 continuous spins + full i-frames + slice projectiles (60 Energy)
      p.attackDuration = 0.44;
      p.stateTimer = 0.44;
      p.invulnTimer = Math.max(p.invulnTimer, 0.48);
      p.attackImpulseTimer = 0;
      p.attackActiveStart = 0.01;
      p.attackActiveEnd = 0.43;
      p.attackIsSpin = true;
      p.attackSpinRadius = 136;
      p.attackSpinTicksTotal = 2;
      p.attackSpinTicksDone = 0;
      p.attackDmgMult = 1.8;
      p.attackBreakPower = 28;
      p.attackEnergyGain = 0;
      p.attackClearsProjectiles = true;
      this.slashes.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        comboStep: 2,
        life: 0.44,
        maxLife: 0.44,
        heavy: true,
        weaponType: 'SPEAR',
        followPlayer: true,
        scale: 1.22,
        kind: 'SPIN',
        spinTurns: 2,
      });
      this.spawnRing(p.x, p.y - 36, '#e5a93c', 52);
      this.sound.playSlash(2);
    } else {
      // CROSSBOW: Đại Tiễn Phá Không — fire 1 giant piercing arrow along aim direction that destroys enemy projectiles
      const shootUp = this.input.up && !this.input.down;
      const shootDown = this.input.down && !this.input.up;
      const aimAngle = shootUp ? -Math.PI / 2 : shootDown ? Math.PI / 2 : p.facing === 1 ? 0 : Math.PI;
      p.attackAimUp = shootUp;
      p.attackAimDown = shootDown;
      p.attackDuration = 0.28;
      p.stateTimer = 0.28;
      p.invulnTimer = Math.max(p.invulnTimer, 0.25);
      p.vx = -Math.cos(aimAngle) * 260;
      p.vy = shootDown ? -280 : shootUp ? 0 : -180;
      p.arrowAmmo = p.arrowMaxAmmo;
      p.arrowRechargeTimer = 0;
      this.spawnRing(p.x + Math.cos(aimAngle) * 20, p.y - 36 + Math.sin(aimAngle) * 18, '#7ce868', 46);
      this.projectiles.push({
        id: this.uid('xult'),
        owner: 'PLAYER',
        kind: 'GIANT_ARROW',
        x: p.x + Math.cos(aimAngle) * 28,
        y: p.y - 36 + Math.sin(aimAngle) * 24,
        vx: Math.cos(aimAngle) * 820,
        vy: Math.sin(aimAngle) * 820,
        radius: 34,
        damage: Math.round(stats.baseAtk * 4.0 * (1 + stats.bonusAtkPct)),
        breakPower: 50,
        life: 1.8,
        maxLife: 1.8,
        color: '#7ce868',
        pierce: true,
        hitIds: new Set<string>(),
      });
    }
  }

  private tryDash(): void {
    const p = this.player;
    const cls = CLASS_DATA[this.saveData.activeWeapon];
    if (!cls.hasDash || p.dashCooldown > 0 || p.dashTimer > 0) return;
    if (!p.grounded && p.airDashLeft <= 0) return;
    if (!p.grounded) p.airDashLeft -= 1;
    p.dashTimer = MOVEMENT.dashFrames / 60;
    p.dashCooldown = MOVEMENT.dashCooldown;
    p.perfectDodgeTriggered = false;
    this.sound.playDash();
    this.spawnBurst(p.x, p.y - 30, cls.accent, 6, 120, 3);
  }

  private tryHeal(): void {
    const p = this.player;
    const cls = CLASS_DATA[this.saveData.activeWeapon];
    if (p.state === 'HEAL' || p.state === 'HURT' || p.state === 'DEAD') return;
    if (p.hp >= p.maxHp) {
      this.spawnFloatingText(p.x, p.y - 82, t(getLang()).hpFullFloat, '#94a3b8', 0.85);
      return;
    }
    if (p.energy < cls.healData.energyCost) {
      this.spawnFloatingText(p.x, p.y - 82, t(getLang()).needEnergyFloat(cls.healData.energyCost), '#f2cc60', 0.9);
      return;
    }
    if (!p.grounded && !cls.healData.usableInAir) {
      this.spawnFloatingText(p.x, p.y - 82, t(getLang()).needGroundFloat, '#94a3b8', 0.85);
      return;
    }
    p.state = 'HEAL';
    p.healChannelTimer = cls.healData.channelSeconds;
    p.attackImpulseTimer = 0;
    p.dashTimer = 0;
    if (cls.healData.healType === 'FOCUS') {
      p.vx = 0;
    }
    this.spawnRing(p.x, p.y - 34, '#4ade80', 18);
    this.emitHud();
  }

  private clearBlockableProjectiles(radius = 120): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const pr = this.projectiles[i];
      if (pr.owner === 'BOSS' && !pr.isUnblockable && pr.kind !== 'SHOCKWAVE' && pr.kind !== 'ROCK_FALL') {
        if (Math.hypot(pr.x - this.player.x, pr.y - (this.player.y - 36)) <= radius) {
          this.spawnBurst(pr.x, pr.y, '#5ce1e6', 5, 100, 2.5);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private checkMeleeHits(): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    const stats = computeLoadoutStats(this.saveData, weapon);
    const isStraightPogo = p.attackAimDown && p.attackPogoType === 'STRAIGHT';
    const isDiveThrust = p.attackDiveThrust;
    const isSpin = p.attackIsSpin;
    const isUpSlash = p.attackAimUp;
    const upReach = weapon === 'SPEAR' ? 156 : 134;
    const spinR = p.attackSpinRadius;
    const hx1 = isSpin
      ? p.x - spinR
      : isUpSlash
      ? p.x - 46
      : isStraightPogo
      ? p.x - 44
      : isDiveThrust
      ? p.facing === 1 ? p.x + 2 : p.x - 86
      : p.facing === 1 ? p.x - 10 : p.x - p.attackRange;
    const hx2 = isSpin
      ? p.x + spinR
      : isUpSlash
      ? p.x + 46
      : isStraightPogo
      ? p.x + 44
      : isDiveThrust
      ? p.facing === 1 ? p.x + 86 : p.x - 2
      : p.facing === 1 ? p.x + p.attackRange : p.x + 10;
    const hy1 = isSpin
      ? p.y - 36 - 68
      : isUpSlash
      ? p.y - upReach
      : isDiveThrust
      ? p.y - 26
      : p.attackAimDown
      ? p.y - 10
      : p.y - 84;
    const hy2 = isSpin
      ? p.y - 36 + 58
      : isUpSlash
      ? p.y - 34
      : isDiveThrust
      ? p.y + 62
      : p.attackAimDown
      ? p.y + 68
      : p.y + 10;

    // Training dummy
    if (this.dummy && !p.attackHitIds.has('dummy')) {
      const d = this.dummy;
      if (hx2 >= d.x - d.w / 2 && hx1 <= d.x + d.w / 2 && hy2 >= d.y - d.h && hy1 <= d.y) {
        p.attackHitIds.add('dummy');
        const dmg = Math.round(stats.baseAtk * p.attackDmgMult * (1 + stats.bonusAtkPct));
        d.shakeTimer = 0.25;
        d.lastHitDmg = dmg;
        d.comboHits += 1;
        d.comboDecayTimer = 2.6;
        p.energy = Math.min(p.maxEnergy, p.energy + p.attackEnergyGain);
        this.sound.playHit(p.attackDmgMult > 1.2);
        this.spawnBurst(d.x, d.y - 54, '#e5a93c', 7, 160, 3);
        if (this.debugEnabled) {
          this.spawnFloatingText(d.x, d.y - 106, `${dmg}`, '#fde68a', 1.0);
        }
        this.tryApplyPogo();
      }
    }

    // Minions (Boss 2)
    for (let i = this.minions.length - 1; i >= 0; i -= 1) {
      const m = this.minions[i];
      if (p.attackHitIds.has(m.id)) continue;
      if (hx2 >= m.x - m.radius && hx1 <= m.x + m.radius && hy2 >= m.y - m.radius && hy1 <= m.y + m.radius) {
        p.attackHitIds.add(m.id);
        const dmg = Math.round(stats.baseAtk * p.attackDmgMult * (1 + stats.bonusAtkPct));
        m.hp -= dmg;
        m.hitFlash = 0.1;
        p.energy = Math.min(p.maxEnergy, p.energy + 6);
        this.sound.playHit(false);
        this.spawnBurst(m.x, m.y, '#d94848', 6, 150, 2.5);
        this.tryApplyPogo();
        if (m.hp <= 0) {
          this.minions.splice(i, 1);
        }
      }
    }

    // Boss
    if (this.boss && this.boss.state !== 'DEAD' && !this.boss.invuln && !p.attackHitIds.has('boss')) {
      const b = this.boss;
      if (hx2 >= b.x - b.w / 2 && hx1 <= b.x + b.w / 2 && hy2 >= b.y - b.h && hy1 <= b.y) {
        p.attackHitIds.add('boss');
        const dmg = Math.round(stats.baseAtk * p.attackDmgMult * (1 + stats.bonusAtkPct));
        this.damageBoss(dmg, p.attackBreakPower, false);
        p.energy = Math.min(p.maxEnergy, p.energy + p.attackEnergyGain);
        this.tryApplyPogo();
      }
    }
  }

  private tryApplyPogo(): void {
    const p = this.player;
    if (!p.grounded && p.attackAimDown && p.pogoBounceCooldown <= 0 && p.attackPogoType !== 'NONE') {
      p.pogoBounceCooldown = 0.22;
      p.vy = -590;
      if (p.attackPogoType === 'DIAGONAL') {
        p.vx = -p.facing * 200;
      }
      if (p.attackDiveThrust) {
        // Spawn a crisp impact thrust flash & ring at the spear tip so fast pogo hits always read clearly
        const impactX = p.x;
        const impactY = p.y;
        this.slashes = this.slashes.filter((s) => !s.persistentDive);
        this.slashes.push({
          x: impactX,
          y: impactY,
          facing: p.facing,
          comboStep: 0,
          life: 0.16,
          maxLife: 0.16,
          heavy: true,
          weaponType: 'SPEAR',
          angle: Math.PI / 4,
          scale: 1.12,
          followPlayer: false,
          kind: 'THRUST',
        });
        this.spawnBurst(impactX + p.facing * 44, impactY + 18, '#fff5cc', 7, 170, 2.8);
        // End diagonal dive cleanly on hit so player can immediately chain another 45° pogo
        p.attackDiveThrust = false;
        p.attackAimDown = false;
        p.attackAimUp = false;
        p.attackExactDash = false;
        p.attackImpulseTimer = 0;
        p.stateTimer = 0;
        p.state = 'JUMP_FALL';
      }
      p.airDashLeft = 1;
      p.jumpsLeft = 1;
      this.sound.playJump(true);
      this.spawnRing(p.x, p.y, '#e5a93c', 16);
    }
  }

  private damagePlayer(tier: DamageTier, knockDir: number, isBlueParryable: boolean, isUnblockable: boolean): void {
    const p = this.player;
    const weapon = this.saveData.activeWeapon;
    const cls = CLASS_DATA[weapon];

    // Parry window check (Class 1 Skill F2)
    if (p.parryWindowTimer > 0 && !isUnblockable && (isBlueParryable || tier !== 'CRITICAL')) {
      this.triggerParryCounter();
      return;
    }

    if (this.debugGodMode || p.invulnTimer > 0) return;

    const stats = computeLoadoutStats(this.saveData, weapon);
    const dmg = Math.max(1, Math.round(tierPct(tier) * p.maxHp * (1 - stats.defReduction)));

    // Inside TrainingZone, HP never drops below 1!
    if (this.mode === 'HUB' && this.inTrainingZone) {
      p.hp = Math.max(1, p.hp - dmg);
    } else {
      p.hp = Math.max(0, p.hp - dmg);
    }
    p.invulnTimer = MOVEMENT.hurtInvincibilityFrames / 60;
    p.hurtTimer = 0.25;
    p.vx = knockDir * MOVEMENT.hurtKnockback * 110;
    p.vy = -190;
    p.attackDiveThrust = false;
    p.attackAimDown = false;
    p.attackAimUp = false;
    p.attackIsSpin = false;
    p.attackExactDash = false;
    p.attackClearsProjectiles = false;
    p.attackImpulseTimer = 0;
    this.slashes = this.slashes.filter((s) => !s.persistentDive && !(s.followPlayer && (s.kind === 'THRUST' || s.kind === 'SPIN') && s.weaponType === 'SPEAR'));
    p.state = 'HURT';
    this.hitFlashOverlay = 0.8;
    this.sound.playHurt();
    this.shake(0.2, 7);
    if (this.debugEnabled) {
      this.spawnFloatingText(p.x, p.y - 80, `-${dmg}`, '#f25f5c', 1.1);
    }

    if (p.hp <= 0 && this.mode === 'ARENA') {
      p.state = 'DEAD';
      this.onQuestFailed(t(getLang()).failNoHp);
    } else if (!cls.hasDash) {
      // ensure spear stays snappy after hit-stun
    }
  }

  private checkActiveParryIntercept(): void {
    const p = this.player;
    const px1 = p.facing === 1 ? p.x + 2 : p.x - 98;
    const px2 = p.facing === 1 ? p.x + 98 : p.x - 2;
    const py1 = p.y - 84;
    const py2 = p.y + 8;

    // 1. Intercept blockable enemy projectiles inside the wide 96x92 parry shield
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const pr = this.projectiles[i];
      if (pr.owner === 'BOSS' && !pr.isUnblockable && pr.kind !== 'SHOCKWAVE' && pr.kind !== 'ROCK_FALL') {
        if (pr.x + pr.radius >= px1 && pr.x - pr.radius <= px2 && pr.y + pr.radius >= py1 && pr.y - pr.radius <= py2) {
          this.spawnBurst(pr.x, pr.y, '#a6f0ff', 10, 200, 3.5);
          this.projectiles.splice(i, 1);
          this.triggerParryCounter();
          return;
        }
      }
    }

    // 2. Intercept Training Dummy active swing inside wide parry reach
    if (this.dummy && this.dummy.state === 'ACTIVE' && !this.dummy.didHitPlayer) {
      const d = this.dummy;
      const swingX1 = d.x - 10;
      const swingX2 = d.x + 92;
      if (swingX2 >= px1 && swingX1 <= px2 && d.y >= py1 && d.y - d.h <= py2) {
        d.didHitPlayer = true;
        this.triggerParryCounter();
      }
    }
  }

  private triggerParryCounter(): void {
    const p = this.player;
    const stats = computeLoadoutStats(this.saveData, 'SWORD');
    p.parryWindowTimer = 0;
    p.energy = Math.min(p.maxEnergy, p.energy + 25);
    p.invulnTimer = 0.5;
    this.sound.playParry();
    this.sound.playSlash(2);
    this.hitstopTimer = 0.11;
    this.shake(0.24, 9);

    // Parry impact burst at shield + wide counter-slash VFX hitting forward
    const shieldX = p.x + p.facing * 38;
    this.spawnRing(shieldX, p.y - 34, '#ffffff', 34);
    this.spawnRing(shieldX, p.y - 34, '#4da8ff', 58);
    this.spawnBurst(shieldX, p.y - 34, '#7dd3fc', 20, 300, 4.5);
    this.slashes.push({
      x: p.x + p.facing * 48,
      y: p.y - 38,
      facing: p.facing,
      comboStep: 2,
      life: 0.3,
      maxLife: 0.3,
      heavy: true,
      weaponType: 'SWORD',
      scale: 1.48,
    });
    this.spawnFloatingText(p.x, p.y - 96, 'PARRY!', '#7dd3fc', 1.4);

    // Counter-hit zone reaches generously forward (170px) to strike the attacker back
    const cx1 = p.facing === 1 ? p.x - 16 : p.x - 170;
    const cx2 = p.facing === 1 ? p.x + 170 : p.x + 16;
    const cy1 = p.y - 104;
    const cy2 = p.y + 16;

    // Counter-hit Training Dummy: stun into RECOVERY + flash + shake + burst + combo
    if (this.dummy) {
      const d = this.dummy;
      if (cx2 >= d.x - d.w / 2 && cx1 <= d.x + d.w / 2 && cy2 >= d.y - d.h && cy1 <= d.y) {
        const dmg = Math.round(stats.baseAtk * 1.8 * (1 + stats.bonusAtkPct));
        d.shakeTimer = 0.38;
        d.hitFlash = 0.28;
        d.lastHitDmg = dmg;
        d.comboHits += 1;
        d.comboDecayTimer = 2.8;
        if (d.state === 'ACTIVE' || d.state === 'TELEGRAPH') {
          d.state = 'RECOVERY';
          d.stateTimer = 1.25;
        }
        this.sound.playHit(true);
        this.spawnRing(d.x, d.y - 52, '#e5a93c', 42);
        this.spawnBurst(d.x, d.y - 52, '#ffffff', 14, 280, 4);
        this.spawnBurst(d.x, d.y - 52, '#5ce1e6', 14, 240, 3.5);
        this.spawnFloatingText(d.x, d.y - 110, this.debugEnabled ? `-${dmg}` : t(getLang()).counterWord, '#e5a93c', 1.25);
      }
    }

    // Counter-hit nearby Minions (Boss 2)
    for (let i = this.minions.length - 1; i >= 0; i -= 1) {
      const m = this.minions[i];
      if (cx2 >= m.x - m.radius && cx1 <= m.x + m.radius && cy2 >= m.y - m.radius && cy1 <= m.y + m.radius) {
        const dmg = Math.round(stats.baseAtk * 1.8 * (1 + stats.bonusAtkPct));
        m.hp -= dmg;
        m.hitFlash = 0.22;
        this.spawnRing(m.x, m.y, '#7dd3fc', 26);
        this.spawnBurst(m.x, m.y, '#e5a93c', 10, 220, 3.5);
        if (m.hp <= 0) this.minions.splice(i, 1);
      }
    }

    // Counter-hit Boss: strong counter damage + 38 Break Power + enemy hit VFX
    if (this.boss && this.boss.state !== 'DEAD') {
      const b = this.boss;
      const inCounter = cx2 >= b.x - b.w / 2 && cx1 <= b.x + b.w / 2 && cy2 >= b.y - b.h && cy1 <= b.y;
      if (inCounter || Math.abs(b.x - p.x) <= 210) {
        const dmg = Math.round(stats.baseAtk * 2.0 * (1 + stats.bonusAtkPct));
        this.damageBoss(dmg, 38, false);
        this.spawnRing(b.x, b.y - b.h * 0.5, '#7dd3fc', 54);
        this.spawnRing(b.x, b.y - b.h * 0.5, '#e5a93c', 36);
        this.spawnBurst(b.x, b.y - b.h * 0.5, '#ffffff', 16, 300, 4);
      } else {
        this.addBossBreak(28);
      }
    }
  }

  // ---------- Training Dummy (Hub) ----------

  private updateDummy(dt: number): void {
    const d = this.dummy;
    if (!d) return;
    d.shakeTimer = Math.max(0, d.shakeTimer - dt);
    d.hitFlash = Math.max(0, d.hitFlash - dt);
    if (d.comboDecayTimer > 0) {
      d.comboDecayTimer -= dt;
      if (d.comboDecayTimer <= 0) d.comboHits = 0;
    }
    if (!d.attackEnabled) {
      d.state = 'IDLE';
      return;
    }
    // Attack timings borrowed from Golem draft: telegraph 0.7s, active 0.3s, recovery 1.2s
    d.stateTimer -= dt;
    if (d.state === 'IDLE' && d.stateTimer <= 0) {
      d.state = 'TELEGRAPH';
      d.stateTimer = 0.7;
      d.didHitPlayer = false;
      this.sound.playBossTelegraph();
    } else if (d.state === 'TELEGRAPH' && d.stateTimer <= 0) {
      d.state = 'ACTIVE';
      d.stateTimer = 0.3;
      this.sound.playBossAttack();
    } else if (d.state === 'ACTIVE') {
      // Mirrored dummy faces RIGHT toward playerspawn
      if (!d.didHitPlayer && Math.abs(this.player.x - (d.x + 36)) < 68 && Math.abs(this.player.y - d.y) < 76) {
        d.didHitPlayer = true;
        this.damagePlayer('MEDIUM', 1, true, false);
      }
      if (d.stateTimer <= 0) {
        d.state = 'RECOVERY';
        d.stateTimer = 1.2;
      }
    } else if (d.state === 'RECOVERY' && d.stateTimer <= 0) {
      d.state = 'IDLE';
      d.stateTimer = 0.4;
    }
  }

  // ---------- Boss & Minion Logic ----------

  private damageBoss(rawDmg: number, breakPower: number, isSpearTip: boolean): void {
    const b = this.boss;
    if (!b || b.state === 'DEAD') return;
    const def = BOSS_DATA[b.id];
    const staggerMult = b.breakState === 'STAGGERED' ? 1.35 : 1.0;
    const finalDmg = Math.max(1, Math.round(rawDmg * (1 - def.damageReduction) * staggerMult));
    b.hp = Math.max(0, b.hp - finalDmg);
    b.hitFlash = 0.09;
    this.sound.playHit(isSpearTip || finalDmg >= 50);
    this.hitstopTimer = isSpearTip ? 0.048 : 0.025;
    this.shake(0.09, isSpearTip ? 5 : 2.8);
    this.spawnBurst(b.x, b.y - b.h * 0.5, isSpearTip ? '#e5a93c' : def.accent, isSpearTip ? 11 : 6, 180, 3);
    if (this.debugEnabled) {
      this.spawnFloatingText(b.x + (Math.random() - 0.5) * 20, b.y - b.h - 14, `${finalDmg}`, isSpearTip ? '#e5a93c' : '#fff', isSpearTip ? 1.2 : 1.0);
    }

    this.addBossBreak(breakPower);

    if (b.hp <= 0) {
      this.onBossDefeated(b);
    }
  }

  private addBossBreak(rawBreak: number): void {
    const b = this.boss;
    if (!b || b.state === 'DEAD') return;
    const def = BOSS_DATA[b.id];
    if (!def.breakEnabled || b.breakState === 'IMMUNE') return;
    const stats = computeLoadoutStats(this.saveData, this.saveData.activeWeapon);
    const eff = b.breakState === 'STAGGERED' ? 0.2 : 1.0;
    b.breakValue += rawBreak * (1 + stats.breakBonusPct) * eff;

    if (b.breakValue >= b.breakMax) {
      b.breakValue = 0;
      if (b.breakState === 'NORMAL') {
        b.breakState = 'STAGGERED';
        b.state = 'STAGGERED';
        b.breakTimer = def.staggerSeconds;
        b.staggerExtensionsUsed = 0;
        b.beamActive = false;
        this.sound.playStagger();
        this.shake(0.28, 8);
        this.spawnRing(b.x, b.y - b.h * 0.5, '#fde68a', 46);
      } else if (b.breakState === 'STAGGERED' && b.staggerExtensionsUsed < 1) {
        b.staggerExtensionsUsed += 1;
        b.breakTimer += def.staggerExtension;
        this.sound.playStagger();
      }
    }
  }

  private recordMoveSeen(bossId: BossId, moveId: string): void {
    const seen = this.saveData.seenBossMoves[bossId] ?? [];
    if (!seen.includes(moveId)) {
      this.saveData = {
        ...this.saveData,
        seenBossMoves: { ...this.saveData.seenBossMoves, [bossId]: [...seen, moveId] },
      };
      this.saveData = upgradeBestiaryLevel(this.saveData, bossId, 'SEEN_MOVES');
      persistSaveData(this.saveData);
    }
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;
    const def = BOSS_DATA[b.id];
    b.animTime += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt);

    if (b.state === 'DEAD') {
      b.deathTimer += dt;
      return;
    }

    // Break bar timers
    if (b.breakState === 'STAGGERED') {
      b.breakTimer -= dt;
      if (b.breakTimer <= 0) {
        b.breakState = 'IMMUNE';
        b.breakTimer = def.immunitySeconds;
        b.state = 'CHASE';
        b.attackCooldown = 0.5;
      }
      return;
    } else if (b.breakState === 'IMMUNE') {
      b.breakTimer -= dt;
      if (b.breakTimer <= 0) b.breakState = 'NORMAL';
    }

    if (Math.abs(this.player.vx) < 12) b.playerIdleTimer += dt;
    else b.playerIdleTimer = 0;

    const dx = this.player.x - b.x;
    const dist = Math.abs(dx);
    if (b.state !== 'ACTIVE' && b.state !== 'TELEGRAPH') b.facing = dx >= 0 ? 1 : -1;
    b.stateTimer -= dt;
    b.attackCooldown = Math.max(0, b.attackCooldown - dt);

    if (b.state === 'INTRO') {
      if (b.stateTimer <= 0) b.state = 'CHASE';
      return;
    }

    if (b.id === 'boss_1') this.aiBoss1Golem(b, dx, dist);
    else if (b.id === 'boss_2') this.aiBoss2Necromancer(b, dx, dist);
    else if (b.id === 'boss_3') this.aiBoss3Drone(b, dt);
    else this.aiBoss4FlyEyes(b, dt);

    if (!def.isFlying) {
      b.vy += BASE_GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= GROUND_Y) {
        const landedSlam = !b.grounded && b.vy > 220 && b.currentMoveId === 'slam';
        b.y = GROUND_Y;
        b.vy = 0;
        b.grounded = true;
        if (landedSlam) {
          this.spawnShockwaves(b.x, GROUND_Y, def.accent, false);
          this.sound.playBossAttack();
          this.shake(0.24, 7);
        }
      }
      b.x = Math.max(76, Math.min(ARENA_WIDTH - 76, b.x));
    }
  }

  private pickBossMove(b: Boss): { id: string; telegraphType: 'YELLOW' | 'RED' | 'BLUE' } {
    const moves = BOSS_DATA[b.id].moves;
    const candidates = moves.filter((m) => {
      if (m.id === b.lastMoveId && b.repeatCount >= 2) return false;
      if (b.lastWasHeavy && m.telegraphType === 'RED') return false;
      return true;
    });
    const pool = candidates.length > 0 ? candidates : moves;
    const picked = pool[b.moveIndex % pool.length];
    b.moveIndex += 1;
    b.repeatCount = picked.id === b.lastMoveId ? b.repeatCount + 1 : 1;
    b.lastMoveId = picked.id;
    b.lastWasHeavy = picked.telegraphType === 'RED';
    this.recordMoveSeen(b.id, picked.id);
    return picked;
  }

  private aiBoss1Golem(b: Boss, dx: number, dist: number): void {
    if (b.state === 'CHASE') {
      b.vx = Math.sign(dx) * 145;
      if (b.attackCooldown <= 0) {
        const move = dist < 145 ? BOSS_DATA.boss_1.moves[0] : this.pickBossMove(b);
        b.currentMoveId = move.id;
        b.telegraphType = move.telegraphType;
        b.state = 'TELEGRAPH';
        b.vx = 0;
        b.didHitPlayer = false;
        b.stateTimer = 0.65;
        this.sound.playBossTelegraph();
        if (move.id === 'rocks') this.spawnFallingRocks(3);
      }
    } else if (b.state === 'TELEGRAPH' && b.stateTimer <= 0) {
      b.state = 'ACTIVE';
      this.sound.playBossAttack();
      if (b.currentMoveId === 'slam') {
        b.stateTimer = 0.34;
        b.vx = b.facing * 110;
      } else if (b.currentMoveId === 'rush') {
        b.stateTimer = 0.48;
        b.vx = b.facing * 500;
      } else {
        b.stateTimer = 0.65;
        this.spawnShockwaves(b.x, GROUND_Y, '#f5c451', false);
      }
    } else if (b.state === 'ACTIVE') {
      if (!b.didHitPlayer && b.currentMoveId !== 'rocks' && this.playerInBossHitbox(b, 92)) {
        b.didHitPlayer = true;
        this.damagePlayer(b.telegraphType === 'RED' ? 'HEAVY' : 'MEDIUM', b.facing, b.telegraphType === 'BLUE', b.telegraphType === 'RED');
      }
      if (b.stateTimer <= 0) {
        b.vx = 0;
        b.state = 'RECOVERY';
        b.stateTimer = 0.85;
        b.attackCooldown = 0.7;
      }
    } else if (b.state === 'RECOVERY' && b.stateTimer <= 0) {
      b.state = 'CHASE';
    }
  }

  private aiBoss2Necromancer(b: Boss, dx: number, dist: number): void {
    if (b.state === 'CHASE') {
      b.vx = dist > 260 ? Math.sign(dx) * 140 : 0;
      if (b.attackCooldown <= 0) {
        const move = this.pickBossMove(b);
        b.currentMoveId = move.id;
        b.telegraphType = move.telegraphType;
        b.state = 'TELEGRAPH';
        b.vx = 0;
        b.didHitPlayer = false;
        b.stateTimer = 0.58;
        this.sound.playBossTelegraph();
      }
    } else if (b.state === 'TELEGRAPH' && b.stateTimer <= 0) {
      b.state = 'ACTIVE';
      this.sound.playBossAttack();
      if (b.currentMoveId === 'summon') {
        const maxMinions = 3;
        const toSpawn = Math.max(0, maxMinions - this.minions.length);
        for (let i = 0; i < toSpawn; i += 1) {
          this.minions.push({
            id: this.uid('crow'),
            x: b.x + (i - 1) * 70,
            y: GROUND_Y - 120 - Math.random() * 60,
            vx: 0,
            vy: 0,
            hp: 45,
            maxHp: 45,
            radius: 16,
            hitFlash: 0,
            attackTimer: 1.5,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
        b.stateTimer = 0.55;
      } else if (b.currentMoveId === 'orbs') {
        for (let i = -1; i <= 1; i += 1) {
          const ang = Math.atan2(this.player.y - 34 - (b.y - 68), this.player.x - b.x) + i * 0.28;
          this.projectiles.push({
            id: this.uid('borb'),
            owner: 'BOSS',
            kind: 'BOSS_ORB',
            x: b.x + b.facing * 24,
            y: b.y - 68,
            vx: Math.cos(ang) * 245,
            vy: Math.sin(ang) * 245,
            radius: 12,
            damage: 14,
            damageTier: 'MEDIUM',
            life: 3.4,
            maxLife: 3.4,
            color: '#4da8ff',
            homing: true,
            hitIds: new Set<string>(),
          });
        }
        b.stateTimer = 0.55;
      } else {
        b.vx = b.facing * 520;
        b.stateTimer = 0.45;
      }
    } else if (b.state === 'ACTIVE') {
      if (b.currentMoveId === 'rush_slash' && !b.didHitPlayer && this.playerInBossHitbox(b, 76)) {
        b.didHitPlayer = true;
        this.damagePlayer('HEAVY', b.facing, false, true);
      }
      if (b.stateTimer <= 0) {
        b.vx = 0;
        b.state = 'RECOVERY';
        b.stateTimer = 0.8;
        b.attackCooldown = 0.72;
      }
    } else if (b.state === 'RECOVERY' && b.stateTimer <= 0) {
      b.state = 'CHASE';
    }
  }

  private aiBoss3Drone(b: Boss, dt: number): void {
    const targetX = this.player.x > ARENA_WIDTH * 0.5 ? 360 : ARENA_WIDTH - 360;
    const targetY = 365 + Math.sin(b.animTime * 2) * 38;
    if (b.state === 'CHASE') {
      b.x += (targetX - b.x) * Math.min(1, dt * 2.1);
      b.y += (targetY - b.y) * Math.min(1, dt * 2.5);
      if (b.attackCooldown <= 0) {
        const move = this.pickBossMove(b);
        b.currentMoveId = move.id;
        b.telegraphType = move.telegraphType;
        b.state = 'TELEGRAPH';
        b.didHitPlayer = false;
        b.stateTimer = 0.56;
        this.sound.playBossTelegraph();
      }
    } else if (b.state === 'TELEGRAPH' && b.stateTimer <= 0) {
      b.state = 'ACTIVE';
      this.sound.playBossAttack();
      if (b.currentMoveId === 'volley') {
        for (let i = -2; i <= 2; i += 1) {
          const ang = Math.atan2(this.player.y - 32 - b.y, this.player.x - b.x) + i * 0.22;
          this.projectiles.push({
            id: this.uid('pbolt'),
            owner: 'BOSS',
            kind: 'PLASMA_BOLT',
            x: b.x,
            y: b.y - 10,
            vx: Math.cos(ang) * 310,
            vy: Math.sin(ang) * 310,
            radius: 10,
            damage: 14,
            damageTier: 'LIGHT',
            life: 2.8,
            maxLife: 2.8,
            color: '#f5c451',
            hitIds: new Set<string>(),
          });
        }
        b.stateTimer = 0.5;
      } else if (b.currentMoveId === 'dive') {
        const ang = Math.atan2(this.player.y - 20 - b.y, this.player.x - b.x);
        b.vx = Math.cos(ang) * 560;
        b.vy = Math.sin(ang) * 440;
        b.stateTimer = 0.6;
      } else {
        b.vx = b.facing * 440;
        b.vy = 0;
        b.stateTimer = 0.65;
      }
    } else if (b.state === 'ACTIVE') {
      if (b.currentMoveId !== 'volley') {
        b.x = Math.max(90, Math.min(ARENA_WIDTH - 90, b.x + b.vx * dt));
        b.y = Math.max(160, Math.min(GROUND_Y - 12, b.y + b.vy * dt));
        if (!b.didHitPlayer && this.playerInBossHitbox(b, 56)) {
          b.didHitPlayer = true;
          this.damagePlayer(b.telegraphType === 'RED' ? 'HEAVY' : 'MEDIUM', b.facing, b.telegraphType === 'BLUE', b.telegraphType === 'RED');
        }
      }
      if (b.stateTimer <= 0) {
        b.vx = 0;
        b.vy = 0;
        b.state = 'RECOVERY';
        b.stateTimer = 0.72;
        b.attackCooldown = 0.7;
      }
    } else if (b.state === 'RECOVERY' && b.stateTimer <= 0) {
      b.state = 'CHASE';
    }
  }

  private aiBoss4FlyEyes(b: Boss, dt: number): void {
    const targetX = this.player.x > ARENA_WIDTH * 0.5 ? 360 : ARENA_WIDTH - 360;
    if (b.state === 'CHASE') {
      b.x += (targetX - b.x) * Math.min(1, dt * 1.9);
      b.y += (270 + Math.sin(b.animTime * 2) * 35 - b.y) * Math.min(1, dt * 2.2);
      b.beamActive = false;
      if (b.attackCooldown <= 0) {
        const move = this.pickBossMove(b);
        b.currentMoveId = move.id;
        b.telegraphType = move.telegraphType;
        if (move.id === 'teleport_dive') {
          b.state = 'TELEPORT_OUT';
          b.stateTimer = 0.35;
          b.invuln = true;
        } else {
          b.state = 'TELEGRAPH';
          b.stateTimer = move.id === 'optic_beam' ? 0.72 : 0.55;
          b.beamAngle = Math.atan2(this.player.y - 36 - (b.y - b.h * 0.48), this.player.x - b.x);
          this.sound.playBossTelegraph();
        }
      }
    } else if (b.state === 'TELEPORT_OUT' && b.stateTimer <= 0) {
      b.x = Math.max(120, Math.min(ARENA_WIDTH - 120, this.player.x + (Math.random() > 0.5 ? 240 : -240)));
      b.y = 220;
      b.state = 'TELEPORT_IN';
      b.stateTimer = 0.35;
      this.spawnRing(b.x, b.y - 40, '#e879f9', 30);
    } else if (b.state === 'TELEPORT_IN' && b.stateTimer <= 0) {
      b.invuln = false;
      b.state = 'ACTIVE';
      const ang = Math.atan2(this.player.y - 16 - b.y, this.player.x - b.x);
      b.vx = Math.cos(ang) * 580;
      b.vy = Math.sin(ang) * 460;
      b.didHitPlayer = false;
      b.stateTimer = 0.58;
      this.sound.playBossAttack();
    } else if (b.state === 'TELEGRAPH' && b.stateTimer <= 0) {
      b.state = 'ACTIVE';
      this.sound.playBossAttack();
      if (b.currentMoveId === 'optic_beam') {
        b.beamActive = true;
        b.stateTimer = 1.0;
      } else {
        for (let i = 0; i < 8; i += 1) {
          const a = (Math.PI * 2 * i) / 8 + b.animTime;
          this.projectiles.push({
            id: this.uid('vbolt'),
            owner: 'BOSS',
            kind: 'BOSS_ORB',
            x: b.x,
            y: b.y - b.h * 0.48,
            vx: Math.cos(a) * 280,
            vy: Math.sin(a) * 280,
            radius: 10,
            damage: 15,
            life: 3.0,
            maxLife: 3.0,
            color: '#4da8ff',
            hitIds: new Set<string>(),
          });
        }
        b.stateTimer = 0.55;
      }
    } else if (b.state === 'ACTIVE') {
      if (b.currentMoveId === 'optic_beam' && b.beamActive) {
        const targetAng = Math.atan2(this.player.y - 36 - (b.y - b.h * 0.48), this.player.x - b.x);
        const diff = Math.atan2(Math.sin(targetAng - b.beamAngle), Math.cos(targetAng - b.beamAngle));
        b.beamAngle += diff * dt * 0.72;
        const ox = b.x;
        const oy = b.y - b.h * 0.48;
        const px = this.player.x;
        const py = this.player.y - 32;
        const proj = (px - ox) * Math.cos(b.beamAngle) + (py - oy) * Math.sin(b.beamAngle);
        if (proj > 0 && proj < 1100) {
          const distToLine = Math.abs((px - ox) * -Math.sin(b.beamAngle) + (py - oy) * Math.cos(b.beamAngle));
          if (distToLine < 24) this.damagePlayer('HEAVY', Math.sign(px - ox) || 1, false, true);
        }
      } else if (b.currentMoveId === 'teleport_dive') {
        b.x = Math.max(90, Math.min(ARENA_WIDTH - 90, b.x + b.vx * dt));
        b.y = Math.max(140, Math.min(GROUND_Y - 12, b.y + b.vy * dt));
        if (!b.didHitPlayer && this.playerInBossHitbox(b, 50)) {
          b.didHitPlayer = true;
          this.damagePlayer('HEAVY', b.facing, false, true);
        }
      }
      if (b.stateTimer <= 0) {
        b.beamActive = false;
        b.vx = 0;
        b.vy = 0;
        b.state = 'RECOVERY';
        b.stateTimer = 0.75;
        b.attackCooldown = 0.65;
      }
    } else if (b.state === 'RECOVERY' && b.stateTimer <= 0) {
      b.state = 'CHASE';
    }
  }

  private playerInBossHitbox(b: Boss, reach: number): boolean {
    const px = this.player.x;
    const py = this.player.y - 32;
    return Math.abs(px - (b.x + b.facing * reach * 0.25)) < reach * 0.7 + 16 && Math.abs(py - (b.y - b.h * 0.5)) < b.h * 0.5 + 20;
  }

  private updateMinions(dt: number): void {
    for (const m of this.minions) {
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      const dx = this.player.x - m.x;
      const dy = (this.player.y - 46) - m.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      m.x += (dx / d) * 145 * dt;
      m.y += (dy / d) * 115 * dt + Math.sin(this.time * 6 + m.bobPhase) * 20 * dt;
      if (d < 28) {
        this.damagePlayer('LIGHT', Math.sign(dx) || 1, false, false);
      }
    }
  }

  private spawnFallingRocks(count: number): void {
    for (let i = 0; i < count; i += 1) {
      const rx = 180 + Math.random() * (ARENA_WIDTH - 360);
      this.projectiles.push({
        id: this.uid('rock'),
        owner: 'BOSS',
        kind: 'ROCK_FALL',
        x: rx,
        y: 60,
        vx: 0,
        vy: 540,
        radius: 22,
        damage: 16,
        damageTier: 'MEDIUM',
        life: 2.2,
        maxLife: 2.2,
        telegraph: 0.75,
        color: '#f5c451',
        hitIds: new Set<string>(),
      });
    }
  }

  private spawnShockwaves(originX: number, y: number, color: string, isUnblockable: boolean): void {
    for (const dir of [-1, 1]) {
      this.projectiles.push({
        id: this.uid('sw'),
        owner: 'BOSS',
        kind: 'SHOCKWAVE',
        x: originX + dir * 26,
        y,
        vx: dir * 390,
        vy: 0,
        radius: 20,
        w: 38,
        h: 42,
        damage: 18,
        damageTier: 'MEDIUM',
        life: 2.0,
        maxLife: 2.0,
        color,
        isUnblockable,
        hitIds: new Set<string>(),
      });
    }
  }

  private onBossDefeated(b: Boss): void {
    b.state = 'DEAD';
    b.deathTimer = 0;
    this.minions = [];
    this.projectiles = [];
    const def = BOSS_DATA[b.id];
    const drops: Record<string, number> = {};
    for (const d of def.drops) {
      if (Math.random() <= d.chance) {
        const qty = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
        drops[d.materialId] = qty;
      }
    }
    const nextMats = { ...this.saveData.materials };
    for (const [id, qty] of Object.entries(drops)) {
      nextMats[id] = (nextMats[id] ?? 0) + qty;
    }
    const nextIdx = BOSS_ORDER.indexOf(b.id) + 1;
    const unlocked = [...this.saveData.unlockedBosses];
    if (nextIdx < BOSS_ORDER.length && !unlocked.includes(BOSS_ORDER[nextIdx])) {
      unlocked.push(BOSS_ORDER[nextIdx]);
    }
    this.saveData = {
      ...this.saveData,
      gold: this.saveData.gold + def.completionGold,
      materials: nextMats,
      unlockedBosses: unlocked,
      defeatedCounts: {
        ...this.saveData.defeatedCounts,
        [b.id]: (this.saveData.defeatedCounts[b.id] ?? 0) + 1,
      },
    };
    this.saveData = upgradeBestiaryLevel(this.saveData, b.id, 'DEFEATED');
    persistSaveData(this.saveData);

    this.sound.playVictory();
    this.shake(0.4, 10);
    this.spawnRing(b.x, b.y - b.h * 0.5, def.accent, 64);

    this.result = {
      won: true,
      bossId: b.id,
      bossName: getBossText(b.id, getLang()).displayName,
      elapsedSeconds: this.questElapsed,
      goldEarned: def.completionGold,
      drops,
      entryFeeForRetry: def.entryFeeGold,
    };
    this.mode = 'RESULT';
    this.resetInput();
    this.emitHud();
  }

  private onQuestFailed(reason: string): void {
    const def = BOSS_DATA[this.lastQuestBossId];
    this.sound.playDefeat();
    this.result = {
      won: false,
      bossId: def.id,
      bossName: getBossText(def.id, getLang()).displayName,
      reason,
      elapsedSeconds: this.questElapsed,
      goldEarned: 0,
      drops: {},
      entryFeeForRetry: def.entryFeeGold,
    };
    this.mode = 'RESULT';
    this.resetInput();
    this.emitHud();
  }

  // ---------- Projectiles & FX ----------

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const pr = this.projectiles[i];
      if (!pr) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.kind === 'ROCK_FALL' && pr.telegraph && pr.telegraph > 0) {
        pr.telegraph -= dt;
        continue;
      }

      if (pr.homing && pr.owner === 'BOSS') {
        const ang = Math.atan2(this.player.y - 34 - pr.y, this.player.x - pr.x);
        const spd = Math.hypot(pr.vx, pr.vy);
        pr.vx += (Math.cos(ang) * spd - pr.vx) * dt * 1.9;
        pr.vy += (Math.sin(ang) * spd - pr.vy) * dt * 1.9;
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.kind === 'ROCK_FALL' && pr.y >= GROUND_Y - pr.radius) {
        this.spawnBurst(pr.x, GROUND_Y, '#f5c451', 8, 160, 3);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.owner === 'PLAYER') {
        if (this.dummy && !pr.hitIds.has('dummy')) {
          if (Math.abs(pr.x - this.dummy.x) < pr.radius + 24 && Math.abs(pr.y - (this.dummy.y - 54)) < pr.radius + 50) {
            pr.hitIds.add('dummy');
            this.dummy.shakeTimer = 0.25;
            this.sound.playHit(true);
            this.spawnBurst(pr.x, pr.y, '#e5a93c', 6, 140, 2.8);
            if (!pr.pierce) { this.projectiles.splice(i, 1); continue; }
          }
        }
        let destroyed = false;
        for (let mIdx = this.minions.length - 1; mIdx >= 0; mIdx -= 1) {
          const m = this.minions[mIdx];
          if (!pr.hitIds.has(m.id) && Math.hypot(pr.x - m.x, pr.y - m.y) < pr.radius + m.radius) {
            pr.hitIds.add(m.id);
            m.hp -= pr.damage;
            m.hitFlash = 0.1;
            if (m.hp <= 0) this.minions.splice(mIdx, 1);
            if (!pr.pierce) {
              this.projectiles.splice(i, 1);
              destroyed = true;
              break;
            }
          }
        }
        if (destroyed) continue;
        if (this.boss && this.boss.state !== 'DEAD' && !this.boss.invuln && !pr.hitIds.has('boss')) {
          const b = this.boss;
          if (Math.abs(pr.x - b.x) < pr.radius + b.w / 2 && pr.y > b.y - b.h - pr.radius && pr.y < b.y + pr.radius) {
            pr.hitIds.add('boss');
            this.damageBoss(pr.damage, pr.breakPower ?? 14, false);
            if (this.projectiles.length === 0) return;
            if (!pr.pierce) { this.projectiles.splice(i, 1); continue; }
          }
        }
      } else {
        const py = pr.kind === 'SHOCKWAVE' ? pr.y - 20 : pr.y;
        if (Math.abs(pr.x - this.player.x) < pr.radius + 14 && Math.abs(py - (this.player.y - 32)) < pr.radius + 26) {
          this.damagePlayer(pr.damageTier ?? 'MEDIUM', Math.sign(pr.vx) || 1, pr.color === '#4da8ff', Boolean(pr.isUnblockable));
          if (this.projectiles.length === 0) return;
          if (pr.kind !== 'SHOCKWAVE') this.projectiles.splice(i, 1);
        }
      }
    }

    // Giant Arrow (Crossbow Ultimate) destroys enemy projectiles on contact
    const giantArrows = this.projectiles.filter((p) => p.owner === 'PLAYER' && p.kind === 'GIANT_ARROW');
    if (giantArrows.length > 0) {
      for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
        const other = this.projectiles[i];
        if (other.owner !== 'BOSS' || other.kind === 'SHOCKWAVE' || other.kind === 'ROCK_FALL') continue;
        const hit = giantArrows.some(
          (ga) => Math.hypot(other.x - ga.x, other.y - ga.y) <= ga.radius + other.radius + 10
        );
        if (hit) {
          this.spawnBurst(other.x, other.y, '#7ce868', 6, 130, 2.8);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateSlashes(dt: number): void {
    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number, size: number): void {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, size, life: 0.35, maxLife: 0.35, color, gravity: 320 });
    }
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    this.particles.push({ x, y, vx: 0, vy: 0, size, life: 0.35, maxLife: 0.35, color, gravity: 0, kind: 'RING' });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({ x, y, vy: -58, text, color, life: 0.85, maxLife: 0.85, scale });
  }

  private shake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private render(): void {
    const shakeX = this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    const near = this.getNearbyStation();

    renderGame(this.ctx, this.viewWidth, this.viewHeight, this.assets, {
      isHub: this.mode === 'HUB' || this.mode === 'TITLE_MENU',
      worldWidth: this.worldWidth,
      realm: this.mode === 'ARENA' && this.boss ? BOSS_DATA[this.boss.id].realm : 'HUB',
      platforms: this.platforms,
      stations: HUB_STATIONS,
      nearbyStationId: near?.id ?? null,
      player: this.player,
      activeWeapon: this.saveData.activeWeapon,
      dummy: this.dummy,
      boss: this.boss,
      minions: this.minions,
      projectiles: this.projectiles,
      slashes: this.slashes,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      time: this.time,
      hitFlashOverlay: this.hitFlashOverlay,
      debugEnabled: this.debugEnabled,
    });
  }

  private setBlacksmithPreset(key: keyof typeof BLACKSMITH_LINES_I18N): void {
    this.blacksmithLineKey = key;
    this.blacksmithUpgradedItem = null;
    this.blacksmithLine = BLACKSMITH_LINES_I18N[key][getLang()];
  }

  public toggleLanguage(): void {
    const next = toggleLang();
    this.sound.playConfirm();
    if (this.blacksmithUpgradedItem) {
      this.blacksmithLine = getBlacksmithUpgradedLine(
        getEquipmentName(this.blacksmithUpgradedItem.id, next),
        this.blacksmithUpgradedItem.level,
        next
      );
    } else {
      this.blacksmithLine = BLACKSMITH_LINES_I18N[this.blacksmithLineKey][next];
    }
    this.notice = null;
    this.emitHud();
  }

  private emitHud(): void {
    const lang = getLang();
    const ui = t(lang);
    const near = this.getNearbyStation();
    const cls = CLASS_DATA[this.saveData.activeWeapon];
    const clsText = getClassText(this.saveData.activeWeapon, lang);
    const weapon = this.saveData.activeWeapon;
    const skillFormId = this.saveData.loadouts[weapon].formChoices.SKILL ?? 'skill_f1';
    const skillOpt = cls.forms.SKILL?.find((f) => f.id === skillFormId);
    const ultFormId = this.saveData.loadouts[weapon].formChoices.ULTIMATE ?? 'ult_f1';
    const ultOpt = cls.forms.ULTIMATE?.find((f) => f.id === ultFormId);
    const cleanLabel = (label: string) => label.replace(/^F\d+\s*·\s*/i, '');
    const skillCdRem =
      this.player.skillCharges >= this.player.skillMaxCharges
        ? 0
        : Math.max(0, this.player.skillRechargeDuration - this.player.skillRechargeTimer);

    this.onHudUpdate({
      mode: this.mode,
      overlay: this.overlay,
      inTrainingZone: this.inTrainingZone,
      playerHp: Math.ceil(this.player.hp),
      playerMaxHp: this.player.maxHp,
      playerEnergy: Math.floor(this.player.energy),
      playerMaxEnergy: this.player.maxEnergy,
      activeWeapon: weapon,
      skillName: skillOpt ? cleanLabel(getFormText(weapon, skillOpt, lang).label) : ui.skillFallback,
      skillCharges: this.player.skillCharges,
      skillMaxCharges: this.player.skillMaxCharges,
      skillRechargePct:
        this.player.skillCharges >= this.player.skillMaxCharges
          ? 100
          : Math.round((this.player.skillRechargeTimer / Math.max(0.1, this.player.skillRechargeDuration)) * 100),
      skillCooldownRemaining: skillCdRem,
      skillCooldownDuration: this.player.skillRechargeDuration,
      ultName: ultOpt ? cleanLabel(getFormText(weapon, ultOpt, lang).label) : clsText.ultName,
      ultEnergyCost: weapon === 'SPEAR' ? 60 : 100,
      arrowAmmo: this.player.arrowAmmo,
      arrowMaxAmmo: this.player.arrowMaxAmmo,
      arrowRechargePct:
        this.player.arrowAmmo >= this.player.arrowMaxAmmo
          ? 100
          : Math.round((this.player.arrowRechargeTimer / Math.max(0.1, this.player.arrowRechargeDuration)) * 100),
      chargePct: Math.min(
        100,
        Math.round(
          (this.player.chargeTime /
            (weapon === 'SPEAR'
              ? (this.saveData.loadouts.SPEAR.formChoices.CHARGE === 'charge_f2' ? 3.0 : 1.0)
              : 1.0)) *
            100
        )
      ),
      chargeMilestones: this.player.chargeMilestonesReached,
      dashReady: cls.hasDash && this.player.dashCooldown <= 0,
      dashCooldownRemaining: Math.max(0, this.player.dashCooldown),
      dashCooldownDuration: MOVEMENT.dashCooldown,
      healCost: cls.healData.energyCost,
      isHealing: this.player.state === 'HEAL',
      healPct:
        this.player.state === 'HEAL'
          ? Math.max(
              0,
              Math.min(100, Math.round((1 - this.player.healChannelTimer / Math.max(0.05, cls.healData.channelSeconds)) * 100))
            )
          : 0,
      healUsableInAir: cls.healData.usableInAir,
      dummyAttackEnabled: Boolean(this.dummy?.attackEnabled),
      dummyState: this.dummy?.state ?? 'IDLE',
      dummyCombo: this.dummy?.comboHits ?? 0,
      nearbyPrompt: near
        ? {
            stationId: near.id,
            text: getStationText(near, lang).prompt ?? getStationText(near, lang).label,
            comingSoon: near.comingSoon,
          }
        : null,
      activeBossId: this.boss?.id ?? null,
      activeBossName: this.boss ? getBossText(this.boss.id, lang).displayName : '',
      questTimeRemaining: this.questTimeRemaining,
      blacksmithLine: this.blacksmithLine,
      saveData: this.saveData,
      result: this.result
        ? { ...this.result, bossName: getBossText(this.result.bossId, lang).displayName }
        : null,
      debug: {
        enabled: this.debugEnabled,
        godMode: this.debugGodMode,
        playerState: this.player.state,
        playerFrame: `${this.player.comboStep + 1}`,
        bossHp: this.boss ? Math.ceil(this.boss.hp) : 0,
        bossMaxHp: this.boss ? this.boss.maxHp : 0,
        bossBreak: this.boss ? Math.round(this.boss.breakValue) : 0,
        bossBreakMax: this.boss ? this.boss.breakMax : 0,
        bossBreakState: this.boss ? this.boss.breakState : '—',
        bossState: this.boss ? this.boss.state : '—',
        minionCount: this.minions.length,
      },
      muted: this.sound.isMuted(),
      lang,
      notice: this.notice,
    });
  }
}
