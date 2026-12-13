(function () {
  'use strict';

  var COST_MAP = { '잡몹': 1, '공통': 1, '일반': 2, '진로': 3, '융합': 4, '진로(고시외)': 5 };
  var COST_COLS = { 1: '#64748b', 2: '#10b981', 3: '#3b82f6', 4: '#a855f7', 5: '#f59e0b' };
  var SEM_NAMES = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  var ROUND_NAMES = ['수업', '중간고사', '기말고사'];
  var POP_CAPS = [3, 4, 5, 6, 7, 8];
  // 실제 롤체 진행: 1스테이지=1-2·1-3·1-4 몬스터(3판), 2스테이지부터는 x-1,2,3,(4 캐러셀 생략),5,6 PvP + x-7 몬스터(6판)
  var STAGE_NUMS = [1, 2, 3, 5, 6, 7], TOTAL_RDS = 33;
  function gidx(sem, k) { return sem === 0 ? k : 3 + (sem - 1) * 6 + k; }
  function decIdx(i) { return i < 3 ? { sem: 0, k: i } : { sem: 1 + Math.floor((i - 3) / 6), k: (i - 3) % 6 }; }
  function isPveRd(sem, k) { return sem === 0 || k === 5; }
  function rdLabel(sem, k) { return (sem + 1) + '-' + (sem === 0 ? k + 2 : STAGE_NUMS[k]); }
  function lastK(sem) { return sem === 0 ? 2 : 5; }
  var ODDS = [
    [70, 28, 2, 0, 0],
    [52, 36, 10, 2, 0],
    [36, 36, 22, 5, 1],
    [24, 34, 28, 11, 3],
    [16, 28, 32, 18, 6],
    [10, 22, 32, 24, 12]
  ];

  var GROUP_META = {
    '잡몹': { ico: '👾', col: '#7dd3fc', tiers: [99], skill: '몸통박치기', desc: '' },
    '국어': { ico: '📖', col: '#fb7185', tiers: [2, 4, 6], skill: '서술형 폭탄', desc: '', fxg: 1, all: 1, fx: [{ aspd: 0.15 }, { aspd: 0.32, atk: 0.1 }, { aspd: 0.55, atk: 0.22 }] },
    '수학': { ico: '📐', col: '#60a5fa', tiers: [2, 4, 6], skill: '정답 처리', desc: '', fxg: 1, all: 1, fx: [{ crit: 0.12, cd: 0.1 }, { crit: 0.26, cd: 0.22 }, { crit: 0.45, cd: 0.38 }] },
    '영어': { ico: '🔤', col: '#34d399', tiers: [2, 4, 6], skill: '원어민 속독', desc: '', fxg: 1, all: 1, fx: [{ atk: 0.1 }, { atk: 0.24, range: 1 }, { atk: 0.42, range: 1 }] },
    '사회': { ico: '🌍', col: '#fbbf24', tiers: [99], skill: '합의 도출', desc: '' },   // 도트·스킬용 큰 교과 (시너지는 아래 세부 그룹)
    '과학': { ico: '🔬', col: '#a78bfa', tiers: [2, 3], skill: '화학 폭발', desc: '', fxg: 1, all: 1, fx: [{ skill: 0.18, mana: 4 }, { skill: 0.4, mana: 8 }] },
    '물리': { ico: '⚛️', col: '#818cf8', tiers: [2, 3], skill: '화학 폭발', desc: '', fxg: 1, fx: [{ aspd: 0.2, skill: 0.2 }, { aspd: 0.45, skill: 0.45 }] },
    '화학': { ico: '🧪', col: '#c084fc', tiers: [2, 3], skill: '화학 폭발', desc: '', fxg: 1, fx: [{ skill: 0.35 }, { skill: 0.75 }] },
    '생명': { ico: '🧬', col: '#4ade80', tiers: [2, 3], skill: '화학 폭발', desc: '', fxg: 1, fx: [{ ls: 0.16, regen: 0.015 }, { ls: 0.32, regen: 0.032 }] },
    '지구': { ico: '🌋', col: '#fb923c', tiers: [2, 3], skill: '화학 폭발', desc: '', fxg: 1, fx: [{ def: 22, shield: 160 }, { def: 48, shield: 340 }] },
    '역사': { ico: '🏛️', col: '#d97706', tiers: [2, 3], skill: '합의 도출', desc: '', fxg: 1, fx: [{ hp: 0.25 }, { hp: 0.55, revive: .4 }] },
    '지리': { ico: '🧭', col: '#22c55e', tiers: [2, 3], skill: '합의 도출', desc: '', fxg: 1, fx: [{ range: 1, aspd: 0.18 }, { range: 1, aspd: 0.4 }] },
    '일반사회': { ico: '⚖️', col: '#fbbf24', tiers: [2, 3, 4], skill: '합의 도출', desc: '', fxg: 1, fx: [{ shield: 180, hp: 0.1 }, { shield: 320, hp: 0.2 }, { shield: 500, hp: 0.32 }] },
    '윤리': { ico: '☯️', col: '#f59e0b', tiers: [2, 3], skill: '합의 도출', desc: '', fxg: 1, fx: [{ regen: 0.02, hp: 0.18 }, { regen: 0.042, hp: 0.38 }] },
    '체육': { ico: '⚽', col: '#f97316', tiers: [2, 3], skill: '전력 질주', desc: '', fxg: 1, all: 1, fx: [{ hp: 0.16 }, { hp: 0.34 }] },
    '예술': { ico: '🎨', col: '#f472b6', tiers: [2, 3], skill: '앙상블 합주', desc: '', fxg: 1, all: 1, fx: [{ shield: 140 }, { shield: 300 }] },
    '기술가정정보': { ico: '💻', col: '#2dd4bf', tiers: [2, 4, 5], skill: '알고리즘', desc: '', fxg: 1, all: 1, fx: [{ item: 0.28, atk: 0.06, hp: 0.06 }, { item: 0.6, atk: 0.14, hp: 0.14 }, { item: 0.95, atk: 0.22, hp: 0.22, aspd: 0.15 }] },
    '제2외국어': { ico: '🗣️', col: '#818cf8', tiers: [2, 3], skill: '동시 통역', desc: '첫 사망 아군 1회 부활 · 체력 +18/38%', fxg: 1, fx: [{ hp: 0.18 }, { hp: 0.38 }] },
    '교양': { ico: '🌱', col: '#a3e635', tiers: [2, 4, 6], skill: '인성 격려', desc: '', fxg: 1, all: 1, low: 1, fx: [{ atk: 0.14, hp: 0.14 }, { atk: 0.28, hp: 0.28 }, { atk: 0.48, hp: 0.48 }] }
  };
  (function () {   // 시너지 설명은 실제 효과 수치(fx)에서 자동 생성 — 수치를 바꿔도 설명이 어긋나지 않게
    var LAB = [['aspd', '공속', 1], ['atk', '공격', 1], ['hp', '체력', 1], ['crit', '치명', 1], ['cd', '치명피해', 1], ['skill', '스킬피해', 1], ['ls', '흡혈', 1], ['regen', '회복', 1], ['def', '방어', 0], ['shield', '보호막', 0], ['item', '아이템 효과', 1], ['mana', '마나', 0]];
    var NOTE = { '영어': '2단계부터 사거리 +1', '역사': '3명이면 부활 40%', '제2외국어': '첫 사망 아군 1회 부활', '교양': '1~3코 유닛만', '화학': '화상 폭발', '지리': '사거리 +1', '과학': '마나 회복 ↑' };
    Object.keys(GROUP_META).forEach(function (g) {
      var m = GROUP_META[g]; if (!m.fx || m.tag || !m.fxg) return;
      var parts = [];
      LAB.forEach(function (l) {
        var vs = m.fx.map(function (f) { return f[l[0]] || 0; }); if (!vs.some(function (v) { return v; })) return;
        var n = vs.map(function (v) { var x = l[2] ? Math.round(v * 100) : Math.round(v * (l[0] === 'regen' ? 1000 : 1) / (l[0] === 'regen' ? 10 : 1)); return l[0] === 'regen' ? (Math.round(v * 1000) / 10) : x; });
        parts.push(l[1] + ' +' + n.join('/') + (l[2] ? '%' : ''));
      });
      if (NOTE[g]) parts.push(NOTE[g]);
      m.desc = parts.join(' · ');
    });
  })();

  var SERIES_PAIRS = [];   // 숫자 과목을 통합해서 시리즈 시너지는 폐지
  var SERIES_OLD = [
    ['공통국어1', '공통국어2'], ['공통수학1', '공통수학2'], ['공통영어1', '공통영어2'],
    ['한국사1', '한국사2'], ['통합사회1', '통합사회2'], ['통합과학1', '통합과학2'],
    ['과학탐구실험1', '과학탐구실험2'], ['체육1', '체육2'], ['스포츠 생활1', '스포츠 생활2']
  ];

  // 기본 재료 8종 + 합성 36종(롤체처럼 재료 둘을 포개면 완성) + 특수 2종 + 유물 6종. m=스탯, ps=전투 중 발동하는 특수 효과
  var ITEMS = {
    pencil: { name: '연필', ico: '✏️', base: 1, desc: '공격 +25%', m: { atk: 0.25 } },
    pen: { name: '컴퓨터용 사인펜', ico: '🖊️', base: 1, desc: '치명타 +25%', m: { crit: 0.25 } },
    tape: { name: '수정테이프', ico: '🩹', base: 1, desc: '체력 +12% · 사망 시 35%로 부활', m: { hp: 0.12, revive: 0.35 } },
    eraser: { name: '지우개', ico: '🧽', base: 1, desc: '방어 +35 · 보호막 +160', m: { def: 35, shield: 160 } },
    ruler: { name: '자', ico: '📐', base: 1, desc: '공격속도 +25%', m: { aspd: 0.25 } },
    sharp: { name: '샤프심', ico: '🎯', base: 1, desc: '마나 +5 (공격마다 더 빨리 스킬)', m: { mana: 5 } },
    marker: { name: '형광펜', ico: '💡', base: 1, desc: '스킬 피해 +30%', m: { skill: 0.3 } },
    tumbler: { name: '텀블러', ico: '🥛', base: 1, desc: '체력 +8% · 초당 회복 1.5%', m: { hp: 0.08, regen: 0.015 } },
    sharpener: { name: '연필깎이', ico: '⚙️', desc: '전투 공격 +45% (전투 후 압수!)', m: { atk: 0.45 } },
    watch: { name: '스마트워치', ico: '⌚', desc: '올스탯 +60% (부정행위 체력 -12)', m: { atk: 0.6, hp: 0.6, aspd: 0.3 } },
    c_pp: { name: '연필 한 다스', ico: '🎁', combo: 1, desc: '공격 +60% · 체력 30%↓ 적에게 +30% 피해', m: { atk: 0.6 }, ps: { exec: 0.3 } },
    c_pe: { name: '밑줄 쫙', ico: '🌈', combo: 1, desc: '공격 +25% · 치명 +30% · 치피 +35% · 공격마다 적 방어 -6 (5중첩)', m: { atk: 0.25, crit: 0.3, cd: 0.35 }, ps: { shred: 6 } },
    c_pt: { name: '필통', ico: '🎒', combo: 1, desc: '공격 +25% · 흡혈 18% · 체력 35%↓ 시 보호막 25% (1회)', m: { atk: 0.25, ls: 0.18 }, ps: { lowShield: 0.25 } },
    c_pr: { name: '노트 필기', ico: '📜', combo: 1, desc: '공격 +25% · 방어 +30 · 보호막 · 받은 피해 20% 반사', m: { atk: 0.25, def: 30, shield: 150 }, ps: { thorns: 0.2 } },
    c_ps: { name: '정밀 도면', ico: '🔭', combo: 1, desc: '공격 +25% · 공속 +30% · 사거리 +1 · 공격이 옆 적에게 50% 튐', m: { atk: 0.25, aspd: 0.3, range: 1 }, ps: { chain: 0.5 } },
    c_ph: { name: '샤프 연필', ico: '🔥', combo: 1, desc: '공격 +25% · 마나 · 스킬 후 마나 30 환급', m: { atk: 0.25, mana: 5 }, ps: { castRefund: 30 } },
    c_pm: { name: '형광 필기', ico: '📖', combo: 1, desc: '공격 +25% · 스킬 +30% · 공격이 3초간 화상', m: { atk: 0.25, skill: 0.3 }, ps: { burn: 0.3 } },
    c_pu: { name: '보온 도시락', ico: '🍱', combo: 1, desc: '공격 +25% · 체력 · 회복 · 처치할 때마다 공격 +10%', m: { atk: 0.25, hp: 0.08, regen: 0.015 }, ps: { killAtk: 0.1 } },
    c_ee: { name: '채점 펜', ico: '✅', combo: 1, desc: '치명 +55% · 치피 +70% · 체력 30%↓ 적에게 +35% 피해', m: { crit: 0.55, cd: 0.7 }, ps: { exec: 0.35 } },
    c_et: { name: '정정 서명', ico: '🪶', combo: 1, desc: '치명 +25% · 부활 40% · 회피 15%', m: { crit: 0.25, revive: 0.4 }, ps: { dodge: 0.15 } },
    c_er: { name: '방어 펜', ico: '🛡️', combo: 1, desc: '치명 +25% · 방어 +30 · 받는 피해 -10%', m: { crit: 0.25, def: 30 }, ps: { dr: 0.1 } },
    c_es: { name: '레이저 포인터', ico: '🔴', combo: 1, desc: '치명 +25% · 공속 +35% · 공격마다 공속 +4% (8중첩)', m: { crit: 0.25, aspd: 0.35 }, ps: { ramp: 0.04 } },
    c_eh: { name: '마킹 펜', ico: '📍', combo: 1, desc: '치명 +25% · 마나 · 공격 20% 확률로 기절 0.8초', m: { crit: 0.25, mana: 5 }, ps: { stun: 0.2 } },
    c_em: { name: '스포트라이트', ico: '⭐', combo: 1, desc: '치명 +25% · 스킬 +30% · 스킬 후 3초간 공속 증가', m: { crit: 0.25, skill: 0.3 }, ps: { castHaste: 3 } },
    c_eu: { name: '커피 한 잔', ico: '🍎', combo: 1, desc: '치명 +25% · 체력 · 회복 · 공격마다 마나 +4', m: { crit: 0.25, hp: 0.08, regen: 0.015 }, ps: { manaHit: 4 } },
    c_tt: { name: '응급 처치', ico: '💚', combo: 1, desc: '체력 +25% · 부활 70% · 3초마다 가장 아픈 아군 3% 회복', m: { hp: 0.25, revive: 0.7 }, ps: { aura: 0.03 } },
    c_tr: { name: '보건실 침대', ico: '🪑', combo: 1, desc: '체력 +35% · 회복 2% · 받는 피해 -8%', m: { hp: 0.35, regen: 0.02 }, ps: { dr: 0.08 } },
    c_ts: { name: '구급 자', ico: '🌼', combo: 1, desc: '체력 +25% · 공속 +20% · 스킬 후 가장 아픈 아군 12% 회복', m: { hp: 0.25, aspd: 0.2 }, ps: { castHeal: 0.12 } },
    c_th: { name: '명상 타이머', ico: '⏳', combo: 1, desc: '체력 +25% · 마나 · 전투 시작 마나 40', m: { hp: 0.25, mana: 5 }, ps: { startMana: 40 } },
    c_tm: { name: '보건 교과서', ico: '🕯️', combo: 1, desc: '체력 +25% · 스킬 +30% · 스킬 후 최대체력 12% 보호막', m: { hp: 0.25, skill: 0.3 }, ps: { castShield: 0.12 } },
    c_tu: { name: '따뜻한 차', ico: '🍙', combo: 1, desc: '체력 +30% · 회복 3% · 전투 시작 시 보호막 20%', m: { hp: 0.3, regen: 0.03 }, ps: { startShield: 0.2 } },
    c_rr: { name: '철벽 금고', ico: '🏦', combo: 1, desc: '방어 +90 · 보호막 +420 · 받는 피해 -12%', m: { def: 90, shield: 420 }, ps: { dr: 0.12 } },
    c_rs: { name: '방패 열쇠', ico: '🔑', combo: 1, desc: '방어 +45 · 공속 +25% · 사거리 +1 · 받은 피해 15% 반사', m: { def: 45, aspd: 0.25, range: 1 }, ps: { thorns: 0.15 } },
    c_rh: { name: '안전 가방', ico: '🏠', combo: 1, desc: '방어 · 보호막 · 마나 · 스킬 후 최대체력 10% 보호막', m: { def: 35, shield: 160, mana: 5 }, ps: { castShield: 0.1 } },
    c_rm: { name: '수정 마커', ico: '🌙', combo: 1, desc: '방어 · 보호막 · 스킬 +30% · 공격 25% 확률로 침묵 2초', m: { def: 35, shield: 160, skill: 0.3 }, ps: { sil: 0.25 } },
    c_ru: { name: '보온 가방', ico: '🌳', combo: 1, desc: '방어 · 보호막 · 회복 · 체력 35%↓ 시 보호막 30% (1회)', m: { def: 35, shield: 160, hp: 0.08, regen: 0.015 }, ps: { lowShield: 0.3 } },
    c_ss: { name: '광속 눈금자', ico: '⚡', combo: 1, desc: '공속 +75% · 공격마다 공속 +3% (8중첩)', m: { aspd: 0.75 }, ps: { ramp: 0.03 } },
    c_sh: { name: '스톱워치', ico: '🔔', combo: 1, desc: '공속 +25% · 마나 · 스킬 후 4초간 공속 급증', m: { aspd: 0.25, mana: 5 }, ps: { castHaste: 4 } },
    c_sm: { name: '가이드라인', ico: '🚩', combo: 1, desc: '공속 +25% · 스킬 +30% · 4초마다 가까운 적에게 번개 (공격력 100%)', m: { aspd: 0.25, skill: 0.3 }, ps: { pulse: 1.0 } },
    c_su: { name: '조깅 물병', ico: '⚽', combo: 1, desc: '공속 +25% · 체력 · 회복 · 회피 12%', m: { aspd: 0.25, hp: 0.08, regen: 0.015 }, ps: { dodge: 0.12 } },
    c_hh: { name: '샤프심 한 통', ico: '🧪', combo: 1, desc: '마나 +12 · 전투 시작 마나 50', m: { mana: 12 }, ps: { startMana: 50 } },
    c_hm: { name: '암기 노트', ico: '💬', combo: 1, desc: '스킬 +60% · 마나 · 스킬 후 마나 50 환급', m: { mana: 5, skill: 0.6 }, ps: { castRefund: 50 } },
    c_hu: { name: '에너지 드링크', ico: '🍀', combo: 1, desc: '마나 · 체력 · 회복 · 처치 시 마나 +50', m: { mana: 5, hp: 0.08, regen: 0.015 }, ps: { killMana: 50 } },
    c_mm: { name: '형광펜 세트', ico: '🎨', combo: 1, desc: '스킬 +70% · 체력 50%↓ 시 공격 +35%', m: { skill: 0.7 }, ps: { berserk: 0.35 } },
    c_mu: { name: '허브차', ico: '🌱', combo: 1, desc: '스킬 +30% · 체력 · 회복 · 3초마다 가장 아픈 아군 5% 회복', m: { skill: 0.3, hp: 0.1, regen: 0.02 }, ps: { aura: 0.05 } },
    c_uu: { name: '보온병', ico: '☁️', combo: 1, desc: '체력 +40% · 회복 3% · 쓰러질 때 폭발 (최대체력 50%)', m: { hp: 0.4, regen: 0.03 }, ps: { deathBlast: 0.5 } },
    art_trophy: { name: '전교 1등 트로피', ico: '🏆', art: 1, desc: '공격·체력 +35% · 처치할 때마다 공격 +15%', m: { atk: 0.35, hp: 0.35 }, ps: { killAtk: 0.15 } },
    art_cap: { name: '합격 목걸이', ico: '🎓', art: 1, desc: '방어 +60 · 보호막 +300 · 체력 +20% · 받는 피해 -15%', m: { def: 60, shield: 300, hp: 0.2 }, ps: { dr: 0.15 } },
    art_note: { name: '시험 족보', ico: '👑', art: 1, desc: '스킬 +80% · 마나 · 스킬 후 마나 50 환급', m: { skill: 0.8, mana: 8 }, ps: { castRefund: 50 } },
    art_coffee: { name: '야자 에너지', ico: '💥', art: 1, desc: '공속 +50% · 공격 +20% · 공격마다 공속 +5% (8중첩)', m: { aspd: 0.5, atk: 0.2 }, ps: { ramp: 0.05 } },
    art_perfect: { name: '만점 답안지', ico: '👀', art: 1, desc: '치명 +40% · 치피 +60% · 공격 +20% · 체력 30%↓ 적에게 +50% 피해', m: { crit: 0.4, cd: 0.6, atk: 0.2 }, ps: { exec: 0.5 } },
    art_letter: { name: '학부모 확인서', ico: '💰', art: 1, desc: '체력 +50% · 부활 60% · 3초마다 가장 아픈 아군 5% 회복', m: { hp: 0.5, revive: 0.6 }, ps: { aura: 0.05 } }
  };
  var BASE_ORDER = ['pencil', 'pen', 'tape', 'eraser', 'ruler', 'sharp', 'marker', 'tumbler'], BASE_LTR = 'petrshmu'.split('');
  var COMBOS = {}; (function () { for (var i = 0; i < 8; i++) for (var j = i; j < 8; j++) COMBOS[[BASE_ORDER[i], BASE_ORDER[j]].sort().join('+')] = 'c_' + BASE_LTR[i] + BASE_LTR[j]; })();
  (function () {   // 화질 버튼: 자동 → 높음 → 낮음 순환, 선명도는 우클릭/길게
    var b = document.getElementById('btnQual'); if (!b) return;
    var modes = ['auto', 'hi', 'low'], names = { auto: '자동', hi: '높음', low: '낮음' };
    function cur() { try { return localStorage.getItem('osong_q') || 'auto'; } catch (e) { return 'auto'; } }
    function lab() { b.title = '화질: ' + names[cur()] + ' (눌러서 변경)'; }
    var longDone = false;
    b.addEventListener('click', function () { if (longDone) { longDone = false; return; } var n = modes[(modes.indexOf(cur()) + 1) % 3]; if (window.__setQualityMode) window.__setQualityMode(n); lab(); gToast('🖼 화질: <b>' + names[n] + '</b>', 'syn', 1800); });
    var pt = null; b.addEventListener('pointerdown', function () { pt = setTimeout(function () { pt = null; longDone = true; var v; try { v = parseFloat(localStorage.getItem('osong_dot')) || 1; } catch (e) { v = 1; } var n = v <= 0.8 ? 1 : v <= 1 ? 1.5 : 0.75; if (window.__setDotScale) window.__setDotScale(n); gToast('🔍 선명도: <b>' + (n < 1 ? '아주 선명' : n === 1 ? '보통' : '부드러움') + '</b>', 'syn', 1800); }, 650); });
    ['pointerup', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, function () { if (pt) { clearTimeout(pt); pt = null; } }); });
    lab();
  })();
  window.__tftFight = function () { return fight; };
  window.__tftG = function () { return G; };   // 점검용
  window.__tftEnd = function (g) { showEndModal(!!g); };   // 점검용
  window.__tftEquip = function (ii, bi) { selItemIdx = ii; equipItem(G.board[bi]); return fight ? fight.units.filter(function (c) { return c.uid === G.board[bi].id; }).map(function (c) { return [c.atk, c.maxHp, (c.items || []).length]; })[0] : null; };
  window.__tftSel = function (loc, idx) { var u = loc === 'board' ? G.board[idx] : G.bench[idx]; selUnit = { loc: loc, idx: idx, id: u && u.id }; if (u && loc === 'board') { selUnit.r = u.r; selUnit.c = u.c; } renderAll(); };
  var COMBO_ITEMS = Object.keys(ITEMS).filter(function (k) { return ITEMS[k].combo; });
  var ARTIFACTS = Object.keys(ITEMS).filter(function (k) { return ITEMS[k].art; });
  function combineItems(a, b) { var A = ITEMS[a], B = ITEMS[b]; if (!A || !B || !A.base || !B.base) return null; return COMBOS[[a, b].sort().join('+')] || null; }
  var BASE_ITEMS = Object.keys(ITEMS).filter(function (k) { return ITEMS[k].base; });
  function showItemDex() {
    function row(ic, nm, ds) { return '<div class="idx-r"><span class="ic">' + ic + '</span><b>' + nm + '</b><small>' + ds + '</small></div>'; }
    var h = '<div class="idx"><h4>기본 재료 8종</h4>' + BASE_ITEMS.map(function (k) { var it = ITEMS[k]; return row(it.ico, it.name, it.desc); }).join('') +
      '<h4>합성 36종 (재료 두 개를 포개면 완성!)</h4>' + Object.keys(COMBOS).map(function (k) { var p = k.split('+'), it = ITEMS[COMBOS[k]]; return row(ITEMS[p[0]].ico + '+' + ITEMS[p[1]].ico, it.ico + ' ' + it.name, it.desc); }).join('') +
      '<h4>특수 · 유물 (몬스터 보스가 떨어뜨려요)</h4>' + ['sharpener', 'watch'].concat(ARTIFACTS).map(function (k) { var it = ITEMS[k]; return row(it.ico, it.name, it.desc); }).join('') + '</div>';
    showModal('📖 아이템 도감', '몬스터를 잡으면 아이템이 나와요 · 유닛 하나에 최대 3개', h, [{ label: '닫기', pri: true }]);
    var mc = document.querySelector('#modal .os-mcard'); if (mc && !mc.querySelector('.os-mx')) { var xb = document.createElement('button'); xb.type = 'button'; xb.className = 'os-mx'; xb.textContent = '×'; xb.addEventListener('click', function () { document.getElementById('modal').hidden = true; }); mc.insertBefore(xb, mc.firstChild); }
  }


