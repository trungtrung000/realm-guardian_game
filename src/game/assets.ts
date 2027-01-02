import hubBgUrl from '../../assets/Background/kingdom_background_pack/Hub_background.png';
import fallenKingdomBgUrl from '../../assets/Background/kingdom_background_pack/fallen_kingdom_portal_1280x720.png';
import spaceBackUrl from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/blue-back.png';
import spaceStarsUrl from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/blue-stars.png';
import spacePlanetBigUrl from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/prop-planet-big.png';
import spacePlanetSmallUrl from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/prop-planet-small.png';
import spaceAsteroid1Url from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/asteroid-1.png';
import spaceAsteroid2Url from '../../assets/Background/space_background_pack/Assets/Blue Version/layered/asteroid-2.png';

import seekerIdleUrl from '../../assets/sprites/Character/Seeker_Void_Idle_30x30_24f.png';
import seekerRunUrl from '../../assets/sprites/Character/Seeker_Void_Run_30x30_10f.png';
import seekerJumpFallUrl from '../../assets/sprites/Character/Seeker_Void_JumpFall_30x30_28f.png';
import seekerAttackUrl from '../../assets/sprites/Character/Seeker_Void_Attack1_90x50_8f.png';
import seekerHurtUrl from '../../assets/sprites/Character/Seeker_Void_Hurt_55x80_9f.png';
import seekerDeathUrl from '../../assets/sprites/Character/Seeker_Void_Death_40x50_20f.png';

import dummyIdleUrl from '../../assets/Training Dummy 2D Pixel Art/Training Dummy 2D Pixel Art/Sprites/IDLE.png';
import dummyHitUrl from '../../assets/Training Dummy 2D Pixel Art/Training Dummy 2D Pixel Art/Sprites/HIT.png';
import dummyBreakingUrl from '../../assets/Training Dummy 2D Pixel Art/Training Dummy 2D Pixel Art/Sprites/BREAKING.png';

import boss1Url from '../../assets/sprites/Monster/boss1.png';
import boss2Url from '../../assets/sprites/Monster/Boss2.png';
import boss3Url from '../../assets/sprites/Monster/Boss3.png';
import boss4Url from '../../assets/sprites/Monster/boss4/Sprites/fly-eye1.png';

import slashCombo1Url from '../../assets/effect/SlashFX Combo1 sheet.png';
import slashCombo2Url from '../../assets/effect/SlashFX Combo2 sheet.png';
import slashCombo3Url from '../../assets/effect/SlashFX Combo3 sheet.png';
import slashSimple3Url from '../../assets/effect/SlashFX SimpleCombo3 sheet.png';
import chargeFxUrl from '../../assets/effect/charge_2.png';

import dragonHpBarUrl from '../../assets/UI/Dragonhpbar.png';
import uiTransparentUrl from '../../assets/UI/UI_transparent.png';
import freeFantasyUiUrl from '../../assets/UI/freefantasy.png';

import iconSwordIronUrl from '../../assets/items/sword_iron.png';
import iconSpearIronUrl from '../../assets/items/spear_iron.png';
import iconCrossbowIronUrl from '../../assets/items/crossbow_iron.png';
import iconSwordGolemUrl from '../../assets/items/sword_golem.png';
import iconSpearCrowUrl from '../../assets/items/spear_crow.png';
import iconCrossbowCyberUrl from '../../assets/items/crossbow_cyber.png';

import iconHeadWardenUrl from '../../assets/items/head_warden.png';
import iconBodyWardenUrl from '../../assets/items/body_warden.png';
import iconHandsCrowUrl from '../../assets/items/hands_crow.png';
import iconLegsCyberUrl from '../../assets/items/legs_cyber.png';
import iconCharmBreakerUrl from '../../assets/items/charm_breaker.png';
import iconCharmRiftUrl from '../../assets/items/charm_rift.png';

import iconMatEarthShardUrl from '../../assets/items/mat_earth_shard.png';
import iconMatEarthCoreUrl from '../../assets/items/mat_earth_core.png';
import iconMatEarthHeartUrl from '../../assets/items/mat_earth_heart.png';
import iconMatCrowFeatherUrl from '../../assets/items/mat_crow_feather.png';
import iconMatCrowAshUrl from '../../assets/items/mat_crow_ash.png';
import iconMatCrowSigilUrl from '../../assets/items/mat_crow_sigil.png';
import iconMatCyberBoltUrl from '../../assets/items/mat_cyber_bolt.png';
import iconMatCyberCoilUrl from '../../assets/items/mat_cyber_coil.png';
import iconMatCyberChipUrl from '../../assets/items/mat_cyber_chip.png';
import iconMatVoidDustUrl from '../../assets/items/mat_void_dust.png';
import iconMatVoidLensUrl from '../../assets/items/mat_void_lens.png';
import iconMatVoidEyeUrl from '../../assets/items/mat_void_eye.png';

export const DRAGON_HP_BAR_URL = dragonHpBarUrl;
export const UI_TRANSPARENT_URL = uiTransparentUrl;
export const FREE_FANTASY_UI_URL = freeFantasyUiUrl;
export const TITLE_BACKDROP_URL = hubBgUrl;

