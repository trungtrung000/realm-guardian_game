import { useEffect, useRef, useState } from 'react';
import {
  BestiaryOverlay,
  BlacksmithOverlay,
  ChestOverlay,
  LoadoutOverlay,
  PauseOverlay,
  QuestBoardOverlay,
  ResultOverlay,
  type HubOverlayHandlers,
} from './components/HubOverlays';
import { PixelButton, spriteBgStyle, UI_SPRITES, UiSprite } from './components/UiAssets';
import { DRAGON_HP_BAR_URL } from './game/assets';
import { CLASS_DATA } from './game/data';
import { RealmGuardianEngine } from './game/engine';
import { getClassText, t } from './game/i18n';
import type { BossId, HudSnapshot } from './game/types';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RealmGuardianEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [loadoutOrigin, setLoadoutOrigin] = useState<'NONE' | 'CHEST' | 'QUEST'>('NONE');
  const [loadoutBossId, setLoadoutBossId] = useState<BossId | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new RealmGuardianEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handlers: HubOverlayHandlers = {
    onClose: () => {
      setLoadoutOrigin('NONE');
      setLoadoutBossId(null);
      engineRef.current?.closeOverlay();
    },
    onOpenChest: () => {
      setLoadoutOrigin('NONE');
      setLoadoutBossId(null);
      engineRef.current?.openOverlay('CHEST');
    },
    onOpenLoadout: (origin, bossId) => {
      setLoadoutOrigin(origin);
      setLoadoutBossId(bossId ?? null);
      engineRef.current?.openOverlay('LOADOUT');
    },
    onSelectWeapon: (w) => engineRef.current?.selectWeapon(w),
    onSelectForm: (w, slot, formId) => engineRef.current?.selectForm(w, slot, formId),
    onEquipItem: (itemId) => engineRef.current?.equipItem(itemId),
    onUnequipSlot: (slot) => engineRef.current?.unequipSlot(slot),
    onCraftItem: (itemId) => engineRef.current?.craftItem(itemId),
    onUpgradeItem: (itemId) => engineRef.current?.upgradeItem(itemId),
    onBuyMaterial: (matId) => engineRef.current?.buyMaterial(matId),
    onStartQuest: (bossId, skipFee) => {
      setLoadoutOrigin('NONE');
      setLoadoutBossId(null);
      engineRef.current?.startQuest(bossId, skipFee);
    },
    onReturnToHub: () => engineRef.current?.returnToHub(),
    onReturnToTitle: () => engineRef.current?.returnToTitle(),
    onResumePause: () => engineRef.current?.togglePause(),
    onToggleDebug: () => engineRef.current?.toggleDebug(),
    onToggleLanguage: () => engineRef.current?.toggleLanguage(),
  };

  const lang = hud?.lang ?? 'vi';
  const ui = t(lang);
  const cls = hud ? CLASS_DATA[hud.activeWeapon] : null;
  const clsText = hud ? getClassText(hud.activeWeapon, lang) : null;
  const inCombatHud = Boolean(
    hud && (hud.mode === 'ARENA' || (hud.mode === 'HUB' && hud.inTrainingZone))
  );
  const hpPct = hud ? Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100)) : 100;
  const energyPct = hud
    ? Math.max(0, Math.min(100, (hud.playerEnergy / Math.max(1, hud.playerMaxEnergy)) * 100))
    : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0e14] select-none">
      {/* Live Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* TITLE MENU over live Hub background — Styled with freefantasy.png & UI_transparent.png */}
      {hud && hud.mode === 'TITLE_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#0b0e14]/52 via-[#0b0e14]/58 to-[#0b0e14]/86 p-6 text-center">
          <div className="flex items-center gap-3">
            <UiSprite sprite={UI_SPRITES.gemAmber} className="h-9 w-9 drop-shadow-[0_4px_12px_rgba(229,169,60,0.55)] sm:h-11 sm:w-11" />
            <h1
              className="font-display text-5xl font-bold tracking-[0.14em] text-[#fff6e5] sm:text-7xl"
              style={{ textShadow: '0 4px 0 #2c1a0a, 0 8px 28px rgba(0,0,0,0.9)' }}
            >
              REALM GUARDIAN
            </h1>
            <UiSprite sprite={UI_SPRITES.gemBlue} className="h-9 w-9 drop-shadow-[0_4px_12px_rgba(92,225,230,0.55)] sm:h-11 sm:w-11" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <UiSprite sprite={UI_SPRITES.starGold} className="h-4 w-4" />
            <p className="text-sm font-semibold tracking-wider text-[#e8d6b7] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {ui.titleSubtitle}
            </p>
            <UiSprite sprite={UI_SPRITES.starGold} className="h-4 w-4" />
          </div>

          {/* Hanging Wooden Menu Board from freefantasy.png — balanced inner face */}
          <div
            className="relative mt-2 aspect-[71/89] w-[280px] drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)] sm:w-[300px]"
            style={spriteBgStyle(UI_SPRITES.boardSquareBlank)}
          >
            <div className="absolute top-[28%] right-[13%] bottom-[9%] left-[13%] flex flex-col items-center justify-center gap-2.5">
              {hud.saveData.hasStarted && (
                <PixelButton
                  variant="gold"
                  sprite={UI_SPRITES.btnWoodPlay}
                  onClick={() => engineRef.current?.continueGame()}
                  className="w-full py-2 text-sm uppercase"
                >
                  {ui.continueBtn}
                </PixelButton>
              )}
              <PixelButton
                variant={hud.saveData.hasStarted ? 'wood' : 'gold'}
                sprite={UI_SPRITES.btnWoodSave}
                onClick={() => engineRef.current?.newGame()}
                className="w-full py-2 text-sm uppercase"
              >
                {ui.newGameBtn}
              </PixelButton>
              <PixelButton
                variant="stone"
                sprite={UI_SPRITES.btnWoodSound}
                onClick={() => engineRef.current?.toggleMute()}
                className="w-full py-2 text-xs"
              >
                {hud.muted ? ui.soundOff : ui.soundOn}
              </PixelButton>
              <PixelButton
                variant="stone"
                sprite={UI_SPRITES.btnStoneBook}
                onClick={() => engineRef.current?.toggleLanguage()}
                className="w-full py-2 text-xs"
              >
                {ui.langMenuLabel}
              </PixelButton>
            </div>
          </div>
        </div>
      )}

      {/* 2-MODE HUD (HUB vs TRAINING_ZONE / ARENA) */}
      {hud && hud.mode !== 'TITLE_MENU' && hud.overlay === 'NONE' && (
        <>
          {/* Top-left Player Vitals — Ornate Dragonhpbar.png Asset HUD */}
          <div className="pointer-events-none fixed top-3 left-3 z-20 flex flex-col gap-3 sm:top-4 sm:left-4">
            <div className="relative aspect-[112/32] w-[300px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)] sm:w-[336px]">
              {/* Weapon · Zone/Boss & Gold positioned cleanly above the bar, right of dragon head */}
              <div className="absolute top-[11%] right-[14%] left-[39%] z-20 flex items-center justify-between gap-2 text-[10px] leading-none sm:text-[11px]">
                <span className="truncate font-bold tracking-wide text-[#f0f6fc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {clsText?.weaponLabel} · {hud.mode === 'ARENA' ? hud.activeBossName : hud.inTrainingZone ? ui.zoneTraining : ui.zoneHub}
                </span>
                <span className="font-mono-num shrink-0 font-bold text-[#e5a93c] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {hud.saveData.gold} G
                </span>
              </div>

              {/* Exact Frame 7 (empty ornate dragon frame) from Dragonhpbar.png (896x32 = 8x 112x32) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 z-0 bg-no-repeat"
                style={{
                  backgroundImage: `url(${DRAGON_HP_BAR_URL})`,
                  backgroundSize: '800% 100%',
                  backgroundPosition: '100% 0',
                  imageRendering: 'pixelated',
                }}
              />

              {/* Exact inner HP fill slot (x=25..95, y=16..22 inside 112x32 frame) */}
              <div
                className="absolute z-10 overflow-hidden bg-[#0a0204]"
                style={{
                  left: '22.321%',
                  width: '63.393%',
                  top: '50%',
                  height: '21.875%',
                }}
              >
                {/* Trailing damage ghost bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#f59e0b]/70 transition-[width] duration-300 ease-out"
                  style={{ width: `${hpPct}%` }}
                />
                {/* Pixel-banded crimson fill matching Dragonhpbar.png palette */}
                <div
                  className="absolute inset-y-0 left-0 transition-[width] duration-100"
                  style={{
                    width: `${hpPct}%`,
                    background:
                      'linear-gradient(to bottom, #b8192e 0%, #890017 14%, #760115 43%, #640515 86%, #3e050f 100%)',
                  }}
                />
                <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[10px] leading-none font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] sm:text-[11px]">
                  HP {hud.playerHp}/{hud.playerMaxHp}
                </span>
              </div>

              {/* Slim Energy Bar tucked neatly beneath the dragon HP bar frame */}
              <div
                className="absolute z-10 overflow-hidden border border-[#3a1d22] bg-[#0b0f14]/95 shadow"
                style={{
                  left: '22.321%',
                  width: '63.393%',
                  top: '87.5%',
                  height: '12px',
                }}
              >
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${energyPct}%`,
                    background:
                      'linear-gradient(to bottom, #a5f3fc 0%, #5ce1e6 35%, #22b8cf 100%)',
                  }}
                />
                <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[9px] leading-none font-bold text-[#07131a]">
                  {Math.round(hud.playerEnergy)}/{hud.playerMaxEnergy} E
                </span>
              </div>
            </div>

            {/* Training Zone Dummy Status */}
            {hud.mode === 'HUB' && hud.inTrainingZone && (
              <div className="border border-[#485364] bg-[#161b22]/85 px-3 py-1 text-[11px] font-medium text-[#c9d1d9]">
                {ui.dummyLabel}:{' '}
                <strong className={hud.dummyAttackEnabled ? 'text-[#e5a93c]' : 'text-[#8b949e]'}>
                  {hud.dummyAttackEnabled ? ui.on : ui.off}
                </strong>{' '}
                · {hud.dummyState} · Combo{' '}
                <strong className="font-mono-num text-white">{hud.dummyCombo}</strong>
              </div>
            )}
          </div>

          {/* Top-center Quest Timer in Arena */}
          {hud.mode === 'ARENA' && hud.questTimeRemaining !== null && (
            <div className="pointer-events-none fixed top-4 left-1/2 z-20 -translate-x-1/2 border border-[#8b949e] bg-[#161b22]/88 px-4 py-1.5 text-center">
              <div className="font-mono-num text-sm font-bold text-white">
                {Math.max(0, Math.ceil(hud.questTimeRemaining))}s
              </div>
            </div>
          )}

          {/* Top-right Quick Station Buttons (Hub) + Controls — Pixel-Art UI_transparent.png Buttons */}
          <div className="fixed top-4 right-4 z-20 flex flex-wrap justify-end gap-1.5">
            {hud.mode === 'HUB' && (
              <>
                <PixelButton
                  variant="wood"
                  sprite={UI_SPRITES.btnWoodBag}
                  onClick={() => handlers.onOpenChest()}
                  className="px-2.5 py-1 text-[11px]"
                >
                  {ui.chest}
                </PixelButton>
                <PixelButton
                  variant="gold"
                  sprite={UI_SPRITES.iconSliders}
                  onClick={() => handlers.onOpenLoadout('NONE')}
                  className="px-2.5 py-1 text-[11px]"
                >
                  {clsText?.weaponLabel}
                </PixelButton>
                <PixelButton
                  variant="wood"
                  sprite={UI_SPRITES.btnStoneGear}
                  onClick={() => engineRef.current?.openOverlay('BLACKSMITH')}
                  className="px-2.5 py-1 text-[11px]"
                >
                  {ui.blacksmith}
                </PixelButton>
                <PixelButton
                  variant="wood"
                  sprite={UI_SPRITES.btnStoneMap}
                  onClick={() => engineRef.current?.openOverlay('QUEST')}
                  className="px-2.5 py-1 text-[11px]"
                >
                  {ui.quest}
                </PixelButton>
                <PixelButton
                  variant="stone"
                  sprite={UI_SPRITES.btnStoneBook}
                  onClick={() => engineRef.current?.openOverlay('BESTIARY')}
                  className="px-2.5 py-1 text-[11px]"
                >
                  {ui.bestiary}
                </PixelButton>
              </>
            )}
            <PixelButton
              variant="stone"
              onClick={() => engineRef.current?.toggleLanguage()}
              className="px-2 py-1 text-[11px] font-bold"
            >
              {lang === 'vi' ? 'VI' : 'EN'}
            </PixelButton>
            <PixelButton
              variant={hud.debug.enabled ? 'gold' : 'stone'}
              sprite={UI_SPRITES.iconGear}
              onClick={() => engineRef.current?.toggleDebug()}
              className="px-2 py-1 text-[11px]"
            >
              F3
            </PixelButton>
            <PixelButton
              variant="stone"
              sprite={UI_SPRITES.btnWoodSound}
              onClick={() => engineRef.current?.toggleMute()}
              className="px-2 py-1 text-[11px]"
            >
              {hud.muted ? ui.muteShort : ui.soundShort}
            </PixelButton>
            <PixelButton
              variant="stone"
              sprite={UI_SPRITES.btnWoodPause}
              onClick={() => engineRef.current?.togglePause()}
              className="px-2 py-1 text-[11px]"
            >
              Esc
            </PixelButton>
          </div>

          {/* Debug Overlay (F3) — Boss HP Bar & Break Bar ONLY appear here per wireframe */}
          {hud.debug.enabled && (
            <div className="fixed top-14 right-4 z-30 w-[260px] border border-[#e5a93c]/70 bg-[#0d1117]/90 p-3 text-[11px] text-[#c9d1d9] shadow-lg">
              <div className="mb-1.5 flex items-center justify-between font-bold text-[#e5a93c]">
                <span>DEBUG (F3)</span>
                <span>{hud.debug.playerState}</span>
              </div>
              <div className="font-mono-num space-y-1">
                <div>Frame: {hud.debug.playerFrame}</div>
                {hud.activeBossId && (
                  <>
                    <div className="mt-1 border-t border-[#303947] pt-1 text-white">
                      Boss: {hud.activeBossName} ({hud.debug.bossState})
                    </div>
                    <div>
                      HP: {Math.round(hud.debug.bossHp)}/{Math.round(hud.debug.bossMaxHp)}
                    </div>
                    <div className="h-2 w-full bg-[#212834]">
                      <div
                        className="h-full bg-[#f85149]"
                        style={{
                          width: `${Math.max(0, (hud.debug.bossHp / Math.max(1, hud.debug.bossMaxHp)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div>
                      Break: {Math.round(hud.debug.bossBreak)}/{Math.round(hud.debug.bossBreakMax)} ({hud.debug.bossBreakState})
                    </div>
                    <div className="h-2 w-full bg-[#212834]">
                      <div
                        className="h-full bg-[#e5a93c]"
                        style={{
                          width: `${
                            hud.debug.bossBreakMax > 0
                              ? Math.min(100, (hud.debug.bossBreak / hud.debug.bossBreakMax) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div>Minions: {hud.debug.minionCount}</div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleDebugGodMode()}
                className={`mt-2.5 w-full cursor-pointer border py-1.5 text-[10px] font-bold transition-colors ${
                  hud.debug.godMode
                    ? 'border-[#4ade80] bg-[#143020] text-[#4ade80] hover:bg-[#1b402b]'
                    : 'border-[#485364] bg-[#161b22] text-[#c9d1d9] hover:border-[#8b949e]'
                }`}
              >
                {hud.debug.godMode ? ui.debugGodOn : ui.debugGodOff}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.debugUnlockAllBosses()}
                className="mt-1.5 w-full cursor-pointer border border-[#e5a93c] bg-[#292114] py-1.5 text-[10px] font-bold text-[#e5a93c] hover:bg-[#3a2f1a]"
              >
                {ui.debugUnlock}
              </button>
            </div>
          )}

          {/* Bottom-center Contextual [F] Prompt */}
          {hud.mode === 'HUB' && hud.nearbyPrompt && (
            <div className="pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2 border border-[#e5a93c] bg-[#161b22]/94 px-5 py-2 text-xs font-bold text-[#e5a93c] shadow-xl">
              {hud.nearbyPrompt.text}
            </div>
          )}

          {/* Subtle Desktop Control Bar (bottom-left so bottom-right skill dock stays unobstructed) */}
          <div className="pointer-events-none fixed bottom-4 left-4 z-10 hidden flex-wrap gap-2.5 text-[10px] text-[#9aa5b4]/85 sm:flex">
            <span>{ui.hintMove}</span>
            <span>{ui.hintJump}</span>
            <span>{ui.hintLookUp}</span>
            <span>{ui.hintInteract}</span>
            {inCombatHud && <span>{ui.hintAttack}</span>}
          </div>

          {/* Redesigned Bottom-Right Skill & Cooldown Dock (Desktop) */}
          {inCombatHud && (
            <div className="fixed right-4 bottom-4 z-20 hidden flex-col items-end gap-2 sm:flex">
              {/* Transient Charge Progress Bar (Sword / Spear) */}
              {cls?.hasCharge && hud.chargePct > 0 && (
                <div className="flex w-[220px] items-center gap-2 border border-[#e5a93c] bg-[#161b22]/94 px-2.5 py-1 shadow-lg">
                  <span className="text-[10px] font-bold tracking-wider text-[#e5a93c] uppercase">
                    Charge {hud.chargeMilestones > 0 ? `×${hud.chargeMilestones}` : ''}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden bg-[#0d1117]">
                    <div
                      className="h-full bg-[#e5a93c] transition-[width] duration-75"
                      style={{ width: `${Math.min(100, hud.chargePct)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] font-semibold text-white">
                    {Math.min(100, hud.chargePct)}%
                  </span>
                </div>
              )}

              {/* Main Ability Slot Row */}
              <div className="flex items-end gap-2 border border-[#485364]/90 bg-[#0d1117]/88 p-2 shadow-2xl">
                {/* Crossbow Ammo Slot */}
                {hud.activeWeapon === 'CROSSBOW' && (
                  <div className="flex flex-col items-center gap-1">
                    <div className="relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden border border-[#7ce868]/60 bg-[#161b22]">
                      <span className="font-mono-num text-sm font-bold text-[#7ce868]">
                        {hud.arrowAmmo}/{hud.arrowMaxAmmo}
                      </span>
                      <span className="text-[9px] font-medium text-[#9aa5b4]">{ui.ammoLabel}</span>
                      {hud.arrowAmmo < hud.arrowMaxAmmo && (
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0d1117]">
                          <div
                            className="h-full bg-[#7ce868] transition-[width] duration-75"
                            style={{ width: `${Math.min(100, hud.arrowRechargePct)}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] font-semibold text-[#9aa5b4]">{ui.arrows}</span>
                  </div>
                )}

                {/* Dash Slot (Shift) */}
                <div className="flex flex-col items-center gap-1">
                  {cls?.hasDash ? (
                    (() => {
                      const dashPct = hud.dashReady
                        ? 100
                        : Math.max(0, Math.min(100, (1 - hud.dashCooldownRemaining / Math.max(0.1, hud.dashCooldownDuration)) * 100));
                      return (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.triggerTouchAction('dash', true)}
                          className={`relative flex h-14 w-14 cursor-pointer flex-col items-center justify-center overflow-hidden border transition-colors ${
                            hud.dashReady
                              ? 'border-[#5ce1e6]/80 bg-[#16242a] text-[#5ce1e6] hover:border-[#5ce1e6]'
                              : 'border-[#3d4756] bg-[#161b22] text-[#6e7681]'
                          }`}
                        >
                          {!hud.dashReady && (
                            <span
                              className="absolute inset-x-0 top-0 bg-[#070a0f]/75 transition-[height] duration-75"
                              style={{ height: `${100 - dashPct}%` }}
                            />
                          )}
                          <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-[#c9d1d9]">
                            ⇧
                          </span>
                          <span className="relative z-10 font-mono-num text-xs font-bold">
                            {hud.dashReady ? 'DASH' : `${hud.dashCooldownRemaining.toFixed(1)}s`}
                          </span>
                          <span className="relative z-10 mt-0.5 text-[8px] font-medium text-[#9aa5b4]">Shift</span>
                        </button>
                      );
                    })()
                  ) : (
                    <div className="flex h-14 w-14 flex-col items-center justify-center border border-[#f85149]/35 bg-[#1f1517] text-center text-[9px] font-semibold text-[#ff9b95]/80">
                      <span>{ui.missingDash}</span>
                      <span>Dash</span>
                    </div>
                  )}
                  <span className="text-[9px] font-semibold text-[#9aa5b4]">{ui.dashWord}</span>
                </div>

                {/* Heal Slot (H) */}
                {(() => {
                  const canHeal = hud.playerHp < hud.playerMaxHp && hud.playerEnergy >= hud.healCost;
                  return (
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.triggerTouchAction('heal', true)}
                        title={
                          hud.playerHp >= hud.playerMaxHp
                            ? ui.healFullTip
                            : hud.playerEnergy < hud.healCost
                            ? ui.healNeedEnergyTip(hud.healCost)
                            : ui.healPressTip(hud.healCost)
                        }
                        className={`relative flex h-14 w-14 cursor-pointer flex-col items-center justify-center overflow-hidden border transition-colors ${
                          hud.isHealing
                            ? 'border-[#4ade80] bg-[#14301f] text-[#7ce868]'
                            : canHeal
                            ? 'border-[#7ce868]/85 bg-[#17291c] text-[#7ce868] hover:border-[#7ce868]'
                            : 'border-[#3d4756] bg-[#161b22] text-[#6e7681]'
                        }`}
                      >
                        {hud.isHealing && (
                          <span
                            className="absolute inset-x-0 bottom-0 bg-[#4ade80]/30 transition-[height] duration-75"
                            style={{ height: `${hud.healPct}%` }}
                          />
                        )}
                        <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-[#c9d1d9]">
                          H
                        </span>
                        <span className="relative z-10 text-base leading-none font-bold">+</span>
                        <span className="relative z-10 mt-0.5 font-mono-num text-[9px] font-semibold">
                          {hud.isHealing ? `${hud.healPct}%` : `${hud.healCost}E`}
                        </span>
                      </button>
                      <span className="text-[9px] font-semibold text-[#9aa5b4]">Heal</span>
                    </div>
                  );
                })()}

                {/* Skill Slot (K) — Primary Card with Stack Pips & Live CD Countdown */}
                {(() => {
                  const hasCharge = hud.skillCharges > 0;
                  const recharging = hud.skillCharges < hud.skillMaxCharges;
                  return (
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.triggerTouchAction('skill', true)}
                        className={`relative flex h-[68px] w-[72px] cursor-pointer flex-col items-center justify-center overflow-hidden border-2 transition-colors ${
                          hasCharge
                            ? 'border-[#e5a93c] bg-[#1d222b] text-[#e5a93c] hover:bg-[#262d38]'
                            : 'border-[#485364] bg-[#161b22] text-[#8b949e]'
                        }`}
                      >
                        {/* Dark vertical cooldown sweep when 0 stacks left */}
                        {!hasCharge && (
                          <span
                            className="absolute inset-x-0 top-0 bg-[#070a0f]/75 transition-[height] duration-75"
                            style={{ height: `${Math.max(0, 100 - hud.skillRechargePct)}%` }}
                          />
                        )}

                        {/* Keycap */}
                        <span className="absolute top-0.5 left-1 font-mono-num text-[10px] font-bold text-white">
                          K
                        </span>

                        {/* Stack counter badge */}
                        {hud.skillMaxCharges > 1 && (
                          <span className="absolute top-0.5 right-1 font-mono-num text-[9px] font-bold text-[#e5a93c]">
                            {hud.skillCharges}/{hud.skillMaxCharges}
                          </span>
                        )}

                        {/* Center Status: Countdown or Ready Icon */}
                        <div className="relative z-10 flex flex-col items-center justify-center">
                          {hasCharge ? (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-[#e5a93c]">
                              <path
                                d="M12 3L4.5 6.5V12C4.5 16.5 7.7 20.1 12 21.3C16.3 20.1 19.5 16.5 19.5 12V6.5L12 3Z"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="currentColor"
                                fillOpacity="0.16"
                              />
                              <path d="M9 12L11 14L15 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : (
                            <span className="font-mono-num text-base font-bold text-white drop-shadow">
                              {hud.skillCooldownRemaining.toFixed(1)}s
                            </span>
                          )}
                        </div>

                        {/* Stack Pips + secondary CD countdown when recharging stack 2 */}
                        <div className="relative z-10 mt-1 flex items-center gap-1">
                          {Array.from({ length: hud.skillMaxCharges }).map((_, idx) => (
                            <span
                              key={`pip-${idx}`}
                              className={`h-1.5 w-3 ${
                                idx < hud.skillCharges ? 'bg-[#e5a93c]' : 'bg-[#303947]'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Next-stack recharge bar along bottom edge */}
                        {recharging && (
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0d1117]">
                            <div
                              className="h-full bg-[#e5a93c] transition-[width] duration-75"
                              style={{ width: `${Math.min(100, hud.skillRechargePct)}%` }}
                            />
                          </div>
                        )}
                      </button>
                      <span className="max-w-[74px] truncate text-[9px] font-semibold text-[#e6edf3]">
                        {hud.skillName}
                        {recharging && hasCharge ? ` · ${hud.skillCooldownRemaining.toFixed(1)}s` : ''}
                      </span>
                    </div>
                  );
                })()}

                {/* Ultimate Slot (L / Q) */}
                {(() => {
                  const cost = hud.ultEnergyCost || 100;
                  const ready = hud.playerEnergy >= cost;
                  const pct = Math.min(100, Math.round((hud.playerEnergy / cost) * 100));
                  return (
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.triggerTouchAction('ultimate', true)}
                        className={`relative flex h-[68px] w-[72px] cursor-pointer flex-col items-center justify-center overflow-hidden border-2 transition-colors ${
                          ready
                            ? 'border-[#5ce1e6] bg-[#162933] text-[#5ce1e6] shadow-[0_0_12px_rgba(92,225,230,0.28)] hover:bg-[#1e3745]'
                            : 'border-[#485364] bg-[#161b22] text-[#8b949e]'
                        }`}
                      >
                        {/* Rising Energy fill */}
                        {!ready && (
                          <span
                            className="absolute inset-x-0 bottom-0 bg-[#5ce1e6]/20 transition-[height] duration-100"
                            style={{ height: `${pct}%` }}
                          />
                        )}
                        <span className="absolute top-0.5 left-1 font-mono-num text-[10px] font-bold text-white">
                          L
                        </span>
                        <span className="absolute top-0.5 right-1 font-mono-num text-[9px] font-semibold text-[#9aa5b4]">
                          Q
                        </span>
                        <span className="relative z-10 font-mono-num text-sm font-bold">
                          {ready ? 'ULT' : `${pct}%`}
                        </span>
                        <span className="relative z-10 mt-0.5 font-mono-num text-[9px] font-semibold text-[#5ce1e6]/90">
                          {cost}E
                        </span>
                      </button>
                      <span className="max-w-[74px] truncate text-[9px] font-semibold text-[#e6edf3]">
                        {hud.ultName}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Mobile Touch Controls */}
          <div className="fixed inset-x-3 bottom-3 z-20 flex items-end justify-between sm:hidden">
            <div className="flex gap-2">
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerTouchAction('left', true)}
                onPointerUp={() => engineRef.current?.triggerTouchAction('left', false)}
                onPointerLeave={() => engineRef.current?.triggerTouchAction('left', false)}
                className="h-12 w-12 border border-[#8b949e] bg-[#161b22]/85 text-sm font-bold text-white"
              >
                ←
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerTouchAction('right', true)}
                onPointerUp={() => engineRef.current?.triggerTouchAction('right', false)}
                onPointerLeave={() => engineRef.current?.triggerTouchAction('right', false)}
                className="h-12 w-12 border border-[#8b949e] bg-[#161b22]/85 text-sm font-bold text-white"
              >
                →
              </button>
            </div>
            <div className="flex flex-wrap justify-end gap-1.5">
              {hud.mode === 'HUB' && hud.nearbyPrompt && (
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.triggerTouchAction('interact', true)}
                  className="h-11 border border-[#e5a93c] bg-[#e5a93c] px-3 text-xs font-bold text-[#11151b]"
                >
                  F
                </button>
              )}
              {inCombatHud && (
                <>
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.triggerTouchAction('attack', true)}
                    onPointerUp={() => engineRef.current?.triggerTouchAction('attack', false)}
                    className="h-11 w-11 border border-[#e5a93c] bg-[#161b22]/90 text-xs font-bold text-[#e5a93c]"
                  >
                    J
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.triggerTouchAction('skill', true)}
                    className="h-11 w-11 border border-[#5ce1e6] bg-[#161b22]/90 text-xs font-bold text-[#5ce1e6]"
                  >
                    K
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.triggerTouchAction('ultimate', true)}
                    className={`h-11 w-11 border text-xs font-bold ${
                      hud.playerEnergy >= (hud.ultEnergyCost || 100)
                        ? 'border-[#e5a93c] bg-[#2d2414] text-[#e5a93c]'
                        : 'border-[#485364] bg-[#161b22]/90 text-[#8b949e]'
                    }`}
                  >
                    L
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.triggerTouchAction('dash', true)}
                    className="h-11 px-2.5 border border-[#8b949e] bg-[#161b22]/90 text-[10px] font-bold text-white"
                  >
                    Shift
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.triggerTouchAction('heal', true)}
                    className={`h-11 w-11 border text-xs font-bold ${
                      hud.isHealing || (hud.playerHp < hud.playerMaxHp && hud.playerEnergy >= hud.healCost)
                        ? 'border-[#7ce868] bg-[#1a2e20] text-[#7ce868]'
                        : 'border-[#485364] bg-[#161b22]/90 text-[#8b949e]'
                    }`}
                  >
                    H
                  </button>
                </>
              )}
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerTouchAction('jump', true)}
                onPointerUp={() => engineRef.current?.triggerTouchAction('jump', false)}
                className="h-12 w-12 border border-[#8b949e] bg-[#161b22]/90 text-xs font-bold text-white"
              >
                ↑
              </button>
            </div>
          </div>
        </>
      )}

      {/* Toast Notice */}
      {hud && hud.notice && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 border border-[#e5a93c] bg-[#161b22]/95 px-4 py-2 text-xs font-semibold text-[#e5a93c] shadow-xl">
          {hud.notice}
        </div>
      )}

      {/* Hub Overlays */}
      {hud && hud.mode === 'HUB' && hud.overlay === 'CHEST' && (
        <ChestOverlay hud={hud} handlers={handlers} />
      )}
      {hud && hud.mode === 'HUB' && hud.overlay === 'LOADOUT' && (
        <LoadoutOverlay
          hud={hud}
          origin={loadoutOrigin}
          targetBossId={loadoutBossId}
          handlers={handlers}
        />
      )}
      {hud && hud.mode === 'HUB' && hud.overlay === 'QUEST' && (
        <QuestBoardOverlay hud={hud} handlers={handlers} />
      )}
      {hud && hud.mode === 'HUB' && hud.overlay === 'BLACKSMITH' && (
        <BlacksmithOverlay hud={hud} handlers={handlers} />
      )}
      {hud && hud.mode === 'HUB' && hud.overlay === 'BESTIARY' && (
        <BestiaryOverlay hud={hud} handlers={handlers} />
      )}

      {/* Pause & Result Overlays */}
      {hud && hud.mode === 'PAUSED' && <PauseOverlay hud={hud} handlers={handlers} />}
      {hud && hud.mode === 'RESULT' && <ResultOverlay hud={hud} handlers={handlers} />}
    </div>
  );
}

export default App;
