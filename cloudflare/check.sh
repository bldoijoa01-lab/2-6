#!/bin/bash
# 배포 전 점검: 문법 · 병합 충돌 흔적 · 자동 점검 · 정적 파일 생성. 사용: bash check.sh
cd "$(dirname "$0")" || exit 1
fail=0
for f in public/*.js src/index.js src/daily.js src/official.js src/meals_manual.js build-assets.js; do node --check "$f" >/dev/null 2>&1 || { echo "✗ 문법 오류: $f"; fail=1; }; done
if grep -ln '^<<<<<<<\|^>>>>>>>' public/*.js public/*.html public/*.css src/*.js ../README.md 2>/dev/null | grep -v assets.js; then echo "✗ 병합 충돌 흔적이 남아 있어요"; fail=1; fi
node test/unit.mjs >/dev/null 2>&1 || { echo "✗ test/unit.mjs 실패"; node test/unit.mjs; fail=1; }
node build-assets.js >/dev/null 2>&1 || { echo "✗ build-assets 실패"; fail=1; }
[ $fail = 0 ] && echo "✅ 점검 통과 (배포해도 좋아요)" || { echo "배포 전에 위 문제를 고쳐 주세요"; exit 1; }
