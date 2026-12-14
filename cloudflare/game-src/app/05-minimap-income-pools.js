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

