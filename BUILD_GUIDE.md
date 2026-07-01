# 🛩️ 드론 슈터 v6.0 — 완전 빌드 가이드

**패키지명:** `com.myproject.droneShooter`
**버전:** 6.0.0 (versionCode: 6)

---

## ⚠️ EAS Build 오류 해결 (가장 중요!)

### 문제: "app.json을 찾을 수 없음" 오류
**원인:** 이전 ZIP들이 `app.json`을 `app/` 폴더 안에 잘못 배치하거나, 중첩 폴더 구조로 압축되어 EAS CLI가 프로젝트 루트를 인식하지 못함.

**해결 완료 사항:**
1. ✅ `app.json`은 **반드시 프로젝트 루트**(package.json과 같은 위치)에 있어야 함
2. ✅ 이 ZIP은 프로젝트 폴더 **내부에서** 압축되어, 압축 해제 시 파일들이 바로 나타남
3. ✅ 잘못된 `{app` 폴더 완전 제거

### 압축 해제 후 확인 방법
```bash
unzip drone-shooter-v9-release.zip -d drone-shooter
cd drone-shooter
ls -la
# 다음 파일들이 바로 보여야 정상:
# app.json  package.json  eas.json  app/  assets/  babel.config.js
```

**❌ 잘못된 구조 (이전 오류):**
```
drone-shooter-v9-release.zip
└── drone-shooter-v9/        ← 한 겹 더 감싸짐 (문제)
    └── app.json
```

**✅ 올바른 구조 (현재):**
```
drone-shooter-v9-release.zip
├── app.json                 ← 바로 최상단
├── package.json
├── eas.json
├── app/
└── assets/
```

---

## 🛠️ EAS Build 정확한 실행 순서

```bash
# ── 1단계: 압축 해제 ──────────────────────────────
unzip drone-shooter-v9-release.zip -d drone-shooter
cd drone-shooter

# ── 2단계: 구조 확인 (필수!) ──────────────────────
ls app.json package.json eas.json
# 셋 다 "파일 있음"으로 나와야 다음 단계 진행

# ── 3단계: 패키지 설치 ────────────────────────────
npm install --legacy-peer-deps

# ── 4단계: EAS CLI 설치 (최초 1회만) ──────────────
npm install -g eas-cli

# ── 5단계: EAS 로그인 ─────────────────────────────
eas login
# jungmin2 계정으로 로그인

# ── 6단계: EAS 프로젝트 연결 (최초 1회) ───────────
eas build:configure
# "Android" 선택, 기존 app.json 사용

# ── 7단계: 빌드 실행 ──────────────────────────────

# 🟢 APK (테스트/내부 배포용 - 가장 빠름)
eas build --platform android --profile preview

# 🔵 AAB (Google Play Console 제출용 - 정식 출시)
eas build --platform android --profile production

# 🟡 APK (서명된 릴리스 APK가 필요한 경우)
eas build --platform android --profile production-apk
```

---

## 📋 빌드 프로필 설명 (`eas.json`)

| 프로필 | 용도 | 출력 형식 |
|--------|------|---------|
| `development` | 개발 중 디버깅 | APK (debug) |
| `preview` | 테스트/QA 배포 | APK (release) |
| `production` | **Play Store 제출** | AAB |
| `production-apk` | 사이드로딩/직접배포 | APK (release) |

---

## 🆕 v6.0 핵심 개선사항

### 1. 🎨 스킨 시스템 실시간 반영 수정
- `PlayerPlane.tsx`에 LinearGradient/RadialGradient 적용
- 스킨의 `color`, `trailColor`, `flameColor` 3색상 모두 정확히 반영
- 홈 화면, 스킨 상점, 실제 게임 화면 3곳 모두 동기화

### 2. 💥 보스 격파 메가 임팩트 (`MegaBossDeath`)
TikTok 공유를 위한 극대화된 연출:
- 전체 화면 흰색 플래시
- 거대 충격파 링 (8배 확장)
- 다중 코어 폭발 (3개 동시)
- 16개 파편 비산 + 회전
- "👑 BOSS DOWN!" 텍스트 등장
- 강화된 `mega_boss_death.wav` 사운드 (1.8초, 다층 베이스+에코)

