  // ---- Seeded PRNG (mulberry32) ----
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rng() {
    if (!G) return Math.random();
    if (!G._rngFn) G._rngFn = makeRng(G.rngState || G.seed);
    var v = G._rngFn();
    G.rngState = (G.rngState + 1) >>> 0;
    return v;
  }
  function randInt(n) { return Math.floor(rng() * n); }

  // ---- 증강: 등급(1 실버 · 2 골드 · 3 프리즘) · 학기 시작마다 3택1 · 재수강(다시 뽑기) 1회 · 포기하면 학점 ----
  function agAdd(k, v) { G.augStats[k] = (G.augStats[k] || 0) + v; }
  function giveItemKey(k) { if (G.items.length >= 10) { G.gold += 2; return false; } G.items.push(k); return true; }
  var AUGS = [
    // 실버: 가볍고 확실한 보너스 · 소소한 도박
    { k: 'atk', t: 1, ico: '⚔️', name: '열공 모드', desc: '아군 전원 공격력 +10% (영구)', fn: function () { agAdd('atk', 0.10); } },
    { k: 'hp', t: 1, ico: '🛡️', name: '체력 단련', desc: '아군 전원 체력 +12% (영구)', fn: function () { agAdd('hp', 0.12); } },
    { k: 'aspd', t: 1, ico: '⚡', name: '벼락치기', desc: '아군 전원 공격속도 +10% (영구)', fn: function () { agAdd('aspd', 0.10); } },
    { k: 'gold', t: 1, ico: '💰', name: '장학금', desc: '즉시 +10학점', fn: function () { G.gold += 10; } },
    { k: 'item', t: 1, ico: '🎁', name: '보급품', desc: '기본 시험 아이템 2개', fn: function () { for (var i = 0; i < 2; i++) giveItemKey(BASE_ITEMS[randInt(BASE_ITEMS.length)]); } },
    { k: 'luck', t: 1, ico: '🍀', name: '수강신청 운', desc: '고코스트 등장 확률 증가 (영구 · 레벨업해도 유지, 확률표에 🍀로 표시)', fn: function () { G.luck = (G.luck || 0) + 1; } },
    { k: 'heal', t: 1, ico: '💊', name: '보건실 휴식', desc: '내신 체력 +20, +4학점', fn: function () { G.hp = Math.min(100, G.hp + 20); G.gold += 4; } },
    { k: 'xp', t: 1, ico: '📖', name: '청강 신청', desc: '경험치 +8 (레벨업 노려보기)', fn: function () { addXp(8); } },
    { k: 'mag', t: 1, ico: '🧲', name: '분실물 센터', desc: '자석 제거기 +2 · 기본 아이템 1개', fn: function () { G.magnets = (G.magnets || 0) + 2; giveItemKey(BASE_ITEMS[randInt(BASE_ITEMS.length)]); } },
    { k: 'lotto', t: 1, ico: '🎰', name: '학점 복권', desc: '긁어 보자! 즉시 0~24학점 중 랜덤 (평균 12)', fn: function () { var n = randInt(25); G.gold += n; gToast('<b>🎰 복권 결과: 💰 +' + n + '학점!</b>' + (n >= 20 ? '<br><small>대박이다!!</small>' : n <= 2 ? '<br><small>…꽝. 다음엔 되겠지</small>' : ''), 'syn', 3000); } },
    // 골드: 빌드를 바꾸는 보너스
    { k: 'crit', t: 2, ico: '✏️', name: '컴퓨터용 사인펜', desc: '아군 전원 치명타 확률 +15% · 치명타 피해 +40%', fn: function () { agAdd('crit', 0.15); agAdd('cd', 0.4); } },
    { k: 'ls', t: 2, ico: '🧛', name: '야자 흡혈', desc: '아군 전원 피해 흡혈 +12% (때릴수록 회복)', fn: function () { agAdd('ls', 0.12); } },
    { k: 'skill', t: 2, ico: '🔮', name: '암기왕', desc: '아군 전원 스킬 위력 +40%', fn: function () { agAdd('skill', 0.4); } },
    { k: 'shield', t: 2, ico: '🧥', name: '방탄 교복', desc: '전투 시작 보호막 +220 · 방어 +25', fn: function () { agAdd('shield', 220); agAdd('def', 25); } },
    { k: 'pop', t: 2, ico: '🏫', name: '정원 확대', desc: '필드에 내보낼 수 있는 인원 +1 (영구)', fn: function () { G.popBonus = (G.popBonus || 0) + 1; } },
    { k: 'combo', t: 2, ico: '🧪', name: '완성품 택배', desc: '합성이 끝난 완성 아이템 1개', fn: function () { giveItemKey(COMBO_ITEMS[randInt(COMBO_ITEMS.length)]); } },
    { k: 'freeroll', t: 2, ico: '🎟️', name: '재수강 쿠폰', desc: '앞으로 상점 새로고침 8번 무료', fn: function () { G.freeRolls = (G.freeRolls || 0) + 8; } },
    { k: 'eco', t: 2, ico: '🏦', name: '저축왕', desc: '이자 상한 +3 (최대 8학점) · +3학점', fn: function () { G.interestCap = Math.min(8, (G.interestCap || 5) + 3); G.gold += 3; } },
    { k: 'allin', t: 2, ico: '🎲', name: '올인 베팅', desc: '50%: 공격·체력 +28% / 50%: 내신 체력 -8 (하지만 +10학점 위로금)', fn: function () { if (rng() < 0.5) { agAdd('atk', 0.28); agAdd('hp', 0.28); gToast('<b>🎲 성공!! 공격·체력 +28%</b>', 'syn', 3000); } else { G.hp = Math.max(1, G.hp - 8); G.gold += 10; gToast('<b>🎲 실패… 내신 -8, 위로금 💰 +10</b>', '', 3000); } } },
    // 프리즘: 판을 뒤집는 보너스
    { k: 'art', t: 3, ico: '🏆', name: '유물 상자', desc: '전교 1등 트로피급 유물 아이템 1개 (랜덤)', fn: function () { giveItemKey(ARTIFACTS[randInt(ARTIFACTS.length)]); } },
    { k: 'honor', t: 3, ico: '👑', name: '장학생 선발', desc: '아군 전원 공격·체력 +18% · +15학점', fn: function () { agAdd('atk', 0.18); agAdd('hp', 0.18); G.gold += 15; } },
    { k: 'burst', t: 3, ico: '🔥', name: '야자 풀가동', desc: '아군 전원 공속 +22% · 치명타 +12% · 흡혈 +6%', fn: function () { agAdd('aspd', 0.22); agAdd('crit', 0.12); agAdd('ls', 0.06); } },
    { k: 'whiz', t: 3, ico: '🧠', name: '만점 설계', desc: '아군 전원 스킬 +60% · 공격 +10% · 보호막 +120', fn: function () { agAdd('skill', 0.6); agAdd('atk', 0.10); agAdd('shield', 120); } },
    { k: 'skip', t: 3, ico: '🎓', name: '월반', desc: '레벨 +2 (경험치 즉시 지급 · 필드 인원 증가)', fn: function () { for (var i = 0; i < 2 && lvOf() < 9; i++) addXp(XP_NEED[lvOf()] - (G.xp || 0)); } },
    { k: 'rich', t: 3, ico: '💎', name: '이자 폭주', desc: '이자 상한 8학점으로 + 즉시 +12학점', fn: function () { G.interestCap = 8; G.gold += 12; } }
  ];
  var AUG_ROUNDS = [3, 9, 15, 21, 27];   // 2-1 · 2-2 · 3-1 · 3-2 · 졸업 학기 (학기 첫 라운드)
  var AUG_TIER = { 1: { n: '실버', c: 't1' }, 2: { n: '골드', c: 't2' }, 3: { n: '프리즘', c: 't3' } };
  var AUG_ODDS = [[80, 20, 0], [55, 40, 5], [30, 55, 15], [15, 55, 30], [0, 50, 50]];   // n번째 증강의 실버/골드/프리즘 확률
  function augPick(n, taken) {
    var o = AUG_ODDS[Math.max(0, Math.min(AUG_ODDS.length - 1, n))], pick = [], used = {};
    (taken || []).forEach(function (k) { used[k] = 1; });
    for (var i = 0; i < 3; i++) {
      var r = rng() * 100, t = r < o[0] ? 1 : r < o[0] + o[1] ? 2 : 3;
      var pool = AUGS.filter(function (a) { return a.t === t && !used[a.k]; });
      if (!pool.length) pool = AUGS.filter(function (a) { return !used[a.k]; });
      var a = pool[randInt(pool.length)]; used[a.k] = 1; pick.push(a);
    }
    return pick.sort(function (x, y) { return x.t - y.t; });
  }
  function augChosen(ag) { if (G.augList) G.augList.push(ag.k); }
  var SKILL_DESC = { '국어': '대상 주변 범위 피해', '수학': '가장 약한 적 저격 (체력 낮으면 처형)', '영어': '공속 급증 + 3연사', '사회': '아군 전체 보호막', '과학': '범위 폭발 + 화상', '체육': '적 후열로 돌진 + 기절', '예술': '아군 회복 + 공격 버프', '기술가정정보': '가까운 적 3명 연쇄 타격', '제2외국어': '침묵 + 짧은 기절', '교양': '가장 아픈 아군 회복·보호막' };
  var XP_NEED = { 3: 4, 4: 8, 5: 12, 6: 18, 7: 26, 8: 36 };
  function lvOf() { return G.lv || POP_CAPS[Math.min(5, G.sem)]; }
  function popCap() { return lvOf() + (G.popBonus || 0); }
  function addXp(n) {
    if (!G.lv) G.lv = lvOf(); G.xp = (G.xp || 0) + n;
    while (G.lv < 9 && G.xp >= XP_NEED[G.lv]) { G.xp -= XP_NEED[G.lv]; G.lv++; }
    if (G.lv >= 9) G.xp = 0;
  }
  function buyXp() {
    if (G.finished || G.gold < 4 || lvOf() >= 9) return;
    G.gold -= 4; addXp(4); if (window.Sfx26) Sfx26.play('xp'); saveState(); renderAll();
  }


