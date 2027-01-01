import bgmHubUrl from '../../assets/sound/BMG/mp3/04. Peaceful Village.mp3';
import bgmElementUrl from '../../assets/sound/BMG/mp3/01. Battle Theme I (loop).mp3';
import bgmChaosUrl from '../../assets/sound/BMG/mp3/09. Battle Theme II (loop).mp3';
import bgmCyberUrl from '../../assets/sound/BMG/mp3/16. Battle Theme III (loop).mp3';
import bgmVoidUrl from '../../assets/sound/BMG/mp3/26. Demon King Castle (loop).mp3';

import sfxSlashUrl from '../../assets/sound/VFX sound/10_Battle_SFX/22_Slash_04.wav';
import sfxHitUrl from '../../assets/sound/VFX sound/10_Battle_SFX/15_Impact_flesh_02.wav';
import sfxHeavyHitUrl from '../../assets/sound/VFX sound/10_Battle_SFX/03_Claw_03.wav';
import sfxBlockUrl from '../../assets/sound/VFX sound/10_Battle_SFX/39_Block_03.wav';
import sfxDeathUrl from '../../assets/sound/VFX sound/10_Battle_SFX/69_Enemy_death_01.wav';
import sfxVoidWaveUrl from '../../assets/sound/VFX sound/8_Atk_Magic_SFX/18_Thunder_02.wav';
import sfxBossAttackUrl from '../../assets/sound/VFX sound/8_Atk_Magic_SFX/04_Fire_explosion_04_medium.wav';
import sfxBossPhaseUrl from '../../assets/sound/VFX sound/8_Atk_Magic_SFX/45_Charge_05.wav';
import sfxJumpUrl from '../../assets/sound/VFX sound/12_Player_Movement_SFX/30_Jump_03.wav';
import sfxLandUrl from '../../assets/sound/VFX sound/12_Player_Movement_SFX/45_Landing_01.wav';
import sfxDashUrl from '../../assets/sound/VFX sound/12_Player_Movement_SFX/88_Teleport_02.wav';
import sfxHurtUrl from '../../assets/sound/VFX sound/12_Player_Movement_SFX/61_Hit_03.wav';
import sfxHealUrl from '../../assets/sound/VFX sound/8_Buffs_Heals_SFX/02_Heal_02.wav';
import sfxConfirmUrl from '../../assets/sound/VFX sound/10_UI_Menu_SFX/013_Confirm_03.wav';
import sfxVictoryUrl from '../../assets/sound/VFX sound/8_Buffs_Heals_SFX/16_Atk_buff_04.wav';
import sfxTelegraphUrl from '../../assets/sound/VFX sound/10_Battle_SFX/55_Encounter_02.wav';
import sfxDefeatUrl from '../../assets/sound/VFX sound/10_UI_Menu_SFX/029_Decline_09.wav';
import sfxEquipUrl from '../../assets/sound/VFX sound/10_UI_Menu_SFX/070_Equip_10.wav';

import type { Realm } from './types';

type TrackKey = 'HUB' | Realm;

type SfxKey =
  | 'slash'
  | 'hit'
  | 'heavyHit'
  | 'block'
  | 'death'
  | 'voidWave'
  | 'bossAttack'
  | 'bossPhase'
  | 'bossTelegraph'
  | 'jump'
  | 'land'
  | 'dash'
  | 'hurt'
  | 'heal'
  | 'confirm'
  | 'victory'
  | 'defeat'
  | 'equip';

const SFX_URLS: Record<SfxKey, string> = {
  slash: sfxSlashUrl,
  hit: sfxHitUrl,
  heavyHit: sfxHeavyHitUrl,
  block: sfxBlockUrl,
  death: sfxDeathUrl,
  voidWave: sfxVoidWaveUrl,
  bossAttack: sfxBossAttackUrl,
  bossPhase: sfxBossPhaseUrl,
  bossTelegraph: sfxTelegraphUrl,
  jump: sfxJumpUrl,
  land: sfxLandUrl,
  dash: sfxDashUrl,
  hurt: sfxHurtUrl,
  heal: sfxHealUrl,
  confirm: sfxConfirmUrl,
  victory: sfxVictoryUrl,
  defeat: sfxDefeatUrl,
  equip: sfxEquipUrl,
};

const BGM_URLS: Record<TrackKey, string> = {
  HUB: bgmHubUrl,
  ELEMENT: bgmElementUrl,
  CHAOS: bgmChaosUrl,
  CYBER: bgmCyberUrl,
  VOID: bgmVoidUrl,
};