### 3. ⚔️ 난이도 밸런스 재조정
| 항목 | 이전 (너무 어려움) | 수정 (적당함) |
|------|------|------|
| 적 HP 배율 | ×1.5 | ×1.25 |
| 적 속도 배율 | ×1.3 | ×1.12 |
| 적 발사속도 | ×0.7 (매우빠름) | ×0.85 |
| 받는 데미지 | ×1.4 | ×1.15 |
| 시작 폭탄 | 2개 | 3개 |
| 점수 배율 | ×1.5 | ×1.4 (매력 유지) |

### 4. 🎯 콤보 마일스톤 사운드
- 8/15/25 콤보 달성 시 `combo_milestone.wav` 전용 효과음 추가

### 5. 👑 보스 패턴 소폭 완화
- 보스 HP 600→550, 발사속도 700ms→850ms
- elite 적 등장 타이밍 8웨이브 → 9웨이브로 조정

---

## 📁 전체 파일 구조

```
app.json              ← 🔑 루트 (EAS 인식 핵심)
package.json
eas.json               ← 4개 빌드 프로필
babel.config.js
tsconfig.json
google-services.json
assets/
  icon.png             ← 512×512 고품질 전투기 아이콘
  images/
    player_fighter.png ← 고품질 PNG 기체 (참고용)
    enemy_drone.png
    enemy_boss.png
  sounds/              ← 15종 WAV (mega_boss_death, combo_milestone 추가)
app/
  _layout.tsx
  index.tsx
  hooks/
    useGameEngine.ts
    useSpawner.ts
  components/
    PlayerPlane.tsx    ← 🔧 스킨 그라데이션 수정
    EnemyPlane.tsx
    HUD.tsx
    ParallaxBG.tsx
    Particles.tsx      ← 🆕 MegaBossDeath 추가
    TutorialOverlay.tsx
    DailyRewardModal.tsx
    ShareCard.tsx
    InGameHints.tsx
    DifficultySelector.tsx
  screens/
    GameScreen.tsx     ← 🔧 난이도 적용, 메가보스이펙트 통합
    ShopScreen.tsx
    MissionsScreen.tsx
    LeaderboardScreen.tsx
    SkinScreen.tsx     ← 🔧 미리보기 색상 수정
  utils/
    difficulty.ts      ← 🔧 밸런스 재조정
    skinSystem.ts
    dailyReward.ts
    shareUtil.ts
    objectPool.ts
    haptics.ts
    soundManager.ts    ← 🔧 신규 사운드 2종 추가
    analytics.ts
    leaderboard.ts
    storage.ts
  constants/
    game.ts            ← 🔧 보스/elite 밸런스 조정
    ads.ts
```

---

## 🔑 출시 전 필수 교체 (변경 없음)

### AdMob ID (`app/constants/ads.ts`)
```ts
export const AD_IDS = {
  BANNER:          'ca-app-pub-XXXXXXXX/XXXXXXXXXX',
  INTERSTITIAL:    'ca-app-pub-XXXXXXXX/XXXXXXXXXX',
  REWARDED_REVIVE: 'ca-app-pub-XXXXXXXX/XXXXXXXXXX',
  REWARDED_COINS:  'ca-app-pub-XXXXXXXX/XXXXXXXXXX',
  REWARDED_DOUBLE: 'ca-app-pub-XXXXXXXX/XXXXXXXXXX',
};
```
### `app.json` AdMob App ID
```json
"androidAppId": "ca-app-pub-XXXXXXXX~XXXXXXXXXX"
```
### `google-services.json` 교체 (Firebase Console에서 다운로드)

---

## 🚀 TikTok/Shorts 촬영 가이드 (우선순위)

### 1순위: 보스 격파 메가 이펙트
- v6.0의 `MegaBossDeath`는 화면 전체 플래시 + 충격파 + 파편 + 텍스트가 결합
- 슬로우모션(0.6초)과 자연스럽게 이어짐
- **권장 구간**: 보스 등장 경고(⚠️BOSS⚠️) → 격파 순간까지 15초

### 2순위: 스킨 변경 전후 비교
- 스킨 상점에서 기본→골드/플라즈마 등 화려한 스킨 변경 장면
- Before/After 분할 화면 편집 추천

### 3순위: 폭탄 전체 폭격
- 적 다수 등장 상태에서 💣 사용 → 화면 전체 플래시 + 4곳 동시 폭발

### 4순위: 7일 연속 출석 대보상
- DailyRewardModal의 7일차 "🎁 주간 대보상" 수령 장면

### 키워드
```
드론슈터, 드론게임, 비행슈팅, 슈팅게임, 쉬운슈팅게임,
오프라인게임, 전투기게임, 아케이드게임, 무료슈팅게임
```
