# 📱 핸드폰으로 GitHub Actions 빌드 가이드

## 준비물
- 핸드폰 (Android or iPhone)
- GitHub 계정
- Expo 계정 (jungmin2)

---

## STEP 1: Expo 토큰 발급 (5분)

1. 핸드폰 브라우저에서 👉 **https://expo.dev** 접속
2. **jungmin2** 계정으로 로그인
3. 오른쪽 위 **프로필 아이콘** 탭
4. **Access Tokens** 탭
5. **+ Create Token** 버튼
6. 이름: `github-actions` 입력 → **Create**
7. 토큰 문자열 **복사** (길고 복잡한 문자열)
   ⚠️ 이 화면 닫으면 다시 못 봄! 메모장에 저장

---

## STEP 2: GitHub 저장소 만들기 (3분)

1. 👉 **https://github.com** 접속 → 로그인
2. 오른쪽 위 **+** 버튼 → **New repository**
3. Repository name: `drone-shooter`
4. **Private** 선택 (코드 비공개)
5. **Create repository** 버튼 탭

---

## STEP 3: EXPO_TOKEN 등록 (2분)

1. 만든 저장소 페이지에서
2. **Settings** 탭 → 왼쪽 메뉴 **Secrets and variables** → **Actions**
3. **New repository secret** 버튼
4. Name: `EXPO_TOKEN`
5. Secret: 아까 복사한 토큰 붙여넣기
6. **Add secret** 버튼

---

## STEP 4: 파일 업로드 (5분)

### 방법 A: GitHub 웹에서 직접 업로드
1. 저장소 메인 페이지 → **Add file** → **Upload files**
2. ZIP 파일 압축 해제 후 전체 선택
3. 드래그 앤 드롭 (또는 파일 선택)
4. ⚠️ **주의**: `.github` 폴더(숨김폴더)도 꼭 포함!
5. **Commit changes** 버튼

### 방법 B: GitHub 앱 사용 (더 쉬움)
1. Play Store/App Store에서 **GitHub** 앱 설치
2. 로그인 후 저장소 선택
3. **+** 버튼으로 파일 업로드

---

## STEP 5: 빌드 실행 확인 (자동)

파일 업로드하면 **자동으로 빌드 시작!**

1. 저장소 → **Actions** 탭
2. **🛩️ Drone Shooter Build** 워크플로우 클릭
3. 실행 중인 빌드 클릭해서 진행 상황 확인

⏱️ 빌드 시간: 약 10~20분

---

## STEP 6: APK/AAB 다운로드

빌드 완료 후 👉 **https://expo.dev/accounts/jungmin2/projects/drone-shooter/builds** 접속

- **preview** → APK 다운로드 (테스트용, 바로 설치 가능)
- **production** → AAB 다운로드 (Play Store 제출용)

---

## ❓ 문제 해결

### "EXPO_TOKEN not found" 오류
→ STEP 3에서 토큰 이름이 정확히 `EXPO_TOKEN` 인지 확인

### ".github 폴더가 없다"
→ 파일 탐색기에서 숨김 파일 표시 켜기
→ Windows: 폴더 옵션 → 숨김 항목 체크
→ Mac: Cmd+Shift+. 

### "eas whoami 실패"
→ Expo 토큰 재발급 후 Secret 업데이트

### 빌드가 안 보임
→ Actions 탭 → **workflow_dispatch** 버튼으로 수동 실행

---

## 💡 팁

- 코드 수정 후 GitHub에 파일 다시 올리면 **자동으로 재빌드**
- APK는 테스트폰에 바로 설치 가능
- AAB는 Google Play Console에 제출
- 빌드 완료 알림: expo.dev에서 이메일 알림 설정 가능

