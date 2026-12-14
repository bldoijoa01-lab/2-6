  // ── 맵 6종 전용 소품 (맵 테마에 따라 켜지고 꺼짐) ──
  (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), MC = {}, groups = [0, 1, 2, 3, 4, 5].map(function () { var g = new THREE.Group(); islandGroup.add(g); return g; });
    function mm(h, em) { var k = h + ':' + (em || 0); return MC[k] || (MC[k] = new THREE.MeshLambertMaterial(em ? { color: h, emissive: em, emissiveIntensity: 0.7 } : { color: h })); }
    function bk(gi, w, h, d, x, y, z, hex, ry, em) { var m = new THREE.Mesh(cu, mm(hex, em)); m.scale.set(w, h, d); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = !em; m.receiveShadow = true; groups[gi].add(m); return m; }
    function spot() { for (var i = 0; i < 40; i++) { var p = ringPos(); if (p[1] < 3.2 && !((p[0] + 10.4) * (p[0] + 10.4) + (p[1] + 3.2) * (p[1] + 3.2) < 16 || (p[0] - 10.6) * (p[0] - 10.6) + (p[1] - 2.6) * (p[1] - 2.6) < 14)) return p; } return [13, -9]; }
    var y0 = -0.2, i, p, sc;
    // 1 사막: 선인장 · 사암 언덕
    for (i = 0; i < 16; i++) { p = spot(); sc = 0.7 + rnd() * 0.6; bk(1, 0.24 * sc, 1.0 * sc, 0.24 * sc, p[0], y0 + 0.5 * sc, p[1], 0x4fae6a); bk(1, 0.5 * sc, 0.14 * sc, 0.14 * sc, p[0] + 0.28 * sc, y0 + 0.55 * sc, p[1], 0x4fae6a); bk(1, 0.14 * sc, 0.34 * sc, 0.14 * sc, p[0] + 0.45 * sc, y0 + 0.7 * sc, p[1], 0x4fae6a); if (i % 2) { bk(1, 0.4 * sc, 0.14 * sc, 0.14 * sc, p[0] - 0.26 * sc, y0 + 0.4 * sc, p[1], 0x4fae6a); bk(1, 0.14 * sc, 0.3 * sc, 0.14 * sc, p[0] - 0.42 * sc, y0 + 0.55 * sc, p[1], 0x4fae6a); } bk(1, 0.1, 0.08, 0.1, p[0], y0 + 1.02 * sc, p[1], 0xff7aa8); }
    for (i = 0; i < 8; i++) { p = spot(); sc = 0.8 + rnd() * 0.7; bk(1, 1.4 * sc, 0.5 * sc, 1.2 * sc, p[0], y0 + 0.25 * sc, p[1], 0xd9915a, 0.4); bk(1, 1.0 * sc, 0.45 * sc, 0.85 * sc, p[0] + 0.1, y0 + 0.68 * sc, p[1], 0xe8a96c, 0.4); bk(1, 0.6 * sc, 0.4 * sc, 0.5 * sc, p[0] + 0.1, y0 + 1.1 * sc, p[1], 0xf2c08a, 0.4); }
    for (i = 0; i < 8; i++) { p = spot(); bk(1, 0.5, 0.06, 0.3, p[0], y0 + 0.02, p[1], 0xe8c56a, rnd() * 3); }
    // 2 설원: 눈 쌓인 소나무 캡 · 눈사람 · 얼음 결정
    (window.__pinePos || []).forEach(function (q) { [[0.5, 0.18, 0.62], [0.36, 0.16, 0.9], [0.22, 0.14, 1.17]].forEach(function (L) { bk(2, L[0] * q[2], L[1], L[0] * q[2], q[0], y0 + L[2] * q[2], q[1], 0xffffff); }); });
    for (i = 0; i < 8; i++) { p = spot(); sc = 0.8 + rnd() * 0.4; bk(2, 0.55 * sc, 0.5 * sc, 0.55 * sc, p[0], y0 + 0.25 * sc, p[1], 0xffffff); bk(2, 0.42 * sc, 0.4 * sc, 0.42 * sc, p[0], y0 + 0.7 * sc, p[1], 0xffffff); bk(2, 0.3 * sc, 0.3 * sc, 0.3 * sc, p[0], y0 + 1.05 * sc, p[1], 0xffffff); bk(2, 0.06, 0.06, 0.16, p[0], y0 + 1.05 * sc, p[1] + 0.2 * sc, 0xff8a3a); bk(2, 0.05, 0.05, 0.03, p[0] - 0.08, y0 + 1.12 * sc, p[1] + 0.16 * sc, 0x222222); bk(2, 0.05, 0.05, 0.03, p[0] + 0.08, y0 + 1.12 * sc, p[1] + 0.16 * sc, 0x222222); bk(2, 0.46 * sc, 0.08, 0.46 * sc, p[0], y0 + 0.9 * sc, p[1], i % 2 ? 0xe0584c : 0x4a90e2); }
    for (i = 0; i < 12; i++) { p = spot(); sc = 0.6 + rnd() * 0.9; bk(2, 0.22 * sc, 0.9 * sc, 0.22 * sc, p[0], y0 + 0.45 * sc, p[1], 0xbfeaff, rnd(), 0x2a6a9a); bk(2, 0.16 * sc, 0.6 * sc, 0.16 * sc, p[0] + 0.2 * sc, y0 + 0.3 * sc, p[1] + 0.1, 0xd9f3ff, rnd(), 0x2a6a9a); }
    for (i = 0; i < 10; i++) { p = spot(); bk(2, 0.8, 0.16, 0.6, p[0], y0 + 0.08, p[1], 0xffffff, rnd() * 3); }
    // 3 해변: 야자수 · 파라솔 · 조개
    for (i = 0; i < 14; i++) { p = spot(); sc = 0.8 + rnd() * 0.5; var lean = (rnd() - 0.5) * 0.3; for (var k = 0; k < 5; k++) bk(3, 0.16 * sc, 0.26 * sc, 0.16 * sc, p[0] + lean * k * 0.5, y0 + (0.13 + k * 0.26) * sc, p[1], k % 2 ? 0x9a6a3c : 0xb07a46); var tx = p[0] + lean * 2.5, ty = y0 + 1.35 * sc; for (var l = 0; l < 4; l++) { var a = l * Math.PI / 2 + i; bk(3, (l % 2 ? 0.2 : 0.7) * sc, 0.08, (l % 2 ? 0.7 : 0.2) * sc, tx, ty, p[1], 0x3fbf6a, a); } bk(3, 0.22 * sc, 0.2 * sc, 0.22 * sc, tx, ty - 0.1, p[1], 0xb07a46); }
    for (i = 0; i < 4; i++) { p = spot(); bk(3, 0.06, 0.9, 0.06, p[0], y0 + 0.45, p[1], 0xf1f5f9); [0xff6b6b, 0xffffff, 0xff6b6b].forEach(function (c, k) { bk(3, 0.9 - k * 0.0, 0.1, 0.3, p[0], y0 + 0.95, p[1] + (k - 1) * 0.3, c); }); bk(3, 0.6, 0.08, 0.5, p[0] + 0.7, y0 + 0.04, p[1], 0xffd23f); }
    for (i = 0; i < 14; i++) { p = spot(); bk(3, 0.16, 0.06, 0.16, p[0], y0 + 0.03, p[1], i % 2 ? 0xff9ec0 : 0xfff1d6, rnd() * 3); }
    // 4 화산: 용암 바위 · 마른 나무 · 작은 화산
    for (i = 0; i < 12; i++) { p = spot(); sc = 0.7 + rnd() * 0.7; bk(4, 1.0 * sc, 0.55 * sc, 0.9 * sc, p[0], y0 + 0.28 * sc, p[1], 0x3a2f38, rnd() * 3); bk(4, 0.6 * sc, 0.4 * sc, 0.55 * sc, p[0] + 0.05, y0 + 0.7 * sc, p[1], 0x4d4048, rnd() * 3); bk(4, 0.1 * sc, 0.5 * sc, 0.06, p[0] + 0.2 * sc, y0 + 0.4 * sc, p[1] + 0.46 * sc, 0xff7a2a, 0, 0xff4a00); bk(4, 0.24 * sc, 0.06, 0.06, p[0] - 0.1, y0 + 0.62 * sc, p[1] + 0.46 * sc, 0xffb347, 0, 0xff6a00); }
    for (i = 0; i < 10; i++) { p = spot(); sc = 0.8 + rnd() * 0.6; bk(4, 0.14 * sc, 1.1 * sc, 0.14 * sc, p[0], y0 + 0.55 * sc, p[1], 0x2a2227); bk(4, 0.5 * sc, 0.1 * sc, 0.1 * sc, p[0] + 0.2 * sc, y0 + 0.8 * sc, p[1], 0x2a2227, 0.4); bk(4, 0.4 * sc, 0.1 * sc, 0.1 * sc, p[0] - 0.18 * sc, y0 + 0.6 * sc, p[1], 0x2a2227, -0.5); }
    [[-12, -11], [12.5, -10.5]].forEach(function (v) { bk(4, 4.0, 0.7, 4.0, v[0], 0.2, v[1], 0x4a3a40); bk(4, 3.0, 0.7, 3.0, v[0], 0.85, v[1], 0x5a464c); bk(4, 2.0, 0.7, 2.0, v[0], 1.5, v[1], 0x6a5258); bk(4, 1.1, 0.5, 1.1, v[0], 2.0, v[1], 0xff7a2a, 0, 0xff4a00); });
    // 5 우주: 크리스탈 · 발광 버섯 · 떠다니는 돌
    for (i = 0; i < 16; i++) { p = spot(); sc = 0.7 + rnd() * 1.0; var cc = [0xb48cff, 0x5ee0ff, 0xff7ad9][i % 3]; bk(5, 0.26 * sc, 1.0 * sc, 0.26 * sc, p[0], y0 + 0.5 * sc, p[1], cc, rnd(), 0x4a2a9a); bk(5, 0.2 * sc, 0.7 * sc, 0.2 * sc, p[0] + 0.24 * sc, y0 + 0.35 * sc, p[1] + 0.12, cc, rnd(), 0x4a2a9a); bk(5, 0.16 * sc, 0.5 * sc, 0.16 * sc, p[0] - 0.22 * sc, y0 + 0.25 * sc, p[1] - 0.1, cc, rnd(), 0x4a2a9a); }
    for (i = 0; i < 9; i++) { p = spot(); sc = 0.8 + rnd() * 0.5; bk(5, 0.14 * sc, 0.4 * sc, 0.14 * sc, p[0], y0 + 0.2 * sc, p[1], 0xe8e0ff); bk(5, 0.5 * sc, 0.18 * sc, 0.5 * sc, p[0], y0 + 0.48 * sc, p[1], 0x5ee0ff, 0, 0x1a8aa8); }
    for (i = 0; i < 8; i++) { p = spot(); sc = 0.5 + rnd() * 0.6; var fl = bk(5, 0.6 * sc, 0.4 * sc, 0.5 * sc, p[0], y0 + 1.1 + rnd(), p[1], 0x7a78c8, rnd() * 3); fl.userData.fl = 1; }
    groups.forEach(function (g) { bakeStatic(g, true); });   // 맵별 소품 그룹: 통째로 정적 → 재질별 1메쉬로 병합 (그룹 visible 토글은 그대로)
    window.__bioApply = function (si) { groups.forEach(function (g, gi) { g.visible = gi === si; }); var mead = si === 0; trunkIM.visible = mead; leafIM.forEach(function (im) { im.visible = mead; }); (window.__pines || []).forEach(function (im) { im.visible = si === 0 || si === 2; }); };
  })();

  // ════════ 맵 6종 "진짜 다른 섬": 맵마다 대형 구조물 · 바닥 · 날씨 입자가 다름 (색만 바꾸지 않음) ════════
  var MAPDRESS = (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), MC = {}, GY = -0.2, groups = [0, 1, 2, 3, 4, 5].map(function () { var g = new THREE.Group(); islandGroup.add(g); return g; });
    function mat(h, em) { var k = h + ':' + (em || 0); return MC[k] || (MC[k] = new THREE.MeshLambertMaterial(em ? { color: h, emissive: em, emissiveIntensity: 0.9 } : { color: h })); }
    function bx(gi, x, y, z, w, h, d, hex, ry, em) { var m = new THREE.Mesh(cu, mat(hex, em)); m.scale.set(w, h, d); m.position.set(x, GY + y + h / 2, z); if (ry) m.rotation.y = ry; m.castShadow = !em; m.receiveShadow = true; groups[gi].add(m); return m; }
    function stack(gi, x, z, base, n, step, hh, cols, ry) { for (var i = 0; i < n; i++) bx(gi, x, i * hh, z, Math.max(0.3, base - i * step), hh, Math.max(0.3, base - i * step), cols[i % cols.length], ry); }
    var i, k, q;
    // ── 0 초원 · 봄 교정: 종탑 + 벚꽃나무 + 축구 골대 ──
    bx(0, -11.2, 0, -2.6, 2.6, 3.6, 2.6, 0xc9714a); bx(0, -11.2, 3.6, -2.6, 3.0, 0.3, 3.0, 0x7a4a34); bx(0, -11.2, 3.9, -2.6, 2.0, 1.4, 2.0, 0xe8dcc0);
    bx(0, -11.2, 5.3, -2.6, 2.4, 0.4, 2.4, 0xb23a3a); bx(0, -11.2, 5.7, -2.6, 1.4, 0.5, 1.4, 0xb23a3a); bx(0, -11.2, 4.5, -1.28, 0.9, 0.9, 0.12, 0xffffff, 0, 0x888888); bx(0, -11.2, 0.4, -1.28, 0.8, 1.3, 0.14, 0x5a3a24);
    [[-0.7, 1.9], [0.7, 1.9], [-0.7, 0.9], [0.7, 0.9]].forEach(function (w) { bx(0, -11.2 + w[0], w[1], -1.28, 0.5, 0.5, 0.1, 0x9fd8ff, 0, 0x335577); });
    [[11, -2.5, 1.1], [12.6, 1.4, 0.9], [10.6, 3.2, 0.8], [-9.6, 4.2, 0.9]].forEach(function (c) { bx(0, c[0], 0, c[1], 0.34 * c[2], 1.5 * c[2], 0.34 * c[2], 0x6b4a34); [[1.9, 0.9, 1], [1.4, 1.5, 1.1], [1.0, 2.0, 0.9]].forEach(function (L, j) { bx(0, c[0] + (j - 1) * 0.1, 1.2 * c[2] + j * 0.6 * c[2], c[1], L[0] * c[2] + 0.4, 0.7 * c[2], L[0] * c[2] + 0.4, j % 2 ? 0xffb8d4 : 0xffd6e6); }); });
    bx(0, 11.4, 0, 5.2, 0.12, 1.5, 0.12, 0xffffff); bx(0, 11.4, 1.4, 5.2, 0.12, 0.12, 2.2, 0xffffff); bx(0, 11.4, 0, 6.3, 0.12, 1.5, 0.12, 0xffffff);
    // ── 1 사막 · 유적: 계단식 피라미드 2기 + 오벨리스크 + 모래언덕 ──
    stack(1, -11.2, -3.2, 6.0, 7, 0.8, 0.8, [0xe0b36a, 0xd9a35a, 0xe8c07a], 0.1); bx(1, -11.2, 5.6, -3.2, 0.5, 0.5, 0.5, 0xffd23a, 0.78, 0x886600);
    stack(1, 12.4, -5.2, 4.2, 5, 0.8, 0.8, [0xd9a35a, 0xe8c07a], -0.15);
    bx(1, 10.2, 0, 1.6, 0.7, 4.2, 0.7, 0xe0b36a); bx(1, 10.2, 4.2, 1.6, 0.5, 0.5, 0.5, 0xffd23a, 0.78, 0x886600); bx(1, 10.2, 0, 1.6, 1.2, 0.35, 1.2, 0xc99552);
    [[-10.4, 3.6, 4.2], [11.6, 4.6, 3.6], [-12.8, -9.6, 4.8], [13.6, -1.6, 3.4]].forEach(function (d) { bx(1, d[0], 0, d[1], d[2], 0.7, d[2] * 0.7, 0xe8c27c, rnd()); bx(1, d[0], 0.7, d[1], d[2] * 0.62, 0.6, d[2] * 0.45, 0xf0cf8f, rnd()); bx(1, d[0], 1.3, d[1], d[2] * 0.32, 0.4, d[2] * 0.25, 0xf6dba2, rnd()); });
    [[-9.6, 1.0], [12.2, 3.4]].forEach(function (c) { for (k = 0; k < 4; k++) bx(1, c[0], 0.5 + k * 0.5, c[1], 0.34, 0.5, 0.34, 0x3f9a58, 0, 0); bx(1, c[0] + 0.34, 1.6, c[1], 0.5, 0.2, 0.2, 0x3f9a58); bx(1, c[0] + 0.55, 1.8, c[1], 0.2, 0.7, 0.2, 0x3f9a58); bx(1, c[0] - 0.34, 1.2, c[1], 0.5, 0.2, 0.2, 0x3f9a58); bx(1, c[0] - 0.55, 1.4, c[1], 0.2, 0.6, 0.2, 0x3f9a58); });
    // ── 2 설원 · 얼음 마을: 대형 전나무 + 이글루 + 얼음 결정 + 눈사람 ──
    [[-10.6, -1, 1.5], [-12.4, 2.6, 1.2], [-9.4, 4.6, 1.0], [11, -3, 1.6], [12.6, 1, 1.2], [10.2, 4, 1.0], [-11.6, -6, 1.3], [13, -6.4, 1.3]].forEach(function (f) {
      var sc = f[2]; bx(2, f[0], 0, f[1], 0.34 * sc, 0.8 * sc, 0.34 * sc, 0x5a3a2a);
      [[1.9, 0.6], [1.5, 1.2], [1.1, 1.8], [0.7, 2.4]].forEach(function (L, j) { bx(2, f[0], (0.7 + j * 0.62) * sc, f[1], L[0] * sc, 0.5 * sc, L[0] * sc, j % 2 ? 0xdff1ff : 0x3d7f6a); bx(2, f[0], (1.05 + j * 0.62) * sc, f[1], L[0] * sc * 0.8, 0.14 * sc, L[0] * sc * 0.8, 0xffffff); });
    });
    [[-10.4, 1.0, 0.9]].forEach(function (g) { for (k = 0; k < 4; k++) bx(2, g[0], k * 0.62, g[1], 3.4 - k * 0.95, 0.62, 3.0 - k * 0.85, k % 2 ? 0xeaf6ff : 0xffffff); bx(2, g[0] + 1.35, 0, g[1], 0.5, 0.9, 1.0, 0x2a3a5a); bx(2, g[0], 2.5, g[1], 0.5, 0.3, 0.5, 0xbfeaff, 0, 0x2a6a9a); });
    for (i = 0; i < 6; i++) { var ix = i < 3 ? 10.4 + i * 0.9 : -12.6 + (i - 3) * 0.9, iz = 6.2 - (i % 3) * 3.2, ih = 1.4 + (i % 3) * 0.7; bx(2, ix, 0, iz, 0.55, ih, 0.55, 0xbfeaff, rnd(), 0x2a6a9a); bx(2, ix + 0.3, 0, iz + 0.2, 0.35, ih * 0.6, 0.35, 0xdff4ff, rnd(), 0x2a6a9a); }
    // ── 3 해변 · 휴양지: 키 큰 야자수 + 구조대 망루 + 파라솔 + 서프보드 ──
    [[-10.2, -1.6, 1.4, 0.3], [-12.2, 2.4, 1.2, -0.25], [-9.2, 5, 1.1, 0.2], [10.8, -3.6, 1.5, -0.3], [12.4, 1.8, 1.2, 0.25], [9.8, 4.6, 1.0, -0.2], [-12.8, -6, 1.3, 0.2]].forEach(function (pm) {
      var sc = pm[2]; for (k = 0; k < 5; k++) bx(3, pm[0] + pm[3] * k * 0.2, k * 0.5 * sc, pm[1], 0.34 * sc, 0.5 * sc, 0.34 * sc, k % 2 ? 0xb88a52 : 0xa87a45);
      var tx = pm[0] + pm[3] * 5 * 0.2, ty = 2.5 * sc; [0, 1.57, 0.78, -0.78].forEach(function (r, j) { bx(3, tx, ty + (j > 1 ? -0.12 : 0.1), pm[1], 2.6 * sc, 0.16 * sc, 0.55 * sc, j % 2 ? 0x2f9a58 : 0x3fb868, r); }); bx(3, tx, ty - 0.3, pm[1], 0.5 * sc, 0.5 * sc, 0.5 * sc, 0x6b4a24);
    });
    bx(3, 11.6, 0, 1.0, 0.16, 2.6, 0.16, 0xf1f5f9); bx(3, 12.8, 0, 1.0, 0.16, 2.6, 0.16, 0xf1f5f9); bx(3, 11.6, 0, 2.2, 0.16, 2.6, 0.16, 0xf1f5f9); bx(3, 12.8, 0, 2.2, 0.16, 2.6, 0.16, 0xf1f5f9);
    bx(3, 12.2, 2.6, 1.6, 2.0, 1.2, 1.9, 0xffffff); bx(3, 12.2, 3.8, 1.6, 2.4, 0.22, 2.3, 0xff5a5a); bx(3, 12.2, 3.2, 0.62, 1.0, 0.5, 0.1, 0x9fe0ff, 0, 0x225577);
    [[-10.2, 1.4, 0xff6b6b], [-9.4, -3.6, 0x5ac8ff], [10.2, 6, 0xffd23a]].forEach(function (u) { bx(3, u[0], 0, u[1], 0.08, 2.0, 0.08, 0xf1f5f9); [0, 1, 2, 3].forEach(function (r) { bx(3, u[0], 1.9, u[1], 1.9 - r * 0.0, 0.12, 0.42, r % 2 ? 0xffffff : u[2], r * 0.785); }); });
    [[-11.4, 4.6, 0xffd23a], [-8.9, 6, 0xff6b9a], [10.0, -0.6, 0x5ac8ff]].forEach(function (sb) { bx(3, sb[0], 0, sb[1], 0.5, 1.9, 0.14, sb[2], 0.3); bx(3, sb[0], 0.1, sb[1], 0.2, 1.4, 0.18, 0xffffff, 0.3); });
    // ── 4 화산 · 용암 지대: 큰 화산 + 용암 웅덩이 + 흑요석 가시 ──
    stack(4, -11.4, -3.4, 7.0, 6, 1.0, 0.9, [0x3a2f38, 0x4a3a40, 0x2f262c], 0.2); bx(4, -11.4, 5.4, -3.4, 2.2, 0.35, 2.2, 0xff7a2a, 0, 0xcc4400); bx(4, -11.4, 5.7, -3.4, 1.4, 0.3, 1.4, 0xffd23a, 0, 0xff8800);
    [[-0.2, 0xff7a2a], [0.5, 0xff9a3a]].forEach(function (v, j) { bx(4, -9.6 + j * 0.2, 0.1, -1.4 + j * 0.3, 0.5, 4.2 - j * 1.0, 0.5, v[1], 0, 0xcc4400); });
    stack(4, 12.8, -6.2, 5.0, 5, 0.9, 0.9, [0x3a2f38, 0x4a3a40], -0.2); bx(4, 12.8, 4.5, -6.2, 1.8, 0.3, 1.8, 0xff7a2a, 0, 0xcc4400);
    [[10.6, 2.4, 3.0, 2.2], [-10.6, 4.6, 2.4, 1.8], [11.6, 6, 2.0, 1.6], [-8.8, -0.4, 1.8, 1.4]].forEach(function (l) { bx(4, l[0], -0.12, l[1], l[2], 0.14, l[3], 0xff6a22, 0.3, 0xdd4400); bx(4, l[0], -0.05, l[1], l[2] * 0.6, 0.12, l[3] * 0.6, 0xffc34a, 0.3, 0xff8800); });
    for (i = 0; i < 12; i++) { var ox = (i % 2 ? 1 : -1) * (9.2 + (i * 7 % 5) * 0.8), oz = -7 + ((i * 5) % 14), oh = 1.2 + (i % 4) * 0.5; bx(4, ox, 0, oz, 0.4, oh, 0.4, 0x1c1620, rnd()); bx(4, ox + 0.1, oh, oz, 0.22, 0.4, 0.22, 0x1c1620, rnd()); }
    // ── 5 우주 · 크리스탈 별: 거대 수정 군락 + 떠다니는 바위 + 고리 행성 ──
    [[-11.0, -2.0, 1.5], [-12.6, 3.4, 1.1], [11.2, -4.0, 1.6], [12.4, 2.2, 1.2], [-9.4, 6.0, 0.9], [10.4, 6.2, 1.0]].forEach(function (c, j) {
      var cols = [0xb48cff, 0x5ee0ff, 0xff7ad9]; for (k = 0; k < 4; k++) { var cc = cols[(j + k) % 3], hh = (2.2 + k * 0.9 - (k % 2) * 0.5) * c[2]; bx(5, c[0] + (k - 1.5) * 0.5 * c[2], 0, c[1] + (k % 2 ? 0.3 : -0.2) * c[2], 0.5 * c[2], hh, 0.5 * c[2], cc, rnd() * 0.8, 0x3a2a99); bx(5, c[0] + (k - 1.5) * 0.5 * c[2], hh, c[1] + (k % 2 ? 0.3 : -0.2) * c[2], 0.3 * c[2], 0.5 * c[2], 0.3 * c[2], cc, 0, 0x5a3ab9); }
    });
    for (i = 0; i < 9; i++) { var fx = (i % 2 ? 1 : -1) * (8 + (i * 3 % 5) * 1.3), fy = 2.2 + (i * 13 % 7) * 0.5, fz = -8 + ((i * 7) % 15); var fr = bx(5, fx, fy, fz, 1.0 + (i % 3) * 0.4, 0.5, 0.9 + (i % 2) * 0.4, 0x6f6cc0, rnd() * 3); fr.userData.fl = 1; bx(5, fx, fy + 0.5, fz, 0.7, 0.24, 0.6, 0x9a98e8, rnd() * 3); }
    groups.forEach(function (g) { bakeStatic(g, true); });
    // 하늘의 고리 행성 (우주 맵 전용)
    var planet = new THREE.Group();
    var pl = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8f7aff, fog: false })); planet.add(pl);
    var pl2 = new THREE.Mesh(new THREE.SphereGeometry(6.05, 20, 14, 0, 6.3, 0.9, 0.5), new THREE.MeshBasicMaterial({ color: 0x5a46d8, fog: false })); planet.add(pl2);
    var ring = new THREE.Mesh(new THREE.RingGeometry(8.4, 12, 40), new THREE.MeshBasicMaterial({ color: 0xcfc2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8, fog: false })); ring.rotation.x = 1.25; ring.rotation.y = 0.3; planet.add(ring);
    planet.position.set(-26, 16, -42); planet.visible = false; scene.add(planet);
    // 날씨 입자: 꽃잎 / 모래바람 / 눈 / 반짝임 / 불씨 / 별가루
    var AMB = [{ c: 0xffc6de, s: 3, vx: 0.5, vy: -0.55, sw: 0.7, add: 0 }, { c: 0xf0cf8f, s: 2, vx: 3.2, vy: -0.05, sw: 0.25, add: 0 }, { c: 0xffffff, s: 3, vx: 0.35, vy: -1.15, sw: 0.5, add: 0 },
      { c: 0xcff6ff, s: 2, vx: 0.2, vy: 0.4, sw: 0.5, add: 1 }, { c: 0xff8a30, s: 3, vx: 0.35, vy: 1.35, sw: 0.45, add: 1 }, { c: 0xcdb4ff, s: 3, vx: 0.0, vy: 0.14, sw: 0.9, add: 1 }];
    var N = 120, activeN = N, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 34; pos[i * 3 + 1] = Math.random() * 10; pos[i * 3 + 2] = -12 + Math.random() * 21; seed[i] = Math.random() * 6.28; }
    var ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var amat = new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    var apts = new THREE.Points(ag, amat); apts.frustumCulled = false; scene.add(apts);
    var cfg = AMB[0];
    return {
      setQualityLvl: function (lvl) { activeN = lvl >= 2 ? 48 : lvl === 1 ? 84 : N; ag.setDrawRange(0, activeN); },
      apply: function (si) { groups.forEach(function (g, gi) { g.visible = gi === si; }); planet.visible = si === 5; cfg = AMB[si]; amat.color.setHex(cfg.c); amat.size = cfg.s; amat.blending = cfg.add ? THREE.AdditiveBlending : THREE.NormalBlending; amat.needsUpdate = true; seaMat.emissive.setHex(si === 4 ? 0xaa3a00 : 0x000000); seaMat.emissiveIntensity = si === 4 ? 0.75 : 0; },
      update: function (dt, t) {
        var a = ag.attributes.position.array; dt = Math.min(dt || 0.016, 0.05);
        for (var j = 0; j < activeN; j++) { var ix = j * 3; a[ix] += (cfg.vx + Math.sin(t * 0.9 + seed[j]) * cfg.sw) * dt; a[ix + 1] += cfg.vy * dt; a[ix + 2] += Math.cos(t * 0.7 + seed[j]) * cfg.sw * 0.3 * dt;
          if (a[ix + 1] < -0.5) a[ix + 1] = 10; else if (a[ix + 1] > 10) a[ix + 1] = -0.4; if (a[ix] > 17) a[ix] = -17; else if (a[ix] < -17) a[ix] = 17; }
        ag.attributes.position.needsUpdate = true; planet.rotation.y += dt * 0.02;
      }
    };
  })();
  (function () { var prev = window.__bioApply; window.__bioApply = function (si) { if (prev) prev(si); MAPDRESS.apply(si); if (window.__genApply) window.__genApply(si); }; })();

  dcMark('bowls');
  // Interest Gold Bowls (up to 8 with augment)
  var interestBowls = [], foeBowls = [];
  var oreOn = new THREE.MeshLambertMaterial({ color: 0xffd23a, emissive: 0x9a6a00, emissiveIntensity: 0.55 }), oreOff = new THREE.MeshLambertMaterial({ color: 0x8b94a3 });
  var woodM = new THREE.MeshLambertMaterial({ color: 0xa0703f }), woodD = new THREE.MeshLambertMaterial({ color: 0x6b4423 }), ironM = new THREE.MeshLambertMaterial({ color: 0x4b5563 });
  var glassM = new THREE.MeshLambertMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.45 }), sparkM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function bxm(g, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(cubeUnit, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = false; g.add(m); return m; }
  function makeBowl() {   // 금광석 저장통: 광산 수레
    var g = new THREE.Group(), on = new THREE.Group(), off = new THREE.Group(), topY;
    if (true) {
      bxm(g, 0.5, 0.05, 0.08, 0.17, 0.02, 0, woodD); bxm(g, 0.5, 0.05, 0.08, -0.17, 0.02, 0, woodD);   // 레일 침목
      bxm(g, 0.1, 0.04, 0.62, 0.17, 0.045, 0, ironM); bxm(g, 0.1, 0.04, 0.62, -0.17, 0.045, 0, ironM);
      bxm(g, 0.42, 0.24, 0.5, 0, 0.24, 0, woodM); bxm(g, 0.46, 0.05, 0.54, 0, 0.37, 0, woodD); bxm(g, 0.44, 0.04, 0.05, 0, 0.24, 0.26, ironM);
      bxm(g, 0.06, 0.16, 0.16, 0.24, 0.12, 0.16, ironM); bxm(g, 0.06, 0.16, 0.16, -0.24, 0.12, 0.16, ironM); bxm(g, 0.06, 0.16, 0.16, 0.24, 0.12, -0.16, ironM); bxm(g, 0.06, 0.16, 0.16, -0.24, 0.12, -0.16, ironM);
      topY = 0.36;
    }
    var oreP = [[0, 0, 0, 0.2], [0.13, 0.02, 0.07, 0.15], [-0.12, 0.01, -0.06, 0.16], [0.02, 0.13, -0.02, 0.15], [-0.05, 0.1, 0.1, 0.11], [0.1, 0.1, -0.08, 0.1]];
    oreP.forEach(function (o, i) {
      var a = bxm(on, o[3], o[3], o[3], o[0], topY + o[1] + o[3] / 2, o[2], oreOn); a.rotation.y = i * 0.7; a.rotation.x = i * 0.3; a.castShadow = false;
      var b = bxm(off, o[3] * 0.8, o[3] * 0.7, o[3] * 0.8, o[0], topY + o[1] * 0.5 + o[3] * 0.35, o[2], oreOff); b.rotation.y = i; b.castShadow = false;
    });
    var sp = bxm(on, 0.05, 0.05, 0.05, 0.1, topY + 0.36, 0.05, sparkM); sp.castShadow = false;
    g.add(on); g.add(off); g.userData = { on: on, off: off, spark: sp, topY: topY };
    return g;
  }
  for (var ib = 0; ib < 16; ib++) {
    var foeB = ib >= 8, k = ib % 8, bg = makeBowl();
    bg.position.set(foeB ? 4.9 : -4.9, 0.1, foeB ? -3.4 + k * 0.95 : 3.6 - k * 0.95);
    bg.rotation.y = foeB ? -Math.PI / 2 : Math.PI / 2;
    islandGroup.add(bg);
    (foeB ? foeBowls : interestBowls).push(bg);
  }
  function updBowls(list, intr, cap, t) {
    list.forEach(function (bg, idx) {
      var u = bg.userData, lit = idx < intr;
      bg.visible = idx < cap; u.on.visible = lit; u.off.visible = !lit;
      u.on.position.y = lit ? Math.sin(t * 2.5 + idx) * 0.012 : 0;
      u.spark.visible = lit && Math.sin(t * 4 + idx * 1.7) > 0.55;
    });
  }

  // ── 배경 디테일: 큐브 꽃·풀, 먼 산, 새, 꽃잎 ──
  (function () {
    var cubeG = new THREE.BoxGeometry(1, 1, 1), lam = new THREE.MeshLambertMaterial({ color: 0xffffff });
    var FL = [0xff6b8b, 0xffd23f, 0xffffff, 0xb28dff, 0xff9f43, 0x5ec8ff];
    var N = 320, gr = new THREE.InstancedMesh(cubeG, lam, N), cc = new THREE.Color();
    for (var i = 0; i < N; i++) {
      var p = ringPos(), flower = rnd() < 0.3;
      if (flower) { putInst(gr, i, p[0], -0.14, p[1], 0.06, 0.16, 0.06, 0, 0, 0); cc.setHex(0x3f9a3f); }
      else { var hh = 0.12 + rnd() * 0.16; putInst(gr, i, p[0], -0.2 + hh / 2, p[1], 0.07, hh, 0.07, 0, rnd(), 0); cc.setHex(rnd() < 0.5 ? 0x4fae45 : 0x6fcf5a); }
      gr.setColorAt(i, cc);
    }
    islandGroup.add(gr);
    var NF = 110, fl = new THREE.InstancedMesh(cubeG, lam, NF);
    for (var j = 0; j < NF; j++) { var q = ringPos(); putInst(fl, j, q[0], -0.02, q[1], 0.13, 0.13, 0.13, 0, rnd(), 0); cc.setHex(FL[j % FL.length]); fl.setColorAt(j, cc); }
    islandGroup.add(fl);
    // 판 가장자리 잔디 블록
    var ed = [], NE = 60, em = new THREE.InstancedMesh(cubeG, lam, NE);
    for (var k = 0; k < NE; k++) {
      var t = k / NE * 4, side = t | 0, f = t - side, w = 5.4, d = 5.7, x, z;
      if (side === 0) { x = -w + f * 2 * w; z = -d + 0.4; } else if (side === 1) { x = w; z = -d + 0.4 + f * 2 * d; } else if (side === 2) { x = w - f * 2 * w; z = d + 0.4; } else { x = -w; z = d + 0.4 - f * 2 * d; }
      var hs = 0.12 + rnd() * 0.12; putInst(em, k, x, hs / 2 - 0.02, z, 0.3, hs, 0.3, 0, 0, 0); cc.setHex(rnd() < 0.5 ? 0x5fbf4a : 0x4aa63d); em.setColorAt(k, cc);
    }
    islandGroup.add(em);
    // 먼 산: 계단식 큐브 봉우리
    var mtM = new THREE.MeshLambertMaterial({ color: 0xffffff }), peakM = {}, peaks = [[-34, -26, 9], [-18, -36, 12], [8, -40, 13], [30, -32, 10], [38, -14, 8], [-40, -10, 8]];
    peaks.forEach(function (p, pi) {
      var g = new THREE.Group();
      for (var lv = 0; lv < 5; lv++) {
        var sz = p[2] * (1 - lv * 0.19), b = new THREE.Mesh(cubeG, peakM[lv > 3 ? 2 : lv > 0 ? 1 : 0] || (peakM[lv > 3 ? 2 : lv > 0 ? 1 : 0] = new THREE.MeshLambertMaterial({ color: lv > 3 ? 0xf1f5f9 : lv > 0 ? 0x7a8a9a : 0x5d9a4a })));
        b.scale.set(sz, p[2] * 0.2, sz); b.position.y = lv * p[2] * 0.2; g.add(b);
      }
      g.position.set(p[0], -8.5, p[1]); g.rotation.y = pi; bakeStatic(g, true); scene.add(g);
    });
    // 새 떼
    window.__birds = [];
    for (var bi2 = 0; bi2 < 6; bi2++) {
      var bg2 = new THREE.Group(), bmat = new THREE.MeshBasicMaterial({ color: bi2 % 2 ? 0xffffff : 0x2b2f3a });
      var body = new THREE.Mesh(cubeG, bmat); body.scale.set(0.16, 0.12, 0.3); bg2.add(body);
      var wl = new THREE.Mesh(cubeG, bmat); wl.scale.set(0.34, 0.04, 0.16); wl.position.x = -0.24; bg2.add(wl);
      var wr = new THREE.Mesh(cubeG, bmat); wr.scale.set(0.34, 0.04, 0.16); wr.position.x = 0.24; bg2.add(wr);
      bg2.userData = { r: 11 + bi2 * 2.2, y: 3.5 + (bi2 % 3) * 1.4, sp: 0.18 + bi2 * 0.03, ph: bi2 * 1.1, wl: wl, wr: wr };
      scene.add(bg2); window.__birds.push(bg2);
    }
    // 흩날리는 꽃잎
    var NP = 28, pp = new Float32Array(NP * 3);
    for (var pi2 = 0; pi2 < NP; pi2++) { pp[pi2 * 3] = (rnd() - 0.5) * 26; pp[pi2 * 3 + 1] = rnd() * 8; pp[pi2 * 3 + 2] = (rnd() - 0.5) * 22; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    window.__petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffc2d4, size: 0.08, sizeAttenuation: true, transparent: true, opacity: 0.85 }));
    window.__petals.visible = true; scene.add(window.__petals);
  })();

  (function declutter() {
    var full = /[?&]decor=full/.test(location.search); if (full) return;
    var HIDE = { tower: 1, archs: 1, pillars: 1 };   // 망루(키 큰 전망대 기둥)·아치만 숨김, 나머지 장식은 그대로
    var hq = /[?&]hide=([a-z,]+)/.exec(location.search); if (hq) { HIDE = {}; hq[1].split(',').forEach(function (k) { HIDE[k] = 1; }); }   // 점검용
    var end = islandGroup.children.length, kill = [];
    DECOR.forEach(function (d, k) { if (!HIDE[d[0]]) return; var to = k + 1 < DECOR.length ? DECOR[k + 1][1] : end; for (var j = d[1]; j < to; j++) kill.push(islandGroup.children[j]); });
    var GEN = { trees: [0], billboard: [0], outer: [0, 3], unrailed: [0, 2] }, gens = [];
    DECOR.forEach(function (d, k) { if (!GEN[d[0]] || HIDE[d[0]]) return; var to = k + 1 < DECOR.length ? DECOR[k + 1][1] : end, g = new THREE.Group(), list = []; for (var j = d[1]; j < to; j++) list.push(islandGroup.children[j]); gens.push({ g: g, on: GEN[d[0]], list: list }); });
    kill.forEach(function (o) { if (o) islandGroup.remove(o); });
    // 모든 맵에 똑같이 깔려 있던 공통 장식(나무·연못·소나무 등)은 어울리는 맵에서만 보이게 묶음
    gens.forEach(function (e) { islandGroup.add(e.g); e.list.forEach(function (o) { if (o && o.parent === islandGroup) e.g.add(o); }); });
    gens.forEach(function (e) { bakeStatic(e.g, false); });   // 마지막 전체 병합에 섞이지 않도록 묶음 안에서 먼저 병합 (그래야 맵별로 켜고 끌 수 있음)
    window.__genApply = function (si) { gens.forEach(function (e) { e.g.visible = e.on.indexOf(si) >= 0; }); };
    if (curSem >= 0) window.__genApply(curSem);
  })();
  // Tile Hover Ring
  var hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.57, 6),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.rotation.z = Math.PI / 6;
  hoverRing.position.y = 0.12;
  hoverRing.visible = false;
  islandGroup.add(hoverRing);

  // Selection Ring
  var selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.6, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.13;
  selRing.visible = false;
  islandGroup.add(selRing);


