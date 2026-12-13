# Claude Code 인수인계 메모

## 배경
- 사용자 = 준선, 2학년 6반 부반장. 매일 반 단톡에 올리는 **알림장**(B급/병맛 포스터 + 2× PNG)을 만들어 왔고, 이번에 그걸 대체/보완하는 **학급 웹앱**을 GitHub Pages로 배포하려 함.
- 웹앱은 `cloudflare/` (Cloudflare Worker). 데이터는 KV 의 `data` (원본 data.json 은 저장소 밖).

## 웹앱 다음 단계 아이디어 (우선순위순)
1. 알림장 아카이브 탭 (날짜별 PNG/텍스트 누적, `archive/` + `archive.json`)
2. 선택과목 필터 (내 과목 고르면 localStorage에 저장 → 시간표에서 내 칸만 강조)
3. 구글 캘린더 → data.json 자동 동기화 스크립트 (교과수행 캘린더, 선택과목 제외 규칙 아래 참고)
4. 번호→이름 명단이 있으면 이동교실 계산기에서 이름으로도 앞번호 판별

## 알림장 제작 규칙 (사용자 확정, 웹앱 데이터에도 동일 적용)
- 출처: 구글 캘린더 "교과수행" + 사용자가 알려주는 공지/패들렛.
- **선택과목 수행평가는 제외**(기하, 역학, 생명, 화학, 인기초 등) → "선택과목 수행평가도 진행 중" 한 줄만. 미적 후속탐구는 공통이라 포함. 화학 서술형 수행(11/27)은 선택으로 보고 제외했으나 미확정.
- 🔥중요 / 📌좀중요 그룹 + D-day. 기말 D-day는 항상 표시(12/7~11).
- 영어 최종공지 없음, 다른 사람 얼굴/인스타 UI는 크롭.
- 포스터 헤더: "○○가 알려주는 날짜 2-6 알림장!" (○○ = 그날 출연 친구, 사용자가 사진 보내줌). 병맛이지만 해롭지 않게.
- 산출물: 1080px 폭 포스터 + 2× PNG. (이동교실 총정리는 1600×1200 4:3 가로형도 있음)

## 기말고사 정보 (2026-12-07 ~ 12-11) — 학교 공식 안내 기준(12/4 사진)
- 조회 08:20~08:30, 이동 08:30~08:40, 예비령 08:40. 1교시 준비 09:00·시험 09:10~10:00 / 2교시 준비 10:25·시험 10:30~11:20 / 3교시 준비 11:45·시험 11:50~12:40. 종료 12:40 후 급식 먹고 정리·하교(싸가기 불가). 12/11만 점심 없음.
- 시험실 이동(전원): 앞번호 1~13 → 4층 406호(표찰 1-6, 원 1-7교실) / 뒷번호 14~31 → 4층 402호(표찰 2-6, 원 2-7교실). 별도 고사실: 4층 409 공용학습실·410 외국어전용실.
- 사이트 KV `data` 에 옛 값이 남아 있어도 `cloudflare/src/official.js` 가 응답 직전에 공식 값으로 덮어씀(KV 원본은 그대로).

## 코드 구조 한눈에 (cloudflare/)
- `src/index.js` 라우터 + Durable Object(Board: 칠판 원격·방송·교실 알림·청소 기록). `src/daily.js` 자동 알림장. `src/official.js` 공식 시험 정보 덮어쓰기. `src/meals_manual.js` 급식표 직접 입력(NEIS에 없을 때만 사용).
- `public/` 정적 화면: `app.js`(학생·교사 앱) `kiosk.js`(전자칠판) `game.js`(미니게임) `cheer.html`(로그인 없는 응원·편지 페이지). `build-assets.js` 가 `src/assets.js` 로 묶음 → **public 을 고치면 `node build-assets.js` 후 배포**.
- 점검: `bash check.sh`(문법·충돌 흔적·단위 테스트·빌드) → `npx wrangler deploy`. 단위 테스트는 `node test/unit.mjs`.
- 서버 저장 항목(KV): `data` `roster` `cheer` `seats` `dday` `rank:*` `cleanlog:날짜` `annimg:*`(사진, 15일) `meal:날짜`(캐시). 관리자 백업은 `/api/export`.
- android/: GitHub Actions 가 APK 를 빌드해 `board-apk` 릴리스에 올림 → 칠판 앱이 10분마다 확인해 스스로 업데이트.

## poster-tools/
- `templates/*.dc.html` : Design 캔버스용 `.dc.html` 원본 (notice-polaroid = 매일 알림장 템플릿, exam-move-* = 이동교실 포스터).
- `scripts/gen22.py` : 4:3 이동교실 포스터 생성기 (파이썬 문자열 템플릿), `export22.py` : Playwright로 2× PNG 내보내기. 
  - 스크립트 안의 `S = pathlib.Path('/tmp/claude-0/...')` 절대경로는 환경에 맞게 수정.
  - 폰트는 로컬 `@fontsource/{black-han-sans,do-hyeon,east-sea-dokdo,song-myung}` 설치 후 경로 지정 (`npm i @fontsource/black-han-sans @fontsource/do-hyeon @fontsource/east-sea-dokdo @fontsource/song-myung`).
- `example_*.png` : 결과물 예시.
- 포스터는 Claude 아티팩트(Design 타입)로도 발행했었음. Claude Code에서는 PNG/HTML만 다루면 됨.
