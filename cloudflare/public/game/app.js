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


  // ---- 시너지 도감: 모든 시너지의 단계·효과·구성 과목을 검색/필터로 보기 ----
  function showSynDex() {
    var SE = window.SECRET && window.SECRET.TAGS || {}, secret = !!(G && G.secret);
    var cur = {}; try { calcSynergies(G.board).list.forEach(function (x) { cur[x.key || x.name] = x; }); } catch (e) {}
    function members(g, ai) {
      var out = [];
      Object.keys(SUB_MAP).forEach(function (nm) {
        var s = SUB_MAP[nm]; if (!s || s.mob || s.group === '잡몹') return;
        if (s.teacher && !secret) return;
        var hit = ai ? !!s.ai : (s.teacher ? (s.grp === g || (s.tags || []).indexOf(g) >= 0) : ((s.sub || s.group) === g || (s.tags || []).indexOf(g) >= 0));
        if (hit) out.push(nm);
      });
      return out;
    }
    var own = {}; if (G) G.board.concat(G.bench).forEach(function (u) { if (u) own[u.name] = 1; });
    function chip(nm) {   // 챔피언 칩: 도트 얼굴 + 이름 (코스트 색 테두리, 내가 가진 챔피언은 강조)
      var s = SUB_MAP[nm] || { group: '교양' }, c = 1; try { c = subjectCost(s); } catch (e) {}
      return '<span class="sd-chip c' + c + (own[nm] ? ' own' : '') + '" title="' + esc(nm) + ' · ' + c + '학점"><img alt="" src="' + Sprites.url(nm, s.group) + '"><small>' + esc(nm) + '</small></span>';
    }
    var cats = [{ k: 'subj', t: '📚 교과 시너지', l: [] }, { k: 'attr', t: '🏷️ 계열·속성', l: [] }, { k: 'spec', t: '🌟 특별 시너지', l: [] }];
    if (secret) cats.push({ k: 'tch', t: '🧑‍🏫 선생님 시너지', l: [] });
    Object.keys(GROUP_META).forEach(function (g) {
      var m = GROUP_META[g]; if (!m || m.tiers[0] >= 90 || g === '잡몹') return;
      var isT = !!SE[g]; if (isT && !secret) return;
      var c = isT ? (m.special || (SE[g] && SE[g].special) ? 'spec' : 'tch') : m.tag ? 'attr' : 'subj';
      cats.filter(function (x) { return x.k === c; })[0].l.push({ key: g, name: g, ico: m.ico, col: m.col, tiers: m.tiers, desc: m.desc, mem: members(g, false) });
    });
    var sp = cats.filter(function (x) { return x.k === 'spec'; })[0];
    sp.l.unshift({ key: 'AI', name: 'AI특화', ico: '🤖', col: '#67e8f9', tiers: [2, 4, 6, 8], desc: '공격·체력 +12/24/40/65% · 8명이면 전투 중 자율 학습', mem: members('', true) },
      { key: 'TRIO', name: '수능 트리오', ico: '👑', col: '#fde047', tiers: [3], desc: '국어·수학·영어가 모두 있으면 전 유닛 공격·체력 +12%', mem: members('국어', false).concat(members('수학', false), members('영어', false)).filter(function (n, i, a) { return a.indexOf(n) === i; }) },
      { key: 'FUSION', name: '융합 인재', ico: '🌈', col: '#f0abfc', tiers: [6], desc: '서로 다른 교과 6종 이상이면 전 유닛 올스탯 +28%', mem: [] });
    var body = '<div class="sd"><input id="sdQ" class="sd-q" type="search" placeholder="🔎 시너지·과목 이름 검색" autocomplete="off"><div class="sd-tabs" id="sdTabs"><button type="button" data-k="" class="on">전체</button>' + cats.map(function (c) { return '<button type="button" data-k="' + c.k + '">' + c.t.replace(/^\S+\s/, '') + '</button>'; }).join('') + '</div><div class="sd-list" id="sdList">' +
      cats.map(function (c) {
        return '<h4 data-c="' + c.k + '">' + c.t + ' <small>' + c.l.length + '</small></h4>' + c.l.map(function (x) {
          var st = cur[x.key], tl = x.tiers.filter(function (v) { return v < 90; }), badge = st ? (st.tier > 0 ? '<em class="on">발동 ' + st.tier + '단계 · ' + st.n + '명</em>' : '<em>' + st.n + '명 보유</em>') : '';
          var mem = x.mem.length ? '<div class="sd-m"><span class="sd-ml">필요한 챔피언 ' + x.mem.length + '명 · 가진 ' + x.mem.filter(function (nm) { return own[nm]; }).length + '명</span>' + x.mem.map(chip).join('') + '</div>' : (x.key === 'FUSION' ? '<div class="sd-m"><span class="sd-ml">서로 다른 교과 6종을 모으면 돼요 (아무 챔피언이나 가능)</span></div>' : '');
          return '<div class="sd-r" data-c="' + c.k + '" data-s="' + esc((x.name + ' ' + x.mem.join(' ')).toLowerCase()) + '" style="--c:' + (x.col || '#8f9cc8') + '"><i class="sd-ic">' + x.ico + '</i><div class="sd-b"><div class="sd-h"><b>' + esc(x.name) + '</b><span class="sd-t">' + tl.map(function (v, i) { return st && st.tier === i + 1 ? '<u>' + v + '</u>' : v; }).join(' › ') + '명</span>' + badge + '</div><div class="sd-d">' + esc(x.desc || '효과 설명 없음') + '</div>' + mem + '</div></div>';
        }).join('');
      }).join('') + '</div></div>';
    showModal('📖 시너지 도감', '같은 교과·계열 과목을 모으면 단계별 효과가 켜져요 · 효과 숫자는 단계 순서대로', body, [{ label: '닫기', pri: true }]);
    var m = document.getElementById('modal'); m.classList.add('dex-modal');
    var q = document.getElementById('sdQ'), tab = '';
    function apply() {
      var v = (q.value || '').trim().toLowerCase(), shown = {};
      Array.prototype.forEach.call(document.querySelectorAll('#sdList .sd-r'), function (r) { var ok = (!tab || r.dataset.c === tab) && (!v || r.dataset.s.indexOf(v) >= 0); r.style.display = ok ? '' : 'none'; if (ok) shown[r.dataset.c] = 1; });
      Array.prototype.forEach.call(document.querySelectorAll('#sdList h4'), function (h) { h.style.display = shown[h.dataset.c] ? '' : 'none'; });
    }
    q.addEventListener('input', apply);
    document.getElementById('sdTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.k; Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); apply(); });
  }
  window.__tftSynDex = showSynDex;

  var ALL_SUBJECTS = [];
  var SUB_MAP = {}, NAME_ALIAS = {};
  var G = null;
  var selUnit = null; // { loc: 'board'|'bench', r, c, idx }
  var selItemIdx = -1;
    var hoverCell = null;
  var fight = null; // active combat state
  var speedMul = 1;
  var rafId = 0;
  var lastTime = 0;

  var cv = document.getElementById('arena');
  var ctx = cv.getContext('2d');
  if (window.Fx2D) Fx2D.init(document.getElementById('fxCanvas'));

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


  // ---- 포탈 시스템: 준비시간엔 내 섬, 전투시간엔 포탈을 타고 친구 섬으로 원정(또는 친구가 내 섬에 방문) ----
  var retFx = null;
  function todOn() { try { return localStorage.getItem('tftTod') !== 'off'; } catch (e) { return true; } }
  function todTarget() {   // 학기 안에서 낮(0) → 노을(0.5) → 밤(1)
    var n = G.sem === 0 ? 3 : 6, k = Math.max(0, Math.min(n - 1, G.round | 0));
    return n > 1 ? k / (n - 1) : 0;
  }
  var arrive = null;   // 게임 시작(캐러셀 끝) 도착 연출: 맵에 포탈이 열리고 내 레전드가 걸어 나옴
  function startArrival() { depart = null; petW.x = -4.8; petW.z = 4.5; petW.tx = petW.tz = null; petW.orb = null; arrive = { t: 0, dur: 1.5 }; if (window.Sfx26) Sfx26.play('portal'); }
  var depart = null;   // 본인 판 → 캐러셀 출발 연출: 포탈이 열리고 내 레전드가 뛰어들어감
  function spawnPortalWarp() {
    var old = document.getElementById('portalWarp'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'portalWarp';
    document.body.appendChild(w);
    setTimeout(function () { if (w.parentNode) w.remove(); }, 520);
  }
  function startDepartToCarousel(cb) {
    if (depart || car) { if (!car && cb) cb(); return; }
    petW.tx = petW.tz = null; petW.orb = null;
    depart = { t: 0, dur: 1.05, cb: cb || null, warp: false, sx: petW.x, sz: petW.z };
    if (window.Sfx26) Sfx26.play('portal');
  }
  // ---- 내 레전드(펫) 이동: 바닥을 누르면(우클릭/탭) 그곳으로 걸어가고, 지나가다 구슬에 닿으면 줍는다 (롤체 방식) ----
  window.__tftPet = function () { return petW; };
  var pickFx = [];
  var petW = { x: -4.8, z: 4.5, rot: 0.7, tx: null, tz: null, orb: null, hop: 0, t: 0 };
  function orbWorld(o) { return { x: ((o.gx != null ? o.gx : 3.5) - 3.75) * 1.18, z: ((o.gy != null ? o.gy : 5.0) - 4) * 1.12 }; }
  function petGo(wx, wz, orb) { petW.tx = Math.max(-5.4, Math.min(5.4, wx)); petW.tz = Math.max(-4.6, Math.min(6.4, wz)); petW.orb = orb || null; }
  function petStep(dt) {
    dt = Math.min(0.05, dt || 0.016); for (var pi = pickFx.length - 1; pi >= 0; pi--) { pickFx[pi].t += dt; if (pickFx[pi].t > 0.6) pickFx.splice(pi, 1); } petW.t += dt; petW.hop = 0;
    if (petW.tx != null) {
      var dx = petW.tx - petW.x, dz = petW.tz - petW.z, d = Math.hypot(dx, dz), st = 4.6 * dt;
      if (d <= st) { petW.x = petW.tx; petW.z = petW.tz; petW.tx = petW.tz = null; petW.orb = null; }
      else { petW.x += dx / d * st; petW.z += dz / d * st; var tr = Math.atan2(dx, dz), df = tr - petW.rot; df = Math.atan2(Math.sin(df), Math.cos(df)); petW.rot += df * Math.min(1, dt * 14); petW.hop = Math.abs(Math.sin(petW.t * 13)) * 0.13; }
    }
    if (G && G.orbs && G.orbs.length && !fight) {   // 닿은 구슬은 자동으로 줍는다
      for (var oi = G.orbs.length - 1; oi >= 0; oi--) {
        var ob = G.orbs[oi], ow = orbWorld(ob), od = Math.hypot(ow.x - petW.x, ow.z - petW.z);
        if (od < 0.55) { collectOrb(oi, true); continue; }
        if (od < 1.5) { var pull = Math.min(1, 3.2 * dt / od); ob.gx += (petW.x - ow.x) / 1.18 * pull; ob.gy += (petW.z - ow.z) / 1.12 * pull; }   // 가까이 가면 구슬이 슬쩍 끌려온다
      }
    }
  }
  function portalState(dt) {   // 3D 맵 포탈 + 내 레전드 동선 계산
    var out = { portal: null, pet: null };
    if (retFx) { retFx.t += dt || 0.016; if (retFx.t > 1.0) retFx = null; }
    if (depart) {
      depart.t += dt || 0.016; var dt0 = depart.t, D0 = depart.dur;
      if (dt0 >= 0.78 && !depart.warp) { depart.warp = true; spawnPortalWarp(); }
      if (dt0 >= D0) { var cb0 = depart.cb; depart = null; if (cb0) cb0(); }
      else {
        var op0 = dt0 < 0.25 ? dt0 / 0.25 : dt0 > D0 - 0.15 ? Math.max(0.2, (D0 - dt0) / 0.15) : 1;
        out.portal = { gx: 3.5, gy: 6.4, p: op0, away: true };
        var u0 = Math.max(0, Math.min(1, (dt0 - 0.12) / 0.7)), e0 = u0 * u0 * (3 - 2 * u0);
        var px0 = (3.5 - 3.75) * 1.18, pz0 = (6.4 - 4) * 1.12;
        out.pet = {
          wx: depart.sx + (px0 - depart.sx) * e0,
          wz: depart.sz + (pz0 - depart.sz) * e0,
          scale: u0 > 0.65 ? Math.max(0.01, 1 - (u0 - 0.65) / 0.35) : 1,
          hop: u0 > 0 && u0 < 1 ? Math.abs(Math.sin(u0 * Math.PI * 3)) * 0.35 : 0,
          rotY: Math.atan2(px0 - depart.sx, pz0 - depart.sz)
        };
      }
      return out;
    }
    if (arrive) {
      arrive.t += dt || 0.016; var t = arrive.t, D = arrive.dur;
      if (t >= D) arrive = null;
      else {
        var op = t < 0.3 ? t / 0.3 : t > D - 0.4 ? (D - t) / 0.4 : 1;
        out.portal = { gx: 3.5, gy: 6.4, p: op, away: false };
        var u = Math.max(0, Math.min(1, (t - 0.3) / 0.8)), e = u * u * (3 - 2 * u), sx = -0.3, sz = 2.7, hx = -4.8, hz = 4.5;
        if (t < 0.3) out.pet = { wx: sx, wz: sz, scale: 0.01, hop: 0, rotY: 0.7 };
        else out.pet = { wx: sx + (hx - sx) * e, wz: sz + (hz - sz) * e, scale: Math.min(1, 0.2 + u * 2.4), hop: u < 1 ? Math.abs(Math.sin(u * Math.PI * 3)) * 0.4 * (1 - u) : 0, rotY: u < 1 ? Math.atan2(hx - sx, hz - sz) : 0.7 };
      }
    }
    if (!out.portal && fight && fight.intro > 0 && !fight.noPortal) {
      var iz = Math.min(1, 1 - fight.intro / fight.introMax), pp;
      if (fight.away) pp = iz < 0.5 ? Math.min(iz / 0.1, 1, (0.5 - iz) / 0.06) : Math.min((iz - 0.5) / 0.08, 1, (1 - iz) / 0.1); else pp = Math.min(iz / 0.1, 1, (1 - iz) / 0.15);
      out.portal = { gx: 3.5, gy: fight.away ? 6.4 : 1.8, p: Math.max(0, pp), away: !!fight.away };
      if (fight.away) {   // 내 레전드도 포탈로 뛰어들었다가 상대 섬 포탈에서 나온다
        var hx2 = petW.x, hz2 = petW.z, pw = { x: (3.5 - 3.75) * 1.18, z: (6.4 - 4) * 1.12 }, pe;
        if (iz < 0.5) { pe = Math.max(0, Math.min(1, (iz - 0.08) / 0.3)); pe = pe * pe * (3 - 2 * pe); out.pet = { wx: hx2 + (pw.x - hx2) * pe, wz: hz2 + (pw.z - hz2) * pe, scale: pe > 0.7 ? Math.max(0.01, 1 - (pe - 0.7) / 0.3) : 1, hop: Math.abs(Math.sin(pe * 9)) * 0.3 * (pe > 0 && pe < 1 ? 1 : 0), rotY: Math.atan2(pw.x - hx2, pw.z - hz2) }; }
        else { pe = Math.max(0, Math.min(1, (iz - 0.56) / 0.3)); pe = pe * pe * (3 - 2 * pe); out.pet = { wx: pw.x + (hx2 - pw.x) * pe, wz: pw.z + (hz2 - pw.z) * pe, scale: pe < 0.3 ? Math.max(0.01, pe / 0.3) : 1, hop: Math.abs(Math.sin(pe * 9)) * 0.3 * (pe > 0 && pe < 1 ? 1 : 0), rotY: Math.atan2(hx2 - pw.x, hz2 - pw.z) }; }
      }
    }
    if (!out.portal && retFx) out.portal = { gx: 3.5, gy: 6.4, p: Math.sin(Math.PI * Math.min(1, retFx.t)), away: true };
    return out;
  }
  function portalSwirl(x, y, size, t, hue) {
    var cols = hue === 1 ? ['#ff9ad5', '#c77dff', '#ffffff'] : ['#7be0ff', '#6a7bff', '#ffffff'];
    ctx.fillStyle = 'rgba(10,6,40,.8)'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.8, size * 0.42, 0, 0, 6.283); ctx.fill();
    for (var ring = 0; ring < 3; ring++) for (var i = 0; i < 26; i++) {
      var a = i / 26 * 6.283 + t * (2.4 - ring * 0.5) * (ring % 2 ? -1 : 1), rr = size * (1 - ring * 0.22);
      ctx.fillStyle = cols[(i + ring) % 3]; var px = Math.round((x + Math.cos(a) * rr * 0.92) / 3) * 3, py = Math.round((y + Math.sin(a) * rr * 0.5) / 3) * 3; ctx.fillRect(px, py, 5 - ring, 5 - ring);
    }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x / 3) * 3 - 3, Math.round(y / 3) * 3 - 3, 6, 6);
  }
  function drawPortalFx(f) {
    if (f.intro > 0 && !f.noPortal) {
      var p = 1 - f.intro / f.introMax, t = performance.now() / 1000, big = Math.sin(Math.PI * Math.min(1, p * 1.05)) ;
      var pos = f.away ? proj(3.5, 6.2) : proj(3.5, 1.8);   // 원정: 내 쪽 / 방문: 상대 쪽에서 포탈이 열린다
      portalSwirl(pos.x, pos.y, 120 * big + 6, t, f.away ? 0 : 1);
      var fl = Math.max(0, 1 - Math.abs(p - 0.5) * 5) * (f.away ? 0.8 : 0.3); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + fl + ')'; ctx.fillRect(0, 0, LW, LH); }
    }
  }
  function drawRetFx(dt) {
    if (!retFx) return; retFx.t += dt; if (retFx.t > 1.0) { retFx = null; return; }
    var p = retFx.t / 1.0, pos = proj(3.5, 6.2); portalSwirl(pos.x, pos.y, 110 * Math.sin(Math.PI * p) + 6, performance.now() / 1000, 0);
    ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.7 - p * 1.4) + ')'; ctx.fillRect(0, 0, LW, LH);
    rich('🏠 집으로 귀환!', LW / 2, 140, 22, '#ffffff', 'rgba(20,20,60,.9)', 6);
  }
  function awayPlaque() {
    if (!fight || fight.specNames) return; var nm = fight.oppName || (fight.oppN ? '친구' : '이웃 반');
    var txt = !fight.oppN ? (fight.away ? (fight.intro > fight.introMax * 0.5 ? '🌀 포탈 이동 중…' : '🏝 몬스터 섬 (원정)') : '👾 몬스터가 쳐들어왔어요!') : fight.away ? (fight.intro > fight.introMax * 0.5 ? '🌀 포탈 이동 중…' : '🏝 ' + nm + '의 섬 (원정)') : '🌀 ' + nm + ' 님이 놀러왔어요!';
    ctx.font = '900 16px system-ui,sans-serif'; var w = ctx.measureText(txt).width + 60; ctx.fillStyle = 'rgba(20,16,40,.88)'; ctx.fillRect(LW / 2 - w / 2, 106, w, 26); ctx.strokeStyle = fight.away ? "#a855f7" : "#d9b44a"; ctx.lineWidth = 3; ctx.strokeRect(LW / 2 - w / 2, 106, w, 26);
    rich(txt, LW / 2, 120, 16, '#ffffff', 'rgba(0,0,0,.6)', 3);
  }

  // ---- 미니맵: 모든 섬 + 포탈 이동 경로 ----
  var miniCv = document.getElementById('miniMap'), miniHits = [], miniT = 0;
  function miniPlayers() {
    if (G && G.pvp && G.rs && G.rs.players) { var me = G.rs.players.filter(function (p) { return p.n === G.me; }), ot = G.rs.players.filter(function (p) { return p.n !== G.me; }); return me.concat(ot).map(function (p) { return { n: p.n, name: p.name, alive: p.alive, hp: p.hp, me: p.n === G.me }; }); }
    var names = ['나', '1반', '3반', '4반', '5반', '7반', '8반', '9반'], out = []; names.forEach(function (nm, i) { out.push({ n: i === 0 ? 0 : i, name: i === 0 ? '내 섬' : '2-' + nm.replace('반', '') + '반'.replace('', ''), alive: true, hp: 100, me: i === 0, ai: true }); }); return out;
  }
  function drawMini(now) {
    if (!miniCv || !G || miniCv.offsetParent === null) return;
    if (now - miniT < (fight ? 125 : 250)) return; miniT = now;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1), cssW = miniCv.clientWidth || 176, k = cssW / 176 * dpr;
    if (miniCv.width !== Math.round(176 * k)) { miniCv.width = Math.round(176 * k); miniCv.height = Math.round(124 * k); }
    var c = miniCv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = false;
    var S = SEAS[Math.min(5, G.sem)], t = now / 1000; c.fillStyle = S.sea[1]; c.fillRect(0, 0, 176, 124); c.fillStyle = S.sea[0]; c.fillRect(0, 0, 176, 62);
    for (var w = 0; w < 40; w++) { c.fillStyle = S.sea[2]; c.fillRect(Math.floor(hsh(w) * 170), Math.floor(hsh(w + 50) * 120), 4, 1); }
    var pl = miniPlayers(), N = pl.length, pos = [];
    pl.forEach(function (p, i) { var a = Math.PI / 2 + i / N * 6.283; pos.push({ x: Math.round(88 + Math.cos(a) * 66), y: Math.round(60 + Math.sin(a) * 38) }); });
    var rivalIdx = -1; if (fight) rivalIdx = fight.oppN ? pl.findIndex(function (p) { return p.n === fight.oppN; }) : Math.min(N - 1, fight.rival || 1);
    // 포탈 이동선
    if (fight && rivalIdx > 0) {
      var A = pos[0], B = pos[rivalIdx], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - 18;
      for (var i = 0; i <= 18; i++) { var u = i / 18, bx = (1 - u) * (1 - u) * A.x + 2 * (1 - u) * u * mx + u * u * B.x, by = (1 - u) * (1 - u) * A.y + 2 * (1 - u) * u * my + u * u * B.y; c.fillStyle = (i + Math.floor(t * 8)) % 3 === 0 ? '#ffffff' : '#a78bfa'; if (i % 2 === 0) c.fillRect(Math.round(bx), Math.round(by), 2, 2); }
      var pu = fight.away ? ((t * 0.9) % 1) : 1 - ((t * 0.9) % 1); c.fillStyle = '#ffe14d'; c.fillRect(Math.round((1 - pu) * (1 - pu) * A.x + 2 * (1 - pu) * pu * mx + pu * pu * B.x) - 2, Math.round((1 - pu) * (1 - pu) * A.y + 2 * (1 - pu) * pu * my + pu * pu * B.y) - 2, 5, 5);
    }
    miniHits = [];
    pl.forEach(function (p, i) {
      var q = pos[i], me = p.me, foe = i === rivalIdx, W = me ? 30 : 24, Hh = me ? 12 : 9;
      miniHits.push({ x: q.x, y: q.y, r: W / 2 + 3, p: p });
      var alive = p.alive !== false;
      for (var yy = -Hh; yy <= Hh; yy++) { var f = Math.sqrt(Math.max(0, 1 - Math.pow(yy / Hh, 2))), hw = Math.round(W / 2 * f); c.fillStyle = !alive ? '#3a4a5a' : yy > 3 ? S.land[2] : yy > -3 ? S.land[1] : S.land[0]; c.fillRect(q.x - hw, q.y + yy, hw * 2, 1); }
      c.fillStyle = 'rgba(255,255,255,.55)'; for (var xx = -W / 2; xx < W / 2; xx += 3) c.fillRect(Math.round(q.x + xx), q.y + Hh + 1, 2, 1);
      if (alive) { c.fillStyle = S.can[0]; c.fillRect(q.x - 2, q.y - 6, 4, 4); c.fillStyle = S.can[2]; c.fillRect(q.x - 2, q.y - 6, 2, 2); }
      if (me) { c.strokeStyle = '#ffe14d'; c.lineWidth = 2; c.strokeRect(q.x - W / 2 - 2, q.y - Hh - 5, W + 4, Hh * 2 + 9); }
      if (foe) { c.strokeStyle = (Math.floor(t * 4) % 2) ? '#ff4d6d' : '#ff9aa8'; c.lineWidth = 2; c.strokeRect(q.x - W / 2 - 2, q.y - Hh - 5, W + 4, Hh * 2 + 9); }
      c.font = '7px Galmuri11, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText((me ? '나' : (p.name || '').slice(0, 4)), q.x + 1, q.y + Hh + 10); c.fillStyle = me ? '#ffe14d' : '#fff'; c.fillText((me ? '나' : (p.name || '').slice(0, 4)), q.x, q.y + Hh + 9);
      if (G.peek && G.peek.n === p.n) { c.fillStyle = '#7ac8ff'; c.fillRect(q.x - 3, q.y - 14, 6, 6); }
    });
    // 원정 중이면 상대 섬 위에 내 말, 방문 중이면 내 섬 위에 상대 말
    if (fight && rivalIdx > 0) { var at = fight.away ? pos[rivalIdx] : pos[0], col = fight.away ? '#4da3ff' : '#ff4d6d'; c.fillStyle = '#000'; c.fillRect(at.x - 3, at.y - 11, 8, 8); c.fillStyle = col; c.fillRect(at.x - 2, at.y - 10, 6, 6); c.fillStyle = '#fff'; c.fillRect(at.x - 1, at.y - 9, 2, 2); }
    else if (!fight) { c.fillStyle = '#000'; c.fillRect(pos[0].x - 3, pos[0].y - 11, 8, 8); c.fillStyle = '#4da3ff'; c.fillRect(pos[0].x - 2, pos[0].y - 10, 6, 6); }
  }
  var miniHintTimer = null;
  if (miniCv) miniCv.addEventListener('click', function (e) {
    var r = miniCv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 176, y = (e.clientY - r.top) / r.height * 124;
    for (var i = 0; i < miniHits.length; i++) {
      var h = miniHits[i];
      if (Math.abs(x - h.x) < h.r && Math.abs(y - h.y) < 16) {
        if (G && G.pvp) {
          if (h.p.n === G.me) { if (G.peek) { stopPeek(); renderAll(); } }
          else peekPlayer(h.p.n);
        } else if (h.p.n !== 0) {
          var mh = document.getElementById('miniHint');
          if (mh) {
            mh.textContent = '방 대전에서만 구경 가능';
            clearTimeout(miniHintTimer);
            miniHintTimer = setTimeout(function () { miniHintTimer = null; var el = document.getElementById('miniHint'); if (el && G) el.textContent = G.pvp ? '섬을 누르면 구경' : '포탈 원정 경로'; }, 1600);
          }
        }
        break;
      }
    }
  });

  // ---- 라운드 시작 수입: 맵 위에 기본/이자/연승 골드가 차례로 뜬다 ----
  function showIncome(base, intr, stk, streak) {
    var old = document.getElementById('incomeFx'); if (old) old.remove();
    var rows = [['기본', base]]; if (intr) rows.push(['이자', intr]); if (stk) rows.push([(streak > 0 ? '연승 ' + streak : '연패 ' + (-streak)), stk]);
    var el = document.createElement('div'); el.id = 'incomeFx'; el.className = 'inc-fx';
    var total = base + intr + stk;
    el.innerHTML = rows.map(function (r, i) { return '<div class="inc-r" style="animation-delay:' + (i * 0.35) + 's"><span>' + r[0] + '</span><b>💰 +' + r[1] + '</b></div>'; }).join('') + '<div class="inc-t" style="animation-delay:' + (rows.length * 0.35) + 's">합계 💰 +' + total + '</div>';
    document.body.appendChild(el);
    if (window.Sfx26) Sfx26.play(intr > 0 ? 'interest' : 'income');
    setTimeout(function () { el.remove(); }, 3200 + rows.length * 350);
  }
  function streakGold() { var sv = G.streak || 0, n = Math.abs(sv); if (sv < 0) return n >= 5 ? 4 : n === 4 ? 3 : n === 3 ? 2 : n === 2 ? 1 : 0; return n >= 5 ? 3 : n === 4 ? 2 : n >= 2 ? 1 : 0; }   // 연패는 조금 더 후하게 (역전 기회)
  function interestOf() { return Math.min(G.interestCap || 5, Math.floor(G.gold / 10)); }
  function curOdds() {
    var o = ODDS[Math.max(0, Math.min(5, lvOf() - 3))].slice();
    if (G.luck) { var sh = Math.min(o[0] + o[1] * 0.4, 9 * G.luck), t = Math.min(o[0], sh); o[0] -= t; o[1] -= sh - t; o[2] += sh * 0.55; o[3] += sh * 0.3; o[4] += sh * 0.15; o = o.map(function (v) { return Math.max(0, Math.round(v)); }); }
    return o;
  }
  var COST_OVERRIDE = {
    '체육': 1, '음악': 1, '기술･가정': 2, '진로와 직업': 1, '일본어': 1, '문학': 2, '공통국어': 2, '통합과학': 2,
    '스포츠 문화': 2, '음악 연주와 창작': 2, '인간과 심리': 2, '보건': 2, '중국어 회화': 2, '문학과 영상': 2,
    '미적분Ⅱ': 4, '전자기와 양자': 4, '화학 반응의 세계': 4, '생물의 유전': 4, '행성우주과학': 4, '데이터 과학': 4,
    '융합과학 탐구': 5, '매체 의사소통': 5, '경제 수학': 5, '주제 탐구 독서': 5, '수학과제 탐구': 5, '심화 영어': 5, '인공지능 기초': 5, '역사로 탐구하는 현대 세계': 5
  };
  var POWER = {'경제': 0.98, '경제 수학': 0.889, '공통국어': 0.863, '공통수학': 0.817, '공통영어': 0.857, '과학탐구실험': 0.75, '교육의 이해': 0.959, '기술･가정': 0.88, '기하': 0.998, '기후변화와 지속가능한 세계': 1.073, '기후변화와 환경생태': 0.958, '김광직': 1.04, '김남복': 1.445, '김동휘': 0.914, '김민석': 1.012, '김상진': 1.02, '김영현': 1.061, '김옥현': 0.978, '김윤희': 1.146, '김주열': 0.833, '김해솔': 1.45, '김형민': 0.997, '남빛나': 0.846, '논리와 사고': 0.928, '대수': 1.079, '데이터 과학': 0.901, '독서 토론과 글쓰기': 0.917, '독서와 작문': 0.868, '동아시아 역사 기행': 0.976, '로봇과 공학세계': 0.836, '매체 의사소통': 0.803, '문학': 0.894, '문학과 영상': 0.892, '물리 과제연구': 0.949, '물리학': 0.987, '물질과 에너지': 0.995, '미디어 영어': 1.049, '미술': 0.997, '미술 창작': 0.976, '미적분Ⅰ': 1.077, '미적분Ⅱ': 1.075, '민기령': 1.046, '민병수': 1.077, '박보람': 1.45, '박주병': 1.021, '배기성': 0.99, '배수빈': 1.063, '보건': 0.962, '사회문제 탐구': 1.033, '사회와 문화': 1.019, '생명과학': 1.033, '생명과학세미나': 0.97, '생물의 유전': 1, '생태와 환경': 0.968, '서원석': 1.06, '세계 문화와 영어': 1.016, '세계사': 0.983, '세계시민과 지리': 1.045, '세포와 물질대사': 0.963, '소프트웨어와 생활': 0.881, '손효영': 1.405, '송주원': 1.052, '송지애': 1.056, '송혜윤': 1.019, '수학과제 탐구': 1.047, '스포츠 과학': 1.001, '스포츠 문화': 1.042, '스포츠 생활': 1.078, '심화 영어': 1.054, '안명희': 0.884, '안미영': 1.45, '안성표': 1.379, '여행지리': 1.029, '역사로 탐구하는 현대 세계': 0.989, '역학과 에너지': 0.946, '영미 문학 읽기': 0.983, '영어 발표와 토론': 0.986, '영어Ⅰ': 1.073, '영어Ⅱ': 1.069, '유한나': 0.861, '윤리문제 탐구': 1.032, '윤리와 사상': 0.91, '윤슬기': 1.001, '융합과학 탐구': 0.825, '음악': 0.829, '음악 연주와 창작': 1.027, '이경태': 1.019, '이고운': 0.955, '이선희': 0.92, '이성호': 1.034, '이유리': 0.973, '이유진': 1.005, '이천규': 0.986, '이필호': 1.059, '이혜진': 1.013, '인간과 심리': 0.97, '인간과 철학': 0.944, '인공지능 기초': 0.886, '인문학과 윤리': 0.948, '일본어': 0.889, '일본어 회화': 1.049, '임대인': 1.063, '임은정': 1.003, '장수진': 1.45, '장인숙': 1.438, '전민근': 1.11, '전자기와 양자': 0.956, '정보': 0.801, '정재원': 1.114, '정치': 0.985, '주제 탐구 독서': 0.928, '중국어': 1.049, '중국어 회화': 1.067, '지구과학': 1, '지구시스템과학': 0.977, '진로와 직업': 0.782, '채희병': 1.45, '천문학 세미나': 0.98, '체육': 0.826, '최대영': 0.798, '최성훈': 0.997, '최태호': 0.921, '통합과학': 0.905, '통합사회': 0.813, '한국사': 0.773, '한국지리 탐구': 0.978, '한연수': 0.922, '한은정': 0.867, '행성우주과학': 1.014, '허민지': 0.923, '현대사회와 윤리': 0.953, '홍보희': 0.834, '홍채원': 1.019, '홍희연': 0.915, '화법과 언어': 0.855, '화학': 1.028, '화학 반응의 세계': 1.018, '화학 세미나': 0.977, '확률과 통계': 1.03};   // 유닛별 위력 보정(체력·공격 배율). 시뮬레이션으로 같은 코스트 안 승률이 비슷해지게 맞춘 값
  window.__tftPower = POWER;
  function subjectCost(s) { return (s && COST_OVERRIDE[s.name]) || COST_MAP[s.type] || 2; }
  function isRangedGroup(g) { return g === '영어' || g === '수학' || g === '과학'; }   // (물리·화학 등은 s.group 이 과학이라 포함)
  function unitStats(subName, star) {
    var s = SUB_MAP[subName];
    var c = s ? subjectCost(s) : 1;
    var mult = (star || 1) >= 3 ? 3.24 : (star || 1) === 2 ? 1.8 : 1;
    if (s && s.mob) return { cost: 1, hp: Math.round(300 * mult * s.mob.hpm), atk: Math.round(30 * mult * s.mob.atkm), aspd: s.mob.aspd, range: s.mob.ranged ? 3 : 1, def: s.mob.def };
    if (POWER[subName]) mult *= POWER[subName];
    if (G && G.secret && s && !s.teacher) mult *= 1.06;   // 비밀모드: 과목(교과) 유닛의 지위를 높여 쌤 유닛과 균형
    var rg = !!(s && isRangedGroup(s.group));   // 원딜 버프: 뒤에서 쏘는 대신 공격·체력·공속을 올려 줌
    return {
      cost: c,
      hp: Math.round((300 + 150 * (c - 1)) * mult * (rg ? 1.0 : 1)),
      atk: Math.round((30 + 15 * (c - 1)) * mult * (rg ? 1.0 : 1)),
      aspd: +((0.7 + 0.05 * c) * (rg ? 1.0 : 1)).toFixed(2),
      range: rg ? 3 : 1,
      def: 10 + c * 4
    };
  }
  var ROLE_BY = { '영어': ['🏹', '원거리 딜러', '속사·3연사'], '수학': ['🎯', '원거리 딜러', '저격·처형'], '과학': ['🔮', '원거리 딜러', '범위 폭발·화상'], '국어': ['🗡️', '근접 딜러', '범위 피해'], '기술가정정보': ['⛓️', '근접 딜러', '연쇄 타격'], '체육': ['🛡️', '근접 탱커(돌격)', '후열 돌진·기절'], '사회': ['🛡️', '근접 탱커(서포터)', '아군 보호막'], '예술': ['🎶', '근접 서포터', '회복·공격 버프'], '제2외국어': ['🤐', '근접 방해', '침묵·기절'], '교양': ['🩹', '근접 서포터', '아군 회복'] };
  function attrsOf(name) {   // 챔피언이 가진 속성 전부 (교과·세부과목·계열·AI·쌤 태그)
    var ss = SUB_MAP[name] || { group: '교양' }, tgs = [], mainG = ss.sub || (ss.teacher ? ss.grp : '') || ss.group;
    if (ss.teacher) { if (ss.grp) tgs.push(ss.grp); (ss.tags || []).forEach(function (t) { if (tgs.indexOf(t) < 0) tgs.push(t); }); }
    else { tgs.push(mainG); if (ss.sub && ss.group !== ss.sub && GROUP_META[ss.group] && ss.group !== '사회' && ss.group !== '과학') tgs.push(ss.group); if (ss.ai) tgs.push('AI'); (ss.tags || []).forEach(function (t) { if (tgs.indexOf(t) < 0) tgs.push(t); }); }
    return tgs;
  }
  function roleOf(name) { var s = SUB_MAP[name]; if (!s) return null; var r = ROLE_BY[s.group] || ['🗡️', '근접 딜러', '']; return { ico: r[0], txt: r[1], sk: r[2], sh: /원거리/.test(r[1]) ? '원딜' : /탱커/.test(r[1]) ? '탱커' : /서포터/.test(r[1]) ? '서폿' : /방해/.test(r[1]) ? '방해' : '근딜', ranged: unitStats(name, 1).range >= 3 }; }
  function sellValue(u) {
    var s = SUB_MAP[u.name];
    var c = s ? subjectCost(s) : 1;
    if (u.star === 1) return c;                      // 롤체 표: 1성=코스트 · 2성 3(1코)/3c-1 · 3성 9(1코)/9c-1
    if (u.star === 2) return c === 1 ? 3 : c * 3 - 1;
    return c === 1 ? 9 : c * 9 - 1;
  }

  // ---- 학기별 수강 풀 ----
  function getPoolForSem(semIdx) {
    var unlockedSems = SEM_NAMES.slice(0, semIdx + 1);
    return ALL_SUBJECTS.filter(function (s) {
      if (s.fixed && s.fixed.some(function (f) { return f.sem <= semIdx + 1; })) return true;
      if (s.pools && s.pools.some(function (p) { return unlockedSems.indexOf(p) >= 0; })) return true;
      return false;
    });
  }

  // ---- 공용 챔피언 풀 (롤체 방식): 코스트별 장수 제한, 누가 사 가면 모두의 상점에서 줄고 팔면 돌아온다 ----
  var POOL_CAP = { 1: 29, 2: 22, 3: 18, 4: 12, 5: 10 };
  function capOf(name) { var s = SUB_MAP[name], base = POOL_CAP[s ? subjectCost(s) : 1] || 10, np = G && G.pvp && G.rs && G.rs.players ? G.rs.players.length : 0; return np > 8 ? Math.round(base * np / 8) : base; }   // 사람이 많으면 챔피언 풀도 비례해서 늘림 (20명이어도 3성 가능)
  function takenOf(name) { return (G.taken && G.taken[name]) || 0; }
  function remainOf(name) { return Math.max(0, capOf(name) - takenOf(name)); }
  function poolSync(body) {
    var cap = {}; Object.keys(body.take || {}).concat(Object.keys(body.give || {})).forEach(function (k) { cap[k] = capOf(k); });
    G.poolPending = (G.poolPending || 0) + 1;
    roomApi({ op: 'pool', code: G.room, take: body.take, give: body.give, cap: cap }).then(function (j) {
      G.poolPending = Math.max(0, (G.poolPending || 1) - 1);
      if (!G || !G.pvp) return;
      if (j && j.pool && j.pool.no && j.pool.no.length && body.uid) poolDenied(body.uid, j.pool.no[0]);
      if (j && j.room && !G.poolPending) G.taken = j.room.taken || {};
      renderAll();
    });
  }
  function poolTake(name, uid) {
    G.taken = G.taken || {}; G.taken[name] = takenOf(name) + 1;
    if (G.pvp && G.room) { var t = {}; t[name] = 1; poolSync({ take: t, uid: uid }); }
  }
  function poolGive(name, n) {
    G.taken = G.taken || {}; G.taken[name] = Math.max(0, takenOf(name) - n);
    if (G.pvp && G.room) { var g = {}; g[name] = n; poolSync({ give: g }); }
  }
  function poolDenied(uid, name) {   // 마지막 한 장을 동시에 산 경우: 늦게 도착한 쪽은 구매 취소 + 환불 (이미 합쳐졌으면 그대로 둠)
    var at = G.bench.findIndex(function (u) { return u && u.id === uid && u.star === 1; });
    var gold = SUB_MAP[name] ? subjectCost(SUB_MAP[name]) : 1;
    if (at >= 0) { G.bench[at] = null; G.gold += gold; saveState(); }
    else { var bi = G.board.findIndex(function (u) { return u.id === uid && u.star === 1; }); if (bi >= 0) { G.board.splice(bi, 1); G.gold += gold; saveState(); } }
  }
  var _shopRollAnim = false;
  function rollShopSlots() {
    _shopRollAnim = true;
    var pool = getPoolForSem(G.sem);
    var odds = curOdds();
    var byCost = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    pool.forEach(function (s) { byCost[subjectCost(s)].push(s); });
    var slots = [];
    for (var i = 0; i < 5; i++) {
      var r = rng() * 100, acc = 0, want = 1;
      for (var c = 0; c < 5; c++) {
        acc += odds[c];
        if (r <= acc) { want = c + 1; break; }
      }
      var list = byCost[want];
      if (G.secret && window.SECRET && rng() < (want >= 5 ? 0.25 : 0.5)) { var tl = window.SECRET.TEACHERS.filter(function (t) { return subjectCost(t) === want; }); if (tl.length) list = tl; }   // 비밀모드: 상점의 절반은 쌤 (5코는 쌤이 3명뿐이라 25%)
      var avail = list.filter(function (x) { return remainOf(x.name) > 0; });
      if (!avail.length) { avail = pool.filter(function (x) { return remainOf(x.name) > 0; }); }
      if (!avail.length) avail = pool;
      var wsum = 0; avail.forEach(function (x) { wsum += remainOf(x.name) || 1; });   // 남은 장수에 비례해서 뽑힘 (롤체와 같음)
      var wr = rng() * wsum, pick = avail[avail.length - 1];
      for (var wi = 0; wi < avail.length; wi++) { wr -= remainOf(avail[wi].name) || 1; if (wr <= 0) { pick = avail[wi]; break; } }
      slots.push({ name: pick.name, bought: false });
    }
    G.shop = slots;
  }

  // ---- 상태 저장/복구 ----
  var _saveT = 0;
  function flushSaveState() {
    if (_saveT) { clearTimeout(_saveT); _saveT = 0; }
    if (!G || G.spec) return;
    try {
      var copy = Object.assign({}, G);
      copy._v = 2;
      delete copy._rngFn;
      localStorage.setItem('osong_tft_v1', JSON.stringify(copy));
    } catch (e) {}
  }
  function saveState() {
    if (!G || G.spec) return;
    if (_saveT) clearTimeout(_saveT);
    _saveT = setTimeout(flushSaveState, 250);
  }
  window.addEventListener('beforeunload', flushSaveState);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushSaveState(); });
  function loadState() {
    try {
      var raw = localStorage.getItem('osong_tft_v1');
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || obj.finished) return null;
      if (!Number.isFinite(obj.hp) || obj.hp <= 0 || !Number.isFinite(obj.gold)) return null;
      if (!Array.isArray(obj.bench) || !Array.isArray(obj.board) || !Array.isArray(obj.shop) || !Array.isArray(obj.items)) return null;
      if (obj.magnets == null) obj.magnets = 1;
      if (obj.reforgers == null) obj.reforgers = 1;
      if (!Array.isArray(obj.hexBuffs)) obj.hexBuffs = [];
      if (!Array.isArray(obj.augList)) obj.augList = [];
      if (!Array.isArray(obj.augDone)) obj.augDone = [];
      if (!Array.isArray(obj.orbs)) obj.orbs = [];
      return obj;
    } catch (e) {}
    return null;
  }

  function newSeedFromUrl() {
    var q = new URLSearchParams(location.search).get('seed');
    if (q && /^\d+$/.test(q)) return parseInt(q, 10) % 100000;
    return 1000 + Math.floor(Math.random() * 9000);
  }

  function initNewGame(customSeed, room, secret) {
    var seed = customSeed || newSeedFromUrl();
    G = {
      seed: seed,
      room: room || null,
      secret: !!secret,
      rngState: seed,
      hp: 100,
      gold: 10,
      magnets: 2,
      reforgers: 1,
      hexBuffs: (function () {
        var kinds = ['aspd', 'mana', 'shield'];
        var r1 = seed % 2, c1 = (seed >> 2) % 7;
        var r2 = 2 + ((seed >> 4) % 2), c2 = ((seed >> 6) + 3) % 7;
        return [{ r: r1, c: c1, k: kinds[seed % 3] }, { r: r2, c: c2, k: kinds[(seed + 1) % 3] }];
      })(),
      sem: 0,      // 0..5
      round: 0,    // 0..2
      streak: 0,   // +win, -loss
      locked: false,
      board: [],   // { id, name, star, items:[], r, c } (r in 0..2 bottom player half, c in 0..5)
      bench: new Array(9).fill(null),
      items: ['pencil'],
      shop: [],
      nextId: 1,
      wins: 0,
      losses: 0,
      finished: false,
      lv: 3, xp: 0, taken: {}, augStats: { atk: 0, hp: 0 }, popBonus: 0, interestCap: 5, luck: 0, augDone: [], augList: [], freeRolls: 0
    };
    G._rngFn = makeRng(seed);
    enemyCacheKey = ''; enemyCache = null;
    rollShopSlots();
    selUnit = null; selItemIdx = -1; fight = null;
    if (window.Sfx26) Sfx26.setMode('prep', false);
    saveState();
    renderAll();
  }

  // ---- 시너지 계산 ----
  function calcSynergies(boardUnits) {
    var seen = {}, grpCounts = {}, aiCount = 0, teachG = {}, mem = {};
    function addMem(k, nm) { (mem[k] = mem[k] || []).push(nm); }
    boardUnits.forEach(function (u) {
      if (seen[u.name]) return;
      seen[u.name] = true;
      var s = SUB_MAP[u.name];
      if (!s) return;
      if (s.teacher) { if (s.grp) { grpCounts[s.grp] = (grpCounts[s.grp] || 0) + 1; teachG[s.grp] = true; addMem(s.grp, u.name); } (s.tags || []).forEach(function (tg) { grpCounts[tg] = (grpCounts[tg] || 0) + 1; addMem(tg, u.name); }); return; }
      var sk = s.sub || s.group; grpCounts[sk] = (grpCounts[sk] || 0) + 1; addMem(sk, u.name);
      (s.tags || []).forEach(function (tg) { grpCounts[tg] = (grpCounts[tg] || 0) + 1; addMem(tg, u.name); });   // 계열·역할 속성
      if (s.ai) { aiCount++; addMem('AI', u.name); }
    });
    var active = [], maxCount = 0;
    if (grpCounts['부장'] >= 5) grpCounts['교무실회의'] = 1;
    if (grpCounts['1학년부'] && grpCounts['2학년부'] && grpCounts['3학년부']) grpCounts['학년협의'] = 1;
    if (grpCounts['담임'] >= 4) grpCounts['담임어벤저스'] = 1;
    Object.keys(GROUP_META).forEach(function (g) {
      var n = grpCounts[g] || 0;
      if (n === 0) return;
      var tiers = GROUP_META[g].tiers, tier = 0;
      for (var i = 0; i < tiers.length; i++) if (n >= tiers[i]) tier = i + 1;
      if (tier > 0) maxCount++;
      active.push({ key: g, name: g, ico: GROUP_META[g].ico, n: n, tiers: tiers, tier: tier, desc: GROUP_META[g].desc, mem: mem[g] || [] });
    });
    if (aiCount > 0) {
      var aiT = [2, 4, 6, 8], at = 0;
      for (var j = 0; j < aiT.length; j++) if (aiCount >= aiT[j]) at = j + 1;
      if (at > 0) maxCount++;
      active.push({ key: 'AI', name: 'AI특화', ico: '🤖', n: aiCount, tiers: aiT, tier: at, desc: '공/체 +12/24/40/65%, 8명 자율학습', mem: mem['AI'] || [] });
    }
    var gks = Object.keys(grpCounts);
    if (grpCounts['국어'] && grpCounts['수학'] && grpCounts['영어']) {
      active.push({ key: 'TRIO', name: '수능 트리오', ico: '👑', n: 3, tiers: [3], tier: 1, desc: '전 유닛 공/체 +12%', mem: [].concat(mem['국어'] || [], mem['수학'] || [], mem['영어'] || []) });
    }
    var subjGks = gks.filter(function (k) { return !GROUP_META[k] || !GROUP_META[k].tag; });
    if (subjGks.length >= 6) {
      active.push({ key: 'FUSION', name: '융합 인재', ico: '🌈', n: subjGks.length, tiers: [6], tier: 1, desc: '전 유닛 올스탯 +28%', mem: [] });
    }
    var seriesActive = [];
    SERIES_PAIRS.forEach(function (pr) {
      if (seen[pr[0]] && seen[pr[1]]) seriesActive.push(pr[0].replace(/\d+$/, ''));
    });
    if (seriesActive.length) {
      active.push({ key: 'SERIES', name: '시리즈 (' + seriesActive.join('·') + ')', ico: '🔗', n: seriesActive.length, tiers: [1], tier: 1, desc: '해당 쌍 체력 +25%', mem: [] });
    }
    active.sort(function (a, b) { return (b.tier - a.tier) || (b.n - a.n); });
    return { list: active, grpCounts: grpCounts, teachG: teachG, aiCount: aiCount, seriesActive: seriesActive, activeCount: active.filter(function (x) { return x.tier > 0; }).length };
  }

  // ---- 자동 3성 합성 ----
  function checkMerges(benchOnly) {
    var merged = true;
    while (merged) {
      merged = false;
      var all = [];
      if (!benchOnly) G.board.forEach(function (u, i) { all.push({ loc: 'board', idx: i, u: u }); });
      G.bench.forEach(function (u, i) { if (u) all.push({ loc: 'bench', idx: i, u: u }); });
      var groups = {};
      all.forEach(function (e) {
        if (e.u.star >= 3) return;
        var k = e.u.name + ':' + e.u.star;
        if (!groups[k]) groups[k] = [];
        groups[k].push(e);
      });
      var keys = Object.keys(groups);
      for (var i = 0; i < keys.length; i++) {
        var arr = groups[keys[i]];
        if (arr.length >= 3) {
          // Prefer keeping a board unit as target
          arr.sort(function (a, b) { return (a.loc === 'board' ? 0 : 1) - (b.loc === 'board' ? 0 : 1); });
          var keep = arr[0], rm1 = arr[1], rm2 = arr[2];
          var items = [].concat(keep.u.items || [], rm1.u.items || [], rm2.u.items || []);
          keep.u.star++;
          if (G.pvp && G.room && !G.spec && (keep.u.star === 3 || (keep.u.star === 2 && unitStats(keep.u.name, 1).cost >= 4))) roomApi({ op: 'feat', code: G.room, name: keep.u.name, star: keep.u.star, cost: unitStats(keep.u.name, 1).cost });
          if (window.Sfx26) Sfx26.play(keep.u.star >= 3 ? 'merge3' : 'merge2');
          if (window.Fx2D) { var mp = keep.loc === 'board' ? cellGeo(4 + keep.u.r, keep.u.c) : benchPos(keep.idx); Fx2D.mergeFx(mp.cx || mp.x, mp.cy || mp.y, keep.u.star); }
          var mSrcs = [rm1, rm2].map(function (rm) {
            return rm.loc === 'board' ? { loc: 'board', r: rm.u.r, c: rm.u.c } : { loc: 'bench', idx: rm.idx };
          });
          if (window.Arena3D && window.Arena3D.mergeFx) window.Arena3D.mergeFx(keep.loc, keep.u.r, keep.u.c, keep.idx, keep.u.star, keep.u.name, mSrcs);
          if (keep.u.star >= 3) triggerCutIn({ kind: 'star3', name: keep.u.name, group: (SUB_MAP[keep.u.name] || {}).group || '교양' });
          keep.u.items = items.slice(0, 3);
          if (items.length > 3) G.items = G.items.concat(items.slice(3));
          [rm1, rm2].forEach(function (rm) {
            if (rm.loc === 'board') {
              var ix = G.board.indexOf(rm.u);
              if (ix >= 0) G.board.splice(ix, 1);
            } else {
              G.bench[rm.idx] = null;
            }
          });
          merged = true;
          break;
        }
      }
    }
  }

  // ---- 구매 / 판매 / 배치 ----
  function canAutoMerge(name, benchOnly) {
    var cnt = 0;
    if (!benchOnly) G.board.forEach(function (u) { if (u.name === name && u.star === 1) cnt++; });
    G.bench.forEach(function (u) { if (u && u.name === name && u.star === 1) cnt++; });
    return cnt >= 2;
  }

  function buySlot(i) {
    if (G.finished) return;
    var sl = G.shop[i];
    if (!sl || sl.bought) return;
    var s = SUB_MAP[sl.name], cost = subjectCost(s);
    if (G.gold < cost) return;
    if (remainOf(sl.name) <= 0) { renderAll(); return; }   // 품절
    var emptyBench = G.bench.indexOf(null), benchOnly = !!fight;
    if (emptyBench < 0 && !canAutoMerge(sl.name, benchOnly)) {
      gToast('<b>⚠️ 대기석이 가득 찼어요!</b><br><small>유닛을 팔거나 필드에 배치해 칸을 비워주세요</small>', 'ev', 2600);
      return;
    }
    G.gold -= cost;
    sl.bought = true;
    if (window.Sfx26) Sfx26.play('buy');
    var u = { id: G.nextId++, name: sl.name, star: 1, items: [] };
    poolTake(sl.name, u.id);
    if (emptyBench >= 0) {
      G.bench[emptyBench] = u;
      checkMerges(benchOnly);
    } else {
      // 벤치가 가득 찼을 때: 이미 가진 같은 과목 ★1 두 장에 합쳐서 바로 ★2 (새 유닛을 필드에 임시로 올리지 않음 — 필드 칸 겹침·인원 초과 방지)
      var cand = [];
      if (!benchOnly) G.board.forEach(function (bu) { if (bu.name === sl.name && bu.star === 1) cand.push({ loc: 'board', u: bu }); });
      G.bench.forEach(function (bu, bi) { if (bu && bu.name === sl.name && bu.star === 1) cand.push({ loc: 'bench', idx: bi, u: bu }); });
      var keepE = cand[0], rmE = cand[1], keep = keepE.u;
      var items = [].concat(keep.items || [], rmE.u.items || []);
      keep.star++; keep.items = items.slice(0, 3);
      if (window.Sfx26) Sfx26.play(keep.star >= 3 ? 'merge3' : 'merge2');
      if (window.Fx2D) { var mp2 = keepE.loc === 'board' ? cellGeo(4 + keep.r, keep.c) : benchPos(keepE.idx); Fx2D.mergeFx(mp2.cx || mp2.x, mp2.cy || mp2.y, keep.star); }
      var mSrcs2 = [
        rmE.loc === 'board' ? { loc: 'board', r: rmE.u.r, c: rmE.u.c } : { loc: 'bench', idx: rmE.idx },
        { loc: 'shop', slot: i }
      ];
      if (window.Arena3D && window.Arena3D.mergeFx) window.Arena3D.mergeFx(keepE.loc, keep.r, keep.c, keepE.idx, keep.star, keep.name, mSrcs2);
      if (keep.star >= 3) triggerCutIn({ kind: 'star3', name: keep.name, group: (SUB_MAP[keep.name] || {}).group || '교양' });
      if (items.length > 3) G.items = G.items.concat(items.slice(3));
      if (rmE.loc === 'board') G.board.splice(G.board.indexOf(rmE.u), 1); else G.bench[rmE.idx] = null;
      checkMerges(benchOnly);
    }
    saveState(); renderAll();
  }

  function syncSel() {   // 구매·합성으로 배열이 바뀌면 선택 정보를 실제 유닛에 다시 맞춤 (엉뚱한 유닛 판매 방지)
    if (!selUnit || !G) return;
    var u = null;
    if (selUnit.id != null) {
      var bi = G.board.findIndex(function (x) { return x.id === selUnit.id; });
      if (bi >= 0) { selUnit.loc = 'board'; selUnit.idx = bi; selUnit.r = G.board[bi].r; selUnit.c = G.board[bi].c; u = G.board[bi]; }
      else { var ci = G.bench.findIndex(function (x) { return x && x.id === selUnit.id; }); if (ci >= 0) { selUnit.loc = 'bench'; selUnit.idx = ci; u = G.bench[ci]; } }
      if (!u) selUnit = null;
    }
  }
  function sellSelected() {
    syncSel();
    if (G.finished || !selUnit || (fight && selUnit.loc === 'board')) return;
    var u = selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx];
    if (!u) return;
    G.gold += sellValue(u);
    poolGive(u.name, Math.pow(3, (u.star || 1) - 1));
    if (u.items && u.items.length) G.items = G.items.concat(u.items);
    if (selUnit.loc === 'board') G.board.splice(selUnit.idx, 1);
    else G.bench[selUnit.idx] = null;
    selUnit = null;
    if (window.Sfx26) Sfx26.play('sell');
    saveState(); renderAll();
  }

  function moveUnit(from, to) {
    if (fight || G.finished) return;
    var cap = popCap();
    var uFrom = from.loc === 'board' ? G.board.find(function (u) { return u.r === from.r && u.c === from.c; }) : G.bench[from.idx];
    if (!uFrom) return;
    if (to.loc === 'board') {
      var uTo = G.board.find(function (u) { return u.r === to.r && u.c === to.c; });
      if (uTo === uFrom) return;
      if (uTo) {
        if (from.loc === 'board') { uTo.r = from.r; uTo.c = from.c; uFrom.r = to.r; uFrom.c = to.c; }
        else {
          uTo.r = undefined; uTo.c = undefined;
          G.bench[from.idx] = uTo;
          var ix = G.board.indexOf(uTo);
          uFrom.r = to.r; uFrom.c = to.c;
          G.board[ix] = uFrom;
        }
      } else {
        if (from.loc === 'bench' && G.board.length >= cap) return;
        if (from.loc === 'bench') G.bench[from.idx] = null;
        uFrom.r = to.r; uFrom.c = to.c;
        if (from.loc === 'bench') G.board.push(uFrom);
      }
    } else if (to.loc === 'bench') {
      var bTo = G.bench[to.idx];
      if (from.loc === 'bench') {
        G.bench[from.idx] = bTo; G.bench[to.idx] = uFrom;
      } else {
        var bix = G.board.indexOf(uFrom);
        if (bTo) {
          bTo.r = uFrom.r; bTo.c = uFrom.c;
          uFrom.r = undefined; uFrom.c = undefined;
          G.board[bix] = bTo; G.bench[to.idx] = uFrom;
        } else {
          uFrom.r = undefined; uFrom.c = undefined;
          G.board.splice(bix, 1);
          G.bench[to.idx] = uFrom;
        }
      }
    }
    selUnit = null;
    if (window.Sfx26) Sfx26.play('place');
    saveState(); renderAll();
  }

  function autoDeploy() {
    if (fight || G.finished) return;
    var cap = popCap();
    var occupied = {};
    G.board.forEach(function (u) { occupied[u.r + ',' + u.c] = true; });
    for (var i = 0; i < G.bench.length && G.board.length < cap; i++) {
      if (!G.bench[i]) continue;
      var s = SUB_MAP[G.bench[i].name];
      var rows = isRangedGroup(s.group) ? [3, 2, 1, 0] : [0, 1, 2, 3];
      var placed = false;
      for (var ri = 0; ri < rows.length && !placed; ri++) {
        for (var c = 0; c < 7 && !placed; c++) {
          if (!occupied[rows[ri] + ',' + c]) {
            var u = G.bench[i]; G.bench[i] = null;
            u.r = rows[ri]; u.c = c; G.board.push(u);
            occupied[rows[ri] + ',' + c] = true;
            placed = true;
          }
        }
      }
    }
    saveState(); renderAll();
  }

  var AG_KEYS = ['atk', 'hp', 'aspd', 'crit', 'cd', 'ls', 'skill', 'shield', 'def'];
  function snapshotBoard() { var ag = {}; AG_KEYS.forEach(function (k) { ag[k] = G.augStats[k] || 0; }); return G.board.map(function (u) { return { id: u.id, name: u.name, star: u.star, items: (u.items || []).slice(0, 3), r: u.r, c: u.c, ag: ag }; }); }

  // ---- AI 상대 생성 (학기·라운드별 난이도 + 중간/기말 보스) ----
  var enemyCacheKey = '', enemyCache = null;
  function buildEnemyTeam() {   // PvE: 학생이 아니라 잡몹(슬라임·늑대·박쥐·귀신·폭탄, 학기말엔 골렘 보스)
    var key = G.sem + ':' + G.round;
    if (enemyCacheKey === key && enemyCache) return enemyCache;
    var isBoss = G.sem >= 1 && G.round === 5;
    var gi0 = gidx(G.sem, G.round), count = Math.min(8, POP_CAPS[G.sem] + (isBoss ? 1 : 0)), escale = 1;
    if (gi0 < 3) { count = [1, 2, 3][gi0]; escale = [0.45, 0.55, 0.7][gi0]; }   // 초반 몬스터는 약하게
    var seq = ['졸음슬라임', '지각늑대', '야자박쥐', '졸음슬라임', '시험지귀신', '과제폭탄', '지각늑대', '야자박쥐'], off = (G.sem * 2 + G.round) % seq.length, enemies = [];
    for (var i = 0; i < count; i++) {
      var nm = seq[(i + off) % seq.length];
      if (G.sem < 2 && (nm === '과제폭탄' || nm === '시험지귀신')) nm = '졸음슬라임';   // 초반엔 순한 몹만
      if (isBoss && i === 0) nm = '월요일골렘';
      var star = (G.sem >= 2 && isBoss && i < 2) ? 2 : (G.sem >= 4 && i < 3 ? 2 : 1);
      var m = SUB_MAP[nm], row = m && m.mob && m.mob.ranged ? 0 : 3;
      var col = (i * 2 + Math.floor(i / 3)) % 7;
      while (enemies.some(function (e) { return e.r === row && e.c === col; })) col = (col + 1) % 7;
      enemies.push({ id: 900 + i, name: nm, star: star, items: [], r: row, c: col, hs: escale, as: escale });
    }
    enemyCacheKey = key; enemyCache = enemies;
    return enemies;
  }

  // ---- 자동 전투 엔진 (고정 타임스텝 · 시드 난수 → 두 플레이어가 같은 결과를 계산) ----
  var STEP = 1 / 30, FT_OT1 = 24, FT_OT2 = 36, FT_END = 46;
  function otLabel(t) { if (fight && fight.specNames) return; var el = document.getElementById('fightLabel'), ov = document.getElementById('fightOverlay'); if (el && ov && !ov.hidden) el.textContent = t; }
  function pop2(f, txt) { f.pops.push({ x: 3.5, y: 4, txt: txt, col: '#fb923c', life: 1.4, big: true }); }
  function dist2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function frand() { return fight.rng(); }

  function hexOff(r) { return r % 2 ? 0.5 : 0; }
  function makeCombatUnit(u, team, syn, pos, mine, col) {
    var st = unitStats(u.name, u.star);
    var s = SUB_MAP[u.name] || { group: '교양', ai: false };
    var c = st.cost;
    var hp = st.hp, atk = st.atk, aspd = st.aspd, range = st.range, def = st.def, crit = 0.08, critDmg = 1.5, skillMul = 1, manaRate = 10, shield = 0, revive = 0, lifesteal = 0, regen = 0;
    var gc = syn.grpCounts;
    // 교과 시너지
    if (syn.aiCount >= 2) { var ab = syn.aiCount >= 8 ? 0.65 : syn.aiCount >= 6 ? 0.40 : syn.aiCount >= 4 ? 0.24 : 0.12; hp *= (1 + ab); atk *= (1 + ab); }
    if (gc['국어'] && gc['수학'] && gc['영어']) { hp *= 1.12; atk *= 1.12; }
    if (Object.keys(gc).filter(function (k) { return !GROUP_META[k] || !GROUP_META[k].tag; }).length >= 6) { hp *= 1.28; atk *= 1.28; }
    if (!s.teacher && !s.mob && syn.teachG && syn.teachG[s.sub || s.group]) { hp *= 1.1; atk *= 1.1; }   // 수업 보너스: 같은 교과 쌤이 있으면 과목이 강해짐
    var tagItem = 0, ps = {}, dr = 0;
    Object.keys(gc).forEach(function (tg) {
      var gm0 = GROUP_META[tg]; if (!gm0 || !(gm0.tag || gm0.fxg)) return;
      if (!gm0.all && !(s.tags && s.tags.indexOf(tg) >= 0) && (s.teacher ? s.grp : (s.sub || s.group)) !== tg) return;
      var tr = 0; for (var q = 0; q < gm0.tiers.length; q++) if (gc[tg] >= gm0.tiers[q]) tr = q + 1;
      var fx = tr > 0 ? gm0.fx[tr - 1] : null; if (!fx) return;
      if (gm0.low && c > 3) return;
      if (fx.atk) atk *= (1 + fx.atk); if (fx.hp) hp *= (1 + fx.hp); if (fx.aspd) aspd *= (1 + fx.aspd);
      if (fx.crit) crit += fx.crit; if (fx.cd) critDmg += fx.cd; if (fx.def) def += fx.def; if (fx.shield) shield += fx.shield;
      if (fx.range) range += fx.range; if (fx.regen) regen += fx.regen; if (fx.revive) revive = Math.max(revive, fx.revive);
      if (fx.ls) lifesteal += fx.ls; if (fx.skill) skillMul += fx.skill; if (fx.mana) manaRate += fx.mana; if (fx.item) tagItem += fx.item;
    });
    if (syn.seriesActive.some(function (sn) { return u.name.indexOf(sn) === 0; })) hp *= 1.25;
    // 증강(영구 보너스)
    var ag = u.ag || {};
    if (ag.atk) atk *= (1 + ag.atk); if (ag.hp) hp *= (1 + ag.hp); if (ag.aspd) aspd *= (1 + ag.aspd);
    if (ag.crit) crit += ag.crit; if (ag.cd) critDmg += ag.cd; if (ag.ls) lifesteal += ag.ls; if (ag.skill) skillMul += ag.skill; if (ag.shield) shield += ag.shield; if (ag.def) def += ag.def;

    var itemBoost = 1 + tagItem;
    (u.items || []).forEach(function (ik) {
      var it = ITEMS[ik]; if (!it) return; var m = it.m || {};
      if (m.atk) atk *= (1 + m.atk * itemBoost);
      if (m.hp) hp *= (1 + m.hp * itemBoost);
      if (m.aspd) aspd *= (1 + m.aspd * itemBoost);
      if (m.crit) crit += m.crit * itemBoost;
      if (m.cd) critDmg += m.cd * itemBoost;
      if (m.def) def += m.def * itemBoost;
      if (m.shield) shield += m.shield * itemBoost;
      if (m.range) range += m.range;
      if (m.revive) revive = Math.max(revive, m.revive);
      if (m.ls) lifesteal += m.ls * itemBoost;
      if (m.regen) regen += m.regen * itemBoost;
      if (m.skill) skillMul += m.skill * itemBoost;
      if (m.mana) manaRate += m.mana * itemBoost;
      if (it.ps) Object.keys(it.ps).forEach(function (pk) { ps[pk] = (ps[pk] || 0) + it.ps[pk]; });
    });
    if (ps.dr) dr = Math.min(0.35, ps.dr);
    if (u.hs) hp *= u.hs; if (u.as) atk *= u.as;
    var hexMana = 0, hexShield = 0;
    if (mine && G && Array.isArray(G.hexBuffs) && u.r != null && u.c != null) {
      G.hexBuffs.forEach(function (hb) {
        if (hb.r === u.r && hb.c === u.c) {
          if (hb.k === 'aspd') aspd *= 1.22;
          else if (hb.k === 'mana') hexMana += 35;
          else if (hb.k === 'shield') hexShield += Math.round(hp * 0.22);
        }
      });
    }

    var evb = eventFor(G.sem, G.round); if (evb) { if (evb.k === 'lunch') hp *= 1.25; else if (evb.k === 'drink') aspd *= 1.25; else if (evb.k === 'sports') atk *= 1.25; }   // 이벤트: 양 팀 모두 같게 적용
    return {
      uid: u.id, name: u.name, star: u.star, group: s.group, cost: c, team: team, mine: !!mine, foe: !mine,
      isBoss: !!(s && s.mob && s.mob.boss), bossPhase: 0, bossSkillT: 5.5,
      x: pos.x, y: pos.y, px: pos.x, py: pos.y,
      hp: Math.round(hp), maxHp: Math.round(hp), shield: Math.round(shield + (ps.startShield || 0) * hp + hexShield),
      atk: Math.round(atk), aspd: aspd, range: range, def: def,
      crit: Math.min(0.95, crit), critDmg: critDmg, skillMul: skillMul, manaRate: manaRate, lifesteal: lifesteal, regen: regen,
      items: (u.items || []).slice(0, 3), ps: ps, dr: dr, rampN: 0, shredN: 0, bers: 0, lowDone: 0, auraT: 3, pulseT: 3,
      mana: Math.min(90, (ps.startMana || 0) + hexMana), manaLock: 0, stunImm: 0, cd: 0.35 + col * 0.05, revive: revive, alive: true, flash: 0,
      dmgDone: 0, dmgTaken: 0, healDone: 0, stun: 0, silence: 0, buffAsp: 0, buffAtk: 0, burnT: 0, burnDps: 0, burnSrc: null, atkT: 0, adx: 0, ady: 0, hitT: 0, dieT: 0, castT: 0, spawnT: 0.45, dash: 0
    };
  }

  function hashSeed(a, b, c, d) { var h = 2166136261; [a, b, c, d].forEach(function (v) { h ^= (v | 0) + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13; }); return h >>> 0; }

  // opp: { board: [...] | null(AI), n: 상대 번호(0=AI) } · 반환: 전투 시작
  function startCombat(opp) {
    collectAllOrbs();
    if (fight || G.finished) return;
    if (!G.board.length && !G.pvp) {
      autoDeploy();
      if (!G.board.length) return;
    }
    stopPeek(); selUnit = null; selItemIdx = -1;
    var myN = G.me || 0, oppN = opp && opp.n ? opp.n : 0;
    var mineBoard = (opp && opp.myBoard ? opp.myBoard : snapshotBoard());
    var oppBoard = opp && opp.board ? opp.board : buildEnemyTeam();
    var meFirst = !oppN || myN < oppN;   // 정규 방향: 번호가 작은 쪽이 아래(팀 0)
    var A = meFirst ? mineBoard : oppBoard, B = meFirst ? oppBoard : mineBoard;
    var seed = hashSeed(G.seed, gidx(G.sem, G.round), Math.min(myN, oppN), Math.max(myN, oppN));
    var aSyn = calcSynergies(A), bSyn = calcSynergies(B);
    var aMine = meFirst, units = [];
    A.forEach(function (u, i) { units.push(makeCombatUnit(u, 0, aSyn, { x: u.c + 0.5 + hexOff(4 + u.r), y: 4.5 + u.r }, aMine, i)); });
    B.forEach(function (u, i) { units.push(makeCombatUnit(u, 1, bSyn, oppN ? { x: 7.5 - (u.c + 0.5 + hexOff(4 + u.r)), y: 3.5 - u.r } : { x: u.c + 0.5 + hexOff(u.r), y: u.r + 0.5 }, !aMine, i + 3)); });   // 실제 상대는 180° 돌려 마주 보게
    var flip = !meFirst;
    fight = {
      units: units, projs: [], pops: [], fx: [], t: 0, acc: 0, aiLearnT: 0, rng: makeRng(seed), flip: flip, myTeam: meFirst ? 0 : 1, oppN: oppN, oppName: opp && opp.name || '',
      reviveUsed: [!(aSyn.grpCounts['제2외국어'] >= 2), !(bSyn.grpCounts['제2외국어'] >= 2)],
      ai9: [aSyn.aiCount >= 8, bSyn.aiCount >= 8], shake: 0, banner: null, bannerT: 0, done: false
    };
    // 포탈 시스템: 누가 누구 섬으로 가는지는 두 클라이언트가 같은 값으로 계산 (시드+라운드+번호)
    var hostH = hashSeed(G.seed, gidx(G.sem, G.round), Math.min(myN, oppN) + 7, Math.max(myN, oppN) + 11) % 2, iLow = myN < oppN;
    fight.away = oppN ? ((hostH === 0) !== iLow) : hostH === 0;   // true: 내가 상대 섬으로 원정
    fight.noPortal = !oppN; if (fight.noPortal) fight.away = false;   // 몹전(몬스터 라운드)에는 포탈 없음
    fight.rival = oppN || (1 + hashSeed(G.seed, gidx(G.sem, G.round), 5, 9) % 7);
    fight.intro = fight.introMax = 2.3; petW.tx = petW.tz = null; petW.orb = null;
    if (window.Sfx26) { Sfx26.setMode('combat', G.sem >= 1 && G.round === 5); if (!fight.noPortal) Sfx26.play('portal'); }
    if (!oppN && isPveRd(G.sem, G.round) && G.sem >= 1) {
      var bossU = oppBoard.filter(function (u) { var s0 = SUB_MAP[u.name]; return s0 && s0.mob && s0.mob.boss; })[0] || oppBoard[0];
      fight.shake = Math.max(fight.shake, 0.35);
      if (window.Sfx26) Sfx26.play('ko');
      try { gToast('⚠️ <b>보스 출현!</b> ' + esc(bossU ? bossU.name : '학기말 보스') + '<br><small>처치 시 유물 구슬이 떨어져요!</small>', 'ev', 3200); } catch (e) {}
    } else if (!fight.noPortal) {
      try { gToast(fight.away ? '🌀 <b>상대 섬으로 원정!</b> 파랑 = 우리 팀 · 빨강 = 상대' : '🌀 <b>상대가 쳐들어와요!</b> 파랑 = 우리 팀 · 빨강 = 상대', 'syn', 1800); } catch (e) {}
    }
    document.getElementById('btnFight').disabled = true; if (G.pvp) document.getElementById('btnFight').textContent = '⚔️ 전투 중';
    document.getElementById('btnAuto').disabled = true;
    renderAll();
  }

  function addFx(o) { if (fight.fx.length < 220) fight.fx.push(o); }
  function sparks(x, y, col, n, spd) {
    for (var i = 0; i < n; i++) { var a = (i / n) * 6.283 + frand() * 0.6, v = (spd || 3) * (0.5 + frand()); addFx({ k: 'sp', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, l: 0.4 + frand() * 0.3, m: 0.7, col: col, sz: 3 + frand() * 3 }); }
  }
  function fxPt(gx, gy) { var p0 = fxy(gx, gy); return scr(p0.x, p0.y); }
  function ring(x, y, r, col, l) { addFx({ k: 'ring', x: x, y: y, r: 0.1, max: r, l: l || 0.4, m: l || 0.4, col: col }); if (window.Fx2D && fight) { var q = fxPt(x, y); Fx2D.ring(q.x, q.y, r * q.w, col, l || 0.4); } }
  function beam(a, b, col) { addFx({ k: 'beam', x: a.x, y: a.y, x2: b.x, y2: b.y, l: 0.18, m: 0.18, col: col }); if (window.Fx2D && fight) { var q1 = fxPt(a.x, a.y), q2 = fxPt(b.x, b.y); Fx2D.beam(q1.x, q1.y, q2.x, q2.y, col); } }
  function pop(u, txt, col, big) {
    var life = big ? 1.1 : 0.7;
    fight.pops.push({ x: u.x + (Math.random() - 0.5) * 0.22, y: u.y - 0.55, vx: (Math.random() - 0.5) * 0.9, txt: txt, col: col, life: life, maxLife: life, big: !!big });
  }

  function applyStun(tgt, dur) {
    if (!tgt || !tgt.alive) return;
    if (tgt.stunImm > 0) { pop(tgt, '🛡 면역', '#93c5fd', false); return; }
    tgt.stun = Math.max(tgt.stun || 0, dur);
    tgt.stunImm = dur + 0.6;
    pop(tgt, '💫', '#fde047', false);
  }
  function damageUnit(src, tgt, raw, kind) {
    if (!tgt.alive) return 0;
    var sp = src.ps || {}, tp = tgt.ps || {}, isAtk = kind === 'melee' || kind === 'ranged';
    if (isAtk && tp.dodge && frand() < tp.dodge) { pop(tgt, 'MISS', '#cbd5e1', false); return 0; }
    if (sp.exec && tgt.hp < tgt.maxHp * 0.3) raw *= 1 + sp.exec;
    var isCrit = frand() < src.crit;
    var dmg = raw * (isCrit ? src.critDmg : 1) * (100 / (100 + tgt.def));
    if (tgt.dr) dmg *= 1 - tgt.dr;
    dmg = Math.max(5, Math.round(dmg));
    src.dmgDone = (src.dmgDone || 0) + dmg; tgt.dmgTaken = (tgt.dmgTaken || 0) + dmg;
    var rem = dmg;
    if (tgt.shield > 0) { var ab = Math.min(tgt.shield, rem); tgt.shield -= ab; rem -= ab; }
    tgt.hp -= rem;
    tgt.flash = 0.14; tgt.hitT = 0.18;
    if (tgt.manaLock <= 0) tgt.mana = Math.min(100, tgt.mana + 8);
    if (isAtk) {   // 아이템 특수 효과 (공격 적중 시)
      if (sp.shred && tgt.shredN < 5) { tgt.shredN++; tgt.def = Math.max(0, tgt.def - sp.shred); }
      if (sp.stun && frand() < sp.stun) applyStun(tgt, 0.8);
      if (sp.sil && frand() < sp.sil) { tgt.silence = Math.max(tgt.silence, 2); pop(tgt, '🤐', '#c7d2fe', false); }
      if (sp.burn) { tgt.burnT = 3; tgt.burnDps = src.atk * sp.burn; tgt.burnSrc = src; }
      if (sp.manaHit) src.mana = Math.min(100, src.mana + sp.manaHit);
      if (sp.ramp && src.rampN < 8) { src.rampN++; src.aspd *= 1 + sp.ramp; }
      if (sp.chain) { var cs = null, cd0 = 2.4; fight.units.forEach(function (e) { if (e.alive && e.team !== src.team && e !== tgt) { var dd = dist2(e, tgt); if (dd < cd0) { cd0 = dd; cs = e; } } }); if (cs) damageUnit(src, cs, raw * sp.chain, 'splash'); }
      if (tp.thorns && src.alive) { src.hp -= dmg * tp.thorns; if (src.hp <= 0) { src.hp = 0; src.alive = false; src.dieT = 0.55; } }
    }
    if (tp.lowShield && !tgt.lowDone && tgt.hp > 0 && tgt.hp < tgt.maxHp * 0.35) { tgt.lowDone = 1; tgt.shield += tgt.maxHp * tp.lowShield; ring(tgt.x, tgt.y, 0.9, '#7dd3fc', 0.4); pop(tgt, '🛡️', '#7dd3fc', false); }
    if (src.lifesteal > 0) { var lsv = Math.round(dmg * src.lifesteal); src.hp = Math.min(src.maxHp, src.hp + lsv); src.healDone = (src.healDone || 0) + lsv; }
    var col = GROUP_META[src.group] ? GROUP_META[src.group].col : '#fff';
    sparks(tgt.x, tgt.y, isCrit ? '#fde047' : col, isCrit ? 9 : 4, isCrit ? 4 : 2.5);
    if (window.Sfx26) Sfx26.play(isCrit ? 'crit' : 'hit');
    if (window.Fx2D && fight) { var qh = fxPt(tgt.x, tgt.y); Fx2D.hit(qh.x, qh.y, isCrit ? '#fde047' : col, isCrit, kind === 'skill'); }
    if (isCrit) { fight.shake = Math.max(fight.shake, 0.12); fight.hitStop = Math.max(fight.hitStop || 0, 0.03); }
    var plife = isCrit ? 0.9 : 0.65;
    fight.pops.push({ x: tgt.x + (Math.random() - 0.5) * 0.26, y: tgt.y - 0.35, vx: (Math.random() - 0.5) * 1.25, txt: (isCrit ? '💥' : '') + dmg, col: kind === 'skill' ? '#c084fc' : isCrit ? '#fbbf24' : '#ffffff', life: plife, maxLife: plife, big: isCrit });
    if (tgt.hp <= 0) {
      var tm = tgt.team;
      if (tgt.revive > 0) {
        tgt.hp = Math.round(tgt.maxHp * tgt.revive); tgt.revive = 0; tgt.stun = 0.6;
        pop(tgt, '🩹 부활!', '#34d399', true); ring(tgt.x, tgt.y, 1.2, '#34d399', 0.5);
      } else if (!fight.reviveUsed[tm]) {
        fight.reviveUsed[tm] = true; tgt.hp = Math.round(tgt.maxHp * 0.5);
        pop(tgt, '🗣️ 부활!', '#818cf8', true); ring(tgt.x, tgt.y, 1.2, '#818cf8', 0.5);
      } else {
        tgt.hp = 0; tgt.alive = false; tgt.dieT = 0.55;
        if (sp.killAtk) src.atk = Math.round(src.atk * (1 + sp.killAtk));
        if (sp.killMana) src.mana = Math.min(100, src.mana + sp.killMana);
        if (tp.deathBlast) { ring(tgt.x, tgt.y, 1.6, '#fb923c', 0.5); fight.units.forEach(function (e) { if (e.alive && e.team !== tgt.team && dist2(e, tgt) <= 1.6) damageUnit(tgt, e, tgt.maxHp * tp.deathBlast, 'skill'); }); }
        sparks(tgt.x, tgt.y, '#ffffff', 12, 3.5); ring(tgt.x, tgt.y, 0.9, '#ffffff', 0.35);
        if (window.Sfx26) Sfx26.play('ko');
        if (window.Fx2D && fight) { var qk = fxPt(tgt.x, tgt.y); Fx2D.ko(qk.x, qk.y, col); }
        fight.shake = Math.max(fight.shake, 0.18);
      }
    }
    return dmg;
  }

  function nearestTo(from, list) {
    var best = null, bd = 1e9;
    for (var i = 0; i < list.length; i++) { var d = dist2(from, list[i]); if (d < bd) { bd = d; best = list[i]; } }
    return best;
  }

  function screenFlash(col, big) {
    var el = document.createElement('div'); el.className = 'os-flash' + (big ? ' big' : ''); el.style.setProperty('--fc', col || '#fff'); document.body.appendChild(el); setTimeout(function () { el.remove(); }, 600);
  }
  function castSkill(u, enemies, allies) {
    var meta = GROUP_META[u.group] || { skill: '집중', col: '#fff' }, col = meta.col, mul = u.skillMul, ex = (u.cost || 1) >= 4;
    u.manaLock = 1.0;
    pop(u, (ex ? '🌟 ' : '✨ ') + meta.skill + (ex ? ' EX' : ''), ex ? '#fde047' : col, true);
    if (window.Fx2D && fight) { var qs = fxPt(u.x, u.y); Fx2D.skillCast(qs.x, qs.y, col, u.star); }
    if (u.star >= 2 && u.mine) {
      if (u.star >= 3) { pop(u, '★3 필살기!', '#fde047', true); fight.hitStop = Math.max(fight.hitStop || 0, 0.04); screenFlash(col, true); }
      fight.shake = Math.max(fight.shake, u.star >= 3 ? 0.35 : 0.18);
      triggerCutIn({ kind: 'skill', name: u.name, group: u.group, skill: meta.skill, col: col, star: u.star });
    }
    if (window.Sfx26) Sfx26.play('skill');
    u.castT = 0.4; ring(u.x, u.y, 0.8, col, 0.35);
    var dmg = u.atk * 2.1 * mul, tgt = nearestTo(u, enemies);
    if (u.group === '국어') {   // 서술형 폭탄: 대상 주변 범위 피해 (EX: 범위↑ + 넉백)
      if (!tgt) return; var radK = ex ? 2.25 : 1.7; ring(tgt.x, tgt.y, radK, col, 0.5); fight.fx.push({ k: 'nova', x: tgt.x, y: tgt.y, r: radK, col: col, t: 0, dur: 0.45 }); fight.shake = Math.max(fight.shake, ex ? 0.28 : 0.2);
      enemies.forEach(function (e) { if (dist2(e, tgt) <= radK) { damageUnit(u, e, dmg * 0.85, 'skill'); if (ex && e.alive) { var kx = e.x - tgt.x, ky = e.y - tgt.y, kd = Math.hypot(kx, ky) || 1; e.x = Math.max(0.3, Math.min(7.2, e.x + (kx / kd) * 0.7)); e.y = Math.max(0.3, Math.min(7.7, e.y + (ky / kd) * 0.7)); } } });
    } else if (u.group === '수학') {   // 정답 처리: 가장 약한 적 저격, 체력 낮으면 처형 (EX: 관통 2명 추가 + 처형 28%)
      var weak = null, wr = 2; enemies.forEach(function (e) { var r = e.hp / e.maxHp; if (r < wr) { wr = r; weak = e; } });
      if (!weak) return; beam(u, weak, col); damageUnit(u, weak, dmg * 1.3, 'skill');
      if (weak.alive && weak.hp < weak.maxHp * (ex ? 0.28 : 0.22)) { weak.hp = 0; weak.alive = false; weak.dieT = 0.55; pop(weak, '✔ 정답!', '#fde047', true); sparks(weak.x, weak.y, '#fde047', 14, 4); fight.hitStop = Math.max(fight.hitStop || 0, 0.045); screenFlash('#fde047', true); }
      if (ex) enemies.filter(function (e) { return e.alive && e !== weak; }).slice(0, 2).forEach(function (e) { beam(weak, e, col); damageUnit(u, e, dmg * 0.7, 'skill'); });
    } else if (u.group === '영어') {   // 원어민 속독: 공속 급증 + 즉시 3연사 (EX: 4연사)
      u.buffAsp = 4; fight.fx.push({ k: 'wind', x: u.x, y: u.y, col: col, t: 0, dur: 0.4 }); if (tgt) for (var k = 0; k < (ex ? 4 : 3); k++) fight.projs.push({ x: u.x, y: u.y - 0.1 * k, sx: u.x, sy: u.y - 0.1 * k, tgt: tgt, src: u, col: col, mul: 0.9, delay: k * 0.08, isSkill: true });
    } else if (u.group === '사회') {   // 합의 도출: 아군 전체 보호막 (EX: +80 보호막 + 상태이상 해제)
      allies.forEach(function (a) { a.shield += Math.round((ex ? 210 : 130) * mul); if (ex) { a.stun = 0; a.silence = 0; } ring(a.x, a.y, 0.6, col, 0.4); addFx({ k: 'dome', x: a.x, y: a.y, l: 0.55, m: 0.55, col: col }); });
    } else if (u.group === '과학') {   // 화학 폭발: 범위 피해 + 화상 (EX: 범위↑ + 추가 충격파)
      if (!tgt) return; var radS = ex ? 2.55 : 2.0; ring(tgt.x, tgt.y, radS, col, 0.55); addFx({ k: 'cloud', x: tgt.x, y: tgt.y, r: radS, l: 0.75, m: 0.75, col: col }); fight.shake = Math.max(fight.shake, ex ? 0.32 : 0.25);
      enemies.forEach(function (e) { if (dist2(e, tgt) <= radS) { damageUnit(u, e, dmg * 0.7, 'skill'); e.burnT = 3; e.burnDps = u.atk * 0.3 * mul; e.burnSrc = u; } });
    } else if (u.group === '체육') {   // 전력 질주: 적 후열로 돌진 + 기절 (EX: 추가 광역탄)
      var far = null, fd = -1; enemies.forEach(function (e) { var d = dist2(u, e); if (d > fd) { fd = d; far = e; } });
      if (!far) return;
      var tx = Math.max(0.2, Math.min(7.3, far.x + (u.x < far.x ? -0.6 : 0.6))), ty = Math.max(0.2, Math.min(7.8, far.y));
      var ddx = tx - u.x, ddy = ty - u.y, dlen = Math.hypot(ddx, ddy) || 1;
      sparks(u.x, u.y, col, 8, 3);
      u.adx = ddx / dlen; u.ady = ddy / dlen;
      u.dash = 0.18; u.dashMax = 0.18; u.dashSX = u.x; u.dashSY = u.y; u.dashTX = tx; u.dashTY = ty;
      u.dashTgt = far; u.dashDmg = dmg * (ex ? 1.35 : 1.1); u.dashCol = col; u.dashTrailT = 0;
    } else if (u.group === '예술') {   // 앙상블 합주: 아군 회복 + 공격 버프 (EX: 추가 보호막)
      allies.forEach(function (a) { a.hp = Math.min(a.maxHp, a.hp + Math.round(70 * mul)); if (ex) a.shield += Math.round(80 * mul); a.buffAtk = 5; ring(a.x, a.y, 0.6, col, 0.4); sparks(a.x, a.y, col, 4, 1.5); addFx({ k: 'note', x: a.x, y: a.y, l: 0.7, m: 0.7, col: col }); });
    } else if (u.group === '기술가정정보') {   // 알고리즘: 가까운 3명 연쇄 타격 (EX: 5명 연쇄)
      var list = enemies.slice().sort(function (a, b) { return dist2(u, a) - dist2(u, b); }).slice(0, ex ? 5 : 3);
      list.forEach(function (e) { addFx({ k: 'bolt', x: u.x, y: u.y, x2: e.x, y2: e.y, l: 0.35, m: 0.35, col: col }); damageUnit(u, e, dmg * 0.8, 'skill'); });
    } else if (u.group === '제2외국어') {   // 동시 통역: 침묵 + 짧은 기절 (EX: 추가 유도탄)
      if (!tgt) return; beam(u, tgt, col); fight.fx.push({ k: 'wave', x: u.x, y: u.y, tx: tgt.x, ty: tgt.y, col: col, t: 0, dur: 0.42 }); damageUnit(u, tgt, dmg * 0.8, 'skill'); tgt.silence = 3; applyStun(tgt, 0.6); pop(tgt, '🤐', '#c7d2fe', false);
      if (ex) fight.projs.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tgt: tgt, src: u, col: col, mul: 1.0, delay: 0.08, isSkill: true });
    } else {   // 교양 · 인성 격려: 가장 아픈 아군 회복 (EX: 정화 + 큰 보호막)
      var low = null, lr = 2; allies.forEach(function (a) { var r = a.hp / a.maxHp; if (r < lr) { lr = r; low = a; } });
      if (low) { low.hp = Math.min(low.maxHp, low.hp + Math.round(low.maxHp * 0.3)); low.shield += Math.round((ex ? 200 : 120) * mul); if (ex) { low.stun = 0; low.silence = 0; } ring(low.x, low.y, 0.9, col, 0.5); fight.fx.push({ k: 'heal', x: low.x, y: low.y, col: col, t: 0, dur: 0.55 }); sparks(low.x, low.y, '#bef264', 8, 2); pop(low, '💚', '#bef264', false); }
    }
  }

  function healLowest(allies, amt) {
    var low = null, lr = 2; allies.forEach(function (a) { if (!a.alive) return; var r = a.hp / a.maxHp; if (r < lr) { lr = r; low = a; } });
    if (low) { low.hp = Math.min(low.maxHp, low.hp + Math.round(amt)); ring(low.x, low.y, 0.7, '#86efac', 0.4); pop(low, '💚', '#86efac', false); }
  }
  function afterCast(u, allies) {   // 스킬 시전 후 아이템 효과
    var pz = u.ps; if (!pz) return;
    if (pz.castShield) u.shield += u.maxHp * pz.castShield;
    if (pz.castHeal) healLowest(allies, u.maxHp * pz.castHeal);
    if (pz.castHaste) u.buffAsp = Math.max(u.buffAsp, pz.castHaste);
    if (pz.castRefund) u.mana = Math.min(99, u.mana + pz.castRefund);
  }
  function stepCombat(dt) {
    fight.t += dt; fight.aiLearnT += dt;
    if (fight.aiLearnT >= 2) {
      fight.aiLearnT -= 2;
      fight.units.forEach(function (u) { if (u.alive && fight.ai9[u.team]) { u.atk = Math.round(u.atk * 1.03); u.aspd *= 1.02; } });
    }
    // 추가시간: 24초부터 매초 공격력·공속이 폭증 → 36초부터는 양쪽 모두 최대체력 비례 피해(서든데스)로 반드시 끝낸다
    if (fight.t >= FT_OT1) {
      if (!fight.ot) { fight.ot = 1; fight.otT = 0; otLabel('🔥 추가시간! 공격력·공속 폭증'); pop2(fight, '🔥 추가시간!'); if (window.Sfx26 && Sfx26.setOvertime) Sfx26.setOvertime(true); }
      fight.otT += dt;
      if (fight.otT >= 1) { fight.otT -= 1; fight.units.forEach(function (u) { if (u.alive) { u.atk = Math.round(u.atk * 1.2); u.aspd *= 1.1; } }); }
    }
    if (fight.t >= FT_OT2) {
      if (fight.ot < 2) { fight.ot = 2; otLabel('☠️ 서든데스! 양쪽 모두 피해를 입어요'); pop2(fight, '☠️ 서든데스!'); }
      var sdp = (0.035 + 0.012 * (fight.t - FT_OT2)) * dt;
      fight.units.forEach(function (u) {
        if (!u.alive) return; var d = u.maxHp * sdp;
        if (u.shield > 0) { var ab = Math.min(u.shield, d); u.shield -= ab; d -= ab; }
        u.hp -= d; if (u.hp <= 0) { u.hp = 0; u.alive = false; u.dieT = 0.55; }
      });
    }
    var t0 = [], t1 = [];
    fight.units.forEach(function (u) { if (u.alive) (u.team === 0 ? t0 : t1).push(u); });
    if (G && G.spec && !fight.slowDone && t0.length === 1 && t1.length === 1 && (t0[0].hp < t0[0].maxHp * 0.45 || t1[0].hp < t1[0].maxHp * 0.45)) { fight.slowT = 1.2; fight.slowDone = true; }
    if (!fight.specNames) { var mt = fight.myTeam === 0 ? t0 : t1, et = fight.myTeam === 0 ? t1 : t0; if (mt.length <= 1 && et.length >= 3 && mt.length > 0) fight.lowPoint = true; }   // 역전승 판정용
    if (!t0.length || !t1.length || fight.t > FT_END) { finishFight(t0, t1); return; }
    fight.units.forEach(function (u) {
      u.px = u.x; u.py = u.y;
      if (!u.alive) { if (u.dieT > 0) u.dieT -= dt; return; }
      if (u.flash > 0) u.flash -= dt; if (u.hitT > 0) u.hitT -= dt; if (u.atkT > 0) u.atkT -= dt; if (u.castT > 0) u.castT -= dt; if (u.spawnT > 0) u.spawnT -= dt;
      if (u.manaLock > 0) u.manaLock -= dt; if (u.stunImm > 0) u.stunImm -= dt;
      if (u.silence > 0) u.silence -= dt; if (u.buffAsp > 0) u.buffAsp -= dt; if (u.buffAtk > 0) u.buffAtk -= dt;
      if (u.isBoss) {
        if (u.bossPhase === 0 && u.hp < u.maxHp * 0.5) {
          u.bossPhase = 1; u.shield += Math.round(u.maxHp * 0.28);
          ring(u.x, u.y, 2.2, '#f43f5e', 0.6); pop(u, '🔥 시험 시간 연장! 보호막!', '#fbbf24', true);
          fight.shake = Math.max(fight.shake, 0.3);
        }
        u.bossSkillT -= dt;
        if (u.bossSkillT <= 0) {
          u.bossSkillT = 6.0;
          ring(u.x, u.y, 2.0, '#f43f5e', 0.5); pop(u, '📢 감독관 주의!', '#fb7185', true);
          var bFoes = (u.team === 0 ? t1 : t0);
          bFoes.forEach(function (e) { if (e.alive && dist2(e, u) <= 2.0) { damageUnit(u, e, u.atk * 0.65, 'skill'); e.silence = Math.max(e.silence || 0, 1.2); } });
        }
      }
      if (u.regen > 0) { var rg = u.maxHp * u.regen * dt; u.hp = Math.min(u.maxHp, u.hp + rg); u.healDone = (u.healDone || 0) + rg; }
      if (u.burnT > 0) { u.burnT -= dt; u.hp -= u.burnDps * dt; u.dmgTaken = (u.dmgTaken || 0) + u.burnDps * dt; if (u.burnSrc) u.burnSrc.dmgDone = (u.burnSrc.dmgDone || 0) + u.burnDps * dt; if (u.hp <= 0) { u.hp = 0; u.alive = false; u.dieT = 0.55; sparks(u.x, u.y, '#fb923c', 10, 3); } }
      if (u.stun > 0) { u.stun -= dt; return; }
      if (u.spawnT > 0) return;
      if (u.dash > 0) {
        u.dash -= dt;
        var dp = 1 - Math.max(0, u.dash) / (u.dashMax || 0.18);
        var de = dp < 0.5 ? 2 * dp * dp : 1 - Math.pow(-2 * dp + 2, 2) / 2;
        u.x = u.dashSX + (u.dashTX - u.dashSX) * de;
        u.y = u.dashSY + (u.dashTY - u.dashSY) * de;
        u.dashTrailT = (u.dashTrailT || 0) - dt;
        if (u.dashTrailT <= 0) {
          u.dashTrailT = 0.03;
          addFx({ k: 'dash', x: u.x, y: u.y, l: 0.24, m: 0.24, col: u.dashCol || '#fb923c' });
          sparks(u.x, u.y, u.dashCol || '#fb923c', 3, 2.2);
        }
        if (u.dash <= 0) {
          u.x = u.dashTX; u.y = u.dashTY; u.dash = 0;
          ring(u.x, u.y, 1.2, u.dashCol || '#fb923c', 0.4);
          sparks(u.x, u.y, u.dashCol || '#fb923c', 10, 3.5);
          if (u.dashTgt && u.dashTgt.alive) {
            damageUnit(u, u.dashTgt, u.dashDmg, 'skill');
            applyStun(u.dashTgt, 1.2);
          }
          u.dashTgt = null;
        }
        return;
      }
      var enemies = (u.team === 0 ? t1 : t0).filter(function (e) { return e.alive; });
      var tgt = nearestTo(u, enemies);
      if (!tgt) return;
      if (u.ps) {   // 아이템 특수 효과 (주기·조건)
        var pz = u.ps, al0 = u.team === 0 ? t0 : t1;
        if (pz.berserk && !u.bers && u.hp < u.maxHp * 0.5) { u.bers = 1; u.atk = Math.round(u.atk * (1 + pz.berserk)); pop(u, '😤', '#f87171', false); }
        if (pz.aura) { u.auraT -= dt; if (u.auraT <= 0) { u.auraT = 3; healLowest(al0, u.maxHp * pz.aura); } }
        if (pz.pulse) { u.pulseT -= dt; if (u.pulseT <= 0) { u.pulseT = 4; beam(u, tgt, '#fde047'); damageUnit(u, tgt, u.atk * pz.pulse, 'skill'); } }
      }
      var dist = dist2(u, tgt);
      if (dist > u.range + 0.25) {
        var spd = u.group === '체육' ? 2.1 : 1.5;
        u.x += ((tgt.x - u.x) / dist) * spd * dt; u.y += ((tgt.y - u.y) / dist) * spd * dt;
      } else {
        u.cd -= dt;
        if (u.cd <= 0) {
          var asp = u.aspd * (u.buffAsp > 0 ? 1.6 : 1);
          u.cd = 1 / Math.max(0.4, asp);
          u.adx = (tgt.x - u.x) / (dist || 1); u.ady = (tgt.y - u.y) / (dist || 1); u.atkT = 0.2;
          if (u.manaLock <= 0) u.mana += u.manaRate;
          if (u.mana >= 100 && u.silence <= 0) { u.mana = 0; castSkill(u, enemies, u.team === 0 ? t0 : t1); afterCast(u, u.team === 0 ? t0 : t1); }
          else if (u.mana >= 100) { u.mana = 90; }
          else if (u.range >= 2) fight.projs.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tgt: tgt, src: u, col: GROUP_META[u.group] ? GROUP_META[u.group].col : '#fff', mul: 1, delay: 0, isSkill: false });
          else damageUnit(u, tgt, u.atk * (u.buffAtk > 0 ? 1.2 : 1), 'melee');
        }
      }
    });
    var live = t0.concat(t1);
    for (var si = 0; si < live.length; si++) {
      var ua = live[si];
      if (ua.dash > 0 || ua.spawnT > 0) continue;
      for (var sj = si + 1; sj < live.length; sj++) {
        var ub = live[sj];
        if (ub.dash > 0 || ub.spawnT > 0) continue;
        var sdx = ua.x - ub.x, sdy = ua.y - ub.y, sd = Math.sqrt(sdx * sdx + sdy * sdy);
        if (sd > 0.0001 && sd < 0.58) {
          var push = (0.58 - sd) * 2.2 * dt, px0 = (sdx / sd) * push, py0 = (sdy / sd) * push;
          ua.x = Math.max(0.3, Math.min(7.2, ua.x + px0)); ua.y = Math.max(0.3, Math.min(7.7, ua.y + py0));
          ub.x = Math.max(0.3, Math.min(7.2, ub.x - px0)); ub.y = Math.max(0.3, Math.min(7.7, ub.y - py0));
        }
      }
    }
    for (var i = fight.projs.length - 1; i >= 0; i--) {
      var p = fight.projs[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      if (!p.tgt.alive) { fight.projs.splice(i, 1); continue; }
      p.ox = p.x; p.oy = p.y;
      var dx = p.tgt.x - p.x, dy = p.tgt.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.25) { damageUnit(p.src, p.tgt, p.src.atk * (p.src.buffAtk > 0 ? 1.2 : 1) * (p.mul || 1), 'ranged'); fight.projs.splice(i, 1); }
      else { p.x += (dx / d) * 9 * dt; p.y += (dy / d) * 9 * dt; addFx({ k: 'tr', x: p.x, y: p.y, l: 0.2, m: 0.2, col: p.col }); }
    }
    if (fight.pops.length > 70) fight.pops.splice(0, fight.pops.length - 70);   // 숫자 팝업 상한
    for (var j = fight.pops.length - 1; j >= 0; j--) {
      var pp = fight.pops[j];
      pp.life -= dt; pp.y -= 0.72 * dt;
      if (pp.vx) { pp.x += pp.vx * dt; pp.vx *= Math.max(0, 1 - dt * 3.5); }
      if (pp.life <= 0) fight.pops.splice(j, 1);
    }
  }

  // ---------- 세련된 시네마틱 2D 승리 / 패배 & 컷인 연출 ----------
  var RES_T = 4.0;
  var cutIn = null, lastSkillCut = 0;
  function triggerCutIn(o) {
    if (!o) return;
    var now = performance.now();
    if (o.kind === 'skill') {
      if (cutIn && cutIn.kind === 'star3') return;
      if (now - lastSkillCut < 1800) return;
      lastSkillCut = now;
    }
    var dur = o.kind === 'star3' ? 1.45 : 0.95;
    cutIn = { kind: o.kind, name: o.name, group: o.group || '교양', skill: o.skill || '', col: o.col || '#ffd23a', star: o.star || 3, t: dur, max: dur };
  }
  function drawAnamorphic(c, x, y, w, h, col, alpha) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha;
    var hg = c.createLinearGradient(x - w / 2, y, x + w / 2, y);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.28, col); hg.addColorStop(0.5, '#ffffff'); hg.addColorStop(0.72, col); hg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hg; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = '#ffffff'; c.globalAlpha = alpha * 0.65;
    c.fillRect(x - w * 0.28, y - 1, w * 0.56, 2);
    c.restore();
  }
  function drawCutInOverlay(ci) {
    if (!resCv) { resCv = document.createElement('canvas'); resCv.id = 'resCv'; resCv.setAttribute('aria-hidden', 'true'); resCv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:60;pointer-events:none'; document.body.appendChild(resCv); }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (resCv.width !== Math.round(W * dpr) || resCv.height !== Math.round(H * dpr)) { resCv.width = Math.round(W * dpr); resCv.height = Math.round(H * dpr); }
    var c = resCv.getContext('2d'), sc = Math.max(0.55, Math.min(W / 1000, H / 690)) * 1.1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.scale(sc, sc);
    var lw = W / sc, lh = H / sc, e = ci.max - ci.t, fadeOut = Math.min(1, ci.t / 0.25);
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    var slide = ease(e / 0.22);
    if (ci.kind === 'star3') {
      // 화면 암전 + 상하 시네마 레터박스 + 골드 아나모픽 컷인
      var barH = 38 * slide * fadeOut;
      c.fillStyle = 'rgba(5,8,20,' + (0.48 * slide * fadeOut) + ')'; c.fillRect(0, 0, lw, lh);
      c.fillStyle = '#050814'; c.fillRect(0, 0, lw, barH); c.fillRect(0, lh - barH, lw, barH);
      var cy = lh * 0.5, bh = 110;
      c.save(); c.globalAlpha = slide * fadeOut;
      var bg = c.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
      bg.addColorStop(0, 'rgba(15,23,42,0)'); bg.addColorStop(0.2, 'rgba(15,23,42,0.92)'); bg.addColorStop(0.8, 'rgba(15,23,42,0.92)'); bg.addColorStop(1, 'rgba(15,23,42,0)');
      c.fillStyle = bg; c.fillRect(0, cy - bh / 2, lw, bh);
      c.fillStyle = '#fbbf24'; c.fillRect(0, cy - 38, lw, 2); c.fillRect(0, cy + 38, lw, 2);
      drawAnamorphic(c, lw / 2, cy - 38, lw * 0.9, 10, '#fde047', 0.85 * fadeOut);
      drawAnamorphic(c, lw / 2, cy + 38, lw * 0.9, 10, '#fde047', 0.85 * fadeOut);
      var sx = lw / 2 - 150 - (1 - slide) * 140;
      var halo = c.createRadialGradient(sx, cy, 4, sx, cy, 72);
      halo.addColorStop(0, 'rgba(253,224,71,' + (0.55 * fadeOut) + ')');
      halo.addColorStop(1, 'rgba(253,224,71,0)');
      c.fillStyle = halo; c.beginPath(); c.arc(sx, cy, 72, 0, 6.283); c.fill();
      var popSc = 1 + 0.18 * Math.sin(slide * Math.PI);
      c.save(); c.translate(sx, cy); c.scale(popSc, popSc); c.imageSmoothingEnabled = false; Sprites.draw(c, ci.name, ci.group, 0, 0, 4.5, { team: 0 }); c.restore();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 14px system-ui,sans-serif'; c.fillStyle = '#fde047'; c.fillText('★★★  3성 각성', lw / 2 - 70, cy - 18);
      c.font = '900 32px system-ui,sans-serif'; c.fillStyle = '#ffffff'; c.fillText(ci.name, lw / 2 - 70, cy + 12);
      c.restore();
    } else {
      // 스킬 시전 사이드 컷인 (컴팩트 슬림 배너)
      var bw = 310, bh2 = 58, bx = -30 + slide * 44, by = 148;
      c.save(); c.globalAlpha = slide * fadeOut;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + bw, by); c.lineTo(bx + bw - 18, by + bh2); c.lineTo(bx - 18, by + bh2); c.closePath();
      c.fillStyle = 'rgba(10,14,32,0.88)'; c.fill();
      c.lineWidth = 2; c.strokeStyle = ci.col; c.stroke();
      if (slide < 0.99) {
        var wx = bx + bw * slide;
        c.save(); c.globalAlpha = (1 - slide) * 0.7; c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(wx - 14, by); c.lineTo(wx + 6, by); c.lineTo(wx - 12, by + bh2); c.lineTo(wx - 32, by + bh2); c.closePath(); c.fill();
        c.restore();
      }
      drawAnamorphic(c, bx + bw * 0.5, by, 280, 12, ci.col, 0.8 * fadeOut);
      var sbob = Math.sin((ci.t || 0) * 14) * 3;
      c.save(); c.translate(bx + 36, by + bh2 / 2 + sbob); c.imageSmoothingEnabled = false; Sprites.draw(c, ci.name, ci.group, 0, 0, 2.4, { team: 0 }); c.restore();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 11px system-ui,sans-serif'; c.fillStyle = ci.col; c.fillText((ci.star >= 3 ? '★★★ ' : '★★ ') + ci.name, bx + 72, by + 18);
      c.font = '900 18px system-ui,sans-serif'; c.fillStyle = '#ffffff'; c.fillText('✨ ' + ci.skill, bx + 72, by + 39);
      c.restore();
    }
    c.restore(); resCv.style.display = '';
  }

  var _iconRe = null, _resPts = null;
  function drawResultBanner(f, ctx, LW, LH) {
    var e = RES_T - f.bannerT, won = f.bannerWon;
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    var back = function (x) { x = Math.max(0, Math.min(1, x)); var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    var cx = LW / 2, cy = LH / 2 - 18, fa = ease(e / 0.3);

    ctx.save();
    // 1. 시네마틱 암전 비네트 + 상하 레터박스
    var vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(LW, LH) * 0.65);
    vg.addColorStop(0, won ? 'rgba(30,20,6,' + (0.42 * fa) + ')' : 'rgba(18,8,16,' + (0.58 * fa) + ')');
    vg.addColorStop(1, 'rgba(4,6,16,' + (0.86 * fa) + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, LW, LH);

    var barH = 44 * ease(e / 0.28);
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, LW, barH);
    ctx.fillRect(0, LH - barH, LW, barH);

    // 2. 승리 광휘 / 패배 균열 빛줄기
    if (won) {
      var rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340);
      rg.addColorStop(0, 'rgba(253,224,71,' + (0.28 * fa) + ')');
      rg.addColorStop(0.5, 'rgba(56,189,248,' + (0.08 * fa) + ')');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(cx - 340, cy - 340, 680, 680);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(e * 0.25);
      ctx.globalAlpha = 0.16 * fa * Math.max(0, 1 - Math.max(0, e - 2.3) / 0.8);
      ctx.fillStyle = '#fde047';
      for (var ri = 0; ri < 10; ri++) { ctx.rotate(6.283 / 10); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -24); ctx.lineTo(520, 24); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }

    // 3. 중앙 슬릭 다크글래스 리본 + 아나모픽 엣지 스트릭
    var bandH = 128 * ease(e / 0.26);
    if (bandH > 4) {
      var rg2 = ctx.createLinearGradient(0, cy - bandH / 2, 0, cy + bandH / 2);
      rg2.addColorStop(0, 'rgba(10,14,28,0)');
      rg2.addColorStop(0.18, won ? 'rgba(14,20,40,0.92)' : 'rgba(18,12,24,0.94)');
      rg2.addColorStop(0.82, won ? 'rgba(14,20,40,0.92)' : 'rgba(18,12,24,0.94)');
      rg2.addColorStop(1, 'rgba(10,14,28,0)');
      ctx.fillStyle = rg2; ctx.fillRect(0, cy - bandH / 2, LW, bandH);

      var edgeCol = won ? '#fde047' : '#f43f5e';
      var edgeA = 0.9 * fa;
      drawAnamorphic(ctx, cx, cy - bandH * 0.4, LW * 0.88, 10, edgeCol, edgeA);
      drawAnamorphic(ctx, cx, cy + bandH * 0.4, LW * 0.88, 10, won ? '#38bdf8' : '#e11d48', edgeA * 0.8);
    }

    // 4. 아나모픽 메인 빛줄기 (진입 시 강하게 스윕)
    var sweep = Math.max(0, 1 - e / 0.9);
    if (sweep > 0.01) {
      drawAnamorphic(ctx, cx, cy - 4, LW * (0.9 + 0.3 * sweep), 34 * sweep + 8, won ? '#fde047' : '#f43f5e', sweep * 0.95);
    }

    // 5. 아이브로우 + 메인 타이틀 (메탈릭 그라디언트 + 광택 스윕)
    var eyA = ease((e - 0.08) / 0.28);
    ctx.globalAlpha = eyA;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 13px system-ui,sans-serif';
    ctx.fillStyle = won ? '#fde68a' : '#fda4af';
    ctx.fillText(f.banner === 'WINNER' ? 'CHAMPION' : won ? 'ROUND VICTORY' : 'ROUND DEFEAT', cx, cy - 36);

    var ts = won ? back((e - 0.1) / 0.4) : 1;
    var dropY = won ? 0 : (1 - ease((e - 0.06) / 0.32)) * -44;
    var txt = f.banner === 'WINNER' ? 'WINNER' : won ? 'VICTORY' : 'DEFEAT';
    ctx.save(); ctx.translate(cx, cy + 2 + dropY); ctx.scale(Math.max(0.1, ts), Math.max(0.1, ts));
    ctx.font = '900 66px system-ui,sans-serif';
    ctx.shadowColor = won ? 'rgba(251,191,36,0.55)' : 'rgba(244,63,94,0.45)';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 6; ctx.strokeStyle = '#050814'; ctx.strokeText(txt, 0, 0);
    var tg = ctx.createLinearGradient(0, -30, 0, 30);
    if (won) { tg.addColorStop(0, '#fffbeb'); tg.addColorStop(0.5, '#fde047'); tg.addColorStop(1, '#d97706'); }
    else { tg.addColorStop(0, '#f8fafc'); tg.addColorStop(0.55, '#cbd5e1'); tg.addColorStop(1, '#64748b'); }
    ctx.fillStyle = tg; ctx.fillText(txt, 0, 0);
    ctx.shadowBlur = 0;
    // 글자 위를 지나가는 빛 광택
    var sheenX = -260 + ease(e / 1.1) * 520;
    if (e < 1.15) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * (1 - e / 1.15);
      var sg = ctx.createLinearGradient(sheenX - 45, 0, sheenX + 45, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, '#ffffff'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillText(txt, 0, 0); ctx.restore();
    }
    ctx.restore();

    // 6. 부제
    var sa = ease((e - 0.35) / 0.32);
    if (!_iconRe && Icons && Icons.src) _iconRe = new RegExp(Icons.src, 'gu');
    var sub = (f.sub ? f.sub : won ? '★ 생존 ' + ((f.result && f.result.surv) || 0) + '명 · 완승!' : '다음 라운드에서 만회해요');
    if (_iconRe) sub = sub.replace(_iconRe, '★');
    if (sa > 0.02) {
      ctx.globalAlpha = sa;
      ctx.font = '700 15px system-ui,sans-serif';
      ctx.fillStyle = won ? '#fef3c7' : '#cbd5e1';
      ctx.fillText(sub, cx, cy + 44);
    }

    // 7. 세련된 파티클 (승리=빛나는 다이아/리본, 패배=불씨/비)
    if (!_resPts) {
      _resPts = [];
      for (var pk = 0; pk < 44; pk++) _resPts.push([Math.abs((Math.sin(pk * 127.1) * 43758.5) % 1), Math.abs((Math.sin(pk * 311.7) * 12543.1) % 1), Math.abs((Math.sin(pk * 74.7) * 9871.3) % 1)]);
    }
    var N = won ? 44 : 36;
    for (var k = 0; k < N; k++) {
      var rp = _resPts[k], r1 = rp[0], r2 = rp[1], r3 = rp[2];
      if (won) {
        var py = ((e * (120 + r2 * 110) + r1 * LH * 2) % (LH + 40)) - 20;
        var px = r3 * LW + Math.sin(e * 3.5 + k) * 24;
        ctx.save(); ctx.translate(px, py); ctx.rotate(e * 3 + k);
        ctx.globalAlpha = 0.85 * Math.min(1, e * 2.5);
        ctx.fillStyle = ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#ffffff'][k % 5];
        if (k % 2 === 0) {
          ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 0); ctx.lineTo(0, 5); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillRect(-5, -2, 10, 4);
        }
        ctx.restore();
      } else {
        var qy = ((e * (110 + r2 * 90) + r1 * LH * 2) % (LH + 40)) - 20;
        var qx = r3 * LW;
        ctx.globalAlpha = 0.42 * Math.min(1, e * 2.5);
        ctx.fillStyle = k % 4 === 0 ? '#f43f5e' : '#94a3b8';
        ctx.fillRect(qx, qy, 2, 10 + r2 * 10);
      }
    }
    ctx.restore();
    if (!won && bandH > 4) {
      ctx.save();
      ctx.globalAlpha = (0.45 + 0.35 * Math.sin(e * 8)) * fa;
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var ci2 = -4; ci2 <= 4; ci2++) {
        var crx = cx + ci2 * 56, cry = cy + bandH * 0.4 + 4 + (ci2 % 2 ? 4 : -3);
        if (ci2 === -4) ctx.moveTo(crx, cry); else ctx.lineTo(crx, cry);
      }
      ctx.stroke(); ctx.restore();
    }
    drawDuel(f, ctx, LW, cy + 8, e, ease);
    ctx.globalAlpha = 1;
  }

  function drawDuel(f, ctx, LW, cy, e, ease) {   // 승패 뒤 "상대를 때려 체력이 깎이는" 연출
    var d = f.duel; if (!d || !d.show) return;
    var a = ease((e - 0.7) / 0.35); if (a <= 0) return;
    var y = cy + 168, bw = d.oppHp != null ? 300 : 360, bh = 20, gap = 70, hit = ease((e - 1.55) / 0.12), drain = ease((e - 1.7) / 0.7);
    var meX = d.oppHp != null ? LW / 2 - gap / 2 - bw : LW / 2 - bw / 2, oppX = LW / 2 + gap / 2;
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle';
    function bar(x, name, hp0, lose, isMe) {
      var hp1 = Math.max(0, hp0 - d.dmg), cur = lose ? hp0 + (hp1 - hp0) * drain : hp0, shake = lose && e > 1.55 && e < 2.0 ? Math.sin(e * 90) * 5 * (2.0 - e) / 0.45 : 0, bx = x + shake;
      ctx.font = '16px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 5; ctx.strokeStyle = '#020617'; ctx.fillStyle = '#f8fafc';
      ctx.strokeText(name, bx, y - 22); ctx.fillText(name, bx, y - 22);
      ctx.fillStyle = '#020617'; ctx.fillRect(bx - 3, y - 3, bw + 6, bh + 6); ctx.fillStyle = '#334155'; ctx.fillRect(bx, y, bw, bh);
      if (lose && drain > 0 && drain < 1) { ctx.fillStyle = '#fca5a5'; ctx.fillRect(bx, y, bw * Math.min(1, hp0 / 100), bh); }   // 깎인 만큼 잠깐 남는 붉은 잔상
      ctx.fillStyle = cur > 50 ? '#4ade80' : cur > 25 ? '#fbbf24' : '#ef4444'; ctx.fillRect(bx, y, bw * Math.max(0, Math.min(1, cur / 100)), bh);
      ctx.font = '14px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.strokeStyle = '#020617'; ctx.fillStyle = '#fff';
      ctx.strokeText('❤ ' + Math.round(cur), bx + bw - 6, y + bh / 2 + 1); ctx.fillText('❤ ' + Math.round(cur), bx + bw - 6, y + bh / 2 + 1);
      if (lose && e > 1.55) {
        var fl = Math.max(0, 1 - (e - 1.55) / 0.25); if (fl > 0) { ctx.globalAlpha = a * fl * 0.8; ctx.fillStyle = '#fff'; ctx.fillRect(bx, y, bw, bh); ctx.globalAlpha = a; }
        var py = y - 30 - Math.min(1, (e - 1.55) / 0.9) * 34, pa = Math.max(0, 1 - Math.max(0, e - 2.3) / 0.6);
        ctx.globalAlpha = a * pa; ctx.font = '30px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.strokeStyle = '#450a0a'; ctx.fillStyle = '#f87171';
        ctx.strokeText('-' + d.dmg, bx + bw / 2, py); ctx.fillText('-' + d.dmg, bx + bw / 2, py); ctx.globalAlpha = a;
      }
    }
    bar(meX, '나', d.meHp, d.meIsLoser, true);
    if (d.oppHp != null) bar(oppX, d.oppName, d.oppHp, !d.meIsLoser, false);
    // 공격 이펙트: 이긴 쪽에서 진 쪽으로 베기가 날아가 맞는다
    var t = (e - 1.25) / 0.3;
    if (t > 0 && t < 1) {
      var loseX = d.meIsLoser ? meX + bw / 2 : oppX + bw / 2, fromX = d.meIsLoser ? (d.oppHp != null ? oppX + bw / 2 : LW / 2 + 260) : meX + bw / 2;
      var px = fromX + (loseX - fromX) * ease(t), pyy = y + bh / 2;
      var trG = ctx.createLinearGradient(fromX, pyy, px, pyy);
      trG.addColorStop(0, 'rgba(251,191,36,0)'); trG.addColorStop(1, 'rgba(251,191,36,0.75)');
      ctx.strokeStyle = trG; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fromX + (px - fromX) * 0.35, pyy); ctx.lineTo(px, pyy); ctx.stroke();
      ctx.globalAlpha = a; ctx.font = '900 40px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18; ctx.fillText('⚔️', px, pyy); ctx.shadowBlur = 0;
    }
    if (e > 1.55 && e < 1.95) {
      var swP = (e - 1.55) / 0.4, impX = d.meIsLoser ? meX + bw / 2 : oppX + bw / 2, impY = y + bh / 2;
      ctx.save(); ctx.globalAlpha = a * (1 - swP) * 0.9;
      ctx.strokeStyle = swP < 0.35 ? '#ffffff' : '#f43f5e'; ctx.lineWidth = 4 * (1 - swP) + 1;
      ctx.beginPath(); ctx.arc(impX, impY, 10 + swP * 48, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  var resCv = null;
  window.__tftSim = function (A, B, seed, nosyn) {   // 점검용: 헤드리스 전투 시뮬 (밸런스 측정)
    var keep = fight, ev = G.round; fight = null;
    var oldSem = G.sem, oldRound = G.round; G.sem = 0; G.round = 0;
    var aSyn = calcSynergies(A), bSyn = calcSynergies(B), units = [], NS = { grpCounts: {}, aiCount: 0, teachG: {}, seriesActive: [], list: [] }; if (nosyn) { aSyn = NS; bSyn = NS; }
    A.forEach(function (u, i) { units.push(makeCombatUnit(u, 0, aSyn, { x: u.c + 0.5 + hexOff(4 + u.r), y: 4.5 + u.r }, true, i)); });
    B.forEach(function (u, i) { units.push(makeCombatUnit(u, 1, bSyn, { x: 7.5 - (u.c + 0.5 + hexOff(4 + u.r)), y: 3.5 - u.r }, false, i + 3)); });
    fight = { units: units, projs: [], pops: [], fx: [], t: 0, acc: 0, aiLearnT: 0, rng: makeRng(seed), flip: false, myTeam: 0, oppN: 1, oppName: '', specNames: ['A', 'B'],
      reviveUsed: [!(aSyn.grpCounts['제2외국어'] >= 2), !(bSyn.grpCounts['제2외국어'] >= 2)], ai9: [aSyn.aiCount >= 8, bSyn.aiCount >= 8], shake: 0, banner: null, bannerT: 0, done: false };
    var n = 0; while (!fight.done && n++ < 3000) stepCombat(STEP);
    var res = { winner: fight.result ? (fight.result.won ? 0 : 1) : -1, surv: fight.result ? fight.result.surv : 0, t: fight.t, as: aSyn.list.filter(function (x) { return x.tier > 0; }).map(function (x) { return x.key + ':' + x.tier; }), bs: bSyn.list.filter(function (x) { return x.tier > 0; }).map(function (x) { return x.key + ':' + x.tier; }) };
    fight = keep; G.sem = oldSem; G.round = oldRound; return res;
  };
  window.__tftPool = function () { return ALL_SUBJECTS.map(function (s) { return { tags: (s.tags || []).slice(), name: s.name, cost: subjectCost(s), group: s.group, sub: s.sub || '', ai: !!s.ai, range: unitStats(s.name, 1).range, ranged: isRangedGroup(s.group) }; }); };
  window.__tftDuel = function (e, won, oppHp) { drawResultOverlay({ bannerT: RES_T - e, bannerWon: won, result: { surv: 2 }, duel: { dmg: 11, meHp: 80, meIsLoser: !won, oppName: '나래', oppHp: oppHp, show: true } }); };   // 점검용
  function drawResultOverlay(f) {   // 승패 연출은 화면 전체(HUD 위)를 덮는 고정 캔버스에 그린다
    if (!resCv) { resCv = document.createElement('canvas'); resCv.id = 'resCv'; resCv.setAttribute('aria-hidden', 'true'); resCv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:60;pointer-events:none'; document.body.appendChild(resCv); }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (resCv.width !== Math.round(W * dpr) || resCv.height !== Math.round(H * dpr)) { resCv.width = Math.round(W * dpr); resCv.height = Math.round(H * dpr); }
    var c = resCv.getContext('2d'), sc = Math.max(0.5, Math.min(W / 1000, H / 690)) * 1.15;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.scale(sc, sc);
    drawResultBanner(f, c, W / sc, H / sc); c.restore(); resCv.style.display = '';
  }
  function hideResultOverlay() { if (resCv) resCv.style.display = 'none'; }

  function finishFight(t0, t1) {
    if (fight.done) return; fight.done = true;
    var winner;
    if (t0.length !== t1.length) winner = t0.length > t1.length ? 0 : 1;
    else { var h0 = 0, h1 = 0; t0.forEach(function (u) { h0 += u.hp; }); t1.forEach(function (u) { h1 += u.hp; }); winner = h0 >= h1 ? 0 : 1; }
    var won = winner === fight.myTeam, surv = (winner === 0 ? t0 : t1).length;
    if (!fight.specNames && !G.spec) G.lastStats = fight.units.map(function (u) { return { name: u.name, star: u.star, mine: !!u.mine, d: u.dmgDone || 0, t: u.dmgTaken || 0, h: u.healDone || 0, alive: !!u.alive }; });
    if (won && !fight.oppN && !fight.specNames && !G.spec) G._deadPos = fight.units.filter(function (u) { return u.team !== fight.myTeam; }).slice(0, 4).map(function (u) { var q = fxy(u.x, u.y); return { gx: Math.max(0.5, Math.min(6.5, q.x)), gy: Math.max(0.6, Math.min(3.4, q.y)) }; });
    fight.banner = won ? 'VICTORY' : 'DEFEAT'; fight.bannerT = RES_T; fight.bannerWon = won; fight.result = { won: won, surv: surv };
    if (won && fight.lowPoint && !fight.specNames) fight.sub = '🔥 역전승! 마지막 1명의 기적!';
    (function () { var sm = G.sem < 2, dmg = (sm ? 4 : 7) + surv * (sm ? 2 : 3), op = G.pvp && fight.oppN && G.rs && G.rs.players ? G.rs.players.filter(function (p) { return p.n === fight.oppN; })[0] : null;
      fight.duel = { dmg: dmg, meHp: Math.max(0, G.hp), meIsLoser: !won, oppName: fight.oppName || '상대', oppHp: op ? op.hp : null, show: !fight.specNames && !G.spec && (!won || !!op) }; })();
    if (fight.specNames) { fight.banner = 'WINNER'; fight.bannerWon = true; fight.sub = '🏆 ' + fight.specNames[winner] + ' 승리 · 생존 ' + surv + '명' + (G.spec ? specResult(winner, surv) : ''); if (window.Fx2D) Fx2D.victoryFx(); fight.shake = 0.3; return; }
    if (window.Sfx26) Sfx26.play(won ? 'win' : 'lose');
    if (window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact(won ? 'win' : 'lose', { dur: 3.6 });
    if (window.Arena3D && window.Arena3D.duelBolts) {
      var survUnits = (winner === 0 ? t0 : t1).slice(0, 9).map(function (u) { var q = fxy(u.x, u.y); return { gx: q.x, gy: q.y }; });
      if (survUnits.length) window.Arena3D.duelBolts(survUnits, won ? 4.9 : -4.8, won ? -4.2 : 4.5, won ? '#38bdf8' : '#f43f5e');
    }
    if (window.Fx2D) { if (won) { Fx2D.victoryFx(); setTimeout(function () { if (Fx2D.victoryFx) Fx2D.victoryFx(); }, 700); setTimeout(function () { Fx2D.victoryFx(); }, 1400); } else Fx2D.defeatFx(); }
    fight.shake = won ? 0.3 : 0.55;
  }

  function tickCombat(dtReal) {
    if (!fight) return;
    if (fight.intro > 0) { fight.intro -= dtReal; return; }
    if (fight.hitStop > 0) { fight.hitStop = Math.max(0, fight.hitStop - dtReal); return; }
    // 효과(파티클) 시간은 화면 시간으로, 전투는 고정 스텝으로
    if (fight.slowT > 0) fight.slowT = Math.max(0, fight.slowT - dtReal);
    var sm = fight.slowT > 0 ? 0.35 : speedMul;
    fight.acc += dtReal * sm;
    var guard = 0;
    while (fight.acc >= STEP && !fight.done && guard++ < 12) { stepCombat(STEP); fight.acc -= STEP; }
    if (fight.shake > 0) fight.shake -= dtReal;
    fight.infoT = (fight.infoT || 0) - dtReal; if (fight.infoT <= 0 && !fight.specNames && !G.spec) { fight.infoT = 0.4; if (fight.sel || !selUnit) renderFightInfo(); }
    for (var i = fight.fx.length - 1; i >= 0; i--) {
      var f = fight.fx[i]; f.l -= dtReal;
      if (f.k === 'sp') { f.x += f.vx * dtReal; f.y += f.vy * dtReal; f.vy += 4 * dtReal; } else if (f.k === 'ring') f.r = f.max * (1 - f.l / f.m);
      if (f.l <= 0) fight.fx.splice(i, 1);
    }
    if (fight.done) { fight.bannerT -= dtReal; if (fight.bannerT <= 0) { if (G.spec || fight.specNames) { specFightEnd(); return; } var r = fight.result; endCombat(r.won, r.surv); } }
  }

  function rollItemKey() {
    var r = rng();
    return r < 0.04 && G.sem >= 2 ? 'watch' : r < 0.1 && G.sem >= 1 ? 'sharpener' : r < 0.13 && G.sem >= 2 ? ARTIFACTS[randInt(ARTIFACTS.length)] : BASE_ITEMS[randInt(BASE_ITEMS.length)];
  }
  function dropItem() {
    var r0 = Math.random();
    if (r0 < 0.16) { G.magnets = (G.magnets || 0) + 1; gToast('<b>🧲 자석 제거기 +1</b>', 'syn', 2200); return; }
    if (r0 < 0.28) { G.reforgers = (G.reforgers || 0) + 1; gToast('<b>🔧 재조합기 +1</b>', 'syn', 2200); return; }
    if (G.items.length >= 10) { G.gold += 2; return; }
    G.items.push(rollItemKey());
  }
  // ---- 몬스터가 떨어뜨리는 구슬: 눌러서 줍는다 (롤체 방식) ----
  function spawnOrbs(pos) {
    var n = Math.max(1, Math.min(4, pos.length)), orbs = [];
    for (var i = 0; i < n; i++) {
      var p = pos[i] || pos[0] || { gx: 3.5, gy: 2 }, r = rng(), o = { gx: p.gx, gy: p.gy };
      if (i === 0) { o.k = 'item'; o.v = rollItemKey(); }
      else if (r < 0.48) { o.k = 'gold'; o.v = 1 + randInt(3); }
      else if (r < 0.7) { o.k = 'item'; o.v = rollItemKey(); }
      else if (r < 0.80) { o.k = 'mag'; o.v = 1; }
      else if (r < 0.89) { o.k = 'reforge'; o.v = 1; }
      else { o.k = 'xp'; o.v = 2; }
      orbs.push(o);
    }
    if (G.sem >= 1 && G.round === 5) { var bp = pos[0] || { gx: 3.5, gy: 2 }; orbs.push({ gx: bp.gx, gy: bp.gy + 0.8, k: 'item', v: ARTIFACTS[randInt(ARTIFACTS.length)], big: true }); orbs.push({ gx: bp.gx + 0.9, gy: bp.gy + 0.6, k: rng() < 0.5 ? 'mag' : 'reforge', v: 1 }); }   // 스테이지 보스: 유물 구슬
    G.orbs = orbs;
    if (window.Sfx26) Sfx26.play('orbDrop');
    gToast('<b>✨ 구슬이 떨어졌어요!</b><br><small>빛나는 구슬을 눌러서 주워요 (전투 시작 전에 자동으로 모여요)</small>', 'ev', 6000);
  }
  function collectOrb(i, silent) {
    var o = (G.orbs || [])[i]; if (!o) return; G.orbs.splice(i, 1);
    (function () { var w = orbWorld(o); pickFx.push({ x: w.x, z: w.z, t: 0, k: o.k }); })();   // 줍는 순간 퍼지는 링 이펙트
    if (!silent && window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact('orb', { gx: o.gx, gy: o.gy });
    var msg;
    if (o.k === 'gold') { G.gold += o.v; msg = '💰 학점 +' + o.v; }
    else if (o.k === 'xp') { addXp(o.v); msg = '📈 경험치 +' + o.v; }
    else if (o.k === 'mag') { G.magnets = (G.magnets || 0) + 1; msg = '🧲 자석 제거기 +1'; }
    else if (o.k === 'reforge') { G.reforgers = (G.reforgers || 0) + 1; msg = '🔧 재조합기 +1'; }
    else if (G.items.length >= 10) { G.gold += 2; msg = '🎒 가방이 가득 차서 💰 +2'; }
    else { G.items.push(o.v); msg = (ITEMS[o.v] ? ITEMS[o.v].ico + ' ' + ITEMS[o.v].name : '아이템') + ' 획득!'; }
    gToast('<b>' + msg + '</b>', 'syn', 2200);
    if (window.Sfx26) Sfx26.play(o.k === 'item' || o.k === 'mag' ? 'equip' : 'buy');
    saveState(); renderAll();
  }
  function collectAllOrbs() { while (G && G.orbs && G.orbs.length) collectOrb(0, true); }
  function drawOrbs() {
    if (fight || !G || !G.orbs || !G.orbs.length) return;
    var t = performance.now() / 1000;
    G.orbs.forEach(function (o, i) {
      var q = proj(o.gx, o.gy), r = Math.max(9, q.w * 0.28) * (o.big ? 1.4 : 1), bob = Math.sin(t * 3 + i * 1.7) * 3, cy = q.y - r * 0.7 - bob;
      var col = o.k === 'gold' ? '#fbbf24' : o.k === 'xp' ? '#34d399' : o.k === 'mag' ? '#f43f5e' : '#60a5fa';
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 2, r * 0.8, r * 0.25, 0, 0, 6.283); ctx.fill();
      ctx.shadowColor = col; ctx.shadowBlur = 16 + Math.sin(t * 5 + i) * 6;
      var g = ctx.createRadialGradient(q.x - r * 0.3, cy - r * 0.3, r * 0.1, q.x, cy, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, col); g.addColorStop(1, 'rgba(0,0,0,.4)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, cy, r, 0, 6.283); ctx.fill(); ctx.restore();
    });
  }

  function endCombat(won, survivors) {
    hideResultOverlay();
    var wasFightRound = G.fightRound;
    if (fight && fight.away) retFx = { t: 0 };
    if (window.Sfx26) { Sfx26.setMode('prep', false); if (retFx) Sfx26.play('portal'); }
    fight = null;
    checkMerges(false);
    document.getElementById('fightOverlay').hidden = true;
    document.getElementById('btnAuto').disabled = false;
    document.getElementById('btnReroll').disabled = false;
    document.getElementById('btnFight').disabled = !!G.pvp;

    // 연필깎이 소모 & 스마트워치 패널티
    var watchCount = 0;
    G.board.forEach(function (u) {
      if (!u.items) return;
      u.items = u.items.filter(function (ik) {
        if (ik === 'watch') watchCount++;
        return ik !== 'sharpener';
      });
    });

    if (won) {
      G.wins++;
      G.streak = G.streak >= 0 ? G.streak + 1 : 1;
      if (G.streak === 3 || G.streak === 5 || G.streak === 7) {
        gToast('<b>🔥 ' + G.streak + '연승 돌파!</b><br><small>연승 보너스 +' + streakGold() + '학점</small>', 'syn', 3200);
        if (window.Sfx26) Sfx26.play(G.streak >= 5 ? 'merge3' : 'merge2');
      }
      if (isPveRd(G.sem, G.round)) { spawnOrbs(G._deadPos || []); } else if (Math.random() < 0.3) dropItem();
      G._deadPos = null;
      if (false) G.items.push(ARTIFACTS[randInt(ARTIFACTS.length)]);   // 스테이지 몬스터(보스) 처치 보상: 유물   // 몬스터 라운드는 확정 드랍, PvP 승리는 30%
    } else {
      G.losses++;
      G.streak = G.streak <= 0 ? G.streak - 1 : -1;
    }
    if (window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact(won ? 'win' : 'lose', { dur: 1.8 });
    G.gold += won ? 1 : 0;

    if (G.pvp) {   // 체력·라운드 진행은 서버가 결정. 결과만 보고하고 다음 라운드를 기다림
      G.fres = { round: wasFightRound, won: won, surv: survivors, pen: watchCount * 12 };
      saveState(); renderAll();
      pvpSendRes();
      return;
    }
    if (watchCount > 0) G.hp = Math.max(0, G.hp - 12 * watchCount);
    if (!won) { G.hp = Math.max(0, G.hp - ((G.sem < 2 ? 4 : 7) + survivors * (G.sem < 2 ? 2 : 3))); }

    if (G.hp <= 0) {
      G.finished = true; saveState(); renderAll();
      showEndModal(false);
      return;
    }

    // 다음 라운드 / 학기 진행
    if (G.round < lastK(G.sem)) {
      G.round++;
    } else if (G.sem < 5) {
      G.sem++; G.round = 0;
    } else {
      G.finished = true; saveState(); renderAll();
      showEndModal(true);
      return;
    }
    startRoundEconomy();
    saveState(); renderAll();
    if (G.sem >= 1 && G.round === 3) { G.carDone = false; G.carRd = gidx(G.sem, G.round); startDepartToCarousel(startCarousel); } else maybeAugment();   // 스테이지 중간 둥글게 둥글게
  }


  // ---- 알림 토스트 (친구 3성 알림 · 이벤트 · 시너지 단계 상승) ----
  function isLandscapePhone() { return !!(window.matchMedia && matchMedia('(orientation:landscape) and (max-height:560px)').matches); }
  function gToast(html, cls, ms) {
    var box = document.getElementById('feedBox');
    if (!box) { box = document.createElement('div'); box.id = 'feedBox'; document.body.appendChild(box); }
    Array.prototype.slice.call(box.children).forEach(function (c) { if (c.innerHTML === html) c.remove(); });   // 같은 알림은 하나만
    var el = document.createElement('div'); el.className = 'os-feed ' + (cls || ''); el.innerHTML = html; box.appendChild(el);
    while (box.children.length > 5) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 500); }, ms || 5000);
  }
  // ---- 이벤트 라운드: 스테이지의 2·5번째 판에 시드로 정해져서 모두 똑같이 적용 ----
  var EVENTS = [
    { k: 'quiz', ico: '📝', name: '쪽지시험', desc: '정답을 맞혔다! 골드 +4' },
    { k: 'lunch', ico: '🍱', name: '급식 맛있는 날', desc: '이번 전투 모두 체력 +25%' },
    { k: 'drink', ico: '⚡', name: '에너지 드링크', desc: '이번 전투 모두 공속 +25%' },
    { k: 'sports', ico: '🥊', name: '체육대회', desc: '이번 전투 모두 공격 +25%' },
    { k: 'night', ico: '📖', name: '야간자율학습', desc: '경험치 +6' },
    { k: 'visit', ico: '🎁', name: '선생님 순시', desc: '아이템 1개 지급' }
  ];
  function eventFor(sem, k) {
    if (!G || sem < 1 || (k !== 1 && k !== 4)) return null;
    return EVENTS[hashSeed(G.seed || 1, gidx(sem, k), 77, 5) % EVENTS.length];
  }

  function startRoundEconomy() {
    G.soloLeft = null; G.soloTotal = 0; G.prepTotal = 0;
    var streakBonus = streakGold(), intr = interestOf();
    G.gold += 5 + intr + streakBonus; addXp(3);
    showIncome(5, intr, streakBonus, G.streak || 0);
    var comN = (calcSynergies(G.board).grpCounts['공통'] || 0);
    var comGold = comN >= 6 ? 4 : comN >= 4 ? 2 : comN >= 2 ? 1 : 0;
    if (comGold > 0) { G.gold += comGold; gToast('<b>📘 공통과목 보너스 +' + comGold + '학점!</b><br><small>공통 ' + comN + '명 배치 보상</small>', 'syn', 3500); }
    G.event = eventFor(G.sem, G.round);
    if (G.event) {
      if (G.event.k === 'quiz') G.gold += 4; else if (G.event.k === 'night') addXp(6); else if (G.event.k === 'visit') dropItem();
      gToast('<b>' + G.event.ico + ' 이벤트 · ' + G.event.name + '</b><br><small>' + G.event.desc + '</small>', 'ev', 6500);
    }
    if (!G.locked) rollShopSlots(); else G.locked = false;
  }

  // ---- 증강 (학기 첫 라운드마다 3택1 · 포기 시 +6학점) ----
  function maybeAugment() {
    var idx = gidx(G.sem, G.round);
    if (AUG_ROUNDS.indexOf(idx) < 0 || (G.augDone || []).indexOf(idx) >= 0 || fight) return;
    G.augDone.push(idx);
    saveState();
    openAugModal(AUG_ROUNDS.indexOf(idx), true);
  }
  function openAugModal(n, real) {
    var m = document.getElementById('modal'), rerolled = false;
    function build(pick) {
      var btns = [];
      if (!rerolled) {
        btns.push({ label: '🎲 다시 뽑기 (1회)', fn: function () {
          rerolled = true;
          var seen = (G.augList || []).concat(pick.map(function (a) { return a.k; }));
          var np = augPick(n, seen);
          if (!np || !np.length) np = augPick(n, G.augList || []);
          if (window.Sfx26) Sfx26.play('reroll');
          build(np);
        } });
      }
      btns.push({ label: '🚪 포기하고 💰+6', fn: function () { G.gold += 6; m.dataset.aug = ''; saveState(); renderAll(); } });
      showModal('✨ 증강 선택 (' + (n + 1) + '/' + AUG_ROUNDS.length + ')', real ? '이번 학기 한 번만! 하나를 골라 영구 강화해요' : '테스트: 원하는 증강을 골라 바로 적용해 보세요', '<div class="os-aug" id="augBox"></div>', btns);
      var box = document.getElementById('augBox');
      pick.forEach(function (ag) {
        var tr = AUG_TIER[ag.t];
        var b = document.createElement('button'); b.type = 'button'; b.className = 'os-augc ' + tr.c;
        b.innerHTML = '<em>' + tr.n + '</em><i class="aug-orb"><big>' + ag.ico + '</big></i><b>' + ag.name + '</b><small>' + ag.desc + '</small>';
        b.addEventListener('click', function () { ag.fn(); augChosen(ag); if (window.Sfx26) Sfx26.play('augPick'); m.hidden = true; m.dataset.aug = ''; m.classList.remove('aug-open'); if (real) saveState(); renderAll(); gToast('<b>' + ag.ico + ' ' + ag.name + '</b> 획득!', 'syn', 2200); });
        box.appendChild(b);
      });
      m.dataset.aug = pick[0].k;
      // 등장 연출: 모달이 튀어나오고, 카드가 하나씩 뒤집히며 공개 (희귀할수록 늦게 · 크게)
      m.classList.add('aug-modal'); m.classList.remove('aug-open'); void m.offsetWidth; m.classList.add('aug-open');
      var cards = box.children, top = 1, wait = 0.45;
      for (var ci = 0; ci < cards.length; ci++) { top = Math.max(top, pick[ci].t); }
      pick.forEach(function (ag, ci) {
        var d = wait + ci * 0.28 + (ag.t - 1) * 0.12; cards[ci].style.animationDelay = d + 's';
        cards[ci].style.pointerEvents = 'none'; setTimeout(function () { cards[ci].style.pointerEvents = ''; }, (d + 0.6) * 1000);
        setTimeout(function () { cards[ci].classList.add('aug-shown'); }, (d + 0.8) * 1000);   // 등장 연출이 끝나면 카드를 '표시 고정' (fill-mode: backwards 라 끝난 뒤 opacity:0 으로 돌아가 사라지던 문제 방지)
        if (window.Sfx26) setTimeout(function () { try { Sfx26.play(ag.t === 3 ? 'merge3' : ag.t === 2 ? 'merge2' : 'buy'); } catch (e) {} }, (d + 0.25) * 1000);
      });
      // 골드·프리즘은 공개되는 순간 '그 카드'에서 빛이 터짐 (링·불꽃·빛기둥 + 카드 펄스)
      pick.forEach(function (ag, ci) {
        if (ag.t < 2) return;
        var d = wait + ci * 0.28 + (ag.t - 1) * 0.12 + 0.42, card = cards[ci], big = ag.t === 3;
        var fx = document.createElement('div'); fx.className = 'aug-fx'; fx.style.left = (card.offsetLeft + card.offsetWidth / 2) + 'px'; fx.style.top = (card.offsetTop + card.offsetHeight / 2 - 20) + 'px';
        fx.style.setProperty('--d', d + 's'); fx.style.setProperty('--c', big ? '#d9a8ff' : '#ffd23f');
        var h = '<i class="aug-ring"></i>' + (big ? '<i class="aug-ring r2"></i><i class="aug-beam"></i>' : '');
        var n = big ? 26 : 12, cols = ['#ff7ad9', '#7ad7ff', '#ffe27a', '#a6ff9e', '#fff'];
        for (var q = 0; q < n; q++) { var ang = Math.random() * 6.283, dist = (big ? 110 : 80) + Math.random() * (big ? 120 : 60); h += '<i class="aug-spark" style="--x:' + Math.round(Math.cos(ang) * dist) + 'px;--y:' + Math.round(Math.sin(ang) * dist) + 'px;' + (big ? '--c:' + cols[q % cols.length] + ';' : '') + 'animation-delay:calc(var(--d) + ' + (Math.random() * 0.12).toFixed(2) + 's)"></i>'; }
        fx.innerHTML = h; box.appendChild(fx);
        setTimeout(function () { card.classList.add('aug-hit'); }, d * 1000);
        setTimeout(function () { fx.remove(); card.classList.remove('aug-hit'); }, (d + 1.6) * 1000);
      });
    }
    build(augPick(n, G.augList || []));
  }
  function closeAugForced() {
    var m = document.getElementById('modal');
    if (m && m.dataset.aug && !m.hidden) { var first = m.querySelector('.os-augc'); if (first) first.click(); }
  }

  // ---- 캔버스 그리기 & 포인터 입력 ----
  // 원근감 있는 3D 느낌 판: 위쪽(상대)은 좁고 아래쪽(내 쪽)은 넓다
  var GEO = (function () {
    var cx = 500, y0 = 84, H = 436, topW = 520, botW = 840, B = [y0], wsum = 0, ws = [];
    for (var i = 0; i < 8; i++) { var w = 0.6 + 0.4 * (i + 0.5) / 8; ws.push(w); wsum += w; }
    for (var j = 0; j < 8; j++) B.push(B[j] + H * ws[j] / wsum);
    return { cx: cx, y0: y0, H: H, topW: topW, botW: botW, B: B, T: 30 };
  })();
  function proj(gx, gy) {   // 격자좌표(0~6) → 화면
    var B = GEO.B, i = Math.max(0, Math.min(7, Math.floor(gy))), fr = gy - i;
    var y = B[i] + (B[i + 1] - B[i]) * fr, Wy = GEO.topW + (GEO.botW - GEO.topW) * ((y - GEO.y0) / GEO.H);
    return { x: GEO.cx - Wy / 2 + gx / 7.5 * Wy, y: y, s: Wy / GEO.botW, w: Wy / 7.5, h: B[i + 1] - B[i] };
  }
  var HEXV = [[0, -0.667], [0.5, -0.333], [0.5, 0.333], [0, 0.667], [-0.5, 0.333], [-0.5, -0.333]];
  function cellGeo(r, c) {   // 육각 칸 (r: 전체 행 0~5)
    var gx = c + 0.5 + hexOff(r), gy = r + 0.5, m = proj(gx, gy);
    return { p: HEXV.map(function (v) { return proj(gx + v[0] * 0.94, gy + v[1] * 0.94); }), cx: m.x, cy: m.y, w: m.w, h: m.h, s: m.s };
  }
  var BENCH_Y = 590, BENCH_DX = 90;
  function benchPos(i) { return { x: 500 + (i - 4) * BENCH_DX, y: BENCH_Y }; }

  // 학기마다 맵이 바뀜 (포트리스처럼 스테이지 느낌)
  var MAPS = [
    { name: '🌵 사막', mat: { a: '#f2d596', b: '#e8c47e', side: '#c08a45', side2: '#a8733a', edge: '#fbe9b8' } },
    { name: '🌳 초원', mat: { a: '#86e05f', b: '#72d150', side: '#9a6a36', side2: '#7f5328', edge: '#c0f595' } },
    { name: '❄ 설원', mat: { a: '#f4fcff', b: '#dcedf9', side: '#8db6dc', side2: '#7aa3cc', edge: '#ffffff' } },
    { name: '🌴 해변', mat: { a: '#dca861', b: '#cb9350', side: '#8f5d2d', side2: '#774a22', edge: '#f4cd90' } },
    { name: '🌋 화산', mat: { a: '#6a4c5a', b: '#563b48', side: '#2e1c26', side2: '#241620', edge: '#ff7a1a' } },
    { name: '🌙 우주 (졸업 앞!)', mat: { a: '#8590d8', b: '#707cc6', side: '#363d86', side2: '#2c3272', edge: '#8ff0ff' } }
  ];
  // 맵: 판(시드)마다 랜덤 1개 (같은 방은 전원 동일)
  function mapOfN(n) { return Math.abs(n | 0) % 6; }
  function currentMapIdx() {
    var dbg = /[?&]map=(\d)/.exec(location.search); if (dbg) return +dbg[1] % 6;
    return hashSeed(G.seed || 1, 4242, 17, 3) % 6;   // 판(시드)마다 랜덤으로 하나 — 같은 방 사람들은 모두 같은 맵
  }
  function curMap() { return MAPS[Math.min(5, G ? G.sem : 0)]; }
  var lastMapBg = '';
  function applyMapBg() {
    if (window.Arena3D) return;
    var si = Math.min(5, G ? G.sem : 0), r = cv.getBoundingClientRect(), hz = r.top + Scenes.HZ * 3 * (r.height / LH) + 4, key = si + ':' + Math.round(hz);
    key += ':' + innerWidth + 'x' + innerHeight + ':' + Math.round(r.left) + ':' + Math.round(r.height);
    if (key === lastMapBg) return; lastMapBg = key;
    document.documentElement.style.background = Scenes.css(si, hz);
    // 화면 전체를 덮는 배경: 하늘 + 바다 + 먼 섬
    var bgc = document.getElementById('bgScene'); if (bgc) drawSeaBg(bgc, si, r, r.height / LH);
  }


  // ---- 섬 바깥 풍경: 깊은 바다 + 층층 절벽 + 숲 (롤체식 짙은 색감) ----
  var SEAS = [
    { sky: ['#f4a259', '#ffd9a0'], sea: ['#0f6b7c', '#0a5568', '#4fc0c4'], land: ['#d4ac5f', '#b08040', '#6e4a24'], can: ['#3e8f3a', '#1f5f2a', '#8be06a'], kind: 'desert' },
    { sky: ['#5db0f0', '#c8ecff'], sea: ['#15568f', '#0f4278', '#5aa8e0'], land: ['#5aa646', '#3b7f33', '#244f25'], can: ['#2b8a3b', '#195a2a', '#79d65e'], kind: 'forest' },
    { sky: ['#9ccdf0', '#eaf7ff'], sea: ['#2f77a3', '#235f8a', '#c4ecff'], land: ['#e6f4ff', '#bcd8ec', '#7ea3c2'], can: ['#2c7457', '#1a5240', '#e6fbff'], kind: 'forest' },
    { sky: ['#4cc2f5', '#bdeeff'], sea: ['#0c8fb4', '#087299', '#7ff0f0'], land: ['#ecce86', '#cf9f5c', '#8d6034'], can: ['#2f9a44', '#1b6a2e', '#86e070'], kind: 'palm' },
    { sky: ['#1c0c16', '#8a2f1c'], sea: ['#b3330a', '#8a2205', '#ffb23a'], land: ['#5d4254', '#3d2a38', '#22141e'], can: ['#5a2a2a', '#3a1818', '#ff7a1a'], kind: 'dead' },
    { sky: ['#05071f', '#1c2268'], sea: ['#090c3c', '#05072a', '#8ff0ff'], land: ['#8792de', '#5a63b6', '#333a82'], can: ['#9b6bff', '#6a3fd0', '#8ff0ff'], kind: 'crystal' }
  ];
  function drawSeaBg(bgEl, si, r, sc) {
    var dpr = window.devicePixelRatio || 1;
    r = { left: r.left * dpr, top: r.top * dpr, width: r.width * dpr, height: r.height * dpr }; sc = sc * dpr;
    var W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), S = SEAS[si], P = PD;
    bgEl.width = W; bgEl.height = H; var x = bgEl.getContext('2d'); x.imageSmoothingEnabled = false;
    var hz = Math.round((r.top + 40 * sc) / P) * P;
    function R(px, py, pw, ph, col) { x.fillStyle = col; x.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, Math.max(P, Math.round(pw / P) * P), Math.max(P, Math.round(ph / P) * P)); }
    function hwAt(y) { var cy = (y - r.top) / sc; return (ISL.hwT + (ISL.hwB - ISL.hwT) * Math.max(0, Math.min(1, (cy - ISL.yT) / (ISL.yB - ISL.yT)))) * sc; }
    var cxs = r.left + r.width / 2;
    // 하늘
    for (var i = 0; i < 8; i++) { x.fillStyle = mix(S.sky[0], S.sky[1], i / 7); x.fillRect(0, Math.round(hz * i / 8), W, Math.ceil(hz / 8) + 1); }
    if (si === 5) for (var st = 0; st < 120; st++) R(hsh(st) * W, hsh(st + 99) * hz, P, P, st % 5 ? '#ffffff' : '#8ff0ff');
    // 깊은 바다 (아래로 갈수록 어둡게)
    var sh = H - hz, rows = 14;
    for (var j = 0; j < rows; j++) { x.fillStyle = mix(S.sea[0], S.sea[1], j / (rows - 1)); x.fillRect(0, hz + Math.round(sh * j / rows), W, Math.ceil(sh / rows) + 1); }
    for (var w2 = 0; w2 < Math.ceil(W * H / (P * P * 55)); w2++) { var wx = hsh(w2 * 3) * W, wy = hz + hsh(w2 * 3 + 1) * sh, ww = P * (2 + Math.floor(hsh(w2) * 4)); R(wx, wy, ww, P, S.sea[2]); if (w2 % 4 === 0) R(wx + P, wy - P, ww - P, P, 'rgba(255,255,255,.35)'); }
    // 판 둘레 물거품 / 그림자
    // 바다에 떠 있는 섬들 (양옆)
    function islet(ix, iy, w, k) {
      var rx = w / 2, ry = Math.max(P * 4, w * 0.2), ch = Math.max(P * 6, w * 0.22), y, hwv;
      for (y = -ry - P; y <= ry + ch + P * 2; y += P) { var f = Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(Math.abs(y) / (ry + P), 1), 2))); hwv = (rx + P * 2) * (y > ry ? Math.max(0.55, 1 - (y - ry) / (ch * 2.2)) : f); if (hwv > 0) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(Math.round((ix - hwv) / P) * P, Math.round((iy + y) / P) * P, Math.round(hwv * 2 / P) * P, P); } }
      x.fillStyle = 'rgba(0,10,30,.28)'; x.fillRect(Math.round((ix - rx * 0.7) / P) * P, Math.round((iy + ry + ch + P * 2) / P) * P, Math.round(rx * 1.4 / P) * P, P * 2);
      for (y = 0; y <= ch; y += P) { hwv = rx * (1 - 0.35 * (y / ch)); x.fillStyle = (Math.floor(y / P) % 3 === 2) ? S.land[1] : S.land[2]; x.fillRect(Math.round((ix - hwv) / P) * P, Math.round((iy + ry + y) / P) * P, Math.round(hwv * 2 / P) * P, P); }
      for (y = -ry; y <= ry; y += P) { hwv = rx * Math.sqrt(Math.max(0, 1 - Math.pow(y / ry, 2))); x.fillStyle = y < -ry * 0.5 ? S.land[0] : S.land[1]; x.fillRect(Math.round((ix - hwv) / P) * P, Math.round((iy + y) / P) * P, Math.max(P, Math.round(hwv * 2 / P) * P), P); }
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(Math.round((ix - rx * 0.6) / P) * P, Math.round((iy - ry + P) / P) * P, Math.round(rx * 0.8 / P) * P, P);
      var nt = Math.max(1, Math.round(w / (P * 20))), U = P * 1.5 * Math.min(1.8, 0.9 + w / (P * 90));
      for (var t = 0; t < nt; t++) tree(ix + (hsh(ix + t * 3) - 0.5) * rx * 1.1, iy + (hsh(iy + t * 5) - 0.3) * ry * 0.7, U, t + Math.floor(ix));
      if (w > P * 26) landmark(ix + (k % 2 ? -1 : 1) * rx * 0.28, iy - ry * 0.05, P * 1.5 * Math.min(1.7, 0.9 + w / (P * 80)), k);
    }
    var placed = [], tries = 0;
    while (placed.length < 8 && tries++ < 140) {
      var qy = hz + P * 8 + hsh(tries * 3 + 1) * (H - hz - P * 30), sdq = hsh(tries * 3 + 2) < 0.5 ? -1 : 1, wq = P * 1.5 * (22 + hsh(tries * 3 + 3) * 40), room = Math.max(0, (sdq < 0 ? cxs - hwAt(qy) : W - cxs - hwAt(qy)) - P * 8);
      if (room < wq / 2 + P * 4) continue;
      var qx = sdq < 0 ? wq / 2 + hsh(tries) * Math.max(0, room - wq) : W - wq / 2 - hsh(tries) * Math.max(0, room - wq);
      if (placed.some(function (o) { return Math.hypot(o[0] - qx, (o[1] - qy) * 2) < (o[2] + wq) * 0.55; })) continue;
      placed.push([qx, qy, wq]);
    }
    placed.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (o, k) { islet(o[0], o[1], o[2], k); });
    var lanes = [];   // 섬과 겹치지 않는 가로 항로만 사용
    for (var ly = hz + P * 12; ly < H - P * 30; ly += P * 3) {
      var clear = true; placed.forEach(function (o) { var ry2 = Math.max(P * 3, o[2] * 0.2), ch2 = Math.max(P * 4, o[2] * 0.22); if (ly > o[1] - ry2 - P * 8 && ly < o[1] + ry2 + ch2 + P * 5) clear = false; });
      if (clear) lanes.push(ly);
    }
    seaBoats = []; for (var bi = 0; bi < 6 && lanes.length; bi++) { var ln = lanes.splice(Math.floor(hsh(bi + 210) * lanes.length), 1)[0]; lanes = lanes.filter(function (v) { return Math.abs(v - ln) > P * 12; }); seaBoats.push({ x: hsh(bi + 200) * W, y: ln, v: (bi % 2 ? -1 : 1) * (8 + hsh(bi + 220) * 12), big: bi % 3 === 0, ph: hsh(bi) * 6 }); }
    seaFxMeta = { P: P, S: S, W: W, H: H, si: si, hz: hz, cx: cxs, hw: hwAt((r.top + 100 * sc)) }; seaFxSt = null;
    // 섬 아래 물 그림자
    x.fillStyle = 'rgba(0,10,30,.3)'; x.fillRect(Math.round((r.left + 10 * sc) / P) * P, Math.round((r.top + (ISL.yB + ISL.front + 4) * sc) / P) * P, Math.round((r.width - 20 * sc) / P) * P, P * 3);
    // 비네트(가장자리를 어둡게 → 분위기)
    var vg = x.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,30,.55)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    function landmark(tx, ty, U, k) {
      function Q(px, py, pw, ph, col) { x.fillStyle = col; x.fillRect(Math.round((tx + px * U) / P) * P, Math.round((ty + py * U) / P) * P, Math.max(P, Math.round(pw * U / P) * P), Math.max(P, Math.round(ph * U / P) * P)); }
      var kind = k % 3, dark = si >= 4;
      Q(-5, 0, 10, 1, 'rgba(0,0,0,.28)');
      if (kind === 0) {   // 등대
        Q(-2, -16, 5, 16, '#f4f1ea'); Q(-2, -13, 5, 2, '#d9453d'); Q(-2, -8, 5, 2, '#d9453d'); Q(-2, -3, 5, 2, '#d9453d'); Q(1, -16, 2, 16, '#cfc9bc');
        Q(-3, -17, 7, 1, '#4a4f63'); Q(-2, -20, 5, 3, '#ffe27a'); Q(-2, -20, 2, 3, '#fff6c4'); Q(-3, -21, 7, 1, '#4a4f63'); Q(-1, -23, 3, 2, '#d9453d'); Q(0, -25, 1, 2, '#4a4f63');
        if (dark) { x.fillStyle = 'rgba(255,230,120,.18)'; x.fillRect(Math.round((tx - 14 * U) / P) * P, Math.round((ty - 20 * U) / P) * P, Math.round(10 * U / P) * P, Math.round(3 * U / P) * P); }
      } else if (kind === 1) {   // 오두막
        Q(-5, -6, 10, 6, '#e8c48a'); Q(-5, -6, 10, 1, '#f6dca8'); Q(-6, -9, 12, 3, '#c0473b'); Q(-4, -11, 8, 2, '#c0473b'); Q(-3, -12, 6, 1, '#a63a30');
        Q(-1, -4, 2, 4, '#6b3f12'); Q(-4, -5, 2, 2, '#9ad8ff'); Q(2, -5, 2, 2, '#9ad8ff'); Q(3, -13, 2, 3, '#6b6f80');
      } else {   // 돌탑 + 깃발
        Q(-4, -12, 8, 12, '#aab1c2'); Q(-4, -12, 3, 12, '#c8cedc'); Q(2, -12, 2, 12, '#8890a6'); Q(-5, -14, 2, 2, '#aab1c2'); Q(-1, -14, 2, 2, '#aab1c2'); Q(3, -14, 2, 2, '#aab1c2');
        Q(-1, -4, 2, 4, '#3b2a1a'); Q(-2, -9, 1, 2, '#3b2a1a'); Q(1, -9, 1, 2, '#3b2a1a'); Q(0, -20, 1, 6, '#6b3f12'); Q(1, -20, 4, 2, '#4a8cff'); Q(1, -18, 3, 1, '#4a8cff');
      }
    }
    function tree(tx, ty, U, n) {
      function Q(px, py, pw, ph, col) { x.fillStyle = col; x.fillRect(Math.round((tx + px * U) / P) * P, Math.round((ty + py * U) / P) * P, Math.max(P, Math.round(pw * U / P) * P), Math.max(P, Math.round(ph * U / P) * P)); }
      var kind = S.kind; if (kind === 'desert') kind = n % 3 === 0 ? 'cactus' : n % 3 === 1 ? 'palm' : 'rock';
      Q(-3, 0, 6, 1, 'rgba(0,0,0,.25)');
      switch (kind) {
        case 'cactus': Q(0, -7, 2, 7, '#3f9d4e'); Q(-3, -5, 3, 1, '#3f9d4e'); Q(-3, -6, 1, 2, '#3f9d4e'); Q(2, -4, 2, 1, '#3f9d4e'); Q(3, -5, 1, 2, '#3f9d4e'); Q(0, -7, 1, 7, '#74d68a'); break;
        case 'rock': Q(-3, -4, 6, 4, '#8a7a62'); Q(-2, -6, 4, 2, '#a89878'); Q(-2, -6, 2, 1, '#d6c8a4'); Q(1, -3, 2, 3, '#6b5c48'); break;
        case 'palm': Q(0, -8, 1, 8, '#8a5d30'); Q(-4, -9, 9, 1, S.can[1]); Q(-3, -10, 7, 1, S.can[0]); Q(-5, -8, 2, 1, S.can[1]); Q(4, -8, 2, 1, S.can[1]); Q(-2, -9, 2, 1, S.can[2]); break;
        case 'dead': Q(0, -7, 1, 7, '#2a1a1a'); Q(-3, -6, 3, 1, '#2a1a1a'); Q(1, -4, 3, 1, '#2a1a1a'); Q(-3, -7, 1, 1, '#ff7a1a'); Q(3, -5, 1, 1, '#ff7a1a'); break;
        case 'crystal': Q(0, -8, 2, 8, S.can[2]); Q(-3, -4, 2, 4, S.can[0]); Q(3, -5, 2, 5, S.can[0]); Q(0, -8, 1, 8, '#ffffff'); break;
        default:   // 둥근 나무 (짙은 잎 덩어리 + 하이라이트)
          Q(-1, -4, 2, 4, '#5a3a1e'); Q(-4, -9, 9, 6, S.can[1]); Q(-3, -11, 7, 3, S.can[1]); Q(-4, -8, 6, 4, S.can[0]); Q(-3, -10, 4, 2, S.can[0]); Q(-3, -10, 2, 1, S.can[2]); Q(-2, -8, 1, 1, S.can[2]);
          if (si === 2) { Q(-3, -10, 7, 1, '#ffffff'); Q(-4, -8, 2, 1, '#ffffff'); }
      }
    }
  }

  // ---- 바다 위를 지나다니는 배 (움직이는 레이어) ----
  var seaBoats = [], seaFxMeta = null, seaFxSt = null;

  // ---- 배경 생기: 흘러가는 구름 · 갈매기 · 반짝이는 물결 · 학기별 날씨 입자 (보드 뒤에서 계속 움직임) ----
  function drawSeaAmbient(c, M, t, R) {
    var P = M.P, W = M.W, H = M.H, hz = M.hz, si = M.si, S = M.S;
    if (!seaFxSt) {
      var o = { clouds: [], gulls: [], parts: [], twinkle: [] }, i;
      for (i = 0; i < 5; i++) o.clouds.push({ x: hsh(i * 7 + 1) * W, y: hz * (0.12 + hsh(i * 7 + 2) * 0.55), s: 0.8 + hsh(i * 7 + 3) * 1.2, v: 3 + hsh(i * 7 + 4) * 6 });
      for (i = 0; i < 3; i++) o.gulls.push({ x: hsh(i * 11 + 5) * W, y: hz * (0.2 + hsh(i * 11 + 6) * 0.5), v: 14 + hsh(i * 11 + 7) * 12, ph: hsh(i) * 6 });
      var n = Math.round(W * H / (P * P * 1300)); for (i = 0; i < n; i++) o.parts.push({ x: hsh(i * 5 + 31) * W, y: hsh(i * 5 + 32) * H, v: 0.5 + hsh(i * 5 + 33), ph: hsh(i * 5 + 34) * 6.28 });
      for (i = 0; i < 40; i++) o.twinkle.push({ x: hsh(i * 3 + 51) * W, y: hz + P * 4 + hsh(i * 3 + 52) * (H - hz - P * 6), ph: hsh(i * 3 + 53) * 6.28, f: 0.6 + hsh(i * 3 + 54) * 1.2 });
      seaFxSt = o;
    }
    var st = seaFxSt, cloudC = si === 4 ? 'rgba(90,40,40,.55)' : si === 5 ? 'rgba(120,130,230,.28)' : si === 0 ? 'rgba(255,245,215,.8)' : 'rgba(255,255,255,.78)', cloudD = si === 4 ? 'rgba(60,25,30,.5)' : si === 5 ? 'rgba(80,90,190,.25)' : 'rgba(205,225,245,.6)';
    // 구름 (하늘 영역)
    st.clouds.forEach(function (cl) {
      cl.x += cl.v * 0.016 * (P / 3); if (cl.x > W + P * 40) cl.x = -P * 40; var u = P * 2 * cl.s;
      R(cl.x - u * 3, cl.y + u, u * 9, u, cloudC); R(cl.x - u * 4, cl.y + u * 2, u * 11, u, cloudC); R(cl.x - u * 1, cl.y, u * 5, u, cloudC); R(cl.x - u * 4, cl.y + u * 3, u * 11, u * 0.8, cloudD);
    });
    // 갈매기 (낮 학기만)
    if (si !== 4 && si !== 5) st.gulls.forEach(function (g) {
      g.x += g.v * 0.016 * (P / 3); if (g.x > W + P * 20) { g.x = -P * 20; g.y = hz * (0.15 + hsh(Math.floor(t) + g.ph) * 0.55); }
      var fl = Math.sin(t * 6 + g.ph) > 0 ? -1 : 1, u = P; R(g.x - u * 2, g.y + fl * u, u * 2, u, '#ffffff'); R(g.x, g.y, u * 2, u, '#ffffff'); R(g.x + u * 2, g.y + fl * u, u * 2, u, '#ffffff');
    });
    // 반짝이는 물결
    var sp = si === 4 ? '#ffd27a' : si === 5 ? '#d8ffff' : '#ffffff';
    st.twinkle.forEach(function (w) { var a = Math.sin(t * w.f * 2 + w.ph); if (a > 0.82) R(w.x, w.y, P * 2, P, sp); else if (a > 0.7) R(w.x, w.y, P, P, 'rgba(255,255,255,.55)'); });
    // 흐르는 물결 줄무늬
    for (var k = 0; k < 14; k++) { var wy = hz + P * 6 + hsh(k * 17 + 3) * (H - hz - P * 12), wx = ((hsh(k * 17 + 4) * W) + t * (6 + (k % 4) * 3) * (P / 3)) % (W + P * 16) - P * 8, ww = P * (3 + (k % 4)); R(wx, wy, ww, P, 'rgba(255,255,255,.16)'); }
    // 학기별 날씨/분위기 입자
    st.parts.forEach(function (p) {
      var x, y;
      if (si === 0) { x = (p.x + t * 40 * p.v * (P / 3)) % W; y = p.y + Math.sin(t + p.ph) * P * 2; R(x, y, P * 3, P, 'rgba(255,225,160,.3)'); }   // 모래바람
      else if (si === 1) { x = (p.x + t * 8 * p.v + Math.sin(t * 1.2 + p.ph) * P * 4 + W) % W; y = (p.y + t * 14 * p.v * (P / 3)) % H; R(x, y, P, P, p.ph > 3 ? '#9be37a' : '#ffd0e0'); }   // 나뭇잎·꽃잎
      else if (si === 2) { x = (p.x + Math.sin(t * 0.8 + p.ph) * P * 5 + W) % W; y = (p.y + t * 20 * p.v * (P / 3)) % H; R(x, y, P, P, '#ffffff'); }   // 눈
      else if (si === 3) { x = (p.x + t * 12 * p.v) % W; y = hz + P * 8 + ((p.y * 0.4 + Math.sin(t * 0.9 + p.ph) * P * 2) % (H - hz - P * 10)); R(x, y, P, P, 'rgba(255,255,255,.35)'); }   // 물보라
      else if (si === 4) { x = (p.x + Math.sin(t + p.ph) * P * 3 + W) % W; y = H - ((H - p.y + t * 24 * p.v * (P / 3)) % H); R(x, y, P, P, p.ph > 3 ? '#ffb23a' : '#ff5a1a'); }   // 불씨
      else { x = p.x; y = p.y * 0.8; var a2 = Math.sin(t * 1.5 + p.ph); if (a2 > 0.2) R(x, y, P, P, a2 > 0.8 ? '#ffffff' : '#8ff0ff'); }   // 반짝이는 별가루
    });
    if (si === 5) { var ph2 = (t % 9) / 9; if (ph2 < 0.12) { var sx = W * 0.2 + W * 0.6 * hsh(Math.floor(t / 9)), q = ph2 / 0.12; for (var m = 0; m < 6; m++) R(sx + q * W * 0.2 - m * P * 2, hz * 0.2 + q * hz * 0.3 - m * P, P * 2, P, 'rgba(200,255,255,' + (0.9 - m * 0.15) + ')'); } }   // 유성
    if (si === 4) { var gl = c.createLinearGradient(0, H * 0.7, 0, H); gl.addColorStop(0, 'rgba(255,90,20,0)'); gl.addColorStop(1, 'rgba(255,90,20,' + (0.18 + Math.sin(t * 2) * 0.05) + ')'); c.fillStyle = gl; c.fillRect(0, H * 0.7, W, H * 0.3); }
  }
  function drawSeaFx(now) {
    if (window.Arena3D) return;
    var fc = document.getElementById('seaFx'); if (!fc || !seaFxMeta) return;
    var M = seaFxMeta, P = M.P;
    if (fc.width !== M.W || fc.height !== M.H) { fc.width = M.W; fc.height = M.H; }
    var c = fc.getContext('2d'); c.clearRect(0, 0, M.W, M.H); c.imageSmoothingEnabled = false;
    function R(px, py, pw, ph, col) { c.fillStyle = col; c.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, Math.max(P, Math.round(pw / P) * P), Math.max(P, Math.round(ph / P) * P)); }
    var t = now / 1000, sailC = M.si === 4 ? '#ff7a1a' : M.si === 5 ? '#8ff0ff' : '#ffffff';
    drawSeaAmbient(c, M, t, R);
    seaBoats.forEach(function (b) {
      b.x += b.v * 0.016 * (P / 3); if (b.x > M.W + P * 30) b.x = -P * 30; if (b.x < -P * 30) b.x = M.W + P * 30;
      var bob = Math.round(Math.sin(t * 1.6 + b.ph)) * P, u = P * 1.5 * (b.big ? 1.5 : 1), x0 = b.x, y0 = b.y + bob, d = b.v < 0 ? -1 : 1;
      for (var k = 1; k < 7; k++) R(x0 - d * (u * 4 + k * u * 1.6), b.y + u * 1.3 + (k % 2) * u * 0.4, u * (2 - k * 0.2), u * 0.6, 'rgba(255,255,255,' + (0.6 - k * 0.08) + ')');
      R(x0 - u * 4, y0 + u * 2, u * 9, u, 'rgba(0,10,30,.25)');
      R(x0 - u * 4, y0, u * 9, u, '#7a4a22'); R(x0 - u * 3, y0 + u, u * 7, u, '#5a3418');
      R(x0, y0 - u * 7, u * 0.8, u * 7, '#3b2410');
      R(d > 0 ? x0 + u : x0 - u * 4, y0 - u * 6, u * 3.4, u * 5, sailC); R(d > 0 ? x0 - u * 3 : x0 + u, y0 - u * 4, u * 2.2, u * 3, sailC);
    });
  }

  function mix(a, b, t) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    function ch(sft) { return Math.round(((A >> sft) & 255) * (1 - t) + ((B >> sft) & 255) * t); }
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }

  // 이모지 대신 도트 아이콘을 섞어 쓰는 캔버스 텍스트
  function rich(str, x, y, size, fill, stroke, lw, align) {
    var re = new RegExp(Icons.src, 'gu'), parts = [], last = 0, m, w = 0;
    while ((m = re.exec(str))) {
      if (m.index > last) { var t = str.slice(last, m.index); parts.push({ t: t, w: ctx.measureText(t).width }); w += parts[parts.length - 1].w; }
      var nm = Icons.nameOf(m[0]); if (nm) { parts.push({ i: nm, w: size * 1.05 }); w += size * 1.05; }
      last = m.index + m[0].length;
    }
    if (last < str.length) { var t2 = str.slice(last); parts.push({ t: t2, w: ctx.measureText(t2).width }); w += parts[parts.length - 1].w; }
    var cx = align === 'left' ? x : x - w / 2, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    var ta = ctx.textAlign, tb = ctx.textBaseline; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    parts.forEach(function (p) {
      if (p.i) { ctx.drawImage(Icons.canvas(p.i), Math.round(cx), Math.round(y - size / 2), Math.round(size), Math.round(size)); }
      else { if (stroke) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke; ctx.strokeText(p.t, cx, y); } ctx.fillStyle = fill; ctx.fillText(p.t, cx, y); }
      cx += p.w;
    });
    ctx.textAlign = ta; ctx.textBaseline = tb; ctx.imageSmoothingEnabled = sm;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function scr(x, y) { return proj(x, y); }
  function fpos(u) {
    var al = Math.min(1, fight.acc / STEP), x = lerp(u.px, u.x, al), y = lerp(u.py, u.y, al);
    if (fight.flip) { x = 7.5 - x; y = 8 - y; }
    return { x: x, y: y };
  }
  function fxy(x, y) { return fight.flip ? { x: 7.5 - x, y: 8 - y } : { x: x, y: y }; }

  var lowCv = null, lowCtx = null, PS = 3;

  // ---- 롤체 같은 떠 있는 섬 ----
  var ISL = { cx: 500, yT: 58, yB: 640, hwT: 310, hwB: 470, front: 46 };
  function ihw(y) { return ISL.hwT + (ISL.hwB - ISL.hwT) * (y - ISL.yT) / (ISL.yB - ISL.yT); }
  function hsh(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ---- 이자: 판 양쪽 가장자리에 쌓인 금화 더미 (10골드 = 1더미, 이자를 받는 만큼 반짝) ----
  function drawGoldPiles(L) {
    if (!G) return;
    var cap = Math.min(8, G.interestCap || 5), on = interestOf(), P = PS, y0 = 470, y1 = 175, t = performance.now() / 400;
    function sn(v) { return Math.round(v / P) * P; }
    for (var i = 0; i < cap; i++) {
      var yy = sn(y0 - (cap > 1 ? i * (y0 - y1) / (cap - 1) : 0)), lit = i < on;
      [-1, 1].forEach(function (sd) {
        var x = sn(ISL.cx + sd * (ihw(yy) - 2)); L.save(); L.translate(x, yy); L.scale(1.7, 1.7); var c1 = lit ? '#8a5a10' : '#2a2620', c2 = lit ? '#e8a31c' : '#5a5240', c3 = lit ? '#f7c93a' : '#6e6550', c4 = lit ? '#ffe680' : '#857b62';
        L.fillStyle = 'rgba(0,0,0,.35)'; L.fillRect(-16, 8, 32, 4);
        L.fillStyle = '#4a4333'; L.fillRect(-13, 2, 26, 7); L.fillStyle = '#6f6753'; L.fillRect(-15, 0, 30, 5); L.fillStyle = '#a69e86'; L.fillRect(-17, -4, 34, 5); L.fillStyle = '#d9d2bd'; L.fillRect(-17, -4, 34, 2); L.fillStyle = '#1e1a14'; L.fillRect(-13, -2, 26, 3);
        if (lit) { L.fillStyle = '#8a5a10'; L.fillRect(-12, -9, 24, 7); L.fillStyle = '#e8a31c'; L.fillRect(-11, -11, 22, 6); L.fillStyle = '#f7c93a'; L.fillRect(-8, -15, 16, 6); L.fillStyle = '#ffe680'; L.fillRect(-4, -18, 8, 4); L.fillRect(-8, -13, 4, 2); var k = Math.floor((t + i * 1.3) % 6); if (k < 2) { L.fillStyle = '#fff6c0'; L.fillRect(-3 + k * 6, -14, 3, 3); } var spk = ((t * 1.4 + i * 0.7) % 1); L.fillStyle = 'rgba(255,246,160,' + (1 - spk).toFixed(2) + ')'; L.fillRect(-2 + Math.round(Math.sin(t + i) * 4), Math.round(-20 - spk * 10), 2, 2); }
        L.restore();
      });
    }
  }
  function drawIsland(L, m, away) {
    var cx = ISL.cx, yT = ISL.yT, yB = ISL.yB, P = PS;
    function sn(v) { return Math.round(v / P) * P; }
    function trap(y0, y1, inset, fill) { var h0 = ihw(y0) - inset, h1 = ihw(y1) - inset; L.fillStyle = fill; L.beginPath(); L.moveTo(sn(cx - h0), sn(y0)); L.lineTo(sn(cx + h0), sn(y0)); L.lineTo(sn(cx + h1), sn(y1)); L.lineTo(sn(cx - h1), sn(y1)); L.closePath(); L.fill(); }
    // 앞쪽 절벽(바위층 + 삐죽한 아래쪽)
    var N = 14; L.fillStyle = m.side; L.beginPath(); L.moveTo(sn(cx - ISL.hwB), yB); L.lineTo(sn(cx + ISL.hwB), yB);
    for (var i = 0; i <= N; i++) { var t = i / N, x = cx + ISL.hwB * (1 - 2 * t) * (0.97 - 0.34 * Math.sin(Math.PI * t) * 0 - 0.5 * Math.pow(Math.abs(1 - 2 * t), 0.2) * 0.0); var depth = ISL.front * (0.45 + 0.55 * hsh(i + 3)) * (0.55 + 0.45 * Math.sin(Math.PI * t)); L.lineTo(sn(x), sn(yB + depth)); }
    L.closePath(); L.fill();
    L.fillStyle = m.side2; for (var j = 0; j < 4; j++) L.fillRect(sn(cx - ISL.hwB + 10 + j * 40), sn(yB + 12 + (j % 2) * 12), 3 * P * (3 + j), P);
    L.fillStyle = 'rgba(0,0,0,.18)'; L.fillRect(sn(cx - ISL.hwB), yB, ISL.hwB * 2, P * 3);
    // 돌 테두리 + 안쪽 땅
    trap(yT, yB, 0, '#2a2620'); trap(yT, yB, 3, '#7d7562'); trap(yT, yB, 9, '#a69e86'); trap(yT + 8, yB - 6, 22, m.side2);
    // 땅 질감
    for (var k = 0; k < 220; k++) { var yy = yT + 28 + hsh(k * 2) * (yB - yT - 40), hw = ihw(yy) - 22, xx = cx + (hsh(k * 2 + 1) * 2 - 1) * hw; L.fillStyle = k % 3 ? m.b : m.edge; L.fillRect(sn(xx), sn(yy), P, P * (k % 2 + 1)); }
    // 뒤쪽 성벽 (벽돌)
    trap(yT, yT + 26, 0, '#a39b85'); trap(yT, yT + 8, 0, '#d9d2bd');
    L.strokeStyle = 'rgba(70,60,45,.45)'; L.lineWidth = P * 0.7;
    for (var b = 0; b < 2; b++) { var yy2 = sn(yT + 10 + b * 8); L.beginPath(); L.moveTo(cx - ihw(yy2), yy2); L.lineTo(cx + ihw(yy2), yy2); L.stroke(); }
    for (var q = -9; q <= 9; q++) { var xx2 = cx + q * 26 + (q % 2 ? 13 : 0); L.beginPath(); L.moveTo(sn(xx2), yT + 10); L.lineTo(sn(xx2), yT + 18); L.stroke(); }
    trap(yT + 26, yT + 32, 8, 'rgba(0,0,0,.14)');
    if (away) { trap(yT, yB, 0, 'rgba(120,70,210,.34)'); }
    // 앞쪽 돌 대기 구역
    trap(560, yB - 6, 15, 'rgba(160,150,125,.85)'); trap(560, 566, 15, 'rgba(235,228,205,.9)');
    // 횃불 기둥 4개
    var fl = performance.now() / 110;
    [[cx - ihw(yT + 14) + 14, yT + 10], [cx + ihw(yT + 14) - 14, yT + 10], [cx - ihw(yB - 18) + 14, yB - 20], [cx + ihw(yB - 18) - 14, yB - 20]].forEach(function (pt, n) {
      var x = sn(pt[0]), y = sn(pt[1]);
      L.fillStyle = '#6f6753'; L.fillRect(x - 15, y - 3, 30, 30); L.fillStyle = '#c9c1a8'; L.fillRect(x - 12, y - 3, 24, 24); L.fillStyle = '#e7e0c8'; L.fillRect(x - 12, y - 3, 24, 6); L.fillStyle = '#4a4333'; L.fillRect(x - 6, y - 12, 12, 9);
      var f1 = 15 + Math.sin(fl + n) * 3, f2 = 9 + Math.sin(fl * 1.7 + n * 2) * 3;
      L.fillStyle = away ? '#a855f7' : '#ff7a1a'; L.fillRect(x - 6, sn(y - 12 - f1), 12, f1); L.fillStyle = away ? '#e9c6ff' : '#ffd23a'; L.fillRect(x - 3, sn(y - 12 - f2), 6, f2); L.fillStyle = 'rgba(255,170,40,.18)'; L.fillRect(x - 28, y - 44, 56, 56);
    });
  }
  function drawBoardLayer() {
    if (!lowCv) { lowCv = document.createElement('canvas'); lowCv.width = Math.ceil(cv.width / PD); lowCv.height = Math.ceil(cv.height / PD); lowCtx = lowCv.getContext('2d'); }
    var L = lowCtx, m = curMap().mat;
    L.setTransform(1 / PS, 0, 0, 1 / PS, 0, 0); L.clearRect(0, 0, LW + 200, LH + 200);
    function poly(P, fill, stroke, lw) { L.beginPath(); L.moveTo(P[0].x, P[0].y); for (var i = 1; i < P.length; i++) L.lineTo(P[i].x, P[i].y); L.closePath(); if (fill) { L.fillStyle = fill; L.fill(); } if (stroke) { L.strokeStyle = stroke; L.lineWidth = Math.max(1, Math.round((lw || 3) / PS)) * PS; L.stroke(); } }
    var si = Math.min(5, G ? G.sem : 0); L.imageSmoothingEnabled = false;
    drawIsland(L, m, !!(fight && fight.away && fight.intro <= fight.introMax * 0.5));
    drawGoldPiles(L);
    // ── 판 테두리(돌 + 금 장식) + 바닥 흙 ──
    (function () {
      var yTop = GEO.y0 - 16, yBot = GEO.B[8] + 16;
      function Wd(y) { return GEO.topW + (GEO.botW - GEO.topW) * ((y - GEO.y0) / GEO.H); }
      function ring(e, col) { var t = Wd(yTop) / 2 + e, b = Wd(yBot) / 2 + e; poly([{ x: GEO.cx - t, y: yTop - e * 0.55 }, { x: GEO.cx + t, y: yTop - e * 0.55 }, { x: GEO.cx + b, y: yBot + e * 0.55 }, { x: GEO.cx - b, y: yBot + e * 0.55 }], col); }
      ring(30, '#1d1a14'); ring(27, '#6f6753'); ring(22, '#b9b19a'); ring(18, '#8a826e'); ring(14, '#d9b44a'); ring(12, '#8a6a1c'); ring(10, m.side2);
      // 흙 질감
      for (var q = 0; q < 320; q++) { var yy = yTop + hsh(q * 3 + 1) * (yBot - yTop), hw = Wd(yy) / 2, xx = GEO.cx + (hsh(q * 3 + 2) * 2 - 1) * hw; L.fillStyle = q % 3 === 0 ? 'rgba(255,255,255,.14)' : q % 3 === 1 ? 'rgba(0,0,0,.2)' : m.side; L.fillRect(Math.round(xx / PS) * PS, Math.round(yy / PS) * PS, PS * (1 + q % 2), PS); }
      // 모서리 장식 + 옆면 돌기둥 표시
      [[-1, yTop - 6], [1, yTop - 6], [-1, yBot + 6], [1, yBot + 6]].forEach(function (cn) { var x = GEO.cx + cn[0] * (Wd(cn[1]) / 2 + 20); L.fillStyle = '#1d1a14'; L.fillRect(x - 13, cn[1] - 13, 26, 26); L.fillStyle = '#d9b44a'; L.fillRect(x - 10, cn[1] - 10, 20, 20); L.fillStyle = '#fff0a8'; L.fillRect(x - 10, cn[1] - 10, 20, 5); L.fillStyle = '#8a6a1c'; L.fillRect(x - 10, cn[1] + 5, 20, 5); L.fillStyle = '#1d1a14'; L.fillRect(x - 3, cn[1] - 3, 6, 6); });
      for (var rr = 1; rr < 8; rr++) { var ry = GEO.B[rr]; [-1, 1].forEach(function (sd) { var x = GEO.cx + sd * (Wd(ry) / 2 + 20); L.fillStyle = '#1d1a14'; L.fillRect(x - 6, ry - 5, 12, 10); L.fillStyle = '#d9b44a'; L.fillRect(x - 4, ry - 3, 8, 6); }); }
      // 내 진영/상대 진영 구분선
      var my = GEO.B[4]; L.fillStyle = 'rgba(255,255,255,.35)'; L.fillRect(Math.round((GEO.cx - Wd(my) / 2) / PS) * PS, Math.round(my / PS) * PS, Math.round(Wd(my) / PS) * PS, PS);
    })();
    for (var r = 0; r < 8; r++) for (var c = 0; c < 7; c++) {
      var g = cellGeo(r, c), alt = (r + c) % 2 === 0, hv = hsh(r * 13 + c * 7 + 1), P = g.p;
      poly(P, mix(alt ? m.a : m.b, hv > 0.5 ? '#ffffff' : '#000000', 0.03 + hv * 0.05));
      // 위쪽 밝게 / 아래쪽 어둡게 (입체감)
      var ym = (P[1].y + P[2].y) / 2;
      poly([P[5], P[0], P[1], { x: P[1].x, y: ym }, { x: P[5].x, y: ym }], 'rgba(255,255,255,.12)');
      poly([{ x: P[5].x, y: ym }, { x: P[1].x, y: ym }, P[2], P[3], P[4]], 'rgba(0,0,0,.09)');
      // 바닥 질감 점
      for (var k = 0; k < 9; k++) { var u = (hsh(r * 97 + c * 31 + k) - 0.5) * 0.78, v = (hsh(r * 53 + c * 17 + k * 3) - 0.5) * 0.7; L.fillStyle = k % 3 === 0 ? 'rgba(255,255,255,.3)' : k % 3 === 1 ? 'rgba(0,0,0,.16)' : m.edge; L.fillRect(Math.round((g.cx + u * g.w * 2) / PS) * PS, Math.round((g.cy + v * g.h * 1.6) / PS) * PS, PS, PS); }
      // 가끔 잔디/조약돌/금
      if (hv > 0.84) { var tx = Math.round(g.cx / PS) * PS, ty = Math.round(g.cy / PS) * PS; L.fillStyle = 'rgba(40,110,40,.85)'; L.fillRect(tx, ty - PS * 2, PS, PS * 2); L.fillRect(tx + PS * 2, ty - PS, PS, PS); L.fillRect(tx - PS * 2, ty - PS, PS, PS); }
      else if (hv < 0.1) { var px2 = Math.round(g.cx / PS) * PS, py2 = Math.round(g.cy / PS) * PS; L.fillStyle = 'rgba(0,0,0,.25)'; L.fillRect(px2, py2 + PS, PS * 3, PS); L.fillStyle = 'rgba(255,255,255,.5)'; L.fillRect(px2, py2, PS * 3, PS); }
      poly(P, r >= 4 ? 'rgba(60,140,255,.1)' : 'rgba(255,60,80,.13)');
      if (!fight && hoverCell && hoverCell.loc === 'board' && hoverCell.r === r - 4 && hoverCell.c === c) poly(P, 'rgba(255,226,90,.6)');
      poly(P, null, 'rgba(20,24,16,.55)', 3);
      L.strokeStyle = 'rgba(255,255,255,.38)'; L.lineWidth = PS; L.beginPath(); L.moveTo(P[4].x, P[4].y); L.lineTo(P[5].x, P[5].y); L.lineTo(P[0].x, P[0].y); L.stroke();
      L.strokeStyle = 'rgba(30,20,50,.35)'; L.lineWidth = PS; L.beginPath(); L.moveTo(P[1].x, P[1].y); L.lineTo(P[2].x, P[2].y); L.lineTo(P[3].x, P[3].y); L.lineTo(P[4].x, P[4].y); L.stroke();
    }
    // 대기석: 맵 위에 놓인 육각 발판 9개
    for (var i = 0; i < 9; i++) {
      var bp = benchPos(i), P = HEXV.map(function (v) { return { x: bp.x + v[0] * 72, y: bp.y + 6 + v[1] * 30 }; });
      poly(P, 'rgba(255,255,255,.28)'); poly(P, 'rgba(40,50,100,.16)');
      if (!fight && hoverCell && hoverCell.loc === 'bench' && hoverCell.idx === i) poly(P, 'rgba(255,226,90,.55)');
      poly(P, null, 'rgba(255,255,255,.6)', 3);
    }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(lowCv, 0, 0, lowCv.width * PS, lowCv.height * PS);
  }
  function drawBenchUnits() {
    G.bench.forEach(function (u, i) {
      if (!u) return; var bp = benchPos(i), isSel = selUnit && selUnit.loc === 'bench' && selUnit.idx === i;
      drawUnitToken(u, bp.x, bp.y + 6, 24, false, isSel);
    });
  }

  // 화면의 실제 픽셀 해상도로 그린다: 논리 좌표(1000x690) -> AK배, 도트 한 칸 = 정수 픽셀(PD)
  var AK = 1, PD = 3, LW = 1000, LH = 690;
  var _stripPlaced = false, _pvKey = '', _pvCache = [], _saKey = '', _saCache = null, _saLinks = [];
  function fitArena() {
    if (window.Arena3D) {
      if (cv.width !== innerWidth || cv.height !== innerHeight || !_stripPlaced) { cv.width = innerWidth; cv.height = innerHeight; placeStrip(); _stripPlaced = true; }
      AK = 1; return;
    }
    var dpr = window.devicePixelRatio || 1, mobile = innerWidth <= 760;
    var sidePad = mobile ? 0 : (innerWidth <= 1100 ? 276 : 404);
    var availW = Math.max(320, innerWidth - sidePad);
    var portraitPhone = innerWidth <= 1100 && innerHeight > innerWidth * 1.05 && innerHeight >= 560, availCss = Math.min(innerHeight - (mobile || portraitPhone ? 190 : 112), (portraitPhone ? innerWidth * 1.12 : availW) * LH / LW);
    var sh = document.querySelector('.os-shop-wrap'); if (sh && sh.offsetHeight) document.documentElement.style.setProperty('--shopH', sh.offsetHeight + 'px');
    var topOff = innerWidth <= 560 ? 66 : 40; document.documentElement.style.setProperty('--arenaB', ((portraitPhone ? topOff : 0) + availCss) + 'px');
    if (window.matchMedia && matchMedia('(orientation:landscape) and (max-height:560px)').matches) availCss = Math.min(innerHeight - 24 - (document.body.classList.contains('spec') ? 0 : 76), (innerWidth - (document.body.classList.contains('spec') ? 184 : 252)) * LH / LW);   // 폰 가로: 판을 화면 높이 가득
    var k = Math.max(0.3, availCss * dpr / LH), w = Math.round(LW * k), h = Math.round(LH * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; lowCv = null; }
    AK = k; PD = Math.max(2, Math.round(2 * k)); PS = PD / k;
    cv.style.setProperty('width', (w / dpr) + 'px', 'important'); cv.style.setProperty('height', (h / dpr) + 'px', 'important');
    if (window.Fx2D) Fx2D.sync(cv);
    placeStrip();
  }
  function placeStrip() {
    var rs = document.getElementById('rankStrip'); if (!rs || rs.hidden) return;
    var r = cv.getBoundingClientRect(), k = Math.round(r.left) + ':' + Math.round(r.top); if (rs._k === k) return; rs._k = k;
    rs.style.left = Math.round(r.left + 6) + 'px'; rs.style.top = Math.max(Math.round(r.top + 6), 56) + 'px';
  }
  function drawArena(dt) {
    if (window.Arena3D) {
      fitArena();
      var previewFoes = [];
      if (!fight && !G.peek && (!G.pvp || G.pvpRound < 3)) {
        var pk = G.sem + ':' + G.round + ':' + (G.pvp ? G.pvpRound : 0) + ':' + G.seed;
        if (pk !== _pvKey) { _pvKey = pk; _pvCache = buildEnemyTeam(); }
        previewFoes = _pvCache;
      }
      var pfx = portalState(dt); petStep(dt);
      var synAuraObj = null, synLinks = [];
      if (!fight && !G.peek) {
        var sk = (synHoverNames ? 'H:' + Object.keys(synHoverNames).join(',') : G.board.map(function (u) { return u.name + u.star + '@' + u.r + ',' + u.c; }).join(',')) + '|' + (G.augList ? G.augList.join(',') : '');
        if (sk !== _saKey) {
          _saKey = sk;
          var m = {};
          if (synHoverNames) { Object.keys(synHoverNames).forEach(function (nm) { m[nm] = '#fde047'; }); }
          else { try { calcSynergies(G.board).list.forEach(function (sy) { if (sy.tier > 0 && GROUP_META[sy.key]) sy.mem.forEach(function (nm) { if (!m[nm]) m[nm] = GROUP_META[sy.key].col; }); }); } catch (e) {} }
          _saCache = m;
          // 수능 트리오(국·수·영) 활성 시 3D 연결선
          var trio = ['국어', '수학', '영어'].map(function (g) { return G.board.find(function (u) { var s0 = SUB_MAP[u.name]; return s0 && (s0.sub === g || s0.group === g || s0.grp === g); }); }).filter(Boolean);
          if (trio.length === 3) {
            _saLinks = [
              { r1: trio[0].r, c1: trio[0].c, r2: trio[1].r, c2: trio[1].c, col: '#fde047' },
              { r1: trio[1].r, c1: trio[1].c, r2: trio[2].r, c2: trio[2].c, col: '#fde047' }
            ];
          } else _saLinks = [];
        }
        synAuraObj = _saCache;
        synLinks = _saLinks || [];
      }
      var rangeRing = null;
      if (!fight && !G.peek) {
        if (DRAG && DRAG.moved && DRAG.kind === 'unit' && DRAG.unit && hoverCell && hoverCell.loc === 'board') {
          rangeRing = { r: hoverCell.r, c: hoverCell.c, range: (unitStats(DRAG.unit.name, DRAG.unit.star).range || 1) };
        } else if (selUnit && selUnit.loc === 'board' && G.board[selUnit.idx]) {
          var rsu = G.board[selUnit.idx];
          rangeRing = { r: rsu.r, c: rsu.c, range: (unitStats(rsu.name, rsu.star).range || 1) };
        }
      }
      window.Arena3D.render(dt, {
        portal3d: pfx.portal, pickFx: pickFx, prepLeft: (!fight && G.prepLeftNow != null) ? G.prepLeftNow : null, synAura: synAuraObj, synLinks: synLinks, hexBuffs: (!fight && !G.peek) ? (G.hexBuffs || []) : [], rangeRing: rangeRing, petTarget: (!fight && !arrive && petW.tx != null) ? { wx: petW.tx, wz: petW.tz, orb: !!petW.orb } : null, myPetFx: pfx.pet || { wx: petW.x, wz: petW.z, scale: 1, hop: petW.hop, rotY: petW.rot }, todOn: todOn(), tod: todTarget(),
        G: G, fight: fight, selUnit: selUnit, mapIdx: currentMapIdx(),
        interest: interestOf(), myLegend: myLegend(), oppExtra: fight && fight.oppN ? G.oppExtra : null,
        previewFoes: previewFoes, SUB_MAP: SUB_MAP, ITEMS: ITEMS,
        drag: (DRAG && DRAG.moved) ? {
          kind: DRAG.kind,
          unitId: DRAG.unit ? DRAG.unit.id : null,
          hover: hoverCell,
          overSell: DRAG.kind === 'unit' && document.body.classList.contains('drag-sell')
        } : null
      });
      if (fight && fight.banner) drawResultOverlay(fight); else hideResultOverlay();
      return;
    }
    fitArena();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(AK, 0, 0, AK, 0, 0);
    ctx.imageSmoothingEnabled = false; applyMapBg();
    ctx.font = '900 13px system-ui,sans-serif'; rich('📍 ' + SEM_NAMES[Math.min(5, G.sem)] + ' · ' + curMap().name, 26, 18, 14, 'rgba(30,42,85,.85)', 'rgba(255,255,255,.8)', 3, 'left');
    drawBoardLayer(); drawBenchUnits(); drawOrbs();
    if (fight) awayPlaque();
    if (fight) {
      var f = fight, shx = 0, shy = 0;
      if (f.shake > 0) { var k = Math.min(1, f.shake * 4) * 5; shx = (Math.random() - 0.5) * k; shy = (Math.random() - 0.5) * k; }
      ctx.save(); ctx.translate(shx, shy);
      // 바닥 이펙트(링/빔)
      f.fx.forEach(function (e) {
        var p0 = fxy(e.x, e.y), q = scr(p0.x, p0.y), a = Math.max(0, e.l / e.m);
        if (e.k === 'ring') { ctx.globalAlpha = a * 0.9; ctx.strokeStyle = e.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(q.x, q.y, e.r * q.w, e.r * q.w * 0.7, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = a * 0.45; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x, q.y, e.r * q.w * 0.72, e.r * q.w * 0.5, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = a * 0.18; ctx.fillStyle = e.col; ctx.fill(); }
        else if (e.k === 'beam') { var p1 = fxy(e.x2, e.y2), q2 = scr(p1.x, p1.y); ctx.globalAlpha = a; ctx.strokeStyle = e.col; ctx.lineWidth = 5 * a + 1; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        else if (e.k === 'nova') { var nr = (e.r || 1.7) * (1.15 - a * 0.65) * q.w; ctx.globalAlpha = a * 0.85; ctx.strokeStyle = e.col || '#f97316'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(q.x, q.y, nr, nr * 0.7, 0, 0, 6.283); ctx.stroke(); }
        else if (e.k === 'wind') { ctx.globalAlpha = a * 0.85; ctx.strokeStyle = e.col || '#38bdf8'; ctx.lineWidth = 2.5; for (var wi2 = 0; wi2 < 3; wi2++) { var wa3 = (1 - a) * 8 + wi2 * 2.09; ctx.beginPath(); ctx.arc(q.x, q.y - 10, q.w * (0.35 + (1 - a) * 0.4), wa3, wa3 + 1.1); ctx.stroke(); } }
        else if (e.k === 'wave') { var p1w = fxy(e.tx, e.ty), q2w = scr(p1w.x, p1w.y); for (var wvi2 = 0; wvi2 < 3; wvi2++) { var wt2 = Math.max(0, Math.min(1, (1 - a) * 1.2 - wvi2 * 0.15)); ctx.globalAlpha = a * 0.8; ctx.strokeStyle = e.col || '#c7d2fe'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(lerp(q.x, q2w.x, wt2), lerp(q.y, q2w.y, wt2), 8 + wt2 * 16, 0, 6.283); ctx.stroke(); } }
        else if (e.k === 'heal') { ctx.globalAlpha = a * 0.75; ctx.strokeStyle = e.col || '#bef264'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.w * (0.4 + (1 - a) * 0.5), q.w * 0.3, 0, 0, 6.283); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      var order = f.units.filter(function (u) { return u.alive || u.dieT > 0; }).sort(function (a, b) { return a.y - b.y; });
      order.forEach(function (u) {
        var p0 = fpos(u), q = scr(p0.x, p0.y), off = 0, odx = 0, ody = 0;
        if (u.atkT > 0) {
          var at2 = 1 - u.atkT / 0.2;
          var ac2 = at2 < 0.25 ? -0.38 * Math.sin((at2 / 0.25) * Math.PI * 0.5) : at2 < 0.45 ? -0.38 + 1.38 * (1 - Math.pow(1 - (at2 - 0.25) / 0.20, 3)) : Math.pow(1 - (at2 - 0.45) / 0.55, 2);
          off = u.range >= 2 ? (at2 < 0.25 ? (at2 / 0.25) * 0.05 : at2 < 0.45 ? 0.05 - ((at2 - 0.25) / 0.20) * 0.22 : -0.17 * Math.pow(1 - (at2 - 0.45) / 0.55, 2)) : ac2 * 0.36;
          odx = u.adx * (fight.flip ? -1 : 1); ody = u.ady * (fight.flip ? -1 : 1);
        }
        var trv = fight.intro > 0 && u.team === (fight.away ? fight.myTeam : 1 - fight.myTeam), pz = fight.intro > 0 ? 1 - fight.intro / fight.introMax : 1, ssc = 1;
        if (fight.intro > 0 && trv) ssc = fight.away ? (pz < 0.5 ? 1 - pz * 2 : pz * 2 - 1) : (pz < 0.5 ? 0 : pz * 2 - 1);
        if (ssc < 0.98) { var ux = q.x + odx * off * q.w, uy = q.y + ody * off * q.h; ctx.save(); ctx.translate(ux, uy); ctx.scale(Math.max(0.01, ssc), Math.max(0.01, ssc)); ctx.globalAlpha = Math.max(0.05, ssc); ctx.translate(-ux, -uy); }
        drawUnitToken(u, q.x + odx * off * q.w, q.y + ody * off * q.h, q.w * 0.36, true);
        if (ssc < 0.98) ctx.restore();
      });
      drawPortalFx(f);
      f.projs.forEach(function (p) {
        if (p.delay > 0) return;
        var p0 = fxy(p.x, p.y), q = scr(p0.x, p0.y);
        if (p.isSkill) { ctx.globalAlpha = 0.35; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(q.x, q.y, 12 + 2.5 * Math.sin(performance.now() / 60), 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, 6.283); ctx.fill();
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(q.x, q.y, 5.5, 0, 6.283); ctx.fill();
      });
      f.fx.forEach(function (e) {
        var p0 = fxy(e.x, e.y), q = scr(p0.x, p0.y), a = Math.max(0, e.l / e.m);
        if (e.k === 'sp') { ctx.globalAlpha = a; ctx.fillStyle = e.col; ctx.fillRect(q.x, q.y, e.sz, e.sz); }
        else if (e.k === 'tr') { ctx.globalAlpha = a * 0.6; ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(q.x, q.y, 4 * a + 1, 0, 6.283); ctx.fill(); }
        else if (e.k === 'dash') { ctx.globalAlpha = a * 0.45; ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.w * 0.25 * a + 2, 0, 6.283); ctx.fill(); }
        ctx.globalAlpha = 1;
      });
      f.pops.forEach(function (p) {
        var p0 = fxy(p.x, p.y), q = scr(p0.x, p0.y);
        var maxL = p.maxLife || (p.big ? 0.9 : 0.65), age = Math.max(0, maxL - p.life), tPop = Math.min(1, age / 0.18);
        var c1 = p.big ? 2.4 : 1.7, scPop = 0.4 + 0.6 * (1 + (c1 + 1) * Math.pow(tPop - 1, 3) + c1 * Math.pow(tPop - 1, 2));
        ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y)); ctx.scale(scPop, scPop);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
        ctx.font = (p.big ? 26 : 19) + 'px "Galmuri11","Galmuri9",system-ui,sans-serif'; rich(p.txt, 0, 0, p.big ? 24 : 18, p.col, '#000', 6);
        ctx.restore();
      });
      ctx.restore();
      if (f.banner) drawResultOverlay(f); else hideResultOverlay();
    } else if (G.peek) {   // 친구 판 구경
      (G.peek.board || []).forEach(function (u, i) { var cr = cellGeo(4 + u.r, u.c); drawUnitToken({ name: u.name, star: u.star, id: i + 1, items: u.items }, cr.cx, cr.cy, cr.w * 0.36, false); });
      var pp = proj(8.0, 7.5); drawPet(G.peek.lg | 0, pp.x, pp.y, 38, G.peek.name);
      var mp2 = proj(-0.5, 4.6); drawPet(myLegend(), mp2.x, mp2.y, 38, '방문 중!');
    } else {
      var pm = proj(-0.5, 7.5); drawPet(myLegend(), pm.x, pm.y, 40, '');
      ((G.rs && G.rs.visitors) || []).forEach(function (vv, vi) { var vp = proj(8.0, 6.3 - vi * 1.0); drawPet(vv.lg | 0, vp.x, vp.y, 34, vv.name + ' 놀러옴'); });
      G.board.forEach(function (u, idx) {
        var cr = cellGeo(4 + u.r, u.c);
        var isSel = selUnit && selUnit.loc === 'board' && selUnit.idx === idx;
        drawUnitToken(u, cr.cx, cr.cy, cr.w * 0.36, false, isSel);
      });
      if (!G.pvp || G.pvpRound < 3) {   // 상대 미리보기 (AI전일 때만)
        buildEnemyTeam().forEach(function (e) {
          var cr = cellGeo(e.r, e.c);
          ctx.globalAlpha = 0.65;
          drawUnitToken({ foe: true, name: e.name, star: e.star, id: e.id }, cr.cx, cr.cy, cr.w * 0.34, false);
          ctx.globalAlpha = 1;
        });
      } else {
        ctx.font = '900 20px system-ui,sans-serif'; rich('❓ 상대는 전투 시작 때 공개!', LW / 2, 150, 20, '#ffffff', 'rgba(150,30,70,.9)', 5);
      }
    }    drawRetFx(dt || 0.016);
    if (window.Fx2D) {
      var auras = [], fxProjs = [], fxPortal = null;
      if (fight && fight.intro > 0 && !fight.noPortal) {
        var pp0 = fight.away ? proj(3.5, 6.2) : proj(3.5, 1.8);
        fxPortal = { x: pp0.x, y: pp0.y, p: 1 - fight.intro / fight.introMax, away: !!fight.away };
      } else if (retFx) {
        var rp0 = proj(3.5, 6.2);
        fxPortal = { x: rp0.x, y: rp0.y, p: retFx.t, away: false };
      }
      if (fight) {
        fight.units.forEach(function (u) {
          if (!u.alive) return;
          if (u.star >= 2 || u.castT > 0) {
            var p0 = fpos(u), q = scr(p0.x, p0.y), gm = GROUP_META[u.group];
            auras.push({ x: q.x, y: q.y, star: u.star, castT: u.castT || 0, col: gm ? gm.col : '#ffffff' });
          }
        });
        fight.projs.forEach(function (p) {
          if (p.delay > 0) return;
          var qp = fxPt(p.x, p.y);
          fxProjs.push({ x: qp.x, y: qp.y, col: p.col || '#ffffff' });
        });
      } else {
        G.board.forEach(function (u) {
          if (u.star >= 2) { var cr = cellGeo(4 + u.r, u.c); auras.push({ x: cr.cx, y: cr.cy, star: u.star, castT: 0, col: '#ffd23a' }); }
        });
        G.bench.forEach(function (u, idx) {
          if (u && u.star >= 2) { var bp = benchPos(idx); auras.push({ x: bp.x, y: bp.y - 4, star: u.star, castT: 0, col: '#ffd23a' }); }
        });
      }
      Fx2D.update(dt || 0.016, {
        sem: Math.min(5, G.sem),
        away: !!(fight && fight.away && fight.intro <= fight.introMax * 0.5),
        interest: interestOf(),
        interestCap: Math.min(8, G.interestCap || 5),
        shake: fight ? fight.shake : 0,
        portal: fxPortal,
        auras: auras,
        projs: fxProjs
      });
    }
  }

  function drawUnitToken(u, px, py, rad, inCombat, isSel) {
    var s = SUB_MAP[u.name] || { group: '교양' };
    var cost = subjectCost(s), col = u.foe ? '#f43f5e' : (COST_COLS[cost] || '#64748b');
    var scd = Math.max(2, 2 * Math.round(rad * 2.9 / 16 * AK / 2)), sc = scd / AK, sw = 16 * sc, now = performance.now() / 180;
    var alpha = 1, k = 1;
    if (DRAG && DRAG.moved && DRAG.unit === u) alpha = 0.3;
    if (u.alive === false) { var a = Math.max(0, u.dieT / 0.55); alpha = a; k = 0.6 + 0.4 * a; }
    else if (u.spawnT > 0) { k = 1 - (u.spawnT / 0.45) * 0.45; alpha = 1 - (u.spawnT / 0.45) * 0.5; }
    if (u.hitT > 0) { px += (Math.random() - 0.5) * 3; }
    ctx.save();
    ctx.globalAlpha = alpha; ctx.translate(px, py - sw * 0.36); ctx.scale(k, k); ctx.imageSmoothingEnabled = false;
    // 시전 오라
    if (u.castT > 0) { var ca = u.castT / 0.4, gm = GROUP_META[u.group]; ctx.globalAlpha = alpha * ca * 0.6; ctx.fillStyle = gm ? gm.col : '#fff'; ctx.beginPath(); ctx.arc(0, 0, sw * (0.5 + (1 - ca) * 0.5), 0, 6.283); ctx.fill(); ctx.globalAlpha = alpha; }
    // 발밑 받침
    ctx.fillStyle = 'rgba(30,40,90,.22)'; ctx.beginPath(); ctx.ellipse(0, sw * 0.36, sw * 0.42, sw * 0.14, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, sw * 0.36, sw * 0.42, sw * 0.14, 0, 0, 6.283); ctx.stroke();
    if (isSel) { var selPu = 1 + 0.08 * Math.sin(now * 2.5); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, sw * 0.36, sw * 0.52 * selPu, sw * 0.19 * selPu, 0, 0, 6.283); ctx.stroke(); }
    Sprites.draw(ctx, u.name, s.group, 0, 0, sc, { team: u.foe ? 1 : 0, flash: u.flash > 0, bob: now + (u.id || u.uid || 0) });
    // 장착 아이템을 겉에 표시
    if (u.items && u.items.length) { var isz = Math.max(14, Math.round(sw * 0.3)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (var qi = 0; qi < u.items.length && qi < 3; qi++) { var itx = ITEMS[u.items[qi]]; if (!itx) continue; var iy = -sw / 2 + qi * (isz + 1) + 1; if (itx.art) { var pu = (Math.sin(now * 0.8 + qi) + 1) / 2; ctx.fillStyle = '#000'; ctx.fillRect(sw / 2 - 2, iy - 2, isz + 4, isz + 4); ctx.fillStyle = '#ffd84a'; ctx.fillRect(sw / 2 - 1, iy - 1, isz + 2, isz + 2); ctx.fillStyle = '#5b1f86'; ctx.fillRect(sw / 2 + 1, iy + 1, isz - 2, isz - 2); ctx.fillStyle = '#c05cff'; ctx.fillRect(sw / 2 + 1, iy + 1, isz - 2, 3); ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + pu * 0.5) + ')'; ctx.fillRect(sw / 2 + isz - 4, iy + 2, 2, 2); ctx.fillRect(sw / 2 + 2, iy + isz - 4, 2, 2); }
      else { ctx.fillStyle = 'rgba(20,24,60,.85)'; ctx.fillRect(sw / 2, iy, isz, isz); ctx.strokeStyle = itx.combo ? '#a78bfa' : '#94a3b8'; ctx.lineWidth = 1.5; ctx.strokeRect(sw / 2 + 0.5, iy + 0.5, isz - 1, isz - 1); } ctx.font = (isz - 4) + 'px system-ui'; rich(itx.ico, sw / 2 + isz / 2, iy + isz / 2, isz - 4, '#fff'); } }
    // 별
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = 'rgba(20,24,60,.8)'; ctx.lineWidth = 3; ctx.font = '900 12px system-ui,sans-serif';
    var st = '★'.repeat(u.star || 1); ctx.strokeText(st, 0, -sw / 2 - 2); ctx.fillText(st, 0, -sw / 2 - 2);
    // 이름표 (도트 판)
    var nm = u.name.length > 6 ? u.name.slice(0, 6) + '…' : u.name;
    ctx.font = '12px "Galmuri11","Galmuri9",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = Math.round(ctx.measureText(nm).width) + 10, ny = Math.round(sw / 2 + 2), nx = Math.round(-tw / 2);
    ctx.fillStyle = '#000'; ctx.fillRect(nx - 1, ny - 1, tw + 2, 18);
    ctx.fillStyle = u.foe ? '#7f1d3a' : '#1b2150'; ctx.fillRect(nx, ny, tw, 16);
    ctx.fillStyle = col; ctx.fillRect(nx, ny, tw, 2);
    ctx.fillStyle = '#fff'; ctx.fillText(nm, 0, ny + 9);

    if (inCombat && u.alive !== false) {
      var bw = Math.max(46, Math.round(sw * 1.05)), bx = Math.round(-bw / 2), by = Math.round(-sw / 2 - 22), hf = Math.max(0, Math.min(1, u.hp / u.maxHp));
      if (hf < 0.25) { ctx.strokeStyle = 'rgba(239,68,68,' + (0.5 + 0.5 * Math.sin(now * 4)).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.strokeRect(bx - 3, by - 3, bw + 6, 19); }
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 2, by - 2, bw + 4, 17);
      ctx.fillStyle = '#3a1c2a'; ctx.fillRect(bx, by, bw, 9);
      ctx.fillStyle = u.foe ? '#f43f5e' : (hf > 0.5 ? '#4ade80' : hf > 0.25 ? '#facc15' : '#ef4444'); ctx.fillRect(bx, by, Math.round(bw * hf), 9);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx, by, Math.round(bw * hf), 2);
      if (u.shield > 0) { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx, by + 6, Math.round(bw * Math.min(1, u.shield / u.maxHp)), 3); }
      ctx.fillStyle = '#000'; for (var sg = 1; sg < 4; sg++) ctx.fillRect(bx + Math.round(bw * sg / 4), by, 1, 9);
      ctx.fillStyle = '#16213f'; ctx.fillRect(bx, by + 10, bw, 4);
      ctx.fillStyle = (u.mana || 0) >= 99 ? '#ffffff' : '#38bdf8'; ctx.fillRect(bx, by + 10, Math.round(bw * Math.min(1, (u.mana || 0) / 100)), 4);
      var ic = (u.stun > 0 ? '💫' : '') + (u.silence > 0 ? '🤐' : '') + (u.burnT > 0 ? '🔥' : '') + (u.buffAsp > 0 ? '⚡' : '');
      if (ic) { ctx.font = '14px system-ui'; rich(ic, 0, by - 12, 14, '#000'); }
    }
    ctx.restore();
  }

  function targetAt(e) {
    if (window.Arena3D && window.Arena3D.targetAt) return window.Arena3D.targetAt(e);
    var rect = cv.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (LW / rect.width), y = (e.clientY - rect.top) * (LH / rect.height);
    for (var i = 0; i < 9; i++) { var bp = benchPos(i); if (Math.abs(x - bp.x) < 42 && y > bp.y - 44 && y < bp.y + 34) return { loc: 'bench', idx: i }; }
    var B = GEO.B, gy = -1;
    if (y < B[0] || y >= B[8]) return null;
    for (var k = 0; k < 8; k++) if (y >= B[k] && y < B[k + 1]) gy = k + (y - B[k]) / (B[k + 1] - B[k]);
    var Wy = GEO.topW + (GEO.botW - GEO.topW) * ((y - GEO.y0) / GEO.H), gx = (x - (GEO.cx - Wy / 2)) / Wy * 7.5;
    var best = null, bd = 9;
    for (var r = Math.max(4, Math.floor(gy) - 1); r <= Math.min(7, Math.floor(gy) + 1); r++) {
      var c = Math.round(gx - 0.5 - hexOff(r)); if (c < 0 || c > 6) continue;
      var dx = gx - (c + 0.5 + hexOff(r)), dy = (gy - (r + 0.5)) * 0.75, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = { loc: 'board', r: r - 4, c: c }; }
    }
    return bd < 0.36 ? best : null;
  }
  function sameT(a, t) { return a && t && a.loc === t.loc && (a.loc === 'board' ? a.r === t.r && a.c === t.c : a.idx === t.idx); }
  function unitAt(t) { return t.loc === 'board' ? G.board.find(function (u) { return u.r === t.r && u.c === t.c; }) : G.bench[t.idx]; }


  var _lastInF = null, _lastSelOn = null;
  function updSelClass() { var inF = !!(fight && !fight.specNames && !G.spec); if (inF !== _lastInF) { _lastInF = inF; document.body.classList.toggle('in-fight', inF); } var on = !!(selUnit || G && G._prev || (fight && fight.sel && !fight.specNames)); if (on !== _lastSelOn) { _lastSelOn = on; document.body.classList.toggle('has-sel', on); } }
  setInterval(updSelClass, 500);
  (function () { var t = document.getElementById('statTog'); if (t) t.addEventListener('click', function () { document.body.classList.toggle('stat-min'); }); })();
  (function () { var b = document.createElement('button'); b.type = 'button'; b.id = 'selX'; b.textContent = '✕ 닫기'; b.addEventListener('click', function () { selUnit = null; if (fight) fight.sel = null; updSelClass(); renderAll(); }); document.body.appendChild(b); })();
  function renderInfoPanel() {
    if (isLandscapePhone() && !document.body.classList.contains('spec')) document.body.classList.toggle('side-open', !!(typeof selUnit!=='undefined' && selUnit));
    var uiEl = document.getElementById('unitInfo');
    var su = selUnit ? (selUnit.loc === 'peek' ? (G.peek && G.peek.board || [])[selUnit.idx] : selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : null, isPrev = false;
    if (selUnit && selUnit.loc === 'peek' && !G.peek) { selUnit = null; su = null; }
    var isPeekU = !!(su && selUnit && selUnit.loc === 'peek');
    if (!su && G._prev) { su = G._prev; isPrev = true; }
    var oldSide = document.getElementById('unitSideTip');
    if (fight && !fight.specNames && (fight.sel || !su)) { if (oldSide) oldSide.remove(); renderFightInfo(); }
    else if (!su) {
      if (oldSide) oldSide.remove();
      uiEl.innerHTML = (G.lastStats ? statsHtml(G.lastStats, '📊 지난 전투 통계') : '') + '<div class="os-uinfo-empty">유닛을 탭하면 상세 정보가 나와요. 끌어서 옮기고, 상점 쪽에 놓으면 판매돼요.</div>';
    } else {
      var st = unitStats(su.name, su.star), ss = SUB_MAP[su.name] || { group: '교양', ai: false };
      var gm = GROUP_META[ss.group] || {};
      var rl = roleOf(su.name), tgs = [], mainG = ss.sub || (ss.teacher ? ss.grp : '') || ss.group;
      if (ss.teacher) { if (ss.grp) tgs.push(ss.grp); (ss.tags || []).forEach(function (t) { if (tgs.indexOf(t) < 0) tgs.push(t); }); }
      else { tgs.push(mainG); if (ss.sub && ss.group !== ss.sub && GROUP_META[ss.group] && ss.group !== '사회' && ss.group !== '과학') tgs.push(ss.group); if (ss.ai) tgs.push('AI'); (ss.tags || []).forEach(function (t) { if (tgs.indexOf(t) < 0) tgs.push(t); }); }
      var chips = tgs.map(function (t) { var gmx = GROUP_META[t]; return '<span class="os-chip">' + (gmx ? gmx.ico : (t === 'AI' ? '🤖' : '')) + ' ' + t + '</span>'; }).join('');
      var extra = ss.teacher ? '<div class="os-uinfo-sub">' + [ss.pos, ss.cls ? ss.cls + ' 담임' : '', ss.subj, ss.duty].filter(Boolean).join(' · ') + '</div>' : '';
      var cardHtml = '<div class="os-uinfo-card">' +
        '<div class="os-uinfo-top"><b>' + su.name + ' <span style="color:#fbbf24">' + '★'.repeat(su.star) + '</span></b><span>💰' + st.cost + '</span></div>' +
        (rl ? '<div class="os-role">' + rl.ico + ' <b>' + rl.txt + '</b></div>' : '') +
        '<div class="os-chips">' + chips + '</div>' + extra +
        '<div class="os-uinfo-stats">' +
        '<span>❤️ 체력 ' + st.hp + '</span><span>⚔️ 공격 ' + st.atk + '</span>' +
        '<span>⚡ 공속 ' + st.aspd + '</span><span>🎯 사거리 ' + st.range + '칸</span>' +
        '<span title="받는 피해 = 100 / (100 + 방어력)">🛡 방어 ' + Math.round(st.def || 20) + ' (-' + Math.round(100 - 10000 / (100 + (st.def || 20))) + '%)</span>' +
        '<span title="기본 치명타 피해 150%">💥 치명 ' + Math.round((st.crit || 0.2) * 100) + '%</span>' +
        '</div>' +
        '<div style="font-size:12px;color:#7dd3fc">스킬: <b>' + (gm.skill || '집중') + '</b> — ' + (SKILL_DESC[ss.group] || '') + '</div>' +
        (su.items && su.items.length ? '<div class="os-eq">' + su.items.map(function (k, qi) { return '<button type="button" class="os-eqb" data-i="' + qi + '" title="' + ITEMS[k].desc + ' (눌러서 빼기)">🧲 ' + ITEMS[k].ico + ' ' + ITEMS[k].name + ' ✕</button>'; }).join('') + '</div>' : '') +
        (isPeekU ? '<div class="os-uinfo-empty">👀 ' + esc(G.peek.name) + ' 님의 챔피언</div></div>' : isPrev ? '<div class="os-uinfo-empty">👀 미리보기 — 눌러서 사면 내 것이 돼요</div></div>' : '<button id="btnSell" class="os-sell" type="button">💰 판매 (+' + sellValue(su) + '학점)</button></div>');
      uiEl.innerHTML = cardHtml;
      Array.prototype.forEach.call(uiEl.querySelectorAll('.os-eqb'), function (b) { b.addEventListener('click', function () { unequipItem(su, Number(b.dataset.i)); }); });
      var bsl = document.getElementById('btnSell'); if (bsl) bsl.addEventListener('click', sellSelected);
      if (oldSide) oldSide.remove();
      var ust = document.createElement('div'); ust.id = 'unitSideTip';
      ust.innerHTML = '<div class="ust-bar"><span>📋 유닛 상세</span><button type="button" class="ust-x" aria-label="닫기">✕ 닫기</button></div>' + cardHtml.replace('id="btnSell"', 'id="btnSellSide"');
      ust.querySelector('.ust-x').addEventListener('click', function () { selUnit = null; G._prev = null; ust.remove(); updSelClass(); renderAll(); });
      Array.prototype.forEach.call(ust.querySelectorAll('.os-eqb'), function (b) { b.addEventListener('click', function () { unequipItem(su, Number(b.dataset.i)); }); });
      var bss = ust.querySelector('#btnSellSide'); if (bss) bss.addEventListener('click', sellSelected);
      document.body.appendChild(ust);
    }
  }
  var synHoverNames = null, synHoverT = null;
  function setSynHover(sy, autoClear) {
    if (synHoverT) { clearTimeout(synHoverT); synHoverT = null; }
    if (!sy) { synHoverNames = null; return; }
    var m = {};
    (sy.mem || []).forEach(function (nm) { m[nm] = true; });
    if (sy.key && G && G.bench) G.bench.forEach(function (u) { if (u && attrsOf(u.name).indexOf(sy.key) >= 0) m[u.name] = true; });
    synHoverNames = m;
    if (autoClear) synHoverT = setTimeout(function () { synHoverNames = null; synHoverT = null; }, 3000);
  }
  function itemRecipesHtml(ik) {
    var it = ITEMS[ik]; if (!it || !it.base) return '';
    var bag = {};
    (G.items || []).forEach(function (x, i) { if (i !== selItemIdx) bag[x] = (bag[x] || 0) + 1; });
    var rows = [];
    BASE_ITEMS.forEach(function (b) {
      var ck = combineItems(ik, b), ci = ck && ITEMS[ck], bi = ITEMS[b];
      if (!ci || !bi) return;
      var has = bag[b] > 0;
      rows.push({ has: has, html: '<span class="it-rec' + (has ? ' has' : '') + '" title="' + esc(ci.desc) + '">' + (has ? '✨ ' : '') + '+' + bi.ico + ' → ' + ci.ico + ' <b>' + esc(ci.name) + '</b></span>' });
    });
    rows.sort(function (a, b) { return (b.has ? 1 : 0) - (a.has ? 1 : 0); });
    return rows.length ? '<div class="it-recs">' + rows.map(function (r) { return r.html; }).join('') + '</div>' : '';
  }
  // ---- 전투 통계 · 전투 중 유닛 정보 ----
  var statMode = 'd';   // 전투 통계 기준: d 딜량 · t 받은 피해 · h 회복
  function statsHtml(list, title) {
    var M = { d: ['⚔ 딜량', 'd'], t: ['🛡 받은 피해', 't'], h: ['💚 회복', 'h'] }, k = M[statMode] ? statMode : 'd';
    var mx = 1, tot = [0, 0]; list.forEach(function (u) { mx = Math.max(mx, u[k] || 0); tot[u.mine ? 0 : 1] += u[k] || 0; });
    var sum = Math.max(1, tot[0] + tot[1]);
    function grp(mine, lab) {
      var g = list.filter(function (u) { return !!u.mine === mine; }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0) || (b.alive ? 1 : 0) - (a.alive ? 1 : 0); });
      if (!g.length) return '';
      return '<div class="os-st-g ' + (mine ? 'me' : 'foe') + '"><b>' + lab + '</b><small>' + Math.round(tot[mine ? 0 : 1]) + '</small></div>' + g.map(function (u) {
        var sg = (SUB_MAP[u.name] || {}).group || '교양', v = Math.round(u[k] || 0);
        return '<div class="os-st-r ' + (mine ? 'me' : 'foe') + (u.alive ? '' : ' dead') + '"><img class="st-ic" alt="" src="' + Sprites.url(u.name, sg) + '"><span class="st-n">' + esc(u.name) + (u.star > 1 ? '<u>★' + u.star + '</u>' : '') + '</span><span class="st-b"><i style="width:' + Math.round((u[k] || 0) / mx * 100) + '%"></i></span><span class="st-v">' + (u.alive ? '' : '✖ ') + v + '</span></div>';
      }).join('');
    }
    return '<div class="os-stats"><div class="os-st-h">' + title + '</div>' +
      '<div class="st-tabs">' + Object.keys(M).map(function (m) { return '<button type="button" data-sm="' + m + '" class="' + (m === k ? 'on' : '') + '">' + M[m][0] + '</button>'; }).join('') + '</div>' +
      '<div class="st-vs"><i class="me" style="width:' + Math.round(tot[0] / sum * 100) + '%"></i><i class="foe" style="width:' + Math.round(tot[1] / sum * 100) + '%"></i></div>' +
      '<div class="st-list">' + grp(true, '우리 팀') + grp(false, '상대 팀') + '</div></div>';
  }
  (function () { var ui = document.getElementById('unitInfo'); if (ui) ui.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-sm]'); if (!b) return; statMode = b.dataset.sm; if (fight) renderFightInfo(); else if (G) renderAll(); }); })();
  function fightUnitAt(e) {
    if (window.Arena3D && window.Arena3D.fightUnitAt) return window.Arena3D.fightUnitAt(e, fight);
    if (!fight) return null;
    var rect = cv.getBoundingClientRect(), x = (e.clientX - rect.left) * (LW / rect.width), y = (e.clientY - rect.top) * (LH / rect.height), best = null, bd = 1e9;
    fight.units.forEach(function (u) {
      if (!u.alive) return;
      var p0 = fpos(u), q = scr(p0.x, p0.y), rad = q.w * 0.36, dx = x - q.x, dy = y - (q.y - rad * 0.9), d = dx * dx + dy * dy;
      if (d < rad * rad * 2.2 && d < bd) { bd = d; best = u; }
    });
    return best;
  }
  var liveDpsCollapsed = false;
  function renderLiveDps() {
    var el = document.getElementById('liveDps'); if (!el) return;
    if (!fight || !fight.units || !fight.units.length || fight.specNames) { el.hidden = true; return; }
    var M = { d: ['⚔ 딜량', 'dmgDone'], t: ['🛡 탱킹', 'dmgTaken'], h: ['💚 회복', 'healDone'] };
    var cfg = M[statMode] || M.d, fld = cfg[1];
    var list = fight.units.slice().sort(function (a, b) { return (b[fld] || 0) - (a[fld] || 0); }).slice(0, 4);
    var mx = Math.max(1, list[0] ? (list[0][fld] || 0) : 1);
    el.hidden = false;
    var ldHtml = '<div class="ld-h"><button type="button" class="ld-mode" data-ld="mode">' + cfg[0] + '</button><button type="button" class="ld-tog" data-ld="tog">' + (liveDpsCollapsed ? '▾' : '▴') + '</button></div>' +
      (liveDpsCollapsed ? '' : '<div class="ld-rows">' + list.map(function (u) {
        var v = Math.round(u[fld] || 0), pct = Math.min(100, Math.round(v / mx * 100));
        return '<div class="ld-r ' + (u.mine ? 'me' : 'foe') + (u.alive ? '' : ' dead') + '"><span class="ld-n">' + esc(u.name) + (u.star > 1 ? '★' + u.star : '') + '</span><span class="ld-b"><i style="width:' + pct + '%"></i></span><span class="ld-v">' + v + '</span></div>';
      }).join('') + '</div>');
    if (el._lastHtml !== ldHtml) { el._lastHtml = ldHtml; el.innerHTML = ldHtml; }
  }
  (function () {
    var ld = document.getElementById('liveDps');
    if (!ld) return;
    ld.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ld]');
      if (!b) return;
      if (b.dataset.ld === 'tog') liveDpsCollapsed = !liveDpsCollapsed;
      else statMode = statMode === 'd' ? 't' : statMode === 't' ? 'h' : 'd';
      if (fight) renderFightInfo();
    });
  })();
  function syncSpeedBtn() {
    var b = document.getElementById('btnSpeed'); if (!b) return;
    if (G && G.pvp) speedMul = 1;
    var show = !!(fight && !G.pvp && !fight.specNames);
    b.hidden = !show;
    if (show) { b.textContent = '⚡ ' + speedMul + '×'; b.classList.toggle('on', speedMul > 1); }
  }
  function renderFightInfo() {
    syncSpeedBtn();
    renderLiveDps();
    var uiEl = document.getElementById('unitInfo'); if (!uiEl || !fight || fight.specNames) return;
    var u = fight.sel && fight.units.indexOf(fight.sel) >= 0 ? fight.sel : null;
    if (!u) { fight.sel = null; var eh = statsHtml(fight.units.map(function (x) { return { name: x.name, star: x.star, mine: !!x.mine, d: x.dmgDone, t: x.dmgTaken, h: x.healDone, alive: x.alive }; }), '📊 실시간 전투 통계') + '<div class="os-uinfo-empty" style="margin-top:6px">전투 중에도 유닛을 누르면 정보가 나와요.</div>'; if (uiEl._lastHtml !== eh) { uiEl._lastHtml = eh; uiEl.innerHTML = eh; } return; }
    var ss = SUB_MAP[u.name] || {}, rl = roleOf(u.name), gm = GROUP_META[u.group] || {}, hpP = Math.max(0, Math.round(u.hp / u.maxHp * 100));
    var fh = '<div class="os-uinfo-card"><div class="os-uinfo-top"><b>' + (u.mine ? '🟦 ' : '🟥 ') + esc(u.name) + ' <span style="color:#fbbf24">' + '★'.repeat(u.star) + '</span></b><span>💰' + u.cost + '</span></div>' +
      (rl ? '<div class="os-role">' + rl.ico + ' <b>' + rl.txt + '</b></div>' : '') +
      '<div class="os-hpbar"><i style="width:' + hpP + '%"></i><em>❤ ' + Math.max(0, Math.round(u.hp)) + ' / ' + u.maxHp + (u.shield > 0 ? ' · 🛡' + Math.round(u.shield) : '') + '</em></div>' +
      '<div class="os-uinfo-stats"><span>⚔️ 공격 ' + u.atk + '</span><span>⚡ 공속 ' + (Math.round(u.aspd * 100) / 100) + '</span><span>🎯 사거리 ' + u.range + '</span><span>🛡 방어 ' + Math.round(u.def) + '</span><span>💥 치명 ' + Math.round(u.crit * 100) + '%</span><span>🔷 마나 ' + Math.round(u.mana) + '/100</span></div>' +
      '<div class="os-uinfo-stats"><span>⚔ 딜량 ' + Math.round(u.dmgDone || 0) + '</span><span>🛡 받은 피해 ' + Math.round(u.dmgTaken || 0) + '</span><span>💚 회복 ' + Math.round(u.healDone || 0) + '</span></div>' +
      '<div style="font-size:12px;color:#2563eb">스킬: <b>' + (gm.skill || '집중') + '</b> — ' + (SKILL_DESC[u.group] || '') + '</div>' +
      (u.items && u.items.length ? '<div class="os-eq">' + u.items.map(function (k) { return '<span class="os-eqb" title="' + ITEMS[k].desc + '">' + ITEMS[k].ico + ' ' + ITEMS[k].name + '</span>'; }).join('') + '</div>' : '') +
      '<button type="button" class="os-sell" id="btnStatBack">📊 통계 보기</button></div>';
    if (uiEl._lastHtml !== fh) { uiEl._lastHtml = fh; uiEl.innerHTML = fh; }
    var bk = document.getElementById('btnStatBack'); if (bk) bk.addEventListener('click', function () { fight.sel = null; renderFightInfo(); });
  }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); if (!G || G.finished || G.peek || !window.Arena3D || !Arena3D.groundAt) return; var gp = Arena3D.groundAt(e); if (gp) petGo(gp.wx, gp.wz); });   // 우클릭 = 이동(롤체)
  cv.addEventListener('pointerdown', function (e) {
    if (G.peek && !G.finished && !fight) {   // 친구 판 구경: 챔피언을 누르면 정보, 빈 곳이면 닫기
      var pt = targetAt(e);
      if (pt && pt.loc === 'peek') { selUnit = { loc: 'peek', idx: pt.idx }; if (window.Sfx26) Sfx26.play('equip'); renderAll(); }
      else if (selUnit) { selUnit = null; var us2 = document.getElementById('unitSideTip'); if (us2) us2.remove(); updSelClass(); renderAll(); }
      return;
    }
    if (G.finished || G.peek) return;
    if (!fight && G.orbs && G.orbs.length) {
      if (window.Arena3D && window.Arena3D.orbAt) { var oi3 = window.Arena3D.orbAt(e, G.orbs); if (oi3 >= 0) { var ow3 = orbWorld(G.orbs[oi3]); petGo(ow3.x, ow3.z, G.orbs[oi3]); return; } }
      else { var orc = cv.getBoundingClientRect(), ox = (e.clientX - orc.left) * (LW / orc.width), oy = (e.clientY - orc.top) * (LH / orc.height); for (var oi = 0; oi < G.orbs.length; oi++) { var oq = proj(G.orbs[oi].gx, G.orbs[oi].gy), orr = Math.max(14, oq.w * 0.5), odx = ox - oq.x, ody = oy - (oq.y - orr * 0.5); if (odx * odx + ody * ody < orr * orr * 1.7) { collectOrb(oi); return; } } }
    }
    if (selItemIdx >= 0) { var te = targetAt(e), ue = te && unitAt(te); if (ue) { equipItem(ue); return; } }
    if (fight && !fight.specNames) { var fu = fightUnitAt(e); if (fu) { fight.sel = fu; selUnit = null; if (window.Sfx26) Sfx26.play('equip'); renderFightInfo(); return; } }
    var t = targetAt(e);
    if (!t || !unitAt(t)) {   // 빈 땅·허공을 누르면 열려 있던 유닛 설명/선택을 닫음, 아무것도 안 열려 있으면 레전드가 그곳으로 이동
      if (!fight && !G.peek && selUnit && selUnit.loc !== 'peek' && t && !unitAt(t)) { moveUnit(selUnit, t); selUnit = null; saveState(); renderAll(); return; }
      if (selItemIdx >= 0) { selItemIdx = -1; renderAll(); return; }
      if (fight && fight.sel) { fight.sel = null; updSelClass(); renderFightInfo(); }
      else if (selUnit) { selUnit = null; G._prev = null; var us = document.getElementById('unitSideTip'); if (us) us.remove(); updSelClass(); renderAll(); }
      else if (window.Arena3D && Arena3D.groundAt) { var gp = Arena3D.groundAt(e); if (gp) petGo(gp.wx, gp.wz); }
      return;
    }
    var u = unitAt(t);
    if (fight) {
      if (t.loc === 'bench' && u) { selUnit = { loc: 'bench', idx: t.idx, id: u.id }; renderAll(); }
      return;
    }
    if (u) { selUnit = t.loc === 'board' ? { loc: 'board', idx: G.board.indexOf(u), r: t.r, c: t.c, id: u.id } : { loc: 'bench', idx: t.idx, id: u.id }; dragBind('unit', { loc: selUnit.loc, idx: selUnit.idx, r: selUnit.r, c: selUnit.c, id: u.id }, e, u); renderAll(); }   // 탭=정보 보기, 끌기=이동
  });
  // ---- 드래그로 옮기기: 유닛(필드↔대기석 이동·교체) · 아이템(유닛에 끌어 장착, 아이템끼리 합성) · 상점 카드(끌어서 사고 바로 배치) · 유닛을 상점 쪽으로 끌면 판매 ----
  var DRAG = null, dragSuppress = false, dragGhost = null;
  function dragBind(kind, data, e, unit, extra) {
    if (e.button) return;
    DRAG = { kind: kind, data: data, unit: unit || null, extra: extra || null, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false };
  }
  function dragBegin() {
    DRAG.moved = true; document.body.classList.add('dragging', 'drag-' + DRAG.kind);
    var g = document.createElement('div'); g.id = 'dragGhost';
    if (DRAG.kind === 'item') g.innerHTML = '<span class="dg-ico">' + ITEMS[G.items[DRAG.data]].ico + '</span>';
    else if (DRAG.kind === 'magnet') g.innerHTML = '<span class="dg-ico">🧲</span>';
    else if (DRAG.kind === 'reforge') g.innerHTML = '<span class="dg-ico">🔧</span>';
    else {
      var nm = DRAG.kind === 'card' ? G.shop[DRAG.data].name : DRAG.unit.name, sg = SUB_MAP[nm] ? SUB_MAP[nm].group : '교양';
      g.innerHTML = '<img alt="" src="' + Sprites.url(nm, sg) + '">' + (DRAG.unit ? '<b>' + '★'.repeat(DRAG.unit.star || 1) + '</b>' : '');
    }
    document.body.appendChild(g); dragGhost = g; if (DRAG.kind === 'unit' || DRAG.kind === 'card') selItemIdx = -1;
    if (DRAG.kind === 'unit' && DRAG.unit) {
      var sw = document.querySelector('.os-shop-wrap');
      if (sw) sw.dataset.sellLabel = '💰 +' + sellValue(DRAG.unit) + ' 학점 판매 · 여기에 놓으세요';
    }
    if (window.Sfx26) Sfx26.play('equip');
  }
  function dragOverSell(x, y) { var el = document.elementFromPoint(x, y); return !!(el && el.closest && el.closest('.os-shop-wrap')); }
  function dragEnd(commit) {
    var d = DRAG; DRAG = null; hoverCell = null;
    var sw = document.querySelector('.os-shop-wrap'); if (sw) delete sw.dataset.sellLabel;
    document.body.classList.remove('dragging', 'drag-unit', 'drag-item', 'drag-card', 'drag-sell'); if (dragGhost) { dragGhost.remove(); dragGhost = null; }
    if (!d || !d.moved) return;
    dragSuppress = true; setTimeout(function () { dragSuppress = false; }, 120);
    if (!commit || fight && d.kind !== 'item' && d.kind !== 'card' || G.finished) { renderAll(); return; }
    var e = { clientX: d.x, clientY: d.y }, t = targetAt(e);
    if (d.kind === 'unit') {
      if (dragOverSell(d.x, d.y)) { selUnit = d.data; sellSelected(); return; }
      if (t && !sameT(d.data, t)) { moveUnit(d.data, t); selUnit = null; }
      saveState(); renderAll();
    } else if (d.kind === 'item') {
      var el = document.elementFromPoint(d.x, d.y), tgt = el && el.closest ? el.closest('.os-it') : null;
      if (tgt && tgt.dataset.idx !== undefined && Number(tgt.dataset.idx) !== d.data) {
        var o = Number(tgt.dataset.idx), cb = combineItems(G.items[d.data], G.items[o]);
        if (cb) { var hi = Math.max(d.data, o), lo = Math.min(d.data, o); G.items.splice(hi, 1); G.items.splice(lo, 1); G.items.push(cb); selItemIdx = -1; if (window.Sfx26) Sfx26.play('equip'); saveState(); renderAll(); return; }
      }
      var u = t && unitAt(t); if (u) { selItemIdx = d.data; equipItem(u); } else { selItemIdx = -1; renderAll(); }
    } else if (d.kind === 'magnet') {
      var mu = t && unitAt(t);
      if (mu && mu.items && mu.items.length && G.magnets > 0) {
        G.magnets--;
        while (mu.items.length) G.items.push(mu.items.pop());
        if (window.Sfx26) Sfx26.play('equip');
        saveState(); renderAll();
      } else if (mu && (!mu.items || !mu.items.length)) {
        gToast('<b>🧲 장착된 아이템이 없어요</b>', '', 2500);
      }
    } else if (d.kind === 'reforge') {
      function rerollKey(k) {
        var it0 = ITEMS[k]; if (!it0) return k;
        var pool = it0.combo ? COMBO_ITEMS : BASE_ITEMS;
        var cands = pool.filter(function (x) { return x !== k; });
        return cands.length ? cands[Math.floor(Math.random() * cands.length)] : k;
      }
      var elR = document.elementFromPoint(d.x, d.y), itElR = elR && elR.closest ? elR.closest('.os-it') : null;
      if (itElR && itElR.dataset.idx !== undefined && G.reforgers > 0) {
        var rIdx = Number(itElR.dataset.idx), oldK = G.items[rIdx], newK = rerollKey(oldK);
        if (oldK && newK !== oldK) { G.reforgers--; G.items[rIdx] = newK; if (window.Sfx26) Sfx26.play('merge2'); gToast('<b>🔧 재조합 완료!</b> ' + ITEMS[newK].ico + ' ' + ITEMS[newK].name, 'syn', 2600); saveState(); renderAll(); }
      } else {
        var ru = t && unitAt(t);
        if (ru && ru.items && ru.items.length && G.reforgers > 0) {
          G.reforgers--;
          ru.items = ru.items.map(rerollKey);
          if (window.Sfx26) Sfx26.play('merge2');
          gToast('<b>🔧 재조합 완료!</b> ' + ru.items.map(function (x) { return ITEMS[x] ? ITEMS[x].ico : ''; }).join(' '), 'syn', 2600);
          saveState(); renderAll();
        } else if (ru && (!ru.items || !ru.items.length)) {
          gToast('<b>🔧 장착된 아이템이 없어요</b>', '', 2500);
        }
      }
    } else if (d.kind === 'card') {
      if (t) buyAndPlace(d.data, t); else renderAll();
    }
  }
  function buyAndPlace(i, t) {
    var before = {}; G.bench.forEach(function (u) { if (u) before[u.id] = 1; });
    var gold0 = G.gold; buySlot(i); if (G.gold === gold0) return;
    var idx = -1; G.bench.forEach(function (u, k) { if (u && !before[u.id]) idx = k; });
    if (idx >= 0) { moveUnit({ loc: 'bench', idx: idx }, t); saveState(); renderAll(); }
  }
  var _orbTipT = 0;
  window.addEventListener('pointermove', function (e) {   // 구슬 위에 마우스를 올리면 내용을 알려줌
    if (e.target !== cv || !G || fight || !G.orbs || !G.orbs.length || !window.Arena3D || !Arena3D.orbAt) { if (cv.title) cv.title = ''; return; }
    var nw = performance.now(); if (nw - _orbTipT < 80) return; _orbTipT = nw;
    var oi = Arena3D.orbAt(e, G.orbs), o = oi >= 0 ? G.orbs[oi] : null;
    cv.title = o ? (o.k === 'gold' ? '💰 학점 +' + o.v : o.k === 'xp' ? '📈 경험치 +' + o.v : o.k === 'mag' ? '🧲 자석 제거기' : (o.big ? '🏺 유물 구슬' : '🎁 아이템 구슬')) : '';
    cv.style.cursor = o ? 'pointer' : '';
  });
  window.addEventListener('pointermove', function (e) {
    if (!DRAG) return;
    DRAG.x = e.clientX; DRAG.y = e.clientY;
    if (!DRAG.moved && Math.hypot(e.clientX - DRAG.sx, e.clientY - DRAG.sy) > 8) { if (fight && DRAG.kind === 'unit') { DRAG = null; return; } dragBegin(); }
    if (!DRAG.moved) return;
    if (e.cancelable) e.preventDefault();
    var dx = e.clientX - (DRAG.lx != null ? DRAG.lx : e.clientX); DRAG.lx = e.clientX;
    var tilt = Math.max(-12, Math.min(12, dx * 0.9));
    dragGhost.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%,-62%) scale(1.15) rotate(' + tilt.toFixed(1) + 'deg)';
    hoverCell = DRAG.kind === 'item' ? null : targetAt(e);
    document.body.classList.toggle('drag-sell', DRAG.kind === 'unit' && dragOverSell(e.clientX, e.clientY));
  }, { passive: false });
  window.addEventListener('pointerup', function () { dragEnd(true); });
  window.addEventListener('pointercancel', function () { dragEnd(false); });
  document.addEventListener('click', function (e) { if (dragSuppress) { e.stopPropagation(); e.preventDefault(); } }, true);

  // 🧲 자석제거기: 장착한 아이템을 다시 빼서 가방으로
  function unequipItem(u, qi) {
    if (G.peek) return;
    if (fight || G.finished || !u || !u.items || !u.items[qi]) return;
    if (!(G.magnets > 0)) { gToast('<b>🧲 자석 제거기가 없어요</b><br><small>몬스터 구슬·캐러셀·승리 보상으로 얻어요</small>', '', 3000); return; }
    G.magnets--;
    var ik = u.items.splice(qi, 1)[0]; G.items.push(ik);
    if (window.Sfx26) Sfx26.play('equip'); saveState(); renderAll();
  }
  var _itClick = { idx: -1, t: 0 };
  function quickEquip(idx) {   // 더블클릭: 선택한 유닛에, 없으면 아이템이 가장 적은 필드 유닛에 바로 장착
    if (G.finished || G.peek) return;
    var ik = G.items[idx]; if (!ik) return;
    var su = selUnit ? (selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : null, cands = [];
    if (su && !(fight && selUnit.loc === 'bench')) cands.push(su);
    else {
      G.board.slice().sort(function (a, b) { return (a.items || []).length - (b.items || []).length; }).forEach(function (c) { cands.push(c); });
      if (!fight) G.bench.forEach(function (c) { if (c) cands.push(c); });
    }
    var t = cands.filter(function (c) { var its = c.items || []; return its.length < 3 || its.some(function (x) { return combineItems(ik, x); }); })[0];
    if (!t) { selItemIdx = -1; gToast('<b>장착할 수 있는 유닛이 없어요</b><br><small>유닛 하나에 아이템은 최대 3개예요</small>', '', 2200); renderAll(); return; }
    var before = G.items.length, nm = ITEMS[ik] ? ITEMS[ik].name : '아이템';
    selItemIdx = idx; equipItem(t);
    if (G.items.length < before) { try { gToast('🎒 <b>' + esc(nm) + '</b> → ' + esc(t.name) + ' 장착!' + (G.bench.indexOf(t) >= 0 ? '<br><small>벤치에 있는 유닛이에요</small>' : ''), 'syn', 1800); } catch (e) {} }
  }
  function equipItem(u) {
    if (selItemIdx < 0 || !u) return;
    if (!u.items) u.items = [];
    var ik0 = G.items[selItemIdx], merged = false;
    for (var q = 0; q < u.items.length; q++) { var cb = combineItems(ik0, u.items[q]); if (cb) { u.items[q] = cb; merged = true; break; } }
    if (!merged && u.items.length >= 3) return;
    var ik = G.items.splice(selItemIdx, 1)[0];
    if (!merged) u.items.push(ik);
    selItemIdx = -1;
    if (fight) liveEquip(u, ik, merged);
    if (window.Sfx26) Sfx26.play('equip');
    saveState(); renderAll();
  }
  // 전투 중 장착: 몬스터/AI 전투는 바로 적용. 사람과 맞붙는 전투(락스텝)는 결과가 어긋나므로 다음 라운드부터. (🧲 빼기는 전투 중 불가)
  function liveEquip(u, ik, merged) {
    if (!fight || fight.specNames) return;
    var cu = fight.units.filter(function (c) { return c.team === fight.myTeam && c.alive && (c.uid === u.id || (c.uid == null && c.name === u.name)); })[0];
    if (!cu) return;
    if (fight.oppN || merged) { pop(cu, '다음 라운드부터', '#fde68a', false); return; }
    var it = ITEMS[ik], m = it && it.m || {};
    if (m.atk) cu.atk = Math.round(cu.atk * (1 + m.atk));
    if (m.hp) { var f = 1 + m.hp; cu.maxHp = Math.round(cu.maxHp * f); cu.hp = Math.round(cu.hp * f); }
    if (m.aspd) cu.aspd *= 1 + m.aspd; if (m.crit) cu.crit = Math.min(0.95, cu.crit + m.crit); if (m.cd) cu.critDmg += m.cd;
    if (m.def) cu.def += m.def; if (m.shield) cu.shield += m.shield; if (m.range) cu.range += m.range; if (m.ls) cu.lifesteal += m.ls;
    if (m.regen) cu.regen += m.regen; if (m.skill) cu.skillMul += m.skill; if (m.mana) cu.manaRate += m.mana;
    if (it.ps) Object.keys(it.ps).forEach(function (pk) { cu.ps[pk] = (cu.ps[pk] || 0) + it.ps[pk]; });
    if (cu.ps.dr) cu.dr = Math.min(0.35, cu.ps.dr);
    cu.items = (cu.items || []).concat(ik);
    pop(cu, '🎒 ' + it.name + '!', '#fbbf24', true); ring(cu.x, cu.y, 0.9, '#fbbf24', 0.4);
  }

  // ---- UI 렌더링 ----
  var sideTipTimer = null;
  function hideSideTip() { var el = document.getElementById('sideTip'); if (el) el.remove(); if (sideTipTimer) { clearTimeout(sideTipTimer); sideTipTimer = null; } }
  function showSideTip(title, body, meta) {
    hideSideTip();
    var d = document.createElement('div'); d.id = 'sideTip';
    d.innerHTML = '<div class="st-h"><span>' + title + '</span><button type="button" class="st-x" aria-label="닫기">✕</button></div>' +
      '<div class="st-sub">' + body + '</div>' + (meta ? '<div class="st-meta">' + meta + '</div>' : '');
    d.querySelector('.st-x').addEventListener('click', hideSideTip);
    document.body.appendChild(d);
    sideTipTimer = setTimeout(hideSideTip, 8000);
  }
  function renderAugRow() {   // 고른 증강을 상단 HUD 아래에 작은 아이콘 줄로 보여준다 (눌러 보면 설명)
    var row = document.getElementById('augRow');
    if (!row) { row = document.createElement('div'); row.id = 'augRow'; document.body.appendChild(row); }
    var list = (G && G.augList) || [];
    var key = list.join(',');
    if (row._k === key) return; row._k = key;
    row.hidden = !list.length;
    row.innerHTML = list.map(function (k) { var a = AUGS.filter(function (x) { return x.k === k; })[0]; return a ? '<span class="ar t' + a.t + '" title="' + esc(a.name + ' — ' + a.desc) + '">' + a.ico + '</span>' : ''; }).join('');
  }
  var _prevGold = null, _prevHp = null, _prevLv = null;
  function bumpEl(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function renderAll() {
    syncSpeedBtn();
    renderLiveDps();
    renderAugRow();
    syncSel();
    document.getElementById('seedBadge').textContent = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    var hpEl = document.getElementById('hudHp'); hpEl.textContent = G.hp;
    if (_prevHp !== null && G.hp !== _prevHp) bumpEl(hpEl, G.hp < _prevHp ? 'hud-hurt' : 'hud-heal');
    _prevHp = G.hp;
    document.getElementById('hudSem').textContent = rdLabel(G.sem, G.round);
    document.getElementById('hudRound').textContent = (isPveRd(G.sem, G.round) ? (G.sem >= 1 ? '몬스터 보스' : '몬스터') : '대전') + ' (' + (gidx(G.sem, G.round) + 1) + '/' + TOTAL_RDS + ')';
    var gdEl = document.getElementById('hudGold'); gdEl.textContent = G.gold;
    if (_prevGold !== null && G.gold !== _prevGold) bumpEl(gdEl, G.gold > _prevGold ? 'hud-up' : 'hud-dn');
    _prevGold = G.gold;
    document.getElementById('hudInt').textContent = '+' + interestOf();
    var ip = document.getElementById('intPips'); if (ip) { var iv = interestOf(), capv = G.interestCap || 5, hh = ''; for (var q = 0; q < capv; q++) hh += '<i' + (q < iv ? ' class="on"' : '') + '></i>'; ip.innerHTML = hh; }
    var stb = document.getElementById('statBox'); if (stb) { var svv = G.streak || 0; stb.innerHTML = '<div><span>전적</span><b>' + (G.wins || 0) + '승 ' + (G.losses || 0) + '패</b></div><div><span>연속</span><b class="' + (svv > 0 ? 'w' : svv < 0 ? 'l' : '') + '">' + (svv > 0 ? '🔥 ' + svv + '연승' : svv < 0 ? '💧 ' + (-svv) + '연패' : '-') + '</b></div><div><span>체력</span><b>❤ ' + G.hp + '</b></div><div><span>이자</span><b>💰 +' + interestOf() + ' / ' + Math.min(8, G.interestCap || 5) + '</b></div>'; }
    var curInt = interestOf(), maxInt = Math.min(8, G.interestCap || 5), nextNeed = curInt < maxInt ? (curInt + 1) * 10 - G.gold : 0;
    var gp = document.querySelector('.sh-gold'); if (gp) { gp.classList.toggle('near-int', nextNeed > 0 && nextNeed <= 3); gp.title = '다음 라운드 수입: 기본 5 + 이자 ' + curInt + ' (10골드마다 +1, 최대 ' + (G.interestCap || 5) + ') + 연승/연패 ' + streakGold() + (nextNeed > 0 && nextNeed <= 3 ? ' · ' + nextNeed + '학점 더 모으면 이자 +' + (curInt + 1) + '!' : ''); }
    var sk = document.getElementById('hudStreak'); if (sk) { var sv = G.streak || 0; sk.hidden = Math.abs(sv) < 2; sk.className = 'sh-streak ' + (sv > 0 ? 'win' : 'lose'); sk.textContent = sv > 0 ? '🔥 ' + sv + '연승 +' + streakGold() : '💧 ' + (-sv) + '연패 +' + streakGold(); sk.title = '연승/연패 보너스: 2~3 +1 · 4 +2 · 5이상 +3 골드'; }
    var curLv = lvOf();
    document.getElementById('hudPop').textContent = 'Lv' + curLv + ' · ' + G.board.length + '/' + popCap();
    if (!G.pvp) { var bf = document.getElementById('btnFight'); bf.textContent = '⚔️ 전투 시작'; bf.disabled = !!fight || G.finished; }
    var xl = document.getElementById('hudLv'); if (xl) { xl.textContent = 'Lv' + curLv; var need = XP_NEED[curLv] || 1; document.getElementById('xpFill').style.width = (curLv >= 9 ? 100 : Math.min(100, (G.xp || 0) / need * 100)) + '%'; document.getElementById('xpTxt').textContent = curLv >= 9 ? 'MAX' : (G.xp || 0) + '/' + need; }
    if (_prevLv !== null && curLv > _prevLv) { bumpEl(xl, 'hud-lvup'); bumpEl(document.getElementById('hudPop'), 'hud-lvup'); }
    _prevLv = curLv;
    var bx = document.getElementById('btnXp');
    if (bx) { bx.innerHTML = lvOf() >= 9 ? '📈 MAX' : '📈 경험치<br><small>4학점</small>'; bx.disabled = G.finished || lvOf() >= 9 || G.gold < 4; }
    var br = document.getElementById('btnReroll'); if (br) { br.disabled = G.finished || (G.gold < 2 && !(G.freeRolls > 0)); br.title = G.freeRolls > 0 ? '🎟️ 무료 새로고침 ' + G.freeRolls + '회 남음' : ''; }
    var mh = document.getElementById('miniHint'); if (mh && !miniHintTimer) mh.textContent = G.pvp ? '섬을 누르면 구경' : '포탈 원정 경로';
    document.getElementById('btnLock').textContent = G.locked ? '🔒' : '🔓';
    document.getElementById('btnLock').classList.toggle('on', G.locked);

    // 시너지
    var syn = calcSynergies(G.peek ? (G.peek.board || []) : G.board);
    var synUp = {};
    if (!G.peek) (function () { var prev = G._tiers, now = {}; syn.list.forEach(function (sy) { now[sy.name] = sy.tier; if (prev && sy.tier > (prev[sy.name] || 0) && sy.tier > 0) { synUp[sy.name] = sy.tier; gToast('<b>' + sy.ico + ' ' + sy.name + ' 시너지 ' + sy.tier + '단계!</b><br><small>' + esc(sy.desc || '') + '</small>', 'syn', 4500); if (window.Sfx26) Sfx26.play('merge2'); } }); G._tiers = now; })();
    document.getElementById('synCount').textContent = (G.peek ? '👀 ' + G.peek.name + ' · ' : '') + syn.activeCount + ' 활성';
    var sl = document.getElementById('synList'); sl.innerHTML = '';
    if (!syn.list.length) {
      sl.innerHTML = '<div class="os-uinfo-empty">필드에 과목을 배치하면 교과 시너지가 켜져요.</div>';
    } else {
      syn.list.slice().sort(function (a, b) { return (b.tier > 0) - (a.tier > 0) || b.tier / b.tiers.length - a.tier / a.tiers.length || b.n - a.n; }).forEach(function (sy, si) {   // 롤체처럼 발동 중인 것부터
        var d = document.createElement('div');
        d.style.setProperty('--si', si);
        d.className = 'os-syn' + (sy.tier > 0 ? (sy.tier === sy.tiers.length ? ' max' : ' on') : '') + (synUp[sy.name] ? ' tier-up' : '');
        d.title = sy.desc + ((sy.mem || []).length ? ' — ' + (sy.mem || []).join(', ') : '');
        d.innerHTML = '<span class="os-syn-n"><i class="si">' + sy.ico + '</i> <span class="sn">' + sy.name + '</span></span><span class="os-syn-t"><b class="tn">' + sy.n + '</b><span class="tt">' + sy.tiers.filter(function (x) { return x < 90; }).map(function (x, i) { return i + 1 === sy.tier ? '<u>' + x + '</u>' : x; }).join(' › ') + '</span></span>' + ((sy.mem || []).length ? '<span class="os-syn-m">' + (sy.mem || []).join(' · ') + '</span>' : '');
        var open = !!(window.__synOpen && window.__synOpen[sy.key || sy.name]);
        var det = document.createElement('div'); det.className = 'os-syn-d'; det.style.display = open ? 'block' : 'none';
        var tl = (sy.tiers || []).filter(function (x) { return x < 90; });
        det.innerHTML = '<div class="os-syn-e">' + (sy.desc || '효과 설명 없음') + '</div>' +
          (tl.length ? '<div class="os-syn-l">필요 인원 ' + tl.map(function (x, i) { return i + 1 === sy.tier ? '<b>' + x + '</b>' : x; }).join(' · ') + '명 (효과 숫자는 이 순서대로) · 지금 <b>' + sy.n + '</b>명' + (sy.tier > 0 ? ' → <b>' + sy.tier + '단계</b> 적용 중' : ' → 아직 미발동') + '</div>' : '') +
          ((sy.mem || []).length ? '<div class="os-syn-l">필드: ' + (sy.mem || []).join(', ') + '</div>' : '');
        d.addEventListener('mouseenter', function () { setSynHover(sy, false); });
        d.addEventListener('mouseleave', function () { setSynHover(null, false); });
        d.classList.add('tap'); d.addEventListener('click', function () {
          setSynHover(sy, true);
          var metaTxt = (tl.length ? '필요 인원 ' + tl.map(function (x, i) { return i + 1 === sy.tier ? '<b>' + x + '</b>' : x; }).join(' · ') + '명 · 현재 <b>' + sy.n + '</b>명' + (sy.tier > 0 ? ' (' + sy.tier + '단계)' : ' (미발동)') : '') +
            ((sy.mem || []).length ? '<br>필드: ' + esc((sy.mem || []).join(', ')) : '');
          showSideTip(sy.ico + ' ' + esc(sy.name), esc(sy.desc || '효과 설명 없음'), metaTxt);
        });
        sl.appendChild(d);
      });
    }

    // 아이템
    var itEl = document.getElementById('itemTray'); itEl.innerHTML = '';
    var mg = document.createElement('div'); mg.className = 'os-mag'; mg.title = '유닛에 끌어다 놓으면 장착한 아이템을 모두 빼요 (또는 유닛 선택 후 ✕)'; mg.innerHTML = '<span>🧲</span> 자석 제거기 <b>×' + (G.magnets || 0) + '</b>';
    mg.addEventListener('pointerdown', function (e) { if (G.magnets > 0 && !fight) dragBind('magnet', 0, e); });
    mg.addEventListener('click', function () { if (dragSuppress) return; showSideTip('🧲 자석 제거기 ×' + (G.magnets || 0), '자석 제거기를 유닛에 끌어다 놓거나, 유닛을 클릭한 뒤 아이템 옆 ✕ 버튼을 누르면 장착된 아이템을 회수해요.', '몬스터 구슬·캐러셀·승리 보상으로 획득'); });
    itEl.appendChild(mg);
    var rf = document.createElement('div'); rf.className = 'os-mag'; rf.title = '유닛이나 가방 아이템에 끌어다 놓으면 다른 아이템으로 재조합해요'; rf.innerHTML = '<span>🔧</span> 재조합기 <b>×' + (G.reforgers || 0) + '</b>';
    rf.addEventListener('pointerdown', function (e) { if (G.reforgers > 0 && !fight) dragBind('reforge', 0, e); });
    rf.addEventListener('click', function () { if (dragSuppress) return; showSideTip('🔧 재조합기 ×' + (G.reforgers || 0), '유닛이나 가방의 아이템에 끌어다 놓으면 같은 등급의 다른 랜덤 아이템으로 바꿔줘요.', '몬스터 구슬·전투 보상으로 획득'); });
    itEl.appendChild(rf);
    if (!G.items.length) {
      itEl.insertAdjacentHTML('beforeend', '<div class="os-uinfo-empty">전투에서 이기면 아이템을 얻어요. (초반 3라운드·중간/기말)</div>');
    } else {
      G.items.forEach(function (ik, idx) {
        var it = ITEMS[ik]; if (!it) return;
        var selKey = selItemIdx >= 0 ? G.items[selItemIdx] : null;
        var canComb = selKey && idx !== selItemIdx && !!combineItems(selKey, ik);
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'os-it' + (selItemIdx === idx ? ' sel' : '') + (canComb ? ' can-comb' : '') + (it.combo ? ' combo' : '') + (it.art ? ' art' : '');
        b.title = it.desc; b.dataset.idx = idx; b.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && !(e.target.closest && e.target.closest('.os-it > span:first-child'))) return; dragBind('item', idx, e); });   // 터치: 아이콘을 끌어서 장착, 글자 쪽은 목록 스크롤
        b.addEventListener('click', function () {
          if (dragSuppress) return;
          var now = Date.now();
          if (_itClick.idx === idx && now - _itClick.t < 450) { _itClick = { idx: -1, t: 0 }; return; }   // 더블클릭/더블탭: 아무 일도 안 함 (자동 장착 없음)
          _itClick = { idx: idx, t: now };
          selItemIdx = selItemIdx === idx ? -1 : idx;   // 한 번 누르면 선택 → 유닛을 누르면 장착
          renderAll();
          if (selItemIdx === idx) showSideTip(it.ico + ' ' + esc(it.name), esc(it.desc), '유닛을 눌러 장착 · 끌어다 놓아도 돼요' + itemRecipesHtml(ik));
        });
        b.innerHTML = '<span>' + it.ico + '</span><span>' + it.name + '<br><small>' + it.desc + '</small></span>';
        // 아이템은 끌어서 장착/합성만 (탭으로는 아무 일도 안 일어나게)
        itEl.appendChild(b);
      });
    }

    var hint = document.createElement('div'); hint.className = 'os-hint'; hint.textContent = '💡 아이템을 끌어서 유닛에 놓으면 장착, 아이템끼리 포개면 합성! 빼려면 유닛을 탭해서 🧲 버튼.'; itEl.appendChild(hint); var dx = document.createElement('button'); dx.type = 'button'; dx.className = 'os-abtn'; dx.id = 'btnItemDex'; dx.textContent = '📖 아이템 도감'; dx.style.cssText = 'min-height:28px;font-size:11px;width:100%'; dx.addEventListener('click', showItemDex); itEl.appendChild(dx);

    // 대기석
    var bnEl = document.getElementById('bench'); bnEl.innerHTML = '';
    G.bench.forEach(function (u, idx) {
      var slot = document.createElement('div');
      var cost = u && SUB_MAP[u.name] ? subjectCost(SUB_MAP[u.name]) : 1;
      var isSel = selUnit && selUnit.loc === 'bench' && selUnit.idx === idx;
      slot.className = 'os-slot' + (u ? ' filled c' + cost : '') + (isSel ? ' sel' : '');
      if (u) {
        var s = SUB_MAP[u.name] || { group: '' };
        slot.innerHTML = '<img class="os-spr" alt="" src="' + Sprites.url(u.name, s.group) + '"><div class="os-stars">' + '★'.repeat(u.star) + '</div><div class="os-uname">' + u.name + '</div><div class="os-ugrp">' + s.group + '</div>' + (u.items && u.items.length ? '<div class="os-uitem">' + u.items.map(function (k) { return ITEMS[k].ico; }).join('') + '</div>' : '');
      }
      slot.addEventListener('click', function () {
        if (fight) return;
        if (u) { selUnit = { loc: 'bench', idx: idx, id: u.id }; renderAll(); }
      });
      bnEl.appendChild(slot);
    });

    // 상점 5칸
    var doShopAnim = _shopRollAnim;
    _shopRollAnim = false;
    var shEl = document.getElementById('shop'); shEl.innerHTML = '';
    G.shop.forEach(function (sl0, i) {
      var s = SUB_MAP[sl0.name], c = s ? subjectCost(s) : 1;
      var own = 0, own1 = 0, own2 = 0; G.board.concat(G.bench).forEach(function (u) { if (u && u.name === sl0.name) { own++; var st0 = u.star || 1; if (st0 === 1) own1++; else if (st0 === 2) own2++; } });
      var merge3 = !sl0.bought && own1 >= 2 && own2 >= 2, merge = !sl0.bought && own1 >= 2, pair = !sl0.bought && own > 0;
      var card = document.createElement('button'); card.type = 'button';
      card.className = 'os-card c' + c + (sl0.bought ? ' bought' : '') + (merge3 ? ' merge merge3' : merge ? ' merge' : (pair ? ' pair' : '')) + (!sl0.bought && remainOf(sl0.name) <= 0 ? ' soldout' : '') + (!sl0.bought && G.gold < c ? ' poor' : '');
      if (doShopAnim) { card.classList.add('roll-in'); card.style.setProperty('--ri', i); }
      card.innerHTML = (merge3 ? '<span class="os-card-flag mg3">★★★ 3성!</span>' : merge ? '<span class="os-card-flag mg">★★ 합성!</span>' : (pair ? '<span class="os-card-flag ow">보유 ×' + own + '</span>' : '')) + (roleOf(sl0.name) ? '<span class="os-card-role">' + roleOf(sl0.name).ico + '<em>' + roleOf(sl0.name).sh + '</em></span>' : '') + '<div class="os-card-top"><span class="os-card-cost">💰 ' + c + '</span><span class="os-card-rem" title="풀에 남은 장수">×' + remainOf(sl0.name) + '</span></div>' +
        '<img class="os-spr os-spr-card" alt="" src="' + Sprites.url(sl0.name, s ? s.group : '교양') + '">' +
        '<div class="os-card-name">' + sl0.name + '</div>' +
        '<div class="os-card-tags">' + attrsOf(sl0.name).map(function (t) { var g = GROUP_META[t]; return '<span>' + (g ? g.ico : (t === 'AI' ? '🤖' : '')) + ' ' + t + '</span>'; }).join('') + '</div>';
      if (!sl0.bought) card.addEventListener('pointerdown', function (e) { dragBind('card', i, e); });
      (function (nm) {
        var lp = null;
        function showPrev() { G._prev = { id: -1, name: nm, star: 1, items: [] }; renderInfoPanel(); }
        function hidePrev() { if (G._prev) { G._prev = null; renderInfoPanel(); } }
        card.addEventListener('mouseenter', function (e) { if (e.pointerType === 'touch' || (DRAG && DRAG.moved)) return; showPrev(); });
        card.addEventListener('mouseleave', hidePrev);
        card.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') return; lp = setTimeout(function () { if (DRAG && DRAG.moved) return; dragSuppress = true; setTimeout(function () { dragSuppress = false; }, 400); showPrev(); setTimeout(hidePrev, 5000); }, 380); });
        ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) { card.addEventListener(ev, function () { if (ev !== 'pointermove' || (DRAG && DRAG.moved)) clearTimeout(lp); if (ev !== 'pointermove') clearTimeout(lp); }); });
      })(sl0.name);
      card.addEventListener('click', function () { buySlot(i); });
      shEl.appendChild(card);
    });

    // 선택 유닛 정보 & 확률
    renderInfoPanel();
    var odds = curOdds();
    document.getElementById('oddsBar').innerHTML = odds.map(function (p, idx) {
      return '<span class="os-odd" style="color:' + COST_COLS[idx + 1] + '">' + (idx + 1) + '코 ' + p + '%</span>';
    }).join('') + (G.luck ? '<span class="os-odd" title="증강 수강신청 운 적용 중 (레벨업해도 유지)">🍀×' + G.luck + '</span>' : '') + (G.freeRolls > 0 ? '<span class="os-odd" title="재수강 쿠폰: 무료 새로고침">🎟️×' + G.freeRolls + '</span>' : '') + (G.augList || []).map(function (k) { var a = AUGS.filter(function (x) { return x.k === k; })[0]; return a ? '<span class="os-odd os-agchip ' + AUG_TIER[a.t].c + '" title="' + a.name + ': ' + a.desc + '">' + a.ico + '</span>' : ''; }).join('');
  }

  // ---- 둥글게 둥글게: 시작 캐러셀 (직접 뛰어가서 챔피언 + 아이템을 잡는다) ----
  var car = null;
  function carCands(n) {
    var mid = G.carRd > 0, rf = makeRng((G.seed || 1) * 31 + 7 + (G.carRd || 0) * 101), cmax = mid ? Math.min(5, 3 + G.sem) : 4, cmin = mid ? Math.min(3, 1 + Math.floor((G.sem || 0) / 2)) : 2, pool = getPoolForSem(mid ? G.sem : 0).filter(function (x) { return subjectCost(x) <= cmax && subjectCost(x) >= cmin; }), out = [], used = {};
    if (pool.length < (n || 8)) pool = getPoolForSem(mid ? G.sem : 0).filter(function (x) { return subjectCost(x) <= cmax; });   // 후보가 모자라면 최소 코스트 제한을 푼다
    while (out.length < (n || 8)) {
      var wt = 0, sp = null; pool.forEach(function (x) { if (!used[x.name]) wt += Math.pow(subjectCost(x), 2 + Math.min(5, G.sem || 0) * 0.3); });   // 비싼 챔피언일수록 잘 나오게 (코스트² 가중)
      var pk = rf() * wt; for (var pj = 0; pj < pool.length; pj++) { var px = pool[pj]; if (used[px.name]) continue; pk -= Math.pow(subjectCost(px), 2 + Math.min(5, G.sem || 0) * 0.3); if (pk <= 0) { sp = px; break; } }
      if (!sp) sp = pool.filter(function (x) { return !used[x.name]; })[0];
      if (!sp) break; used[sp.name] = 1;
      var cl = COMBO_ITEMS.length > 0;   // 전부 완성 아이템
      out.push({ name: sp.name, item: cl ? COMBO_ITEMS[Math.floor(rf() * COMBO_ITEMS.length)] : BASE_ITEMS[Math.floor(rf() * BASE_ITEMS.length)] });
    }
    return out;
  }
  function carGive(c) {   // 시간이 지날수록(학기 t) 보상이 좋아진다
    G.carDone = true;
    var t = G.carRd > 0 ? Math.min(5, G.sem || 0) : 0, star = t >= 5 ? 3 : t >= 1 ? 2 : 1;
    var u = { id: G.nextId++, name: c.name, star: star, items: [] }, e = G.bench.indexOf(null);
    if (e >= 0) {
      for (var k = 0; k < (star === 3 ? 9 : star === 2 ? 3 : 1); k++) poolTake(c.name);
      G.bench[e] = u;
    } else {
      gToast('<b>⚠️ 대기석이 가득 차서 ' + esc(c.name) + '을(를) 받지 못했어요!</b><br><small>캐러셀 전에 대기석 1칸 이상 비워두세요 (아이템·학점은 지급)</small>', 'ev', 5500);
    }
    G.items.push(c.item);
    var nb = 1 + (t >= 3 ? 1 : 0) + (t >= 5 ? 1 : 0);
    for (var bi = 0; bi < nb; bi++) G.items.push(BASE_ITEMS[Math.floor(hsh((G.seed || 1) * 7 + (G.carRd || 0) * 13 + 5 + bi * 17) * BASE_ITEMS.length)]);
    if (t >= 4 && COMBO_ITEMS.length) G.items.push(COMBO_ITEMS[Math.floor(hsh((G.seed || 1) * 11 + (G.carRd || 0) * 19 + 3) * COMBO_ITEMS.length)]);
    G.gold += 4 + 3 * t; G.magnets = (G.magnets || 0) + 1;   // 보너스: 학기가 갈수록 ★2 챔피언·재료템·완성템·골드가 늘어난다
    saveState(); renderAll();
  }
  function carEnd() {
    if (!car) return;
    if (window.Sfx26) Sfx26.setMode('prep', false);
    cancelAnimationFrame(car.raf); if (car.c3) { window.removeEventListener('resize', car.c3.resize); setTimeout(car.c3.dispose, 560); } window.removeEventListener('keydown', car.kd); window.removeEventListener('keyup', car.ku);
    var cel = car.el; cel.classList.add('out'); setTimeout(function () { cel.remove(); }, 520);
    var mine = (car.me && car.me.got) || car.cs.filter(function (c) { return !c.by; })[0] || car.cs[0] || carCands(1)[0];
    car = null; carGive(mine);
    if (G.carRd > 0) maybeAugment();
    startArrival();
  }
  function startCarousel() {
    if (!G || G.carDone || G.finished || car) return;
    var net = !!(G.pvp && G.room), ROT = 0.5, RING = 0.5, SPAWN = 1.12, SPEED = 0.62, CLAIM = 0.2;
    var el = document.createElement('div'); el.className = 'os-car-ov in';
    el.innerHTML = '<canvas id="carCv"></canvas><div class="os-car-hud"><b>🎠 둥글게 둥글게!</b><span id="carMsg">' + (net ? '친구들이 모이는 중…' : '모두 같은 줄에 서서 기다려요 · 곧 동시에 출발!') + '</span><i id="carT">' + (net ? '' : 20) + '</i></div><div id="carBig" class="os-car-big"></div><div id="carHint" class="os-car-hint">📍 화면을 누르면 그곳으로 달려가요 (키보드는 WASD·방향키) · 먼저 닿는 사람이 가져가요!</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.remove('in'); });
    var small = innerWidth < 600, cvc = el.querySelector('canvas'), PSz = small ? 2 : 3;
    var rf = makeRng((G.seed || 1) * 17 + 3), names = ALL_SUBJECTS.map(function (x) { return x.name; });
    var st = { raf: 0, el: el, net: net, cs: [], ps: [], t: 0, last: performance.now(), left: 20, hold: 3.0, shown: -1, goT: 0, over: 0, overMax: 0, enterT: 0.9, enterP: 0, enterScale: 1, exitP: 0, exitDive: 0, exitSfx: false, warpSet: false, lw: 0, lh: 0, keys: {}, fx: [], off: null, snap: null, snapAt: 0, busy: false, sendT: 0, N: 8, phi: 0, ready: !net, goDone: false, rt: 0, lastBy: {} };
    function geom() { st.lw = Math.ceil(innerWidth / PSz); st.lh = Math.ceil(innerHeight / PSz); st.cx = st.lw / 2; st.cy = st.lh * (small ? 0.56 : 0.48); st.rx = small ? Math.min(st.lw * 0.33, 80) : Math.min(st.lw * 0.33, 150); st.ry = small ? st.rx * 0.95 : st.rx * 0.48; st.sc = small ? 1.1 : 1.5; cvc.width = st.lw * 2; cvc.height = st.lh * 2; st.bgi = null; st.stg = null; }
    geom();
    // 무대 단위좌표(타원 반지름 = 1) ↔ 화면. 내 자리가 항상 화면 아래쪽에 오도록 무대를 돌려서 본다.
    function U2S(ux, uy) { var c = Math.cos(st.phi), s = Math.sin(st.phi); return { x: st.cx + (ux * c - uy * s) * st.rx, y: st.cy + (ux * s + uy * c) * st.ry }; }
    function S2U(px, py) { var dx = (px - st.cx) / st.rx, dy = (py - st.cy) / st.ry, c = Math.cos(-st.phi), s = Math.sin(-st.phi); return { x: dx * c - dy * s, y: dx * s + dy * c }; }
    function spawnU(i, N) { var a = Math.PI / 2 + i / N * 2 * Math.PI; return { x: Math.cos(a) * SPAWN, y: Math.sin(a) * SPAWN }; }
    function nowS() { return Date.now() + (st.off || 0); }
    function champU(i) { var a = i / st.N * 2 * Math.PI + st.rt * ROT - Math.PI / 2; return { x: Math.cos(a) * RING, y: Math.sin(a) * RING }; }
    function cpos(c) { return U2S(champU(c.i).x, champU(c.i).y); }
    function sprName(n) { return names[(n * 2654435761 >>> 0) % names.length]; }
    function setupPlayers(list) {   // list: [{n,name,x,y,...}] 순서 = 서버 자리 순서
      st.N = list.length; st.cs = carCands(st.N).map(function (c, i) { c.i = i; c.by = null; return c; });
      var mi = Math.max(0, list.findIndex(function (q) { return q.n === G.me; })), my = spawnU(mi, st.N); st.phi = Math.PI / 2 - Math.atan2(my.y, my.x);
      st.ps = list.map(function (q, i) { var sp = spawnU(i, st.N); return { n: q.n, me: i === mi, name: i === mi ? '나' : q.name, spr: i === mi ? '@pet' + myLegend() : sprName(q.n || i + 1), x: sp.x, y: sp.y, hx: sp.x, hy: sp.y, tx: null, ty: null, sp: SPEED, got: null, face: 1, dx: null, dy: null, sx: sp.x, sy: sp.y, stx: null, sty: null, delay: 0.35 + rf() * 0.9, tgt: -1, re: 0, bot: !net && i !== mi }; });
      st.me = st.ps[mi]; if (!net) st.ps.forEach(function (p) { if (p.bot) { p.name = names[Math.floor(rf() * names.length)]; p.sp = 0.26 + rf() * 0.14; } });
    }
    if (!net) setupPlayers(Array.apply(null, Array(8)).map(function (_, i) { return { n: i === 0 ? G.me || 0 : 100 + i, name: '' }; })); else { st.ps = []; st.cs = []; }
    function fxAt(c) { var q = cpos(c); st.fx.push({ x: q.x, y: q.y, t: 0, u: champU(c.i) }); }
    function claimed(c, p) {   // 챔피언이 누군가에게 선택됨
      if (c.by) return; c.by = p; p.got = c; fxAt(c); if (window.Sfx26) Sfx26.play(p.me ? 'buy' : 'hit');
      if (p.me) { st.over = st.over || 1.6; document.getElementById('carMsg').textContent = c.name + ' + ' + ITEMS[c.item].name + ' 획득!'; }
    }
    function applySnap(sn) {   // 서버 상태 반영
      var cur = Date.now(), off = sn.now - cur; st.off = st.off == null ? off : st.off * 0.7 + off * 0.3; st.snap = sn; st.snapAt = performance.now();
      if (!st.ps.length || st.ps.length !== sn.players.length) setupPlayers(sn.players);
      st.rt = (nowS() - sn.t0) / 1000;
      sn.players.forEach(function (q, i) { var p = st.ps[i]; if (!p) return; p.sx = q.x; p.sy = q.y; p.stx = q.tx; p.sty = q.ty; p.on = q.on; if (!p.me) { p.name = q.name; } });
      sn.by.forEach(function (n, i) { var c = st.cs[i]; if (n && c && !c.by) { var p = st.ps.filter(function (x) { return x.n === n; })[0]; if (p) claimed(c, p); } });
      if (sn.done && !st.over) { st.over = 1.4; document.getElementById('carMsg').textContent = '모두 골랐어요!'; }
      st.ready = true;
    }
    function netSend() {
      if (st.busy) return; st.busy = true;
      var me = st.me, body = { op: 'car', code: G.room }; if (me) { body.x = me.x; body.y = me.y; body.tx = me.tx; body.ty = me.ty; }
      roomApi(body).then(function (j) { st.busy = false; if (!car || car !== st) return; if (j && j.car) applySnap(j.car); else if (j && (j.error === 'no_room' || j.error === 'not_member')) st.fail = (st.fail || 0) + 1; });
    }
    function step(dt) {
      st.t += dt;
      if (st.ready && st.enterT > 0) {
        st.enterT = Math.max(0, st.enterT - dt);
        st.enterP = st.enterT > 0.65 ? (0.9 - st.enterT) / 0.25 : st.enterT < 0.25 ? st.enterT / 0.25 : 1;
        st.enterScale = Math.min(1, (0.9 - st.enterT) / 0.45);
      } else if (st.ready) { st.enterP = 0; st.enterScale = 1; }
      var sn = st.snap, sNow = nowS(), holdLeft;
      if (net) {
        st.sendT -= dt; if (st.sendT <= 0) { st.sendT = 0.1; netSend(); }
        if (!st.ready) { if (st.t > 12 && st.fail) { carEnd(); return true; } return; }
        st.rt = (sNow - sn.t0) / 1000; holdLeft = (sn.goAt - sNow) / 1000;
        if (st.t > 0.2 && sn.endAt && sNow > sn.endAt + 7000 && !st.over) st.over = 0.2;   // 서버 응답이 끊겨도 끝나게
      } else { st.rt = st.t; holdLeft = st.hold; if (st.hold > 0) st.hold -= dt; }
      var big = document.getElementById('carBig'), me = st.me;
      if (holdLeft > 0) {   // 🔒 출발 전: 전원이 잠긴 채 대기 → 3·2·1 후 모두 동시에 풀려난다
        if (holdLeft > 3.05 && net) { var on = st.ps.filter(function (p) { return p.on || p.me; }).length; document.getElementById('carMsg').textContent = '친구들이 모이는 중… ' + on + '/' + st.ps.length + '명'; document.getElementById('carT').textContent = ''; }
        else { var n = Math.ceil(holdLeft); if (n !== st.shown) { st.shown = n; big.textContent = n; big.classList.remove('pop', 'go'); void big.offsetWidth; big.classList.add('pop'); if (window.Sfx26) Sfx26.play('reroll'); document.getElementById('carMsg').textContent = '🔒 모두 같이 출발해요!'; } }
        st.ps.forEach(function (p) { p.x = p.hx; p.y = p.hy; });
        return;
      }
      if (!st.goDone) {
        st.goDone = true; st.shown = 0; big.textContent = '출발!'; big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop', 'go'); st.goT = 0.9; st.el.classList.add('flash');
        st.ps.forEach(function (p) { var q = U2S(p.x, p.y); st.fx.push({ x: q.x, y: q.y, t: 0, u: { x: p.x, y: p.y } }); });
        if (window.Sfx26) Sfx26.play('portal'); document.getElementById('carMsg').textContent = '달려가서 챔피언을 잡아요!';
      }
      if (st.goT > 0) { st.goT -= dt; if (st.goT <= 0) { big.textContent = ''; big.classList.remove('pop', 'go'); } }
      if (!net) st.left -= dt; else st.left = Math.max(0, (sn.endAt - sNow) / 1000);
      if (!me.got) {   // 내 이동: 탭한 곳 / 키보드
        var kx = (st.keys.ArrowRight || st.keys.d ? 1 : 0) - (st.keys.ArrowLeft || st.keys.a ? 1 : 0), ky = (st.keys.ArrowDown || st.keys.s ? 1 : 0) - (st.keys.ArrowUp || st.keys.w ? 1 : 0);
        if (kx || ky) { var kv = S2U(U2S(me.x, me.y).x + kx * 30, U2S(me.x, me.y).y + ky * 30); me.tx = kv.x; me.ty = kv.y; }
      }
      st.ps.forEach(function (p) {
        if (p.me || !net) {
          if (p.bot && !p.got) {   // 혼자 연습: 가짜 상대
            p.delay -= dt; if (p.delay > 0) return; p.re -= dt;
            if (p.re <= 0) { p.re = 0.35 + rf() * 0.4; var best = 1e9; p.tgt = -1; st.cs.forEach(function (c) { if (c.by) return; var q = champU(c.i), d = Math.hypot(q.x - p.x, q.y - p.y) + rf() * 0.15; if (d < best) { best = d; p.tgt = c.i; } }); }
            if (p.tgt >= 0 && !st.cs[p.tgt].by) { var qq = champU(p.tgt); p.tx = qq.x; p.ty = qq.y; }
          }
          if (p.tx != null && !p.got) {
            var dx = p.tx - p.x, dy = p.ty - p.y, d2 = Math.hypot(dx, dy);
            if (d2 > 0.02) { var m = Math.min(d2, p.sp * dt); p.x += dx / d2 * m; p.y += dy / d2 * m; var s0 = U2S(p.x, p.y), s1 = U2S(p.x + dx, p.y + dy); if (Math.abs(s1.x - s0.x) > 0.5) p.face = s1.x > s0.x ? 1 : -1; } else if (p.me) { p.tx = null; }
            var rr = Math.hypot(p.x, p.y); if (rr > 1.3) { p.x *= 1.3 / rr; p.y *= 1.3 / rr; }
          }
          if (!net && !p.got) st.cs.forEach(function (c) { if (c.by) return; var q = champU(c.i); if (Math.hypot(q.x - p.x, q.y - p.y) < CLAIM) claimed(c, p); });
        } else if (!p.got) {   // 다른 사람: 서버가 알려준 위치로 부드럽게 (목표가 있으면 그쪽으로 이어서 달림)
          var age = Math.min(0.35, (performance.now() - st.snapAt) / 1000), ex = p.sx, ey = p.sy;
          if (p.stx != null) { var ddx = p.stx - ex, ddy = p.sty - ey, dd = Math.hypot(ddx, ddy); if (dd > 0.001) { var mm = Math.min(dd, SPEED * age); ex += ddx / dd * mm; ey += ddy / dd * mm; } }
          var f = Math.min(1, dt * 12); var o0 = U2S(p.x, p.y); p.x += (ex - p.x) * f; p.y += (ey - p.y) * f; var o1 = U2S(p.x, p.y); if (Math.abs(o1.x - o0.x) > 0.05) p.face = o1.x > o0.x ? 1 : -1; p.moving = Math.hypot(ex - p.x, ey - p.y) > 0.02;
        }
        if (p.got) { var spRet = p.me ? 5.5 : 2.5; p.x += (p.hx - p.x) * Math.min(1, dt * spRet); p.y += (p.hy - p.y) * Math.min(1, dt * spRet); }   // 고른 사람은 자기 자리(포탈)로 돌아간다
      });
      if (net && me.got == null && sn && sn.players) { var mq = sn.players.filter(function (q) { return q.n === G.me; })[0]; if (mq && mq.got >= 0 && st.cs[mq.got] && !st.cs[mq.got].by) claimed(st.cs[mq.got], me); }
      st.fx.forEach(function (f) { f.t += dt; }); st.fx = st.fx.filter(function (f) { return f.t < 0.5; });
      document.getElementById('carT').textContent = Math.max(0, Math.ceil(st.left));
      if (st.over) {
        if (!st.exitSfx) { st.exitSfx = true; if (window.Sfx26) Sfx26.play('portal'); }
        st.overMax = Math.max(st.overMax || 0, st.over);
        var ep = st.overMax > 0 ? 1 - Math.max(0, st.over) / st.overMax : 1;
        st.exitP = ep < 0.2 ? ep / 0.2 : 1;
        st.exitDive = ep > 0.52 ? Math.min(1, (ep - 0.52) / 0.48) : 0;
        if (ep > 0.78 && !st.warpSet) { st.warpSet = true; st.el.classList.add('warp'); }
        st.over -= dt; if (st.over <= 0) { carEnd(); return true; }
      }
      else if (!net && st.left <= 0) { if (!me.got) { var rest = st.cs.filter(function (c) { return !c.by; })[0]; if (rest) claimed(rest, me); } st.over = st.over || 1.2; }
      else if (!net && !st.cs.some(function (c) { return !c.by; })) { if (!me.got) { st.over = st.over || 0.9; } }
    }
    function itemIc(k) { var nm = Icons.nameOf(ITEMS[k].ico); return nm ? Icons.canvas(nm) : null; }
    function drawLabels(LB) {   // 이름표는 화면 실제 해상도로 따로 그려 또렷하게
      var dpr = window.devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), tc = st.txc;
      if (!tc) { tc = st.txc = document.createElement('canvas'); tc.style.pointerEvents = 'none'; cvc.parentNode.insertBefore(tc, cvc.nextSibling); }
      if (tc.width !== W || tc.height !== H) { tc.width = W; tc.height = H; }
      var t = tc.getContext('2d'); t.setTransform(dpr, 0, 0, dpr, 0, 0); t.clearRect(0, 0, innerWidth, innerHeight);
      t.font = (small ? 11 : 13) + 'px "Galmuri11","Galmuri9",sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.lineJoin = 'round';
      LB.forEach(function (l) { var x = Math.round(l.x * PSz), y = Math.round(l.y * PSz); if (l.o) { t.lineWidth = 4; t.strokeStyle = l.o; t.strokeText(l.t, x, y); } t.fillStyle = l.c; t.fillText(l.t, x, y); });
    }
    var SE0 = SEAS[Math.min(5, G.sem || 0)] || SEAS[0];
    st.c3 = window.Car3D ? Car3D.create(el, { sem: G.sem || 0, land: SE0.land || ['#f6dca0', '#e8c47e', '#6b4a2a'], sea: SE0.sea ? SE0.sea[0] : '#2a6fb0', sky: SE0.sky ? SE0.sky[0] : '#7ec8f5', ROT: ROT, RING: RING, itemIc: itemIc,
      group: function (n) { return (SUB_MAP[n] || { group: '교양' }).group; }, costCol: function (n) { return parseInt((COST_COLS[subjectCost(SUB_MAP[n] || { type: '' })] || '#ffe14d').slice(1), 16); } }) : null;
    if (st.c3) { el.style.background = 'transparent'; window.addEventListener('resize', st.c3.resize); }
    function draw3(now) {
      var LB = st.c3.frame(st, now); LB.forEach(function (l) { l.x /= PSz; l.y /= PSz; }); drawLabels(LB);
    }
    function draw(now) {
      if (st.c3) return draw3(now);
      var c = cvc.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false;
      var lw = st.lw, lh = st.lh, SE = SEAS[Math.min(5, G.sem || 0)] || SEAS[0], LD = SE.land || ['#f6dca0', '#e8c47e', '#6b4a2a'], T = now / 1000;
      c.clearRect(0, 0, lw, lh);
      if (!st.bgi) {   // 본 게임 배경(바다·하늘)을 원본 해상도 그대로 깔아 이어 붙인다
        var bs = document.getElementById('bgScene'), bg2 = st.bgc || (st.bgc = document.createElement('canvas'));
        if (bs && bs.width > 0) { bg2.width = bs.width; bg2.height = bs.height; bg2.getContext('2d').drawImage(bs, 0, 0); } else { bg2.width = 4; bg2.height = 4; bg2.getContext('2d').fillStyle = SE.sea ? SE.sea[0] : '#2a6fb0'; bg2.getContext('2d').fillRect(0, 0, 4, 4); }
        bg2.style.cssText = 'pointer-events:none'; if (!bg2.parentNode) el.insertBefore(bg2, cvc); st.bgi = 1;
      }
      var H5 = function (v) { return Math.round(v * 2) / 2; };
      function Rr(x, y, w, h, col) { c.fillStyle = col; var x0 = H5(x), y0 = H5(y); c.fillRect(x0, y0, Math.max(0.5, H5(x + w) - x0), Math.max(0.5, H5(y + h) - y0)); }
      function ell(rx, ry, col, dy) { c.fillStyle = col; dy = dy || 0; for (var y = -ry; y <= ry; y += 0.5) { var hw = H5(rx * Math.sqrt(Math.max(0, 1 - (y / ry) * (y / ry)))); c.fillRect(H5(st.cx - hw), H5(st.cy + y + dy), hw * 2, 0.5); } }
      function ring(rx, ry, col, step, len, ph) { c.fillStyle = col; for (var a = ph || 0; a < 6.2832; a += step) { Rr(st.cx + Math.cos(a) * rx, st.cy + Math.sin(a) * ry, len, len * 0.6, col); } }
      function dk(col, f) { var n = parseInt(col.slice(1), 16); return 'rgb(' + Math.round((n >> 16) * f) + ',' + Math.round(((n >> 8) & 255) * f) + ',' + Math.round((n & 255) * f) + ')'; }
      var RX = st.rx + 26, RY = st.ry + 16;
      // 물결(잔물결 고리) + 그림자
      for (var wv = 0; wv < 3; wv++) { c.globalAlpha = 0.22 - wv * 0.06; var ph = (T * 0.5 + wv * 0.33) % 1; ring(RX + 8 + ph * 16, RY + 6 + ph * 10, '#ffffff', 0.09, 2, wv); }
      c.globalAlpha = 1;
      if (!st.stg) {   // 정적인 섬은 한 번만 그려 두고 재사용
        var sgc = document.createElement('canvas'); sgc.width = lw * 2; sgc.height = lh * 2; var c00 = c; c = sgc.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false;
      ell(RX + 4, RY + 4, 'rgba(0,10,30,.32)', 20);
      // 섬 옆면(절벽): 층층이 줄무늬
      for (var d = 18; d >= 0; d -= 0.5) ell(RX, RY, (Math.floor(d / 3) % 2) ? dk(LD[2], 0.8) : LD[2], d);
      for (var d2 = 17; d2 >= 3; d2 -= 6) { c.fillStyle = dk(LD[2], 0.6); for (var a2 = 0.2; a2 < 3.1; a2 += 0.55) Rr(st.cx + Math.cos(a2) * (RX - 3), st.cy + Math.sin(a2) * (RY - 2) + d2, 1.5, 3, dk(LD[2], 0.6)); }
      // 윗면: 풀/돌 테두리 → 판자 길 → 안쪽 잔디
      ell(RX, RY, dk(LD[1], 0.6)); ell(RX - 1, RY - 1, LD[0]); ell(RX - 3, RY - 2, LD[1]);
      ring(RX - 2, RY - 1.5, dk(LD[1], 0.75), 0.07, 1.5, 0.3);
      ell(st.rx + 12, st.ry + 8, dk(LD[1], 0.7)); ell(st.rx + 11, st.ry + 7, LD[0]);
      for (var a3 = 0; a3 < 6.2832; a3 += 0.1) { var tx = st.cx + Math.cos(a3) * (st.rx + 4), ty = st.cy + Math.sin(a3) * (st.ry + 2.5); Rr(tx, ty, 2, 1, (Math.round(a3 * 10) % 2) ? dk(LD[0], 0.9) : dk(LD[0], 1.08)); }   // 도는 길의 판자결
      ell(st.rx - 16, st.ry * 0.55, dk(LD[1], 0.85)); ell(st.rx - 17, st.ry * 0.55 - 1, LD[1]); ell(st.rx - 22, st.ry * 0.45, LD[0]);
      // 가운데 나침반 문양
      c.globalAlpha = 0.5; for (var q = -8; q <= 8; q += 0.5) { Rr(st.cx + q, st.cy, 0.5, 0.5, dk(LD[1], 0.6)); } for (var q2 = -4; q2 <= 4; q2 += 0.5) { Rr(st.cx, st.cy + q2, 0.5, 0.5, dk(LD[1], 0.6)); }
      Rr(st.cx - 1, st.cy - 1, 2, 2, dk(LD[2], 0.9)); c.globalAlpha = 1;
      // 돌·풀 장식
      for (var pi = 0; pi < 44; pi++) { var pa = hsh(pi * 3 + 1) * 6.2832, pr = 0.62 + hsh(pi * 3 + 2) * 0.34, ppx = st.cx + Math.cos(pa) * (st.rx * pr * 1.28), ppy = st.cy + Math.sin(pa) * (st.ry * pr * 1.28);
        if (pr < 0.8 && Math.abs(Math.cos(pa)) < 0.9) continue;
        if (pi % 3 === 0) { Rr(ppx, ppy, 2, 1, '#9aa0ac'); Rr(ppx, ppy, 1, 0.5, '#d5d9e0'); } else { Rr(ppx, ppy - 1, 0.5, 1.5, '#3f9a45'); Rr(ppx + 1, ppy - 0.5, 0.5, 1, '#6fcf6a'); Rr(ppx - 1, ppy - 0.5, 0.5, 1, '#2d7a36'); } }
        c = c00; st.stg = sgc;
      }
      c.drawImage(st.stg, 0, 0, lw, lh);
      // 둘레 횃불 8개 (불꽃 일렁임)
      for (var ti = 0; ti < 8; ti++) { var ta = ti / 8 * 6.2832 + 0.39, tpx = st.cx + Math.cos(ta) * (RX - 2), tpy = st.cy + Math.sin(ta) * (RY - 1.5);
        Rr(tpx - 1, tpy - 6, 2, 7, '#5a3a1e'); Rr(tpx - 1, tpy - 6, 0.5, 7, '#8a5d30'); Rr(tpx - 1.5, tpy - 7, 3, 1.5, '#3a2a1a');
        var fl = Math.sin(T * 9 + ti * 2) > 0 ? 1 : 0; Rr(tpx - 1, tpy - 10 - fl, 2, 3 + fl, '#ff8a1a'); Rr(tpx - 0.5, tpy - 9.5 - fl, 1, 2 + fl, '#ffe27a'); c.globalAlpha = 0.14; Rr(tpx - 5, tpy - 12, 10, 8, '#ffcf6a'); c.globalAlpha = 1; }
      if (!st.ready) { c.font = '8px Galmuri11, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#4a2f8a'; c.fillText('연결 중…', st.cx, st.cy); return; }
      var list = [], LB = [];
      st.cs.forEach(function (cc) { if (cc.by) return; var q = cpos(cc); list.push({ y: q.y, d: function () {
        var s = SUB_MAP[cc.name] || { group: '교양' };
        var cc0 = COST_COLS[subjectCost(SUB_MAP[cc.name] || { type: '' })] || '#ffe14d';
        c.fillStyle = '#2b2347'; c.fillRect(Math.round(q.x - 12), Math.round(q.y + 6), 24, 5); c.fillStyle = cc0; c.fillRect(Math.round(q.x - 11), Math.round(q.y + 6), 22, 3);
        Sprites.draw(c, cc.name, s.group, Math.round(q.x), Math.round(q.y - 3), st.sc, { bob: now / 150 + cc.i });
        var ic = itemIc(cc.item); if (ic) { c.fillStyle = 'rgba(43,35,71,.75)'; c.fillRect(Math.round(q.x - 7), Math.round(q.y - 33 + Math.sin(now / 200 + cc.i) * 1.5), 14, 14); c.drawImage(ic, Math.round(q.x - 5), Math.round(q.y - 31 + Math.sin(now / 200 + cc.i) * 1.5), 10, 10); }
        LB.push({ t: cc.name, x: q.x, y: q.y + 14.5, c: '#2b2347', o: '#fff' });
      } }); });
      st.ps.forEach(function (p) { var q = U2S(p.x, p.y); list.push({ y: q.y, d: function () {
        var s = SUB_MAP[p.spr] || { group: '교양' }, px = q.x, py = q.y;
        c.save(); c.translate(Math.round(px), 0); if (p.face < 0) c.scale(-1, 1);
        Sprites.draw(c, p.spr, s.group, 0, Math.round(py - 3), st.sc, { team: p.me ? 0 : 1, bob: (p.tx != null || p.moving) && !p.got ? now / 70 : 0 });
        c.restore();
        if (!st.goDone) { var bx = Math.round(px), by = Math.round(py); c.fillStyle = 'rgba(70,60,110,.92)'; [-9, -4, 1, 6].forEach(function (kk) { c.fillRect(bx + kk, by - 20, 2, 25); }); c.fillRect(bx - 10, by - 21, 21, 2); c.fillRect(bx - 10, by + 3, 21, 2); c.fillStyle = (p.on || p.me || !net) ? '#ffe14d' : '#8d86a8'; c.fillRect(bx - 2, by - 8, 5, 5); }
        if (p.me) { c.fillStyle = '#2b2347'; c.fillRect(Math.round(px - 8), Math.round(py - 28), 16, 8); c.fillStyle = '#ffe14d'; c.fillRect(Math.round(px - 7), Math.round(py - 27), 14, 6); LB.push({ t: '나', x: px, y: py - 24.5, c: '#2b2347' }); }
        else { LB.push({ t: p.name.slice(0, 6), x: px, y: py + 11, c: '#4a2f8a', o: '#fff' }); }
        if (p.got) { var ic = itemIc(p.got.item); if (ic) c.drawImage(ic, Math.round(px - 5), Math.round(py - 38), 10, 10); }
      } }); });
      list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.d(); });
      drawLabels(LB);
      st.fx.forEach(function (f) { c.fillStyle = 'rgba(255,255,255,' + (1 - f.t * 2) + ')'; var r = 4 + f.t * 26; for (var i = 0; i < 8; i++) { var a = i / 8 * 2 * Math.PI; c.fillRect(Math.round(f.x + Math.cos(a) * r), Math.round(f.y + Math.sin(a) * r * 0.6), 2, 2); } });
    }
    function loop(now) { st.raf = requestAnimationFrame(loop); var dt = Math.min(0.05, (now - st.last) / 1000); st.last = now; if (step(dt)) return; draw(now); }
    cvc.addEventListener('pointerdown', function (e) {
      if (!st.ready || !st.me) return;
      if (!st.goDone) { document.getElementById('carMsg').textContent = '🔒 아직 잠겨 있어요! 곧 출발해요'; return; }
      var r = cvc.getBoundingClientRect(), u = st.c3 ? st.c3.pick(e.clientX, e.clientY, st.phi) : S2U((e.clientX - r.left) / r.width * st.lw, (e.clientY - r.top) / r.height * st.lh); if (!u) return; st.me.tx = u.x; st.me.ty = u.y;
    });
    st.kd = function (e) { st.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 1; }; st.ku = function (e) { st.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 0; };
    window.addEventListener('keydown', st.kd); window.addEventListener('keyup', st.ku);
    car = st; st.raf = requestAnimationFrame(loop);
    if (window.Sfx26) Sfx26.setMode('carousel', false);
  }

  function showModal(title, sub, html, btns) {
    var m = document.getElementById('modal'), oldx = m.querySelector('.os-mx'); if (oldx) oldx.remove();
    m.classList.remove('aug-modal', 'aug-open', 'dex-modal');
    document.getElementById('mTitle').textContent = title;
    document.getElementById('mSub').textContent = sub;
    document.getElementById('mBody').innerHTML = html;
    var bEl = document.getElementById('mBtns'); bEl.innerHTML = '';
    btns.forEach(function (b) {
      var el = document.createElement('button'); el.type = 'button';
      el.className = 'os-abtn' + (b.pri ? ' pri' : '');
      el.textContent = b.label;
      el.addEventListener('click', function () { m.hidden = true; if (b.fn) b.fn(); });
      bEl.appendChild(el);
    });
    m.hidden = false;
  }

  function showEndModal(grad) {
    var syn = calcSynergies(G.board);
    var score = G.hp + (G.sem + 1) * 15 + syn.activeCount * 10 + G.wins * 5;
    var summary = '[오송고 수강신청 체스] ' + (grad ? '🎓 졸업 성공!' : '💥 내신 탈락') + ' | 시드 #' + G.seed + ' | ' + SEM_NAMES[G.sem] + ' | 잔여체력 ' + G.hp + ' | 점수 ' + score + '점';
    var base = '<div>최종 점수: <b>' + score + '점</b></div><div>전적: <b>' + G.wins + '승 ' + G.losses + '패</b> · ' + (G.room ? '방 <b>' + G.room + '</b>' : '시드 <b>#' + G.seed + '</b>') + '</div>';
    showModal(
      grad ? '🎓 오송고 졸업 축하!' : '💥 내신 점수 바닥...',
      grad ? '6학기를 모두 버텨 무사히 졸업했어요!' : SEM_NAMES[G.sem] + '에서 아쉽게 탈락했어요.',
      base + (G.room ? '<div id="roomRank" style="margin-top:10px">🏆 방 순위 불러오는 중…</div>' : ''),
      [
        { label: '📋 결과 공유 복사', pri: true, fn: function () { try { navigator.clipboard.writeText(summary); } catch (e) {} } },
        { label: '🏠 방 화면으로', fn: function () { showStart(); } }
      ]
    );
    if (G.room) {
      var code = G.room;
      roomApi({ op: 'result', code: code, score: score, grad: grad, sem: G.sem }).then(function (j) {
        var el = document.getElementById('roomRank'); if (!el) return;
        if (!j || !j.room) { el.textContent = '순위를 불러오지 못했어요'; return; }
        el.innerHTML = rankHtml(j.room, j.me);
        var tm = setInterval(function () {
          var e2 = document.getElementById('roomRank'); if (!e2 || document.getElementById('modal').hidden) { clearInterval(tm); return; }
          roomApi({ op: 'get', code: code }).then(function (k) { if (k && k.room && document.getElementById('roomRank')) document.getElementById('roomRank').innerHTML = rankHtml(k.room, k.me); });
        }, 4000);
      });
    }
  }

  // ---- 방 (만들기 / 참가 / 대기실) ----
  function tok() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
  // 실시간 연결(WebSocket): 요청마다 HTTP를 새로 열지 않고 한 줄로 주고받음. 안 되면 HTTP로 자동 대체.
  var WS = { s: null, ready: false, pend: {}, seq: 0, fails: 0, openAt: 0, connecting: false };
  function wsConnect() {
    if (WS.connecting || (WS.s && WS.s.readyState <= 1) || WS.fails >= 3 || typeof WebSocket === 'undefined') return;
    WS.connecting = true;
    var s;
    try { s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/tft/ws?t=' + encodeURIComponent(tok())); } catch (e) { WS.connecting = false; WS.fails++; return; }
    WS.s = s; WS.openAt = Date.now();
    s.onopen = function () { WS.ready = true; WS.connecting = false; WS.fails = 0; };
    s.onmessage = function (ev) {
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      WS.lastRx = Date.now();
      if (m && m.push === 'sync') {
        if (G && G.pvp && !G.pvpOver && G.room === m.code && typeof pvpPoll === 'function') pvpPoll();
        if (G && G.spec && G.room === m.code && typeof specPoll === 'function' && SPEC) { SPEC.reqAt = 0; specPoll(); }
        return;
      }
      if (!m || m.id == null) return;
      var p = WS.pend[m.id]; if (!p) return; delete WS.pend[m.id]; clearTimeout(p.t);
      var j = m.body || {}; j._st = m.status; p.res(j);
    };
    var dead = function () {
      if (WS.s !== s) return;
      if (!WS.ready) WS.fails++;
      WS.ready = false; WS.connecting = false; WS.s = null;
      var ps = WS.pend; WS.pend = {};
      Object.keys(ps).forEach(function (k) { clearTimeout(ps[k].t); httpRoom(ps[k].body).then(ps[k].res); });
      setTimeout(wsConnect, 1000);
    };
    s.onclose = dead; s.onerror = dead;
  }
  function wsKill() {   // 조용히 끊긴(반쯤 열린) 연결을 정리하고 다시 연결
    var s = WS.s; WS.s = null; WS.ready = false; WS.connecting = false;
    if (s) { try { s.onclose = s.onerror = null; s.close(); } catch (e) {} }
    var ps = WS.pend; WS.pend = {};
    Object.keys(ps).forEach(function (k) { clearTimeout(ps[k].t); httpRoom(ps[k].body).then(ps[k].res); });
    setTimeout(wsConnect, 400);
  }
  function wsProbe() {   // 핑을 보내 3초 안에 아무 응답이 없으면 죽은 연결로 판단
    if (!(WS.ready && WS.s && WS.s.readyState === 1)) return;
    var t0 = Date.now(); try { WS.s.send('{"ping":1}'); } catch (e) { wsKill(); return; }
    setTimeout(function () { if (WS.ready && (WS.lastRx || 0) < t0) wsKill(); }, 3000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wsProbe(); });
  window.addEventListener('online', function () { wsKill(); });
  window.addEventListener('pageshow', function () { wsProbe(); });
  function httpRoom(body) {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 9000) : 0;
    return fetch('/api/tft/room', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: ac ? ac.signal : undefined })
      .then(function (r) { clearTimeout(tm); return r.json().then(function (j) { j._st = r.status; return j; }); })
      .catch(function () { clearTimeout(tm); return { error: 'net', _st: 0 }; });
  }
  function roomApi(body) {
    if (body && body.op === 'create' && !body.rid) body.rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    wsConnect();
    if (!(WS.ready && WS.s && WS.s.readyState === 1)) return httpRoom(body);
    return new Promise(function (res) {
      var id = ++WS.seq;
      var t = setTimeout(function () { if (WS.pend[id]) { delete WS.pend[id]; wsKill(); httpRoom(body).then(res); } }, body.op === 'create' || body.op === 'start' ? 7000 : 3500);   // 답이 없으면 끊긴 연결로 보고 버리고 새로 연결
      WS.pend[id] = { res: res, t: t, body: body };
      try { WS.s.send(JSON.stringify({ id: id, body: body })); } catch (e) { delete WS.pend[id]; clearTimeout(t); httpRoom(body).then(res); }
    });
  }
  setInterval(function () { if (!document.hidden) wsProbe(); }, 20000);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rankHtml(room, me) {
    var res = room.results || [];
    if (!res.length) return '🏆 아직 끝낸 사람이 없어요';
    var h = '<div style="font-weight:800;margin-bottom:4px">🏆 방 ' + room.code + ' 순위 <small style="font-weight:400;opacity:.7">(' + res.length + '/' + room.players.length + '명 완료)</small></div>';
    res.forEach(function (r, i) {
      h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;' + (r.n === me ? 'color:#67e8f9;font-weight:800' : '') + '"><span>' + (i === 0 ? '👑' : (i + 1) + '.') + ' ' + esc(r.name) + (r.grad ? ' 🎓' : '') + '</span><b>' + r.score + '점</b></div>';
    });
    return h;
  }
  var lobbyEl = null, lobbyTimer = null;
  function closeLobby() { if (lobbyTimer) { clearInterval(lobbyTimer); lobbyTimer = null; } if (lobbyEl) { lobbyEl.remove(); lobbyEl = null; } }
  function lobbyShell(title, sub) {
    closeLobby();
    var ov = document.createElement('div'); ov.className = 'os-modal os-lobby';
    var c = document.createElement('div'); c.className = 'os-mcard';
    var h2 = document.createElement('h2'); h2.textContent = title; var p = document.createElement('p'); p.textContent = sub || '';
    var body = document.createElement('div'); body.className = 'os-lbody'; var bt = document.createElement('div'); bt.className = 'os-mbtns';
    c.appendChild(h2); c.appendChild(p); c.appendChild(body); c.appendChild(bt); ov.appendChild(c); document.body.appendChild(ov); lobbyEl = ov;
    return { body: body, btns: bt, sub: p, title: h2 };
  }
  function lbtn(parent, label, pri, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'os-abtn' + (pri ? ' pri' : ''); b.textContent = label; b.addEventListener('click', fn); parent.appendChild(b); return b;
  }
  function errText(j) {
    if (j && j._st === 401) return '로그인이 필요해요. 반 홈에서 로그인한 뒤 다시 열어 주세요.';
    if (j && j.error === 'no_room') return '그 방을 찾을 수 없어요. 코드를 확인해 주세요.';
    if (j && j.error === 'full') return '방이 가득 찼어요.';
    if (j && j.error === 'kicked') return '이 방에서 강퇴되어 다시 들어갈 수 없어요.';
    if (j && j.error === 'slow') return '너무 빠르게 눌렀어요. 잠깐 뒤에 다시!';
    if (j && j.error === 'too_many') return '요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.';
    if (j && j.error === 'bad_pw') return '비밀번호가 맞지 않아요.';
    try { console.warn('room api error', JSON.stringify(j)); } catch (e) {}
    return '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요. (오류: ' + (j && (j.error || j._st) || '무응답') + (j && j._st ? '/' + j._st : '') + ')';
  }
  // ---- 메인 화면 ----
  var hm = { raf: 0, last: 0, map: 0, walkers: [], pets: [], clouds: [], saved: null };
  function homeMsg(t) { var m = document.getElementById('hmMsg'); if (m) m.textContent = t || ''; }
  function hideHome() { document.getElementById('home').hidden = true; if (hmRoomsTimer) { clearInterval(hmRoomsTimer); hmRoomsTimer = null; } if (hm.raf) { cancelAnimationFrame(hm.raf); hm.raf = 0; } }
  function showStart() { showHome(); }
  function showHome() {
    if (window.Sfx26) Sfx26.setMode('off', false);
    if (G && G.pvp) { pvpStop(); G.pvpOver = true; try { localStorage.removeItem('osong_tft_v1'); localStorage.removeItem('osong_tft_lobby'); } catch (e) {} }
    closeLobby(); homeMsg('');
    var home = document.getElementById('home'); home.hidden = false;
    loadHomeRooms(); if (hmRoomsTimer) clearInterval(hmRoomsTimer); hmRoomsTimer = setInterval(function () { if (!lobbyEl) loadHomeRooms(); }, 3000);
    document.getElementById('hmCont').hidden = !hm.saved;
    if (!hm.walkers.length) {
      var names = ALL_SUBJECTS.map(function (x) { return x.name; }), r = makeRng(Date.now() % 100000);
      for (var i = 0; i < 9; i++) hm.walkers.push({ name: names[Math.floor(r() * names.length)], x: r() * 400, y: 0.7 + r() * 0.22, v: (r() < 0.5 ? -1 : 1) * (10 + r() * 14), ph: r() * 6 });
      for (var j = 0; j < 4; j++) hm.pets.push({ i: Math.floor(r() * 6), x: r() * 400, y: 0.74 + r() * 0.2, v: (r() < 0.5 ? -1 : 1) * (14 + r() * 10), ph: r() * 6 });
      for (var k = 0; k < 5; k++) hm.clouds.push({ x: r() * 400, y: 0.05 + r() * 0.2, v: 2 + r() * 4 });
      hm.map = Math.floor(r() * 6);
    }
    hm.last = performance.now(); if (!hm.raf) hm.raf = requestAnimationFrame(homeLoop);
  }
  function homeLoop(now) {
    hm.raf = requestAnimationFrame(homeLoop);
    if (document.hidden || document.getElementById('home').hidden) return;
    var hcv = document.getElementById('hmCv'), PSz = 3, lw = Math.ceil(innerWidth / PSz), lh = Math.ceil(innerHeight / PSz), dt = Math.min(0.05, (now - hm.last) / 1000); hm.last = now;
    if (hcv.width !== lw || hcv.height !== lh) { hcv.width = lw; hcv.height = lh; }
    var c = hcv.getContext('2d'); c.imageSmoothingEnabled = false;
    var bgc = Scenes.bg(hm.map), g = c.createLinearGradient(0, 0, 0, lh * 0.4); g.addColorStop(0, bgc[0]); g.addColorStop(1, bgc[1]); c.fillStyle = g; c.fillRect(0, 0, lw, lh);
    var k = Math.max(lw / Scenes.W, (lh * 0.6) / (Scenes.H - Scenes.HZ)), offY = lh * 0.4 - Scenes.HZ * k, sw = Scenes.W * k, offX = (lw - sw) / 2;
    c.fillStyle = bgc[2]; c.fillRect(0, lh * 0.4, lw, lh);
    c.drawImage(Scenes.canvas(hm.map), offX, offY, sw, Scenes.H * k);
    hm.clouds.forEach(function (cl) { cl.x += cl.v * dt; if (cl.x > lw + 30) cl.x = -40; c.fillStyle = 'rgba(255,255,255,.85)'; var x = Math.round(cl.x), y = Math.round(cl.y * lh); c.fillRect(x + 4, y, 16, 4); c.fillRect(x, y + 4, 28, 4); c.fillRect(x + 8, y - 3, 12, 4); });
    var list = [];
    hm.walkers.forEach(function (w) { w.x += w.v * dt; if (w.x > lw + 20) w.x = -20; if (w.x < -20) w.x = lw + 20; list.push({ y: w.y, draw: function () { var s = SUB_MAP[w.name] || { group: '교양' }; c.save(); c.translate(Math.round(w.x), Math.round(w.y * lh)); if (w.v < 0) c.scale(-1, 1); Sprites.draw(c, w.name, s.group, 0, 0, 2, { bob: now / 120 + w.ph }); c.restore(); } }); });
    hm.pets.forEach(function (p) { p.x += p.v * dt; if (p.x > lw + 20) p.x = -20; if (p.x < -20) p.x = lw + 20; list.push({ y: p.y, draw: function () { var b = Math.round(Math.sin(now / 130 + p.ph) * 1.5); c.save(); c.translate(Math.round(p.x), Math.round(p.y * lh)); if (p.v < 0) c.scale(-1, 1); c.fillStyle = 'rgba(20,20,50,.25)'; c.fillRect(-9, 0, 18, 2); c.drawImage(Icons.pet(p.i), -12, -24 + b, 24, 24); c.restore(); } }); });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.draw(); });
  }
  // ---- 방 목록 (탁구처럼 코드 없이 목록에서 바로 참가·구경) ----
  var hmRoomsTimer = null;
  function loadHomeRooms() {
    if (document.hidden) return;
    var box = document.getElementById('hmRooms'); if (!box || document.getElementById('home').hidden) return;
    roomApi({ op: 'list' }).then(function (j) {
      if (document.getElementById('home').hidden) return;
      if (!j || !j.rooms) { box.innerHTML = '<div class="hm-rempty">' + (j && j._st === 401 ? '로그인이 필요해요' : '방 목록을 불러오지 못했어요') + '</div>'; return; }
      box.innerHTML = '';
      if (!j.rooms.length) { box.innerHTML = '<div class="hm-rempty">열린 방이 없어요.<br>방을 만들어 친구를 불러 보세요!</div>'; return; }
      j.rooms.forEach(function (r) {
        var row = document.createElement('div'); row.className = 'hm-room ' + r.status;
        var st = r.status === 'lobby' ? '🟡 대기중' : r.status === 'playing' ? '🔴 진행 ' + (r.round + 1) + '/' + TOTAL_RDS : '🏁 종료';
        var info = document.createElement('div'); info.className = 'hm-rinfo';
        info.innerHTML = '<b>' + esc(r.title || (r.host + '의 방')) + (r.pub ? '' : ' 🔒') + (r.secret ? ' 🤫' : '') + '</b><small>' + st + ' · ' + (r.status === 'playing' ? r.alive + '/' + r.total + '명 생존' : r.total + '/' + r.max + '명') + (r.prepSec && r.prepSec !== 40 ? (r.prepSec < 30 ? ' · ⚡' + r.prepSec + 's' : ' · ☕' + r.prepSec + 's') : '') + ' · #' + r.code + '</small><small class="hm-rn">' + esc((r.names || []).join(' · ')) + '</small>';
        var act = document.createElement('button'); act.type = 'button'; act.className = 'hm-b sm';
        if (r.mine && r.status !== 'over') { act.textContent = r.status === 'lobby' ? '입장' : '↩ 재입장'; act.classList.add('pri'); act.addEventListener('click', function () { homeMsg('들어가는 중…'); joinAndLobby(r.code, true); }); }
        else if (r.status === 'lobby') {
          if (r.total >= r.max) { act.textContent = '꽉 참'; act.disabled = true; }
          else { act.textContent = '⚡ 참가'; act.classList.add('pri'); act.addEventListener('click', function () { homeMsg('들어가는 중…'); joinAndLobby(r.code, true); }); }
        } else { act.textContent = '📺 구경'; act.addEventListener('click', function () { location.href = '/game/?spec=' + r.code; }); }
        row.appendChild(info); row.appendChild(act); box.appendChild(row);
      });
    });
  }
  (function wireHome() {
    document.getElementById('hmTitle').addEventListener('click', function () { hm.map = (hm.map + 1) % 6; });
    document.getElementById('hmCreate').addEventListener('click', function () {
      showModal('🏠 방 만들기', '이름과 인원을 정해요', '<div class="cr-f"><label>방 이름 <small>(선택)</small></label><input id="crTitle" class="hm-in cr-in" maxlength="14" placeholder="예: 점심시간 한판" autocomplete="off"></div>' +
        '<div class="cr-f"><label>최대 인원</label><select id="crMax" class="hm-in cr-in">' + [2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map(function (n) { return '<option value="' + n + '"' + (n === 8 ? ' selected' : '') + '>' + n + '명</option>'; }).join('') + '</select></div>' +
        '<div class="cr-f"><label>준비 시간</label><select id="crPrep" class="hm-in cr-in"><option value="20">⚡ 빠름 (20초)</option><option value="40" selected>⏱️ 보통 (40초)</option><option value="55">☕ 여유 (55초)</option></select></div>' +
        '<label class="cr-chk"><input id="crPub" type="checkbox" checked> 목록에 공개 <small>(끄면 코드를 아는 친구만 들어와요)</small></label>' +
        '<label class="cr-chk"><input id="crSec" type="checkbox"> 🔒 비밀모드 <small>(비밀번호 필요)</small></label><div class="cr-f" id="crPwBox" hidden><input id="crPw" class="hm-in cr-in" type="password" inputmode="numeric" maxlength="8" placeholder="비밀번호" autocomplete="off"></div>',
        [{ label: '만들기', pri: true, fn: function () {
          var body = { op: 'create', title: document.getElementById('crTitle').value, max: Number(document.getElementById('crMax').value), prepSec: Number(document.getElementById('crPrep').value), pub: document.getElementById('crPub').checked };
          if (document.getElementById('crSec').checked) { body.secret = true; body.pw = document.getElementById('crPw').value; }
          homeMsg('방을 만드는 중…'); roomApi(body).then(function (j) { if (j && j.room) { homeMsg(''); lobby(j.room, j.me); } else homeMsg(errText(j)); });
        } }, { label: '취소' }]);
    });
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'crSec') { var bx = document.getElementById('crPwBox'); bx.hidden = !e.target.checked; if (e.target.checked) document.getElementById('crPw').focus(); } });
    document.getElementById('hmQuick').addEventListener('click', function () {
      homeMsg('빠른 참가 중…'); roomApi({ op: 'quick' }).then(function (j) { if (j && j.room) { homeMsg(''); lobby(j.room, j.me); } else homeMsg(errText(j)); });
    });
    document.getElementById('hmRef').addEventListener('click', function () { loadHomeRooms(); });
    document.getElementById('hmJoin').addEventListener('click', function () {
      var c = document.getElementById('hmCode').value.replace(/\D/g, ''); if (c.length !== 4) { homeMsg('4자리 코드를 입력해 주세요.'); return; }
      homeMsg('들어가는 중…'); joinAndLobby(c, true);
    });
    document.getElementById('hmSolo').addEventListener('click', function () { hideHome(); initNewGame(1000 + Math.floor(Math.random() * 9000)); startCarousel(); });
    var hmt = document.getElementById('hmTest');
    if (hmt) hmt.addEventListener('click', function () { initTestBar(); });
    var hmst = document.getElementById('hmSpecTest');
    if (hmst) hmst.addEventListener('click', function () { startSpecTest(); });
    document.getElementById('hmCont').addEventListener('click', function () {
      if (!hm.saved) return; G = hm.saved; G._rngFn = makeRng(G.rngState || G.seed); hm.saved = null; hideHome(); renderAll();
    });
    document.getElementById('hmPet').addEventListener('click', function () { document.getElementById('btnPet').click(); });
    document.getElementById('hmGuide').addEventListener('click', function () { document.getElementById('btnGuide').click(); });
  })();
  function joinAndLobby(code, fromHome) {
    if (!lobbyEl && !fromHome) showStartBg();
    roomApi({ op: 'join', code: code }).then(function (j) {
      if (j && j.room) { homeMsg(''); lobby(j.room, j.me); return; }
      closeLobby(); showHome(); homeMsg(errText(j));
    });
  }
  function showStartBg() { lobbyShell('♟️ 수강신청 체스', '방에 들어가는 중…'); }
  function lobby(room, me) {
    var code = room.code, started = false, seen = null;
    try { localStorage.setItem('osong_tft_lobby', JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
    var sh = lobbyShell('🏠 ' + (room.title || '방') + ' #' + code, room.pub === false ? '🔒 비공개 — 코드를 알려 주세요' : '목록에 공개된 방이에요 · 코드로도 들어올 수 있어요');
    lobbyEl.classList.add('os-lobby3d');
    sh.bar = document.createElement('div'); sh.bar.className = 'l3-bar'; var barW = document.createElement('div'); barW.className = 'l3-barw'; barW.appendChild(sh.bar); sh.body.parentNode.insertBefore(barW, sh.btns);
    sh.body.innerHTML = '<div class="os-bigcode">' + code + '</div><div id="rmPl" class="os-plist"></div><div class="l3-hud"><span id="wrScore" class="l3-score">🪙 0</span><span id="wrEmo" class="l3-emo"></span></div><div id="rmMsg" class="os-lmsg"></div>';
    var l3emo = sh.body.querySelector('#wrEmo'), l3sc = sh.body.querySelector('#wrScore');
    var wr = window.Lobby3D ? Lobby3D.create(lobbyEl, { me: me, seed: Number(code) || 7, icons: EMO_ICONS, onScore: function (n) { l3sc.textContent = '🪙 ' + n; } }) : { set: function () {}, emote: function () {} };
    EMO_ICONS.forEach(function (ic, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-emo-b'; b.title = EMO_TIPS[k]; b.textContent = ic;
      b.addEventListener('click', function () { wr.emote(me, k); roomApi({ op: 'emote', code: code, k: k }); });
      l3emo.appendChild(b);
    });
    var pl = sh.body.querySelector('#rmPl'), msg = sh.body.querySelector('#rmMsg');
    pl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.l3-kick'); if (!b) return;
      var n = Number(b.getAttribute('data-n')), who = (room.players.filter(function (x) { return x.n === n; })[0] || {}).name || '이 친구';
      if (!confirm(who + ' 님을 강퇴할까요? (이 방에 다시 못 들어와요)')) return;
      roomApi({ op: 'kick', code: code, n: n }).then(function (j) { if (j && j.room) { paint(j.room); say('🚫 ' + who + ' 님을 강퇴했어요'); } else say(errText(j)); });
    });
    var link = location.origin + '/game/?room=' + code;
    function say(t) { msg.textContent = t; clearTimeout(say.t); say.t = setTimeout(function () { if (msg.textContent === t) msg.textContent = ''; }, 3500); }
    function copyInvite() {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ title: '수강신청 체스', text: '같이 하자! 방 코드 ' + code, url: link }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(link).then(function () { say('초대 링크를 복사했어요!'); }, function () { say('코드 ' + code + ' 를 알려 주세요.'); }); } catch (e) { say('코드 ' + code + ' 를 알려 주세요.'); }
    }
    sh.body.querySelector('.os-bigcode').addEventListener('click', copyInvite);
    lbtn(sh.btns, '🔗 초대', false, copyInvite);
    var go = lbtn(sh.btns, '▶ 게임 시작', true, function () {
      go.disabled = true; roomApi({ op: 'start', code: code }).then(function (j) { if (j && j.room) begin(j.room); else { go.disabled = false; msg.textContent = errText(j); } });
    });
    var early = lbtn(sh.btns, '지금 인원으로 시작', false, function () { if (!confirm('정원이 다 차지 않았어요. 지금 인원으로 시작할까요?')) return; roomApi({ op: 'start', code: code }).then(function (j) { if (j && j.room) begin(j.room); else msg.textContent = errText(j); }); }); early.style.display = 'none';
    lbtn(sh.btns, '← 나가기', false, function () { try { localStorage.removeItem('osong_tft_lobby'); } catch (e) {} roomApi({ op: 'leave', code: code }); showStart(); });
    function begin(r) { if (started) return; started = true; try { localStorage.removeItem('osong_tft_lobby'); } catch (e) {} document.title = '수강신청 체스'; wr.destroy && wr.destroy(); closeLobby(); hideHome(); initNewGame(r.seed, r.code, r.secret); G.pvp = true; G.me = me; G.rngState = hashSeed(r.seed, me, 991, 3); G._rngFn = null; /* 같은 방이어도 상점·증강 뽑기는 사람마다 다르게 */ G.carNames = (r.players || []).filter(function (x) { return x.n !== me; }).map(function (x) { return x.name; }); G.pvpApplied = 0; G.fightRound = -1; G.rs = null; saveState(); pvpStart(); startCarousel(); }
    function paint(r) {
      var prev = seen; seen = {}; r.players.forEach(function (p) { seen[p.n] = p.name; });
      if (prev) {
        r.players.forEach(function (p) { if (!prev[p.n] && p.n !== me) say('👋 ' + p.name + ' 님이 들어왔어요'); });
        Object.keys(prev).forEach(function (k) { if (!seen[k]) say('🚪 ' + prev[k] + ' 님이 나갔어요'); });
        if (r.host === me && room && room.host !== me) say('👑 이제 내가 방장이에요');
      }
      room = r; var isHost = r.host === me; wr.set(r.players, r.max);
      document.title = '(' + r.players.length + '/' + (r.max || 12) + ') 수강신청 체스 대기실';
      sh.sub.textContent = r.players.length + ' / ' + (r.max || 12) + '명 · ' + (isHost ? (r.players.length >= (r.max || 12) ? '모두 모였어요! 시작하세요' : '친구를 기다리는 중') : '방장이 시작하길 기다리는 중');
      pl.classList.toggle('dense', r.players.length > 8);
      var LC = ['#fbbf24', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa', '#fb7185', '#fb923c', '#2dd4bf'], mx = r.max || 12, shown = Math.min(mx, Math.max(8, r.players.length));
      pl.innerHTML = r.players.map(function (p) { return '<div class="l3-pr' + (p.n === me ? ' me' : '') + '"><i style="background:' + LC[Math.abs(p.n) % 8] + '"></i><b>' + esc(p.name) + '</b>' + (p.n === r.host ? '<em>👑</em>' : (isHost && p.n !== me ? '<button type="button" class="l3-kick" data-n="' + p.n + '" title="강퇴">✖</button>' : '')) + '</div>'; }).join('') + Array(Math.max(0, shown - r.players.length) + 1).join('<div class="l3-pr empty"><i></i><b>대기 중…</b></div>') + (mx > shown ? '<div class="l3-more">+' + (mx - shown) + '자리 더</div>' : '');
      sh.title.textContent = '🏠 ' + (r.title || '방'); sh.bar.style.width = Math.min(100, r.players.length / mx * 100) + '%';
      var full = r.players.length >= (r.max || 12);
      go.style.display = isHost ? '' : 'none'; go.disabled = !full; go.textContent = full ? '▶ 게임 시작' : '⏳ ' + r.players.length + '/' + (r.max || 12) + ' 모이면 시작';
      if (isHost && !full && r.players.length >= 2) { early.style.display = ''; early.textContent = '지금 ' + r.players.length + '명으로 시작'; } else early.style.display = 'none';
      if (r.status === 'playing') begin(r);
    }
    paint(room); say('🎮 방향키/WASD 또는 땅을 탭해서 걸어다녀 보세요');
    lobbyTimer = setInterval(function () {
      if (lobbyEl && lobbyEl.__wr) lobbyEl.__wr();
      var mp = wr.me && wr.me(), pb = { op: 'move', code: code }; if (mp) { pb.x = mp.x; pb.z = mp.z; }
      roomApi(pb).then(function (j) {
        if (started) return;
        if (j && j.error === 'kicked') { closeLobby(); document.title = '수강신청 체스'; showHome(); homeMsg('방장이 강퇴해서 나왔어요.'); return; }
        if (j && j.error === 'net') { say('📡 연결이 불안정해요… 다시 연결하는 중'); return; }
        if (j && j.room) { if (j.room.players.some(function (p) { return p.n === me; })) paint(j.room); else roomApi({ op: 'join', code: code }).then(function (j2) { if (j2 && j2.error === 'kicked') { wr.destroy && wr.destroy(); closeLobby(); document.title = '수강신청 체스'; showHome(); homeMsg('방장이 강퇴해서 나왔어요.'); } }); }
        else if (j && j.error === 'no_room') { showHome(); homeMsg('방이 사라졌어요.'); }
      });
    }, 1000);
  }

  // ---- 실시간 대전 (서버는 타이머·상대·체력만 관리, 전투는 각자 같은 시드로 계산) ----
  var pvp = { timer: null, ui: null, busy: false, lastAt: 0 };
  function pvpStart() {
    pvpStop(); G.pvp = true;
    pvp.timer = setInterval(pvpPoll, 1200); pvp.ui = setInterval(pvpUi, 250); roomApi({ op: 'legend', code: G.room, l: myLegend() }); pvpPoll();
  }
  function pvpStop() { stopPeek(); if (pvp.timer) clearInterval(pvp.timer); if (pvp.ui) clearInterval(pvp.ui); pvp.timer = pvp.ui = null; pvp.busy = false; document.getElementById('pillTimer').hidden = true; document.getElementById('rankPanel').hidden = true; var rs0 = document.getElementById('rankStrip'); if (rs0) rs0.hidden = true; }
  function pvpBody() {
    var r = G.rs;
    if (r && r.phase === 'fight' && G.fres && G.fres.round === r.round) return { op: 'fres', code: G.room, round: G.fres.round, won: G.fres.won, surv: G.fres.surv, pen: G.fres.pen };
    if (r && r.phase === 'prep' && !G.out && !fight) return { op: G.ready ? 'ready' : 'board', code: G.room, board: snapshotBoard(), bench: G.bench.filter(Boolean).map(function (u) { return { name: u.name, star: u.star }; }), gold: G.gold | 0, lv: lvOf(), augs: (G.augList || []).slice(0, 4) };
    return { op: 'get', code: G.room };
  }
  function pvpPoll() {
    if (!G || !G.pvp || G.pvpOver || pvp.busy) return;
    var now = Date.now();
    if (document.hidden && now - (pvp.lastAt || 0) < 3500) return;
    pvp.lastAt = now;
    pvp.busy = true;
    roomApi(pvpBody()).then(function (j) {
      pvp.busy = false;
      if (!G || !G.pvp) return;
      if (j && j.room) pvpApply(j.room);
      else if (j && (j.error === 'no_room' || j.error === 'not_member')) { pvpStop(); G.pvpOver = true; showHome(); homeMsg('방이 사라졌어요.'); }
    });
  }
  function pvpSendRes() { pvpPoll(); }

  function handleFeed(r) {
    if (!r.feed) return;
    var mx = 0; r.feed.forEach(function (f) { if (f.id > mx) mx = f.id; });
    if (G.feedSeen == null) { G.feedSeen = mx; return; }   // 처음 들어왔을 때 옛 알림은 건너뜀
    r.feed.forEach(function (f) {
      if (f.id <= G.feedSeen) return;
      if (f.n === G.me) return;
      var big = f.star === 3;
      gToast(big ? '⭐⭐⭐ <b>' + esc(f.name) + '</b> 님이 <b>' + esc(f.unit) + '</b> 3성 완성!!' : '🔥 <b>' + esc(f.name) + '</b> 님이 ' + f.cost + '코스트 <b>' + esc(f.unit) + '</b> ★2 완성', big ? 'feat3' : 'feat2', big ? 7000 : 5000);
      if (window.Sfx26) Sfx26.play(big ? 'merge3' : 'merge2');
    });
    G.feedSeen = Math.max(G.feedSeen, mx);
  }
  function roundSummary(r) {   // 지난 라운드에서 누가 누구를 이겼는지
    var last = r.last || []; if (!last.length) return;
    var nm = {}; r.players.forEach(function (p) { nm[p.n] = p.name; });
    var rows = last.filter(function (x) { return x.won && x.opp; }).map(function (x) { var op = last.filter(function (y) { return y.n === x.opp; })[0]; return '<div><b>' + esc(x.name) + '</b> ⚔ ' + esc(nm[x.opp] || '?') + (op ? ' <small>(남은 ❤' + op.hp + ')</small>' : '') + '</div>'; });
    if (rows.length) gToast('<b>📣 지난 라운드 결과</b><br><small>' + rows.slice(0, 5).join('') + '</small>', 'sum', 7000);
  }
  function pvpApply(r) {
    if (fight && fight.specNames && !G.spec && (r.phase !== 'fight' || r.round !== fight.watchRound)) { stopWatch(); }
    if (r.taken && !G.poolPending) G.taken = r.taken;
    handleFeed(r);
    G.rs = r; G.pvpRound = r.round; G.phaseEndLocal = r.phaseEnd - (r.now - Date.now());
    if (r.me) G.hp = r.me.hp;
    renderRank(r);
    if (r.status === 'over') { pvpFinish(r, true); return; }
    if (r.me && !r.me.alive) { if (!G.out) { G.out = true; G.finished = true; renderAll(); pvpFinish(r, false); } return; }
    if (r.round > G.pvpApplied) {   // 새 라운드 시작: 수입·상점·증강
      G.pvpApplied = r.round; var dd = decIdx(r.round); G.sem = dd.sem; G.round = dd.k;
      G.ready = false; G.fres = null; G.fightRound = -1;
      if (r.round > 0) roundSummary(r);
      startRoundEconomy(); saveState(); renderAll();
      if (r.carR === r.round && r.round > 0) { G.carDone = false; G.carRd = r.round; startDepartToCarousel(startCarousel); } else maybeAugment();   // 스테이지 중간 둥글게 둥글게
    }
    if (r.phase === 'fight' && !fight && G.fightRound !== r.round && !G.fres) {
      G.fightRound = r.round; closeAugForced();
      var o = r.opp || { n: 0 }; G.oppExtra = o.n ? { bench: o.bench || [], gold: o.gold | 0 } : null;
      if (!G.board.length && !o.n) autoDeploy();
      startCombat(o.n ? { n: o.n, name: o.name, board: o.board, myBoard: r.myBoard } : { n: 0 });
    }
    if (r.phase === 'prep') { var b = document.getElementById('btnFight'); b.disabled = !!G.ready || !!fight; b.textContent = G.ready ? '⏳ 다른 친구 기다리는 중' : '✅ 준비 완료'; }
    else if (!fight) { document.getElementById('btnFight').textContent = (G.fres && r.fw != null) ? '⏳ ' + r.fw + '명 전투 중' : '⚔️ 전투 중'; }
    waitBanner(r);
  }
  function waitBanner(r) {   // 내 전투가 먼저 끝났을 때: 아직 진행 중인 친구가 있다고 알려줌
    var el = document.getElementById('waitBanner');
    var on = G && G.pvp && !fight && !G.out && !G.finished && r && r.phase === 'fight' && G.fres && G.fres.round === r.round && r.fw > 0;
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'waitBanner'; el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:55;padding:8px 14px;background:rgba(15,23,42,.92);border:2px solid #fbbf24;border-radius:10px;color:#fde68a;font:800 14px system-ui,sans-serif;text-align:center;pointer-events:none;max-width:92vw'; document.body.appendChild(el); }
    el.hidden = false; el.innerHTML = '⏳ 아직 전투가 진행 중이에요<br><small style="font-weight:600;color:#e5e7eb">' + r.fw + '명이 싸우는 중 · 끝나면 바로 다음 라운드예요 (순위의 이름을 누르면 구경해요)</small>';
  }
  function pvpUi() {
    if (!G || !G.pvp || !G.rs) return;
    var r = G.rs, pill = document.getElementById('pillTimer'), left = Math.max(0, Math.ceil((G.phaseEndLocal - Date.now()) / 1000));
    pill.hidden = false;
    document.getElementById('timerPh').textContent = r.phase === 'prep' ? '🛒' : '⚔️';
    document.getElementById('hudTimer').textContent = r.status === 'over' ? '-' : left;
    pill.classList.toggle('calm', left > 10 || r.phase !== 'prep');
    if (r.phase === 'prep' && !G.ready && !G.out && Date.now() >= G.phaseEndLocal - 300) {
      if (!G.board.length) autoDeploy();
      G.ready = true; pvpPoll();
    }
  }
  function renderRank(r) {
    var rp = document.getElementById('rankPanel'), el = document.getElementById('pvpRank'); rp.hidden = false;
    var oppN = r.opp && r.opp.n;
    var list = r.players.slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp); });
    var rs = document.getElementById('rankStrip');
    if (rs && !G.spec) { rs.hidden = true; rs.innerHTML = list.map(function (p, i) { return '<div class="rs-i' + (p.n === G.me ? ' me' : '') + (p.n === oppN ? ' foe' : '') + (p.alive ? '' : ' dead') + '" data-n="' + p.n + '"><i style="width:' + Math.max(0, p.hp) + '%"></i><b>' + (i + 1) + '</b><span>' + esc(p.name) + '</span><em>' + (p.alive ? p.hp : '✖') + '</em></div>'; }).join(''); placeStrip(); }
    var rkHtml = list.map(function (p, i) {   // 롤체식 우측 로스터: 순위 · 레전드 · 이름 · HP바 · 상대 표시(⚔)
      var hpv = Math.max(0, p.hp | 0), tone = hpv > 60 ? 'hi' : hpv > 30 ? 'mid' : 'lo';
      return '<div class="os-rk-i' + (p.n === G.me ? ' me' : ' visit') + (p.n === oppN ? ' foe' : '') + (p.alive ? '' : ' dead') + (G.peek && G.peek.n === p.n ? ' peeking' : '') + '" data-n="' + p.n + '">' +
        '<span class="rk-pos">' + (i + 1) + '</span><span class="rk-pt"><img class="px-pet-s" alt="" src="' + petUrl(p.lg | 0) + '">' + (p.n === oppN ? '<u class="rk-vs">⚔</u>' : '') + '</span>' +
        '<span class="rk-mid"><b class="rk-nm">' + esc(p.name) + (r.phase === 'prep' && p.ready ? ' <small>✔</small>' : '') + '</b><span class="rk-bar ' + tone + '"><i style="width:' + Math.min(100, hpv) + '%"></i></span></span>' +
        (p.alive && (p.st | 0) >= 2 ? '<u class="rk-st w" title="연승">🔥' + p.st + '</u>' : p.alive && (p.st | 0) <= -2 ? '<u class="rk-st l" title="연패">❄' + (-p.st) + '</u>' : '') + '<span class="rk-hp">' + (p.alive ? hpv : '✖') + '</span>' + (p.em >= 0 ? '<u class="os-emo-show rk-emo">' + EMO_ICONS[p.em] + '</u>' : '') + '</div>';
    }).join('');
    if (el._rk !== rkHtml) { el._rk = rkHtml; el.innerHTML = rkHtml; }   // 같으면 다시 안 그림(클릭 도중 요소 교체 방지)
  }
  function standHtml(r) {
    var st = r.standings || r.players.slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp); }).map(function (p, i) { return { rank: i + 1, n: p.n, name: p.name, hp: p.hp, alive: p.alive }; });
    return st.map(function (p) { return '<div style="display:flex;justify-content:space-between;padding:4px 0;' + (p.n === G.me ? 'color:#0369a1;font-weight:900' : '') + '"><span>' + (p.rank === 1 ? '👑' : p.rank + '위') + ' ' + esc(p.name) + '</span><b>' + (p.alive ? '❤️ ' + p.hp : '탈락') + '</b></div>'; }).join('');
  }

  function awardsHtml(st) {
    function top(key) { var b = null; st.forEach(function (p) { if ((p[key] | 0) > 0 && (!b || p[key] > b[key])) b = p; }); return b; }
    var A = [['🔥 최다 연승', top('ms'), '연승', 'ms'], ['⚔ 최다 승리', top('wins'), '승', 'wins'], ['⭐ 3성 장인', top('ft'), '번', 'ft']].filter(function (a) { return a[1]; });
    if (!A.length) return '';
    return '<div style="margin-top:10px;padding-top:8px;border-top:2px dashed #cbd5e1"><b>🏅 오늘의 어워드</b>' + A.map(function (a) { return '<div style="padding:2px 0">' + a[0] + ' — <b>' + esc(a[1].name) + '</b> (' + a[1][a[3]] + a[2] + ')</div>'; }).join('') + '</div>';
  }
  function pvpFinish(r, over) {
    var st = r.standings || [], mine = st.filter(function (x) { return x.n === G.me; })[0];
    if (over) {
      if (G.pvpOver) return; G.pvpOver = true; G.finished = true; pvpStop(); document.getElementById('pillTimer').hidden = true;
      var champ = mine && mine.rank === 1;
      showModal(champ ? '🏆 우승!' : '🏁 게임 종료', mine ? '최종 ' + mine.rank + '위 / ' + st.length + '명' : '', standHtml(r) + awardsHtml(st), [{ label: '🏠 방 화면으로', pri: true, fn: function () { showStart(); } }]);
    } else {
      showModal('💥 탈락!', '남은 친구들의 결과를 지켜볼 수 있어요', standHtml(r), [{ label: '👀 관전', pri: true }, { label: '🏠 방 화면으로', fn: function () { pvpStop(); G.pvpOver = true; showStart(); } }]);
    }
  }

  // ---- 리틀 레전드 · 친구 판 놀러가기 · 이모트 ----
  var EMO_ICONS = ['❤', '⭐', '💥', '🔥', '💤', '❓'], EMO_TIPS = ['좋아요', '굿!', '헉!', '불타오른다', '졸려', '??'];
  var petUrls = {};
  function petUrl(i) { return petUrls[i] || (petUrls[i] = Icons.pet(i).toDataURL()); }
  function myLegend() { var v = 0; try { v = Number(localStorage.getItem('tft_legend')) || 0; } catch (e) {} return Math.max(0, Math.min(5, v)); }
  function setLegend(i) { try { localStorage.setItem('tft_legend', String(i)); } catch (e) {} document.getElementById('petImg').src = petUrl(i); if (G && G.pvp && G.room) roomApi({ op: 'legend', code: G.room, l: i }); }
  function drawPet(i, x, y, size, name) {
    var bob = Math.round(Math.sin(performance.now() / 260 + x) * 1.5);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = 'rgba(20,20,50,.25)'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.4, size * 0.12, 0, 0, 6.283); ctx.fill();
    ctx.drawImage(Icons.pet(i), Math.round(x - size / 2), Math.round(y - size + bob), size, size);
    if (name) { ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; var tw = ctx.measureText(name).width + 8; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.round(x - tw / 2), Math.round(y + 2), Math.round(tw), 13); ctx.fillStyle = '#1e2a55'; ctx.fillText(name, x, y + 9); }
  }
  var peekTimer = null;
  function stopPeek() {
    if (peekTimer) { clearInterval(peekTimer); peekTimer = null; }
    if (selUnit && selUnit.loc === 'peek') { selUnit = null; var us3 = document.getElementById('unitSideTip'); if (us3) us3.remove(); }
    if (G && G.peek) { G.peek = null; if (G.pvp && G.room) roomApi({ op: 'unpeek', code: G.room }); }
    if (!fight) document.getElementById('fightOverlay').hidden = true;
    document.getElementById('fightOverlay').classList.remove('peek'); selUnit = null;
  }
  function peekPlayer(n) {
    if (!G || !G.pvp || n === G.me || G.pvpOver) return;
    if (fight && fight.specNames) { if (G.watchN === n) { stopWatch(); renderAll(); } else { stopWatch(); peekPlayer(n); } return; }
    if (fight) return;
    if (G.rs && G.rs.phase === 'fight' && ((G.fres && G.fres.round === G.rs.round) || G.out)) { stopPeek(); watchFight(n); return; }
    if (G.peek && G.peek.n === n) { stopPeek(); renderAll(); return; }
    function fetchPeek() { roomApi({ op: 'peek', code: G.room, n: n }).then(function (j) {
      if (!j || !j.peek || fight) return; var _pk = G.peek && G.peek.n === j.peek.n ? JSON.stringify(G.peek.board) : null; G.peek = j.peek; G.peek.gold = G.peek.gold | 0; if (_pk !== JSON.stringify(G.peek.board)) renderAll();   // 판이 바뀌었을 때만 시너지/정보 패널 갱신
      var ov = document.getElementById('fightOverlay'); ov.hidden = false; ov.classList.add('peek');
      document.getElementById('fightLabel').textContent = '👀 ' + j.peek.name + ' 님의 판 구경 중 · ❤ ' + (j.peek.hp | 0) + ' · 💰 ' + (j.peek.gold | 0) + ' — 눌러서 돌아가기';
    }); }
    if (peekTimer) clearInterval(peekTimer);
    fetchPeek(); peekTimer = setInterval(fetchPeek, 1500);
  }
  document.getElementById('fightOverlay').addEventListener('click', function () { if (G && !G.spec && fight && fight.specNames) { stopWatch(); renderAll(); return; } if (G && G.peek && !G.spec) { stopPeek(); renderAll(); } });
  document.getElementById('rankStrip').addEventListener('click', function (e) { var r = e.target.closest ? e.target.closest('.rs-i') : null; if (r && r.dataset.n && G && G.pvp && Number(r.dataset.n) !== G.me) peekPlayer(Number(r.dataset.n)); });
  document.getElementById('pvpRank').addEventListener('click', function (e) { var r = e.target.closest ? e.target.closest('.os-rk-i') : null; if (r && r.dataset.n) { if (G && G.spec) specFocus(Number(r.dataset.n)); else peekPlayer(Number(r.dataset.n)); } });
  (function buildEmoRow() {
    var row = document.getElementById('emoRow'); if (!row) return;
    EMO_ICONS.forEach(function (ic, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-emo-b'; b.title = EMO_TIPS[k]; b.textContent = ic;
      b.addEventListener('click', function () { if (G && G.pvp && G.room) roomApi({ op: 'emote', code: G.room, k: k }).then(function (j) { if (j && j.room) { G.rs = j.room; renderRank(j.room); } }); });
      row.appendChild(b);
    });
  })();
  document.getElementById('petImg').src = petUrl(myLegend());
  document.getElementById('btnPet').addEventListener('click', function () {
    showModal('🐾 리틀 레전드 고르기', '내 판을 지키고, 친구 판에 놀러 갈 때 같이 가는 친구예요', '<div class="os-aug" id="petBox"></div>', [{ label: '닫기' }]);
    var box = document.getElementById('petBox'), m = document.getElementById('modal');
    Icons.petNames.forEach(function (nm, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-augc' + (i === myLegend() ? ' sel' : '');
      b.innerHTML = '<img class="px-pet-l" alt="" src="' + petUrl(i) + '"><b>' + nm + '</b>';
      b.addEventListener('click', function () { setLegend(i); m.hidden = true; });
      box.appendChild(b);
    });
  });
  document.getElementById('btnXp').addEventListener('click', buyXp);

  // ---- 버튼 이벤트 ----
  var btnTod = document.getElementById('btnTod');
  if (btnTod) {
    var syncTod = function () { var on = todOn(); btnTod.title = on ? '시간대 변화 켜짐 (누르면 낮 고정)' : '낮 고정 (누르면 시간대 변화)'; };
    syncTod();
    btnTod.addEventListener('click', function () { try { localStorage.setItem('tftTod', todOn() ? 'off' : 'on'); } catch (e) {} syncTod(); });
  }
  var btnSpeed = document.getElementById('btnSpeed');
  if (btnSpeed) {
    btnSpeed.addEventListener('click', function () {
      if (G && G.pvp) return;
      speedMul = speedMul === 1 ? 2 : 1;
      this.textContent = '⚡ ' + speedMul + '×';
      this.classList.toggle('on', speedMul > 1);
      if (window.Sfx26) Sfx26.play('buy');
    });
  }
  var btnMute = document.getElementById('btnMute');
  if (btnMute && window.Sfx26) {
    var syncMuteBtn = function () {
      var md = Sfx26.mode ? Sfx26.mode() : (Sfx26.isMuted() ? 2 : 0);
      btnMute.textContent = md === 2 ? '🔇' : md === 1 ? '🔈' : '🔊';
      btnMute.title = (md === 2 ? '전체 음소거 (누르면 켜기)' : md === 1 ? '효과음만 켜짐 (배경음 끔)' : '배경음+효과음 켜짐') + ' (우클릭/길게: 볼륨·진동)';
    };
    syncMuteBtn();
    var volSkipClick = false, volHoldT = 0;
    function toggleVolPop() {
      var old = document.getElementById('volPop');
      if (old) { old.remove(); return; }
      var vs = Sfx26.getVols ? Sfx26.getVols() : { bgm: 1, sfx: 1 };
      var hap = Sfx26.getHaptic ? Sfx26.getHaptic() : true;
      var pop = document.createElement('div');
      pop.id = 'volPop'; pop.className = 'os-vol-pop';
      pop.innerHTML =
        '<label>🎵 BGM <input id="volBgm" type="range" min="0" max="100" value="' + Math.round(vs.bgm * 100) + '"></label>' +
        '<label>🔊 효과음 <input id="volSfx" type="range" min="0" max="100" value="' + Math.round(vs.sfx * 100) + '"></label>' +
        '<label class="vhap"><input id="volHap" type="checkbox"' + (hap ? ' checked' : '') + '> 📳 진동(햅틱)</label>';
      document.body.appendChild(pop);
      var rc = btnMute.getBoundingClientRect();
      pop.style.top = Math.round(rc.bottom + 6) + 'px';
      pop.style.right = Math.max(8, Math.round(window.innerWidth - rc.right)) + 'px';
      pop.querySelector('#volBgm').addEventListener('input', function () { if (Sfx26.setBgmVol) Sfx26.setBgmVol(this.value / 100); });
      pop.querySelector('#volSfx').addEventListener('input', function () { if (Sfx26.setSfxVol) Sfx26.setSfxVol(this.value / 100); });
      pop.querySelector('#volHap').addEventListener('change', function () { if (Sfx26.setHaptic) Sfx26.setHaptic(this.checked); });
      setTimeout(function () {
        document.addEventListener('pointerdown', function onOut(ev) {
          if (!pop.isConnected) { document.removeEventListener('pointerdown', onOut); return; }
          if (!pop.contains(ev.target) && ev.target !== btnMute) { pop.remove(); document.removeEventListener('pointerdown', onOut); }
        });
      }, 0);
    }
    btnMute.addEventListener('contextmenu', function (e) { e.preventDefault(); toggleVolPop(); });
    btnMute.addEventListener('pointerdown', function (e) {
      if (e.button === 2) return;
      volSkipClick = false;
      clearTimeout(volHoldT);
      volHoldT = setTimeout(function () { volSkipClick = true; toggleVolPop(); }, 450);
    });
    btnMute.addEventListener('pointerup', function () { clearTimeout(volHoldT); });
    btnMute.addEventListener('pointercancel', function () { clearTimeout(volHoldT); });
    btnMute.addEventListener('click', function () {
      if (volSkipClick) { volSkipClick = false; return; }
      var m = Sfx26.toggle();
      syncMuteBtn();
      if (!m) Sfx26.play('buy');
    });
  }
  if ('ontouchstart' in window) { var ih = document.querySelector('.os-left .os-panel-h:nth-of-type(2) small'); if (ih) ih.textContent = '아이콘을 끌어요'; }
  [['.os-pill.hp', '❤️ 내신 체력', '0이 되면 탈락해요. 지면 상대 생존 유닛 수만큼 더 깎여요.'], ['.os-pill.pop', '👥 필드 인원', '필드에 낼 수 있는 과목 수예요. 레벨이 오르면 늘어나요.'], ['.sh-gold', '💰 학점(골드)', '10골드마다 이자 +1 (최대 5). 연승·연패 보너스도 받아요.'], ['#oddsBar', '🎲 상점 확률', '내 레벨에서 1~5코스트 과목이 나올 확률이에요. 레벨이 오르면 비싼 과목이 잘 나와요.'], ['.sh-lv', '📈 레벨 / 경험치', '경험치를 사거나 매 라운드 +3 얻으면 레벨업해요. 레벨이 높을수록 필드 인원이 늘어요.'], ['#pillTimer', '⏱️ 남은 시간', '준비 시간이 끝나면 자동으로 전투가 시작돼요.']].forEach(function (h) {
    var el = document.querySelector(h[0]); if (el) { el.addEventListener('click', function () { gToast('<b>' + h[1] + '</b><br><small>' + h[2] + '</small>', '', 4500); }); el.style.cursor = 'help'; }
  });
  document.getElementById('btnSynDex').addEventListener('click', showSynDex);
  document.getElementById('btnReroll').addEventListener('click', function () {
    if (G.finished || (G.gold < 2 && !(G.freeRolls > 0))) return;
    if (G.freeRolls > 0) G.freeRolls--; else G.gold -= 2;
    rollShopSlots(); if (window.Sfx26) Sfx26.play('reroll'); saveState(); renderAll();
  });
  var hoverT = null;   // 마우스가 올라간 유닛 칸 (E 판매 · W 이동용)
  document.addEventListener('mousemove', function (e) {
    if (!G || car || DRAG) return;
    if (e.target !== cv) { hoverT = null; return; }   // 상점·패널 등 UI 위에서는 뒤에 가려진 유닛을 잡지 않음
    try { var t = targetAt(e); hoverT = t && unitAt(t) ? t : null; } catch (_) { hoverT = null; }
  });
  window.__tftHover = function () { return hoverT; };   // 점검용
  function hotUnitT() {   // 마우스 아래 유닛 → 없으면 선택된 유닛
    if (hoverT && unitAt(hoverT)) return hoverT;
    syncSel();
    if (selUnit) return selUnit.loc === 'board' ? { loc: 'board', r: selUnit.r, c: selUnit.c, idx: selUnit.idx } : { loc: 'bench', idx: selUnit.idx };
    return null;
  }
  window.addEventListener('keydown', function (e) {   // 롤체 단축키: D 리롤 · F 경험치 · E 판매 · W 이동 · 1~5 상점 구매 (+ R 리롤 · L 잠금 · Esc 선택 해제)
    if (!G || e.ctrlKey || e.metaKey || e.altKey || car || !document.getElementById('home').hidden || !document.getElementById('modal').hidden) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var k = (e.key || '').toLowerCase(), cd = e.code || '';
    if (k === 'escape') { if (selUnit) { selUnit = null; renderAll(); } return; }
    if (e.repeat && !/^Digit/.test(cd)) return;
    var dg = /^Digit([1-5])$/.exec(cd);
    if (dg) { buySlot(Number(dg[1]) - 1); e.preventDefault(); return; }
    if (k === 'd' || k === 'ㅇ' || k === 'r' || k === 'ㄱ') { if (!fight) document.getElementById('btnReroll').click(); }
    else if (k === 'f' || k === 'ㄹ') { var bx = document.getElementById('btnXp'); if (bx && !bx.disabled) bx.click(); }
    else if (k === 'l' || k === 'ㅣ') document.getElementById('btnLock').click();
    else if (k === 'e' || k === 'ㄷ') {
      var ht = hoverT && unitAt(hoverT) ? hoverT : null;
      if (!ht) { sellSelected(); return; }
      var hu = unitAt(ht);
      selUnit = ht.loc === 'board' ? { loc: 'board', idx: G.board.indexOf(hu), r: ht.r, c: ht.c, id: hu.id } : { loc: 'bench', idx: ht.idx, id: hu.id };
      hoverT = null; sellSelected();
    }
    else if (k === 'w' || k === 'ㅈ') {
      if (fight) return;
      var wt = hotUnitT(); if (!wt) return;
      var wu = unitAt(wt); if (!wu) return;
      if (wt.loc === 'board') { var fb = G.bench.indexOf(null); if (fb >= 0) { moveUnit({ loc: 'board', r: wt.r, c: wt.c }, { loc: 'bench', idx: fb }); selUnit = null; hoverT = null; saveState(); renderAll(); } }
      else {
        if (G.board.length >= popCap()) return;
        var spot = null;
        for (var rr = 3; rr >= 0 && !spot; rr--) for (var cc = 0; cc < 7 && !spot; cc++) if (!G.board.some(function (x) { return x.r === rr && x.c === cc; })) spot = { r: rr, c: cc };
        if (spot) { moveUnit({ loc: 'bench', idx: wt.idx }, { loc: 'board', r: spot.r, c: spot.c }); selUnit = null; hoverT = null; saveState(); renderAll(); }
      }
    }
  });
  document.getElementById('btnLock').addEventListener('click', function () {
    G.locked = !G.locked; saveState(); renderAll();
  });
  document.getElementById('btnAuto').addEventListener('click', autoDeploy);
  document.getElementById('btnFight').addEventListener('click', function () {
    if (G && G.pvp) { if (G.ready || fight || G.finished) return; if (!G.board.length) autoDeploy(); G.ready = true; this.disabled = true; pvpPoll(); renderAll(); return; }
    startCombat();
  });
  document.getElementById('btnSide').addEventListener('click', function () { document.body.classList.toggle('side-open'); });
  document.getElementById('seedBadge').addEventListener('click', function () {
    var url = location.origin + '/game/' + (G.room ? '?room=' + G.room : '?seed=' + G.seed);
    try { navigator.clipboard.writeText(url); } catch (e) {}
    var self = this, back = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    this.textContent = '링크 복사됨!'; setTimeout(function () { self.textContent = back; }, 1200);
  });
  document.getElementById('btnGuide').addEventListener('click', function () {
    showModal('📖 수강신청 체스 가이드', '오송고 110개 과목으로 즐기는 오토배틀러',
      '1) 아래 상점에서 과목을 구매해 대기석·필드에 배치하세요.<br>2) 같은 과목 3개가 모이면 자동으로 ★2성/★3성으로 진화해요.<br>3) 교과(국·수·영·사·과 등)와 🤖AI특화 시너지를 맞춰보세요.<br>4) 중간/기말고사를 이기면 시험 아이템을 얻어요.<br>5) 같은 시드 URL(?seed=번호)로 친구와 점수를 겨뤄보세요!<br>6) 🐾 내 레전드는 바닥을 우클릭(폰은 빈 땅 탭)하면 걸어가요. ✨ 구슬 위를 지나가거나 눌러서 주워요.<br>7) 👀 오른쪽 순위에서 친구 이름을 누르면 친구 판에 놀러가서 시너지·챔피언 정보를 볼 수 있어요.<br>8) ⚔ 전투 중에도 챔피언을 누르면 정보가 나와요. 🖼 버튼으로 화질(길게 누르면 선명도)을 바꿔요.',
      [{ label: '확인', pri: true }]);
  });

  // ---------- 관전(중계) 모드: /game/?spec=방코드 — 선생님·관리자·전자칠판 계정이 친구들의 전투를 큰 화면으로 본다 ----------
  var SPEC = null;
  function specMsg(t) { var ov = document.getElementById('fightOverlay'); ov.hidden = false; ov.classList.add('peek'); document.getElementById('fightLabel').textContent = t; }
  function startSpectate(code) {
    document.body.classList.add('spec');
    initNewGame(1); G.spec = true; G.me = 0; G.room = code; G.finished = false;
    SPEC = { code: code, rs: null, focus: 0, shownRound: -1, busy: false };
    document.getElementById('seedBadge').textContent = '📺 방 ' + code;
    document.getElementById('hudHp').parentNode.hidden = true; document.getElementById('hudPop').parentNode.hidden = true;
    document.getElementById('btnPet').hidden = true;
    document.getElementById('rankPanel').hidden = false;
    document.querySelector('#rankPanel .os-hint').textContent = '이름을 누르면 그 친구 전투·판을 크게 봐요!';
    document.getElementById('emoRow').hidden = true;
    specMsg('📺 중계 연결 중…');
    bcInit();
    if (window.__setQuality && !/[?&]q=/.test(location.search)) try { window.__setQuality(2); } catch (e) {}
    specKeepAlive();
    SPEC.timer = setInterval(specPoll, 600); SPEC.ui = setInterval(specUi, 300); specPoll();   // 600ms 틱, 실제 요청 간격은 specPoll 이 상황에 맞춰 조절
  }
  function specPoll() {
    if (!SPEC || SPEC.busy) return;
    if (SPEC.mock && SPEC.rs) { SPEC.okAt = Date.now(); SPEC.rs.now = Date.now(); return; }
    var rs0 = SPEC.rs, gap = document.hidden ? 5000 : !rs0 ? 1200 : rs0.status === 'lobby' ? 1000 : rs0.status === 'over' ? 6000 : 1200;   // 대기실·종료 후·숨김 탭은 천천히
    if (SPEC.fail > 0) gap = Math.min(8000, Math.round(1200 * Math.pow(1.5, Math.min(5, SPEC.fail))));
    if (Date.now() - (SPEC.reqAt || 0) < gap) return;
    SPEC.busy = true; SPEC.reqAt = Date.now();
    var sp = SPEC;
    roomApi({ op: 'spec', code: sp.code, sig: sp.sig || undefined }).then(function (j) {
      sp.busy = false; if (SPEC !== sp) return;
      if (j && j.same && sp.rs) { sp.fail = 0; sp.okAt = Date.now(); sp.rs.now = j.now; sp.rsAt = Date.now(); sp.endLocal = sp.rs.phaseEnd - (j.now - Date.now()); var lb = document.getElementById('bcLive'); if (lb && lb.classList.contains('off')) { lb.className = 'bc-live'; lb.textContent = '🔴 LIVE'; } }
      else if (j && j.spec) { sp.sig = j.spec.sig; sp.gone = 0; sp.fail = 0; sp.okAt = Date.now(); specApply(j.spec); }
      else if (j && j.error === 'no_room') { if (!sp.gone) sp.gone = Date.now(); specMsg('방이 사라졌거나 아직 열리지 않았어요 · 새 방이 열리면 자동으로 연결돼요'); }
      else if (j && (j.error === 'forbidden' || j.error === 'unauthorized')) specMsg('중계는 선생님·관리자·전자칠판 계정에서만 볼 수 있어요');
      else specLost();
    }, function () { sp.busy = false; specLost(); });
  }
  function specKeepAlive() {   // 칠판이 절전으로 꺼지거나 연결이 오래 끊겨도 스스로 복구
    var getWl = function () { try { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} };
    getWl(); document.addEventListener('visibilitychange', function () { if (!document.hidden) getWl(); });
    setInterval(function () {   // 60초 넘게 정상 응답이 없으면 새로고침 (10분에 5번까지만)
      if (!SPEC || document.hidden) return; var last = SPEC.okAt || SPEC.t0 || (SPEC.t0 = Date.now());
      if (Date.now() - last < 60000) return;
      try { var a = JSON.parse(sessionStorage.getItem('specReload') || '[]').filter(function (t) { return Date.now() - t < 600000; }); if (a.length >= 5) return; a.push(Date.now()); sessionStorage.setItem('specReload', JSON.stringify(a)); } catch (e) {}
      location.reload();
    }, 10000);
    setInterval(specNextRoom, 5000);
  }
  function specNextRoom() {   // 게임이 끝났거나 방이 사라졌으면, 열려 있는 다른 방(대기실 우선)으로 자동 이동 → 반 화면은 계속 켜 둬도 됨
    if (!SPEC || SPEC.hop || SPEC.mock) return; var r = SPEC.rs, gone = SPEC.gone && Date.now() - SPEC.gone > 8000, fin = r && r.status === 'over' && SPEC.overAt && Date.now() - SPEC.overAt > 30000;
    if (!gone && !fin) return; SPEC.hop = true;
    roomApi({ op: 'list' }).then(function (j) {
      var l = (j && j.rooms || []).filter(function (x) { return x.code !== SPEC.code && x.status !== 'over'; })[0];
      if (l) location.replace(location.pathname + '?spec=' + l.code); else if (SPEC) SPEC.hop = false;
    }, function () { if (SPEC) SPEC.hop = false; });
  }
  function specLost() {   // 연속 실패 시 화면에 알리고, 마지막 상태는 그대로 둔 채 계속 재시도
    if (!SPEC) return; SPEC.fail = (SPEC.fail || 0) + 1;
    if (SPEC.fail === 3 && typeof wsKill === 'function') try { wsKill(); } catch (e) {}
    if (SPEC.fail >= 3 && !SPEC.rs) specMsg('📡 중계 서버에 다시 연결하는 중…');
    var b = document.getElementById('bcLive'); if (b && SPEC.fail >= 3) { b.className = 'bc-live off'; b.textContent = '📡 재연결 중'; }
  }
  function specPlayer(n) { var P = SPEC.rs ? SPEC.rs.players : []; for (var i = 0; i < P.length; i++) if (P[i].n === n) return P[i]; return null; }
  function bcWipe() {
    var el = document.getElementById('bcWipe');
    if (!el) { el = document.createElement('div'); el.id = 'bcWipe'; el.className = 'bc-wipe'; document.body.appendChild(el); }
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  }
  function nearStar3(p) {
    if (!p) return null;
    var cnt = {};
    (p.board || []).concat(p.bench || []).forEach(function (u) {
      if (!u || !u.name) return;
      cnt[u.name] = (cnt[u.name] || 0) + (u.star >= 3 ? 9 : u.star === 2 ? 3 : 1);
    });
    var keys = Object.keys(cnt);
    for (var i = 0; i < keys.length; i++) if (cnt[keys[i]] >= 7 && cnt[keys[i]] <= 8) return { name: keys[i], cnt: cnt[keys[i]] };
    return null;
  }
  function specAutoFocus(r) {   // 포커스가 없거나 탈락했으면 전투가 있는 첫 플레이어 + 자동 중계 감독
    if (BC && BC.pinUntil && Date.now() < BC.pinUntil) return;
    var f = specPlayer(SPEC.focus);
    var P = r.players.filter(function (p) { return p.alive; });
    var real = P.filter(function (p) { return r.pairs[p.n] > 0 && !r.ghost[p.n]; });
    if (!f || !f.alive) {
      SPEC.focus = P.length ? P[0].n : 0;
      if (real.length) SPEC.focus = real[0].n;
    }
    if (BC && BC.auto && r.phase === 'fight' && BC.dirRound !== r.round) {   // 자동 중계: 탈락 위기 또는 1위 vs 2위 빅매치를 우선 비춘다
      BC.dirRound = r.round; var bestN = 0, bestS = 1e9;
      var alSorted = P.slice().sort(function (a, b) { return b.hp - a.hp; }), top1 = alSorted[0], top2 = alSorted[1];
      (real.length ? real : P).forEach(function (p) {
        var op = specPlayer(r.pairs[p.n] || 0), minHp = Math.min(p.hp, op ? op.hp : 999);
        var sc = minHp <= 20 ? (-1000 + minHp) : (top1 && top2 && op && ((p.n === top1.n && op.n === top2.n) || (p.n === top2.n && op.n === top1.n)) ? -500 : minHp + (op ? 0 : 20));
        if (sc < bestS) { bestS = sc; bestN = p.n; }
      });
      if (bestN && bestN !== SPEC.focus) { SPEC.focus = bestN; SPEC.shownRound = -1; if (fight) { fight = null; hideResultOverlay(); } }
    }
  }
  function specDirectNext() {   // 자동 중계: 이번 라운드에 아직 안 본 진행 중 대전 중 가장 박빙인(체력 낮은) 경기로 넘어간다
    var r = SPEC && SPEC.rs; if (!r || r.phase !== 'fight' || r.status !== 'playing') return false;
    var W = SPEC.watched || (SPEC.watched = {}), done = r.done || [], best = 0, bestS = 1e9;
    r.players.forEach(function (p) {
      if (!p.alive || W[r.round + ':' + p.n] || done.indexOf(p.n) >= 0) return;
      var o = r.pairs[p.n] || 0, op = o ? specPlayer(o) : null; if (o && (W[r.round + ':' + o] || r.ghost[p.n])) return;
      var sc = Math.min(p.hp, op ? op.hp : 999) + (op ? 0 : 20); if (sc < bestS) { bestS = sc; best = p.n; }
    });
    if (!best) return false;
    bcWipe();
    SPEC.focus = best; SPEC.shownRound = r.round; document.querySelectorAll('#pvpRank .os-rk-i').forEach(function (e) { e.classList.toggle('peeking', Number(e.dataset.n) === best); });
    return specStartFight(best);
  }
  function specApply(r) {
    SPEC.rs = r; SPEC.rsAt = Date.now(); G.seed = r.seed; var dd = decIdx(r.round); G.sem = dd.sem; G.round = dd.k; SPEC.endLocal = r.phaseEnd - (r.now - Date.now());
    if (r.round !== SPEC._pruneRd) {
      SPEC._pruneRd = r.round;
      var keepFrom = Math.max(0, r.round - 2);
      if (SPEC.ai) Object.keys(SPEC.ai).forEach(function (k) { if (Number(k.split(':')[0]) < keepFrom) delete SPEC.ai[k]; });
      if (SPEC.watched) Object.keys(SPEC.watched).forEach(function (k) { if (Number(k.split(':')[0]) < keepFrom) delete SPEC.watched[k]; });
      if (SPEC.mvp) Object.keys(SPEC.mvp).forEach(function (k) { if (Number(k) < keepFrom) delete SPEC.mvp[k]; });
      if (SPEC.hl) Object.keys(SPEC.hl).forEach(function (k) { if (Number(k) < keepFrom) delete SPEC.hl[k]; });
    }
    renderRank(r); specAutoFocus(r); bcUpdate(r);
    document.querySelectorAll('#pvpRank .os-rk-i').forEach(function (e) { e.classList.toggle('peeking', Number(e.dataset.n) === SPEC.focus); });
    if (r.status === 'lobby') { var ov0 = document.getElementById('fightOverlay'); if (ov0) ov0.hidden = true; return; }
    if (r.status === 'over') { if (!SPEC.over) { SPEC.over = true; SPEC.overAt = Date.now(); if (fight) { fight = null; hideResultOverlay(); } bcPodium(r); } return; }
    if (fight && fight.replay && r.phase === 'fight') { fight = null; hideResultOverlay(); SPEC.focus = SPEC.liveFocus || SPEC.focus; SPEC.shownRound = -1; }
    if (r.phase === 'fight' && !fight && SPEC.shownRound !== r.round) { SPEC.shownRound = r.round; if (!specStartFight(SPEC.focus)) specShowBoard(); }
    else if (r.phase === 'prep' || (!fight && r.phase === 'fight')) specShowBoard();
  }
  function specShowBoard() {
    var p = specPlayer(SPEC.focus); if (!p || fight) return;
    G.peek = { n: p.n, name: p.name, hp: p.hp, lg: p.lg | 0, gold: p.gold | 0, board: p.board || [] };
    var ov = document.getElementById('fightOverlay'); ov.hidden = false; ov.classList.add('peek');
    var r = SPEC.rs; document.getElementById('fightLabel').textContent = '📺 ' + p.name + ' 님의 판 · ' + (r.phase === 'prep' ? '준비 중 🛒' : '전투 대기 ⚔️');
  }
  function specSnap(r) {   // 이번 라운드 전투 시작 시점의 대진·보드·시드를 저장 (다시보기용, 최근 4라운드만)
    var H = SPEC.hist || (SPEC.hist = {}); if (H[r.round]) return;
    H[r.round] = { round: r.round, seed: r.seed, pairs: r.pairs, ghost: r.ghost, players: r.players.map(function (p) { return { n: p.n, name: p.name, alive: p.alive, board: p.board || [] }; }) };
    Object.keys(H).map(Number).sort(function (a, b) { return a - b; }).slice(0, -4).forEach(function (k) { delete H[k]; });
  }
  function specStartFight(focusN, snap) {
    var r = snap || SPEC.rs, me = snap ? snap.players.filter(function (p) { return p.n === focusN; })[0] : specPlayer(focusN); if (!me || !me.alive || fight) return false;
    var pOf = snap ? function (n) { return snap.players.filter(function (p) { return p.n === n; })[0] || null; } : specPlayer;
    if (!snap) specSnap(r);
    var opN = r.pairs[focusN] || 0, op = opN ? pOf(opN) : null; if (opN && !op) return false;
    var lo = Math.min(focusN, opN), hi = Math.max(focusN, opN), A, B, nA, nB;
    if (opN) { var pl = pOf(lo), ph = pOf(hi); A = pl.board || []; B = ph.board || []; nA = pl.name; nB = ph.name; }
    else { A = me.board || []; SPEC.ai = SPEC.ai || {}; var ak = r.round + ':' + focusN; B = SPEC.ai[ak] || (snap ? null : (SPEC.ai[ak] = buildEnemyTeam())); if (!B) return false; nA = me.name; nB = '몬스터'; }   // AI 적 팀은 라운드·플레이어별로 고정(보는 사람 바꿔도 같은 상대)
    if (!A.length && !B.length) return false;
    var seed = hashSeed(r.seed, r.round, lo, hi), aSyn = calcSynergies(A), bSyn = calcSynergies(B), units = [];
    A.forEach(function (u, i) { units.push(makeCombatUnit(u, 0, aSyn, { x: u.c + 0.5 + hexOff(4 + u.r), y: 4.5 + u.r }, true, i)); });
    B.forEach(function (u, i) { units.push(makeCombatUnit(u, 1, bSyn, opN ? { x: 7.5 - (u.c + 0.5 + hexOff(4 + u.r)), y: 3.5 - u.r } : { x: u.c + 0.5 + hexOff(u.r), y: u.r + 0.5 }, false, i + 3)); });
    G.peek = null; if (SPEC && !snap) { var W = SPEC.watched || (SPEC.watched = {}); W[r.round + ':' + focusN] = 1; if (opN) W[r.round + ':' + opN] = 1; }
    fight = {
      units: units, projs: [], pops: [], fx: [], t: 0, acc: 0, aiLearnT: 0, rng: makeRng(seed), flip: false, myTeam: 0, oppN: opN, oppName: nB,
      reviveUsed: [!(aSyn.grpCounts['제2외국어'] >= 2), !(bSyn.grpCounts['제2외국어'] >= 2)], ai9: [aSyn.aiCount >= 8, bSyn.aiCount >= 8],
      shake: 0, banner: null, bannerT: 0, done: false, away: false, rival: opN || 1, intro: 0, introMax: 0.01, specNames: [nA, nB], syIco: [bcSynIcons(A), bcSynIcons(B)], syDet: [bcSynDetail(A), bcSynDetail(B)]
    };
    if (snap) fight.replay = true;
    else { var el0 = Math.max(0, Math.min(34, (r.now - (r.phaseEnd - 60000)) / 1000 + (Date.now() - SPEC.rsAt) / 1000 - 1.0));   // 이 라운드 전투가 시작된 뒤 지난 시간 → 그만큼 빨리 감아서 이어서 보여 줌
      if (el0 > 0.4) specFastForward(el0); }
    var ov = document.getElementById('fightOverlay'); ov.hidden = false; ov.classList.add('peek'); document.getElementById('fightLabel').textContent = (snap ? '⏪ 다시보기 · ' : '⚔️ ') + nA + '  VS  ' + nB;
    if (window.Sfx26) { Sfx26.setMode('combat', false); Sfx26.play('portal'); }
    return true;
  }
  function specFastForward(sec) {   // 전투를 처음부터 다시 계산해 지금 시점까지 효과음·이펙트 없이 감는다 (같은 시드라 항상 같은 장면)
    var F = window.Fx2D, S = window.Sfx26; window.Fx2D = null; window.Sfx26 = null;
    try { var n = 0; while (fight && !fight.done && fight.t < sec && n++ < 4000) stepCombat(STEP); }
    finally { window.Fx2D = F; window.Sfx26 = S; }
    if (fight) { fight.fx.length = 0; fight.pops.length = 0; fight.shake = 0; fight.hitStop = 0; }
  }
  function specResult(winner, surv) {   // 중계 전투가 끝난 순간: 승자 배너 문구 + MVP 집계 + 해설
    if (!SPEC || !SPEC.rs || !fight) return '';
    var r = SPEC.rs, mv = null; fight.units.forEach(function (u) { if (!mv || (u.dmgDone || 0) > (mv.dmgDone || 0)) mv = u; });
    var wn = fight.specNames[winner], ln = fight.specNames[1 - winner], extra = '';
    if (mv && mv.dmgDone > 0) {
      extra = ' · ⚔️ MVP ' + mv.name + ' ' + Math.round(mv.dmgDone);
      var M = SPEC.mvp || (SPEC.mvp = {}), cur = M[r.round]; if (!cur || mv.dmgDone > cur.d) M[r.round] = { d: mv.dmgDone, unit: mv.name, star: mv.star, who: fight.specNames[mv.team] };
      if (window.Arena3D && Arena3D.spotlight) Arena3D.spotlight(mv.x, mv.y, 2.2);
    }
    var hs = (surv === 1 ? 3 : 0) + (mv ? Math.min(2, mv.dmgDone / 400) : 0) + (fight.oppN ? 1 : 0), HL = SPEC.hl || (SPEC.hl = {});
    if (BC) {
      var lo0 = fight.oppN ? Math.min(SPEC.focus, fight.oppN) : SPEC.focus, hi0 = fight.oppN ? Math.max(SPEC.focus, fight.oppN) : 0;
      var wp = specPlayer(winner === 0 ? lo0 : hi0), lp = specPlayer(winner === 0 ? hi0 : lo0);
      if (wp && wp.hp >= 1 && wp.hp <= 5) { hs += 5; bcSay('😱 <b>실피 기적!</b> ' + esc(wn) + ' 님 체력 ' + wp.hp + '로 극적 생존!!', 'big'); }
      else if (surv === 1) { var cT = ['😮 <b>' + esc(wn) + '</b> 님, 마지막 1명으로 승리! ' + esc(ln) + ' 님 아깝다…', '⚡ 단 한 명 남은 <b>' + esc(wn) + '</b> 님의 짜릿한 클러치 승리!', '🔥 끝까지 버틴 <b>' + esc(wn) + '</b>! 마지막 1인이 판을 뒤집었어요']; bcSay(cT[(r.round + surv) % cT.length], 'big'); }
      else if (wp && lp && fight.oppN && wp.hp <= 30 && lp.hp > wp.hp + 20) { var uT = ['🔥 <b>' + esc(wn) + '</b> 님 위기 탈출! 체력 ' + wp.hp + '로 역전승', '💥 대역전! 열세였던 <b>' + esc(wn) + '</b> 님이 승리를 거머쥡니다!']; bcSay(uT[(r.round + wp.hp) % uT.length], 'big'); }
      if (mv && mv.dmgDone > 150) bcSay('⚔️ 이 경기 MVP <b>' + esc(mv.name) + '</b> (' + esc(fight.specNames[mv.team]) + ') 피해 ' + Math.round(mv.dmgDone));
    }
    if (!fight.replay && (!HL[r.round] || hs > HL[r.round].s)) HL[r.round] = { s: hs, n: SPEC.focus };
    return extra;
  }
  function specFightEnd() {
    var wasReplay = fight && fight.replay;
    fight = null; if (wasReplay && SPEC) { SPEC.shownRound = -1; SPEC.focus = SPEC.liveFocus || SPEC.focus; SPEC.rotAt = Date.now(); } hideResultOverlay(); if (window.Sfx26) Sfx26.setMode('prep', false);
    if (G.spec) { if (!(BC && BC.auto && specDirectNext())) specShowBoard(); return; }
    stopWatch(); G.watchN = 0; renderAll();
  }
  // 내 전투가 끝난 뒤(또는 탈락 후) 다른 친구의 전투를 실시간으로 구경 — 몬스터전·대전 모두
  function stopWatch() { if (fight && fight.specNames && !G.spec) fight = null; hideResultOverlay(); var ov = document.getElementById('fightOverlay'); if (!fight) ov.hidden = true; ov.classList.remove('peek'); G.watchN = 0; }
  function watchFight(n) {
    roomApi({ op: 'spec', code: G.room }).then(function (j) {
      if (!j || !j.spec || fight || !G.rs || G.rs.phase !== 'fight') return;
      SPEC = { code: G.room, rs: j.spec, rsAt: Date.now(), focus: n, ai: {}, busy: false };
      G.watchN = n; G.watchRound = j.spec.round;
      if (!specStartFight(n)) { SPEC = null; G.watchN = 0; return; }
      fight.watchRound = j.spec.round;
      document.getElementById('fightLabel').textContent = '👀 ' + fight.specNames[0] + (fight.oppN ? '  VS  ' + fight.specNames[1] : ' · 몬스터전') + ' — 눌러서 돌아가기';
    });
  }
  function specFocus(n) {
    if (!SPEC || !SPEC.rs) return;
    if (SPEC.focus !== n) bcWipe();
    SPEC.focus = n;
    document.querySelectorAll('#pvpRank .os-rk-i').forEach(function (e) { e.classList.toggle('peeking', Number(e.dataset.n) === n); });
    if (fight) { fight = null; hideResultOverlay(); }
    if (SPEC.rs.phase === 'fight') { if (!specStartFight(n)) specShowBoard(); } else specShowBoard();
  }

  // ---------- 중계 방송 화면(이스포츠 느낌): 대기실 · 전광판 · VS 바 · 실시간 해설 · 자동 감독 ----------
  var BC = null, BC_TIPS = ['⭐ 같은 챔피언 3장이 모이면 한 단계 진화해요', '🧩 같은 교과를 모으면 시너지가 켜져요', '🎡 캐러셀에서는 체력이 낮은 사람이 먼저 골라요', '💰 학점 10마다 이자 +1! 아껴 두면 불어나요', '🛡️ 탱커는 앞줄, 원거리 딜러는 뒷줄에 두세요', '📚 학기가 지나면 상점 등급이 올라가요'];
  var BC_AVA = ['🧑‍🎓', '👩‍🎓', '🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🐧', '🦄', '🐙', '🐯'];
  function bcEl(id, cls, parent) { var e = document.createElement('div'); e.id = id; e.className = cls; (parent || document.body).appendChild(e); return e; }
  function bcInit() {
    if (BC) return;
    BC = { auto: true, lines: [], prev: null, names: {}, dirRound: -1, tip: 0, hpHist: {}, hpRd: -1, prevRanks: {}, emSeen: {} };
    BC.lobby = bcEl('bcLobby', 'bc-lobby'); BC.lobby.hidden = true;
    BC.score = bcEl('bcScore', 'bc-score');
    BC.score.addEventListener('click', function (ev) {
      var e = ev.target.closest && ev.target.closest('.bc-sc-r'); if (!e) return;
      if (BC.auto) { BC.pinUntil = Date.now() + 30000; BC.btn.textContent = '📌 30s 고정 (자동 복귀)'; }
      specFocus(Number(e.dataset.n));
    });
    BC.augs = bcEl('bcAugs', 'bc-augs'); BC.augs.hidden = true;
    BC.dps = bcEl('bcDps', 'bc-dps'); BC.dps.hidden = true;
    BC.ticker = bcEl('bcTicker', 'bc-ticker'); BC.ticker.hidden = true;
    BC.car = bcEl('bcCar', 'bc-car'); BC.car.hidden = true;
    BC.pip = bcEl('bcPip', 'bc-pip'); BC.pip.hidden = true;
    BC.pip.addEventListener('click', function (ev) { var c = ev.target.closest && ev.target.closest('.bc-pip-c'); if (c) specFocus(Number(c.dataset.n)); });
    BC.vs = bcEl('bcVs', 'bc-vs'); BC.vs.hidden = true; BC.cap = bcEl('bcCap', 'bc-cap');
    BC.sum = bcEl('bcSum', 'bc-sum'); BC.sum.hidden = true; BC.sum.addEventListener('click', function () { BC.sum.hidden = true; });
    BC.live = bcEl('bcLive', 'bc-live'); BC.live.textContent = '🔴 LIVE';
    BC.btn = document.createElement('button'); BC.btn.type = 'button'; BC.btn.id = 'bcAuto'; BC.btn.className = 'bc-auto on'; BC.btn.textContent = '🎬 자동 중계 ON';
    BC.btn.addEventListener('click', function () { BC.auto = !BC.auto; BC.dirRound = -1; BC.pinUntil = 0; BC.btn.classList.toggle('on', BC.auto); BC.btn.textContent = BC.auto ? '🎬 자동 중계 ON' : '🎬 자동 중계 OFF'; });
    document.body.appendChild(BC.btn);
    BC.tv = document.createElement('button'); BC.tv.type = 'button'; BC.tv.id = 'bcTv'; BC.tv.className = 'bc-tv'; BC.tv.textContent = '📺 큰글씨';
    BC.tv.addEventListener('click', function () { document.body.classList.toggle('bc-big'); BC.tv.classList.toggle('on', document.body.classList.contains('bc-big')); });
    document.body.appendChild(BC.tv);
    setInterval(function () { if (BC) { BC.tip = (BC.tip + 1) % BC_TIPS.length; var t = document.getElementById('bcTip'); if (t) t.textContent = BC_TIPS[BC.tip]; bcCapRender(); } }, 4000);
  }
  function bcBreakBanner(html) {
    var el = document.getElementById('bcBreak');
    if (!el) { el = document.createElement('div'); el.id = 'bcBreak'; el.className = 'bc-break'; document.body.appendChild(el); }
    el.innerHTML = html;
    el.hidden = false;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(bcBreakBanner.t);
    bcBreakBanner.t = setTimeout(function () { el.hidden = true; }, 4200);
    if (window.Sfx26) try { if (Sfx26.duck) Sfx26.duck(900); Sfx26.play('merge3'); } catch (e) {}
  }
  function bcSay(html, cls) { if (!BC) return; BC.lines.push({ t: Date.now(), html: html, cls: cls || '' }); if (BC.lines.length > 6) BC.lines.shift(); bcCapRender(); if (window.Sfx26 && cls === 'big') { try { if (Sfx26.duck) Sfx26.duck(700); Sfx26.play('merge2'); } catch (e) {} } }
  function bcCapRender() {
    if (!BC) return; var now = Date.now(); BC.lines = BC.lines.filter(function (l) { return now - l.t < 14000; });
    BC.cap.innerHTML = BC.lines.slice(-3).map(function (l, i, a) { return '<div class="bc-line ' + l.cls + (i === a.length - 1 ? ' new' : '') + '">' + l.html + '</div>'; }).join('');
    BC.cap.hidden = !BC.lines.length;
  }
  function bcSynIcons(board) { try { return calcSynergies(board || []).list.filter(function (x) { return x.tier > 0; }).slice(0, 4).map(function (x) { return x.ico; }).join(''); } catch (e) { return ''; } }
  function bcSynDetail(board) { try { return calcSynergies(board || []).list.filter(function (x) { return x.tier > 0; }).slice(0, 3).map(function (x) { return x.ico + x.name + ' ' + x.count; }).join(' · '); } catch (e) { return ''; } }
  function drawHpChart(cv, r) {
    if (!cv || !BC || !BC.hpHist) return;
    var g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(8,12,28,.85)'; g.fillRect(0, 0, W, H);
    var cols = ['#fbbf24', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa', '#fb923c'];
    var P = (r.players || []).slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp); }).slice(0, 6);
    var maxLen = 2; P.forEach(function (p) { var a = BC.hpHist[p.n] || []; if (a.length > maxLen) maxLen = a.length; });
    P.forEach(function (p, idx) {
      var a = BC.hpHist[p.n]; if (!a || a.length < 2) return;
      g.strokeStyle = cols[idx % cols.length]; g.lineWidth = 2; g.beginPath();
      a.forEach(function (hp, i) {
        var x = 8 + (i / (maxLen - 1)) * (W - 16), y = H - 8 - (Math.max(0, Math.min(100, hp)) / 100) * (H - 16);
        i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      });
      g.stroke();
    });
  }
  function bcEmotePop(name, ico) {
    var el = document.createElement('div'); el.className = 'bc-em-pop';
    el.textContent = ico + ' ' + name;
    el.style.right = (18 + Math.floor(Math.random() * 60)) + 'px';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }
  function bcLobby3d(r) {   // 대기실: 친구들이 3D 광장에서 돌아다니는 모습을 그대로 중계
    if (!BC) return;
    if (r.status !== 'lobby') {
      var hadL3 = !!BC.l3;
      if (BC.l3) { try { BC.l3.destroy(); } catch (e) {} BC.l3 = null; }
      if (BC.l3host) { BC.l3host.innerHTML = ''; BC.l3host.hidden = true; }
      if (hadL3 && window.__fit3d) setTimeout(window.__fit3d, 60);
      return;
    }
    if (!BC.l3 && window.Lobby3D && window.THREE && !BC.l3fail) {
      try {
        if (!BC.l3host) BC.l3host = bcEl('bcL3', 'bc-l3');
        BC.l3host.hidden = false; BC.l3host.innerHTML = '';
        BC.l3 = Lobby3D.create(BC.l3host, { me: -1, seed: Number(r.code) || 7, icons: [], onScore: function () {} });
      } catch (e) { BC.l3 = null; BC.l3fail = true; if (BC.l3host) BC.l3host.hidden = true; }
    }
    if (BC.l3) { try { BC.l3.set(r.players, r.max); } catch (e) {} }
  }
  function bcUpdate(r) {
    if (!BC) return;
    var nm = function (n) { var p = specPlayer(n); return p ? '<b>' + esc(p.name) + '</b>' : '?'; };
    var rd = rdLabel(decIdx(r.round).sem, decIdx(r.round).k);
    if (BC.pod && r.status !== 'over') BC.pod.hidden = true;
    // ---- 대기실 ----
    BC.lobby.hidden = r.status !== 'lobby';
    bcLobby3d(r);
    if (r.status === 'lobby') {
      var h = '<div class="bc-lb-h">♟️ 수강신청 체스 <small>대기실</small></div><div class="bc-lb-t">' + esc(r.title || (r.hostName ? r.hostName + '의 방' : '친구들의 방')) + '</div><div class="bc-lb-code">방 코드 <b>' + esc(r.code) + '</b></div><div class="bc-lb-grid">';
      var max = Math.max(r.max || 12, r.players.length);
      for (var i = 0; i < max; i++) { var p = r.players[i]; if (p) { var isNew = !BC.names[p.n]; BC.names[p.n] = 1; h += '<div class="bc-lb-p' + (isNew ? ' new' : '') + (p.n === r.host ? ' host' : '') + '"><span class="av">' + BC_AVA[p.n % BC_AVA.length] + '</span><b>' + esc(p.name) + '</b>' + (p.n === r.host ? '<i>👑 방장</i>' : (p.ready ? '<i>✅ 준비</i>' : '')) + '</div>'; } else h += '<div class="bc-lb-p empty"><span class="av">·</span><b>대기 중</b></div>'; }
      var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=132x132&data=' + encodeURIComponent(location.origin + '/game/?room=' + r.code);
      h += '</div><div class="bc-lb-f"><span class="dot"></span> ' + r.players.length + ' / ' + (r.max || 12) + '명 입장 · ' + esc(r.hostName || '방장') + ' 님이 시작하면 바로 중계가 시작돼요</div><div class="bc-qr-box"><img class="bc-qr" alt="QR" src="' + qrUrl + '" onerror="this.style.display=\'none\'"><span>📱 QR 찍고 바로 참가</span></div><div id="bcTip" class="bc-lb-tip">' + BC_TIPS[BC.tip] + '</div>';
      if (BC.l3) h = h.replace(/<div class="bc-lb-grid">.*?<\/div><div class="bc-lb-f">/, '<div class="bc-lb-f">'); BC.lobby.classList.toggle('l3', !!BC.l3);
      BC.lobby.innerHTML = h; BC.score.hidden = true; BC.btn.hidden = true; BC.vs.hidden = true; BC.sum.hidden = true; if (BC.dps) BC.dps.hidden = true; if (BC.ticker) BC.ticker.hidden = true; BC.prev = null; return;
    }
    BC.score.hidden = false; BC.btn.hidden = false; BC.live.className = 'bc-live' + (r.status === 'over' ? ' end' : ''); BC.live.textContent = r.status === 'over' ? '🏁 종료' : '🔴 LIVE';
    // ---- 전광판 ----
    var P = r.players.slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp) || ((b.out || 0) - (a.out || 0)); });
    if (BC.hpRd !== r.round) { BC.hpRd = r.round; P.forEach(function (p) { (BC.hpHist[p.n] = BC.hpHist[p.n] || []).push(Math.max(0, p.hp | 0)); }); }
    var hh = '<div class="bc-sc-h">📊 순위 · ' + rd + ' <small>' + (r.phase === 'prep' ? '🛒 준비' : r.phase === 'fight' ? '⚔️ 전투' : '') + '</small></div>';
    P.forEach(function (p, i) {
      var op = r.phase === 'fight' ? r.pairs[p.n] : undefined, st = !p.alive ? '☠️' : r.status === 'over' ? '' : r.phase === 'fight' ? ((r.done || []).indexOf(p.n) >= 0 ? '✅' : '⚔️') : (p.ready ? '✅' : '🛒');
      var pct = Math.max(0, Math.min(100, p.hp)), col = pct > 60 ? '#34d399' : pct > 30 ? '#fbbf24' : '#ef4444';
      var eco = 'Lv' + (p.lv || 3) + ' 💰' + (p.gold | 0);
      var n3 = p.alive ? nearStar3(p) : null;
      var pr = BC.prevRanks[p.n], dRk = pr ? pr - (i + 1) : 0;
      var rkDelta = dRk > 0 ? '<i class="rk-up">▲' + dRk + '</i>' : dRk < 0 ? '<i class="rk-dn">▼' + (-dRk) + '</i>' : '';
      hh += '<div class="bc-sc-r' + (p.alive ? '' : ' dead') + (p.n === SPEC.focus ? ' foc' : '') + '" data-n="' + p.n + '"><span class="rk">' + (i + 1) + rkDelta + '</span><span class="nm">' + esc(p.name) + (n3 ? '<em class="bc-n3">🔥3성임박</em>' : '') + '</span><span class="stt">' + st + '</span>' +
        '<div class="hp"><i style="width:' + pct + '%;background:' + col + '"></i><em>' + Math.max(0, p.hp) + '</em></div>' +
        '<div class="sub"><span>' + eco + (p.streak >= 2 ? ' 🔥' + p.streak : p.streak <= -2 ? ' 💧' + (-p.streak) : '') + '</span><span>' + (op === undefined ? '' : op ? (r.ghost[p.n] ? '👻 ' : 'vs ') + esc((specPlayer(op) || {}).name || '?') : '👾 몬스터') + '</span><span class="sy">' + bcSynIcons(p.board) + '</span></div></div>';
    });
    if (BC.score._html !== hh) { BC.score._html = hh; BC.score.innerHTML = hh; }
    BC.score.classList.toggle('many', r.players.length > 10);
    r.players.forEach(function (p) { if (p.em >= 0 && p.emT > (BC.emSeen[p.n] || 0)) { BC.emSeen[p.n] = p.emT; bcEmotePop(p.name, (typeof EMO_ICONS !== 'undefined' && EMO_ICONS[p.em]) || '❤'); } });
    if (BC.ticker) {
      var top1t = P.filter(function (x) { return x.alive; })[0];
      var hotT = P.filter(function (x) { return x.alive && x.streak >= 2; }).sort(function (a, b) { return b.streak - a.streak; })[0];
      var tk = '📺 <b>' + rd + '</b> · 생존 ' + P.filter(function (x) { return x.alive; }).length + '명' + (top1t ? ' · 👑 선두 <b>' + esc(top1t.name) + '</b>(❤' + top1t.hp + ')' : '') + (hotT ? ' · 🔥 ' + esc(hotT.name) + ' ' + hotT.streak + '연승' : '') + ' · ' + BC_TIPS[BC.tip];
      if (BC.ticker._html !== tk) { BC.ticker._html = tk; BC.ticker.innerHTML = '<span>' + tk + '</span>'; }
      BC.ticker.hidden = r.status !== 'playing';
    }
    if (BC.augs) {
      var fp = specPlayer(SPEC.focus);
      var augHtml = (fp && fp.augs && fp.augs.length && typeof AUG_MAP !== 'undefined') ? fp.augs.map(function (ak) { var a = AUG_MAP[ak]; return a ? '<span>' + a.ico + ' ' + esc(a.name) + '</span>' : ''; }).filter(Boolean).join('') : '';
      if (BC.augs._html !== augHtml) { BC.augs._html = augHtml; BC.augs.innerHTML = augHtml; }
      BC.augs.hidden = !augHtml;
    }
    if (BC.car) {
      if (r.car && !r.car.done && r.car.players && r.car.players.length) {
        var ch = '<div class="bc-car-h">🎠 둥글게 둥글게 진행 중!</div>' + r.car.players.map(function (cp) {
          return '<span class="' + (cp.got >= 0 ? 'got' : '') + '">' + esc(cp.name) + (cp.got >= 0 ? ' ✅' : ' 🏃') + '</span>';
        }).join('');
        if (BC.car._html !== ch) { BC.car._html = ch; BC.car.innerHTML = ch; }
        BC.car.hidden = false;
      } else BC.car.hidden = true;
    }
    if (BC.pip) {
      if (r.status === 'playing' && r.phase === 'fight') {
        var seenP = {}, ph = '';
        r.players.forEach(function (p) {
          var o = r.pairs[p.n] || 0;
          if (!p.alive || !o || r.ghost[p.n] || seenP[p.n] || seenP[o]) return;
          seenP[p.n] = seenP[o] = 1;
          if (p.n === SPEC.focus || o === SPEC.focus) return;
          var dn = (r.done || []).indexOf(p.n) >= 0;
          ph += '<button type="button" class="bc-pip-c' + (dn ? ' dn' : '') + '" data-n="' + p.n + '">' + esc(p.name) + ' vs ' + esc((specPlayer(o) || {}).name || '?') + ' <em>' + (dn ? '✅' : '⚔️') + '</em></button>';
        });
        if (BC.pip._html !== ph) { BC.pip._html = ph; BC.pip.innerHTML = ph; }
        BC.pip.hidden = !ph;
      } else BC.pip.hidden = true;
    }
    var al2 = r.players.filter(function (x) { return x.alive; });
    if (r.status === 'playing' && al2.length === 2 && !BC.finalShown) {
      BC.finalShown = true;
      var fel = document.getElementById('bcFinal');
      if (!fel) { fel = document.createElement('div'); fel.id = 'bcFinal'; fel.className = 'bc-final'; document.body.appendChild(fel); }
      fel.innerHTML = '<div class="bf-t">🏁 GRAND FINAL · 결승전!</div><div class="bf-vs"><span>' + esc(al2[0].name) + ' <small>❤' + al2[0].hp + '</small></span><b>VS</b><span>' + esc(al2[1].name) + ' <small>❤' + al2[1].hp + '</small></span></div>';
      fel.hidden = false;
      clearTimeout(BC.finT); BC.finT = setTimeout(function () { fel.hidden = true; }, 3800);
      if (window.Sfx26) try { Sfx26.play('merge3'); } catch (e) {}
    }
    // ---- 해설 (변화 감지) ----
    var pv = BC.prev, lastSig = JSON.stringify(r.last || []), feedMax = 0; (r.feed || []).forEach(function (f) { if (f.id > feedMax) feedMax = f.id; });
    if (pv) {
      if (r.round !== pv.round || r.phase !== pv.phase) {
        if (r.round !== pv.round) { P.forEach(function (p2, i2) { BC.prevRanks[p2.n] = i2 + 1; }); }
        if (r.phase === 'fight') {
          var real = [], seen = {}; r.players.forEach(function (p) { var o = r.pairs[p.n]; if (p.alive && o && !r.ghost[p.n] && !seen[p.n] && !seen[o]) { seen[p.n] = seen[o] = 1; real.push(nm(p.n) + ' ⚔ ' + nm(o)); } });
          if (real.length) {
            bcSay('⚔️ <b>' + rd + '</b> 전투 시작! ' + real.slice(0, 3).join(' · ') + (real.length > 3 ? ' 외 ' + (real.length - 3) + '경기' : ''), 'big');
            var brk = document.getElementById('bcBracket');
            if (!brk) { brk = document.createElement('div'); brk.id = 'bcBracket'; brk.className = 'bc-bracket'; document.body.appendChild(brk); }
            brk.innerHTML = '<div class="bb-h">⚔️ ' + rd + ' 대진표</div>' + real.slice(0, 8).map(function (m) { return '<div>' + m + '</div>'; }).join('');
            brk.hidden = false; clearTimeout(BC.brkT); BC.brkT = setTimeout(function () { brk.hidden = true; }, 3200);
          } else bcSay('👾 <b>' + rd + '</b> 몬스터 라운드! 모두가 몬스터와 싸워요');
          var gh = r.players.filter(function (p) { return r.ghost[p.n]; }); if (gh.length) bcSay('👻 ' + nm(gh[0].n) + ' 님은 짝이 없어 유령과 대결!');
        } else if (r.phase === 'prep') { bcSay('🛒 <b>' + rd + '</b> 준비 시간 — 챔피언을 고르고 배치하는 중'); }
      }
      if (lastSig !== pv.lastSig && (r.last || []).length) {
        var done = {}, wins = 0, losses = 0;
        (r.last || []).forEach(function (e) { if (e.opp && !done[e.n] && !done[e.opp]) { var o = (r.last || []).filter(function (x) { return x.n === e.opp; })[0]; done[e.n] = done[e.opp] = 1; var w = e.won ? e : (o && o.won ? o : null), l = w === e ? o : e; if (w && l) bcSay('🏆 ' + nm(w.n) + ' 승! ' + nm(l.n) + ' 체력 <b>' + l.hp + '</b>', ''); else bcSay('🤝 ' + nm(e.n) + ' vs ' + nm(e.opp) + ' 무승부 같은 접전'); } else if (!e.opp) { if (e.won) wins++; else losses++; } });
        if (wins + losses > 0) bcSay('👾 몬스터전 결과: ' + wins + '명 승리 · ' + losses + '명 패배');
      }
      if (pv.phase !== 'fight' && r.phase === 'fight') BC.fs = { round: r.round, pl: JSON.parse(JSON.stringify(pv.pl || {})) };   // 전투 시작 시점 체력 기록(요약용)
      if (pv.phase === 'fight' && r.phase === 'prep' && r.status === 'playing') { bcSummary(r, pv.round); if (window.Sfx26 && !fight) { try { Sfx26.setMode('prep', false); } catch (e) {} } }
      r.players.forEach(function (p) {
        var q = pv.pl[p.n]; if (!q) return;
        if (q.alive && !p.alive) { var left = r.players.filter(function (x) { return x.alive; }).length; bcSay('☠️ ' + nm(p.n) + ' 탈락! 남은 ' + left + '명', 'big'); if (window.Sfx26) { try { Sfx26.play('lose'); } catch (e) {} } if (left === 3) bcSay('🥉 <b>TOP 3</b> 확정! 끝까지 가자', 'big'); else if (left === 2) bcSay('🏁 <b>결승전!</b> 마지막 2명만 남았어요', 'big'); }
        else if (p.alive && q.hp > 30 && p.hp <= 30) bcSay('🚨 ' + nm(p.n) + ' 체력 <b>' + p.hp + '</b> — 위험해요!');
        if (p.streak >= 3 && q.streak < p.streak && (p.streak === 3 || p.streak === 5 || p.streak === 7)) { var sT = ['🔥 ' + nm(p.n) + ' <b>' + p.streak + '연승</b>!', '⚡ 기세 폭발! ' + nm(p.n) + ' ' + p.streak + '연승 질주 중!']; bcSay(sT[r.round % sT.length]); }
        if (p.streak <= -3 && q.streak > p.streak && (p.streak === -3 || p.streak === -5)) bcSay('💧 ' + nm(p.n) + ' ' + (-p.streak) + '연패… 힘내요');
        if (q.streak >= 5 && p.streak < 0) bcBreakBanner('💥 연승 저지!! <b>' + esc(p.name) + '</b> 님의 ' + q.streak + '연승이 끊겼습니다!');
      });
      var top = P.filter(function (p) { return p.alive; })[0]; if (top && pv.top && top.n !== pv.top && r.round > 2) bcSay('👑 선두 교체! ' + nm(top.n) + ' 체력 ' + top.hp, 'big');
      (r.feed || []).forEach(function (f) {
        if (f.id > pv.feedMax) {
          bcSay((f.star === 3 ? '⭐⭐⭐ ' : '🔥 ') + '<b>' + esc(f.name) + '</b> 님이 <b>' + esc(f.unit) + '</b> ' + (f.star === 3 ? '3성 완성!!' : '★2 완성'), f.star === 3 ? 'big' : '');
          if (f.star === 3) bcBreakBanner('🚨 속보! ⭐⭐⭐ <b>' + esc(f.name) + '</b> 님이 <b>' + esc(f.unit) + '</b> 3성 완성!!');
        }
      });
      if (r.status === 'over' && pv.status !== 'over' && r.standings && r.standings[0]) bcSay('🏁 게임 종료! 우승 <b>' + esc(r.standings[0].name) + '</b> 🎉', 'big');
    } else if (r.status === 'playing') { bcSay('📺 중계 시작 — <b>' + rd + '</b> · 생존 ' + r.players.filter(function (x) { return x.alive; }).length + '명'); }
    if (!pv && r.phase === 'fight') BC.fs = { round: r.round, pl: {} };
    var plm = {}; r.players.forEach(function (p) { plm[p.n] = { hp: p.hp, alive: p.alive, streak: p.streak }; });
    var tp = P.filter(function (p) { return p.alive; })[0];
    BC.prev = { round: r.round, phase: r.phase, status: r.status, lastSig: lastSig, feedMax: feedMax, pl: plm, top: tp ? tp.n : 0 };
  }
  function bcPodium(r) {   // 시상식: 1~3위 단상 + 반 기록
    var st = r.standings || []; if (!st.length || !BC) return; var el = BC.pod || (BC.pod = bcEl('bcPod', 'bc-pod')), top = st.slice(0, 3);
    var col = function (p, cls, med) { return p ? '<div class="pd ' + cls + '"><span class="md">' + med + '</span><b>' + esc(p.name) + '</b><small>❤ ' + Math.max(0, p.hp) + ' · ' + (p.wins | 0) + '승</small><div class="blk"></div></div>' : '<div class="pd ' + cls + '"></div>'; };
    var mw = st.slice().sort(function (a, b) { return (b.wins | 0) - (a.wins | 0); })[0], ms = st.slice().sort(function (a, b) { return (b.ms | 0) - (a.ms | 0); })[0], k = [];
    if (mw && mw.wins) k.push('🥊 최다승 <b>' + esc(mw.name) + '</b> ' + mw.wins + '승'); if (ms && ms.ms >= 3) k.push('🔥 최다 연승 <b>' + esc(ms.name) + '</b> ' + ms.ms + '연승'); k.push('📅 총 ' + (r.round + 1) + '라운드');
    el.innerHTML = '<div class="pod-t">🏆 게임 종료!</div><div class="pod-w">' + esc(top[0].name) + ' 우승</div><div class="pod-row">' + col(top[1], 'p2', '🥈') + col(top[0], 'p1', '🥇') + col(top[2], 'p3', '🥉') + '</div><div class="pod-k">' + k.join('<span>·</span>') + '</div><canvas id="bcHpPod" width="260" height="88" class="bc-hpcv"></canvas><div class="pod-n">잠시 뒤 다음 방으로 자동 연결돼요</div>';
    drawHpChart(el.querySelector('#bcHpPod'), r);
    el.hidden = false; if (window.Sfx26) { try { Sfx26.setMode('prep', false); Sfx26.play('win'); } catch (e) {} }
    for (var i = 0; i < 4; i++) setTimeout(function () { if (window.Fx2D && Fx2D.victoryFx) { try { Fx2D.victoryFx(); } catch (e) {} } }, i * 900);
  }
  function bcSummary(r, rd0) {   // 라운드 요약 카드: 결과·탈락·최대 피해·연승·MVP — 준비 시간 시작 시 9초간 표시
    var fs = BC.fs && BC.fs.round === rd0 ? BC.fs.pl : {}, nm = function (n) { var p = specPlayer(n); return p ? '<b>' + esc(p.name) + '</b>' : '?'; };
    var rows = [], done = {}, mon = [0, 0], L = r.last || [];
    L.forEach(function (e) {
      if (!e.opp) { if (e.won) mon[0]++; else mon[1]++; return; }
      if (done[e.n] || done[e.opp]) return; done[e.n] = done[e.opp] = 1;
      var o = L.filter(function (x) { return x.n === e.opp; })[0], w = e.won ? e : (o && o.won ? o : null), l = w === e ? o : e;
      if (w && l) rows.push('🏆 ' + nm(w.n) + ' <span class="vs">승</span> ' + nm(l.n) + ' <em>(체력 ' + l.hp + ')</em>'); else rows.push('🤝 ' + nm(e.n) + ' · ' + nm(e.opp) + ' 무승부');
    });
    var loss = null, out = [], hot = null;
    r.players.forEach(function (p) {
      var b = fs[p.n]; if (b) { var d = b.hp - p.hp; if (d > 0 && (!loss || d > loss.d)) loss = { n: p.n, d: d }; if (b.alive && !p.alive) out.push(nm(p.n)); }
      if (p.alive && p.streak >= 3 && (!hot || p.streak > hot.s)) hot = { n: p.n, s: p.streak };
    });
    var mv = SPEC.mvp && SPEC.mvp[rd0], top = r.players.filter(function (p) { return p.alive; }).sort(function (a, b) { return b.hp - a.hp; })[0];
    var h = '<div class="bc-sm-h">📋 ' + rdLabel(decIdx(rd0).sem, decIdx(rd0).k) + ' 요약</div>';
    rows.slice(0, 6).forEach(function (t) { h += '<div class="bc-sm-r">' + t + '</div>'; });
    if (rows.length > 6) h += '<div class="bc-sm-r dim">… 외 ' + (rows.length - 6) + '경기</div>';
    if (mon[0] + mon[1]) h += '<div class="bc-sm-r">👾 몬스터전 ' + mon[0] + '승 ' + mon[1] + '패</div>';
    h += '<div class="bc-sm-k">';
    if (out.length) h += '<span>☠️ 탈락 ' + out.join(', ') + '</span>';
    if (loss) h += '<span>💥 최대 피해 ' + nm(loss.n) + ' -' + loss.d + '</span>';
    if (hot) h += '<span>🔥 ' + nm(hot.n) + ' ' + hot.s + '연승</span>';
    if (mv) h += '<span>⚔️ MVP ' + esc(mv.unit) + (mv.star > 1 ? '★' + mv.star : '') + ' (' + esc(mv.who) + ')</span>';
    if (top) h += '<span>👑 선두 ' + nm(top.n) + ' ' + top.hp + '</span>';
    h += '</div><canvas id="bcHpSum" width="260" height="88" class="bc-hpcv"></canvas>';
    SPEC.hlDue = SPEC.hl && SPEC.hl[rd0] ? { round: rd0, at: Date.now() + 9500 } : null;
    BC.sum.innerHTML = h; drawHpChart(BC.sum.querySelector('#bcHpSum'), r); BC.sum.hidden = false; clearTimeout(BC.sumT); BC.sumT = setTimeout(function () { BC.sum.hidden = true; }, 9000);
  }
  function bcTick() {   // VS 바: 지금 보고 있는 전투의 양쪽 팀 체력·생존자
    if (!BC || !SPEC || !SPEC.rs) return;
    var f = fight && fight.specNames ? fight : null; BC.vs.hidden = !f || SPEC.rs.status !== 'playing'; document.body.classList.toggle('bc-vs-on', !BC.vs.hidden);
    if (BC.dps) BC.dps.hidden = !f || SPEC.rs.status !== 'playing';
    if (!f) return;
    var t = [0, 0], mx = [0, 0], al = [0, 0]; f.units.forEach(function (u) { mx[u.team] += u.maxHp; if (u.alive) { t[u.team] += Math.max(0, u.hp); al[u.team]++; } });
    var pa = Math.round(t[0] / Math.max(1, mx[0]) * 100), pb = Math.round(t[1] / Math.max(1, mx[1]) * 100);
    var r = SPEC.rs, lo = Math.min(SPEC.focus, f.oppN || 0), hi = Math.max(SPEC.focus, f.oppN || 0), pA = specPlayer(f.oppN ? lo : SPEC.focus), pB = f.oppN ? specPlayer(hi) : null;
    var h2hHtml = '';
    if (f.oppN && r.h2h) {
      var wA = r.h2h[lo + ':' + hi] | 0, wB = r.h2h[hi + ':' + lo] | 0;
      if (wA + wB > 0) h2hHtml = '<em class="bc-h2h">전적 ' + wA + ':' + wB + '</em>';
    }
    var vh = '<div class="s a"><b>' + esc(f.specNames[0]) + '</b><small>' + (pA ? '❤ ' + pA.hp + (pA.streak >= 2 ? ' · 🔥' + pA.streak : '') : '') + '</small><div class="bar"><i style="width:' + pa + '%"></i></div><em>' + al[0] + '명 생존 ' + (f.syIco ? f.syIco[0] : '') + '</em>' + (f.syDet && f.syDet[0] ? '<u class="bc-syd">' + esc(f.syDet[0]) + '</u>' : '') + '</div><div class="vs">VS<small>' + Math.floor(f.t) + 's</small>' + h2hHtml + '</div><div class="s b"><b>' + esc(f.specNames[1]) + '</b><small>' + (pB ? '❤ ' + pB.hp + (pB.streak >= 2 ? ' · 🔥' + pB.streak : '') : '몬스터') + '</small><div class="bar"><i style="width:' + pb + '%"></i></div><em>' + al[1] + '명 생존 ' + (f.syIco ? f.syIco[1] : '') + '</em>' + (f.syDet && f.syDet[1] ? '<u class="bc-syd">' + esc(f.syDet[1]) + '</u>' : '') + '</div>';
    if (BC.vs._html !== vh) { BC.vs._html = vh; BC.vs.innerHTML = vh; }
    if (BC.dps) {
      var topD = f.units.slice().sort(function (a, b) { return (b.dmgDone || 0) - (a.dmgDone || 0); }).filter(function (u) { return (u.dmgDone || 0) > 0; }).slice(0, 3);
      var mxD = Math.max(1, topD[0] ? topD[0].dmgDone : 1);
      var dh = topD.length ? '<div class="bd-h">⚔️ 실시간 딜량 TOP3</div>' + topD.map(function (u) {
        return '<div class="bd-r ' + (u.team === 0 ? 'a' : 'b') + '"><span>' + esc(u.name) + '</span><i><em style="width:' + Math.round((u.dmgDone || 0) / mxD * 100) + '%"></em></i><b>' + Math.round(u.dmgDone || 0) + '</b></div>';
      }).join('') : '';
      if (BC.dps._html !== dh) { BC.dps._html = dh; BC.dps.innerHTML = dh; }
      BC.dps.hidden = !dh;
    }
  }

  function specUi() {
    if (!SPEC || !SPEC.rs) return; var r = SPEC.rs, pill = document.getElementById('pillTimer'), left = Math.max(0, Math.ceil((SPEC.endLocal - Date.now()) / 1000));
    if (BC && BC.pinUntil && Date.now() >= BC.pinUntil) { BC.pinUntil = 0; if (BC.auto) BC.btn.textContent = '🎬 자동 중계 ON'; }
    var pinned = !!(BC && BC.pinUntil && Date.now() < BC.pinUntil);
    var hd = SPEC.hlDue;
    if (hd && BC && BC.auto && !pinned && r.status === 'playing' && r.phase === 'prep' && !fight && Date.now() >= hd.at) {   // 방금 끝난 라운드의 하이라이트 전투를 한 번 더 보여 준다
      SPEC.hlDue = null; var sn = SPEC.hist && SPEC.hist[hd.round], hl = SPEC.hl[hd.round];
      if (sn && hl && SPEC.endLocal - Date.now() > 24000) { SPEC.liveFocus = SPEC.focus; SPEC.focus = hl.n; if (!specStartFight(hl.n, sn)) SPEC.focus = SPEC.liveFocus; else { SPEC.rotAt = Date.now() + 40000; bcSay('⏪ <b>하이라이트</b> 다시보기'); } }
    }
    if (BC && BC.auto && !pinned && r.status === 'playing' && r.phase === 'prep' && !fight && Date.now() - (SPEC.rotAt || 0) > 9000) {   // 준비 시간엔 화제성(3성임박·골드·연승) 순으로 판을 순회한다
      SPEC.rotAt = Date.now();
      var al = r.players.filter(function (p) { return p.alive; }).sort(function (a, b) {
        var sa = (nearStar3(a) ? 100 : 0) + (a.gold | 0) + Math.abs(a.streak | 0) * 8;
        var sb = (nearStar3(b) ? 100 : 0) + (b.gold | 0) + Math.abs(b.streak | 0) * 8;
        return sb - sa;
      }), ix = -1;
      al.forEach(function (p, i) { if (p.n === SPEC.focus) ix = i; });
      if (al.length > 1) { SPEC.focus = al[(ix + 1) % al.length].n; document.querySelectorAll('#pvpRank .os-rk-i').forEach(function (e) { e.classList.toggle('peeking', Number(e.dataset.n) === SPEC.focus); }); specShowBoard(); }
    }
    bcTick(); pill.hidden = r.status !== 'playing'; document.getElementById('timerPh').textContent = r.phase === 'prep' ? '🛒' : '⚔️'; document.getElementById('hudTimer').textContent = left;
    document.getElementById('hudSem').textContent = rdLabel(G.sem, G.round); document.getElementById('hudRound').textContent = (isPveRd(G.sem, G.round) ? '몬스터' : '대전') + ' ' + (r.round + 1) + '/' + TOTAL_RDS;
  }
  var specCode = (new URLSearchParams(location.search).get('spec') || '').replace(/\D/g, '').slice(0, 4);

  function startSpecTest() {
    hideHome();
    document.body.classList.add('spec');
    initNewGame(2026); G.spec = true; G.me = 0; G.room = 'TEST'; G.finished = false;
    var now = Date.now();
    var augKeys = typeof AUG_MAP !== 'undefined' ? Object.keys(AUG_MAP) : [];
    var subs = (ALL_SUBJECTS && ALL_SUBJECTS.length) ? ALL_SUBJECTS.map(function (x) { return x.name; }) : ['공통국어', '공통수학', '공통영어', '통합사회', '통합과학', '체육', '음악', '미술', '정보'];
    function pickBoard(off, star2) {
      return [
        { name: subs[off % subs.length], star: star2 ? 2 : 1, r: 0, c: 2, items: ['pencil'] },
        { name: subs[(off + 1) % subs.length], star: 2, r: 1, c: 4, items: [] },
        { name: subs[(off + 2) % subs.length], star: 1, r: 2, c: 1, items: [] },
        { name: subs[(off + 3) % subs.length], star: 1, r: 2, c: 5, items: [] }
      ];
    }
    var names = ['민준', '서연', '도윤', '지우', '하준', '수아', '시우', '지민'];
    var hps = [94, 82, 71, 64, 52, 41, 29, 18];
    var streaks = [6, 3, -2, 2, -4, 1, 0, -1];
    var players = names.map(function (nm, i) {
      return {
        n: i + 1, name: nm, hp: hps[i], alive: true, ready: i % 2 === 0,
        streak: streaks[i], lg: i % 6, wins: Math.max(1, 6 - i), ms: i === 0 ? 6 : 3, out: 0,
        gold: 12 + i * 5, lv: 5 + (i % 3),
        augs: augKeys.length ? [augKeys[i % augKeys.length], augKeys[(i + 3) % augKeys.length]] : [],
        bench: i === 0 ? [{ name: subs[0], star: 2 }, { name: subs[0], star: 2 }, { name: subs[0], star: 1 }] : [],
        em: -1, emT: 0,
        board: pickBoard(i * 3, i < 3)
      };
    });
    var mr = {
      code: 'TEST', title: '중계 테스트방', secret: false, seed: 2026,
      status: 'playing', round: 6, phase: 'prep', phaseEnd: now + 35000, now: now,
      pairs: {}, ghost: {}, h2h: { '1:2': 2, '2:1': 1 }, car: null,
      max: 8, host: 1, hostName: names[0], feed: [], feedSeq: 0, done: [],
      players: players, last: []
    };
    SPEC = { code: 'TEST', rs: mr, rsAt: now, focus: 1, shownRound: -1, busy: false, mock: true, okAt: now };
    document.getElementById('seedBadge').textContent = '📺 중계 테스트';
    document.getElementById('hudHp').parentNode.hidden = true;
    document.getElementById('hudPop').parentNode.hidden = true;
    document.getElementById('btnPet').hidden = true;
    document.getElementById('rankPanel').hidden = false;
    document.querySelector('#rankPanel .os-hint').textContent = '이름을 누르면 30초 고정 후 자동 복귀해요!';
    document.getElementById('emoRow').hidden = true;
    bcInit();
    if (window.__setQuality && !/[?&]q=/.test(location.search)) try { window.__setQuality(2); } catch (e) {}
    SPEC.ui = setInterval(specUi, 300);
    specApply(mr);

    var oldBar = document.getElementById('specTestBar'); if (oldBar) oldBar.remove();
    var bar = document.createElement('div'); bar.id = 'specTestBar'; bar.className = 'os-spec-tbar';
    function sb(lbl, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = lbl; b.addEventListener('click', fn); bar.appendChild(b); }
    function syncMock() { mr.now = Date.now(); SPEC.rsAt = Date.now(); specApply(mr); }
    sb('🟡 대기실(QR)', function () {
      fight = null; hideResultOverlay(); mr.status = 'lobby'; mr.car = null; syncMock();
    });
    sb('🛒 준비', function () {
      fight = null; hideResultOverlay(); mr.status = 'playing'; mr.phase = 'prep'; mr.round++;
      mr.phaseEnd = Date.now() + 35000; mr.car = null;
      mr.last = [{ n: 1, name: names[0], opp: 2, won: true, hp: mr.players[0].hp }, { n: 2, name: names[1], opp: 1, won: false, hp: Math.max(1, mr.players[1].hp - 8) }];
      mr.players[1].hp = Math.max(1, mr.players[1].hp - 8);
      syncMock();
      if (BC && BC.prev) bcSummary(mr, mr.round - 1);
    });
    sb('🎠 캐러셀', function () {
      mr.status = 'playing'; mr.phase = 'prep';
      mr.car = mr.car ? null : { players: mr.players.filter(function (p) { return p.alive; }).map(function (p, idx) { return { name: p.name, got: idx % 2 === 0 ? idx : -1 }; }) };
      syncMock();
    });
    sb('⚔️ 전투', function () {
      fight = null; hideResultOverlay(); mr.status = 'playing'; mr.phase = 'fight'; mr.car = null;
      mr.phaseEnd = Date.now() + 60000; mr.done = []; mr.pairs = {}; mr.ghost = {};
      var al = mr.players.filter(function (p) { return p.alive; });
      for (var i = 0; i + 1 < al.length; i += 2) { mr.pairs[al[i].n] = al[i + 1].n; mr.pairs[al[i + 1].n] = al[i].n; }
      if (al.length % 2 === 1) { var last = al[al.length - 1]; mr.pairs[last.n] = al[0].n; mr.ghost[last.n] = true; }
      SPEC.shownRound = -1; if (BC) BC.dirRound = -1;
      syncMock();
    });
    sb('⭐ 3성 속보', function () {
      var fid = ++mr.feedSeq;
      mr.feed.push({ id: fid, n: 1, name: names[0], unit: subs[0], star: 3, cost: 4, t: Date.now() });
      syncMock();
    });
    sb('💥 연승저지', function () {
      mr.players[0].streak = 6; syncMock();
      mr.players[0].streak = -1; syncMock();
    });
    sb('😀 이모트', function () {
      var rp = mr.players[Math.floor(Math.random() * mr.players.length)];
      rp.em = Math.floor(Math.random() * 6); rp.emT = Date.now();
      syncMock();
    });
    sb('🏁 결승전', function () {
      fight = null; hideResultOverlay(); mr.status = 'playing'; if (BC) BC.finalShown = false;
      mr.players.forEach(function (p, i) { p.alive = i < 2; if (!p.alive) p.hp = 0; });
      mr.pairs = { 1: 2, 2: 1 }; mr.phase = 'fight'; mr.phaseEnd = Date.now() + 60000;
      SPEC.shownRound = -1; syncMock();
    });
    sb('🏆 시상식', function () {
      fight = null; hideResultOverlay(); mr.status = 'over'; mr.phase = 'over';
      mr.standings = mr.players.slice().sort(function (a, b) { return b.hp - a.hp; }).map(function (p, i) {
        return { rank: i + 1, n: p.n, name: p.name, hp: p.hp, alive: p.alive, wins: p.wins, ms: p.ms };
      });
      syncMock();
    });
    sb('🏠 홈', function () { location.href = '/game/'; });
    document.body.appendChild(bar);
  }

  // ---- 시간 제한 (롤체처럼): 준비 30초(초반 3라운드)·40초, 시간이 끝나면 자동으로 전투 시작. 전투도 38초 제한(시간 끝나면 남은 체력으로 판정) ----
  var tmLast = -1;
  function prepTotalSec() { return (gidx(G.sem, G.round)) < 3 ? 30 : 40; }
  function timerTick(dt) {
    var bar = document.getElementById('timeBar'); if (!bar) return;
    var show = false, frac = 0, left = 0, kind = 'prep';
    var blocked = !G || G.spec || G.finished || car || !document.getElementById('home').hidden || !document.getElementById('modal').hidden || lobbyEl;
    if (G && !blocked) {
      if (fight) {
        if (!fight.intro || fight.intro <= 0) { kind = 'fight'; show = true; left = Math.max(0, FT_END - fight.t); frac = left / FT_END; }
      } else if (G.pvp) {
        if (G.rs && G.rs.phase === 'prep' && !G.out) {
          left = Math.max(0, (G.phaseEndLocal - Date.now()) / 1000); G.prepTotal = Math.max(G.prepTotal || 0, left);
          show = true; frac = G.prepTotal ? Math.min(1, left / G.prepTotal) : 0;
        } else G.prepTotal = 0;
      } else {
        if (G.soloLeft == null) { G.soloTotal = prepTotalSec(); G.soloLeft = G.soloTotal; }
        if (!G.soloTotal) G.soloTotal = prepTotalSec();
        G.soloLeft = Math.max(0, G.soloLeft - dt); left = G.soloLeft; frac = left / G.soloTotal; show = true;
        if (G.soloLeft <= 0) { G.soloLeft = null; G.soloTotal = 0; if (!G.board.length) autoDeploy(); if (G.board.length) startCombat(); else { G.soloLeft = prepTotalSec(); G.soloTotal = G.soloLeft; } show = false; }
        var pill = document.getElementById('pillTimer'), ph = document.getElementById('timerPh'), ht = document.getElementById('hudTimer');
        if (show) { pill.hidden = false; ph.textContent = '🛒'; ht.textContent = Math.ceil(left); pill.classList.toggle('calm', left > 10); }
      }
    }
    if (G) G.prepLeftNow = (show && kind === 'prep') ? left : null;
    bar.hidden = !show;
    if (!show) { tmLast = -1; if (G && !G.pvp && !G.spec) document.getElementById('pillTimer').hidden = true; return; }
    var i = bar.firstElementChild; i.style.width = (frac * 100).toFixed(1) + '%';
    var danger = kind === 'prep' && left <= 5, warn = left <= 10;
    bar.className = 'tm-' + kind + (danger ? ' danger' : warn ? ' warn' : '');
    var sec = Math.ceil(left);
    if (kind === 'prep' && sec !== tmLast) { if (sec <= 5 && sec > 0 && window.Sfx26) Sfx26.play(sec <= 3 ? 'tickEnd' : 'tick'); }
    tmLast = sec;
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016); lastTime = now;
    if (fight) tickCombat(dt);
    timerTick(dt);
    if (cutIn) {
      cutIn.t -= dt;
      if (cutIn.t <= 0) { cutIn = null; if (!fight || !fight.banner) hideResultOverlay(); }
      else if (!fight || !fight.banner) drawCutInOverlay(cutIn);
    }
    if (G) drawArena(dt);
    drawSeaFx(now); drawMini(now);
  }

  function initTestBar() {
    hideHome();
    initNewGame(7777);
    G.gold = 99; G.magnets = 3; G.reforgers = 2;
    G.items = ['pencil', 'pen', 'eraser', 'ruler'];
    G.board = [
      { id: G.nextId++, name: '공통국어', star: 1, items: [], r: 1, c: 2 },
      { id: G.nextId++, name: '공통수학', star: 1, items: [], r: 2, c: 4 }
    ];
    G.orbs = [
      { k: 'gold', v: 4, gx: 2.2, gy: 5.5 },
      { k: 'item', v: 'sharp', gx: 5.2, gy: 5.5 }
    ];
    renderAll();
    var old = document.getElementById('testBar'); if (old) old.remove();
    var bar = document.createElement('div'); bar.id = 'testBar';
    var pxMode = 2;
    function tbtn(label, fn) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }
    tbtn('💰 +50골드', function () { G.gold += 50; renderAll(); });
    tbtn('⬆️ Lv+1', function () { G.lv = Math.min(9, lvOf() + 1); renderAll(); });
    tbtn('⭐ 합성 테스트', function () {
      var su = selUnit ? (selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : (G.board[0] || G.bench.find(Boolean));
      var nm = su ? su.name : '공통국어';
      var need = su ? 2 : 3;
      for (var k = 0; k < need; k++) {
        var ei = G.bench.indexOf(null);
        if (ei >= 0) G.bench[ei] = { id: G.nextId++, name: nm, star: 1, items: [] };
      }
      checkMerges(); renderAll();
    });
    tbtn('🎒 템+3 / 🧲+1', function () {
      for (var k = 0; k < 3; k++) G.items.push(rollItemKey());
      G.magnets = (G.magnets || 0) + 1;
      renderAll();
    });
    tbtn('🔮 구슬 소환', function () {
      G.orbs = (G.orbs || []).concat([
        { k: 'gold', v: 5, gx: 2.0, gy: 5.2 },
        { k: 'item', v: rollItemKey(), gx: 3.7, gy: 5.6 },
        { k: 'xp', v: 2, gx: 5.4, gy: 5.2 }
      ]);
      renderAll();
    });
    tbtn('🗺️ 맵 전환', function () {
      G.sem = ((G.sem || 0) + 1) % 6;
      gToast('<b>' + curMap().name + '</b> 테마 전환', '', 2500);
      renderAll();
    });
    var pb = tbtn('🔍 도트(2x)', function () {
      pxMode = pxMode === 1 ? 2 : pxMode === 2 ? 3 : 1;
      if (window.__setPx) window.__setPx(pxMode);
      pb.textContent = '🔍 도트(' + pxMode + 'x)';
    });
    tbtn('🧬 증강', function () { openAugModal(Math.floor(Math.random() * AUG_ROUNDS.length), false); });
    tbtn('🎠 캐러셀', function () { if (!fight) { G.carDone = false; startDepartToCarousel(startCarousel); } });
    tbtn('🧑‍🏫 비밀모드', function () {
      G.secret = !G.secret; rollShopSlots(); renderAll();
      gToast('<b>' + (G.secret ? '🧑‍🏫 비밀모드 ON' : '📚 일반모드 ON') + '</b>', '', 2500);
    });
    tbtn('📺 중계 테스트', function () { bar.remove(); startSpecTest(); });
    tbtn('✕ 닫기', function () { bar.remove(); });
    document.body.appendChild(bar);
    gToast('<b>🧪 테스트 샌드박스</b><br><small>골드·합성·아이템·자석·구슬·맵·도트필터·비밀모드를 자유롭게 테스트하세요!</small>', 'syn', 5000);
  }

  fetch('./subjects.json').then(function (r) { return r.json(); }).then(function (data) {
    var merged = [], seenC = {};
    (data.subjects || []).forEach(function (s) {   // 공통과목은 1·2 학기 구분 없이 하나로 통합 (공통영어1·2 → 공통영어)
      if (s.type === '공통' || /\d+$/.test(s.name)) {   // 숫자 붙은 과목은 모두 통합 (체육1·2 → 체육, 스포츠 생활1·2 → 스포츠 생활)
        var base = s.name.replace(/\d+$/, ''); NAME_ALIAS[s.name] = base;
        if (seenC[base]) return; seenC[base] = 1;
        s = Object.assign({}, s, { name: base });
      }
      merged.push(s);
    });
    var SUBMAP = {
      '물리': ['물리학', '역학과 에너지', '전자기와 양자', '물리 과제연구'], '화학': ['화학', '물질과 에너지', '화학 반응의 세계', '화학 세미나'],
      '생명': ['생명과학', '세포와 물질대사', '생물의 유전', '생명과학세미나'], '지구': ['지구과학', '지구시스템과학', '행성우주과학', '천문학 세미나'],
      '역사': ['한국사', '세계사', '동아시아 역사 기행', '역사로 탐구하는 현대 세계'], '지리': ['세계시민과 지리', '한국지리 탐구', '여행지리', '기후변화와 지속가능한 세계'],
      '일반사회': ['통합사회', '정치', '경제', '사회문제 탐구', '사회와 문화', '법과 사회', '금융과 경제생활'], '윤리': ['윤리와 사상', '인문학과 윤리', '현대사회와 윤리', '윤리문제 탐구']
    };
    merged.forEach(function (s) { Object.keys(SUBMAP).forEach(function (k) { if (SUBMAP[k].indexOf(s.name) >= 0) s.sub = k; }); });   // 시너지용 세부 그룹 (도트·스킬은 s.group 그대로)
    // 챔피언 정리: 비슷한 과목을 합쳐 수를 줄임 (예전 저장·보드는 가까운 챔피언으로 자동 교체)
    var MERGE = { '인공지능 수학': '경제 수학', '전문 수학': '경제 수학', '수학과 문화': '수학과제 탐구', '심화 영어 독해와 작문': '심화 영어', '금융과 경제생활': '사회문제 탐구', '법과 사회': '정치',
      '음악과 미디어': '음악 연주와 창작', '미술과 매체': '미술 창작', '지식 재산 일반': '소프트웨어와 생활', '창의 공학 설계': '소프트웨어와 생활', '중국 문화': '중국어 회화', '일본 문화': '일본어 회화',
      '인간과 경제활동': '인간과 심리', '논술': '논리와 사고', '과학의 역사와 문화': '융합과학 탐구' };
    Object.keys(MERGE).forEach(function (k) { NAME_ALIAS[k] = MERGE[k]; });
    merged = merged.filter(function (s) { return !MERGE[s.name]; });
    // 속성: 모든 챔피언이 (교과 + 태그 1~2개 [+AI]) 2~3개 속성. 시너지 하나에 최대 9명
    var AI9 = ['기술･가정', '정보', '데이터 과학', '로봇과 공학세계', '인공지능 기초', '소프트웨어와 생활', '매체 의사소통', '융합과학 탐구', '경제 수학'];
    merged.forEach(function (s) { s.ai = AI9.indexOf(s.name) >= 0; });
    var TAGL = {
      '탱커': ['체육', '스포츠 과학', '스포츠 문화', '스포츠 생활', '한국사', '통합사회', '세계사', '윤리와 사상', '사회와 문화'],
      '근딜': ['공통국어', '문학', '화법과 언어', '독서와 작문', '문학과 영상', '기술･가정', '정보', '로봇과 공학세계', '데이터 과학'],
      '원딜': ['공통수학', '대수', '미적분Ⅰ', '미적분Ⅱ', '기하', '공통영어', '영어Ⅰ', '영어Ⅱ', '심화 영어'],
      '서포터': ['음악', '미술', '음악 연주와 창작', '미술 창작', '진로와 직업', '인간과 심리', '교육의 이해', '보건', '인간과 철학'],
      '실험': ['통합과학', '과학탐구실험', '물리학', '화학', '생명과학', '지구과학', '역학과 에너지', '물질과 에너지', '화학 반응의 세계'],
      '탐구': ['물리 과제연구', '화학 세미나', '생명과학세미나', '천문학 세미나', '수학과제 탐구', '융합과학 탐구', '주제 탐구 독서', '사회문제 탐구', '윤리문제 탐구'],
      '환경': ['생태와 환경', '기후변화와 환경생태', '기후변화와 지속가능한 세계', '한국지리 탐구', '세계시민과 지리', '여행지리', '지구시스템과학', '행성우주과학'],
      '글로벌': ['일본어', '중국어', '일본어 회화', '중국어 회화', '세계 문화와 영어', '영어 발표와 토론', '영미 문학 읽기', '미디어 영어', '동아시아 역사 기행'],
      '시사': ['경제', '정치', '경제 수학', '확률과 통계', '매체 의사소통', '역사로 탐구하는 현대 세계', '인문학과 윤리', '현대사회와 윤리', '독서 토론과 글쓰기'],
      '논리': ['전자기와 양자', '세포와 물질대사', '생물의 유전', '논리와 사고', '인공지능 기초', '소프트웨어와 생활'],
      '공통': ['공통국어', '공통수학', '공통영어', '한국사', '통합사회', '통합과학', '과학탐구실험']
    };
    merged.forEach(function (s) { s.tags = Object.keys(TAGL).filter(function (t) { return TAGL[t].indexOf(s.name) >= 0; }); });
    var NT = {
      '탱커': { ico: '🛡️', col: '#60a5fa', tiers: [2, 4, 6, 8], desc: '체력 +12/25/45/75% · 방어 +12/25/45/80', fx: [{ hp: .12, def: 12 }, { hp: .25, def: 25 }, { hp: .45, def: 45 }, { hp: .75, def: 80 }] },
      '근딜': { ico: '⚔️', col: '#f87171', tiers: [2, 4, 6, 8], desc: '공격 +12/26/45/75% · 흡혈 6/12/18/28%', fx: [{ atk: .12, ls: .06 }, { atk: .26, ls: .12 }, { atk: .45, ls: .18 }, { atk: .75, ls: .28 }] },
      '원딜': { ico: '🎯', col: '#34d399', tiers: [2, 4, 6, 8], desc: '공속 +14/30/52/85%', fx: [{ aspd: .14 }, { aspd: .30 }, { aspd: .52 }, { aspd: .85 }] },
      '서포터': { ico: '💚', col: '#f472b6', tiers: [2, 4, 6, 8], desc: '회복 1.5/3/5/8% · 보호막 +80/180/320/550', fx: [{ regen: .015, shield: 80 }, { regen: .03, shield: 180 }, { regen: .05, shield: 320 }, { regen: .08, shield: 550 }] },
      '실험': { ico: '⚗️', col: '#a78bfa', tiers: [2, 4, 6, 8], desc: '스킬피해 +15/32/58/95% · 마나 +4/8/12/18', fx: [{ skill: .15, mana: 4 }, { skill: .32, mana: 8 }, { skill: .58, mana: 12 }, { skill: .95, mana: 18 }] },
      '탐구': { ico: '🔎', col: '#fbbf24', tiers: [2, 4, 6, 8], desc: '공격 +10/22/40/68% · 치명 +8/18/30/50%', fx: [{ atk: .10, crit: .08 }, { atk: .22, crit: .18 }, { atk: .40, crit: .30 }, { atk: .68, crit: .50 }] },
      '환경': { ico: '🌿', col: '#4ade80', tiers: [2, 4, 6, 7], desc: '회복 1.5/3/5/7.5% · 방어 +12/26/45/70', fx: [{ regen: .015, def: 12 }, { regen: .03, def: 26 }, { regen: .05, def: 45 }, { regen: .075, def: 70 }] },
      '글로벌': { ico: '🌐', col: '#38bdf8', tiers: [2, 4, 6, 8], desc: '치명 +10/22/36/55% · 공속 +12/26/44/70%', fx: [{ crit: .10, aspd: .12 }, { crit: .22, aspd: .26 }, { crit: .36, aspd: .44 }, { crit: .55, aspd: .70 }] },
      '시사': { ico: '📰', col: '#fb923c', tiers: [2, 4, 6, 8], desc: '공격 +10/22/40/65% · 보호막 +100/220/380/600', fx: [{ atk: .10, shield: 100 }, { atk: .22, shield: 220 }, { atk: .40, shield: 380 }, { atk: .65, shield: 600 }] },
      '논리': { ico: '🧩', col: '#c084fc', tiers: [2, 4, 5], desc: '스킬피해 +18/40/70% · 마나 +6/12/18', fx: [{ skill: .18, mana: 6 }, { skill: .40, mana: 12 }, { skill: .70, mana: 18 }] },
      '공통': { ico: '📘', col: '#38bdf8', tiers: [2, 4, 6], desc: '체력·공격 +15/35/65% (6명 공속 +20%) · 매 라운드 +1/2/4학점', fx: [{ hp: .15, atk: .15 }, { hp: .35, atk: .35 }, { hp: .65, atk: .65, aspd: .2 }] }
    };
    Object.keys(NT).forEach(function (k) { var t = NT[k]; GROUP_META[k] = { ico: t.ico, col: t.col, tiers: t.tiers, skill: '속성', desc: t.desc, tag: true, fx: t.fx, all: false }; });
    ALL_SUBJECTS = merged;
    ALL_SUBJECTS.forEach(function (s) { SUB_MAP[s.name] = s; });
    if (window.SECRET) {   // 비밀모드: 쌤 유닛 + 태그 시너지
      var SE = window.SECRET;
      Object.keys(SE.TAGS).forEach(function (k) { var t = SE.TAGS[k]; GROUP_META[k] = { ico: t.ico, col: t.col, tiers: t.tiers, skill: '인성 격려', desc: t.desc, tag: true, fx: t.fx, all: !!t.all }; });
      SE.TEACHERS.forEach(function (t) { SUB_MAP[t.name] = t; });
    }
    Sprites.MOBS.forEach(function (m) { SUB_MAP[m.name] = { name: m.name, group: '잡몹', type: '잡몹', ai: false, mob: m }; });   // PvE 잡몹 (상점 풀에는 안 들어감)
    var qs = new URLSearchParams(location.search), urlRoom = (qs.get('room') || '').replace(/\D/g, '').slice(0, 4), urlSeed = qs.get('seed');
    if (qs.get('spec') === 'test' || qs.get('spectest') === '1') { startSpecTest(); rafId = requestAnimationFrame(loop); return; }
    if (specCode.length === 4) { startSpectate(specCode); rafId = requestAnimationFrame(loop); return; }
    var saved = loadState();
    if (saved) { var fixN = function (u) { if (u && NAME_ALIAS[u.name]) u.name = NAME_ALIAS[u.name]; }; (saved.board || []).forEach(fixN); (saved.bench || []).forEach(fixN); (saved.shop || []).forEach(function (x) { if (x && NAME_ALIAS[x.name]) x.name = NAME_ALIAS[x.name]; }); }
    if (saved && saved.pvp && !saved.pvpOver && !saved.finished && saved.room && !urlRoom) {   // 진행 중이던 방 대전 복귀
      G = saved; G._rngFn = makeRng(G.rngState || G.seed); renderAll();
      G.rs = null; G.fightRound = -1; pvpStart();
      gToast('<b>🔄 진행 중이던 방 #' + saved.room + '에 다시 연결했어요!</b>', 'syn', 3500);
    } else {
      var keep = saved && !saved.pvp && !saved.finished && !urlRoom && (!urlSeed || Number(urlSeed) === saved.seed) ? saved : null;
      initNewGame(urlSeed ? Number(urlSeed) : undefined);   // 뒤에 깔리는 빈 판 (방/연습에서 시작하면 새로 만들어짐)
      hm.saved = keep; showHome();
      if (qs.get('test') === '1') { initTestBar(); }
      else if (urlRoom) { homeMsg('방에 들어가는 중…'); joinAndLobby(urlRoom, true); }
      else {
        try {
          var lb = JSON.parse(localStorage.getItem('osong_tft_lobby') || 'null');
          if (lb && /^\d{4}$/.test(lb.code || '') && Date.now() - (lb.at || 0) < 600000) {
            homeMsg('이전 대기실 #' + lb.code + '에 재연결 중…'); joinAndLobby(lb.code, true);
          }
        } catch (e) {}
      }
    }
    rafId = requestAnimationFrame(loop);
    if (window.ChampModels && ChampModels.prewarm) setTimeout(function () { ChampModels.prewarm(); }, 1200);   // 챔피언 모델·스프라이트 캐시를 유휴 시간에 미리 채움 (perf)
  });

  var _errShown = 0;
  function showErrGuard(msg) {
    var now = Date.now();
    if (now - _errShown < 8000) return;
    _errShown = now;
    var el = document.getElementById('errGuard');
    if (!el) {
      el = document.createElement('div'); el.id = 'errGuard'; el.className = 'os-err-guard';
      document.body.appendChild(el);
    }
    var txt = String(msg || '알 수 없는 오류').slice(0, 90);
    el.innerHTML = '<span>⚠️ ' + esc(txt) + '</span><button type="button" class="eg-rel">🔄 새로고침</button><button type="button" class="eg-x">✕</button>';
    el.querySelector('.eg-rel').addEventListener('click', function () { location.reload(); });
    el.querySelector('.eg-x').addEventListener('click', function () { el.remove(); });
  }
  window.addEventListener('error', function (e) { showErrGuard(e && e.message); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    showErrGuard(r && r.message ? r.message : String(r || '비동기 오류'));
  });
})();
