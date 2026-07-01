import AsyncStorage from '@react-native-async-storage/async-storage';
import { addCoins, spendCoins } from './storage';

export interface PlaneSkin {
  id:       string;
  label:    string;
  color:    string;       // 기체 메인 색상
  trailColor: string;    // 미사일 궤적 색상
  flameColor: string;    // 엔진 불꽃 색상
  cost:     number;      // 코인 비용 (0 = 기본)
  icon:     string;
  desc:     string;
  forPlane: string | 'all';  // 특정 기체 전용 or 전체
}

export const SKINS: PlaneSkin[] = [
  // 기본 (무료)
  { id:'default',   label:'기본',      color:'#00CCFF', trailColor:'#00FFFF', flameColor:'#FF5500', cost:0,   icon:'✈️',  desc:'기본 도색',         forPlane:'all' },
  // 구매 스킨
  { id:'gold',      label:'골드',      color:'#FFD700', trailColor:'#FFEE44', flameColor:'#FF8800', cost:200, icon:'⭐',  desc:'황금 전투기',       forPlane:'all' },
  { id:'crimson',   label:'크림슨',    color:'#FF2244', trailColor:'#FF6688', flameColor:'#FF0000', cost:200, icon:'🔴',  desc:'붉은 사신',         forPlane:'all' },
  { id:'neon',      label:'네온',      color:'#00FF88', trailColor:'#00FFAA', flameColor:'#00FF44', cost:250, icon:'💚',  desc:'네온 그린',         forPlane:'all' },
  { id:'purple',    label:'퍼플',      color:'#BB44FF', trailColor:'#DD88FF', flameColor:'#9900FF', cost:250, icon:'💜',  desc:'보라색 번개',       forPlane:'all' },
  { id:'midnight',  label:'미드나잇',  color:'#334466', trailColor:'#6699CC', flameColor:'#2244AA', cost:300, icon:'🌙',  desc:'야간 스텔스',       forPlane:'all' },
  { id:'plasma',    label:'플라즈마',  color:'#FF44FF', trailColor:'#FF88FF', flameColor:'#FF00FF', cost:350, icon:'⚡',  desc:'플라즈마 빔',       forPlane:'all' },
  { id:'ice',       label:'아이스',    color:'#88DDFF', trailColor:'#AAEEFF', flameColor:'#44AAFF', cost:300, icon:'❄️', desc:'얼음 특수기',       forPlane:'all' },
  // 기체별 전용 스킨
  { id:'shadow',    label:'쉐도우',    color:'#222233', trailColor:'#444466', flameColor:'#8800FF', cost:400, icon:'👻',  desc:'스텔스 전용 특별기', forPlane:'stealth' },
  { id:'fire_boss', label:'파이어',    color:'#FF6600', trailColor:'#FF8844', flameColor:'#FF0000', cost:400, icon:'🔥',  desc:'봄버 전용 화염기',  forPlane:'bomber'  },
];

const OWNED_KEY = 'owned_skins_v1';
const SEL_KEY   = 'selected_skin_v1';

export async function getOwnedSkins(): Promise<string[]> {
  try {
    const s = await AsyncStorage.getItem(OWNED_KEY);
    const owned = s ? JSON.parse(s) : [];
    if (!owned.includes('default')) owned.unshift('default');
    return owned;
  } catch { return ['default']; }
}

export async function getSelectedSkin(): Promise<string> {
  return (await AsyncStorage.getItem(SEL_KEY)) ?? 'default';
}

export async function setSelectedSkin(id: string): Promise<void> {
  await AsyncStorage.setItem(SEL_KEY, id);
}

export async function buySkin(id: string): Promise<boolean> {
  const skin = SKINS.find(s => s.id === id);
  if (!skin || skin.cost === 0) return false;
  const ok = await spendCoins(skin.cost);
  if (!ok) return false;
  const owned = await getOwnedSkins();
  if (!owned.includes(id)) {
    owned.push(id);
    await AsyncStorage.setItem(OWNED_KEY, JSON.stringify(owned));
  }
  return true;
}

export function getSkinById(id: string): PlaneSkin {
  return SKINS.find(s => s.id === id) ?? SKINS[0];
}

export function getAvailableSkins(planeId: string): PlaneSkin[] {
  return SKINS.filter(s => s.forPlane === 'all' || s.forPlane === planeId);
}
