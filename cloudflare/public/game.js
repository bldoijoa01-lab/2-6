// 미니게임: 2인 대전 슈팅 (한 화면을 좌우로 나눠 서로 마주 보고 싸움)
// - 같은 전장을 두 번 그림: 왼쪽 칸은 1P 시점, 오른쪽 칸은 180° 돌려 2P 시점 → 각자 화면에서 '나는 아래, 상대는 위'
// - 총알은 정해진 간격으로 자동 발사(내가 보는 화면의 위쪽으로). 손가락(터치)을 끌어서 자유롭게 이동, 키보드는 1P: WASD / 2P: 방향키
// - 아이템: ❤ 체력 회복, ⚡ 빠른 연사, ✴ 3갈래 총알
(function () {
  var W = 360, H = 640, R = 16, HP = 8, AMMO = 5, cur = null;
  var COL = [['#5BE7FF', '#0A5A73'], ['#FF6BD6', '#6E0F55']];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function show(opts) {
    if (cur) return; opts = opts || {};
    var root = el('div', 'gm-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar');
    var btnX = el('button', 'gm-btn', '✕ 나가기'), btnR = el('button', 'gm-btn', '🔁 다시'), btnS = el('button', 'gm-btn', '🔇 소리 꺼짐');
    [btnR, btnS, btnX].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    root.appendChild(cv); root.appendChild(bar); document.body.appendChild(root);
    var DPR = Math.min(2, window.devicePixelRatio || 1), SW = 0, SH = 0, sound = false, ac = null, raf = 0, last = 0, alive = true;
    var wins = [0, 0], st, stars = [];
    for (var i = 0; i < 70; i++) stars.push([Math.random() * W, Math.random() * H, Math.random() * 1.4 + 0.3]);

    function beep(f, d, v) {
      if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; o.connect(g); g.connect(ac.destination); var t = ac.currentTime; g.gain.setValueAtTime(v || 0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.02); } catch (e) {}
    }
    function newRound() {
      st = { phase: 'ready', t: 3.2, over: 0, winner: -1, time: 0, nextItem: 6,
        ships: [{ x: W / 2, y: H - 80, hp: HP, cd: 0, ammo: AMMO, rt: 0, flash: 0, rapid: 0, triple: 0, vx: 0, vy: 0, empty: 0 }, { x: W / 2, y: 80, hp: HP, cd: 0, ammo: AMMO, rt: 0, flash: 0, rapid: 0, triple: 0, vx: 0, vy: 0, empty: 0 }],
        bullets: [], items: [], parts: [], shake: 0 };
    }
    newRound();

    function fitWorld() {   // 전장 가로폭을 칸 비율에 맞춤(넓은 전자칠판에선 넓게, 세로 폰에선 좁게)
      var asp = (SW / 2 - 14) / Math.max(200, SH - 64); W = Math.round(clamp(H * asp, 300, 700));
      stars = []; for (var i = 0; i < 80; i++) stars.push([Math.random() * W, Math.random() * H, Math.random() * 1.4 + 0.3]);
      if (st) st.ships.forEach(function (sh) { sh.x = clamp(sh.x, R, W - R); });
    }
    function resize() { SW = window.innerWidth; SH = window.innerHeight; fitWorld(); cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR); cv.style.width = SW + 'px'; cv.style.height = SH + 'px'; }
    function pane(p) {   // 칸 위치·배율 (p=0 왼쪽, 1 오른쪽)
      var pw = SW / 2, ph = SH, s = Math.min((pw - 14) / W, (ph - 64) / H), ox = p * pw + (pw - W * s) / 2, oy = (ph - H * s) / 2;
      return { x: p * pw, w: pw, h: ph, s: s, ox: ox, oy: oy };
    }
    function yr(i) { return i === 0 ? [H / 2 + R + 6, H - R] : [R, H / 2 - R - 6]; }   // 각자 자기 진영(가운데 선을 넘을 수 없음)
    function fireBtn(p) { var P = pane(p); return { x: P.x + P.w - 74, y: SH - 92, r: 50 }; }
    function toWorldDelta(p, dx, dy) { var s = pane(p).s; return p === 0 ? [dx / s, dy / s] : [-dx / s, -dy / s]; }

    // ---------- 입력 ----------
    var ptrs = {}, keys = {};
    var fireReq = [false, false];
    function down(e) { var p = e.clientX < SW / 2 ? 0 : 1, fb = fireBtn(p), onBtn = Math.hypot(e.clientX - fb.x, e.clientY - fb.y) < fb.r + 8; ptrs[e.pointerId] = { p: p, x: e.clientX, y: e.clientY, fire: onBtn }; if (onBtn) fireReq[p] = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
    function move(e) {
      var q = ptrs[e.pointerId]; if (!q || q.fire || st.phase === 'over') { if (q) { q.x = e.clientX; q.y = e.clientY; } return; }
      var d = toWorldDelta(q.p, (e.clientX - q.x) * 1.35, (e.clientY - q.y) * 1.35), sh = st.ships[q.p];
      var yb = yr(q.p); sh.x = clamp(sh.x + d[0], R, W - R); sh.y = clamp(sh.y + d[1], yb[0], yb[1]); q.x = e.clientX; q.y = e.clientY;
    }
    function up(e) { delete ptrs[e.pointerId]; }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    function kd(e) { if (e.key === 'Escape') { close(); return; } if (!e.repeat) { if (e.key === 'f' || e.key === 'F') fireReq[0] = true; if (e.key === 'Enter') fireReq[1] = true; } keys[e.key.toLowerCase()] = true; if (e.key.indexOf('Arrow') === 0) e.preventDefault(); }
    function ku(e) { keys[e.key.toLowerCase()] = false; }
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('resize', resize);

    // ---------- 게임 로직 ----------
    function fire(i) {
      var s = st.ships[i], dir = i === 0 ? -1 : 1, sp = 340;
      st.bullets.push({ x: s.x, y: s.y + dir * (R + 2), vx: 0, vy: dir * sp, o: i });
      if (s.triple > 0) { st.bullets.push({ x: s.x - 8, y: s.y + dir * R, vx: -95, vy: dir * sp, o: i }); st.bullets.push({ x: s.x + 8, y: s.y + dir * R, vx: 95, vy: dir * sp, o: i }); }
      beep(i ? 520 : 440, 0.05, 0.015);
    }
    function burst(x, y, c, n, v) { for (var k = 0; k < n; k++) { var a = Math.random() * 6.28, sp = (0.3 + Math.random()) * (v || 160); st.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.35, c: c }); } }
    function update(dt) {
      var i, j, s;
      if (st.phase === 'ready') { st.t -= dt; fireReq[0] = fireReq[1] = false; if (st.t <= 0) st.phase = 'play'; }
      if (st.phase === 'over') { st.over += dt; }
      // 키보드 이동 (1P: WASD, 2P: 방향키) — 각자 화면 기준(2P는 화면이 뒤집혀 있어 부호 반대)
      if (st.phase !== 'over') {
        var m = [[(keys.d ? 1 : 0) - (keys.a ? 1 : 0), (keys.s ? 1 : 0) - (keys.w ? 1 : 0)], [(keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0), (keys.arrowdown ? 1 : 0) - (keys.arrowup ? 1 : 0)]];
        for (i = 0; i < 2; i++) { var sg = i === 0 ? 1 : -1; s = st.ships[i]; var yb2 = yr(i); s.x = clamp(s.x + m[i][0] * sg * 240 * dt, R, W - R); s.y = clamp(s.y + m[i][1] * sg * 240 * dt, yb2[0], yb2[1]); }
      }
      if (st.phase === 'play') {
        st.time += dt;
        for (i = 0; i < 2; i++) {
          s = st.ships[i]; s.cd -= dt; s.empty = Math.max(0, s.empty - dt); if (s.rapid > 0) s.rapid -= dt; if (s.triple > 0) s.triple -= dt;
          if (s.ammo < AMMO) { s.rt -= dt; if (s.rt <= 0) { s.ammo++; s.rt = s.rapid > 0 ? 0.4 : 0.85; } }   // 탄창 재장전
          if (fireReq[i]) { fireReq[i] = false; if (s.ammo > 0 && s.cd <= 0) { fire(i); if (s.ammo === AMMO) s.rt = s.rapid > 0 ? 0.4 : 0.85; s.ammo--; s.cd = 0.14; } else if (s.ammo <= 0) { s.empty = 0.25; beep(150, 0.06, 0.02); } }
        }
        st.nextItem -= dt;
        if (st.nextItem <= 0) { st.nextItem = 7 + Math.random() * 5; st.items.push({ x: 40 + Math.random() * (W - 80), y: Math.random() < 0.5 ? 40 + Math.random() * (H / 2 - 90) : H / 2 + 50 + Math.random() * (H / 2 - 90), k: ['heart', 'rapid', 'triple'][Math.floor(Math.random() * 3)], life: 12 }); }
        for (i = st.bullets.length - 1; i >= 0; i--) {
          var b = st.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y < -20 || b.y > H + 20 || b.x < -20 || b.x > W + 20) { st.bullets.splice(i, 1); continue; }
          var tg = st.ships[1 - b.o], dx = b.x - tg.x, dy = b.y - tg.y;
          if (dx * dx + dy * dy < (R + 5) * (R + 5)) {
            st.bullets.splice(i, 1); tg.hp--; tg.flash = 0.25; st.shake = 0.18; burst(b.x, b.y, COL[1 - b.o][0], 9); beep(120, 0.12, 0.05);
            if (tg.hp <= 0) { st.phase = 'over'; st.winner = b.o; wins[b.o]++; burst(tg.x, tg.y, COL[1 - b.o][0], 50, 300); beep(70, 0.5, 0.07); }
          }
        }
        for (i = st.items.length - 1; i >= 0; i--) {
          var it = st.items[i]; it.life -= dt; if (it.life <= 0) { st.items.splice(i, 1); continue; }
          for (j = 0; j < 2; j++) {
            s = st.ships[j]; var ex = it.x - s.x, ey = it.y - s.y;
            if (ex * ex + ey * ey < 28 * 28) {
              if (it.k === 'heart') s.hp = Math.min(HP, s.hp + 2); else if (it.k === 'rapid') s.rapid = 6; else s.triple = 6;
              burst(it.x, it.y, '#FFE08A', 14, 130); beep(880, 0.12, 0.03); st.items.splice(i, 1); break;
            }
          }
        }
      }
      for (i = 0; i < 2; i++) { st.ships[i].flash = Math.max(0, st.ships[i].flash - dt); }
      for (i = st.parts.length - 1; i >= 0; i--) { var p = st.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) st.parts.splice(i, 1); }
      st.shake = Math.max(0, st.shake - dt);
    }

    // ---------- 그리기 ----------
    function drawShip(i, rot) {
      var s = st.ships[i], c = COL[i], dir = i === 0 ? -1 : 1;
      ctx.save(); ctx.translate(s.x, s.y); if (dir > 0) ctx.rotate(Math.PI);
      if (s.flash > 0 && Math.floor(s.flash * 40) % 2 === 0) ctx.globalAlpha = 0.35;
      ctx.shadowColor = c[0]; ctx.shadowBlur = 16; ctx.fillStyle = c[0];
      ctx.beginPath(); ctx.moveTo(0, -R - 2); ctx.lineTo(R * 0.85, R * 0.9); ctx.lineTo(0, R * 0.45); ctx.lineTo(-R * 0.85, R * 0.9); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(0, 1, 4.5, 0, 6.28); ctx.fill();
      if (s.rapid > 0 || s.triple > 0) { ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R + 6, 0, 6.28); ctx.stroke(); }
      ctx.restore();
    }
    function drawWorld(rot) {
      var i, k;
      ctx.fillStyle = '#0B0F2A'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; stars.forEach(function (t) { var y = (t[1] + st.time * 18 * t[2]) % H; ctx.fillRect(t[0], y, t[2], t[2]); });
      ctx.save(); ctx.shadowColor = '#FFE08A'; ctx.shadowBlur = 14; ctx.strokeStyle = 'rgba(255,224,138,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); ctx.restore();
      st.items.forEach(function (it) {
        var pulse = 1 + Math.sin(st.time * 6) * 0.08; ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(rot); ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(255,224,138,.22)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = '18px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.k === 'heart' ? '❤️' : it.k === 'rapid' ? '⚡' : '✴️', 0, 1); ctx.restore();
      });
      st.bullets.forEach(function (b) { ctx.fillStyle = COL[b.o][0]; ctx.shadowColor = COL[b.o][0]; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, 6.28); ctx.fill(); }); ctx.shadowBlur = 0;
      for (i = 0; i < 2; i++) drawShip(i, rot);
      st.parts.forEach(function (p) { ctx.globalAlpha = clamp(p.life * 2.2, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); }); ctx.globalAlpha = 1;
    }
    function hearts(x, y, hp, c, align) {   // 체력 막대
      var w = 18, gap = 4, total = HP * (w + gap) - gap, x0 = x - total / 2;
      for (var i = 0; i < HP; i++) { ctx.fillStyle = i < hp ? c : 'rgba(255,255,255,.14)'; ctx.fillRect(x0 + i * (w + gap), y, w, 8); }
    }
    function frame(now) {
      raf = 0; if (!alive) return; var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      update(dt); endBox.style.display = st.phase === 'over' && st.over > 1.0 ? '' : 'none';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#05071a'; ctx.fillRect(0, 0, SW, SH);
      for (var p = 0; p < 2; p++) {
        var P = pane(p), me = p, op = 1 - p;
        ctx.save(); ctx.beginPath(); ctx.rect(P.x + 3, 3, P.w - 6, P.h - 6); ctx.clip();
        ctx.save();
        var sx = st.shake > 0 ? (Math.random() - 0.5) * 8 * st.shake * 5 : 0, sy = st.shake > 0 ? (Math.random() - 0.5) * 8 * st.shake * 5 : 0;
        if (p === 0) ctx.translate(P.ox + sx, P.oy + sy); else { ctx.translate(P.ox + W * P.s + sx, P.oy + H * P.s + sy); ctx.rotate(Math.PI); }
        ctx.scale(P.s, P.s);
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); drawWorld(p === 0 ? 0 : Math.PI);
        ctx.restore();
        // 화면 좌표 HUD (항상 정방향)
        ctx.font = '700 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = COL[op][0]; ctx.fillText((op === 0 ? '1P' : '2P') + ' · 적', P.x + P.w / 2, 22); hearts(P.x + P.w / 2, 28, st.ships[op].hp, COL[op][0]);
        ctx.fillStyle = COL[me][0]; ctx.fillText((me === 0 ? '1P' : '2P') + ' · 나  (' + wins[me] + '승)', P.x + P.w / 2, SH - 30); hearts(P.x + P.w / 2, SH - 24, st.ships[me].hp, COL[me][0]);
        // 발사 버튼 (탄창 5발, 비면 재장전 링)
        var fb = fireBtn(me), sh2 = st.ships[me], rdy = sh2.ammo > 0;
        ctx.save(); ctx.beginPath(); ctx.arc(fb.x, fb.y, fb.r, 0, 6.28); ctx.fillStyle = sh2.empty > 0 ? 'rgba(255,90,90,.55)' : rdy ? COL[me][0] + 'cc' : 'rgba(255,255,255,.12)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
        if (sh2.ammo < AMMO) { ctx.beginPath(); ctx.arc(fb.x, fb.y, fb.r + 7, -Math.PI / 2, -Math.PI / 2 + 6.28 * (1 - Math.max(0, sh2.rt) / (sh2.rapid > 0 ? 0.4 : 0.85)), false); ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 4; ctx.stroke(); }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#06303d'; ctx.font = '900 ' + Math.round(fb.r * 0.62) + 'px system-ui,sans-serif'; ctx.fillText('🔥', fb.x, fb.y - 6);
        for (var ai = 0; ai < AMMO; ai++) { ctx.beginPath(); ctx.arc(fb.x - (AMMO - 1) * 5.5 + ai * 11, fb.y + fb.r * 0.62, 3.6, 0, 6.28); ctx.fillStyle = ai < sh2.ammo ? '#fff' : 'rgba(0,0,0,.3)'; ctx.fill(); }
        ctx.restore();
        // 상태 안내
        ctx.textBaseline = 'middle';
        if (st.phase === 'ready') { var n = Math.ceil(st.t - 0.2); ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(P.s * 120) + 'px system-ui,sans-serif'; ctx.fillText(n > 0 ? String(n) : 'GO!', P.x + P.w / 2, SH / 2); ctx.font = '700 ' + Math.round(P.s * 22) + 'px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('끌어서 이동 · 🔥 버튼을 눌러 발사! (가운데 선은 못 넘어요)', P.x + P.w / 2, SH / 2 + P.s * 100); }
        if (st.phase === 'over') { var win = st.winner === me; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(P.x + 3, 3, P.w - 6, SH - 6); ctx.fillStyle = win ? '#FFE08A' : '#fff'; ctx.font = '900 ' + Math.round(P.s * 70) + 'px system-ui,sans-serif'; ctx.fillText(win ? '🏆 승리!' : '💥 패배', P.x + P.w / 2, SH / 2 - 10); if (st.over > 1.2) { ctx.font = '700 ' + Math.round(P.s * 24) + 'px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('화면을 눌러 다시 하기', P.x + P.w / 2, SH / 2 + P.s * 70); } }
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(SW / 2 - 1, 0, 2, SH);
      raf = requestAnimationFrame(frame);
    }

    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); root.remove(); cur = null; if (opts.onExit) opts.onExit(); }
    var armed = 0;   // 게임 중 실수로 나가지 않게: 처음 누르면 확인 문구, 3초 안에 한 번 더 누르면 나감 (끝난 뒤엔 바로)
    btnX.addEventListener('click', function () {
      if (st.phase === 'over' || st.phase === 'ready' && st.t > 2.5) { close(); return; }
      if (armed) { close(); return; } armed = setTimeout(function () { armed = 0; btnX.textContent = '✕ 나가기'; btnX.classList.remove('warn'); }, 3000); btnX.textContent = '정말 나갈까요? 한 번 더'; btnX.classList.add('warn');
    });
    btnR.addEventListener('click', newRound);
    var endBox = el('div', 'gm-end'), eAgain = el('button', 'gm-big', '🔁 다시 하기'), eExit = el('button', 'gm-big out', '🚪 게임 나가기'); eAgain.type = eExit.type = 'button';
    eAgain.addEventListener('click', function (e) { e.stopPropagation(); newRound(); }); eExit.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    ['pointerdown', 'pointerup'].forEach(function (t) { endBox.addEventListener(t, function (e) { e.stopPropagation(); }); });
    endBox.appendChild(eAgain); endBox.appendChild(eExit); root.appendChild(endBox); endBox.style.display = 'none';
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; if (sound) beep(660, 0.08, 0.03); });
    cv.addEventListener('dblclick', function () { if (st.phase === 'over') newRound(); });
    cv.addEventListener('pointerdown', function () { if (st.phase === 'over' && st.over > 1.2) newRound(); });   // 끝난 뒤 화면을 한 번 누르면 다시 시작
    resize(); newRound(); cur = { close: close }; raf = requestAnimationFrame(frame);
    window.Game26._debug = { state: function () { return st; }, wins: wins };
  }

  // ================= 원 그리기 (정확도 채점) =================
  // 손가락/마우스로 한 번에 원을 그리면 최소제곱으로 맞춘 '가장 가까운 원'과 비교해 정확도(%)를 계산: 반지름 흔들림 + 시작·끝 이어짐 + 끝까지 한 바퀴 그렸는지
  var curC = null;
  function scoreCircle(pts, cx, cy) {   // 중심은 화면 가운데 점으로 고정 (cx, cy)
    var n = pts.length; if (n < 12) return { err: '조금 더 길게 그려 주세요' };
    var rs = [], rm = 0, i; for (i = 0; i < n; i++) { var r = Math.hypot(pts[i][0] - cx, pts[i][1] - cy); rs.push(r); rm += r; } rm /= n;
    if (rm < 40) return { err: '조금 더 크게 그려 주세요' };
    // 한 바퀴를 얼마나 돌았는지(누적 각도)
    var tot = 0, prev = Math.atan2(pts[0][1] - cy, pts[0][0] - cx); for (i = 1; i < n; i++) { var a = Math.atan2(pts[i][1] - cy, pts[i][0] - cx), d = a - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; tot += d; prev = a; }
    var turns = Math.abs(tot) / (2 * Math.PI); if (turns < 0.85) return { err: '원을 한 바퀴 이상 그려 주세요' };
    var dev = 0; for (i = 0; i < n; i++) dev += Math.abs(rs[i] - rm) / rm; dev /= n;
    var gap = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) / (2 * Math.PI * rm);   // 시작-끝 간격(둘레 대비)
    var over = Math.max(0, turns - 1.25) * 12;   // 너무 여러 번 덧그리면 감점
    var acc = 100 - dev * 330 - gap * 50 - over; acc = Math.max(0, Math.min(100, acc));
    return { acc: acc, cx: cx, cy: cy, r: rm, rs: rs, dev: dev, gap: gap };
  }
  function circle(opts) {
    if (curC) return; opts = opts || {};
    var root = el('div', 'gm-root cg-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar'), msgEl = el('div', 'cg-msg'), bestEl = el('div', 'cg-best');
    var btnX = el('button', 'gm-btn', '✕ 나가기'); btnX.type = 'button'; bar.appendChild(btnX);
    var dotEl = el('div', 'cg-dot'), pctEl = el('div', 'cg-pct');   // 가운데 점·정확도 숫자는 캔버스가 아니라 화면 요소로 (매 프레임 다시 그리지 않음)
    root.appendChild(cv); root.appendChild(dotEl); root.appendChild(pctEl); root.appendChild(bar); root.appendChild(bestEl); root.appendChild(msgEl); document.body.appendChild(root);
    var DPR = window.KS_LITE ? 1 : Math.min(2, window.devicePixelRatio || 1), SW = 0, SH = 0, pts = [], drawing = false, res = null, shown = 0, raf = 0, alive = true, tries = 0;
    var rank = [], best = 0, rankEl = el('div', 'cg-rank'); root.appendChild(rankEl); try { localStorage.removeItem('circle_best'); } catch (e) {}   // 예전 기기별 최고 기록은 더 이상 쓰지 않음
    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function rapi(body) { return fetch('/api/rank/circle', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    function paintBest() {
      best = rank.length ? rank[0].acc : 0; bestEl.textContent = '도전 ' + tries + '회';
      clear2(rankEl);
      if (!rank.length) { rankEl.appendChild(el('div', 'cg-rt', '🏆 랭킹')); rankEl.appendChild(el('div', 'cg-rn', '첫 기록의 주인공이 되어 보세요!')); return; }
      var top1 = el('div', 'cg-top1'); top1.appendChild(el('div', 'cg-t1l', '👑 1등')); top1.appendChild(el('b', 'cg-t1n', rank[0].name)); top1.appendChild(el('div', 'cg-t1a', rank[0].acc.toFixed(1) + '%')); rankEl.appendChild(top1);   // 1등은 오른쪽 위에 크게
      rank.slice(1, 10).forEach(function (r, i) { var row = el('div', 'cg-rr'); row.appendChild(el('span', 'cg-rk', String(i + 2))); row.appendChild(el('b', null, r.name)); row.appendChild(el('span', 'cg-ra', r.acc.toFixed(1) + '%')); rankEl.appendChild(row); });
    }
    function clear2(e) { while (e.firstChild) e.removeChild(e.firstChild); }
    function loadRank() { rapi().then(function (j) { if (j && j.list) { rank = j.list; paintBest(); } }).catch(function () {}); }
    paintBest(); loadRank();
    function qualifies(acc) { return rank.length < 20 || acc > rank[19].acc; }   // 5등 안에 들면 이름을 써서 기록
    function placeOf(acc) { var n = 1; rank.forEach(function (r) { if (r.acc >= acc) n++; }); return n; }
    function askName(acc) {
      var pl = placeOf(acc), ov = el('div', 'cg-ask'), card = el('div', 'cg-askc'); card.appendChild(el('h2', null, pl === 1 ? '🏆 새 최고 기록 ' + acc.toFixed(1) + '%!' : '🏅 ' + pl + '등 기록 ' + acc.toFixed(1) + '%!')); card.appendChild(el('div', 'cg-asks', '이름을 써서 랭킹에 남겨요'));
      var inp = el('input', 'cg-in'); inp.type = 'text'; inp.maxLength = 10; inp.placeholder = '이름 (10자까지)'; try { inp.value = localStorage.getItem('circle_name') || ''; } catch (e) {} card.appendChild(inp);
      var chips = el('div', 'cg-chips'); card.appendChild(chips);
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (st) { var b = el('button', 'cg-chip', st.name); b.type = 'button'; b.addEventListener('click', function () { inp.value = st.name; }); chips.appendChild(b); }); }).catch(function () {});
      var msg = el('div', 'cg-askm'), row = el('div', 'cg-askr'), ok = el('button', 'gm-big', '기록하기'), skip = el('button', 'gm-big out', '건너뛰기'); ok.type = skip.type = 'button';
      skip.addEventListener('click', function () { ov.remove(); });
      ok.addEventListener('click', function () {
        var nm = inp.value.trim(); if (!nm) { msg.textContent = '이름을 써 주세요'; return; } ok.disabled = true;
        rapi({ name: nm, acc: acc }).then(function (j) { if (j && j.list) { rank = j.list; try { localStorage.setItem('circle_name', nm); } catch (e) {} paintBest(); ov.remove(); say((pl === 1 ? '👑 ' : '🏅 ') + nm + ' 님이 랭킹 ' + pl + '위!', 'best'); } else { ok.disabled = false; if (j && j.list === undefined && j._st === 409) { msg.textContent = '그 사이에 순위 밖으로 밀려났어요'; loadRank(); } else msg.textContent = '기록하지 못했어요 (로그인이 필요해요)'; } }).catch(function () { ok.disabled = false; msg.textContent = '연결이 불안정해요'; });
      });
      row.appendChild(ok); row.appendChild(skip); card.appendChild(msg); card.appendChild(row); ov.appendChild(card); ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); root.appendChild(ov); setTimeout(function () { try { inp.focus(); } catch (e) {} }, 100);
    }
    function resize() { SW = window.innerWidth; SH = window.innerHeight; cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR); cv.style.width = SW + 'px'; cv.style.height = SH + 'px'; pctEl.style.fontSize = Math.round(Math.min(SW, SH) * 0.2) + 'px'; paintStatic(); }
    function clearCv() { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, SW, SH); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; }
    // 결과/현재 선을 한 번에 그림 (색 구간별로 묶어서 선 수십 개가 아니라 몇 번의 stroke로)
    function paintStatic() {
      clearCv(); if (!SW) return;
      if (res) {
        ctx.strokeStyle = 'rgba(120,255,170,.7)'; ctx.lineWidth = 3; ctx.setLineDash([10, 9]); ctx.beginPath(); ctx.arc(res.cx, res.cy, res.r, 0, 6.28); ctx.stroke(); ctx.setLineDash([]);
        var buckets = []; for (var i = 1; i < pts.length; i++) { var q = Math.min(11, Math.floor(Math.min(1, Math.abs(res.rs[i] - res.r) / res.r / 0.12) * 11.99)); (buckets[q] = buckets[q] || []).push(i); }
        ctx.lineWidth = 7; buckets.forEach(function (list, q) { if (!list) return; ctx.strokeStyle = dcol(q / 11 * 0.12); ctx.beginPath(); list.forEach(function (i) { ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); }); ctx.stroke(); });
      } else if (pts.length > 1) { ctx.strokeStyle = '#7FE0FF'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke(); }
    }
    function animate() {   // 정확도 숫자가 올라가는 동안만 갱신하고 끝나면 멈춤
      if (raf || !res) return;
      (function step() { raf = 0; if (!alive || !res) return; shown += (res.acc - shown) * 0.14 + 0.05; if (shown >= res.acc) shown = res.acc; pctEl.textContent = shown.toFixed(1) + '%'; if (shown < res.acc) raf = requestAnimationFrame(step); })();
    }
    function say(t, cls) { msgEl.textContent = t; msgEl.className = 'cg-msg' + (cls ? ' ' + cls : ''); }
    function start() { pts = []; res = null; shown = 0; pctEl.textContent = ''; clearCv(); say('가운데 점을 중심으로 원을 한 번에 그려 보세요 ✏️', 'hint'); }
    function dcol(d) { var t = Math.max(0, Math.min(1, d / 0.12)); return 'hsl(' + Math.round(130 - 130 * t) + ',90%,60%)'; }   // 잘 그린 곳 초록 → 벗어난 곳 빨강
    function down(e) { if (res && shown < 0.98 * res.acc) return; start(); drawing = true; pts.push([e.clientX, e.clientY]); ctx.strokeStyle = '#7FE0FF'; ctx.lineWidth = 7; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
    function move(e) {   // 새로 지나간 구간만 바로 이어 그림 (처음부터 다시 그리지 않음)
      if (!drawing) return; var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (!evs || !evs.length) evs = [e];
      for (var k = 0; k < evs.length; k++) { var ev = evs[k], l = pts[pts.length - 1]; if (Math.hypot(ev.clientX - l[0], ev.clientY - l[1]) > 1.5) { pts.push([ev.clientX, ev.clientY]); ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(ev.clientX, ev.clientY); ctx.stroke(); } }
    }
    function up() {
      if (!drawing) return; drawing = false; tries++;
      var r = scoreCircle(pts, SW / 2, SH / 2); if (r.err) { res = null; say(r.err + ' 🙂', 'err'); paintBest(); return; }
      res = r; shown = 0; var newBest = qualifies(r.acc); paintBest(); paintStatic(); animate();
      var a = r.acc; say(a >= 99 ? '🤯 소름… 거의 완벽한 원!' : a >= 95 ? '😲 엄청나요! 컴퍼스급' : a >= 90 ? '😎 아주 잘 그렸어요' : a >= 80 ? '👍 꽤 둥글어요' : a >= 60 ? '🙂 조금만 더!' : a >= 35 ? '🥔 감자 모양… 다시 도전' : '🎯 가운데 점이 원의 중심이에요! 점을 감싸며 그려 보세요', (newBest ? 'best' : '') + ' res');
      if (newBest) { msgEl.textContent += placeOf(r.acc) === 1 ? '  ⭐ 최고 기록!' : '  🏅 ' + placeOf(r.acc) + '등!'; setTimeout(function () { if (alive && res && res === r) askName(r.acc); }, 1400); }
    }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    function kd(e) { if (e.key === 'Escape') close(); } document.addEventListener('keydown', kd); window.addEventListener('resize', resize);
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); window.removeEventListener('resize', resize); root.remove(); curC = null; if (opts.onExit) opts.onExit(); }
    btnX.addEventListener('click', close);
    resize(); start(); curC = { close: close };
    window.Game26._debugC = { score: scoreCircle, state: function () { return { res: res, best: best, tries: tries }; } };
  }

  // ================= 포트리스 (턴제 대포 게임) =================
  // 랜덤 맵 + 전장 컷신 + 확대/추적 카메라 + 실시간 미니맵 + 무한 청크 2D 파괴 지형
  var curF = null;
  function fortress(opts) {
    if (curF) return; opts = opts || {};
    var root = el('div', 'gm-root fg-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar');
    var btnM = el('button', 'gm-btn', '🎮 모드'), btnZ = el('button', 'gm-btn', '🔍 줌: ' + 'x'), btnG = el('button', 'gm-btn', '🎯 조준선'), btnP = el('button', 'gm-btn', '🎬 다시보기'), btnR = el('button', 'gm-btn', '🔁 다시'), btnS = el('button', 'gm-btn', '🔇 소리 꺼짐'), btnX = el('button', 'gm-btn', '✕ 나가기'), wbar = el('div', 'fg-wbar');
    [btnM, btnZ, btnG, btnP, btnR, btnS, btnX].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    root.appendChild(cv); root.appendChild(bar); root.appendChild(wbar); document.body.appendChild(root);

    var LITE = window.KS_LITE !== false, DPR = LITE ? (window.KS_LITE ? 0.75 : Math.min(1.25, window.devicePixelRatio || 1)) : Math.min(2, window.devicePixelRatio || 1), SW = 0, SH = 0, FW = 1600, FH = 800, alive = true, raf = 0, last = 0, sound = false, ac = null, wins = [0, 0], g;
    var CR = 46, GRAV = 620, MAXV = 1120, MOVE = 170, BEDROCK = 24, MS = 2;
    var CW = 512, PAD = 2, CWP = CW + PAD * 2, CMW = CW / MS, CMH = FH / MS;
    // 줌 프리셋: 아이들이 어려워해서 기본을 '넓게'(전장이 한눈에)로. 🔍 버튼으로 바꿈
    var ZP = [{ n: '넓게', aim: 0.98, fly: 0.86, settle: 1.0 }, { n: '보통', aim: 1.22, fly: 1.0, settle: 1.1 }, { n: '가깝게', aim: 1.5, fly: 1.08, settle: 1.24 }], zi = 0; try { zi = Math.max(0, Math.min(2, parseInt(localStorage.getItem('fg_zoom') || '0', 10) || 0)); } catch (e) {}
    var ZOOM_INTRO = 0.88, ZOOM_AIM = ZP[zi].aim, ZOOM_FLY = ZP[zi].fly, ZOOM_SETTLE = ZP[zi].settle, INTRO_DUR = 3.1;
    var AIM_RING_R = 64, AIM_RING_HIT = 92;
    // 무기: 기본탄(무제한) + 상자·시작 때 받는 특수탄. burst=연발 수, cr=폭발 크기 배율, dmg=피해 배율, heal=회복량
    var WP = [{ id: 'n', n: '기본탄', e: '●', start: 99 }, { id: 'tri', n: '3연발', e: '⁝', start: 2, burst: 3 }, { id: 'big', n: '큰 폭발', e: '💥', start: 2, cr: 1.55, dmg: 1.5 }, { id: 'dig', n: '땅파기', e: '⛏', start: 2, cr: 1.75, dmg: 0.25 }, { id: 'heal', n: '회복탄', e: '💚', start: 1, cr: 0.55, dmg: 0, heal: 30 }], WPBY = {};
    WP.forEach(function (w) { WPBY[w.id] = w; });
    // 게임 모드: 2인 대전 / 컴퓨터(쉬움·보통·어려움) / 2:2 팀전 / 2:2 vs 컴퓨터 팀. 탱크 번호 0,1,2,3 → 팀은 번호 % 2 (0·2 = 왼쪽 A팀, 1·3 = 오른쪽 B팀)
    var MODES = [{ id: 'pvp', n: '👥 2인 대전', d: '친구와 번갈아' }, { id: 'ai1', n: '🤖 컴퓨터 · 쉬움', d: '실수가 많아요' }, { id: 'ai2', n: '🤖 컴퓨터 · 보통', d: '꽤 잘 맞혀요' }, { id: 'ai3', n: '🤖 컴퓨터 · 어려움', d: '바람까지 계산해요' }, { id: 'team', n: '👥👥 2:2 팀전', d: '4명이 함께' }, { id: 'teamai', n: '🤖 2:2 vs 컴퓨터 팀', d: '둘이 힘을 합쳐요' }], modeId = 'pvp';
    try { var sm0 = localStorage.getItem('fg_mode'); if (sm0 && MODES.some(function (m) { return m.id === sm0; })) modeId = sm0; } catch (e) {}
    function teamOf(i) { return i % 2; }
    function lbl(i) { return g && g.tanks.length > 2 ? ['A1', 'B1', 'A2', 'B2'][i] : (i + 1) + 'P'; }
    function aiOf(i) { return !!(g && g.tanks[i] && g.tanks[i].ai); }
    function teamLbl(tm) { return g && g.tanks.length > 2 ? (tm ? 'B팀' : 'A팀') : (tm + 1) + 'P'; }
    function nearestFoe(i) { var me = g.tanks[i], best = null, bd = 1e9; g.tanks.forEach(function (t, k) { if (k % 2 !== i % 2 && t.hp > 0) { var d = Math.abs(t.x - me.x); if (d < bd) { bd = d; best = t; } } }); return best || g.tanks[1 - i % 2]; }
    var GUIDES = ['짧게', '길게', '끔'], gi = 0; try { gi = Math.max(0, Math.min(2, parseInt(localStorage.getItem('fg_guide') || '0', 10) || 0)); } catch (e) {}
    var TCOL = [['#38BDF8', '#0284C7', '#BAE6FD'], ['#FB7185', '#E11D48', '#FECDD3']];
    var chunks = Object.create(null), mapIdx = -1;
    var baseSc = 1, cam = { x: 800, y: 415, z: ZOOM_INTRO, tx: 800, ty: 415, tz: ZOOM_INTRO, manual: false };

    function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function bump(x, cx, w, h) { var d = (x - cx) / w; return h * Math.exp(-d * d); }
    function easeInOutCubic(u) { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function makeRng(seed) {
      var s = seed >>> 0;
      return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    function roundRect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function dispAng(a) { return Math.round(a > 90 ? 180 - a : a); }
    function windMeta(w) {
      var a = Math.abs(w), dir = w === 0 ? 0 : (w > 0 ? 1 : -1);
      if (a === 0) return { abs: 0, dir: 0, tier: '무풍', col: '#94A3B8', bg: 'rgba(148,163,184,.18)', chev: 0 };
      if (a <= 2) return { abs: a, dir: dir, tier: '약풍', col: '#7FE0FF', bg: 'rgba(127,224,255,.18)', chev: 1 };
      if (a <= 5) return { abs: a, dir: dir, tier: '중풍', col: '#FBBF24', bg: 'rgba(251,191,36,.20)', chev: 2 };
      return { abs: a, dir: dir, tier: '강풍', col: '#FB7185', bg: 'rgba(251,113,133,.24)', chev: 3 };
    }
    function drawWindsock(c, x, y, poleH, scale, w, t, wm) {
      c.save();
      c.strokeStyle = '#E2E8F0'; c.lineWidth = Math.max(1.3, 1.9 * scale); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - poleH); c.stroke();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y - poleH, 1.8 * scale, 0, Math.PI * 2); c.fill();
      var tx = x, ty = y - poleH + 1 * scale;
      if (wm.abs === 0) {
        var sw0 = Math.sin(t * 2.2) * 1.4 * scale;
        c.fillStyle = wm.col;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + 4.5 * scale + sw0, ty + 7.5 * scale); c.lineTo(tx - 1 * scale + sw0, ty + 10 * scale); c.closePath(); c.fill();
      } else {
        var d = wm.dir, len = (10 + wm.abs * 1.75) * scale, droop = Math.max(1.2, (9 - wm.abs) * 1.1) * scale;
        var phase = t * (5 + wm.abs * 2.1), segs = 4;
        for (var i = 0; i < segs; i++) {
          var u0 = i / segs, u1 = (i + 1) / segs;
          var f0 = Math.sin(phase - u0 * 1.8) * (0.6 + wm.abs * 0.25) * u0 * scale;
          var f1 = Math.sin(phase - u1 * 1.8) * (0.6 + wm.abs * 0.25) * u1 * scale;
          var x0 = tx + d * len * u0, x1 = tx + d * len * u1;
          var y0 = ty + droop * u0 * u0 + f0, y1 = ty + droop * u1 * u1 + f1;
          var h0 = (5.4 - u0 * 2.8) * scale, h1 = (5.4 - u1 * 2.8) * scale;
          c.fillStyle = i % 2 === 0 ? wm.col : '#F8FAFC';
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + h1); c.lineTo(x0, y0 + h0); c.closePath(); c.fill();
        }
      }
      c.restore();
    }
    function drawWindWaveIcon(c, x, y, w, t, wm) {
      c.save(); c.lineCap = 'round';
      var d = wm.abs === 0 ? 1 : wm.dir;
      var sh = wm.abs === 0 ? 0 : Math.sin(t * (3.5 + wm.abs * 1.1)) * 1.8 * d;
      [[-4.5, 11, 0], [0, 14, 1], [4.5, 10, 2]].forEach(function (ln, idx) {
        var ly = y + ln[0], xTail = x - d * (ln[1] * 0.52) + sh, xHead = x + d * (ln[1] * 0.48) + sh;
        c.strokeStyle = wm.abs === 0 ? 'rgba(203,213,225,.55)' : (idx === 1 ? '#FFFFFF' : wm.col);
        c.lineWidth = wm.abs === 0 ? 1.4 : (idx === 1 ? 2.1 : 1.7);
        c.beginPath(); c.moveTo(xTail, ly);
        c.quadraticCurveTo((xTail + xHead) / 2, ly + (idx === 1 ? -1.8 : 1.5), xHead, ly);
        c.stroke();
        if (wm.abs > 0) {
          var cyC = idx === 2 ? ly + 2.4 : ly - 2.4;
          c.beginPath();
          if (idx === 2) c.arc(xHead, cyC, 2.4, -Math.PI / 2, d > 0 ? Math.PI * 0.65 : -Math.PI * 1.65, d < 0);
          else c.arc(xHead, cyC, 2.4, Math.PI / 2, d > 0 ? -Math.PI * 0.65 : Math.PI * 1.65, d > 0);
          c.stroke();
        }
      });
      c.restore();
    }

    function effSc(z) { return baseSc * (typeof z === 'number' ? z : cam.z); }
    function w2sX(wx) { return (wx - cam.x) * effSc() + SW / 2; }
    function w2sY(wy) { return (wy - cam.y) * effSc() + SH * 0.54; }
    function s2wX(sx) { return (sx - SW / 2) / effSc() + cam.x; }
    function s2wY(sy) { return (sy - SH * 0.54) / effSc() + cam.y; }
    function clampCamY(y, z, minY) {
      var lo = typeof minY === 'number' ? minY : -640;
      var hi = FH + 24 - (SH * 0.46) / Math.max(0.15, baseSc * (z || cam.z));
      if (hi < lo) return hi;
      return clamp(y, lo, hi);
    }
    function clampPanX(x) {
      var txs2 = g.tanks.map(function (t) { return t.x; }), minTx = Math.min.apply(null, txs2), maxTx = Math.max.apply(null, txs2);
      return clamp(x, minTx - 2600, maxTx + 2600);
    }

    var MAPS = [
      {
        name: '⛰️ 황혼의 거대 산맥',
        sub: '중앙 거대 능선 너머로 고각 포격을 겨뤄요',
        sky: ['#16183E', '#4B285A', '#AD4C5A', '#F29D63'],
        stars: 0.3,
        celestial: { x: 1180, y: 200, r: 60, c: '#FFE49E', glow: 'rgba(255,190,110,.38)' },
        farCol: '#2B1F48', midCol: '#3F274B',
        crust: '#63C448', crustHi: '#9EE870',
        earth: ['#9B5B38', '#6D3A24', '#391E16'],
        dirt: ['#FFB347', '#9B5B38', '#63C448', '#FFE08A'],
        gen: function (ph, sp1, sp2) {
          return {
            heightAt: function (x) {
              var w1 = Math.sin(x * 0.0075 + ph[0]) * 18 + Math.sin(x * 0.0175 + ph[1]) * 7;
              var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
              var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
              var wild = Math.sin(x * 0.0023 + ph[0]) * 95 + Math.sin(x * 0.0059 + ph[1]) * 48 + Math.sin(x * 0.014 + ph[2]) * 18;
              var y = 545 + w1 * (1 - clamp(pad, 0, 1) * 0.85) + wild * outer - bump(x, 800, 175, 330) - bump(x, 635, 85, 115) - bump(x, 965, 85, 115);
              return clamp(y, 165, FH - BEDROCK - 32);
            }
          };
        }
      },
      {
        name: '🏰 성벽 요새',
        sub: '높은 중앙 성벽을 넘기거나 벽돌을 부숴 돌파해요',
        sky: ['#090E24', '#16244C', '#2E457B', '#5E75AA'],
        stars: 0.85,
        celestial: { x: 270, y: 145, r: 42, c: '#FFF5CC', glow: 'rgba(210,230,255,.28)', crescent: true },
        farCol: '#131C3E', midCol: '#1E2C56',
        crust: '#599C6B', crustHi: '#8CD19B',
        earth: ['#697387', '#495264', '#292F3B'],
        dirt: ['#9AA5BA', '#697387', '#599C6B', '#CBD5E1'],
        castle: true,
        gen: function (ph, sp1, sp2) {
          return {
            heightAt: function (x) {
              var w1 = Math.sin(x * 0.0063 + ph[0]) * 12 + Math.sin(x * 0.015 + ph[1]) * 5;
              var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
              var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
              var wild = Math.sin(x * 0.0021 + ph[0]) * 78 + Math.sin(x * 0.0052 + ph[1]) * 38 + Math.sin(x * 0.013 + ph[2]) * 14;
              var moat = bump(x, 515, 120, 75) + bump(x, 1085, 120, 75);
              var y = 520 + w1 * (1 - clamp(pad, 0, 1) * 0.85) + wild * outer + moat - bump(x, 800, 145, 55);
              return clamp(y, 165, FH - BEDROCK - 30);
            },
            wall: { x1: 718, x2: 882, top: 222 }
          };
        }
      },
      {
        name: '🌉 하늘 다리 협곡',
        sub: '떠 있는 바위 다리 위아래를 노리는 전장',
        sky: ['#123A70', '#296CB0', '#6EB0E6', '#D9ECFF'],
        stars: 0,
        celestial: { x: 800, y: 145, r: 50, c: '#FFF8DC', glow: 'rgba(255,245,205,.45)' },
        farCol: '#376BA4', midCol: '#29578B',
        crust: '#59BF6E', crustHi: '#96EB9E',
        earth: ['#8C6D4F', '#5E4632', '#35251A'],
        dirt: ['#B48E68', '#8C6D4F', '#59BF6E', '#E2C9A8'],
        gen: function (ph, sp1, sp2) {
          return {
            heightAt: function (x) {
              var w1 = Math.sin(x * 0.0069 + ph[0]) * 16 + Math.sin(x * 0.0156 + ph[1]) * 6;
              var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
              var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
              var wild = Math.sin(x * 0.0024 + ph[0]) * 82 + Math.sin(x * 0.0061 + ph[1]) * 42 + Math.sin(x * 0.014 + ph[2]) * 16;
              var y = 550 + w1 * (1 - clamp(pad, 0, 1) * 0.85) + wild * outer + bump(x, 470, 110, 48) + bump(x, 1130, 110, 48) - bump(x, 800, 130, 40);
              return clamp(y, 165, FH - BEDROCK - 32);
            },
            island: { x1: 540, x2: 1060, yTop: 245, yBot: 390 }
          };
        }
      },
      {
        name: '🌋 쌍둥이 첨탑',
        sub: '가파른 화산 첨탑 사이로 정교한 곡사를 쏴요',
        sky: ['#160818', '#41112B', '#8C2338', '#DE5D3D'],
        stars: 0.4,
        celestial: { x: 800, y: 470, r: 84, c: '#FFB046', glow: 'rgba(255,95,45,.38)' },
        farCol: '#341023', midCol: '#4B162B',
        crust: '#D96636', crustHi: '#FF9D5C',
        earth: ['#5A383A', '#3B2226', '#211216'],
        dirt: ['#FF8A47', '#5A383A', '#D96636', '#FFD080'],
        volcano: true,
        gen: function (ph, sp1, sp2) {
          return {
            heightAt: function (x) {
              var w1 = Math.sin(x * 0.0081 + ph[0]) * 14 + Math.sin(x * 0.0181 + ph[1]) * 6;
              var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
              var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
              var wild = Math.sin(x * 0.0026 + ph[0]) * 105 + Math.sin(x * 0.0067 + ph[1]) * 52 + Math.sin(x * 0.017 + ph[2]) * 20;
              var spires = bump(x, 570, 74, 328) + bump(x, 1030, 74, 328);
              var y = 562 + w1 * (1 - clamp(pad, 0, 1) * 0.85) + wild * outer + bump(x, 800, 105, 88) - spires;
              return clamp(y, 165, FH - BEDROCK - 32);
            }
          };
        }
      },
      {
        name: '🌙 달 표면', sub: '중력이 약해 포탄이 아주 멀리 날아가요 (바람은 거의 없어요)', grav: 0.45, windK: 0.15,
        sky: ['#05060F', '#0B1030', '#17204A', '#2A3568'], stars: 1,
        celestial: { x: 1180, y: 210, r: 70, c: '#E6EDFF', glow: 'rgba(180,200,255,.32)' },
        farCol: '#14182E', midCol: '#1E2442', crust: '#B9BDC9', crustHi: '#E4E7F0',
        earth: ['#6C707F', '#4A4D5A', '#2A2C36'], dirt: ['#E4E7F0', '#8F93A3', '#B9BDC9', '#FFFFFF'],
        gen: function (ph, sp1, sp2) {
          return { heightAt: function (x) {
            var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
            var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
            var y = 560 + Math.sin(x * 0.006 + ph[0]) * 26 * (1 - clamp(pad, 0, 1) * 0.85) + Math.sin(x * 0.0021 + ph[1]) * 70 * outer + bump(x, 520, 64, 46) + bump(x, 1090, 72, 50) + bump(x, 800, 120, -90);
            return clamp(y, 165, FH - BEDROCK - 32);
          } };
        }
      },
      {
        name: '🏜️ 사막 폭풍', sub: '바람이 아주 강해요! 바람을 잘 읽어야 맞혀요', windK: 1.7,
        sky: ['#3B2A55', '#B5564A', '#E89B5B', '#F7D58A'], stars: 0.1,
        celestial: { x: 700, y: 230, r: 66, c: '#FFF1B8', glow: 'rgba(255,220,130,.4)' },
        farCol: '#8B4B45', midCol: '#A8594A', crust: '#E3B466', crustHi: '#F6D48B',
        earth: ['#B7793F', '#8C5530', '#5C3820'], dirt: ['#F6D48B', '#B7793F', '#E3B466', '#FFF1B8'],
        gen: function (ph, sp1, sp2) {
          return { heightAt: function (x) {
            var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
            var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
            var y = 560 + Math.sin(x * 0.011 + ph[0]) * 34 * (1 - clamp(pad, 0, 1) * 0.85) + Math.sin(x * 0.0043 + ph[1]) * 38 + Math.sin(x * 0.0021 + ph[2]) * 60 * outer - bump(x, 800, 140, 80);
            return clamp(y, 165, FH - BEDROCK - 32);
          } };
        }
      },
      {
        name: '❄️ 설원 고원', sub: '눈 덮인 능선 위에서 겨뤄요 (중력이 조금 약해요)', grav: 0.9,
        sky: ['#1B2A4A', '#4A6A93', '#9CC3E0', '#E6F2FA'], stars: 0.2,
        celestial: { x: 300, y: 210, r: 50, c: '#F4FAFF', glow: 'rgba(200,230,255,.38)' },
        farCol: '#3A5578', midCol: '#4E6D91', crust: '#F2F8FF', crustHi: '#FFFFFF',
        earth: ['#7E93A8', '#566B80', '#33414F'], dirt: ['#FFFFFF', '#BFD3E6', '#7E93A8', '#E6F2FA'],
        gen: function (ph, sp1, sp2) {
          return { heightAt: function (x) {
            var pad = Math.exp(-Math.pow((x - sp1) / 88, 2)) + Math.exp(-Math.pow((x - sp2) / 88, 2));
            var outer = (1 - smoothstep(-260, 80, x)) + smoothstep(1520, 1860, x);
            var y = 540 + Math.sin(x * 0.0085 + ph[0]) * 22 * (1 - clamp(pad, 0, 1) * 0.85) + Math.sin(x * 0.0026 + ph[1]) * 55 * outer - bump(x, 800, 150, 210) - bump(x, 560, 70, 70);
            return clamp(y, 165, FH - BEDROCK - 32);
          } };
        }
      }
    ];

    function beep(f, d, v) { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), gn = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(gn); gn.connect(ac.destination); var t = ac.currentTime; gn.gain.setValueAtTime(v || 0.04, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
    function playBoom() {
      if (!sound) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        var len = Math.floor(ac.sampleRate * 0.36), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        var src = ac.createBufferSource(), flt = ac.createBiquadFilter(), gn = ac.createGain();
        src.buffer = buf; flt.type = 'lowpass'; flt.frequency.setValueAtTime(540, ac.currentTime); flt.frequency.exponentialRampToValueAtTime(90, ac.currentTime + 0.34);
        gn.gain.setValueAtTime(0.22, ac.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
        src.connect(flt); flt.connect(gn); gn.connect(ac.destination); src.start();
      } catch (e) {}
    }

    function buildChunk(ci) {
      var x0 = ci * CW, map = g.map, geo = g.geo, ph = g.ph;
      var cvC = document.createElement('canvas'); cvC.width = CWP; cvC.height = FH;
      var cCtx = cvC.getContext('2d'), solidC = new Uint8Array(CMW * CMH);

      cCtx.save();
      cCtx.translate(PAD - x0, 0);
      cCtx.beginPath();
      cCtx.moveTo(x0 - 4, FH);
      for (var x = x0 - 4; x <= x0 + CW + 4; x += 2) cCtx.lineTo(x, geo.heightAt(x));
      cCtx.lineTo(x0 + CW + 4, FH); cCtx.closePath();

      if (geo.wall && geo.wall.x2 >= x0 - 4 && geo.wall.x1 <= x0 + CW + 4) {
        var w = geo.wall, bw = 26, gap = 16;
        cCtx.moveTo(w.x1, FH); cCtx.lineTo(w.x1, w.top);
        for (var cx = w.x1; cx < w.x2; cx += bw + gap) {
          var cw = Math.min(bw, w.x2 - cx);
          cCtx.lineTo(cx, w.top - 22); cCtx.lineTo(cx + cw, w.top - 22); cCtx.lineTo(cx + cw, w.top);
        }
        cCtx.lineTo(w.x2, w.top); cCtx.lineTo(w.x2, FH); cCtx.closePath();
      }
      if (geo.island && geo.island.x2 >= x0 - 4 && geo.island.x1 <= x0 + CW + 4) {
        var isl = geo.island;
        cCtx.moveTo(isl.x1, (isl.yTop + isl.yBot) / 2);
        for (var ix = isl.x1; ix <= isl.x2; ix += 4) {
          var u = (ix - isl.x1) / (isl.x2 - isl.x1), arch = Math.sin(u * Math.PI);
          cCtx.lineTo(ix, isl.yTop + (1 - arch) * 18 + Math.sin(u * 18 + ph[0]) * 4);
        }
        for (var ix2 = isl.x2; ix2 >= isl.x1; ix2 -= 4) {
          var u2 = (ix2 - isl.x1) / (isl.x2 - isl.x1), arch2 = Math.sin(u2 * Math.PI);
          var jag = Math.abs(Math.sin(u2 * 22 + ph[1])) * 16;
          cCtx.lineTo(ix2, isl.yBot - (1 - arch2) * 32 + jag);
        }
        cCtx.closePath();
      }
      var gr = cCtx.createLinearGradient(0, 165, 0, FH);
      gr.addColorStop(0, map.earth[0]); gr.addColorStop(0.42, map.earth[1]); gr.addColorStop(1, map.earth[2]);
      cCtx.fillStyle = gr; cCtx.fill();

      cCtx.globalCompositeOperation = 'source-atop';
      var sx0 = Math.floor((x0 - 24) / 24) * 24, sx1 = x0 + CW + 48;
      for (var s = 0; s < 5; s++) {
        cCtx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.09)';
        cCtx.beginPath(); var sy = 260 + s * 96; cCtx.moveTo(sx0, FH);
        for (var sx = sx0; sx <= sx1; sx += 24) cCtx.lineTo(sx, sy + Math.sin(sx * 0.008 + s + ph[0]) * 18);
        cCtx.lineTo(sx1, FH); cCtx.closePath(); cCtx.fill();
      }
      if (geo.wall && geo.wall.x2 >= x0 - 4 && geo.wall.x1 <= x0 + CW + 4) {
        cCtx.strokeStyle = 'rgba(20,24,36,.42)'; cCtx.lineWidth = 2;
        var lx0 = Math.max(geo.wall.x1 - 4, x0 - 4), lx1 = Math.min(geo.wall.x2 + 4, x0 + CW + 4);
        for (var by = geo.wall.top; by < FH - BEDROCK; by += 22) {
          cCtx.beginPath(); cCtx.moveTo(lx0, by); cCtx.lineTo(lx1, by); cCtx.stroke();
          var off = ((by / 22) | 0) % 2 ? 18 : 0;
          for (var bx = geo.wall.x1 + off; bx < geo.wall.x2; bx += 36) {
            if (bx >= x0 - 4 && bx <= x0 + CW + 4) { cCtx.beginPath(); cCtx.moveTo(bx, by); cCtx.lineTo(bx, by + 22); cCtx.stroke(); }
          }
        }
      }
      if (map.volcano) {
        cCtx.strokeStyle = 'rgba(255,110,45,.26)'; cCtx.lineWidth = 3;
        var v0 = Math.floor((x0 - 30) / 170), v1 = Math.ceil((x0 + CW + 30) / 170);
        for (var vi = v0; vi <= v1; vi++) {
          var vx0 = vi * 170 + 120;
          cCtx.beginPath(); cCtx.moveTo(vx0, FH);
          for (var vy = FH; vy > 250; vy -= 36) cCtx.lineTo(vx0 + Math.sin(vy * 0.04 + vi * 1.7 + ph[1]) * 18, vy);
          cCtx.stroke();
        }
      }
      var srng = makeRng((g.seed ^ Math.imul(ci, 0x9E3779B1)) >>> 0);
      for (var p = 0; p < 135; p++) {
        cCtx.fillStyle = p % 3 === 0 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.13)';
        cCtx.beginPath(); cCtx.arc(x0 + 8 + srng() * (CW - 16), 165 + srng() * (FH - 185), 1.5 + srng() * 4.5, 0, 6.283); cCtx.fill();
      }
      var brg = cCtx.createLinearGradient(0, FH - BEDROCK, 0, FH);
      brg.addColorStop(0, '#262333'); brg.addColorStop(1, '#12101A');
      cCtx.fillStyle = brg; cCtx.fillRect(x0 - 4, FH - BEDROCK, CW + 8, BEDROCK);
      cCtx.fillStyle = 'rgba(255,255,255,.15)'; cCtx.fillRect(x0 - 4, FH - BEDROCK, CW + 8, 2);
      cCtx.restore();

      // 단일 getImageData 호출로 충돌 마스크와 표층 크러스트를 동시에 처리
      var img = cCtx.getImageData(0, 0, CWP, FH), raw = img.data;
      for (var my = 0; my < CMH; my++) {
        var py = my * MS;
        if (py >= FH - BEDROCK) { for (var mx0 = 0; mx0 < CMW; mx0++) solidC[my * CMW + mx0] = 1; continue; }
        var rowOff = py * CWP;
        for (var mx = 0; mx < CMW; mx++) if (raw[(rowOff + PAD + mx * MS) * 4 + 3] > 128) solidC[my * CMW + mx] = 1;
      }
      cCtx.save();
      cCtx.globalCompositeOperation = 'source-atop';
      for (var tx = 0; tx < CWP; tx += 2) {
        for (var ty = 1; ty < FH - BEDROCK - 4; ty++) {
          var aNow = raw[(ty * CWP + tx) * 4 + 3], aUp = raw[((ty - 1) * CWP + tx) * 4 + 3];
          if (aNow > 128 && aUp <= 128) {
            cCtx.fillStyle = map.crust; cCtx.fillRect(tx, ty, 2, 12);
            cCtx.fillStyle = map.crustHi; cCtx.fillRect(tx, ty, 2, 3);
            ty += 14;
          }
        }
      }
      cCtx.restore();

      function localSurfY(lx) {
        var mxL = clamp((lx / MS) | 0, 0, CMW - 1);
        for (var myL = 0; myL < CMH - (BEDROCK / MS); myL++) if (solidC[myL * CMW + mxL] === 1) return myL * MS;
        return FH - BEDROCK;
      }
      var prng = makeRng((g.seed ^ Math.imul(ci + 1009, 0x85EBCA6B)) >>> 0), props = [];
      for (var px = x0 + 24; px < x0 + CW - 24; px += 46 + ((prng() * 38) | 0)) {
        if (Math.abs(px - g.sp1) < 95 || Math.abs(px - g.sp2) < 95) { prng(); prng(); continue; }
        var lx = px - x0, pyP = localSurfY(lx), yL = localSurfY(clamp(lx - 8, 0, CW - 1)), yR = localSurfY(clamp(lx + 8, 0, CW - 1));
        var kindR = prng(), hR = prng();
        if (pyP > 165 && pyP < FH - BEDROCK - 20 && Math.abs(yR - yL) < 10) {
          props.push({ x: px, y: pyP, kind: kindR < 0.45 ? 'tree' : 'tuft', h: 16 + hR * 14 });
        }
      }
      var minRow = CMH; for (var rr = 0; rr < CMH && minRow === CMH; rr++) for (var cc = 0; cc < CMW; cc++) if (solidC[rr * CMW + cc] === 1) { minRow = rr; break; }
      var ch = { ci: ci, x0: x0, cv: cvC, ctx: cCtx, solid: solidC, props: props, minY: Math.max(0, minRow * MS - 8) };   // minY: 이 위쪽은 하늘이라 그릴 필요 없음
      if (g) g.tver = (g.tver || 0) + 1;
      chunks[ci] = ch;
      return ch;
    }

    function getChunk(ci) { return chunks[ci] || buildChunk(ci); }
    function isSolid(x, y) {
      if (y < 0) return false;
      if (y >= FH - BEDROCK) return true;
      var ci = Math.floor(x / CW), ch = getChunk(ci);
      var mx = clamp(((x - ch.x0) / MS) | 0, 0, CMW - 1), my = clamp((y / MS) | 0, 0, CMH - 1);
      return ch.solid[my * CMW + mx] === 1;
    }
    function surfaceY(x) {
      x = Math.round(x);
      for (var y = 0; y < FH - BEDROCK; y += 2) if (isSolid(x, y)) return y;
      return FH - BEDROCK;
    }
    function groundNear(x, refY) {
      x = Math.round(x);
      var y0 = Math.max(0, Math.round(refY - 24)), y1 = Math.min(FH - BEDROCK, Math.round(refY + 24));
      for (var y = y0; y <= y1; y += 2) if (isSolid(x, y)) return y;
      return refY;
    }

    function pickRandomMap(excludeIdx) {
      if (typeof excludeIdx === 'number' && MAPS.length > 1) {
        var r = Math.floor(Math.random() * (MAPS.length - 1));
        return r >= excludeIdx ? r + 1 : r;
      }
      return Math.floor(Math.random() * MAPS.length);
    }

    function aimCamTarget(turnIdx) {
      var tk = g.tanks[turnIdx], opp = nearestFoe(turnIdx), dir = opp.x >= tk.x ? 1 : -1;
      if (zi === 0) {   // '넓게': 두 탱크가 한 화면에 다 보이게 가운데를 비추고 줌을 맞춤 (아이들이 상대를 찾기 어려워해서)
        var span = Math.abs(opp.x - tk.x) + 340, fz = Math.min(ZOOM_AIM, (SW * 0.92) / (span * baseSc)), zz = Math.max(0.45, fz);
        return { x: (tk.x + opp.x) / 2, y: clampCamY((tk.y + opp.y) / 2 - 110, zz), z: zz };
      }
      return { x: tk.x + dir * 135, y: clampCamY(tk.y - 75, ZOOM_AIM), z: ZOOM_AIM };
    }

    function finishIntro() {
      setTimeout(function () { if (alive && g) paintW(); }, 0);
      if (!g || g.phase !== 'intro') return;
      var tgt = aimCamTarget(g.turn);
      cam.tx = tgt.x; cam.ty = tgt.y; cam.tz = tgt.z; cam.manual = false;
      g.phase = 'aim'; g.aiT = 0; g.aiPlan = null; say(lbl(g.turn) + ' 차례' + (aiOf(g.turn) ? ' 🤖' : ''));
    }

    function newGame(explicitIdx) {
      if (typeof explicitIdx === 'number') mapIdx = clamp(explicitIdx | 0, 0, MAPS.length - 1);
      else mapIdx = mapIdx < 0 ? pickRandomMap() : pickRandomMap(mapIdx);

      chunks = Object.create(null);
      var seed = (Math.random() * 0xFFFFFFFF) >>> 0;
      var ph = [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28];
      var sp1 = 185 + Math.round(Math.random() * 55), sp2 = 1360 + Math.round(Math.random() * 55);
      var map = MAPS[mapIdx], geo = map.gen(ph, sp1, sp2);

      var clouds = []; for (var i = 0; i < 10; i++) clouds.push({ x: -300 + Math.random() * 2200, y: 65 + Math.random() * 165, s: 0.75 + Math.random() * 0.65, spd: 8 + Math.random() * 10 });
      var stars = []; for (var j = 0; j < 75; j++) stars.push([Math.random() * FW, Math.random() * FH * 0.62, Math.random() * 1.6 + 0.5, Math.random() * 6.28]);
      var windPts = []; for (var w = 0; w < (LITE ? 20 : 48); w++) windPts.push([-300 + Math.random() * 2200, Math.random() * FH * 0.78, 22 + Math.random() * 28, Math.random() * 6.28, Math.random()]);

      g = {
        seed: seed, ph: ph, sp1: sp1, sp2: sp2, map: map, geo: geo, clouds: clouds, stars: stars, windPts: windPts,
        phase: 'intro', introT: 0, turn: Math.floor(Math.random() * 2), wind: 0, shake: 0,
        tanks: buildTanks(sp1, sp2),
        shot: null, burst: 0, burstSrc: null, crates: [], lastRec: null, rec: null, rp: null, grav: map.grav || 1, windK: map.windK != null ? map.windK : 1, lastHit: null, mmSpan: { min: -260, max: 1860 }, parts: [], expl: [], msg: '', msgT: 0, over: 0, winner: -1, trail: [], t: 0
      };
      for (var ci = -2; ci <= 4; ci++) buildChunk(ci);
      g.tanks.forEach(function (t) { t.y = surfaceY(t.x); });
      newWind(); spawnCrate(); spawnCrate(); paintW();
      cam.x = cam.tx = (sp1 + sp2) / 2; cam.y = cam.ty = 415; cam.z = cam.tz = ZOOM_INTRO; cam.manual = false;
    }
    function paintW() {   // 아래쪽 무기 선택 줄: 지금 차례인 탱크의 탄 종류·남은 개수, 방패
      while (wbar.firstChild) wbar.removeChild(wbar.firstChild);
      if (!g || g.phase !== 'aim' || aiOf(g.turn)) { wbar.style.visibility = 'hidden'; return; } wbar.style.visibility = 'visible';
      var t = g.tanks[g.turn];
      WP.forEach(function (w) {
        var n = w.id === 'n' ? null : (t.ammo[w.id] || 0), b = el('button', 'fg-wb' + (t.w === w.id ? ' on' : ''), w.e + ' ' + w.n + (n == null ? '' : ' ' + n)); b.type = 'button'; if (n === 0) b.disabled = true;
        b.addEventListener('click', function () { if (g.phase === 'aim') { t.w = w.id; paintW(); } }); wbar.appendChild(b);
      });
      var sb = el('button', 'fg-wb sh' + (t.shield ? ' on' : ''), '🛡 방패 ' + t.shieldLeft); sb.type = 'button'; if (t.shield || t.shieldLeft <= 0) sb.disabled = true;
      sb.addEventListener('click', useShield); wbar.appendChild(sb);
    }
    function useShield() {   // 이번 턴을 쓰고 방패를 켬: 다음에 맞을 때 피해가 절반
      if (!g || g.phase !== 'aim' || aiOf(g.turn)) return; var t = g.tanks[g.turn]; if (t.shield || t.shieldLeft <= 0) return;
      t.shield = 1; t.shieldLeft--; say('🛡 ' + lbl(g.turn) + ' 방패! 다음 피해 절반'); g.phase = 'settle'; g.waitT = 1.1; g.lastHit = null; paintW(); beep(330, 0.15, 0.05);
    }
    function startReplay() {   // 마지막 발사를 슬로모션으로 다시 보기
      if (!g || g.phase !== 'aim' || !g.lastRec) { if (g && g.phase === 'aim') say('아직 다시 볼 발사가 없어요'); return; }
      g.rp = { t: 0, i: 0, pts: g.lastRec.pts, o: g.lastRec.o, hold: 0 }; g.phase = 'replay'; cam.manual = false; say('🎬 다시보기 (화면을 누르면 건너뛰기)'); paintW();
    }
    function endReplay() { g.rp = null; g.phase = 'aim'; cam.manual = false; paintW(); }
    function mkTank(x, a, ai) { return { x: x, y: 0, vy: 0, tilt: 0, wheelRot: 0, recoil: 0, hp: 100, a: a, p: 0.68, lastA: null, lastP: null, lastTrail: null, lastHit: null, fuel: MOVE, hit: null, smokeT: 0, w: 'n', ammo: startAmmo(), shield: 0, shieldLeft: 2, ai: ai ? modeId.slice(-1) * 1 || 2 : 0 }; }
    function buildTanks(sp1, sp2) {
      var aiB = modeId === 'ai1' || modeId === 'ai2' || modeId === 'ai3' || modeId === 'teamai', lv = modeId === 'ai1' ? 1 : modeId === 'ai3' ? 3 : 2;
      var tk = [mkTank(sp1, 55, false), mkTank(sp2, 125, aiB)];
      if (modeId === 'team' || modeId === 'teamai') { tk.push(mkTank(sp1 + 95, 55, false)); tk.push(mkTank(sp2 - 95, 125, aiB)); }
      tk.forEach(function (t) { if (t.ai) t.ai = lv; });
      return tk;
    }
    function startAmmo() { var o = {}; WP.forEach(function (w) { if (w.id !== 'n') o[w.id] = w.start; }); return o; }
    function effWind() { return Math.round(g.wind * g.windK); }   // 화면에 보이는 바람 = 일반 맵 기준으로 환산한 실제 세기
    function newWind() { g.wind = Math.round((Math.random() * 2 - 1) * 8); }
    function say(t) { g.msg = t; g.msgT = 1.6; }
    function resize() { SW = window.innerWidth; SH = window.innerHeight; cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR); cv.style.width = SW + 'px'; cv.style.height = SH + 'px'; baseSc = Math.min(SW / FW, SH / FH); }

    function mmRect() {
      var w = clamp(Math.round(SW * 0.25), 220, 320), h = Math.round(w * 0.39);
      return { x: Math.round(SW / 2 - w / 2), y: SH - h - 34, w: w, h: h };
    }
    function recenterRect() {
      var mm = mmRect();
      return { x: Math.round(SW / 2 - 96), y: mm.y - 42, w: 192, h: 32 };
    }
    function inRect(px, py, r) { return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h; }
    function panCamFromMinimap(px, py) {
      var mm = mmRect(), spanW = Math.max(1, g.mmSpan.max - g.mmSpan.min);
      var wx = clampPanX(g.mmSpan.min + clamp((px - mm.x) / mm.w, 0, 1) * spanW);
      var wy = clampCamY(clamp((py - mm.y) / mm.h, 0, 1) * FH, cam.z, -140);
      cam.tx = wx; cam.ty = wy; cam.x = wx; cam.y = wy;
    }

    var drag = null;
    function moveBtnRects() { var base = g.turn % 2 === 0 ? 40 : SW - 40 - 150; return [{ x: base, y: SH - 90, w: 70, h: 56, d: -1 }, { x: base + 80, y: SH - 90, w: 70, h: 56, d: 1 }]; }
    function moveBtnAt(px, py) { var r = moveBtnRects(); for (var i = 0; i < r.length; i++) if (inRect(px, py, r[i])) return r[i].d; return 0; }
    function isInsideAimRing(px, py) {
      if (!g || g.phase !== 'aim') return false;
      var tk = g.tanks[g.turn];
      return Math.hypot(px - w2sX(tk.x), py - w2sY(tk.y - 16)) <= AIM_RING_HIT;
    }

    function down(e) {
      if (g.phase === 'intro') { finishIntro(); return; }
      if (g.phase === 'over') { if (g.over > 1.2) newGame(); return; }
      if (g.phase === 'replay') { endReplay(); return; }
      if (g.phase !== 'aim') return;
      if (cam.manual && inRect(e.clientX, e.clientY, recenterRect())) { cam.manual = false; return; }
      if (aiOf(g.turn)) { cam.manual = true; drag = { id: e.pointerId, mode: 'pan', lx: e.clientX, ly: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} return; }   // 컴퓨터 차례에는 화면만 움직일 수 있음
      var bt = moveBtnAt(e.clientX, e.clientY);
      if (bt) { cam.manual = false; drag = { id: e.pointerId, mode: 'move', move: bt }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} return; }
      if (inRect(e.clientX, e.clientY, mmRect())) {
        cam.manual = true; panCamFromMinimap(e.clientX, e.clientY);
        drag = { id: e.pointerId, mode: 'minimap' }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); return;
      }
      if (e.button === 2 || !isInsideAimRing(e.clientX, e.clientY)) {
        cam.manual = true; drag = { id: e.pointerId, mode: 'pan', lx: e.clientX, ly: e.clientY };
        try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); return;
      }
      cam.manual = false;
      drag = { id: e.pointerId, mode: 'aim', sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
    }
    function move(e) {
      if (!drag) {
        if (!g || g.phase !== 'aim') { cv.style.cursor = 'default'; return; }
        if ((cam.manual && inRect(e.clientX, e.clientY, recenterRect())) || inRect(e.clientX, e.clientY, mmRect()) || moveBtnAt(e.clientX, e.clientY)) cv.style.cursor = 'pointer';
        else if (isInsideAimRing(e.clientX, e.clientY)) cv.style.cursor = 'crosshair';
        else cv.style.cursor = 'grab';
        return;
      }
      if (drag.id !== e.pointerId) return;
      if (drag.mode === 'aim') { drag.cx = e.clientX; drag.cy = e.clientY; applyAim(); cv.style.cursor = 'crosshair'; }
      else if (drag.mode === 'pan') {
        var s = effSc();
        cam.tx = clampPanX(cam.tx - (e.clientX - drag.lx) / s);
        cam.ty = clampCamY(cam.ty - (e.clientY - drag.ly) / s, cam.z, -140);
        cam.x = cam.tx; cam.y = cam.ty;
        drag.lx = e.clientX; drag.ly = e.clientY;
        cv.style.cursor = 'grabbing';
      } else if (drag.mode === 'minimap') {
        panCamFromMinimap(e.clientX, e.clientY);
        cv.style.cursor = 'pointer';
      }
    }
    function up(e) {
      if (!drag || drag.id !== e.pointerId) return;
      var d = drag; drag = null; cv.style.cursor = 'default';
      if (d.mode !== 'aim') return;
      var t = g.tanks[g.turn]; if (g.phase !== 'aim') return;
      if (t.p < 0.14) { say('더 길게 당겨요!'); return; } fire();
    }
    function applyAim() {
      var maxPull = clamp(Math.min(SW, SH) * 0.28, 140, 220);
      var t = g.tanks[g.turn], dx = drag.sx - drag.cx, dy = drag.sy - drag.cy, L = Math.hypot(dx, dy);
      t.p = Math.min(1, L / maxPull);
      if (L > 6) {
        var ang = Math.atan2(-dy, dx) * 180 / Math.PI; t.a = (ang + 360) % 360;
        if (t.a > 180 && t.a < 270) t.a = 180; else if (t.a >= 270) t.a = 0;
      }
    }
    function blockMenu(e) { e.preventDefault(); }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', blockMenu);
    var keys = {};
    function kd(e) {
      if (e.key === 'Escape') { close(); return; }
      if (g && g.phase === 'intro' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); finishIntro(); return; }
      if (e.key === ' ' && g && g.phase === 'aim' && !aiOf(g.turn)) { e.preventDefault(); if (g.tanks[g.turn].p >= 0.14) fire(); return; }
      if ((e.key.toLowerCase() === 'c' || e.key === 'Home') && g && g.phase === 'aim') { cam.manual = false; return; }
      keys[e.key.toLowerCase()] = true;
    }
    function ku(e) { keys[e.key.toLowerCase()] = false; }
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('resize', resize);

    function launch(t, a, p, w, oi) {
      var rad = a * Math.PI / 180, v = p * MAXV, bx = t.x + Math.cos(rad) * 32, by = t.y - 16 - Math.sin(rad) * 32;
      g.shot = { x: bx, y: by, vx: Math.cos(rad) * v, vy: -Math.sin(rad) * v, o: oi, age: 0, smT: 0, w: w };
      g.trail = [[bx, by]]; g.rec = [[bx, by, 0]];
      for (var m = 0; m < 10; m++) {
        var ma = rad + (Math.random() - 0.5) * 0.7, ms = 70 + Math.random() * 140;
        g.parts.push({ x: bx, y: by, vx: Math.cos(ma) * ms, vy: -Math.sin(ma) * ms, life: 0.35 + Math.random() * 0.2, maxLife: 0.55, r: 4 + Math.random() * 4, c: m < 4 ? '#FFE08A' : 'rgba(255,255,255,.75)', smoke: m >= 4 });
      }
      beep(210, 0.16, 0.06);
    }
    function fire() {
      var t = g.tanks[g.turn], w = t.w || 'n', wp = WPBY[w];
      if (w !== 'n') { if ((t.ammo[w] || 0) <= 0) { t.w = 'n'; w = 'n'; wp = WPBY.n; } else t.ammo[w]--; }
      t.lastA = t.a; t.lastP = t.p; t.lastTrail = null; t.lastHit = null; t.recoil = 1; cam.manual = false;
      g.burst = (wp.burst || 1) - 1; g.burstSrc = { a: t.a, p: t.p, w: w, o: g.turn };
      launch(t, t.a, t.p, w, g.turn); g.phase = 'fly'; g.lastRec = null;
      if (w !== 'n' && (t.ammo[w] || 0) <= 0) t.w = 'n';   // 다 쓰면 기본탄으로
      paintW();
    }
    function nextBurst() {   // 3연발: 앞 탄이 터지면 약간씩 흩어진 다음 탄을 이어서 발사
      var bs = g.burstSrc, t = g.tanks[bs.o]; g.burst--;
      launch(t, bs.a + (Math.random() - 0.5) * 7, clamp(bs.p * (0.92 + Math.random() * 0.14), 0.1, 1), bs.w, bs.o); t.recoil = 1;
    }

    function explode(x, y, owner, sh) {
      var wp = (sh && WPBY[sh.w]) || WPBY.n, crR = CR * (wp.cr || 1);
      var c0 = Math.floor((x - crR - 18 - PAD) / CW), c1 = Math.floor((x + crR + 18 + PAD) / CW);
      for (var ci = c0; ci <= c1; ci++) {
        var ch = getChunk(ci), lx = x - ch.x0, cxDraw = lx + PAD, cCtx = ch.ctx;
        cCtx.save();
        cCtx.beginPath(); cCtx.rect(0, 0, CWP, FH - BEDROCK); cCtx.clip();
        cCtx.globalCompositeOperation = 'source-atop';
        var sg = cCtx.createRadialGradient(cxDraw, y, Math.max(4, crR * 0.65), cxDraw, y, crR + 14);
        sg.addColorStop(0, 'rgba(18,10,6,.88)'); sg.addColorStop(0.55, 'rgba(32,18,10,.62)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
        cCtx.fillStyle = sg; cCtx.beginPath(); cCtx.arc(cxDraw, y, crR + 14, 0, 6.283); cCtx.fill();
        cCtx.globalCompositeOperation = 'destination-out';
        cCtx.fillStyle = '#000'; cCtx.beginPath(); cCtx.arc(cxDraw, y, crR, 0, 6.283); cCtx.fill();
        cCtx.restore();

        var r2 = crR * crR;
        var mx0 = Math.max(0, Math.floor((lx - crR - 2) / MS)), mx1 = Math.min(CMW - 1, Math.ceil((lx + crR + 2) / MS));
        var my0 = Math.max(0, Math.floor((y - crR - 2) / MS)), my1 = Math.min(Math.floor((FH - BEDROCK - 1) / MS), Math.ceil((y + crR + 2) / MS));
        for (var my = my0; my <= my1; my++) {
          var wy = my * MS + 1 - y;
          for (var mx = mx0; mx <= mx1; mx++) {
            var wx = mx * MS + 1 - lx;
            if (wx * wx + wy * wy <= r2) ch.solid[my * CMW + mx] = 0;
          }
        }
        for (var pi = ch.props.length - 1; pi >= 0; pi--) { if (!isSolid(ch.props[pi].x, ch.props[pi].y + 3)) ch.props.splice(pi, 1); }
      }

      g.tver = (g.tver || 0) + 1;   // 지형이 바뀜 → 미니맵 캐시 갱신
      g.lastHit = { x: x, y: y };
      if (typeof owner === 'number' && g.tanks[owner]) {
        g.tanks[owner].lastHit = { x: x, y: y };
        g.tanks[owner].lastTrail = g.trail.slice();
      }
      g.shake = Math.min(18, g.shake + 12);
      g.expl.push({ x: x, y: y, t: 0, r: crR });
      var dc = g.map.dirt;
      for (var k = 0; k < 36; k++) {
        var a = Math.random() * 6.283, sp = 70 + Math.random() * 340, isSm = k >= 26;
        g.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (isSm ? 120 : 95), life: (isSm ? 0.75 : 0.45) + Math.random() * 0.45, maxLife: 1.1, r: isSm ? 9 + Math.random() * 10 : 2.5 + Math.random() * 3.5, c: isSm ? 'rgba(90,85,95,.55)' : dc[k % dc.length], smoke: isSm });
      }
      var blastR = crR * 2.0, spd = sh ? Math.hypot(sh.vx, sh.vy) : MAXV * 0.6, sm = clamp(0.55 + 0.7 * spd / MAXV, 0.6, 1.5), hitAny = false;   // 탄속이 빠를수록(세게 쏘거나 높은 곳에서 떨어질수록) 더 아픔
      g.tanks.forEach(function (t, ti) {
        var d = Math.hypot(t.x - x, (t.y - 14) - y);
        if (d < blastR) {
          if (t.hp <= 0) return;
          if (wp.heal) { if (ti % 2 === owner % 2) { var hv = Math.min(wp.heal, 100 - t.hp); t.hp += hv; t.hit = { v: hv, t: 1.35, direct: false, heal: true }; } return; }
          var dm = Math.min(55, Math.round(Math.max(wp.dmg === 0.25 ? 3 : 5, 48 * (1 - d / blastR) * (wp.dmg != null ? wp.dmg : 1) * sm)));   // 한 번에 최대 55 (한 방에 끝나지 않게)
          if (t.shield) { dm = Math.max(1, Math.round(dm * 0.5)); t.shield = 0; }
          t.hp = Math.max(0, t.hp - dm); hitAny = true;
          t.hit = { v: dm, t: 1.35, direct: d < 28, mul: sm };
        }
      });
      collectCrates(x, y, blastR, owner);
      playBoom();
    }

    // ---- 아이템 상자: 폭발에 맞히거나 탱크가 다가가면 획득 ----
    var CRATE_KINDS = [{ k: 'hp', e: '💚', t: '체력 +30' }, { k: 'ammo', e: '🎁', t: '특수탄 +2' }, { k: 'again', e: '⏩', t: '한 번 더 쏘기' }];
    function spawnCrate() {
      var xs = g.tanks.map(function (t) { return t.x; }), lo = Math.min.apply(null, xs) + 120, hi = Math.max.apply(null, xs) - 120; if (hi - lo < 80) return;
      var x = lo + Math.random() * (hi - lo), y = surfaceY(x), kd = CRATE_KINDS[(Math.random() * CRATE_KINDS.length) | 0];
      g.crates.push({ x: x, y: y - 600, ty: y, k: kd.k, e: kd.e, t: kd.t, vy: 0 });
    }
    function takeCrate(c, ti) {
      var t = g.tanks[ti];
      if (c.k === 'hp') { var hv = Math.min(30, 100 - t.hp); t.hp += hv; t.hit = { v: hv, t: 1.35, direct: false, heal: true }; }
      else if (c.k === 'ammo') { var ids = WP.filter(function (w) { return w.id !== 'n'; }), w = ids[(Math.random() * ids.length) | 0]; t.ammo[w.id] = (t.ammo[w.id] || 0) + 2; say('🎁 ' + lbl(ti) + ' ' + w.n + ' +2'); }
      else if (c.k === 'again') { g.bonus = (ti === g.turn); say('⏩ ' + lbl(ti) + ' ' + (g.bonus ? '한 번 더 쏠 수 있어요!' : '보너스 획득')); }
      if (c.k === 'hp') say('💚 ' + lbl(ti) + ' 체력 회복');
      g.crates.splice(g.crates.indexOf(c), 1); beep(660, 0.12, 0.05); paintW();
    }
    function collectCrates(x, y, r, owner) {
      for (var i = g.crates.length - 1; i >= 0; i--) { var c = g.crates[i]; if (Math.hypot(c.x - x, (c.y - 10) - y) < r && typeof owner === 'number') takeCrate(c, owner); }
    }
    function endShot(s) {
      if (g.rec) { g.lastRec = { pts: g.rec, o: s.o, w: s.w }; g.rec = null; }
      if (g.burst > 0 && teamAlive(0) && teamAlive(1) && g.tanks[g.burstSrc.o].hp > 0) { nextBurst(); return; }
      g.shot = null; g.phase = 'settle'; g.waitT = 1.35; paintW();
    }
    function teamAlive(tm) { return g.tanks.some(function (t, k) { return k % 2 === tm && t.hp > 0; }); }
    function nextTurn() {
      var a0 = teamAlive(0), a1 = teamAlive(1);
      if (!a0 || !a1) { g.phase = 'over'; g.over = 0; g.winner = a0 ? 0 : a1 ? 1 : -1; if (g.winner >= 0) wins[g.winner]++; paintW(); return; }
      if (g.bonus && g.tanks[g.turn].hp > 0) { g.bonus = false; g.tanks[g.turn].fuel = MOVE; cam.manual = false; g.phase = 'aim'; g.aiT = 0; g.aiPlan = null; say('⏩ ' + lbl(g.turn) + ' 한 번 더!'); paintW(); return; }
      g.bonus = false; var n = g.tanks.length, k = g.turn;
      for (var q = 0; q < n; q++) { k = (k + 1) % n; if (g.tanks[k].hp > 0) break; }
      g.turn = k; g.tanks[g.turn].fuel = MOVE; newWind(); cam.manual = false; g.phase = 'aim'; g.aiT = 0; g.aiPlan = null; say(lbl(g.turn) + ' 차례' + (aiOf(g.turn) ? ' 🤖' : ''));
      if (g.crates.length < 3 && Math.random() < 0.35) spawnCrate();
      paintW();
    }

    // ---- 컴퓨터 상대: 각도·세기 후보를 시뮬레이션해서 가장 가까이 떨어지는 조합을 고르고, 난이도에 따라 오차를 섞음 ----
    function simLand(t, a, p, windOn, selfIdx) {
      var rad = a * Math.PI / 180, v = p * MAXV, x = t.x + Math.cos(rad) * 32, y = t.y - 16 - Math.sin(rad) * 32, vx = Math.cos(rad) * v, vy = -Math.sin(rad) * v, dt = 0.02, wk = windOn ? g.wind * 32 * g.windK : 0, gr = GRAV * g.grav;
      for (var st = 0; st < 420; st++) {
        vx += wk * dt; vy += gr * dt; x += vx * dt; y += vy * dt;
        if (st > 6) {
          if (y >= 0 && isSolid(x, y)) return [x, y, Math.hypot(vx, vy)];
          for (var k = 0; k < g.tanks.length; k++) if (k !== selfIdx && g.tanks[k].hp > 0 && Math.hypot(x - g.tanks[k].x, y - (g.tanks[k].y - 14)) < 24) return [x, y, Math.hypot(vx, vy)];
        }
        if (y > FH + 60 || x < -500 || x > 2100) return null;
      }
      return null;
    }
    function aiPlanFor(i) {
      var t = g.tanks[i], foe = nearestFoe(i), lv = t.ai || 2, dir = foe.x >= t.x ? 1 : -1, best = null, bd = 1e9;
      for (var ang = 12; ang <= 82; ang += 3) {
        var a = dir > 0 ? ang : 180 - ang;
        for (var p = 0.26; p <= 1.001; p += 0.03) {
          var r = simLand(t, a, p, lv >= 2, i); if (!r) continue;
          var d = Math.hypot(r[0] - foe.x, r[1] - (foe.y - 14)); if (d < bd) { bd = d; best = { a: a, p: p }; }
        }
      }
      if (!best) best = { a: dir > 0 ? 50 : 130, p: 0.7 };
      var sa = lv === 1 ? 11 : lv === 2 ? 5.5 : 1.6, sp = lv === 1 ? 0.22 : lv === 2 ? 0.1 : 0.03;
      var plan = { a: clamp(best.a + (Math.random() * 2 - 1) * sa, 3, 177), p: clamp(best.p * (1 + (Math.random() * 2 - 1) * sp), 0.15, 1), w: 'n', shield: false };
      if (lv >= 2 && (t.ammo.big || 0) > 0 && Math.random() < 0.4) plan.w = 'big'; else if (lv >= 3 && (t.ammo.tri || 0) > 0 && Math.random() < 0.3) plan.w = 'tri';
      if (lv >= 3 && t.hp < 40 && t.shieldLeft > 0 && !t.shield && Math.random() < 0.4) plan.shield = true;
      return plan;
    }
    function runAI(dt) {
      var t = g.tanks[g.turn]; g.aiT = (g.aiT || 0) + dt;
      if (!g.aiPlan && g.aiT > 1.0) { g.aiPlan = aiPlanFor(g.turn); t.w = g.aiPlan.w; if (g.aiPlan.shield) { g.aiPlan = null; useShieldAI(); return; } }
      if (!g.aiPlan) return;
      var pl = g.aiPlan, da = pl.a - t.a, dp = pl.p - t.p;
      t.a += clamp(da, -70 * dt, 70 * dt); t.p += clamp(dp, -0.75 * dt, 0.75 * dt);
      if (Math.abs(da) < 0.6 && Math.abs(dp) < 0.01) { g.aiWait = (g.aiWait || 0) + dt; if (g.aiWait > 0.6) { g.aiWait = 0; t.a = pl.a; t.p = pl.p; fire(); } } else g.aiWait = 0;
    }
    function useShieldAI() { var t = g.tanks[g.turn]; t.shield = 1; t.shieldLeft--; say('🛡 ' + lbl(g.turn) + ' 방패!'); g.phase = 'settle'; g.waitT = 1.1; g.lastHit = null; }
    function update(dt) {
      g.t += dt; g.msgT = Math.max(0, g.msgT - dt); g.shake = Math.max(0, g.shake - dt * 28);
      if (g.phase === 'over') g.over += dt;

      // 구름·바람을 현재 카메라 시야 기준으로 무한 순환
      var halfVisW = (SW / 2) / Math.max(0.25, effSc()), visL = cam.x - halfVisW - 220, visR = cam.x + halfVisW + 220, visSpan = visR - visL;
      g.clouds.forEach(function (c) {
        c.x += (c.spd + g.wind * 4.5) * dt;
        if (c.x > visR) c.x -= visSpan; else if (c.x < visL) c.x += visSpan;
      });
      g.windPts.forEach(function (w) {
        var ew = effWind(), spd = ew === 0 ? 5 : Math.sign(ew) * (36 + Math.min(14, Math.abs(ew)) * 32);
        w[0] += spd * (0.65 + w[4] * 0.55) * dt;
        w[1] += Math.sin(g.t * 2.2 + w[3]) * 10 * dt;
        if (w[0] > visR) w[0] -= visSpan; else if (w[0] < visL) w[0] += visSpan;
        if (w[1] < 24) w[1] = FH * 0.72; else if (w[1] > FH * 0.8) w[1] = 30;
      });

      var i;
      for (i = g.expl.length - 1; i >= 0; i--) { g.expl[i].t += dt; if (g.expl[i].t > 0.55) g.expl.splice(i, 1); }
      for (i = g.parts.length - 1; i >= 0; i--) {
        var p = g.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.smoke) { p.vx *= 1 - 1.5 * dt; p.vy -= 45 * dt; p.r += 10 * dt; } else { p.vy += 520 * dt; }
        p.life -= dt; if (p.life <= 0) g.parts.splice(i, 1);
      }

      g.tanks.forEach(function (t) {
        t.recoil = Math.max(0, t.recoil - dt * 5);
        if (t.hit) { t.hit.t -= dt; if (t.hit.t <= 0) t.hit = null; }
        if (t.hp > 0 && t.hp < 40) {
          t.smokeT -= dt;
          if (t.smokeT <= 0) { t.smokeT = 0.22; g.parts.push({ x: t.x + (Math.random() - 0.5) * 14, y: t.y - 22, vx: g.wind * 6, vy: -35, life: 0.7, maxLife: 0.7, r: 5, c: 'rgba(60,60,70,.45)', smoke: true }); }
        }
        if (!isSolid(t.x, t.y + 1)) {
          t.vy = Math.min(720, t.vy + GRAV * dt);
          var steps = Math.max(1, Math.ceil(t.vy * dt));
          for (var s = 0; s < steps; s++) {
            if (isSolid(t.x, t.y + 1) || t.y >= FH - BEDROCK) { t.vy = 0; break; }
            t.y += 1;
          }
        } else t.vy = 0;
        var yL = groundNear(t.x - 14, t.y), yR = groundNear(t.x + 14, t.y);
        var tgtTilt = clamp(Math.atan2(yR - yL, 28), -0.55, 0.55);
        t.tilt += (tgtTilt - t.tilt) * Math.min(1, dt * 12);
      });

      for (var ci2 = g.crates.length - 1; ci2 >= 0; ci2--) {   // 상자: 하늘에서 떨어지고, 땅이 파이면 따라 내려옴
        var cr = g.crates[ci2], gy = surfaceY(cr.x); cr.ty = gy;
        if (cr.y < gy - 1) { cr.vy = Math.min(520, cr.vy + 900 * dt); cr.y = Math.min(gy, cr.y + cr.vy * dt); } else { cr.vy = 0; cr.y = gy; }
      }
      if (g.phase === 'aim') {
        var tk = g.tanks[g.turn], dir = 0, aimDir = 0;
        var isAi = aiOf(g.turn); if (isAi) runAI(dt);
        if (!isAi && drag && drag.mode === 'move') dir = drag.move;
        if (isAi) { /* 컴퓨터 차례: 키보드·드래그 입력 무시 */ }
        else if (g.turn % 2 === 0) { if (keys.a) dir = -1; if (keys.d) dir = 1; if (keys.w) aimDir = 1; if (keys.s) aimDir = -1; }
        else { if (keys.arrowleft) dir = -1; if (keys.arrowright) dir = 1; if (keys.arrowup) aimDir = -1; if (keys.arrowdown) aimDir = 1; }
        if (aimDir) tk.a = clamp(tk.a + aimDir * 48 * dt, 0, 180);
        if (dir && tk.fuel > 0) {
          cam.manual = false;
          var nx = tk.x + dir * 105 * dt, moved = false, ny = tk.y;
          for (var cl = 0; cl <= 14; cl += 2) {
            var cy = tk.y - cl;
            if (!isSolid(nx, cy - 2) && !isSolid(nx, cy - 12) && !isSolid(nx, cy - 20)) {
              if (cl === 0 && !isSolid(nx, cy + 1)) {
                for (var dr = 1; dr <= 10; dr++) if (isSolid(nx, cy + dr + 1)) { ny = cy + dr; moved = true; break; }
                if (!moved) { ny = cy; moved = true; }
              } else { ny = cy; moved = true; }
              break;
            }
          }
          if (moved) {
            var dx = Math.abs(nx - tk.x); tk.fuel = Math.max(0, tk.fuel - dx); tk.x = nx; tk.y = ny; tk.wheelRot += dir * dx * 0.14;
            for (var cj = g.crates.length - 1; cj >= 0; cj--) { var cc = g.crates[cj]; if (Math.abs(cc.x - tk.x) < 28 && Math.abs(cc.y - tk.y) < 34) takeCrate(cc, g.turn); }
            if (Math.random() < 0.25) g.parts.push({ x: tk.x - dir * 18, y: tk.y - 2, vx: -dir * 25, vy: -20, life: 0.3, maxLife: 0.3, r: 3.5, c: 'rgba(200,190,175,.45)', smoke: true });
          }
        }
      }

      if (g.phase === 'fly' && g.shot) {
        var s = g.shot, spd = Math.hypot(s.vx, s.vy), steps = Math.min(24, Math.max(8, Math.ceil(spd * dt / 4)));
        for (var k = 0; k < steps; k++) {
          var h = dt / steps; s.vx += g.wind * 32 * g.windK * h; s.vy += GRAV * g.grav * h; s.x += s.vx * h; s.y += s.vy * h; s.age += h; s.smT += h;
          if (g.rec && g.rec.length < 900) g.rec.push([s.x, s.y, s.age]);
          if (g.trail.length === 0 || Math.hypot(s.x - g.trail[g.trail.length - 1][0], s.y - g.trail[g.trail.length - 1][1]) > 10) g.trail.push([s.x, s.y]);
          if (s.smT > 0.03) { s.smT = 0; g.parts.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 14, vy: -12, life: 0.4, maxLife: 0.4, r: 4, c: 'rgba(255,255,255,.45)', smoke: true }); }
          var hitT = -1;
          g.tanks.forEach(function (t, ti) { if (t.hp > 0 && s.age > 0.14 && Math.hypot(s.x - t.x, s.y - (t.y - 14)) < 24) hitT = ti; });
          if (s.y > FH + 80 || s.age > 24) { explode(s.x, Math.min(FH - BEDROCK - 2, s.y), s.o, s); endShot(s); break; }
          if (hitT >= 0 || (s.y >= 0 && isSolid(s.x, s.y))) { explode(s.x, s.y, s.o, s); endShot(s); break; }
        }
      } else if (g.phase === 'wait' || g.phase === 'settle') { g.waitT -= dt; if (g.waitT <= 0) nextTurn(); }
      else if (g.phase === 'replay' && g.rp) {
        var rp = g.rp; rp.t += dt * 0.4; while (rp.i < rp.pts.length - 1 && rp.pts[rp.i + 1][2] <= rp.t) rp.i++;
        if (rp.i >= rp.pts.length - 1) { rp.hold += dt; if (rp.hold > 1.0) endReplay(); }
      }

      // 카메라 상태 머신
      var midX = g.tanks.reduce(function (s0, t) { return s0 + t.x; }, 0) / g.tanks.length;
      if (g.phase === 'intro') {
        g.introT += dt;
        var tgtI = aimCamTarget(g.turn);
        if (g.introT < 1.95) {
          var oz = 0.86 + (g.introT / 1.95) * 0.08;
          cam.x = cam.tx = midX; cam.y = cam.ty = clampCamY(415, oz); cam.z = cam.tz = oz;
        } else if (g.introT < INTRO_DUR) {
          var e = easeInOutCubic((g.introT - 1.95) / (INTRO_DUR - 1.95));
          cam.x = cam.tx = midX + (tgtI.x - midX) * e;
          cam.z = cam.tz = 0.94 + (tgtI.z - 0.94) * e;
          cam.y = cam.ty = clampCamY(415 + (tgtI.y - 415) * e, cam.z);
        } else {
          finishIntro();
        }
      } else {
        var posRate = 5.5, zoomRate = 4.2;
        if (g.phase === 'aim') {
          if (!cam.manual) {
            var tgtA = aimCamTarget(g.turn);
            cam.tx = tgtA.x; cam.ty = tgtA.y; cam.tz = tgtA.z;
          } else {
            cam.tz = aimCamTarget(g.turn).z;
          }
          posRate = 5.8; zoomRate = 4.4;
        } else if (g.phase === 'fly' && g.shot) {
          var sh = g.shot, flyZ = clamp(ZOOM_FLY - Math.max(0, 120 - sh.y) * 0.00045, 0.84, ZOOM_FLY);
          var rawY = sh.y < 240 ? sh.y * 0.78 + 340 * 0.22 : sh.y * 0.65 + 430 * 0.35;
          var topSafeY = sh.y + (SH * 0.54 - 90) / Math.max(0.15, baseSc * flyZ);
          cam.tx = sh.x + clamp(sh.vx * 0.14, -140, 140);
          cam.tz = flyZ;
          cam.ty = clampCamY(Math.min(rawY, topSafeY), flyZ);
          posRate = 7.5; zoomRate = 4.2;
        } else if (g.phase === 'replay' && g.rp) {
          var rq = g.rp.pts[g.rp.i];
          cam.tx = rq[0]; cam.tz = ZOOM_FLY; cam.ty = clampCamY(Math.min(rq[1] * 0.7 + 120, 560), ZOOM_FLY);
          posRate = 6.5; zoomRate = 4.0;
        } else if (g.phase === 'settle' && g.lastHit) {
          cam.tx = g.lastHit.x; cam.tz = ZOOM_SETTLE; cam.ty = clampCamY(Math.min(g.lastHit.y - 30, 560), ZOOM_SETTLE);
          posRate = 6.0; zoomRate = 3.6;
        } else if (g.phase === 'over') {
          var overZ = clamp(1.0, 0.72, 1.15);
          cam.tx = midX; cam.tz = overZ; cam.ty = clampCamY(420, overZ);
          posRate = 3.5; zoomRate = 2.8;
        }
        var pt = Math.min(1, dt * posRate), zt = Math.min(1, dt * zoomRate);
        cam.x += (cam.tx - cam.x) * pt; cam.y += (cam.ty - cam.y) * pt; cam.z += (cam.tz - cam.z) * zt;
      }

      // 미니맵 가변 범위 부드럽게 갱신
      var txs = g.tanks.map(function (t) { return t.x; }), mmMinT = Math.min(-260, Math.min.apply(null, txs) - 320, cam.x - 420);
      var mmMaxT = Math.max(1860, Math.max.apply(null, txs) + 320, cam.x + 420);
      if (g.shot) { mmMinT = Math.min(mmMinT, g.shot.x - 240); mmMaxT = Math.max(mmMaxT, g.shot.x + 240); }
      var mt = Math.min(1, dt * 6);
      g.mmSpan.min += (mmMinT - g.mmSpan.min) * mt;
      g.mmSpan.max += (mmMaxT - g.mmSpan.max) * mt;
    }

    function drawTank(t, i) {
      if (t.hp <= 0) return;
      var col = TCOL[i % 2], ang = t.a * Math.PI / 180, rec = t.recoil * 6;
      ctx.save(); ctx.translate(t.x, t.y);
      if (t.hit && Math.floor(t.hit.t * 20) % 2 === 0) ctx.globalAlpha = 0.55;
      ctx.rotate(t.tilt);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 28, 5, 0, 0, 6.283); ctx.fill();
      var relAng = ang + t.tilt;
      ctx.save(); ctx.translate(0, -17); ctx.rotate(-relAng);
      ctx.fillStyle = '#1E293B'; roundRect(ctx, 2 - rec, -4.5, 31, 9, 3); ctx.fill();
      ctx.fillStyle = col[2]; roundRect(ctx, 4 - rec, -3, 25, 3, 1.5); ctx.fill();
      ctx.fillStyle = '#0F172A'; roundRect(ctx, 29 - rec, -5.5, 7, 11, 2); ctx.fill();
      ctx.restore();
      var tg = ctx.createLinearGradient(0, -29, 0, -14); tg.addColorStop(0, col[2]); tg.addColorStop(0.35, col[0]); tg.addColorStop(1, col[1]);
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(0, -15, 13, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0F172A'; roundRect(ctx, -5, -30, 10, 4, 2); ctx.fill();
      var hg = ctx.createLinearGradient(0, -16, 0, -3); hg.addColorStop(0, col[0]); hg.addColorStop(1, col[1]);
      ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-25, -4); ctx.lineTo(25, -4); ctx.lineTo(19, -16); ctx.lineTo(-19, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-16, -14, 32, 2.5);
      ctx.fillStyle = '#1E293B'; roundRect(ctx, -28, -7, 56, 11, 5.5); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
      for (var w = -18; w <= 18; w += 12) {
        ctx.save(); ctx.translate(w, -1.5); ctx.rotate(t.wheelRot);
        ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      var mastX = t.x + Math.sin(t.tilt) * 30, mastY = t.y - Math.cos(t.tilt) * 30;
      drawWindsock(ctx, mastX, mastY, 16, 0.72, effWind(), g.t, windMeta(effWind()));

      var bw = 72; ctx.fillStyle = 'rgba(10,14,32,.68)'; roundRect(ctx, t.x - bw / 2 - 2, t.y - 62, bw + 4, 12, 6); ctx.fill();
      ctx.fillStyle = t.hp > 50 ? '#4ADE80' : t.hp > 25 ? '#FBBF24' : '#F87171';
      if (t.hp > 0) { roundRect(ctx, t.x - bw / 2, t.y - 60, Math.max(6, bw * t.hp / 100), 8, 4); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(lbl(i) + (t.ai ? '🤖' : '') + ' · ' + t.hp, t.x, t.y - 70);
      if (t.hit) {
        ctx.fillStyle = t.hit.heal ? '#4ADE80' : t.hit.direct ? '#FF6B6B' : '#FFE08A'; ctx.font = '900 24px system-ui,sans-serif';
        ctx.fillText(t.hit.heal ? '+' + t.hit.v : (t.hit.direct ? '직격! -' : '-') + t.hit.v, t.x, t.y - 94 - (1.35 - t.hit.t) * 28);
      }
      if (g.phase === 'aim' && g.turn === i) {
        var bob = Math.sin(g.t * 5) * 4;
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.moveTo(t.x, t.y - 86 + bob); ctx.lineTo(t.x - 9, t.y - 100 + bob); ctx.lineTo(t.x + 9, t.y - 100 + bob); ctx.closePath(); ctx.fill();
      }
    }

    // ---------- 그리기 ----------
    var bgCv = null, bgMap = null, bgW = 0, bgH = 0, mmCache = null;
    function paintSky(c, camx, tt, m) {   // 하늘·별·천체 (스크린 좌표)
      var sky = c.createLinearGradient(0, 0, 0, SH);
      sky.addColorStop(0, m.sky[0]); sky.addColorStop(0.4, m.sky[1]); sky.addColorStop(0.78, m.sky[2]); sky.addColorStop(1, m.sky[3]);
      c.fillStyle = sky; c.fillRect(0, 0, SW, SH);

      if (m.stars > 0) {
        var starOff = (camx - 800) * 0.08 * baseSc;
        g.stars.forEach(function (st) {
          var sx = ((st[0] * baseSc - starOff) % SW + SW) % SW, sy = st[1] * (SH / FH);
          c.fillStyle = 'rgba(255,255,255,' + (m.stars * (0.4 + 0.6 * Math.abs(Math.sin(tt * 1.4 + st[3])))) + ')';
          c.beginPath(); c.arc(sx, sy, st[2], 0, 6.283); c.fill();
        });
      }
      var cel = m.celestial, celX = SW * 0.5 + (cel.x - 800 - (camx - 800) * 0.12) * baseSc, celY = cel.y * (SH / FH), celR = cel.r * baseSc;
      var cg = c.createRadialGradient(celX, celY, celR * 0.4, celX, celY, celR * 3.2);
      cg.addColorStop(0, cel.glow); cg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = cg; c.beginPath(); c.arc(celX, celY, celR * 3.2, 0, 6.283); c.fill();
      c.fillStyle = cel.c; c.beginPath(); c.arc(celX, celY, celR, 0, 6.283); c.fill();
      if (cel.crescent) { c.fillStyle = m.sky[1]; c.beginPath(); c.arc(celX + celR * 0.36, celY - celR * 0.2, celR * 0.86, 0, 6.283); c.fill(); }

    }
    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var m = g.map, wm = windMeta(effWind()), es = effSc(), sxOff = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0, syOff = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;

      // 1. 하늘 (가벼운 화면: 한 번만 그려 두고 복사, 아니면 매 프레임 그려 별이 반짝임)
      if (LITE) {   // 하늘은 뒤쪽 캔버스에 한 번만 그려 두고, 게임 캔버스는 투명하게 비우기만 함 (매 프레임 화면 전체 복사 없음)
        if (!bgCv) { bgCv = document.createElement('canvas'); bgCv.className = 'gm-cv'; root.insertBefore(bgCv, cv); }
        if (bgMap !== m || bgW !== SW || bgH !== SH) { bgCv.width = SW; bgCv.height = SH; bgCv.style.width = SW + 'px'; bgCv.style.height = SH + 'px'; bgMap = m; bgW = SW; bgH = SH; paintSky(bgCv.getContext('2d'), 800, 0, m); }
        ctx.clearRect(0, 0, SW, SH);
      } else paintSky(ctx, cam.x, g.t, m);

      // 2. 월드 카메라 변환
      ctx.save();
      ctx.translate(SW / 2 + sxOff, SH * 0.54 + syOff);
      ctx.scale(es, es);
      ctx.translate(-cam.x, -cam.y);

      var visL = cam.x - (SW / 2) / es - 80, visR = cam.x + (SW / 2) / es + 80;
      var fStart = Math.floor(visL / 32) * 32, fEnd = Math.ceil(visR / 32) * 32;

      // 무한 원경 산맥 실루엣 (2단 패럴랙스)
      ctx.fillStyle = m.farCol; ctx.beginPath(); ctx.moveTo(fStart, FH + 600);
      for (var fx = fStart; fx <= fEnd; fx += 32) {
        var fp = fx - cam.x * 0.45;
        ctx.lineTo(fx, 430 + Math.sin(fp * 0.004 + 1) * 75 + Math.cos(fp * 0.011) * 30);
      }
      ctx.lineTo(fEnd, FH + 600); ctx.closePath(); ctx.fill();

      ctx.fillStyle = m.midCol; ctx.beginPath(); ctx.moveTo(fStart, FH + 600);
      for (var mx = fStart; mx <= fEnd; mx += 32) {
        var mp = mx - cam.x * 0.25;
        ctx.lineTo(mx, 485 + Math.sin(mp * 0.006 + 3) * 60 + Math.cos(mp * 0.015) * 24);
      }
      ctx.lineTo(fEnd, FH + 600); ctx.closePath(); ctx.fill();

      // 구름 & 바람 띠/미립자 연출
      g.clouds.forEach(function (c) {
        if (c.x < visL - 120 || c.x > visR + 120) return;
        ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.s, c.s);
        ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.beginPath();
        [[0, 0, 32], [-28, 6, 22], [30, 8, 24], [10, -10, 26]].forEach(function (a) { ctx.moveTo(a[0] + a[2], a[1]); ctx.arc(a[0], a[1], a[2], 0, Math.PI * 2); });
        ctx.fill(); ctx.restore();
      });
      if (wm.abs === 0) {
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        g.windPts.forEach(function (w) {
          if (w[0] < visL - 40 || w[0] > visR + 40) return;
          ctx.beginPath(); ctx.arc(w[0], w[1], 1.5, 0, Math.PI * 2); ctx.fill();
        });
      } else {
        ctx.lineCap = 'round';
        g.windPts.forEach(function (w, wi) {
          if (w[0] < visL - 140 || w[0] > visR + 140) return;
          var wLen = (22 + wm.abs * 9) * (0.75 + w[4] * 0.45), xHead = w[0] + wm.dir * wLen;
          var wAlpha = (0.16 + wm.abs * 0.04) * (0.65 + w[4] * 0.35);
          var rg = null; if (!LITE) { rg = ctx.createLinearGradient(w[0], w[1], xHead, w[1]); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.55, '#FFFFFF'); rg.addColorStop(1, wm.col); }
          ctx.globalAlpha = wAlpha;
          ctx.strokeStyle = rg || wm.col; ctx.lineWidth = 1.3 + wm.abs * 0.14;
          var waveY = w[1] + Math.sin(g.t * 4 + w[3]) * (2.5 + wm.abs * 0.25);
          ctx.beginPath(); ctx.moveTo(w[0], w[1]); ctx.quadraticCurveTo((w[0] + xHead) / 2, waveY, xHead, w[1]); ctx.stroke();
          if (wm.abs >= 4 && wi % 4 === 0) {
            ctx.strokeStyle = wm.col; ctx.beginPath();
            ctx.arc(xHead, w[1] - 3.2, 3.2, Math.PI * 0.5, wm.dir > 0 ? -Math.PI * 0.7 : Math.PI * 1.7, wm.dir > 0);
            ctx.stroke();
          }
        });
        ctx.globalAlpha = 1;
      }

      // 가시 청크 2D 파괴 지형 + 바람에 흔들리는 장식 + 심부 기저암 확장
      var cStart = Math.floor(visL / CW), cEnd = Math.floor(visR / CW);
      for (var ci = cStart; ci <= cEnd; ci++) {
        var ch = getChunk(ci);
        var vy0 = Math.max(0, Math.floor(Math.max(ch.minY, cam.y - (SH * 0.54) / es - 6))), vy1 = Math.min(FH, Math.ceil(cam.y + (SH * 0.46) / es + 6));
        if (vy1 > vy0) ctx.drawImage(ch.cv, PAD, vy0, CW + 1, vy1 - vy0, ch.x0, vy0, CW + 1, vy1 - vy0);   // 안 보이는 하늘/땅속은 그리지 않음
        ch.props.forEach(function (pr) {
          var sway = effWind() === 0 ? Math.sin(g.t * 1.5 + pr.x * 0.04) * 0.5 : Math.max(-8, Math.min(8, effWind())) * (0.65 + 0.35 * Math.sin(g.t * (2.2 + wm.abs * 0.6) + pr.x * 0.04));
          if (pr.kind === 'tree') {
            ctx.fillStyle = '#4E342E'; ctx.fillRect(pr.x - 2, pr.y - 8, 4, 9);
            ctx.fillStyle = m.crust; ctx.beginPath(); ctx.moveTo(pr.x + sway * 0.85, pr.y - pr.h - 6); ctx.lineTo(pr.x - 10, pr.y - 6); ctx.lineTo(pr.x + 10, pr.y - 6); ctx.closePath(); ctx.fill();
          } else {
            ctx.strokeStyle = m.crustHi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x - 4 + sway * 0.7, pr.y - 8); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x + 4 + sway * 0.55, pr.y - 7); ctx.stroke();
          }
        });
      }
      ctx.fillStyle = '#12101A'; ctx.fillRect(visL - 200, FH - 1, (visR - visL) + 400, 1200);

      g.crates.forEach(function (c) {   // 상자
        ctx.save(); ctx.translate(c.x, c.y - 12); var bobc = Math.sin(g.t * 3 + c.x) * 2;
        ctx.fillStyle = '#B7791F'; roundRect(ctx, -13, -13 + bobc, 26, 26, 5); ctx.fill(); ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = '16px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(c.e, 0, 1 + bobc); ctx.restore();
      });
      g.tanks.forEach(drawTank);
      g.tanks.forEach(function (t) { if (t.shield) { ctx.save(); ctx.strokeStyle = 'rgba(120,220,255,.85)'; ctx.fillStyle = 'rgba(120,220,255,.14)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y - 14, 38 + Math.sin(g.t * 6) * 2, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore(); } });
      if (g.phase === 'replay' && g.rp) {   // 다시보기: 궤적 + 날아가는 탄
        var rq2 = g.rp.pts, ri = g.rp.i;
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5 / es; ctx.beginPath(); for (var rj = 0; rj <= ri; rj += 2) { if (!rj) ctx.moveTo(rq2[rj][0], rq2[rj][1]); else ctx.lineTo(rq2[rj][0], rq2[rj][1]); } ctx.lineTo(rq2[ri][0], rq2[ri][1]); ctx.stroke();
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(rq2[ri][0], rq2[ri][1], 7, 0, 6.283); ctx.fill(); ctx.restore();
      }

      // 컷신 스포트라이트 & 레이더 마커
      if (g.phase === 'intro') {
        var pulse = 0.5 + 0.5 * Math.sin(g.t * 6);
        g.tanks.forEach(function (t, ti) {
          ctx.strokeStyle = TCOL[ti % 2][0]; ctx.lineWidth = 3 / es;
          ctx.globalAlpha = 0.5 + 0.4 * pulse;
          ctx.beginPath(); ctx.arc(t.x, t.y - 16, 46 + pulse * 10, 0, 6.283); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(10,14,32,.78)'; roundRect(ctx, t.x - 34, t.y - 122, 68, 28, 14); ctx.fill();
          ctx.strokeStyle = TCOL[ti % 2][0]; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = TCOL[ti % 2][2]; ctx.font = '900 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lbl(ti) + (ti === g.turn ? ' 선공' : ''), t.x, t.y - 108);
        });
      }

      // 조준 링 · 2턴 이후 이전 발사 시각 보조 · 예상 탄도 점선
      if (g.phase === 'aim') {
        var t0 = g.tanks[g.turn], rad = t0.a * Math.PI / 180, v0 = t0.p * MAXV, px = t0.x + Math.cos(rad) * 32, py = t0.y - 16 - Math.sin(rad) * 32, vx = Math.cos(rad) * v0, vy = -Math.sin(rad) * v0;
        var hasLast = t0.lastA != null && t0.lastP != null;

        if (hasLast) {
          if (t0.lastTrail && t0.lastTrail.length > 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(147,210,255,.32)'; ctx.lineWidth = 2.2 / es; ctx.setLineDash([7 / es, 6 / es]);
            ctx.beginPath(); t0.lastTrail.forEach(function (q, idx) { if (!idx) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); });
            ctx.stroke(); ctx.setLineDash([]); ctx.restore();
          }
          if (t0.lastHit) {
            var lh = t0.lastHit;
            ctx.save();
            ctx.fillStyle = 'rgba(10,14,32,.45)'; ctx.strokeStyle = 'rgba(147,210,255,.55)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(lh.x, lh.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#93D2FF'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(lh.x - 5.5, lh.y - 5.5); ctx.lineTo(lh.x + 5.5, lh.y + 5.5); ctx.moveTo(lh.x + 5.5, lh.y - 5.5); ctx.lineTo(lh.x - 5.5, lh.y + 5.5); ctx.stroke();
            ctx.fillStyle = 'rgba(10,14,32,.75)'; roundRect(ctx, lh.x - 27, lh.y - 31, 54, 17, 8); ctx.fill();
            ctx.strokeStyle = 'rgba(147,210,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#93D2FF'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('이전 착탄', lh.x, lh.y - 22.5);
            ctx.restore();
          }

          var lRad = t0.lastA * Math.PI / 180, lv0 = t0.lastP * MAXV;
          var lpx = t0.x + Math.cos(lRad) * 32, lpy = t0.y - 16 - Math.sin(lRad) * 32, lvx = Math.cos(lRad) * lv0, lvy = -Math.sin(lRad) * lv0;
          ctx.save();
          if (Math.abs(t0.a - t0.lastA) > 1.2) {
            ctx.fillStyle = 'rgba(147,210,255,.16)';
            ctx.beginPath(); ctx.moveTo(t0.x, t0.y - 16);
            ctx.arc(t0.x, t0.y - 16, 58, -lRad, -rad, t0.a > t0.lastA);
            ctx.closePath(); ctx.fill();
          }
          var rx1 = t0.x + Math.cos(lRad) * 74, ry1 = t0.y - 16 - Math.sin(lRad) * 74;
          ctx.strokeStyle = 'rgba(147,210,255,.82)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(t0.x, t0.y - 16); ctx.lineTo(rx1, ry1); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#93D2FF'; ctx.beginPath(); ctx.arc(rx1, ry1, 3, 0, Math.PI * 2); ctx.fill();

          for (var gn = 1; gn <= 10; gn++) {
            var gtt = gn * 0.068, gqx = lpx + lvx * gtt + 0.5 * g.wind * 32 * g.windK * gtt * gtt, gqy = lpy + lvy * gtt + 0.5 * GRAV * g.grav * gtt * gtt;
            ctx.fillStyle = 'rgba(147,210,255,' + (0.72 - gn * 0.05) + ')';
            ctx.beginPath(); ctx.arc(gqx, gqy, 3.0 - gn * 0.16, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        var ringW = AIM_RING_R / es;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,224,138,' + (0.35 + 0.2 * Math.sin(g.t * 4)) + ')';
        ctx.lineWidth = 2 / es; ctx.setLineDash([7 / es, 5 / es]);
        ctx.beginPath(); ctx.arc(t0.x, t0.y - 16, ringW, 0, 6.283); ctx.stroke();
        ctx.setLineDash([]);
        if (!drag) {
          ctx.fillStyle = 'rgba(10,14,32,.68)'; roundRect(ctx, t0.x - 42, t0.y + 18, 84, 20, 10); ctx.fill();
          ctx.fillStyle = '#FFE08A'; ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('당겨서 발사', t0.x, t0.y + 28);
        }
        ctx.restore();
        if (t0.p > 0.05 && gi < 2) {   // 조준선: 짧게(앞부분 점) / 길게(땅에 닿을 때까지, 지형·바람 반영)
          if (gi === 0) {
            for (var n = 1; n <= 10; n++) {
              var tt = n * 0.068, qx = px + vx * tt + 0.5 * g.wind * 32 * g.windK * tt * tt, qy = py + vy * tt + 0.5 * GRAV * g.grav * tt * tt;
              ctx.fillStyle = 'rgba(255,248,210,' + (0.9 - n * 0.075) + ')';
              ctx.beginPath(); ctx.arc(qx, qy, 3.6 - n * 0.22, 0, 6.283); ctx.fill();
            }
          } else {
            var sx2 = px, sy2 = py, svx = vx, svy = vy, hitX = null;
            ctx.fillStyle = 'rgba(255,248,210,.85)';
            for (var st2 = 1; st2 <= 150; st2++) {
              svx += g.wind * 32 * g.windK * 0.02; svy += GRAV * g.grav * 0.02; sx2 += svx * 0.02; sy2 += svy * 0.02;
              if (st2 % 3 === 0 && st2 > 3) { ctx.beginPath(); ctx.arc(sx2, sy2, 3, 0, 6.283); ctx.fill(); }
              if (sy2 > 0 && isSolid(sx2, sy2) && st2 > 4) { hitX = [sx2, sy2]; break; }
              if (sy2 > FH + 60) break;
            }
            if (hitX) { ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2.5 / es; ctx.beginPath(); ctx.arc(hitX[0], hitX[1], 9, 0, 6.283); ctx.stroke(); }
          }
        }
        if (hasLast) {
          var lRad2 = t0.lastA * Math.PI / 180, rx2 = t0.x + Math.cos(lRad2) * 74, ry2 = t0.y - 16 - Math.sin(lRad2) * 74;
          var sideL = Math.cos(lRad2) >= 0 ? 1 : -1, lxLbl = rx2 + sideL * 44, lyLbl = Math.min(t0.y - 36, ry2 + 12);
          ctx.save();
          ctx.strokeStyle = 'rgba(147,210,255,.55)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(rx2, ry2); ctx.lineTo(lxLbl - sideL * 36, lyLbl); ctx.stroke();
          ctx.fillStyle = 'rgba(10,14,32,.84)'; roundRect(ctx, lxLbl - 36, lyLbl - 9, 72, 18, 9); ctx.fill();
          ctx.strokeStyle = 'rgba(147,210,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#93D2FF'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('이전 ' + dispAng(t0.lastA) + '°·' + Math.round(t0.lastP * 100) + '%', lxLbl, lyLbl);
          ctx.restore();
        }
      }

      // 포탄 + 궤적
      if (g.shot) {
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2.5; ctx.beginPath();
        g.trail.forEach(function (q, idx) { if (!idx) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }); ctx.stroke();
        var sh = g.shot, angS = Math.atan2(sh.vy, sh.vx);
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(angS);
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.ellipse(-7, 0, 8, 4, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.ellipse(1, 0, 8, 5, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = TCOL[sh.o % 2][0]; ctx.beginPath(); ctx.arc(3, 0, 3, 0, 6.283); ctx.fill();
        ctx.restore();
      }

      // 다단계 폭발 + 파편
      g.expl.forEach(function (e) {
        var prog = e.t / 0.55, r = e.r * (0.45 + prog * 1.45);
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = '#FFE49E'; ctx.lineWidth = 4 * (1 - prog) + 1; ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.18, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#FF7A3D'; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.65, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.32 * (1 - prog), 0, 6.283); ctx.fill();
        ctx.globalAlpha = 1;
      });
      g.parts.forEach(function (p) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      // 3. 스크린 공간 HUD
      ctx.textBaseline = 'middle';

      // 고각 포탄 화면 이탈 마커
      if (g.shot && w2sY(g.shot.y) < 16) {
        var mkX = clamp(w2sX(g.shot.x), 24, SW - 24);
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.moveTo(mkX, 54); ctx.lineTo(mkX - 8, 68); ctx.lineTo(mkX + 8, 68); ctx.closePath(); ctx.fill();
        ctx.font = '800 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.max(1, Math.round(-g.shot.y / 10)) + 'm', mkX, 82);
      }

      if (g.phase === 'intro') {
        var barIn = smoothstep(0, 0.35, g.introT) * (1 - smoothstep(2.35, INTRO_DUR, g.introT));
        var barH = Math.round(52 * barIn);
        if (barH > 0) {
          ctx.fillStyle = 'rgba(4,6,18,.9)';
          ctx.fillRect(0, 0, SW, barH);
          ctx.fillRect(0, SH - barH, SW, barH);
        }
        var cardAlpha = smoothstep(0.15, 0.5, g.introT) * (1 - smoothstep(1.85, 2.45, g.introT));
        if (cardAlpha > 0.02) {
          ctx.save(); ctx.globalAlpha = cardAlpha;
          var cw = clamp(Math.round(SW * 0.42), 340, 480), chCard = 112, cx0 = SW / 2 - cw / 2, cy0 = 66;
          ctx.fillStyle = 'rgba(10,14,32,.76)'; roundRect(ctx, cx0, cy0, cw, chCard, 20); ctx.fill();
          ctx.strokeStyle = 'rgba(255,224,138,.42)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFE08A'; ctx.font = '800 11px system-ui,sans-serif'; ctx.fillText('BATTLEFIELD BRIEFING', SW / 2, cy0 + 22);
          ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui,sans-serif'; ctx.fillText(g.map.name, SW / 2, cy0 + 52);
          ctx.fillStyle = '#CBD5E1'; ctx.font = '700 13px system-ui,sans-serif';
          var wSummary = wm.abs === 0 ? '무풍 0' : (wm.dir < 0 ? '◀ ' : '') + wm.tier + ' ' + wm.abs + (wm.dir > 0 ? ' ▶' : '');
          ctx.fillText((g.tanks.length > 2 ? 'A팀 vs B팀' : '1P vs 2P') + ' · ' + lbl(g.turn) + ' 선공 · ' + wSummary, SW / 2, cy0 + 84);
          ctx.restore();
        }
        ctx.textAlign = 'center'; ctx.font = '700 13px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.78)';
        ctx.fillText('전장 정찰 중… 클릭 또는 Space로 건너뛰기', SW / 2, SH - Math.max(24, barH / 2));
        return;
      }

      // 상단 중앙 맵 · 직관적 바람 아이콘/게이지 카드
      var cwW = Math.min(316, Math.max(230, SW - 468)), cwX = SW / 2 - cwW / 2;
      ctx.save();
      if (wm.abs >= 6) { ctx.shadowColor = wm.col; ctx.shadowBlur = 10 + 4 * Math.sin(g.t * 5); }
      ctx.fillStyle = 'rgba(10,14,32,.68)'; roundRect(ctx, cwX, 48, cwW, 68, 18); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = wm.abs >= 6 ? wm.col : 'rgba(255,255,255,.22)'; ctx.lineWidth = wm.abs >= 6 ? 1.8 : 1.1; ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center'; ctx.fillStyle = '#CBD5E1'; ctx.font = '700 11px system-ui,sans-serif'; ctx.fillText(g.map.name, SW / 2, 60);

      var bL = cwX + 28, bR = cwX + cwW - 28;
      ctx.fillStyle = wm.bg;
      ctx.beginPath(); ctx.arc(bL, 83, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bR, 83, 16, 0, Math.PI * 2); ctx.fill();
      drawWindsock(ctx, bL - (wm.abs > 0 ? wm.dir * 6 : 0), 93, 19, 0.80, effWind(), g.t, wm);
      drawWindWaveIcon(ctx, bR, 83, effWind(), g.t, wm);

      if (wm.abs === 0) {
        ctx.fillStyle = '#CBD5E1'; ctx.font = '800 16px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('무풍  0', SW / 2, 83);
      } else {
        var phaseI = Math.floor(g.t * (4 + wm.abs)), labelTxt = wm.tier + ' ' + wm.abs;
        ctx.font = '900 17px system-ui,sans-serif'; ctx.textAlign = 'center';
        var txtW = ctx.measureText(labelTxt).width, chevStep = 11, chevW = (wm.chev - 1) * chevStep + 12, gapT = 8;
        var totalW = txtW + gapT + chevW;
        var labelX = wm.dir > 0 ? SW / 2 - totalW / 2 + txtW / 2 : SW / 2 + totalW / 2 - txtW / 2;
        var chevStart = wm.dir > 0 ? SW / 2 - totalW / 2 + txtW + gapT + 6 : SW / 2 + totalW / 2 - txtW - gapT - 6;
        ctx.fillStyle = '#FFFFFF'; ctx.fillText(labelTxt, labelX, 83);
        ctx.font = '900 13px system-ui,sans-serif';
        for (var ciC = 0; ciC < wm.chev; ciC++) {
          var pulseC = (phaseI % wm.chev) === ciC ? 1 : 0.38;
          ctx.fillStyle = wm.col; ctx.globalAlpha = pulseC;
          ctx.fillText(wm.dir > 0 ? '▶' : '◀', chevStart + wm.dir * ciC * chevStep, 83);
        }
        ctx.globalAlpha = 1;
      }

      // 8칸 대칭 바람 세기 게이지
      var segW = cwW < 270 ? 6 : 8, segGap = 2, centerGap = 6, activePulse = wm.abs > 0 ? (Math.floor(g.t * (4 + wm.abs)) % wm.abs) + 1 : 0;
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(SW / 2 - 1, 100, 2, 9);
      for (var sgI = 1; sgI <= 8; sgI++) {
        var tierCol = sgI <= 2 ? '#7FE0FF' : sgI <= 5 ? '#FBBF24' : '#FB7185';
        var lxS = SW / 2 - centerGap / 2 - sgI * segW - (sgI - 1) * segGap;
        var rxS = SW / 2 + centerGap / 2 + (sgI - 1) * (segW + segGap);
        var lOn = wm.dir < 0 && sgI <= wm.abs, rOn = wm.dir > 0 && sgI <= wm.abs;
        ctx.fillStyle = lOn ? (sgI === activePulse ? '#FFFFFF' : tierCol) : 'rgba(255,255,255,.14)';
        roundRect(ctx, lxS, 102, segW, 5, 2); ctx.fill();
        ctx.fillStyle = rOn ? (sgI === activePulse ? '#FFFFFF' : tierCol) : 'rgba(255,255,255,.14)';
        roundRect(ctx, rxS, 102, segW, 5, 2); ctx.fill();
      }

      // 상단 좌우 체력·승수 카드 (팀전이면 팀원마다 한 줄씩)
      g.tanks.forEach(function (tk0, idx) {
        var tm = idx % 2, row = Math.floor(idx / 2), hx = tm === 0 ? 18 : SW - 228, hy = 48 + row * 52, big = g.tanks.length <= 2;
        ctx.fillStyle = 'rgba(10,14,32,.58)'; roundRect(ctx, hx, hy, 210, 46, 14); ctx.fill();
        ctx.strokeStyle = g.turn === idx && g.phase === 'aim' ? TCOL[tm][0] : 'rgba(255,255,255,.16)'; ctx.lineWidth = g.turn === idx ? 2 : 1; ctx.stroke();
        ctx.fillStyle = TCOL[tm][0]; ctx.font = '800 14px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(lbl(idx) + (tk0.ai ? '🤖' : '') + (big || row === 0 ? ' (' + wins[tm] + '승)' : ''), hx + 12, hy + 14);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(tk0.hp + '%', hx + 198, hy + 14);
        ctx.fillStyle = 'rgba(255,255,255,.15)'; roundRect(ctx, hx + 12, hy + 28, 186, 8, 4); ctx.fill();
        ctx.fillStyle = tk0.hp > 50 ? '#4ADE80' : tk0.hp > 25 ? '#FBBF24' : '#F87171';
        if (tk0.hp > 0) { roundRect(ctx, hx + 12, hy + 28, Math.max(8, 186 * tk0.hp / 100), 8, 4); ctx.fill(); }
      });

      // 실시간 전술 미니맵
      var mm = mmRect(), spanMin = g.mmSpan.min, spanMax = g.mmSpan.max, spanW = Math.max(1, spanMax - spanMin);
      var mmSX = mm.w / spanW, mmSY = mm.h / FH;
      ctx.save();
      roundRect(ctx, mm.x, mm.y, mm.w, mm.h, 14);
      ctx.fillStyle = 'rgba(8,12,28,.76)'; ctx.fill();
      ctx.clip();
      var mc0 = Math.floor(spanMin / CW), mc1 = Math.floor(spanMax / CW), mmKey = (g.tver || 0) + ':' + mm.w + 'x' + mm.h + ':' + spanMin + ':' + spanMax;
      if (!mmCache || mmCache.key !== mmKey) {   // 미니맵 지형은 바뀔 때만 다시 그려 캐시 (매 프레임 큰 이미지를 줄여 그리지 않음)
        if (!mmCache) mmCache = { cv: document.createElement('canvas'), key: '' };
        mmCache.cv.width = Math.max(1, Math.round(mm.w)); mmCache.cv.height = Math.max(1, Math.round(mm.h)); var mcx = mmCache.cv.getContext('2d'); mmCache.key = mmKey;
        for (var mci = mc0; mci <= mc1; mci++) { var mch = getChunk(mci); mcx.drawImage(mch.cv, PAD, 0, CW + 1, FH, (mch.x0 - spanMin) * mmSX, 0, (CW + 1) * mmSX, mm.h); }
      }
      ctx.drawImage(mmCache.cv, mm.x, mm.y, mm.w, mm.h);
      ctx.fillStyle = '#262333'; ctx.fillRect(mm.x, mm.y + (FH - BEDROCK) * mmSY, mm.w, BEDROCK * mmSY + 2);
      if (g.phase === 'aim') {
        var mmTk = g.tanks[g.turn];
        if (mmTk.lastTrail && mmTk.lastTrail.length > 1) {
          ctx.strokeStyle = 'rgba(147,210,255,.72)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath();
          mmTk.lastTrail.forEach(function (q, idx) {
            var qx = mm.x + (q[0] - spanMin) * mmSX, qy = mm.y + q[1] * mmSY;
            if (!idx) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
          });
          ctx.stroke(); ctx.setLineDash([]);
        }
        if (mmTk.lastHit) {
          var mhx = mm.x + (mmTk.lastHit.x - spanMin) * mmSX, mhy = mm.y + clamp(mmTk.lastHit.y, 4, FH) * mmSY;
          ctx.strokeStyle = '#93D2FF'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(mhx - 3, mhy - 3); ctx.lineTo(mhx + 3, mhy + 3); ctx.moveTo(mhx + 3, mhy - 3); ctx.lineTo(mhx - 3, mhy + 3); ctx.stroke();
        }
      }
      if (g.shot && g.trail.length > 1) {
        ctx.strokeStyle = 'rgba(255,224,138,.65)'; ctx.lineWidth = 1.4; ctx.beginPath();
        g.trail.forEach(function (q, idx) {
          var qx = mm.x + (q[0] - spanMin) * mmSX, qy = mm.y + q[1] * mmSY;
          if (!idx) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        });
        ctx.stroke();
        ctx.fillStyle = '#FFE08A'; ctx.beginPath();
        ctx.arc(mm.x + (g.shot.x - spanMin) * mmSX, mm.y + clamp(g.shot.y, 4, FH) * mmSY, 3.2, 0, 6.283); ctx.fill();
      }
      g.tanks.forEach(function (t, ti) {
        var txM = mm.x + (t.x - spanMin) * mmSX, tyM = mm.y + (t.y - 8) * mmSY;
        if (g.phase === 'aim' && g.turn === ti) {
          ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(txM, tyM, 6.5 + Math.sin(g.t * 6) * 1.5, 0, 6.283); ctx.stroke();
        }
        if (t.hp <= 0) return;
        ctx.fillStyle = TCOL[ti % 2][0]; ctx.beginPath(); ctx.arc(txM, tyM, 4.2, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      });
      var vx0 = mm.x + (visL + 80 - spanMin) * mmSX, vw = (SW / es) * mmSX;
      var vy0 = mm.y + (cam.y - (SH * 0.54) / es) * mmSY, vh = (SH / es) * mmSY;
      ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 1.5; ctx.strokeRect(vx0, vy0, vw, vh);
      ctx.restore();
      roundRect(ctx, mm.x, mm.y, mm.w, mm.h, 14);
      ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('🗺 미니맵', mm.x + 10, mm.y + 13);

      // 수동 시점 이동 중 "내 탱크로" 복귀 버튼
      if (g.phase === 'aim' && cam.manual) {
        var rc = recenterRect(), actT = g.tanks[g.turn], arrow = actT.x < cam.x - 160 ? '◀ ' : actT.x > cam.x + 160 ? ' ▶' : '';
        ctx.fillStyle = 'rgba(15,23,42,.86)'; roundRect(ctx, rc.x, rc.y, rc.w, rc.h, 16); ctx.fill();
        ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#FFE08A'; ctx.font = '800 13px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText((arrow === '◀ ' ? '◀ ' : '') + '🎯 내 탱크로' + (arrow === ' ▶' ? ' ▶' : ''), rc.x + rc.w / 2, rc.y + rc.h / 2);
      }

      // 드래그 슬링샷 안내선 & 이전 발사 목표 링
      if (drag && drag.mode === 'aim' && g.phase === 'aim') {
        var dt0 = g.tanks[g.turn];
        if (dt0.lastA != null && dt0.lastP != null) {
          var dMaxPull = clamp(Math.min(SW, SH) * 0.28, 140, 220), dlRad = dt0.lastA * Math.PI / 180;
          var gxD = drag.sx - Math.cos(dlRad) * (dt0.lastP * dMaxPull), gyD = drag.sy + Math.sin(dlRad) * (dt0.lastP * dMaxPull);
          ctx.save();
          ctx.strokeStyle = 'rgba(147,210,255,.7)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(drag.sx, drag.sy); ctx.lineTo(gxD, gyD); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(147,210,255,.16)'; ctx.strokeStyle = '#93D2FF'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(gxD, gyD, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#93D2FF'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('이전', gxD, gyD + 19);
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(255,224,138,.75)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(drag.sx, drag.sy); ctx.lineTo(drag.cx, drag.cy); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(drag.sx, drag.sy, 14, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(drag.cx, drag.cy, 8, 0, 6.283); ctx.fill();
      }

      if (g.phase === 'aim') {
        var tk = g.tanks[g.turn], bx = g.turn % 2 === 0 ? 40 : SW - 40 - 150, rr = moveBtnRects();
        ctx.textAlign = 'center';
        rr.forEach(function (r) {
          ctx.fillStyle = 'rgba(10,14,32,.62)'; roundRect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = '900 24px system-ui,sans-serif'; ctx.fillText(r.d < 0 ? '◀' : '▶', r.x + r.w / 2, r.y + r.h / 2);
        });
        ctx.font = '700 13px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillText('이동 ' + Math.round(tk.fuel / MOVE * 100) + '%', bx + 75, SH - 102);
        var ang = tk.a > 90 ? 180 - tk.a : tk.a; ctx.textAlign = g.turn % 2 === 0 ? 'left' : 'right'; ctx.font = '800 19px system-ui,sans-serif'; ctx.fillStyle = '#fff';
        var tx = g.turn % 2 === 0 ? 40 : SW - 40, px0 = g.turn % 2 === 0 ? 40 : SW - 40 - 220;
        ctx.fillText('각도 ' + Math.round(ang) + '° · 파워 ' + Math.round(tk.p * 100) + '%', tx, SH - 122);
        if (tk.lastA != null && tk.lastP != null) {
          ctx.fillStyle = '#93D2FF'; ctx.font = '800 12px system-ui,sans-serif';
          ctx.fillText('이전 ' + dispAng(tk.lastA) + '° · ' + Math.round(tk.lastP * 100) + '%', tx, SH - 170);
        }
        ctx.fillStyle = 'rgba(10,14,32,.55)'; roundRect(ctx, px0, SH - 154, 220, 10, 5); ctx.fill();
        ctx.fillStyle = '#FFE08A'; if (tk.p > 0.02) { roundRect(ctx, px0, SH - 154, Math.max(8, 220 * tk.p), 10, 5); ctx.fill(); }
        if (tk.lastP != null) {
          var lpxBar = px0 + 220 * tk.lastP;
          ctx.fillStyle = '#93D2FF'; ctx.fillRect(lpxBar - 1.5, SH - 157, 3, 16);
          ctx.beginPath(); ctx.moveTo(lpxBar, SH - 157); ctx.lineTo(lpxBar - 4.5, SH - 163); ctx.lineTo(lpxBar + 4.5, SH - 163); ctx.closePath(); ctx.fill();
        }
        ctx.textAlign = 'center'; ctx.font = '700 13px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.76)';
        ctx.fillText('탱크를 당겨 발사 · 빈 화면/미니맵 드래그로 시점 이동', SW / 2, SH - 16);
      }
      if (g.msgT > 0 && g.phase !== 'over') { ctx.globalAlpha = Math.min(1, g.msgT * 2); ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 14; ctx.fillText(g.msg, SW / 2, SH * 0.28); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
      if (g.phase === 'over') {
        ctx.fillStyle = 'rgba(6,8,20,.58)'; ctx.fillRect(0, 0, SW, SH);
        ctx.fillStyle = '#FFE08A'; ctx.font = '900 62px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(g.winner < 0 ? '무승부!' : '🏆 ' + teamLbl(g.winner) + ' 승리!', SW / 2, SH / 2 - 20);
        if (g.over > 1.2) { ctx.fillStyle = '#fff'; ctx.font = '700 24px system-ui,sans-serif'; ctx.fillText('화면을 눌러 다음 라운드', SW / 2, SH / 2 + 40); }
      }
    }

    function frame(now) { raf = 0; if (!alive) return; if (LITE && now - last < 30) { raf = requestAnimationFrame(frame); return; }   // 가벼운 화면: 30fps
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; update(dt); draw(); raf = requestAnimationFrame(frame); }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); cv.removeEventListener('contextmenu', blockMenu); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('resize', resize); root.remove(); chunks = Object.create(null); curF = null; if (opts.onExit) opts.onExit(); }
    function setZoom(i) { zi = i; ZOOM_AIM = ZP[i].aim; ZOOM_FLY = ZP[i].fly; ZOOM_SETTLE = ZP[i].settle; btnZ.textContent = '🔍 줌: ' + ZP[i].n; try { localStorage.setItem('fg_zoom', String(i)); } catch (e) {} if (g) cam.manual = false; }
    btnZ.addEventListener('click', function () { setZoom((zi + 1) % 3); }); btnZ.textContent = '🔍 줌: ' + ZP[zi].n;
    var modeOv = null;
    function showModes() {
      if (modeOv) return; modeOv = el('div', 'fg-modes'); var card = el('div', 'fg-modec'); card.appendChild(el('h2', null, '🎮 게임 방식을 골라요')); var row = el('div', 'fg-moder');
      MODES.forEach(function (m) { var b = el('button', 'fg-modeb' + (m.id === modeId ? ' on' : '')); b.type = 'button'; b.appendChild(el('b', null, m.n)); b.appendChild(el('small', null, m.d)); b.addEventListener('click', function () { modeId = m.id; try { localStorage.setItem('fg_mode', m.id); } catch (e) {} modeOv.remove(); modeOv = null; newGame(); }); row.appendChild(b); });
      var cl = el('button', 'gm-big out', '닫기'); cl.type = 'button'; cl.addEventListener('click', function () { modeOv.remove(); modeOv = null; });
      card.appendChild(row); card.appendChild(cl); modeOv.appendChild(card); modeOv.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); root.appendChild(modeOv);
    }
    btnM.addEventListener('click', showModes);
    btnX.addEventListener('click', close);
    btnG.textContent = '🎯 조준선: ' + GUIDES[gi]; btnG.addEventListener('click', function () { gi = (gi + 1) % 3; btnG.textContent = '🎯 조준선: ' + GUIDES[gi]; try { localStorage.setItem('fg_guide', String(gi)); } catch (e) {} });
    btnP.addEventListener('click', startReplay);
    btnR.addEventListener('click', function () { newGame(); });
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; if (sound) beep(500, 0.08, 0.04); });
    resize(); newGame(); curF = { close: close }; raf = requestAnimationFrame(frame); showModes();
    window.Game26._debugF = {
      state: function () { return g; },
      cam: function () { return cam; },
      aimTo: function (a, p) { var t = g.tanks[g.turn]; t.a = a; t.p = p; },
      fire: fire,
      skipIntro: finishIntro,
      panTo: function (x, y) { cam.manual = true; cam.tx = x; cam.ty = clampCamY(y, cam.z, -140); cam.x = cam.tx; cam.y = cam.ty; },
      wins: wins,
      explode: explode,
      isSolid: isSolid,
      setMap: function (idx) { newGame(idx); },
      setMode: function (id) { modeId = id; if (modeOv) { modeOv.remove(); modeOv = null; } newGame(); },
      maps: MAPS
    };
  }

  // ================= 게임 고르기 =================

  // ================= 기억력 테스트 (시퀀스 메모리) =================
  // 3×3 칸에서 순서대로 반짝이는 걸 기억했다가 같은 순서로 누르기. 맞출 때마다 한 칸씩 길어지고, 틀리면 끝. 5등까지 이름을 남기는 랭킹(점수 = 성공한 레벨)
  var curS = null;
  function seqGame(opts) {
    if (curS) return; opts = opts || {};
    var root = el('div', 'gm-root sq-root'), bar = el('div', 'gm-bar'), btnX = el('button', 'gm-btn', '✕ 나가기'), btnS = el('button', 'gm-btn', '🔇 소리'); btnX.type = btnS.type = 'button'; bar.appendChild(btnX); bar.appendChild(btnS);
    var info = el('div', 'sq-info', '기억력 테스트'), msg = el('div', 'sq-msg', ''), grid = el('div', 'sq-grid'), rankEl = el('div', 'cg-rank sq-rank'), tiles = [], sound = false, ac = null;
    root.appendChild(bar); root.appendChild(info); root.appendChild(msg); root.appendChild(grid); root.appendChild(rankEl); document.body.appendChild(root);
    var seq = [], level = 0, idx = 0, phase = 'idle', alive = true, timers = [], rank = [];
    function later(fn, ms) { var t = setTimeout(function () { if (alive) fn(); }, ms); timers.push(t); return t; }
    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function beep(i, d) { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), gn = ac.createGain(); o.type = 'triangle'; o.frequency.value = 262 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14][i] / 12); o.connect(gn); gn.connect(ac.destination); var t0 = ac.currentTime; gn.gain.setValueAtTime(0.08, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d / 1000); o.start(t0); o.stop(t0 + d / 1000 + 0.02); } catch (e) {} }
    for (var i = 0; i < 9; i++) (function (k) { var b = el('button', 'sq-t'); b.type = 'button'; b.addEventListener('pointerdown', function (e) { e.preventDefault(); press(k); }); tiles.push(b); grid.appendChild(b); })(i);
    function lit(k, cls, ms) { var b = tiles[k]; b.classList.add(cls || 'on'); beep(k, ms); later(function () { b.classList.remove('on', 'ok', 'bad'); }, ms); }   // 클래스만 바꿔 색을 교체(애니메이션 없이 → 가벼운 화면에서도 동작)
    function startLevel() {
      level++; idx = 0; phase = 'show'; seq.push((Math.random() * 9) | 0); info.textContent = '레벨 ' + level; msg.textContent = '잘 보세요 👀';
      var on = Math.max(260, 560 - level * 14), gap = Math.max(120, 240 - level * 6), t = 800;
      seq.forEach(function (k) { later(function () { lit(k, 'on', on); }, t); t += on + gap; });
      later(function () { phase = 'input'; msg.textContent = '같은 순서로 눌러 보세요!'; }, t);
    }
    function press(k) {
      if (phase !== 'input') return;
      if (k === seq[idx]) { lit(k, 'ok', 180); idx++; if (idx === seq.length) { phase = 'wait'; msg.textContent = '✔ 정답!'; later(startLevel, 850); } }
      else gameOver(k);
    }
    function qualifies(s) { return s > 0 && (rank.length < 20 || s > rank[19].acc); }
    function placeOf(s) { var n = 1; rank.forEach(function (r) { if (r.acc >= s) n++; }); return n; }
    function rapi(body) { return fetch('/api/rank/seq', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    function paintRank() {
      while (rankEl.firstChild) rankEl.removeChild(rankEl.firstChild);
      if (!rank.length) { rankEl.appendChild(el('div', 'cg-rt', '🏆 랭킹')); rankEl.appendChild(el('div', 'cg-rn', '첫 기록의 주인공이 되어 보세요!')); return; }
      var top1 = el('div', 'cg-top1'); top1.appendChild(el('div', 'cg-t1l', '👑 1등')); top1.appendChild(el('b', 'cg-t1n', rank[0].name)); top1.appendChild(el('div', 'cg-t1a', '레벨 ' + rank[0].acc)); rankEl.appendChild(top1);
      rank.slice(1, 10).forEach(function (r, i) { var row = el('div', 'cg-rr'); row.appendChild(el('span', 'cg-rk', String(i + 2))); row.appendChild(el('b', null, r.name)); row.appendChild(el('span', 'cg-ra', '레벨 ' + r.acc)); rankEl.appendChild(row); });
    }
    function loadRank() { rapi().then(function (j) { if (j && j.list) { rank = j.list; paintRank(); } }).catch(function () {}); }
    function askName(score) {
      var pl = placeOf(score), ov = el('div', 'cg-ask'), card = el('div', 'cg-askc'); card.appendChild(el('h2', null, pl === 1 ? '🏆 새 최고 기록 레벨 ' + score + '!' : '🏅 ' + pl + '등 기록 레벨 ' + score + '!')); card.appendChild(el('div', 'cg-asks', '이름을 써서 랭킹에 남겨요'));
      var inp = el('input', 'cg-in'); inp.type = 'text'; inp.maxLength = 10; inp.placeholder = '이름 (10자까지)'; try { inp.value = localStorage.getItem('seq_name') || ''; } catch (e) {} card.appendChild(inp);
      var chips = el('div', 'cg-chips'); card.appendChild(chips);
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (st) { var b = el('button', 'cg-chip', st.name); b.type = 'button'; b.addEventListener('click', function () { inp.value = st.name; }); chips.appendChild(b); }); }).catch(function () {});
      var m = el('div', 'cg-askm'), row = el('div', 'cg-askr'), ok = el('button', 'gm-big', '기록하기'), skip = el('button', 'gm-big out', '건너뛰기'); ok.type = skip.type = 'button';
      skip.addEventListener('click', function () { ov.remove(); });
      ok.addEventListener('click', function () {
        var nm = inp.value.trim(); if (!nm) { m.textContent = '이름을 써 주세요'; return; } ok.disabled = true;
        rapi({ name: nm, acc: score }).then(function (j) { if (j && j.list) { rank = j.list; try { localStorage.setItem('seq_name', nm); } catch (e) {} paintRank(); ov.remove(); msg.textContent = (pl === 1 ? '👑 ' : '🏅 ') + nm + ' 님이 랭킹 ' + pl + '위!'; } else { ok.disabled = false; m.textContent = j && j._st === 409 ? '그 사이에 순위 밖으로 밀려났어요' : '기록하지 못했어요. 다시 눌러 주세요'; if (j && j._st === 409) loadRank(); } }).catch(function () { ok.disabled = false; m.textContent = '연결이 불안정해요'; });
      });
      row.appendChild(ok); row.appendChild(skip); card.appendChild(m); card.appendChild(row); ov.appendChild(card); ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); root.appendChild(ov); later(function () { try { inp.focus(); } catch (e) {} }, 100);
    }
    function gameOver(wrongK) {
      phase = 'over'; var score = level - 1; var want = seq[idx];
      lit(wrongK, 'bad', 700); for (var r = 0; r < 2; r++) (function (n) { later(function () { tiles[want].classList.add('ok'); later(function () { tiles[want].classList.remove('ok'); }, 300); }, 400 + n * 700); })(r);
      info.textContent = '레벨 ' + level + ' 에서 틀렸어요'; msg.textContent = score > 0 ? '성공한 레벨: ' + score + (qualifies(score) ? '  ⭐ 랭킹 기록!' : '') : '다시 도전해 보세요!';
      var endBox = el('div', 'gm-end'), again = el('button', 'gm-big', '🔁 다시 하기'), exit = el('button', 'gm-big out', '🚪 게임 나가기'); again.type = exit.type = 'button';
      again.addEventListener('click', function () { endBox.remove(); seq = []; level = 0; startLevel(); }); exit.addEventListener('click', close); endBox.appendChild(again); endBox.appendChild(exit); root.appendChild(endBox);
      if (qualifies(score)) later(function () { askName(score); }, 1500);
    }
    function close() { if (!alive) return; alive = false; timers.forEach(clearTimeout); root.remove(); curS = null; if (opts.onExit) opts.onExit(); }
    btnX.addEventListener('click', close);
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? '🔊 소리' : '🔇 소리'; beep(4, 150); });
    curS = { close: close }; paintRank(); loadRank(); info.textContent = '기억력 테스트'; msg.textContent = '곧 시작해요!'; later(startLevel, 900);
  }


  // ================= 벽돌깨기 =================
  // 마우스·손가락으로 패들을 움직여 공을 튕겨 벽돌을 깨요. 아이템(W 넓은 패들 / M 공 3개 / S 느린 공 / F 관통공 / ♥ 목숨), 레벨이 오를수록 빨라지고, 점수는 5등까지 이름을 남겨요.
  var curB = null;
  function brickGame(opts) {
    if (curB) return; opts = opts || {};
    var LITE = !!window.KS_LITE;
    var root = el('div', 'gm-root bk-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar'), btnX = el('button', 'gm-btn', '✕ 나가기'), btnP = el('button', 'gm-btn', '⏸ 일시정지'), btnS = el('button', 'gm-btn', '🔇 소리'), btnR = el('button', 'gm-btn', '🔁 다시'); [btnX, btnP, btnS, btnR].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    root.appendChild(cv); root.appendChild(bar); document.body.appendChild(root);
    var W = 800, H = 600, SW = 0, SH = 0, SC = 1, OX = 0, OY = 0, DPR = LITE ? 1 : Math.min(1.5, window.devicePixelRatio || 1), alive = true, raf = 0, last = 0, sound = false, ac = null, rank = [], timers = [];
    var COLS = 96, MAX_ROWS = 58, BW = 7, BH = 5, BG = 1, CW = BW + BG, CH = BH + BG;
    var BX0 = Math.floor((W - (COLS * CW - BG)) / 2), BY0 = 58, PY = H - 36, PH = 14, BR = 5.5;
    var st = null, keys = {}, stars = [], MAXP = LITE ? 65 : 140, MAX_BALLS = LITE ? 120 : 220, lastBeepAt = 0;
    var brickCv = document.createElement('canvas'); brickCv.width = W; brickCv.height = H; var brickCtx = brickCv.getContext('2d');
    var PAL = ['#ff4d6d', '#ff758f', '#ff8547', '#ffa62b', '#ffd166', '#aacc00', '#52b788', '#2ec4b6', '#38bdf8', '#4cc9f0', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6'];
    for (var si = 0; si < 46; si++) stars.push([Math.random() * W, Math.random() * H, 0.5 + Math.random() * 1.5, Math.random() * 6.28]);
    function later(fn, ms) { var t = setTimeout(function () { if (alive) fn(); }, ms); timers.push(t); }
    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function beep(f, d, v, type) {
      if (!sound) return;
      var now = performance.now(); if (now - lastBeepAt < 28) return; lastBeepAt = now;
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), gn = ac.createGain(); o.type = type || 'triangle'; o.frequency.value = f; o.connect(gn); gn.connect(ac.destination); var t0 = ac.currentTime; gn.gain.setValueAtTime(v || 0.05, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.start(t0); o.stop(t0 + d + 0.02); } catch (e) {}
    }
    function chord(fs) { fs.forEach(function (f, i) { later(function () { lastBeepAt = 0; beep(f, 0.18, 0.05); }, i * 90); }); }
    function paintCell(r, c, grid) {
      var x = BX0 + c * CW, y = BY0 + r * CH, idx = r * COLS + c, hp = grid.hp[idx];
      if (!hp) { brickCtx.clearRect(x, y, BW, BH); return; }
      var kd = grid.kind[idx], mx = grid.maxHp[idx];
      brickCtx.fillStyle = kd === 2 ? '#fb923c' : kd === 1 ? '#2dd4bf' : mx > 1 ? (hp > 1 ? '#94a3b8' : '#64748b') : PAL[grid.col[idx]];
      brickCtx.fillRect(x, y, BW, BH);
      brickCtx.fillStyle = 'rgba(255,255,255,.28)';
      brickCtx.fillRect(x, y, BW, 1);
    }
    function buildLevel(L) {
      var rows = Math.min(54 + (L - 1), MAX_ROWS), pat = (L - 1) % 5, len = COLS * rows;
      var hp = new Uint8Array(len), maxHp = new Uint8Array(len), kind = new Uint8Array(len), col = new Uint8Array(len), left = 0;
      brickCtx.clearRect(0, 0, W, H);
      for (var r = 0; r < rows; r++) for (var c = 0; c < COLS; c++) {
        var skip = false;
        if (pat === 2 && Math.abs(c - 47.5) + Math.abs(r - rows / 2) < 9.5) skip = true;           // 중앙 다이아몬드 컷아웃 (>5030개)
        else if (pat === 3 && ((c >= 28 && c <= 29) || (c >= 66 && c <= 67))) skip = true;          // 좁은 쌍둥이 통로 (>5060개)
        if (skip) continue;
        var idx = r * COLS + c;
        var isArmor = (L >= 2 && (r < Math.min(8, (L - 1) * 3) || (pat === 4 && (r + c) % 11 === 0)));
        var h = isArmor ? 2 : 1;
        var rng = Math.random(), kd = rng < 0.012 ? 1 : rng < 0.019 ? 2 : 0;
        if (kd !== 0) h = 1;
        hp[idx] = h; maxHp[idx] = h; kind[idx] = kd;
        col[idx] = pat === 1 ? ((r + c) >> 2) % PAL.length : ((Math.floor(r / 3) + Math.floor(c / 6)) % PAL.length);
        left++;
      }
      var grid = { rows: rows, hp: hp, maxHp: maxHp, kind: kind, col: col, left: left };
      for (var r2 = 0; r2 < rows; r2++) for (var c2 = 0; c2 < COLS; c2++) {
        if (hp[r2 * COLS + c2]) paintCell(r2, c2, grid);
      }
      return grid;
    }
    function newGame() {
      var g = buildLevel(1);
      st = { score: 0, shown: 0, lives: 3, level: 1, rows: g.rows, hp: g.hp, maxHp: g.maxHp, kind: g.kind, col: g.col, left: g.left, balls: [], items: [], lasers: [], rings: [], parts: [], pops: [], paddle: { x: W / 2, w: 124, wide: 0, flash: 0 }, slow: 0, fire: 0, laser: 0, laserCd: 0, shield: 0, msg: '화면을 눌러 공을 쏘세요!', msgT: 99, over: false, combo: 0, tx: W / 2, t: 0, askOpen: false, paused: false, shake: 0, banner: 1.6, hits: 0, best: 0 };
      resetBall();
    }
    function ballSpeed() { return (390 + 24 * (st.level - 1)) * (1 + Math.min(0.42, Math.floor(st.hits / 40) * 0.025)) * (st.slow > 0 ? 0.72 : 1); }
    function resetBall() { st.balls = [{ x: st.paddle.x, y: PY - BR - 1, vx: 0, vy: 0, stuck: true, trail: [] }]; st.combo = 0; }
    function launch() { st.balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = (Math.random() * 0.5 - 0.25), sp = ballSpeed(); b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; beep(520, 0.07, 0.05); } }); if (st.msgT > 0 && !st.over) st.msg = ''; }
    function say(t, s) { st.msg = t; st.msgT = s || 1.6; }
    function spawnParts(x, y, hue, n) { n = LITE ? Math.ceil(n * 0.6) : n; for (var i = 0; i < n && st.parts.length < MAXP; i++) { var a = Math.random() * 6.283, sp = 60 + Math.random() * 220; st.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, life: 0.45 + Math.random() * 0.35, max: 0.8, hue: hue, s: 2 + Math.random() * 2 }); } }
    function pop(x, y, text, color) { if (st.pops.length < 14) st.pops.push({ x: x, y: y, text: text, life: 0.85, color: color || '#fff' }); }
    function dropItem(bx, by) {
      if (st.items.length >= 18 || Math.random() > 0.025) return;
      var r = Math.random(), k = r < 0.26 ? 'M' : r < 0.44 ? 'B' : r < 0.58 ? 'W' : r < 0.72 ? 'Z' : r < 0.84 ? 'G' : r < 0.94 ? 'F' : 'L';
      st.items.push({ x: bx, y: by, k: k, vy: 155 });
    }
    function spawnBall(x, y, angle) {
      if (st.balls.length >= MAX_BALLS) return;
      var sp = ballSpeed();
      st.balls.push({ x: x, y: y, vx: Math.sin(angle) * sp, vy: -Math.cos(angle) * sp, stuck: false, trail: [] });
    }
    function applyItem(k) {
      if (k === 'W') { st.paddle.wide = 14; st.paddle.w = 190; say('넓은 패들!'); }
      else if (k === 'Z') { st.laser = 8; st.laserCd = 0; say('⚡ 듀얼 레이저! 8초'); }
      else if (k === 'G') { st.shield = 10; say('🛡 바닥 보호막! 10초'); }
      else if (k === 'F') { st.fire = 7; say('🔥 관통 파이어볼! 7초'); }
      else if (k === 'L') { st.lives = Math.min(6, st.lives + 1); say('♥ 목숨 +1'); }
      else if (k === 'B') {
        for (var i = -1; i <= 1; i++) spawnBall(st.paddle.x + i * 10, PY - BR - 2, i * 0.38);
        say('🚀 공 +3 추가 발사!');
      }
      else if (k === 'M') {
        var cur = st.balls.filter(function (b) { return !b.stuck; });
        if (!cur.length) { spawnBall(st.paddle.x, PY - BR - 2, -0.35); spawnBall(st.paddle.x, PY - BR - 2, 0.35); }
        else cur.forEach(function (src) {
          var sp = Math.hypot(src.vx, src.vy) || ballSpeed(), baseA = Math.atan2(src.vx, -src.vy);
          for (var j = -1; j <= 1; j += 2) {
            if (st.balls.length >= MAX_BALLS) break;
            var a = baseA + j * 0.42;
            st.balls.push({ x: src.x, y: src.y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, stuck: false, trail: [] });
          }
        });
        say('💥 전체 공 ×3 분열! (' + st.balls.length + '개)');
      }
      st.paddle.flash = 0.3; beep(660, 0.12, 0.05); chord([660, 880]);
    }
    function fixAngle(b) {   // 공이 거의 수평으로만 날아다니는 걸 막음
      var sp = Math.hypot(b.vx, b.vy) || 1, minV = sp * 0.32; if (Math.abs(b.vy) < minV) { var sgn = b.vy < 0 ? -1 : 1; b.vy = sgn * minV; var vx = Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy)); b.vx = (b.vx < 0 ? -1 : 1) * vx; }
    }
    function destroyCell(r, c) {
      if (r < 0 || r >= st.rows || c < 0 || c >= COLS) return;
      var idx = r * COLS + c;
      if (!st.hp[idx]) return;
      var kd = st.kind[idx], mx = st.maxHp[idx], hue = st.col[idx] * 22;
      st.hp[idx] = 0; st.left--;
      brickCtx.clearRect(BX0 + c * CW, BY0 + r * CH, BW, BH);
      st.combo++; st.hits++;
      var mul = Math.min(8, 1 + Math.floor(st.combo / 8)), gain = 10 * mul; st.score += gain;
      var bx = BX0 + c * CW + BW / 2, by = BY0 + r * CH + BH / 2;
      if (st.parts.length < MAXP && Math.random() < (st.balls.length > 20 ? 0.25 : 0.7)) {
        spawnParts(bx, by, kd === 2 ? 14 : kd === 1 ? 185 : mx > 1 ? 215 : hue, 4);
      }
      if (mul > 1 && st.combo % 30 === 0) pop(W / 2, H * 0.45, 'COMBO x' + mul, '#FFD27A');
      if (kd === 1) {
        for (var m = 0; m < 2; m++) spawnBall(bx, by, (m === 0 ? -0.45 : 0.45) + (Math.random() - 0.5) * 0.25);
        pop(bx, by - 6, '💎 +2', '#5eead4');
      } else if (kd === 2) {
        if (st.rings.length < 10) st.rings.push({ x: bx, y: by, r: 8, max: 68, life: 0.32 });
        st.shake = Math.min(8, st.shake + 2.8);
        beep(130, 0.14, 0.05, 'sawtooth');
        pop(bx, by - 6, '💣 BOOM!', '#FF8A3D');
        var rMin = Math.max(0, r - 9), rMax = Math.min(st.rows - 1, r + 9);
        var cMin = Math.max(0, c - 7), cMax = Math.min(COLS - 1, c + 7);
        for (var rr = rMin; rr <= rMax; rr++) for (var cc = cMin; cc <= cMax; cc++) {
          var dx = (BX0 + cc * CW + BW / 2) - bx, dy = (BY0 + rr * CH + BH / 2) - by;
          if (dx * dx + dy * dy <= 52 * 52) destroyCell(rr, cc);
        }
      } else {
        dropItem(bx, by);
      }
    }
    function hitGrid(ball) {
      var c0 = Math.max(0, Math.floor((ball.x - BR - BX0) / CW)), c1 = Math.min(COLS - 1, Math.floor((ball.x + BR - BX0) / CW));
      var r0 = Math.max(0, Math.floor((ball.y - BR - BY0) / CH)), r1 = Math.min(st.rows - 1, Math.floor((ball.y + BR - BY0) / CH));
      var any = false;
      for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
        var idx = r * COLS + c;
        if (!st.hp[idx]) continue;
        var rx = BX0 + c * CW, ry = BY0 + r * CH;
        var cx = Math.max(rx, Math.min(ball.x, rx + BW)), cy = Math.max(ry, Math.min(ball.y, ry + BH));
        var dx = ball.x - cx, dy = ball.y - cy;
        if (dx * dx + dy * dy > BR * BR) continue;
        if (st.fire <= 0) {
          var ox = (BW / 2 + BR) - Math.abs(ball.x - (rx + BW / 2)), oy = (BH / 2 + BR) - Math.abs(ball.y - (ry + BH / 2));
          if (ox < oy) ball.vx = Math.abs(ball.vx) * (ball.x < rx + BW / 2 ? -1 : 1);
          else ball.vy = Math.abs(ball.vy) * (ball.y < ry + BH / 2 ? -1 : 1);
          fixAngle(ball);
        }
        st.hp[idx] = st.fire > 0 ? 0 : st.hp[idx] - 1;
        beep(300 + (r % 12) * 35 + Math.min(240, st.combo * 3), 0.04, 0.035);
        if (st.hp[idx] <= 0) {
          st.hp[idx] = 1; // let destroyCell decrement cleanly
          destroyCell(r, c);
        } else {
          paintCell(r, c, st);
          st.combo++; st.hits++; st.score += 5;
        }
        any = true;
        if (st.fire <= 0) return true;
      }
      return any;
    }
    function update(dt) {
      st.t += dt; if (st.msgT > 0 && st.msgT < 90) st.msgT -= dt; if (st.banner > 0) st.banner -= dt; st.shake = Math.max(0, st.shake - dt * 14);
      st.shown += (st.score - st.shown) * Math.min(1, dt * 10);
      var pd = st.paddle; if (pd.flash > 0) pd.flash -= dt;
      if (keys.arrowleft || keys.a) st.tx -= 560 * dt; if (keys.arrowright || keys.d) st.tx += 560 * dt;
      st.tx = Math.max(pd.w / 2, Math.min(W - pd.w / 2, st.tx)); pd.x += (st.tx - pd.x) * Math.min(1, dt * 24); pd.x = Math.max(pd.w / 2, Math.min(W - pd.w / 2, pd.x));
      if (pd.wide > 0) { pd.wide -= dt; if (pd.wide <= 0) pd.w = 124; } if (st.slow > 0) st.slow -= dt; if (st.fire > 0) st.fire -= dt; if (st.shield > 0) st.shield -= dt;
      if (st.laser > 0) {
        st.laser -= dt; st.laserCd -= dt;
        if (st.laserCd <= 0 && !st.over) {
          st.laserCd = 0.16;
          st.lasers.push({ x: pd.x - pd.w * 0.36, y: PY - 8 }, { x: pd.x + pd.w * 0.36, y: PY - 8 });
          beep(780, 0.03, 0.025);
        }
      }
      for (var li = st.lasers.length - 1; li >= 0; li--) {
        var lz = st.lasers[li]; lz.y -= 700 * dt;
        var lhit = false;
        var lc = Math.floor((lz.x - BX0) / CW), lr = Math.floor((lz.y - BY0) / CH);
        if (lc >= 0 && lc < COLS && lr >= 0 && lr < st.rows && st.hp[lr * COLS + lc]) {
          var lidx = lr * COLS + lc;
          st.hp[lidx]--;
          if (st.hp[lidx] <= 0) { st.hp[lidx] = 1; destroyCell(lr, lc); }
          else paintCell(lr, lc, st);
          lhit = true;
        }
        if (lhit || lz.y < 42) st.lasers.splice(li, 1);
      }
      for (var ri = st.rings.length - 1; ri >= 0; ri--) { var rg = st.rings[ri]; rg.life -= dt; rg.r += (rg.max - rg.r) * Math.min(1, dt * 12); if (rg.life <= 0) st.rings.splice(ri, 1); }
      for (var pi = st.parts.length - 1; pi >= 0; pi--) { var p = st.parts[pi]; p.life -= dt; if (p.life <= 0) { st.parts.splice(pi, 1); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (var qi = st.pops.length - 1; qi >= 0; qi--) { var q = st.pops[qi]; q.life -= dt; q.y -= 30 * dt; if (q.life <= 0) st.pops.splice(qi, 1); }
      if (st.over) return;
      for (var bi = st.balls.length - 1; bi >= 0; bi--) {
        var b = st.balls[bi];
        if (b.stuck) { b.x = pd.x; b.y = PY - BR - 1; continue; }
        if (!LITE && st.balls.length <= 16) { b.trail.push([b.x, b.y]); if (b.trail.length > 7) b.trail.shift(); } else if (b.trail.length) b.trail.length = 0;
        var sp = Math.hypot(b.vx, b.vy), tgt = ballSpeed(); if (sp > 0 && Math.abs(sp - tgt) > 2) { var k0 = 1 + (tgt / sp - 1) * Math.min(1, dt * 3); b.vx *= k0; b.vy *= k0; sp = Math.hypot(b.vx, b.vy); }
        var steps = Math.max(1, Math.ceil(sp * dt / 4.5)), h = dt / steps;
        for (var s = 0; s < steps; s++) {
          b.x += b.vx * h; b.y += b.vy * h;
          if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); beep(200, 0.03, 0.03); } else if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); beep(200, 0.03, 0.03); }
          if (b.y < BR + 42) { b.y = BR + 42; b.vy = Math.abs(b.vy); fixAngle(b); beep(220, 0.03, 0.03); }
          if (st.shield > 0 && b.vy > 0 && b.y + BR >= H - 8) { b.y = H - 8 - BR; b.vy = -Math.abs(b.vy); fixAngle(b); beep(290, 0.04, 0.03); }
          if (b.vy > 0 && b.y + BR >= PY && b.y - BR <= PY + PH && b.x >= pd.x - pd.w / 2 - 4 && b.x <= pd.x + pd.w / 2 + 4) {
            var rel = Math.max(-1, Math.min(1, (b.x - pd.x) / (pd.w / 2))), a = rel * 1.05, spd = Math.max(tgt, Math.min(tgt * 1.3, sp));
            b.vx = Math.sin(a) * spd; b.vy = -Math.cos(a) * spd; b.y = PY - BR; st.combo = 0; pd.flash = 0.18; spawnParts(b.x, PY, 215, 3); beep(250, 0.06, 0.05);
          }
          if (hitGrid(b) && st.fire <= 0) break;
        }
        if (b.y > H + 30) st.balls.splice(bi, 1);
      }
      for (var ii = st.items.length - 1; ii >= 0; ii--) {
        var it = st.items[ii]; it.y += it.vy * dt;
        if (it.y >= PY - 8 && it.y <= PY + PH + 10 && it.x >= pd.x - pd.w / 2 - 12 && it.x <= pd.x + pd.w / 2 + 12) { applyItem(it.k); st.items.splice(ii, 1); }
        else if (it.y > H + 20) st.items.splice(ii, 1);
      }
      if (!st.balls.length) {
        st.lives--; beep(140, 0.3, 0.07); st.shake = 6; st.combo = 0;
        if (st.lives <= 0) { st.over = true; gameOver(); } else { st.items = []; resetBall(); say('♥ ' + st.lives + ' 남았어요 · 화면을 눌러 다시 쏘세요', 99); }
      }
      if (st.left <= 0 && !st.over) {
        st.level++; st.score += 500 + st.lives * 50;
        var g = buildLevel(st.level);
        st.rows = g.rows; st.hp = g.hp; st.maxHp = g.maxHp; st.kind = g.kind; st.col = g.col; st.left = g.left;
        st.items = []; st.banner = 1.8; resetBall(); say('🎉 레벨 클리어! 화면을 눌러 시작', 99); chord([523, 659, 784, 1046]);
      }
    }
    // ---- 랭킹 (5등까지 이름 기록) ----
    function rapi(body) { return fetch('/api/rank/brick', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    function loadRank() { rapi().then(function (j) { if (j && j.list) rank = j.list; }).catch(function () {}); }
    function qualifies(sc) { return sc > 0 && (rank.length < 20 || sc > rank[19].acc); }
    function placeOf(sc) { var n = 1; rank.forEach(function (r) { if (r.acc >= sc) n++; }); return n; }
    function askName(sc) {
      var pl = placeOf(sc), ov = el('div', 'cg-ask'), card = el('div', 'cg-askc'); card.appendChild(el('h2', null, pl === 1 ? '🏆 새 최고 기록 ' + sc + '점!' : '🏅 ' + pl + '등 기록 ' + sc + '점!')); card.appendChild(el('div', 'cg-asks', '이름을 써서 랭킹에 남겨요'));
      var inp = el('input', 'cg-in'); inp.type = 'text'; inp.maxLength = 10; inp.placeholder = '이름 (10자까지)'; try { inp.value = localStorage.getItem('brick_name') || ''; } catch (e) {} card.appendChild(inp);
      var chips = el('div', 'cg-chips'); card.appendChild(chips);
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (s0) { var b = el('button', 'cg-chip', s0.name); b.type = 'button'; b.addEventListener('click', function () { inp.value = s0.name; }); chips.appendChild(b); }); }).catch(function () {});
      var m = el('div', 'cg-askm'), row = el('div', 'cg-askr'), ok = el('button', 'gm-big', '기록하기'), skip = el('button', 'gm-big out', '건너뛰기'); ok.type = skip.type = 'button';
      skip.addEventListener('click', function () { ov.remove(); st.askOpen = false; });
      ok.addEventListener('click', function () {
        var nm = inp.value.trim(); if (!nm) { m.textContent = '이름을 써 주세요'; return; } ok.disabled = true;
        rapi({ name: nm, acc: sc }).then(function (j) { if (j && j.list) { rank = j.list; try { localStorage.setItem('brick_name', nm); } catch (e) {} ov.remove(); st.askOpen = false; say((pl === 1 ? '👑 ' : '🏅 ') + nm + ' 님이 랭킹 ' + pl + '위!', 6); } else { ok.disabled = false; m.textContent = j && j._st === 409 ? '그 사이에 순위 밖으로 밀려났어요' : '기록하지 못했어요'; if (j && j._st === 409) loadRank(); } }).catch(function () { ok.disabled = false; m.textContent = '연결이 불안정해요'; });
      });
      row.appendChild(ok); row.appendChild(skip); card.appendChild(m); card.appendChild(row); ov.appendChild(card); ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); root.appendChild(ov); st.askOpen = true; later(function () { try { inp.focus(); } catch (e) {} }, 100);
    }
    function gameOver() { say('게임 오버! ' + st.score + '점', 99); chord([392, 330, 262]); if (qualifies(st.score)) later(function () { askName(st.score); }, 900); }
    // ---- 그리기 ----
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    var bgC = null, bgLevel = 0;
    function bgCanvas() {
      var hue = 230 + ((st.level - 1) * 28) % 120; if (bgC && bgLevel === st.level) return bgC; bgLevel = st.level; bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H; var x = bgC.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'hsl(' + hue + ',55%,12%)'); g.addColorStop(1, 'hsl(' + (hue + 40) + ',50%,9%)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      var gl = x.createRadialGradient(W / 2, H * 0.1, 0, W / 2, H * 0.1, H * 0.9); gl.addColorStop(0, 'hsla(' + hue + ',80%,50%,.22)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H); return bgC;
    }
    function heart(x, y, sz, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + sz * 0.35); ctx.bezierCurveTo(x - sz * 0.6, y - sz * 0.2, x - sz * 0.5, y - sz * 0.75, x, y - sz * 0.35); ctx.bezierCurveTo(x + sz * 0.5, y - sz * 0.75, x + sz * 0.6, y - sz * 0.2, x, y + sz * 0.35); ctx.fill(); }
    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#05071a'; ctx.fillRect(0, 0, SW, SH);
      ctx.save(); ctx.translate(OX, OY); ctx.scale(SC, SC);
      if (st.shake > 0.2) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      ctx.drawImage(bgCanvas(), 0, 0);
      stars.forEach(function (s0) { ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(st.t * 0.8 + s0[3])); ctx.fillStyle = '#fff'; ctx.fillRect(s0[0], s0[1], s0[2], s0[2]); }); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(8,10,30,.6)'; ctx.fillRect(0, 0, W, 42); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 42, W, 1.5);
      // 5,000+ 벽돌 오프스크린 캔버스 일괄 합성 (60fps 유지)
      ctx.drawImage(brickCv, 0, 0);
      // 바닥 보호막 & 레이저 & 폭발 링
      if (st.shield > 0) { ctx.fillStyle = 'rgba(79,209,161,.85)'; ctx.fillRect(0, H - 8, W, 6); }
      st.lasers.forEach(function (lz) { ctx.fillStyle = '#FFE066'; ctx.fillRect(lz.x - 2, lz.y - 12, 4, 14); });
      st.rings.forEach(function (rg) { ctx.globalAlpha = Math.max(0, rg.life / 0.32); ctx.strokeStyle = '#FF9F43'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, 6.283); ctx.stroke(); }); ctx.globalAlpha = 1;
      // 아이템 캡슐
      var heavy = LITE || st.balls.length > 8;
      st.items.forEach(function (it) { var col = it.k === 'L' ? '#FF7C9C' : it.k === 'M' ? '#7AA2FF' : it.k === 'B' ? '#5EEAD4' : it.k === 'Z' ? '#FFE066' : it.k === 'G' ? '#4FD1A1' : it.k === 'F' ? '#FF8A3D' : '#F0BA5C'; ctx.shadowColor = col; ctx.shadowBlur = heavy ? 0 : 12; ctx.fillStyle = col; rr(it.x - 18, it.y - 12, 36, 24, 12); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#10122B'; ctx.font = '900 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.k === 'L' ? '♥' : it.k === 'F' ? '🔥' : it.k === 'Z' ? '⚡' : it.k === 'G' ? '🛡' : it.k === 'B' ? '+3' : it.k === 'M' ? '×3' : it.k, it.x, it.y + 1); });
      // 패들
      var pd = st.paddle, pg = ctx.createLinearGradient(0, PY, 0, PY + PH); pg.addColorStop(0, pd.wide > 0 ? '#FFE9A8' : '#FFFFFF'); pg.addColorStop(1, pd.wide > 0 ? '#F0BA5C' : '#9AA8D8');
      if (!heavy && pd.flash > 0) { ctx.shadowColor = '#9fb6ff'; ctx.shadowBlur = 18; } ctx.fillStyle = pg; rr(pd.x - pd.w / 2, PY, pd.w, PH, 7); ctx.fill(); ctx.shadowBlur = 0;
      // 공 (꼬리 + 빛)
      st.balls.forEach(function (b) {
        if (!heavy) b.trail.forEach(function (t, i) { ctx.globalAlpha = (i + 1) / b.trail.length * 0.28; ctx.fillStyle = st.fire > 0 ? '#FF8A3D' : '#bcd0ff'; ctx.beginPath(); ctx.arc(t[0], t[1], BR * (0.4 + 0.5 * i / b.trail.length), 0, 6.283); ctx.fill(); }); ctx.globalAlpha = 1;
        if (!heavy) { ctx.shadowColor = st.fire > 0 ? '#FF6A1A' : '#9fb6ff'; ctx.shadowBlur = 14; } ctx.fillStyle = st.fire > 0 ? '#FFB36A' : '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      });
      // 파편 · 점수 팝업
      st.parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = 'hsl(' + p.hue + ',80%,62%)'; ctx.fillRect(p.x, p.y, p.s, p.s); }); ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; st.pops.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.life * 2); ctx.fillStyle = q.color; ctx.font = '900 ' + (q.text.indexOf('COMBO') === 0 ? 34 : 18) + 'px system-ui,sans-serif'; ctx.fillText(q.text, q.x, q.y); }); ctx.globalAlpha = 1;
      // HUD
      ctx.fillStyle = '#EAEEFB'; ctx.font = '800 20px system-ui,sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText('점수 ' + Math.round(st.shown), 16, 22); ctx.fillText('레벨 ' + st.level, 175, 22);
      ctx.fillStyle = st.balls.length >= 10 ? '#FFE066' : '#A9B6E0'; ctx.fillText('⚽ ×' + st.balls.length, 265, 22);
      ctx.fillStyle = '#5EEAD4'; ctx.fillText('🧱 ' + st.left, 365, 22);
      for (var li = 0; li < st.lives; li++) heart(W - 28 - li * 28, 22, 20, '#FF7C9C');
      if (rank[0]) { ctx.textAlign = 'right'; ctx.fillStyle = '#F0BA5C'; ctx.font = '700 14px system-ui,sans-serif'; ctx.fillText('🏆 ' + rank[0].name + ' ' + rank[0].acc, W - 16, 51); }
      var ey = 64; [['W', st.paddle.wide, 14, '#F0BA5C'], ['⚡', st.laser, 8, '#FFE066'], ['🛡', st.shield, 10, '#4FD1A1'], ['🔥', st.fire, 7, '#FF8A3D']].forEach(function (e) { if (e[1] > 0) { ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(16, ey, 90, 8, 4); ctx.fill(); ctx.fillStyle = e[3]; rr(16, ey, 90 * Math.max(0, e[1] / e[2]), 8, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 12px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(e[0], 112, ey + 5); ey += 14; } });
      if (st.combo >= 4) { ctx.textAlign = 'left'; ctx.fillStyle = '#FFD27A'; ctx.font = '800 16px system-ui,sans-serif'; ctx.fillText('콤보 ' + st.combo, 16, H - 10); }
      if (st.banner > 0 && !st.over) { var ba = Math.min(1, st.banner * 1.5); ctx.globalAlpha = ba; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(54 + (1 - ba) * 10) + 'px system-ui,sans-serif'; ctx.fillText('LEVEL ' + st.level, W / 2, H * 0.42); ctx.globalAlpha = 1; }
      if (st.msg && (st.msgT > 0 || st.over) && !st.paused) { ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '900 32px system-ui,sans-serif'; ctx.fillText(st.msg, W / 2, H * 0.6); }
      if (st.over && !st.askOpen) { ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '700 22px system-ui,sans-serif'; ctx.fillText('위쪽 🔁 다시 버튼으로 새 게임', W / 2, H * 0.6 + 44); }
      if (st.paused) { ctx.fillStyle = 'rgba(5,7,26,.62)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 46px system-ui,sans-serif'; ctx.fillText('⏸ 일시정지', W / 2, H * 0.46); ctx.font = '700 22px system-ui,sans-serif'; ctx.fillText('화면을 누르면 계속해요', W / 2, H * 0.46 + 46); }
      ctx.restore();
    }
    function setPause(p) { if (!st || st.over) return; st.paused = p; btnP.textContent = p ? '▶ 계속' : '⏸ 일시정지'; }
    function frame(now) { raf = requestAnimationFrame(frame); var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; if (!st) return; if (!st.paused) update(dt); draw(); }
    function resize() { SW = window.innerWidth; SH = window.innerHeight; cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR); cv.style.width = SW + 'px'; cv.style.height = SH + 'px'; SC = Math.min(SW / W, (SH - 8) / H); OX = (SW - W * SC) / 2; OY = (SH - H * SC) / 2; }
    function px(e) { return (e.clientX - OX) / SC; }
    function down(e) { if (!st || st.askOpen) return; st.tx = px(e); if (st.paused) { setPause(false); return; } if (st.over) return; launch(); }
    function mv(e) { if (!st || st.askOpen || st.paused) return; st.tx = px(e); }
    function kd(e) { var k = e.key.toLowerCase(); if (k === 'escape') { close(); return; } keys[k] = true; if (k === 'p') { setPause(!st.paused); return; } if (k === ' ' && st && !st.over) { e.preventDefault(); if (st.paused) setPause(false); else launch(); } }
    function ku(e) { keys[e.key.toLowerCase()] = false; }
    function vis() { if (document.hidden) setPause(true); }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', resize); root.remove(); curB = null; if (opts.onExit) opts.onExit(); }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', mv); document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); document.addEventListener('visibilitychange', vis); window.addEventListener('resize', resize);
    btnX.addEventListener('click', close); btnP.addEventListener('click', function () { setPause(!st.paused); }); btnR.addEventListener('click', function () { var o = root.querySelector('.cg-ask'); if (o) o.remove(); newGame(); btnP.textContent = '⏸ 일시정지'; });
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? '🔊 소리' : '🔇 소리'; beep(500, 0.08, 0.05); });
    resize(); newGame(); loadRank(); curB = { close: close }; raf = requestAnimationFrame(frame);
    window.Game26._debugB = { state: function () { return st; }, launch: launch, setX: function (x) { st.tx = x; }, kill: function () { st.lives = 1; st.balls = []; }, give: applyItem, pause: setPause, W: W };
  }

  // ================= 스와이프 벽돌깨기 =================
  // 화면을 눌러 끌어서(스와이프) 방향을 잡고 놓으면 공이 줄줄이 발사돼요. 벽돌의 숫자만큼 맞혀야 부서지고, 한 판이 끝날 때마다 벽돌이 한 줄씩 내려와요.
  // 벽돌이 맨 아래까지 닿으면 끝! 초록 ＋ 를 먹으면 공이 늘고, 💣 은 주변을 터뜨려요. 라운드 기록은 20등까지 이름과 함께 남겨요.
  var curW = null;
  function swipeGame(opts) {
    if (curW) return; opts = opts || {};
    var LITE = !!window.KS_LITE;
    var root = el('div', 'gm-root bk-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar'), btnX = el('button', 'gm-btn', '✕ 나가기'), btnP = el('button', 'gm-btn', '⏸ 일시정지'), btnF = el('button', 'gm-btn', '⏩ 빠르게'), btnC = el('button', 'gm-btn', '⏬ 공 모으기'), btnS = el('button', 'gm-btn', '🔇 소리'), btnR = el('button', 'gm-btn', '🔁 다시');
    [btnX, btnP, btnF, btnC, btnS, btnR].forEach(function (b) { b.type = 'button'; bar.appendChild(b); }); btnC.hidden = true;
    var dock = el('div', 'sw-dock'), dFF = el('button', 'sw-dbtn', '⏩ 2.5×'), dSkip = el('button', 'sw-dbtn skip', '⏭ 스킵');
    dFF.type = dSkip.type = 'button'; dock.appendChild(dFF); dock.appendChild(dSkip); dock.hidden = true;
    dock.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    root.appendChild(cv); root.appendChild(bar); root.appendChild(dock); document.body.appendChild(root);
    var W = 630, H = 900, COLS = 7, CS = 90, TOP = 100, ROWS = 8, FY = 850, BR = 9, WALL = 60, SPD = 800, MINV = 0.16, K = 1, WIDE = false;
    function layout() {   // 가로로 넓은 화면(전자칠판)은 화면 전체를 쓰는 넓은 판(16칸×7줄), 세로 화면은 7칸×8줄
      WIDE = window.innerWidth / Math.max(1, window.innerHeight) >= 1.3;
      if (WIDE) { W = 1920; H = 1080; CS = 120; COLS = 16; ROWS = 7; TOP = 84; WALL = 70; FY = TOP + ROWS * CS + 36; BR = 11; SPD = 1000; K = CS / 90; }
      else { W = 630; H = 900; CS = 90; COLS = 7; ROWS = 8; TOP = 100; WALL = 60; FY = 850; BR = 9; SPD = 800; K = 1; }
      fieldC = null; bgS = null; stars = []; for (var si2 = 0; si2 < 60; si2++) stars.push([Math.random() * W, Math.random() * H, 0.5 + Math.random() * 1.4, Math.random() * 6.28]);
    }
    var SW = 0, SH = 0, SC = 1, OX = 0, OY = 0, DPR = LITE ? 1 : Math.min(1.5, window.devicePixelRatio || 1), alive = true, raf = 0, last = 0, sound = false, ac = null, rank = [], timers = [];
    var st = null, aim = null, stars = [], MAXP = LITE ? 40 : 110;
        function later(fn, ms) { var t = setTimeout(function () { if (alive) fn(); }, ms); timers.push(t); }
    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function beep(f, d, v, type) { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), gn = ac.createGain(); o.type = type || 'triangle'; o.frequency.value = f; o.connect(gn); gn.connect(ac.destination); var t0 = ac.currentTime; gn.gain.setValueAtTime(v || 0.04, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.start(t0); o.stop(t0 + d + 0.02); } catch (e) {} }
    function chord(fs) { fs.forEach(function (f, i) { later(function () { beep(f, 0.18, 0.05); }, i * 90); }); }
    function rnd(n) { return Math.floor(Math.random() * n); }
    function cellRect(c) { return { x: c.c * CS + 6, y: TOP + c.r * CS + 6, w: CS - 12, h: CS - 12 }; }
    var PAL = [
      ['#2DD4BF', '#0D9488', 173],
      ['#60A5FA', '#2563EB', 217],
      ['#818CF8', '#4F46E5', 239],
      ['#C084FC', '#9333EA', 271],
      ['#FB7185', '#E11D48', 350],
      ['#F59E0B', '#D97706', 38]
    ];
    function brickStyle(hp) {
      var t = Math.min(0.999, Math.max(0, (hp - 1) / Math.max(6, (st ? st.R : 1) * 2.2)));
      var idx = Math.floor(t * PAL.length), p = PAL[idx];
      return { fill: p[0], lip: p[1], hue: p[2] };
    }
    function hueOf(hp) { return brickStyle(hp).hue; }
    function newRow(R) {   // 맨 윗줄에 새 벽돌: 칸마다 절반쯤 + ＋공 1개(항상) + 가끔 💣
      var cells = [], free = []; for (var c = 0; c < COLS; c++) free.push(c);
      var nb = 0; free.forEach(function (c) { if (Math.random() < (WIDE ? 0.4 : 0.56)) { var hp = R + (Math.random() < 0.2 ? R : 0); cells.push({ r: 0, c: c, t: 'b', hp: hp, max: hp, flash: 0 }); nb++; } });
      if (!nb) { var c0 = rnd(COLS); cells.push({ r: 0, c: c0, t: 'b', hp: R, max: R, flash: 0 }); }
      var empty = free.filter(function (c) { return !cells.some(function (x) { return x.c === c; }); });
      for (var pk = 0; pk < (WIDE ? 2 : 1) && empty.length; pk++) { var pc = empty.splice(rnd(empty.length), 1)[0]; cells.push({ r: 0, c: pc, t: 'p', hp: 1, max: 1, flash: 0 }); }
      if (empty.length && R >= 3 && Math.random() < (WIDE ? 0.3 : 0.18)) { var bc = empty.splice(rnd(empty.length), 1)[0]; cells.push({ r: 0, c: bc, t: 'x', hp: 1, max: 1, flash: 0 }); }
      return cells;
    }
    function newGame() {
      st = { R: 1, N: WIDE ? 2 : 1, pend: 0, lx: W / 2, cells: newRow(1), balls: [], toFire: 0, fireT: 0, phase: 'aim', slide: 0, firstX: null, parts: [], pops: [], shake: 0, ffMode: 0, ballPow: 1, remBalls: 0, extraPow: 0, burst: 1, fireGap: 0.055, turnT: 0, dir: null, over: false, askOpen: false, paused: false, t: 0, banner: 1.4, score: 0, broken: 0, hits: 0, dmg: 1, shards: [], rings: [], flashA: 0, danger: 0 };
      dock.hidden = true;
    }
    function say(x, y, text, color) { if (st.pops.length < 16) st.pops.push({ x: x, y: y, text: text, life: 0.9, color: color || '#fff' }); }
    function parts(x, y, hue, n, big) { n = LITE ? Math.ceil(n * 0.5) : n; for (var i = 0; i < n && st.parts.length < MAXP; i++) { var a = Math.random() * 6.283, sp = 70 + Math.random() * (big ? 360 : 230); st.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5 + Math.random() * 0.4, max: 0.9, hue: hue, s: 2 + Math.random() * (big ? 5 : 3) }); } }
    function cellAt(r, c) { for (var i = 0; i < st.cells.length; i++) { var q = st.cells[i]; if (q.r === r && q.c === c) return q; } return null; }
    function killCell(q, byBomb) {
      var i = st.cells.indexOf(q); if (i < 0) return; st.cells.splice(i, 1); var rc = cellRect(q);
      if (q.t === 'b') { var kx = rc.x + rc.w / 2, ky = rc.y + rc.h / 2, hh = hueOf(q.max); parts(kx, ky, hh, 8); st.rings.push({ x: kx, y: ky, r: 14, v: 220, life: 0.35, hue: hh }); for (var sI = 0; sI < (LITE ? 4 : 7) && st.shards.length < (LITE ? 24 : 48); sI++) { var an = Math.random() * 6.283, spd = 120 + Math.random() * 300; st.shards.push({ x: kx, y: ky, vx: Math.cos(an) * spd, vy: Math.sin(an) * spd - 160, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, life: 0.6 + Math.random() * 0.4, max: 1, hue: hh, w: 9 + Math.random() * 12 }); } st.shake = Math.min(5, st.shake + 1); st.broken++; beep(260 + Math.min(500, q.max * 8), 0.05, 0.04); }
    }
    function bomb(q) {   // 💣: 주변 3×3 칸에 큰 피해
      var dmg = Math.max(2, Math.ceil(st.R * 0.6)); var rc = cellRect(q); parts(rc.x + rc.w / 2, rc.y + rc.h / 2, 30, 30, true); st.rings.push({ x: rc.x + rc.w / 2, y: rc.y + rc.h / 2, r: 20, v: 700, life: 0.5, hue: 30 }); st.flashA = 0.35; st.shake = 9; beep(120, 0.3, 0.08, 'sawtooth'); say(rc.x + rc.w / 2, rc.y, '💥 -' + dmg, '#FFB36A');
      st.cells.splice(st.cells.indexOf(q), 1);
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var n = cellAt(q.r + dr, q.c + dc); if (n && n.t === 'b') { n.hp -= dmg; n.flash = 0.15; if (n.hp <= 0) killCell(n, true); } }
    }
    function fixAngle(b) { var sp = Math.hypot(b.vx, b.vy) || 1, mv = sp * MINV; if (Math.abs(b.vy) < mv) { b.vy = (b.vy < 0 ? -1 : 1) * mv; var vx = Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy)); b.vx = (b.vx < 0 ? -1 : 1) * vx; } }
    function hitCell(b, q, apply) {   // 공이 칸과 부딪혔는지 + 튕김. apply=false 면 조준선 계산용(피해 없음)
      var rc = cellRect(q);
      if (q.t === 'p' || q.t === 'x') {
        var cx = rc.x + rc.w / 2, cy = rc.y + rc.h / 2, d = Math.hypot(b.x - cx, b.y - cy);
        if (d < (q.t === 'p' ? 24 : 30) * K) { if (apply) { if (q.t === 'p') { st.cells.splice(st.cells.indexOf(q), 1); st.pend++; say(cx, cy - 10, '+1', '#7BFFB5'); parts(cx, cy, 140, 8); beep(780, 0.1, 0.05); } else bomb(q); } }
        return false;
      }
      var px = Math.max(rc.x, Math.min(b.x, rc.x + rc.w)), py = Math.max(rc.y, Math.min(b.y, rc.y + rc.h)), dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy;
      if (d2 >= BR * BR) return false;
      var nx, ny, d = Math.sqrt(d2);
      if (d < 0.001) { var ox = (rc.w / 2 + BR) - Math.abs(b.x - (rc.x + rc.w / 2)), oy = (rc.h / 2 + BR) - Math.abs(b.y - (rc.y + rc.h / 2)); if (ox < oy) { nx = b.x < rc.x + rc.w / 2 ? -1 : 1; ny = 0; } else { nx = 0; ny = b.y < rc.y + rc.h / 2 ? -1 : 1; } d = 0; }
      else { nx = dx / d; ny = dy / d; }
      var vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
      b.x += nx * (BR - d + 0.2); b.y += ny * (BR - d + 0.2); fixAngle(b);
      if (apply) { q.hp -= (b.pow || 1) * st.dmg; q.flash = 0.12; q.bump = 0.2; st.hits++; if (q.hp <= 0) killCell(q); else beep(220 + Math.min(300, q.hp * 5), 0.03, 0.03); }
      return true;
    }
    function nearCells(b) { var out = [], c0 = Math.floor((b.x - BR - 40) / CS), c1 = Math.floor((b.x + BR + 40) / CS), r0 = Math.floor((b.y - TOP - BR - 40) / CS), r1 = Math.floor((b.y - TOP + BR + 40) / CS); for (var i = 0; i < st.cells.length; i++) { var q = st.cells[i]; if (q.c >= c0 && q.c <= c1 && q.r >= r0 && q.r <= r1) out.push(q); } return out; }
    function syncSpeedUI() {
      var m = st ? st.ffMode : 0;
      btnF.textContent = m === 2 ? '⏩ 5배속' : m === 1 ? '⏩ 2.5배속' : '⏩ 빠르게';
      dFF.textContent = m === 2 ? '⏩ 5×' : m === 1 ? '⏩ 2.5×' : '▶ 1×';
      dFF.classList.toggle('on', m > 0);
    }
    function shoot(vx, vy) {
      st.dir = [vx, vy]; st.ffMode = 0; syncSpeedUI();
      if (st.N <= 50) {
        st.toFire = st.N; st.ballPow = 1; st.extraPow = 0; st.burst = 1; st.fireGap = 0.055;
      } else {
        var shots = Math.min(st.N, 80);
        st.toFire = shots; st.ballPow = Math.floor(st.N / shots); st.extraPow = st.N % shots;
        st.burst = st.N >= 200 ? 3 : 2; st.fireGap = 0.045;
      }
      st.remBalls = st.N; st.fireT = 0; st.phase = 'fire'; st.firstX = null; st.turnT = 0;
      btnC.hidden = true; dock.hidden = st.N < 30;
    }
    function update(dt) {
      st.t += dt; st.shake = Math.max(0, st.shake - dt * 16); if (st.banner > 0) st.banner -= dt;
      for (var pi = st.parts.length - 1; pi >= 0; pi--) { var p = st.parts[pi]; p.life -= dt; if (p.life <= 0) { st.parts.splice(pi, 1); continue; } p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (var qi = st.pops.length - 1; qi >= 0; qi--) { var q = st.pops[qi]; q.life -= dt; q.y -= 36 * dt; if (q.life <= 0) st.pops.splice(qi, 1); }
      st.cells.forEach(function (c) { if (c.flash > 0) c.flash -= dt; if (c.bump > 0) c.bump -= dt; });
      for (var ri = st.rings.length - 1; ri >= 0; ri--) { var rg = st.rings[ri]; rg.life -= dt; rg.r += rg.v * dt; if (rg.life <= 0) st.rings.splice(ri, 1); }
      for (var hi = st.shards.length - 1; hi >= 0; hi--) { var sh = st.shards[hi]; sh.life -= dt; if (sh.life <= 0) { st.shards.splice(hi, 1); continue; } sh.vy += 900 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.rot += sh.vr * dt; }
      if (st.over) return;
      if (st.phase === 'anim') { st.slide = Math.max(0, st.slide - dt * (160 + st.slide * 9)); if (st.slide < 0.6) { st.slide = 0; st.phase = 'aim'; } return; }
      if (st.phase !== 'fire') return;
      st.turnT += dt;
      if (st.turnT > 2.5 && (st.balls.length || st.toFire > 0)) dock.hidden = false;
      if (st.turnT > 4 && st.balls.length) btnC.hidden = false;
      var mult = st.ffMode === 2 ? 5 : st.ffMode === 1 ? 2.5 : 1, sub = mult >= 4 ? 2 : 1, k = dt * mult / sub;
      for (var si = 0; si < sub; si++) {
        if (st.toFire > 0) {
          st.fireT -= k;
          while (st.toFire > 0 && st.fireT <= 0) {
            for (var bu = 0; bu < st.burst && st.toFire > 0; bu++) {
              var pow = st.ballPow + (st.extraPow > 0 ? 1 : 0);
              if (st.extraPow > 0) st.extraPow--;
              st.remBalls = Math.max(0, st.remBalls - pow);
              var ang = Math.atan2(st.dir[1], st.dir[0]) + (st.burst > 1 ? (bu - (st.burst - 1) / 2) * 0.012 : 0);
              st.balls.push({ x: st.lx, y: FY, vx: Math.cos(ang) * SPD, vy: Math.sin(ang) * SPD, pow: pow });
              st.toFire--;
            }
            st.fireT += st.fireGap;
            if (!LITE) beep(520, 0.03, 0.025);
          }
        }
        for (var bi = st.balls.length - 1; bi >= 0; bi--) {
          var b = st.balls[bi]; if (!LITE && st.balls.length <= 24) { (b.tr = b.tr || []).push(b.x, b.y); if (b.tr.length > 12) b.tr.splice(0, 2); }
          var sp = Math.hypot(b.vx, b.vy), steps = Math.max(1, Math.ceil(sp * k / 4)), h = k / steps, landed = false;
          for (var s = 0; s < steps && !landed; s++) {
            b.x += b.vx * h; b.y += b.vy * h;
            if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); fixAngle(b); } else if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); fixAngle(b); }
            if (b.y < WALL + BR) { b.y = WALL + BR; b.vy = Math.abs(b.vy); fixAngle(b); }
            if (b.vy > 0 && b.y >= FY) { landed = true; break; }
            var near = nearCells(b); for (var ni = 0; ni < near.length; ni++) hitCell(b, near[ni], true);
          }
          if (landed) { if (st.firstX === null) st.firstX = Math.max(BR + 2, Math.min(W - BR - 2, b.x)); st.balls.splice(bi, 1); }
        }
      }
      if (!st.balls.length && st.toFire <= 0) endTurn();
    }
    function endTurn() {
      dock.hidden = true;
      st.N += st.pend; if (st.pend) say(st.firstX || st.lx, FY - 40, '공 +' + st.pend, '#7BFFB5'); st.pend = 0; if (st.firstX !== null) st.lx = st.firstX;
      st.R++; st.cells.forEach(function (c) { c.r++; }); var over = st.cells.some(function (c) { return c.r >= ROWS && c.t === 'b'; });
      st.cells = st.cells.filter(function (c) { return c.r < ROWS; });
      if (over) { st.over = true; st.phase = 'over'; btnC.hidden = true; st.score = st.R - 1; gameOver(); return; }
      st.cells = st.cells.concat(newRow(st.R)); st.slide = CS; st.phase = 'anim'; st.danger = st.cells.some(function (c) { return c.t === 'b' && c.r >= ROWS - 2; }) ? 1 : 0; st.banner = 0; btnC.hidden = true;
      if (st.R % 10 === 0) { say(W / 2, 400, '🎉 라운드 ' + st.R, '#FFD27A'); chord([523, 659, 784]); }
    }
    // ---- 랭킹 (라운드 기록 20등까지) ----
    function rapi(body) { return fetch('/api/rank/swipe', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    function loadRank() { rapi().then(function (j) { if (j && j.list) rank = j.list; }).catch(function () {}); }
    function qualifies(sc) { return sc > 0 && (rank.length < 20 || sc > rank[19].acc); }
    function placeOf(sc) { var n = 1; rank.forEach(function (r) { if (r.acc >= sc) n++; }); return n; }
    function askName(sc) {
      var pl = placeOf(sc), ov = el('div', 'cg-ask'), card = el('div', 'cg-askc'); card.appendChild(el('h2', null, pl === 1 ? '🏆 새 최고 기록 ' + sc + '라운드!' : '🏅 ' + pl + '등 기록 ' + sc + '라운드!')); card.appendChild(el('div', 'cg-asks', '이름을 써서 랭킹에 남겨요'));
      var inp = el('input', 'cg-in'); inp.type = 'text'; inp.maxLength = 10; inp.placeholder = '이름 (10자까지)'; try { inp.value = localStorage.getItem('swipe_name') || ''; } catch (e) {} card.appendChild(inp);
      var chips = el('div', 'cg-chips'); card.appendChild(chips);
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (s0) { var b = el('button', 'cg-chip', s0.name); b.type = 'button'; b.addEventListener('click', function () { inp.value = s0.name; }); chips.appendChild(b); }); }).catch(function () {});
      var m = el('div', 'cg-askm'), row = el('div', 'cg-askr'), ok = el('button', 'gm-big', '기록하기'), skip = el('button', 'gm-big out', '건너뛰기'); ok.type = skip.type = 'button';
      skip.addEventListener('click', function () { ov.remove(); st.askOpen = false; });
      ok.addEventListener('click', function () {
        var nm = inp.value.trim(); if (!nm) { m.textContent = '이름을 써 주세요'; return; } ok.disabled = true;
        rapi({ name: nm, acc: sc }).then(function (j) { if (j && j.list) { rank = j.list; try { localStorage.setItem('swipe_name', nm); } catch (e) {} ov.remove(); st.askOpen = false; } else { ok.disabled = false; m.textContent = j && j._st === 409 ? '그 사이에 순위 밖으로 밀려났어요' : '기록하지 못했어요'; if (j && j._st === 409) loadRank(); } }).catch(function () { ok.disabled = false; m.textContent = '연결이 불안정해요'; });
      });
      row.appendChild(ok); row.appendChild(skip); card.appendChild(m); card.appendChild(row); ov.appendChild(card); ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); root.appendChild(ov); st.askOpen = true; later(function () { try { inp.focus(); } catch (e) {} }, 100);
    }
    function gameOver() { beep(140, 0.4, 0.07); if (qualifies(st.score)) later(function () { askName(st.score); }, 900); }
    // ---- 조준선: 공이 갈 길을 점선으로(벽·벽돌에 튕기는 첫 두 번까지) ----
    function trace(dx, dy) {
      var b = { x: st.lx, y: FY, vx: dx * SPD, vy: dy * SPD }, pts = [[b.x, b.y]], bounces = 0, len = 0;
      for (var i = 0; i < 520 && bounces < 3 && len < 1400; i++) {
        var ox = b.x, oy = b.y; b.x += b.vx / SPD * 4; b.y += b.vy / SPD * 4; len += 4; var hit = false;
        if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); hit = true; } else if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); hit = true; }
        if (b.y < WALL + BR) { b.y = WALL + BR; b.vy = Math.abs(b.vy); hit = true; }
        if (b.vy > 0 && b.y >= FY) { pts.push([b.x, FY]); break; }
        var near = nearCells(b); for (var ni = 0; ni < near.length; ni++) { var q = near[ni]; if (q.t === 'b' && hitCell(b, q, false)) hit = true; }
        if (hit) { pts.push([b.x, b.y]); bounces++; }
      }
      if (pts.length < 2 || pts[pts.length - 1][0] !== b.x) pts.push([b.x, b.y]); return pts;
    }
    // ---- 그리기 ----
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    var bgS = null, bgKey = '';
    function bgScreen() {   // 미니멀 매트 슬레이트 배경
      var key = SW + 'x' + SH; if (bgS && bgKey === key) return bgS; bgKey = key; bgS = document.createElement('canvas'); bgS.width = Math.max(2, Math.round(SW)); bgS.height = Math.max(2, Math.round(SH)); var x = bgS.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#0D1017'); g.addColorStop(1, '#121621'); x.fillStyle = g; x.fillRect(0, 0, SW, SH);
      var rg = x.createRadialGradient(SW * 0.5, SH * 0.25, 0, SW * 0.5, SH * 0.25, Math.max(SW, SH) * 0.65); rg.addColorStop(0, 'rgba(148,163,184,.06)'); rg.addColorStop(1, 'rgba(148,163,184,0)'); x.fillStyle = rg; x.fillRect(0, 0, SW, SH);
      return bgS;
    }
    var fieldC = null;
    function fieldCanvas() {   // 깔끔한 플랫 보드 + 1px 헤어라인 격자
      if (fieldC) return fieldC; fieldC = document.createElement('canvas'); fieldC.width = W; fieldC.height = H; var x = fieldC.getContext('2d');
      x.fillStyle = '#151A26'; x.fillRect(0, WALL, W, H - WALL);
      x.fillStyle = 'rgba(255,255,255,.03)'; for (var c = 1; c < COLS; c++) x.fillRect(c * CS, TOP, 1, ROWS * CS);
      for (var r = 1; r < ROWS; r++) x.fillRect(0, TOP + r * CS, W, 1);
      x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, WALL, 1, H - WALL); x.fillRect(W - 1, WALL, 1, H - WALL); x.fillRect(0, WALL, W, 1);
      x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, FY + BR + 2, W, 1);
      return fieldC;
    }
    function glow(c, b) { if (!LITE) { ctx.shadowColor = c; ctx.shadowBlur = b; } }
    function noGlow() { ctx.shadowBlur = 0; }
    function drawBrick(c, rc, y) {
      var stB = brickStyle(c.hp), sc = 1 + (c.bump > 0 ? c.bump * 0.7 : 0), cx = rc.x + rc.w / 2, cy = y + rc.h / 2, w = rc.w * sc, h = rc.h * sc, x0 = cx - w / 2, y0 = cy - h / 2, rad = 12 * K;
      ctx.save();
      ctx.fillStyle = stB.lip; rr(x0, y0, w, h, rad); ctx.fill();
      ctx.fillStyle = stB.fill; rr(x0, y0, w, h - Math.max(3, 3.5 * K), rad); ctx.fill();
      if (c.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(x0, y0, w, h - Math.max(3, 3.5 * K), rad); ctx.fill(); }
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.22)'; rr(x0 + 0.5, y0 + 0.5, w - 1, h - Math.max(3, 3.5 * K) - 1, Math.max(4, rad - 0.5)); ctx.stroke();
      if (c.hp < c.max) {
        var bw = w - 16 * K, bx = x0 + 8 * K, by = y0 + h - 10 * K, bh = Math.max(2.5, 3 * K);
        ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(bx, by, bw, bh, bh / 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(bx, by, bw * Math.max(0.08, c.hp / c.max), bh, bh / 2); ctx.fill();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = Math.round((c.hp >= 1000 ? 22 : c.hp >= 100 ? 28 : 34) * K), ty = cy + (c.hp < c.max ? -2 * K : 0);
      ctx.font = '800 ' + fs + 'px Pretendard,system-ui,-apple-system,sans-serif';
      if (!LITE) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillText(String(c.hp), cx, ty + 1.5); }
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(String(c.hp), cx, ty);
      ctx.restore();
    }
    function drawPickup(c, rc, y) {
      var cx = rc.x + rc.w / 2, cy = y + rc.h / 2, pul = 1 + Math.sin(st.t * 3.5 + c.c) * 0.06, r = 21 * K * pul;
      ctx.save();
      ctx.fillStyle = 'rgba(52,211,153,.14)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.5 * K; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#6EE7B7'; ctx.font = '800 ' + Math.round(20 * K) + 'px Pretendard,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+1', cx, cy + 1);
      ctx.restore();
    }
    function drawBomb(c, rc, y) {
      var cx = rc.x + rc.w / 2, cy = y + rc.h / 2, s = 22 * K, pul = 1 + Math.sin(st.t * 5 + c.c) * 0.06;
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(251,113,133,.14)'; rr(-s * pul, -s * pul, s * 2 * pul, s * 2 * pul, 10 * K); ctx.fill();
      ctx.strokeStyle = '#FB7185'; ctx.lineWidth = 2.5 * K; rr(-s * pul, -s * pul, s * 2 * pul, s * 2 * pul, 10 * K); ctx.stroke();
      ctx.fillStyle = '#FDA4AF';
      var sr = 11 * K;
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = i * Math.PI / 4, rad = i % 2 === 0 ? sr : sr * 0.38;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    function glass(x, y, w, h, r, a) { ctx.save(); rr(x, y, w, h, r); ctx.fillStyle = 'rgba(22,27,38,' + (a || 0.85) + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(bgScreen(), 0, 0, SW, SH);
      ctx.save(); ctx.translate(OX, OY); ctx.scale(SC, SC);
      if (st.shake > 0.2) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      // 옆 패널(넓은 화면): 랭킹 · 하는 방법
      var padL = OX / SC, padR = (SW - OX - W * SC) / SC;
      if (padR > 300) { var px = W + 40, pw = Math.min(330, padR - 70); glass(px, WALL + 10, pw, 470, 18, 0.85); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#F8FAFC'; ctx.font = '800 24px Pretendard,system-ui,sans-serif'; ctx.fillText('🏆 라운드 랭킹', px + 24, WALL + 54); ctx.font = '600 20px Pretendard,system-ui,sans-serif'; if (!rank.length) { ctx.fillStyle = '#64748B'; ctx.fillText('아직 기록이 없어요', px + 24, WALL + 98); } rank.slice(0, 10).forEach(function (r, i) { var yy = WALL + 96 + i * 36; if (i < 3) { ctx.fillStyle = ['#FBBF24', '#CBD5E1', '#F59E0B'][i]; ctx.font = '800 20px Pretendard,system-ui,sans-serif'; } else { ctx.fillStyle = '#94A3B8'; ctx.font = '600 19px Pretendard,system-ui,sans-serif'; } ctx.textAlign = 'left'; ctx.fillText((i + 1), px + 24, yy); ctx.fillText(r.name, px + 60, yy); ctx.textAlign = 'right'; ctx.fillText(r.acc + '라운드', px + pw - 24, yy); }); }
      if (padL > 300) { var qw = Math.min(330, padL - 70), qx = -40 - qw; glass(qx, WALL + 10, qw, 320, 18, 0.85); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#F8FAFC'; ctx.font = '800 24px Pretendard,system-ui,sans-serif'; ctx.fillText('플레이 방법', qx + 24, WALL + 54); ctx.font = '600 19px Pretendard,system-ui,sans-serif'; ctx.fillStyle = '#94A3B8'; ['① 드래그해서 각도를 조준', '② 손을 떼면 공이 연속 발사', '③ 숫자만큼 맞히면 파괴', '④ 초록 +1 은 공 개수 증가', '⑤ 코럴 ✦ 는 주변 3×3 폭발', '⑥ 벽돌이 바닥에 닿으면 종료'].forEach(function (t, i) { ctx.fillText(t, qx + 24, WALL + 96 + i * 36); }); }
      ctx.drawImage(fieldCanvas(), 0, 0);
      // 위험선
      var dl = TOP + ROWS * CS - 3, near = st.cells.some(function (c) { return c.t === 'b' && c.r >= ROWS - 2; }), pa = near ? 0.35 + 0.25 * Math.sin(st.t * 6) : 0.14;
      ctx.fillStyle = 'rgba(251,113,133,' + pa + ')'; ctx.fillRect(0, dl, W, 2); if (near) { var dg = ctx.createLinearGradient(0, dl - 80, 0, dl); dg.addColorStop(0, 'rgba(251,113,133,0)'); dg.addColorStop(1, 'rgba(251,113,133,' + (0.08 + 0.06 * Math.sin(st.t * 6)) + ')'); ctx.fillStyle = dg; ctx.fillRect(0, dl - 80, W, 80); }
      // 칸
      st.cells.forEach(function (c) {
        var rc = cellRect(c), y = rc.y - st.slide; if (c.r === 0 && st.phase === 'anim') ctx.globalAlpha = Math.max(0, 1 - st.slide / CS);
        if (c.t === 'b') drawBrick(c, rc, y); else if (c.t === 'p') drawPickup(c, rc, y); else drawBomb(c, rc, y);
        ctx.globalAlpha = 1;
      });
      // 충격파 · 조각 (깔끔한 플랫 버스트)
      st.rings.forEach(function (rg) { ctx.globalAlpha = Math.max(0, rg.life * 2); ctx.strokeStyle = 'hsla(' + rg.hue + ',80%,68%,1)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, 6.283); ctx.stroke(); });
      st.parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = 'hsl(' + p.hue + ',78%,65%)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.7, 0, 6.283); ctx.fill(); });
      ctx.globalAlpha = 1;
      st.shards.forEach(function (sh) { ctx.save(); ctx.globalAlpha = Math.max(0, sh.life / 0.8); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot); ctx.fillStyle = 'hsl(' + sh.hue + ',75%,60%)'; rr(-sh.w / 2, -sh.w / 3, sh.w, sh.w * 0.65, 2); ctx.fill(); ctx.restore(); }); ctx.globalAlpha = 1;
      // 조준선
      if (aim && st.phase === 'aim' && !st.over && !st.paused) {
        var pts = trace(aim[0], aim[1]), acc = 0, total = 0; for (var i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        var run = 0;
        for (i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]); for (var d = (22 - acc % 22) % 22; d < seg; d += 22) { var t = d / seg, al = Math.max(0.14, 1 - (run + d) / Math.max(300, total) * 0.88); ctx.fillStyle = 'rgba(248,250,252,' + al.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 3.2 - (run + d) / total * 1.2, 0, 6.283); ctx.fill(); } acc += seg; run += seg; }
        var e = pts[Math.min(1, pts.length - 1)]; ctx.strokeStyle = 'rgba(248,250,252,.45)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(e[0], e[1], BR + 2, 0, 6.283); ctx.stroke();
      }
      // 공 (깔끔한 화이트 + 파워 압축 시 스카이/골드)
      st.balls.forEach(function (b) {
        var bCol = (b.pow || 1) >= 10 ? '#FDE68A' : (b.pow || 1) > 1 ? '#BAE6FD' : '#F8FAFC';
        if (b.tr && b.tr.length > 3) { for (var q = 0; q < b.tr.length - 2; q += 2) { var f = q / b.tr.length; ctx.globalAlpha = f * 0.22; ctx.fillStyle = bCol; ctx.beginPath(); ctx.arc(b.tr[q], b.tr[q + 1], BR * (0.35 + f * 0.5), 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; }
        ctx.fillStyle = bCol; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, 6.283); ctx.fill();
      });
      // 발사대
      var lx = st.lx, firing = st.phase === 'fire', pr = 1 + Math.sin(st.t * 3) * 0.1;
      if (!firing) { ctx.strokeStyle = 'rgba(248,250,252,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(lx, FY, BR + 8 * pr, 0, 6.283); ctx.stroke(); }
      ctx.globalAlpha = firing ? 0.35 : 1; ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(lx, FY, BR, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      var flyPow = 0; if (firing) st.balls.forEach(function (b) { flyPow += (b.pow || 1); });
      var cnt = (firing ? st.remBalls + flyPow : st.N), lab = '×' + cnt + (firing && st.ballPow > 1 ? ' (⚡×' + st.ballPow + ')' : '') + (st.pend && firing ? '  +' + st.pend : ''), tw = 16 + lab.length * 11; glass(lx - tw / 2, FY + 20, tw, 28, 14, 0.9); ctx.fillStyle = '#F8FAFC'; ctx.font = '800 17px Pretendard,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, lx, FY + 35);
      // 점수 팝업
      st.pops.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.life * 2); ctx.font = '800 24px Pretendard,system-ui,sans-serif'; ctx.fillStyle = q.color; ctx.fillText(q.text, q.x, q.y); }); ctx.globalAlpha = 1;
      // 폭탄 플래시 (은은하게)
      if (st.flashA > 0) { ctx.fillStyle = 'rgba(251,113,133,' + (st.flashA * 0.45) + ')'; ctx.fillRect(0, WALL, W, H - WALL); st.flashA = Math.max(0, st.flashA - 0.03); }
      // HUD: 모던 매트 상단 바
      ctx.fillStyle = 'rgba(13,16,23,.92)'; ctx.fillRect(0, 0, W, WALL); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, WALL - 1, W, 1);
      ctx.textBaseline = 'middle'; ctx.fillStyle = '#F8FAFC'; ctx.font = '800 24px Pretendard,system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('ROUND ' + st.R, 16, 23);
      ctx.fillStyle = '#94A3B8'; ctx.font = '600 15px Pretendard,system-ui,sans-serif'; ctx.fillText('공 ' + st.N + '  ·  파괴 ' + st.broken, 16, 48);
      if (WIDE) { ctx.textAlign = 'right'; ctx.fillStyle = '#FBBF24'; ctx.font = '800 22px Pretendard,system-ui,sans-serif'; ctx.fillText(rank[0] ? '🏆 ' + rank[0].name + '  ' + rank[0].acc + '라운드' : '🏆 첫 기록을 남겨요', W - 24, 25); ctx.fillStyle = '#94A3B8'; ctx.font = '600 17px Pretendard,system-ui,sans-serif'; if (rank[1]) ctx.fillText('2등 ' + rank[1].name + ' ' + rank[1].acc + (rank[2] ? '  ·  3등 ' + rank[2].name + ' ' + rank[2].acc : ''), W - 24, 51); }
      if (st.phase === 'aim' && !aim && !st.over && st.R <= 2) { ctx.textAlign = 'center'; glass(W / 2 - 230, FY - 106, 460, 48, 24, 0.9); ctx.fillStyle = '#F8FAFC'; ctx.font = '700 22px Pretendard,system-ui,sans-serif'; ctx.fillText('화면을 끌어서 조준한 뒤 놓으세요', W / 2, FY - 82); }
      if (st.banner > 0 && !st.over) { ctx.globalAlpha = Math.min(1, st.banner * 1.5); ctx.textAlign = 'center'; ctx.fillStyle = '#F8FAFC'; ctx.font = '900 58px Pretendard,system-ui,sans-serif'; ctx.fillText('START', W / 2, H * 0.42); ctx.globalAlpha = 1; }
      if (st.over) { ctx.fillStyle = 'rgba(9,11,16,.76)'; ctx.fillRect(0, 0, W, H); var rows = Math.min(5, rank.length), ch = 270 + (rows ? rows * 30 + 44 : 0); glass(W / 2 - 250, H * 0.3, 500, ch, 24, 0.96); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#FB7185'; ctx.font = '800 22px Pretendard,system-ui,sans-serif'; ctx.fillText('GAME OVER', W / 2, H * 0.3 + 54); ctx.fillStyle = '#F8FAFC'; ctx.font = '900 88px Pretendard,system-ui,sans-serif'; ctx.fillText(String(st.score), W / 2, H * 0.3 + 148); ctx.fillStyle = '#94A3B8'; ctx.font = '700 24px Pretendard,system-ui,sans-serif'; ctx.fillText('라운드 버텼어요', W / 2, H * 0.3 + 190); if (rows) { ctx.fillStyle = '#FBBF24'; ctx.font = '800 19px Pretendard,system-ui,sans-serif'; ctx.fillText('🏆 랭킹', W / 2, H * 0.3 + 234); rank.slice(0, rows).forEach(function (r, i) { ctx.fillStyle = i === 0 ? '#FBBF24' : '#CBD5E1'; ctx.font = '600 19px Pretendard,system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText((i + 1) + '  ' + r.name, W / 2 - 150, H * 0.3 + 266 + i * 30); ctx.textAlign = 'right'; ctx.fillText(r.acc + '라운드', W / 2 + 150, H * 0.3 + 266 + i * 30); }); ctx.textAlign = 'center'; }
      if (!st.askOpen) { ctx.fillStyle = '#64748B'; ctx.font = '600 19px Pretendard,system-ui,sans-serif'; ctx.fillText('위쪽 🔁 다시 버튼으로 새 게임', W / 2, H * 0.3 + ch - 22); } }
      if (st.paused) { ctx.fillStyle = 'rgba(9,11,16,.76)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#F8FAFC'; ctx.font = '800 42px Pretendard,system-ui,sans-serif'; ctx.fillText('⏸ 일시정지', W / 2, H * 0.45); ctx.fillStyle = '#94A3B8'; ctx.font = '600 20px Pretendard,system-ui,sans-serif'; ctx.fillText('화면을 누르면 계속해요', W / 2, H * 0.45 + 44); }
      ctx.restore();
    }
    function setPause(p) { if (!st || st.over) return; st.paused = p; btnP.textContent = p ? '▶ 계속' : '⏸ 일시정지'; }
    function frame(now) { raf = requestAnimationFrame(frame); var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; if (!st) return; if (!st.paused) update(dt); draw(); }
    function resize() { SW = window.innerWidth; SH = window.innerHeight; cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR); cv.style.width = SW + 'px'; cv.style.height = SH + 'px'; SC = Math.min(SW / W, (SH - 8) / H); OX = (SW - W * SC) / 2; OY = (SH - H * SC) / 2; }
    function wp(e) { return [(e.clientX - OX) / SC, (e.clientY - OY) / SC]; }
    function aimFrom(e) { var p = wp(e), dx = p[0] - st.lx, dy = p[1] - FY, d = Math.hypot(dx, dy); if (d < 24 || dy > -8) return null; var ux = dx / d, uy = dy / d; if (-uy < 0.12) { uy = -0.12; ux = (ux < 0 ? -1 : 1) * Math.sqrt(1 - uy * uy); } return [ux, uy]; }
    var dragging = false;
    function down(e) { if (!st || st.askOpen) return; if (st.paused) { setPause(false); return; } if (st.over || st.phase !== 'aim') return; dragging = true; aim = aimFrom(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} }
    function mv(e) { if (!dragging || !st) return; aim = aimFrom(e); }
    function up(e) { if (!dragging) return; dragging = false; var a = aimFrom(e) || aim; aim = null; if (a && st.phase === 'aim' && !st.over && !st.paused) { shoot(a[0], a[1]); } }
    function kd(e) { var k = e.key.toLowerCase(); if (k === 'escape') { close(); return; } if (k === 'p') setPause(!st.paused); }
    function vis() { if (document.hidden) setPause(true); }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); document.removeEventListener('keydown', kd); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', resize); root.remove(); curW = null; if (opts.onExit) opts.onExit(); }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function () { dragging = false; aim = null; }); document.addEventListener('keydown', kd); document.addEventListener('visibilitychange', vis); window.addEventListener('resize', resize);
    function cycleSpeed() { if (!st) return; st.ffMode = (st.ffMode + 1) % 3; syncSpeedUI(); }
    function skipTurn() {
      if (!st || st.phase !== 'fire') return;
      st.balls.forEach(function (b) { if (st.firstX === null) st.firstX = Math.max(BR + 2, Math.min(W - BR - 2, b.x)); });
      st.balls = []; st.toFire = 0; st.remBalls = 0; btnC.hidden = true; dock.hidden = true;
    }
    btnX.addEventListener('click', close); btnP.addEventListener('click', function () { setPause(!st.paused); });
    btnF.addEventListener('click', cycleSpeed); dFF.addEventListener('click', cycleSpeed);
    btnC.addEventListener('click', skipTurn); dSkip.addEventListener('click', skipTurn);
    btnR.addEventListener('click', function () { var o = root.querySelector('.cg-ask'); if (o) o.remove(); newGame(); btnP.textContent = '⏸ 일시정지'; btnC.hidden = true; syncSpeedUI(); });
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? '🔊 소리' : '🔇 소리'; beep(500, 0.08, 0.05); });
    layout(); resize(); newGame(); loadRank(); curW = { close: close }; raf = requestAnimationFrame(frame);
    window.Game26._debugW = { state: function () { return st; }, shoot: function (deg) { var a = deg * Math.PI / 180; shoot(Math.cos(a), -Math.sin(a)); }, pause: setPause, W: W };
  }

  // ================= 맞드라이브 탁구 (1:1 패드 대전 · AI 연습 · 칠판 생중계) =================
  var curP = null;
  function pingpongGame(opts) {
    opts = opts || {}; if (window.__KIOSK && !opts.spectate) return;
    if (curP) return; opts = opts || {};
    var LITE = !!window.KS_LITE;
    var root = el('div', 'gm-root pp-root'), cv = el('canvas', 'gm-cv'), ctx = cv.getContext('2d'), bar = el('div', 'gm-bar');
    var btnX = el('button', 'gm-btn', '✕ 나가기'), btnS = el('button', 'gm-btn', opts.spectate ? '🔊 중계음' : '🔇 소리'), btnL = el('button', 'gm-btn', opts.spectate ? '📺 중계 목록' : '🏠 로비');
    [btnX, btnS, btnL].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    root.appendChild(cv); root.appendChild(bar); document.body.appendChild(root);

    var specMode = !!opts.spectate;
    var W = specMode ? 1120 : 800, H = specMode ? 630 : 620, SW = 0, SH = 0, SC = 1, OX = 0, OY = 0, DPR = LITE ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
    var alive = true, raf = 0, last = 0, sound = !!opts.spectate, ac = null, ws = null, pollT = 0;
    var mode = specMode ? 'spec' : 'lobby'; // 'lobby' | 'online' | 'spec' | 'ai'
    var myRole = 0, roomId = '', targetPts = 7, aiDiff = 1;
    var lobEl = null, actBar = null, overEl = null, lobRoomsEl = null;
    var p3d = null, p3dTried = false;   // 3D 뷰 (three.js를 처음 쓸 때 내려받고, WebGL을 못 쓰면 기존 2D 그대로)
    function load3D() {
      if (p3dTried) return; p3dTried = true;
      function add(src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb; s.onerror = function () {}; document.head.appendChild(s); }
      function go() { if (!alive) return; try { p3d = window.PP3D && window.PP3D.create(root, { lite: LITE }); } catch (e) { p3d = null; } if (p3d) { cv.style.background = 'transparent'; resize(); } }
      if (window.PP3D && window.THREE) go(); else add('three.min.js?v=149', function () { add('pp3d.js?v=3', go); });
    }
    var swPts = [], swActive = false, swAimKey = 0, keys = {};
    var trail = [], sparks = [], rings = [], callout = { txt: '', t: 0, col: '#FFE066' }, judgePop = { txt: '', t: 0, col: '#FFE066' }, lastFx = '', lastJg = '', lastSnd = '';

    var gs = {
      st: 'waiting', tg: 7, p1n: '나', p2n: '상대', s1: 0, s2: 0, sv: 1, rl: 0, br: 0, kmh: 0, mk: 0,
      p1x: 0, p2x: 0, p1s: 0, p2s: 0,
      sh: [0, 0.08, 0, 0.92, 0, 1.15, 0.34, 0, 'serve', 2, 0],
      b: [0, 0.08, 0.22, 0, 0, 0, 0, 0], spc: 0, ct: 0, w: 0, r1: false, r2: false,
      cdT: 0, ptT: 0, aiDone: false
    };

    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function myName() { try { return localStorage.getItem('pp_name') || localStorage.getItem('brick_name') || localStorage.getItem('circle_name') || ''; } catch (e) { return ''; } }
    function beep(f, d, v, type) {
      if (!sound) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'triangle'; o.frequency.value = f;
        o.connect(g); g.connect(ac.destination);
        var t0 = ac.currentTime; g.gain.setValueAtTime(v || 0.06, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.start(t0); o.stop(t0 + d + 0.02);
      } catch (e) {}
    }
    function playSnd(s) {
      if (!s || s === lastSnd) return; lastSnd = s;
      if (s === 'bounce') beep(720, 0.04, 0.04, 'sine');
      else if (s === 'hit') beep(460, 0.06, 0.06, 'triangle');
      else if (s === 'drive') { beep(560, 0.08, 0.07, 'sawtooth'); beep(820, 0.07, 0.04, 'triangle'); }
      else if (s === 'smash') { beep(220, 0.11, 0.09, 'sawtooth'); beep(980, 0.09, 0.06, 'square'); }
      else if (s === 'serve') beep(600, 0.07, 0.05, 'triangle');
      else if (s === 'point') { beep(523, 0.1, 0.06); setTimeout(function () { beep(659, 0.14, 0.06); }, 80); }
      else if (s === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.18, 0.06); }, i * 95); }); }
    }
    function showCallout(txt, col) {
      if (!txt) return;
      callout.txt = txt; callout.t = 1.25; callout.col = col || (txt.indexOf('🔥') >= 0 ? '#FF8A3D' : txt.indexOf('💥') >= 0 ? '#FF5C8A' : txt.indexOf('🌀') >= 0 ? '#5EEAD4' : txt.indexOf('🏆') >= 0 ? '#FFE066' : '#5BE7FF');
    }
    function showJudge(txt) {
      if (!txt) return;
      judgePop.txt = txt; judgePop.t = 0.85;
      judgePop.col = txt === 'PERFECT!' ? '#FFE066' : txt === 'GOOD' ? '#5BE7FF' : txt === 'BLOCK' ? '#5EEAD4' : '#FF7C9C';
    }
    function evalShot(sh, p) {
      var u = Math.max(0, Math.min(1.24, p));
      var x = lerp(sh[0], sh[2], u) + Math.sin(Math.min(1, u) * Math.PI) * sh[7] * 0.24;
      var y = lerp(sh[1], sh[3], u);
      var z = u <= 0.72 ? Math.sin((u / 0.72) * Math.PI) * sh[6] : Math.sin(Math.min(1, (u - 0.72) / 0.54) * Math.PI) * (sh[6] * 0.55);
      return { x: x, y: y, z: Math.max(0, z) };
    }
    function syncBallFromShot() {
      var sh = gs.sh, p = sh[4] / Math.max(0.2, sh[5]), pos = evalShot(sh, p);
      var pwr = (sh[8] === 'counter' || sh[8] === 'smash') ? 2 : (sh[8] === 'drive' || sh[8] === 'cut') ? 1 : 0;
      gs.b = [pos.x, pos.y, pos.z, 0, 0, 0, sh[7], pwr];
      return pos;
    }
    function spawnSparks(sx, sy, col, n) {
      if (LITE) n = Math.ceil(n * 0.5);
      for (var i = 0; i < n && sparks.length < 70; i++) {
        var a = Math.random() * 6.283, sp = 70 + Math.random() * 210;
        sparks.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.35 + Math.random() * 0.25, max: 0.6, col: col });
      }
      if (rings.length < 8) rings.push({ x: sx, y: sy, r: 8, max: 52, life: 0.28, col: col });
    }

    function resize() {
      SW = window.innerWidth; SH = window.innerHeight;
      cv.width = Math.round(SW * DPR); cv.height = Math.round(SH * DPR);
      cv.style.width = SW + 'px'; cv.style.height = SH + 'px';
      SC = Math.min(SW / W, (SH - 8) / H);
      OX = (SW - W * SC) / 2; OY = (SH - H * SC) / 2;
      if (p3d) p3d.resize(SW, SH, DPR);
    }
    function setViewMode(m) {
      mode = m;
      W = (m === 'spec') ? 1120 : 800;
      H = (m === 'spec') ? 630 : 620;
      resize();
      if (actBar) actBar.style.display = (m === 'online' || m === 'ai') ? 'flex' : 'none';
    }

    // ---- WebSocket 연결 (1:1 대전 & 칠판 중계) ----
    function closeWs() {
      if (ws) { try { ws.send(JSON.stringify({ t: 'leave' })); ws.close(); } catch (e) {} ws = null; }
    }
    var rcTry = 0, rcTimer = 0, rcActive = false;
    function scheduleReconnect() {   // 와이파이가 잠깐 끊겨도 같은 방으로 자동 복귀 (서버가 20초 기다려 줌)
      if (!alive || !roomId || myRole === 0 || mode !== 'online' || rcTimer || gs.st === 'over') return;
      if (rcTry >= 12) { showCallout('연결할 수 없어요', '#FF7C9C'); return; }
      rcTry++; rcActive = true; showCallout('연결 끊김 · 다시 연결 중… (' + rcTry + ')', '#FF7C9C');
      rcTimer = setTimeout(function () {
        rcTimer = 0; if (!alive) return;
        ws = null;   // 죽은 소켓에는 leave를 보내지 않음 (보내면 몰수패)
        connectWs(function (sock) { sock.send(JSON.stringify({ t: 'rejoin', id: roomId })); });
      }, 1200);
    }
    document.addEventListener('visibilitychange', onVis);
    function onVis() { if (alive && !document.hidden && mode === 'online' && (!ws || ws.readyState > 1)) scheduleReconnect(); }
    function connectWs(onReady) {
      closeWs();
      var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
      var sock = new WebSocket(proto + location.host + '/api/tt/ws?token=' + encodeURIComponent(tk()));
      ws = sock;
      sock.addEventListener('open', function () { if (alive && ws === sock && onReady) onReady(sock); });
      sock.addEventListener('message', function (ev) {
        if (!alive || ws !== sock) return;
        var m = null; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.t === 'err') { showCallout(m.msg || '오류', '#FF7C9C'); if (mode === 'spec' || rcActive) { rcActive = false; setTimeout(backToLobby, 1500); } return; }
        if (m.t === 'closed') { showCallout(m.msg || '방이 닫혔어요', '#FF7C9C'); return; }
        if (m.t === 'joined') {
          myRole = m.role; roomId = m.id; rcTry = 0; rcActive = false;
          if (lobEl) { lobEl.remove(); lobEl = null; }
          if (overEl) { overEl.remove(); overEl = null; }
          setViewMode(myRole === 0 ? 'spec' : 'online');
          if (m.snap) applySnap(m.snap);
          return;
        }
        if (m.t === 'st') applySnap(m);
      });
      sock.addEventListener('close', function () {
        if (alive && ws === sock && (mode === 'online' || mode === 'spec')) {
          if (mode === 'online' && myRole !== 0) scheduleReconnect(); else showCallout('연결이 끊어졌어요', '#FF7C9C');
        }
      });
    }
    function applySnap(m) {
      var prevSt = gs.st;
      gs.st = m.st; gs.tg = m.tg; gs.p1n = m.p1n; gs.p2n = m.p2n;
      gs.s1 = m.s1; gs.s2 = m.s2; gs.sv = m.sv; gs.rl = m.rl; gs.br = m.br;
      gs.kmh = m.kmh; gs.mk = m.mk;
      gs.p1x = m.p1x; gs.p2x = m.p2x; gs.p1s = m.p1s; gs.p2s = m.p2s;
      if (m.sh) gs.sh = m.sh;
      var pos = syncBallFromShot();
      gs.spc = m.spc; gs.ct = m.ct; gs.w = m.w; gs.r1 = m.r1; gs.r2 = m.r2;
      if (m.fx && m.fx !== lastFx) {
        lastFx = m.fx;
        showCallout(m.fx);
        var pt = courtToScreen(pos.x, pos.y, pos.z);
        if (m.fx.indexOf('🔥') >= 0 || m.fx.indexOf('💥') >= 0) spawnSparks(pt.x, pt.y, '#FF8A3D', 18);
        else if (m.fx.indexOf('⚡') >= 0 || m.fx.indexOf('🌀') >= 0) spawnSparks(pt.x, pt.y, '#5BE7FF', 12);
      }
      if (!m.fx) lastFx = '';
      if (m.jg && m.jg !== lastJg) { lastJg = m.jg; showJudge(m.jg); }
      if (!m.jg) lastJg = '';
      if (m.snd) playSnd(m.snd); else lastSnd = '';
      if (m.st === 'over' && prevSt !== 'over') showGameOver();
      if (m.st !== 'over' && overEl) { overEl.remove(); overEl = null; }
    }

    // ---- 로컬 AI 연습 엔진 (MATDRIVE 타이밍 서클) ----
    function startAi(diff) {
      aiDiff = diff;
      if (lobEl) { lobEl.remove(); lobEl = null; }
      if (overEl) { overEl.remove(); overEl = null; }
      myRole = 1; setViewMode('ai');
      var aname = diff === 0 ? 'AI (쉬움)' : diff === 1 ? 'AI (보통)' : 'AI (고수)';
      gs = {
        st: 'countdown', tg: targetPts, p1n: myName() || '나', p2n: aname,
        s1: 0, s2: 0, sv: 1, rl: 0, br: 0, kmh: 0, mk: 0,
        p1x: 0, p2x: 0, p1s: 0, p2s: 0,
        sh: [0, 0.08, 0, 0.92, 0, 1.15, 0.34, 0, 'serve', 2, 0],
        b: [0, 0.08, 0.22, 0, 0, 0, 0, 0], spc: 0, ct: 3, w: 0, r1: false, r2: false,
        cdT: 2.0, ptT: 0, aiDone: false
      };
      trail.length = 0; sparks.length = 0; rings.length = 0;
      showCallout('AI 연습 시작!', '#5BE7FF');
    }
    function aiLaunchServe() {
      var sv = gs.sv, to = sv === 1 ? 2 : 1;
      var fx = (Math.random() - 0.5) * 0.4, tx = (Math.random() - 0.5) * 0.85;
      var fy = sv === 1 ? 0.06 : 0.94, ty = sv === 1 ? 0.92 : 0.08;
      gs.sh = [fx, fy, tx, ty, 0, 0.82, 0.35, (Math.random() - 0.5) * 0.4, 'serve', to, 1];
      if (sv === 1) { gs.p1x = fx; gs.p1s = 0.22; } else { gs.p2x = fx; gs.p2s = 0.22; }
      gs.aiDone = false; gs.kmh = 92; gs.mk = Math.max(gs.mk, gs.kmh);
      syncBallFromShot();
      playSnd('serve'); lastSnd = '';
    }
    function aiProcessShot(who, kind, aim, spinIn, errOverride) {
      var sh = gs.sh;
      if (!sh[10] || sh[9] !== who) return;
      var p = sh[4] / Math.max(0.2, sh[5]);
      if (p < 0.48) return;
      var err = errOverride !== undefined ? errOverride : Math.abs(p - 1.0);
      var nextDur = 0.72, nextArc = 0.34, nextKind = 'drive', nextSpin = spinIn * 0.85, nextKmh = 98;
      if (kind === 'block') {
        if (err > 0.28) return;
        nextDur = 0.72; nextArc = 0.34; nextKind = 'block'; nextSpin = 0; nextKmh = 98;
        showJudge('BLOCK'); showCallout('🛡️ 블록!', '#5EEAD4'); playSnd('hit'); lastSnd = '';
      } else if (kind === 'cut') {
        if (err <= 0.15) {
          nextDur = 0.92; nextArc = 0.24; nextKind = 'cut'; nextSpin = -0.8; nextKmh = 82;
          showJudge('PERFECT!'); showCallout('🌀 퍼펙트 커트!', '#5EEAD4'); playSnd('drive'); lastSnd = '';
        } else if (err <= 0.27) {
          nextDur = 0.84; nextArc = 0.32; nextKind = 'cut'; nextSpin = -0.45; nextKmh = 88;
          showJudge('GOOD'); showCallout('🌀 커트!', '#5BE7FF'); playSnd('hit'); lastSnd = '';
        } else if (err <= 0.30) {
          nextDur = 0.88; nextArc = 0.64; nextKind = 'popup'; nextSpin = 0; nextKmh = 72;
          showJudge(p < 1 ? 'EARLY' : 'LATE'); showCallout('⚠️ 찬스볼!', '#FFE066'); playSnd('hit'); lastSnd = '';
        } else {
          return;
        }
      } else {
        if (err <= 0.11) {
          if (sh[8] === 'popup') {
            nextDur = Math.max(0.32, 0.42 - gs.rl * 0.01); nextArc = 0.22; nextKind = 'smash';
            nextKmh = Math.round(168 + Math.min(44, gs.rl * 3));
            showJudge('PERFECT!'); showCallout('💥 SMASH!', '#FF5C8A'); playSnd('smash'); lastSnd = '';
          } else if (sh[8] === 'drive' || sh[8] === 'counter' || sh[8] === 'smash') {
            nextDur = Math.max(0.35, Math.min(0.56, sh[5] * 0.86)); nextArc = 0.26; nextKind = 'counter';
            nextKmh = Math.round(146 + Math.min(50, gs.rl * 4));
            showJudge('PERFECT!'); showCallout('🔥 맞드라이브!', '#FF8A3D'); playSnd('smash'); lastSnd = '';
          } else {
            nextDur = Math.max(0.40, 0.62 - gs.rl * 0.02); nextArc = 0.28; nextKind = 'drive';
            nextKmh = Math.round(124 + Math.min(38, gs.rl * 3));
            showJudge('PERFECT!'); showCallout('⚡ 퍼펙트 드라이브!', '#FFE066'); playSnd('drive'); lastSnd = '';
          }
          nextSpin = spinIn * 1.25;
        } else if (err <= 0.21) {
          nextDur = Math.max(0.44, 0.68 - gs.rl * 0.018); nextArc = 0.33; nextKind = 'drive';
          nextKmh = Math.round(110 + Math.min(35, gs.rl * 2));
          showJudge('GOOD'); showCallout('⚡ 드라이브', '#5BE7FF'); playSnd('drive'); lastSnd = '';
        } else if (err <= 0.30) {
          nextDur = 0.88; nextArc = 0.64; nextKind = 'popup'; nextSpin = 0; nextKmh = 72;
          showJudge(p < 1 ? 'EARLY' : 'LATE'); showCallout('⚠️ 뜬 공! 스매시 찬스!', '#FFE066'); playSnd('hit'); lastSnd = '';
        } else {
          return;
        }
      }
      var pos = evalShot(sh, p);
      var pt = courtToScreen(pos.x, pos.y, pos.z);
      if (nextKind === 'counter' || nextKind === 'smash') spawnSparks(pt.x, pt.y, '#FF8A3D', 18);
      else if (nextKind === 'drive' || nextKind === 'cut') spawnSparks(pt.x, pt.y, '#5BE7FF', 10);
      gs.rl++; if (gs.rl > gs.br) gs.br = gs.rl;
      gs.kmh = nextKmh; if (gs.kmh > gs.mk) gs.mk = gs.kmh;
      if (who === 1) { gs.p1x = sh[2]; gs.p1s = 0.24; } else { gs.p2x = sh[2]; gs.p2s = 0.24; }
      var nextTo = who === 1 ? 2 : 1, nextTy = nextTo === 2 ? 0.92 : 0.08;
      var nextTx = Math.max(-0.82, Math.min(0.82, aim * 0.78));
      gs.sh = [sh[2], sh[3], nextTx, nextTy, 0, nextDur, nextArc, nextSpin, nextKind, nextTo, 1];
      gs.aiDone = false;
      syncBallFromShot();
    }
    function updateAi(dt) {
      if (gs.p1s > 0) gs.p1s = Math.max(0, gs.p1s - dt);
      if (gs.p2s > 0) gs.p2s = Math.max(0, gs.p2s - dt);
      if (gs.st === 'countdown') {
        gs.cdT -= dt; gs.ct = Math.ceil(gs.cdT);
        if (gs.cdT <= 0) { gs.st = 'playing'; gs.ct = 0; aiLaunchServe(); }
        return;
      }
      if (gs.st === 'point') {
        gs.ptT -= dt;
        if (gs.ptT <= 0) { gs.st = 'playing'; aiLaunchServe(); }
        return;
      }
      if (gs.st !== 'playing' || !gs.sh[10]) return;
      var sh = gs.sh, prevP = sh[4] / Math.max(0.2, sh[5]);
      sh[4] += dt;
      var curP = sh[4] / Math.max(0.2, sh[5]);
      if (prevP < 0.72 && curP >= 0.72) { playSnd('bounce'); lastSnd = ''; }
      if (sh[9] === 1) gs.p1x += (sh[2] - gs.p1x) * Math.min(1, dt * 14);
      if (sh[9] === 2) gs.p2x += (sh[2] - gs.p2x) * Math.min(1, dt * 14);

      if (sh[9] === 2 && !gs.aiDone && curP >= 0.95) {
        gs.aiDone = true;
        var missProb = (sh[8] === 'counter' || sh[8] === 'smash') ? (aiDiff === 0 ? 0.45 : aiDiff === 1 ? 0.28 : 0.14) : (aiDiff === 0 ? 0.18 : aiDiff === 1 ? 0.08 : 0.02);
        if (Math.random() >= missProb) {
          var perfProb = aiDiff === 0 ? 0.25 : aiDiff === 1 ? 0.55 : 0.85;
          var err = Math.random() < perfProb ? 0.04 : 0.14;
          var k = Math.random() < 0.18 ? 'cut' : Math.random() < 0.15 ? 'block' : 'drive';
          aiProcessShot(2, k, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.2, err);
        }
      }
      syncBallFromShot();
      if (curP > 1.24) {
        var scorer = sh[9] === 1 ? 2 : 1;
        if (scorer === 1) gs.s1++; else gs.s2++;
        gs.rl = 0; gs.kmh = 0; sh[10] = 0;
        var winLead = Math.abs(gs.s1 - gs.s2) >= 2;
        if ((gs.s1 >= gs.tg || gs.s2 >= gs.tg) && winLead) {
          gs.st = 'over'; gs.w = gs.s1 > gs.s2 ? 1 : 2;
          showCallout('🏆 ' + (gs.w === 1 ? gs.p1n : gs.p2n) + ' 승리!', '#FFE066');
          playSnd('win'); lastSnd = ''; showGameOver();
        } else {
          var tot = gs.s1 + gs.s2, deuce = gs.s1 >= gs.tg - 1 && gs.s2 >= gs.tg - 1;
          gs.sv = deuce ? (tot % 2 === 0 ? 1 : 2) : (Math.floor(tot / 2) % 2 === 0 ? 1 : 2);
          gs.st = 'point'; gs.ptT = 0.85;
          gs.sh = [0, gs.sv === 1 ? 0.92 : 0.08, 0, gs.sv === 1 ? 0.08 : 0.92, 0, 1.15, 0.34, 0, 'serve', gs.sv === 1 ? 2 : 1, 0];
          syncBallFromShot();
          showJudge('MISS'); showCallout(deuce && gs.s1 === gs.s2 ? '⚖️ 듀스!' : (scorer === 1 ? gs.p1n : gs.p2n) + ' 득점!', '#5BE7FF');
          playSnd('point'); lastSnd = '';
        }
      }
    }

    // ---- 좌표 변환 (플레이어 2.5D 원근 / 칠판 16:9 중계) ----
    function lerp(a, b, t) { return a + (b - a) * t; }
    function use3D() { return !!p3d && (mode === 'online' || mode === 'ai' || mode === 'spec'); }
    function courtToScreen(cx, cy, cz) {
      if (use3D()) { var q = p3d.project(cx, cy, cz); return { x: (q.x - OX) / SC, y: (q.y - OY) / SC, sc: q.sc }; }
      if (mode === 'spec') {
        // 가로 중계 코트: P1 왼쪽(y=0 -> x=160), P2 오른쪽(y=1 -> x=960)
        var x = 160 + cy * 800;
        var y = 350 + cx * 155 - cz * 165;
        return { x: x, y: y, sc: 1 };
      }
      var fx = myRole === 2 ? -cx : cx;
      var fy = myRole === 2 ? 1 - cy : cy;
      var hw = lerp(310, 175, fy);
      var x2 = 400 + fx * hw;
      var y2 = 545 - fy * 380 - cz * lerp(180, 110, fy);
      return { x: x2, y: y2, sc: lerp(1, 0.56, fy) };
    }

    // ---- 샷 전송 (MATDRIVE: 드라이브/커트/블록) ----
    function sendShot(kind, aim, spin) {
      if (gs.st !== 'playing' || !gs.sh[10] || gs.sh[9] !== myRole) return;
      var p = gs.sh[4] / Math.max(0.2, gs.sh[5]);
      var adjAim = myRole === 2 ? -aim : aim;
      var adjSpin = myRole === 2 ? -spin : spin;
      if (mode === 'ai') {
        aiProcessShot(1, kind, adjAim, adjSpin);
      } else if (mode === 'online' && ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ t: 'shot', kind: kind, aim: adjAim, spin: adjSpin, p: +p.toFixed(3) }));
      }
    }

    // ---- 로비 & 종료 오버레이 ----
    function fetchRooms() {
      fetch('/api/tt/rooms', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!alive || mode !== 'lobby' || !lobRoomsEl) return;
          var list = (j && j.rooms) || [];
          lobRoomsEl.innerHTML = '';
          if (!list.length) {
            lobRoomsEl.appendChild(el('div', 'gm-pp-empty', '아직 열린 방이 없어요. 방을 만들거나 AI로 연습해 보세요!'));
            return;
          }
          list.forEach(function (rm) {
            var row = el('div', 'gm-pp-room');
            var info = el('div', 'gm-pp-rinfo');
            var badge = rm.status === 'waiting' ? '🟡 대기중' : '🔴 LIVE';
            info.appendChild(el('b', null, badge + ' · ' + rm.p1 + (rm.p2 ? ' vs ' + rm.p2 : ' (상대 대기)')));
            info.appendChild(el('small', null, rm.status === 'waiting' ? rm.target + '점 매치' : rm.s1 + ' : ' + rm.s2 + ' · 관전 ' + rm.specs + '명'));
            var act = el('button', 'gm-btn' + (rm.status === 'waiting' ? ' pri' : ''), rm.status === 'waiting' ? '⚡ 참가' : '📺 관전');
            act.type = 'button';
            act.addEventListener('click', function () {
              connectWs(function (sock) {
                sock.send(JSON.stringify({ t: rm.status === 'waiting' ? 'join' : 'spectate', id: rm.id, name: myName() }));
              });
            });
            row.appendChild(info); row.appendChild(act); lobRoomsEl.appendChild(row);
          });
        }).catch(function () {});
    }
    function showLobby() {
      closeWs();
      if (overEl) { overEl.remove(); overEl = null; }
      if (lobEl) { lobEl.remove(); lobEl = null; }
      setViewMode('lobby');
      lobEl = el('div', 'gm-pp-lob');
      var card = el('div', 'gm-pp-card');
      card.appendChild(el('h2', null, '🏓 맞드라이브 탁구'));
      card.appendChild(el('div', 'gm-pp-sub', '각자 패드에서 실시간 1:1 대결! 공이 올 때 🔥 드라이브로 맞받아치세요'));

      var tgRow = el('div', 'gm-pp-row');
      var b7 = el('button', 'gm-btn' + (targetPts === 7 ? ' pri' : ''), '7점 경기');
      var b11 = el('button', 'gm-btn' + (targetPts === 11 ? ' pri' : ''), '11점 경기');
      var bCreate = el('button', 'gm-big', '🏟 방 만들기 (1:1)');
      [b7, b11, bCreate].forEach(function (b) { b.type = 'button'; });
      b7.addEventListener('click', function () { targetPts = 7; b7.classList.add('pri'); b11.classList.remove('pri'); });
      b11.addEventListener('click', function () { targetPts = 11; b11.classList.add('pri'); b7.classList.remove('pri'); });
      bCreate.addEventListener('click', function () {
        connectWs(function (sock) { sock.send(JSON.stringify({ t: 'create', target: targetPts, name: myName() })); });
      });
      tgRow.appendChild(b7); tgRow.appendChild(b11); tgRow.appendChild(bCreate);
      card.appendChild(tgRow);

      card.appendChild(el('div', 'gm-pp-sec', '진행 중인 방'));
      lobRoomsEl = el('div', 'gm-pp-rooms');
      card.appendChild(lobRoomsEl);

      card.appendChild(el('div', 'gm-pp-sec', '🤖 혼자 AI 연습'));
      var aiRow = el('div', 'gm-pp-row');
      [['쉬움', 0], ['보통', 1], ['고수', 2]].forEach(function (d) {
        var ab = el('button', 'gm-btn', d[0]); ab.type = 'button';
        ab.addEventListener('click', function () { startAi(d[1]); });
        aiRow.appendChild(ab);
      });
      card.appendChild(aiRow);
      lobEl.appendChild(card); root.appendChild(lobEl);
      fetchRooms();
      clearInterval(pollT);
      pollT = setInterval(function () { if (alive && mode === 'lobby') fetchRooms(); }, 2500);
    }
    function backToLobby() {
      if (specMode) {
        close();
        hub({ onExit: opts.onExit, tab: 'broadcast' });
        return;
      }
      showLobby();
    }
    function showGameOver() {
      if (overEl || mode === 'spec') return;
      overEl = el('div', 'cg-ask');
      var card = el('div', 'cg-askc');
      var win = gs.w === myRole;
      card.appendChild(el('h2', null, win ? '🏆 승리!' : '아쉬운 패배!'));
      card.appendChild(el('div', 'cg-asks', gs.p1n + ' ' + gs.s1 + ' : ' + gs.s2 + ' ' + gs.p2n + ' · 최고 ' + gs.mk + ' km/h · 최장 랠리 ' + gs.br));
      var row = el('div', 'cg-askr');
      var bRe = el('button', 'gm-big', '🔁 재대결'); bRe.type = 'button';
      var bLb = el('button', 'gm-big out', '로비로'); bLb.type = 'button';
      bRe.addEventListener('click', function () {
        if (mode === 'ai') { startAi(aiDiff); }
        else if (ws && ws.readyState === 1) { ws.send(JSON.stringify({ t: 'rematch' })); bRe.disabled = true; bRe.textContent = '상대 대기 중...'; }
      });
      bLb.addEventListener('click', backToLobby);
      row.appendChild(bRe); row.appendChild(bLb); card.appendChild(row);
      overEl.appendChild(card); root.appendChild(overEl);
    }

    // ---- 그리기 ----
    // 선수(사람)와 라켓: view = 'far'(맞은편 선수, 정면) | 'near'(나, 뒷모습) | 'L' | 'R'(중계 화면 좌우 선수, 옆모습)
    function limb(x1, y1, x2, y2, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt'; }
    function drawRacket(cx, cy, swing, col, view) {
      var pt = courtToScreen(cx, cy, 0.04), sc = pt.sc, SKIN = '#f1c08e', HAIR = '#1d1a2b', SHORTS = '#1e2748';
      var p = swing > 0 ? 1 - swing / 0.24 : 0, ox = swing > 0 ? (p - 0.5) * 46 : 0, oy = swing > 0 ? -Math.sin(p * Math.PI) * 14 : 0;   // 스윙 모션
      if (view === 'R') ox = -ox;
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(sc, sc);
      var hx = ox, hy = 20 + oy;   // 손(라켓 손잡이) 위치
      if (view === 'far') {
        limb(-17, -80, -26, -40, 11, col); limb(-26, -40, -22, -6, 9, SKIN);          // 왼팔
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-22, -98, 44, 84, 12) : ctx.rect(-22, -98, 44, 84); ctx.fill();   // 몸통
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(-4, -98, 8, 84);
        ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(0, -121, 17, 0, 6.283); ctx.fill();   // 머리
        ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(0, -125, 17, Math.PI, 0); ctx.fill(); ctx.fillRect(-17, -126, 34, 6);
        ctx.fillStyle = '#1b1626'; ctx.fillRect(-8, -118, 4, 4); ctx.fillRect(4, -118, 4, 4);   // 눈
        limb(17, -82, hx * 0.6 + 10, hy - 14, 11, col); limb(hx * 0.6 + 10, hy - 14, hx, hy, 9, SKIN);   // 라켓 든 팔
      } else if (view === 'near') {
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-30, 66, 60, 120, 16) : ctx.rect(-30, 66, 60, 120); ctx.fill();   // 등
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-3, 70, 6, 110);
        ctx.fillStyle = SKIN; ctx.fillRect(-8, 54, 16, 16);   // 목
        ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(0, 44, 22, 0, 6.283); ctx.fill();   // 뒷머리
        limb(26, 84, hx * 0.6 + 14, hy + 38, 13, col); limb(hx * 0.6 + 14, hy + 38, hx, hy + 6, 10, SKIN);   // 라켓 든 팔
        limb(-26, 88, -34, 130, 13, col);
      } else {   // 옆모습 (중계): L은 오른쪽을, R은 왼쪽을 봄
        var d = view === 'L' ? -1 : 1, bx = d * 66;
        ctx.fillStyle = SHORTS; ctx.fillRect(bx - 12, 22, 24, 10); limb(bx - 6, 30, bx - 10, 78, 9, SKIN); limb(bx + 6, 30, bx + 12, 78, 9, SKIN);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 15, -46, 30, 72, 10) : ctx.rect(bx - 15, -46, 30, 72); ctx.fill();
        ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(bx, -64, 17, 0, 6.283); ctx.fill();
        ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(bx - d * 2, -68, 17, Math.PI, 0); ctx.fill(); ctx.fillRect(bx - 17, -69, 34, 5);
        ctx.fillStyle = '#1b1626'; ctx.fillRect(bx - d * 9 - 2, -64, 4, 4);   // 눈
        limb(bx - d * 6, -34, bx * 0.5 - d * 6 + hx * 0.5, hy - 24, 10, col); limb(bx * 0.5 - d * 6 + hx * 0.5, hy - 24, hx - d * 2, hy, 8, SKIN);
      }
      if (swing > 0) {
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.arc(hx, hy - 24, 38, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.translate(hx, hy - 20);
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-5, 10, 10, 18);
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 24, 15, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    function drawPlayerView() {
      if (use3D()) { p3d.render(gs, myRole, 1 / 60, 'play'); drawPlayerHud(); return; }
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#070b1f'); g.addColorStop(1, '#10183a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rad = ctx.createRadialGradient(400, 320, 20, 400, 320, 440);
      rad.addColorStop(0, 'rgba(70,130,255,.18)'); rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad; ctx.fillRect(0, 0, W, H);

      // 2.5D 원근 탁구대
      var tl = courtToScreen(-1, 1, 0), tr = courtToScreen(1, 1, 0), br = courtToScreen(1, 0, 0), bl = courtToScreen(-1, 0, 0);
      ctx.fillStyle = '#0c3b7a';
      ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 3; ctx.stroke();
      // 가운데 선
      var mt = courtToScreen(0, 1, 0), mb = courtToScreen(0, 0, 0);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(mt.x, mt.y); ctx.lineTo(mb.x, mb.y); ctx.stroke();
      // 네트 (y=0.5)
      var nl = courtToScreen(-1.04, 0.5, 0), nr = courtToScreen(1.04, 0.5, 0);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(nl.x, nl.y - 26, nr.x - nl.x, 26);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(nl.x, nl.y - 26); ctx.lineTo(nr.x, nr.y - 26); ctx.stroke();

      // 상대 & 내 라켓
      var oppX = myRole === 2 ? gs.p1x : gs.p2x, oppS = myRole === 2 ? gs.p1s : gs.p2s;
      var myX = myRole === 2 ? gs.p2x : gs.p1x, myS = myRole === 2 ? gs.p2s : gs.p1s;
      drawRacket(oppX, myRole === 2 ? 0.04 : 0.96, oppS, '#FF5C8A', 'far');
      drawRacket(myX, myRole === 2 ? 0.96 : 0.04, myS, '#5BE7FF', 'near');

      // 공 그림자 & 꼬리 & 공
      var b = gs.b, sh = courtToScreen(b[0], b[1], 0), bp = courtToScreen(b[0], b[1], b[2]);
      ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 11 * sh.sc, 6 * sh.sc, 0, 0, 6.283); ctx.fill();
      var pwr = b[7] || 0;
      trail.forEach(function (t, i) {
        ctx.globalAlpha = (i + 1) / trail.length * 0.42;
        ctx.fillStyle = pwr === 2 ? '#FF8A3D' : pwr === 1 ? '#5BE7FF' : '#fff';
        ctx.beginPath(); ctx.arc(t.x, t.y, 9 * t.sc * (0.4 + 0.5 * i / trail.length), 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (!LITE && pwr > 0) { ctx.shadowColor = pwr === 2 ? '#FF8A3D' : '#5BE7FF'; ctx.shadowBlur = 16; }
      ctx.fillStyle = pwr === 2 ? '#FFE08A' : '#fff';
      ctx.beginPath(); ctx.arc(bp.x, bp.y, 10 * bp.sc, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;

      drawPlayerHud();
    }

    function drawTimingCircle(sh) {
      if (gs.st !== 'playing' || !sh[10]) return;
      if (mode !== 'spec' && sh[9] !== myRole) return;
      var p = sh[4] / Math.max(0.2, sh[5]);
      var tgt = courtToScreen(sh[2], sh[3], 0.02);
      var baseR = (mode === 'spec' ? 30 : 36) * Math.max(0.75, Math.min(1.4, tgt.sc || 1));
      var outerR = baseR * (1 + Math.max(-0.2, 1 - p) * 2.1);
      var perf = Math.abs(p - 1) <= 0.11, good = Math.abs(p - 1) <= 0.21;
      var col = sh[8] === 'popup' ? '#FF5C8A' : perf ? '#FFE066' : good ? '#5BE7FF' : 'rgba(255,255,255,.82)';

      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = perf ? 4.5 : 3;
      ctx.beginPath(); ctx.arc(tgt.x, tgt.y, baseR, 0, 6.283); ctx.stroke();
      if (perf) {
        ctx.fillStyle = 'rgba(255,224,102,.22)';
        ctx.beginPath(); ctx.arc(tgt.x, tgt.y, baseR, 0, 6.283); ctx.fill();
      }
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(tgt.x, tgt.y, Math.max(4, outerR), 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 1;
      if (sh[8] === 'popup') {
        ctx.fillStyle = '#FF5C8A'; ctx.font = '900 14px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('💥 SMASH!', tgt.x, tgt.y - baseR - 12);
      } else if (perf && mode !== 'spec') {
        ctx.fillStyle = '#FFE066'; ctx.font = '900 14px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('NOW!', tgt.x, tgt.y - baseR - 12);
      }
      ctx.restore();
    }

    function drawPlayerHud() {
      drawTimingCircle(gs.sh);
      if (swActive && swPts.length > 1) {
        ctx.strokeStyle = '#5BE7FF'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(swPts[0].x, swPts[0].y);
        for (var i = 1; i < swPts.length; i++) ctx.lineTo(swPts[i].x, swPts[i].y);
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      // 상단 스코어보드
      ctx.fillStyle = 'rgba(10,14,34,.82)'; ctx.fillRect(0, 0, W, 58);
      ctx.fillStyle = '#5BE7FF'; ctx.font = '800 18px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(myRole === 2 ? gs.p2n : gs.p1n, 18, 29);
      ctx.fillStyle = '#FF7C9C'; ctx.textAlign = 'right';
      ctx.fillText(myRole === 2 ? gs.p1n : gs.p2n, W - 18, 29);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '900 28px system-ui,sans-serif';
      var mySc = myRole === 2 ? gs.s2 : gs.s1, opSc = myRole === 2 ? gs.s1 : gs.s2;
      ctx.fillText(mySc + '  :  ' + opSc, W / 2, 24);
      ctx.fillStyle = '#9BA8BC'; ctx.font = '700 13px system-ui,sans-serif';
      ctx.fillText('랠리 ' + gs.rl + (gs.kmh > 0 ? ' · ' + gs.kmh + ' km/h' : '') + (gs.spc > 0 ? ' · 👁 ' + gs.spc : ''), W / 2, 46);
      if (gs.rl < 2 && gs.st === 'playing') {
        ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = '700 13px system-ui,sans-serif';
        ctx.fillText('원 줄어들 때 ↑ 스와이프: 드라이브 · ↓: 커트 · 탭: 블록', W / 2, H - 18);
      }
    }

    function drawSpecView() {
      if (use3D()) { p3d.render(gs, 1, 1 / 60, 'spec'); drawSpecHud(); return; }
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#060919'); g.addColorStop(1, '#111635');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // 가로 토너먼트 탁구대 (160..960, y 195..505)
      ctx.fillStyle = '#0b3874'; ctx.fillRect(160, 195, 800, 310);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(160, 195, 800, 310);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(160, 350); ctx.lineTo(960, 350); ctx.stroke();
      // 중앙 네트
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(556, 182, 8, 336);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(560, 182); ctx.lineTo(560, 518); ctx.stroke();

      // P1(좌), P2(우) 라켓
      drawRacket(gs.p1x, 0.03, gs.p1s, '#5BE7FF', 'L');
      drawRacket(gs.p2x, 0.97, gs.p2s, '#FF5C8A', 'R');

      // 공 그림자 & 꼬리 & 공
      var b = gs.b, sh = courtToScreen(b[0], b[1], 0), bp = courtToScreen(b[0], b[1], b[2]);
      ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 12, 7, 0, 0, 6.283); ctx.fill();
      var pwr = b[7] || 0;
      trail.forEach(function (t, i) {
        ctx.globalAlpha = (i + 1) / trail.length * 0.45;
        ctx.fillStyle = pwr === 2 ? '#FF8A3D' : pwr === 1 ? '#5BE7FF' : '#fff';
        ctx.beginPath(); ctx.arc(t.x, t.y, 10 * (0.4 + 0.5 * i / trail.length), 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (!LITE && pwr > 0) { ctx.shadowColor = pwr === 2 ? '#FF8A3D' : '#5BE7FF'; ctx.shadowBlur = 18; }
      ctx.fillStyle = pwr === 2 ? '#FFE08A' : '#fff';
      ctx.beginPath(); ctx.arc(bp.x, bp.y, 11, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;

      drawSpecHud();
    }

    function drawSpecHud() {
      drawTimingCircle(gs.sh);
      // 상단 방송 스코어보드
      ctx.fillStyle = 'rgba(10,14,34,.88)'; ctx.fillRect(40, 58, W - 80, 74);
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 1.5; ctx.strokeRect(40, 58, W - 80, 74);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(58, 76, 62, 24);
      ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('● LIVE', 89, 88);

      ctx.textAlign = 'left'; ctx.fillStyle = '#5BE7FF'; ctx.font = '800 24px system-ui,sans-serif';
      ctx.fillText(gs.p1n, 138, 95);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FF7C9C';
      ctx.fillText(gs.p2n, W - 150, 95);

      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 40px system-ui,sans-serif';
      ctx.fillText(gs.s1 + '  :  ' + gs.s2, W / 2, 86);
      ctx.fillStyle = '#FFE066'; ctx.font = '800 15px system-ui,sans-serif';
      ctx.fillText('RALLY ' + gs.rl + ' · ' + gs.kmh + ' km/h (최고 ' + gs.mk + ')', W / 2, 118);
      ctx.textAlign = 'right'; ctx.fillStyle = '#9BA8BC'; ctx.font = '700 14px system-ui,sans-serif';
      ctx.fillText('👁 ' + gs.spc + '명 시청', W - 56, 95);
    }

    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); if (use3D()) ctx.clearRect(0, 0, SW, SH); else { ctx.fillStyle = '#05071a'; ctx.fillRect(0, 0, SW, SH); }
      ctx.save(); ctx.translate(OX, OY); ctx.scale(SC, SC);
      if (mode === 'spec') drawSpecView(); else drawPlayerView();
      sparks.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 4, 4); });
      rings.forEach(function (r) { ctx.globalAlpha = Math.max(0, r.life / 0.28); ctx.strokeStyle = r.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke(); });
      ctx.globalAlpha = 1;
      if (gs.st === 'countdown' && gs.ct > 0) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFE066';
        ctx.font = '900 72px system-ui,sans-serif'; ctx.fillText(String(gs.ct), W / 2, H * 0.45);
      } else {
        if (callout.t > 0) {
          ctx.globalAlpha = Math.min(1, callout.t * 2);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = callout.col;
          ctx.font = '900 ' + (mode === 'spec' ? 42 : 34) + 'px system-ui,sans-serif';
          ctx.fillText(callout.txt, W / 2, H * 0.24);
        }
        if (judgePop.t > 0) {
          ctx.globalAlpha = Math.min(1, judgePop.t * 2.2);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = judgePop.col;
          ctx.font = '900 ' + (mode === 'spec' ? 28 : 24) + 'px system-ui,sans-serif';
          ctx.fillText(judgePop.txt, W / 2, H * 0.34);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
      if (mode === 'ai') updateAi(dt);
      else if (mode === 'online' || mode === 'spec') {
        if (gs.p1s > 0) gs.p1s = Math.max(0, gs.p1s - dt);
        if (gs.p2s > 0) gs.p2s = Math.max(0, gs.p2s - dt);
        if (gs.st === 'playing' && gs.sh[10]) {
          gs.sh[4] = Math.min(gs.sh[5] * 1.24, gs.sh[4] + dt);
          if (gs.sh[9] === 1) gs.p1x += (gs.sh[2] - gs.p1x) * Math.min(1, dt * 14);
          if (gs.sh[9] === 2) gs.p2x += (gs.sh[2] - gs.p2x) * Math.min(1, dt * 14);
        }
        syncBallFromShot();
      }
      if (gs.st === 'playing' && gs.sh[10]) {
        var bp = courtToScreen(gs.b[0], gs.b[1], gs.b[2]);
        trail.push(bp); if (trail.length > (LITE ? 5 : 10)) trail.shift();
      } else if (trail.length) trail.length = 0;
      for (var i = sparks.length - 1; i >= 0; i--) { var p = sparks[i]; p.life -= dt; if (p.life <= 0) sparks.splice(i, 1); else { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
      for (var j = rings.length - 1; j >= 0; j--) { var r = rings[j]; r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 12); if (r.life <= 0) rings.splice(j, 1); }
      if (callout.t > 0) callout.t -= dt;
      if (judgePop.t > 0) judgePop.t -= dt;
      draw();
    }

    actBar = el('div', 'gm-pp-acts'); actBar.style.display = 'none';
    [['🛡️ 블록', 'block'], ['🌀 커트', 'cut'], ['🔥 드라이브', 'drive']].forEach(function (a) {
      var b = el('button', 'gm-pp-act' + (a[1] === 'drive' ? ' hot' : ''), a[0]); b.type = 'button';
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); sendShot(a[1], swAimKey, swAimKey); });
      actBar.appendChild(b);
    });
    root.appendChild(actBar);

    function ptXY(e) { return { x: (e.clientX - OX) / SC, y: (e.clientY - OY) / SC }; }
    function onDown(e) {
      if (mode !== 'online' && mode !== 'ai') return;
      swActive = true; swPts = [ptXY(e)];
    }
    function onMove(e) {
      if (!swActive) return;
      swPts.push(ptXY(e)); if (swPts.length > 16) swPts.shift();
    }
    function onUp(e) {
      if (!swActive) return;
      swActive = false;
      var p0 = swPts[0], p1 = ptXY(e);
      swPts = [];
      if (!p0) return;
      var dx = p1.x - p0.x, dy = p1.y - p0.y;
      if (dy < -24) sendShot('drive', Math.max(-1, Math.min(1, dx / 140)), Math.max(-1, Math.min(1, dx / 180)));
      else if (dy > 24) sendShot('cut', Math.max(-1, Math.min(1, dx / 160)), -0.7);
      else sendShot('block', 0, 0);
    }
    function kd(e) {
      var k = e.key.toLowerCase(); if (k === 'escape') { close(); return; }
      keys[k] = true;
      swAimKey = (keys.arrowleft || keys.a) ? -0.7 : (keys.arrowright || keys.d) ? 0.7 : 0;
      if (k === ' ' || k === 'arrowup' || k === 'w') { e.preventDefault(); sendShot('drive', swAimKey, swAimKey); }
      else if (k === 'arrowdown' || k === 's') { e.preventDefault(); sendShot('cut', swAimKey, -0.7); }
      else if (k === 'shift' || k === 'b') { sendShot('block', 0, 0); }
    }
    function ku(e) {
      keys[e.key.toLowerCase()] = false;
      swAimKey = (keys.arrowleft || keys.a) ? -0.7 : (keys.arrowright || keys.d) ? 0.7 : 0;
    }
    function close() {
      if (!alive) return; alive = false;
      cancelAnimationFrame(raf); clearInterval(pollT); clearTimeout(rcTimer); closeWs(); if (p3d) { p3d.dispose(); p3d = null; }
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', resize);
      root.remove(); curP = null;
      if (opts.onExit) opts.onExit();
    }

    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    window.addEventListener('resize', resize);
    btnX.addEventListener('click', close);
    btnL.addEventListener('click', backToLobby);
    btnS.addEventListener('click', function () { sound = !sound; btnS.textContent = sound ? (mode === 'spec' ? '🔊 중계음' : '🔊 소리') : (mode === 'spec' ? '🔇 음소거' : '🔇 소리'); beep(520, 0.08, 0.05); });

    resize(); load3D();
    if (opts.spectate) {
      connectWs(function (sock) { sock.send(JSON.stringify({ t: 'spectate', id: opts.spectate })); });
    } else {
      showLobby();
    }
    curP = { close: close, isSpec: function () { return mode === 'spec'; } };
    raf = requestAnimationFrame(frame);
  }

  // 수강신청 체스는 칠판·알림장 화면 위에 겹쳐 띄움(페이지를 떠나지 않아서 원격 조종·방송·알림이 계속 작동)
  var tftFrame = null;
  function closeTft(opts) { if (tftFrame) { try { tftFrame.remove(); } catch (e) {} tftFrame = null; } window.removeEventListener('message', onTftMsg); if (opts && opts.onExit) { try { opts.onExit(); } catch (e) {} } }
  var tftOpts = null;
  function onTftMsg(ev) { if (ev.origin === location.origin && ev.data === 'tft-exit') closeTft(tftOpts); }
  function openTft(qs, opts) {
    if (tftFrame) return; closeAll(); tftOpts = opts || null;
    var f = document.createElement('iframe'); f.src = '/game/?embed=1&b=' + (window.BUILD || Date.now()) + (qs || ''); f.allow = 'autoplay; fullscreen'; f.title = '수강신청 체스';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:8000;background:#0b0b1a'; document.body.appendChild(f); tftFrame = f;
    window.addEventListener('message', onTftMsg);
  }
  // 괴담(전체 화면 이야기, /ghost). 나가기는 iframe 안 버튼이 메시지로 알려 줌
  var ghostFrame = null, ghostOpts = null;
  function closeGhost() { if (ghostFrame) { try { ghostFrame.remove(); } catch (e) {} ghostFrame = null; } window.removeEventListener('message', onGhostMsg); try { if (window.AndroidApp && window.AndroidApp.stopSpeak) window.AndroidApp.stopSpeak(); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  function onGhostMsg(ev) { if (ev.origin !== location.origin || ev.data !== 'ghost-exit') return; var o = ghostOpts; closeGhost(); if (o && o.onExit) { try { o.onExit(); } catch (e) {} } }
  function ghost(opts) {
    if (ghostFrame) return; closeAll(); ghostOpts = opts || null;
    var f = document.createElement('iframe'); f.src = '/ghost?embed=1'; f.allow = 'autoplay; fullscreen'; f.title = '오송고 괴담';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:8000;background:#080b0c'; document.body.appendChild(f); ghostFrame = f;
    window.addEventListener('message', onGhostMsg);
  }
  var unrailedWrap = null, unrailedSpec = null;
  function closeUnrailed(opts) {
    if (unrailedWrap) { try { unrailedWrap.remove(); } catch (e) {} unrailedWrap = null; }
    if (opts && opts.onExit) { try { opts.onExit(); } catch (e) {} }
  }
  function closeUnrailedSpec(opts) {
    if (unrailedSpec) { try { unrailedSpec.close(); } catch (e) {} unrailedSpec = null; }
    if (opts && opts.onExit) { try { opts.onExit(); } catch (e) {} }
  }
  function openUnrailed(opts) {
    if (unrailedWrap) return; closeAll();
    var myName = (window.DATA && window.DATA.me && window.DATA.me.name) ? String(window.DATA.me.name) : '';
    var qs = '?api=' + encodeURIComponent(location.origin) + (myName ? '&name=' + encodeURIComponent(myName) : '');
    var gameUrl = 'https://bldoijoa01-lab.github.io/2-6/' + qs;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:8000;background:#0b1120';
    var splash = document.createElement('div');
    splash.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f8fafc;background:#0b1120;z-index:1;transition:opacity .3s;font-family:monospace';
    splash.innerHTML = '<div style="background:#141b2d;border:4px solid #fbbf24;box-shadow:6px 6px 0 #000;padding:22px 28px;text-align:center"><div style="font-size:40px;margin-bottom:8px">🚂</div><div style="font-size:20px;font-weight:800;color:#fde047">언레일드 2 불러오는 중...</div><div style="font-size:13px;color:#cbd5e1;margin-top:6px">도트 UI와 복셀 월드를 준비하고 있어요</div></div>';
    var f = document.createElement('iframe');
    f.src = gameUrl;
    f.allow = 'autoplay; fullscreen; gamepad';
    f.title = '언레일드 2';
    f.style.cssText = 'width:100%;height:100%;border:0;display:block;position:relative;z-index:0';
    f.onload = function () { splash.style.opacity = '0'; setTimeout(function () { try { splash.remove(); } catch (e) {} }, 320); };
    wrap.appendChild(splash);
    wrap.appendChild(f);
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;top:10px;right:10px;z-index:8002;display:flex;gap:6px';
    var nw = document.createElement('a');
    nw.href = gameUrl; nw.target = '_blank'; nw.rel = 'noopener';
    nw.textContent = '↗ 새 창';
    nw.style.cssText = 'padding:6px 10px;background:#1e293b;color:#fff;font-size:12px;text-decoration:none;border:3px solid #64748b;box-shadow:3px 3px 0 #000;font-family:monospace';
    var ex = document.createElement('button');
    ex.type = 'button'; ex.textContent = '✕ 나가기';
    ex.style.cssText = 'padding:6px 10px;background:#dc2626;color:#fff;font-size:12px;border:3px solid #fca5a5;box-shadow:3px 3px 0 #000;cursor:pointer;font-family:monospace';
    ex.addEventListener('click', function () { closeUnrailed(opts); });
    bar.appendChild(nw); bar.appendChild(ex); wrap.appendChild(bar);
    document.body.appendChild(wrap); unrailedWrap = wrap;
  }
  function openUnrailedSpec(code, opts) {
    if (unrailedSpec) return; closeAll();
    var root = document.createElement('div');
    root.style.cssText = 'position:fixed;inset:0;z-index:8000;background:repeating-linear-gradient(0deg,#0b1120 0px,#0b1120 4px,#0f172a 4px,#0f172a 8px);color:#f8fafc;display:flex;flex-direction:column;padding:24px;font-family:monospace';
    var top = document.createElement('div');
    top.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:20px';
    var title = document.createElement('div');
    title.style.cssText = 'font-size:24px;font-weight:900;text-shadow:3px 3px 0 #000';
    title.textContent = '📺 언레일드 2 실시간 중계 · 방 ' + code;
    var exitBtn = document.createElement('button');
    exitBtn.type = 'button'; exitBtn.textContent = '✕ 중계 닫기';
    exitBtn.style.cssText = 'padding:10px 18px;background:#dc2626;color:#fff;font-size:15px;font-weight:700;border:3px solid #fca5a5;box-shadow:4px 4px 0 #000;cursor:pointer;font-family:monospace';
    exitBtn.addEventListener('click', function () { closeUnrailedSpec(opts); });
    top.appendChild(title); top.appendChild(exitBtn); root.appendChild(top);
    var body = document.createElement('div');
    body.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;max-width:980px;width:100%;margin:0 auto';
    root.appendChild(body);
    document.body.appendChild(root);

    function laneHtml(label, color, d) {
      var pct = Math.max(0, Math.min(100, (d && d.pct) || 0));
      var heat = (d && d.heat) || 0;
      var fire = d && d.fire;
      return '<div style="background:#141b2d;border:4px solid ' + color + ';box-shadow:6px 6px 0 #000;padding:18px 22px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">' +
          '<b style="font-size:20px;text-shadow:2px 2px 0 #000">' + label + '</b>' +
          '<span style="font-size:17px;color:' + (fire ? '#f87171' : '#fbbf24') + ';font-weight:800;text-shadow:2px 2px 0 #000">' + (fire ? '🔥 엔진 화재!' : '🌡 온도 ' + heat + '%') + ' · 🪵' + ((d && d.wood) || 0) + ' · 🪨' + ((d && d.iron) || 0) + ' · 🛤' + ((d && d.tracks) || 0) + '</span>' +
        '</div>' +
        '<div style="position:relative;height:38px;background:#050811;border:3px solid #64748b;overflow:hidden">' +
          '<div style="height:100%;width:' + pct + '%;background:repeating-linear-gradient(90deg,' + color + ' 0px,' + color + ' 12px,#0f172a 12px,#0f172a 16px);opacity:.65;transition:width .4s"></div>' +
          '<div style="position:absolute;top:4px;left:calc(' + Math.min(93, pct) + '%);font-size:24px;transition:left .4s">🚂</div>' +
          '<div style="position:absolute;right:12px;top:6px;font-size:18px;font-weight:800;text-shadow:2px 2px 0 #000">' + pct + '% 🏁</div>' +
        '</div>' +
      '</div>';
    }
    function refresh() {
      fetch('/api/unrailed/room?code=' + encodeURIComponent(code), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var rm = j && j.room;
          if (!rm) { body.innerHTML = '<div style="text-align:center;font-size:22px;color:#94a3b8">⏳ 경기 신호를 기다리는 중... (방 ' + code + ')</div>'; return; }
          var modeTxt = rm.mode === '1v1' ? '⚔️ 1v1 대전' : rm.mode === '2v2' ? '👥 2v2 대전' : '🚂 협동 모드';
          var headHtml = '<div style="text-align:center;font-size:20px;color:#cbd5e1;font-weight:700">호스트: ' + (rm.host || '학생') + ' · ' + modeTxt + ' · STAGE ' + (rm.stage || 1) + ' (' + (rm.biome || '초원') + ')</div>';
          var lanes = rm.red ? (laneHtml('🔵 블루 팀', '#3b82f6', rm.blue) + laneHtml('🔴 레드 팀', '#ef4444', rm.red)) : laneHtml('🚂 협동 기차', '#f59e0b', rm.blue);
          var bossHtml = (rm.boss && rm.boss.active) ? '<div style="text-align:center;font-size:20px;color:#fca5a5;font-weight:800;background:rgba(127,29,29,.45);padding:10px;border-radius:12px">👹 볼더 골렘 출현! HP ' + rm.boss.hp + ' / ' + rm.boss.max_hp + '</div>' : '';
          var winHtml = rm.winner ? '<div style="text-align:center;font-size:30px;font-weight:900;color:#fde047;background:rgba(234,179,8,.16);padding:16px;border-radius:14px;border:2px solid #facc15">' + rm.winner + '</div>' : '';
          body.innerHTML = headHtml + lanes + bossHtml + winHtml;
        }).catch(function () {});
    }
    refresh();
    var timer = setInterval(refresh, 1000);
    unrailedSpec = { close: function () { clearInterval(timer); try { root.remove(); } catch (e) {} } };
  }
  var hubOpen = null, hubLite = false;   // 학생(교사·관리자 제외)에게는 맞드라이브·수강신청 체스 두 가지만 보여줌
  function hub(opts) {
    if (hubOpen) return; opts = opts || {}; if (opts.lite !== undefined) hubLite = !!opts.lite;
    var root = el('div', 'gm-hub'), card = el('div', 'gm-hubc'); card.appendChild(el('h2', null, '🎮 미니게임'));
    var tabs = el('div', 'gm-tabs');
    var tGames = el('button', 'gm-tab' + (opts.tab === 'broadcast' ? '' : ' on'), '🎮 게임 목록');
    var tLive = el('button', 'gm-tab' + (opts.tab === 'broadcast' ? ' on' : ''), '📺 실시간 중계');
    var badge = el('span', 'gm-live-badge', ''); badge.style.display = 'none'; tLive.appendChild(badge);
    [tGames, tLive].forEach(function (b) { b.type = 'button'; tabs.appendChild(b); });
    card.appendChild(tabs);

    var isAdmin = !!(window.DATA && window.DATA.me && window.DATA.me.admin);
    var row = el('div', 'gm-hubrow');
    var KIO = !!opts.kiosk;
    var games = [
     ['👻', '오송고 괴담', '불 끄고 골라 듣는 무서운 이야기 5편 (목소리로 읽어 줘요)', function () { ghost(opts); }],
     ['♟️', '수강신청 체스', '오송고 110과목 롤토체스! 방을 만들고 친구들과 같은 판으로 6학기 졸업 도전', function () { openTft('', opts); }],
     ['🏓', '맞드라이브 탁구', '각자 패드에서 1:1 실시간 대결! AI 연습·칠판 생중계', function () { closeHub(); pingpongGame({ onExit: opts.onExit }); }],
     ['⚔️', '2인 대전', '한 화면을 반으로 나눠 마주 보고 결투 (🔥 눌러서 발사)', function () { show({}); }],
     ['⭕', '원 그리기', '한 번에 원을 그려 정확도(%) 도전!', function () { circle({}); }],
     ['💣', '포트리스', '번갈아 대포를 쏴서 상대 탱크를 맞혀요 (바람·지형 파괴)', function () { fortress({}); }],
     ['🧠', '기억력 테스트', '반짝이는 순서를 기억해서 똑같이 눌러요 (3×3)', function () { seqGame({}); }],
     ['🧱', '스와이프 벽돌깨기', '끌어서 조준하고 놓으면 공이 줄줄이! 숫자 벽돌을 깨고 오래 버텨요', function () { swipeGame({}); }],
     ['🏓', '클래식 벽돌깨기', '패들로 공을 튕기는 옛날 벽돌깨기 (멀티볼·폭탄·레이저)', function () { brickGame({}); }]].filter(function (x, i) { return !hubLite || (i > 0 && i < 5); }).filter(function (g) { return !(KIO && (g[1] === '수강신청 체스' || g[1] === '맞드라이브 탁구')); });
    if (isAdmin) games.push(['🚂', '언레일드 2 (관리자)', '달리는 기차 앞에서 선로 깔기! 협동·1v1·2v2 대전·보스전', function () { openUnrailed(opts); }]);
    games.forEach(function (g) {
      var b = el('button', 'gm-hubb'); b.type = 'button'; b.appendChild(el('div', 'gm-hube', g[0])); b.appendChild(el('b', null, g[1])); b.appendChild(el('small', null, g[2])); b.addEventListener('click', g[3]); row.appendChild(b);
    });

    var bcList = el('div', 'gm-bc-list'), tftList = el('div', 'gm-bc-list gm-tft-list'), urList = el('div', 'gm-bc-list');
    function tk() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
    function loadLive() {
      fetch('/api/tt/rooms', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!hubOpen) return;
          var list = (j && j.rooms) || [];
          badge.textContent = String(list.length);
          badge.style.display = list.length ? 'inline-block' : 'none';
          bcList.innerHTML = '';
          if (!list.length) {
            var emp = el('div', 'gm-pp-empty', '지금 진행 중인 실시간 경기가 없어요.');
            var go = el('button', 'gm-big', '🏓 맞드라이브 탁구 열기'); go.type = 'button';
            go.style.marginTop = '14px';
            go.addEventListener('click', function () { closeHub(); pingpongGame({ onExit: opts.onExit }); });
            if (!KIO) { emp.appendChild(document.createElement('br')); emp.appendChild(go); }
            bcList.appendChild(emp);
            return;
          }
          list.forEach(function (rm) {
            var c = el('div', 'gm-bc-card');
            c.appendChild(el('div', 'gm-bc-top', (rm.status === 'waiting' ? '🟡 상대 대기중' : '🔴 LIVE 중계 가능') + ' · ' + rm.target + '점 매치'));
            c.appendChild(el('div', 'gm-bc-score', rm.p1 + '  ' + rm.s1 + ' : ' + rm.s2 + '  ' + (rm.p2 || '대기 중')));
            c.appendChild(el('div', 'gm-bc-meta', '최고 ' + rm.maxKmh + ' km/h · 최장 랠리 ' + rm.bestRally + ' · 👁 ' + rm.specs + '명 시청'));
            var wb = el('button', 'gm-big', '📺 칠판 중계 시작'); wb.type = 'button';
            wb.addEventListener('click', function () { closeHub(); pingpongGame({ spectate: rm.id, onExit: opts.onExit }); });
            c.appendChild(wb);
            bcList.appendChild(c);
          });
        }).catch(function () {});
    }
    function loadTft() {   // 수강신청 체스(롤토체스) 방 목록 — 선생님·관리자·칠판 계정만 응답
      if (tftList.style.display === 'none') return;
      fetch('/api/tft/room', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ op: 'list' }), cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!hubOpen || !j || !j.rooms) return;
          tftList.innerHTML = '';
          tftList.appendChild(el('div', 'gm-bc-sec', '♟️ 수강신청 체스 (롤토체스) 중계'));
          if (!j.rooms.length) { tftList.appendChild(el('div', 'gm-pp-empty', '지금 열려 있는 체스 방이 없어요.')); return; }
          j.rooms.forEach(function (rm) {
            var c = el('div', 'gm-bc-card');
            c.appendChild(el('div', 'gm-bc-top', (rm.status === 'playing' ? '🔴 LIVE · 라운드 ' + (rm.round + 1) + '/33' : rm.status === 'lobby' ? '🟡 대기실' : '🏁 종료') + ' · 방 ' + rm.code));
            c.appendChild(el('div', 'gm-bc-score', rm.alive + '/' + rm.total + '명 생존'));
            c.appendChild(el('div', 'gm-bc-meta', (rm.names || []).join(' · ')));
            var wb = el('button', 'gm-big', '📺 전투 중계 보기'); wb.type = 'button';
            wb.addEventListener('click', function () { openTft('&spec=' + rm.code, opts); });
            c.appendChild(wb); tftList.appendChild(c);
          });
        }).catch(function () {});
    }
    function loadUr() {
      if (!isAdmin || urList.style.display === 'none') return;
      fetch('/api/unrailed/rooms', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!hubOpen || !j || !j.rooms) return;
          urList.innerHTML = '';
          urList.appendChild(el('div', 'gm-bc-sec', '🚂 언레일드 2 실시간 중계'));
          if (!j.rooms.length) { urList.appendChild(el('div', 'gm-pp-empty', '지금 진행 중인 언레일드 2 경기가 없어요.')); return; }
          j.rooms.forEach(function (rm) {
            var c = el('div', 'gm-bc-card');
            var mTxt = rm.mode === '1v1' ? '⚔️ 1v1' : rm.mode === '2v2' ? '👥 2v2' : '🚂 협동';
            c.appendChild(el('div', 'gm-bc-top', '🔴 LIVE · ' + mTxt + ' · 방 ' + rm.code));
            c.appendChild(el('div', 'gm-bc-score', (rm.host || '학생') + ' · STAGE ' + (rm.stage || 1) + ' (' + (rm.biome || '초원') + ')'));
            var metaTxt = rm.red ? ('🔵 ' + ((rm.blue && rm.blue.pct) || 0) + '% vs 🔴 ' + (rm.red.pct || 0) + '%') : ('진행 ' + ((rm.blue && rm.blue.pct) || 0) + '%');
            c.appendChild(el('div', 'gm-bc-meta', metaTxt));
            var wb = el('button', 'gm-big', '📺 칠판 중계 시작'); wb.type = 'button';
            wb.addEventListener('click', function () { closeHub(); openUnrailedSpec(rm.code, opts); });
            c.appendChild(wb); urList.appendChild(c);
          });
        }).catch(function () {});
    }
    function setTab(which) {
      tGames.classList.toggle('on', which === 'games');
      tLive.classList.toggle('on', which === 'broadcast');
      row.style.display = which === 'games' ? 'flex' : 'none';
      bcList.style.display = which === 'broadcast' ? 'flex' : 'none'; tftList.style.display = which === 'broadcast' ? 'flex' : 'none'; urList.style.display = (which === 'broadcast' && isAdmin) ? 'flex' : 'none';
      if (which === 'broadcast') { loadLive(); loadTft(); loadUr(); }
    }
    tGames.addEventListener('click', function () { setTab('games'); });
    tLive.addEventListener('click', function () { setTab('broadcast'); });

    var poll = setInterval(function () { loadLive(); loadTft(); loadUr(); }, 2500);
    function closeHub() { clearInterval(poll); root.remove(); hubOpen = null; }
    var x = el('button', 'gm-btn', '✕ 닫기'); x.type = 'button'; x.addEventListener('click', function () { closeHub(); if (opts.onExit) opts.onExit(); });
    card.appendChild(row); card.appendChild(bcList); card.appendChild(tftList); card.appendChild(urList); card.appendChild(x); root.appendChild(card); document.body.appendChild(root); hubOpen = root;
    setTab(opts.tab === 'broadcast' ? 'broadcast' : 'games');
    loadLive();
  }
  function closeAll() {
    [cur, curC, curF, curS, curB, curW, curP].forEach(function (g) { if (g && g.close) { try { g.close(); } catch (e) {} } });
    if (unrailedWrap) { try { unrailedWrap.remove(); } catch (e) {} unrailedWrap = null; }
    if (unrailedSpec) { try { unrailedSpec.close(); } catch (e) {} unrailedSpec = null; }
    if (tftFrame) { try { tftFrame.remove(); } catch (e) {} tftFrame = null; }
    if (ghostFrame) closeGhost();
    if (hubOpen) { try { hubOpen.remove(); } catch (e) {} hubOpen = null; }
  }
  function active() {
    if (cur) return '2인 대전';
    if (curC) return '원 그리기';
    if (curF) return '포트리스';
    if (curS) return '기억력 테스트';
    if (curB) return '클래식 벽돌깨기';
    if (curW) return '스와이프 벽돌깨기';
    if (curP) return (curP.isSpec && curP.isSpec()) ? '맞드라이브 탁구 (중계)' : '맞드라이브 탁구';
    if (unrailedSpec) return '언레일드 2 (중계)';
    if (unrailedWrap) return '언레일드 2';
    if (tftFrame) return '수강신청 체스';
    if (ghostFrame) return '오송고 괴담';
    if (hubOpen) return '미니게임 메뉴';
    return '';
  }
  window.Game26 = { show: show, circle: circle, fortress: fortress, seq: seqGame, brick: brickGame, swipe: swipeGame, pingpong: pingpongGame, ghost: ghost, hub: hub, closeAll: closeAll, active: active };
})();