export const ITEM_ICON_URLS: Record<string, string> = {
  // Weapons
  sword_iron: iconSwordIronUrl,
  spear_iron: iconSpearIronUrl,
  crossbow_iron: iconCrossbowIronUrl,
  sword_golem: iconSwordGolemUrl,
  spear_crow: iconSpearCrowUrl,
  crossbow_cyber: iconCrossbowCyberUrl,
  // Artifacts & Charms
  head_warden: iconHeadWardenUrl,
  body_warden: iconBodyWardenUrl,
  hands_crow: iconHandsCrowUrl,
  legs_cyber: iconLegsCyberUrl,
  charm_breaker: iconCharmBreakerUrl,
  charm_rift: iconCharmRiftUrl,
  // Boss materials
  mat_earth_shard: iconMatEarthShardUrl,
  mat_earth_core: iconMatEarthCoreUrl,
  mat_earth_heart: iconMatEarthHeartUrl,
  mat_crow_feather: iconMatCrowFeatherUrl,
  mat_crow_ash: iconMatCrowAshUrl,
  mat_crow_sigil: iconMatCrowSigilUrl,
  mat_cyber_bolt: iconMatCyberBoltUrl,
  mat_cyber_coil: iconMatCyberCoilUrl,
  mat_cyber_chip: iconMatCyberChipUrl,
  mat_void_dust: iconMatVoidDustUrl,
  mat_void_lens: iconMatVoidLensUrl,
  mat_void_eye: iconMatVoidEyeUrl,
};

export function getItemIconUrl(id?: string | null): string | undefined {
  if (!id) return undefined;
  return ITEM_ICON_URLS[id];
}

export interface LoadedImage {
  img: HTMLImageElement;
  ready: boolean;
  recolored?: HTMLCanvasElement;
}

function loadImg(src: string, onReady?: (entry: LoadedImage) => void): LoadedImage {
  const entry: LoadedImage = {
    img: new Image(),
    ready: false,
  };
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    entry.ready = true;
    onReady?.(entry);
  };
  entry.img.onerror = () => {
    entry.ready = false;
  };
  entry.img.src = src;
  return entry;
}

/**
 * Recolor the green slash arc baked into Seeker_Void_Attack1_90x50_8f.png
 * to the exact blue palette of SlashFX Combo1/2/3 sheet.png, while keeping
 * the character's purple cloak and green eyes intact.
 */
function recolorAttackSlashToBlue(img: HTMLImageElement): HTMLCanvasElement | undefined {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  const frameW = 90;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const lx = x % frameW;
      // Preserve the character's green eyes inside each 90x50 frame
      if (lx >= 13 && lx <= 22 && y >= 18 && y <= 23) continue;

      const i = (y * w + x) * 4;
      const a = d[i + 3];
      if (a < 8) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      // Only remap green slash/glow pixels (purple cloak has r/b > g)
      if (g > r + 15 && g > b + 5) {
        if (r >= 170 && g >= 225) {
          // Bright core -> ice white-cyan (#c4fdff)
          d[i] = 196;
          d[i + 1] = 253;
          d[i + 2] = 255;
        } else if (g >= 220) {
          // Mid neon green -> bright sky blue (#19b2ff)
          d[i] = 25;
          d[i + 1] = 178;
          d[i + 2] = 255;
        } else if (g >= 180) {
          // Main emerald body & glow halos -> royal azure blue (#0478d0)
          d[i] = 4;
          d[i + 1] = 120;
          d[i + 2] = 208;
        } else {
          // Deep trail -> deep blue (#11549c)
          d[i] = 17;
          d[i + 1] = 84;
          d[i + 2] = 156;
        }
      }
    }
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export interface GameAssetBundle {
  bg: {
    hub: LoadedImage;
    fallenKingdom: LoadedImage;
    spaceBack: LoadedImage;
    spaceStars: LoadedImage;
    planetBig: LoadedImage;
    planetSmall: LoadedImage;
    asteroid1: LoadedImage;
    asteroid2: LoadedImage;
  };
  player: {
    idle: LoadedImage;
    run: LoadedImage;
    jumpFall: LoadedImage;
    attack: LoadedImage;
    hurt: LoadedImage;
    death: LoadedImage;
  };
  dummy: {
    idle: LoadedImage;
    hit: LoadedImage;
    breaking: LoadedImage;
  };
  bosses: {
    golem: LoadedImage;
    necromancer: LoadedImage;
    ufo: LoadedImage;
    flyEye: LoadedImage;
  };
  fx: {
    slash1: LoadedImage;
    slash2: LoadedImage;
    slash3: LoadedImage;
    spinSlash: LoadedImage;
    charge: LoadedImage;
  };
}

export function createAssetBundle(): GameAssetBundle {
  return {
    bg: {
      hub: loadImg(hubBgUrl),
      fallenKingdom: loadImg(fallenKingdomBgUrl),
      spaceBack: loadImg(spaceBackUrl),
      spaceStars: loadImg(spaceStarsUrl),
      planetBig: loadImg(spacePlanetBigUrl),
      planetSmall: loadImg(spacePlanetSmallUrl),
      asteroid1: loadImg(spaceAsteroid1Url),
      asteroid2: loadImg(spaceAsteroid2Url),
    },
    player: {
      idle: loadImg(seekerIdleUrl),
      run: loadImg(seekerRunUrl),
      jumpFall: loadImg(seekerJumpFallUrl),
      attack: loadImg(seekerAttackUrl, (entry) => {
        entry.recolored = recolorAttackSlashToBlue(entry.img);
      }),
      hurt: loadImg(seekerHurtUrl),
      death: loadImg(seekerDeathUrl),
    },
    dummy: {
      idle: loadImg(dummyIdleUrl),
      hit: loadImg(dummyHitUrl),
      breaking: loadImg(dummyBreakingUrl),
    },
    bosses: {
      golem: loadImg(boss1Url),
      necromancer: loadImg(boss2Url),
      ufo: loadImg(boss3Url),
      flyEye: loadImg(boss4Url),
    },
    fx: {
      slash1: loadImg(slashCombo1Url),
      slash2: loadImg(slashCombo2Url),
      slash3: loadImg(slashCombo3Url),
      spinSlash: loadImg(slashSimple3Url),
      charge: loadImg(chargeFxUrl),
    },
  };
}
