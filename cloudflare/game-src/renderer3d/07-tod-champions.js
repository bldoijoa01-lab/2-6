  // ---- 시간대(낮 → 노을 → 밤): 학기 안에서 라운드가 지나면 하늘·조명·안개가 천천히 변함. tod 0=낮, 0.5=노을, 1=밤 ----
  var tod = { cur: 0, applied: -1, base: null, skyAt: -1 }, starPts = null;
  (function () {
    var N = 260, pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { var a = Math.random() * 6.283, el = 0.12 + Math.random() * 1.2, r = 84; pos[i * 3] = Math.cos(a) * Math.cos(el) * r; pos[i * 3 + 1] = Math.sin(el) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r; }
    var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starPts = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xfff6d8, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    starPts.visible = false; scene.add(starPts);
  })();
  var _tc1 = new THREE.Color(), _tc2 = new THREE.Color();
  function todMix(day, dusk, night, p) { _tc1.set(day); if (p < 0.5) return _tc1.lerp(_tc2.set(dusk), p / 0.5); _tc1.set(dusk); return _tc1.lerp(_tc2.set(night), (p - 0.5) / 0.5); }
  function todNum(day, dusk, night, p) { return p < 0.5 ? day + (dusk - day) * (p / 0.5) : dusk + (night - dusk) * ((p - 0.5) / 0.5); }
  function applyTod(dt, on, target) {
    var tgt = on ? Math.max(0, Math.min(1, target || 0)) : 0;
    tod.cur += (tgt - tod.cur) * Math.min(1, (dt || 0.016) * 0.9);
    if (Math.abs(tgt - tod.cur) < 0.002) tod.cur = tgt;
    var p = tod.cur;
    if (Math.abs(p - tod.applied) < 0.004) return;
    tod.applied = p;
    if (!tod.base) tod.base = { hemi: hemi.intensity, key: keyLight.intensity, rim: rimLight.intensity };
    var lp = SEM_THEMES[curSem >= 0 ? curSem : 0], B = tod.base, night = p < 0.5 ? 0 : (p - 0.5) / 0.5;
    scene.fog.color.copy(todMix(lp.fog, '#ffb48a', '#232a5c', p));
    hemi.color.copy(todMix(lp.hemiSky, '#ffd2ae', '#8394ff', p)); hemi.intensity = B.hemi * todNum(1, 0.9, 0.78, p);
    keyLight.color.copy(todMix(lp.key, '#ff9a5a', '#7088d8', p)); keyLight.intensity = B.key * todNum(1, 0.85, 0.5, p);
    rimLight.color.copy(todMix(lp.rim, '#ffb07a', '#5f78e0', p)); rimLight.intensity = B.rim * todNum(1, 1, 1.2, p);
    seaMat.color.setHex(lp.sea).multiplyScalar(0.78 * todNum(1, 0.85, 0.5, p));
    torchLights.forEach(function (tl) { if (tl.userData.bi == null) tl.userData.bi = tl.intensity; tl.intensity = tl.userData.bi * (1 + night * 1.3); });
    var spc = curSem === 5; starPts.visible = night > 0.05 || spc; starPts.material.opacity = Math.max(spc ? 0.95 : 0, Math.min(1, night * 1.2));
    if (Math.abs(p - tod.skyAt) > 0.025 || p === 0 || p === 1) {   // 하늘 그라데이션은 조금씩 바뀔 때만 다시 그림
      tod.skyAt = p;
      var old = skyMat.map;
      skyMat.map = makeSkyTex({ skyTop: '#' + todMix(lp.skyTop, '#ff7a5c', '#0b0e2e', p).getHexString(), skyMid: '#' + todMix(lp.skyMid, '#ffb07a', '#222a66', p).getHexString(), skyBot: '#' + todMix(lp.skyBot, '#ffe0b0', '#3b4a95', p).getHexString() });
      skyMat.needsUpdate = true; if (old && old.dispose) old.dispose();
    }
  }

  // Apply Semester Map Theme
  function applyTheme(sem) {
    var si = Math.max(0, Math.min(5, sem | 0));
    if (si === curSem) return;
    curSem = si; tod.applied = -1; tod.skyAt = -1;
    var lp = SEM_THEMES[si];
    skyMat.map = makeSkyTex(lp);
    skyMat.needsUpdate = true;
    seaMat.color.setHex(lp.sea).multiplyScalar(0.78);
    scene.fog.color.setHex(lp.fog);
    hemi.color.setHex(lp.hemiSky);
    hemi.groundColor.setHex(lp.hemiGnd);
    keyLight.color.setHex(lp.key);
    rimLight.color.setHex(lp.rim);
    tileMatA.color.setHex(lp.tileA).offsetHSL(0, 0.05, -0.13);
    tileMatB.color.setHex(lp.tileB).offsetHSL(0, 0, -0.06);
    cliffMat.color.setHex(lp.cliff);
    grassTopMat.color.setHex(lp.tileA);
    foliageMat.color.setHex(lp.foliage); recolorTrees(lp.foliage);
    torchMat.color.setHex(lp.torch);
    window.__plazaEdgeMat.color.setHex(lp.cliff).lerp(new THREE.Color(0x9a6b43), 0.4); deckMat.color.setHex(lp.foliage).lerp(new THREE.Color(0x7ccf5f), 0.9); if (si > 0) deckMat.color.setHex([0, 0xe0c27c, 0xeef6fc, 0xf0dca4, 0x4a3a40, 0x3a3a8a][si]); dirtMat.color.setHex(lp.cliff).lerp(new THREE.Color(0x8a5a36), 0.55); tileSideMat.color.setHex(lp.cliff); insetA.color.setHex(lp.tileA).offsetHSL(0, 0.04, 0.0); insetB.color.setHex(lp.tileB).offsetHSL(0, 0.04, 0.03); if (window.__recolorGrass) window.__recolorGrass(lp.foliage, si);
    if (window.__hillMats) { window.__hillMats[0].color.setHex(lp.foliage).lerp(new THREE.Color(0x86d86a), si ? 0.12 : 0.5); if (si > 0) window.__hillMats[0].color.setHex([0, 0xd9b873, 0xdbe9f4, 0xe8d398, 0x5a3c3a, 0x4a4498][si]); window.__hillMats[1].color.copy(window.__hillMats[0].color).offsetHSL(0, 0, 0.05); }
    if (window.__bioApply) window.__bioApply(si);
    var PW = [0x62c8f0, 0x5fd6c8, 0xcfeaff, 0x35cfe0, 0xff7a2a, 0x8f7aff], PS = [0xe8d9a8, 0xf0d9a0, 0xffffff, 0xf6e6b8, 0x3a2f38, 0x5a54b0];
    (window.__ponds || []).forEach(function (pd) { pd.w.material.color.setHex(PW[si]); pd.sand.material.color.setHex(PS[si]); });
    var RP = [[0xb4bbc6, 0xc8cfd9, 0xe0e5ec, 0x74d067], [0xd9a066, 0xe5b87e, 0xf2d3a0, 0xa6d45a], [0xb8d4ea, 0xd4e6f4, 0xffffff, 0x9fe0d0], [0xd8c9a8, 0xe8dcc0, 0xf6eed8, 0x5fd68a], [0x4a3b44, 0x5d4a55, 0x7a6470, 0xff6a2a], [0x6a6fc0, 0x8a8fe0, 0xb9bdff, 0xb48cff]][si];
    rkBase.color.setHex(RP[0]); rkMid.color.setHex(RP[1]); rkTop.color.setHex(RP[2]); rkMoss.color.setHex(RP[3]);
    rkI.forEach(function (im, li) { var c = new THREE.Color(RP[li]); for (var q = 0; q < NR_; q++) im.setColorAt(q, c); im.instanceColor.needsUpdate = true; });
    var mineT = new THREE.Color(0x9fd0ff), foeT = new THREE.Color(0xff9a8a);
    tileMatA.color.lerp(mineT, 0.22); tileMatB.color.lerp(mineT, 0.22); insetA.color.lerp(mineT, 0.22); insetB.color.lerp(mineT, 0.22);
    tileFoeA.color.copy(tileMatA.color).lerp(foeT, 0.0).setHex(lp.tileA).offsetHSL(0, 0.04, -0.13).lerp(foeT, 0.4); tileFoeB.color.setHex(lp.tileB).offsetHSL(0, 0.04, -0.06).lerp(foeT, 0.4); insetFoeA.color.setHex(lp.tileA).offsetHSL(0, 0.04, 0).lerp(foeT, 0.4); insetFoeB.color.setHex(lp.tileB).offsetHSL(0, 0.04, 0.03).lerp(foeT, 0.4); groundMat.color.setHex(lp.foliage).lerp(new THREE.Color(0x7ccf5f), 0.3); if (si > 0) groundMat.color.setHex([0, 0xd9b873, 0xdbe9f4, 0xe8d398, 0x5a3c3a, 0x4a4498][si]); mossMat.color.setHex(lp.foliage); pebMat.color.setHex(lp.cliff).offsetHSL(0, 0, 0.18); trunkMat.color.setHex(0x5b3b24);
    torchLights.forEach(function (tl) { tl.color.setHex(lp.torch); });
  }

  // Group Colors
  var GROUP_COLS = {
    '국어': 0xfb7185, '수학': 0x60a5fa, '영어': 0x34d399, '사회': 0xfbbf24,
    '과학': 0x38bdf8, '체육': 0xf97316, '예술': 0xf472b6, '기술가정정보': 0x2dd4bf,
    '제2외국어': 0x818cf8, '교양': 0xa3e635, '잡몹': 0x94a3b8
  };

  function hashName(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  var sprTexCache = {};
  var sprGeo = SH(new THREE.PlaneGeometry(1.7, 1.7)); sprGeo.translate(0, 0.85, 0);
  var shadowGeo = SH(new THREE.CircleGeometry(0.42, 14)); shadowGeo.rotateX(-Math.PI / 2);
  var shadowMat = SH(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
  function sprTex(name, group, team) {
    var k = name + '|' + group + '|' + team;
    if (sprTexCache[k]) return sprTexCache[k];
    var t = new THREE.CanvasTexture(window.Sprites.canvas(name, group, team, false));
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return (sprTexCache[k] = t);
  }
  // ── 복셀 챔피언: 도트 스프라이트의 픽셀을 그대로 튀어나오게 한 진짜 3D 도트 캐릭터 ──
  function vcol(r, g, b, f) {
    var k = r + ',' + g + ',' + b + ',' + f;
    if (_vc[k]) return _vc[k];
    var c = new THREE.Color('rgb(' + Math.min(255, r * f | 0) + ',' + Math.min(255, g * f | 0) + ',' + Math.min(255, b * f | 0) + ')');
    return (_vc[k] = [c.r, c.g, c.b]);
  }
  function voxGeo(name, group, team) {
    var key = name + '|' + group + '|' + team;
    if (voxGeoCache[key]) return voxGeoCache[key];
    return (voxGeoCache[key] = SH(voxFromCanvas(window.Sprites.canvas(name, group, team, false), VS, VD)));
  }
  function voxFromCanvas(cv, VS, VD) {
    var W = cv.width, H = cv.height;
    var d = cv.getContext('2d').getImageData(0, 0, W, H).data;
    function A(x, y) { return x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 128; }
    var pos = [], col = [], nor = [], idx = [];
    function quad(p, n, c) {   // p: 4 corner xyz
      var b = pos.length / 3;
      for (var i = 0; i < 4; i++) { pos.push(p[i][0], p[i][1], p[i][2]); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    var minX = W, maxX = 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (A(x, y)) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
    var cx = (minX + maxX + 1) / 2;
    for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) {
      if (!A(x2, y2)) continue;
      var o = (y2 * W + x2) * 4, r = d[o], gg = d[o + 1], b2 = d[o + 2];
      var x0 = (x2 - cx) * VS, x1 = x0 + VS, y1 = (H - y2) * VS, y0 = y1 - VS, z1 = VD * VS * 0.5, z0 = -z1;
      var front = vcol(r, gg, b2, 1), side = vcol(r, gg, b2, 0.78), top = vcol(r, gg, b2, 1.12), back = vcol(r, gg, b2, 0.62);
      quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], front);
      quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], back);
      if (!A(x2 - 1, y2)) quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], side);
      if (!A(x2 + 1, y2)) quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], side);
      if (!A(x2, y2 - 1)) quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], top);
      if (!A(x2, y2 + 1)) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], back);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    return geo;
  }
  // ── 포켓몬 퀘스트풍: 큰 큐브 몇 개로 조합한 치비 캐릭터(이름·계열로 모양 결정) ──
  /* 공유 자원(여러 유닛이 같이 쓰는 지오메트리·재질)은 userData.shared 로 표시 → disposeObj 가 건드리지 않음. 개별 소유 자원만 해제해서 누수 방지. */
  function SH(x) { x.userData = x.userData || {}; x.userData.shared = 1; return x; }
  function disposeObj(root) {
    root.traverse(function (o) {
      if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared)) o.geometry.dispose();
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) { if (m && !(m.userData && m.userData.shared)) m.dispose(); });
    });
  }
  var cubeMats = {}, cubeGeos = {};
  function cmat(hex) { return cubeMats[hex] || (cubeMats[hex] = SH(new THREE.MeshLambertMaterial({ color: hex }))); }
  function cbox(g, w, h, d, x, y, z, hex) {
    var k = w + '_' + h + '_' + d, geo = cubeGeos[k] || (cubeGeos[k] = SH(new THREE.BoxGeometry(w, h, d)));
    var m = new THREE.Mesh(geo, cmat(hex)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  }
  var HAIRS = [0x2b2118, 0x5a3a22, 0x1f2937, 0x8a5a2b, 0xd9a441, 0x7c3a5a, 0x3b4a7a, 0xb9bfcc];
  function shadeHex(hex, f) { var c = new THREE.Color(hex).multiplyScalar(f); return c.getHex(); }
  // 과목별 시그니처: 이름 키워드 → 소품(손)·액세서리
  var TRAITS = [
    [/국어|화법|작문/, 'quill', 'glasses'], [/문학과 영상|매체|미디어/, 'clap', 'headband'], [/문학|독서|토론|글쓰기|영미/, 'book', 'glasses'],
    [/확률|통계/, 'dice', 'glasses'], [/미적분|대수|기하|수학/, 'compass', 'glasses'], [/경제/, 'coin', 'tie'], [/정치|사회문제|사회와 문화|통합사회/, 'flag', 'tie'],
    [/영어|영미/, 'abc', 'cap'], [/일본어|중국어/, 'fan', 'headband'], [/세계 문화|세계시민|동아시아|여행|지리/, 'globe', 'cap'],
    [/한국사|역사|세계사/, 'scroll', 'hat'], [/윤리|철학|인문|사상/, 'scroll', 'beard'],
    [/물리|전자기|역학|양자|천문|행성|우주/, 'atom', 'goggles'], [/화학|물질|화학 반응/, 'flask', 'goggles'], [/생명|세포|유전|생물|보건/, 'dna', 'cross'], [/지구|기후|생태|환경/, 'leaf', 'cap'],
    [/과학|탐구|세미나|융합/, 'mag', 'goggles'], [/스포츠|체육/, 'ball', 'headband'], [/음악|연주/, 'note', 'headphone'], [/미술|창작/, 'palette', 'beret'],
    [/기술|가정|로봇|공학/, 'gear', 'helmet'], [/정보|데이터|소프트웨어|인공지능|AI/, 'laptop', 'glasses'], [/논리|사고/, 'puzzle', 'glasses'], [/진로|직업|교육|심리/, 'heart', 'bow']
  ];
  function traitOf(name, group) {
    for (var i = 0; i < TRAITS.length; i++) if (TRAITS[i][0].test(name)) return { prop: TRAITS[i][1], acc: TRAITS[i][2] };
    var ks = ['book', 'star', 'ball', 'flask'], as = ['bow', 'cap', 'headband', 'glasses'], h = hashName(name);
    return { prop: ks[h % 4], acc: as[(h >> 2) % 4] };
  }
  var HX = 0.43, HY = 0.3, HZ = 0.22;   // 오른손 위치
  var PROP = {
    quill: function (g) { cbox(g, 0.05, 0.5, 0.05, HX, HY + 0.2, HZ, 0xf8fafc); cbox(g, 0.12, 0.16, 0.04, HX + 0.04, HY + 0.5, HZ, 0xe5e7eb); cbox(g, 0.05, 0.08, 0.05, HX, HY - 0.08, HZ, 0x1e293b); },
    book: function (g, c) { cbox(g, 0.34, 0.42, 0.12, HX, HY + 0.08, HZ, shadeHex(c, 0.7)); cbox(g, 0.28, 0.36, 0.04, HX, HY + 0.08, HZ + 0.07, 0xfff7e0); },
    clap: function (g) { cbox(g, 0.4, 0.3, 0.1, HX, HY + 0.05, HZ, 0x1f2937); cbox(g, 0.4, 0.08, 0.12, HX, HY + 0.24, HZ, 0xf8fafc); },
    dice: function (g) { cbox(g, 0.3, 0.3, 0.3, HX, HY + 0.05, HZ, 0xf8fafc); cbox(g, 0.07, 0.07, 0.02, HX, HY + 0.05, HZ + 0.16, 0xdc2626); cbox(g, 0.07, 0.07, 0.02, HX - 0.07, HY + 0.12, HZ + 0.16, 0x111111); cbox(g, 0.07, 0.07, 0.02, HX + 0.07, HY - 0.02, HZ + 0.16, 0x111111); },
    compass: function (g) { cbox(g, 0.07, 0.5, 0.05, HX - 0.07, HY + 0.15, HZ, 0xcbd5e1); cbox(g, 0.07, 0.5, 0.05, HX + 0.07, HY + 0.15, HZ, 0x94a3b8); cbox(g, 0.2, 0.08, 0.06, HX, HY + 0.42, HZ, 0xf59e0b); },
    coin: function (g) { cbox(g, 0.36, 0.36, 0.08, HX, HY + 0.1, HZ, 0xfbbf24); cbox(g, 0.18, 0.18, 0.1, HX, HY + 0.1, HZ, 0xfde68a); },
    flag: function (g, c) { cbox(g, 0.05, 0.8, 0.05, HX, HY + 0.3, HZ, 0x8a5a2b); cbox(g, 0.34, 0.22, 0.04, HX + 0.18, HY + 0.62, HZ, shadeHex(c, 1.1)); },
    abc: function (g) { cbox(g, 0.34, 0.4, 0.1, HX, HY + 0.08, HZ, 0x2563eb); cbox(g, 0.18, 0.06, 0.03, HX, HY + 0.16, HZ + 0.07, 0xffffff); cbox(g, 0.06, 0.2, 0.03, HX - 0.05, HY + 0.05, HZ + 0.07, 0xffffff); },
    fan: function (g) { cbox(g, 0.44, 0.3, 0.04, HX, HY + 0.2, HZ, 0xef4444); cbox(g, 0.3, 0.2, 0.05, HX, HY + 0.2, HZ, 0xfde68a); },
    globe: function (g) { cbox(g, 0.36, 0.36, 0.36, HX, HY + 0.1, HZ, 0x3b82f6); cbox(g, 0.18, 0.16, 0.38, HX - 0.04, HY + 0.12, HZ, 0x4ade80); },
    scroll: function (g) { cbox(g, 0.18, 0.5, 0.18, HX, HY + 0.12, HZ, 0xfef3c7); cbox(g, 0.22, 0.06, 0.22, HX, HY + 0.38, HZ, 0x92400e); cbox(g, 0.22, 0.06, 0.22, HX, HY - 0.14, HZ, 0x92400e); },
    atom: function (g) { cbox(g, 0.14, 0.14, 0.14, HX, HY + 0.2, HZ, 0xf472b6); cbox(g, 0.4, 0.05, 0.05, HX, HY + 0.2, HZ, 0x60a5fa); cbox(g, 0.05, 0.4, 0.05, HX, HY + 0.2, HZ, 0x60a5fa); },
    flask: function (g) { cbox(g, 0.12, 0.2, 0.12, HX, HY + 0.34, HZ, 0xe2e8f0); cbox(g, 0.32, 0.3, 0.26, HX, HY + 0.14, HZ, 0x22d3ee); cbox(g, 0.32, 0.1, 0.26, HX, HY + 0.28, HZ, 0x67e8f9); },
    dna: function (g) { for (var i = 0; i < 4; i++) { cbox(g, 0.1, 0.1, 0.1, HX + (i % 2 ? 0.08 : -0.08), HY + i * 0.13, HZ, i % 2 ? 0xf472b6 : 0x4ade80); } },
    leaf: function (g) { cbox(g, 0.05, 0.3, 0.05, HX, HY + 0.1, HZ, 0x8a5a2b); cbox(g, 0.3, 0.26, 0.06, HX, HY + 0.34, HZ, 0x22c55e); cbox(g, 0.14, 0.14, 0.07, HX + 0.04, HY + 0.4, HZ, 0x86efac); },
    mag: function (g) { cbox(g, 0.06, 0.34, 0.06, HX, HY, HZ, 0x8a5a2b); cbox(g, 0.3, 0.3, 0.06, HX, HY + 0.3, HZ, 0x94a3b8); cbox(g, 0.2, 0.2, 0.08, HX, HY + 0.3, HZ, 0xbae6fd); },
    ball: function (g) { cbox(g, 0.34, 0.34, 0.34, HX, HY + 0.08, HZ, 0xf97316); cbox(g, 0.36, 0.05, 0.36, HX, HY + 0.08, HZ, 0x7c2d12); },
    note: function (g) { cbox(g, 0.1, 0.42, 0.06, HX + 0.08, HY + 0.2, HZ, 0x111827); cbox(g, 0.2, 0.14, 0.08, HX, HY - 0.02, HZ, 0x111827); cbox(g, 0.22, 0.08, 0.06, HX + 0.14, HY + 0.4, HZ, 0x111827); },
    palette: function (g) { cbox(g, 0.42, 0.3, 0.06, HX, HY + 0.15, HZ, 0xd6a56b); cbox(g, 0.08, 0.08, 0.08, HX - 0.1, HY + 0.2, HZ + 0.05, 0xef4444); cbox(g, 0.08, 0.08, 0.08, HX + 0.02, HY + 0.24, HZ + 0.05, 0x3b82f6); cbox(g, 0.08, 0.08, 0.08, HX + 0.12, HY + 0.14, HZ + 0.05, 0xfacc15); },
    gear: function (g) { cbox(g, 0.36, 0.36, 0.1, HX, HY + 0.1, HZ, 0x94a3b8); cbox(g, 0.5, 0.12, 0.1, HX, HY + 0.1, HZ, 0x64748b); cbox(g, 0.12, 0.5, 0.1, HX, HY + 0.1, HZ, 0x64748b); cbox(g, 0.14, 0.14, 0.12, HX, HY + 0.1, HZ, 0x1e293b); },
    laptop: function (g) { cbox(g, 0.42, 0.04, 0.3, HX, HY, HZ, 0x475569); cbox(g, 0.42, 0.3, 0.04, HX, HY + 0.17, HZ - 0.13, 0x334155); cbox(g, 0.34, 0.22, 0.02, HX, HY + 0.17, HZ - 0.1, 0x38bdf8); },
    puzzle: function (g) { cbox(g, 0.34, 0.34, 0.1, HX, HY + 0.1, HZ, 0xa78bfa); cbox(g, 0.12, 0.12, 0.1, HX, HY + 0.32, HZ, 0xa78bfa); cbox(g, 0.12, 0.12, 0.1, HX + 0.2, HY + 0.1, HZ, 0xa78bfa); },
    heart: function (g) { cbox(g, 0.14, 0.14, 0.1, HX - 0.08, HY + 0.2, HZ, 0xf43f5e); cbox(g, 0.14, 0.14, 0.1, HX + 0.08, HY + 0.2, HZ, 0xf43f5e); cbox(g, 0.3, 0.12, 0.1, HX, HY + 0.1, HZ, 0xf43f5e); cbox(g, 0.12, 0.1, 0.1, HX, HY, HZ, 0xf43f5e); },
    star: function (g) { cbox(g, 0.3, 0.1, 0.08, HX, HY + 0.2, HZ, 0xfde047); cbox(g, 0.1, 0.3, 0.08, HX, HY + 0.2, HZ, 0xfde047); }
  };
  var ACC = {
    glasses: function (g) { cbox(g, 0.24, 0.2, 0.04, -0.2, 0.93, 0.355, 0x111827); cbox(g, 0.24, 0.2, 0.04, 0.2, 0.93, 0.355, 0x111827); cbox(g, 0.18, 0.14, 0.05, -0.2, 0.93, 0.36, 0xdbeafe); cbox(g, 0.18, 0.14, 0.05, 0.2, 0.93, 0.36, 0xdbeafe); cbox(g, 0.16, 0.05, 0.04, 0, 0.95, 0.355, 0x111827); cbox(g, 0.1, 0.12, 0.03, -0.2, 0.92, 0.39, 0x151515); cbox(g, 0.1, 0.12, 0.03, 0.2, 0.92, 0.39, 0x151515); },
    goggles: function (g) { cbox(g, 0.84, 0.1, 0.72, 0, 1.22, 0, 0x475569); cbox(g, 0.26, 0.2, 0.1, -0.2, 1.22, 0.36, 0x38bdf8); cbox(g, 0.26, 0.2, 0.1, 0.2, 1.22, 0.36, 0x38bdf8); },
    headband: function (g, c) { cbox(g, 0.86, 0.1, 0.72, 0, 1.18, 0, shadeHex(c, 1.2)); cbox(g, 0.16, 0.18, 0.1, 0.4, 1.12, -0.38, shadeHex(c, 1.2)); },
    cap: function (g, c) { cbox(g, 0.88, 0.22, 0.78, 0, 1.36, 0, shadeHex(c, 0.9)); cbox(g, 0.6, 0.06, 0.4, 0, 1.28, 0.55, shadeHex(c, 0.65)); },
    hat: function (g) { cbox(g, 0.9, 0.12, 0.8, 0, 1.4, 0, 0x1f2937); cbox(g, 0.5, 0.3, 0.46, 0, 1.58, 0, 0x1f2937); cbox(g, 0.52, 0.06, 0.48, 0, 1.46, 0, 0xfbbf24); },
    beard: function (g) { cbox(g, 0.5, 0.2, 0.1, 0, 0.66, 0.34, 0xe5e7eb); cbox(g, 0.3, 0.14, 0.1, 0, 0.5, 0.34, 0xe5e7eb); },
    tie: function (g, c) { cbox(g, 0.12, 0.3, 0.05, 0, 0.42, 0.22, 0xdc2626); cbox(g, 0.2, 0.06, 0.1, 0, 0.58, 0.2, 0xf8fafc); },
    cross: function (g) { cbox(g, 0.24, 0.07, 0.03, 0, 1.26, 0.38, 0xef4444); cbox(g, 0.07, 0.24, 0.03, 0, 1.26, 0.38, 0xef4444); cbox(g, 0.9, 0.12, 0.8, 0, 1.38, 0, 0xf8fafc); },
    headphone: function (g) { cbox(g, 0.1, 0.3, 0.3, -0.46, 0.94, 0, 0x111827); cbox(g, 0.1, 0.3, 0.3, 0.46, 0.94, 0, 0x111827); cbox(g, 0.86, 0.08, 0.1, 0, 1.4, 0, 0x111827); },
    beret: function (g) { cbox(g, 0.82, 0.16, 0.76, 0, 1.4, 0, 0xdc2626); cbox(g, 0.1, 0.12, 0.1, 0.1, 1.52, 0, 0xdc2626); },
    helmet: function (g) { cbox(g, 0.9, 0.3, 0.8, 0, 1.38, 0, 0xfacc15); cbox(g, 0.4, 0.1, 0.1, 0, 1.38, 0.42, 0xf59e0b); },
    bow: function (g, c) { cbox(g, 0.14, 0.14, 0.1, -0.12, 1.45, 0.2, 0xf472b6); cbox(g, 0.14, 0.14, 0.1, 0.12, 1.45, 0.2, 0xf472b6); cbox(g, 0.08, 0.08, 0.12, 0, 1.45, 0.2, 0xdb2777); }
  };
  var _SUBMAP = {};
  var SUITS = [0x334155, 0x1f2937, 0x475569, 0x6b4f3a, 0x5b3a6b, 0x2f5d50, 0x7a3b3b];
  function buildCube(name, group, foe, isBoss, ti) {
    var g = new THREE.Group(), h = hashName(name || 'unit');
    if (group === '잡몹') {   // 큐브 슬라임
      var sc = foe ? 0x9a5fd0 : 0x7aa9ff;
      cbox(g, 0.78, 0.62, 0.7, 0, 0.36, 0, sc);
      cbox(g, 0.58, 0.16, 0.5, 0, 0.74, 0, shadeHex(sc, 1.18));
      cbox(g, 0.1, 0.16, 0.04, -0.17, 0.46, 0.36, 0x111111); cbox(g, 0.1, 0.16, 0.04, 0.17, 0.46, 0.36, 0x111111);
      cbox(g, 0.04, 0.05, 0.02, -0.15, 0.51, 0.385, 0xffffff); cbox(g, 0.04, 0.05, 0.02, 0.19, 0.51, 0.385, 0xffffff);
      cbox(g, 0.16, 0.05, 0.02, 0, 0.3, 0.36, 0x3a1a4a);
      cbox(g, 0.18, 0.1, 0.2, -0.24, 0.07, 0.1, shadeHex(sc, 0.6)); cbox(g, 0.18, 0.1, 0.2, 0.24, 0.07, 0.1, shadeHex(sc, 0.6));
      return g;
    }
    var col = foe ? 0xe5365a : ti && ti.teacher ? SUITS[h % SUITS.length] : (GROUP_COLS[group] || 0x94a3b8);
    var skin = foe ? 0xc9d3b6 : 0xffe2c0, hair = foe ? 0x3a1020 : HAIRS[h % HAIRS.length], pants = foe ? 0x5b1230 : 0x2b3558;
    cbox(g, 0.2, 0.2, 0.24, -0.15, 0.1, 0.02, pants); cbox(g, 0.2, 0.2, 0.24, 0.15, 0.1, 0.02, pants);                  // 다리
    cbox(g, 0.56, 0.4, 0.4, 0, 0.4, 0, col); cbox(g, 0.34, 0.2, 0.04, 0, 0.36, 0.21, shadeHex(col, 1.25));              // 몸통+배
    cbox(g, 0.15, 0.3, 0.18, -0.36, 0.42, 0.02, shadeHex(col, 0.85)); cbox(g, 0.15, 0.3, 0.18, 0.36, 0.42, 0.02, shadeHex(col, 0.85));   // 팔
    cbox(g, 0.15, 0.12, 0.18, -0.36, 0.24, 0.02, skin); cbox(g, 0.15, 0.12, 0.18, 0.36, 0.24, 0.02, skin);               // 손
    cbox(g, 0.78, 0.66, 0.68, 0, 0.94, 0, skin);                                                                          // 큰 머리
    cbox(g, 0.12, 0.17, 0.04, -0.2, 0.92, 0.35, 0x151515); cbox(g, 0.12, 0.17, 0.04, 0.2, 0.92, 0.35, 0x151515);        // 눈
    cbox(g, 0.05, 0.06, 0.02, -0.18, 0.97, 0.375, 0xffffff); cbox(g, 0.05, 0.06, 0.02, 0.22, 0.97, 0.375, 0xffffff);
    cbox(g, 0.12, 0.07, 0.02, -0.33, 0.8, 0.35, 0xff9aa8); cbox(g, 0.12, 0.07, 0.02, 0.33, 0.8, 0.35, 0xff9aa8);       // 볼터치
    cbox(g, 0.12, 0.04, 0.02, 0, 0.78, 0.35, 0x8a3b3b);                                                                   // 입
    var v = (h >> 3) % 4, tr = ti && ti.teacher ? traitOf((ti.sub || ti.grp || '') + '', group) : traitOf(name, group);
    if (ti && ti.teacher) { if (/교장/.test(ti.pos || '')) tr = { prop: 'scroll', acc: 'hat' }; else if (/교감/.test(ti.pos || '')) tr = { prop: tr.prop, acc: 'tie' }; else if (/부장/.test(ti.pos || '')) tr = { prop: tr.prop, acc: h % 2 ? 'glasses' : 'tie' }; else if (tr.acc === 'headband' || tr.acc === 'bow' || tr.acc === 'beret' || tr.acc === 'cap') tr = { prop: tr.prop, acc: h % 3 ? 'tie' : 'glasses' }; }
    cbox(g, 0.84, 0.2, 0.74, 0, 1.3, -0.02, hair);                                                                        // 머리카락
    cbox(g, 0.84, 0.46, 0.14, 0, 1.08, -0.3, hair);
    if (v === 0) cbox(g, 0.84, 0.12, 0.1, 0, 1.2, 0.35, hair);                                                           // 앞머리
    else if (v === 1) cbox(g, 0.26, 0.24, 0.26, 0, 1.52, 0, hair);                                                       // 똥머리
    else if (v === 2) { cbox(g, 0.14, 0.44, 0.2, -0.46, 0.95, -0.05, hair); cbox(g, 0.14, 0.44, 0.2, 0.46, 0.95, -0.05, hair); cbox(g, 0.2, 0.1, 0.2, 0, 1.46, 0.1, hair); }
    else { cbox(g, 0.14, 0.2, 0.2, -0.46, 1.1, 0, hair); cbox(g, 0.14, 0.2, 0.2, 0.46, 1.1, 0, hair); cbox(g, 0.1, 0.22, 0.1, 0.18, 1.52, 0.05, hair); }
    ACC[tr.acc] && ACC[tr.acc](g, col, hair, h);
    PROP[tr.prop] && PROP[tr.prop](g, col);
    g.position.y = 0.05;
    return g;
  }
  var CHUNKY = { book: 1, dice: 1, coin: 1, globe: 1, flask: 1, ball: 1, puzzle: 1, heart: 1 };
  var _bb = new THREE.Box3(), _bs = new THREE.Vector3(), _bc = new THREE.Vector3();
  function buildThing(name, group, foe) {   // 과목 = 물건 몬스터: 책·필기구·실험도구 등에 얼굴과 발이 달린 모습
    var g = new THREE.Group(), tr = traitOf(name, group), col = foe ? 0xe5365a : (GROUP_COLS[group] || 0x94a3b8);
    var tmp = new THREE.Group(); PROP[tr.prop](tmp, col);
    _bb.setFromObject(tmp); _bb.getSize(_bs); _bb.getCenter(_bc);
    var body = new THREE.Group(), fy, fz, fw;
    if (CHUNKY[tr.prop]) {
      var k = Math.max(1.5, Math.min(3.1, 1.05 / Math.max(_bs.y, _bs.x * 0.85)));
      tmp.scale.setScalar(k); tmp.position.set(-_bc.x * k, 0.22 + _bs.y * k / 2 - _bc.y * k, -_bc.z * k);
      body.add(tmp); fy = 0.22 + _bs.y * k * 0.58; fz = _bs.z * k / 2 + 0.02; fw = Math.min(0.32, _bs.x * k * 0.3);
    } else {   // 얇은 도구: 계열색 큐브 몸통 위에 큼직하게 얹음
      cbox(body, 0.78, 0.66, 0.62, 0, 0.5, 0, col); cbox(body, 0.5, 0.12, 0.04, 0, 0.3, 0.32, shadeHex(col, 1.25));
      var k2 = 1.35; tmp.scale.setScalar(k2); tmp.position.set(-_bc.x * k2, 0.83 + _bs.y * k2 / 2 - _bc.y * k2 + 0.02, -_bc.z * k2);
      body.add(tmp); fy = 0.56; fz = 0.33; fw = 0.2;
    }
    g.add(body);
    cbox(g, 0.1, 0.16, 0.04, -fw, fy, fz, 0x111111); cbox(g, 0.1, 0.16, 0.04, fw, fy, fz, 0x111111);
    cbox(g, 0.04, 0.05, 0.02, -fw + 0.02, fy + 0.05, fz + 0.02, 0xffffff); cbox(g, 0.04, 0.05, 0.02, fw + 0.02, fy + 0.05, fz + 0.02, 0xffffff);
    cbox(g, 0.14, 0.04, 0.02, 0, fy - 0.15, fz, 0x7a2f2f);
    cbox(g, 0.1, 0.06, 0.02, -fw - 0.12, fy - 0.1, fz, 0xff9aa8); cbox(g, 0.1, 0.06, 0.02, fw + 0.12, fy - 0.1, fz, 0xff9aa8);
    if (foe) { cbox(g, 0.14, 0.04, 0.03, -fw, fy + 0.13, fz, 0x111111).rotation.z = -0.4; cbox(g, 0.14, 0.04, 0.03, fw, fy + 0.13, fz, 0x111111).rotation.z = 0.4; }
    var fc = foe ? 0x7a1030 : 0x374151;
    cbox(g, 0.2, 0.14, 0.26, -0.2, 0.07, 0.06, fc); cbox(g, 0.2, 0.14, 0.26, 0.2, 0.07, 0.06, fc);
    g.position.y = 0.04;
    return g;
  }
  function buildChampSprite(name, star, foe, group, isBoss) {
    var g = new THREE.Group();
    var sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = 0.02; g.add(sh);
    var si = _SUBMAP[name] || {};
    var mdl = group === '잡몹' || si.teacher ? buildCube(name, group, foe, isBoss, si) : (window.ChampModels && ChampModels.has(name) ? ChampModels.mesh(name, foe, star) : buildThing(name, group, foe));
    g.add(mdl); g.userData.body = mdl;
    if (star >= 2) {   // 별 받침: 도트 사각 링
      var rc = star >= 3 ? 0xfbbf24 : 0x93c5fd;
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: rc, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    }
    g.userData.bill = true;
    var sc = star >= 3 ? 1.24 : star === 2 ? 1.1 : 0.98;
    if (isBoss) sc *= 1.28;
    g.scale.setScalar(sc);
    return g;
  }
  function buildChampMesh(name, star, foe, group, isBoss) {
    return buildChampSprite(name, star, foe, group, isBoss);
    var g = new THREE.Group();
    var col = GROUP_COLS[group] || 0x94a3b8;
    var h = hashName(name || 'unit');
    var skin = foe ? 0x94a3b8 : 0xfde0b6;
    var accent = foe ? 0xf43f5e : col;
    var bodyMat = new THREE.MeshStandardMaterial({ color: foe ? 0x4c1d2b : col, roughness: 0.72, metalness: 0.12, flatShading: true });
    var darkMat = new THREE.MeshStandardMaterial({ color: foe ? 0x1f1118 : 0x1e293b, roughness: 0.8, flatShading: true });
    var trimMat = new THREE.MeshStandardMaterial({ color: star >= 3 ? 0xfbbf24 : star === 2 ? 0xe2e8f0 : accent, roughness: 0.35, metalness: 0.65, flatShading: true });
    var headMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7, flatShading: true });
    var hairCols = [0x1e1b2e, 0x4a2c18, 0x92400e, 0xe2e8f0, 0x3b2f63, 0x7c2d12];
    var hairMat = new THREE.MeshStandardMaterial({ color: foe ? 0x334155 : hairCols[h % hairCols.length], roughness: 0.8, flatShading: true });
    var whiteEye = new THREE.MeshBasicMaterial({ color: foe ? 0xfef08a : 0xffffff });
    var pupilEye = new THREE.MeshBasicMaterial({ color: foe ? 0xdc2626 : 0x0f172a });

    function vox(parent, w, hh, d, x, y, z, mat) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    }

    // 2단 복셀 받침대 (고정)
    vox(g, 0.72, 0.06, 0.72, 0, 0.03, 0, darkMat);
    vox(g, 0.58, 0.05, 0.58, 0, 0.08, 0, trimMat);

    // 관절 리깅 그룹
    var root = new THREE.Group(); g.add(root);
    var body = new THREE.Group(); body.position.set(0, 0.28, 0); root.add(body);
    var head = new THREE.Group(); head.position.set(0, 0.32, 0); body.add(head);
    var armL = new THREE.Group(); armL.position.set(-0.26, 0.26, 0); body.add(armL);
    var armR = new THREE.Group(); armR.position.set(0.26, 0.26, 0); body.add(armR);
    var legL = new THREE.Group(); legL.position.set(-0.1, 0.28, 0); root.add(legL);
    var legR = new THREE.Group(); legR.position.set(0.1, 0.28, 0); root.add(legR);

    if (group === '잡몹') {
      var s0 = isBoss ? 1.35 : 1.0;
      vox(body, 0.56 * s0, 0.44 * s0, 0.52 * s0, 0, 0.04 * s0, 0, bodyMat);
      vox(body, 0.44 * s0, 0.14 * s0, 0.44 * s0, 0, 0.28 * s0, 0, trimMat);
      vox(body, 0.1 * s0, 0.18 * s0, 0.1 * s0, -0.18 * s0, 0.38 * s0, 0, trimMat);
      vox(body, 0.1 * s0, 0.18 * s0, 0.1 * s0, 0.18 * s0, 0.38 * s0, 0, trimMat);
      [-0.12 * s0, 0.12 * s0].forEach(function (ex) {
        vox(body, 0.09 * s0, 0.09 * s0, 0.04, ex, 0.08 * s0, 0.27 * s0, whiteEye);
      });
    } else {
      // 다리/신발 (고관절 피벗 기준 아래로)
      vox(legL, 0.13, 0.2, 0.14, 0, -0.1, 0, darkMat);
      vox(legR, 0.13, 0.2, 0.14, 0, -0.1, 0, darkMat);
      // 몸통 + 허리띠 (허리 피벗 기준 위로)
      vox(body, 0.38, 0.32, 0.24, 0, 0.16, 0, bodyMat);
      vox(body, 0.4, 0.06, 0.26, 0, 0.04, 0, trimMat);
      // 어깨/팔 (어깨 피벗 기준 아래로)
      vox(armL, 0.12, 0.28, 0.14, 0, -0.1, 0, bodyMat);
      vox(armL, 0.14, 0.1, 0.16, 0, 0.02, 0, trimMat);
      vox(armR, 0.12, 0.28, 0.14, 0, -0.1, 0, bodyMat);
      vox(armR, 0.14, 0.1, 0.16, 0, 0.02, 0, trimMat);
      // 얼굴(목 피벗 기준 위로)
      vox(head, 0.34, 0.32, 0.32, 0, 0.16, 0, headMat);
      [-0.08, 0.08].forEach(function (ex) {
        vox(head, 0.07, 0.07, 0.02, ex, 0.16, 0.165, whiteEye);
        vox(head, 0.04, 0.05, 0.02, ex, 0.15, 0.175, pupilEye);
      });
      vox(head, 0.36, 0.1, 0.34, 0, 0.34, -0.01, hairMat);
      vox(head, 0.36, 0.2, 0.1, 0, 0.2, -0.14, hairMat);
      if (group === '체육' || group === '국어') {
        vox(head, 0.38, 0.08, 0.36, 0, 0.36, 0, trimMat);
      } else if (group === '예술' || group === '제2외국어') {
        vox(head, 0.38, 0.09, 0.38, 0.04, 0.38, 0, trimMat);
      } else if (group === '기술가정정보') {
        vox(head, 0.3, 0.07, 0.04, 0, 0.17, 0.18, new THREE.MeshBasicMaterial({ color: 0x2dd4bf }));
      } else if (group === '교양') {
        vox(head, 0.06, 0.12, 0.06, 0, 0.43, 0, trimMat);
        vox(head, 0.14, 0.05, 0.08, 0.05, 0.49, 0, trimMat);
      }

      // 교과별 무기/소품 (손/팔 관절에 부착!)
      if (group === '국어' || group === '체육') {
        vox(armR, 0.08, 0.44, 0.06, 0.04, -0.02, 0.18, trimMat);
        vox(armR, 0.18, 0.05, 0.08, 0.04, -0.18, 0.18, darkMat);
      } else if (group === '수학' || group === '영어') {
        vox(armR, 0.06, 0.48, 0.06, 0.04, -0.02, 0.18, trimMat);
        vox(armR, 0.08, 0.12, 0.12, 0.04, 0.22, 0.18, whiteEye);
      } else if (group === '사회') {
        vox(armL, 0.06, 0.42, 0.32, -0.08, -0.08, 0.12, trimMat);
      } else if (group === '과학') {
        vox(armR, 0.14, 0.18, 0.14, 0.04, -0.14, 0.16, trimMat);
        vox(armR, 0.06, 0.08, 0.06, 0.04, -0.02, 0.16, whiteEye);
      } else {
        vox(armR, 0.12, 0.24, 0.08, 0.04, -0.12, 0.16, trimMat);
      }
    }

    // 2성/3성 오라 & 3성 금관
    if (star >= 2) {
      var ring = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.035, 0.76),
        new THREE.MeshBasicMaterial({ color: star >= 3 ? 0xfbbf24 : 0x93c5fd, wireframe: true })
      );
      ring.position.y = 0.11;
      g.add(ring);
    }
    if (star >= 3) {
      vox(head, 0.24, 0.07, 0.24, 0, 0.47, 0, trimMat);
      [-0.08, 0, 0.08].forEach(function (cx) { vox(head, 0.05, 0.08, 0.05, cx, 0.53, 0.09, trimMat); });
    }

    g.userData.rig = { root: root, body: body, head: head, armL: armL, armR: armR, legL: legL, legR: legR };
    var sc = star >= 3 ? 1.24 : star === 2 ? 1.1 : 0.98;
    if (isBoss) sc *= 1.25;
    g.scale.setScalar(sc);
    return g;
  }

  function buildPetMesh(legendIdx, foe) {
    if (window.ChampModels && ChampModels.has('@pet' + (legendIdx | 0))) { var pg = new THREE.Group(), sh0 = new THREE.Mesh(shadowGeo, shadowMat); sh0.position.y = 0.02; pg.add(sh0); var pm0 = ChampModels.mesh('@pet' + (legendIdx | 0), foe, 1); pm0.scale.setScalar(0.9); pg.add(pm0); return pg; }
    var g = new THREE.Group();
    var cols = [0xfbbf24, 0x38bdf8, 0xf472b6, 0x4ade80, 0xa78bfa, 0xfb7185];
    var col = cols[(legendIdx | 0) % cols.length];
    var mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, flatShading: true });
    var bel = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7, flatShading: true });
    var eyeMat = new THREE.MeshBasicMaterial({ color: foe ? 0xf43f5e : 0x0f172a });
    function v(w, h, d, x, y, z, m) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); }
    v(0.44, 0.34, 0.42, 0, 0.26, 0, mat);
    v(0.32, 0.2, 0.04, 0, 0.24, 0.2, bel);
    v(0.12, 0.18, 0.12, -0.14, 0.5, 0, mat);
    v(0.12, 0.18, 0.12, 0.14, 0.5, 0, mat);
    v(0.14, 0.12, 0.18, 0, 0.2, -0.26, mat); // 꼬리
    [-0.1, 0.1].forEach(function (ex) { v(0.07, 0.07, 0.03, ex, 0.32, 0.22, eyeMat); });
    return g;
  }

  // Dynamic Entity Pool
  var unitPool = new Map();
  var unitHitMeshes = [];
  var petPool = new Map();
  var orbPool = [];
  var fxMeshes = [];
  var dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);

  var evoParts = [], evoRings = [], _lastSync = 0;
  var _pGeo = SH(new THREE.BoxGeometry(0.07, 0.07, 0.07));
  var _starGeo = SH(new THREE.OctahedronGeometry(0.085, 0)), _starMat = SH(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  var _silRingGeo = SH(new THREE.RingGeometry(0.11, 0.16, 16)), _silBarGeo = SH(new THREE.BoxGeometry(0.28, 0.045, 0.045)), _silMat = SH(new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide }));
  var _dashGeo = SH(new THREE.BoxGeometry(0.44, 0.72, 0.32)), _spGeo = SH(new THREE.BoxGeometry(0.09, 0.09, 0.09));
  var _projGlowGeo = SH(new THREE.SphereGeometry(0.24, 10, 10)), _projGlowMats = {};
  function projGlowMat(c) { c = c || '#ffffff'; return _projGlowMats[c] || (_projGlowMats[c] = SH(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false }))); }
  function atkCurve(t) {
    if (t < 0.25) return -0.38 * Math.sin((t / 0.25) * Math.PI * 0.5);
    if (t < 0.45) return -0.38 + 1.38 * (1 - Math.pow(1 - (t - 0.25) / 0.20, 3));
    return Math.pow(1 - (t - 0.45) / 0.55, 2);
  }
  function atkOffset(t, isRanged) {
    if (!isRanged) return atkCurve(t) * 0.42;
    if (t < 0.25) return (t / 0.25) * 0.06;
    if (t < 0.45) return 0.06 - ((t - 0.25) / 0.20) * 0.26;
    return -0.20 * Math.pow(1 - (t - 0.45) / 0.55, 2);
  }
  function spawnDeathDebris(x, y, z, group, foe) {
    var cols = [GROUP_COLS[group] || 0x94a3b8, 0xffffff, foe ? 0xf43f5e : 0x334155];
    for (var i = 0; i < 6; i++) {
      var m = new THREE.Mesh(_pGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      var a = (i / 6) * Math.PI * 2 + Math.random() * 0.5, sp = 1.2 + Math.random() * 1.6;
      m.scale.setScalar(1.4 + Math.random() * 0.8);
      m.position.set(x, y, z); dynamicGroup.add(m);
      evoParts.push({ m: m, vx: Math.cos(a) * sp, vy: 2.0 + Math.random() * 1.6, vz: Math.sin(a) * sp, life: 1, grav: 8.5, decay: 1.45, bounce: true });
    }
  }
  function spawnBurnEmber(x, y, z) {
    var cols = [0xf97316, 0xfb923c, 0xfde047];
    var m = new THREE.Mesh(_pGeo, new THREE.MeshBasicMaterial({ color: cols[Math.floor(Math.random() * cols.length)], transparent: true }));
    m.scale.setScalar(0.8 + Math.random() * 0.6);
    m.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.2 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.45);
    dynamicGroup.add(m);
    evoParts.push({ m: m, vx: (Math.random() - 0.5) * 0.35, vy: 1.0 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.35, life: 1, grav: -1.0, decay: 1.8 });
  }
  function spawnEvo(x, y, z, star) {
    var cols = star >= 3 ? [0xffd23a, 0xfff3a0, 0xffffff, 0xff9ad0] : [0xbfe3ff, 0xffffff, 0x9ad0ff, 0xd0b8ff];
    for (var i = 0; i < 26; i++) {
      var m = new THREE.Mesh(_pGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      var a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.2;
      m.position.set(x, y + 0.3, z); dynamicGroup.add(m);
      evoParts.push({ m: m, vx: Math.cos(a) * sp, vy: 1.4 + Math.random() * 1.8, vz: Math.sin(a) * sp, life: 1 });
    }
    var rg = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: star >= 3 ? 0xffd23a : 0x9ad0ff, transparent: true, side: THREE.DoubleSide }));
    rg.rotation.x = -Math.PI / 2; rg.position.set(x, y + 0.06, z); dynamicGroup.add(rg); evoRings.push({ m: rg, life: 1 });
  }
  function glow(rec, v) {
    var ms = rec.mesh.userData.body && rec.mesh.userData.body.userData.mats;
    if (!ms) return; for (var i = 0; i < ms.length; i++) if (ms[i].emissive) ms[i].emissive.setRGB(v, v, v);
  }
  var _wasPrep = false, _isDragging = false;
  function syncUnits(activeList, isPrepSpawn) {
    var seen = new Set(), nowT = performance.now() / 1000, dt = Math.min(0.1, nowT - (_lastSync || nowT)); _lastSync = nowT;
    for (var pi = evoParts.length - 1; pi >= 0; pi--) {
      var ep = evoParts[pi]; ep.life -= dt * (ep.decay || 1.3); ep.vy -= (ep.grav != null ? ep.grav : 5) * dt;
      ep.m.position.x += ep.vx * dt; ep.m.position.y += ep.vy * dt; ep.m.position.z += ep.vz * dt;
      if (ep.bounce && ep.m.position.y < 0.06 && ep.vy < 0) {
        ep.m.position.y = 0.06; ep.vy *= -0.35; ep.vx *= 0.65; ep.vz *= 0.65;
      }
      ep.m.material.opacity = Math.max(0, ep.life); ep.m.rotation.x += dt * 6; ep.m.rotation.y += dt * 5;
      if (ep.life <= 0) { dynamicGroup.remove(ep.m); ep.m.material.dispose(); evoParts.splice(pi, 1); }
    }
    for (var ri = evoRings.length - 1; ri >= 0; ri--) {
      var er = evoRings[ri]; er.life -= dt * 1.4; var rs = 1 + (1 - er.life) * 4; er.m.scale.set(rs, rs, rs); er.m.material.opacity = Math.max(0, er.life);
      if (er.life <= 0) { dynamicGroup.remove(er.m); er.m.material.dispose(); er.m.geometry.dispose(); evoRings.splice(ri, 1); }
    }
    unitHitMeshes = [];
    activeList.forEach(function (item) {
      seen.add(item.key);
      var rec = unitPool.get(item.key), evolved = false;
      if (!rec || rec.sig !== item.sig) {
        if (rec) { dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh); evolved = rec.name === item.name && item.star > rec.star; }
        var mesh = buildChampMesh(item.name, item.star, item.foe, item.group, item.isBoss);
        if (String(item.key).indexOf('f_') === 0) {   // 전투 중 팀 구분 링: 우리 팀 파랑 / 상대 빨강
          var tring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.56, item.foe ? 4 : 28), new THREE.MeshBasicMaterial({ color: item.foe ? 0xff4d6d : 0x4da3ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
          tring.rotation.x = -Math.PI / 2; tring.position.y = 0.04; mesh.add(tring);
        }
        dynamicGroup.add(mesh);
        rec = { mesh: mesh, sig: item.sig, name: item.name, star: item.star, ph: Math.random() * 6.28, lx: item.wx, lz: item.wz, mv: 0, evo: 0, born: rec ? 0 : 1, died: false, burnEmit: 0 };
        unitPool.set(item.key, rec);
        if (evolved) { rec.evo = 1; spawnEvo(item.wx, item.wy || 0.08, item.wz, item.star); }
      }
      rec.mesh.visible = true;
      var bx = item.wx, wy = item.wy || 0.08, bz = item.wz;
      /* 이동 감지 → 통통 걷기 */
      var mvd = Math.hypot(bx - rec.lx, bz - rec.lz); rec.lx = bx; rec.lz = bz;
      rec.mv += ((dt > 0 && mvd / dt > 0.35 ? 1 : 0) - rec.mv) * Math.min(1, dt * 12);
      var body = rec.mesh.userData.body, T = nowT + rec.ph, hop = 0, sx = 1, sy = 1, lean = 0, roll = 0, spin = 0;
      var fl = item.hit ? 1 : 0, dead = item.alive === false && item.dieT > 0;
      if (!dead) rec.died = false;
      if (rec.mv > 0.05 && !dead) { var wk = Math.sin(T * 15); hop = Math.abs(wk) * 0.07 * rec.mv; roll = wk * 0.1 * rec.mv; sy += (Math.abs(wk) - 0.5) * 0.06 * rec.mv; sx = 2 - sy; }
      else if (!dead) { var br = Math.sin(T * 2.6); sy += br * 0.03; sx -= br * 0.02; }
      if (item.atk > 0 && !dead) {
        var ac = atkCurve(item.atk), isRanged = (item.range || 1) >= 2;
        if (!isRanged) {
          lean += 0.48 * ac;
          if (ac < 0) { sy += 0.10 * ac; sx -= 0.08 * ac; }
          else { sy += 0.16 * ac; sx -= 0.08 * ac; hop += 0.07 * ac; }
        } else {
          var rc = Math.max(0, ac);
          lean -= 0.30 * rc; sx += 0.10 * rc; sy -= 0.08 * rc; hop += 0.04 * rc;
        }
      }
      if (item.dash > 0 && !dead) { lean += 0.42; hop += 0.12; sx *= 0.88; sy *= 1.14; }
      if (fl && !dead) { roll += Math.sin(T * 60) * 0.12; sx += 0.1; sy -= 0.1; }
      if (item.spawnT > 0 && !dead) {
        var sp = 1 - Math.max(0, Math.min(1, item.spawnT / 0.45));
        if (sp < 0.62) {
          var f = sp / 0.62;
          wy += (1 - f * f) * 2.4;
          sy *= 1 + (1 - f) * 0.22; sx *= 1 - (1 - f) * 0.12;
        } else {
          var b = (sp - 0.62) / 0.38;
          var sq = Math.cos(b * Math.PI * 1.5) * (1 - b);
          sy *= (1 - 0.32 * sq); sx *= (1 + 0.24 * sq);
        }
      }
      if (!dead && item.stun > 0) {
        bx += Math.sin(nowT * 50 + rec.ph) * 0.035;
        roll += Math.sin(nowT * 42 + rec.ph) * 0.14;
        if (!rec.stunGrp) {
          var sg = new THREE.Group();
          for (var si2 = 0; si2 < 3; si2++) {
            var sm = new THREE.Mesh(_starGeo, _starMat);
            var sa = (si2 / 3) * Math.PI * 2;
            sm.position.set(Math.cos(sa) * 0.32, 0, Math.sin(sa) * 0.32);
            sg.add(sm);
          }
          sg.position.y = 1.18;
          rec.mesh.add(sg);
          rec.stunGrp = sg;
        }
        rec.stunGrp.visible = true;
        rec.stunGrp.rotation.y = nowT * 5.2;
      } else if (rec.stunGrp) {
        rec.stunGrp.visible = false;
      }
      if (!dead && item.burnT > 0) {
        rec.burnEmit -= dt;
        if (rec.burnEmit <= 0) { rec.burnEmit = 0.09; spawnBurnEmber(bx, wy, bz); }
      }
      if (!dead && item.silence > 0) {
        if (!rec.silGrp) {
          var slg = new THREE.Group();
          var sr = new THREE.Mesh(_silRingGeo, _silMat);
          var sb = new THREE.Mesh(_silBarGeo, _silMat);
          sb.rotation.z = Math.PI * 0.25;
          slg.add(sr); slg.add(sb);
          slg.position.y = 1.26;
          rec.mesh.add(slg);
          rec.silGrp = slg;
        }
        rec.silGrp.visible = true;
        rec.silGrp.position.y = 1.26 + Math.sin(nowT * 4 + rec.ph) * 0.05;
      } else if (rec.silGrp) {
        rec.silGrp.visible = false;
      }
      var dieGlow = -1;
      if (dead) {
        if (!rec.died) { rec.died = true; spawnDeathDebris(bx, wy + 0.35, bz, item.group, item.foe); }
        var dp = 1 - Math.max(0, Math.min(1, item.dieT / 0.55));
        var fall = 1 - Math.pow(1 - Math.min(1, dp / 0.65), 3);
        lean = -fall * Math.PI * 0.48;
        roll = fall * 0.18 * (item.foe ? 1 : -1);
        hop = -fall * 0.16;
        if (dp < 0.22) dieGlow = 1 - dp / 0.22;
        if (dp > 0.75) {
          var fd = Math.max(0.05, 1 - (dp - 0.75) / 0.25);
          sx *= fd; sy *= fd;
        }
      }
      var evs = 1;
      if (dieGlow >= 0) {
        glow(rec, dieGlow);
      } else if (rec.evo > 0) {
        rec.evo = Math.max(0, rec.evo - dt / 1.1); var ep2 = 1 - rec.evo;
        evs = 1 + Math.sin(ep2 * Math.PI) * 0.45 + (ep2 < 0.25 ? -0.2 * (1 - ep2 / 0.25) : 0);
        spin += Math.sin(ep2 * Math.PI) * Math.PI * 2 * (1 - ep2);
        hop += Math.sin(ep2 * Math.PI) * 0.35;
        glow(rec, (Math.sin(ep2 * 28) * 0.5 + 0.5) * (1 - ep2) * 0.9);
      } else if (rec.born) { rec.born = 0; } else glow(rec, fl ? 0.85 : 0);
      if (body) { body.position.y = hop; body.scale.set(sx * evs, sy * evs, sx * evs); body.rotation.x = lean; body.rotation.z = roll; }
      rec.mesh.position.set(bx, wy, bz);
      rec.mesh.rotation.y = (rec.mesh.userData.bill ? (item.foe ? 0.25 : -0.25) : (item.rotY || 0)) + spin;
      var ssc = item.scale != null ? item.scale : 1;
      var baseSc = (item.star >= 3 ? 1.24 : item.star === 2 ? 1.1 : 0.98) * (item.isBoss ? 1.28 : 1);
      rec.mesh.scale.setScalar(baseSc * Math.max(0.02, ssc));
      var rig = rec.mesh.userData.rig, moved = rec.mv > 0.2;
      if (rig) {
        var ph = clockTime * 3.2 + (item.wx + item.wz);
        rig.root.position.y = 0; rig.body.position.y = 0.28 + Math.sin(ph) * 0.015;
        rig.body.rotation.set(0, 0, 0); rig.head.rotation.set(0, Math.sin(ph * 0.5) * 0.06, 0);
        rig.armL.rotation.set(Math.sin(ph) * 0.08, 0, 0); rig.armR.rotation.set(-Math.sin(ph) * 0.08, 0, 0);
        rig.legL.rotation.x = 0; rig.legR.rotation.x = 0;
        if (moved) {
          var wk = Math.sin(clockTime * 15 + (item.wx + item.wz));
          rig.legL.rotation.x = wk * 0.65; rig.legR.rotation.x = -wk * 0.65;
          rig.armL.rotation.x = -wk * 0.5; rig.armR.rotation.x = wk * 0.5;
          rig.root.position.y = Math.abs(wk) * 0.06;
        }
        if (item.atkT > 0) {
          var sw = atkCurve(1 - item.atkT / 0.2);
          rig.armR.rotation.x = -1.6 * sw; rig.body.rotation.y = 0.35 * sw;
        }
        if (item.castT > 0) {
          rig.armL.rotation.x = -2.2; rig.armR.rotation.x = -2.2;
          rig.root.position.y += 0.14 * Math.sin((item.castT / 0.4) * Math.PI);
        }
        if (item.hitT > 0) {
          rig.body.rotation.x = -0.28 * (item.hitT / 0.18);
        }
      }
      if (item.target) {
        rec.mesh.traverse(function (ch) {
          if (ch.isMesh) { ch.userData.target = item.target; unitHitMeshes.push(ch); }
        });
      }
    });
    unitPool.forEach(function (rec, k) {
      if (!seen.has(k)) {
        dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh);
        unitPool.delete(k);
      }
    });
  }


