  // ── 아레나 주변 대지: 보드 밖에도 땅·나무·바위가 이어져 입체감을 줌 ──
  underRock.scale.set(2.5, 1.15, 2.3);
  var groundMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.95, flatShading: true, map: texStone });
  var plaza = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 25), groundMat);
  plaza.position.set(0, -0.46, 0.2); plaza.receiveShadow = true; islandGroup.add(plaza);
  var plazaEdge = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.7, 25.4), new THREE.MeshLambertMaterial({ color: 0x9a6b43 }));
  plazaEdge.position.set(0, -0.6, 0.2); window.__plazaEdgeMat = plazaEdge.material; islandGroup.add(plazaEdge);
  var trunkM2 = new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.95, flatShading: true });
  function ringPos() {   // 갑판 바깥 땅 위 임의 위치
    for (var t = 0; t < 40; t++) {
      var x = (rnd() - 0.5) * 28, z = (rnd() - 0.5) * 23.5 + 0.2;
      if (Math.abs(x) < 6.9 && z > -7.4 && z < 7.4) continue;
      if (z > 6.8) continue;
      return [x, z];
    }
    return [12, 0];
  }
  dcMark('billboard');
  // ── 도트 소품: 캔버스에 손으로 찍은 나무/바위를 세워 둔 빌보드 ──
  function shadeCss(hex, f) { var c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }
  function pxDisc(g, cx, cy, r, col) { g.fillStyle = col; for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) g.fillRect(cx + x, cy + y, 1, 1); }
  var voxGeoCache = {}, VS = 0.066, VD = 4, voxMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  var _vc = {};
  var treeCv = document.createElement('canvas'); treeCv.width = 24; treeCv.height = 32;
  var treeTex = new THREE.CanvasTexture(treeCv);
  treeTex.magFilter = THREE.NearestFilter; treeTex.minFilter = THREE.NearestFilter; treeTex.generateMipmaps = false;
  if (THREE.SRGBColorSpace) treeTex.colorSpace = THREE.SRGBColorSpace;
  function paintTree(hex) {
    var g = treeCv.getContext('2d'); g.clearRect(0, 0, 24, 32);
    var dk = shadeCss(hex, 0.42), md = shadeCss(hex, 0.78), lt = shadeCss(hex, 1.12), hl = shadeCss(hex, 1.45);
    g.fillStyle = '#2a1a12'; g.fillRect(10, 20, 4, 12); g.fillStyle = '#5b3b24'; g.fillRect(11, 20, 2, 11); g.fillStyle = '#7a5434'; g.fillRect(11, 21, 1, 9);
    [[12, 12, 9, dk], [7, 15, 6, dk], [17, 15, 6, dk], [12, 12, 8, md], [7, 15, 5, md], [17, 15, 5, md], [10, 10, 5, lt], [6, 13, 3, lt], [16, 13, 3, lt]].forEach(function (c) { pxDisc(g, c[0], c[1], c[2], c[3]); });
    g.fillStyle = hl; [[9, 7], [10, 7], [8, 8], [5, 12], [14, 9], [15, 10], [17, 12]].forEach(function (p) { g.fillRect(p[0], p[1], 1, 1); });
    g.fillStyle = dk; [[12, 17], [13, 17], [8, 19], [9, 19], [16, 19], [18, 17]].forEach(function (p) { g.fillRect(p[0], p[1], 1, 1); });
    treeTex.needsUpdate = true;
  }
  paintTree(SEM_THEMES[0].foliage);
  var rockCv = document.createElement('canvas'); rockCv.width = 16; rockCv.height = 12;
  (function () {
    var g = rockCv.getContext('2d');
    g.fillStyle = '#2a2a34'; [[2, 5, 12, 7], [4, 3, 8, 3], [1, 8, 14, 3]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
    g.fillStyle = '#9aa0ad'; [[3, 6, 10, 5], [5, 4, 6, 2]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
    g.fillStyle = '#d8dce6'; g.fillRect(5, 4, 4, 1); g.fillRect(3, 6, 3, 1); g.fillRect(6, 5, 1, 1);
    g.fillStyle = '#6c7280'; g.fillRect(4, 10, 9, 1); g.fillRect(10, 7, 3, 3); g.fillRect(8, 8, 1, 2);
  })();
  var rockTex = new THREE.CanvasTexture(rockCv); rockTex.magFilter = THREE.NearestFilter; rockTex.minFilter = THREE.NearestFilter; rockTex.generateMipmaps = false;
  if (THREE.SRGBColorSpace) rockTex.colorSpace = THREE.SRGBColorSpace;
  var billGeo = new THREE.PlaneGeometry(1, 1); billGeo.translate(0, 0.5, 0);
  var treeBM = new THREE.MeshBasicMaterial({ map: treeTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  var rockBM = new THREE.MeshBasicMaterial({ map: rockTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  var NT_ = 46, cubeUnit = new THREE.BoxGeometry(1, 1, 1), lamW = new THREE.MeshLambertMaterial({ color: 0xffffff });
  var trunkIM = new THREE.InstancedMesh(cubeUnit, lamW, NT_), leafIM = [0, 1, 2].map(function () { return new THREE.InstancedMesh(cubeUnit, lamW, NT_); });
  var treeHue = [];
  for (var tr = 0; tr < NT_; tr++) {
    var tp = ringPos(), ts = 0.8 + rnd() * 0.7, birch = rnd() < 0.4; treeHue.push(rnd());
    var y0 = -0.2;
    putInst(trunkIM, tr, tp[0], y0 + 0.3 * ts, tp[1], 0.16 * ts, 0.6 * ts, 0.16 * ts, 0, 0, 0);
    putInst(leafIM[0], tr, tp[0], y0 + 0.78 * ts, tp[1], 0.78 * ts, 0.52 * ts, 0.78 * ts, 0, rnd() * 0.4, 0);
    putInst(leafIM[1], tr, tp[0], y0 + 1.2 * ts, tp[1], 0.58 * ts, 0.46 * ts, 0.58 * ts, 0, rnd() * 0.4, 0);
    putInst(leafIM[2], tr, tp[0], y0 + 1.56 * ts, tp[1], 0.36 * ts, 0.34 * ts, 0.36 * ts, 0, rnd() * 0.4, 0);
    trunkIM.setColorAt(tr, new THREE.Color(birch ? 0xf1ece0 : 0x8a5a36));
  }
  function recolorTrees(hex) {
    var c = new THREE.Color();
    leafIM.forEach(function (im, li) { for (var i = 0; i < NT_; i++) { c.setHex(hex).offsetHSL((treeHue[i] - 0.5) * 0.03, 0, -0.05 + li * 0.05 + (treeHue[i] - 0.5) * 0.06); im.setColorAt(i, c); } im.instanceColor.needsUpdate = true; });
  }
  recolorTrees(SEM_THEMES[0].foliage);
  trunkIM.castShadow = true; islandGroup.add(trunkIM); leafIM.forEach(function (im) { im.castShadow = true; islandGroup.add(im); });
  var NR_ = 26, rkI = [[1, 0.5, 0.9, 0, 0, 0xb4bbc6], [0.66, 0.4, 0.6, 0.1, 0.42, 0xc8cfd9], [0.36, 0.26, 0.34, -0.05, 0.74, 0xe0e5ec], [0.5, 0.07, 0.4, -0.22, 0.5, 0x74d067]].map(function (p) { var im = new THREE.InstancedMesh(cubeUnit, lamW, NR_); im.userData.p = p; im.castShadow = true; return im; });
  for (var rr = 0; rr < NR_; rr++) {
    var rp = ringPos(), rs = 0.55 + rnd() * 0.7, ry = rnd() * 6.28, cy = Math.cos(ry), sy = Math.sin(ry);
    rkI.forEach(function (im, li) { var p = im.userData.p, ox = p[3] * rs * cy, oz = -p[3] * rs * sy + (li === 3 ? 0.12 * rs : 0); putInst(im, rr, rp[0] + ox, -0.2 + p[4] * rs + p[1] * rs / 2, rp[1] + oz, p[0] * rs, p[1] * rs, p[2] * rs, 0, ry + li * 0.0, 0); });
  }
  rkI.forEach(function (im) { var c = new THREE.Color(im.userData.p[5]); for (var i = 0; i < NR_; i++) im.setColorAt(i, c); islandGroup.add(im); });
  dcMark('tower');
  // 바깥 모서리 망루: 돌 기단 + 나무 전망대 + 빨간 지붕 + 깃발
  var TWM = {};
  [[-12.2, -10], [12.2, -10], [-12.2, 10.4], [12.2, 10.4]].forEach(function (p, ti) {
    function tb(w, h, d, x, y, z, hex) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), TWM[hex] || (TWM[hex] = new THREE.MeshLambertMaterial({ color: hex }))); m.position.set(p[0] + x, y, p[1] + z); m.castShadow = true; m.receiveShadow = true; islandGroup.add(tag(m)); return m; }
    tb(2.0, 0.5, 2.0, 0, 0.05, 0, 0xb9b2a4); tb(1.6, 1.8, 1.6, 0, 1.2, 0, 0xd9d3c6); tb(1.7, 0.1, 1.7, 0, 0.5, 0, 0xa79f92); tb(1.7, 0.1, 1.7, 0, 1.1, 0, 0xa79f92);
    tb(0.5, 0.7, 0.1, 0, 0.7, 0.82, 0x6b4a2b); tb(0.3, 0.3, 0.1, 0.45, 1.5, 0.82, 0x8fd0ff);
    tb(2.2, 0.16, 2.2, 0, 2.18, 0, 0xa0703f);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o) { tb(0.16, 0.9, 0.16, o[0] * 0.9, 2.7, o[1] * 0.9, 0x8a5a36); });
    tb(2.5, 0.2, 2.5, 0, 3.25, 0, 0xe0584c); tb(1.9, 0.2, 1.9, 0, 3.45, 0, 0xe0584c); tb(1.3, 0.2, 1.3, 0, 3.65, 0, 0xea6a5e); tb(0.7, 0.2, 0.7, 0, 3.85, 0, 0xf07a6e);
    tb(0.06, 0.8, 0.06, 0, 4.4, 0, 0x6b4423); tb(0.5, 0.3, 0.04, 0.28, 4.6, 0, ti % 2 ? 0x5ec8ff : 0xffd23f);
  });
  var underLow = new THREE.Mesh(jitter(new THREE.ConeGeometry(1.7, 2.6, 7, 3), 0.5), cliffMat);
  underLow.rotation.x = Math.PI; underLow.position.set(0.3, -5.1, 0.4);
  islandGroup.add(underLow);
  for (var sti = 0; sti < 9; sti++) {
    var sa = sti / 9 * 6.283 + rnd() * 0.4, sr = 2.2 + rnd() * 2.2, sh = 0.8 + rnd() * 1.5;
    var st = new THREE.Mesh(jitter(new THREE.ConeGeometry(0.28 + rnd() * 0.22, sh, 5, 1), 0.12), cliffMat);
    st.rotation.x = Math.PI; st.position.set(Math.cos(sa) * sr, -1.5 - sh * 0.45 - rnd() * 0.6, 0.4 + Math.sin(sa) * sr);
    islandGroup.add(tag(st));
  }
  var floaters = [];
  for (var fi = 0; fi < 7; fi++) {
    var fa = fi / 7 * 6.283 + 0.3, fr = 16.5 + rnd() * 3;
    var fr0 = voxRock(0.34 + rnd() * 0.4);
    fr0.position.set(Math.cos(fa) * fr, -0.6 - rnd() * 2.8, 0.4 + Math.sin(fa) * fr);
    fr0.userData = { baseY: fr0.position.y, phase: rnd() * 6, spin: 0.2 + rnd() * 0.4 };
    islandGroup.add(fr0); floaters.push(fr0);
  }

  var rimMesh = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.12, 11.65), trimGoldMat);
  rimMesh.position.set(0, -0.02, 0.4);

  dcMark('arch');
