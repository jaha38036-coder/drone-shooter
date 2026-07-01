import AsyncStorage from '@react-native-async-storage/async-storage';
import { PILOT_LEVELS, getPilotLevel, getNextLevel, getXpForKill } from '../constants/game';

const XP_KEY     = 'pilot_xp_v1';
const LEVEL_KEY  = 'pilot_level_v1';

export async function getPilotXP(): Promise<number> {
  return parseInt((await AsyncStorage.getItem(XP_KEY)) ?? '0', 10);
}

export async function addPilotXP(amount: number): Promise<{ leveledUp: boolean; newLevel: number; xp: number }> {
  const cur = await getPilotXP();
  const newXp = cur + amount;
  await AsyncStorage.setItem(XP_KEY, String(newXp));

  const oldLv = getPilotLevel(cur);
  const newLv  = getPilotLevel(newXp);
  const leveledUp = newLv.level > oldLv.level;
  if (leveledUp) await AsyncStorage.setItem(LEVEL_KEY, String(newLv.level));

  return { leveledUp, newLevel: newLv.level, xp: newXp };
}

export async function getPilotInfo() {
  const xp = await getPilotXP();
  const level = getPilotLevel(xp);
  const next  = getNextLevel(xp);
  const pct   = next ? (xp - level.xp) / (next.xp - level.xp) : 1;
  return { xp, level, next, pct };
}

// 게임 결과에서 XP 계산
export function calcGameXP(kills: number, wave: number, score: number): number {
  return Math.round(kills * 3 + wave * 5 + score * 0.02);
}
