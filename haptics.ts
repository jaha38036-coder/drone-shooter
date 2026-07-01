import * as Haptics from 'expo-haptics';

// ── 세밀한 햅틱 패턴 정의 ────────────────────────────────────────

/** 미사일 발사 (빠른 가벼운 탭) */
export async function hapticShoot() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

/** 일반 적 격추 */
export async function hapticKill() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** 보스 격추 (강한 연속 진동) */
export async function hapticBossKill() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 80));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 80));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch {}
}

/** 피격 (중간 강도) */
export async function hapticHit() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** 치명타 피격 (강함) */
export async function hapticCriticalHit() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 50));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** 폭탄 (가장 강한 진동) */
export async function hapticBomb() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 60));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 60));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(r => setTimeout(r, 40));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** 링 통과 (성공 패턴) */
export async function hapticRing() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

/** 콤보 달성 */
export async function hapticCombo(comboCount: number) {
  try {
    const intensity = comboCount >= 10
      ? Haptics.ImpactFeedbackStyle.Heavy
      : comboCount >= 5
      ? Haptics.ImpactFeedbackStyle.Medium
      : Haptics.ImpactFeedbackStyle.Light;
    for (let i = 0; i < Math.min(comboCount, 3); i++) {
      await Haptics.impactAsync(intensity);
      if (i < 2) await new Promise(r => setTimeout(r, 40));
    }
  } catch {}
}

/** 게임오버 */
export async function hapticGameOver() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    await new Promise(r => setTimeout(r, 200));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch {}
}

/** 화면 흔들림용 강도 계산 */
export function shakeIntensity(cause: 'hit'|'bomb'|'boss'|'gameover'): number {
  switch (cause) {
    case 'hit':     return 8;
    case 'bomb':    return 18;
    case 'boss':    return 14;
    case 'gameover':return 22;
    default:        return 8;
  }
}

/** 버튼 탭 */
export async function hapticButton() {
  try {
    await Haptics.selectionAsync();
  } catch {}
}

/** 업그레이드 / 구매 */
export async function hapticSuccess() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

/** 보스 등장 (경고 패턴) */
export async function hapticBossWarning() {
  try {
    for (let i = 0; i < 3; i++) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await new Promise(r => setTimeout(r, 200));
    }
  } catch {}
}

/** 웨이브 업 */
export async function hapticWaveUp() {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(r => setTimeout(r, 100));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch {}
}
