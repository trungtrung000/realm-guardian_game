import { useMemo, useState } from 'react';
import {
  BOSS_DATA,
  BOSS_ORDER,
  BUYABLE_MATERIALS,
  CLASS_DATA,
  computeLoadoutStats,
  DAILY_BUY_LIMIT,
  EQUIPMENT,
  EQUIPMENT_MAP,
  MATERIAL_MAP,
  MATERIALS,
} from '../game/data';
import {
  getBonusLabel,
  getBossText,
  getClassText,
  getEquipmentName,
  getFormText,
  getMaterialText,
  getMoveName,
  getRarityGlyph,
  getRarityLabel,
  getRealmLabel,
  getSlotLabel,
  getTelegraphLabel,
  t,
} from '../game/i18n';
import type {
  BossId,
  EquipmentData,
  EquipmentSlot,
  HudSnapshot,
  InputSlot,
  MaterialRarity,
  WeaponType,
} from '../game/types';
import { ItemIcon, PixelButton, spriteBgStyle, UI_SPRITES, UiSprite, type SpriteRect } from './UiAssets';

export interface HubOverlayHandlers {
  onClose: () => void;
  onOpenChest: () => void;
  onOpenLoadout: (origin: 'NONE' | 'CHEST' | 'QUEST', bossId?: BossId) => void;
  onSelectWeapon: (w: WeaponType) => void;
  onSelectForm: (w: WeaponType, slot: InputSlot, formId: string) => void;
  onEquipItem: (itemId: string) => void;
  onUnequipSlot: (slot: EquipmentSlot) => void;
  onCraftItem: (itemId: string) => void;
  onUpgradeItem: (itemId: string) => void;
  onBuyMaterial: (matId: string) => void;
  onStartQuest: (bossId: BossId, skipFee?: boolean) => void;
  onReturnToHub: () => void;
  onReturnToTitle: () => void;
  onResumePause: () => void;
  onToggleDebug: () => void;
  onToggleLanguage: () => void;
}

const RARITY_COLOR: Record<MaterialRarity, string> = {
  COMMON: 'text-[#e6edf3]',
  UNCOMMON: 'text-[#5ce1e6]',
  RARE: 'text-[#e5a93c]',
};

const SLOT_SPRITES: Record<EquipmentSlot, SpriteRect> = {
  WEAPON: UI_SPRITES.slotEqWeapon,
  HEAD: UI_SPRITES.slotEqArtifact1,
  BODY: UI_SPRITES.slotEqArtifact2,
  LEGS: UI_SPRITES.slotEqArtifact3,
  HANDS: UI_SPRITES.slotEqArtifact4,
  CHARM: UI_SPRITES.slotEqCharm,
};

const DISPLAY_SLOTS: EquipmentSlot[] = ['WEAPON', 'HEAD', 'BODY', 'LEGS', 'HANDS', 'CHARM'];

const TELEGRAPH_CLS: Record<'YELLOW' | 'RED' | 'BLUE', string> = {
  YELLOW: 'border-[#f2cc60]/60 text-[#f2cc60]',
  RED: 'border-[#f85149]/60 text-[#ff7b72]',
  BLUE: 'border-[#5ce1e6]/60 text-[#5ce1e6]',
};

function PanelFrame({
  title,
  onClose,
  closeLabel = 'F / Esc · Đóng',
  children,
  extraHeader,
}: {
  title: string;
  onClose: () => void;
  closeLabel?: string;
  children: React.ReactNode;
  extraHeader?: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0e14]/82 p-4">
      <div className="relative flex max-h-[90vh] w-full max-w-[980px] flex-col rounded-[2px] border-[3px] border-[#6e4a2b] bg-[#1b1714] text-[#f4ead8] shadow-[inset_0_0_0_2px_#2d1d10,0_18px_48px_rgba(0,0,0,0.85)]">
        {/* Corner brass studs */}
        <span className="pointer-events-none absolute top-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute top-1 right-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute bottom-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute right-1 bottom-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />

        <div className="flex items-center justify-between gap-4 border-b-2 border-[#3b2818] bg-gradient-to-b from-[#2f2218] to-[#211912] px-7 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-[#fff5df] drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]">
              {title}
            </h2>
            {extraHeader}
          </div>
          <PixelButton
            variant="stone"
            sprite={UI_SPRITES.btnWoodExit}
            onClick={onClose}
            className="px-3 py-1.5 text-xs"
          >
            {closeLabel}
          </PixelButton>
        </div>
        <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <PixelButton
      variant={active ? 'gold' : 'wood'}
      onClick={onClick}
      className={`px-4 py-1.5 text-xs ${active ? '' : 'opacity-85 hover:opacity-100'}`}
    >
      {children}
    </PixelButton>
  );
}

