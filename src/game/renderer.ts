import type { GameAssetBundle } from './assets';
import { BOSS_DATA, GROUND_Y, LOGICAL_HEIGHT, TRAINING_ZONE } from './data';
import { getLang, getStationText, t } from './i18n';
import type {
  Boss,
  FloatingText,
  HubStation,
  Minion,
  Particle,
  Platform,
  Player,
  Projectile,
  Realm,
  SlashEffect,
  TrainingDummy,
  WeaponType,
} from './types';

export interface RenderContextState {
  isHub: boolean;
  worldWidth: number;
  realm: Realm | 'HUB';
  platforms: Platform[];
  stations: HubStation[];
  nearbyStationId: string | null;
  player: Player;
  activeWeapon: WeaponType;
  dummy: TrainingDummy | null;
  boss: Boss | null;
  minions: Minion[];
  projectiles: Projectile[];
  slashes: SlashEffect[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  hitFlashOverlay: number;
  debugEnabled: boolean;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  assets: GameAssetBundle,
  state: RenderContextState
): void {
  const scale = viewHeight / LOGICAL_HEIGHT;
  const logicalViewW = viewWidth / scale;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;

  // 1. Backdrop per realm
  drawBackdrop(ctx, logicalViewW, LOGICAL_HEIGHT, assets, state.realm, state.cameraX, state.worldWidth, state.time);

  ctx.save();
  ctx.translate(-Math.floor(state.cameraX) + state.shakeX, Math.floor(state.cameraY) + state.shakeY);

  // 2. Hub zone backdrop markers & ground floor
  if (state.isHub) {
    drawTrainingZoneBounds(ctx, state.time);
    drawHubStations(ctx, state.stations, state.nearbyStationId, state.dummy, state.time);
  }

  drawGround(ctx, state.worldWidth, state.realm);

  // 3. Platforms & Climbable walls (C1–C3 in Hub, disappearing platforms in Boss 4)
  for (const plat of state.platforms) {
    drawPlatform(ctx, plat, state.time);
  }

  // 4. Training Dummy (Hub)
  if (state.dummy) {
    drawTrainingDummy(ctx, state.dummy, assets, state.time);
  }

  // 5. Minions (Boss 2 Pháp Sư Quạ)
  for (const m of state.minions) {
    drawMinion(ctx, m, state.time);
  }

  // 6. Boss (with telegraph color + hidden Break Bar cracks)
  if (state.boss) {
    drawBoss(ctx, state.boss, assets, state.time);
  }

  // 7. Player (2-layer sprite: shared Seeker Void body + weapon overlay)
  drawPlayer(ctx, state.player, state.activeWeapon, assets, state.time);

  // 8. Projectiles / FallingRock / Shockwave
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, assets, state.time);
  }

  // 9. SlashFX
  for (const slash of state.slashes) {
    drawSlashEffect(ctx, slash, state.player, assets);
  }

  // 10. Particles
  for (const p of state.particles) {
    drawParticle(ctx, p);
  }

  // 11. Floating texts (damage numbers only when debug enabled or system cues!)
  for (const ft of state.floatingTexts) {
    drawFloatingText(ctx, ft);
  }

  // 12. Debug Hitbox/Hurtbox overlay (SD 17.1)
  if (state.debugEnabled) {
    drawDebugBoxes(ctx, state);
  }

  ctx.restore();

  // Screen hurt vignette
  if (state.hitFlashOverlay > 0) {
    ctx.fillStyle = `rgba(220, 65, 55, ${Math.min(0.32, state.hitFlashOverlay * 0.35)})`;
    ctx.fillRect(0, 0, logicalViewW, LOGICAL_HEIGHT);
  }

  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  assets: GameAssetBundle,
  realm: Realm | 'HUB',
  cameraX: number,
  worldWidth: number,
  time: number
): void {
  if (realm === 'CYBER' || realm === 'VOID') {
    const back = assets.bg.spaceBack;
    if (back.ready) {
      ctx.drawImage(back.img, 0, 0, viewW, viewH);
    } else {
      ctx.fillStyle = realm === 'VOID' ? '#090910' : '#08182e';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    const stars = assets.bg.spaceStars;
    if (stars.ready) {
      const tileW = (viewH / 160) * 272;
      const offset = -((cameraX * 0.14 + time * 4) % tileW);
      for (let x = offset; x < viewW; x += tileW) {
        ctx.drawImage(stars.img, Math.floor(x), 0, Math.ceil(tileW) + 1, viewH);
      }
    }
    if (realm === 'CYBER') {
      const big = assets.bg.planetBig;
      if (big.ready) ctx.drawImage(big.img, Math.floor(viewW * 0.18 - cameraX * 0.08), 110, 172, 172);
      const a1 = assets.bg.asteroid1;
      if (a1.ready) ctx.drawImage(a1.img, Math.floor(viewW * 0.65 - cameraX * 0.15), Math.floor(210 + Math.sin(time * 0.7) * 8), 96, 81);
    } else {
      // Void realm: stark high-contrast monochrome tint per Art Style & VFX GDD 1.5
      ctx.fillStyle = 'rgba(8, 8, 14, 0.55)';
      ctx.fillRect(0, 0, viewW, viewH);
      const ring = assets.bg.planetSmall;
      if (ring.ready) {
        ctx.globalAlpha = 0.55;
        ctx.drawImage(ring.img, Math.floor(viewW * 0.5 - 64), 130, 128, 128);
        ctx.globalAlpha = 1;
      }
    }
    return;
  }

  const entry = realm === 'HUB' ? assets.bg.hub : assets.bg.fallenKingdom;
  if (entry.ready) {
    const aspect = entry.img.naturalWidth / Math.max(1, entry.img.naturalHeight);
    const drawH = viewH;
    const drawW = Math.max(viewW + 160, drawH * aspect);
    const maxShift = Math.max(0, drawW - viewW);
    const maxCam = Math.max(1, worldWidth - viewW);
    const progress = Math.max(0, Math.min(1, cameraX / maxCam));
    ctx.drawImage(entry.img, Math.floor(-progress * maxShift * 0.7), 0, Math.ceil(drawW), Math.ceil(drawH));
  } else {
    ctx.fillStyle = '#1e2830';
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Realm color grading matching Art Style & VFX GDD 1.5
  if (realm === 'ELEMENT') {
    ctx.fillStyle = 'rgba(210, 140, 60, 0.12)';
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (realm === 'CHAOS') {
    ctx.fillStyle = 'rgba(95, 16, 22, 0.42)';
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Ground contrast scrim
  const scrim = ctx.createLinearGradient(0, 0, 0, viewH);
  scrim.addColorStop(0, 'rgba(10, 15, 22, 0.34)');
  scrim.addColorStop(0.55, 'rgba(10, 15, 22, 0.16)');
  scrim.addColorStop(1, 'rgba(8, 12, 16, 0.5)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawTrainingZoneBounds(ctx: CanvasRenderingContext2D, time: number): void {
  const { x1, x2 } = TRAINING_ZONE;
  ctx.save();
  // Subtle sanctuary floor glow inside TrainingZone
  ctx.fillStyle = 'rgba(229, 169, 60, 0.055)';
  ctx.fillRect(x1, GROUND_Y - 260, x2 - x1, 260);
  // Boundary marker posts
  ctx.strokeStyle = `rgba(229, 169, 60, ${0.42 + 0.12 * Math.sin(time * 2)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x1, GROUND_Y - 260);
  ctx.lineTo(x1, GROUND_Y);
  ctx.moveTo(x2, GROUND_Y - 260);
  ctx.lineTo(x2, GROUND_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(22, 27, 34, 0.85)';
  ctx.fillRect((x1 + x2) / 2 - 120, GROUND_Y - 318, 240, 26);
  ctx.strokeStyle = '#8b949e';
  ctx.lineWidth = 1;
  ctx.strokeRect((x1 + x2) / 2 - 120, GROUND_Y - 318, 240, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5a93c';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(t(getLang()).trainingBanner, (x1 + x2) / 2, GROUND_Y - 301);
  ctx.restore();
}

function drawHubStations(
  ctx: CanvasRenderingContext2D,
  stations: HubStation[],
  nearbyId: string | null,
  dummy: TrainingDummy | null,
  time: number
): void {
  for (const s of stations) {
    const isNear = s.id === nearbyId;
    const y = GROUND_Y;
    ctx.save();

    if (s.comingSoon) {
      // Wooden "Sắp mở" placeholder signpost
      ctx.fillStyle = '#2c2520';
      ctx.fillRect(s.x - 4, y - 62, 8, 62);
      ctx.fillStyle = '#161b22';
      ctx.strokeStyle = '#8b949e';
      ctx.lineWidth = 1.5;
      ctx.fillRect(s.x - 52, y - 92, 104, 34);
      ctx.strokeRect(s.x - 52, y - 92, 104, 34);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const stText = getStationText(s, getLang());
      ctx.fillText(stText.label, s.x, y - 77);
      ctx.fillStyle = '#8b949e';
      ctx.font = '400 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(t(getLang()).comingSoon, s.x, y - 64);
    } else if (s.id === 'CHEST') {
      // Treasure Chest + key hint board
      ctx.fillStyle = '#3d2817';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#8b949e';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 24, y - 34, 48, 34);
      ctx.strokeRect(s.x - 24, y - 34, 48, 34);
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(s.x - 24, y - 22, 48, 4);
      ctx.fillRect(s.x - 5, y - 25, 10, 10);

      // Key guide sign next to chest
      ctx.fillStyle = '#161b22';
      ctx.strokeStyle = '#8b949e';
      ctx.lineWidth = 1.2;
      ctx.fillRect(s.x - 74, y - 82, 54, 48);
      ctx.strokeRect(s.x - 74, y - 82, 54, 48);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e5a93c';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('A/D', s.x - 47, y - 67);
      ctx.fillText('SPACE', s.x - 47, y - 55);
      ctx.fillText('J/K/F', s.x - 47, y - 43);
    } else if (s.id === 'DUMMY_SWITCH') {
      const on = Boolean(dummy?.attackEnabled);
      ctx.fillStyle = '#262e3a';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#8b949e';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 10, y - 54, 20, 54);
      ctx.strokeRect(s.x - 10, y - 54, 20, 54);
      // Lever arm
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x, y - 40);
      ctx.lineTo(s.x + (on ? 14 : -14), y - 62);
      ctx.stroke();
      // Status lamp
      ctx.fillStyle = on ? '#f25f5c' : '#4ade80';
      ctx.shadowColor = on ? '#f25f5c' : '#4ade80';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.x, y - 70, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (s.id === 'BLACKSMITH') {
      // Atmospheric forge light aura
      const flick = 0.85 + 0.15 * Math.sin(time * 9.5) + 0.08 * Math.cos(time * 15.2);
      const glow = ctx.createRadialGradient(s.x - 16, y - 34, 4, s.x - 16, y - 34, 92 * flick);
      glow.addColorStop(0, 'rgba(255, 166, 62, 0.42)');
      glow.addColorStop(0.5, 'rgba(229, 108, 36, 0.16)');
      glow.addColorStop(1, 'rgba(229, 108, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x - 16, y - 34, 92 * flick, 0, Math.PI * 2);
      ctx.fill();

      // Rising warm chimney smoke puffs
      for (let i = 0; i < 3; i += 1) {
        const t = ((time * 0.55 + i * 0.33) % 1);
        const sx = s.x - 24 + Math.sin(time * 2 + i * 2) * 8 + t * 14;
        const sy = y - 146 - t * 44;
        ctx.fillStyle = `rgba(180, 190, 204, ${(1 - t) * 0.24})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 6 + t * 9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rear stone chimney stack
      ctx.fillStyle = '#333b45';
      ctx.strokeStyle = '#1c2128';
      ctx.lineWidth = 1.5;
      ctx.fillRect(s.x - 42, y - 146, 36, 62);
      ctx.strokeRect(s.x - 42, y - 146, 36, 62);
      // Chimney cap
      ctx.fillStyle = '#252b34';
      ctx.fillRect(s.x - 46, y - 150, 44, 8);
      // Mortar stone lines
      ctx.fillStyle = 'rgba(12, 16, 22, 0.45)';
      ctx.fillRect(s.x - 42, y - 130, 36, 2);
      ctx.fillRect(s.x - 42, y - 114, 36, 2);
      ctx.fillRect(s.x - 24, y - 146, 2, 16);
      ctx.fillRect(s.x - 32, y - 130, 2, 16);
      ctx.fillRect(s.x - 16, y - 114, 2, 16);

      // Wooden shed posts (behind roof)
      ctx.fillStyle = '#4a301c';
      ctx.fillRect(s.x - 56, y - 92, 7, 92);
      ctx.fillRect(s.x + 50, y - 92, 7, 92);

      // Main brick & stone furnace body
      ctx.fillStyle = '#3b3332';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#665c59';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 46, y - 78, 60, 78);
      ctx.strokeRect(s.x - 46, y - 78, 60, 78);
      // Brick courses on furnace
      ctx.fillStyle = '#4b3f3d';
      ctx.fillRect(s.x - 43, y - 74, 22, 10);
      ctx.fillRect(s.x - 18, y - 74, 28, 10);
      ctx.fillRect(s.x - 43, y - 61, 14, 10);
      ctx.fillRect(s.x - 26, y - 61, 24, 10);
      ctx.fillRect(s.x + 1, y - 61, 10, 10);
      ctx.fillRect(s.x - 43, y - 48, 8, 10);
      ctx.fillRect(s.x + 2, y - 48, 9, 10);

      // Arched furnace mouth & glowing coals
      ctx.fillStyle = '#18100d';
      ctx.beginPath();
      ctx.moveTo(s.x - 35, y - 18);
      ctx.lineTo(s.x - 35, y - 36);
      ctx.arc(s.x - 16, y - 36, 19, Math.PI, 0);
      ctx.lineTo(s.x + 3, y - 18);
      ctx.closePath();
      ctx.fill();
      // Glowing rim
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.55 + 0.25 * flick})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Layered animated flame core
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(s.x - 16, y - 24, 14, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(s.x - 16, y - 23, 10 * flick, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(s.x - 16, y - 21, 5.5 * flick, Math.PI, 0);
      ctx.fill();

      // Floating embers
      for (let i = 0; i < 4; i += 1) {
        const et = ((time * 1.4 + i * 0.27) % 1);
        const ex = s.x - 24 + ((i * 11) % 20) + Math.sin(time * 7 + i * 3) * 4;
        const ey = y - 26 - et * 36;
        ctx.fillStyle = `rgba(253, 224, 71, ${1 - et})`;
        ctx.fillRect(ex, ey, 2.5, 2.5);
      }

      // Stone hearth ledge
      ctx.fillStyle = '#4f4a48';
      ctx.fillRect(s.x - 49, y - 19, 66, 7);
      ctx.fillStyle = '#6c6662';
      ctx.fillRect(s.x - 49, y - 19, 66, 2);

      // Sloped timber shingle roof awning
      ctx.fillStyle = '#3b2416';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#24150c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x - 66, y - 86);
      ctx.lineTo(s.x - 54, y - 108);
      ctx.lineTo(s.x + 56, y - 108);
      ctx.lineTo(s.x + 68, y - 86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Roof plank ridges & warm underside edge
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(s.x - 62, y - 92, 126, 5);
      ctx.fillStyle = '#7c4f2d';
      ctx.fillRect(s.x - 52, y - 106, 106, 4);

      // Small hanging wrought-iron sword sign
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x + 53, y - 86);
      ctx.lineTo(s.x + 53, y - 74);
      ctx.stroke();
      ctx.fillStyle = '#1f2630';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#8b949e';
      ctx.lineWidth = 1.2;
      ctx.fillRect(s.x + 43, y - 74, 20, 22);
      ctx.strokeRect(s.x + 43, y - 74, 20, 22);
      // Tiny anvil/hammer emblem
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(s.x + 48, y - 64, 10, 4);
      ctx.fillRect(s.x + 51, y - 60, 4, 4);

      // Quenching wooden water barrel
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(s.x - 64, y - 28, 18, 28);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(s.x - 62, y - 28, 14, 3);
      ctx.fillStyle = '#334155';
      ctx.fillRect(s.x - 65, y - 22, 20, 3);
      ctx.fillRect(s.x - 65, y - 10, 20, 3);

      // Wooden anvil stump
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(s.x + 22, y - 18, 22, 18);
      ctx.fillStyle = '#472c18';
      ctx.fillRect(s.x + 26, y - 18, 3, 18);
      ctx.fillRect(s.x + 35, y - 18, 3, 18);

      // Forged iron anvil (horn + face + base)
      ctx.fillStyle = '#475569';
      ctx.fillRect(s.x + 20, y - 24, 26, 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(s.x + 17, y - 33, 30, 9);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(s.x + 17, y - 33, 30, 2.5);
      // Anvil horn pointing left toward furnace
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(s.x + 17, y - 33);
      ctx.lineTo(s.x + 9, y - 28);
      ctx.lineTo(s.x + 17, y - 24);
      ctx.closePath();
      ctx.fill();

      // Heated red-hot steel blade resting on anvil
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(s.x + 21, y - 36, 20, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(s.x + 25, y - 35.5, 10, 1.5);
      // Smithing hammer leaning on anvil
      ctx.fillStyle = '#7c4f2d';
      ctx.fillRect(s.x + 41, y - 47, 3, 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(s.x + 37, y - 50, 11, 5);
    } else if (s.id === 'QUEST_BOARD' || s.id === 'BESTIARY') {
      ctx.fillStyle = '#332920';
      ctx.fillRect(s.x - 36, y - 74, 6, 74);
      ctx.fillRect(s.x + 30, y - 74, 6, 74);
      ctx.fillStyle = s.id === 'QUEST_BOARD' ? '#1f2530' : '#251e2c';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#8b949e';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 42, y - 98, 84, 54);
      ctx.strokeRect(s.x - 42, y - 98, 84, 54);
      // Pinned parchments
      ctx.fillStyle = s.id === 'QUEST_BOARD' ? '#e5a93c' : '#7dd3fc';
      ctx.fillRect(s.x - 30, y - 88, 22, 26);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(s.x + 4, y - 88, 24, 20);
      ctx.fillRect(s.x - 10, y - 62, 26, 12);
    } else if (s.id === 'PORTAL') {
      const cy = y - 86;
      const pulse = 1 + 0.06 * Math.sin(time * 3.4);
      ctx.fillStyle = '#1b222a';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#5ce1e6';
      ctx.lineWidth = 2.5;
      ctx.fillRect(s.x - 54, y - 160, 16, 160);
      ctx.strokeRect(s.x - 54, y - 160, 16, 160);
      ctx.fillRect(s.x + 38, y - 160, 16, 160);
      ctx.strokeRect(s.x + 38, y - 160, 16, 160);
      ctx.fillRect(s.x - 62, y - 172, 124, 16);
      ctx.strokeRect(s.x - 62, y - 172, 124, 16);

      const grad = ctx.createRadialGradient(s.x, cy, 4, s.x, cy, 50 * pulse);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.32, '#5ce1e6');
      grad.addColorStop(0.76, 'rgba(14, 24, 34, 0.88)');
      grad.addColorStop(1, 'rgba(10, 14, 22, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(s.x, cy, 34 * pulse, 64 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Station label plate
    if (!s.comingSoon) {
      const labelY = s.id === 'PORTAL' ? y - 196 : s.id === 'DUMMY_SWITCH' ? y - 96 : y - 118;
      ctx.fillStyle = 'rgba(22, 27, 34, 0.88)';
      ctx.strokeStyle = isNear ? '#e5a93c' : '#3d4756';
      ctx.lineWidth = 1.2;
      ctx.fillRect(s.x - 62, labelY - 14, 124, 22);
      ctx.strokeRect(s.x - 62, labelY - 14, 124, 22);
      ctx.textAlign = 'center';
      ctx.fillStyle = isNear ? '#e5a93c' : '#e2e8f0';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const stText = getStationText(s, getLang());
      const ui = t(getLang());
      const labelText = s.id === 'DUMMY_SWITCH'
        ? `${ui.dummyLabel}: ${dummy?.attackEnabled ? ui.on : ui.off}`
        : stText.label;
      ctx.fillText(labelText, s.x, labelY + 1);
    }

    // [F] Prompt when player is standing inside interaction zone
    if (isNear && s.prompt && !s.comingSoon) {
      const bob = Math.sin(time * 5) * 2.5;
      const py = (s.id === 'PORTAL' ? y - 230 : y - 150) + bob;
      ctx.fillStyle = '#161b22';
      ctx.strokeStyle = '#e5a93c';
      ctx.lineWidth = 1.5;
      ctx.fillRect(s.x - 68, py - 14, 136, 24);
      ctx.strokeRect(s.x - 68, py - 14, 136, 24);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(getStationText(s, getLang()).prompt ?? s.prompt, s.x, py + 2);
    }

    ctx.restore();
  }
}

function drawGround(ctx: CanvasRenderingContext2D, worldWidth: number, realm: Realm | 'HUB'): void {
  const gY = GROUND_Y;
  const topCol = realm === 'CYBER' ? '#1c324e' : realm === 'VOID' ? '#24242c' : realm === 'CHAOS' ? '#312126' : '#2d373d';
  const rimCol = realm === 'CYBER' ? '#7ce868' : realm === 'VOID' ? '#e2e8f0' : realm === 'CHAOS' ? '#d94848' : '#5ce1e6';

  const grad = ctx.createLinearGradient(0, gY, 0, LOGICAL_HEIGHT);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.24, '#181e24');
  grad.addColorStop(1, '#0d1117');
  ctx.fillStyle = grad;
  ctx.fillRect(-100, gY, worldWidth + 200, LOGICAL_HEIGHT - gY + 60);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < worldWidth + 64; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, gY + 2);
    ctx.lineTo(x, gY + 46);
    ctx.stroke();
  }
  ctx.fillStyle = rimCol;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(-100, gY, worldWidth + 200, 3);
  ctx.globalAlpha = 1;

  // Arena walls
  ctx.fillStyle = '#1b222a';
  ctx.fillRect(0, gY - 260, 20, 260);
  ctx.fillRect(worldWidth - 20, gY - 260, 20, 260);
}

function drawPlatform(ctx: CanvasRenderingContext2D, plat: Platform, time: number): void {
  if (plat.style === 'void_temp' && !plat.active) {
    // Faint dashed ghost outline when Void platform is vanished
    ctx.save();
    ctx.strokeStyle = 'rgba(44, 224, 194, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    ctx.restore();
    return;
  }

  ctx.save();
  if (plat.style === 'wood_climb') {
    // Wooden climbable wall with warm timber posts, rungs, and iron straps
    ctx.fillStyle = '#4e311d';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    // Vertical timber grain sides
    ctx.fillStyle = '#6f462a';
    ctx.fillRect(plat.x + 2, plat.y, 6, plat.h);
    ctx.fillRect(plat.x + plat.w - 8, plat.y, 6, plat.h);
    // Subtle dark outer trim + bright wooden grip highlight on climb faces
    ctx.fillStyle = '#2d1b0f';
    ctx.fillRect(plat.x, plat.y, 2, plat.h);
    ctx.fillRect(plat.x + plat.w - 2, plat.y, 2, plat.h);
    ctx.fillStyle = '#b9824f';
    ctx.fillRect(plat.x + 2, plat.y, 2, plat.h);
    ctx.fillRect(plat.x + plat.w - 4, plat.y, 2, plat.h);
    // Horizontal wooden grip rungs with iron nail dots
    for (let ry = plat.y + 14; ry < plat.y + plat.h - 10; ry += 22) {
      ctx.fillStyle = '#2a190e';
      ctx.fillRect(plat.x + 3, ry + 1, plat.w - 6, 5);
      ctx.fillStyle = '#9c683a';
      ctx.fillRect(plat.x + 4, ry, plat.w - 8, 4);
      ctx.fillStyle = '#c4905b';
      ctx.fillRect(plat.x + 4, ry, plat.w - 8, 1.5);
    }
    // Top wooden cap
    ctx.fillStyle = '#7c4f2d';
    ctx.fillRect(plat.x - 2, plat.y, plat.w + 4, 6);
    ctx.fillStyle = '#c4905b';
    ctx.fillRect(plat.x - 2, plat.y, plat.w + 4, 2);
  } else if (plat.style === 'wood') {
    // Rich timber training platform body
    ctx.fillStyle = '#4a2e1a';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    // Horizontal wood planks for tall solid blocks (C1/C2)
    if (plat.h > 28) {
      ctx.fillStyle = '#5d3a21';
      for (let py = plat.y + 12; py < plat.y + plat.h; py += 16) {
        ctx.fillRect(plat.x + 2, py, plat.w - 4, 12);
        ctx.fillStyle = '#331e10';
        ctx.fillRect(plat.x, py + 12, plat.w, 2);
        ctx.fillStyle = '#5d3a21';
      }
      // Side vertical support beams
      ctx.fillStyle = '#3b2415';
      ctx.fillRect(plat.x, plat.y + 8, 10, plat.h - 8);
      ctx.fillRect(plat.x + plat.w - 10, plat.y + 8, 10, plat.h - 8);
      // Cross-brace accent on taller blocks (C2)
      if (plat.h >= 80) {
        ctx.strokeStyle = 'rgba(42, 24, 13, 0.72)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(plat.x + 12, plat.y + 16);
        ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h - 6);
        ctx.moveTo(plat.x + plat.w - 12, plat.y + 16);
        ctx.lineTo(plat.x + 12, plat.y + plat.h - 6);
        ctx.stroke();
      }
    }

    // Top deck plank overhang & bevel highlight
    ctx.fillStyle = '#7c4f2d';
    ctx.fillRect(plat.x - 2, plat.y, plat.w + 4, 10);
    ctx.fillStyle = '#b9824f';
    ctx.fillRect(plat.x - 2, plat.y, plat.w + 4, 3);
    ctx.fillStyle = '#331e10';
    ctx.fillRect(plat.x - 2, plat.y + 10, plat.w + 4, 2);

    // Iron corner nails / rivets
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(plat.x + 4, plat.y + 4, 3, 3);
    ctx.fillRect(plat.x + plat.w - 7, plat.y + 4, 3, 3);
    if (plat.w >= 90) {
      ctx.fillRect(plat.x + Math.floor(plat.w / 2) - 1, plat.y + 4, 3, 3);
    }

    ctx.strokeStyle = '#26160c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  } else if (plat.style === 'climb') {
    // Distinct cyan grip visual convention for climbable walls (SD 11.1)
    ctx.fillStyle = '#1d2b33';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = '#5ce1e6';
    ctx.fillRect(plat.x, plat.y, 4, plat.h);
    ctx.fillRect(plat.x + plat.w - 4, plat.y, 4, plat.h);
    // Horizontal grip rungs
    ctx.fillStyle = 'rgba(92, 225, 230, 0.35)';
    for (let ry = plat.y + 16; ry < plat.y + plat.h - 10; ry += 22) {
      ctx.fillRect(plat.x + 4, ry, plat.w - 8, 3);
    }
  } else if (plat.style === 'astral' || plat.style === 'void_temp') {
    const pulse = 0.55 + 0.35 * Math.sin(time * 3 + plat.x * 0.02);
    ctx.fillStyle = plat.style === 'void_temp' ? '#16282a' : '#142b4a';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = plat.style === 'void_temp' ? `rgba(44, 224, 194, ${pulse})` : '#60a5fa';
    ctx.fillRect(plat.x, plat.y, plat.w, 4);
  } else {
    ctx.fillStyle = '#262e36';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(plat.x, plat.y, plat.w, 3);
    ctx.strokeStyle = 'rgba(229, 169, 60, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  }
  ctx.restore();
}

function drawTrainingDummy(
  ctx: CanvasRenderingContext2D,
  d: TrainingDummy,
  assets: GameAssetBundle,
  time: number
): void {
  const scale = 2.6;
  const dw = 80 * scale;
  const dh = 48 * scale;

  ctx.save();
  // Telegraph ring when dummy attack is ON
  if (d.state === 'TELEGRAPH') {
    ctx.strokeStyle = '#4da8ff'; // xanh = phản đòn được (parry!)
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(d.x, d.y - 54, 46 + Math.sin(time * 28) * 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (d.state === 'ACTIVE') {
    ctx.fillStyle = 'rgba(77, 168, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(d.x + 36, d.y - 54, 52, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.fill();
    ctx.strokeStyle = '#a6d4ff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // Flip dummy horizontally so it faces right toward playerspawn
  ctx.save();
  ctx.translate(Math.floor(d.x), Math.floor(d.y - dh + 16));
  ctx.scale(-1, 1);
  if (d.shakeTimer > 0 && assets.dummy.hit.ready) {
    const frame = Math.min(6, Math.floor((1 - d.shakeTimer / 0.25) * 7));
    ctx.drawImage(assets.dummy.hit.img, frame * 80, 0, 80, 48, -dw / 2, 0, dw, dh);
  } else if (assets.dummy.idle.ready) {
    ctx.drawImage(assets.dummy.idle.img, 0, 0, 80, 48, -dw / 2, 0, dw, dh);
  }
  ctx.restore();

  // Status badge above dummy
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(22, 27, 34, 0.86)';
  ctx.fillRect(d.x - 58, d.y - 144, 116, 20);
  ctx.fillStyle = d.attackEnabled ? '#f25f5c' : '#8b949e';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  const ui = t(getLang());
  ctx.fillText(
    d.attackEnabled ? (d.state === 'TELEGRAPH' ? ui.dummyParryable : ui.dummyAttack) : ui.dummyIdle,
    d.x,
    d.y - 130
  );
  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  weaponType: WeaponType,
  assets: GameAssetBundle,
  time: number
): void {
  const scale = 2.9;

  // Afterimages (dash)
  for (const img of p.afterimages) {
    ctx.save();
    ctx.translate(Math.floor(img.x), Math.floor(img.y));
    ctx.scale(img.facing, 1);
    ctx.globalAlpha = img.alpha * 0.42;
    if (assets.player.run.ready) {
      ctx.drawImage(assets.player.run.img, 0, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
    }
    ctx.restore();
  }

  // Ground shadow
  if (p.grounded) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Charge aura & milestones (Class 2 F2: 1/2/3 rings)
  if (p.state === 'CHARGE_HOLD' && p.chargeTime > 0.08) {
    ctx.save();
    ctx.translate(p.x, p.y - 34);
    const rings = weaponType === 'SPEAR' ? Math.max(1, p.chargeMilestonesReached) : 1;
    for (let r = 0; r < rings; r += 1) {
      ctx.strokeStyle =
        weaponType === 'SWORD'
          ? p.chargeTime >= 1.0
            ? '#60a5fa'
            : '#25b2ff'
          : p.chargeTime >= 1.0
          ? '#e5a93c'
          : '#5ce1e6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32 + r * 12 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Parry barrier shield VFX (Class 1 Skill F2 — wider 96px forward reach matching hitbox)
  const isParryStance = p.state === 'SKILL' && weaponType === 'SWORD' && p.attackFormId === 'skill_f2';
  if (isParryStance || p.parryWindowTimer > 0) {
    const activeGlow = p.parryWindowTimer > 0;
    const pulse = Math.sin(time * 36) * 3.5;
    ctx.save();
    ctx.translate(p.x + p.facing * 38, p.y - 36);
    ctx.scale(p.facing, 1);

    // Wide radiant cyan shield dome extending ~96px ahead of player
    ctx.shadowColor = '#4da8ff';
    ctx.shadowBlur = activeGlow ? 24 : 10;
    ctx.fillStyle = activeGlow ? 'rgba(92, 225, 230, 0.24)' : 'rgba(92, 225, 230, 0.1)';
    ctx.beginPath();
    ctx.arc(-2, 0, 58 + pulse, -Math.PI * 0.56, Math.PI * 0.56);
    ctx.fill();

    ctx.strokeStyle = activeGlow ? '#b8f5ff' : '#4da8ff';
    ctx.lineWidth = activeGlow ? 6 : 3;
    ctx.beginPath();
    ctx.arc(-2, 0, 56 + pulse, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    // Inner bright counter-crest chevron
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = activeGlow ? 3.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(12, -44);
    ctx.lineTo(28 + pulse * 0.5, 0);
    ctx.lineTo(12, 44);
    ctx.stroke();

    // Shimmer diamond glint at shield apex
    if (activeGlow) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(32, -10);
      ctx.lineTo(40, 0);
      ctx.lineTo(32, 10);
      ctx.lineTo(24, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Heal channel aura with rising glow
  if (p.state === 'HEAL') {
    ctx.save();
    ctx.translate(p.x, p.y - 34);
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(time * 20) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7ce868';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30 + Math.sin(time * 18) * 3, 0, Math.PI * 2);
    ctx.stroke();
    // Plus emblem above character head
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(-3, -52, 6, 14);
    ctx.fillRect(-7, -48, 14, 6);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.floor(p.x), Math.floor(p.y));
  ctx.scale(p.facing, 1);

  if (p.invulnTimer > 0 && p.dashTimer <= 0 && Math.floor(time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // LAYER 1: Shared Seeker Void body sprite (all 3 classes share body!)
  const isPogoAttack = (p.state === 'ATTACK' || p.state === 'SKILL') && p.attackAimDown;
  const isUpAttack = p.state === 'ATTACK' && p.attackAimUp;
  if (isParryStance) {
    // Dedicated guard pose during Sword Parry F2 (no wild Attack1 slash!)
    if (assets.player.idle.ready) {
      const frame = Math.floor(time * 8) % 24;
      ctx.drawImage(assets.player.idle.img, frame * 30, 0, 30, 30, -14 * scale, -26 * scale, 30 * scale, 30 * scale);
    }
  } else if (isPogoAttack || isUpAttack) {
    // Dedicated pose during downward Pogo or upward W+J slash (no horizontal green slash!)
    if (p.grounded && assets.player.idle.ready) {
      const frame = Math.floor(time * 10) % 24;
      ctx.drawImage(assets.player.idle.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
    } else if (assets.player.jumpFall.ready) {
      const frame = p.vy < 0 ? 6 : 18;
      ctx.drawImage(assets.player.jumpFall.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
    }
  } else if (p.state === 'ATTACK' || p.state === 'SKILL' || p.state === 'ULTIMATE') {
    if (weaponType === 'SPEAR' || weaponType === 'CROSSBOW') {
      // Spear & Crossbow use pure body pose + weapon layer (no baked blue sword slash from Attack1 sheet!)
      if ((!p.grounded || p.attackDiveThrust) && assets.player.jumpFall.ready) {
        const frame = p.vy < 0 ? 6 : 18;
        ctx.drawImage(assets.player.jumpFall.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
      } else if ((p.attackImpulseTimer > 0 || Math.abs(p.vx) > 60) && assets.player.run.ready) {
        const frame = Math.floor(p.animTime * 18) % 10;
        ctx.drawImage(assets.player.run.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
      } else if (assets.player.idle.ready) {
        const frame = Math.floor(time * 10) % 24;
        ctx.drawImage(assets.player.idle.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
      }
    } else if (assets.player.attack.ready) {
      const progress = Math.max(0, Math.min(0.999, 1 - p.stateTimer / Math.max(0.05, p.attackDuration)));
      const frame = Math.floor(progress * 8);
      ctx.drawImage(
        assets.player.attack.recolored ?? assets.player.attack.img,
        frame * 90,
        0,
        90,
        50,
        -34 * scale,
        -39 * scale,
        90 * scale,
        50 * scale
      );
    }
  } else if (p.state === 'DEAD' && assets.player.death.ready) {
    const frame = Math.min(19, Math.floor(p.animTime * 12));
    ctx.drawImage(assets.player.death.img, frame * 40, 0, 40, 50, -20 * scale, -44 * scale, 40 * scale, 50 * scale);
  } else if (p.state === 'HURT' && assets.player.hurt.ready) {
    const frame = Math.min(8, Math.floor((1 - p.hurtTimer / 0.25) * 9));
    ctx.drawImage(assets.player.hurt.img, frame * 55, 0, 55, 80, -27 * scale, -64 * scale, 55 * scale, 80 * scale);
  } else if ((p.state === 'JUMP_FALL' || p.state === 'DOUBLE_JUMP' || p.state === 'WALL') && assets.player.jumpFall.ready) {
    const frame = p.vy < 0 ? Math.floor(p.animTime * 14) % 14 : 14 + (Math.floor(p.animTime * 14) % 14);
    ctx.drawImage(assets.player.jumpFall.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
  } else if ((p.state === 'DASH' || Math.abs(p.vx) > 22) && assets.player.run.ready) {
    const frame = Math.floor(p.animTime * (p.state === 'DASH' ? 22 : 14)) % 10;
    ctx.drawImage(assets.player.run.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
  } else if (assets.player.idle.ready) {
    const frame = Math.floor(p.animTime * 10) % 24;
    ctx.drawImage(assets.player.idle.img, frame * 30, 0, 30, 30, -15 * scale, -26 * scale, 30 * scale, 30 * scale);
  }

  // LAYER 2: Weapon layer anchored to hand (Monster Hunter style 2-layer separation!)
  drawWeaponLayer(ctx, p, weaponType, isParryStance, isPogoAttack, isUpAttack);

  ctx.restore();
}

function drawWeaponLayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  weaponType: WeaponType,
  isParryStance: boolean,
  isPogoAttack: boolean,
  isUpAttack: boolean
): void {
  const attacking = p.state === 'ATTACK' || p.state === 'SKILL' || p.state === 'ULTIMATE';
  ctx.save();
  ctx.translate(8, -32);

  if (weaponType === 'SWORD') {
    if (isParryStance) {
      // Raised vertical glowing shield blade in front of player
      ctx.translate(14, 0);
      ctx.rotate(-Math.PI / 2);
      ctx.shadowColor = '#7dd3fc';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(-16, -4, 38, 7);
      ctx.fillStyle = '#4da8ff';
      ctx.fillRect(-12, -2, 30, 3);
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(-18, -9, 5, 18);
    } else if (isPogoAttack) {
      // Downward-pointing sword blade aligned to exact center & bottom of pogo hitbox (y = p.y + 60)
      ctx.translate(-8, 12);
      ctx.rotate(Math.PI / 2);
      ctx.shadowColor = '#25b2ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, -3.5, 58, 7);
      ctx.fillStyle = '#25b2ff';
      ctx.fillRect(6, -1.5, 46, 3);
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(-3, -8, 5, 16);
      ctx.shadowBlur = 0;
    } else if (isUpAttack) {
      // Upward-pointing sword blade aligned to overhead W+J slash
      ctx.translate(-8, -16);
      ctx.rotate(-Math.PI / 2);
      ctx.shadowColor = '#25b2ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, -3.5, 62, 7);
      ctx.fillStyle = '#25b2ff';
      ctx.fillRect(6, -1.5, 50, 3);
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(-3, -8, 5, 16);
      ctx.shadowBlur = 0;
    } else if (!attacking) {
      ctx.rotate(p.aimUp ? -1.35 : -0.6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, -3, 30, 5);
      ctx.fillStyle = '#25b2ff';
      ctx.fillRect(3, -1, 24, 2);
      ctx.fillStyle = '#e5a93c';
      ctx.fillRect(-3, -7, 4, 14);
    }
  } else if (weaponType === 'SPEAR') {
    if (p.attackIsSpin) {
      // Rapidly spin the spear horizontally around the player center
      const elapsed = Math.max(0, p.attackDuration - p.stateTimer);
      const totalTurns = p.attackSpinTicksTotal > 1 ? p.attackSpinTicksTotal : 1;
      const spinAngle = (elapsed / Math.max(0.08, p.attackDuration)) * Math.PI * 2 * totalTurns;
      ctx.translate(-8, -4);
      ctx.rotate(spinAngle);
      ctx.shadowColor = '#e5a93c';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#6b4f3a';
      ctx.fillRect(-38, -2, 86, 4);
      ctx.fillStyle = '#f5c451';
      ctx.beginPath();
      ctx.moveTo(48, -6);
      ctx.lineTo(72, 0);
      ctx.lineTo(48, 6);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      const thrust = attacking ? 30 : 0;
      const spearAngle = isUpAttack
        ? -Math.PI / 2
        : p.attackDiveThrust || (attacking && p.attackAimDown)
        ? Math.PI / 4
        : attacking
        ? 0
        : p.aimUp
        ? -1.25
        : -0.35;
      ctx.rotate(spearAngle);
      ctx.fillStyle = '#6b4f3a';
      ctx.fillRect(-18 + thrust, -2, 70, 4);
      ctx.fillStyle = '#e5a93c';
      ctx.beginPath();
      ctx.moveTo(52 + thrust, -6);
      ctx.lineTo(72 + thrust, 0);
      ctx.lineTo(52 + thrust, 6);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Nỏ (compact crossbow with green bolt charge glint, aims straight up/down/forward)
    ctx.rotate(p.aimDown ? Math.PI / 2 : p.aimUp ? -Math.PI / 2 : 0);
    ctx.fillStyle = '#5b3d28';
    ctx.fillRect(0, -4, 22, 6);
    ctx.fillStyle = '#7ce868';
    ctx.fillRect(16, -11, 4, 20);
    if (p.arrowAmmo > 0) {
      ctx.fillStyle = '#d9ffcb';
      ctx.fillRect(12, -2, 18, 2);
    }
  }

  ctx.restore();
}

function drawMinion(ctx: CanvasRenderingContext2D, m: Minion, time: number): void {
  const wing = Math.sin(time * 18 + m.bobPhase) * 9;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : '#1b1620';
  ctx.strokeStyle = '#d94848';
  ctx.lineWidth = 2;
  // Wings
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-22, -10 + wing);
  ctx.lineTo(-14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(22, -10 + wing);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Body + red eyes
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6b6b';
  ctx.fillRect(-4, -3, 3, 3);
  ctx.fillRect(2, -3, 3, 3);
  ctx.restore();
}

function drawBoss(
  ctx: CanvasRenderingContext2D,
  b: Boss,
  assets: GameAssetBundle,
  time: number
): void {
  const def = BOSS_DATA[b.id];
  ctx.save();
  ctx.globalAlpha = b.state === 'DEAD' ? Math.max(0, 1 - b.deathTimer / 1.4) : 1;
  if (b.state === 'TELEPORT_OUT' || b.state === 'TELEPORT_IN') {
    const ratio = b.state === 'TELEPORT_OUT' ? Math.max(0.08, b.stateTimer / 0.35) : Math.min(1, 1 - b.stateTimer / 0.35);
    ctx.globalAlpha *= ratio;
    // Spatial distortion telegraph for Fly Eyes ("nhìn chỗ không gian méo đi")
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y - b.h * 0.5, 42, 62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Telegraph colors from Art Style & VFX (vàng = thường, đỏ = không đỡ được, xanh = phản đòn được)
  if (b.state === 'TELEGRAPH') {
    const col = b.telegraphType === 'RED' ? '#f25f5c' : b.telegraphType === 'BLUE' ? '#4da8ff' : '#f5c451';
    const pulse = 0.6 + 0.4 * Math.sin(time * 30);
    ctx.save();
    ctx.translate(b.x, b.y - b.h * 0.5);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(b.w, b.h) * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    // Crisp text badge for color-blind accessibility
    ctx.fillStyle = col;
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      b.telegraphType === 'RED' ? '!' : b.telegraphType === 'BLUE' ? 'PARRY' : '•',
      0,
      -Math.max(b.w, b.h) * 0.72
    );
    ctx.restore();
  }

  // Hidden Break Bar visual cue (cracks/glow intensity on boss!)
  if (def.breakEnabled && b.breakMax > 0 && b.state !== 'DEAD') {
    const ratio = Math.min(1, b.breakValue / b.breakMax);
    if (ratio > 0.25 || b.breakState === 'STAGGERED') {
      ctx.save();
      ctx.translate(b.x, b.y - b.h * 0.5);
      ctx.strokeStyle = b.breakState === 'STAGGERED' ? '#fde68a' : `rgba(229, 169, 60, ${ratio * 0.85})`;
      ctx.lineWidth = b.breakState === 'STAGGERED' ? 3 : 2;
      const crackCount = b.breakState === 'STAGGERED' ? 5 : Math.ceil(ratio * 4);
      for (let i = 0; i < crackCount; i += 1) {
        const a = (Math.PI * 2 * i) / crackCount + (b.breakState === 'STAGGERED' ? time * 3 : 0);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a) * (34 + ratio * 22), Math.sin(a) * (34 + ratio * 22));
        ctx.stroke();
      }
      if (b.breakState === 'STAGGERED') {
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('STAGGER!', 0, -b.h * 0.65);
      }
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(Math.floor(b.x), Math.floor(b.y));
  ctx.scale(b.facing, 1);
  if (b.hitFlash > 0) ctx.filter = 'brightness(2.3) contrast(1.2)';

  if (b.id === 'boss_1' && assets.bosses.golem.ready) {
    let row = 0;
    let maxFrames = 4;
    let fps = 7;
    if (b.state === 'DEAD') { row = 7; maxFrames = 10; fps = 9; }
    else if (b.state === 'STAGGERED') { row = 5; maxFrames = 7; fps = 8; }
    else if (b.state === 'TELEGRAPH') { row = 1; maxFrames = 8; fps = 12; }
    else if (b.state === 'ACTIVE') { row = b.currentMoveId === 'slam' ? 4 : 2; maxFrames = b.currentMoveId === 'slam' ? 7 : 9; fps = 14; }
    else if (Math.abs(b.vx) > 20) { row = 6; maxFrames = 10; fps = 10; }
    const frame = b.state === 'DEAD' ? Math.min(maxFrames - 1, Math.floor(b.deathTimer * fps)) : Math.floor(b.animTime * fps) % maxFrames;
    const s = 2.6;
    ctx.drawImage(assets.bosses.golem.img, frame * 100, row * 100, 100, 100, -50 * s, -75 * s, 100 * s, 100 * s);
  } else if (b.id === 'boss_2' && assets.bosses.necromancer.ready) {
    let row = 0;
    let maxFrames = 8;
    let fps = 8;
    if (b.state === 'DEAD') { row = 6; maxFrames = 9; fps = 8; }
    else if (b.hitFlash > 0) { row = 5; maxFrames = 5; fps = 12; }
    else if (b.state === 'TELEGRAPH') { row = 2; maxFrames = 13; fps = 14; }
    else if (b.state === 'ACTIVE') { row = b.currentMoveId === 'summon' ? 4 : 3; maxFrames = b.currentMoveId === 'summon' ? 17 : 13; fps = 15; }
    else if (Math.abs(b.vx) > 20) { row = 1; maxFrames = 8; fps = 10; }
    const frame = b.state === 'DEAD' ? Math.min(maxFrames - 1, Math.floor(b.deathTimer * fps)) : Math.floor(b.animTime * fps) % maxFrames;
    const s = 1.68;
    ctx.drawImage(assets.bosses.necromancer.img, frame * 160, row * 128, 160, 128, -80 * s, -104 * s, 160 * s, 128 * s);
  } else if (b.id === 'boss_3' && assets.bosses.ufo.ready) {
    const frame = b.state === 'ACTIVE' || b.state === 'TELEGRAPH' ? 1 + (Math.floor(time * 10) % 2) : Math.floor(time * 5) % 3;
    const hover = Math.sin(time * 3.8) * 6;
    const s = 2.05;
    ctx.drawImage(assets.bosses.ufo.img, frame * 66, 0, 66, 49, -33 * s, -44 * s + hover, 66 * s, 49 * s);
  } else if (b.id === 'boss_4' && assets.bosses.flyEye.ready) {
    const hover = Math.sin(time * 3.4) * 7;
    const s = 2.65;
    ctx.drawImage(assets.bosses.flyEye.img, 0, 0, 48, 48, -24 * s, -42 * s + hover, 48 * s, 48 * s);
  }
  ctx.restore();

  // Boss 4 optic beam
  if (b.id === 'boss_4' && (b.beamActive || (b.state === 'TELEGRAPH' && b.currentMoveId === 'optic_beam'))) {
    const ox = b.x;
    const oy = b.y - b.h * 0.48;
    const ex = ox + Math.cos(b.beamAngle) * 1100;
    const ey = oy + Math.sin(b.beamAngle) * 1100;
    ctx.save();
    if (!b.beamActive) {
      ctx.strokeStyle = 'rgba(242, 95, 92, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(44, 224, 194, 0.4)';
      ctx.lineWidth = 32;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, assets: GameAssetBundle, time: number): void {
  ctx.save();
  if ((p.kind === 'VOID_WAVE' || p.kind === 'SPEAR_SPIRAL') && assets.fx.charge.ready) {
    const row = p.kind === 'SPEAR_SPIRAL' ? 0 : 2;
    const frame = Math.min(4, Math.floor((1 - p.life / p.maxLife) * 6));
    const dir = p.vx >= 0 ? 1 : -1;
    const size = p.radius * 3.4;
    ctx.translate(Math.floor(p.x), Math.floor(p.y));
    ctx.scale(-dir, 1);
    ctx.drawImage(assets.fx.charge.img, frame * 64, row * 64, 64, 64, -size * 0.5, -size * 0.5, size, size);
  } else if (p.kind === 'GIANT_ARROW') {
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.shadowColor = '#7ce868';
    ctx.shadowBlur = 18;
    // Outer energy wake
    ctx.fillStyle = 'rgba(124, 232, 104, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-66, -14);
    ctx.lineTo(54, 0);
    ctx.lineTo(-66, 14);
    ctx.lineTo(-48, 0);
    ctx.closePath();
    ctx.fill();
    // Fletching wings
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(-48, -18);
    ctx.lineTo(-22, -4);
    ctx.lineTo(-22, 4);
    ctx.lineTo(-48, 18);
    ctx.lineTo(-38, 0);
    ctx.closePath();
    ctx.fill();
    // Thick glowing shaft
    ctx.fillStyle = '#7ce868';
    ctx.fillRect(-42, -7, 74, 14);
    // Bright white energy core
    ctx.fillStyle = '#f0fff4';
    ctx.fillRect(-34, -3, 62, 6);
    // Giant diamond arrowhead
    ctx.fillStyle = '#7ce868';
    ctx.beginPath();
    ctx.moveTo(22, -20);
    ctx.lineTo(62, 0);
    ctx.lineTo(22, 20);
    ctx.lineTo(30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(28, -9);
    ctx.lineTo(54, 0);
    ctx.lineTo(28, 9);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (p.kind === 'ARROW') {
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.fillStyle = p.color;
    ctx.fillRect(-16, -2, 30, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(14, -5);
    ctx.lineTo(24, 0);
    ctx.lineTo(14, 5);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'ROCK_FALL') {
    const r = p.radius;
    if (p.telegraph && p.telegraph > 0) {
      // Ground shadow telegraph for FallingRock (Art Style & VFX)
      ctx.fillStyle = 'rgba(245, 196, 81, 0.55)';
      ctx.beginPath();
      ctx.ellipse(p.x, GROUND_Y, r * 1.1, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#57534e';
      ctx.strokeStyle = '#e5a93c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.kind === 'SHOCKWAVE') {
    const w = p.w ?? 38;
    const h = p.h ?? 40;
    ctx.fillStyle = p.isUnblockable ? '#f25f5c' : p.color;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y);
    ctx.lineTo(p.x, p.y - h);
    ctx.lineTo(p.x + w / 2, p.y);
    ctx.closePath();
    ctx.fill();
  } else {
    const pulse = 1 + 0.14 * Math.sin(time * 18 + p.x);
    ctx.fillStyle = p.isUnblockable ? '#f25f5c' : p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSlashEffect(
  ctx: CanvasRenderingContext2D,
  s: SlashEffect,
  player: Player,
  assets: GameAssetBundle
): void {
  const drawX = s.followPlayer ? player.x : s.x;
  const drawY = s.followPlayer ? player.y : s.y;
  const t = Math.max(0, Math.min(0.999, 1 - s.life / s.maxLife));

  if (s.kind === 'SPIN') {
    if (s.followPlayer && !player.attackIsSpin) return;
    const sheet = assets.fx.spinSlash;
    if (!sheet.ready) return;
    // SlashFX SimpleCombo3 sheet.png: 4 frames (512x128), ellipse centered near (79, 57) in each 128x128 frame
    const turns = Math.max(1, s.spinTurns ?? 1);
    const turnPhase = (t * turns) % 1;
    const frame = Math.min(3, Math.floor(turnPhase * 4));
    const scale = s.scale ?? 1;
    const sizeX = 278 * scale;
    const sizeY = 236 * scale;
    const anchorX = (79 / 128) * sizeX;
    const anchorY = (57 / 128) * sizeY;

    ctx.save();
    ctx.translate(Math.floor(drawX), Math.floor(drawY - 36));
    // Primary spinning ring
    ctx.save();
    ctx.scale(s.facing * (Math.floor(t * turns * 2) % 2 === 0 ? 1 : -1), 1);
    ctx.drawImage(sheet.img, frame * 128, 0, 128, 128, -anchorX, -anchorY, sizeX, sizeY);
    ctx.restore();
    // Secondary offset echo frame so the spin reads continuously all 360° around the player
    const echoFrame = (frame + 1) % 4;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.scale(-s.facing * (Math.floor(t * turns * 2) % 2 === 0 ? 1 : -1), -0.92);
    ctx.drawImage(sheet.img, echoFrame * 128, 0, 128, 128, -anchorX * 0.96, -anchorY * 0.96, sizeX * 0.96, sizeY * 0.96);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (s.kind === 'THRUST') {
    // Persistent dive-thrust VFX stops immediately when dive ends (never floats on ground)
    if (s.persistentDive && (!player.attackDiveThrust || player.state !== 'ATTACK')) {
      return;
    }
    const scale = s.scale ?? 1;
    const angle = s.angle ?? 0;
    const pulse = Math.sin((1 - s.life / Math.max(0.01, s.maxLife)) * Math.PI * 16) * 6;
    const thrustExt = s.persistentDive
      ? 104 * scale + pulse
      : 48 + Math.sin(Math.min(1, t * 1.35) * Math.PI) * 78 * scale;
    const alpha = s.persistentDive ? 0.96 : Math.max(0, 1 - t * t * 0.95);
    const halfW = s.persistentDive ? 9.5 : (s.heavy ? 11 : 7) * (1 - t * 0.45);
    ctx.save();
    ctx.translate(Math.floor(drawX), Math.floor(drawY - 36));
    ctx.scale(s.facing, 1);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    // Outer golden lance streak
    ctx.fillStyle = '#e5a93c';
    ctx.beginPath();
    ctx.moveTo(4, -halfW);
    ctx.lineTo(thrustExt + 22, 0);
    ctx.lineTo(4, halfW);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();
    // Bright white-gold piercing core
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.moveTo(16, -halfW * 0.46);
    ctx.lineTo(thrustExt + 32, 0);
    ctx.lineTo(16, halfW * 0.46);
    ctx.closePath();
    ctx.fill();
    // Speed lines around shaft
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -halfW - 5);
    ctx.lineTo(thrustExt * 0.72, -halfW * 0.4);
    ctx.moveTo(12, halfW + 5);
    ctx.lineTo(thrustExt * 0.72, halfW * 0.4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (s.kind === 'POGO_ARC' || s.kind === 'UP_ARC') {
    const sheet = assets.fx.slash1;
    if (!sheet.ready) return;
    // Active visible frames are 0..4 (frames 5..6 are empty on SlashFX Combo1 sheet.png)
    const frame = Math.min(4, Math.floor(t * 5));
    const isDown = s.kind === 'POGO_ARC';
    const upReach = s.weaponType === 'SPEAR' ? 156 : 134;
    // Center directly on the exact attack hitbox:
    //   POGO_ARC: x=[p.x-44..p.x+44], y=[p.y-10..p.y+68] -> centerY = p.y + 29
    //   UP_ARC:   x=[p.x-46..p.x+46], y=[p.y-upReach..p.y-34] -> centerY = p.y - (upReach + 34) / 2
    const centerY = isDown ? drawY + 29 : drawY - (upReach + 34) / 2;
    const size = isDown ? 196 : s.weaponType === 'SPEAR' ? 220 : 204;
    // Measured visible crescent centroid inside each 128x128 frame is ~(0.58, 0.41)
    // Sheet's crescent naturally arches upward (∩), so flip Y (-1) for downward Pogo (∪)
    ctx.save();
    ctx.translate(Math.floor(drawX), Math.floor(centerY));
    ctx.scale(s.facing, isDown ? -1 : 1);
    ctx.drawImage(sheet.img, frame * 128, 0, 128, 128, -0.58 * size, -0.41 * size, size, size);
    ctx.restore();
    return;
  }

  const sheet = s.comboStep === 0 ? assets.fx.slash1 : s.comboStep === 1 ? assets.fx.slash2 : assets.fx.slash3;
  const maxFrames = s.comboStep === 0 ? 7 : s.comboStep === 1 ? 6 : 4;
  if (!sheet.ready) return;
  const frame = Math.floor(t * maxFrames);
  const baseSize = s.weaponType === 'SPEAR' ? 196 : s.heavy ? 186 : 154;
  const size = baseSize * (s.scale ?? 1);
  ctx.save();
  ctx.translate(Math.floor(drawX), Math.floor(drawY));
  ctx.scale(s.facing, 1);
  if (s.angle) {
    ctx.rotate(s.angle);
  }
  ctx.drawImage(sheet.img, frame * 128, 0, 128, 128, -size * 0.34, -size * 0.54, size, size);
  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const alpha = Math.max(0, p.life / p.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  if (p.kind === 'RING') {
    const r = p.size * (1 + (1 - alpha) * 2.2);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === 'SPLINTER') {
    ctx.rotate(p.rotation ?? 0);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
  } else {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
  }
  ctx.restore();
}

function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText): void {
  const alpha = Math.max(0, ft.life / ft.maxLife);
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha * 1.4);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(15 * ft.scale)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, ft.x, ft.y);
  ctx.restore();
}

function drawDebugBoxes(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const p = state.player;
  ctx.save();
  ctx.lineWidth = 1.5;
  // Player hurtbox
  ctx.strokeStyle = '#4ade80';
  ctx.strokeRect(p.x - p.w / 2, p.y - p.h, p.w, p.h);
  // Active attack hitbox (supports downward Pogo!)
  if (p.state === 'ATTACK' || p.state === 'SKILL' || p.state === 'ULTIMATE') {
    const isParry = p.state === 'SKILL' && state.activeWeapon === 'SWORD' && p.attackFormId === 'skill_f2';
    const isNoDamageCrossbow = state.activeWeapon === 'CROSSBOW' && (p.state === 'ATTACK' || p.state === 'ULTIMATE' || p.state === 'SKILL');
    if (isNoDamageCrossbow) {
      // Crossbow attacks use projectiles; Skill F1 Kickup deals no melee damage
    } else if (isParry) {
      ctx.strokeStyle = '#7dd3fc';
      ctx.strokeRect(p.facing === 1 ? p.x + 2 : p.x - 98, p.y - 84, 96, 92);
    } else if (p.attackIsSpin) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.strokeStyle = '#f59e0b';
      ctx.fillRect(p.x - p.attackSpinRadius, p.y - 36 - 68, p.attackSpinRadius * 2, 126);
      ctx.strokeRect(p.x - p.attackSpinRadius, p.y - 36 - 68, p.attackSpinRadius * 2, 126);
    } else if (p.attackDiveThrust || (state.activeWeapon === 'SPEAR' && p.attackAimDown)) {
      const x1 = p.facing === 1 ? p.x + 2 : p.x - 86;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(x1, p.y - 26, 84, 88);
      ctx.strokeRect(x1, p.y - 26, 84, 88);
      // 45° diagonal lance guide inside the pogo hitbox
      ctx.beginPath();
      ctx.moveTo(p.x + p.facing * 8, p.y - 22);
      ctx.lineTo(p.x + p.facing * 82, p.y + 52);
      ctx.stroke();
      ctx.lineWidth = 1.5;
    } else if (p.attackAimUp) {
      ctx.strokeStyle = '#f59e0b';
      const upReach = state.activeWeapon === 'SPEAR' ? 156 : 134;
      ctx.strokeRect(p.x - 46, p.y - upReach, 92, upReach - 34);
    } else if (p.attackAimDown && p.attackPogoType === 'STRAIGHT') {
      ctx.strokeStyle = '#f59e0b';
      ctx.strokeRect(p.x - 44, p.y - 10, 88, 78);
    } else {
      ctx.strokeStyle = '#f59e0b';
      const x1 = p.facing === 1 ? p.x - 8 : p.x - p.attackRange;
      ctx.strokeRect(x1, p.y - 78, p.attackRange + 8, 84);
    }
  }
  // Boss hurtbox
  if (state.boss && state.boss.state !== 'DEAD') {
    const b = state.boss;
    ctx.strokeStyle = '#f25f5c';
    ctx.strokeRect(b.x - b.w / 2, b.y - b.h, b.w, b.h);
  }
  if (state.dummy) {
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(state.dummy.x - state.dummy.w / 2, state.dummy.y - state.dummy.h, state.dummy.w, state.dummy.h);
  }
  // Hub training course labels (C1–C3) shown only in F3 debug mode
  if (state.isHub) {
    ctx.fillStyle = 'rgba(13, 17, 23, 0.88)';
    ctx.strokeStyle = 'rgba(229, 169, 60, 0.75)';
    ctx.lineWidth = 1;
    ctx.fillRect(672, GROUND_Y - 96, 118, 22);
    ctx.strokeRect(672, GROUND_Y - 96, 118, 22);
    ctx.fillRect(492, GROUND_Y - 146, 118, 22);
    ctx.strokeRect(492, GROUND_Y - 146, 118, 22);
    ctx.fillRect(222, GROUND_Y - 294, 152, 22);
    ctx.strokeRect(222, GROUND_Y - 294, 152, 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5a93c';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const ui = t(getLang());
    ctx.fillText(ui.debugC1, 731, GROUND_Y - 81);
    ctx.fillText(ui.debugC2, 551, GROUND_Y - 131);
    ctx.fillText(ui.debugC3, 298, GROUND_Y - 279);
  }
  ctx.restore();
}
