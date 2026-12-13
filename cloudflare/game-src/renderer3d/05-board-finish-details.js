  // ── 판 마감: 복셀 잔디 판 + 계단식 흙 단면 + 나무 울타리 + 덤불/버섯 ──
  (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), lam = new THREE.MeshLambertMaterial({ color: 0xffffff }), cc = new THREE.Color();
    // 잔디 큐브 판
    var gp = [], gx, gz;
    for (gx = -5.1; gx <= 5.2; gx += 0.6) for (gz = -5.9; gz <= 5.8; gz += 0.6) gp.push([gx, gz]);
    var gI = new THREE.InstancedMesh(cu, lam, gp.length), gh = gp.map(function () { return rnd(); });
    gp.forEach(function (p, i) { putInst(gI, i, p[0], -0.03 + (gh[i] - 0.5) * 0.02, p[1], 0.58, 0.1, 0.58, 0, 0, 0); });
    gI.receiveShadow = true; islandGroup.add(gI);
    window.__recolorGrass = function (hex, si) {
      var base = new THREE.Color(hex).lerp(new THREE.Color(0x86d86a), si ? 0.12 : 0.4).offsetHSL(0, si ? -0.05 : -0.14, -0.03); if (si > 0) base.setHex([0, 0xe6c98a, 0xe8f2fa, 0xf2dfa8, 0x6a4a48, 0x5a52b0][si]);
      gp.forEach(function (p, i) { cc.copy(base).offsetHSL(0, 0, (gh[i] - 0.5) * 0.09 + ((Math.floor(p[0] / 0.6) + Math.floor(p[1] / 0.6)) % 2 ? 0.025 : -0.015)); gI.setColorAt(i, cc); });
      gI.instanceColor.needsUpdate = true; deckMat.color.copy(base).multiplyScalar(0.62);
    };
    window.__recolorGrass(SEM_THEMES[0].foliage);
    // 계단식 흙 단면
    [[10.9, 0.3, 12.5, -0.2, 0xa5744a], [10.5, 0.3, 12.1, -0.5, 0x86593a], [9.8, 0.34, 11.4, -0.82, 0x674329], [8.8, 0.36, 10.4, -1.17, 0x4d3220]].forEach(function (b) {
      var m = new THREE.Mesh(cu, new THREE.MeshLambertMaterial({ color: b[4] })); m.scale.set(b[0], b[1], b[2]); m.position.set(0, b[3], -0.1); m.receiveShadow = true; m.castShadow = true; islandGroup.add(m);
    });
    // 나무 울타리 (뒤·좌·우)
    var post = [], rails = [];
    function addPost(x, z) { post.push([x, z]); }
    for (var fx = -5.1; fx <= 5.11; fx += 0.85) addPost(fx, -6.15);
    for (var fz = -5.3; fz <= 5.9; fz += 0.85) { addPost(-5.3, fz); addPost(5.3, fz); }
    var pI = new THREE.InstancedMesh(cu, lam, post.length), cI = new THREE.InstancedMesh(cu, lam, post.length);
    post.forEach(function (p, i) { putInst(pI, i, p[0], 0.24, p[1], 0.14, 0.5, 0.14, 0, 0, 0); putInst(cI, i, p[0], 0.5, p[1], 0.2, 0.07, 0.2, 0, 0, 0); cc.setHex(0xa0703f); pI.setColorAt(i, cc); cc.setHex(0xfff3d6); cI.setColorAt(i, cc); });
    pI.castShadow = true; cI.castShadow = true; islandGroup.add(pI); islandGroup.add(cI);
    var rl = [];
    for (var a = -5.1; a < 5.1; a += 0.85) rl.push([a + 0.425, -6.15, 0.85, 0.07]);
    for (var b = -5.3; b < 5.9; b += 0.85) { rl.push([-5.3, b + 0.425, 0.07, 0.85]); rl.push([5.3, b + 0.425, 0.07, 0.85]); }
    var rI = new THREE.InstancedMesh(cu, lam, rl.length * 2);
    rl.forEach(function (r, i) { putInst(rI, i * 2, r[0], 0.2, r[1], r[2], 0.06, r[3], 0, 0, 0); putInst(rI, i * 2 + 1, r[0], 0.36, r[1], r[2], 0.06, r[3], 0, 0, 0); cc.setHex(0xb98550); rI.setColorAt(i * 2, cc); rI.setColorAt(i * 2 + 1, cc); });
    rI.castShadow = true; islandGroup.add(rI);
    // 울타리 밖 덤불 + 버섯
    var bu = [], NB = 30, bI = new THREE.InstancedMesh(cu, lam, NB * 2);
    for (var i2 = 0; i2 < NB; i2++) {
      var t = i2 / NB * 3, sd = t | 0, f = t - sd, x, z;
      if (sd === 0) { x = -5.6 + f * 11.2; z = -6.7; } else if (sd === 1) { x = -5.9; z = -5.8 + f * 11.8; } else { x = 5.9; z = -5.8 + f * 11.8; }
      x += (rnd() - 0.5) * 0.3; z += (rnd() - 0.5) * 0.3; var bs = 0.3 + rnd() * 0.22;
      putInst(bI, i2 * 2, x, bs * 0.4 - 0.02, z, bs * 1.2, bs * 0.8, bs, 0, rnd(), 0); cc.setHex(0x4fb04a); bI.setColorAt(i2 * 2, cc);
      putInst(bI, i2 * 2 + 1, x, bs * 0.8, z, bs * 0.8, bs * 0.4, bs * 0.7, 0, rnd(), 0); cc.setHex(0x74d067); bI.setColorAt(i2 * 2 + 1, cc);
    }
    bI.castShadow = true; islandGroup.add(bI);
    var NM = 8, mI = new THREE.InstancedMesh(cu, lam, NM * 2);
    for (var j2 = 0; j2 < NM; j2++) {
      var mx = (rnd() < 0.5 ? -1 : 1) * (6.3 + rnd() * 1.6), mz = -4 + rnd() * 9, ms = 0.16 + rnd() * 0.1;
      putInst(mI, j2 * 2, mx, ms * 0.6, mz, ms * 0.5, ms * 1.2, ms * 0.5, 0, 0, 0); cc.setHex(0xfff3e0); mI.setColorAt(j2 * 2, cc);
      putInst(mI, j2 * 2 + 1, mx, ms * 1.35, mz, ms * 1.6, ms * 0.6, ms * 1.6, 0, 0, 0); cc.setHex(j2 % 2 ? 0xff5a5a : 0xffb347); mI.setColorAt(j2 * 2 + 1, cc);
    }
    mI.castShadow = true; islandGroup.add(mI);
  })();

  dcMark('outer');
  // ── 바깥 마감: 연못, 디딤돌 길, 꽃밭, 표지판 ──
  (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), LC = {}, L = function (h) { return LC[h] || (LC[h] = new THREE.MeshLambertMaterial({ color: h })); }, LD = function (h) { var mt = new THREE.MeshLambertMaterial({ color: h }); mt.userData.dyn = 1; return mt; }, cc = new THREE.Color();   // L: 같은 색은 재질 공유(병합용), LD: 테마로 색이 바뀌는 연못용 단독 재질
    function blk(w, h, d, x, y, z, mat, sh) { var m = new THREE.Mesh(cu, mat); m.scale.set(w, h, d); m.position.set(x, y, z); if (sh) m.castShadow = true; m.receiveShadow = true; if (!mat.userData.dyn) m.userData.st = 1; islandGroup.add(m); return m; }
    [[-10.4, -3.2, 4.2, 3.0], [10.6, 2.6, 3.6, 2.6]].forEach(function (p, i) {
      var sandB = blk(p[2] + 0.5, 0.06, p[3] + 0.5, p[0], -0.2, p[1], LD(0xe8d9a8));          // 모래 둘레
      var w = blk(p[2], 0.06, p[3], p[0], -0.17, p[1], LD(0x62c8f0)); (window.__ponds = window.__ponds || []).push({ w: w, sand: sandB });              // 물
      blk(p[2] * 0.5, 0.02, p[3] * 0.4, p[0] - 0.3, -0.135, p[1] + 0.1, L(0x9be3ff));
      for (var k = 0; k < 5; k++) blk(0.16 + rnd() * 0.12, 0.14, 0.16 + rnd() * 0.12, p[0] + (rnd() - 0.5) * (p[2] + 0.4), -0.1, p[1] + (rnd() < 0.5 ? -1 : 1) * (p[3] / 2 + 0.35), L(0x9aa3b0), true);   // 물가 돌
      blk(0.5, 0.04, 0.4, p[0] + 0.9, -0.12, p[1] - 0.4, L(0x4fb04a));              // 연잎
    });
    // 디딤돌 길
    for (var i = 0; i < 6; i++) blk(0.62, 0.05, 0.5, (i % 2 ? 0.3 : -0.3) + Math.sin(i) * 0.15, -0.18, 7.2 + i * 0.62, L(i % 2 ? 0xd9d6cc : 0xc8c4ba));
    // 꽃밭
    var FC = [0xff6b8b, 0xffd23f, 0xffffff, 0xb28dff, 0xff9f43];
    for (var c = 0; c < 16; c++) {
      var p = ringPos(), col = FC[c % FC.length];
      for (var f = 0; f < 6; f++) { var fx = p[0] + (rnd() - 0.5) * 0.7, fz = p[1] + (rnd() - 0.5) * 0.7; blk(0.05, 0.2, 0.05, fx, -0.1, fz, L(0x3f9a3f)); blk(0.13, 0.1, 0.13, fx, 0.04, fz, L(col)); blk(0.06, 0.04, 0.06, fx, 0.1, fz, L(0xfff1a8)); }
    }
  })();

  dcMark('unrailed');
  // ── 언레일드풍 디테일: 소나무, 지형 굴곡, 광석 바위, 상자·통·건초, 레일 ──
  (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), MC = {}, cc = new THREE.Color();
    function mm(h) { return MC[h] || (MC[h] = new THREE.MeshLambertMaterial({ color: h })); }
    function bk(w, h, d, x, y, z, hex, ry, sh) { var m = new THREE.Mesh(cu, mm(hex)); m.scale.set(w, h, d); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = sh !== false; m.receiveShadow = true; m.userData.st = 1; islandGroup.add(m); return m; }
    function free(x, z, r) { return !( (x + 10.4) * (x + 10.4) + (z + 3.2) * (z + 3.2) < 14 + r || (x - 10.6) * (x - 10.6) + (z - 2.6) * (z - 2.6) < 12 + r); }
    function spot() { for (var i = 0; i < 30; i++) { var p = ringPos(); if (free(p[0], p[1], 2) && p[1] < 3.2) return p; } return [13, -8]; }
    // 지형 굴곡: 잔디 단 + 흙 옆면 (2단)
    [[-9, 4.6, 2.6, 2.0], [9.8, -4.8, 2.8, 2.2], [-12, -8.2, 3.0, 2.4], [12.6, -8, 2.4, 2.0], [-12.6, 6.8, 2.2, 2.0], [12.8, 7.4, 2.6, 2.2], [1.5, -10.4, 3.4, 2.2], [-6, -10.6, 2.4, 2.0]].forEach(function (h, i) {
      bk(h[2], 0.45, h[3], h[0], 0.02, h[1], 0x9b6a40); bk(h[2] + 0.1, 0.12, h[3] + 0.1, h[0], 0.3, h[1], 0x7fd062);
      if (i % 2 === 0) { bk(h[2] * 0.55, 0.4, h[3] * 0.55, h[0] + 0.2, 0.52, h[1] - 0.1, 0x9b6a40); bk(h[2] * 0.6, 0.12, h[3] * 0.6, h[0] + 0.2, 0.78, h[1] - 0.1, 0x8ae06a); }
      for (var k = 0; k < 3; k++) bk(0.07, 0.14, 0.07, h[0] + (rnd() - 0.5) * h[2] * 0.8, 0.43, h[1] + (rnd() - 0.5) * h[3] * 0.8, 0x4fae45, 0, false);
    });
    window.__hillMats = [mm(0x7fd062), mm(0x8ae06a)];
    // 소나무
    var NP2 = 22, pT = new THREE.InstancedMesh(cu, lamW, NP2), pL = [0, 1, 2, 3].map(function () { return new THREE.InstancedMesh(cu, lamW, NP2); });
    for (var i = 0; i < NP2; i++) {
      var p = spot(), sc = 0.8 + rnd() * 0.6, y0 = -0.2; (window.__pinePos = window.__pinePos || []).push([p[0], p[1], sc]);
      putInst(pT, i, p[0], y0 + 0.25 * sc, p[1], 0.14 * sc, 0.5 * sc, 0.14 * sc, 0, 0, 0); cc.setHex(0x7a5230); pT.setColorAt(i, cc);
      [[0.95, 0.3, 0.55], [0.75, 0.3, 0.82], [0.55, 0.3, 1.09], [0.3, 0.3, 1.36]].forEach(function (L, li) { putInst(pL[li], i, p[0], y0 + L[2] * sc, p[1], L[0] * sc, L[1] * sc, L[0] * sc, 0, li * 0.5 + i, 0); cc.setHex(0x2f9a5c).offsetHSL(0, 0, li * 0.035 + (rnd() - 0.5) * 0.04); pL[li].setColorAt(i, cc); });
    }
    pT.castShadow = true; islandGroup.add(pT); pL.forEach(function (im) { im.castShadow = true; islandGroup.add(im); });
    window.__pines = [pT].concat(pL);
    // 광석 바위: 큰 바위 + 금/구리/파랑 광맥
    var ORE = [0xffd23a, 0xe9804a, 0x5ec8ff, 0xf1f5f9];
    for (var r = 0; r < 9; r++) {
      var q = spot(), s2 = 0.7 + rnd() * 0.5, ry = rnd() * 6;
      bk(1.0 * s2, 0.55 * s2, 0.9 * s2, q[0], -0.2 + 0.28 * s2, q[1], 0xb4bbc6, ry); bk(0.65 * s2, 0.42 * s2, 0.6 * s2, q[0] + 0.08, -0.2 + 0.7 * s2, q[1], 0xc8cfd9, ry + 0.4); bk(0.34 * s2, 0.26 * s2, 0.34 * s2, q[0] - 0.04, -0.2 + 1.0 * s2, q[1] + 0.05, 0xe0e5ec, ry + 0.8);
      for (var k = 0; k < 3; k++) bk(0.12 * s2, 0.12 * s2, 0.12 * s2, q[0] + (rnd() - 0.5) * 0.7 * s2, -0.2 + (0.3 + rnd() * 0.6) * s2, q[1] + 0.42 * s2, ORE[(r + k) % 4], rnd(), false);
    }
    // 상자·통·건초·통나무
    for (var c = 0; c < 6; c++) { var u = spot(), ry2 = rnd() * 1.2; bk(0.5, 0.42, 0.5, u[0], 0.01, u[1], 0xb98550, ry2); bk(0.54, 0.06, 0.54, u[0], 0.24, u[1], 0x8a5a36, ry2); bk(0.12, 0.44, 0.52, u[0], 0.01, u[1], 0x8a5a36, ry2, false); if (c % 2) bk(0.34, 0.3, 0.34, u[0] + 0.1, 0.37, u[1] + 0.05, 0xc99a62, ry2 + 0.5); }
    for (var b = 0; b < 5; b++) { var v = spot(); bk(0.36, 0.46, 0.36, v[0], 0.03, v[1], 0x9a6a3c); bk(0.4, 0.06, 0.4, v[0], -0.06, v[1], 0x4b5563); bk(0.4, 0.06, 0.4, v[0], 0.18, v[1], 0x4b5563); bk(0.3, 0.04, 0.3, v[0], 0.27, v[1], 0x7a4f2b); }
    for (var h2 = 0; h2 < 5; h2++) { var w = spot(), ry3 = rnd() * 3; bk(0.7, 0.4, 0.45, w[0], 0.0, w[1], 0xf2cd5a, ry3); bk(0.72, 0.05, 0.47, w[0], 0.08, w[1], 0xd8ae3a, ry3, false); bk(0.72, 0.05, 0.47, w[0], -0.08, w[1], 0xd8ae3a, ry3, false); }
    for (var l = 0; l < 4; l++) { var m = spot(), ry4 = rnd() * 3; for (var j = 0; j < 3; j++) bk(0.2, 0.2, 0.7, m[0] + (j - 1) * 0.21, -0.08 + (j === 1 ? 0.18 : 0), m[1], 0x9b6a40, ry4); bk(0.21, 0.21, 0.04, m[0], 0.1, m[1] + 0.35, 0xe8c98f, ry4, false); }
    // 레일 한 구간 (판 오른쪽 아래)
    for (var t = 0; t < 8; t++) { bk(0.8, 0.06, 0.16, 8.6, -0.17, -9.5 + t * 0.5, 0x8a5a36, 0, false); }
    bk(0.1, 0.07, 4.1, 8.35, -0.12, -7.6, 0x9aa3b0, 0, false); bk(0.1, 0.07, 4.1, 8.85, -0.12, -7.6, 0x9aa3b0, 0, false);
  })();

  dcMark('mapprops');
