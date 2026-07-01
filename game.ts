import { Dimensions } from 'react-native';
export const { width: SW, height: SH } = Dimensions.get('window');

// ── 기체 ──────────────────────────────────────────────────────────
export const PLAYER_PLANES = [
  { id:'fighter', label:'🛩️ 파이터', cost:0,   hp:100, speed:5,   fireRate:380, missileCount:1, color:'#00CCFF', desc:'균형잡힌 기본 전투기' },
  { id:'heavy',   label:'✈️ 헤비',   cost:200, hp:200, speed:3.2, fireRate:560, missileCount:2, color:'#FF8800', desc:'고HP 2연발 중폭격기' },
  { id:'speeder', label:'🚀 스피더', cost:350, hp:65,  speed:9,   fireRate:180, missileCount:1, color:'#00FF88', desc:'초고속 단발 경전투기' },
  { id:'bomber',  label:'💣 봄버',   cost:500, hp:130, speed:3.8, fireRate:480, missileCount:1, color:'#FF4444', desc:'폭탄 위력 2배' },
  { id:'stealth', label:'👻 스텔스', cost:800, hp:85,  speed:6,   fireRate:260, missileCount:3, color:'#AA88FF', desc:'3연발 고속기' },
] as const;
export type PlaneId = (typeof PLAYER_PLANES)[number]['id'];

// ── 적 ────────────────────────────────────────────────────────────
export const ENEMY_TYPES = {
  drone:   { hp:30,  score:10,  speed:2.0, fireRate:2800, size:26, coins:4,   points:10  },
  fighter: { hp:70,  score:25,  speed:3.2, fireRate:1900, size:34, coins:10,  points:25  },
  heavy:   { hp:150, score:60,  speed:1.4, fireRate:1600, size:46, coins:22,  points:60  },
  elite:   { hp:200, score:80,  speed:2.8, fireRate:1300, size:38, coins:30,  points:80  },
  boss:    { hp:550, score:250, speed:0.85,fireRate:850,  size:62, coins:100, points:250 },
  // 보스 2종 추가
  boss_speeder: { hp:350, score:200, speed:2.2, fireRate:600,  size:50, coins:80,  points:200 }, // 빠른 보스
  boss_heavy:   { hp:900, score:300, speed:0.5, fireRate:1200, size:72, coins:120, points:300 }, // 거대 보스
} as const;
export type EnemyTypeId = keyof typeof ENEMY_TYPES;

// ── 웨이브 패턴 (난이도 커브 조정: 초반 완화, 후반 점진적 상승) ──
export const WAVE_PATTERNS = [
  // 초반 (1~5): 쉽고 친절하게
  { minWave:1,  pool:['drone'] as EnemyTypeId[],                     interval:3000, max:3  },
  { minWave:2,  pool:['drone','drone','fighter'] as EnemyTypeId[],   interval:2800, max:4  },
  { minWave:3,  pool:['drone','fighter'] as EnemyTypeId[],           interval:2400, max:5  },
  { minWave:4,  pool:['fighter','fighter','drone'] as EnemyTypeId[], interval:2200, max:5  },
  // Wave 5: 첫 보스 (일반)
  { minWave:5,  pool:['boss'] as EnemyTypeId[],                      interval:9999, max:1  },
  // 중반 (6~10): 점진적 증가
  { minWave:6,  pool:['fighter','heavy','drone'] as EnemyTypeId[],   interval:2000, max:6  },
  { minWave:7,  pool:['heavy','fighter'] as EnemyTypeId[],           interval:1900, max:6  },
  { minWave:8,  pool:['heavy','heavy','elite'] as EnemyTypeId[],     interval:1800, max:6  },
  { minWave:9,  pool:['elite','heavy'] as EnemyTypeId[],             interval:1700, max:7  },
  // Wave 10: 빠른 보스
  { minWave:10, pool:['boss_speeder'] as EnemyTypeId[],              interval:9999, max:1  },
  // 후반 (11~15): 어려워짐
  { minWave:11, pool:['elite','elite','heavy'] as EnemyTypeId[],     interval:1600, max:7  },
  { minWave:13, pool:['elite','elite'] as EnemyTypeId[],             interval:1400, max:8  },
  // Wave 15: 거대 보스
  { minWave:15, pool:['boss_heavy'] as EnemyTypeId[],                interval:9999, max:1  },
  // 고난이도 (16+): 계속 점진적 증가
  { minWave:16, pool:['elite','boss_speeder'] as EnemyTypeId[],      interval:1200, max:8  },
  { minWave:20, pool:['boss','elite'] as EnemyTypeId[],              interval:1000, max:9  },
  { minWave:25, pool:['boss_heavy','elite'] as EnemyTypeId[],        interval:900,  max:10 },
];

