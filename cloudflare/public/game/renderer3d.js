(function () {
  'use strict';

  var canvas = document.getElementById('gl');
  var ui2d = document.getElementById('ui2d');
  var uctx = ui2d ? ui2d.getContext('2d') : null;
  if (!canvas || !window.THREE) return;

  // ── 도트 3D: 장면을 작은 해상도로 그린 뒤(최근접 확대) 색 단계 줄이기·디더·외곽선 후처리 ──
  var PX = 3;   // 도트 한 칸 = 화면 PX픽셀. 해상도에 맞춰 자동(?px=N 으로 고정 가능)
  function pickPx() {
    var pm = /[?&]px=(\d)/.exec(location.search); if (pm) return Math.max(1, Math.min(4, +pm[1]));
    return 2;   // 기본 도트 x2 (?px=1 이면 일반 풀해상도)   // 기본은 풀해상도(+복셀 소품). ?px=2~4 는 저해상도 도트 필터
  }
  /* ── 화질 단계(성능): 기본 auto — 처음엔 지금과 똑같이(DPR 상한 2) 그리다가, 프레임이 계속 느리면 DPR 상한을 1.5 → 1.25 → 1 로 낮추고
        마지막 단계에선 준비 단계 렌더를 30fps 로 제한. 올라가는 방향(복구)은 없음(깜빡임 방지).
        수동: ?q=hi(고정·최고) / ?q=low(저사양 시작) , 또는 localStorage.osong_q = 'hi'|'low'|'auto'. ?fps30=1 이면 준비 단계 30fps 만 따로 켬. ── */
  var Q = { lvl: 0, mode: 'auto', prep30: false, caps: [1.5, 1.25, 1, 0.85], log: [] };
  (function () {
    var m = 'auto';
    try { var qm = /[?&]q=(hi|low|auto)\b/.exec(location.search); m = qm ? qm[1] : (localStorage.getItem('osong_q') || 'auto'); if (!/^(hi|low|auto)$/.test(m)) m = 'auto'; } catch (e) {}
    Q.mode = m;
    if (m === 'low') { Q.lvl = 3; Q.prep30 = true; }
    if (/[?&]fps30=1\b/.test(location.search)) Q.prep30 = true;
  })();
  function _dotUser() { try { var v = parseFloat(localStorage.getItem('osong_dot')); return v >= 0.6 && v <= 2.5 ? v : 1; } catch (e) { return 1; } }   // 선명도 설정(작을수록 선명)
  window.__setQualityMode = function (m) {   // 'auto' | 'hi' | 'low' — 즉시 적용 + 저장
    try { localStorage.setItem('osong_q', m); } catch (e) {}
    Q.mode = m; Q._manual = false;
    if (m === 'hi') { Q.lvl = 0; Q.prep30 = false; } else if (m === 'low') { Q.lvl = 3; Q.prep30 = true; } else { Q.lvl = 0; Q.prep30 = false; }
    setQuality(Q.lvl, 'mode ' + m);
  };
  window.__setDotScale = function (v) { try { localStorage.setItem('osong_dot', String(v)); } catch (e) {} try { resize(); } catch (e) {} };
  function dprNow() { return Math.min(Q.caps[Q.lvl], window.devicePixelRatio || 1); }
  var _qT = 0, _qDts = [], _qBad = 0;
  function qualityTick(realDt) {   // 렌더된 프레임 간 실제 간격(초)을 모아 중앙값이 계속 크면 한 단계 낮춤
    if (Q.mode !== 'auto' || Q.lvl >= 3) return;
    if (realDt > 1) { _qDts.length = 0; return; }   // 탭 전환·로딩 끊김은 제외
    _qDts.push(realDt);
    if (_qDts.length < 45) return;
    _qDts.sort(function (a, b) { return a - b; });
    var med = _qDts[_qDts.length >> 1]; _qDts.length = 0;
    if (med > 0.028) { _qBad = 0; setQuality(Q.lvl + 1, 'median ' + Math.round(med * 1000) + 'ms'); } else _qBad = 0;
  }
  function setQuality(l, why) {
    Q.lvl = Math.max(0, Math.min(3, l)); if (Q.lvl >= 3) Q.prep30 = true;
    Q.log.push([Q.lvl, why, Math.round(performance.now())]);
    try { var sz = Q.lvl >= 2 ? 512 : 1024; if (keyLight.shadow.mapSize.x !== sz) { keyLight.shadow.mapSize.set(sz, sz); if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; } } } catch (e) {}
    try { if (typeof torchLights !== 'undefined') torchLights.forEach(function (tl) { tl.visible = Q.lvl < 2; }); } catch (e) {}
    try { if (typeof MAPDRESS !== 'undefined' && MAPDRESS.setQualityLvl) MAPDRESS.setQualityLvl(Q.lvl); } catch (e) {}
    try { resize(); } catch (e) {}
  }
  window.__q3d = Q; window.__setQuality = function (l) { Q.mode = 'manual'; setQuality(l, 'manual'); };
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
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
    '  float L = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col = mix(vec3(L), col, 1.38);',                                   /* 채도 ↑ */
    '  col = (col - 0.5) * 1.16 + 0.5;',                                   /* 대비 ↑ */
    '  col = mix(col, col * vec3(0.5, 0.58, 1.0) + vec3(0.0, 0.01, 0.05), smoothstep(0.6, 0.05, L) * 0.55);',   /* 그림자는 짙은 남색 쪽으로 */
    '  col = mix(col, col * vec3(1.06, 0.98, 0.9), smoothstep(0.55, 0.95, L) * 0.5);',                         /* 밝은 곳은 따뜻하게 */
    '  col *= 1.0 - smoothstep(0.42, 0.98, length(vUv - 0.5) * 1.35) * 0.34;',                              /* 가장자리 비네트 */
    '  float b = bayer(gl_FragCoord.xy) - 0.5;',
    '  if (L < 0.42 && b > 0.0) col *= 1.0 - (0.42 - L) * 0.9;',           /* 그림자 영역 하프톤 점무늬 */
    '  col = floor(col * lv + 0.5 + b * 0.34) / lv;',
    '  col = mix(col, vec3(0.05, 0.06, 0.16), e * 0.92);',                 /* 짙은 남색 외곽선 */
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');
  function setupPix(w, h) {
    PX = pickPx();
    if (PX <= 1) {   // 일반 렌더
      renderer.setPixelRatio(dprNow()); renderer.setSize(w, h);
      renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1;
      if (pixRT) { pixRT.dispose(); pixRT = null; }
      return;
    }
    renderer.toneMapping = THREE.NoToneMapping;
    var _dpr = dprNow(), _dot = /[?&]px=\d/.test(location.search) ? PX * _dpr : Math.max(2.0, _dpr * 1.1 * _dotUser()) * ([1, 1.2, 1.45, 1.8][Q.lvl] || 1);   // 기본: 도트 x2~x3 해상도로 선명도와 GPU 부하 균형
    var rw = Math.max(64, Math.floor(w * _dpr / _dot)), rh = Math.max(64, Math.floor(h * _dpr / _dot));
    renderer.setPixelRatio(rw / w);
    renderer.setSize(w, h);
    var dt = new THREE.DepthTexture(rw, rh);
    if (pixRT) pixRT.dispose();
    pixRT = new THREE.WebGLRenderTarget(rw, rh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: dt });
    if (!pixMat) {
      pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      pixScene = new THREE.Scene();
      pixMat = new THREE.ShaderMaterial({
        uniforms: { tC: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(rw, rh) }, near: { value: 0.1 }, far: { value: 180 }, lv: { value: 14 }, expo: { value: 1.12 } },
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
    { name: '🌳 초원', skyTop: '#6bc4ff', skyMid: '#a9e3ff', skyBot: '#f6fcff', sea: 0x6fd0f2, fog: 0xd4f0ff, hemiSky: 0xffffff, hemiGnd: 0xa8e0a0, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xf6ecc8, tileB: 0xe8dba8, cliff: 0x9a6b43, foliage: 0x5fcf5f, torch: 0xffb84a },
    { name: '🌵 사막', skyTop: '#ff9f5e', skyMid: '#ffd09a', skyBot: '#fff2d6', sea: 0xe6c783, fog: 0xffe9c8, hemiSky: 0xffffff, hemiGnd: 0xe8cf8a, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xf8dfa6, tileB: 0xeccb8c, cliff: 0xb98050, foliage: 0xa6d45a, torch: 0xff9436 },
    { name: '❄️ 설원', skyTop: '#86c4ff', skyMid: '#cfe9ff', skyBot: '#ffffff', sea: 0xd8ecf8, fog: 0xe4f3ff, hemiSky: 0xffffff, hemiGnd: 0xcfe6f2, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xf0f8ff, tileB: 0xd6ebf8, cliff: 0x8fa9c4, foliage: 0x7fcfae, torch: 0x7dd3fc },
    { name: '🌴 해변', skyTop: '#4fc3f0', skyMid: '#9fe6ff', skyBot: '#fff8dc', sea: 0x35cfe0, fog: 0xd6f6ff, hemiSky: 0xffffff, hemiGnd: 0xd8e8b0, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xf8e6b4, tileB: 0xeed198, cliff: 0xb48a5a, foliage: 0x5fd68a, torch: 0xf59e0b },
    { name: '🌋 화산', skyTop: '#ff8f72', skyMid: '#ffc09a', skyBot: '#ffe6c8', sea: 0xff7a2e, fog: 0xffd8bf, hemiSky: 0xffffff, hemiGnd: 0xd09a90, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xc4a2a8, tileB: 0xae8c94, cliff: 0x6a4650, foliage: 0xd0705a, torch: 0xff5a1f },
    { name: '🌙 우주', skyTop: '#5a55d8', skyMid: '#8b86f0', skyBot: '#cfcaff', sea: 0x1d1860, fog: 0xbdb8ff, hemiSky: 0xffffff, hemiGnd: 0xa79de8, key: 0xfffaf0, rim: 0xbfe6ff, tileA: 0xa4aef5, tileB: 0x8f9ce6, cliff: 0x6a6fc0, foliage: 0xb48cff, torch: 0x7dd3fc }
  ];

  var curSem = -1;
  scene.fog = new THREE.FogExp2(SEM_THEMES[0].fog, 0.006);

  var hemi = new THREE.HemisphereLight(0xffffff, 0xa8e0a0, 0.38);
  scene.add(hemi);
  var keyLight = new THREE.DirectionalLight(0xfffaf0, 0.92);
  keyLight.position.set(9, 17, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024); keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 44;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);
  var rimLight = new THREE.DirectionalLight(0xbfe6ff, 0.3);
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
  var foliageHiMat = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].foliage });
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
    function tb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = mat !== glowPillarMat; tg.add(tag(m)); }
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
    function pb(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = mat !== glowPillarMat; pg.add(tag(m)); return m; }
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
  var mossMat = new THREE.MeshLambertMaterial({ color: SEM_THEMES[0].foliage });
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
    var oldSky = skyMat.map;
    skyMat.map = makeSkyTex(lp);
    skyMat.needsUpdate = true;
    if (oldSky && oldSky.dispose) oldSky.dispose();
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
    var _tc3 = new THREE.Color(), _mineT = new THREE.Color(0x9fd0ff), _foeT = new THREE.Color(0xff9a8a);
    window.__plazaEdgeMat.color.setHex(lp.cliff).lerp(_tc3.setHex(0x9a6b43), 0.4); deckMat.color.setHex(lp.foliage).lerp(_tc3.setHex(0x7ccf5f), 0.9); if (si > 0) deckMat.color.setHex([0, 0xe0c27c, 0xeef6fc, 0xf0dca4, 0x4a3a40, 0x3a3a8a][si]); dirtMat.color.setHex(lp.cliff).lerp(_tc3.setHex(0x8a5a36), 0.55); tileSideMat.color.setHex(lp.cliff); insetA.color.setHex(lp.tileA).offsetHSL(0, 0.04, 0.0); insetB.color.setHex(lp.tileB).offsetHSL(0, 0.04, 0.03); if (window.__recolorGrass) window.__recolorGrass(lp.foliage, si);
    if (window.__hillMats) { window.__hillMats[0].color.setHex(lp.foliage).lerp(_tc3.setHex(0x86d86a), si ? 0.12 : 0.5); if (si > 0) window.__hillMats[0].color.setHex([0, 0xd9b873, 0xdbe9f4, 0xe8d398, 0x5a3c3a, 0x4a4498][si]); window.__hillMats[1].color.copy(window.__hillMats[0].color).offsetHSL(0, 0, 0.05); }
    if (window.__bioApply) window.__bioApply(si);
    var PW = [0x62c8f0, 0x5fd6c8, 0xcfeaff, 0x35cfe0, 0xff7a2a, 0x8f7aff], PS = [0xe8d9a8, 0xf0d9a0, 0xffffff, 0xf6e6b8, 0x3a2f38, 0x5a54b0];
    (window.__ponds || []).forEach(function (pd) { pd.w.material.color.setHex(PW[si]); pd.sand.material.color.setHex(PS[si]); });
    var RP = [[0xb4bbc6, 0xc8cfd9, 0xe0e5ec, 0x74d067], [0xd9a066, 0xe5b87e, 0xf2d3a0, 0xa6d45a], [0xb8d4ea, 0xd4e6f4, 0xffffff, 0x9fe0d0], [0xd8c9a8, 0xe8dcc0, 0xf6eed8, 0x5fd68a], [0x4a3b44, 0x5d4a55, 0x7a6470, 0xff6a2a], [0x6a6fc0, 0x8a8fe0, 0xb9bdff, 0xb48cff]][si];
    rkBase.color.setHex(RP[0]); rkMid.color.setHex(RP[1]); rkTop.color.setHex(RP[2]); rkMoss.color.setHex(RP[3]);
    rkI.forEach(function (im, li) { _tc3.setHex(RP[li]); for (var q = 0; q < NR_; q++) im.setColorAt(q, _tc3); im.instanceColor.needsUpdate = true; });
    tileMatA.color.lerp(_mineT, 0.22); tileMatB.color.lerp(_mineT, 0.22); insetA.color.lerp(_mineT, 0.22); insetB.color.lerp(_mineT, 0.22);
    tileFoeA.color.copy(tileMatA.color).setHex(lp.tileA).offsetHSL(0, 0.04, -0.13).lerp(_foeT, 0.4); tileFoeB.color.setHex(lp.tileB).offsetHSL(0, 0.04, -0.06).lerp(_foeT, 0.4); insetFoeA.color.setHex(lp.tileA).offsetHSL(0, 0.04, 0).lerp(_foeT, 0.4); insetFoeB.color.setHex(lp.tileB).offsetHSL(0, 0.04, 0.03).lerp(_foeT, 0.4); groundMat.color.setHex(lp.foliage).lerp(_tc3.setHex(0x7ccf5f), 0.3); if (si > 0) groundMat.color.setHex([0, 0xd9b873, 0xdbe9f4, 0xe8d398, 0x5a3c3a, 0x4a4498][si]); mossMat.color.setHex(lp.foliage); pebMat.color.setHex(lp.cliff).offsetHSL(0, 0, 0.18); trunkMat.color.setHex(0x5b3b24);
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
  var _starRingGeo = SH(new THREE.RingGeometry(0.4, 0.5, 4, 1, Math.PI / 4)); _starRingGeo.rotateX(-Math.PI / 2);
  var _starRingMat2 = SH(new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide }));
  var _starRingMat3 = SH(new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }));
  function buildChampSprite(name, star, foe, group, isBoss) {
    var g = new THREE.Group();
    var sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = 0.02; g.add(sh);
    var si = _SUBMAP[name] || {};
    var mdl = group === '잡몹' || si.teacher ? buildCube(name, group, foe, isBoss, si) : (window.ChampModels && ChampModels.has(name) ? ChampModels.mesh(name, foe, star) : buildThing(name, group, foe));
    g.add(mdl); g.userData.body = mdl;
    if (star >= 2) {   // 별 받침: 도트 사각 링 (공유 지오메트리·재질)
      var ring = new THREE.Mesh(_starRingGeo, star >= 3 ? _starRingMat3 : _starRingMat2);
      ring.position.y = 0.04; g.add(ring);
    }
    g.userData.bill = true;
    var sc = star >= 3 ? 1.24 : star === 2 ? 1.1 : 0.98;
    if (isBoss) sc *= 1.28;
    g.scale.setScalar(sc);
    return g;
  }
  function buildChampMesh(name, star, foe, group, isBoss) {
    return buildChampSprite(name, star, foe, group, isBoss);
  }

  function buildPetMesh(legendIdx, foe) {
    if (window.ChampModels && ChampModels.has('@pet' + (legendIdx | 0))) { var pg = new THREE.Group(), sh0 = new THREE.Mesh(shadowGeo, shadowMat); sh0.position.y = 0.02; pg.add(sh0); var pm0 = ChampModels.mesh('@pet' + (legendIdx | 0), foe, 1); pm0.scale.setScalar(0.9); pg.add(pm0); return pg; }
    var g = new THREE.Group();
    var cols = [0xfbbf24, 0x38bdf8, 0xf472b6, 0x4ade80, 0xa78bfa, 0xfb7185];
    var col = cols[(legendIdx | 0) % cols.length];
    var mat = new THREE.MeshLambertMaterial({ color: col });
    var bel = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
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
  var _evoMeshPool = [], _evoMeshTotal = 0, _evoRingPool = [], _evoRingTotal = 0;
  var _evoRingGeo = SH(new THREE.RingGeometry(0.3, 0.38, 4, 1, Math.PI / 4)); _evoRingGeo.rotateX(-Math.PI / 2);
  var _tringAllyGeo = SH(new THREE.RingGeometry(0.36, 0.56, 20)); _tringAllyGeo.rotateX(-Math.PI / 2);
  var _tringFoeGeo = SH(new THREE.RingGeometry(0.36, 0.56, 4)); _tringFoeGeo.rotateX(-Math.PI / 2);
  var _tringAllyMat = SH(new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  var _tringFoeMat = SH(new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  function allocEvoPart(col) {
    var m = _evoMeshPool.pop();
    if (!m) {
      if (_evoMeshTotal >= 96) return null;
      _evoMeshTotal++;
      m = new THREE.Mesh(_pGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true }));
      dynamicGroup.add(m);
    } else {
      m.material.color.setHex(col);
      m.material.opacity = 1;
      m.visible = true;
    }
    m.rotation.set(0, 0, 0);
    return m;
  }
  function allocEvoRing(col) {
    var m = _evoRingPool.pop();
    if (!m) {
      if (_evoRingTotal >= 12) return null;
      _evoRingTotal++;
      m = new THREE.Mesh(_evoRingGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide }));
      dynamicGroup.add(m);
    } else {
      m.material.color.setHex(col);
      m.material.opacity = 1;
      m.visible = true;
    }
    return m;
  }
  function spawnDeathDebris(x, y, z, group, foe) {
    var cols = [GROUP_COLS[group] || 0x94a3b8, 0xffffff, foe ? 0xf43f5e : 0x334155];
    for (var i = 0; i < 6; i++) {
      var m = allocEvoPart(cols[i % cols.length]); if (!m) break;
      var a = (i / 6) * Math.PI * 2 + Math.random() * 0.5, sp = 1.2 + Math.random() * 1.6;
      m.scale.setScalar(1.4 + Math.random() * 0.8);
      m.position.set(x, y, z);
      evoParts.push({ m: m, vx: Math.cos(a) * sp, vy: 2.0 + Math.random() * 1.6, vz: Math.sin(a) * sp, life: 1, grav: 8.5, decay: 1.45, bounce: true });
    }
  }
  function spawnBurnEmber(x, y, z) {
    var cols = [0xf97316, 0xfb923c, 0xfde047];
    var m = allocEvoPart(cols[Math.floor(Math.random() * cols.length)]); if (!m) return;
    m.scale.setScalar(0.8 + Math.random() * 0.6);
    m.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.2 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.45);
    evoParts.push({ m: m, vx: (Math.random() - 0.5) * 0.35, vy: 1.0 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.35, life: 1, grav: -1.0, decay: 1.8 });
  }
  function spawnEvo(x, y, z, star) {
    var cols = star >= 3 ? [0xffd23a, 0xfff3a0, 0xffffff, 0xff9ad0] : [0xbfe3ff, 0xffffff, 0x9ad0ff, 0xd0b8ff];
    for (var i = 0; i < 24; i++) {
      var m = allocEvoPart(cols[i % cols.length]); if (!m) break;
      var a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.2;
      m.scale.setScalar(1); m.position.set(x, y + 0.3, z);
      evoParts.push({ m: m, vx: Math.cos(a) * sp, vy: 1.4 + Math.random() * 1.8, vz: Math.sin(a) * sp, life: 1 });
    }
    var rg = allocEvoRing(star >= 3 ? 0xffd23a : 0x9ad0ff);
    if (rg) { rg.scale.setScalar(1); rg.position.set(x, y + 0.06, z); evoRings.push({ m: rg, life: 1 }); }
  }
  var _seenUnits = new Set();
  function glow(rec, v) {
    if (v <= 0 && !rec._glowing) return;
    var ms = rec.mesh.userData.body && rec.mesh.userData.body.userData.mats;
    if (!ms) return;
    for (var i = 0; i < ms.length; i++) {
      if (ms[i].userData && ms[i].userData.shared) {
        ms[i] = ms[i].clone();
        ms[i].userData = {};
        if (rec.mesh.userData.body.children && rec.mesh.userData.body.children[0]) {
          rec.mesh.userData.body.children[0].material = ms[i];
        }
      }
      if (ms[i].emissive) ms[i].emissive.setRGB(v, v, v);
    }
    rec._glowing = v > 0;
  }
  var _wasPrep = false, _isDragging = false;
  function syncUnits(activeList, isPrepSpawn) {
    _seenUnits.clear();
    var seen = _seenUnits, nowT = performance.now() / 1000, dt = Math.min(0.1, nowT - (_lastSync || nowT)); _lastSync = nowT;
    for (var pi = evoParts.length - 1; pi >= 0; pi--) {
      var ep = evoParts[pi]; ep.life -= dt * (ep.decay || 1.3); ep.vy -= (ep.grav != null ? ep.grav : 5) * dt;
      ep.m.position.x += ep.vx * dt; ep.m.position.y += ep.vy * dt; ep.m.position.z += ep.vz * dt;
      if (ep.bounce && ep.m.position.y < 0.06 && ep.vy < 0) {
        ep.m.position.y = 0.06; ep.vy *= -0.35; ep.vx *= 0.65; ep.vz *= 0.65;
      }
      ep.m.material.opacity = Math.max(0, ep.life); ep.m.rotation.x += dt * 6; ep.m.rotation.y += dt * 5;
      if (ep.life <= 0) { ep.m.visible = false; _evoMeshPool.push(ep.m); evoParts.splice(pi, 1); }
    }
    for (var ri = evoRings.length - 1; ri >= 0; ri--) {
      var er = evoRings[ri]; er.life -= dt * 1.4; var rs = 1 + (1 - er.life) * 4; er.m.scale.set(rs, rs, rs); er.m.material.opacity = Math.max(0, er.life);
      if (er.life <= 0) { er.m.visible = false; _evoRingPool.push(er.m); evoRings.splice(ri, 1); }
    }
    unitHitMeshes.length = 0;
    activeList.forEach(function (item) {
      seen.add(item.key);
      var rec = unitPool.get(item.key), evolved = false;
      if (!rec || rec.sig !== item.sig) {
        if (rec) { dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh); evolved = rec.name === item.name && item.star > rec.star; }
        var mesh = buildChampMesh(item.name, item.star, item.foe, item.group, item.isBoss);
        var hm = []; mesh.traverse(function (ch) { if (ch.isMesh) hm.push(ch); });
        if (String(item.key).indexOf('f_') === 0) {   // 전투 중 팀 구분 링: 우리 팀 파랑 / 상대 빨강 (공유 지오메트리·재질)
          var tring = new THREE.Mesh(item.foe ? _tringFoeGeo : _tringAllyGeo, item.foe ? _tringFoeMat : _tringAllyMat);
          tring.position.y = 0.04; mesh.add(tring);
        }
        dynamicGroup.add(mesh);
        rec = { mesh: mesh, hitMeshes: hm, sig: item.sig, name: item.name, star: item.star, ph: Math.random() * 6.28, lx: item.wx, lz: item.wz, mv: 0, evo: 0, born: rec ? 0 : 1, died: false, burnEmit: 0, dropT: item.prep ? 0.28 : 0, curRotY: item.rotY || 0 };
        unitPool.set(item.key, rec);
        if (evolved) { rec.evo = 1; spawnEvo(item.wx, item.wy || 0.08, item.wz, item.star); }
      }
      rec.mesh.visible = true;
      var bx = item.wx, wy = item.wy || 0.08, bz = item.wz;
      /* 이동 감지 → 통통 걷기 */
      var mvd = Math.hypot(bx - rec.lx, bz - rec.lz); rec.lx = bx; rec.lz = bz;
      rec.mv += ((dt > 0 && mvd / dt > 0.35 ? 1 : 0) - rec.mv) * Math.min(1, dt * 12);
      var body = rec.mesh.userData.body, T = nowT + rec.ph, hop = 0, sx = 1, sy = 1, lean = 0, roll = 0, spin = 0, shScale = 1;
      var fl = item.hit ? 1 : 0, dead = item.alive === false && item.dieT > 0;
      if (!dead) rec.died = false;
      if (rec.mv > 0.05 && !dead) {
        var wf = item.buffAsp > 0 ? 21 : 15;
        var wk = Math.sin(T * wf); hop = Math.abs(wk) * 0.07 * rec.mv; roll = wk * 0.1 * rec.mv; lean += 0.09 * rec.mv; sy += (Math.abs(wk) - 0.5) * 0.06 * rec.mv; sx = 2 - sy;
      } else if (!dead) {
        var brFreq = item.isBoss ? 1.7 : 2.6, brAmp = item.isBoss ? 0.045 : 0.03;
        var br = Math.sin(T * brFreq); sy += br * brAmp; sx -= br * (brAmp * 0.65);
        if (!item.isBoss) roll += Math.sin(T * 1.3) * 0.025;
      }
      if (item.dragging && !dead) {
        wy += 0.55 + Math.sin(T * 8) * 0.08;
        roll += Math.sin(T * 6) * 0.14;
        sx *= 1.06; sy *= 1.06;
        shScale = 0.55;
      }
      if (item.atk > 0 && !dead) {
        var ac = atkCurve(item.atk), isRanged = (item.range || 1) >= 2;
        if (!isRanged) {
          lean += 0.48 * ac; spin += 0.28 * ac;
          if (ac < 0) { sy += 0.10 * ac; sx -= 0.08 * ac; }
          else { sy += 0.16 * ac; sx -= 0.08 * ac; hop += 0.07 * ac; }
        } else {
          var rc = Math.max(0, ac);
          lean -= 0.34 * rc; sx += 0.10 * rc; sy -= 0.08 * rc; hop += 0.06 * rc;
        }
      }
      if (item.castT > 0 && !dead) {
        var cp = Math.sin(Math.min(1, item.castT / 0.4) * Math.PI);
        hop += cp * 0.34; sy *= 1 + cp * 0.14; sx *= 1 - cp * 0.08;
      }
      if (item.hitT > 0 && !dead) {
        lean -= 0.26 * Math.min(1, item.hitT / 0.18);
      }
      if (item.dash > 0 && !dead) { lean += 0.52; hop += 0.14; sx *= 0.84; sy *= 1.18; }
      if (fl && !dead) { roll += Math.sin(T * 60) * 0.12; sx += 0.1; sy -= 0.1; }
      if (item.buffAtk > 0 && !dead) { sx *= 1.07; sy *= 1.07; }
      if (item.hpFrac != null && item.hpFrac > 0 && item.hpFrac < 0.25 && !dead) {
        var hb = Math.max(0, Math.sin(nowT * 14 + rec.ph));
        sx *= 1 + hb * 0.04; sy *= 1 - hb * 0.03;
      }
      if (item.spawnT > 0 && !dead) {
        var sp = 1 - Math.max(0, Math.min(1, item.spawnT / 0.45));
        shScale = 0.35 + 0.65 * Math.min(1, sp / 0.62);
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
      if (rec.dropT > 0 && !dead) {
        rec.dropT = Math.max(0, rec.dropT - dt);
        var dp0 = 1 - rec.dropT / 0.28;
        wy += (1 - dp0) * (1 - dp0) * 1.1;
        if (dp0 > 0.55) {
          var sq0 = Math.sin(((dp0 - 0.55) / 0.45) * Math.PI);
          sy *= 1 - 0.22 * sq0; sx *= 1 + 0.16 * sq0;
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
        for (var si3 = 0; si3 < rec.stunGrp.children.length; si3++) rec.stunGrp.children[si3].position.y = Math.sin(nowT * 6 + si3 * 2.1) * 0.07;
      } else if (rec.stunGrp) {
        rec.stunGrp.visible = false;
      }
      if (!dead && item.burnT > 0) {
        bx += Math.sin(nowT * 38 + rec.ph) * 0.015;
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
        rec.silGrp.scale.setScalar(1 + 0.12 * Math.sin(nowT * 7));
        rec.silGrp.rotation.z = Math.sin(nowT * 5) * 0.15;
      } else if (rec.silGrp) {
        rec.silGrp.visible = false;
      }
      var dieGlow = -1;
      if (dead) {
        if (!rec.died) { rec.died = true; spawnDeathDebris(bx, wy + 0.35, bz, item.group, item.foe); }
        var dp = 1 - Math.max(0, Math.min(1, item.dieT / 0.55));
        if (dp < 0.14) {
          lean = -0.25 * (dp / 0.14);
        } else {
          var fall = 1 - Math.pow(1 - Math.min(1, (dp - 0.14) / 0.52), 3);
          lean = -fall * Math.PI * 0.48;
          roll = fall * 0.18 * (item.foe ? 1 : -1);
          hop = -fall * 0.16;
        }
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
      } else if (rec.born) { rec.born = 0; } else glow(rec, fl ? 0.85 : (item.castT > 0 && !dead ? 0.35 : 0));
      if (rec.mesh.children[0]) rec.mesh.children[0].scale.setScalar(shScale);
      if (body) { body.position.y = hop; body.scale.set(sx * evs, sy * evs, sx * evs); body.rotation.x = lean; body.rotation.z = roll; }
      rec.mesh.position.set(bx, wy, bz);
      var tgtY = rec.mesh.userData.bill ? (item.foe ? 0.25 : -0.25) : (item.rotY || 0);
      var dAng = ((tgtY - rec.curRotY + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      rec.curRotY += dAng * Math.min(1, dt * 14);
      rec.mesh.rotation.y = rec.curRotY + spin;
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
      if (item.target && rec.hitMeshes) {
        for (var hi = 0; hi < rec.hitMeshes.length; hi++) {
          rec.hitMeshes[hi].userData.target = item.target;
          unitHitMeshes.push(rec.hitMeshes[hi]);
        }
      }
    });
    unitPool.forEach(function (rec, k) {
      if (!seen.has(k)) {
        dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh);
        unitPool.delete(k);
      }
    });
  }



  // ---- 분위기 효과: 비(초원·해변에 가끔) · 맵별 반짝 입자(반딧불/모래빛/눈반짝/불씨/별가루) · 바닥 장식(꽃·조약돌·결정) ----
  var amb = { ready: false, rainK: 0, sem: -1 };
  var AMB_COL = [0xd6ff6a, 0xffd36b, 0xcfeeff, 0xfff6c8, 0xff8a3c, 0xd9b8ff];
  var AMB_DECOR = [   // 맵별 바닥 장식 색 / 크기(가로,세로)
    { c: [0xff7aa8, 0xffe14d, 0xffffff, 0xc79bff], s: [0.13, 0.13] },
    { c: [0xb98a54, 0x8a6a40, 0xd8b378, 0x6f9a4a], s: [0.2, 0.12] },
    { c: [0xcfeeff, 0xffffff, 0x9fd6ff, 0xe8f6ff], s: [0.16, 0.26] },
    { c: [0xffd1dc, 0xffffff, 0xffb347, 0x8fe3d8], s: [0.15, 0.1] },
    { c: [0x3a2c2a, 0x5a3a30, 0xff6a2a, 0x2a2224], s: [0.22, 0.2] },
    { c: [0xb38cff, 0x6ee7ff, 0xff9ee0, 0xe0d4ff], s: [0.12, 0.34] }
  ];
  function ambInit() {
    amb.ready = true;
    var sd = 12345, rn = function () { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    // 비
    var NR = 150; amb.rd = []; for (var i = 0; i < NR; i++) amb.rd.push({ x: (rn() - 0.5) * 30, y: rn() * 9, z: (rn() - 0.5) * 26, v: 11 + rn() * 5 });
    var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NR * 6), 3));
    amb.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xe4f4ff, transparent: true, opacity: 0, depthWrite: false }));
    amb.rain.frustumCulled = false; amb.rain.visible = false; scene.add(amb.rain);
    // 반짝 입자
    var NG = 46; amb.gl = []; for (i = 0; i < NG; i++) amb.gl.push({ x: (rn() - 0.5) * 26, y: 0.4 + rn() * 3.2, z: (rn() - 0.5) * 22, ph: rn() * 6.28, sp: 0.5 + rn() });
    var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NG * 3), 3)); gg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NG * 3), 3));
    amb.glints = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    amb.glints.frustumCulled = false; scene.add(amb.glints);
    // 바닥 장식 (판·벤치·레전드 구역 바깥만)
    var ND = 90, pos = [], tries = 0;
    while (pos.length < ND && tries++ < 900) { var x = (rn() - 0.5) * 29, z = -11.8 + rn() * 24; if (Math.abs(x) < 8.6 && z > -7.2 && z < 8.4) continue; pos.push([x, z, rn()]); }
    amb.dm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), pos.length);
    amb.dpos = pos; amb.dm.frustumCulled = false; scene.add(amb.dm);
  }
  function ambTheme(si) {
    var D = AMB_DECOR[si] || AMB_DECOR[0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    amb.dpos.forEach(function (d, k) {
      var big = d[2] > 0.82 ? 1.7 : 1, sw = D.s[0] * (0.8 + d[2] * 0.5) * big, sh = D.s[1] * (0.8 + d[2] * 0.6) * big;
      e.set(0, d[2] * 6.28, 0); q.setFromEuler(e); p.set(d[0], -0.21 + sh / 2, d[1]); s.set(sw, sh, sw); m.compose(p, q, s); amb.dm.setMatrixAt(k, m);
      amb.dm.setColorAt(k, col.setHex(D.c[(k * 7 + (d[2] * 10 | 0)) % D.c.length]));
    });
    amb.dm.instanceMatrix.needsUpdate = true; if (amb.dm.instanceColor) amb.dm.instanceColor.needsUpdate = true;
    amb.glints.material.color.setHex(0xffffff);
  }
  function ambUpdate(dt, t) {
    if (window.__ambOff) { if (amb.ready) { amb.rain.visible = amb.glints.visible = amb.dm.visible = false; } return; }
    if (!amb.ready) ambInit();
    dt = Math.min(0.05, dt || 0.016);
    var lo = Q.lvl >= 3;
    amb.dm.visible = true; amb.glints.visible = !lo;
    if (amb.sem !== curSem) { amb.sem = curSem; ambTheme(curSem); }
    // 비: 초원·해변에서 150초 주기 중 약 50초
    var rainOn = (window.__forceRain || ((curSem === 0 || curSem === 3) && ((t % 150) > 70 && (t % 150) < 120))) && Q.lvl < 2;
    amb.rainK += ((rainOn ? 1 : 0) - amb.rainK) * Math.min(1, dt * 0.8);
    var rv = amb.rainK > 0.02; amb.rain.visible = rv;
    if (rv) {
      amb.rain.material.opacity = 0.9 * amb.rainK;
      var ra = amb.rain.geometry.attributes.position.array;
      amb.rd.forEach(function (d, i) {
        d.y -= d.v * dt; d.x += 1.6 * dt; if (d.y < -0.2) { d.y = 8 + Math.random(); d.x = (Math.random() - 0.5) * 30; d.z = (Math.random() - 0.5) * 26; }
        var o = i * 6; ra[o] = d.x; ra[o + 1] = d.y; ra[o + 2] = d.z; ra[o + 3] = d.x - 0.22; ra[o + 4] = d.y + 1.1; ra[o + 5] = d.z;
      });
      amb.rain.geometry.attributes.position.needsUpdate = true;
    }
    // 반짝 입자 (밤·비 올 땐 더 환하게)
    if (!lo) {
      var gp = amb.glints.geometry.attributes.position.array, gc = amb.glints.geometry.attributes.color.array, base = new THREE.Color(AMB_COL[curSem] || 0xd6ff6a), k0 = 0.5 + 0.5 * (tod.cur || 0) + 0.2 * amb.rainK, rise = curSem === 4;
      amb.gl.forEach(function (g, i) {
        var tt = t * g.sp + g.ph, y = rise ? 0.3 + ((g.y + t * 0.35 * g.sp) % 4.2) : g.y + Math.sin(tt * 0.9) * 0.35;
        gp[i * 3] = g.x + Math.sin(tt * 0.5) * 1.1; gp[i * 3 + 1] = y; gp[i * 3 + 2] = g.z + Math.cos(tt * 0.4) * 1.1;
        var b = Math.pow(Math.max(0, Math.sin(tt * 1.7)), 2) * k0; gc[i * 3] = base.r * b; gc[i * 3 + 1] = base.g * b; gc[i * 3 + 2] = base.b * b;
      });
      amb.glints.geometry.attributes.position.needsUpdate = true; amb.glints.geometry.attributes.color.needsUpdate = true;
    }
  }
  // ---- 맵 위에 생기는 3D 포탈 (게임 시작 도착 · 원정 · 귀환). state.portal3d = { gx, gy, p(0~1 열림), away } ----
  var portalGrp = new THREE.Group(), portalDisc, portalGlow, portalBits = [], portalRing = [];
  (function () {
    portalGrp.visible = false; scene.add(portalGrp);
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var g = cv.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    for (var arm = 0; arm < 4; arm++) { g.beginPath(); for (var i = 0; i <= 40; i++) { var t = i / 40, a = arm * Math.PI / 2 + t * 5.2, r = 6 + t * 54; var x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7; g.stroke(); }
    var tex = new THREE.CanvasTexture(cv);
    portalDisc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ map: tex, color: 0xc77dff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    portalDisc.position.y = 1.7; portalDisc.position.z = 0.04; portalGrp.add(portalDisc);
    var core = new THREE.Mesh(new THREE.CircleGeometry(1.42, 32), new THREE.MeshBasicMaterial({ color: 0x0b0418, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    core.position.y = 1.7; portalGrp.add(core);
    var gl = new THREE.Mesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshBasicMaterial({ color: 0x6b21c8, transparent: true, opacity: 0.3, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2; gl.position.y = 0.06; portalGlow = gl; portalGrp.add(gl);
    var N = 22, bm = new THREE.MeshBasicMaterial({ color: 0x3b0f6b }), bm2 = new THREE.MeshBasicMaterial({ color: 0x6d28d9 });
    for (var k = 0; k < N; k++) {
      var a2 = k / N * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), k % 2 ? bm : bm2);
      b.position.set(Math.cos(a2) * 1.62, 1.7 + Math.sin(a2) * 1.62, 0); b.rotation.z = a2; portalGrp.add(b); portalRing.push(b);
    }
    var sm = new THREE.MeshBasicMaterial({ color: 0xc9a6ff, transparent: true, opacity: 0.95, depthWrite: false });
    for (var q = 0; q < 14; q++) { var sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sm); sp.userData = { ph: Math.random() * 6.28, sp: 0.7 + Math.random() * 1.2, r: 0.3 + Math.random() * 1.1 }; portalGrp.add(sp); portalBits.push(sp); }
  })();
  function updPortal(pt, t) {
    if (!pt || !(pt.p > 0.01)) { portalGrp.visible = false; return; }
    var w = gridToWorld(pt.gx, pt.gy), e = Math.min(1, pt.p), sc = e < 1 ? 1 - Math.pow(1 - e, 3) * (1 + 0.25 * Math.cos(e * 9)) : 1;
    portalGrp.visible = true; portalGrp.position.set(w.x, 0.05, w.z); var ps = 0.78 * Math.max(0.01, sc); portalGrp.scale.set(ps, ps, ps);
    var col = pt.away ? 0x5b3df0 : 0x9b30e8; portalDisc.material.color.setHex(col); portalGlow.material.color.setHex(col);
    portalDisc.rotation.z = -t * 2.4; portalGlow.material.opacity = 0.22 + 0.08 * Math.sin(t * 6);
    portalRing.forEach(function (b, i) { b.rotation.z += (i % 2 ? 0.025 : -0.025); b.position.z = Math.sin(t * 3 + i) * 0.04 + Math.sin(t * 4 + i * 0.5) * 0.02; });
    portalBits.forEach(function (b) { var d = b.userData, a = t * d.sp + d.ph, rad = d.r * (1.3 - 0.35 * ((a * 0.4) % 1)); b.position.set(Math.cos(a) * rad, 1.7 + Math.sin(a * 1.3) * rad, 0.1 + Math.sin(a * 2) * 0.15); b.rotation.y = a * 2; });
  }

  var petAnim = { kind: null, t: 0, dur: 0, tx: 0, tz: 0 };
  function triggerPetReact(kind, opts) {
    opts = opts || {};
    if (kind === 'win') {
      petAnim = { kind: 'win', t: 0, dur: opts.dur || 3.4, tx: 0, tz: 0 };
    } else if (kind === 'lose') {
      petAnim = { kind: 'lose', t: 0, dur: opts.dur || 3.0, tx: 0, tz: 0 };
    } else if (kind === 'orb') {
      var wp = gridToWorld(opts.gx != null ? opts.gx : 3.5, opts.gy != null ? opts.gy : 5.0);
      petAnim = { kind: 'orb', t: 0, dur: opts.dur || 0.85, tx: wp.x, tz: wp.z };
    }
  }

  var _seenPets = new Set();
  function syncPets(pets, dt) {
    if (petAnim.kind) {
      petAnim.t += dt || 0.016;
      if (petAnim.t >= petAnim.dur) petAnim.kind = null;
    }
    _seenPets.clear();
    var seen = _seenPets;
    pets.forEach(function (p) {
      seen.add(p.key);
      var rec = petPool.get(p.key);
      if (!rec || rec.lg !== p.lg) {
        if (rec) { dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh); }
        var mesh = buildPetMesh(p.lg, p.foe);
        dynamicGroup.add(mesh);
        rec = { mesh: mesh, lg: p.lg };
        if (p.label) {   // 이름표
          var lc = document.createElement('canvas'); lc.width = 256; lc.height = 64; var lx = lc.getContext('2d');
          lx.font = '700 28px Galmuri11,sans-serif'; var lw = Math.min(246, lx.measureText(p.label).width + 24); lx.fillStyle = 'rgba(14,10,40,.8)'; lx.fillRect(128 - lw / 2, 10, lw, 44); lx.fillStyle = '#fff'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText(p.label, 128, 33, 230);
          var lt = new THREE.CanvasTexture(lc), ls = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, transparent: true })); ls.scale.set(2.1, 0.525, 1); ls.position.y = 1.2; ls.renderOrder = 8; mesh.add(ls);
        }
        petPool.set(p.key, rec);
      }
      var wx = p.wx, wy = 0.1 + Math.sin(clockTime * 3.8) * 0.08 + (p.hop || 0), wz = p.wz;
      var rotX = (p.hop || 0) > 0.02 ? (p.hop * 0.6) : 0, rotY = p.rotY || 0, rotZ = 0, sx = 1, sy = 1 + Math.sin(clockTime * 3.8) * 0.035, sz = 1;
      if (p.key === 'me' && petAnim.kind) {
        var pt = petAnim.t, pd = petAnim.dur;
        if (petAnim.kind === 'win') {
          var bounce = Math.abs(Math.sin(pt * Math.PI * 3.5));
          wy = 0.1 + bounce * 0.65;
          rotY += pt * Math.PI * 3.0;
          rotZ = Math.sin(pt * 14) * 0.15;
          sy = 0.88 + bounce * 0.28;
          sx = sz = 1.08 - bounce * 0.12;
          var wsp = takeSp('#fde047', 0.85);
          if (wsp) { var wa = pt * 7; wsp.position.set(wx + Math.cos(wa) * 0.55, wy + 0.5 + (pt % 0.6), wz + Math.sin(wa) * 0.55); wsp.scale.setScalar(0.65); }
        } else if (petAnim.kind === 'lose') {
          var slump = Math.min(1, pt / 0.15, Math.max(0, (pd - pt) / 0.18));
          wy = 0.1 - slump * 0.07;
          sy = 1 - slump * 0.36;
          sx = sz = 1 + slump * 0.22;
          wx += Math.sin(pt * 40) * 0.06 * slump;
          rotZ = Math.sin(pt * 36) * 0.12 * slump;
          rotX = 0.32 * slump;
          var lsp = takeSp('#60a5fa', 0.65 * slump);
          if (lsp) { lsp.position.set(wx + Math.sin(pt * 12) * 0.35, wy + 0.9 - (pt % 0.4) * 0.5, wz); lsp.scale.setScalar(0.45); }
        } else if (petAnim.kind === 'orb') {
          var prog = Math.min(1, pt / pd);
          var moveP = prog < 0.45 ? (prog / 0.45) : prog < 0.58 ? 1 : 1 - (prog - 0.58) / 0.42;
          var smooth = moveP * moveP * (3 - 2 * moveP);
          var dx = petAnim.tx - p.wx, dz = petAnim.tz - p.wz;
          wx = p.wx + dx * smooth;
          wz = p.wz + dz * smooth;
          wy = 0.1 + Math.abs(Math.sin(pt * 22)) * 0.22;
          if (prog < 0.45) rotY = Math.atan2(dx, dz);
          else if (prog >= 0.58) rotY = Math.atan2(-dx, -dz);
          rotX = 0.18;
        }
      }
      rec.mesh.position.set(wx, wy, wz);
      rec.mesh.rotation.set(rotX, rotY, rotZ);
      var psc = p.scale == null ? 1 : Math.max(0.01, p.scale);
      rec.mesh.scale.set(sx * psc, sy * psc, sz * psc);
    });
    petPool.forEach(function (rec, k) {
      if (!seen.has(k)) {
        dynamicGroup.remove(rec.mesh); disposeObj(rec.mesh);
        petPool.delete(k);
      }
    });
  }

  var _ringPool = [], _ringIdx = 0, _beamPool = [], _beamIdx = 0, _dashPool = [], _dashIdx = 0, _spPool = [], _spIdx = 0, _projPool = [], _projIdx = 0, _orbGroupPool = [], _orbGroupIdx = 0;
  function clearFx() {   // 프레임마다 새로 만드는 이펙트: 공유 자원(userData.shared)이 아닌 것만 dispose (매 프레임 GPU 버퍼가 쌓이던 누수 수정)
    while (fxMeshes.length) { var fm = fxMeshes.pop(); dynamicGroup.remove(fm); disposeObj(fm); }
    while (orbPool.length) dynamicGroup.remove(orbPool.pop());   // 구슬은 공유 지오메트리·재질이라 dispose 불필요
    for (var i = 0; i < _ringIdx; i++) _ringPool[i].visible = false; _ringIdx = 0;
    for (var i = 0; i < _beamIdx; i++) _beamPool[i].visible = false; _beamIdx = 0;
    for (var i = 0; i < _dashIdx; i++) _dashPool[i].visible = false; _dashIdx = 0;
    for (var i = 0; i < _spIdx; i++) _spPool[i].visible = false; _spIdx = 0;
    for (var i = 0; i < _projIdx; i++) { _projPool[i].pm.visible = false; _projPool[i].pg.visible = false; } _projIdx = 0;
    for (var i = 0; i < _orbGroupIdx; i++) _orbGroupPool[i].g.visible = false; _orbGroupIdx = 0;
  }
  var _projGeo = SH(new THREE.SphereGeometry(0.14, 8, 8)), _projMats = {}, _ringUnit = SH(new THREE.RingGeometry(0.9 / 1.05, 1, 24)), _orbGeo = SH(new THREE.OctahedronGeometry(0.32, 0)), _orbMats = {};
  function takeProj(col) {
    var e = _projPool[_projIdx];
    if (!e) {
      if (_projIdx >= 64) return null;
      var pm = new THREE.Mesh(_projGeo, projMat(col));
      var pg = new THREE.Mesh(_projGlowGeo, projGlowMat(col));
      dynamicGroup.add(pm); dynamicGroup.add(pg);
      e = _projPool[_projIdx] = { pm: pm, pg: pg };
    }
    _projIdx++;
    e.pm.material = projMat(col); e.pg.material = projGlowMat(col);
    e.pm.visible = true; e.pg.visible = true;
    return e;
  }
  function takeOrbGroup(col) {
    var o = _orbGroupPool[_orbGroupIdx];
    if (!o) {
      if (_orbGroupIdx >= 12) return null;
      var m = orbMats(col), g = new THREE.Group();
      var glow = new THREE.Mesh(_orbGlowGeo, m.glow); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
      var beam = new THREE.Mesh(_orbBeamGeo, m.beam); beam.position.y = 1.0; g.add(beam);
      var core = new THREE.Mesh(_orbCoreGeo, m.core); g.add(core);
      var inner = new THREE.Mesh(_orbInnerGeo, m.inner); g.add(inner);
      var r1 = new THREE.Mesh(_orbRingGeo, m.ring); g.add(r1);
      var r2 = new THREE.Mesh(_orbRingGeo, m.ring); r2.scale.setScalar(0.8); g.add(r2);
      var r3 = new THREE.Mesh(_orbRingGeo, m.ring); r3.scale.setScalar(1.45); g.add(r3);
      var sparks = [];
      for (var si = 0; si < 4; si++) { var sp = new THREE.Mesh(_orbSparkGeo, m.spark); g.add(sp); sparks.push(sp); }
      var hit = new THREE.Mesh(_orbHitGeo, _orbHitMat); g.add(hit);
      dynamicGroup.add(g);
      o = _orbGroupPool[_orbGroupIdx] = { g: g, glow: glow, beam: beam, core: core, inner: inner, r1: r1, r2: r2, r3: r3, sparks: sparks, hit: hit, col: col };
    }
    _orbGroupIdx++;
    if (o.col !== col) {
      var m2 = orbMats(col);
      o.glow.material = m2.glow; o.beam.material = m2.beam; o.core.material = m2.core;
      o.inner.material = m2.inner; o.r1.material = m2.ring; o.r2.material = m2.ring; o.r3.material = m2.ring;
      for (var si2 = 0; si2 < 4; si2++) o.sparks[si2].material = m2.spark;
      o.col = col;
    }
    o.g.visible = true;
    return o;
  }
  function takeRing(col, op) {
    var m = _ringPool[_ringIdx];
    if (!m) { if (_ringIdx >= 48) return null; m = new THREE.Mesh(_ringUnit, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 1 })); m.rotation.x = -Math.PI / 2; dynamicGroup.add(m); _ringPool[_ringIdx] = m; }
    _ringIdx++; m.visible = true; m.material.color.set(col || '#fbbf24'); m.material.opacity = op; return m;
  }
  function takeBeam(col, op) {
    var m = _beamPool[_beamIdx];
    if (!m) { if (_beamIdx >= 32) return null; var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })); dynamicGroup.add(m); _beamPool[_beamIdx] = m; }
    _beamIdx++; m.visible = true; m.material.color.set(col || '#ffffff'); m.material.opacity = op; return m;
  }
  function takeDash(col, op) {
    var m = _dashPool[_dashIdx];
    if (!m) { if (_dashIdx >= 48) return null; m = new THREE.Mesh(_dashGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); dynamicGroup.add(m); _dashPool[_dashIdx] = m; }
    _dashIdx++; m.visible = true; m.material.color.set(col || '#fb923c'); m.material.opacity = op; return m;
  }
  function takeSp(col, op) {
    var m = _spPool[_spIdx];
    if (!m) { if (_spIdx >= 160) return null; m = new THREE.Mesh(_spGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })); dynamicGroup.add(m); _spPool[_spIdx] = m; }
    _spIdx++; m.visible = true; m.material.color.set(col || '#ffffff'); m.material.opacity = op; return m;
  }
  function projMat(c) { c = c || '#ffffff'; return _projMats[c] || (_projMats[c] = SH(new THREE.MeshBasicMaterial({ color: c }))); }
  var orbHits = [], _orbGlowGeo = SH(new THREE.CircleGeometry(0.62, 20)), _orbBeamGeo = SH(new THREE.CylinderGeometry(0.2, 0.34, 2.0, 10, 1, true)), _orbCoreGeo = SH(new THREE.IcosahedronGeometry(0.26, 0)), _orbInnerGeo = SH(new THREE.OctahedronGeometry(0.14, 0)), _orbRingGeo = SH(new THREE.TorusGeometry(0.4, 0.028, 5, 24)), _orbSparkGeo = SH(new THREE.OctahedronGeometry(0.05, 0)), _orbHitGeo = SH(new THREE.SphereGeometry(0.62, 6, 5)), _orbHitMat = SH(new THREE.MeshBasicMaterial({ visible: false })), _orbSets = {};
  function orbMats(col) {
    return _orbSets[col] || (_orbSets[col] = {
      glow: SH(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.38, depthWrite: false })),
      beam: SH(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })),
      core: SH(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2, flatShading: true, transparent: true, opacity: 0.92 })),
      inner: SH(new THREE.MeshBasicMaterial({ color: 0xffffff })),
      ring: SH(new THREE.MeshBasicMaterial({ color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.55) })),
      spark: SH(new THREE.MeshBasicMaterial({ color: 0xffffff }))
    });
  }
  function orbMat(col) { return _orbMats[col] || (_orbMats[col] = SH(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.2, flatShading: true }))); }

  // Project 3D world position to 2D canvas
  var tmpV = new THREE.Vector3(), _projOut = { x: 0, y: 0 };
  function project2D(wx, wy, wz) {
    tmpV.set(wx, wy, wz).project(camera);
    if (tmpV.z > 1) return null;
    _projOut.x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
    _projOut.y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
    return _projOut;
  }

  function drawRoundedBar(ctx, x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    ctx.fill();
  }

  bakeStatic(islandGroup, false);   // userData.st 로 표시한 정적 소품들을 재질별로 병합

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
    if (_isDragging) return;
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
  var _fp = [[-5.1, 0, -5.7], [5.1, 0, -5.7], [-4.9, 0, 5.7], [4.9, 0, 5.7], [-5.25, 1.5, -5.95], [5.25, 1.5, -5.95]].map(function (a) { return new THREE.Vector3(a[0], a[1], a[2]); });
  var _camFit = { w: 1, h: 1, bx: 0, by: 0, top: 46, fh: 200, baseK: 1, mul: 1 };
  var _redMot = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var camTilt = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, drag: false, lx: 0, ly: 0 };
  var _lastPeekKey = '', _spot = { t: 0, yaw: 0 };
  function triggerSpotlight(gx, gy, dur) {
    if (_redMot) return;
    _spot.t = dur || 2.0;
    _spot.yaw = Math.max(-0.12, Math.min(0.12, ((gx || 3.75) - 3.75) * 0.035));
  }
  function applyCamTilt() {
    camera.position.set(Math.sin(camTilt.yaw) * 9.7, 9.4 + camTilt.pitch * 6.5, 0.9 + Math.cos(camTilt.yaw) * 9.7);
    camera.lookAt(0, 0, 0.9);
  }
  function isArenaTarget(t) {
    return t === canvas || t === ui2d || t === document.getElementById('arena');
  }
  window.addEventListener('wheel', function (e) {
    if (isCovered() || !isArenaTarget(e.target)) return;
    camTilt.tpitch = Math.max(-0.12, Math.min(0.12, camTilt.tpitch + (e.deltaY > 0 ? 0.03 : -0.03)));
  }, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    if (isCovered() || !isArenaTarget(e.target)) return;
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      camTilt.drag = true; camTilt.lx = e.clientX; camTilt.ly = e.clientY;
      e.preventDefault();
    }
  });
  window.addEventListener('pointermove', function (e) {
    if (!camTilt.drag) return;
    var dx = e.clientX - camTilt.lx, dy = e.clientY - camTilt.ly;
    camTilt.lx = e.clientX; camTilt.ly = e.clientY;
    camTilt.tyaw = Math.max(-0.14, Math.min(0.14, camTilt.tyaw - dx * 0.0025));
    camTilt.tpitch = Math.max(-0.12, Math.min(0.12, camTilt.tpitch + dy * 0.0025));
  });
  window.addEventListener('pointerup', function () { camTilt.drag = false; });
  window.addEventListener('pointercancel', function () { camTilt.drag = false; });
  window.addEventListener('dblclick', function (e) {
    if (isCovered() || !isArenaTarget(e.target)) return;
    camTilt.tyaw = 0; camTilt.tpitch = 0;
  });
  function applyCamZoom(mul) {
    var k = _camFit.baseK * mul;
    camera.zoom = k;
    var mx = _camFit.w / 2 + (_camFit.bx - _camFit.w / 2) * k;
    var my = _camFit.h / 2 + (_camFit.by - _camFit.h / 2) * k;
    var sx = _camFit.w / 2 - mx;
    var sy = (_camFit.top + _camFit.fh / 2) - my;
    camera.setViewOffset(_camFit.w, _camFit.h, -sx, -sy, _camFit.w, _camFit.h);
    camera.updateProjectionMatrix();
  }
  function fitView() {
    var w = window.innerWidth, h = window.innerHeight;
    var bot = document.querySelector('.os-bottom'), bh = bot ? bot.getBoundingClientRect().height + 14 : 0;
    document.documentElement.style.setProperty('--bh', Math.round(bh) + 'px');
    var top = 46, side = w > 960 ? 84 : 4;
    var fw = Math.max(200, w - side * 2), fh = Math.max(200, h - top - bh);
    camera.position.set(0, 9.4, 10.6); camera.lookAt(0, 0, 0.9);
    camera.zoom = 1; camera.clearViewOffset(); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    _fp.forEach(function (p) { var v = p.clone().project(camera); var px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); });
    var bw = x1 - x0, bhh = y1 - y0, bx = (x0 + x1) / 2, by = (y0 + y1) / 2;
    var k = Math.min(1.7, fw / bw, fh / bhh) * 0.98;
    _camFit.w = w; _camFit.h = h; _camFit.bx = bx; _camFit.by = by; _camFit.top = top; _camFit.fh = fh; _camFit.baseK = k;
    applyCamTilt();
    applyCamZoom(_camFit.mul);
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
      var dpr = dprNow();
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

  var _unitsBuf = [], _auraBuf = [], _hudBuf = [], _petsBuf = [];
  var _covT = 0, _skipDt = 0;
  function isCovered() {
    if (document.hidden) return true;
    var h = document.getElementById('home'); if (h && !h.hidden) return true;
    var c = document.getElementsByClassName('os-car-ov');
    for (var i = 0; i < c.length; i++) if (c[i].className.indexOf(' out') < 0) return true;
    return false;
  }
  function renderFrame(dt, state) {
    var G = state.G;
    if (!G) { clockTime += dt || 0.016; return; }
    if (isCovered()) { _covT = 0; return; }   // 홈·캐러셀 같은 불투명 화면이 덮고 있거나 탭이 가려졌으면 3D 렌더 생략 (성능)
    var _now = performance.now();
    if (_covT) qualityTick((_now - _covT) / 1000); _covT = _now;
    var _hasActiveTween = false;
    unitPool.forEach(function (r) { if (r.tw || r.landT > 0) _hasActiveTween = true; });
    var _tiltActive = Math.abs(camTilt.yaw - camTilt.tyaw) > 0.001 || Math.abs(camTilt.pitch - camTilt.tpitch) > 0.001;
    if (Q.prep30 && !state.fight && !state.drag && !mergeEffects.length && !petAnim.kind && !_hasActiveTween && !_tiltActive && Math.abs(_camFit.mul - 1.0) <= 0.0002) {   // 준비 단계 30fps 제한: 건너뛴 프레임의 dt 는 모아서 다음 프레임에 반영
      _skipDt += dt || 0.016;
      if (_skipDt < 0.030) { _covT = _now; return; }
      dt = _skipDt; _skipDt = 0;
    } else _skipDt = 0;
    clockTime += dt || 0.016;

    var zDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    if (_tiltActive) {
      var tAlpha = 1 - Math.exp(-zDt * 8);
      camTilt.yaw += (camTilt.tyaw - camTilt.yaw) * tAlpha;
      camTilt.pitch += (camTilt.tpitch - camTilt.pitch) * tAlpha;
      if (Math.abs(camTilt.yaw - camTilt.tyaw) <= 0.001) camTilt.yaw = camTilt.tyaw;
      if (Math.abs(camTilt.pitch - camTilt.tpitch) <= 0.001) camTilt.pitch = camTilt.tpitch;
      applyCamTilt();
    }
    var pkKey = G.peek ? ('p:' + (G.peek.n || G.peek.name || '1')) : (state.fight && state.fight.away ? 'away' : 'home');
    if (_lastPeekKey && pkKey !== _lastPeekKey && !_redMot) {
      _camFit.mul = 0.93;
      applyCamZoom(_camFit.mul);
    }
    _lastPeekKey = pkKey;
    if (_spot.t > 0) {
      _spot.t = Math.max(0, _spot.t - zDt);
      camTilt.tyaw = _spot.t > 0 ? _spot.yaw : 0;
    }
    var zTarget = _spot.t > 0 ? 1.12 : ((!_redMot && state.fight) ? (_camFit.fh < 280 ? 1.035 : 1.04) : 1.0);
    if (Math.abs(_camFit.mul - zTarget) > 0.0002) {
      var zAlpha = 1 - Math.exp(-zDt * 4.5);
      _camFit.mul += (zTarget - _camFit.mul) * zAlpha;
      if (Math.abs(_camFit.mul - zTarget) <= 0.0002) _camFit.mul = zTarget;
      applyCamZoom(_camFit.mul);
    }

    applyTheme(state.mapIdx != null ? state.mapIdx : G.sem);
    applyTod(dt, state.todOn, state.tod);
    MAPDRESS.update(dt, clockTime);

    // Animate vista
    if (texSea && texSea.offset) { texSea.offset.x = (clockTime * 0.015) % 1; texSea.offset.y = (clockTime * 0.008) % 1; }
    distIslands.forEach(function (g) {
      g.position.y = g.userData.baseY + Math.sin(clockTime * 0.7 + g.userData.phase) * 0.28;
    });
    (window.__birds || []).forEach(function (b) {
      var u = b.userData, a = clockTime * u.sp + u.ph;
      b.position.set(Math.cos(a) * (u.r + 6), u.y + 1.5 + Math.sin(a * 2) * 0.3, -12 + Math.sin(a) * 4);
      b.rotation.y = -a; var f = Math.sin(clockTime * 9 + u.ph) * 0.5; u.wl.rotation.z = f; u.wr.rotation.z = -f;
    });
    try { ambUpdate(dt, clockTime); } catch (e) { window.__ambOff = true; }
    if (window.__petals) {
      var pMat = window.__petals.material, pUd = window.__petals.userData;
      var pCols = [0xffc2d4, 0xf6d08a, 0xffffff, 0xa5f3fc, 0xff7832, 0xd8b4fe];
      if (pUd.sem !== curSem) { pUd.sem = curSem; pMat.color.setHex(pCols[curSem] || 0xffc2d4); }
      var pa = window.__petals.geometry.attributes.position, pdt = dt || 0.016;
      var pvy = curSem === 4 ? 0.55 : curSem === 1 ? -0.18 : curSem === 5 ? -0.12 : curSem === 2 ? -0.28 : curSem === 3 ? -0.22 : -0.35;
      var pvx = curSem === 1 ? 0.55 : 0;
      for (var qi = 0; qi < pa.count; qi++) {
        var py = pa.getY(qi) + pvy * pdt;
        if (pvy > 0 && py > 8) py = -0.5;
        else if (pvy < 0 && py < -1) py = 8;
        var px = pa.getX(qi) + pvx * pdt + Math.sin(clockTime * (curSem === 2 ? 1.6 : 1) + qi) * (curSem === 2 ? 0.008 : 0.004);
        if (px > 14) px = -14; else if (px < -14) px = 14;
        pa.setY(qi, py); pa.setX(qi, px);
      }
      pa.needsUpdate = true;
    }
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
    var intr = (state.interest || 0);
    var cap = Math.min(8, G.interestCap || 5);
    updBowls(interestBowls, intr, cap, clockTime);
    var foeG = (G.peek ? G.peek.gold : state.oppExtra ? state.oppExtra.gold : 0) | 0; updBowls(foeBowls, Math.min(cap, Math.floor(foeG / 10)), cap, clockTime);

    clearFx();
    updPortal(state.portal3d, clockTime);
    _unitsBuf.length = 0; _auraBuf.length = 0; _hudBuf.length = 0; _petsBuf.length = 0;
    var unitsToSync = _unitsBuf, auraList = _auraBuf;
    var hudUnits = _hudBuf;
    var petsToSync = _petsBuf;
    var fight = state.fight;
    var selUnit = state.selUnit;
    var drag = state.drag || null;
    _isDragging = !!(drag && !fight);
    var SUB_MAP = state.SUB_MAP || {}; _SUBMAP = SUB_MAP;
    var ITEMS = state.ITEMS || {};

    if (_isDragging) {
      if (drag.hover && !drag.overSell) {
        if (drag.hover.loc === 'board') {
          var hwp = cellToWorld(4 + drag.hover.r, drag.hover.c);
          hoverRing.position.set(hwp.x, 0.13, hwp.z);
        } else {
          var hbp = benchToWorld(drag.hover.idx);
          hoverRing.position.set(hbp.x, 0.14, hbp.z);
        }
        var ps = 1.12 + Math.sin(clockTime * 10) * 0.09;
        hoverRing.scale.set(ps, ps, 1);
        hoverRing.material.color.setHex(0x4ade80);
        hoverRing.material.opacity = 1.0;
        hoverRing.visible = true;
      } else {
        hoverRing.visible = false;
      }
    } else {
      hoverRing.scale.set(1, 1, 1);
      hoverRing.material.color.setHex(0xfbbf24);
      hoverRing.material.opacity = 0.85;
    }
    if (hoverRing.visible) hoverRing.rotation.z = clockTime * 2.2;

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
    if (selRing.visible) {
      selRing.rotation.z = -clockTime * 1.8;
      selRing.scale.setScalar(1 + 0.07 * Math.sin(clockTime * 5.5));
    }

    if (fight) {
      // Combat units
      var iz = fight.intro > 0 ? 1 - fight.intro / fight.introMax : 1, trT = fight.away ? fight.myTeam : 1 - fight.myTeam, trN = 0, trK = {}, seg = function (a, b) { return Math.max(0, Math.min(1, (iz - a) / (b - a))); }, sm = function (x) { return x * x * (3 - 2 * x); };
      if (iz < 1) fight.units.forEach(function (u2, i2) { if (u2.team === trT) trK[i2] = trN++; });
      fight.units.forEach(function (u, ui) {
        if (!u.alive && !(u.dieT > 0)) return;
        var gx = fight.flip ? 7.5 - u.x : u.x;
        var gy = fight.flip ? 8 - u.y : u.y;
        var isc = 1, ihop = 0;
        if (iz < 1) {   // 롤체식 포탈 이동: 포탈이 열리고 → 차례로 걸어 들어가 → 도착한 섬 포탈에서 걸어 나온다
          var tr = u.team === trT, dd = tr && trN > 1 ? trK[ui] / (trN - 1) : 0, pgx = 3.5, pgy = fight.away ? 6.4 : 1.8, hgx = gx, hgy = gy, tt;
          if (fight.away) {
            if (tr) {
              if (iz < 0.5) { tt = sm(seg(0.08 + dd * 0.2, 0.2 + dd * 0.2 + 0.12)); gx = hgx + (pgx - hgx) * tt; gy = hgy + (pgy - hgy) * tt; isc = tt > 0.7 ? Math.max(0.001, 1 - (tt - 0.7) / 0.3) : 1; ihop = Math.abs(Math.sin(tt * 6)) * 0.12 * (tt > 0 && tt < 1 ? 1 : 0); }
              else { tt = sm(seg(0.6 + dd * 0.12, 0.74 + dd * 0.12 + 0.14)); gx = pgx + (hgx - pgx) * tt; gy = pgy + (hgy - pgy) * tt; isc = tt < 0.3 ? Math.max(0.001, tt / 0.3) : 1; ihop = Math.abs(Math.sin(tt * 6)) * 0.12 * (tt > 0 && tt < 1 ? 1 : 0); }
            } else isc = iz < 0.5 ? 0.001 : sm(seg(0.5, 0.56));
          } else if (tr) {
            tt = sm(seg(0.12 + dd * 0.4, 0.3 + dd * 0.4 + 0.12)); gx = pgx + (hgx - pgx) * tt; gy = pgy + (hgy - pgy) * tt; isc = tt < 0.25 ? Math.max(0.001, tt / 0.25) : 1; ihop = Math.abs(Math.sin(tt * 6)) * 0.12 * (tt > 0 && tt < 1 ? 1 : 0);
          }
        }
        var off = 0, odx = 0, ody = 0;
        if (u.atkT > 0) {
          off = atkOffset(1 - u.atkT / 0.2, u.range >= 2);
          odx = (u.adx || 0) * (fight.flip ? -1 : 1);
          ody = (u.ady || 0) * (fight.flip ? -1 : 1);
        }
        var wp = gridToWorld(gx + odx * off, gy + ody * off);
        var rotY = u.foe ? 0 : Math.PI;
        if (u.adx || u.ady) rotY = Math.atan2(odx, ody);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'f_' + ui,
          sig: u.name + ':' + u.star + ':' + (u.foe ? 1 : 0),
          name: u.name, star: u.star, foe: !!u.foe,
          group: u.group || s.group || '교양',
          isBoss: !!(s.mob && s.mob.boss),
          wx: wp.x, wy: 0.08 + ihop, wz: wp.z, rotY: rotY, scale: isc,
          alive: !!u.alive, dieT: u.dieT || 0,
          range: u.range || 1, dash: u.dash || 0,
          spawnT: u.spawnT || 0, stun: u.stun || 0, burnT: u.burnT || 0, silence: u.silence || 0,
          buffAsp: u.buffAsp || 0, buffAtk: u.buffAtk || 0, shield: u.shield || 0, hpFrac: u.maxHp ? (u.hp / u.maxHp) : 1,
          atk: u.atkT > 0 ? 1 - u.atkT / 0.2 : 0, hit: u.flash > 0,
          atkT: u.atkT || 0, castT: u.castT || 0, hitT: u.hitT || 0
        });
        if (u.alive && isc > 0.95) {
          hudUnits.push({ u: u, wx: wp.x, wz: wp.z, combat: true });
          if (u.shield > 0) { var srm = takeRing('#e2e8f0', 0.28 + 0.1 * Math.sin(clockTime * 5 + ui)); if (srm) { srm.scale.setScalar(0.56); srm.position.set(wp.x, 0.12, wp.z); } }
          if (u.buffAsp > 0) { var hrm = takeRing('#38bdf8', 0.42); if (hrm) { hrm.scale.setScalar(0.52 + 0.05 * Math.sin(clockTime * 12)); hrm.position.set(wp.x, 0.13, wp.z); } }
          if (u.buffAtk > 0) { var arm = takeRing('#fb7185', 0.42); if (arm) { arm.scale.setScalar(0.54 + 0.05 * Math.sin(clockTime * 10)); arm.position.set(wp.x, 0.13, wp.z); } }
        }
        if (u.alive && u.spawnT > 0 && u.spawnT <= 0.16) {
          var dr = takeRing('#e2e8f0', (u.spawnT / 0.16) * 0.45);
          if (dr) { dr.scale.setScalar(0.45 + (1 - u.spawnT / 0.16) * 0.45); dr.position.set(wp.x, 0.10, wp.z); }
        }
        if (fight.sel === u && u.alive) { selRing.position.set(wp.x, 0.13, wp.z); selRing.visible = true; selRing.rotation.z = -clockTime * 1.8; selRing.scale.setScalar(1 + 0.07 * Math.sin(clockTime * 5.5)); }   // 전투 중 선택한 챔피언 표시
      });

      // Projectiles
      fight.projs.forEach(function (p) {
        if (p.delay > 0) return;
        var gx = fight.flip ? 7.5 - p.x : p.x;
        var gy = fight.flip ? 8 - p.y : p.y;
        var wp = gridToWorld(gx, gy);
        var totalD = Math.max(0.4, Math.hypot((p.tgt ? p.tgt.x : p.x) - (p.sx != null ? p.sx : p.x), (p.tgt ? p.tgt.y : p.y) - (p.sy != null ? p.sy : p.y)));
        var remD = p.tgt ? Math.hypot(p.tgt.x - p.x, p.tgt.y - p.y) : 0;
        var prog = Math.max(0, Math.min(1, 1 - remD / totalD));
        var arcH = Math.sin(prog * Math.PI) * Math.min(0.95, 0.28 + totalD * 0.11);
        var py = 0.62 + arcH;
        var pe = takeProj(p.col);
        if (pe) {
          var pPulse = p.isSkill ? (1.65 + 0.25 * Math.sin(clockTime * 18)) : 1;
          pe.pm.position.set(wp.x, py, wp.z);
          pe.pm.scale.setScalar(pPulse);
          pe.pg.position.set(wp.x, py, wp.z);
          pe.pg.scale.setScalar(p.isSkill ? (1.5 + 0.3 * Math.sin(clockTime * 18)) : 0.85);
          if (p.isSkill) {
            var psp = takeSp(p.col || '#ffffff', 0.55);
            if (psp) { psp.position.set(wp.x, py + 0.05, wp.z); psp.scale.setScalar(0.55); }
          }
        }
      });

      // Rings & Beams & Dash/Sparks
      fight.fx.forEach(function (e) {
        var gx = fight.flip ? 7.5 - e.x : e.x;
        var gy = fight.flip ? 8 - e.y : e.y;
        var wp = gridToWorld(gx, gy);
        var a = Math.max(0, e.l / e.m);
        if (e.k === 'ring') {
          var rm = takeRing(e.col || '#fbbf24', a * 0.8);
          if (rm) { rm.scale.setScalar(Math.max(0.06, e.r * 1.05)); rm.position.set(wp.x, 0.14, wp.z); }
          var rm2 = takeRing('#ffffff', a * 0.45);
          if (rm2) { rm2.scale.setScalar(Math.max(0.04, e.r * 0.72)); rm2.position.set(wp.x, 0.16, wp.z); }
        } else if (e.k === 'beam') {
          var gx2 = fight.flip ? 7.5 - e.x2 : e.x2;
          var gy2 = fight.flip ? 8 - e.y2 : e.y2;
          var wp2 = gridToWorld(gx2, gy2);
          var bm = takeBeam(e.col || '#ffffff', a);
          if (bm) {
            var pa = bm.geometry.attributes.position;
            pa.array[0] = wp.x; pa.array[1] = 0.65; pa.array[2] = wp.z;
            pa.array[3] = wp2.x; pa.array[4] = 0.65; pa.array[5] = wp2.z;
            pa.needsUpdate = true;
          }
          var bm2 = takeBeam('#ffffff', a * 0.6);
          if (bm2) {
            var pa2 = bm2.geometry.attributes.position;
            pa2.array[0] = wp.x; pa2.array[1] = 0.72; pa2.array[2] = wp.z;
            pa2.array[3] = wp2.x; pa2.array[4] = 0.72; pa2.array[5] = wp2.z;
            pa2.needsUpdate = true;
          }
        } else if (e.k === 'nova') {
          var nrm = takeRing(e.col || '#f97316', a * 0.85);
          if (nrm) { nrm.scale.setScalar(Math.max(0.15, (e.r || 1.7) * (1.2 - a * 0.7))); nrm.position.set(wp.x, 0.18, wp.z); }
          for (var nvi = 0; nvi < 6; nvi++) {
            var nva = nvi * 1.047 + (1 - a) * 1.8, nvr = (1 - a) * (e.r || 1.7) * 0.85;
            var nvs = takeSp(nvi % 2 ? '#ffffff' : (e.col || '#f97316'), a * 0.9);
            if (nvs) { nvs.position.set(wp.x + Math.cos(nva) * nvr, 0.35 + a * 0.5, wp.z + Math.sin(nva) * nvr); nvs.scale.setScalar(0.5 + a * 0.5); }
          }
        } else if (e.k === 'wind') {
          for (var wi = 0; wi < 4; wi++) {
            var wa2 = (1 - a) * 10 + wi * 1.571, wr = 0.35 + (1 - a) * 0.55;
            var wsp2 = takeSp(wi % 2 ? '#e0f2fe' : (e.col || '#38bdf8'), a * 0.85);
            if (wsp2) { wsp2.position.set(wp.x + Math.cos(wa2) * wr, 0.35 + (1 - a) * 0.85, wp.z + Math.sin(wa2) * wr); wsp2.scale.setScalar(0.6 * a + 0.3); }
          }
        } else if (e.k === 'wave') {
          var gx2w = fight.flip ? 7.5 - e.tx : e.tx, gy2w = fight.flip ? 8 - e.ty : e.ty;
          var wp2w = gridToWorld(gx2w, gy2w);
          for (var wvi = 0; wvi < 3; wvi++) {
            var wt = Math.max(0, Math.min(1, (1 - a) * 1.2 - wvi * 0.15));
            var wvr = takeRing(e.col || '#c7d2fe', a * 0.75);
            if (wvr) { wvr.position.set(wp.x + (wp2w.x - wp.x) * wt, 0.55, wp.z + (wp2w.z - wp.z) * wt); wvr.scale.setScalar(0.28 + wt * 0.45); }
          }
        } else if (e.k === 'heal') {
          var hrm = takeRing(e.col || '#bef264', a * 0.75);
          if (hrm) { hrm.scale.setScalar(0.45 + (1 - a) * 0.65); hrm.position.set(wp.x, 0.15, wp.z); }
          for (var hi = 0; hi < 4; hi++) {
            var ha = (1 - a) * 7 + hi * 1.571;
            var hsp = takeSp(hi % 2 ? '#bef264' : '#ffffff', a * 0.9);
            if (hsp) { hsp.position.set(wp.x + Math.cos(ha) * 0.42, 0.25 + (1 - a) * 1.4, wp.z + Math.sin(ha) * 0.42); hsp.scale.setScalar(0.55 * a + 0.25); }
          }
        } else if (e.k === 'dash') {
          var dm = takeDash(e.col || '#fb923c', a * 0.55);
          if (dm) { dm.position.set(wp.x, 0.42, wp.z); dm.scale.set(0.7 + 0.3 * a, 0.85 + 0.15 * a, 0.7 + 0.3 * a); }
        } else if (e.k === 'sp') {
          var sm = takeSp(e.col || '#ffffff', a);
          if (sm) { sm.position.set(wp.x, 0.45 + (1 - a) * 0.45, wp.z); sm.scale.setScalar(Math.max(0.2, a)); }
        } else if (e.k === 'cloud') {
          var crm = takeRing(e.col || '#22c55e', a * 0.55);
          if (crm) { crm.scale.setScalar(Math.max(0.2, (e.r || 1.8) * (1.15 - a * 0.35))); crm.position.set(wp.x, 0.15, wp.z); }
          for (var ci = 0; ci < 5; ci++) {
            var cang = ci * 1.256 + (1 - a) * 2.5, crad = (e.r || 1.6) * 0.42 * (1 - a * 0.3);
            var csm = takeSp(ci % 2 ? (e.col || '#4ade80') : '#bef264', a * 0.85);
            if (csm) { csm.position.set(wp.x + Math.cos(cang) * crad, 0.35 + (1 - a) * 1.1 + (ci % 2) * 0.25, wp.z + Math.sin(cang) * crad); csm.scale.setScalar(0.9 + (1 - a) * 1.1); }
          }
        } else if (e.k === 'bolt') {
          var gx2b = fight.flip ? 7.5 - e.x2 : e.x2, gy2b = fight.flip ? 8 - e.y2 : e.y2;
          var wp2b = gridToWorld(gx2b, gy2b);
          var prevX = wp.x, prevY = 0.65, prevZ = wp.z;
          for (var bi = 1; bi <= 3; bi++) {
            var bt = bi / 3;
            var nx = wp.x + (wp2b.x - wp.x) * bt + (bi < 3 ? (bi % 2 ? 0.26 : -0.26) : 0);
            var nz = wp.z + (wp2b.z - wp.z) * bt + (bi < 3 ? (bi % 2 ? -0.22 : 0.22) : 0);
            var ny = 0.65 + (bi < 3 ? 0.18 : 0);
            var bbm = takeBeam(e.col || '#38bdf8', a);
            if (bbm) {
              var bpa = bbm.geometry.attributes.position;
              bpa.array[0] = prevX; bpa.array[1] = prevY; bpa.array[2] = prevZ;
              bpa.array[3] = nx; bpa.array[4] = ny; bpa.array[5] = nz;
              bpa.needsUpdate = true;
            }
            prevX = nx; prevY = ny; prevZ = nz;
          }
        } else if (e.k === 'note') {
          for (var ni = 0; ni < 3; ni++) {
            var nsm = takeSp(ni % 2 ? '#fde047' : (e.col || '#f472b6'), a * 0.9);
            if (nsm) {
              var np = 1 - a;
              nsm.position.set(wp.x + Math.sin(np * 8 + ni * 2.1) * 0.35, 0.7 + np * 1.3 + ni * 0.22, wp.z + Math.cos(np * 6 + ni * 2.1) * 0.25);
              nsm.scale.setScalar(0.85 * a + 0.35);
            }
          }
        } else if (e.k === 'dome') {
          var dm1 = takeRing(e.col || '#60a5fa', a * 0.7);
          if (dm1) { dm1.scale.setScalar(0.55); dm1.position.set(wp.x, 0.55, wp.z); }
          var dm2 = takeRing('#e0f2fe', a * 0.55);
          if (dm2) { dm2.scale.setScalar(0.36); dm2.position.set(wp.x, 0.95, wp.z); }
        }
      });
      if (!G.spec && !fight.specNames) {
        petsToSync.push({ key: 'me', lg: state.myLegend, wx: -4.8, wz: 4.5, rotY: 0.7 });
      }
    } else if (G.peek) {
      (G.peek.board || []).forEach(function (u, idx) {
        var wp = cellToWorld(4 + u.r, u.c);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: 'pk_' + idx, sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: Math.PI, target: { loc: 'peek', idx: idx }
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
          key: u.id != null ? 'u_' + u.id : 'b_' + idx, sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: wp.x, wy: 0.08, wz: wp.z, rotY: Math.PI,
          prep: true,
          dragging: !!(drag && drag.kind === 'unit' && drag.unitId != null && u.id === drag.unitId),
          target: { loc: 'board', r: u.r, c: u.c }
        });
        hudUnits.push({ u: u, wx: wp.x, wz: wp.z, combat: false });
        if (state.synAura && state.synAura[u.name]) auraList.push({ x: wp.x, z: wp.z, col: state.synAura[u.name] });
      });
      // Bench Units in 3D!
      G.bench.forEach(function (u, idx) {
        if (!u) return;
        var bp = benchToWorld(idx);
        var s = SUB_MAP[u.name] || {};
        unitsToSync.push({
          key: u.id != null ? 'u_' + u.id : 'bn_' + idx, sig: u.name + ':' + u.star,
          name: u.name, star: u.star, foe: false, group: s.group || '교양',
          wx: bp.x, wy: 0.1, wz: bp.z, rotY: Math.PI,
          prep: true,
          dragging: !!(drag && drag.kind === 'unit' && drag.unitId != null && u.id === drag.unitId),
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
      (function () {   // 이동 목표 마커(바닥 링): 클릭한 곳에 펄스, 도착하면 사라짐
        var pt = state.petTarget;
        if (!window._petMark) { var g = new THREE.RingGeometry(0.22, 0.34, 20); g.rotateX(-Math.PI / 2); window._petMark = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, depthWrite: false })); window._petMark.renderOrder = 5; window._petMark.visible = false; scene.add(window._petMark); }
        var pm = window._petMark;
        if (pt) { var k = 1 + 0.18 * Math.sin(performance.now() / 110); pm.visible = true; pm.position.set(pt.wx, 0.06, pt.wz); pm.scale.set(k, 1, k); pm.material.color.setHex(pt.orb ? 0x7cf0ff : 0xffe066); } else pm.visible = false;
      })();
      var mpf = state.myPetFx; petsToSync.push({ key: 'me', lg: state.myLegend, wx: mpf ? mpf.wx : -4.8, wz: mpf ? mpf.wz : 4.5, rotY: mpf ? mpf.rotY : 0.7, scale: mpf ? mpf.scale : 1, hop: mpf ? mpf.hop : 0 });
      if (!G.spec && !G.peek && G.rs && G.rs.players && G.rs.status === 'playing' && G.rs.phase === 'prep') {   // 같은 방 친구들의 레전드가 내 판에도 놀러 와서 돌아다닌다
        var tf = performance.now(), nf = 0;
        G.rs.players.forEach(function (fp) {
          if (fp.n === G.me || !fp.alive || nf >= 8) return; nf++;
          var q = (Math.abs(fp.n) % 97) * 1.7, fx = function (t) { return 1.2 + Math.sin(t / 4300 + q) * Math.cos(t / 9100 + q * 0.6) * 5.2; }, fz = function (t) { return 4.9 + Math.sin(t / 3700 + q * 1.3 + 1) * 1.15; };
          petsToSync.push({ key: 'fr_' + fp.n, lg: fp.lg | 0, wx: fx(tf), wz: fz(tf), rotY: Math.atan2(fx(tf + 150) - fx(tf), fz(tf + 150) - fz(tf)), hop: Math.abs(Math.sin(tf / 90 + q)) * 0.12, label: fp.name });
        });
      }
      ((G.rs && G.rs.visitors) || []).forEach(function (vv, vi) {
        petsToSync.push({ key: 'vis_' + vi, lg: vv.lg | 0, wx: 4.9, wz: 3.4 - vi * 1.1, rotY: -0.7 });
      });
    }

    // Loot Orbs — 보석 코어 + 회전 링 + 바닥 빛무리 + 빛기둥 (풀링)
    orbHits = [];
    (G.orbs || []).forEach(function (o, oi) {
      var wp = gridToWorld(o.gx != null ? o.gx : 3.5, o.gy != null ? o.gy : 5.0), big = !!o.big;
      var col = o.k === 'gold' ? 0xffc83a : o.k === 'item' ? 0xb86bff : o.k === 'mag' ? 0xff5a6e : 0x38d8ff;
      var sc = big ? 1.45 : 1, bob = 0.62 * sc + Math.sin(clockTime * 3 + oi * 1.7) * 0.1;
      var og = takeOrbGroup(col); if (!og) return;
      var urg = (state.prepLeft != null && state.prepLeft <= 5) ? 1 + 0.22 * Math.sin(clockTime * 22) : 1;
      og.g.position.set(wp.x, 0, wp.z); og.g.scale.set(sc * urg, sc * urg, sc * urg);
      og.glow.scale.setScalar(1 + Math.sin(clockTime * 4 + oi) * 0.08);
      og.beam.scale.set(big ? 1.5 : 1, (big ? 1.6 : 1) * (1 + 0.12 * Math.sin(clockTime * 3.5 + oi)), big ? 1.5 : 1);
      og.core.position.y = bob; og.core.rotation.set(clockTime * 0.9, clockTime * 2.0, 0);
      og.core.scale.setScalar(1 + 0.1 * Math.sin(clockTime * 4.2 + oi));
      og.inner.position.y = bob; og.inner.rotation.y = -clockTime * 3;
      og.r1.position.y = bob; og.r1.rotation.set(Math.PI / 2 + Math.sin(clockTime * 2 + oi) * 0.35, 0, clockTime * 2.4);
      og.r2.position.y = bob; og.r2.rotation.set(Math.sin(clockTime * 1.6) * 0.5, clockTime * 1.9, Math.PI / 2.3);
      og.r3.visible = big;
      if (big) { og.r3.position.y = bob; og.r3.rotation.set(clockTime * 1.3, 0, Math.PI / 3 + clockTime); }
      for (var si = 0; si < 4; si++) { var sa = clockTime * 1.7 + si * 1.571; og.sparks[si].position.set(Math.cos(sa) * 0.5, bob + 0.18 * Math.sin(clockTime * 3 + si * 2) + 0.1, Math.sin(sa) * 0.5); og.sparks[si].rotation.set(sa, sa, 0); }
      og.hit.position.y = bob; og.hit.userData.orbIdx = oi; orbHits.push(og.hit);
    });
    (function () {   // 상대 대기석 유닛
      var eb = (G.peek && G.peek.bench) || (state.oppExtra && state.oppExtra.bench) || [], S2 = state.SUB_MAP || {};
      eb.forEach(function (u, i) { var bp = benchToWorld(i), sb = S2[u.name] || {}; unitsToSync.push({ key: 'eb_' + i, sig: u.name + ':' + u.star, name: u.name, star: u.star, foe: true, group: sb.group || '교양', wx: bp.x, wy: 0.16, wz: -5.05, rotY: 0 }); });
    })();

    var isPrepNow = !fight && !G.peek;
    (function () {   // 구슬을 줍는 순간: 색 링이 퍼지며 사라진다
      var pool = window._pickPool || (window._pickPool = []), L = state.pickFx || [];
      while (pool.length < L.length) { var g = new THREE.RingGeometry(0.5, 0.62, 24); g.rotateX(-Math.PI / 2); var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false })); m.renderOrder = 6; scene.add(m); pool.push(m); }
      pool.forEach(function (m, i) { var f = L[i]; if (!f) { m.visible = false; return; } var k = f.t / 0.6; m.visible = true; m.position.set(f.x, 0.1, f.z); m.scale.setScalar(0.6 + k * 2.2); m.material.opacity = 1 - k; m.material.color.setHex(f.k === 'gold' ? 0xffc83a : f.k === 'item' ? 0xb86bff : f.k === 'mag' ? 0xff5a6e : 0x38d8ff); });
    })();
    (function () {   // 시너지 활성 챔피언 발밑 오라(교과 색 링, 천천히 맥동)
      var pool = window._auraPool || (window._auraPool = []), tt = performance.now() / 700;
      while (pool.length < auraList.length) { var g = new THREE.RingGeometry(0.46, 0.62, 28); g.rotateX(-Math.PI / 2); var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false })); m.renderOrder = 4; var g2 = new THREE.RingGeometry(0.62, 0.7, 28); g2.rotateX(-Math.PI / 2); var o2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: 0x0c1030, transparent: true, opacity: 0.8, depthWrite: false })); m.add(o2); scene.add(m); pool.push(m); }
      pool.forEach(function (m, i) { var a = auraList[i]; if (!a) { m.visible = false; return; } m.visible = true; m.position.set(a.x, 0.07, a.z); m.material.color.set(a.col); var k = 1 + 0.08 * Math.sin(tt + i); m.scale.set(k, 1, k); });
    })();
    (state.hexBuffs || []).forEach(function (hb) {
      var hwp = cellToWorld(4 + hb.r, hb.c);
      var hcol = hb.k === 'aspd' ? '#facc15' : hb.k === 'mana' ? '#38bdf8' : '#34d399';
      var rm = takeRing(hcol, 0.65 + 0.2 * Math.sin(clockTime * 3.5));
      if (rm) { rm.scale.setScalar(0.56); rm.position.set(hwp.x, 0.09, hwp.z); }
      var rmIn = takeRing('#ffffff', 0.4 + 0.15 * Math.cos(clockTime * 4.2));
      if (rmIn) { rmIn.scale.setScalar(0.36); rmIn.position.set(hwp.x, 0.10, hwp.z); }
    });
    (state.synLinks || []).forEach(function (lk, li) {
      var w1 = cellToWorld(4 + lk.r1, lk.c1), w2 = cellToWorld(4 + lk.r2, lk.c2);
      var bm = takeBeam(lk.col || '#fde047', 0.55);
      if (bm) {
        var pa = bm.geometry.attributes.position;
        pa.array[0] = w1.x; pa.array[1] = 0.22; pa.array[2] = w1.z;
        pa.array[3] = w2.x; pa.array[4] = 0.22; pa.array[5] = w2.z;
        pa.needsUpdate = true;
      }
      var lkt = (clockTime * 0.9 + li * 0.27) % 1;
      var lksp = takeSp(lk.col || '#fde047', 0.8);
      if (lksp) { lksp.position.set(w1.x + (w2.x - w1.x) * lkt, 0.26, w1.z + (w2.z - w1.z) * lkt); lksp.scale.setScalar(0.45); }
    });
    if (state.rangeRing) {
      var rwp = cellToWorld(4 + state.rangeRing.r, state.rangeRing.c);
      var rrm = takeRing('#38bdf8', 0.42);
      if (rrm) { rrm.scale.setScalar(Math.max(0.85, state.rangeRing.range * 1.12)); rrm.position.set(rwp.x, 0.10, rwp.z); }
    }
    for (var ui3 = 0; ui3 < unitsToSync.length; ui3++) {
      var u3 = unitsToSync[ui3];
      if (u3.star >= 3 && u3.alive !== false && (u3.scale == null || u3.scale > 0.5)) {
        var gr = takeRing('#fbbf24', 0.65 + 0.2 * Math.sin(clockTime * 4.5 + ui3));
        if (gr) {
          var gsc = 0.62 + 0.05 * Math.sin(clockTime * 4.5 + ui3);
          gr.scale.setScalar(gsc); gr.position.set(u3.wx, 0.11, u3.wz);
        }
        for (var gsi = 0; gsi < 2; gsi++) {
          var gp = (clockTime * 0.85 + gsi * 0.5 + ui3 * 0.31) % 1;
          var ga = clockTime * 2.4 + gsi * Math.PI + ui3;
          var gsp = takeSp('#fde047', (1 - gp) * 0.85);
          if (gsp) { gsp.position.set(u3.wx + Math.cos(ga) * 0.42, 0.25 + gp * 1.35, u3.wz + Math.sin(ga) * 0.42); gsp.scale.setScalar(0.55 + (1 - gp) * 0.35); }
        }
      }
    }
    syncUnits(unitsToSync, _wasPrep && isPrepNow);
    _wasPrep = isPrepNow;
    syncPets(petsToSync, dt || 0.016);

    var bdt = dt || 0.016;
    for (var dbi = duelBolts.length - 1; dbi >= 0; dbi--) {
      var db = duelBolts[dbi];
      if (db.delay > 0) { db.delay -= bdt; continue; }
      db.m.visible = true;
      db.t += bdt;
      var dp = Math.min(1, db.t / db.dur);
      var bx0 = db.sx + (db.tx - db.sx) * dp;
      var bz0 = db.sz + (db.tz - db.sz) * dp;
      var by0 = 0.7 + (0.55 - 0.7) * dp + Math.sin(dp * Math.PI) * 1.45;
      db.m.position.set(bx0, by0, bz0);
      db.m.scale.setScalar(1.0 - dp * 0.25);
      var dbsp = takeSp('#fde047', 0.65 * (1 - dp * 0.4));
      if (dbsp) { dbsp.position.set(bx0, by0, bz0); dbsp.scale.setScalar(0.55); }
      if (dp >= 1) {
        dynamicGroup.remove(db.m);
        duelBolts.splice(dbi, 1);
      }
    }

    // 3D Merge VFX step
    for (var mi = mergeEffects.length - 1; mi >= 0; mi--) {
      var me = mergeEffects[mi];
      if (me.phase === 'converge') {
        me.ct += (dt || 0.016);
        var cp = Math.min(1, me.ct / me.cDur);
        var ce = cp * cp;
        var arc = Math.sin(cp * Math.PI);
        me.clumps.forEach(function (cl) {
          var px = cl.sx + (me.wx - cl.sx) * ce + cl.ox * (1 - ce) * arc;
          var py = cl.sy + (0.55 - cl.sy) * ce + arc * 0.55 + cl.oy * (1 - ce);
          var pz = cl.sz + (me.wz - cl.sz) * ce + cl.oz * (1 - ce) * arc;
          cl.m.position.set(px, py, pz);
          cl.m.rotation.x += (dt || 0.016) * 14;
          cl.m.rotation.y += (dt || 0.016) * 16;
          cl.m.scale.setScalar(Math.max(0.25, 1 - cp * 0.45));
        });
        if (cp >= 1) {
          me.clumps.forEach(function (cl) {
            dynamicGroup.remove(cl.m);
            if (cl.m.material) cl.m.material.dispose();
          });
          me.clumps = [];
          me.phase = 'burst';
          me.pillar.visible = true;
          me.ring.visible = true;
          me.sparks.forEach(function (sp) { sp.m.visible = true; });
        }
        continue;
      }
      me.life -= (dt || 0.016);
      if (me.life <= 0) {
        dynamicGroup.remove(me.pillar); disposeObj(me.pillar);
        dynamicGroup.remove(me.ring); disposeObj(me.ring);
        me.sparks.forEach(function (sp) { dynamicGroup.remove(sp.m); disposeObj(sp.m); });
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

    var _shkX = 0, _shkY = 0;
    if (fight && fight.shake > 0.005 && !_redMot) {
      _shkX = Math.sin(clockTime * 55) * fight.shake * 0.45;
      _shkY = Math.cos(clockTime * 47) * fight.shake * 0.28;
      camera.position.x += _shkX; camera.position.y += _shkY;
    }
    if (pixRT) { renderer.setRenderTarget(pixRT); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(pixScene, pixCam); }
    else renderer.render(scene, camera);
    if (_shkX || _shkY) { camera.position.x -= _shkX; camera.position.y -= _shkY; }

    // 2D Projected Floating Unit HUD
    if (uctx) {
      uctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var _lastFont = '', _lastAlign = '';
      function setFont(f) { if (_lastFont !== f) { uctx.font = f; _lastFont = f; } }
      function setAlign(a) { if (_lastAlign !== a) { uctx.textAlign = a; _lastAlign = a; } }
      if (!fight && !G.peek && state.hexBuffs && state.hexBuffs.length) {
        state.hexBuffs.forEach(function (hb) {
          var hwp = cellToWorld(4 + hb.r, hb.c), hp2 = project2D(hwp.x, 0.15, hwp.z);
          if (!hp2) return;
          setFont('700 10px Galmuri11, system-ui, sans-serif'); setAlign('center');
          uctx.fillStyle = hb.k === 'aspd' ? '#fde047' : hb.k === 'mana' ? '#7dd3fc' : '#6ee7b7';
          uctx.strokeStyle = 'rgba(0,0,0,0.85)'; uctx.lineWidth = 3;
          var hlbl = hb.k === 'aspd' ? '⚡공속+' : hb.k === 'mana' ? '🔷마나+' : '🛡보호막';
          uctx.strokeText(hlbl, hp2.x, hp2.y + 18); uctx.fillText(hlbl, hp2.x, hp2.y + 18);
        });
      }
      hudUnits.forEach(function (entry) {
        var u = entry.u;
        var p = project2D(entry.wx, 1.38, entry.wz);
        if (!p) return;
        var bw = 54, bx = p.x - bw / 2, by = p.y;
        if (entry.combat) {
          var hf = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
          var hdt = dt || 0.016;
          if (u._hpTrail == null) { u._hpTrail = hf; u._hpHold = 0; u._hpPrev = hf; }
          if (hf < u._hpPrev - 0.002) { u._hpHold = 0.12; }
          else if (hf > u._hpPrev) { u._hpTrail = hf; u._hpHold = 0; }
          u._hpPrev = hf;
          if (u._hpHold > 0) u._hpHold = Math.max(0, u._hpHold - hdt);
          else if (u._hpTrail > hf) u._hpTrail = Math.max(hf, u._hpTrail - Math.max(0.35, (u._hpTrail - hf) * 3.2) * hdt);
          drawRoundedBar(uctx, bx - 1, by - 1, bw + 2, 12, 3, 'rgba(6,10,20,0.88)');
          if (u._hpTrail > hf + 0.005) {
            drawRoundedBar(uctx, bx, by, bw * u._hpTrail, 6, 2, u._hpHold > 0 ? '#ffffff' : '#fb923c');
          }
          drawRoundedBar(uctx, bx, by, bw * hf, 6, 2, u.foe ? '#f43f5e' : (hf > 0.5 ? '#22c55e' : hf > 0.25 ? '#eab308' : '#ef4444'));
          if (u.shield > 0) {
            var shW = bw * Math.min(1, u.shield / Math.max(1, u.maxHp));
            drawRoundedBar(uctx, bx, by + 4, shW, 2, 1, '#e2e8f0');
            drawRoundedBar(uctx, bx, by + 4, shW, 1, 0, '#ffffff');
          }
          var mf = Math.max(0, Math.min(1, (u.mana || 0) / 100));
          drawRoundedBar(uctx, bx, by + 7, bw * mf, 3, 1, mf >= 0.99 ? (Math.sin(clockTime * 16) > 0 ? '#ffffff' : '#7dd3fc') : '#38bdf8');
          var stIc = (u.stun > 0 ? '💫' : '') + (u.silence > 0 ? '🤐' : '') + (u.burnT > 0 ? '🔥' : '');
          if ((u.star || 1) >= 2 || stIc) {
            setFont('bold 10px system-ui, sans-serif');
            uctx.fillStyle = u.star >= 3 ? '#fbbf24' : '#93c5fd';
            setAlign('center');
            var topTxt = ((u.star || 1) >= 2 ? '★'.repeat(u.star) : '') + (stIc ? ((u.star || 1) >= 2 ? ' ' : '') + stIc : '');
            uctx.fillText(topTxt, p.x, by - 4);
          }
        } else {
          setFont('700 11px system-ui, sans-serif');
          setAlign('center');
          var label = ((u.star || 1) > 1 ? '★'.repeat(u.star) + ' ' : '') + u.name;
          var tw = Math.min(110, uctx.measureText(label).width + 12);
          drawRoundedBar(uctx, p.x - tw / 2, by - 4, tw, 17, 4, 'rgba(10,14,26,0.78)');
          uctx.fillStyle = (u.star || 1) >= 3 ? '#fbbf24' : (u.star || 1) === 2 ? '#93c5fd' : '#e2e8f0';
          uctx.fillText(label, p.x, by + 8);
          if (u.items && u.items.length) {
            var icons = u.items.map(function (k) { return ITEMS[k] ? ITEMS[k].ico : ''; }).join('');
            setFont('11px system-ui, sans-serif');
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
          var maxL = pop.maxLife || (pop.big ? 0.9 : 0.65);
          var age = Math.max(0, maxL - pop.life);
          var tPop = Math.min(1, age / 0.20);
          var c1 = pop.big ? 2.6 : 1.9, c3 = c1 + 1;
          var scPop = 0.35 + 0.65 * (1 + c3 * Math.pow(tPop - 1, 3) + c1 * Math.pow(tPop - 1, 2));
          var wobX = (pop.big && age < 0.14) ? Math.sin(age * 95) * 3.5 : 0;
          uctx.save();
          uctx.translate(p.x + wobX, p.y);
          uctx.scale(scPop, scPop);
          uctx.globalAlpha = Math.pow(Math.max(0, Math.min(1, pop.life * 1.5)), 0.7);
          uctx.font = (pop.big ? '900 21px' : '800 16px') + ' "Galmuri11", system-ui, sans-serif';
          uctx.textAlign = 'center'; uctx.lineJoin = 'round';
          if (pop.big) { uctx.shadowColor = pop.col || '#fbbf24'; uctx.shadowBlur = 10; }
          uctx.lineWidth = 5;
          uctx.strokeStyle = 'rgba(8,10,30,0.92)';
          uctx.strokeText(pop.txt, 0, 0);
          uctx.fillStyle = pop.col || '#ffffff';
          uctx.fillText(pop.txt, 0, 0);
          uctx.shadowBlur = 0;
          uctx.restore();
        });
      }
      // 3D Merge Banner
      mergeEffects.forEach(function (me) {
        if (me.phase === 'converge') return;
        var mp = project2D(me.wx, 2.2 + (1 - me.life / me.max) * 0.7, me.wz);
        if (!mp) return;
        uctx.save();
        var mAge = Math.min(1, (me.max - me.life) / 0.25);
        var mSc = 0.8 + 0.35 * Math.sin(mAge * Math.PI * 0.75);
        uctx.translate(mp.x, mp.y); uctx.scale(mSc, mSc);
        uctx.globalAlpha = Math.min(1, me.life * 2);
        uctx.font = '900 ' + (me.star >= 3 ? '20px' : '16px') + ' system-ui, sans-serif';
        uctx.textAlign = 'center';
        uctx.lineWidth = 5;
        uctx.strokeStyle = 'rgba(0,0,0,0.9)';
        uctx.strokeText(me.txt, 0, 0);
        uctx.fillStyle = me.star >= 3 ? '#fbbf24' : '#7dd3fc';
        uctx.fillText(me.txt, 0, 0);
        uctx.restore();
      });
    }
  }

  var mergeEffects = [];
  var _mCoreGeo = SH(new THREE.BoxGeometry(0.34, 0.42, 0.34)), _mShardGeo = SH(new THREE.BoxGeometry(0.13, 0.13, 0.13));
  var _mPillarGeo = SH(new THREE.BoxGeometry(0.75, 4.2, 0.75)), _mRingGeo = SH(new THREE.RingGeometry(0.45, 0.65, 8)), _mSparkGeo = SH(new THREE.BoxGeometry(0.12, 0.12, 0.12));
  function triggerMergeFx(loc, r, c, idx, star, name, sources) {
    var wp = loc === 'board' ? cellToWorld(4 + (r || 0), c || 0) : benchToWorld(idx || 0);
    var col = star >= 3 ? 0xfbbf24 : 0x38bdf8;
    var hasSrc = !!(sources && sources.length);
    var clumps = [];
    if (hasSrc) {
      sources.forEach(function (s) {
        var sp0 = s.loc === 'board'
          ? cellToWorld(4 + (s.r || 0), s.c || 0)
          : s.loc === 'shop'
            ? { x: ((s.slot != null ? s.slot : 2) - 2) * 1.4, z: 6.4 }
            : benchToWorld(s.idx || 0);
        var core = new THREE.Mesh(
          _mCoreGeo,
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
        );
        core.position.set(sp0.x, 0.45, sp0.z);
        dynamicGroup.add(core);
        clumps.push({ m: core, sx: sp0.x, sy: 0.45, sz: sp0.z, ox: 0, oy: 0, oz: 0 });
        for (var j = 0; j < 5; j++) {
          var a0 = (j / 5) * Math.PI * 2;
          var shard = new THREE.Mesh(
            _mShardGeo,
            new THREE.MeshBasicMaterial({ color: j % 2 ? 0xffffff : col, transparent: true, opacity: 0.9 })
          );
          shard.position.set(sp0.x, 0.45, sp0.z);
          dynamicGroup.add(shard);
          clumps.push({
            m: shard, sx: sp0.x, sy: 0.45, sz: sp0.z,
            ox: Math.cos(a0) * 0.55, oy: (j % 3) * 0.18, oz: Math.sin(a0) * 0.55
          });
        }
      });
    }
    var pillar = new THREE.Mesh(
      _mPillarGeo,
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, depthWrite: false })
    );
    pillar.position.set(wp.x, 2.1, wp.z);
    pillar.visible = !hasSrc;
    dynamicGroup.add(pillar);
    var ring = new THREE.Mesh(
      _mRingGeo,
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wp.x, 0.16, wp.z);
    ring.visible = !hasSrc;
    dynamicGroup.add(ring);
    var sparks = [];
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
      var spd = 1.8 + Math.random() * 2.5;
      var sm = new THREE.Mesh(
        _mSparkGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 ? col : 0xffffff })
      );
      sm.position.set(wp.x, 0.6, wp.z);
      sm.visible = !hasSrc;
      dynamicGroup.add(sm);
      sparks.push({ m: sm, vx: Math.cos(a) * spd, vy: 2.2 + Math.random() * 3.0, vz: Math.sin(a) * spd });
    }
    mergeEffects.push({
      wx: wp.x, wz: wp.z, star: star,
      txt: (star >= 3 ? '★★★ 3성 완성! ' : '★★ 합성! ') + (name || ''),
      phase: hasSrc ? 'converge' : 'burst',
      ct: 0, cDur: 0.2, clumps: clumps,
      life: 1.5, max: 1.5, pillar: pillar, ring: ring, sparks: sparks
    });
  }

  var duelBolts = [];
  function triggerDuelBolts(sources, tx, tz, col) {
    if (!sources || !sources.length) return;
    sources.slice(0, 9).forEach(function (src, i) {
      var wp = gridToWorld(src.gx, src.gy);
      var m = new THREE.Mesh(_projGeo, projMat(col || '#fbbf24'));
      m.position.set(wp.x, 0.7, wp.z);
      m.visible = false;
      dynamicGroup.add(m);
      duelBolts.push({ m: m, sx: wp.x, sz: wp.z, tx: tx, tz: tz, delay: i * 0.075, t: 0, dur: 0.46 });
    });
  }

  function orbAt(e, orbs) {
    if (!orbs || !orbs.length) return -1;
    setPointer(e);
    if (orbHits.length) {
      var oHits = raycaster.intersectObjects(orbHits, false);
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

  function groundAt(e) {   // 화면 좌표 → 격자 좌표(바닥 평면)
    setPointer(e);
    if (!raycaster.ray.intersectPlane(boardPlane, hitPt)) return null;
    return { gx: hitPt.x / 1.18 + 3.75, gy: hitPt.z / 1.12 + 4.0, wx: hitPt.x, wz: hitPt.z };
  }
  window.Arena3D = {
    groundAt: groundAt,
    render: renderFrame,
    targetAt: targetAt,
    fightUnitAt: fightUnitAt,
    orbAt: orbAt,
    canvas: canvas,
    buildChamp: buildChampMesh,
    mergeFx: triggerMergeFx,
    petReact: triggerPetReact,
    duelBolts: triggerDuelBolts,
    spotlight: triggerSpotlight
  };
})();
