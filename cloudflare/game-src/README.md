# game-src — 게임 스크립트 조각

`public/game/app.js`, `public/game/renderer3d.js` 는 **생성물**입니다. 수정은 여기 조각 파일에서 하고,
`cd cloudflare && node build-assets.js` 를 돌리면 번호 순서대로 이어 붙여 `public/game/*.js` 가 만들어집니다.
(조각은 한 IIFE 를 텍스트로 나눈 것이라 서로 같은 변수를 공유합니다. 순서를 바꾸지 마세요.)

- `app/` — 게임 로직 (상수·시너지·합성·상점·전투엔진·연출·캔버스·UI·캐러셀·방/홈/로비·실시간·관전·타이머)
- `renderer3d/` — 3D 렌더러 (화질/후처리·텍스처·정적 병합·맵 소품·시간대·챔피언·포탈·렌더 루프)
