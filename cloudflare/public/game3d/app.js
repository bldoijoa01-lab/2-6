(function () {
  'use strict';

  var COST_MAP = { '공통': 1, '일반': 2, '진로': 3, '융합': 4, '진로(고시외)': 5 };
  var COST_COLS = { 1: 0x64748b, 2: 0x10b981, 3: 0x3b82f6, 4: 0xa855f7, 5: 0xf59e0b };
  var COST_HEX = { 1: '#94a3b8', 2: '#34d399', 3: '#60a5fa', 4: '#c084fc', 5: '#fbbf24' };
  var SEM_NAMES = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  var POP_CAPS = [3, 4, 5, 6, 7, 8];
  var XP_NEED = { 3: 4, 4: 8, 5: 12, 6: 18, 7: 26, 8: 36 };
  var ODDS = [
    [70, 28, 2, 0, 0], [52, 36, 10, 2, 0], [36, 36, 22, 5, 1],
    [24, 34, 28, 11, 3], [16, 28, 32, 18, 6], [10, 22, 32, 24, 12]
  ];

  var GROUP_ARCH = {
    '국어': { style: 'kor', ico: '📖', col: 0xfb7185, hex: '#fb7185', armor: 0x1e293b, trim: 0xf59e0b, tiers: [2, 4, 6], skill: '서술형 폭탄', range: 1.45 },
    '수학': { style: 'math', ico: '📐', col: 0x60a5fa, hex: '#60a5fa', armor: 0x1e1b4b, trim: 0x38bdf8, tiers: [2, 4, 6], skill: '정답 처리', range: 3.8 },
    '영어': { style: 'math', ico: '🔤', col: 0x34d399, hex: '#34d399', armor: 0x064e3b, trim: 0x34d399, tiers: [2, 4, 6], skill: '원어민 속독', range: 3.8 },
    '사회': { style: 'kor', ico: '🌍', col: 0xfbbf24, hex: '#fbbf24', armor: 0x451a03, trim: 0xfbbf24, tiers: [3, 5, 7], skill: '합의 도출', range: 1.45 },
    '과학': { style: 'sci', ico: '🔬', col: 0x38bdf8, hex: '#38bdf8', armor: 0xb91c1c, trim: 0xfbbf24, tiers: [3, 5, 7], skill: '화학 폭발', range: 3.5 },
    '체육': { style: 'pe', ico: '⚽', col: 0xf97316, hex: '#f97316', armor: 0x27272a, trim: 0xf97316, tiers: [2, 4], skill: '전력 질주', range: 1.45 },
    '예술': { style: 'art', ico: '🎨', col: 0xf472b6, hex: '#f472b6', armor: 0xf1f5f9, trim: 0xf472b6, tiers: [2, 4], skill: '앙상블 합주', range: 2.5 },
    '기술가정정보': { style: 'info', ico: '💻', col: 0x2dd4bf, hex: '#2dd4bf', armor: 0x0f172a, trim: 0x2dd4bf, tiers: [2, 3, 4], skill: '알고리즘', range: 3.5 },
    '제2외국어': { style: 'art', ico: '🗣️', col: 0x818cf8, hex: '#818cf8', armor: 0x312e81, trim: 0xa5b4fc, tiers: [2, 3], skill: '동시 통역', range: 2.8 },
    '교양': { style: 'pe', ico: '🌱', col: 0xa3e635, hex: '#a3e635', armor: 0x14532d, trim: 0xa3e635, tiers: [2, 3, 4], skill: '인성 격려', range: 1.55 }
  };

  var LIGHT_PRESETS = [
    { name: '🌅 황혼', skyTop: '#0d081c', skyMid: '#3a1a38', skyBot: '#c2593f', sea: 0x17142b, fog: 0x241328, hemiSky: 0xffb37a, hemiGnd: 0x2a1830, key: 0xffc878, keyInt: 2.1, rim: 0x38bdf8, rimInt: 1.4, torch: 0xff8a2a, foliage: 0xc2410c },
    { name: '🌃 네온', skyTop: '#040614', skyMid: '#0f1738', skyBot: '#1d2d5e', sea: 0x070d24, fog: 0x0b122b, hemiSky: 0x60a5fa, hemiGnd: 0x1e1b4b, key: 0x7dd3fc, keyInt: 1.9, rim: 0xf472b6, rimInt: 1.7, torch: 0x2dd4bf, foliage: 0x0f766e },
    { name: '☀️ 아레나', skyTop: '#0c234a', skyMid: '#2563eb', skyBot: '#bae6fd', sea: 0x0e4478, fog: 0x1a3668, hemiSky: 0xfef3c7, hemiGnd: 0x334155, key: 0xfffbeb, keyInt: 2.3, rim: 0xfbbf24, rimInt: 1.3, torch: 0xfbbf24, foliage: 0x15803d }
  ];

  // Three.js + 2D HUD Canvas Setup
  var canvas = document.getElementById('gl');
  var ui2d = document.getElementById('ui2d');
  var uctx = ui2d.getContext('2d');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(LIGHT_PRESETS[0].fog, 0.016);
  var camera = new THREE.PerspectiveCamera(41, window.innerWidth / window.innerHeight, 0.1, 160);

  var hemi = new THREE.HemisphereLight(0xffb37a, 0x2a1830, 0.9);
  scene.add(hemi);
  var keyLight = new THREE.DirectionalLight(0xffc878, 2.1);
  keyLight.position.set(9, 16, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);
  var rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
  rimLight.position.set(-9, 7, -9);
  scene.add(rimLight);

  // Sky Dome (procedural gradient CanvasTexture)
  function makeSkyTex(lp) {
    var c = document.createElement('canvas'); c.width = 16; c.height = 256;
    var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, lp.skyTop); gr.addColorStop(0.5, lp.skyMid); gr.addColorStop(0.85, lp.skyBot); gr.addColorStop(1, lp.skyTop);
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  var skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(85, 24, 16),
    new THREE.MeshBasicMaterial({ map: makeSkyTex(LIGHT_PRESETS[0]), side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  // Shimmering Ocean / Cloud-Sea below
  var seaMat = new THREE.MeshStandardMaterial({ color: LIGHT_PRESETS[0].sea, roughness: 0.3, metalness: 0.75 });
  var seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), seaMat);
  seaPlane.rotation.x = -Math.PI / 2; seaPlane.position.y = -4.6;
  scene.add(seaPlane);

  // Distant Floating Miniature Islands & Drifting Clouds
  var bgIslands = [], bgClouds = [], foliageMats = [];
  var rockMat = new THREE.MeshStandardMaterial({ color: 0x262335, roughness: 0.9, metalness: 0.1 });
  var grassMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  [
    [-19, -2.5, -16, 1.3], [20, -1.8, -14, 1.15], [-23, -3.0, 5, 0.95], [22, -2.6, 6, 1.1], [0, -2.2, -24, 1.5]
  ].forEach(function (cfg, i) {
    var g = new THREE.Group();
    g.position.set(cfg[0], cfg[1], cfg[2]);
    var cone = new THREE.Mesh(new THREE.ConeGeometry(2.4 * cfg[3], 3.4 * cfg[3], 7), rockMat);
    cone.rotation.x = Math.PI; cone.position.y = -1.6 * cfg[3];
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(2.5 * cfg[3], 2.2 * cfg[3], 0.5 * cfg[3], 7), grassMat);
    var trk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1 * cfg[3], 5), rockMat);
    trk.position.set(0.4, 0.7 * cfg[3], 0);
    var fm = new THREE.MeshStandardMaterial({ color: LIGHT_PRESETS[0].foliage, roughness: 0.75 });
    foliageMats.push(fm);
    var fol = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * cfg[3], 0), fm);
    fol.position.set(0.4, 1.45 * cfg[3], 0);
    g.add(cone, cap, trk, fol);
    g.userData = { baseY: cfg[1], ph: i * 1.4 };
    scene.add(g); bgIslands.push(g);
  });

  var cloudMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.26 });
  for (var ci = 0; ci < 8; ci++) {
    var cg = new THREE.Group();
    for (var b = 0; b < 3; b++) {
      var cb = new THREE.Mesh(new THREE.BoxGeometry(2.2 - Math.abs(b - 1) * 0.5, 0.55, 1.2), cloudMat);
      cb.position.set((b - 1) * 1.1, b === 1 ? 0.2 : 0, 0);
      cg.add(cb);
    }
    var ang = ci * 0.78, rad = 22 + (ci % 3) * 6;
    cg.position.set(Math.cos(ang) * rad, 1.5 + (ci % 3) * 1.4, Math.sin(ang) * rad - 4);
    cg.userData = { ang: ang, rad: rad, spd: 0.025 + (ci % 3) * 0.01 };
    scene.add(cg); bgClouds.push(cg);
  }

  // Upward Drifting Ambient Embers
  var embers = [], emberGeo = new THREE.OctahedronGeometry(0.055, 0);
  var emberMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.68 });
  for (var ei = 0; ei < 36; ei++) {
    var em = new THREE.Mesh(emberGeo, emberMat);
    em.position.set((Math.random() - 0.5) * 16, Math.random() * 6 - 1, (Math.random() - 0.5) * 14);
    em.userData = { vy: 0.35 + Math.random() * 0.55, ph: Math.random() * 6.28 };
    scene.add(em); embers.push(em);
  }

  // Toon 2.5D Cel Shading
  var toonMode = true;
  var toonGrad = (function () {
    var d = new Uint8Array([92, 92, 92, 255, 182, 182, 182, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return t;
  })();
  var outlineMat = new THREE.MeshBasicMaterial({ color: 0x090c18, side: THREE.BackSide });
  function makeMat(col, rough, metal) {
    if (toonMode) return new THREE.MeshToonMaterial({ color: col, gradientMap: toonGrad });
    return new THREE.MeshStandardMaterial({ color: col, roughness: rough == null ? 0.35 : rough, metalness: metal == null ? 0.65 : metal });
  }
  function addInkOutlines(grp) {
    if (!toonMode) return;
    var list = [];
    grp.traverse(function (o) {
      if (o.isMesh && o.geometry && o.material && !o.material.transparent && o.geometry.type !== 'RingGeometry') list.push(o);
    });
    list.forEach(function (o) {
      var ol = new THREE.Mesh(o.geometry, outlineMat);
      ol.scale.setScalar(1.07);
      o.add(ol);
    });
  }

  // Procedural Anamorphic Flare Texture
  var texFlare = (function () {
    var c = document.createElement('canvas'); c.width = 256; c.height = 32;
    var g = c.getContext('2d'), hg = g.createLinearGradient(0, 0, 256, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    hg.addColorStop(0.5, 'rgba(255,255,255,1)'); hg.addColorStop(0.7, 'rgba(255,255,255,0.5)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hg; g.fillRect(0, 0, 256, 32);
    g.globalCompositeOperation = 'destination-in';
    var vg = g.createLinearGradient(0, 0, 0, 32);
    vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(0.42, 'rgba(255,255,255,0.8)');
    vg.addColorStop(0.5, 'rgba(255,255,255,1)'); vg.addColorStop(0.58, 'rgba(255,255,255,0.8)'); vg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = vg; g.fillRect(0, 0, 256, 32);
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  })();

  // Sculpted Multi-Tier Floating Island Arena
  var arenaGroup = new THREE.Group();
  scene.add(arenaGroup);
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0x333042, roughness: 0.82, metalness: 0.18 });
  var deckMat = new THREE.MeshStandardMaterial({ color: 0x1b2136, roughness: 0.72, metalness: 0.25 });
  var goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.26, metalness: 0.86 });

  var base = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.78, 10.9), stoneMat);
  base.position.set(0, -0.42, 0.55); base.receiveShadow = true;
  arenaGroup.add(base);
  var cliff = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 2.8, 2.8, 8), rockMat);
  cliff.position.set(0, -2.15, 0.55); cliff.rotation.y = Math.PI / 8;
  arenaGroup.add(cliff);
  // Sculpted rock buttresses under island corners
  [[-4.4, -3.5], [4.4, -3.5], [-4.4, 4.4], [4.4, 4.4]].forEach(function (pt, idx) {
    var rBlk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), rockMat);
    rBlk.position.set(pt[0], -1.1, pt[1]); rBlk.rotation.y = idx;
    arenaGroup.add(rBlk);
  });
  var trim = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.16, 11.2), goldMat);
  trim.position.set(0, -0.06, 0.55);
  arenaGroup.add(trim);
  var deck = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.14, 10.0), deckMat);
  deck.position.set(0, 0.02, 0.55); deck.receiveShadow = true;
  arenaGroup.add(deck);

  // Outer-rim decorative trees
  [[-5.8, -1.6], [5.8, -1.6]].forEach(function (pt) {
    var trk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.1, 6), rockMat);
    trk.position.set(pt[0], 0.55, pt[1]); trk.castShadow = true;
    var fm = new THREE.MeshStandardMaterial({ color: LIGHT_PRESETS[0].foliage, roughness: 0.75 });
    foliageMats.push(fm);
    var fol = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), fm);
    fol.position.set(pt[0], 1.35, pt[1]); fol.castShadow = true;
    arenaGroup.add(trk, fol);
  });

  // 5 Physical 3D Interest Gold Bowls along island edges
  var interestBowls = [];
  for (var ib = 0; ib < 5; ib++) {
    var side = ib % 2 === 0 ? -1 : 1;
    var bz = 2.9 - Math.floor(ib / 2) * 2.1;
    var bx = side * 5.45;
    var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.26, 8), stoneMat);
    bowl.position.set(bx, 0.2, bz); bowl.castShadow = true;
    var coins = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.22, 8), goldMat);
    coins.position.set(bx, 0.34, bz); coins.visible = false;
    arenaGroup.add(bowl, coins);
    interestBowls.push(coins);
  }

  // Clickable Board & Bench Tiles
  var pickMeshes = [], tileGrid = [], benchPads = [], hoveredTile = null;
  function tilePos(r, c) {
    return { x: (c - 2.5) * 1.55 + (r % 2 ? 0.38 : -0.38), z: (r - 1.5) * 1.65 - 0.35 };
  }
  function benchPos(i) {
    return { x: (i - 2.5) * 1.65, z: 4.35 };
  }

  var tileGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.09, 6);
  for (var r = 0; r < 4; r++) {
    tileGrid[r] = [];
    for (var c = 0; c < 6; c++) {
      var tp = tilePos(r, c);
      var baseC = r >= 2 ? ((r + c) % 2 === 0 ? 0x1e2d4a : 0x263b60) : ((r + c) % 2 === 0 ? 0x2c1d2e : 0x38233a);
      var tMat = new THREE.MeshStandardMaterial({ color: baseC, roughness: 0.55, metalness: 0.32 });
      var tl = new THREE.Mesh(tileGeo, tMat);
      tl.position.set(tp.x, 0.11, tp.z); tl.receiveShadow = true;
      tl.userData = { kind: 'board', r: r, c: c, baseCol: baseC };
      arenaGroup.add(tl);
      tileGrid[r][c] = tl;
      pickMeshes.push(tl);
    }
  }
  var padGeo = new THREE.BoxGeometry(1.18, 0.1, 1.18);
  for (var bi = 0; bi < 6; bi++) {
    var bp = benchPos(bi);
    var pMat = new THREE.MeshStandardMaterial({ color: 0x2d354d, roughness: 0.55, metalness: 0.35 });
    var pad = new THREE.Mesh(padGeo, pMat);
    pad.position.set(bp.x, 0.11, bp.z); pad.receiveShadow = true;
    pad.userData = { kind: 'bench', idx: bi, baseCol: 0x2d354d };
    arenaGroup.add(pad);
    benchPads.push(pad);
    pickMeshes.push(pad);
  }

  var divLine = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 }));
  divLine.position.set(0, 0.12, -0.35);
  arenaGroup.add(divLine);

  // Corner Torches
  var torchLights = [], torchFlames = [];
  [[-5.6, -4.4], [5.6, -4.4], [-5.6, 5.2], [5.6, 5.2]].forEach(function (pt) {
    var p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.35, 0.5), stoneMat);
    p.position.set(pt[0], 0.68, pt[1]); p.castShadow = true;
    var cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), goldMat);
    cap.position.set(pt[0], 1.38, pt[1]);
    var fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xff9a2a }));
    fl.position.set(pt[0], 1.72, pt[1]);
    var pl = new THREE.PointLight(0xff8a2a, 2.0, 12);
    pl.position.set(pt[0], 2.05, pt[1]);
    arenaGroup.add(p, cap, fl, pl);
    torchFlames.push(fl); torchLights.push(pl);
  });

  // Hero 3D Builder
  function buildHero3D(arch, cost, star, team) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);
    var armorM = makeMat(arch.armor, 0.3, 0.72);
    var trimM = makeMat(arch.trim, 0.22, 0.88);
    var glowM = new THREE.MeshBasicMaterial({ color: team === 1 ? 0xf43f5e : arch.col });
    var skinM = makeMat(0xf3cfb6, 0.55, 0.05);

    var baseRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 24), new THREE.MeshBasicMaterial({ color: team === 1 ? 0xf43f5e : (COST_COLS[cost] || arch.col), side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    baseRing.rotation.x = -Math.PI / 2; baseRing.position.y = 0.03;
    root.add(baseRing);

    var legGeo = new THREE.BoxGeometry(0.19, 0.46, 0.2);
    var legL = new THREE.Mesh(legGeo, armorM); legL.position.set(-0.14, 0.24, 0); legL.castShadow = true;
    var legR = new THREE.Mesh(legGeo, armorM); legR.position.set(0.14, 0.24, 0); legR.castShadow = true;
    body.add(legL, legR);

    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.22, 0.58, 6), armorM);
    torso.position.y = 0.74; torso.castShadow = true;
    body.add(torso);

    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowM);
    core.position.set(0, 0.8, 0.26); core.scale.set(1, 1, 0.4);
    body.add(core);

    var pGeo = new THREE.BoxGeometry(0.26, 0.2, 0.32);
    var pL = new THREE.Mesh(pGeo, trimM); pL.position.set(-0.39, 0.92, 0); pL.rotation.z = 0.25; pL.castShadow = true;
    var pR = new THREE.Mesh(pGeo, trimM); pR.position.set(0.39, 0.92, 0); pR.rotation.z = -0.25; pR.castShadow = true;
    body.add(pL, pR);

    var armL = new THREE.Group(); armL.position.set(-0.39, 0.85, 0);
    var armLM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.17), armorM); armLM.position.y = -0.18; armLM.castShadow = true;
    armL.add(armLM);
    var armR = new THREE.Group(); armR.position.set(0.39, 0.85, 0);
    var armRM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.17), armorM); armRM.position.y = -0.18; armRM.castShadow = true;
    armR.add(armRM);
    body.add(armL, armR);

    var head = new THREE.Group(); head.position.set(0, 1.24, 0);
    var helm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), arch.style === 'math' || arch.style === 'art' ? skinM : armorM);
    helm.castShadow = true;
    head.add(helm);
    var visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), glowM);
    visor.position.set(0, 0.02, 0.18);
    head.add(visor);
    body.add(head);

    var extras = [];
    if (arch.style === 'sci') {
      var f1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.11), trimM); f1.position.set(-0.13, 0.9, -0.25); f1.rotation.x = -0.3;
      var f2 = f1.clone(); f2.position.x = 0.13;
      body.add(f1, f2);
    } else if (arch.style === 'kor') {
      var cape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.05), makeMat(0x991b1b, 0.7, 0.1));
      cape.position.set(0, 0.66, -0.24); cape.rotation.x = 0.15;
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.04), glowM); blade.position.set(0, 0.15, 0.32); blade.rotation.x = Math.PI / 2.4;
      armR.add(blade); body.add(cape);
    } else if (arch.style === 'math') {
      var halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 6), glowM); halo.position.set(0, 1.24, -0.25);
      var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6), trimM); staff.position.set(0, -0.05, 0.14);
      var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowM); gem.position.set(0, 0.55, 0.14);
      armR.add(staff, gem); body.add(halo);
      extras.push({ mesh: halo, spin: 1.5 });
    } else if (arch.style === 'pe') {
      var fistL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.28), glowM); fistL.position.set(0, -0.34, 0.05); armL.add(fistL);
      var fistR = fistL.clone(); armR.add(fistR);
    } else if (arch.style === 'art') {
      var wGeo = new THREE.BoxGeometry(0.58, 0.12, 0.04);
      var wL = new THREE.Mesh(wGeo, glowM); wL.position.set(-0.46, 0.94, -0.22); wL.rotation.z = 0.45;
      var wR = new THREE.Mesh(wGeo, glowM); wR.position.set(0.46, 0.94, -0.22); wR.rotation.z = -0.45;
      body.add(wL, wR);
    } else if (arch.style === 'info') {
      for (var ci2 = 0; ci2 < 3; ci2++) {
        var cube = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), glowM);
        cube.position.set(Math.cos(ci2 * 2.1) * 0.58, 0.85 + ci2 * 0.12, Math.sin(ci2 * 2.1) * 0.58);
        body.add(cube); extras.push({ mesh: cube, orbit: ci2 * 2.1 });
      }
    }

    var starGroup = new THREE.Group(); starGroup.position.y = 1.82;
    for (var si = 0; si < star; si++) {
      var sc = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: star >= 3 ? 0xfde047 : star === 2 ? 0x38bdf8 : 0xcbd5e1 }));
      sc.position.set((si - (star - 1) / 2) * 0.24, 0, 0);
      starGroup.add(sc);
    }
    body.add(starGroup);

    var scl = star >= 3 ? 1.24 : star === 2 ? 1.1 : 0.96;
    root.scale.setScalar(scl);
    addInkOutlines(body);

    root.userData = { arch: arch, body: body, armL: armL, armR: armR, legL: legL, legR: legR, extras: extras, starGroup: starGroup, phase: Math.random() * 6.28, atkT: 0, castT: 0, hitT: 0, armorMat: armorM };
    return root;
  }

  // VFX + 2D Floating Popups
  var vfxList = [], projs = [], pops2d = [];
  function spawnFlare(pos, col, w, h, dur) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlare, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    sp.position.copy(pos); sp.scale.set(w || 5.5, h || 0.7, 1); scene.add(sp);
    vfxList.push({ mesh: sp, kind: 'flare', life: dur || 0.45, max: dur || 0.45, w: w || 5.5, h: h || 0.7 });
  }
  function spawnRing(pos, col, maxR, dur) {
    var m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 24), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.18, pos.z); scene.add(m);
    vfxList.push({ mesh: m, kind: 'ring', life: dur || 0.45, max: dur || 0.45, maxR: maxR || 2.5 });
  }
  function spawnPillar(pos, col, dur) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 7.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    m.position.set(pos.x, 3.8, pos.z); scene.add(m);
    vfxList.push({ mesh: m, kind: 'pillar', life: dur || 0.85, max: dur || 0.85 });
  }
  function spawnBurst(pos, col, n) {
    var g = new THREE.OctahedronGeometry(0.08, 0);
    for (var i = 0; i < (n || 14); i++) {
      var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : col, blending: THREE.AdditiveBlending, transparent: true }));
      m.position.copy(pos);
      var a = Math.random() * 6.283, spd = 2.2 + Math.random() * 4.2; scene.add(m);
      vfxList.push({ mesh: m, kind: 'part', vx: Math.cos(a) * spd, vy: 1.8 + Math.random() * 3.2, vz: Math.sin(a) * spd, life: 0.5 + Math.random() * 0.25, max: 0.75 });
    }
  }
  function addPop(pos, txt, col, big) {
    if (pops2d.length < 40) pops2d.push({ pos: pos.clone().add(new THREE.Vector3(0, 1.7, 0)), txt: txt, col: col || '#ffffff', life: big ? 0.95 : 0.65, max: big ? 0.95 : 0.65, big: !!big });
  }

  // Game State
  var ALL_SUBS = [], SUB_MAP = {}, G = null, sel = null, fight = null;
  var boardMeshes = new THREE.Group(); scene.add(boardMeshes);

  function toast(msg) {
    var el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function showBanner(won, eye, txt, sub) {
    var b = document.getElementById('banner');
    b.className = 'banner show' + (won ? '' : ' lose');
    document.getElementById('bEye').textContent = eye;
    document.getElementById('bTxt').textContent = txt;
    document.getElementById('bSub').textContent = sub;
    setTimeout(function () { b.classList.remove('show'); }, 2600);
  }

  function popCap() { return G ? G.lv : 3; }
  function costOf(s) { return COST_MAP[s.type] || 2; }
  function statsOf(name, star) {
    var s = SUB_MAP[name] || { group: '교양', type: '공통' }, c = costOf(s), m = star === 3 ? 3.2 : star === 2 ? 1.8 : 1;
    var arch = GROUP_ARCH[s.group] || GROUP_ARCH['교양'];
    return { hp: Math.round((480 + c * 150) * m), atk: Math.round((42 + c * 14) * m), range: arch.range, cost: c, group: s.group, skill: arch.skill };
  }
  function ownedCount(name) {
    var n = 0;
    G.board.forEach(function (u) { if (u.name === name && u.star === 1) n++; });
    G.bench.forEach(function (u) { if (u && u.name === name && u.star === 1) n++; });
    return n;
  }

  function rollShop() {
    var od = ODDS[Math.min(5, G.lv - 3)];
    G.shop = [];
    for (var i = 0; i < 5; i++) {
      var r = Math.random() * 100, acc = 0, want = 1;
      for (var c = 0; c < 5; c++) { acc += od[c]; if (r <= acc) { want = c + 1; break; } }
      var pool = ALL_SUBS.filter(function (s) { return costOf(s) === want; });
      if (!pool.length) pool = ALL_SUBS;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      G.shop.push({ name: pick.name, bought: false });
    }
  }

  function updateTileColors() {
    for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) {
      var tl = tileGrid[r][c];
      var isS = sel && sel.loc === 'board' && sel.r === r && sel.c === c;
      var isH = hoveredTile && hoveredTile.kind === 'board' && hoveredTile.r === r && hoveredTile.c === c && r >= 2;
      tl.material.color.setHex(isS ? 0xf59e0b : isH ? 0x38bdf8 : tl.userData.baseCol);
    }
    benchPads.forEach(function (pad, i) {
      var isS = sel && sel.loc === 'bench' && sel.idx === i;
      var isH = hoveredTile && hoveredTile.kind === 'bench' && hoveredTile.idx === i;
      pad.material.color.setHex(isS ? 0xf59e0b : isH ? 0x38bdf8 : pad.userData.baseCol);
    });
  }

  function rebuildBoardMeshes() {
    while (boardMeshes.children.length) boardMeshes.remove(boardMeshes.children[0]);
    if (fight) return;
    G.board.forEach(function (u) {
      var s = SUB_MAP[u.name] || { group: '교양', type: '공통' }, arch = GROUP_ARCH[s.group] || GROUP_ARCH['교양'];
      var m = buildHero3D(arch, costOf(s), u.star, 0), tp = tilePos(u.r, u.c);
      m.position.set(tp.x, 0.16, tp.z); m.rotation.y = Math.PI;
      m.userData.label = u.name; m.userData.star = u.star; m.userData.col = arch.hex;
      boardMeshes.add(m);
    });
    G.bench.forEach(function (u, i) {
      if (!u) return;
      var s = SUB_MAP[u.name] || { group: '교양', type: '공통' }, arch = GROUP_ARCH[s.group] || GROUP_ARCH['교양'];
      var m = buildHero3D(arch, costOf(s), u.star, 0), bp = benchPos(i);
      m.position.set(bp.x, 0.16, bp.z); m.rotation.y = Math.PI;
      m.userData.label = u.name; m.userData.star = u.star; m.userData.col = arch.hex;
      boardMeshes.add(m);
    });
    updateTileColors();
  }

  function checkMerges() {
    var merged = true;
    while (merged) {
      merged = false;
      var all = [];
      G.board.forEach(function (u, i) { all.push({ loc: 'board', idx: i, u: u }); });
      G.bench.forEach(function (u, i) { if (u) all.push({ loc: 'bench', idx: i, u: u }); });
      var grp = {};
      all.forEach(function (e) { if (e.u.star < 3) { var k = e.u.name + ':' + e.u.star; (grp[k] = grp[k] || []).push(e); } });
      var keys = Object.keys(grp);
      for (var i = 0; i < keys.length; i++) {
        var arr = grp[keys[i]];
        if (arr.length >= 3) {
          arr.sort(function (a, b) { return (a.loc === 'board' ? 0 : 1) - (b.loc === 'board' ? 0 : 1); });
          var keep = arr[0], rm1 = arr[1], rm2 = arr[2];
          keep.u.star++;
          [rm1, rm2].forEach(function (rm) {
            if (rm.loc === 'board') G.board.splice(G.board.indexOf(rm.u), 1);
            else G.bench[rm.idx] = null;
          });
          var p0 = keep.loc === 'board' ? tilePos(keep.u.r, keep.u.c) : benchPos(keep.idx);
          var pos = new THREE.Vector3(p0.x, 1.1, p0.z);
          spawnPillar(pos, keep.u.star >= 3 ? 0xfde047 : 0x38bdf8, 0.9);
          spawnFlare(pos, keep.u.star >= 3 ? 0xfde047 : 0x38bdf8, keep.u.star >= 3 ? 10 : 6, 1.2, 0.7);
          spawnBurst(pos, keep.u.star >= 3 ? 0xfde047 : 0x38bdf8, keep.u.star >= 3 ? 32 : 18);
          if (window.Sfx26) Sfx26.play(keep.u.star >= 3 ? 'merge3' : 'merge2');
          if (keep.u.star >= 3) showBanner(true, '★★★ 3-STAR AWAKENING', keep.u.name, '3성 각성 완료!');
          merged = true;
          break;
        }
      }
    }
  }

  function renderHud() {
    document.getElementById('hudRd').textContent = SEM_NAMES[G.sem] + ' · ' + (G.round + 1) + '/3';
    var rp = document.getElementById('rdPips');
    rp.innerHTML = [0, 1, 2].map(function (i) {
      return '<i class="' + (i < G.round ? 'done' : i === G.round ? 'cur' : '') + (i === 2 ? ' boss' : '') + '"></i>';
    }).join('');
    document.getElementById('hudHp').textContent = G.hp;
    document.getElementById('hudPop').textContent = G.board.length + '/' + popCap();
    var sk = document.getElementById('hudStreak');
    if (Math.abs(G.streak) >= 2) {
      sk.hidden = false;
      sk.className = 'stk-pill' + (G.streak < 0 ? ' lose' : '');
      sk.textContent = G.streak > 0 ? '🔥 ' + G.streak + '연승' : '💧 ' + (-G.streak) + '연패';
    } else sk.hidden = true;

    // Meta strip (Lv, XP bar, Gold, Interest pips, Odds)
    var need = XP_NEED[G.lv] || 1, intr = Math.min(5, Math.floor(G.gold / 10));
    document.getElementById('hudLv').textContent = 'Lv.' + G.lv;
    document.getElementById('xpFill').style.width = (G.lv >= 8 ? 100 : Math.min(100, G.xp / need * 100)) + '%';
    document.getElementById('xpTxt').textContent = G.lv >= 8 ? 'MAX' : G.xp + '/' + need;
    document.getElementById('hudGold').textContent = G.gold;
    document.getElementById('hudInt').textContent = '+' + intr;
    document.getElementById('intPips').innerHTML = [0, 1, 2, 3, 4].map(function (i) { return '<i' + (i < intr ? ' class="on"' : '') + '></i>'; }).join('');
    interestBowls.forEach(function (c, i) { c.visible = i < intr; });

    var od = ODDS[Math.min(5, G.lv - 3)];
    document.getElementById('oddsRow').innerHTML = od.map(function (v, i) {
      return v > 0 ? '<span class="odd" style="color:' + COST_HEX[i + 1] + '">' + (i + 1) + '코 ' + v + '%</span>' : '';
    }).join('');

    document.getElementById('btnXp').disabled = G.lv >= 8 || G.gold < 4 || G.over;
    document.getElementById('btnReroll').disabled = G.gold < 2 || G.over;
    document.getElementById('btnFight').disabled = !!fight || G.over;
    document.getElementById('btnAuto').disabled = !!fight || G.over;

    // Synergies
    var seen = {}, counts = {};
    G.board.forEach(function (u) {
      if (seen[u.name]) return; seen[u.name] = 1;
      var g = (SUB_MAP[u.name] || { group: '교양' }).group;
      counts[g] = (counts[g] || 0) + 1;
    });
    var synList = Object.keys(counts).map(function (g) {
      var a = GROUP_ARCH[g] || GROUP_ARCH['교양'], n = counts[g], on = n >= a.tiers[0], max = n >= a.tiers[a.tiers.length - 1];
      return { g: g, n: n, ico: a.ico, t: a.tiers.join('·'), on: on, max: max };
    }).sort(function (a, b) { return (b.max - a.max) || (b.on - a.on) || (b.n - a.n); });
    document.getElementById('synCnt').textContent = synList.filter(function (x) { return x.on; }).length + ' 활성';
    document.getElementById('synList').innerHTML = synList.length ? synList.map(function (x) {
      return '<div class="syn-i' + (x.max ? ' max' : x.on ? ' on' : '') + '"><span class="syn-l">' + x.ico + ' ' + x.g + '</span><span class="syn-r">' + x.n + '/' + x.t + '</span></div>';
    }).join('') : '<div class="syn-empty">필드에 유닛을 배치하면 교과 시너지가 활성화됩니다.</div>';

    // Unit Inspector
    var ud = document.getElementById('unitDock');
    var su = sel ? (sel.loc === 'board' ? G.board.find(function (u) { return u.r === sel.r && u.c === sel.c; }) : G.bench[sel.idx]) : null;
    if (su && !fight) {
      var st = statsOf(su.name, su.star), sv = Math.max(1, st.cost * (su.star === 3 ? 6 : su.star === 2 ? 3 : 1) - (su.star > 1 ? 1 : 0));
      ud.hidden = false;
      ud.innerHTML = '<div class="ud-top"><span class="ud-stars">' + '★'.repeat(su.star) + '</span><span style="font-size:11px;color:' + COST_HEX[st.cost] + ';font-weight:800">' + st.cost + '코스트</span></div>' +
        '<div class="ud-name">' + su.name + '</div><div class="ud-sub">' + st.group + ' · ✨ ' + st.skill + '</div>' +
        '<div class="ud-stats"><div><span>체력</span><b>' + st.hp + '</b></div><div><span>공격</span><b>' + st.atk + '</b></div><div><span>사거리</span><b>' + (st.range > 2 ? '원거리' : '근접') + '</b></div><div><span>판매</span><b>+' + sv + 'G</b></div></div>' +
        '<button id="btnSell" class="btn danger" type="button">💰 판매 (+' + sv + 'G)</button>';
      document.getElementById('btnSell').addEventListener('click', function () {
        if (fight) return;
        G.gold += sv;
        if (sel.loc === 'board') G.board.splice(G.board.indexOf(su), 1);
        else G.bench[sel.idx] = null;
        sel = null;
        if (window.Sfx26) Sfx26.play('sell');
        rebuildBoardMeshes(); renderHud();
      });
    } else {
      ud.hidden = true;
    }

    // Shop
    var sh = document.getElementById('shop'); sh.innerHTML = '';
    G.shop.forEach(function (sl) {
      var s = SUB_MAP[sl.name] || { group: '교양', type: '공통' }, c = costOf(s), arch = GROUP_ARCH[s.group] || GROUP_ARCH['교양'];
      var own = sl.bought ? 0 : ownedCount(sl.name);
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'card c' + c + (sl.bought ? ' bought' : own >= 2 ? ' pair2' : own === 1 ? ' pair' : '');
      b.innerHTML = '<div class="card-top"><span>' + arch.ico + ' ' + s.group + '</span><span class="card-cost">' + c + 'G</span></div>' +
        '<div class="card-name">' + sl.name + '</div>' +
        '<div class="card-bot"><span>' + arch.skill + '</span>' + (own >= 2 ? '<span class="card-pair-tag">합성 임박!</span>' : own === 1 ? '<span class="card-pair-tag">보유 1</span>' : '') + '</div>';
      b.addEventListener('click', function () {
        if (G.over || sl.bought || G.gold < c) { if (G.gold < c) toast('학점 골드가 부족해요'); return; }
        var empty = G.bench.indexOf(null);
        if (empty < 0 && own < 2) { toast('대기석이 가득 찼어요'); return; }
        G.gold -= c; sl.bought = true;
        if (empty >= 0) G.bench[empty] = { name: sl.name, star: 1 };
        else G.board.push({ name: sl.name, star: 1, r: 2, c: 0 });
        if (window.Sfx26) Sfx26.play('buy');
        checkMerges(); rebuildBoardMeshes(); renderHud();
      });
      sh.appendChild(b);
    });
  }

  function initGame() {
    G = { sem: 0, round: 0, hp: 100, gold: 10, lv: 3, xp: 0, streak: 0, board: [], bench: new Array(6).fill(null), shop: [], over: false };
    sel = null; fight = null; pops2d = [];
    rollShop();
    if (window.Sfx26) Sfx26.setMode('prep', false);
    rebuildBoardMeshes(); renderHud();
  }

  function startCombat() {
    if (fight || G.over) return;
    if (!G.board.length) {
      for (var bi2 = 0; bi2 < G.bench.length && G.board.length < popCap(); bi2++) {
        if (G.bench[bi2]) { G.board.push({ name: G.bench[bi2].name, star: G.bench[bi2].star, r: 2, c: G.board.length % 6 }); G.bench[bi2] = null; }
      }
      if (!G.board.length) { toast('상점에서 과목을 구매해 배치하세요!'); return; }
    }
    sel = null; pops2d = [];
    while (boardMeshes.children.length) boardMeshes.remove(boardMeshes.children[0]);
    var units = [];
    G.board.forEach(function (u) {
      var s = SUB_MAP[u.name] || { group: '교양', type: '공통' }, arch = GROUP_ARCH[s.group] || GROUP_ARCH['교양'], st = statsOf(u.name, u.star);
      var m = buildHero3D(arch, st.cost, u.star, 0), tp = tilePos(u.r, u.c);
      m.position.set(tp.x, 0.16, tp.z); m.rotation.y = Math.PI;
      boardMeshes.add(m);
      units.push({ name: u.name, star: u.star, mesh: m, arch: arch, team: 0, hp: st.hp, maxHp: st.hp, trailHp: st.hp, atk: st.atk, range: st.range, mana: 25, cd: 0.4, alive: true });
    });
    var cnt = Math.min(6, POP_CAPS[G.sem] + (G.round === 2 ? 1 : 0));
    for (var i = 0; i < cnt; i++) {
      var pick = ALL_SUBS[(G.sem * 11 + G.round * 5 + i * 7) % ALL_SUBS.length];
      var arch2 = GROUP_ARCH[pick.group] || GROUP_ARCH['교양'], star2 = G.sem >= 2 && G.round === 2 && i < 2 ? 2 : 1, st2 = statsOf(pick.name, star2);
      var m2 = buildHero3D(arch2, st2.cost, star2, 1), tp2 = tilePos(i >= 3 ? 0 : 1, i % 6);
      m2.position.set(tp2.x, 0.16, tp2.z);
      boardMeshes.add(m2);
      units.push({ name: pick.name, star: star2, mesh: m2, arch: arch2, team: 1, hp: st2.hp, maxHp: st2.hp, trailHp: st2.hp, atk: st2.atk, range: st2.range, mana: 15, cd: 0.5, alive: true });
    }
    fight = { units: units, done: false, endT: 0 };
    if (window.Sfx26) { Sfx26.setMode('combat', G.round === 2); Sfx26.play('portal'); }
    renderHud();
  }

  function finishCombat(won, surv) {
    fight.done = true; fight.endT = 2.4;
    if (window.Sfx26) Sfx26.play(won ? 'win' : 'lose');
    spawnFlare(new THREE.Vector3(0, 1.5, 0), won ? 0xfde047 : 0xf43f5e, 12, 1.5, 0.9);
    showBanner(won, won ? 'ROUND VICTORY' : 'ROUND DEFEAT', won ? 'VICTORY' : 'DEFEAT', won ? '생존 ' + surv + '명 · +1G' : '다음 라운드에 반격!');
    if (won) { G.gold += 1; G.streak = G.streak >= 0 ? G.streak + 1 : 1; }
    else { G.streak = G.streak <= 0 ? G.streak - 1 : -1; G.hp = Math.max(0, G.hp - (4 + surv * 2)); }
  }

  function nextRound() {
    fight = null; pops2d = []; projs.forEach(function (p) { scene.remove(p.mesh); }); projs = [];
    if (G.hp <= 0) { G.over = true; showBanner(false, 'GAME OVER', 'DEFEAT', '새 게임으로 다시 도전하세요'); renderHud(); return; }
    if (G.round < 2) G.round++;
    else if (G.sem < 5) { G.sem++; G.round = 0; }
    else { G.over = true; showBanner(true, 'GRADUATION', 'CHAMPION', '오송고 6학기 졸업 우승!'); renderHud(); return; }
    var stkG = Math.abs(G.streak) >= 5 ? 3 : Math.abs(G.streak) === 4 ? 2 : Math.abs(G.streak) >= 2 ? 1 : 0;
    G.gold += 5 + Math.min(5, Math.floor(G.gold / 10)) + stkG;
    G.xp += 2; while (G.lv < 8 && G.xp >= XP_NEED[G.lv]) { G.xp -= XP_NEED[G.lv]; G.lv++; }
    rollShop();
    if (window.Sfx26) Sfx26.setMode('prep', false);
    rebuildBoardMeshes(); renderHud();
  }

  // Fixed Quarter-View Camera + Raycaster Hover & Click Placement
  var camYaw = 0, camPitch = 0.72, camDist = window.innerWidth < 720 ? 16.8 : 14.2, shakeAmt = 0;
  var ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

  canvas.addEventListener('pointermove', function (e) {
    if (fight || !G || G.over) { if (hoveredTile) { hoveredTile = null; updateTileColors(); } return; }
    var rect = canvas.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ptr, camera);
    var hits = ray.intersectObjects(pickMeshes, false);
    var next = hits.length ? hits[0].object.userData : null;
    if (next !== hoveredTile) { hoveredTile = next; updateTileColors(); }
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (fight || !G || G.over) return;
    var rect = canvas.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ptr, camera);
    var hits = ray.intersectObjects(pickMeshes, false);
    if (!hits.length) { if (sel) { sel = null; rebuildBoardMeshes(); renderHud(); } return; }
    var ud = hits[0].object.userData;
    if (ud.kind === 'board' && ud.r < 2) { toast('아래쪽 2줄(파란 타일)에만 배치할 수 있어요'); return; }
    var uAt = ud.kind === 'board' ? G.board.find(function (u) { return u.r === ud.r && u.c === ud.c; }) : G.bench[ud.idx];
    if (!sel) {
      if (uAt) { sel = ud.kind === 'board' ? { loc: 'board', r: ud.r, c: ud.c } : { loc: 'bench', idx: ud.idx }; rebuildBoardMeshes(); renderHud(); }
    } else {
      var uFrom = sel.loc === 'board' ? G.board.find(function (u) { return u.r === sel.r && u.c === sel.c; }) : G.bench[sel.idx];
      if (uFrom && !(sel.loc === ud.kind && (ud.kind === 'bench' ? sel.idx === ud.idx : sel.r === ud.r && sel.c === ud.c))) {
        if (ud.kind === 'board') {
          if (uAt) {
            if (sel.loc === 'board') { uAt.r = sel.r; uAt.c = sel.c; uFrom.r = ud.r; uFrom.c = ud.c; }
            else { G.bench[sel.idx] = uAt; G.board[G.board.indexOf(uAt)] = uFrom; uFrom.r = ud.r; uFrom.c = ud.c; }
          } else if (sel.loc === 'board' || G.board.length < popCap()) {
            if (sel.loc === 'bench') { G.bench[sel.idx] = null; G.board.push(uFrom); }
            uFrom.r = ud.r; uFrom.c = ud.c;
          } else { toast('필드 인원이 가득 찼어요 (레벨업 필요)'); sel = null; rebuildBoardMeshes(); renderHud(); return; }
        } else {
          if (sel.loc === 'bench') { G.bench[sel.idx] = uAt; G.bench[ud.idx] = uFrom; }
          else if (uAt) { G.board[G.board.indexOf(uFrom)] = uAt; uAt.r = sel.r; uAt.c = sel.c; G.bench[ud.idx] = uFrom; }
          else { G.board.splice(G.board.indexOf(uFrom), 1); G.bench[ud.idx] = uFrom; }
        }
        if (window.Sfx26) Sfx26.play('place');
      }
      sel = null; rebuildBoardMeshes(); renderHud();
    }
  });

  // Buttons
  var lightIdx = 0;
  document.getElementById('btnReroll').addEventListener('click', function () {
    if (G.over || G.gold < 2) return;
    G.gold -= 2; rollShop(); if (window.Sfx26) Sfx26.play('reroll'); renderHud();
  });
  document.getElementById('btnXp').addEventListener('click', function () {
    if (G.over || G.lv >= 8 || G.gold < 4) return;
    G.gold -= 4; G.xp += 4; while (G.lv < 8 && G.xp >= XP_NEED[G.lv]) { G.xp -= XP_NEED[G.lv]; G.lv++; }
    if (window.Sfx26) Sfx26.play('xp'); renderHud();
  });
  document.getElementById('btnAuto').addEventListener('click', function () {
    if (fight || G.over) return;
    for (var bi2 = 0; bi2 < G.bench.length && G.board.length < popCap(); bi2++) {
      if (!G.bench[bi2]) continue;
      for (var r = 2; r < 4; r++) {
        for (var c = 0; c < 6; c++) {
          if (!G.board.some(function (u) { return u.r === r && u.c === c; })) {
            G.board.push({ name: G.bench[bi2].name, star: G.bench[bi2].star, r: r, c: c });
            G.bench[bi2] = null; r = 9; break;
          }
        }
      }
    }
    if (window.Sfx26) Sfx26.play('place'); rebuildBoardMeshes(); renderHud();
  });
  document.getElementById('btnFight').addEventListener('click', startCombat);
  document.getElementById('btnNew').addEventListener('click', initGame);
  document.getElementById('btnToon').addEventListener('click', function () {
    toonMode = !toonMode;
    this.textContent = toonMode ? '🎨 카툰 2.5D' : '✨ 리얼 3D';
    this.classList.toggle('on', toonMode);
    if (!fight) rebuildBoardMeshes();
  });
  document.getElementById('btnLight').addEventListener('click', function () {
    lightIdx = (lightIdx + 1) % LIGHT_PRESETS.length;
    var lp = LIGHT_PRESETS[lightIdx]; this.textContent = lp.name;
    if (skyDome.material.map) skyDome.material.map.dispose();
    skyDome.material.map = makeSkyTex(lp); skyDome.material.needsUpdate = true;
    seaMat.color.setHex(lp.sea);
    scene.fog.color.setHex(lp.fog);
    hemi.color.setHex(lp.hemiSky); hemi.groundColor.setHex(lp.hemiGnd);
    keyLight.color.setHex(lp.key); keyLight.intensity = lp.keyInt;
    rimLight.color.setHex(lp.rim); rimLight.intensity = lp.rimInt;
    torchLights.forEach(function (pl) { pl.color.setHex(lp.torch); });
    torchFlames.forEach(function (fl) { fl.material.color.setHex(lp.torch); });
    foliageMats.forEach(function (fm) { fm.color.setHex(lp.foliage); });
  });
  var bm = document.getElementById('btnMute');
  if (bm && window.Sfx26) {
    bm.textContent = Sfx26.isMuted() ? '🔇' : '🔊';
    bm.addEventListener('click', function () { var m = Sfx26.toggle(); this.textContent = m ? '🔇' : '🔊'; });
  }

  // 2D Projected Floating Unit HUD (HP/Mana bars, Nameplates, Damage Popups)
  var projVec = new THREE.Vector3();
  function toScreen(pos) {
    projVec.copy(pos).project(camera);
    return { x: (projVec.x * 0.5 + 0.5) * window.innerWidth, y: (-projVec.y * 0.5 + 0.5) * window.innerHeight };
  }
  function draw2dHud(dt) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (ui2d.width !== w || ui2d.height !== h) { ui2d.width = w; ui2d.height = h; }
    uctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    uctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (!fight) {
      boardMeshes.children.forEach(function (m) {
        if (!m.userData || !m.userData.label) return;
        var s = toScreen(m.position.clone().add(new THREE.Vector3(0, 2.15, 0)));
        var txt = (m.userData.star > 1 ? '★'.repeat(m.userData.star) + ' ' : '') + m.userData.label;
        uctx.font = '800 11px system-ui,sans-serif'; uctx.textAlign = 'center'; uctx.textBaseline = 'middle';
        var tw = uctx.measureText(txt).width + 12;
        uctx.fillStyle = 'rgba(10,14,26,0.82)';
        uctx.beginPath(); uctx.roundRect(s.x - tw / 2, s.y - 10, tw, 20, 6); uctx.fill();
        uctx.strokeStyle = m.userData.col || '#38bdf8'; uctx.lineWidth = 1; uctx.stroke();
        uctx.fillStyle = '#f8fafc'; uctx.fillText(txt, s.x, s.y);
      });
    } else {
      fight.units.forEach(function (u) {
        if (!u.alive) return;
        u.trailHp += (u.hp - u.trailHp) * Math.min(1, dt * 6);
        var s = toScreen(u.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)));
        var bw = 54, bx = s.x - bw / 2, by = s.y;
        uctx.fillStyle = 'rgba(10,14,26,0.88)'; uctx.fillRect(bx - 1, by - 1, bw + 2, 11);
        uctx.fillStyle = '#fecaca'; uctx.fillRect(bx, by, bw * Math.max(0, u.trailHp / u.maxHp), 6);
        uctx.fillStyle = u.team === 0 ? '#22c55e' : '#f43f5e'; uctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 6);
        uctx.fillStyle = '#38bdf8'; uctx.fillRect(bx, by + 7, bw * Math.min(1, u.mana / 100), 3);
        uctx.font = '800 10px system-ui,sans-serif'; uctx.textAlign = 'center'; uctx.textBaseline = 'bottom';
        uctx.strokeStyle = '#070a14'; uctx.lineWidth = 3;
        var nm = (u.star > 1 ? '★'.repeat(u.star) : '') + u.name;
        uctx.strokeText(nm, s.x, by - 2);
        uctx.fillStyle = u.team === 0 ? '#f8fafc' : '#fda4af'; uctx.fillText(nm, s.x, by - 2);
      });
    }

    for (var i = pops2d.length - 1; i >= 0; i--) {
      var p = pops2d[i]; p.life -= dt;
      if (p.life <= 0) { pops2d.splice(i, 1); continue; }
      p.pos.y += dt * 1.1;
      var q = toScreen(p.pos);
      uctx.save();
      uctx.globalAlpha = Math.min(1, p.life * 2);
      uctx.font = (p.big ? '900 16px' : '800 13px') + ' system-ui,sans-serif';
      uctx.textAlign = 'center'; uctx.textBaseline = 'middle';
      uctx.lineWidth = 4; uctx.strokeStyle = '#070a14'; uctx.strokeText(p.txt, q.x, q.y);
      uctx.fillStyle = p.col; uctx.fillText(p.txt, q.x, q.y);
      uctx.restore();
    }
  }

  // Main Loop
  var lastT = performance.now();
  function animateActor(mesh, dt, t, walking) {
    var ud = mesh.userData;
    ud.body.position.y = Math.sin(t * (walking ? 11 : 3) + ud.phase) * (walking ? 0.08 : 0.03);
    if (walking) {
      var sw = Math.sin(t * 11 + ud.phase) * 0.55;
      ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw;
      ud.armL.rotation.x = -sw * 0.6; ud.armR.rotation.x = sw * 0.6;
    } else {
      ud.legL.rotation.x *= 0.85; ud.legR.rotation.x *= 0.85;
      ud.armL.rotation.x = Math.sin(t * 2.5 + ud.phase) * 0.08;
      ud.armR.rotation.x = -Math.sin(t * 2.5 + ud.phase) * 0.08;
    }
    if (ud.atkT > 0) { ud.atkT = Math.max(0, ud.atkT - dt); ud.armR.rotation.x = -Math.sin((1 - ud.atkT / 0.25) * Math.PI) * 1.45; }
    if (ud.castT > 0) { ud.castT = Math.max(0, ud.castT - dt); ud.armL.rotation.x = -1.6; ud.armR.rotation.x = -1.6; }
    if (ud.hitT > 0) {
      ud.hitT = Math.max(0, ud.hitT - dt);
      ud.armorMat.emissive.setHex(ud.hitT > 0 ? 0xffffff : 0x000000);
      ud.armorMat.emissiveIntensity = ud.hitT > 0 ? 0.55 : 0;
    }
    ud.starGroup.rotation.y += dt * 1.8;
    ud.extras.forEach(function (ex) {
      if (ex.spin) ex.mesh.rotation.z += dt * ex.spin;
      if (ex.orbit !== undefined) { ex.orbit += dt * 2.4; ex.mesh.position.x = Math.cos(ex.orbit) * 0.58; ex.mesh.position.z = Math.sin(ex.orbit) * 0.58; }
    });
  }

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    var t = now / 1000;

    // Background Vista Animation
    seaPlane.position.y = -4.6 + Math.sin(t * 0.9) * 0.14;
    bgIslands.forEach(function (isl) { isl.position.y = isl.userData.baseY + Math.sin(t * 0.8 + isl.userData.ph) * 0.28; });
    bgClouds.forEach(function (cl) {
      cl.userData.ang += cl.userData.spd * dt;
      cl.position.x = Math.cos(cl.userData.ang) * cl.userData.rad;
      cl.position.z = Math.sin(cl.userData.ang) * cl.userData.rad - 4;
      cl.lookAt(0, cl.position.y, 0);
    });
    embers.forEach(function (em) {
      em.position.y += em.userData.vy * dt;
      em.position.x += Math.sin(t * 1.4 + em.userData.ph) * 0.14 * dt;
      if (em.position.y > 6.5) em.position.y = -1.2;
    });
    torchLights.forEach(function (pl, i) { pl.intensity = 1.9 + Math.sin(t * 9 + i * 1.7) * 0.4; torchFlames[i].rotation.y += dt * 3; });

    if (!fight) {
      boardMeshes.children.forEach(function (m) { if (m.userData && m.userData.body) animateActor(m, dt, t, false); });
    } else if (fight.done) {
      fight.endT -= dt;
      if (fight.endT <= 0) nextRound();
    } else {
      var t0 = fight.units.filter(function (a) { return a.alive && a.team === 0; });
      var t1 = fight.units.filter(function (a) { return a.alive && a.team === 1; });
      if (!t0.length || !t1.length) {
        finishCombat(t0.length > 0, (t0.length > 0 ? t0 : t1).length);
      } else {
        fight.units.forEach(function (a) {
          if (!a.alive) return;
          var foes = a.team === 0 ? t1 : t0, best = foes[0], bd = 999;
          foes.forEach(function (f) { var d = a.mesh.position.distanceTo(f.mesh.position); if (d < bd) { bd = d; best = f; } });
          if (!best) return;
          var dx = best.mesh.position.x - a.mesh.position.x, dz = best.mesh.position.z - a.mesh.position.z;
          a.mesh.rotation.y = Math.atan2(dx, dz);
          if (bd > a.range) {
            a.mesh.position.x += (dx / bd) * 1.85 * dt; a.mesh.position.z += (dz / bd) * 1.85 * dt;
            animateActor(a.mesh, dt, t, true);
          } else {
            animateActor(a.mesh, dt, t, false);
            a.cd -= dt;
            if (a.cd <= 0) {
              a.cd = 0.85; a.mesh.userData.atkT = 0.25; a.mana += 35;
              if (a.mana >= 100) {
                a.mana = 0; a.mesh.userData.castT = 0.45;
                var dmgS = Math.round(a.atk * 1.8);
                spawnFlare(a.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0)), a.arch.col, 6.0, 0.75, 0.42);
                spawnRing(best.mesh.position, a.arch.col, 2.3, 0.4);
                spawnBurst(best.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)), a.arch.col, 14);
                best.hp -= dmgS; best.mesh.userData.hitT = 0.16; shakeAmt = Math.max(shakeAmt, 0.12);
                addPop(a.mesh.position, '✨ ' + a.arch.skill, a.arch.hex, true);
                addPop(best.mesh.position, '💥 ' + dmgS, '#fde047', true);
                if (window.Sfx26) Sfx26.play('skill');
              } else if (a.range > 2) {
                var pm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: a.arch.col }));
                pm.position.copy(a.mesh.position).add(new THREE.Vector3(0, 0.9, 0));
                scene.add(pm); projs.push({ mesh: pm, tgt: best, col: a.arch.col, dmg: a.atk });
              } else {
                best.hp -= a.atk; best.mesh.userData.hitT = 0.12;
                spawnBurst(best.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)), a.arch.col, 5);
                addPop(best.mesh.position, String(a.atk), '#ffffff', false);
                if (window.Sfx26) Sfx26.play('hit');
              }
              if (best.hp <= 0 && best.alive) {
                best.alive = false; best.mesh.visible = false;
                spawnBurst(best.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xffffff, 18);
                if (window.Sfx26) Sfx26.play('ko');
              }
            }
          }
        });
      }
      for (var pi = projs.length - 1; pi >= 0; pi--) {
        var pr = projs[pi];
        if (!pr.tgt.alive) { scene.remove(pr.mesh); projs.splice(pi, 1); continue; }
        var tp = pr.tgt.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
        var d = pr.mesh.position.distanceTo(tp);
        if (d < 0.35) {
          pr.tgt.hp -= pr.dmg; pr.tgt.mesh.userData.hitT = 0.12;
          spawnBurst(tp, pr.col, 7);
          addPop(pr.tgt.mesh.position, String(pr.dmg), '#ffffff', false);
          if (pr.tgt.hp <= 0 && pr.tgt.alive) { pr.tgt.alive = false; pr.tgt.mesh.visible = false; spawnBurst(tp, 0xffffff, 18); if (window.Sfx26) Sfx26.play('ko'); }
          scene.remove(pr.mesh); projs.splice(pi, 1);
        } else pr.mesh.position.lerp(tp, Math.min(1, dt * 11 / Math.max(0.2, d)));
      }
    }

    for (var vi = vfxList.length - 1; vi >= 0; vi--) {
      var v = vfxList[vi]; v.life -= dt;
      if (v.life <= 0) { scene.remove(v.mesh); vfxList.splice(vi, 1); continue; }
      var p = 1 - v.life / v.max;
      if (v.kind === 'flare') { v.mesh.scale.set(v.w * (0.4 + 0.8 * Math.min(1, p * 3)), v.h * (1.2 - 0.8 * p), 1); v.mesh.material.opacity = 1 - p; }
      else if (v.kind === 'ring') { var s = 0.3 + p * v.maxR; v.mesh.scale.set(s, s, 1); v.mesh.material.opacity = (1 - p) * 0.9; }
      else if (v.kind === 'pillar') { v.mesh.scale.x = 1 - p * 0.5; v.mesh.scale.z = 1 - p * 0.5; v.mesh.material.opacity = (1 - p) * 0.85; }
      else if (v.kind === 'part') { v.vy -= 9 * dt; v.mesh.position.x += v.vx * dt; v.mesh.position.y += v.vy * dt; v.mesh.position.z += v.vz * dt; v.mesh.scale.setScalar(1 - p * 0.7); v.mesh.material.opacity = 1 - p; }
    }

    if (shakeAmt > 0) shakeAmt = Math.max(0, shakeAmt - dt * 1.1);
    var sx = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0, sy = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
    camera.position.set(
      Math.sin(camYaw) * Math.cos(camPitch) * camDist + sx,
      0.5 + Math.sin(camPitch) * camDist + sy,
      0.5 + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(0, 0.35, 0.55);
    renderer.render(scene, camera);
    draw2dHud(dt);
  }

  window.addEventListener('resize', function () {
    camDist = window.innerWidth < 720 ? 16.8 : 14.2;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  fetch('/game/subjects.json').then(function (r) { return r.json(); }).then(function (data) {
    ALL_SUBS = (data.subjects || []).filter(function (s) { return !/\d+$/.test(s.name) || s.type !== '공통'; });
    ALL_SUBS.forEach(function (s) { SUB_MAP[s.name] = s; });
    initGame();
    requestAnimationFrame(tick);
  });
})();
