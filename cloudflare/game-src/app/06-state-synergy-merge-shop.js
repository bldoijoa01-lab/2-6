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

