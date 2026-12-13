  // ── 전장 중앙 경계 룬띠 + 양옆 석조 아치 포탈 + 화로/등불 + 앞쪽 계단 ──
  var midLine = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.03, 0.08), trimGoldMat);
  midLine.position.set(0, 0.095, 0.0);
  islandGroup.add(tag(midLine));
  dcMark('archs');
  [-5.95, 5.95].forEach(function (ax) {
    var sgn = ax < 0 ? 1 : -1;
    [-0.95, 0.95].forEach(function (az) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), stoneMat);
      p.position.set(ax, 1.1, 0.4 + az); p.castShadow = true; islandGroup.add(tag(p));
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.55), trimGoldMat);
      cap.position.set(ax, 2.22, 0.4 + az); islandGroup.add(tag(cap));
    });
    var lintel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 2.55), stoneMat);
    lintel.position.set(ax, 2.45, 0.4); lintel.castShadow = true; islandGroup.add(tag(lintel));
    var crest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 2.66), trimGoldMat);
    crest.position.set(ax, 2.7, 0.4); islandGroup.add(tag(crest));
    var portalCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.85, 1.35),
      new THREE.MeshBasicMaterial({ color: ax < 0 ? 0x38bdf8 : 0xfbbf24, transparent: true, opacity: 0.45 })
    );
    portalCore.position.set(ax + sgn * 0.05, 1.15, 0.4);
    islandGroup.add(portalCore);
  });
  dcMark('archend');
  // 광장 주변 복셀 등불
  [[-7.8, -5.8], [7.8, -5.8], [-7.8, 5.2], [7.8, 5.2], [-9.2, 0.4], [9.2, 0.4]].forEach(function (lp) {
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), stoneMat);
    post.position.set(lp[0], 0.42, lp[1]); islandGroup.add(tag(post));
    var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
    lamp.position.set(lp[0], 1.15, lp[1]); islandGroup.add(lamp);
  });

  dcMark('trees');
  // ── 히어로 복셀 나무 10그루 (아레나 좌/우/뒤를 감싸는 2톤 잎사귀 + 빛나는 꽃/열매) ──
  var foliageHiMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.8, flatShading: true });
  foliageHiMat.color.offsetHSL(0, 0.08, 0.14);
  var glowPillarMat = new THREE.MeshBasicMaterial({ color: SEM_THEMES[0].torch });
  [
    [-6.8, -4.6, 1.15], [6.8, -4.6, 1.15],
    [-7.5, -1.6, 1.05], [7.5, -1.6, 1.05],
    [-7.2, 2.3, 1.0], [7.2, 2.3, 1.0],
    [-4.3, -6.1, 1.2], [4.3, -6.1, 1.2],
    [-1.5, -6.4, 1.05], [1.5, -6.4, 1.05]
  ].forEach(function (tp, tidx) {
    var tx = tp[0], tz = tp[1], ts = tp[2];
    var tg = new THREE.Group(); tg.position.set(tx, -0.2, tz);
    function tb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; tg.add(tag(m)); }
    tb(0.65 * ts, 0.22 * ts, 0.65 * ts, 0, 0.11 * ts, 0, trunkM2);
    tb(0.38 * ts, 1.45 * ts, 0.38 * ts, 0, 0.82 * ts, 0, trunkM2);
    tb(1.85 * ts, 0.62 * ts, 1.85 * ts, 0, 1.65 * ts, 0, foliageMat);
    tb(1.42 * ts, 0.56 * ts, 1.42 * ts, 0.06 * ts, 2.15 * ts, -0.05 * ts, foliageMat);
    tb(1.0 * ts, 0.48 * ts, 1.0 * ts, -0.05 * ts, 2.58 * ts, 0.05 * ts, foliageHiMat);
    tb(0.55 * ts, 0.34 * ts, 0.55 * ts, 0, 2.92 * ts, 0, foliageHiMat);
    // 빛나는 꽃/열매 도트
    [[0.75, 1.7, 0.65], [-0.65, 2.1, 0.55], [0.45, 2.5, -0.35]].forEach(function (bp, bi) {
      tb(0.18 * ts, 0.18 * ts, 0.18 * ts, bp[0] * ts * (tidx % 2 ? -1 : 1), bp[1] * ts, bp[2] * ts, glowPillarMat);
    });
    islandGroup.add(tg);
  });

  dcMark('pillars');
  // ── 빛나는 룬 석주 기둥 6개 (수직 발광 룬 + 회전하는 부유 에너지 결정 + 포인트 라이트) ──
  var torchLights = [];
  var pillarCrystals = [];
  var crystalCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [[-6.1, -5.1], [6.1, -5.1], [-6.35, 0.2], [6.35, 0.2], [-6.1, 4.5], [6.1, 4.5]].forEach(function (pp, pidx) {
    var pg = new THREE.Group(); pg.position.set(pp[0], -0.1, pp[1]);
    function pb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; pg.add(tag(m)); return m; }
    pb(0.95, 0.22, 0.95, 0, 0.11, 0, stoneMat);
    pb(0.74, 0.2, 0.74, 0, 0.32, 0, trimGoldMat);
    pb(0.56, 2.35, 0.56, 0, 1.58, 0, stoneMat);
    pb(0.68, 0.16, 0.68, 0, 2.8, 0, trimGoldMat);
    // 4면 발광 룬 띠
    pb(0.14, 1.85, 0.04, 0, 1.58, 0.29, glowPillarMat);
    pb(0.14, 1.85, 0.04, 0, 1.58, -0.29, glowPillarMat);
    pb(0.04, 1.85, 0.14, 0.29, 1.58, 0, glowPillarMat);
    pb(0.04, 1.85, 0.14, -0.29, 1.58, 0, glowPillarMat);
    // 위쪽에 떠서 회전하는 빛나는 결정
    var cry = new THREE.Group(); cry.position.set(0, 3.25, 0);
    var cOuter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), glowPillarMat);
    cOuter.rotation.set(Math.PI / 4, 0, Math.PI / 4); cry.add(cOuter);
    var cInner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), crystalCoreMat);
    cInner.rotation.set(Math.PI / 4, 0, Math.PI / 4); cry.add(cInner);
    cry.userData = { baseY: 3.25, ph: pidx * 1.1 };
    pg.add(cry);
    pillarCrystals.push(cry);
    if (pidx === 2 || pidx === 3) {
      var pl = new THREE.PointLight(SEM_THEMES[0].torch, 1.55, 9);
      pl.position.set(pp[0], 3.1, pp[1]);
      islandGroup.add(pl);
      torchLights.push(pl);
    }
    islandGroup.add(pg);
  });

  dcMark('battle');
  // 가장자리 성가퀴(좌·우·뒤) + 금 모서리
  var merGeo = new THREE.BoxGeometry(0.42, 0.24, 0.3), capGeo = new THREE.BoxGeometry(0.47, 0.05, 0.35);
  var merPts = [];
  for (var mx = -4.5; mx <= 4.5; mx += 0.9) merPts.push([mx, -5.25, 0]);                    // 뒤
  for (var mz = -4.4; mz <= 5.9; mz += 0.9) { merPts.push([-5.2, mz, 1]); merPts.push([5.2, mz, 1]); }   // 좌·우
  var merIM = new THREE.InstancedMesh(merGeo, stoneMat, merPts.length), capIM = new THREE.InstancedMesh(capGeo, trimGoldMat, merPts.length);
  merPts.forEach(function (m, i) {
    putInst(merIM, i, m[0], 0.12, m[1] + 0.4 - 0.4, 1, 1, 1, 0, m[2] ? Math.PI / 2 : 0, 0);
    putInst(capIM, i, m[0], 0.265, m[1] + 0.4 - 0.4, 1, 1, 1, 0, m[2] ? Math.PI / 2 : 0, 0);
  });
  

  dcMark('vines');
  // 갑판 가장자리에서 늘어진 이끼/덩굴
  var mossMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.9, flatShading: true });
  var mossPts = [];
  for (var q = 0; q < 70; q++) {
    var side = q % 4, t = rnd(), mxp, mzp;
    if (side === 0) { mxp = -5.4 + t * 10.8; mzp = -5.3; } else if (side === 1) { mxp = -5.4 + t * 10.8; mzp = 6.1; } else if (side === 2) { mxp = -5.45; mzp = -5.3 + t * 11.4; } else { mxp = 5.45; mzp = -5.3 + t * 11.4; }
    mossPts.push([mxp, mzp, 0.18 + rnd() * 0.5]);
  }
  var mossIM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 1, 4), mossMat, mossPts.length);
  mossPts.forEach(function (m, i) { putInst(mossIM, i, m[0], -0.42 - m[2] * 0.5, m[1], 1, m[2], 1, Math.PI, rnd() * 3, 0); });
  islandGroup.add(mossIM);

  dcMark('torch');
  // Corner torches → 석조 기둥 + 화로 + 깃발
  var pilL = new THREE.MeshLambertMaterial({ color: 0xe6dfd2 }), pilM = new THREE.MeshLambertMaterial({ color: 0xcfc7b8 }), pilD = new THREE.MeshLambertMaterial({ color: 0xa79f92 }), pilB = new THREE.MeshLambertMaterial({ color: 0x6b6572 });
  var torchLights = [], flames = [], embers = [];
  var torchMat = new THREE.MeshBasicMaterial({ color: SEM_THEMES[0].torch });
  var coreMat = new THREE.MeshBasicMaterial({ color: 0xfff4c4 });
  var bannerMat = new THREE.MeshStandardMaterial({ color: 0x8a1f35, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  [[-5.25, -5.95], [5.25, -5.95], [-5.25, 5.75], [5.25, 5.75]].forEach(function (pt, idx) {
    function bx(w, h, d, y, mat) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(pt[0], y, pt[1]); b.castShadow = true; islandGroup.add(tag(b)); return b; }
    var sL = pilL, sM = pilM, sD = pilD;
    bx(0.9, 0.16, 0.9, 0.08, sD); bx(0.66, 0.52, 0.66, 0.42, sL); bx(0.74, 0.1, 0.74, 0.72, sM);                   // 받침 + 기둥 + 기둥머리
    bx(0.7, 0.18, 0.7, 0.86, pilB);                                                                                  // 화로
    [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(function (o) { var w = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), pilB); w.position.set(pt[0] + o[0], 1.03, pt[1] + o[1]); w.castShadow = true; islandGroup.add(tag(w)); });
    var flame = new THREE.Group();
    [[0.36, 0.16, 0, 0xe8501c], [0.28, 0.22, 0.17, null], [0.17, 0.18, 0.34, 0xffe066]].forEach(function (L, li) { var fm = new THREE.Mesh(new THREE.BoxGeometry(L[0], L[1], L[0]), L[3] ? new THREE.MeshBasicMaterial({ color: L[3] }) : torchMat); fm.position.y = L[2]; fm.rotation.y = li * 0.6; flame.add(fm); });
    flame.scale.set(1, 1.2, 1); flame.position.set(pt[0], 1.3, pt[1]); islandGroup.add(flame);
    var core = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), coreMat); core.scale.set(1, 1.7, 1); core.position.set(pt[0], 1.24, pt[1]); islandGroup.add(core);
    flames.push({ a: flame, b: core, ph: idx * 1.7 });
    var inward = pt[0] < 0 ? 1 : -1;
    var ban = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.62, 1, 3), bannerMat);
    ban.position.set(pt[0] + inward * 0.4, 0.6, pt[1]); ban.rotation.y = Math.PI / 2; ban.userData = { bx: pt[0], ph: idx }; islandGroup.add(ban); flames[flames.length - 1].ban = ban;
    var eg = new THREE.BufferGeometry(), ea = new Float32Array(14 * 3), ed = [];
    for (var e = 0; e < 14; e++) { ed.push({ t: rnd() * 2, x: (rnd() - 0.5) * 0.3, z: (rnd() - 0.5) * 0.3 }); }
    eg.setAttribute('position', new THREE.BufferAttribute(ea, 3));
    var epts = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xffb454, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    epts.frustumCulled = false; islandGroup.add(epts); embers.push({ g: eg, d: ed, x: pt[0], z: pt[1] });
    if (idx < 2) {
      var tl = new THREE.PointLight(SEM_THEMES[0].torch, 1.35, 8);
      tl.position.set(pt[0], 1.8, pt[1]);
      islandGroup.add(tl);
      torchLights.push(tl);
    }
  });

  // Coordinate mapping: gx in [0..7.5], gy in [0..8]
  function gridToWorld(gx, gy) {
    return { x: (gx - 3.75) * 1.18, z: (gy - 4.0) * 1.12 };
  }
  function cellToWorld(r, c) {
    var gx = c + 0.5 + (r % 2 ? 0.5 : 0);
    var gy = r + 0.5;
    return gridToWorld(gx, gy);
  }
  function benchToWorld(i) {
    return { x: (i - 4) * 1.02, z: 5.05 };
  }

  // 8x7 Hex Tiles — 4톤 도트 픽셀 타일 (아군/상대 진영 대비 + 중앙 룬 엠블럼 + 코너 스터드)
  var tileMeshes = [];
  var tileMatA = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].tileA });
  var tileFoeA = new THREE.MeshLambertMaterial({ color: 0xe8b0a8 }), tileFoeB = new THREE.MeshLambertMaterial({ color: 0xe0a0a0 }), insetFoeA = new THREE.MeshLambertMaterial({ color: 0xf2c4bc }), insetFoeB = new THREE.MeshLambertMaterial({ color: 0xedb8b4 });
  var insetA = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].tileA }), insetB = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].tileB });
  var tileMatB = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].tileB });
  var tileSideMat = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].cliff });
  var hexShape = new THREE.Shape();
  for (var hk = 0; hk < 6; hk++) { var ha = Math.PI / 2 + hk * Math.PI / 3; hexShape[hk ? 'lineTo' : 'moveTo'](Math.cos(ha) * 0.6, Math.sin(ha) * 0.6); }
  hexShape.closePath();
  var hexGeo = new THREE.ExtrudeGeometry(hexShape, { depth: 0.1, bevelEnabled: false, steps: 1 });
  hexGeo.rotateX(-Math.PI / 2);
  var hexIn = new THREE.Shape();
  for (var hj = 0; hj < 6; hj++) { var hb = Math.PI / 2 + hj * Math.PI / 3; hexIn[hj ? 'lineTo' : 'moveTo'](Math.cos(hb) * 0.5, Math.sin(hb) * 0.5); }
  hexIn.closePath();
  var insetGeo = new THREE.ExtrudeGeometry(hexIn, { depth: 0.035, bevelEnabled: false }); insetGeo.rotateX(-Math.PI / 2);
  var decoPts = [];
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 7; c++) {
      var wp = cellToWorld(r, c);
      var foeRow = r < 4, m = new THREE.Mesh(hexGeo, [foeRow ? ((r + c) % 2 ? tileFoeA : tileFoeB) : ((r + c) % 2 ? tileMatA : tileMatB), tileSideMat]);
      var jy = 0;
      m.position.set(wp.x, jy, wp.z);
      m.rotation.y = 0;
      var tin = new THREE.Mesh(insetGeo, foeRow ? ((r + c) % 2 ? insetFoeA : insetFoeB) : ((r + c) % 2 ? insetA : insetB)); tin.position.y = 0.1; tin.receiveShadow = true; m.add(tin);
      m.receiveShadow = true;
      m.userData = { loc: 'board', r: r, c: c };
      islandGroup.add(m);
      tileMeshes.push(m);
      var nd = rnd() < 0.55 ? 1 + ((rnd() * 2) | 0) : 0;   // 타일 가장자리의 자갈·풀
      for (var di = 0; di < nd; di++) { var da = rnd() * 6.283, dr = 0.36 + rnd() * 0.12; decoPts.push([wp.x + Math.cos(da) * dr, 0.095 + jy, wp.z + Math.sin(da) * dr, rnd() < 0.5 ? 0 : 1, rnd()]); }
    }
  }
  // 전장 중앙 도트 결투 엠블럼 + 4코너 빛나는 룬 스터드
  var ctrBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.68), trimGoldMat);
  ctrBase.rotation.y = Math.PI / 4; ctrBase.position.set(0, 0.1, 0); islandGroup.add(ctrBase);
  var ctrGem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), glowPillarMat);
  ctrGem.rotation.y = Math.PI / 4; ctrGem.position.set(0, 0.12, 0); islandGroup.add(ctrGem);
  [[0, 0], [0, 6], [7, 0], [7, 6]].forEach(function (rc) {
    var cp = cellToWorld(rc[0], rc[1]);
    var stud = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), glowPillarMat);
    stud.position.set(cp.x + (rc[1] === 0 ? -0.58 : 0.58), 0.11, cp.z); islandGroup.add(stud);
  });
  var pebMat = new THREE.MeshStandardMaterial({ color: 0x9a8a78, roughness: 0.95, flatShading: true });
  var pebs = decoPts.filter(function (d) { return d[3] === 0; }), tufts = decoPts.filter(function (d) { return d[3] === 1; });
  var pebIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.06, 0.09), pebMat, pebs.length);
  pebs.forEach(function (d, i) { var s = 0.7 + d[4] * 0.9; putInst(pebIM, i, d[0], d[1] + 0.02, d[2], s, s * 0.7, s, 0, d[4] * 6, 0); });
  pebIM.castShadow = true; islandGroup.add(pebIM);
  var tuftIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.14, 0.035), foliageMat, tufts.length * 3);
  tufts.forEach(function (d, i) { for (var k = 0; k < 3; k++) { var h = 0.7 + rnd() * 0.7; putInst(tuftIM, i * 3 + k, d[0] + (k - 1) * 0.035, d[1] + 0.07 * h, d[2] + (rnd() - 0.5) * 0.03, 1, h, 1, (rnd() - 0.5) * 0.4, 0, (k - 1) * 0.22); } });
  islandGroup.add(tuftIM);

  // 중앙 경계선: 빨강/파랑 큐브 줄 (우리 진영 ↔ 상대 진영)
  (function () {
    var cu = new THREE.BoxGeometry(1, 1, 1), mRed = new THREE.MeshLambertMaterial({ color: 0xff6b6b }), mBlue = new THREE.MeshLambertMaterial({ color: 0x6bb4ff }), mCream = new THREE.MeshLambertMaterial({ color: 0xfff3d6 });
    for (var i = -9; i <= 9; i++) {
      var red = i % 2 === 0, m = new THREE.Mesh(cu, red ? mRed : mBlue);
      m.scale.set(0.24, 0.1, 0.12); m.position.set(i * 0.5, 0.06, 0); m.castShadow = true; islandGroup.add(tag(m));
    }
    [-1, 1].forEach(function (sd) { var p = new THREE.Mesh(cu, mCream); p.scale.set(0.16, 0.34, 0.16); p.position.set(sd * 4.95, 0.12, 0); p.castShadow = true; islandGroup.add(tag(p)); });
  })();

  // 9 Bench Pedestals — 돌 받침 + 금 테두리
  var benchMeshes = [];
  var benchMat = new THREE.MeshLambertMaterial({ color: 0xe4ecf7 });
  var benchGeo = new THREE.BoxGeometry(0.78, 0.16, 0.78);
  var benchRingGeo = new THREE.BoxGeometry(0.84, 0.03, 0.84);
  var benchWd = new THREE.MeshLambertMaterial({ color: 0xa0703f }), benchIn = new THREE.MeshLambertMaterial({ color: 0xcfdcf0 });
  for (var bsd = 0; bsd < 18; bsd++) {
    var bi = bsd % 9, foeSide = bsd >= 9, bp = benchToWorld(bi); if (foeSide) bp = { x: bp.x, z: -5.05 };
    var bm = new THREE.Mesh(benchGeo, benchMat);
    bm.position.set(bp.x, 0.05, bp.z);
    bm.receiveShadow = true;
    islandGroup.add(bm);
    if (!foeSide) { bm.userData = { loc: 'bench', idx: bi }; benchMeshes.push(bm); }
    [[0, -0.43, 0.9, 0.08], [0, 0.43, 0.9, 0.08], [-0.43, 0, 0.08, 0.9], [0.43, 0, 0.08, 0.9]].forEach(function (o) {
      var fb = new THREE.Mesh(new THREE.BoxGeometry(o[2], 0.2, o[3]), benchWd); fb.position.set(bp.x + o[0], 0.1, bp.z + o[1]); fb.castShadow = true; islandGroup.add(tag(fb));
    });
    var inner = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 0.66), benchIn); inner.position.set(bp.x, 0.14, bp.z); islandGroup.add(tag(inner));
    var br = new THREE.Mesh(benchRingGeo, trimGoldMat); br.position.set(bp.x, 0.05, bp.z); br.visible = false; islandGroup.add(br);
  }

  dcMark('board');
