import AsyncStorage from '@react-native-async-storage/async-storage';

export type DifficultyLevel = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  label:          string;
  icon:           string;
  desc:           string;
  enemyHpMult:    number;
  enemySpeedMult: number;
  enemyFireMult:  number;
  playerDmgMult:  number;
  scoreMult:      number;
  coinMult:       number;
  waveSpeedMult:  number;
  bombStart:      number;
}

// ── 밸런스 재조정 (어려움이 가혹하지 않도록) ─────────────────────
export const DIFFICULTIES: Record<DifficultyLevel, DifficultyConfig> = {
  easy: {
    label: '쉬움',  icon: '😊', desc: '처음 하는 분께 추천!',
    enemyHpMult:    0.65,
    enemySpeedMult: 0.75,
    enemyFireMult:  1.5,
    playerDmgMult:  0.6,
    scoreMult:      0.7,
    coinMult:       1.2,
    waveSpeedMult:  0.8,
    bombStart:      5,
  },
  normal: {
    label: '보통',  icon: '😎', desc: '기본 난이도',
    enemyHpMult:    1.0,
    enemySpeedMult: 1.0,
    enemyFireMult:  1.0,
    playerDmgMult:  1.0,
    scoreMult:      1.0,
    coinMult:       1.0,
    waveSpeedMult:  1.0,
    bombStart:      3,
  },
  hard: {
    label: '어려움', icon: '💀', desc: '점수 1.4배! 적당한 도전',
    // 기존 1.5/1.3/0.7 → 완화
    enemyHpMult:    1.25,    // 1.5 → 1.25 (적 체력 25%만 증가)
    enemySpeedMult: 1.12,    // 1.3 → 1.12 (속도 소폭 증가)
    enemyFireMult:  0.85,    // 0.7 → 0.85 (발사 약간만 빠르게)
    playerDmgMult:  1.15,    // 1.4 → 1.15 (받는 데미지 완화)
    scoreMult:      1.4,     // 보상은 매력적으로 유지
    coinMult:       1.25,
    waveSpeedMult:  1.1,     // 1.25 → 1.1 (웨이브 진행 완화)
    bombStart:      3,       // 2 → 3 (폭탄 여유 확보)
  },
};

const DIFF_KEY = 'difficulty_v1';

export async function getDifficulty(): Promise<DifficultyLevel> {
  const saved = await AsyncStorage.getItem(DIFF_KEY);
  return (saved as DifficultyLevel) ?? 'normal';
}

export async function setDifficulty(d: DifficultyLevel): Promise<void> {
  await AsyncStorage.setItem(DIFF_KEY, d);
}

export function getDifficultyConfig(d: DifficultyLevel): DifficultyConfig {
  return DIFFICULTIES[d];
}
