import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlaneId, MapId, UpgradeId } from '../constants/game';

const K = {
  HIGH_SCORE:'hs_v2', COINS:'coins_v2', UPGRADES:'upgrades_v2',
  OWNED_PLANES:'planes_v2', SEL_PLANE:'sel_plane_v2',
  OWNED_MAPS:'maps_v2', SEL_MAP:'sel_map_v2', BOMBS:'bombs_v2',
  KILLS_TOTAL:'kills_v2', BOSS_KILLS:'boss_v2', COINS_TOTAL:'ctotal_v2',
  RINGS_TOTAL:'rings_v2', SURVIVE_MAX:'survive_v2', PLAYS_TOTAL:'plays_v2',
  WAVE_MAX:'wave_max_v2', ACHIEVEMENTS:'ach_v2',
  DAILY_MISSIONS:'daily_v2', DAILY_DATE:'daily_date_v2',
  GO_CNT:'go_cnt_v2', SOUND_MUTED:'muted_v2',
  NICKNAME:'nickname_v1', UID:'uid_v1',
};

const get = async <T>(k: string, fb: T): Promise<T> => {
  try { const r = await AsyncStorage.getItem(k); return r!==null?JSON.parse(r):fb; } catch { return fb; }
};
const set = async (k: string, v: unknown) => {
  try { await AsyncStorage.setItem(k, JSON.stringify(v)); } catch {}
};

export type UpgradeMap = Record<UpgradeId, number>;
const DEF_UPS: UpgradeMap = { damage:0, firerate:0, hp:0, speed:0, missile:0, bomb:0 };

export const getHighScore  = () => get<number>(K.HIGH_SCORE, 0);
export const saveHighScore = async (s:number) => { const p=await getHighScore(); if(s>p)await set(K.HIGH_SCORE,s); };
export const getCoins      = () => get<number>(K.COINS, 0);
export const addCoins      = async (n:number) => {
  const c=await getCoins(); await set(K.COINS,c+n);
  const t=await getCoinsTotal(); await set(K.COINS_TOTAL,t+n);
};
export const spendCoins    = async (n:number):Promise<boolean> => {
  const c=await getCoins(); if(c<n)return false; await set(K.COINS,c-n); return true;
};
export const getCoinsTotal = () => get<number>(K.COINS_TOTAL, 0);
export const getUpgrades   = () => get<UpgradeMap>(K.UPGRADES, DEF_UPS);
export const saveUpgrade   = async (id:UpgradeId, lv:number) => {
  const u=await getUpgrades(); u[id]=lv; await set(K.UPGRADES,u);
};
export const getOwnedPlanes   = () => get<PlaneId[]>(K.OWNED_PLANES, ['fighter']);
export const buyPlane         = async (id:PlaneId) => {
  const p=await getOwnedPlanes(); if(!p.includes(id)){p.push(id);await set(K.OWNED_PLANES,p);}
};
export const getSelectedPlane = () => get<PlaneId>(K.SEL_PLANE, 'fighter');
export const setSelectedPlane = (id:PlaneId) => set(K.SEL_PLANE, id);
export const getOwnedMaps     = () => get<MapId[]>(K.OWNED_MAPS, ['ocean']);
export const buyMap           = async (id:MapId) => {
  const m=await getOwnedMaps(); if(!m.includes(id)){m.push(id);await set(K.OWNED_MAPS,m);}
};
export const getSelectedMap   = () => get<MapId>(K.SEL_MAP, 'ocean');
export const setSelectedMap   = (id:MapId) => set(K.SEL_MAP, id);
export const getBombs         = () => get<number>(K.BOMBS, 3);
export const addBombs         = async (n:number) => set(K.BOMBS,(await getBombs())+n);
export const useBomb          = async ():Promise<boolean> => {
  const b=await getBombs(); if(b<=0)return false; await set(K.BOMBS,b-1); return true;
};
export const getKillsTotal  = () => get<number>(K.KILLS_TOTAL, 0);
export const addKills       = async (n:number) => set(K.KILLS_TOTAL,(await getKillsTotal())+n);
export const getBossKills   = () => get<number>(K.BOSS_KILLS, 0);
export const addBossKill    = async () => set(K.BOSS_KILLS,(await getBossKills())+1);
export const getRingsTotal  = () => get<number>(K.RINGS_TOTAL, 0);
export const addRings       = async (n:number) => set(K.RINGS_TOTAL,(await getRingsTotal())+n);
export const getSurviveMax  = () => get<number>(K.SURVIVE_MAX, 0);
export const saveSurvive    = async (s:number) => { const p=await getSurviveMax(); if(s>p)await set(K.SURVIVE_MAX,s); };
export const getPlaysTotal  = () => get<number>(K.PLAYS_TOTAL, 0);
export const incPlays       = async () => set(K.PLAYS_TOTAL,(await getPlaysTotal())+1);
export const getWaveMax     = () => get<number>(K.WAVE_MAX, 0);
export const saveWaveMax    = async (w:number) => { const p=await getWaveMax(); if(w>p)await set(K.WAVE_MAX,w); };
export const getAchievements    = () => get<string[]>(K.ACHIEVEMENTS, []);
export const unlockAchievement  = async (id:string) => {
  const l=await getAchievements(); if(!l.includes(id)){l.push(id);await set(K.ACHIEVEMENTS,l);}
};
export type MissionProgress = Record<string,number>;
export const getTodayStr        = () => new Date().toISOString().slice(0,10);
export const getDailyProgress   = async ():Promise<MissionProgress> => {
  const d=await get<string>(K.DAILY_DATE,'');
  if(d!==getTodayStr()){await set(K.DAILY_DATE,getTodayStr());await set(K.DAILY_MISSIONS,{});return {};}
  return get<MissionProgress>(K.DAILY_MISSIONS,{});
};
export const saveDailyProgress  = (p:MissionProgress) => set(K.DAILY_MISSIONS,p);
export const incGameOverCount   = async ():Promise<number> => {
  const n=(await get<number>(K.GO_CNT,0))+1; await set(K.GO_CNT,n); return n;
};
export const getSoundMuted = () => get<boolean>(K.SOUND_MUTED, false);
export const setSoundMuted = (v:boolean) => set(K.SOUND_MUTED, v);
export const getNickname   = async () => {
  const s=await get<string>(K.NICKNAME,'');
  if(s) return s;
  const auto=`PILOT_${Math.floor(Math.random()*9000+1000)}`;
  await set(K.NICKNAME,auto); return auto;
};
export const setNickname   = (n:string) => set(K.NICKNAME, n.trim().slice(0,12)||'PILOT');
export const getUID        = async () => {
  let uid=await get<string>(K.UID,'');
  if(!uid){uid=`${Date.now()}_${Math.random().toString(36).slice(2,8)}`;await set(K.UID,uid);}
  return uid;
};
