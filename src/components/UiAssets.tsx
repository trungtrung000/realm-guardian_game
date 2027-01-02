import type { CSSProperties, ReactNode } from 'react';
import { FREE_FANTASY_UI_URL, getItemIconUrl, UI_TRANSPARENT_URL } from '../game/assets';

export interface SpriteRect {
  sheet: 'UI_TRANS' | 'FREE_FANTASY';
  x: number;
  y: number;
  w: number;
  h: number;
}

const SHEET_META = {
  UI_TRANS: { url: UI_TRANSPARENT_URL, W: 2048, H: 2048 },
  FREE_FANTASY: { url: FREE_FANTASY_UI_URL, W: 256, H: 256 },
} as const;

export const UI_SPRITES = {
  // UI_transparent.png — Wooden & Stone Buttons
  btnWoodPlay: { sheet: 'UI_TRANS', x: 68, y: 480, w: 204, h: 132 },
  btnWoodPause: { sheet: 'UI_TRANS', x: 308, y: 480, w: 204, h: 132 },
  btnStoneGear: { sheet: 'UI_TRANS', x: 560, y: 480, w: 204, h: 132 },
  btnWoodSound: { sheet: 'UI_TRANS', x: 800, y: 480, w: 200, h: 132 },
  btnWoodSave: { sheet: 'UI_TRANS', x: 1048, y: 480, w: 204, h: 132 },
  btnWoodPower: { sheet: 'UI_TRANS', x: 68, y: 644, w: 204, h: 132 },
  btnWoodExit: { sheet: 'UI_TRANS', x: 308, y: 644, w: 204, h: 132 },
  btnStoneBook: { sheet: 'UI_TRANS', x: 560, y: 644, w: 204, h: 132 },
  btnStoneMap: { sheet: 'UI_TRANS', x: 800, y: 644, w: 200, h: 132 },
  btnWoodBag: { sheet: 'UI_TRANS', x: 1048, y: 644, w: 204, h: 132 },
  btnWoodTrophy: { sheet: 'UI_TRANS', x: 1288, y: 644, w: 204, h: 132 },
  iconGear: { sheet: 'UI_TRANS', x: 1544, y: 480, w: 92, h: 92 },
  iconSliders: { sheet: 'UI_TRANS', x: 1656, y: 480, w: 96, h: 92 },
  iconList: { sheet: 'UI_TRANS', x: 1772, y: 480, w: 92, h: 92 },
  iconArrowLeft: { sheet: 'UI_TRANS', x: 1544, y: 664, w: 92, h: 92 },
  iconArrowRight: { sheet: 'UI_TRANS', x: 1888, y: 664, w: 92, h: 92 },

  // UI_transparent.png — Inventory Slot Tiles
  slotWood: { sheet: 'UI_TRANS', x: 72, y: 856, w: 100, h: 100 },
  slotWoodSelected: { sheet: 'UI_TRANS', x: 296, y: 972, w: 104, h: 108 },
  slotStone: { sheet: 'UI_TRANS', x: 560, y: 856, w: 100, h: 100 },
  slotStoneSelected: { sheet: 'UI_TRANS', x: 672, y: 972, w: 104, h: 108 },
  slotGold: { sheet: 'UI_TRANS', x: 1052, y: 856, w: 100, h: 100 },
  slotGoldSelected: { sheet: 'UI_TRANS', x: 1276, y: 972, w: 104, h: 108 },

  // UI_transparent.png — Equipment Silhouette Slots
  slotEqWeapon: { sheet: 'UI_TRANS', x: 1656, y: 856, w: 100, h: 100 },
  slotEqArtifact1: { sheet: 'UI_TRANS', x: 1544, y: 856, w: 100, h: 100 },
  slotEqArtifact2: { sheet: 'UI_TRANS', x: 1768, y: 856, w: 100, h: 100 },
  slotEqArtifact3: { sheet: 'UI_TRANS', x: 1544, y: 1092, w: 100, h: 100 },
  slotEqArtifact4: { sheet: 'UI_TRANS', x: 1880, y: 1092, w: 100, h: 100 },
  slotEqCharm: { sheet: 'UI_TRANS', x: 1880, y: 856, w: 100, h: 100 },

  // UI_transparent.png — Banners, Coins, Stars
  coinGold: { sheet: 'UI_TRANS', x: 1060, y: 1740, w: 52, h: 52 },
  diamondBlue: { sheet: 'UI_TRANS', x: 1056, y: 1816, w: 60, h: 52 },
  bannerGameOver: { sheet: 'UI_TRANS', x: 1052, y: 1904, w: 324, h: 76 },
  bannerStarGold: { sheet: 'UI_TRANS', x: 1744, y: 1744, w: 236, h: 92 },
  starGold: { sheet: 'UI_TRANS', x: 1440, y: 1904, w: 68, h: 68 },
  starGray: { sheet: 'UI_TRANS', x: 1600, y: 1904, w: 64, h: 68 },

  // freefantasy.png — Hanging Wooden Boards & Gems
  boardTallBlank: { sheet: 'FREE_FANTASY', x: 84, y: 48, w: 71, h: 112 },
  boardSquareBlank: { sheet: 'FREE_FANTASY', x: 165, y: 50, w: 71, h: 89 },
  plaqueWide: { sheet: 'FREE_FANTASY', x: 138, y: 2, w: 45, h: 29 },
  gemAmber: { sheet: 'FREE_FANTASY', x: 194, y: 2, w: 29, h: 28 },
  gemBlue: { sheet: 'FREE_FANTASY', x: 225, y: 2, w: 29, h: 28 },
} as const satisfies Record<string, SpriteRect>;

