  // ---------- 디테일용 절차적 텍스처 / 도우미 ----------
  var RS = 20261205;
  function rnd() { RS = (RS * 1664525 + 1013904223) >>> 0; return RS / 4294967296; }
  function mkTex(size, paint, rx, ry) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'); paint(g, size);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || rx || 1);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1; return t;
  }
  function gray(v, a) { v = Math.max(0, Math.min(255, v | 0)); return 'rgba(' + v + ',' + v + ',' + v + ',' + (a == null ? 1 : a) + ')'; }
  function grain(g, s, n, lo, hi, szMax, a) {
    for (var i = 0; i < n; i++) {
      g.fillStyle = gray(lo + rnd() * (hi - lo), a);
      var z = 1 + rnd() * szMax; g.fillRect(rnd() * s, rnd() * s, z, z);
    }
  }
  function blotches(g, s, n, a) {
    for (var i = 0; i < n; i++) {
      var x = rnd() * s, y = rnd() * s, r = s * (0.06 + rnd() * 0.16), dark = rnd() < 0.55;
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, gray(dark ? 120 : 255, a)); gr.addColorStop(1, gray(dark ? 120 : 255, 0));
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function cracks(g, s, n) {
    g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var x = rnd() * s, y = rnd() * s, a = rnd() * 6.283, len = 4 + (rnd() * 7 | 0);
      g.strokeStyle = gray(80, 0.55); g.lineWidth = 1 + rnd() * 0.8; g.beginPath(); g.moveTo(x, y);
      for (var k = 0; k < len; k++) { a += (rnd() - 0.5) * 1.1; x += Math.cos(a) * s * 0.03; y += Math.sin(a) * s * 0.03; g.lineTo(x, y); }
      g.stroke();
      g.strokeStyle = gray(255, 0.22); g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + 3, y + 2); g.stroke();
    }
  }
  function pxl(g, x, y, v, w, h) { g.fillStyle = gray(v); g.fillRect(x | 0, y | 0, w || 1, h || 1); }
  var texStone = mkTex(32, function (g, s) {   // 도트 돌바닥: 3단계 명암 + 점 얼룩 + 균열
    g.fillStyle = gray(232); g.fillRect(0, 0, s, s);
    for (var i = 0; i < 90; i++) pxl(g, rnd() * s, rnd() * s, rnd() < 0.5 ? 208 : 255, rnd() < 0.25 ? 2 : 1, 1);
    for (var k = 0; k < 3; k++) { var x = rnd() * s | 0, y = rnd() * s | 0; for (var j = 0; j < 5; j++) { pxl(g, x, y, 170); x += rnd() < 0.5 ? 1 : 0; y += 1; } }
  }, 1, 1);
  var texRock = mkTex(32, function (g, s) {    // 도트 절벽: 가로 지층
    g.fillStyle = gray(222); g.fillRect(0, 0, s, s);
    for (var y = 0; y < s; y += 5 + (rnd() * 4 | 0)) { pxl(g, 0, y, 170, s, 1); pxl(g, 0, y + 1, 250, s, 1); }
    for (var i = 0; i < 70; i++) pxl(g, rnd() * s, rnd() * s, rnd() < 0.5 ? 185 : 245);
    for (var k = 0; k < 4; k++) { var x = rnd() * s | 0, y = rnd() * s | 0; for (var j = 0; j < 6; j++) { pxl(g, x, y, 130); y += 1; x += rnd() < 0.4 ? 1 : 0; } }
  }, 3, 2);
  var texBrick = mkTex(32, function (g, s) {   // 도트 벽돌
    g.fillStyle = gray(105); g.fillRect(0, 0, s, s);
    for (var r = 0; r < 4; r++) {
      var off = (r % 2) * 8;
      for (var c = -1; c < 3; c++) {
        var bx = c * 16 + off, by = r * 8, v = [215, 232, 246][rnd() * 3 | 0];
        pxl(g, bx + 1, by + 1, v, 14, 6);
        pxl(g, bx + 1, by + 1, 255, 14, 1);
        pxl(g, bx + 1, by + 6, v - 28, 14, 1);
        for (var q = 0; q < 3; q++) pxl(g, bx + 2 + rnd() * 12, by + 2 + rnd() * 4, v - 22);
      }
    }
  }, 2.5, 2.5);
  var texSea = mkTex(32, function (g, s) {     // 도트 물결
    g.fillStyle = gray(165); g.fillRect(0, 0, s, s);
    for (var i = 0; i < 26; i++) { var x = rnd() * s, y = rnd() * s; pxl(g, x, y, 255, 3, 1); pxl(g, x + 3, y + 1, 255, 2, 1); }
    for (var j = 0; j < 20; j++) pxl(g, rnd() * s, rnd() * s, 125, 3, 1);
  }, 14, 14);

  function jitter(geo, amt, seed) {   // 정점을 흔들어 울퉁불퉁한 바위로
    var p = geo.attributes.position, seen = {};
    for (var i = 0; i < p.count; i++) {
      var k = p.getX(i).toFixed(3) + '_' + p.getY(i).toFixed(3) + '_' + p.getZ(i).toFixed(3);
      if (!seen[k]) { seen[k] = [(rnd() - 0.5) * amt, (rnd() - 0.5) * amt * 0.7, (rnd() - 0.5) * amt]; }
      var d = seen[k]; p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
    }
    geo.computeVertexNormals(); return geo;
  }
  var _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _de = new THREE.Euler(), _dp = new THREE.Vector3(), _ds = new THREE.Vector3();
  function putInst(im, i, x, y, z, sx, sy, sz, rx, ry, rz) {
    _de.set(rx || 0, ry || 0, rz || 0); _dq.setFromEuler(_de); _dp.set(x, y, z); _ds.set(sx, sy, sz);
    _dm.compose(_dp, _dq, _ds); im.setMatrixAt(i, _dm);
  }


  /* ── 정적 메쉬 병합: 같은 재질·같은 그림자 설정끼리 한 지오메트리로 합쳐 드로우콜을 줄인다.
        userData.st 가 붙은(또는 all=true 면 전부) 불투명 Mesh 만 대상. 애니메이션·색 갱신은 재질 객체를 그대로 쓰므로 영향 없음. ── */
  var _bkM = new THREE.Matrix4(), _bkI = new THREE.Matrix4(), _bkN = new THREE.Matrix3(), _bkV = new THREE.Vector3();
  function bakeStatic(root, all) {
    root.updateMatrixWorld(true);
    _bkI.copy(root.matrixWorld).invert();
    var buckets = {}, order = [], gone = [];
    root.traverse(function (o) {
      if (o === root || !o.isMesh || o.isInstancedMesh || !(all || o.userData.st) || Array.isArray(o.material) || o.material.transparent || !o.geometry.attributes || !o.geometry.attributes.position) return;
      for (var q = o; q; q = q.parent) { if (!q.visible) return; if (q === root) break; }
      var k = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!buckets[k]) { buckets[k] = []; order.push(k); }
      buckets[k].push(o); gone.push(o);
    });
    order.forEach(function (k) {
      var list = buckets[k], nv = 0, ni = 0, hasUv = true;
      list.forEach(function (o) { var g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; if (!g.attributes.uv) hasUv = false; });
      var P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = hasUv ? new Float32Array(nv * 2) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vo = 0, io = 0;
      list.forEach(function (o) {
        var g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
        o.updateMatrix(); _bkM.copy(o.matrix);
        for (var q = o.parent; q && q !== root; q = q.parent) { q.updateMatrix(); _bkM.premultiply(q.matrix); }
        _bkN.getNormalMatrix(_bkM);
        var flip = _bkM.determinant() < 0;
        for (var i = 0; i < pa.count; i++) {
          _bkV.fromBufferAttribute(pa, i).applyMatrix4(_bkM); P[(vo + i) * 3] = _bkV.x; P[(vo + i) * 3 + 1] = _bkV.y; P[(vo + i) * 3 + 2] = _bkV.z;
          if (na) { _bkV.fromBufferAttribute(na, i).applyMatrix3(_bkN).normalize(); N[(vo + i) * 3] = _bkV.x; N[(vo + i) * 3 + 1] = _bkV.y; N[(vo + i) * 3 + 2] = _bkV.z; }
          if (U) { U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
        }
        var cnt = g.index ? g.index.count : pa.count;
        for (var j = 0; j < cnt; j += 3) {
          var a = g.index ? g.index.getX(j) : j, b = g.index ? g.index.getX(j + 1) : j + 1, c = g.index ? g.index.getX(j + 2) : j + 2;
          I[io++] = vo + a; I[io++] = vo + (flip ? c : b); I[io++] = vo + (flip ? b : c);
        }
        vo += pa.count;
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      geo.setIndex(new THREE.BufferAttribute(I, 1));
      var m0 = list[0], mm = new THREE.Mesh(geo, m0.material);
      mm.castShadow = m0.castShadow; mm.receiveShadow = m0.receiveShadow; mm.userData.baked = list.length;
      root.add(mm);
    });
    gone.forEach(function (o) { if (o.parent) o.parent.remove(o); });   // 합치기 전 지오메트리는 GPU 에 올라간 적 없어 GC 로 충분
  }
  function tag(m) { m.userData.st = 1; return m; }

  var rkBase = new THREE.MeshLambertMaterial({ color: 0xb4bbc6 }), rkMid = new THREE.MeshLambertMaterial({ color: 0xc8cfd9 }), rkTop = new THREE.MeshLambertMaterial({ color: 0xe0e5ec }), rkMoss = new THREE.MeshLambertMaterial({ color: 0x74d067 });
  function voxRock(sz) {   // 파스텔 계단 바위 + 이끼
    var g = new THREE.Group();
    [[1, 0.5, 0.9, 0, 0, rkBase], [0.66, 0.4, 0.6, 0.1, 0.42, rkMid], [0.36, 0.26, 0.34, -0.05, 0.74, rkTop]].forEach(function (b, i) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(b[0] * sz, b[1] * sz, b[2] * sz), b[5]); m.position.set(b[3] * sz, b[4] * sz + b[1] * sz / 2, 0); m.rotation.y = i * 0.35; m.castShadow = true; g.add(m);
    });
    var mo = new THREE.Mesh(new THREE.BoxGeometry(0.5 * sz, 0.07 * sz, 0.4 * sz), rkMoss); mo.position.set(-0.22 * sz, 0.5 * sz, 0.12 * sz); g.add(mo);
    g.rotation.y = rnd() * 3; return g;
  }
  var seaMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].sea, roughness: 0.9, metalness: 0.0, map: texSea });
  var seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -7.5;
  scene.add(seaPlane);

  // Distant floating islands & clouds
  var distIslands = [];
  var cliffMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].cliff, roughness: 0.95, flatShading: true, map: texRock });
  var grassTopMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileA, roughness: 0.9, flatShading: true, map: texStone });
  var foliageMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.85, flatShading: true });
  var trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.95, flatShading: true });
  [
    { x: -16, y: -1.8, z: -15, s: 2.2 },
    { x: 17, y: -0.6, z: -13, s: 2.6 },
    { x: -21, y: -3.2, z: -4, s: 1.7 },
    { x: 22, y: -2.4, z: -2, s: 1.9 },
    { x: 0, y: -2.6, z: -23, s: 3.1 }
  ].forEach(function (d, idx) {
    var g = new THREE.Group();
    g.position.set(d.x, d.y, d.z);
    var cone = new THREE.Mesh(jitter(new THREE.ConeGeometry(d.s, d.s * 1.9, 7, 3), d.s * 0.35), cliffMat);
    cone.rotation.x = Math.PI; cone.position.y = -d.s * 0.95; g.add(cone);
    var low = new THREE.Mesh(jitter(new THREE.ConeGeometry(d.s * 0.45, d.s * 1.1, 6, 2), d.s * 0.2), cliffMat);
    low.rotation.x = Math.PI; low.position.set(d.s * 0.2, -d.s * 2.1, 0); g.add(low);
    var cap = new THREE.Mesh(jitter(new THREE.CylinderGeometry(d.s * 1.04, d.s * 0.96, 0.35, 9, 1), d.s * 0.12), grassTopMat);
    g.add(cap);
    for (var ti = 0; ti < 3; ti++) {   // 복셀 나무
      var tx = (rnd() - 0.5) * d.s * 1.3, tz = (rnd() - 0.5) * d.s * 1.1, ts = d.s * (0.2 + rnd() * 0.12);
      var trunk = new THREE.Mesh(new THREE.BoxGeometry(ts * 0.34, ts * 1.1, ts * 0.34), trunkMat); trunk.position.set(tx, ts * 0.55, tz); g.add(trunk);
      [[1.5, 0.9], [1.05, 1.5], [0.62, 2.0]].forEach(function (t) { var lf = new THREE.Mesh(new THREE.BoxGeometry(ts * t[0], ts * 0.5, ts * t[0]), foliageMat); lf.position.set(tx, ts * t[1], tz); g.add(lf); });
    }
    for (var si = 0; si < 4; si++) {   // 바위 부스러기
      var rk = voxRock(d.s * (0.2 + rnd() * 0.2));
      rk.position.set((rnd() - 0.5) * d.s * 1.6, 0.25, (rnd() - 0.5) * d.s * 1.4); g.add(rk);
    }
    g.userData = { baseY: d.y, phase: idx * 1.3 };
    bakeStatic(g, true);
    scene.add(g);
    distIslands.push(g);
  });

  var clouds = [];
  var cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.85, flatShading: true });
  for (var ci = 0; ci < 8; ci++) {
    var cg = new THREE.Group();
    [[0, 0, 0, 2.2, 0.9, 1.4], [-1.3, -0.15, 0.1, 1.4, 0.7, 1.1], [1.4, -0.1, 0, 1.6, 0.8, 1.2], [0.2, 0.55, 0, 1.3, 0.7, 1.0]].forEach(function (p) {
      var puff = new THREE.Mesh(new THREE.BoxGeometry(p[3], p[4], p[5]), cloudMat); puff.position.set(p[0], p[1], p[2]); cg.add(puff);
    });
    cg.position.set((ci - 3.5) * 8, -3.5 + (ci % 3) * 2.2, -16 - (ci % 4) * 5);
    cg.userData = { speed: 0.22 + (ci % 3) * 0.1 };
    scene.add(cg);
    clouds.push(cg);
  }

  // Main Arena Island
  var islandGroup = new THREE.Group();
  scene.add(islandGroup);
  var DECOR = [];   // 장식 구역 경계: 맵이 난잡해 보여서 기본은 '깔끔' 모드(?decor=full 로 예전 모습)
  function dcMark(n) { DECOR.push([n, islandGroup.children.length]); }
  var stoneMat = new THREE.MeshLambertMaterial({ color: 0xd8d2c6, map: texBrick });
  var trimGoldMat = new THREE.MeshLambertMaterial({ color: 0xf3c04a });

  var deckMat = new THREE.MeshLambertMaterial({ color: 0x78c850 });
  var dirtMat = new THREE.MeshLambertMaterial({ color: 0x8a5a36 });
  var deckMesh = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.2, 12.4), deckMat);
  deckMesh.position.set(0, -0.1, -0.1);
  var dirtMesh = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.7, 12.1), dirtMat); dirtMesh.position.set(0, -0.55, -0.1); islandGroup.add(dirtMesh);
  deckMesh.receiveShadow = true;
  islandGroup.add(deckMesh);

  // 절벽 밑동: 울퉁불퉁한 2단 바위 + 고드름 바위 + 떠다니는 파편
  var underRock = new THREE.Mesh(jitter(new THREE.CylinderGeometry(5.5, 1.3, 3.6, 12, 5), 0.7), cliffMat);
  underRock.position.set(0, -2.75, 0.4);
  islandGroup.add(underRock);
