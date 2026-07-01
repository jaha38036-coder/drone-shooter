import { Share, Platform, Alert } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

export interface ShareData {
  score:   number;
  kills:   number;
  wave:    number;
  combo:   number;
  planeId: string;
  mapId:   string;
}

// ── 텍스트 공유 (기본 - 항상 작동) ──────────────────────────────
export async function shareScoreText(data: ShareData) {
  const planeEmoji: Record<string,string> = {
    fighter:'🛩️', heavy:'✈️', speeder:'🚀', bomber:'💣', stealth:'👻',
  };
  const text = [
    `🎮 드론 슈터 Drone Shooter`,
    ``,
    `🏆 점수: ${data.score.toLocaleString()}`,
    `✈️ 격추: ${data.kills}기`,
    `🌊 웨이브: ${data.wave}`,
    `🔥 최대콤보: ${data.combo}`,
    `${planeEmoji[data.planeId]??'✈️'} 기체: ${data.planeId.toUpperCase()}`,
    ``,
    `#드론슈터 #DroneShoother #드론게임 #슈팅게임`,
    `#AerialCombat #모바일게임`,
    ``,
    `📲 Google Play에서 지금 다운로드!`,
  ].join('\n');

  try {
    await Share.share(
      Platform.OS === 'android'
        ? { message: text }
        : { message: text, title: '드론 슈터 점수 공유' },
      { dialogTitle: '내 점수 공유하기' }
    );
  } catch(e) {
    console.warn('[Share] text share error:', e);
  }
}

// ── 스크린샷 캡처 + 공유 ─────────────────────────────────────────
export async function shareScreenshot(uri: string, data: ShareData) {
  try {
    // 갤러리 저장 시도
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status === 'granted') {
      await MediaLibrary.saveToLibraryAsync(uri);
    }

    // 파일 공유
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType:    'image/png',
        dialogTitle: '내 점수 공유하기',
        UTI:         'public.image',
      });
    } else {
      await shareScoreText(data);
    }
  } catch(e) {
    console.warn('[Share] screenshot share error:', e);
    await shareScoreText(data);
  }
}

// ── 공유 카드 데이터 생성 ─────────────────────────────────────────
export function buildShareCardText(data: ShareData): string {
  return `🛩️ DRONE SHOOTER\n점수 ${data.score} | 격추 ${data.kills}기 | WAVE ${data.wave}\n🔥 ${data.combo}콤보 달성!\n#드론슈터 #DroneShoother`;
}