export function spriteBgStyle(sprite: SpriteRect): CSSProperties {
  const { url, W, H } = SHEET_META[sprite.sheet];
  return {
    backgroundImage: `url(${url})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${(W / sprite.w) * 100}% ${(H / sprite.h) * 100}%`,
    backgroundPositionX: W === sprite.w ? '0%' : `${(sprite.x / (W - sprite.w)) * 100}%`,
    backgroundPositionY: H === sprite.h ? '0%' : `${(sprite.y / (H - sprite.h)) * 100}%`,
    imageRendering: 'pixelated',
  };
}

export function UiSprite({
  sprite,
  className = '',
  style,
}: {
  sprite: SpriteRect;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={{ ...spriteBgStyle(sprite), ...style }}
    />
  );
}

export function ItemIcon({
  id,
  alt = '',
  className = 'h-8 w-8',
  fallback = null,
}: {
  id?: string | null;
  alt?: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const src = getItemIconUrl(id);
  if (!src) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`inline-block shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function PixelButton({
  children,
  onClick,
  disabled,
  variant = 'wood',
  className = '',
  title,
  sprite,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'wood' | 'stone' | 'gold' | 'danger';
  className?: string;
  title?: string;
  sprite?: SpriteRect;
}) {
  const styles: Record<string, string> = {
    wood:
      'border-[#2b1a0e] bg-gradient-to-b from-[#9c6638] via-[#7c4d26] to-[#5d371a] text-[#fff6e5] shadow-[inset_0_2px_0_rgba(255,220,175,0.35),inset_0_-2px_0_rgba(0,0,0,0.35),0_2px_0_#1e120a] hover:brightness-110 active:translate-y-[1px]',
    stone:
      'border-[#1d232b] bg-gradient-to-b from-[#697585] via-[#4f5966] to-[#39414c] text-[#f0f6fc] shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.35),0_2px_0_#11151b] hover:brightness-110 active:translate-y-[1px]',
    gold:
      'border-[#422a08] bg-gradient-to-b from-[#f4c65d] via-[#e5a93c] to-[#be7d1b] text-[#1a1206] shadow-[inset_0_2px_0_rgba(255,248,210,0.6),inset_0_-2px_0_rgba(0,0,0,0.28),0_2px_0_#2a1a05] hover:brightness-105 active:translate-y-[1px]',
    danger:
      'border-[#361113] bg-gradient-to-b from-[#d9534f] via-[#b83632] to-[#8a2320] text-white shadow-[inset_0_2px_0_rgba(255,200,200,0.3),inset_0_-2px_0_rgba(0,0,0,0.35),0_2px_0_#1d0809] hover:brightness-110 active:translate-y-[1px]',
  };

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border-2 px-3 py-1.5 font-bold tracking-wide transition-[filter,transform] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100 ${styles[variant]} ${className}`}
    >
      {sprite && <UiSprite sprite={sprite} className="h-4 w-5" />}
      {children}
    </button>
  );
}
