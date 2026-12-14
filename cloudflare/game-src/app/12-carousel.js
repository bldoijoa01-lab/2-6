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