export class SoundEngine {
  private muted = false;
  private unlocked = false;
  private currentTrack: TrackKey = 'HUB';
  private bgmEl: HTMLAudioElement | null = null;
  private sfxPools = new Map<SfxKey, HTMLAudioElement[]>();

  constructor(initialMuted = false) {
    this.muted = initialMuted;
    if (typeof Audio !== 'undefined') {
      (Object.keys(SFX_URLS) as SfxKey[]).forEach((key) => {
        const el = new Audio(SFX_URLS[key]);
        el.preload = 'auto';
        this.sfxPools.set(key, [el]);
      });
    }
  }

  public unlock(): void {
    if (typeof Audio === 'undefined') return;
    if (!this.unlocked) {
      this.unlocked = true;
      this.startTrack(this.currentTrack);
    } else if (this.bgmEl && this.bgmEl.paused && !this.muted) {
      void this.bgmEl.play().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgmEl) {
      this.bgmEl.muted = muted;
      if (!muted && this.unlocked && this.bgmEl.paused) {
        void this.bgmEl.play().catch(() => {});
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setTrack(track: TrackKey): void {
    if (track === this.currentTrack && this.bgmEl) return;
    this.currentTrack = track;
    if (this.unlocked) {
      this.startTrack(track);
    }
  }

  private startTrack(key: TrackKey): void {
    if (typeof Audio === 'undefined') return;
    if (this.bgmEl) {
      this.bgmEl.pause();
      this.bgmEl.currentTime = 0;
    }
    const audio = new Audio(BGM_URLS[key]);
    audio.loop = true;
    audio.volume = key === 'HUB' ? 0.25 : 0.28;
    audio.muted = this.muted;
    this.bgmEl = audio;
    void audio.play().catch(() => {});
  }

  private playSfx(key: SfxKey, volume = 0.52, rate = 1.0): void {
    if (this.muted || !this.unlocked || typeof Audio === 'undefined') return;
    const pool = this.sfxPools.get(key);
    if (!pool) return;
    let el = pool.find((a) => a.paused || a.ended);
    if (!el && pool.length < 4) {
      el = new Audio(SFX_URLS[key]);
      pool.push(el);
    }
    if (!el) el = pool[0];
    try {
      el.currentTime = 0;
      el.volume = Math.max(0, Math.min(1, volume));
      el.playbackRate = rate;
      void el.play().catch(() => {});
    } catch {
      // Ignore playback errors
    }
  }

  public dispose(): void {
    if (this.bgmEl) {
      this.bgmEl.pause();
      this.bgmEl = null;
    }
    this.sfxPools.clear();
  }

  public playSlash(comboStep: 0 | 1 | 2): void {
    this.playSfx('slash', comboStep === 2 ? 0.65 : 0.5, comboStep === 0 ? 1.0 : comboStep === 1 ? 1.15 : 0.85);
  }
  public playHit(heavy = false): void {
    this.playSfx(heavy ? 'heavyHit' : 'hit', heavy ? 0.6 : 0.45, heavy ? 0.94 : 1.06);
  }
  public playParry(): void {
    this.playSfx('block', 0.72, 1.3);
    this.playSfx('victory', 0.35, 1.4);
  }
  public playBlock(): void {
    this.playSfx('block', 0.55, 0.95);
  }
  public playVoidWave(): void {
    this.playSfx('voidWave', 0.58, 1.08);
  }
  public playJump(doubleJump = false): void {
    this.playSfx('jump', 0.38, doubleJump ? 1.24 : 1.0);
  }
  public playLand(): void {
    this.playSfx('land', 0.25, 1.0);
  }
  public playDash(): void {
    this.playSfx('dash', 0.48, 1.15);
  }
  public playHurt(): void {
    this.playSfx('hurt', 0.58, 0.96);
  }
  public playHeal(): void {
    this.playSfx('heal', 0.55, 1.0);
  }
  public playStagger(): void {
    this.playSfx('bossPhase', 0.68, 0.85);
  }
  public playBossTelegraph(): void {
    this.playSfx('bossTelegraph', 0.32, 1.12);
  }
  public playBossAttack(): void {
    this.playSfx('bossAttack', 0.42, 1.0);
  }
  public playConfirm(): void {
    this.playSfx('confirm', 0.48, 1.0);
  }
  public playEquip(): void {
    this.playSfx('equip', 0.52, 1.0);
  }
  public playVictory(): void {
    this.playSfx('victory', 0.65, 1.0);
  }
  public playDefeat(): void {
    this.playSfx('defeat', 0.62, 0.85);
  }
}
