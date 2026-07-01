import AsyncStorage from '@react-native-async-storage/async-storage';
import { addCoins, addBombs } from './storage';

const K = {
  LAST_CLAIM:   'daily_reward_last_v1',
  STREAK:       'daily_reward_streak_v1',
  CLAIMED_TODAY:'daily_claimed_today_v1',
};

export interface DailyRewardInfo {
  canClaim:    boolean;
  streak:      number;       // 연속 출석 일수
  nextStreak:  number;
  hoursLeft:   number;
  todayReward: DayReward;
  weekRewards: DayReward[];
}

export interface DayReward {
  day:    number;
  coins:  number;
  bombs:  number;
  label:  string;
  icon:   string;
  isBonus: boolean;
}

// 7일 보상 테이블
const WEEK_REWARDS: DayReward[] = [
  { day:1, coins:50,  bombs:0, label:'코인 50',       icon:'🪙',  isBonus:false },
  { day:2, coins:80,  bombs:1, label:'코인 80 + 폭탄', icon:'💣',  isBonus:false },
  { day:3, coins:100, bombs:0, label:'코인 100',       icon:'🪙',  isBonus:false },
  { day:4, coins:120, bombs:1, label:'코인 120 + 폭탄',icon:'💣',  isBonus:false },
  { day:5, coins:150, bombs:0, label:'코인 150',       icon:'⭐',  isBonus:false },
  { day:6, coins:180, bombs:2, label:'코인 180 + 폭탄2',icon:'💥', isBonus:false },
  { day:7, coins:300, bombs:3, label:'🎁 주간 대보상', icon:'🎁',  isBonus:true  },
];

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getDailyRewardInfo(): Promise<DailyRewardInfo> {
  try {
    const lastClaim  = await AsyncStorage.getItem(K.LAST_CLAIM)  ?? '';
    const streakStr  = await AsyncStorage.getItem(K.STREAK)      ?? '0';
    const claimedStr = await AsyncStorage.getItem(K.CLAIMED_TODAY);

    const today    = getTodayStr();
    const streak   = parseInt(streakStr, 10);

    // 오늘 이미 수령했는지
    const claimedToday = claimedStr === today;

    // 연속 출석 계산
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    // 마지막 수령이 어제면 streak 유지, 오늘이면 이미 수령, 그 외면 streak 리셋
    let effectiveStreak = streak;
    if (lastClaim !== today && lastClaim !== yesterdayStr && lastClaim !== '') {
      effectiveStreak = 0; // 하루 넘어간 경우 리셋
    }

    // 시간 계산
    const now       = new Date();
    const tomorrow  = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const hoursLeft = Math.ceil((tomorrow.getTime() - now.getTime()) / (1000 * 60 * 60));

    const nextStreak  = (effectiveStreak % 7) + 1;
    const todayReward = WEEK_REWARDS[(effectiveStreak % 7)];

    return {
      canClaim:    !claimedToday,
      streak:      effectiveStreak,
      nextStreak,
      hoursLeft,
      todayReward,
      weekRewards: WEEK_REWARDS,
    };
  } catch {
    return {
      canClaim: false, streak: 0, nextStreak: 1, hoursLeft: 24,
      todayReward: WEEK_REWARDS[0], weekRewards: WEEK_REWARDS,
    };
  }
}

export async function claimDailyReward(): Promise<DayReward | null> {
  try {
    const info = await getDailyRewardInfo();
    if (!info.canClaim) return null;

    const today   = getTodayStr();
    const lastStr = await AsyncStorage.getItem(K.LAST_CLAIM) ?? '';
    const streakStr = await AsyncStorage.getItem(K.STREAK)   ?? '0';

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    let streak = parseInt(streakStr, 10);
    if (lastStr === yesterdayStr) {
      streak += 1;  // 연속 출석
    } else if (lastStr !== today) {
      streak = 1;   // 처음이거나 끊김
    }

    const reward = WEEK_REWARDS[(streak - 1) % 7];

    // 보상 지급
    await addCoins(reward.coins);
    if (reward.bombs > 0) await addBombs(reward.bombs);

    // 저장
    await AsyncStorage.setItem(K.LAST_CLAIM,    today);
    await AsyncStorage.setItem(K.STREAK,        String(streak));
    await AsyncStorage.setItem(K.CLAIMED_TODAY, today);

    return reward;
  } catch {
    return null;
  }
}
