(function () {
  'use strict';

  var COST_MAP = { '공통': 1, '일반': 2, '진로': 3, '융합': 4, '진로(고시외)': 5 };
  var COST_COLS = { 1: '#64748b', 2: '#10b981', 3: '#3b82f6', 4: '#a855f7', 5: '#f59e0b' };
  var SEM_NAMES = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  var ROUND_NAMES = ['수업', '중간고사', '기말고사'];
  var POP_CAPS = [3, 4, 5, 6, 7, 8];
  var ODDS = [
    [70, 28, 2, 0, 0],
    [52, 36, 10, 2, 0],
    [36, 36, 22, 5, 1],
    [24, 34, 28, 11, 3],
    [16, 28, 32, 18, 6],
    [10, 22, 32, 24, 12]
  ];

  var GROUP_META = {
    '국어': { ico: '📖', col: '#fb7185', tiers: [2, 4, 6], skill: '서술형 폭탄', desc: '공속 +18/40/75%' },
    '수학': { ico: '📐', col: '#60a5fa', tiers: [2, 4, 6], skill: '정답 처리', desc: '치명타 +20/40/65%' },
    '영어': { ico: '🔤', col: '#34d399', tiers: [2, 4, 6], skill: '원어민 속독', desc: '사거리+1, 공격 +15/35/65%' },
    '사회': { ico: '🌍', col: '#fbbf24', tiers: [3, 5, 7], skill: '합의 도출', desc: '방어력 +18/40/75' },
    '과학': { ico: '🔬', col: '#a78bfa', tiers: [3, 5, 7], skill: '화학 폭발', desc: '스킬피해 +25/55/100%, 마나+' },
    '체육': { ico: '⚽', col: '#f97316', tiers: [2, 4], skill: '전력 질주', desc: '체력 +22/50%, 이속+' },
    '예술': { ico: '🎨', col: '#f472b6', tiers: [2, 4], skill: '앙상블 합주', desc: '아군 시작 보호막 180/420' },
    '기술가정정보': { ico: '💻', col: '#2dd4bf', tiers: [2, 3, 4], skill: '알고리즘', desc: '아이템 효과 +35/75/130%' },
    '제2외국어': { ico: '🗣️', col: '#818cf8', tiers: [2, 3], skill: '동시 통역', desc: '첫 사망 아군 1회 부활' },
    '교양': { ico: '🌱', col: '#a3e635', tiers: [2, 3, 4, 5], skill: '인성 격려', desc: '1~2코 공격/체력 +20~75%' }
  };

  var SERIES_PAIRS = [
    ['공통국어1', '공통국어2'], ['공통수학1', '공통수학2'], ['공통영어1', '공통영어2'],
    ['한국사1', '한국사2'], ['통합사회1', '통합사회2'], ['통합과학1', '통합과학2'],
    ['과학탐구실험1', '과학탐구실험2'], ['체육1', '체육2'], ['스포츠 생활1', '스포츠 생활2']
  ];

  var ITEMS = {
    pencil: { name: '연필', ico: '✏️', desc: '공격력 +25%' },
    pen: { name: '컴퓨터용 사인펜', ico: '🖊️', desc: '치명타 +25%, 피해 +20%' },
    tape: { name: '수정테이프', ico: '🩹', desc: '사망 시 체력 45%로 1회 부활' },
    eraser: { name: '지우개', ico: '🧽', desc: '방어 +35, 시작 보호막 +160' },
    sharpener: { name: '연필깎이', ico: '⚙️', desc: '전투 공격 +45% (전투 후 압수!)' },
    watch: { name: '스마트워치', ico: '⌚', desc: '올스탯 +60% (종료 시 부정행위 체력 -12)' }
  };
  var ITEM_KEYS = Object.keys(ITEMS);

  var ALL_SUBJECTS = [];
  var SUB_MAP = {};
  var G = null;
  var selUnit = null;
  var selItemIdx = -1;
  var dragInfo = null; // { loc, idx, r, c, unit, moved, sx, sy }
  var hoverCell = null;
  var fight = null;
  var lastDpsList = null;
  var speedMul = 1;
  var soundOn = true;
  var ac = null;
  var rafId = 0;
  var lastTime = 0;
  var animT = 0;
  var toastTimer = 0;
  var dpsRefreshT = 0;

  var cv = document.getElementById('arena');
  var ctx = cv.getContext('2d');
  var ghostEl = document.getElementById('dragGhost');

  // ---- WebAudio 효과음 ----
  function sfx(f, dur, vol, type) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square'; o.frequency.value = f;
      o.connect(g); g.connect(ac.destination);
      var t0 = ac.currentTime; g.gain.setValueAtTime(vol || 0.04, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.08));
      o.start(t0); o.stop(t0 + (dur || 0.08) + 0.02);
    } catch (e) {}
  }
  function sfxChord(fs) { fs.forEach(function (f, i) { setTimeout(function () { sfx(f, 0.14, 0.04); }, i * 65); }); }

  function showToast(txt) {
    var el = document.getElementById('roundToast');
    if (!el) return;
    el.textContent = txt;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 1900);
  }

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

  function subjectCost(s) { return COST_MAP[s.type] || 2; }
  function isRangedGroup(g) { return g === '영어' || g === '수학' || g === '과학'; }
  function unitStats(subName, star) {
    var s = SUB_MAP[subName];
    var c = s ? subjectCost(s) : 1;
    var mult = Math.pow(1.8, (star || 1) - 1);
    return {
      cost: c,
      hp: Math.round((300 + 150 * (c - 1)) * mult),
      atk: Math.round((30 + 15 * (c - 1)) * mult),
      aspd: +(0.7 + 0.05 * c).toFixed(2),
      range: s && isRangedGroup(s.group) ? 3 : 1,
      def: 10 + c * 4
    };
  }
  function sellValue(u) {
    var s = SUB_MAP[u.name];
    var c = s ? subjectCost(s) : 1;
    if (u.star === 1) return c;
    if (u.star === 2) return Math.max(2, c * 3 - 1);
    return Math.max(4, c * 7);
  }

  // ---- 2D 도트 전술 타일 보드 (전체화면 반응형 6x6 픽셀 그리드) ----
  var TILE_W = 104, TILE_H = 78, BOARD_OX = 0, BOARD_OY = 0;
  function resizeArena() {
    var w = Math.max(320, window.innerWidth || 800);
    var h = Math.max(360, window.innerHeight || 600);
    cv.width = w;
    cv.height = h;
    var sidePad = w > 900 ? 440 : (w > 640 ? 290 : 16);
    var topPad = 58;
    var botPad = fight ? 76 : 168;
    var availW = Math.max(240, w - sidePad);
    var availH = Math.max(220, h - topPad - botPad);
    TILE_H = Math.max(34, Math.floor(Math.min(availH / 6, availW / (6 * 1.25))));
    TILE_W = Math.max(42, Math.floor(TILE_H * 1.28));
    BOARD_OX = Math.floor((w - TILE_W * 6) / 2);
    BOARD_OY = Math.floor(topPad + (availH - TILE_H * 6) / 2);
  }
  window.addEventListener('resize', resizeArena);
  document.addEventListener('fullscreenchange', resizeArena);
  function hexCenter(r, c) {
    return { x: Math.round(BOARD_OX + c * TILE_W + TILE_W / 2), y: Math.round(BOARD_OY + r * TILE_H + TILE_H / 2) };
  }
  function gridFloatToScreen(gx, gy) {
    return { x: Math.round(BOARD_OX + gx * TILE_W + TILE_W / 2), y: Math.round(BOARD_OY + gy * TILE_H + TILE_H / 2) };
  }
  function pointToHex(px, py) {
    var c = Math.floor((px - BOARD_OX) / TILE_W);
    var r = Math.floor((py - BOARD_OY) / TILE_H) - 3;
    if (c < 0 || c > 5 || r < 0 || r > 2) return null;
    return { r: r, c: c };
  }

  // ---- 12x12 도트 캐릭터 스프라이트 생성기 (교과별 의상/모자 + 적군 팔레트 + 2프레임 모션) ----
  var PX_SPRITES = {};
  var PX_CROWN = null;
  function buildPixelSprites() {
    var BASE = [
      '....HHHH....',
      '...HHHHHH...',
      '...HSSSSHS..',
      '...SEWWES...',
      '...SSSSSS...',
      '....CCCC....',
      '..CCCCCCCC..',
      '..SSCCCCSS..',
      '...CCCCCC...',
      '...BB..BB...',
      '...BB..BB...',
      '..KKK..KKK..'
    ];
    var BASE2 = [
      '............',
      '....HHHH....',
      '...HHHHHH...',
      '...HSSSSHS..',
      '...SEWWES...',
      '...SSSSSS...',
      '..CCCCCCCC..',
      '..SSCCCCSS..',
      '...CCCCCC...',
      '..BB....BB..',
      '..KKK..KKK..',
      '............'
    ];
    var PALETTES = {
      '국어': { H: '#be123c', C: '#fb7185', B: '#4c0519', S: '#fde68a', E: '#1e1b4b', W: '#ffffff', K: '#0f172a' },
      '수학': { H: '#1d4ed8', C: '#60a5fa', B: '#1e3a8a', S: '#fde68a', E: '#0f172a', W: '#ffffff', K: '#0f172a' },
      '영어': { H: '#047857', C: '#34d399', B: '#064e3b', S: '#fde68a', E: '#0f172a', W: '#ffffff', K: '#0f172a' },
      '사회': { H: '#b45309', C: '#fbbf24', B: '#78350f', S: '#fde68a', E: '#1e1b4b', W: '#ffffff', K: '#0f172a' },
      '과학': { H: '#6d28d9', C: '#a78bfa', B: '#4c1d95', S: '#e0e7ff', E: '#312e81', W: '#38bdf8', K: '#0f172a' },
      '체육': { H: '#c2410c', C: '#fb923c', B: '#7c2d12', S: '#fed7aa', E: '#0f172a', W: '#ffffff', K: '#0f172a' },
      '예술': { H: '#be185d', C: '#f472b6', B: '#831843', S: '#fde68a', E: '#1e1b4b', W: '#ffffff', K: '#0f172a' },
      '기술가정정보': { H: '#0f766e', C: '#2dd4bf', B: '#134e4a', S: '#ccfbf1', E: '#042f2e', W: '#67e8f9', K: '#0f172a' },
      '제2외국어': { H: '#4338ca', C: '#818cf8', B: '#312e81', S: '#fde68a', E: '#0f172a', W: '#ffffff', K: '#0f172a' },
      '교양': { H: '#4d7c0f', C: '#a3e635', B: '#365314', S: '#fde68a', E: '#0f172a', W: '#ffffff', K: '#0f172a' }
    };
    function mk(rows, pal) {
      var c = document.createElement('canvas'); c.width = 12; c.height = 12;
      var x = c.getContext('2d');
      for (var r = 0; r < 12; r++) for (var col = 0; col < 12; col++) {
        var ch = rows[r][col]; if (ch === '.') continue;
        x.fillStyle = pal[ch] || '#fff'; x.fillRect(col, r, 1, 1);
      }
      return c;
    }
    Object.keys(PALETTES).forEach(function (g) {
      var p = PALETTES[g];
      var ep = { H: '#7f1d1d', C: '#ef4444', B: '#450a0a', S: p.S, E: '#dc2626', W: '#fef08a', K: '#090d1c' };
      PX_SPRITES[g] = {
        p: [mk(BASE, p), mk(BASE2, p)],
        e: [mk(BASE, ep), mk(BASE2, ep)]
      };
    });
    var cr = [
      '............',
      '..Y..YY..Y..',
      '..YY.YY.YY..',
      '..YYYYYYYY..',
      '..YOYOYOYO..',
      '..YYYYYYYY..',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............'
    ];
    PX_CROWN = mk(cr, { Y: '#fbbf24', O: '#ef4444' });
  }
  buildPixelSprites();

  // ---- 학기별 수강 풀 ----
  function getPoolForSem(semIdx) {
    var unlockedSems = SEM_NAMES.slice(0, semIdx + 1);
    return ALL_SUBJECTS.filter(function (s) {
      if (s.fixed && s.fixed.some(function (f) { return f.sem <= semIdx + 1; })) return true;
      if (s.pools && s.pools.some(function (p) { return unlockedSems.indexOf(p) >= 0; })) return true;
      return false;
    });
  }

  function rollShopSlots() {
    var pool = getPoolForSem(G.sem);
    var odds = ODDS[Math.min(G.sem, ODDS.length - 1)];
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
      if (!list.length) list = pool;
      var pick = list[randInt(list.length)];
      slots.push({ name: pick.name, bought: false });
    }
    G.shop = slots;
  }

  function saveState() {
    try {
      var copy = Object.assign({}, G);
      delete copy._rngFn;
      localStorage.setItem('osong_tft_v1', JSON.stringify(copy));
    } catch (e) {}
  }
  function loadState() {
    try {
      var raw = localStorage.getItem('osong_tft_v1');
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (obj && Array.isArray(obj.bench) && Array.isArray(obj.board) && !obj.finished) return obj;
    } catch (e) {}
    return null;
  }

  function newSeedFromUrl() {
    var q = new URLSearchParams(location.search).get('seed');
    if (q && /^\d+$/.test(q)) return parseInt(q, 10) % 100000;
    return 1000 + Math.floor(Math.random() * 9000);
  }

  function initNewGame(customSeed, room) {
    var seed = customSeed || newSeedFromUrl();
    G = {
      seed: seed,
      room: room || null,
      rngState: seed,
      hp: 100,
      gold: 10,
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
      finished: false
    };
    G._rngFn = makeRng(seed);
    rollShopSlots();
    selUnit = null; selItemIdx = -1; fight = null; lastDpsList = null;
    saveState(); renderAll();
  }

  // ---- 시너지 계산 ----
  function calcSynergies(boardUnits) {
    var seen = {}, grpCounts = {}, aiCount = 0;
    boardUnits.forEach(function (u) {
      if (seen[u.name]) return;
      seen[u.name] = true;
      var s = SUB_MAP[u.name];
      if (!s) return;
      grpCounts[s.group] = (grpCounts[s.group] || 0) + 1;
      if (s.ai) aiCount++;
    });
    var active = [];
    Object.keys(GROUP_META).forEach(function (g) {
      var n = grpCounts[g] || 0;
      if (n === 0) return;
      var tiers = GROUP_META[g].tiers, tier = 0;
      for (var i = 0; i < tiers.length; i++) if (n >= tiers[i]) tier = i + 1;
      active.push({ key: g, name: g, ico: GROUP_META[g].ico, n: n, tiers: tiers, tier: tier, desc: GROUP_META[g].desc });
    });
    if (aiCount > 0) {
      var aiT = [3, 5, 7, 9], at = 0;
      for (var j = 0; j < aiT.length; j++) if (aiCount >= aiT[j]) at = j + 1;
      active.push({ key: 'AI', name: 'AI특화', ico: '🤖', n: aiCount, tiers: aiT, tier: at, desc: '공/체 +12~45%, 9시 자율학습' });
    }
    var gks = Object.keys(grpCounts);
    if (grpCounts['국어'] && grpCounts['수학'] && grpCounts['영어']) {
      active.push({ key: 'TRIO', name: '수능 트리오', ico: '👑', n: 3, tiers: [3], tier: 1, desc: '전 유닛 공/체 +15%' });
    }
    if (gks.length >= 7) {
      active.push({ key: 'FUSION', name: '융합 인재', ico: '🌈', n: gks.length, tiers: [7], tier: 1, desc: '전 유닛 올스탯 +20%' });
    }
    var seriesActive = [];
    SERIES_PAIRS.forEach(function (pr) {
      if (seen[pr[0]] && seen[pr[1]]) seriesActive.push(pr[0].replace(/\d+$/, ''));
    });
    if (seriesActive.length) {
      active.push({ key: 'SERIES', name: '시리즈 (' + seriesActive.join('·') + ')', ico: '🔗', n: seriesActive.length, tiers: [1], tier: 1, desc: '해당 쌍 체력 +25%' });
    }
    active.sort(function (a, b) { return (b.tier - a.tier) || (b.n - a.n); });
    return { list: active, grpCounts: grpCounts, aiCount: aiCount, seriesActive: seriesActive, activeCount: active.filter(function (x) { return x.tier > 0; }).length };
  }

  // ---- 자동 3성 합성 ----
  function checkMerges() {
    var merged = true;
    while (merged) {
      merged = false;
      var all = [];
      G.board.forEach(function (u, i) { all.push({ loc: 'board', idx: i, u: u }); });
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
          arr.sort(function (a, b) { return (a.loc === 'board' ? 0 : 1) - (b.loc === 'board' ? 0 : 1); });
          var keep = arr[0], rm1 = arr[1], rm2 = arr[2];
          var items = [].concat(keep.u.items || [], rm1.u.items || [], rm2.u.items || []);
          keep.u.star++;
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
          sfxChord([523, 659, 784, 1046]);
          showToast('✨ ' + keep.u.name + ' ' + '★'.repeat(keep.u.star) + ' 진화!');
          merged = true;
          break;
        }
      }
    }
  }

  function canAutoMerge(name) {
    var cnt = 0;
    G.board.forEach(function (u) { if (u.name === name && u.star === 1) cnt++; });
    G.bench.forEach(function (u) { if (u && u.name === name && u.star === 1) cnt++; });
    return cnt >= 2;
  }

  function buySlot(i) {
    if (fight || G.finished) return;
    var sl = G.shop[i];
    if (!sl || sl.bought) return;
    var s = SUB_MAP[sl.name], cost = subjectCost(s);
    if (G.gold < cost) { sfx(180, 0.08, 0.04); return; }
    var emptyBench = G.bench.indexOf(null);
    if (emptyBench < 0 && !canAutoMerge(sl.name)) { showToast('🪑 대기석이 가득 찼어요!'); return; }
    G.gold -= cost;
    sl.bought = true;
    sfx(680, 0.06, 0.04);
    var u = { id: G.nextId++, name: sl.name, star: 1, items: [] };
    if (emptyBench >= 0) G.bench[emptyBench] = u;
    else { u.r = 0; u.c = 0; G.board.push(u); }
    checkMerges();
    lastDpsList = null;
    saveState(); renderAll();
  }

  function sellSelected() {
    if (fight || !selUnit) return;
    var u = selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx];
    if (!u) return;
    G.gold += sellValue(u);
    if (u.items && u.items.length) G.items = G.items.concat(u.items);
    if (selUnit.loc === 'board') G.board.splice(selUnit.idx, 1);
    else G.bench[selUnit.idx] = null;
    selUnit = null;
    sfx(880, 0.08, 0.04);
    saveState(); renderAll();
  }

  function moveUnit(from, to) {
    if (fight || G.finished) return;
    var cap = POP_CAPS[G.sem];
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
        if (from.loc === 'bench' && G.board.length >= cap) { showToast('👥 최대 ' + cap + '명까지 배치 가능!'); return; }
        if (from.loc === 'bench') G.bench[from.idx] = null;
        uFrom.r = to.r; uFrom.c = to.c;
        if (from.loc === 'bench') G.board.push(uFrom);
      }
      sfx(440, 0.05, 0.03);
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
      sfx(380, 0.05, 0.03);
    }
    selUnit = null; lastDpsList = null;
    saveState(); renderAll();
  }

  function autoDeploy() {
    if (fight || G.finished) return;
    var cap = POP_CAPS[G.sem];
    var occupied = {};
    G.board.forEach(function (u) { occupied[u.r + ',' + u.c] = true; });
    for (var i = 0; i < G.bench.length && G.board.length < cap; i++) {
      if (!G.bench[i]) continue;
      var s = SUB_MAP[G.bench[i].name];
      var rows = isRangedGroup(s.group) ? [2, 1, 0] : [0, 1, 2];
      var placed = false;
      for (var ri = 0; ri < rows.length && !placed; ri++) {
        for (var c = 0; c < 6 && !placed; c++) {
          if (!occupied[rows[ri] + ',' + c]) {
            var u = G.bench[i]; G.bench[i] = null;
            u.r = rows[ri]; u.c = c; G.board.push(u);
            occupied[rows[ri] + ',' + c] = true;
            placed = true;
          }
        }
      }
    }
    sfx(520, 0.07, 0.04);
    lastDpsList = null;
    saveState(); renderAll();
  }

  // ---- AI 상대 생성 (시험 라운드 보스 포함) ----
  function buildEnemyTeam() {
    var pool = getPoolForSem(G.sem);
    var isBoss = G.round > 0;
    var count = Math.min(8, POP_CAPS[G.sem] + (G.round === 2 ? 1 : 0));
    var enemies = [];
    for (var i = 0; i < count; i++) {
      var pick = pool[(G.sem * 7 + G.round * 3 + i * 5) % pool.length];
      var star = (G.sem >= 2 && isBoss && i < 2) ? 2 : (G.sem >= 4 && i < 3 ? 2 : 1);
      var row = isRangedGroup(pick.group) ? 0 : 2;
      var col = (i * 2 + Math.floor(i / 3)) % 6;
      while (enemies.some(function (e) { return e.r === row && e.c === col; })) col = (col + 1) % 6;
      enemies.push({ id: 900 + i, name: pick.name, star: star, items: [], r: row, c: col, boss: isBoss && i === 0 });
    }
    return enemies;
  }

  // ---- 자동 전투 엔진 ----
  function makeCombatUnit(u, team, syn, gridR) {
    var st = unitStats(u.name, u.star);
    var s = SUB_MAP[u.name] || { group: '교양', ai: false };
    var c = st.cost;
    var hp = st.hp, atk = st.atk, aspd = st.aspd, range = st.range, def = st.def, crit = 0.08, critDmg = 1.5, skillMul = 1, manaRate = 12, shield = 0, revive = 0;
    var gc = syn.grpCounts;
    if (gc['국어']) { var kt = gc['국어'] >= 6 ? 0.75 : gc['국어'] >= 4 ? 0.4 : gc['국어'] >= 2 ? 0.18 : 0; aspd *= (1 + kt); }
    if (gc['수학']) { var mt = gc['수학'] >= 6 ? 0.65 : gc['수학'] >= 4 ? 0.4 : gc['수학'] >= 2 ? 0.2 : 0; crit += mt; critDmg += mt * 0.5; }
    if (gc['영어']) { var et = gc['영어'] >= 6 ? 0.65 : gc['영어'] >= 4 ? 0.35 : gc['영어'] >= 2 ? 0.15 : 0; if (gc['영어'] >= 2) range += 1; atk *= (1 + et); }
    if (gc['사회']) { var st0 = gc['사회'] >= 7 ? 75 : gc['사회'] >= 5 ? 40 : gc['사회'] >= 3 ? 18 : 0; def += st0; }
    if (gc['과학']) { var sc = gc['과학'] >= 7 ? 1.0 : gc['과학'] >= 5 ? 0.55 : gc['과학'] >= 3 ? 0.25 : 0; skillMul += sc; if (sc > 0) manaRate += 4; }
    if (gc['체육']) { var pt = gc['체육'] >= 4 ? 0.5 : gc['체육'] >= 2 ? 0.22 : 0; hp *= (1 + pt); }
    if (gc['예술']) { var art = gc['예술'] >= 4 ? 420 : gc['예술'] >= 2 ? 180 : 0; shield += art; }
    if (gc['교양'] && c <= 2) { var ky = gc['교양'] >= 5 ? 0.75 : gc['교양'] >= 4 ? 0.5 : gc['교양'] >= 3 ? 0.32 : gc['교양'] >= 2 ? 0.2 : 0; hp *= (1 + ky); atk *= (1 + ky); }
    if (syn.aiCount >= 3) { var ab = syn.aiCount >= 9 ? 0.45 : syn.aiCount >= 7 ? 0.3 : syn.aiCount >= 5 ? 0.2 : 0.12; hp *= (1 + ab); atk *= (1 + ab); }
    if (gc['국어'] && gc['수학'] && gc['영어']) { hp *= 1.15; atk *= 1.15; }
    if (Object.keys(gc).length >= 7) { hp *= 1.2; atk *= 1.2; }
    if (syn.seriesActive.some(function (sn) { return u.name.indexOf(sn) === 0; })) hp *= 1.25;
    if (u.boss) { hp *= 1.35; atk *= 1.15; }

    var itemBoost = (gc['기술가정정보'] >= 4 ? 2.3 : gc['기술가정정보'] >= 3 ? 1.75 : gc['기술가정정보'] >= 2 ? 1.35 : 1);
    (u.items || []).forEach(function (ik) {
      if (ik === 'pencil') atk *= (1 + 0.25 * itemBoost);
      else if (ik === 'pen') { crit += 0.25 * itemBoost; critDmg += 0.2 * itemBoost; }
      else if (ik === 'tape') revive = Math.max(revive, 0.45);
      else if (ik === 'eraser') { def += 35 * itemBoost; shield += 160 * itemBoost; }
      else if (ik === 'sharpener') atk *= (1 + 0.45 * itemBoost);
      else if (ik === 'watch') { hp *= 1.6; atk *= 1.6; aspd *= 1.3; }
    });

    return {
      uid: u.id, name: u.name, star: u.star, group: s.group, ai: !!s.ai, boss: !!u.boss, cost: c, team: team,
      x: u.c, y: gridR, lx: 0, ly: 0,
      hp: Math.round(hp), maxHp: Math.round(hp), shield: Math.round(shield),
      atk: Math.round(atk), aspd: aspd, range: range, def: def,
      crit: Math.min(0.95, crit), critDmg: critDmg, skillMul: skillMul, manaRate: manaRate,
      mana: 0, cd: 0.3 + Math.random() * 0.2, revive: revive, alive: true, flash: 0, dmgDone: 0
    };
  }

  function startCombat() {
    if (fight || G.finished) return;
    if (!G.board.length) {
      autoDeploy();
      if (!G.board.length) { showToast('상점에서 과목을 먼저 구매하세요!'); return; }
    }
    selUnit = null; selItemIdx = -1;
    var pSyn = calcSynergies(G.board);
    var enemies = buildEnemyTeam();
    var eSyn = calcSynergies(enemies);
    var units = [];
    G.board.forEach(function (u) { units.push(makeCombatUnit(u, 0, pSyn, 3 + u.r)); });
    enemies.forEach(function (u) { units.push(makeCombatUnit(u, 1, eSyn, u.r)); });
    fight = {
      units: units, projs: [], pops: [], vfx: [], shake: 0,
      t: 0, aiLearnT: 0,
      pReviveUsed: !(pSyn.grpCounts['제2외국어'] >= 2),
      eReviveUsed: !(eSyn.grpCounts['제2외국어'] >= 2),
      pAi9: pSyn.aiCount >= 9,
      eAi9: eSyn.aiCount >= 9
    };
    sfx(540, 0.1, 0.05);
    document.getElementById('app').classList.add('fighting');
    resizeArena();
    document.getElementById('fightOverlay').hidden = false;
    document.getElementById('btnFight').disabled = true;
    document.getElementById('btnAuto').disabled = true;
    document.getElementById('btnReroll').disabled = true;
    renderDamageMeter();
  }

  function spawnVfx(kind, x, y, col, rMax) {
    if (!fight || fight.vfx.length > 45) return;
    fight.vfx.push({ kind: kind, x: x, y: y, col: col, r: 6, rMax: rMax || 60, life: 0.35, max: 0.35 });
  }

  function damageUnit(src, tgt, raw, isSkill) {
    if (!tgt.alive) return;
    var isCrit = rng() < src.crit;
    var dmg = raw * (isCrit ? src.critDmg : 1) * (100 / (100 + tgt.def));
    dmg = Math.max(5, Math.round(dmg));
    src.dmgDone += dmg;
    var rem = dmg;
    if (tgt.shield > 0) {
      var ab = Math.min(tgt.shield, rem);
      tgt.shield -= ab; rem -= ab;
    }
    tgt.hp -= rem;
    tgt.flash = 0.14;
    tgt.mana = Math.min(100, tgt.mana + 8);
    var tp = gridFloatToScreen(tgt.x, tgt.y);
    if (isCrit || isSkill) {
      fight.shake = Math.min(6, fight.shake + 2.2);
      spawnVfx('sparks', tp.x, tp.y, isSkill ? '#c084fc' : '#fbbf24', 28);
    }
    fight.pops.push({ x: tp.x, y: tp.y - 26, txt: (isCrit ? '💥' : '') + dmg, col: isSkill ? '#c084fc' : isCrit ? '#fbbf24' : '#f8fafc', life: 0.72 });
    if (tgt.hp <= 0) {
      if (tgt.revive > 0) {
        tgt.hp = Math.round(tgt.maxHp * tgt.revive); tgt.revive = 0;
        spawnVfx('ring', tp.x, tp.y, '#34d399', 48);
        fight.pops.push({ x: tp.x, y: tp.y - 42, txt: '🩹 수정테이프!', col: '#34d399', life: 1.0 });
      } else if (tgt.team === 0 && !fight.pReviveUsed) {
        fight.pReviveUsed = true; tgt.hp = Math.round(tgt.maxHp * 0.5);
        spawnVfx('ring', tp.x, tp.y, '#818cf8', 48);
        fight.pops.push({ x: tp.x, y: tp.y - 42, txt: '🗣️ 부활!', col: '#818cf8', life: 1.0 });
      } else if (tgt.team === 1 && !fight.eReviveUsed) {
        fight.eReviveUsed = true; tgt.hp = Math.round(tgt.maxHp * 0.5);
        spawnVfx('ring', tp.x, tp.y, '#818cf8', 48);
        fight.pops.push({ x: tp.x, y: tp.y - 42, txt: '🗣️ 부활!', col: '#818cf8', life: 1.0 });
      } else {
        tgt.hp = 0; tgt.alive = false;
        spawnVfx('sparks', tp.x, tp.y, '#f87171', 42);
        sfx(170, 0.09, 0.04, 'sawtooth');
      }
    }
  }

  function castSkill(u, enemies, allies) {
    var gm = GROUP_META[u.group] || { skill: '집중', col: '#38bdf8' };
    var up = gridFloatToScreen(u.x, u.y);
    fight.pops.push({ x: up.x, y: up.y - 44, txt: '✨ ' + gm.skill, col: gm.col, life: 0.95 });
    spawnVfx('ring', up.x, up.y, gm.col, 72);
    sfx(720, 0.1, 0.04, 'sine');
    var dmg = u.atk * 2.1 * u.skillMul;
    if (u.group === '예술' || u.group === '사회' || u.group === '교양') {
      allies.forEach(function (a) {
        a.shield += Math.round(125 * u.skillMul);
        a.hp = Math.min(a.maxHp, a.hp + Math.round(85 * u.skillMul));
        var ap = gridFloatToScreen(a.x, a.y);
        spawnVfx('ring', ap.x, ap.y, gm.col, 42);
      });
    } else if (u.group === '국어' || u.group === '과학') {
      enemies.forEach(function (e) {
        if (Math.hypot(e.x - u.x, e.y - u.y) <= u.range + 1.6) damageUnit(u, e, dmg * 0.88, true);
      });
    } else {
      var near = enemies[0];
      if (near) damageUnit(u, near, dmg * 1.32, true);
    }
  }

  function tickCombat(dt) {
    if (!fight) return;
    dt *= speedMul;
    fight.t += dt; fight.aiLearnT += dt;
    fight.shake = Math.max(0, fight.shake - dt * 18);
    if (fight.aiLearnT >= 2) {
      fight.aiLearnT -= 2;
      fight.units.forEach(function (u) {
        if (!u.alive) return;
        if ((u.team === 0 && fight.pAi9) || (u.team === 1 && fight.eAi9)) { u.atk = Math.round(u.atk * 1.1); u.aspd *= 1.08; }
      });
    }
    var t0 = fight.units.filter(function (u) { return u.alive && u.team === 0; });
    var t1 = fight.units.filter(function (u) { return u.alive && u.team === 1; });
    if (!t0.length || !t1.length || fight.t > 38) {
      endCombat(t0.length > 0 && (!t1.length || t0.length >= t1.length), t1.length);
      return;
    }
    fight.units.forEach(function (u) {
      if (!u.alive) return;
      if (u.flash > 0) u.flash -= dt;
      u.lx *= Math.max(0, 1 - dt * 14);
      u.ly *= Math.max(0, 1 - dt * 14);
      var enemies = (u.team === 0 ? t1 : t0).slice().sort(function (a, b) {
        return Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y);
      });
      var tgt = enemies[0];
      if (!tgt) return;
      var dist = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      if (dist > u.range + 0.25) {
        var spd = u.group === '체육' ? 2.1 : 1.5;
        u.x += ((tgt.x - u.x) / dist) * spd * dt;
        u.y += ((tgt.y - u.y) / dist) * spd * dt;
      } else {
        u.cd -= dt;
        if (u.cd <= 0) {
          u.cd = 1 / Math.max(0.4, u.aspd);
          u.mana += u.manaRate;
          var up = gridFloatToScreen(u.x, u.y), tp = gridFloatToScreen(tgt.x, tgt.y);
          var ld = Math.hypot(tp.x - up.x, tp.y - up.y) || 1;
          u.lx = ((tp.x - up.x) / ld) * 10; u.ly = ((tp.y - up.y) / ld) * 10;
          if (u.mana >= 100) {
            u.mana = 0;
            castSkill(u, enemies, u.team === 0 ? t0 : t1);
          } else if (u.range >= 2) {
            fight.projs.push({ x: up.x, y: up.y, tgt: tgt, src: u, col: GROUP_META[u.group] ? GROUP_META[u.group].col : '#fff' });
          } else {
            sfx(240, 0.04, 0.025);
            damageUnit(u, tgt, u.atk, false);
          }
        }
      }
    });
    for (var i = fight.projs.length - 1; i >= 0; i--) {
      var p = fight.projs[i];
      if (!p.tgt.alive) { fight.projs.splice(i, 1); continue; }
      var tp = gridFloatToScreen(p.tgt.x, p.tgt.y);
      var dx = tp.x - p.x, dy = tp.y - p.y, d = Math.hypot(dx, dy);
      if (d < 16) { damageUnit(p.src, p.tgt, p.src.atk, false); fight.projs.splice(i, 1); }
      else { p.x += (dx / d) * 460 * dt; p.y += (dy / d) * 460 * dt; }
    }
    for (var j = fight.pops.length - 1; j >= 0; j--) {
      fight.pops[j].life -= dt; fight.pops[j].y -= 32 * dt;
      if (fight.pops[j].life <= 0) fight.pops.splice(j, 1);
    }
    for (var k = fight.vfx.length - 1; k >= 0; k--) {
      var v = fight.vfx[k]; v.life -= dt;
      v.r += (v.rMax - v.r) * Math.min(1, dt * 10);
      if (v.life <= 0) fight.vfx.splice(k, 1);
    }
    dpsRefreshT += dt;
    if (dpsRefreshT >= 0.22) { dpsRefreshT = 0; renderDamageMeter(); }
  }

  function endCombat(won, survivors) {
    lastDpsList = fight.units.filter(function (u) { return u.team === 0; }).map(function (u) {
      return { name: u.name, star: u.star, group: u.group, dmg: u.dmgDone };
    }).sort(function (a, b) { return b.dmg - a.dmg; });

    fight = null;
    document.getElementById('app').classList.remove('fighting');
    resizeArena();
    document.getElementById('fightOverlay').hidden = true;
    document.getElementById('btnFight').disabled = false;
    document.getElementById('btnAuto').disabled = false;
    document.getElementById('btnReroll').disabled = false;

    var watchCount = 0;
    G.board.forEach(function (u) {
      if (!u.items) return;
      u.items = u.items.filter(function (ik) {
        if (ik === 'watch') watchCount++;
        return ik !== 'sharpener';
      });
    });
    if (watchCount > 0) {
      G.hp = Math.max(0, G.hp - 12 * watchCount);
      showToast('⌚ 스마트워치 부정행위 적발! (-' + (12 * watchCount) + ' 체력)');
    }

    var dropTxt = '';
    if (won) {
      G.wins++;
      G.streak = G.streak >= 0 ? G.streak + 1 : 1;
      sfxChord([523, 659, 784]);
      if (G.round > 0 && G.items.length < 10) {
        var dk = ITEM_KEYS[randInt(ITEM_KEYS.length)];
        G.items.push(dk);
        dropTxt = ' · 🎁 ' + ITEMS[dk].ico + ' ' + ITEMS[dk].name;
      }
    } else {
      G.losses++;
      G.streak = G.streak <= 0 ? G.streak - 1 : -1;
      var dmg = (G.sem < 2 ? 4 : 7) + survivors * (G.sem < 2 ? 2 : 3);
      G.hp = Math.max(0, G.hp - dmg);
      sfx(196, 0.2, 0.05, 'sawtooth');
    }

    if (G.hp <= 0) {
      G.finished = true; saveState(); renderAll();
      showEndModal(false);
      return;
    }

    if (G.round < 2) {
      G.round++;
    } else if (G.sem < 5) {
      G.sem++; G.round = 0;
    } else {
      G.finished = true; saveState(); renderAll();
      showEndModal(true);
      return;
    }

    var interest = Math.min(5, Math.floor(G.gold / 10));
    var streakBonus = Math.min(3, Math.floor(Math.abs(G.streak) / 2));
    var gain = 5 + interest + streakBonus;
    G.gold += gain;
    if (!watchCount) showToast((won ? '🏆 승리!' : '💥 패배') + ' +' + gain + '학점' + dropTxt);
    if (!G.locked) rollShopSlots(); else G.locked = false;
    saveState(); renderAll();
  }

  // ---- 2D 도트 타일 아레나 & 픽셀 스프라이트 그리기 ----
  function drawPixelBracket(x, y, w, h, col) {
    var s = 12;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, s, 3); ctx.fillRect(x, y, 3, s);
    ctx.fillRect(x + w - s, y, s, 3); ctx.fillRect(x + w - 3, y, 3, s);
    ctx.fillRect(x, y + h - 3, s, 3); ctx.fillRect(x, y + h - s, 3, s);
    ctx.fillRect(x + w - s, y + h - 3, s, 3); ctx.fillRect(x + w - 3, y + h - s, 3, s);
  }

  function drawArena() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070a16';
    ctx.fillRect(0, 0, cv.width, cv.height);
    // 전체화면 배경 도트 타일 패턴
    ctx.fillStyle = '#0b1024';
    for (var bx = 0; bx < cv.width; bx += 32) {
      for (var by = 0; by < cv.height; by += 32) {
        if (((bx + by) / 32) % 2 === 0) ctx.fillRect(bx, by, 32, 32);
      }
    }

    ctx.save();
    if (fight && fight.shake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * fight.shake), Math.round((Math.random() - 0.5) * fight.shake));
    }

    // 보드 외곽 픽셀 프레임
    ctx.fillStyle = '#04060e';
    ctx.fillRect(BOARD_OX - 6, BOARD_OY - 6, TILE_W * 6 + 12, TILE_H * 6 + 12);
    ctx.strokeStyle = '#3b4b80'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_OX - 5, BOARD_OY - 5, TILE_W * 6 + 10, TILE_H * 6 + 10);

    // 6x6 도트 타일 바닥
    for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) {
      var tx = Math.round(BOARD_OX + c * TILE_W), ty = Math.round(BOARD_OY + r * TILE_H);
      var isP = r >= 3, alt = (r + c) % 2 === 0;
      var isHov = hoverCell && hoverCell.r === r - 3 && hoverCell.c === c;
      ctx.fillStyle = isHov ? '#3b3314' : (isP ? (alt ? '#142244' : '#101b38') : (alt ? '#291527' : '#201020'));
      ctx.fillRect(tx + 2, ty + 2, TILE_W - 4, TILE_H - 4);
      // 2px 픽셀 베벨 하이라이트
      ctx.fillStyle = isP ? '#22386b' : '#4a213d';
      ctx.fillRect(tx + 2, ty + 2, TILE_W - 4, 2);
      ctx.fillRect(tx + 2, ty + 2, 2, TILE_H - 4);
      ctx.fillStyle = '#050812';
      ctx.fillRect(tx + 2, ty + TILE_H - 4, TILE_W - 4, 2);
      if (isHov) drawPixelBracket(tx + 4, ty + 4, TILE_W - 8, TILE_H - 8, '#fbbf24');
    }

    // 도트 중앙 경계선
    for (var dx = BOARD_OX; dx < BOARD_OX + TILE_W * 6; dx += 16) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(Math.round(dx), Math.round(BOARD_OY + TILE_H * 3 - 2), 10, 4);
    }

    if (fight) {
      fight.vfx.forEach(function (v) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, v.life / v.max);
        var vx = Math.round(v.x), vy = Math.round(v.y), vr = Math.round(v.r);
        if (v.kind === 'ring') {
          ctx.strokeStyle = v.col; ctx.lineWidth = 3;
          ctx.strokeRect(vx - vr, vy - vr, vr * 2, vr * 2);
        } else {
          ctx.fillStyle = v.col;
          for (var si = 0; si < 8; si++) {
            var sa = si * 0.785 + v.life * 5;
            ctx.fillRect(Math.round(vx + Math.cos(sa) * vr * 0.65 - 3), Math.round(vy + Math.sin(sa) * vr * 0.65 - 3), 6, 6);
          }
        }
        ctx.restore();
      });

      var sorted = fight.units.filter(function (u) { return u.alive; }).sort(function (a, b) { return a.y - b.y; });
      sorted.forEach(function (u) {
        var pt = gridFloatToScreen(u.x, u.y);
        var step = Math.floor(animT * 5 + u.uid) % 2;
        draw2DSprite(u, Math.round(pt.x + u.lx), Math.round(pt.y + u.ly), true, false, step);
      });

      fight.projs.forEach(function (p) {
        var px = Math.round(p.x), py = Math.round(p.y);
        ctx.fillStyle = '#04060e'; ctx.fillRect(px - 6, py - 6, 12, 12);
        ctx.fillStyle = p.col; ctx.fillRect(px - 4, py - 4, 8, 8);
      });

      fight.pops.forEach(function (p) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = '900 14px monospace,sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#04060e'; ctx.lineWidth = 4;
        ctx.strokeText(p.txt, Math.round(p.x), Math.round(p.y));
        ctx.fillStyle = p.col;
        ctx.fillText(p.txt, Math.round(p.x), Math.round(p.y));
        ctx.globalAlpha = 1;
      });
    } else {
      buildEnemyTeam().forEach(function (e) {
        var pt = hexCenter(e.r, e.c);
        ctx.globalAlpha = 0.88;
        draw2DSprite(Object.assign({ team: 1, ai: (SUB_MAP[e.name] || {}).ai }, e), pt.x, pt.y, false, false, 0);
        ctx.globalAlpha = 1;
      });
      G.board.forEach(function (u, idx) {
        var pt = hexCenter(3 + u.r, u.c);
        var isSel = selUnit && selUnit.loc === 'board' && selUnit.idx === idx;
        var step = Math.floor(animT * 2.5 + u.id) % 2;
        draw2DSprite(Object.assign({ team: 0, ai: (SUB_MAP[u.name] || {}).ai }, u), pt.x, pt.y, false, isSel, step);
      });
    }
    ctx.restore();
  }

  function draw2DSprite(u, px, py, inCombat, isSel, step) {
    var s = SUB_MAP[u.name] || { group: '교양' };
    var cost = subjectCost(s), cCol = COST_COLS[cost] || '#64748b';
    var baseSc = Math.max(2, Math.floor(TILE_H / 22));
    var sc = (u.star === 3 ? baseSc + 1 : u.star === 2 ? baseSc + 0.5 : baseSc) * (u.boss ? 1.15 : 1.0);
    var sprSize = Math.round(12 * sc);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 도트 그림자
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(Math.round(px - sprSize * 0.45), Math.round(py + sprSize * 0.38), Math.round(sprSize * 0.9), 6);

    // 선택 브래킷 / 3성 / AI 도트 테두리
    if (isSel && Math.floor(animT * 6) % 2 === 0) {
      drawPixelBracket(Math.round(px - TILE_W * 0.42), Math.round(py - TILE_H * 0.42), Math.round(TILE_W * 0.84), Math.round(TILE_H * 0.84), '#fbbf24');
    } else if (u.star === 3) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(px - sprSize * 0.6), Math.round(py - sprSize * 0.6), Math.round(sprSize * 1.2), Math.round(sprSize * 1.2));
    } else if (u.ai) {
      ctx.strokeStyle = 'rgba(103,232,249,.6)'; ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(px - sprSize * 0.56), Math.round(py - sprSize * 0.56), Math.round(sprSize * 1.12), Math.round(sprSize * 1.12));
    }

    // 12x12 또는 sprites.js 16x16 도트 스프라이트 그리기
    var sx = Math.round(px - sprSize / 2), sy = Math.round(py - sprSize / 2 - 4);
    if (window.Sprites && window.Sprites.draw) {
      var spSc = Math.max(2, Math.floor(sprSize / 16));
      window.Sprites.draw(ctx, u.name, s.group, px, py - 4, spSc, { team: u.team === 1 ? 1 : 0, flash: u.flash > 0, bob: animT * 4 + (u.id || u.uid || 0) });
    } else {
      var pair = PX_SPRITES[s.group] || PX_SPRITES['교양'];
      var img = (u.team === 1 ? pair.e : pair.p)[step ? 1 : 0];
      if (u.flash > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, sprSize, sprSize);
      } else {
        ctx.drawImage(img, sx, sy, sprSize, sprSize);
      }
    }

    // 보스 왕관 도트
    if (u.boss && PX_CROWN) {
      ctx.drawImage(PX_CROWN, Math.round(px - 14), sy - 18, 28, 28);
    }

    // 과목 이름 + 코스트 색상 픽셀 배지
    var nm = u.name.length > 5 ? u.name.slice(0, 5) + '…' : u.name;
    var bx0 = Math.round(px - 28), by0 = Math.round(py + sprSize * 0.42);
    ctx.fillStyle = '#04060e'; ctx.fillRect(bx0, by0, 56, 15);
    ctx.fillStyle = u.team === 1 ? '#ef4444' : cCol; ctx.fillRect(bx0, by0, 3, 15);
    ctx.fillStyle = '#fff'; ctx.font = '900 10px monospace,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(nm, px + 1, by0 + 8);

    // 별 표시
    ctx.fillStyle = u.star === 3 ? '#fde047' : u.star === 2 ? '#7dd3fc' : '#fbbf24';
    ctx.font = '900 9px monospace,sans-serif';
    ctx.fillText('★'.repeat(u.star), px, by0 + 21);

    // 픽셀 HP / 실드 / 마나 바
    if (inCombat) {
      var bw = Math.max(40, sprSize + 6), hx = Math.round(px - bw / 2), hy = sy - (u.boss ? 22 : 12);
      ctx.fillStyle = '#04060e'; ctx.fillRect(hx - 2, hy - 2, bw + 4, 12);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(hx, hy, bw, 6);
      ctx.fillStyle = u.team === 1 ? '#ef4444' : '#22c55e';
      ctx.fillRect(hx, hy, Math.round(bw * Math.max(0, u.hp / u.maxHp)), 6);
      if (u.shield > 0) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(hx, hy, Math.round(bw * Math.min(1, u.shield / u.maxHp)), 3);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(hx, hy + 6, Math.round(bw * Math.min(1, u.mana / 100)), 2);
    }
    ctx.restore();
  }

  function clientToHex(clientX, clientY) {
    var rect = cv.getBoundingClientRect();
    var x = (clientX - rect.left) * (cv.width / rect.width);
    var y = (clientY - rect.top) * (cv.height / rect.height);
    return pointToHex(x, y);
  }

  cv.addEventListener('pointerdown', function (e) {
    if (fight || G.finished) return;
    var cell = clientToHex(e.clientX, e.clientY);
    if (!cell) return;
    var bIdx = G.board.findIndex(function (u) { return u.r === cell.r && u.c === cell.c; });
    if (selItemIdx >= 0 && bIdx >= 0) { equipItem(G.board[bIdx]); return; }
    if (bIdx >= 0) {
      if (selUnit && !(selUnit.loc === 'board' && selUnit.idx === bIdx)) {
        moveUnit(selUnit, { loc: 'board', r: cell.r, c: cell.c });
      } else {
        selUnit = { loc: 'board', idx: bIdx, r: cell.r, c: cell.c };
        dragInfo = { loc: 'board', idx: bIdx, r: cell.r, c: cell.c, unit: G.board[bIdx], moved: false, sx: e.clientX, sy: e.clientY };
        renderAll();
      }
    } else if (selUnit) {
      moveUnit(selUnit, { loc: 'board', r: cell.r, c: cell.c });
    }
  });

  window.addEventListener('pointermove', function (e) {
    if (!dragInfo || fight) return;
    if (!dragInfo.moved && Math.hypot(e.clientX - dragInfo.sx, e.clientY - dragInfo.sy) > 8) {
      dragInfo.moved = true;
      var gm = GROUP_META[(SUB_MAP[dragInfo.unit.name] || {}).group] || { ico: '📘' };
      ghostEl.innerHTML = '<span>' + gm.ico + '</span><span>' + dragInfo.unit.name + ' ' + '★'.repeat(dragInfo.unit.star) + '</span>';
      ghostEl.hidden = false;
    }
    if (dragInfo.moved) {
      ghostEl.style.left = e.clientX + 'px';
      ghostEl.style.top = e.clientY + 'px';
      hoverCell = clientToHex(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', function (e) {
    if (!dragInfo) return;
    var wasMoved = dragInfo.moved;
    var src = dragInfo;
    dragInfo = null;
    hoverCell = null;
    ghostEl.hidden = true;
    if (!wasMoved) return;
    var cell = clientToHex(e.clientX, e.clientY);
    if (cell) {
      if (!(src.loc === 'board' && src.r === cell.r && src.c === cell.c)) {
        moveUnit(src, { loc: 'board', r: cell.r, c: cell.c });
      }
    }
  });

  function equipItem(u) {
    if (selItemIdx < 0 || !u) return;
    if (!u.items) u.items = [];
    if (u.items.length >= 3) { showToast('아이템은 최대 3개까지 장착 가능해요!'); return; }
    var ik = G.items.splice(selItemIdx, 1)[0];
    u.items.push(ik);
    selItemIdx = -1;
    sfx(620, 0.08, 0.04);
    saveState(); renderAll();
  }

  function renderDamageMeter() {
    var titleEl = document.getElementById('rightTitle');
    var uiEl = document.getElementById('unitInfo');
    var list = fight ? fight.units.filter(function (u) { return u.team === 0; }).map(function (u) {
      return { name: u.name, star: u.star, group: u.group, dmg: u.dmgDone };
    }).sort(function (a, b) { return b.dmg - a.dmg; }) : lastDpsList;

    if (!list || !list.length || (selUnit && !fight)) return;
    titleEl.textContent = fight ? '⚔️ 실시간 딜량' : '📊 지난 라운드 딜량';
    var maxD = Math.max(1, list[0].dmg);
    uiEl.innerHTML = '<div class="os-dps-list">' + list.map(function (d) {
      var gm = GROUP_META[d.group] || { ico: '📘', col: '#38bdf8' };
      var pct = Math.round((d.dmg / maxD) * 100);
      return '<div class="os-dps-row"><div class="os-dps-top"><span>' + gm.ico + ' ' + d.name + ' <small style="color:#fbbf24">' + '★'.repeat(d.star) + '</small></span><span>' + d.dmg + '</span></div>' +
        '<div class="os-dps-track"><div class="os-dps-bar" style="width:' + pct + '%;background:' + gm.col + '"></div></div></div>';
    }).join('') + '</div>';
  }

  // ---- UI 렌더링 ----
  function renderAll() {
    document.getElementById('seedBadge').textContent = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    document.getElementById('hudHp').textContent = G.hp;
    document.getElementById('hudSem').textContent = SEM_NAMES[G.sem];
    document.getElementById('hudRound').textContent = ROUND_NAMES[G.round] + ' (' + (G.sem * 3 + G.round + 1) + '/18)';
    document.getElementById('hudGold').textContent = G.gold;
    document.getElementById('hudInt').textContent = '+' + Math.min(5, Math.floor(G.gold / 10));
    document.getElementById('hudPop').textContent = G.board.length + '/' + POP_CAPS[G.sem];
    document.getElementById('btnLock').textContent = G.locked ? '🔒 잠김' : '🔓 잠금';
    document.getElementById('btnLock').classList.toggle('on', G.locked);

    var syn = calcSynergies(G.board);
    document.getElementById('synCount').textContent = syn.activeCount + ' 활성';
    var sl = document.getElementById('synList'); sl.innerHTML = '';
    if (!syn.list.length) {
      sl.innerHTML = '<div class="os-uinfo-empty">필드에 과목을 배치하면 교과 시너지가 켜져요.</div>';
    } else {
      syn.list.forEach(function (sy) {
        var d = document.createElement('div');
        d.className = 'os-syn' + (sy.tier > 0 ? (sy.tier === sy.tiers.length ? ' max' : ' on') : '');
        d.title = sy.desc;
        d.innerHTML = '<span class="os-syn-n">' + sy.ico + ' ' + sy.name + '</span><span class="os-syn-t">' + sy.n + '/' + sy.tiers.join('·') + '</span>';
        sl.appendChild(d);
      });
    }

    var itEl = document.getElementById('itemTray'); itEl.innerHTML = '';
    if (!G.items.length) {
      itEl.innerHTML = '<div class="os-uinfo-empty">중간·기말고사 승리 시 아이템을 얻어요.</div>';
    } else {
      G.items.forEach(function (ik, idx) {
        var it = ITEMS[ik];
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'os-it' + (selItemIdx === idx ? ' sel' : '');
        b.title = it.desc;
        b.innerHTML = '<span>' + it.ico + '</span><span>' + it.name + '</span>';
        b.addEventListener('click', function () { selItemIdx = selItemIdx === idx ? -1 : idx; renderAll(); });
        itEl.appendChild(b);
      });
    }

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
      slot.addEventListener('pointerdown', function (e) {
        if (fight || !u || selItemIdx >= 0) return;
        dragInfo = { loc: 'bench', idx: idx, unit: u, moved: false, sx: e.clientX, sy: e.clientY };
      });
      slot.addEventListener('click', function () {
        if (fight) return;
        if (selItemIdx >= 0 && u) { equipItem(u); return; }
        if (selUnit) {
          if (selUnit.loc === 'bench' && selUnit.idx === idx) { selUnit = null; renderAll(); }
          else moveUnit(selUnit, { loc: 'bench', idx: idx });
        } else if (u) {
          selUnit = { loc: 'bench', idx: idx }; renderAll();
        }
      });
      bnEl.appendChild(slot);
    });

    var shEl = document.getElementById('shop'); shEl.innerHTML = '';
    G.shop.forEach(function (sl0, i) {
      var s = SUB_MAP[sl0.name], c = s ? subjectCost(s) : 1;
      var pair = !sl0.bought && (G.board.some(function (u) { return u.name === sl0.name; }) || G.bench.some(function (u) { return u && u.name === sl0.name; }));
      var card = document.createElement('button'); card.type = 'button';
      card.className = 'os-card c' + c + (sl0.bought ? ' bought' : '') + (pair ? ' pair' : '');
      card.innerHTML = '<div class="os-card-top"><span>' + (s ? s.type : '') + '</span><span class="os-card-cost">💰 ' + c + '</span></div>' +
        '<img class="os-spr os-spr-card" alt="" src="' + Sprites.url(sl0.name, s ? s.group : '교양') + '">' +
        '<div class="os-card-name">' + sl0.name + '</div>' +
        '<div class="os-card-tags"><span>' + (GROUP_META[s.group] ? GROUP_META[s.group].ico : '') + ' ' + s.group + '</span>' + (s.ai ? '<span class="os-tag-ai">🤖AI</span>' : '') + '</div>';
      card.addEventListener('click', function () { buySlot(i); });
      shEl.appendChild(card);
    });

    var titleEl = document.getElementById('rightTitle');
    var uiEl = document.getElementById('unitInfo');
    var su = selUnit ? (selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : null;
    if (!su) {
      if (lastDpsList && lastDpsList.length) {
        renderDamageMeter();
      } else {
        titleEl.textContent = '📋 선택 유닛 정보';
        uiEl.innerHTML = '<div class="os-uinfo-empty">필드나 대기석에서 과목 유닛을 탭하거나 헥스 보드로 드래그해 배치하세요.</div>';
      }
    } else {
      titleEl.textContent = '📋 선택 유닛 정보';
      var st = unitStats(su.name, su.star), ss = SUB_MAP[su.name] || { group: '교양', ai: false };
      var gm = GROUP_META[ss.group] || {};
      uiEl.innerHTML = '<div class="os-uinfo-card">' +
        '<div class="os-uinfo-top"><b>' + su.name + ' <span style="color:#fbbf24">' + '★'.repeat(su.star) + '</span></b><span>' + (gm.ico || '') + ' ' + ss.group + '</span></div>' +
        '<div class="os-uinfo-stats"><span>❤️ 체력 ' + st.hp + '</span><span>⚔️ 공격 ' + st.atk + '</span><span>⚡ 공속 ' + st.aspd + '</span><span>🎯 사거리 ' + st.range + '칸</span></div>' +
        '<div style="font-size:12px;color:#93c5fd">스킬: <b>' + (gm.skill || '집중') + '</b></div>' +
        (su.items && su.items.length ? '<div style="font-size:12px">장착: ' + su.items.map(function (k) { return ITEMS[k].ico + ' ' + ITEMS[k].name; }).join(', ') + '</div>' : '') +
        '<button id="btnSell" class="os-sell" type="button">💰 판매 (+' + sellValue(su) + '학점)</button></div>';
      document.getElementById('btnSell').addEventListener('click', sellSelected);
    }
    var odds = ODDS[Math.min(G.sem, ODDS.length - 1)];
    document.getElementById('oddsBar').innerHTML = odds.map(function (p, idx) {
      return '<span class="os-odd" style="color:' + COST_COLS[idx + 1] + '">' + (idx + 1) + '코 ' + p + '%</span>';
    }).join('');
  }

  function showModal(title, sub, html, btns) {
    var m = document.getElementById('modal');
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
  function roomApi(body) {
    return fetch('/api/tft/room', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); })
      .catch(function () { return { error: 'net', _st: 0 }; });
  }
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
    return '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
  }
  function showStart() {
    var sh = lobbyShell('♟️ 수강신청 체스', '먼저 방을 만들고 친구들과 같은 판으로 시작해요');
    sh.body.innerHTML = '<input id="rmCode" class="os-lin" inputmode="numeric" maxlength="4" placeholder="방 코드 4자리 입력" autocomplete="off"><div id="rmMsg" class="os-lmsg"></div>';
    var msg = sh.body.querySelector('#rmMsg'), inp = sh.body.querySelector('#rmCode');
    var mk = lbtn(sh.btns, '🏠 방 만들기', true, function () {
      mk.disabled = true; msg.textContent = '방을 만드는 중…';
      roomApi({ op: 'create' }).then(function (j) { mk.disabled = false; if (j && j.room) lobby(j.room, j.me); else msg.textContent = errText(j); });
    });
    lbtn(sh.btns, '🔑 방 참가', false, function () {
      var c = inp.value.replace(/\D/g, ''); if (c.length !== 4) { msg.textContent = '4자리 코드를 입력해 주세요.'; return; }
      joinAndLobby(c, msg);
    });
    lbtn(sh.btns, '🙋 혼자 연습', false, function () { closeLobby(); initNewGame(1000 + Math.floor(Math.random() * 9000)); });
  }
  function joinAndLobby(code, msgEl) {
    if (!lobbyEl) showStartBg();
    roomApi({ op: 'join', code: code }).then(function (j) {
      if (j && j.room) { lobby(j.room, j.me); return; }
      if (msgEl) msgEl.textContent = errText(j);
      else { showStart(); var m = lobbyEl && lobbyEl.querySelector('#rmMsg'); if (m) m.textContent = errText(j); }
    });
  }
  function showStartBg() { lobbyShell('♟️ 수강신청 체스', '방에 들어가는 중…'); }
  function lobby(room, me) {
    var code = room.code, started = false;
    var sh = lobbyShell('🏠 방 ' + code, '친구들에게 코드를 알려 주세요');
    sh.body.innerHTML = '<div class="os-bigcode">' + code + '</div><div id="rmPl" class="os-plist"></div><div id="rmMsg" class="os-lmsg"></div>';
    var pl = sh.body.querySelector('#rmPl'), msg = sh.body.querySelector('#rmMsg');
    lbtn(sh.btns, '🔗 초대 링크 복사', false, function () { try { navigator.clipboard.writeText(location.origin + '/game/?room=' + code); msg.textContent = '링크를 복사했어요!'; } catch (e) { msg.textContent = '코드 ' + code + ' 를 알려 주세요.'; } });
    var go = lbtn(sh.btns, '▶ 게임 시작', true, function () {
      go.disabled = true; roomApi({ op: 'start', code: code }).then(function (j) { if (j && j.room) begin(j.room); else { go.disabled = false; msg.textContent = errText(j); } });
    });
    lbtn(sh.btns, '← 나가기', false, function () { roomApi({ op: 'leave', code: code }); showStart(); });
    function begin(r) { if (started) return; started = true; closeLobby(); initNewGame(r.seed, r.code); }
    function paint(r) {
      room = r; var isHost = r.host === me;
      sh.sub.textContent = r.players.length + '명 참가 중' + (isHost ? ' · 준비되면 시작을 눌러요' : ' · 방장이 시작하길 기다리는 중');
      pl.innerHTML = r.players.map(function (p) { return '<span class="os-chip' + (p.n === r.host ? ' host' : '') + '">' + (p.n === r.host ? '👑 ' : '') + esc(p.name) + '</span>'; }).join('');
      go.style.display = isHost ? '' : 'none';
      if (r.status === 'playing') begin(r);
    }
    paint(room);
    lobbyTimer = setInterval(function () {
      roomApi({ op: 'get', code: code }).then(function (j) {
        if (started) return;
        if (j && j.room) { if (j.room.players.some(function (p) { return p.n === me; })) paint(j.room); else roomApi({ op: 'join', code: code }); }
        else if (j && j.error === 'no_room') { showStart(); var m = lobbyEl && lobbyEl.querySelector('#rmMsg'); if (m) m.textContent = '방이 사라졌어요.'; }
      });
    }, 2000);
  }

  document.getElementById('btnReroll').addEventListener('click', function () {
    if (fight || G.finished || G.gold < 2) return;
    G.gold -= 2; sfx(460, 0.05, 0.03); rollShopSlots(); saveState(); renderAll();
  });
  document.getElementById('btnLock').addEventListener('click', function () {
    G.locked = !G.locked; saveState(); renderAll();
  });
  document.getElementById('btnAuto').addEventListener('click', autoDeploy);
  document.getElementById('btnFight').addEventListener('click', startCombat);
  document.getElementById('btnSpeed').addEventListener('click', function () {
    speedMul = speedMul === 1 ? 2 : 1;
    this.textContent = speedMul + 'x';
  });
  document.getElementById('btnSound').addEventListener('click', function () {
    soundOn = !soundOn;
    this.textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) sfx(520, 0.06, 0.04);
  });
  document.getElementById('btnFull').addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    } catch (e) {}
  });
  document.getElementById('btnNew').addEventListener('click', function () {
    showModal('🔁 새 게임 시작', '현재 진행 중인 판은 사라져요. 방 화면으로 나갈까요?', '새 방을 만들거나 친구 방에 참가할 수 있어요. 지금 방의 기록은 끝까지 해야 순위에 올라가요.', [
      { label: '🏠 방 화면으로', pri: true, fn: function () { if (G && G.room) roomApi({ op: 'leave', code: G.room }); showStart(); } },
      { label: '취소' }
    ]);
  });
  document.getElementById('seedBadge').addEventListener('click', function () {
    var url = location.origin + '/game/' + (G.room ? '?room=' + G.room : '?seed=' + G.seed);
    try { navigator.clipboard.writeText(url); } catch (e) {}
    var self = this, back = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    this.textContent = '링크 복사됨!'; setTimeout(function () { self.textContent = back; }, 1200);
  });
  document.getElementById('btnGuide').addEventListener('click', function () {
    showModal('📖 수강신청 체스 가이드', '오송고 110개 과목 2D 헥스 오토배틀러',
      '1) 아래 상점에서 과목을 구매해 대기석에서 육각형 보드로 드래그(또는 탭)해 배치하세요.<br>2) 같은 과목 3개가 모이면 자동으로 ★2성/★3성으로 진화해요.<br>3) 교과(국·수·영·사·과 등)와 🤖AI특화 시너지를 맞춰보세요.<br>4) 중간/기말고사 보스를 이기면 시험 아이템을 얻어요.<br>5) 같은 시드 URL(?seed=번호)로 친구와 점수를 겨뤄보세요!',
      [{ label: '확인', pri: true }]);
  });

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016); lastTime = now;
    animT += dt;
    if (fight) tickCombat(dt);
    if (G) drawArena();
  }

  resizeArena();
  fetch('./subjects.json').then(function (r) { return r.json(); }).then(function (data) {
    ALL_SUBJECTS = data.subjects || [];
    ALL_SUBJECTS.forEach(function (s) { SUB_MAP[s.name] = s; });
    var saved = loadState();
    var qs = new URLSearchParams(location.search), urlRoom = (qs.get('room') || '').replace(/\D/g, '').slice(0, 4), urlSeed = qs.get('seed');
    if (saved && !saved.finished && !urlRoom && (!urlSeed || Number(urlSeed) === saved.seed)) {
      G = saved;
      G._rngFn = makeRng(G.rngState || G.seed);
      renderAll();
    } else {
      initNewGame(urlSeed ? Number(urlSeed) : undefined);   // 뒤에 깔리는 빈 판 (방에서 시작하면 새로 만들어짐)
      if (urlRoom) joinAndLobby(urlRoom); else showStart();
    }
    rafId = requestAnimationFrame(loop);
  });
})();
