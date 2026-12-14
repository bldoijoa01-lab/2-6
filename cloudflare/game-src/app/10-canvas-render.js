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