export function getWavePattern(wave: number) {
  let best = WAVE_PATTERNS[0];
  for (const p of WAVE_PATTERNS) { if (wave >= p.minWave) best = p; }
  return best;
}

// 챌린지 웨이브 (10의 배수마다)
export function isChallengeWave(wave: number): boolean {
  return wave > 0 && wave % 10 === 0;
}

// ── 맵 ────────────────────────────────────────────────────────────
export const MAPS = [
  { id:'ocean',  label:'🌊 태평양',    cost:0,   bgTop:'#001840', bgMid:'#003060', bgBot:'#002040' },
  { id:'desert', label:'🏜️ 사막',     cost:150, bgTop:'#B8620A', bgMid:'#E8820A', bgBot:'#C8520A' },
  { id:'arctic', label:'❄️ 북극',     cost:200, bgTop:'#A0C8E8', bgMid:'#C0E0F8', bgBot:'#80A8C8' },
  { id:'jungle', label:'🌿 정글',     cost:250, bgTop:'#0A3010', bgMid:'#144020', bgBot:'#0A2810' },
  { id:'city',   label:'🏙️ 야간도시', cost:350, bgTop:'#080818', bgMid:'#101030', bgBot:'#080820' },
  { id:'space',  label:'🚀 우주',     cost:500, bgTop:'#000008', bgMid:'#000818', bgBot:'#000010' },
] as const;
export type MapId = (typeof MAPS)[number]['id'];

// ── 업그레이드 ────────────────────────────────────────────────────
export const UPGRADES = [
  { id:'damage',   label:'🔥 공격력',   desc:'미사일 데미지 +20%', maxLevel:5, baseCost:80  },
  { id:'firerate', label:'⚡ 연사속도',  desc:'발사 간격 -15%',    maxLevel:5, baseCost:100 },
  { id:'hp',       label:'❤️ HP',       desc:'최대 HP +30',        maxLevel:5, baseCost:80  },
  { id:'speed',    label:'💨 이동속도',  desc:'이동 속도 +12%',    maxLevel:4, baseCost:120 },
  { id:'missile',  label:'🚀 미사일',   desc:'+1연발',             maxLevel:3, baseCost:220 },
  { id:'bomb',     label:'💣 폭탄',     desc:'폭탄 반경 +40%',    maxLevel:3, baseCost:150 },
] as const;
export type UpgradeId = (typeof UPGRADES)[number]['id'];
export const UPGRADE_COST = (base:number,lv:number) => Math.round(base*(1+lv*0.65));

// ── 미션 ─────────────────────────────────────────────────────────
export const DAILY_MISSIONS = [
  { id:'kill_10',    label:'✈️ 적 10기 격추',    target:10,  reward:50,  type:'kills'  },
  { id:'kill_30',    label:'✈️ 적 30기 격추',    target:30,  reward:120, type:'kills'  },
  { id:'score_500',  label:'🏆 점수 500 달성',   target:500, reward:100, type:'score'  },
  { id:'ring_5',     label:'🔵 링 5개 통과',     target:5,   reward:40,  type:'rings'  },
  { id:'play_3',     label:'🎮 3회 플레이',      target:3,   reward:30,  type:'plays'  },
  { id:'bomb_use',   label:'💣 폭탄 2회 사용',   target:2,   reward:60,  type:'bombs'  },
  { id:'wave_10',    label:'🌊 웨이브 10 달성',  target:10,  reward:150, type:'wave'   },
  { id:'boss_kill',  label:'👑 보스 처치',       target:1,   reward:200, type:'boss'   },
  { id:'combo_8',    label:'🔥 8콤보 달성',      target:8,   reward:80,  type:'combo'  },
  { id:'survive_3m', label:'⏱ 3분 생존',        target:180, reward:120, type:'survive'},
] as const;

