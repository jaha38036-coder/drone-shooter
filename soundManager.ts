import { Audio } from 'expo-av';
import { getSoundMuted, setSoundMuted } from './storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SFX =
  | 'shoot' | 'explosion' | 'boss_explosion' | 'mega_boss_death'
  | 'combo'  | 'combo_milestone' | 'hit' | 'bomb'
  | 'coin'   | 'ring'     | 'button'
  | 'levelup'| 'wave_start'| 'boss_appear';

const FILES: Record<SFX, any> = {
  shoot:           require('../../assets/sounds/shoot.wav'),
  explosion:       require('../../assets/sounds/explosion.wav'),
  boss_explosion:  require('../../assets/sounds/boss_explosion.wav'),
  mega_boss_death: require('../../assets/sounds/mega_boss_death.wav'),
  combo:           require('../../assets/sounds/combo.wav'),
  combo_milestone: require('../../assets/sounds/combo_milestone.wav'),
  hit:             require('../../assets/sounds/hit.wav'),
  bomb:            require('../../assets/sounds/bomb.wav'),
  coin:            require('../../assets/sounds/coin.wav'),
  ring:            require('../../assets/sounds/ring.wav'),
  button:          require('../../assets/sounds/button.wav'),
  levelup:         require('../../assets/sounds/levelup.wav'),
  wave_start:      require('../../assets/sounds/wave_start.wav'),
  boss_appear:     require('../../assets/sounds/boss_appear.wav'),
};

const COOLDOWNS: Partial<Record<SFX,number>> = {
  shoot:60, hit:80, explosion:50,
};

const BGM_VOL_KEY = 'bgm_volume_v1';
const SFX_VOL_KEY = 'sfx_volume_v1';

class SoundManager {
  private cache: Partial<Record<SFX, Audio.Sound>> = {};
  private bgm:   Audio.Sound | null = null;
  private muted     = false;
  private bgmVolume = 0.38;
  private sfxVolume = 1.0;
  private ready     = false;
  private lastPlayed: Partial<Record<SFX,number>> = {};

  async init() {
    if (this.ready) return;
    try {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS:true, staysActiveInBackground:false, shouldDuckAndroid:true });
      this.muted     = await getSoundMuted();
      this.bgmVolume = parseFloat((await AsyncStorage.getItem(BGM_VOL_KEY)) ?? '0.38');
      this.sfxVolume = parseFloat((await AsyncStorage.getItem(SFX_VOL_KEY)) ?? '1.0');
      // 핵심 SFX 선로드
      await Promise.all(['shoot','explosion','hit','coin','ring','button'] .map(k => this.load(k as SFX)));
      this.ready = true;
    } catch(e) { console.warn('[Sound] init:', e); }
  }

  private async load(key: SFX): Promise<Audio.Sound|null> {
    try {
      if (this.cache[key]) return this.cache[key]!;
      const { sound } = await Audio.Sound.createAsync(FILES[key], { shouldPlay:false });
      this.cache[key] = sound;
      return sound;
    } catch { return null; }
  }

  async play(key: SFX, vol=1.0) {
    if (this.muted) return;
    const cd = COOLDOWNS[key];
    if (cd) {
      const last = this.lastPlayed[key] ?? 0;
      if (Date.now()-last < cd) return;
      this.lastPlayed[key] = Date.now();
    }
    try {
      const s = await this.load(key); if (!s) return;
      await s.setVolumeAsync(Math.min(1, vol * this.sfxVolume));
      await s.setPositionAsync(0);
      await s.playAsync();
    } catch {}
  }

  async playBGM() {
    if (this.muted) return;
    try {
      if (this.bgm) { await this.bgm.unloadAsync(); this.bgm=null; }
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/bgm.wav'),
        { shouldPlay:true, isLooping:true, volume:this.bgmVolume }
      );
      this.bgm = sound;
    } catch(e) { console.warn('[Sound] BGM:', e); }
  }

  async stopBGM() {
    try { if(this.bgm){ await this.bgm.stopAsync(); await this.bgm.unloadAsync(); this.bgm=null; } } catch {}
  }

  // BGM 볼륨 별도 제어
  async setBgmVolume(v: number) {
    this.bgmVolume = v;
    await AsyncStorage.setItem(BGM_VOL_KEY, String(v));
    if (this.bgm) await this.bgm.setVolumeAsync(v);
  }

  // 효과음 볼륨 별도 제어
  async setSfxVolume(v: number) {
    this.sfxVolume = v;
    await AsyncStorage.setItem(SFX_VOL_KEY, String(v));
  }

  async setMuted(v: boolean) {
    this.muted = v;
    await setSoundMuted(v);
    if (v) this.stopBGM(); else this.playBGM();
  }

  getBgmVolume() { return this.bgmVolume; }
  getSfxVolume() { return this.sfxVolume; }
  getMuted()     { return this.muted; }
}

export const soundManager = new SoundManager();