/* ==================== CHEST OVERLAY (Matches 2 attached PNGs) ==================== */
export function ChestOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const [tab, setTab] = useState<'MATERIAL' | 'EQUIPMENT'>('EQUIPMENT');
  const [matPage, setMatPage] = useState(0);
  const [selectedMatId, setSelectedMatId] = useState<string>(MATERIALS[0].id);
  const [eqFilter, setEqFilter] = useState<'WEAPON' | 'ARTIFACT' | 'CHARM'>('WEAPON');

  const lang = hud.lang;
  const ui = t(lang);
  const pageSize = 32; // 8 x 4 grid matching UI_design_chest_material_draf.png
  const totalPages = Math.max(1, Math.ceil(MATERIALS.length / pageSize));
  const pageMaterials = MATERIALS.slice(matPage * pageSize, (matPage + 1) * pageSize);
  const selectedMat = MATERIAL_MAP[selectedMatId] ?? MATERIALS[0];
  const selectedMatText = getMaterialText(selectedMat.id, lang);

  const activeWeapon = hud.activeWeapon;
  const activeWeaponLabel = getClassText(activeWeapon, lang).weaponLabel;
  const activeLoadout = hud.saveData.loadouts[activeWeapon];

  const ownedFiltered = useMemo(() => {
    const owned = hud.saveData.ownedEquipment
      .map((id) => EQUIPMENT_MAP[id])
      .filter((e): e is EquipmentData => Boolean(e));
    if (eqFilter === 'WEAPON') return owned.filter((e) => e.slot === 'WEAPON');
    if (eqFilter === 'CHARM') return owned.filter((e) => e.slot === 'CHARM');
    return owned.filter((e) => e.slot === 'HEAD' || e.slot === 'BODY' || e.slot === 'HANDS' || e.slot === 'LEGS');
  }, [hud.saveData.ownedEquipment, eqFilter]);

  const equippedIds = useMemo(() => {
    const s = new Set<string>();
    for (const slot of DISPLAY_SLOTS) {
      const id = activeLoadout.equipped[slot];
      if (id) s.add(id);
    }
    return s;
  }, [activeLoadout]);

  return (
    <PanelFrame
      title={ui.chest}
      onClose={handlers.onClose}
      closeLabel={ui.closeLabel}
      extraHeader={
        <div className="flex items-center gap-1.5 rounded-[2px] border border-[#5a3d20] bg-[#120e0b] px-2.5 py-1 text-xs font-bold text-[#e5a93c]">
          <UiSprite sprite={UI_SPRITES.coinGold} className="h-4 w-4" />
          <span className="font-mono-num">{hud.saveData.gold} G</span>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <TabButton active={tab === 'MATERIAL'} onClick={() => setTab('MATERIAL')}>
            <UiSprite sprite={UI_SPRITES.btnWoodBag} className="h-4 w-5" />
            {ui.materialTab}
          </TabButton>
          <TabButton active={tab === 'EQUIPMENT'} onClick={() => setTab('EQUIPMENT')}>
            <UiSprite sprite={UI_SPRITES.slotEqWeapon} className="h-4 w-4" />
            {ui.equipmentTab}
          </TabButton>
        </div>
        {tab === 'EQUIPMENT' && (
          <span className="text-[11px] text-[#cbb89d]">
            {ui.artifactNote}
          </span>
        )}
      </div>

      {tab === 'MATERIAL' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_290px]">
          <div className="rounded-[2px] border-2 border-[#4d3521] bg-[#130f0c] p-3.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                disabled={matPage <= 0}
                onClick={() => setMatPage((p) => Math.max(0, p - 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={ui.prevPage}
              >
                <UiSprite sprite={UI_SPRITES.iconArrowLeft} className="h-9 w-9" />
              </button>
              <span className="text-sm font-bold tracking-wide text-[#f6e7c8]">
                {ui.materialBox(matPage + 1, totalPages)}
              </span>
              <button
                type="button"
                disabled={matPage >= totalPages - 1}
                onClick={() => setMatPage((p) => Math.min(totalPages - 1, p + 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={ui.nextPage}
              >
                <UiSprite sprite={UI_SPRITES.iconArrowRight} className="h-9 w-9" />
              </button>
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: pageSize }).map((_, idx) => {
                const mat = pageMaterials[idx];
                if (!mat) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="aspect-square opacity-55"
                      style={spriteBgStyle(UI_SPRITES.slotWood)}
                    />
                  );
                }
                const qty = hud.saveData.materials[mat.id] ?? 0;
                const isSelected = mat.id === selectedMat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    title={getMaterialText(mat.id, lang).name}
                    onClick={() => setSelectedMatId(mat.id)}
                    className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center p-1.5 transition-transform hover:scale-[1.05] ${
                      qty <= 0 ? 'opacity-55 grayscale-[0.4]' : ''
                    }`}
                    style={spriteBgStyle(isSelected ? UI_SPRITES.slotWoodSelected : UI_SPRITES.slotWood)}
                  >
                    <ItemIcon
                      id={mat.id}
                      alt={getMaterialText(mat.id, lang).name}
                      className="h-9 w-9"
                      fallback={
                        <span className={`text-base font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${RARITY_COLOR[mat.rarity]}`}>
                          {getRarityGlyph(mat.rarity, lang)}
                        </span>
                      }
                    />
                    <span
                      className={`font-mono-num absolute right-1.5 bottom-1 text-[10px] font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] ${
                        qty > 0 ? RARITY_COLOR[mat.rarity] : 'text-[#b8afa2]'
                      }`}
                    >
                      ×{qty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[2px] border-2 border-[#6e4a2b] bg-gradient-to-b from-[#2b2017] to-[#1a1410] p-5 shadow-[inset_0_2px_0_rgba(255,220,175,0.14)]">
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5 border-b border-[#4a3420] pb-2.5">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center p-1.5"
                  style={spriteBgStyle(UI_SPRITES.slotGold)}
                >
                  <ItemIcon
                    id={selectedMat.id}
                    alt={selectedMatText.name}
                    className="h-9 w-9"
                    fallback={
                      <span className={`text-lg font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${RARITY_COLOR[selectedMat.rarity]}`}>
                        {getRarityGlyph(selectedMat.rarity, lang)}
                      </span>
                    }
                  />
                </div>
                <div className="text-base leading-tight font-bold text-[#fff5df]">{selectedMatText.name}</div>
              </div>
              <div className="text-[#d6c7b2]">
                {ui.typeLabel}{' '}
                <span className={`font-semibold ${RARITY_COLOR[selectedMat.rarity]}`}>
                  {getRarityLabel(selectedMat.rarity, lang)}
                </span>
              </div>
              <div className="text-[#d6c7b2]">
                {ui.dropsFrom}{' '}
                <span className="font-medium text-white">{getBossText(selectedMat.sourceBossId, lang).displayName}</span>
              </div>
              <div className="text-[#d6c7b2]">
                {ui.ownedQty}{' '}
                <span className="font-mono-num font-bold text-[#e5a93c]">
                  {hud.saveData.materials[selectedMat.id] ?? 0}
                </span>
              </div>
              <div className="pt-1 text-[#d6c7b2]">
                {ui.usedFor} <span className="text-[#fff5df]">{selectedMatText.usedFor}</span>
              </div>
            </div>
            <div className="mt-6 border-t border-[#4a3420] pt-3 text-[11px] text-[#baa68c]">
              {ui.rarityLegend}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <div className="rounded-[2px] border-2 border-[#4d3521] bg-[#130f0c] p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#fff5df]">
              <UiSprite sprite={UI_SPRITES.gemAmber} className="h-4 w-4" />
              {ui.equippedHeading}
            </h3>
            <div className="space-y-2">
              {DISPLAY_SLOTS.map((slot) => {
                const eqId = activeLoadout.equipped[slot];
                const eq = eqId ? EQUIPMENT_MAP[eqId] : null;
                const lv = eqId ? hud.saveData.equipmentLevels[eqId] ?? 1 : 0;
                const isWeapon = slot === 'WEAPON';
                const label = isWeapon ? `${getSlotLabel('WEAPON', lang)} · ${activeWeaponLabel}` : getSlotLabel(slot, lang);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isWeapon || !eq}
                    onClick={() => {
                      if (!isWeapon && eq) handlers.onUnequipSlot(slot);
                    }}
                    title={!isWeapon && eq ? ui.clickToUnequip : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-[2px] border px-2 py-1.5 text-left text-xs transition-colors ${
                      eq
                        ? 'border-[#8f6232] bg-[#241b13]'
                        : 'border-[#3b2c20] bg-[#191410]'
                    } ${!isWeapon && eq ? 'cursor-pointer hover:border-[#e5a93c]' : 'cursor-default'}`}
                  >
                    {eq ? (
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center p-1"
                        style={spriteBgStyle(UI_SPRITES.slotGold)}
                      >
                        <ItemIcon id={eq.id} alt={getEquipmentName(eq.id, lang)} className="h-8 w-8" />
                      </div>
                    ) : (
                      <UiSprite
                        sprite={SLOT_SPRITES[slot]}
                        className="flex h-10 w-10 items-center justify-center"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-[#d6c7b2]">{label}</div>
                      <div className={`truncate text-xs font-bold ${eq ? 'text-[#f4c65d]' : 'text-[#7f6d5a]'}`}>
                        {eq ? `${getEquipmentName(eq.id, lang)}${lv > 1 ? ` +${lv}` : ''}` : ui.empty}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <PixelButton
              variant="gold"
              onClick={() => handlers.onOpenLoadout('CHEST')}
              className="mt-3.5 w-full py-2.5 text-xs"
              sprite={UI_SPRITES.iconSliders}
            >
              Loadout · {activeWeaponLabel}
            </PixelButton>
          </div>

          <div className="rounded-[2px] border-2 border-[#4d3521] bg-[#130f0c] p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#fff5df]">
              <UiSprite sprite={UI_SPRITES.btnWoodBag} className="h-4 w-5" />
              {ui.ownedHeading}
            </h3>
            <div className="mb-3 flex gap-2">
              <TabButton active={eqFilter === 'WEAPON'} onClick={() => setEqFilter('WEAPON')}>
                {ui.weaponTab}
              </TabButton>
              <TabButton active={eqFilter === 'ARTIFACT'} onClick={() => setEqFilter('ARTIFACT')}>
                {ui.artifactTab}
              </TabButton>
              <TabButton active={eqFilter === 'CHARM'} onClick={() => setEqFilter('CHARM')}>
                {ui.charmTab}
              </TabButton>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: 12 }).map((_, idx) => {
                const eq = ownedFiltered[idx];
                if (!eq) {
                  return (
                    <div
                      key={`eq-empty-${idx}`}
                      className="aspect-square opacity-55"
                      style={spriteBgStyle(UI_SPRITES.slotStone)}
                    />
                  );
                }
                const lv = hud.saveData.equipmentLevels[eq.id] ?? 1;
                const isEquipped =
                  eq.slot === 'WEAPON'
                    ? hud.saveData.loadouts[eq.weaponType ?? activeWeapon].equipped.WEAPON === eq.id &&
                      eq.weaponType === activeWeapon
                    : equippedIds.has(eq.id);
                const eqName = getEquipmentName(eq.id, lang);
                return (
                  <button
                    key={eq.id}
                    type="button"
                    title={eq.rechargePerArrow ? `${eqName} · ${ui.ammoStat}: ${eq.maxAmmo ?? 5} · ${ui.reloadStat}: ${eq.rechargePerArrow}s/${ui.arrowUnit}` : eqName}
                    onClick={() => handlers.onEquipItem(eq.id)}
                    className="relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-0.5 p-1.5 text-center transition-transform hover:scale-[1.04]"
                    style={spriteBgStyle(isEquipped ? UI_SPRITES.slotGoldSelected : UI_SPRITES.slotWood)}
                  >
                    <ItemIcon id={eq.id} alt={eqName} className="h-10 w-10" />
                    <span className="line-clamp-1 w-full text-[9px] leading-tight font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {eqName}
                    </span>
                    <span className="font-mono-num text-[9px] leading-none font-bold text-[#f4c65d] drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                      T{eq.tier} · Lv{lv}
                    </span>
                  </button>
                );
              })}
            </div>

            {ownedFiltered.length === 0 && (
              <p className="mt-3 text-xs text-[#baa68c]">{ui.noEquipment}</p>
            )}
          </div>
        </div>
      )}
    </PanelFrame>
  );
}