export const ACHIEVEMENTS = [
  { id:'first_kill',  label:'🎖️ 첫 격추',       desc:'적 1기 격추',      target:1,    type:'kills_total' },
  { id:'ace',         label:'✈️ 에이스',         desc:'적 100기 격추',    target:100,  type:'kills_total' },
  { id:'legend',      label:'⭐ 전설',           desc:'적 1000기 격추',   target:1000, type:'kills_total' },
  { id:'boss_hunter', label:'👑 보스 헌터',      desc:'보스 10회 처치',   target:10,   type:'boss_kills'  },
  { id:'rich_pilot',  label:'💰 부자 파일럿',    desc:'코인 2000개',      target:2000, type:'coins_total' },
  { id:'survivor',    label:'🛡️ 생존 전문가',   desc:'10분 생존',        target:600,  type:'survive_max' },
  { id:'ring_master', label:'🔵 링 마스터',      desc:'링 100개 통과',    target:100,  type:'rings_total' },
  { id:'wave_master', label:'🌊 웨이브 마스터',  desc:'웨이브 20 달성',   target:20,   type:'wave_max'    },
  { id:'combo_master',label:'🔥 콤보 마스터',    desc:'25콤보 달성',      target:25,   type:'combo_max'   },
  { id:'all_planes',  label:'🛩️ 컬렉터',        desc:'모든 기체 보유',   target:5,    type:'planes_owned'},
] as const;

// ── 파일럿 레벨 시스템 ───────────────────────────────────────────
export const PILOT_LEVELS = [
  { level:1,  xp:0,     label:'훈련병',    bonus:'없음' },
  { level:2,  xp:100,   label:'이등병',    bonus:'HP +10' },
  { level:3,  xp:250,   label:'일병',      bonus:'발사속도 +5%' },
  { level:4,  xp:500,   label:'상병',      bonus:'코인 +10%' },
  { level:5,  xp:900,   label:'병장',      bonus:'HP +20' },
  { level:6,  xp:1400,  label:'하사',      bonus:'데미지 +10%' },
  { level:7,  xp:2100,  label:'중사',      bonus:'속도 +8%' },
  { level:8,  xp:3000,  label:'상사',      bonus:'HP +30' },
  { level:9,  xp:4200,  label:'원사',      bonus:'폭탄+1 (시작)' },
  { level:10, xp:6000,  label:'준위',      bonus:'데미지 +20%' },
  { level:11, xp:8500,  label:'소위',      bonus:'코인 +20%' },
  { level:12, xp:12000, label:'중위',      bonus:'HP +50' },
  { level:13, xp:17000, label:'대위',      bonus:'연사속도 +15%' },
  { level:14, xp:24000, label:'소령',      bonus:'속도 +15%' },
  { level:15, xp:33000, label:'중령',      bonus:'🏆 전설 파일럿' },
] as const;

export function getPilotLevel(xp: number) {
  let lv = PILOT_LEVELS[0];
  for (const l of PILOT_LEVELS) { if (xp >= l.xp) lv = l; }
  return lv;
}

export function getNextLevel(xp: number) {
  const cur = getPilotLevel(xp);
  return PILOT_LEVELS.find(l => l.level === cur.level + 1) ?? null;
}

export function getXpForKill(enemyType: string): number {
  const XP: Record<string,number> = { drone:2,fighter:5,heavy:10,elite:15,boss:50,boss_speeder:40,boss_heavy:70 };
  return XP[enemyType] ?? 2;
}

// ── 게임 상수 ────────────────────────────────────────────────────
export const GAME = {
  PLAYER_W: 44, PLAYER_H: 56,
  PLAYER_START_X: SW/2-22, PLAYER_START_Y: SH*0.72,
  MISSILE_SPEED: 13,
  ENEMY_MISSILE_SPEED: 5.5,
  RING_RADIUS: 38, RING_MAX: 3, RING_INTERVAL: 6000,
  SCROLL_SPEED: 2.2,
  WAVE_DURATION: 28,
  GAME_OVER_AD_FREQ: 3,
  BOMB_COST: 80, BOMB_DAMAGE: 9999,
  DOUBLE_SCORE_DURATION: 10000,
} as const;
