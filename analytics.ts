// Firebase Analytics - 폴백 구현 (Firebase 없이 빌드 가능)
// 실제 출시 시: @react-native-firebase/analytics 설치 후 주석 해제

export async function trackGameStart(planeId: string, mapId: string) {
  console.log('[Analytics] game_start', { planeId, mapId });
}

export async function trackGameOver(params: {
  score: number; wave: number; kills: number; surviveTime: number;
  planeId: string; mapId: string; cause: string;
}) {
  console.log('[Analytics] game_over', params);
}

export async function trackWaveReached(wave: number, planeId: string) {
  console.log('[Analytics] wave_reached', { wave, planeId });
}

export async function trackPurchase(itemType: string, itemId: string, cost: number) {
  console.log('[Analytics] purchase', { itemType, itemId, cost });
}

export async function trackAdWatched(adType: string, placement: string) {
  console.log('[Analytics] ad_watched', { adType, placement });
}

export async function trackReviveChoice(chose: boolean) {
  console.log('[Analytics] revive_choice', { chose });
}

export async function trackFirstOpen() {
  console.log('[Analytics] first_open');
}

export async function logError(error: Error, context?: string) {
  console.error('[Crashlytics]', context, error.message);
}

export async function setGameAttribute(key: string, value: string) {
  console.log('[Crashlytics] attr', key, value);
}
