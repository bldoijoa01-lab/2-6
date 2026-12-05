(function () {
  'use strict';

  var HEROES = [
    { id: 'sci', ico: '🔬', name: '과학 · 나노 슈트', sub: '나노테크 아머', col: 0x38bdf8, armor: 0xb91c1c, trim: 0xfbbf24, desc: '아크 리액터와 리펄서 건틀릿을 장착한 스타일라이즈드 나노 슈트 영웅입니다.' },
    { id: 'kor', ico: '📖', name: '국어 · 서술형 나이트', sub: '대검 기사', col: 0xfb7185, armor: 0x1e293b, trim: 0xf59e0b, desc: '각진 중갑 견갑과 붉은 망토, 룬 대검을 휘두르는 근접 전사입니다.' },
    { id: 'math', ico: '📐', name: '수학 · 아크메이지', sub: '기하학 마법사', col: 0x60a5fa, armor: 0x1e1b4b, trim: 0x38bdf8, desc: '부유하는 정팔면체 후광과 크리스탈 스태프를 다루는 원거리 마법사입니다.' },
    { id: 'pe', ico: '⚽', name: '체육 · 스트라이커', sub: '부스터 건틀릿', col: 0xf97316, armor: 0x27272a, trim: 0xf97316, desc: '고출력 에너지 건틀릿과 추진 부츠로 적진에 돌진하는 뱅가드입니다.' },
    { id: 'art', ico: '🎨', name: '예술 · 하모니 발키리', sub: '프리즘 날개', col: 0xf472b6, armor: 0xf1f5f9, trim: 0xf472b6, desc: '빛나는 에너지 날개와 프리즘 랜스로 아군을 치유하는 발키리입니다.' },
    { id: 'info', ico: '💻', name: '정보 · 사이버 해커', sub: '홀로그램 큐브', col: 0x2dd4bf, armor: 0x0f172a, trim: 0x2dd4bf, desc: '궤도를 도는 데이터 큐브와 홀로그램 바이저로 연쇄 타격을 가합니다.' }
  ];

  var LIGHT_PRESETS = [
    { name: '🌅 황혼 조명', bg: 0x160c18, fog: 0x1c101c, hemiSky: 0xffb37a, hemiGnd: 0x2a1830, key: 0xffc878, keyInt: 2.2, rim: 0x38bdf8, rimInt: 1.5, torch: 0xff8a2a },
    { name: '🌃 사이버 네온', bg: 0x070a1e, fog: 0x090d26, hemiSky: 0x60a5fa, hemiGnd: 0x1e1b4b, key: 0x7dd3fc, keyInt: 1.9, rim: 0xf472b6, rimInt: 1.8, torch: 0x2dd4bf },
    { name: '☀️ 황금 아레나', bg: 0x121828, fog: 0x162033, hemiSky: 0xfef3c7, hemiGnd: 0x334155, key: 0xfffbeb, keyInt: 2.4, rim: 0xfbbf24, rimInt: 1.4, torch: 0xfbbf24 }
  ];

  var canvas = document.getElementById('gl');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(LIGHT_PRESETS[0].bg);
  scene.fog = new THREE.FogExp2(LIGHT_PRESETS[0].fog, 0.026);

  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);

  // Lights
  var hemi = new THREE.HemisphereLight(0xffb37a, 0x2a1830, 0.85);
  scene.add(hemi);
  var keyLight = new THREE.DirectionalLight(0xffc878, 2.2);
  keyLight.position.set(8, 14, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -10; keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10; keyLight.shadow.camera.bottom = -10;
  scene.add(keyLight);
  var rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
  rimLight.position.set(-9, 7, -8);
  scene.add(rimLight);

  // Procedural glow & anamorphic flare textures
  function mkTex(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }
  var texGlow = mkTex(128, 128, function (c, w, h) {
    var g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  var texFlare = mkTex(256, 32, function (c, w, h) {
    var hg = c.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    hg.addColorStop(0.5, 'rgba(255,255,255,1)'); hg.addColorStop(0.7, 'rgba(255,255,255,0.5)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hg; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    var vg = c.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(0.42, 'rgba(255,255,255,0.8)');
    vg.addColorStop(0.5, 'rgba(255,255,255,1)'); vg.addColorStop(0.58, 'rgba(255,255,255,0.8)'); vg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);
  });

  // Floating 3D Arena Island
  var arenaGroup = new THREE.Group();
  scene.add(arenaGroup);
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0x33303d, roughness: 0.85, metalness: 0.15 });
  var topMat = new THREE.MeshStandardMaterial({ color: 0x24283b, roughness: 0.72, metalness: 0.25 });
  var goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.85 });

  var base = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.8, 9.6), stoneMat);
  base.position.y = -0.42; base.receiveShadow = true;
  arenaGroup.add(base);

  var cliff = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 3.2, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x221f2b, roughness: 0.92, metalness: 0.1 }));
  cliff.position.y = -1.9; cliff.rotation.y = Math.PI / 8;
  arenaGroup.add(cliff);

  var trim = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.18, 10.0), goldMat);
  trim.position.y = -0.06;
  arenaGroup.add(trim);

  var board = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 8.8), topMat);
  board.position.y = 0.02; board.receiveShadow = true;
  arenaGroup.add(board);

  // Hexagonal / Bevelled Combat Tiles (4 rows x 6 cols)
  var tileGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.08, 6);
  var tileMatA = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.35 });
  var tileMatB = new THREE.MeshStandardMaterial({ color: 0x263248, roughness: 0.6, metalness: 0.35 });
  for (var r = 0; r < 4; r++) {
    for (var c = 0; c < 6; c++) {
      var tx = (c - 2.5) * 1.55 + (r % 2 ? 0.38 : -0.38);
      var tz = (r - 1.5) * 1.65;
      var tl = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? tileMatA : tileMatB);
      tl.position.set(tx, 0.11, tz);
      tl.receiveShadow = true;
      arenaGroup.add(tl);
    }
  }

  // Center glowing divider line
  var divLine = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }));
  divLine.position.y = 0.12;
  arenaGroup.add(divLine);

  // 4 Corner Torches with dynamic PointLights
  var torchLights = [], torchFlames = [];
  [[-5.5, -4.4], [5.5, -4.4], [-5.5, 4.4], [5.5, 4.4]].forEach(function (pt) {
    var p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), stoneMat);
    p.position.set(pt[0], 0.65, pt[1]); p.castShadow = true;
    arenaGroup.add(p);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.65), goldMat);
    cap.position.set(pt[0], 1.32, pt[1]);
    arenaGroup.add(cap);
    var fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xff9a2a }));
    fl.position.set(pt[0], 1.65, pt[1]);
    arenaGroup.add(fl);
    torchFlames.push(fl);
    var pl = new THREE.PointLight(0xff8a2a, 2.2, 11);
    pl.position.set(pt[0], 2.0, pt[1]);
    arenaGroup.add(pl);
    torchLights.push(pl);
  });

  // Ambient floating 3D embers
  var emberGeo = new THREE.OctahedronGeometry(0.06, 0);
  var emberMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.75 });
  var embers = [];
  for (var ei = 0; ei < 45; ei++) {
    var em = new THREE.Mesh(emberGeo, emberMat);
    em.position.set((Math.random() - 0.5) * 16, Math.random() * 6, (Math.random() - 0.5) * 14);
    em.userData = { vy: 0.35 + Math.random() * 0.6, ph: Math.random() * 6.28 };
    scene.add(em);
    embers.push(em);
  }

  // 3-band stepped Toon gradient map for 2.5D Cel-Shading mode
  var toonGrad = (function () {
    var d = new Uint8Array([85, 85, 85, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return t;
  })();
  var toonMode = false;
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
      ol.scale.setScalar(1.08);
      o.add(ol);
    });
  }

  // Stylized Hero-Shooter 3D Character Builder
  function buildHero3D(hero, team) {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);

    var armorM = makeMat(hero.armor, 0.3, 0.72);
    var trimM = makeMat(hero.trim, 0.22, 0.88);
    var glowM = new THREE.MeshBasicMaterial({ color: team === 1 ? 0xf43f5e : hero.col });
    var skinM = makeMat(0xf3cfb6, 0.55, 0.05);

    // Base shadow/team ring
    var ringGeo = new THREE.RingGeometry(0.46, 0.56, 24);
    var baseRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: team === 1 ? 0xf43f5e : hero.col, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
    baseRing.rotation.x = -Math.PI / 2; baseRing.position.y = 0.03;
    root.add(baseRing);

    // Legs
    var legGeo = new THREE.BoxGeometry(0.2, 0.48, 0.22);
    var legL = new THREE.Mesh(legGeo, armorM); legL.position.set(-0.15, 0.25, 0); legL.castShadow = true;
    var legR = new THREE.Mesh(legGeo, armorM); legR.position.set(0.15, 0.25, 0); legR.castShadow = true;
    body.add(legL, legR);

    // Torso (chunky stylized V-taper armor)
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.62, 6), armorM);
    torso.position.y = 0.78; torso.castShadow = true;
    body.add(torso);

    // Chest armor trim / core
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowM);
    core.position.set(0, 0.85, 0.28); core.scale.set(1, 1, 0.4);
    body.add(core);

    // Layered bevelled pauldrons (shoulders)
    var pauldronGeo = new THREE.BoxGeometry(0.28, 0.22, 0.34);
    var pL = new THREE.Mesh(pauldronGeo, trimM); pL.position.set(-0.42, 0.98, 0); pL.rotation.z = 0.25; pL.castShadow = true;
    var pR = new THREE.Mesh(pauldronGeo, trimM); pR.position.set(0.42, 0.98, 0); pR.rotation.z = -0.25; pR.castShadow = true;
    body.add(pL, pR);

    // Arms
    var armL = new THREE.Group(); armL.position.set(-0.42, 0.9, 0);
    var armLM = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.44, 0.18), armorM); armLM.position.y = -0.2; armLM.castShadow = true;
    armL.add(armLM);
    var armR = new THREE.Group(); armR.position.set(0.42, 0.9, 0);
    var armRM = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.44, 0.18), armorM); armRM.position.y = -0.2; armRM.castShadow = true;
    armR.add(armRM);
    body.add(armL, armR);

    // Head + Helmet / Visor
    var head = new THREE.Group(); head.position.set(0, 1.32, 0);
    var helm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), hero.id === 'math' || hero.id === 'art' ? skinM : armorM);
    helm.castShadow = true;
    head.add(helm);
    var visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.06), glowM);
    visor.position.set(0, 0.02, 0.19);
    head.add(visor);
    body.add(head);

    // Hero-specific signature 3D gear
    var extras = [];
    if (hero.id === 'sci') {
      var f1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), trimM); f1.position.set(-0.14, 0.96, -0.28); f1.rotation.x = -0.3;
      var f2 = f1.clone(); f2.position.x = 0.14;
      var gL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.24), trimM); gL.position.set(0, -0.38, 0.04); armL.add(gL);
      var gR = gL.clone(); armR.add(gR);
      body.add(f1, f2);
    } else if (hero.id === 'kor') {
      var cape = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.06), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 }));
      cape.position.set(0, 0.7, -0.26); cape.rotation.x = 0.16;
      var crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.36), trimM); crest.position.set(0, 0.24, 0); head.add(crest);
      var sword = new THREE.Group(); sword.position.set(0, -0.38, 0.12); sword.rotation.x = Math.PI / 2.3;
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.04), glowM); blade.position.y = 0.48;
      var hilt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.08), trimM);
      sword.add(blade, hilt); armR.add(sword);
      body.add(cape);
    } else if (hero.id === 'math') {
      var halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 6), glowM);
      halo.position.set(0, 1.32, -0.28);
      var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), trimM); staff.position.set(0, -0.1, 0.14);
      var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowM); gem.position.set(0, 0.58, 0.14);
      armR.add(staff, gem); body.add(halo);
      extras.push({ mesh: halo, spin: 1.5 });
    } else if (hero.id === 'pe') {
      var fistL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), glowM); fistL.position.set(0, -0.38, 0.06); armL.add(fistL);
      var fistR = fistL.clone(); armR.add(fistR);
      var hair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 5), trimM); hair.position.set(0, 0.3, -0.02); head.add(hair);
    } else if (hero.id === 'art') {
      var wGeo = new THREE.BoxGeometry(0.65, 0.14, 0.04);
      var wL = new THREE.Mesh(wGeo, glowM); wL.position.set(-0.5, 1.0, -0.25); wL.rotation.z = 0.45;
      var wR = new THREE.Mesh(wGeo, glowM); wR.position.set(0.5, 1.0, -0.25); wR.rotation.z = -0.45;
      var lance = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.1, 4), trimM); lance.position.set(0, -0.2, 0.35); lance.rotation.x = Math.PI / 2;
      armR.add(lance); body.add(wL, wR);
    } else if (hero.id === 'info') {
      for (var ci = 0; ci < 3; ci++) {
        var cube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), glowM);
        cube.position.set(Math.cos(ci * 2.1) * 0.65, 0.9 + ci * 0.15, Math.sin(ci * 2.1) * 0.65);
        body.add(cube);
        extras.push({ mesh: cube, orbit: ci * 2.1 });
      }
    }

    // 3-star orbiting golden crown crystals (hidden until 3-star)
    var starGroup = new THREE.Group(); starGroup.position.y = 1.95; starGroup.visible = false;
    for (var si = 0; si < 3; si++) {
      var sc = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      var sa = si * (Math.PI * 2 / 3);
      sc.position.set(Math.cos(sa) * 0.38, 0, Math.sin(sa) * 0.38);
      starGroup.add(sc);
    }
    body.add(starGroup);
    addInkOutlines(body);

    root.userData = {
      hero: hero, body: body, armL: armL, armR: armR, legL: legL, legR: legR, head: head,
      starGroup: starGroup, baseRing: baseRing, extras: extras, phase: Math.random() * 6.28,
      atkT: 0, castT: 0, hitT: 0, armorMat: armorM
    };
    return root;
  }

  // 3D VFX Pool
  var vfxList = [], projs = [];
  function spawnFlare3D(pos, col, w, h, dur) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlare, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    sp.position.copy(pos);
    sp.scale.set(w || 5.5, h || 0.7, 1);
    scene.add(sp);
    vfxList.push({ mesh: sp, kind: 'flare', life: dur || 0.45, max: dur || 0.45, w: w || 5.5, h: h || 0.7 });
  }
  function spawnRing3D(pos, col, maxR, dur) {
    var m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 28), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, 0.16, pos.z);
    scene.add(m);
    vfxList.push({ mesh: m, kind: 'ring', life: dur || 0.45, max: dur || 0.45, maxR: maxR || 2.5 });
  }
  function spawnPillar3D(pos, col, dur) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 8, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    m.position.set(pos.x, 4.0, pos.z);
    scene.add(m);
    vfxList.push({ mesh: m, kind: 'pillar', life: dur || 0.85, max: dur || 0.85 });
  }
  function spawnBurst3D(pos, col, n) {
    var g = new THREE.OctahedronGeometry(0.09, 0);
    for (var i = 0; i < (n || 16); i++) {
      var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : col, blending: THREE.AdditiveBlending, transparent: true }));
      m.position.copy(pos);
      var a = Math.random() * 6.283, spd = 2.5 + Math.random() * 4.5;
      scene.add(m);
      vfxList.push({ mesh: m, kind: 'part', vx: Math.cos(a) * spd, vy: 2.0 + Math.random() * 3.5, vz: Math.sin(a) * spd, life: 0.55 + Math.random() * 0.3, max: 0.85 });
    }
  }

  // Orbit Camera & Cinematic Tweening
  var camYaw = 0, camPitch = 0.62, camDist = 11.5;
  var targetYaw = 0, targetPitch = 0.62, targetDist = 11.5, targetLook = new THREE.Vector3(0, 0.9, 0);
  var curLook = new THREE.Vector3(0, 0.9, 0), shakeAmt = 0, cinT = 0;

  var dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    targetYaw -= (e.clientX - lastX) * 0.008;
    targetPitch = Math.max(0.22, Math.min(1.3, targetPitch + (e.clientY - lastY) * 0.006));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('wheel', function (e) {
    targetDist = Math.max(4.5, Math.min(20, targetDist + e.deltaY * 0.01));
  }, { passive: true });

  // State: Showcase vs 3v3 Battle
  var mode = 'showcase', selHeroIdx = 0, showcaseMesh = null, actors = [], lightIdx = 0;

  function clearActors() {
    if (showcaseMesh) { scene.remove(showcaseMesh); showcaseMesh = null; }
    actors.forEach(function (a) { scene.remove(a.mesh); });
    actors = [];
    projs.forEach(function (p) { scene.remove(p.mesh); });
    projs = [];
  }

  function showBanner(won, eye, txt, sub) {
    var b = document.getElementById('banner');
    b.className = 'banner show' + (won ? '' : ' lose');
    document.getElementById('bEye').textContent = eye;
    document.getElementById('bTxt').textContent = txt;
    document.getElementById('bSub').textContent = sub;
    setTimeout(function () { b.classList.remove('show'); }, 2800);
  }

  function spawnShowcase(idx) {
    mode = 'showcase';
    selHeroIdx = idx;
    clearActors();
    var h = HEROES[idx];
    showcaseMesh = buildHero3D(h, 0);
    showcaseMesh.position.set(0, 0.14, 0);
    scene.add(showcaseMesh);
    document.getElementById('infoTitle').textContent = h.ico + ' ' + h.name;
    document.getElementById('infoDesc').textContent = h.desc;
    Array.prototype.forEach.call(document.getElementById('roster').children, function (el, i) {
      el.classList.toggle('sel', i === idx);
    });
    targetLook.set(0, 0.9, 0);
    targetDist = 6.2; targetPitch = 0.44;
  }

  function startBattleDemo() {
    mode = 'battle';
    clearActors();
    document.getElementById('banner').classList.remove('show');
    targetLook.set(0, 0.6, 0);
    targetYaw = 0; targetPitch = 0.68; targetDist = 13.5;

    var blueIdxs = [selHeroIdx, (selHeroIdx + 1) % 6, (selHeroIdx + 2) % 6];
    var redIdxs = [(selHeroIdx + 3) % 6, (selHeroIdx + 4) % 6, (selHeroIdx + 5) % 6];

    blueIdxs.forEach(function (hi, i) {
      var h = HEROES[hi], m = buildHero3D(h, 0);
      m.position.set((i - 1) * 2.4, 0.14, 2.3);
      m.rotation.y = Math.PI;
      scene.add(m);
      actors.push({ mesh: m, hero: h, team: 0, hp: 100, maxHp: 100, cd: 0.4 + i * 0.2, mana: 30, alive: true, range: hi === 2 || hi === 5 ? 3.8 : 1.5 });
    });
    redIdxs.forEach(function (hi, i) {
      var h = HEROES[hi], m = buildHero3D(h, 1);
      m.position.set((i - 1) * 2.4, 0.14, -2.3);
      scene.add(m);
      actors.push({ mesh: m, hero: h, team: 1, hp: 95, maxHp: 95, cd: 0.5 + i * 0.2, mana: 20, alive: true, range: hi === 2 || hi === 5 ? 3.8 : 1.5 });
    });
  }

  // UI Roster & Controls
  var rosterEl = document.getElementById('roster');
  HEROES.forEach(function (h, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hero' + (i === 0 ? ' sel' : '');
    b.innerHTML = '<span style="font-size:20px">' + h.ico + '</span><b>' + h.name.split(' · ')[0] + '</b><small>' + h.sub + '</small>';
    b.addEventListener('click', function () { spawnShowcase(i); });
    rosterEl.appendChild(b);
  });

  document.getElementById('btnSkill').addEventListener('click', function () {
    var target = mode === 'showcase' ? showcaseMesh : actors.find(function (a) { return a.alive && a.team === 0; }).mesh;
    if (!target) return;
    var ud = target.userData;
    ud.castT = 0.6;
    var p = target.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    spawnFlare3D(p, ud.hero.col, 8.5, 1.1, 0.55);
    spawnFlare3D(p, 0xffffff, 5.0, 0.4, 0.4);
    spawnRing3D(target.position, ud.hero.col, 3.6, 0.55);
    spawnBurst3D(p, ud.hero.col, 24);
    shakeAmt = 0.25;
    if (mode === 'showcase') { cinT = 0.7; targetDist = 4.9; targetPitch = 0.36; }
  });

  document.getElementById('btnStar3').addEventListener('click', function () {
    var target = mode === 'showcase' ? showcaseMesh : actors.find(function (a) { return a.alive && a.team === 0; }).mesh;
    if (!target) return;
    target.userData.starGroup.visible = true;
    target.scale.setScalar(1.22);
    var p = target.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    spawnPillar3D(target.position, 0xfde047, 0.95);
    spawnFlare3D(p, 0xfde047, 11.0, 1.4, 0.75);
    spawnFlare3D(p, 0xffffff, 7.0, 0.5, 0.55);
    spawnRing3D(target.position, 0xfde047, 4.4, 0.65);
    spawnBurst3D(p, 0xfde047, 34);
    shakeAmt = 0.35;
    showBanner(true, '★★★ 3-STAR AWAKENING', udName(target), '3성 각성 · 능력치 대폭 상승!');
  });
  function udName(m) { return m && m.userData && m.userData.hero ? m.userData.hero.name.split(' · ')[1] : '3-STAR'; }

  document.getElementById('btnBattle').addEventListener('click', startBattleDemo);
  document.getElementById('btnToon').addEventListener('click', function () {
    toonMode = !toonMode;
    this.textContent = toonMode ? '🎨 카툰 2.5D: ON' : '🎨 카툰 2.5D: OFF';
    this.classList.toggle('on', toonMode);
    if (mode === 'showcase') spawnShowcase(selHeroIdx);
    else startBattleDemo();
  });
  document.getElementById('btnCam').addEventListener('click', function () {
    targetYaw = 0;
    targetPitch = mode === 'showcase' ? 0.44 : 0.68;
    targetDist = mode === 'showcase' ? 6.2 : 13.5;
    targetLook.set(0, mode === 'showcase' ? 0.9 : 0.6, 0);
  });
  document.getElementById('btnLight').addEventListener('click', function () {
    lightIdx = (lightIdx + 1) % LIGHT_PRESETS.length;
    var lp = LIGHT_PRESETS[lightIdx];
    this.textContent = lp.name;
    scene.background.setHex(lp.bg);
    scene.fog.color.setHex(lp.fog);
    hemi.color.setHex(lp.hemiSky); hemi.groundColor.setHex(lp.hemiGnd);
    keyLight.color.setHex(lp.key); keyLight.intensity = lp.keyInt;
    rimLight.color.setHex(lp.rim); rimLight.intensity = lp.rimInt;
    torchLights.forEach(function (pl) { pl.color.setHex(lp.torch); });
    torchFlames.forEach(function (fl) { fl.material.color.setHex(lp.torch); });
  });

  // Main Render & Simulation Loop
  var lastT = performance.now(), battleDone = false;
  function animateActor(mesh, dt, t, walking) {
    var ud = mesh.userData;
    var bob = Math.sin(t * (walking ? 11 : 3) + ud.phase) * (walking ? 0.08 : 0.03);
    ud.body.position.y = bob;
    if (walking) {
      var sw = Math.sin(t * 11 + ud.phase) * 0.55;
      ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw;
      ud.armL.rotation.x = -sw * 0.6; ud.armR.rotation.x = sw * 0.6;
    } else {
      ud.legL.rotation.x *= 0.85; ud.legR.rotation.x *= 0.85;
      ud.armL.rotation.x = Math.sin(t * 2.5 + ud.phase) * 0.08;
      ud.armR.rotation.x = -Math.sin(t * 2.5 + ud.phase) * 0.08;
    }
    if (ud.atkT > 0) {
      ud.atkT = Math.max(0, ud.atkT - dt);
      var ap = Math.sin((1 - ud.atkT / 0.25) * Math.PI);
      ud.armR.rotation.x = -ap * 1.45;
    }
    if (ud.castT > 0) {
      ud.castT = Math.max(0, ud.castT - dt);
      ud.armL.rotation.x = -1.6; ud.armR.rotation.x = -1.6;
    }
    if (ud.hitT > 0) {
      ud.hitT = Math.max(0, ud.hitT - dt);
      ud.armorMat.emissive.setHex(ud.hitT > 0 ? 0xffffff : 0x000000);
      ud.armorMat.emissiveIntensity = ud.hitT > 0 ? 0.55 : 0;
    }
    if (ud.starGroup.visible) ud.starGroup.rotation.y += dt * 2.2;
    ud.extras.forEach(function (ex) {
      if (ex.spin) ex.mesh.rotation.z += dt * ex.spin;
      if (ex.orbit !== undefined) {
        ex.orbit += dt * 2.4;
        ex.mesh.position.x = Math.cos(ex.orbit) * 0.65;
        ex.mesh.position.z = Math.sin(ex.orbit) * 0.65;
      }
    });
  }

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    var t = now / 1000;

    // Torches & embers
    torchLights.forEach(function (pl, i) {
      pl.intensity = 2.0 + Math.sin(t * 9 + i * 1.7) * 0.45 + Math.sin(t * 17 + i) * 0.2;
      torchFlames[i].scale.y = 1 + Math.sin(t * 12 + i) * 0.22;
      torchFlames[i].rotation.y += dt * 3;
    });
    embers.forEach(function (em) {
      em.position.y += em.userData.vy * dt;
      em.position.x += Math.sin(t * 1.5 + em.userData.ph) * 0.15 * dt;
      if (em.position.y > 6.5) em.position.y = -0.5;
    });

    // Showcase or Battle simulation
    if (mode === 'showcase' && showcaseMesh) {
      if (!dragging) showcaseMesh.rotation.y += dt * 0.35;
      animateActor(showcaseMesh, dt, t, false);
      if (cinT > 0) { cinT -= dt; if (cinT <= 0) { targetDist = 6.2; targetPitch = 0.44; } }
    } else if (mode === 'battle') {
      var t0 = actors.filter(function (a) { return a.alive && a.team === 0; });
      var t1 = actors.filter(function (a) { return a.alive && a.team === 1; });
      if ((!t0.length || !t1.length) && !battleDone) {
        battleDone = true;
        var won = t0.length > 0;
        showBanner(won, won ? 'ROUND VICTORY' : 'ROUND DEFEAT', won ? 'VICTORY' : 'DEFEAT', won ? '3D 데모 팀 승리!' : '아군 전멸');
        spawnFlare3D(new THREE.Vector3(0, 1.5, 0), won ? 0xfde047 : 0xf43f5e, 12, 1.5, 0.9);
      } else if (t0.length && t1.length) {
        battleDone = false;
        actors.forEach(function (a) {
          if (!a.alive) return;
          var foes = a.team === 0 ? t1 : t0;
          var best = foes[0], bd = 999;
          foes.forEach(function (f) { var d = a.mesh.position.distanceTo(f.mesh.position); if (d < bd) { bd = d; best = f; } });
          if (!best) return;
          var dx = best.mesh.position.x - a.mesh.position.x, dz = best.mesh.position.z - a.mesh.position.z;
          a.mesh.rotation.y = Math.atan2(dx, dz);
          if (bd > a.range) {
            a.mesh.position.x += (dx / bd) * 1.9 * dt;
            a.mesh.position.z += (dz / bd) * 1.9 * dt;
            animateActor(a.mesh, dt, t, true);
          } else {
            animateActor(a.mesh, dt, t, false);
            a.cd -= dt;
            if (a.cd <= 0) {
              a.cd = 0.85;
              a.mesh.userData.atkT = 0.25;
              a.mana += 35;
              if (a.mana >= 100) {
                a.mana = 0; a.mesh.userData.castT = 0.45;
                var p = a.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
                spawnFlare3D(p, a.hero.col, 6.0, 0.8, 0.45);
                spawnRing3D(best.mesh.position, a.hero.col, 2.4, 0.4);
                spawnBurst3D(best.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)), a.hero.col, 14);
                best.hp -= 28; best.mesh.userData.hitT = 0.16; shakeAmt = Math.max(shakeAmt, 0.14);
              } else if (a.range > 2) {
                var pm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: a.hero.col }));
                pm.position.copy(a.mesh.position).add(new THREE.Vector3(0, 0.9, 0));
                scene.add(pm);
                projs.push({ mesh: pm, tgt: best, col: a.hero.col, dmg: 14 });
              } else {
                best.hp -= 15; best.mesh.userData.hitT = 0.12;
                spawnBurst3D(best.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)), a.hero.col, 6);
              }
              if (best.hp <= 0 && best.alive) {
                best.alive = false; best.mesh.visible = false;
                spawnBurst3D(best.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xffffff, 22);
                spawnRing3D(best.mesh.position, 0xffffff, 2.2, 0.45);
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
          spawnBurst3D(tp, pr.col, 8);
          if (pr.tgt.hp <= 0 && pr.tgt.alive) { pr.tgt.alive = false; pr.tgt.mesh.visible = false; spawnBurst3D(tp, 0xffffff, 20); }
          scene.remove(pr.mesh); projs.splice(pi, 1);
        } else {
          pr.mesh.position.lerp(tp, Math.min(1, dt * 11 / Math.max(0.2, d)));
        }
      }
    }

    // VFX update
    for (var vi = vfxList.length - 1; vi >= 0; vi--) {
      var v = vfxList[vi];
      v.life -= dt;
      if (v.life <= 0) { scene.remove(v.mesh); vfxList.splice(vi, 1); continue; }
      var p = 1 - v.life / v.max;
      if (v.kind === 'flare') {
        v.mesh.scale.set(v.w * (0.4 + 0.8 * Math.min(1, p * 3)), v.h * (1.2 - 0.8 * p), 1);
        v.mesh.material.opacity = 1 - p;
      } else if (v.kind === 'ring') {
        var s = 0.3 + p * v.maxR;
        v.mesh.scale.set(s, s, 1);
        v.mesh.material.opacity = (1 - p) * 0.9;
      } else if (v.kind === 'pillar') {
        v.mesh.scale.x = 1 - p * 0.5; v.mesh.scale.z = 1 - p * 0.5;
        v.mesh.material.opacity = (1 - p) * 0.85;
      } else if (v.kind === 'part') {
        v.vy -= 9 * dt;
        v.mesh.position.x += v.vx * dt; v.mesh.position.y += v.vy * dt; v.mesh.position.z += v.vz * dt;
        v.mesh.scale.setScalar(1 - p * 0.7);
        v.mesh.material.opacity = 1 - p;
      }
    }

    // Camera smooth update
    camYaw += (targetYaw - camYaw) * Math.min(1, dt * 8);
    camPitch += (targetPitch - camPitch) * Math.min(1, dt * 8);
    camDist += (targetDist - camDist) * Math.min(1, dt * 8);
    curLook.lerp(targetLook, Math.min(1, dt * 8));
    if (shakeAmt > 0) shakeAmt = Math.max(0, shakeAmt - dt * 1.1);
    var sx = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
    var sy = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
    camera.position.set(
      curLook.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist + sx,
      curLook.y + Math.sin(camPitch) * camDist + sy,
      curLook.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(curLook);
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  spawnShowcase(0);
  requestAnimationFrame(tick);
})();