/* ==================== LOADOUT / FORM SELECTOR ==================== */
export function LoadoutOverlay({
  hud,
  origin,
  targetBossId,
  handlers,
}: {
  hud: HudSnapshot;
  origin: 'NONE' | 'CHEST' | 'QUEST';
  targetBossId: BossId | null;
  handlers: HubOverlayHandlers;
}) {
  const lang = hud.lang;
  const ui = t(lang);
  const weapon = hud.activeWeapon;
  const cls = CLASS_DATA[weapon];
  const clsText = getClassText(weapon, lang);
  const loadout = hud.saveData.loadouts[weapon];
  const stats = computeLoadoutStats(hud.saveData, weapon);
  const previewBossId = targetBossId ?? 'boss_1';
  const previewBoss = BOSS_DATA[previewBossId];
  const previewBossText = getBossText(previewBossId, lang);
  const previewLevel = hud.saveData.bestiaryLevels[previewBossId];

  const handleBack = () => {
    if (origin === 'CHEST') {
      handlers.onOpenChest();
    } else {
      handlers.onClose();
    }
  };

  return (
    <PanelFrame
      title={`Loadout · ${clsText.weaponLabel}`}
      onClose={handleBack}
      closeLabel={origin === 'CHEST' ? ui.backToChest : ui.closeLabel}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['SWORD', 'SPEAR', 'CROSSBOW'] as WeaponType[]).map((w) => (
            <TabButton key={w} active={weapon === w} onClick={() => handlers.onSelectWeapon(w)}>
              {getClassText(w, lang).displayName}
            </TabButton>
          ))}
        </div>
        <div className="font-mono-num flex flex-wrap gap-4 border border-[#3d4756] bg-[#1a2029] px-4 py-2 text-xs text-[#c9d1d9]">
          <span>HP <strong className="text-white">{stats.maxHp}</strong></span>
          <span>ATK <strong className="text-white">{Math.round(stats.baseAtk * (1 + stats.bonusAtkPct))}</strong></span>
          <span>DEF <strong className="text-white">{Math.round(stats.defReduction * 100)}%</strong></span>
          <span>Break <strong className="text-[#e5a93c]">+{Math.round(stats.breakBonusPct * 100)}%</strong></span>
          {weapon === 'CROSSBOW' && (
            <>
              <span>{ui.ammoStat} <strong className="text-[#7ce868]">{stats.maxAmmo}</strong></span>
              <span>{ui.reloadStat} <strong className="text-[#7ce868]">{stats.rechargePerArrow}s/{ui.arrowUnit}</strong></span>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_290px]">
        <div className="space-y-4">
          {/* Class Trait & Flaw card */}
          <div className="border border-[#3d4756] bg-[#1a2029] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {weapon === 'CROSSBOW' ? (
                <div className="text-xs text-[#9aa5b4]">
                  {ui.crossbowAmmoNote(stats.maxAmmo, stats.rechargePerArrow)}
                </div>
              ) : (
                <div className="text-xs font-semibold tracking-wider text-[#9aa5b4] uppercase">
                  {ui.traitLabel} · {clsText.displayName}
                </div>
              )}
              <span className="border border-[#f85149]/50 bg-[#2d1b1e] px-2.5 py-1 text-[11px] font-semibold text-[#ff9b95]">
                {clsText.lostTraitLabel}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-[#9aa5b4]">
              <span>Pogo: <strong className="text-[#e6edf3]">{cls.pogoType}</strong></span>
              <span>Heal: <strong className="text-[#e6edf3]">{cls.healData.healType} (+{cls.healData.hpRestored} HP / {cls.healData.energyCost} E{cls.healData.usableInAir ? `, ${ui.inAir}` : ''})</strong></span>
              <span>Charge: <strong className="text-[#e6edf3]">{cls.hasCharge ? ui.yes : ui.no}</strong></span>
            </div>
            <div className="mt-2 border-t border-[#303947] pt-2 text-[11px] text-[#c9d1d9]">
              <span className="font-semibold text-[#5ce1e6]">Ultimate · {clsText.ultName}:</span> {clsText.ultSummary}
            </div>
          </div>

          {/* 2 Form Selectors */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {cls.switchableInputs.map((slot) => {
              const options = cls.forms[slot] ?? [];
              const selectedId = loadout.formChoices[slot] ?? options[0]?.id;
              return (
                <div key={slot} className="border border-[#3d4756] bg-[#1a2029] p-4">
                  <div className="mb-2.5 text-xs font-bold tracking-wider text-white uppercase">
                    Form · {slot}
                  </div>
                  <div className="space-y-2">
                    {options.map((opt) => {
                      const active = opt.id === selectedId;
                      const ft = getFormText(weapon, opt, lang);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handlers.onSelectForm(weapon, slot, opt.id)}
                          className={`w-full cursor-pointer border p-3 text-left transition-colors ${
                            active
                              ? 'border-2 border-[#e5a93c] bg-[#293241]'
                              : 'border-[#485364] bg-[#212834] hover:border-[#8b949e]'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{ft.label}</div>
                          <div className="mt-1 text-[11px] text-[#c9d1d9]">{ft.summary}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right column: Equipped summary + Target Boss Preview */}
        <div className="flex flex-col gap-4">
          <div className="border border-[#3d4756] bg-[#1a2029] p-4">
            <h3 className="mb-2.5 text-xs font-bold tracking-wider text-white uppercase">
              {ui.equippedSummary}
            </h3>
            <div className="space-y-1.5 text-xs">
              {DISPLAY_SLOTS.map((slot) => {
                const eqId = loadout.equipped[slot];
                const eq = eqId ? EQUIPMENT_MAP[eqId] : null;
                return (
                  <div key={slot} className="flex items-center justify-between gap-2 text-[#c9d1d9]">
                    <span>{getSlotLabel(slot, lang)}</span>
                    <span className={`flex min-w-0 items-center gap-1.5 ${eq ? 'font-medium text-white' : 'text-[#6e7681]'}`}>
                      {eq && <ItemIcon id={eq.id} alt={getEquipmentName(eq.id, lang)} className="h-5 w-5" />}
                      <span className="truncate">{eq ? getEquipmentName(eq.id, lang) : ui.empty}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border border-[#3d4756] bg-[#1a2029] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#9aa5b4] uppercase">
              {ui.questTarget}
            </div>
            <div className="mt-1 text-base font-bold text-white">
              {previewLevel === 'UNMET' && !hud.saveData.unlockedBosses.includes(previewBossId)
                ? '???'
                : previewBossText.displayName}
            </div>
            <div className="mt-0.5 text-xs text-[#5ce1e6]">{ui.realmPrefix(getRealmLabel(previewBoss.realm, lang))}</div>
            <p className="mt-2 text-xs text-[#c9d1d9]">
              {previewLevel === 'UNMET'
                ? ui.noBestiaryEntry
                : previewLevel === 'DEFEATED'
                ? previewBossText.formHint
                : previewBossText.bestiaryDescription}
            </p>
            {targetBossId && (
              <button
                type="button"
                onClick={() => handlers.onStartQuest(targetBossId)}
                className="mt-4 w-full cursor-pointer bg-[#e5a93c] py-2.5 text-xs font-bold text-[#11151b] transition-colors hover:bg-[#f0b950]"
              >
                {ui.enterBattle} · {previewBossText.displayName}
              </button>
            )}
          </div>
        </div>
      </div>
    </PanelFrame>
  );
}

/* ==================== QUEST BOARD OVERLAY ==================== */
export function QuestBoardOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const lang = hud.lang;
  const ui = t(lang);
  return (
    <PanelFrame
      title={ui.questBoard}
      onClose={handlers.onClose}
      closeLabel={ui.closeLabel}
      extraHeader={
        <span className="font-mono-num border border-[#485364] bg-[#1a2029] px-3 py-1 text-xs font-semibold text-[#e5a93c]">
          {hud.saveData.gold} {ui.goldWord}
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {BOSS_ORDER.map((bossId) => {
          const boss = BOSS_DATA[bossId];
          const bt = getBossText(bossId, lang);
          const unlocked = hud.saveData.unlockedBosses.includes(bossId);
          const met = hud.saveData.bestiaryLevels[bossId] !== 'UNMET';
          const fee = met ? boss.entryFeeGold : 0;
          const canAfford = hud.saveData.gold >= fee;
          const defeatedCount = hud.saveData.defeatedCounts[bossId] ?? 0;

          return (
            <div
              key={bossId}
              className={`flex flex-col justify-between border p-5 ${
                unlocked
                  ? 'border-[#485364] bg-[#1a2029]'
                  : 'border-[#2d3645] bg-[#141921] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {unlocked ? bt.displayName : '???'}
                    </h3>
                    <div className="text-xs font-medium text-[#5ce1e6]">
                      {ui.realmPrefix(getRealmLabel(boss.realm, lang))}
                    </div>
                  </div>
                  <span className="border border-[#485364] bg-[#212834] px-2 py-0.5 text-[11px] font-medium text-[#c9d1d9]">
                    {unlocked
                      ? defeatedCount > 0
                        ? ui.defeatedCount(defeatedCount)
                        : ui.ready
                      : ui.locked}
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-[#c9d1d9]">
                  {unlocked ? bt.lore : ui.unlockPrevBoss}
                </p>

                {unlocked && (
                  <div className="font-mono-num mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9aa5b4]">
                    <span>{ui.timeLimit} <strong className="text-white">{boss.timeLimitSeconds}s</strong></span>
                    <span>{ui.reward} <strong className="text-[#e5a93c]">{boss.completionGold} {ui.goldWord}</strong></span>
                    <span>
                      {ui.fee}{' '}
                      <strong className={fee === 0 ? 'text-[#7ce868]' : canAfford ? 'text-white' : 'text-[#ff7b72]'}>
                        {fee === 0 ? ui.freeFirstTime : `${fee} ${ui.goldWord}`}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handlers.onOpenLoadout('QUEST', bossId)}
                  className="flex-1 cursor-pointer border border-[#485364] bg-[#262e3a] py-2 text-xs font-semibold text-[#e6edf3] hover:border-[#8b949e] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {ui.openLoadout}
                </button>
                <button
                  type="button"
                  disabled={!unlocked || !canAfford}
                  onClick={() => handlers.onStartQuest(bossId)}
                  className="flex-1 cursor-pointer bg-[#e5a93c] py-2 text-xs font-bold text-[#11151b] hover:bg-[#f0b950] disabled:cursor-not-allowed disabled:bg-[#3d4756] disabled:text-[#8b949e]"
                >
                  {ui.acceptQuest}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </PanelFrame>
  );
}

/* ==================== BLACKSMITH OVERLAY (3 tabs) ==================== */
export function BlacksmithOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const lang = hud.lang;
  const ui = t(lang);
  const [tab, setTab] = useState<'CRAFT' | 'UPGRADE' | 'BUY'>('CRAFT');
  const craftable = EQUIPMENT.filter((e) => Boolean(e.recipe));
  const owned = hud.saveData.ownedEquipment
    .map((id) => EQUIPMENT_MAP[id])
    .filter((e): e is EquipmentData => Boolean(e));

  const boughtToday = hud.saveData.dailyPurchase.bought;
  const remainingDaily = Math.max(0, DAILY_BUY_LIMIT - boughtToday);

  return (
    <PanelFrame
      title={ui.blacksmith}
      onClose={handlers.onClose}
      closeLabel={ui.closeLabel}
      extraHeader={
        <span className="font-mono-num border border-[#485364] bg-[#1a2029] px-3 py-1 text-xs font-semibold text-[#e5a93c]">
          {hud.saveData.gold} {ui.goldWord}
        </span>
      }
    >
      <div className="mb-4 border-l-4 border-[#e5a93c] bg-[#1a2029] px-4 py-3 text-sm text-[#e6edf3]">
        “{hud.blacksmithLine}”
      </div>

      <div className="mb-5 flex gap-2">
        <TabButton active={tab === 'CRAFT'} onClick={() => setTab('CRAFT')}>
          {ui.craftTab}
        </TabButton>
        <TabButton active={tab === 'UPGRADE'} onClick={() => setTab('UPGRADE')}>
          {ui.upgradeTab}
        </TabButton>
        <TabButton active={tab === 'BUY'} onClick={() => setTab('BUY')}>
          {ui.buyMatTab(remainingDaily, DAILY_BUY_LIMIT)}
        </TabButton>
      </div>

      {tab === 'CRAFT' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {craftable.map((eq) => {
            const isOwned = hud.saveData.ownedEquipment.includes(eq.id);
            const recipe = eq.recipe!;
            const canGold = hud.saveData.gold >= recipe.goldCost;
            const canMats = Object.entries(recipe.materials).every(
              ([id, qty]) => (hud.saveData.materials[id] ?? 0) >= qty
            );
            return (
              <div
                key={eq.id}
                className="flex flex-col justify-between border border-[#485364] bg-[#1a2029] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center p-1"
                        style={spriteBgStyle(isOwned ? UI_SPRITES.slotGold : UI_SPRITES.slotWood)}
                      >
                        <ItemIcon id={eq.id} alt={getEquipmentName(eq.id, lang)} className="h-9 w-9" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{getEquipmentName(eq.id, lang)}</div>
                        <div className="text-[11px] text-[#9aa5b4]">
                          {getSlotLabel(eq.slot, lang)}
                          {eq.weaponType ? ` · ${getClassText(eq.weaponType, lang).weaponLabel}` : ''} · T{eq.tier}
                        </div>
                      </div>
                    </div>
                    {isOwned && (
                      <span className="border border-[#7ce868]/50 px-2 py-0.5 text-[10px] font-semibold text-[#7ce868]">
                        {ui.ownedBadge}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#e5a93c]">
                    {eq.atk && <span>ATK {eq.atk}</span>}
                    {eq.def && <span>DEF {eq.def}</span>}
                    {eq.maxAmmo && <span className="text-[#7ce868]">{ui.ammoStat} {eq.maxAmmo}</span>}
                    {eq.rechargePerArrow && <span className="text-[#7ce868]">{ui.reloadStat} {eq.rechargePerArrow}s/{ui.arrowUnit}</span>}
                    {eq.bonuses.map((b, i) => (
                      <span key={i}>{getBonusLabel(b, lang)}</span>
                    ))}
                  </div>
                  <div className="mt-2.5 space-y-1 text-[11px] text-[#c9d1d9]">
                    <div className={`flex items-center gap-1.5 ${canGold ? 'text-[#c9d1d9]' : 'text-[#ff7b72]'}`}>
                      <UiSprite sprite={UI_SPRITES.coinGold} className="h-3.5 w-3.5" />
                      <span>{recipe.goldCost} {ui.goldWord}</span>
                    </div>
                    {Object.entries(recipe.materials).map(([matId, need]) => {
                      const have = hud.saveData.materials[matId] ?? 0;
                      return (
                        <div key={matId} className={`flex items-center gap-1.5 ${have >= need ? 'text-[#c9d1d9]' : 'text-[#ff7b72]'}`}>
                          <ItemIcon id={matId} alt={getMaterialText(matId, lang).name} className="h-4 w-4" />
                          <span>{getMaterialText(matId, lang).name}: {have}/{need}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOwned || !canGold || !canMats}
                  onClick={() => handlers.onCraftItem(eq.id)}
                  className="mt-3 w-full cursor-pointer bg-[#e5a93c] py-2 text-xs font-bold text-[#11151b] hover:bg-[#f0b950] disabled:cursor-not-allowed disabled:bg-[#3d4756] disabled:text-[#8b949e]"
                >
                  {isOwned ? ui.craftedBtn : ui.craftNowBtn}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'UPGRADE' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {owned.map((eq) => {
            const curLv = hud.saveData.equipmentLevels[eq.id] ?? 1;
            const maxed = curLv >= 10;
            const goldCost = 40 * curLv;
            const matId =
              eq.tier === 1 ? 'mat_earth_shard' : eq.tier === 2 ? 'mat_crow_feather' : 'mat_void_dust';
            const matNeed = Math.max(1, Math.ceil(curLv / 2));
            const haveMat = hud.saveData.materials[matId] ?? 0;
            const canAfford = !maxed && hud.saveData.gold >= goldCost && haveMat >= matNeed;
            return (
              <div
                key={eq.id}
                className="flex flex-col justify-between border border-[#485364] bg-[#1a2029] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center p-1"
                        style={spriteBgStyle(UI_SPRITES.slotGold)}
                      >
                        <ItemIcon id={eq.id} alt={getEquipmentName(eq.id, lang)} className="h-8 w-8" />
                      </div>
                      <span className="truncate text-sm font-bold text-white">{getEquipmentName(eq.id, lang)}</span>
                    </div>
                    <span className="font-mono-num shrink-0 text-xs font-semibold text-[#e5a93c]">
                      Lv.{curLv}{maxed ? ' (MAX)' : ` → Lv.${curLv + 1}`}
                    </span>
                  </div>
                  {!maxed && (
                    <div className="mt-2 space-y-1 text-[11px] text-[#c9d1d9]">
                      <div className={`flex items-center gap-1.5 ${hud.saveData.gold >= goldCost ? '' : 'text-[#ff7b72]'}`}>
                        <UiSprite sprite={UI_SPRITES.coinGold} className="h-3.5 w-3.5" />
                        <span>{goldCost} {ui.goldWord}</span>
                      </div>
                      <div className={`flex items-center gap-1.5 ${haveMat >= matNeed ? '' : 'text-[#ff7b72]'}`}>
                        <ItemIcon id={matId} alt={getMaterialText(matId, lang).name} className="h-4 w-4" />
                        <span>{getMaterialText(matId, lang).name}: {haveMat}/{matNeed}</span>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handlers.onUpgradeItem(eq.id)}
                  className="mt-3 w-full cursor-pointer bg-[#e5a93c] py-2 text-xs font-bold text-[#11151b] hover:bg-[#f0b950] disabled:cursor-not-allowed disabled:bg-[#3d4756] disabled:text-[#8b949e]"
                >
                  {maxed ? ui.maxedBtn : ui.upgradeBtn}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'BUY' && (
        <div>
          <p className="mb-3 text-xs text-[#9aa5b4]">
            {ui.dailyBuyNote(remainingDaily, DAILY_BUY_LIMIT)}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BUYABLE_MATERIALS.map((entry) => {
              const mat = MATERIAL_MAP[entry.id];
              const have = hud.saveData.materials[entry.id] ?? 0;
              const disabled = remainingDaily <= 0 || hud.saveData.gold < entry.price;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 border border-[#485364] bg-[#1a2029] p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center p-1"
                      style={spriteBgStyle(UI_SPRITES.slotWood)}
                    >
                      <ItemIcon id={entry.id} alt={getMaterialText(entry.id, lang).name} className="h-8 w-8" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{getMaterialText(entry.id, lang).name}</div>
                      <div className="text-[11px] text-[#9aa5b4]">
                        {ui.ownedCountShort} {have} · {ui.dropsFromShort} {getBossText(mat.sourceBossId, lang).displayName}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handlers.onBuyMaterial(entry.id)}
                    className="cursor-pointer bg-[#e5a93c] px-4 py-2 text-xs font-bold whitespace-nowrap text-[#11151b] hover:bg-[#f0b950] disabled:cursor-not-allowed disabled:bg-[#3d4756] disabled:text-[#8b949e]"
                  >
                    {entry.price} {ui.goldWord}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PanelFrame>
  );
}

/* ==================== BESTIARY OVERLAY (4 levels) ==================== */
export function BestiaryOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const lang = hud.lang;
  const ui = t(lang);
  const [selectedId, setSelectedId] = useState<BossId>('boss_1');
  const boss = BOSS_DATA[selectedId];
  const bossText = getBossText(selectedId, lang);
  const level = hud.saveData.bestiaryLevels[selectedId];
  const seenMoves = hud.saveData.seenBossMoves[selectedId] ?? [];
  const defeatedCount = hud.saveData.defeatedCounts[selectedId] ?? 0;

  return (
    <PanelFrame title={ui.bestiary} onClose={handlers.onClose} closeLabel={ui.closeLabel}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
        <div className="space-y-2">
          {BOSS_ORDER.map((id) => {
            const b = BOSS_DATA[id];
            const bt = getBossText(id, lang);
            const lv = hud.saveData.bestiaryLevels[id];
            const active = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                className={`flex w-full cursor-pointer items-center justify-between border px-3.5 py-3 text-left transition-colors ${
                  active
                    ? 'border-2 border-[#e5a93c] bg-[#262e3a]'
                    : 'border-[#485364] bg-[#1a2029] hover:border-[#8b949e]'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    {lv === 'UNMET' ? '???' : bt.displayName}
                  </div>
                  <div className="text-[11px] text-[#9aa5b4]">{getRealmLabel(b.realm, lang)}</div>
                </div>
                <span className="font-mono-num text-[10px] text-[#e5a93c]">
                  {lv === 'UNMET'
                    ? ui.lvUnmet
                    : lv === 'ENCOUNTERED'
                    ? ui.lvEncountered
                    : lv === 'SEEN_MOVES'
                    ? ui.lvSeenMoves
                    : ui.lvDefeated}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border border-[#3d4756] bg-[#1a2029] p-6">
          {level === 'UNMET' ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center text-[#8b949e]">
              <div className="text-3xl font-bold text-[#485364]">???</div>
              <p className="mt-2 text-xs">{ui.unmetDesc}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-bold text-white">{bossText.displayName}</h3>
                  <div className="text-xs font-medium text-[#5ce1e6]">
                    {ui.realmPrefix(getRealmLabel(boss.realm, lang))} · {boss.breakEnabled ? ui.hasBreakBar : ui.noBreakBar}
                  </div>
                </div>
                {level === 'DEFEATED' && (
                  <span className="font-mono-num border border-[#e5a93c]/60 px-2.5 py-1 text-xs font-semibold text-[#e5a93c]">
                    {ui.defeatedTimes(defeatedCount)}
                  </span>
                )}
              </div>

              <p className="text-sm text-[#e6edf3]">{bossText.lore}</p>
              <p className="text-xs text-[#c9d1d9]">{bossText.bestiaryDescription}</p>

              {(level === 'SEEN_MOVES' || level === 'DEFEATED') && (
                <div className="border-t border-[#303947] pt-3">
                  <div className="mb-2 text-xs font-bold tracking-wider text-white uppercase">
                    {ui.movesHeading}
                  </div>
                  <div className="space-y-1.5">
                    {boss.moves.map((m) => {
                      const known = level === 'DEFEATED' || seenMoves.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between border border-[#3d4756] bg-[#212834] px-3 py-2 text-xs"
                        >
                          <span className={known ? 'font-medium text-white' : 'text-[#6e7681]'}>
                            {known ? getMoveName(selectedId, m.id, m.name, lang) : ui.unseenMove}
                          </span>
                          {known && (
                            <span className={`border px-2 py-0.5 text-[10px] font-semibold ${TELEGRAPH_CLS[m.telegraphType]}`}>
                              {getTelegraphLabel(m.telegraphType, lang)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {level === 'DEFEATED' && (
                <>
                  <div className="border-t border-[#303947] pt-3">
                    <div className="mb-2 text-xs font-bold tracking-wider text-white uppercase">
                      {ui.dropsHeading}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {boss.drops.map((d) => {
                        const mat = MATERIAL_MAP[d.materialId];
                        return (
                          <div
                            key={d.materialId}
                            className="flex items-center gap-1.5 border border-[#485364] bg-[#212834] px-2.5 py-1 text-xs"
                          >
                            <ItemIcon
                              id={d.materialId}
                              alt={getMaterialText(d.materialId, lang).name}
                              className="h-5 w-5"
                              fallback={
                                <span className={`font-bold ${RARITY_COLOR[mat.rarity]}`}>
                                  [{getRarityGlyph(mat.rarity, lang)}]
                                </span>
                              }
                            />
                            <span className="text-white">{getMaterialText(d.materialId, lang).name}</span>
                            <span className="font-mono-num text-[#9aa5b4]">
                              {d.min}-{d.max} ({Math.round(d.chance * 100)}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="border-l-4 border-[#e5a93c] bg-[#212834] px-4 py-2.5 text-xs text-[#e6edf3]">
                    <strong>{ui.formHintLabel}</strong> {bossText.formHint}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </PanelFrame>
  );
}

/* ==================== PAUSE OVERLAY ==================== */
export function PauseOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const lang = hud.lang;
  const ui = t(lang);
  const inArena = Boolean(hud.activeBossId);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e14]/78 p-4">
      <div className="relative w-full max-w-[360px] rounded-[2px] border-[3px] border-[#6e4a2b] bg-[#1b1714] p-6 text-[#f4ead8] shadow-[inset_0_0_0_2px_#2d1d10,0_18px_48px_rgba(0,0,0,0.85)]">
        <span className="pointer-events-none absolute top-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute top-1 right-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute bottom-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute right-1 bottom-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />

        <div className="mb-5 flex items-center justify-center gap-2">
          <UiSprite sprite={UI_SPRITES.btnWoodPause} className="h-5 w-7" />
          <h2 className="text-xl font-bold tracking-wide text-[#fff5df]">{ui.pauseTitle}</h2>
        </div>
        <div className="space-y-2.5">
          <PixelButton
            variant="gold"
            sprite={UI_SPRITES.btnWoodPlay}
            onClick={handlers.onResumePause}
            className="w-full py-2.5 text-sm"
          >
            {ui.resumeBtn}
          </PixelButton>
          {inArena && (
            <PixelButton
              variant="wood"
              sprite={UI_SPRITES.btnStoneMap}
              onClick={handlers.onReturnToHub}
              className="w-full py-2.5 text-sm"
            >
              {ui.returnHubBtn}
            </PixelButton>
          )}
          <PixelButton
            variant="stone"
            onClick={handlers.onToggleLanguage}
            className="w-full py-2.5 text-sm"
          >
            {ui.langMenuLabel}
          </PixelButton>
          <PixelButton
            variant="stone"
            sprite={UI_SPRITES.iconGear}
            onClick={handlers.onToggleDebug}
            className="w-full py-2.5 text-sm"
          >
            {hud.debug.enabled ? ui.debugOffBtn : ui.debugOnBtn}
          </PixelButton>
          <PixelButton
            variant="danger"
            sprite={UI_SPRITES.btnWoodExit}
            onClick={handlers.onReturnToTitle}
            className="w-full py-2.5 text-sm"
          >
            {ui.mainMenuBtn}
          </PixelButton>
        </div>
      </div>
    </div>
  );
}

/* ==================== RESULT OVERLAY ==================== */
export function ResultOverlay({
  hud,
  handlers,
}: {
  hud: HudSnapshot;
  handlers: HubOverlayHandlers;
}) {
  const result = hud.result;
  if (!result) return null;
  const lang = hud.lang;
  const ui = t(lang);
  const dropEntries = Object.entries(result.drops);
  const canRetry = hud.saveData.gold >= result.entryFeeForRetry;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e14]/84 p-4">
      <div className="relative w-full max-w-[460px] rounded-[2px] border-[3px] border-[#6e4a2b] bg-[#1b1714] p-7 text-[#f4ead8] shadow-[inset_0_0_0_2px_#2d1d10,0_18px_48px_rgba(0,0,0,0.85)]">
        <span className="pointer-events-none absolute top-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute top-1 right-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute bottom-1 left-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />
        <span className="pointer-events-none absolute right-1 bottom-1 h-2 w-2 border border-[#3d2612] bg-[#e5a93c]" />

        <div className="flex flex-col items-center text-center">
          {result.won ? (
            <>
              <UiSprite sprite={UI_SPRITES.bannerStarGold} className="mb-2 h-14 w-36" />
              <div className="text-2xl font-bold tracking-wide text-[#f4c65d] uppercase">
                {ui.victory}
              </div>
              <div className="mt-1.5 flex items-center gap-1">
                <UiSprite sprite={UI_SPRITES.starGold} className="h-6 w-6" />
                <UiSprite sprite={UI_SPRITES.starGold} className="h-7 w-7" />
                <UiSprite sprite={UI_SPRITES.starGold} className="h-6 w-6" />
              </div>
            </>
          ) : (
            <>
              <UiSprite sprite={UI_SPRITES.bannerGameOver} className="mb-2 h-12 w-48" />
              <div className="mt-1 flex items-center gap-1">
                <UiSprite sprite={UI_SPRITES.starGray} className="h-5 w-5" />
                <UiSprite sprite={UI_SPRITES.starGray} className="h-5 w-5" />
                <UiSprite sprite={UI_SPRITES.starGray} className="h-5 w-5" />
              </div>
            </>
          )}
          <div className="mt-2 text-base font-bold text-white">{result.bossName}</div>
          {result.reason && (
            <p className="mt-1 text-xs text-[#d6c7b2]">{result.reason}</p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#4a3420] py-4 text-center text-xs">
          <div>
            <div className="text-[#baa68c]">{ui.timeWord}</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-white">
              {result.elapsedSeconds.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="text-[#baa68c]">{ui.goldEarned}</div>
            <div className="font-mono-num mt-0.5 flex items-center justify-center gap-1 text-base font-bold text-[#e5a93c]">
              <UiSprite sprite={UI_SPRITES.coinGold} className="h-4 w-4" />+{result.goldEarned}
            </div>
          </div>
        </div>

        {dropEntries.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-xs font-bold text-[#fff5df] uppercase">{ui.materialsCollected}</div>
            <div className="flex flex-wrap gap-2">
              {dropEntries.map(([matId, qty]) => {
                const mat = MATERIAL_MAP[matId];
                return (
                  <span
                    key={matId}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#6e4a2b] bg-[#261c14] px-2.5 py-1 text-xs"
                  >
                    <ItemIcon
                      id={matId}
                      alt={getMaterialText(matId, lang).name}
                      className="h-5 w-5"
                      fallback={
                        <strong className={mat ? RARITY_COLOR[mat.rarity] : 'text-white'}>
                          [{getRarityGlyph(mat ? mat.rarity : 'COMMON', lang)}]
                        </strong>
                      }
                    />
                    <span>{getMaterialText(matId, lang).name} ×{qty}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-3">
          <PixelButton
            variant="gold"
            disabled={!canRetry}
            sprite={UI_SPRITES.btnWoodPlay}
            onClick={() => handlers.onStartQuest(result.bossId)}
            className="flex-1 py-2.5 text-xs"
          >
            {ui.retryBtn(result.entryFeeForRetry)}
          </PixelButton>
          <PixelButton
            variant="wood"
            sprite={UI_SPRITES.btnStoneMap}
            onClick={handlers.onReturnToHub}
            className="flex-1 py-2.5 text-xs"
          >
            {ui.returnHubBtn}
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
