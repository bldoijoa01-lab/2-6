(function () {
  'use strict';

  var canvas = document.getElementById('gl');
  var ui2d = document.getElementById('ui2d');
  var uctx = ui2d ? ui2d.getContext('2d') : null;
  if (!canvas || !window.THREE) return;

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 180);
  camera.position.set(0, 12.6, 11.4);
  camera.lookAt(0, 0.15, 0.45);

  var SEM_THEMES = [
    { name: '🌵 사막', skyTop: '#160c24', skyMid: '#6b2d3c', skyBot: '#e89d58', sea: 0x0f5668, fog: 0x26182c, hemiSky: 0xffc68a, hemiGnd: 0x3b242c, key: 0xffd28e, rim: 0x38bdf8, tileA: 0xd9b372, tileB: 0xc29858, cliff: 0x7c5333, foliage: 0x3f8f3d, torch: 0xff9436 },
    { name: '🌳 초원', skyTop: '#0b1d3d', skyMid: '#2563a8', skyBot: '#93d5f7', sea: 0x104c7a, fog: 0x1a3860, hemiSky: 0xdbeafe, hemiGnd: 0x2a4430, key: 0xfff3d1, rim: 0x60a5fa, tileA: 0x5fb354, tileB: 0x4b9944, cliff: 0x5c4632, foliage: 0x2e8540, torch: 0xfbbf24 },
    { name: '❄️ 설원', skyTop: '#09182e', skyMid: '#2c5b8c', skyBot: '#cbe7fa', sea: 0x1b4d70, fog: 0x1c3a59, hemiSky: 0xe0f2fe, hemiGnd: 0x334155, key: 0xf8fafc, rim: 0x7dd3fc, tileA: 0xd9effa, tileB: 0xb8d9ed, cliff: 0x5b7a99, foliage: 0x2d6a62, torch: 0x7dd3fc },
    { name: '🌴 해변', skyTop: '#08203e', skyMid: '#0e7490', skyBot: '#a5f3fc', sea: 0x087594, fog: 0x12475e, hemiSky: 0xfef3c7, hemiGnd: 0x2f4f4f, key: 0xfffbeb, rim: 0x2dd4bf, tileA: 0xe2be79, tileB: 0xcca15c, cliff: 0x7a5638, foliage: 0x2f994a, torch: 0xf59e0b },
    { name: '🌋 화산', skyTop: '#14060d', skyMid: '#591c18', skyBot: '#b83b18', sea: 0x6e1d08, fog: 0x290f12, hemiSky: 0xfb923c, hemiGnd: 0x261218, key: 0xffb36b, rim: 0xf43f5e, tileA: 0x4a3540, tileB: 0x382630, cliff: 0x24161e, foliage: 0x6e241b, torch: 0xff5a1f },
    { name: '🌙 우주', skyTop: '#040517', skyMid: '#181c52', skyBot: '#4338ca', sea: 0x090d38, fog: 0x0c1033, hemiSky: 0xa5b4fc, hemiGnd: 0x1e1b4b, key: 0xe0e7ff, rim: 0x38bdf8, tileA: 0x49539e, tileB: 0x3a4285, cliff: 0x24295e, foliage: 0x8b5cf6, torch: 0x38bdf8 }
  ];

  var curSem = -1;
  scene.fog = new THREE.FogExp2(SEM_THEMES[0].fog, 0.015);

  var hemi = new THREE.HemisphereLight(0xffc68a, 0x3b242c, 0.95);
  scene.add(hemi);
  var keyLight = new THREE.DirectionalLight(0xffd28e, 2.05);
  keyLight.position.set(9, 17, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 44;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);
  var rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
  rimLight.position.set(-9, 7, -9);
  scene.add(rimLight);

  function makeSkyTex(lp) {
    var c = document.createElement('canvas'); c.width = 16; c.height = 256;
    var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, lp.skyTop); gr.addColorStop(0.52, lp.skyMid); gr.addColorStop(0.86, lp.skyBot); gr.addColorStop(1, lp.skyTop);
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  var skyMat = new THREE.MeshBasicMaterial({ map: makeSkyTex(SEM_THEMES[0]), side: THREE.BackSide, fog: false });
  var skyDome = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), skyMat);
  scene.add(skyDome);

  var seaMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].sea, roughness: 0.32, metalness: 0.72 });
  var seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -7.5;
  scene.add(seaPlane);

  // Distant floating islands & clouds
  var distIslands = [];
  var cliffMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].cliff, roughness: 0.9, flatShading: true });
  var grassTopMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileA, roughness: 0.85, flatShading: true });
  var foliageMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.85, flatShading: true });
  [
    { x: -16, y: -1.8, z: -15, s: 2.2 },
    { x: 17, y: -0.6, z: -13, s: 2.6 },
    { x: -21, y: -3.2, z: -4, s: 1.7 },
    { x: 22, y: -2.4, z: -2, s: 1.9 },
    { x: 0, y: -2.6, z: -23, s: 3.1 }
  ].forEach(function (d, idx) {
    var g = new THREE.Group();
    g.position.set(d.x, d.y, d.z);
    var cone = new THREE.Mesh(new THREE.ConeGeometry(d.s, d.s * 1.9, 6), cliffMat);
    cone.rotation.x = Math.PI; cone.position.y = -d.s * 0.95; g.add(cone);
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(d.s * 1.04, d.s * 0.96, 0.35, 7), grassTopMat);
    g.add(cap);
    var fol = new THREE.Mesh(new THREE.ConeGeometry(d.s * 0.45, d.s * 1.1, 6), foliageMat);
    fol.position.set(d.s * 0.25, d.s * 0.65, 0); g.add(fol);
    g.userData = { baseY: d.y, phase: idx * 1.3 };
    scene.add(g);
    distIslands.push(g);
  });

  var clouds = [];
  var cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.68, flatShading: true });
  for (var ci = 0; ci < 8; ci++) {
    var cg = new THREE.Group();
    for (var pi = 0; pi < 3; pi++) {
      var puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (pi === 1 ? 0.4 : 0), 1), cloudMat);
      puff.position.set((pi - 1) * 0.9, pi === 1 ? 0.25 : 0, 0);
      cg.add(puff);
    }
    cg.position.set((ci - 3.5) * 8, -3.5 + (ci % 3) * 2.2, -16 - (ci % 4) * 5);
    cg.userData = { speed: 0.22 + (ci % 3) * 0.1 };
    scene.add(cg);
    clouds.push(cg);
  }

  // Main Arena Island
  var islandGroup = new THREE.Group();
  scene.add(islandGroup);
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e2538, roughness: 0.72, metalness: 0.22, flatShading: true });
  var trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.85 });

  var deckMesh = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 11.4), stoneMat);
  deckMesh.position.set(0, -0.21, 0.4);
  deckMesh.receiveShadow = true;
  islandGroup.add(deckMesh);

  var underRock = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 1.3, 3.6, 8), cliffMat);
  underRock.position.set(0, -2.2, 0.4);
  islandGroup.add(underRock);

  var rimMesh = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.12, 11.65), trimGoldMat);
  rimMesh.position.set(0, -0.02, 0.4);
  islandGroup.add(rimMesh);

  // Corner torches
  var torchLights = [];
  var torchMat = new THREE.MeshBasicMaterial({ color: SEM_THEMES[0].torch });
  [[-5.25, -4.95], [5.25, -4.95], [-5.25, 5.75], [5.25, 5.75]].forEach(function (pt, idx) {
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.15, 6), stoneMat);
    col.position.set(pt[0], 0.55, pt[1]); col.castShadow = true; islandGroup.add(col);
    var flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), torchMat);
    flame.position.set(pt[0], 1.3, pt[1]); islandGroup.add(flame);
    if (idx < 2) {
      var tl = new THREE.PointLight(SEM_THEMES[0].torch, 1.35, 8);
      tl.position.set(pt[0], 1.5, pt[1]);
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

  // 8x7 Hex Tiles
  var tileMeshes = [];
  var tileMatA = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileA, roughness: 0.65, metalness: 0.1 });
  var tileMatB = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileB, roughness: 0.65, metalness: 0.1 });
  var hexGeo = new THREE.CylinderGeometry(0.56, 0.58, 0.1, 6);
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 7; c++) {
      var wp = cellToWorld(r, c);
      var m = new THREE.Mesh(hexGeo, (r + c) % 2 ? tileMatA : tileMatB);
      m.position.set(wp.x, 0.04, wp.z);
      m.receiveShadow = true;
      m.userData = { loc: 'board', r: r, c: c };
      islandGroup.add(m);
      tileMeshes.push(m);
    }
  }

  // 9 Bench Pedestals
  var benchMeshes = [];
  var benchMat = new THREE.MeshStandardMaterial({ color: 0x263147, roughness: 0.55, metalness: 0.3 });
  var benchGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.12, 8);
  for (var bi = 0; bi < 9; bi++) {
    var bp = benchToWorld(bi);
    var bm = new THREE.Mesh(benchGeo, benchMat);
    bm.position.set(bp.x, 0.05, bp.z);
    bm.receiveShadow = true;
    bm.userData = { loc: 'bench', idx: bi };
    islandGroup.add(bm);
    benchMeshes.push(bm);
  }

  // Interest Gold Bowls (up to 8 with augment)
  var interestBowls = [];
  var bowlMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  var coinMatOn = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.9 });
  var coinMatOff = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.2 });
  for (var ib = 0; ib < 8; ib++) {
    var bg = new THREE.Group();
    bg.position.set(-4.85, 0.12, 3.6 - ib * 0.95);
    var dish = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.14, 10), bowlMat);
    bg.add(dish);
    var coin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 10), coinMatOff);
    coin.position.y = 0.08;
    bg.add(coin);
    bg.userData = { coin: coin };
    islandGroup.add(bg);
    interestBowls.push(bg);
  }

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

  // Apply Semester Map Theme
  function applyTheme(sem) {
    var si = Math.max(0, Math.min(5, sem | 0));
    if (si === curSem) return;
    curSem = si;
    var lp = SEM_THEMES[si];
    skyMat.map = makeSkyTex(lp);
    skyMat.needsUpdate = true;
    seaMat.color.setHex(lp.sea);
    scene.fog.color.setHex(lp.fog);
    hemi.color.setHex(lp.hemiSky);
    hemi.groundColor.setHex(lp.hemiGnd);
    keyLight.color.setHex(lp.key);
    rimLight.color.setHex(lp.rim);
    tileMatA.color.setHex(lp.tileA);
    tileMatB.color.setHex(lp.tileB);
    cliffMat.color.setHex(lp.cliff);
    grassTopMat.color.setHex(lp.tileA);
    foliageMat.color.setHex(lp.foliage);
    torchMat.color.setHex(lp.torch);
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

  function buildChampMesh(name, star, foe, group, isBoss) {
    var g = new THREE.Group();
    var col = GROUP_COLS[group] || 0x94a3b8;
    var h = hashName(name || 'unit');
    var skin = foe ? 0x64748b : 0xfde6c4;
    var accent = foe ? 0xf43f5e : col;
    var bodyMat = new THREE.MeshStandardMaterial({ color: foe ? 0x3f1d2b : col, roughness: 0.45, metalness: 0.25 });
    var trimMat = new THREE.MeshStandardMaterial({ color: star >= 3 ? 0xfbbf24 : star === 2 ? 0xe2e8f0 : accent, roughness: 0.3, metalness: 0.7 });
    var headMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55 });

    // Base plinth
    var plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: foe ? 0x7f1d1d : 0x1e293b, roughness: 0.4, metalness: 0.6 })
    );
    plinth.position.y = 0.045;
    plinth.castShadow = true;
    g.add(plinth);

    if (group === '잡몹') {
      var mobBody = new THREE.Mesh(new THREE.DodecahedronGeometry(isBoss ? 0.44 : 0.3, 0), bodyMat);
      mobBody.position.y = isBoss ? 0.48 : 0.34;
      mobBody.castShadow = true;
      g.add(mobBody);
      var eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      [-0.1, 0.1].forEach(function (ex) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
        eye.position.set(ex, mobBody.position.y + 0.05, isBoss ? 0.36 : 0.24);
        g.add(eye);
      });
    } else {
      // Stylized character torso + cape/shoulders + head + hat/weapon
      var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.5, 8), bodyMat);
      torso.position.y = 0.34;
      torso.castShadow = true;
      g.add(torso);

      var shL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), trimMat);
      shL.position.set(-0.24, 0.52, 0); g.add(shL);
      var shR = shL.clone(); shR.position.x = 0.24; g.add(shR);

      var head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), headMat);
      head.position.y = 0.72;
      head.castShadow = true;
      g.add(head);

      // Hair / Helmet crest
      var crest = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.24, 6), trimMat);
      crest.position.y = 0.92;
      g.add(crest);

      // Weapon / Prop by archetype
      var wpGeo = (h % 3 === 0) ? new THREE.BoxGeometry(0.08, 0.55, 0.08) : (h % 3 === 1) ? new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6) : new THREE.OctahedronGeometry(0.12, 0);
      var wp = new THREE.Mesh(wpGeo, trimMat);
      wp.position.set(0.3, 0.48, 0.14);
      wp.rotation.x = 0.3;
      g.add(wp);
    }

    // Star aura ring for 2★ and 3★
    if (star >= 2) {
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.03, 6, 20),
        new THREE.MeshBasicMaterial({ color: star >= 3 ? 0xfbbf24 : 0x93c5fd })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.11;
      g.add(ring);
    }

    var sc = star >= 3 ? 1.24 : star === 2 ? 1.1 : 0.98;
    if (isBoss) sc *= 1.28;
    g.scale.setScalar(sc);
    return g;
  }

  function buildPetMesh(legendIdx, foe) {
    var g = new THREE.Group();
    var cols = [0xfbbf24, 0x38bdf8, 0xf472b6, 0x4ade80, 0xa78bfa, 0xfb7185];
    var col = cols[(legendIdx | 0) % cols.length];
    var mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.2 });
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat);
    body.position.y = 0.32; body.castShadow = true; g.add(body);
    var earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), mat);
    earL.position.set(-0.14, 0.58, 0); earL.rotation.z = 0.25; g.add(earL);
    var earR = earL.clone(); earR.position.x = 0.14; earR.rotation.z = -0.25; g.add(earR);
    var eyeMat = new THREE.MeshBasicMaterial({ color: foe ? 0xf43f5e : 0x0f172a });
    [-0.09, 0.09].forEach(function (ex) {
      var e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
      e.position.set(ex, 0.36, 0.24); g.add(e);
    });
    return g;
  }

  // Dynamic Entity Pool
  var unitPool = new Map();
  var petPool = new Map();
  var orbPool = [];
  var fxMeshes = [];
  var dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);

  function syncUnits(activeList) {
    var seen = new Set();
    activeList.forEach(function (item) {
      seen.add(item.key);
      var rec = unitPool.get(item.key);
      if (!rec || rec.sig !== item.sig) {
        if (rec) dynamicGroup.remove(rec.mesh);
        var mesh = buildChampMesh(item.name, item.star, item.foe, item.group, item.isBoss);
        dynamicGroup.add(mesh);
        rec = { mesh: mesh, sig: item.sig };
        unitPool.set(item.key, rec);
      }
      rec.mesh.visible = true;
      rec.mesh.position.set(item.wx, item.wy || 0.08, item.wz);
      rec.mesh.rotation.y = item.rotY || 0;
      var ssc = item.scale != null ? item.scale : 1;
      var baseSc = (item.star >= 3 ? 1.24 : item.star === 2 ? 1.1 : 0.98) * (item.isBoss ? 1.28 : 1);
      rec.mesh.scale.setScalar(baseSc * Math.max(0.02, ssc));
    });
    unitPool.forEach(function (rec, k) {
      if (!seen.has(k)) {
        dynamicGroup.remove(rec.mesh);
        unitPool.delete(k);
      }
    });
  }

  function syncPets(pets) {
    var seen = new Set();
    pets.forEach(function (p) {
      seen.add(p.key);
      var rec = petPool.get(p.key);
      if (!rec || rec.lg !== p.lg) {
        if (rec) dynamicGroup.remove(rec.mesh);
        var mesh = buildPetMesh(p.lg, p.foe);
        dynamicGroup.add(mesh);
        rec = { mesh: mesh, lg: p.lg };
        petPool.set(p.key, rec);
      }
      rec.mesh.position.set(p.wx, 0.1 + Math.sin(Date.now() * 0.004) * 0.08, p.wz);
      rec.mesh.rotation.y = p.rotY || 0;
    });
    petPool.forEach(function (rec, k) {
      if (!seen.has(k)) {
        dynamicGroup.remove(rec.mesh);
        petPool.delete(k);
      }
    });
  }

  function clearFx() {
    while (fxMeshes.length) dynamicGroup.remove(fxMeshes.pop());
    while (orbPool.length) dynamicGroup.remove(orbPool.pop());
  }

  // Project 3D world position to 2D canvas
  var tmpV = new THREE.Vector3();
  function project2D(wx, wy, wz) {
    tmpV.set(wx, wy, wz).project(camera);
    if (tmpV.z > 1) return null;
    return {
      x: (tmpV.x * 0.5 + 0.5) * window.innerWidth,
      y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  function drawRoundedBar(ctx, x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    ctx.fill();
  }

  // Raycaster for pointer picking
  var raycaster = new THREE.Raycaster();
  var ptrNdc = new THREE.Vector2();
  var boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08);
  var hitPt = new THREE.Vector3();

  function setPointer(e) {
    ptrNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptrNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
  }

  function targetAt(e) {
    setPointer(e);
    var benchHits = raycaster.intersectObjects(benchMeshes, false);
    if (benchHits.length) return { loc: 'bench', idx: benchHits[0].object.userData.idx };

    if (raycaster.ray.intersectPlane(boardPlane, hitPt)) {
      var gx = hitPt.x / 1.18 + 3.75;
      var gy = hitPt.z / 1.12 + 4.0;
      var best = null, bd = 9;
      for (var r = Math.max(4, Math.floor(gy) - 1); r <= Math.min(7, Math.floor(gy) + 1); r++) {
        var off = (r % 2) ? 0.5 : 0;
        var c = Math.round(gx - 0.5 - off);
        if (c < 0 || c > 6) continue;
        var dx = gx - (c + 0.5 + off), dy = (gy - (r + 0.5)) * 0.78;
        var d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { loc: 'board', r: r - 4, c: c }; }
      }
      if (bd < 0.42) return best;
    }
    return null;
  }

  function fightUnitAt(e, fight) {
    if (!fight) return null;
    setPointer(e);
    if (!raycaster.ray.intersectPlane(boardPlane, hitPt)) return null;
    var gx = hitPt.x / 1.18 + 3.75;
    var gy = hitPt.z / 1.12 + 4.0;
    if (fight.flip) { gx = 7.5 - gx; gy = 8 - gy; }
    var best = null, bd = 0.72;
    fight.units.forEach(function (u) {
      if (!u.alive) return;
      var d = Math.hypot(u.x - gx, u.y - gy);
      if (d < bd) { bd = d; best = u; }
    });
    return best;
  }

  window.addEventListener('pointermove', function (e) {
    if (e.target !== canvas && e.target !== ui2d) { hoverRing.visible = false; return; }
    var t = targetAt(e);
    if (!t) { hoverRing.visible = false; return; }
    if (t.loc === 'board') {
      var wp = cellToWorld(4 + t.r, t.c);
      hoverRing.position.set(wp.x, 0.12, wp.z);
      hoverRing.visible = true;
    } else {
      var bp = benchToWorld(t.idx);
      hoverRing.position.set(bp.x, 0.13, bp.z);
      hoverRing.visible = true;
    }
  });

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < 720 ? 48 : 40;
    camera.updateProjectionMatrix();
    if (ui2d) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      ui2d.width = Math.round(w * dpr);
      ui2d.height = Math.round(h * dpr);
      ui2d.style.width = w + 'px';
      ui2d.style.height = h + 'px';
      if (uctx) uctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  window.addEventListener('resize', resize);
  resize();

  var clockTime = 0;

  function renderFrame(dt, state) {
    clockTime += dt || 0.016;
    var G = state.G;
    if (!G) return;

    applyTheme(G.sem);

    // Animate vista
    distIslands.forEach(function (g) {
      g.position.y = g.userData.baseY + Math.sin(clockTime * 0.7 + g.userData.phase) * 0.28;
    });
    clouds.forEach(function (cg) {
      cg.position.x += cg.userData.speed * (dt || 0.016);
      if (cg.position.x > 34) cg.position.x = -34;
    });

    // Interest bowls
    var intr = state.interest || 0;
    var cap = Math.min(8, G.interestCap || 5);
    interestBowls.forEach(function (bg, idx) {
      bg.visible = idx < cap;
      bg.userData.coin.material = idx < intr ? coinMatOn : coinMatOff;
      bg.userData.coin.position.y = idx < intr ? 0.12 + Math.sin(clockTime * 2.5 + idx) * 0.02 : 0.06;
    });

    clearFx();
    var unitsToSync = [];
    var hudUnits = [];
    var petsToSync = [];
    var fight = state.fight;
    var selUnit = state.selUnit;
    var SUB_MAP = state.SUB_MAP || {};
    var ITEMS = state.ITEMS || {};

    // Selection ring
    selRing.visible = false;
    if (!fight && selUnit) {
      if (selUnit.loc === 'board' && G.board[selUnit.idx]) {
        var su = G.board[selUnit.idx];
        var swp = cellToWorld(4 + su.r, su.c);
        selRing.position.set(swp.x, 0.13, swp.z);
        selRing.visible = true;
      } else if (selUnit.loc === 'bench') {
        var sbp = benchToWorld(selUnit.idx);
        selRing.position.set(sbp.x, 0.13, sbp.z);
        selRing.visible = true;
      }
    }

    if (fight) {
      // Combat units
      fight.units.forEach(function (u) {
        if (!u.alive && !(u.dieT > 0)) return;
        var gx = fight.flip ? 7.5 - u.x : u.x;
        var gy = fight.flip ? 8 - u.y : u.y;
        var off = 0, odx = 0, ody = 0;
        if (u.atkT > 0) {
          off = Math.sin((1 - u.atkT / 0.2) * Math.PI) * (u.range >= 2 ? 0.12 : 0.35);
          odx = (u.adx || 0) * (fight.flip ? -1 : 1);
          ody = (u.ady || 0) * (fight.flip ? -1 : 1);
        }
        var wp = gridToWorld(gx + odx * off, gy + ody * off);
        var ssc = u.alive ? 1 : Math.max(0.05, (u.dieT || 0) * 3);
        var rotY = u.foe ? 0 : Math.PI;
        if (u.adx || u.ady) rotY = Math.atan2(odx, ody);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'f_' + u.id,
          sig: u.name + ':' + u.star + ':' + (u.foe ? 1 : 0),
          name: u.name, star: u.star, foe: !!u.foe,
          group: u.group || s.group || '교양',
          isBoss: !!(s.mob && s.mob.boss),
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: rotY, scale: ssc
        });
        if (u.alive) hudUnits.push({ u: u, wx: wp.x, wz: wp.z, combat: true });
      });

      // Projectiles
      fight.projs.forEach(function (p) {
        if (p.delay > 0) return;
        var gx = fight.flip ? 7.5 - p.x : p.x;
        var gy = fight.flip ? 8 - p.y : p.y;
        var wp = gridToWorld(gx, gy);
        var pm = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          new THREE.MeshBasicMaterial({ color: p.col || '#ffffff' })
        );
        pm.position.set(wp.x, 0.72, wp.z);
        dynamicGroup.add(pm);
        fxMeshes.push(pm);
      });

      // Rings & Beams
      fight.fx.forEach(function (e) {
        var gx = fight.flip ? 7.5 - e.x : e.x;
        var gy = fight.flip ? 8 - e.y : e.y;
        var wp = gridToWorld(gx, gy);
        var a = Math.max(0, e.l / e.m);
        if (e.k === 'ring') {
          var rm = new THREE.Mesh(
            new THREE.RingGeometry(Math.max(0.05, e.r * 0.9), e.r * 1.05, 24),
            new THREE.MeshBasicMaterial({ color: e.col || '#fbbf24', side: THREE.DoubleSide, transparent: true, opacity: a * 0.8 })
          );
          rm.rotation.x = -Math.PI / 2;
          rm.position.set(wp.x, 0.14, wp.z);
          dynamicGroup.add(rm);
          fxMeshes.push(rm);
        } else if (e.k === 'beam') {
          var gx2 = fight.flip ? 7.5 - e.x2 : e.x2;
          var gy2 = fight.flip ? 8 - e.y2 : e.y2;
          var wp2 = gridToWorld(gx2, gy2);
          var pts = [new THREE.Vector3(wp.x, 0.65, wp.z), new THREE.Vector3(wp2.x, 0.65, wp2.z)];
          var bGeo = new THREE.BufferGeometry().setFromPoints(pts);
          var bLine = new THREE.Line(bGeo, new THREE.LineBasicMaterial({ color: e.col || '#ffffff', transparent: true, opacity: a }));
          dynamicGroup.add(bLine);
          fxMeshes.push(bLine);
        }
      });
    } else if (G.peek) {
      (G.peek.board || []).forEach(function (u, idx) {
        var wp = cellToWorld(4 + u.r, u.c);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'pk_' + idx, sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: Math.PI
        });
        hudUnits.push({ u: u, wx: wp.x, wz: wp.z, combat: false });
      });
      petsToSync.push({ key: 'pk_host', lg: G.peek.lg | 0, wx: 5.0, wz: 4.5, rotY: -0.6 });
      petsToSync.push({ key: 'pk_me', lg: state.myLegend, wx: -4.8, wz: 1.5, rotY: 0.8 });
    } else {
      // Player Board
      G.board.forEach(function (u, idx) {
        var wp = cellToWorld(4 + u.r, u.c);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'b_' + (u.id || idx), sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: Math.PI
        });
        hudUnits.push({ u: u, wx: wp.x, wz: wp.z, combat: false });
      });
      // Bench Units in 3D!
      G.bench.forEach(function (u, idx) {
        if (!u) return;
        var bp = benchToWorld(idx);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'bn_' + idx + '_' + (u.id || u.name), sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: bp.x, wy: 0.1, wz: bp.z, rotY: Math.PI
        });
      });
      // Enemy preview (PvE / AI)
      (state.previewFoes || []).forEach(function (e, idx) {
        var wp = cellToWorld(e.r, e.c);
        var s = SUB_MAP[e.name] || {};
        unitsToSync.push({
          key: 'pv_' + idx, sig: e.name + ':' + e.star + ':1',
          name: e.name, star: e.star, foe: true, group: s.group || '잡몹',
          isBoss: !!(s.mob && s.mob.boss),
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: 0, scale: 0.92
        });
      });
      petsToSync.push({ key: 'me', lg: state.myLegend, wx: -4.8, wz: 4.5, rotY: 0.7 });
      ((G.rs && G.rs.visitors) || []).forEach(function (vv, vi) {
        petsToSync.push({ key: 'vis_' + vi, lg: vv.lg | 0, wx: 4.9, wz: 3.4 - vi * 1.1, rotY: -0.7 });
      });
    }

    // Loot Orbs
    (G.orbs || []).forEach(function (o, oi) {
      var wp = gridToWorld(o.gx != null ? o.gx : 3.5, o.gy != null ? o.gy : 5.0);
      var col = o.kind === 'gold' ? 0xfbbf24 : o.kind === 'item' ? 0xc084fc : 0x38bdf8;
      var om = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 1),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, roughness: 0.2 })
      );
      om.position.set(wp.x, 0.36 + Math.sin(clockTime * 4 + oi) * 0.1, wp.z);
      om.rotation.y = clockTime * 2;
      dynamicGroup.add(om);
      orbPool.push(om);
    });

    syncUnits(unitsToSync);
    syncPets(petsToSync);
    renderer.render(scene, camera);

    // 2D Projected Floating Unit HUD
    if (uctx) {
      uctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      hudUnits.forEach(function (entry) {
        var u = entry.u;
        var p = project2D(entry.wx, 1.38, entry.wz);
        if (!p) return;
        var bw = 54, bx = p.x - bw / 2, by = p.y;
        if (entry.combat) {
          var hf = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
          drawRoundedBar(uctx, bx - 1, by - 1, bw + 2, 12, 3, 'rgba(6,10,20,0.88)');
          drawRoundedBar(uctx, bx, by, bw * hf, 6, 2, u.foe ? '#f43f5e' : (hf > 0.5 ? '#22c55e' : hf > 0.25 ? '#eab308' : '#ef4444'));
          if (u.shield > 0) {
            drawRoundedBar(uctx, bx, by + 4, bw * Math.min(1, u.shield / Math.max(1, u.maxHp)), 2, 1, '#e2e8f0');
          }
          var mf = Math.max(0, Math.min(1, (u.mana || 0) / 100));
          drawRoundedBar(uctx, bx, by + 7, bw * mf, 3, 1, mf >= 0.99 ? '#ffffff' : '#38bdf8');
          if ((u.star || 1) >= 2) {
            uctx.font = 'bold 10px system-ui, sans-serif';
            uctx.fillStyle = u.star >= 3 ? '#fbbf24' : '#93c5fd';
            uctx.textAlign = 'center';
            uctx.fillText('★'.repeat(u.star), p.x, by - 4);
          }
        } else {
          uctx.font = '700 11px system-ui, sans-serif';
          uctx.textAlign = 'center';
          var label = ((u.star || 1) > 1 ? '★'.repeat(u.star) + ' ' : '') + u.name;
          var tw = Math.min(110, uctx.measureText(label).width + 12);
          drawRoundedBar(uctx, p.x - tw / 2, by - 4, tw, 17, 4, 'rgba(10,14,26,0.78)');
          uctx.fillStyle = (u.star || 1) >= 3 ? '#fbbf24' : (u.star || 1) === 2 ? '#93c5fd' : '#e2e8f0';
          uctx.fillText(label, p.x, by + 8);
          if (u.items && u.items.length) {
            var icons = u.items.map(function (k) { return ITEMS[k] ? ITEMS[k].ico : ''; }).join('');
            uctx.font = '11px system-ui, sans-serif';
            uctx.fillText(icons, p.x, by + 22);
          }
        }
      });

      // Floating combat pops
      if (fight && fight.pops) {
        fight.pops.forEach(function (pop) {
          var gx = fight.flip ? 7.5 - pop.x : pop.x;
          var gy = fight.flip ? 8 - pop.y : pop.y;
          var wp = gridToWorld(gx, gy);
          var p = project2D(wp.x, 1.65, wp.z);
          if (!p) return;
          uctx.save();
          uctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
          uctx.font = (pop.big ? '900 18px' : '800 13px') + ' system-ui, sans-serif';
          uctx.textAlign = 'center';
          uctx.lineWidth = 4;
          uctx.strokeStyle = 'rgba(0,0,0,0.85)';
          uctx.strokeText(pop.txt, p.x, p.y);
          uctx.fillStyle = pop.col || '#ffffff';
          uctx.fillText(pop.txt, p.x, p.y);
          uctx.restore();
        });
      }
    }
  }

  function orbAt(e, orbs) {
    if (!orbs || !orbs.length) return -1;
    setPointer(e);
    if (!raycaster.ray.intersectPlane(boardPlane, hitPt)) return -1;
    var gx = hitPt.x / 1.18 + 3.75;
    var gy = hitPt.z / 1.12 + 4.0;
    for (var i = 0; i < orbs.length; i++) {
      var ox = orbs[i].gx != null ? orbs[i].gx : 3.5;
      var oy = orbs[i].gy != null ? orbs[i].gy : 5.0;
      if (Math.hypot(gx - ox, gy - oy) < 0.65) return i;
    }
    return -1;
  }

  window.Arena3D = {
    render: renderFrame,
    targetAt: targetAt,
    fightUnitAt: fightUnitAt,
    orbAt: orbAt,
    canvas: canvas
  };
})();
