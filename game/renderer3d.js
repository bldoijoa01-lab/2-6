(function () {
  'use strict';

  var canvas = document.getElementById('gl');
  var ui2d = document.getElementById('ui2d');
  var uctx = ui2d ? ui2d.getContext('2d') : null;
  if (!canvas || !window.THREE) return;

  // ── 도트 3D: 장면을 작은 해상도로 그린 뒤(최근접 확대) 색 단계 줄이기·디더·외곽선 후처리 ──
  var PX = 3;   // 도트 한 칸 = 화면 PX픽셀. 해상도에 맞춰 자동(?px=N 으로 고정 가능)
  function pickPx() {
    var m = /[?&]px=(\d)/.exec(location.search); return m ? Math.max(1, +m[1]) : 2;   // 기본은 2x 3D 도트/복셀. ?px=1 고해상도, ?px=3~4 더 굵은 도트
  }
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var pixRT = null, pixScene = null, pixCam = null, pixMat = null;
  var PIX_FS = [
    'uniform sampler2D tC; uniform sampler2D tD; uniform vec2 res; uniform float near; uniform float far; uniform float lv; uniform float expo;',
    'varying vec2 vUv;',
    'float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }',
    'vec3 aces(vec3 x){ x *= expo; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
    'float bayer(vec2 p){ vec2 q = mod(floor(p), 4.0); float i = q.x + q.y * 4.0;',
    '  return (mod(i * 5.0 + floor(i / 4.0) * 3.0, 16.0) + 0.5) / 16.0; }',
    'void main(){',
    '  vec2 px = 1.0 / res;',
    '  vec3 c = texture2D(tC, vUv).rgb;',
    '  float d0 = lin(texture2D(tD, vUv).r);',
    '  float e = 0.0;',
    '  vec2 o[4]; o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0); o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);',
    '  for (int i = 0; i < 4; i++) { float dn = lin(texture2D(tD, vUv + o[i]).r); float t = 0.045 * d0 + 0.05; if (dn - d0 > t) e = 1.0; }',
    '  vec3 col = aces(c);',
    '  float g = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(g), col, 1.12);',
    '  float b = bayer(gl_FragCoord.xy) - 0.5;',
    '  col = floor(col * lv + 0.5 + b * 0.55) / lv;',
    '  col = mix(col, col * vec3(0.28, 0.26, 0.34), e * 0.85);',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');
  function setupPix(w, h) {
    PX = pickPx();
    if (PX <= 1) {   // 일반 렌더
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h);
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
      if (pixRT) { pixRT.dispose(); pixRT = null; }
      return;
    }
    renderer.toneMapping = THREE.NoToneMapping;
    var rw = Math.max(64, Math.floor(w / PX)), rh = Math.max(64, Math.floor(h / PX));
    renderer.setPixelRatio(1 / PX);
    renderer.setSize(w, h);
    var dt = new THREE.DepthTexture(rw, rh);
    if (pixRT) pixRT.dispose();
    pixRT = new THREE.WebGLRenderTarget(rw, rh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: dt });
    if (!pixMat) {
      pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      pixScene = new THREE.Scene();
      pixMat = new THREE.ShaderMaterial({
        uniforms: { tC: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(rw, rh) }, near: { value: 0.1 }, far: { value: 180 }, lv: { value: 9 }, expo: { value: 1.12 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: PIX_FS, depthTest: false, depthWrite: false
      });
      pixScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixMat));
    }
    pixMat.uniforms.tC.value = pixRT.texture; pixMat.uniforms.tD.value = dt; pixMat.uniforms.res.value.set(rw, rh);
  }
  window.__setPx = function (n) { try { history.replaceState(null, '', location.pathname + '?px=' + n); } catch (e) {} resize(); };

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 180);
  camera.position.set(0, 9.4, 10.6);
  camera.lookAt(0, 0, 0.9);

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

  // ---------- 디테일용 절차적 텍스처 / 도우미 ----------
  var RS = 20261205;
  function rnd() { RS = (RS * 1664525 + 1013904223) >>> 0; return RS / 4294967296; }
  function mkTex(size, paint, rx, ry) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'); paint(g, size);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || rx || 1);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; return t;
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
  var texStone = mkTex(256, function (g, s) {   // 타일: 거친 돌/모래결
    g.fillStyle = gray(236); g.fillRect(0, 0, s, s);
    blotches(g, s, 18, 0.1); grain(g, s, 1400, 205, 255, 2, 0.3); cracks(g, s, 2);
  }, 0.95, 0.95);
  var texRock = mkTex(256, function (g, s) {    // 절벽: 지층 + 균열
    g.fillStyle = gray(225); g.fillRect(0, 0, s, s);
    for (var y = 0; y < s; y += 10 + (rnd() * 14 | 0)) { g.fillStyle = gray(150 + rnd() * 90, 0.18); g.fillRect(0, y, s, 2 + rnd() * 4); }
    blotches(g, s, 18, 0.16); grain(g, s, 900, 150, 255, 3, 0.3); cracks(g, s, 6);
  }, 3, 2);
  var texBrick = mkTex(32, function (g, s) {   // 갑판: 32x32 굵은 도트 벽돌 패턴
    g.fillStyle = gray(95); g.fillRect(0, 0, s, s);
    for (var r = 0; r < 4; r++) {
      var bh = 8, bw = 16, off = (r % 2) * 8;
      for (var c = -1; c < 3; c++) {
        g.fillStyle = gray(195 + ((r + c) % 2) * 28); g.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, bh - 2);
        g.fillStyle = gray(255, 0.35); g.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, 1);
      }
    }
  }, 4, 4);
  var texTileDot = mkTex(16, function (g, s) {   // 타일: 16x16 도트 픽셀 스톤 타일 (외곽선+베벨+리벳+중앙 다이아)
    g.fillStyle = gray(228); g.fillRect(0, 0, s, s);
    g.fillStyle = gray(145); g.fillRect(0, 0, s, 1); g.fillRect(0, s - 1, s, 1); g.fillRect(0, 0, 1, s); g.fillRect(s - 1, 0, 1, s);
    g.fillStyle = gray(255, 0.45); g.fillRect(1, 1, s - 2, 1); g.fillRect(1, 1, 1, s - 2);
    g.fillStyle = gray(170, 0.45); g.fillRect(1, s - 2, s - 2, 1); g.fillRect(s - 2, 1, 1, s - 2);
    [[3, 4], [11, 3], [5, 11], [12, 10], [8, 4]].forEach(function (p) { g.fillStyle = gray(205); g.fillRect(p[0], p[1], 2, 2); });
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(function (p) { g.fillStyle = gray(175); g.fillRect(p[0], p[1], 1, 1); });
    g.fillStyle = gray(245, 0.55); g.fillRect(7, 6, 2, 4); g.fillRect(6, 7, 4, 2);
  }, 1, 1);
  var texBenchDot = mkTex(16, function (g, s) {  // 대기석: 16x16 도트 받침대
    g.fillStyle = gray(195); g.fillRect(0, 0, s, s);
    g.fillStyle = gray(125); g.fillRect(0, 0, s, 1); g.fillRect(0, s - 1, s, 1); g.fillRect(0, 0, 1, s); g.fillRect(s - 1, 0, 1, s);
    g.fillStyle = gray(255, 0.4); g.fillRect(2, 2, s - 4, 1); g.fillRect(2, 2, 1, s - 4);
    g.fillStyle = gray(235); g.fillRect(6, 6, 4, 4);
    g.fillStyle = gray(255); g.fillRect(7, 7, 2, 2);
  }, 1, 1);
  var texSea = mkTex(256, function (g, s) {     // 바다: 잔물결 하이라이트
    g.fillStyle = gray(150); g.fillRect(0, 0, s, s);
    for (var i = 0; i < 160; i++) {
      var x = rnd() * s, y = rnd() * s, w = 6 + rnd() * 22;
      g.strokeStyle = gray(255, 0.25 + rnd() * 0.3); g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2 - rnd() * 3, x + w, y); g.stroke();
    }
    blotches(g, s, 14, 0.18);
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

  function voxRock(sz) {   // 계단식 상자 바위
    var g = new THREE.Group();
    [[1, 0.5, 1, 0, 0], [0.7, 0.45, 0.7, 0.08, 0.45], [0.4, 0.4, 0.4, -0.05, 0.85]].forEach(function (b) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(b[0] * sz, b[1] * sz, b[2] * sz), cliffMat); m.position.set(b[3] * sz, b[4] * sz * 0.8, 0); g.add(m);
    });
    g.rotation.y = rnd() * 3; return g;
  }
  var seaMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].sea, roughness: 0.32, metalness: 0.72, map: texSea });
  var seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -7.5;
  scene.add(seaPlane);

  // Distant floating islands & clouds
  var distIslands = [];
  var cliffMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].cliff, roughness: 0.95, flatShading: true, map: texRock, bumpMap: texRock, bumpScale: 0.5 });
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
    scene.add(g);
    distIslands.push(g);
  });

  var clouds = [];
  var cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.68, flatShading: true });
  for (var ci = 0; ci < 8; ci++) {
    var cg = new THREE.Group();
    for (var pi = 0; pi < 3; pi++) {
      var sz = pi === 1 ? 1.9 : 1.3;
      var puff = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.2, sz * 0.65, sz * 0.9), cloudMat);
      puff.position.set((pi - 1) * 1.05, pi === 1 ? 0.25 : 0, 0);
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
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0x2a3250, roughness: 0.8, metalness: 0.15, flatShading: true, map: texBrick });
  var trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.38, metalness: 0.85 });

  var deckMesh = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 11.4), stoneMat);
  deckMesh.position.set(0, -0.21, 0.4);
  deckMesh.receiveShadow = true;
  islandGroup.add(deckMesh);

  // 절벽 밑동: 울퉁불퉁한 2단 바위 + 고드름 바위 + 떠다니는 파편
  var underRock = new THREE.Mesh(jitter(new THREE.CylinderGeometry(5.5, 1.3, 3.6, 12, 5), 0.7), cliffMat);
  underRock.position.set(0, -2.2, 0.4);
  islandGroup.add(underRock);
  // ── 아레나 주변 대지: 보드 밖에도 땅·나무·바위가 이어져 입체감을 줌 ──
  underRock.scale.set(2.5, 1.15, 2.3);
  var groundMat = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].foliage, roughness: 0.95, flatShading: true, map: texStone });
  var plaza = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 25), groundMat);
  plaza.position.set(0, -0.46, 0.2); plaza.receiveShadow = true; islandGroup.add(plaza);
  var plazaEdge = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.16, 25.4), trimGoldMat);
  plazaEdge.position.set(0, -0.24, 0.2); islandGroup.add(plazaEdge);
  var trunkM2 = new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.95, flatShading: true });
  function ringPos() {   // 갑판 바깥 땅 위 임의 위치
    for (var t = 0; t < 40; t++) {
      var x = (rnd() - 0.5) * 28, z = (rnd() - 0.5) * 23.5 + 0.2;
      if (Math.abs(x) < 6.9 && z > -6.4 && z < 7.4) continue;
      if (z > 8.2) continue;
      return [x, z];
    }
    return [12, 0];
  }
  var NT_ = 46, trunkIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.8, 0.2), trunkM2, NT_);
  var t1IM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.5, 1), foliageMat, NT_), t2IM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.5, 0.72), foliageMat, NT_), t3IM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.45, 0.4), foliageMat, NT_);
  for (var tr = 0; tr < NT_; tr++) {
    var tp = ringPos(), ts = 0.55 + rnd() * 0.6, ty = -0.2;
    putInst(trunkIM, tr, tp[0], ty + 0.4 * ts, tp[1], ts, ts, ts, 0, 0, 0);
    putInst(t1IM, tr, tp[0], ty + 0.95 * ts, tp[1], ts, ts, ts, 0, 0, 0);
    putInst(t2IM, tr, tp[0], ty + 1.42 * ts, tp[1], ts, ts, ts, 0, 0, 0);
    putInst(t3IM, tr, tp[0], ty + 1.86 * ts, tp[1], ts, ts, ts, 0, 0, 0);
  }
  [trunkIM, t1IM, t2IM, t3IM].forEach(function (im) { im.castShadow = false; islandGroup.add(im); });
  var NR_ = 26, rockA = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 0.9), cliffMat, NR_), rockB = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.5, 0.55), cliffMat, NR_);
  for (var rr = 0; rr < NR_; rr++) { var rp = ringPos(), rs = 0.5 + rnd() * 0.9; putInst(rockA, rr, rp[0], -0.2 + 0.3 * rs, rp[1], rs, rs, rs, 0, rnd() * 3, 0); putInst(rockB, rr, rp[0] + 0.25 * rs, -0.2 + 0.85 * rs, rp[1] + 0.1, rs, rs, rs, 0, rnd() * 3, 0); }
  islandGroup.add(rockA); islandGroup.add(rockB);
  // 바깥 모서리 망루
  [[-12.2, -10], [12.2, -10], [-12.2, 10.4], [12.2, 10.4]].forEach(function (p) {
    var tw = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.4, 1.6), stoneMat); tw.position.set(p[0], 1.4, p[1]); islandGroup.add(tw);
    var tc = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 2.1), trimGoldMat); tc.position.set(p[0], 3.2, p[1]); islandGroup.add(tc);
    [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(function (o) { var m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), stoneMat); m.position.set(p[0] + o[0], 3.6, p[1] + o[1]); islandGroup.add(m); });
  });
  var underLow = new THREE.Mesh(jitter(new THREE.ConeGeometry(1.7, 2.6, 7, 3), 0.5), cliffMat);
  underLow.rotation.x = Math.PI; underLow.position.set(0.3, -5.1, 0.4);
  islandGroup.add(underLow);
  for (var sti = 0; sti < 9; sti++) {
    var sa = sti / 9 * 6.283 + rnd() * 0.4, sr = 2.2 + rnd() * 2.2, sh = 0.8 + rnd() * 1.5;
    var st = new THREE.Mesh(jitter(new THREE.ConeGeometry(0.28 + rnd() * 0.22, sh, 5, 1), 0.12), cliffMat);
    st.rotation.x = Math.PI; st.position.set(Math.cos(sa) * sr, -1.5 - sh * 0.45 - rnd() * 0.6, 0.4 + Math.sin(sa) * sr);
    islandGroup.add(st);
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
  islandGroup.add(rimMesh);

  // ── 전장 중앙 경계 룬띠 + 양옆 석조 아치 포탈 + 화로/등불 + 앞쪽 계단 ──
  var midLine = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.03, 0.08), trimGoldMat);
  midLine.position.set(0, 0.095, 0.0);
  islandGroup.add(midLine);
  [-5.95, 5.95].forEach(function (ax) {
    var sgn = ax < 0 ? 1 : -1;
    [-0.95, 0.95].forEach(function (az) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), stoneMat);
      p.position.set(ax, 1.1, 0.4 + az); p.castShadow = true; islandGroup.add(p);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.55), trimGoldMat);
      cap.position.set(ax, 2.22, 0.4 + az); islandGroup.add(cap);
    });
    var lintel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 2.55), stoneMat);
    lintel.position.set(ax, 2.45, 0.4); lintel.castShadow = true; islandGroup.add(lintel);
    var crest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 2.66), trimGoldMat);
    crest.position.set(ax, 2.7, 0.4); islandGroup.add(crest);
    var portalCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.85, 1.35),
      new THREE.MeshBasicMaterial({ color: ax < 0 ? 0x38bdf8 : 0xfbbf24, transparent: true, opacity: 0.45 })
    );
    portalCore.position.set(ax + sgn * 0.05, 1.15, 0.4);
    islandGroup.add(portalCore);
  });
  // 앞쪽 계단 장식
  for (var si0 = 0; si0 < 3; si0++) {
    var stp = new THREE.Mesh(new THREE.BoxGeometry(5.6 - si0 * 0.5, 0.14, 0.48), stoneMat);
    stp.position.set(0, -0.05 - si0 * 0.14, 6.2 + si0 * 0.42);
    islandGroup.add(stp);
  }
  // 광장 주변 복셀 등불
  [[-7.8, -5.8], [7.8, -5.8], [-7.8, 5.2], [7.8, 5.2], [-9.2, 0.4], [9.2, 0.4]].forEach(function (lp) {
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), stoneMat);
    post.position.set(lp[0], 0.42, lp[1]); islandGroup.add(post);
    var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
    lamp.position.set(lp[0], 1.15, lp[1]); islandGroup.add(lamp);
  });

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
    function tb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; tg.add(m); }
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

  // ── 빛나는 룬 석주 기둥 6개 (수직 발광 룬 + 회전하는 부유 에너지 결정 + 포인트 라이트) ──
  var torchLights = [];
  var pillarCrystals = [];
  var crystalCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [[-6.1, -5.1], [6.1, -5.1], [-6.35, 0.2], [6.35, 0.2], [-6.1, 4.5], [6.1, 4.5]].forEach(function (pp, pidx) {
    var pg = new THREE.Group(); pg.position.set(pp[0], -0.1, pp[1]);
    function pb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; pg.add(m); return m; }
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
  merIM.castShadow = true; islandGroup.add(merIM); islandGroup.add(capIM);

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

  // Corner torches → 석조 기둥 + 화로 + 깃발
  var flames = [], embers = [];
  var torchMat = new THREE.MeshBasicMaterial({ color: SEM_THEMES[0].torch });
  var coreMat = new THREE.MeshBasicMaterial({ color: 0xfff4c4 });
  var bannerMat = new THREE.MeshStandardMaterial({ color: 0x8a1f35, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  [[-5.25, -4.95], [5.25, -4.95], [-5.25, 5.75], [5.25, 5.75]].forEach(function (pt, idx) {
    function bx(w, h, d, y, mat) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(pt[0], y, pt[1]); b.castShadow = true; islandGroup.add(b); return b; }
    bx(0.8, 0.2, 0.8, 0.1, stoneMat); bx(0.62, 0.24, 0.62, 0.32, stoneMat);            // 도트 계단 받침
    bx(0.46, 0.5, 0.46, 0.68, stoneMat); bx(0.52, 0.07, 0.52, 0.5, trimGoldMat);       // 기둥 + 금띠
    bx(0.58, 0.14, 0.58, 1.0, trimGoldMat);                                            // 기둥머리
    [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]].forEach(function (o) { var w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), trimGoldMat); w.position.set(pt[0] + o[0], 1.16, pt[1] + o[1]); islandGroup.add(w); });
    var flame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), torchMat);
    flame.scale.set(1, 1.6, 1); flame.position.set(pt[0], 1.42, pt[1]); islandGroup.add(flame);
    var core = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), coreMat); core.scale.set(1, 1.7, 1); core.position.set(pt[0], 1.36, pt[1]); islandGroup.add(core);
    flames.push({ a: flame, b: core, ph: idx * 1.7 });
    var inward = pt[0] < 0 ? 1 : -1;
    var ban = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.62, 1, 3), bannerMat);
    ban.position.set(pt[0] + inward * 0.25, 0.75, pt[1]); ban.rotation.y = Math.PI / 2; ban.userData = { bx: pt[0], ph: idx }; islandGroup.add(ban); flames[flames.length - 1].ban = ban;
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
  var tileMatA = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileA, roughness: 0.78, metalness: 0.05, map: texTileDot, bumpMap: texTileDot, bumpScale: 0.35 });
  var tileMatB = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileB, roughness: 0.78, metalness: 0.05, map: texTileDot, bumpMap: texTileDot, bumpScale: 0.35 });
  var tileMatEnemyA = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileA, roughness: 0.82, metalness: 0.05, map: texTileDot, bumpMap: texTileDot, bumpScale: 0.35 });
  var tileMatEnemyB = new THREE.MeshStandardMaterial({ color: SEM_THEMES[0].tileB, roughness: 0.82, metalness: 0.05, map: texTileDot, bumpMap: texTileDot, bumpScale: 0.35 });
  tileMatEnemyA.color.multiplyScalar(0.76).lerp(new THREE.Color(0x281e3a), 0.22);
  tileMatEnemyB.color.multiplyScalar(0.76).lerp(new THREE.Color(0x281e3a), 0.22);
  var hexShape = new THREE.Shape();
  for (var hk = 0; hk < 6; hk++) { var ha = Math.PI / 2 + hk * Math.PI / 3; hexShape[hk ? 'lineTo' : 'moveTo'](Math.cos(ha) * 0.545, Math.sin(ha) * 0.545); }
  hexShape.closePath();
  var hexGeo = new THREE.ExtrudeGeometry(hexShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, steps: 1 });
  hexGeo.rotateX(-Math.PI / 2);
  var decoPts = [];
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 7; c++) {
      var wp = cellToWorld(r, c);
      var tMat = r < 4 ? ((r + c) % 2 ? tileMatEnemyA : tileMatEnemyB) : ((r + c) % 2 ? tileMatA : tileMatB);
      var m = new THREE.Mesh(hexGeo, tMat);
      var jy = (rnd() - 0.5) * 0.02;
      m.position.set(wp.x, jy, wp.z);
      m.rotation.y = ((rnd() * 6) | 0) * Math.PI / 3;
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

  // 9 Bench Pedestals — 복셀 돌 받침 + 금 테두리
  var benchMeshes = [];
  var benchMat = new THREE.MeshStandardMaterial({ color: 0x3a4a6a, roughness: 0.75, metalness: 0.15, flatShading: true, map: texBenchDot, bumpMap: texBenchDot, bumpScale: 0.3 });
  var benchGeo = new THREE.BoxGeometry(0.84, 0.14, 0.84);
  var benchRingGeo = new THREE.BoxGeometry(0.88, 0.04, 0.88);
  for (var bi = 0; bi < 9; bi++) {
    var bp = benchToWorld(bi);
    var bm = new THREE.Mesh(benchGeo, benchMat);
    bm.position.set(bp.x, 0.05, bp.z);
    bm.receiveShadow = true;
    bm.userData = { loc: 'bench', idx: bi };
    islandGroup.add(bm);
    benchMeshes.push(bm);
    var br = new THREE.Mesh(benchRingGeo, trimGoldMat); br.position.set(bp.x, 0.13, bp.z); islandGroup.add(br);
  }

  // Interest Gold Bowls (복셀 보물 받침대 + 금괴)
  var interestBowls = [];
  var bowlMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6, flatShading: true });
  var coinMatOn = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.85, flatShading: true });
  var coinMatOff = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.2, flatShading: true });
  for (var ib = 0; ib < 8; ib++) {
    var bg = new THREE.Group();
    bg.position.set(-4.85, 0.12, 3.6 - ib * 0.95);
    var dish = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), bowlMat);
    bg.add(dish);
    var dring = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), trimGoldMat); dring.position.y = 0.07; bg.add(dring);
    var coin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), coinMatOff);
    coin.position.y = 0.14;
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
    seaMat.color.setHex(lp.sea).multiplyScalar(0.78);
    scene.fog.color.setHex(lp.fog);
    hemi.color.setHex(lp.hemiSky);
    hemi.groundColor.setHex(lp.hemiGnd);
    keyLight.color.setHex(lp.key);
    rimLight.color.setHex(lp.rim);
    tileMatA.color.setHex(lp.tileA);
    tileMatB.color.setHex(lp.tileB);
    tileMatEnemyA.color.setHex(lp.tileA).multiplyScalar(0.76).lerp(new THREE.Color(0x281e3a), 0.22);
    tileMatEnemyB.color.setHex(lp.tileB).multiplyScalar(0.76).lerp(new THREE.Color(0x281e3a), 0.22);
    cliffMat.color.setHex(lp.cliff);
    grassTopMat.color.setHex(lp.tileA);
    foliageMat.color.setHex(lp.foliage);
    foliageHiMat.color.setHex(lp.foliage).offsetHSL(0, 0.08, 0.14);
    glowPillarMat.color.setHex(lp.torch);
    torchMat.color.setHex(lp.torch);
    groundMat.color.setHex(lp.foliage).lerp(new THREE.Color(0x7ccf5f), 0.45); mossMat.color.setHex(lp.foliage); pebMat.color.setHex(lp.cliff).offsetHSL(0, 0, 0.18); trunkMat.color.setHex(0x5b3b24);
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

  function syncUnits(activeList) {
    var seen = new Set();
    unitHitMeshes = [];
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
      var moved = rec.lastX != null && Math.hypot(item.wx - rec.lastX, item.wz - rec.lastZ) > 0.015;
      rec.lastX = item.wx; rec.lastZ = item.wz;
      rec.mesh.position.set(item.wx, item.wy || 0.08, item.wz);
      rec.mesh.rotation.y = item.rotY || 0;
      var ssc = item.scale != null ? item.scale : 1;
      var baseSc = (item.star >= 3 ? 1.24 : item.star === 2 ? 1.1 : 0.98) * (item.isBoss ? 1.28 : 1);
      rec.mesh.scale.setScalar(baseSc * Math.max(0.02, ssc));
      var rig = rec.mesh.userData.rig;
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
          var sw = Math.sin((1 - item.atkT / 0.2) * Math.PI);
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
    if (unitHitMeshes.length) {
      var uHits = raycaster.intersectObjects(unitHitMeshes, false);
      if (uHits.length && uHits[0].object.userData.target) return uHits[0].object.userData.target;
    }
    var benchHits = raycaster.intersectObjects(benchMeshes, false);
    if (benchHits.length) return { loc: 'bench', idx: benchHits[0].object.userData.idx };

    if (raycaster.ray.intersectPlane(boardPlane, hitPt)) {
      // Bench fallback by plane proximity
      for (var bi = 0; bi < 9; bi++) {
        var bp = benchToWorld(bi);
        if (Math.hypot(hitPt.x - bp.x, hitPt.z - bp.z) < 0.58) return { loc: 'bench', idx: bi };
      }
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
      if (bd < 0.48) return best;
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
    var arenaEl = document.getElementById('arena');
    if (e.target !== canvas && e.target !== ui2d && e.target !== arenaEl) { hoverRing.visible = false; return; }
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

  // UI가 가리지 않도록: 위·아래·양옆 UI를 뺀 빈 영역 한가운데로 섬을 맞춤
  var _fp = [[-4.9, 0, -4.5], [4.9, 0, -4.5], [-4.9, 0, 5.7], [4.9, 0, 5.7], [-5.25, 1.5, -4.95], [5.25, 1.5, -4.95]].map(function (a) { return new THREE.Vector3(a[0], a[1], a[2]); });
  function fitView() {
    var w = window.innerWidth, h = window.innerHeight;
    var bot = document.querySelector('.os-bottom'), bh = bot ? bot.getBoundingClientRect().height + 14 : 0;
    document.documentElement.style.setProperty('--bh', Math.round(bh) + 'px');
    var top = 46, side = w > 960 ? 84 : 4;
    var fw = Math.max(200, w - side * 2), fh = Math.max(200, h - top - bh);
    camera.zoom = 1; camera.clearViewOffset(); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    _fp.forEach(function (p) { var v = p.clone().project(camera); var px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); });
    var bw = x1 - x0, bhh = y1 - y0, bx = (x0 + x1) / 2, by = (y0 + y1) / 2;
    var k = Math.min(1.7, fw / bw, fh / bhh) * 0.98;
    camera.zoom = k;
    var mx = w / 2 + (bx - w / 2) * k, my = h / 2 + (by - h / 2) * k;
    var sx = w / 2 - mx, sy = (top + fh / 2) - my;
    camera.setViewOffset(w, h, -sx, -sy, w, h);
    camera.updateProjectionMatrix();
  }
  window.__fit3d = fitView;
  if (window.ResizeObserver) { var _bo = document.querySelector('.os-bottom'); if (_bo) new ResizeObserver(function () { fitView(); }).observe(_bo); }
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    setupPix(w, h);
    camera.aspect = w / h;
    camera.fov = w < 720 ? 56 : 50;
    fitView();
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
    if (texSea && texSea.offset) { texSea.offset.x = (clockTime * 0.015) % 1; texSea.offset.y = (clockTime * 0.008) % 1; }
    distIslands.forEach(function (g) {
      g.position.y = g.userData.baseY + Math.sin(clockTime * 0.7 + g.userData.phase) * 0.28;
    });
    clouds.forEach(function (cg) {
      cg.position.x += cg.userData.speed * (dt || 0.016);
      if (cg.position.x > 34) cg.position.x = -34;
    });

    // 디테일 애니메이션: 바다 물결, 불꽃 일렁임, 불씨, 깃발, 떠다니는 바위
    seaMat.map.offset.set(clockTime * 0.004, clockTime * 0.0025);
    flames.forEach(function (f) {
      var k = 1 + Math.sin(clockTime * 11 + f.ph) * 0.12 + Math.sin(clockTime * 23 + f.ph * 2) * 0.07;
      f.a.scale.set(1 / k, 1.6 * k, 1 / k); f.b.scale.set(1 / k, 1.7 * k, 1 / k);
      f.ban.rotation.z = Math.sin(clockTime * 2.2 + f.ph) * 0.08; f.ban.rotation.x = Math.sin(clockTime * 1.7 + f.ph) * 0.05;
    });
    embers.forEach(function (em) {
      var a = em.g.attributes.position.array;
      em.d.forEach(function (p, i) {
        p.t += (dt || 0.016) * 0.7; if (p.t > 2) p.t -= 2;
        a[i * 3] = em.x + p.x + Math.sin(p.t * 3 + i) * 0.08; a[i * 3 + 1] = 1.5 + p.t * 0.7; a[i * 3 + 2] = em.z + p.z;
      });
      em.g.attributes.position.needsUpdate = true;
    });
    floaters.forEach(function (fl) { fl.position.y = fl.userData.baseY + Math.sin(clockTime * 0.8 + fl.userData.phase) * 0.18; fl.rotation.y += fl.userData.spin * (dt || 0.016); });
    pillarCrystals.forEach(function (c) { c.position.y = c.userData.baseY + Math.sin(clockTime * 2.4 + c.userData.ph) * 0.14; c.rotation.y = clockTime * 1.6 + c.userData.ph; });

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
      fight.units.forEach(function (u, ui) {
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
          key: 'f_' + ui,
          sig: u.name + ':' + u.star + ':' + (u.foe ? 1 : 0),
          name: u.name, star: u.star, foe: !!u.foe,
          group: u.group || s.group || '교양',
          isBoss: !!(s.mob && s.mob.boss),
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: rotY, scale: ssc,
          atkT: u.atkT || 0, castT: u.castT || 0, hitT: u.hitT || 0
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
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: Math.PI,
          target: { loc: 'board', r: u.r, c: u.c }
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
          wx: bp.x, wy: 0.1, wz: bp.z, rotY: Math.PI,
          target: { loc: 'bench', idx: idx }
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
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.2, flatShading: true })
      );
      om.position.set(wp.x, 0.42 + Math.sin(clockTime * 4 + oi) * 0.12, wp.z);
      om.rotation.y = clockTime * 2.2;
      om.userData.orbIdx = oi;
      dynamicGroup.add(om);
      orbPool.push(om);
    });

    syncUnits(unitsToSync);
    syncPets(petsToSync);

    // 3D Merge VFX step
    for (var mi = mergeEffects.length - 1; mi >= 0; mi--) {
      var me = mergeEffects[mi];
      me.life -= (dt || 0.016);
      if (me.life <= 0) {
        dynamicGroup.remove(me.pillar); dynamicGroup.remove(me.ring);
        me.sparks.forEach(function (sp) { dynamicGroup.remove(sp.m); });
        mergeEffects.splice(mi, 1);
        continue;
      }
      var p = 1 - me.life / me.max;
      me.pillar.material.opacity = Math.max(0, (1 - p) * 0.72);
      me.pillar.scale.set(1 - p * 0.5, 1 + p * 0.6, 1 - p * 0.5);
      me.ring.scale.setScalar(1 + p * 2.6);
      me.ring.material.opacity = Math.max(0, 1 - p);
      me.sparks.forEach(function (sp) {
        sp.m.position.x += sp.vx * (dt || 0.016);
        sp.m.position.y += sp.vy * (dt || 0.016);
        sp.m.position.z += sp.vz * (dt || 0.016);
        sp.vy -= 5.5 * (dt || 0.016);
        sp.m.rotation.x += 0.15; sp.m.rotation.y += 0.15;
        sp.m.scale.setScalar(Math.max(0.05, 1 - p));
      });
    }

    if (pixRT) { renderer.setRenderTarget(pixRT); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(pixScene, pixCam); }
    else renderer.render(scene, camera);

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
      // 3D Merge Banner
      mergeEffects.forEach(function (me) {
        var mp = project2D(me.wx, 2.2 + (1 - me.life / me.max) * 0.7, me.wz);
        if (!mp) return;
        uctx.save();
        uctx.globalAlpha = Math.min(1, me.life * 2);
        uctx.font = '900 ' + (me.star >= 3 ? '20px' : '16px') + ' system-ui, sans-serif';
        uctx.textAlign = 'center';
        uctx.lineWidth = 5;
        uctx.strokeStyle = 'rgba(0,0,0,0.9)';
        uctx.strokeText(me.txt, mp.x, mp.y);
        uctx.fillStyle = me.star >= 3 ? '#fbbf24' : '#7dd3fc';
        uctx.fillText(me.txt, mp.x, mp.y);
        uctx.restore();
      });
    }
  }

  var mergeEffects = [];
  function triggerMergeFx(loc, r, c, idx, star, name) {
    var wp = loc === 'board' ? cellToWorld(4 + (r || 0), c || 0) : benchToWorld(idx || 0);
    var col = star >= 3 ? 0xfbbf24 : 0x38bdf8;
    var pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 4.2, 0.75),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, depthWrite: false })
    );
    pillar.position.set(wp.x, 2.1, wp.z);
    dynamicGroup.add(pillar);
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.65, 8),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wp.x, 0.16, wp.z);
    dynamicGroup.add(ring);
    var sparks = [];
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
      var spd = 1.8 + Math.random() * 2.5;
      var sm = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.12),
        new THREE.MeshBasicMaterial({ color: i % 2 ? col : 0xffffff })
      );
      sm.position.set(wp.x, 0.6, wp.z);
      dynamicGroup.add(sm);
      sparks.push({ m: sm, vx: Math.cos(a) * spd, vy: 2.2 + Math.random() * 3.0, vz: Math.sin(a) * spd });
    }
    mergeEffects.push({
      wx: wp.x, wz: wp.z, star: star,
      txt: (star >= 3 ? '★★★ 3성 완성! ' : '★★ 합성! ') + (name || ''),
      life: 1.5, max: 1.5, pillar: pillar, ring: ring, sparks: sparks
    });
  }

  function orbAt(e, orbs) {
    if (!orbs || !orbs.length) return -1;
    setPointer(e);
    if (orbPool.length) {
      var oHits = raycaster.intersectObjects(orbPool, false);
      if (oHits.length && oHits[0].object.userData.orbIdx != null) return oHits[0].object.userData.orbIdx;
    }
    if (!raycaster.ray.intersectPlane(boardPlane, hitPt)) return -1;
    var gx = hitPt.x / 1.18 + 3.75;
    var gy = hitPt.z / 1.12 + 4.0;
    for (var i = 0; i < orbs.length; i++) {
      var ox = orbs[i].gx != null ? orbs[i].gx : 3.5;
      var oy = orbs[i].gy != null ? orbs[i].gy : 5.0;
      if (Math.hypot(gx - ox, gy - oy) < 0.9) return i;
    }
    return -1;
  }

  window.Arena3D = {
    render: renderFrame,
    targetAt: targetAt,
    fightUnitAt: fightUnitAt,
    orbAt: orbAt,
    mergeFx: triggerMergeFx,
    canvas: canvas
  };
})();
