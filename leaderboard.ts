// Firestore Leaderboard - 폴백 구현 (Firebase 없이 빌드 가능)
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LeaderboardEntry {
  rank: number; uid: string; nickname: string;
  score: number; kills: number; wave: number;
  planeId: string; updatedAt: number;
}

export async function submitScore(params: {
  uid: string; nickname: string; score: number;
  kills: number; wave: number; planeId: string;
}): Promise<void> {
  try {
    await AsyncStorage.setItem('local_best', JSON.stringify({ ...params, updatedAt: Date.now() }));
  } catch {}
}

export async function fetchTopLeaderboard(): Promise<LeaderboardEntry[]> {
  return DUMMY;
}

export async function fetchMyRank(_uid: string, _score: number): Promise<number> {
  return 999;
}

export async function getNickname(): Promise<string> {
  const s = await AsyncStorage.getItem('nickname_v1');
  if (s) return s;
  const auto = `PILOT_${Math.floor(Math.random()*9000+1000)}`;
  await AsyncStorage.setItem('nickname_v1', auto);
  return auto;
}

export async function setNickname(name: string): Promise<void> {
  await AsyncStorage.setItem('nickname_v1', name.trim().slice(0,12)||'PILOT');
}

export async function getUID(): Promise<string> {
  let uid = await AsyncStorage.getItem('uid_v1');
  if (!uid) { uid=`${Date.now()}_${Math.random().toString(36).slice(2,8)}`; await AsyncStorage.setItem('uid_v1',uid); }
  return uid;
}

const DUMMY: LeaderboardEntry[] = [
  { rank:1, uid:'d1', nickname:'ACE_PILOT',   score:9850, kills:312, wave:28, planeId:'stealth',  updatedAt:Date.now() },
  { rank:2, uid:'d2', nickname:'REDHAWK',      score:8720, kills:284, wave:25, planeId:'speeder',  updatedAt:Date.now() },
  { rank:3, uid:'d3', nickname:'THUNDERBOLT',  score:7930, kills:256, wave:23, planeId:'stealth',  updatedAt:Date.now() },
  { rank:4, uid:'d4', nickname:'STORM_RIDER',  score:7200, kills:230, wave:21, planeId:'bomber',   updatedAt:Date.now() },
  { rank:5, uid:'d5', nickname:'IRON_WING',    score:6540, kills:210, wave:19, planeId:'heavy',    updatedAt:Date.now() },
  { rank:6, uid:'d6', nickname:'GHOST_FLY',    score:5980, kills:192, wave:18, planeId:'stealth',  updatedAt:Date.now() },
  { rank:7, uid:'d7', nickname:'MAVERICK_01',  score:5400, kills:175, wave:17, planeId:'speeder',  updatedAt:Date.now() },
  { rank:8, uid:'d8', nickname:'VIPER_X',      score:4920, kills:158, wave:15, planeId:'fighter',  updatedAt:Date.now() },
  { rank:9, uid:'d9', nickname:'BLAZE_WING',   score:4440, kills:142, wave:14, planeId:'bomber',   updatedAt:Date.now() },
  { rank:10,uid:'d10',nickname:'SKY_WOLF',     score:3980, kills:128, wave:13, planeId:'heavy',    updatedAt:Date.now() },
];
