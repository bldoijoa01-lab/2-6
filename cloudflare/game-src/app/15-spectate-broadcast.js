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

