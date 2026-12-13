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
  var Q = { lvl: 0, mode: 'auto', prep30: false, caps: [3, 1.5, 1.25, 1], log: [] };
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
    if (_qDts.length < 90) return;
    _qDts.sort(function (a, b) { return a - b; });
    var med = _qDts[_qDts.length >> 1]; _qDts.length = 0;
    if (med > 0.027) { if (++_qBad >= 2) { _qBad = 0; setQuality(Q.lvl + 1, 'median ' + Math.round(med * 1000) + 'ms'); } } else _qBad = 0;
  }
  function setQuality(l, why) {
    Q.lvl = Math.max(0, Math.min(3, l)); if (Q.lvl >= 3) Q.prep30 = true;
    Q.log.push([Q.lvl, why, Math.round(performance.now())]);
    try { var sz = Q.lvl >= 2 ? 1024 : 2048; if (keyLight.shadow.mapSize.x !== sz) { keyLight.shadow.mapSize.set(sz, sz); if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; } } } catch (e) {}
    try { resize(); } catch (e) {}
  }
  window.__q3d = Q; window.__setQuality = function (l) { Q.mode = 'manual'; setQuality(l, 'manual'); };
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
    '  float ao = 0.0; vec2 ao_[8]; ao_[0] = vec2(3.,0.); ao_[1] = vec2(-3.,0.); ao_[2] = vec2(0.,3.); ao_[3] = vec2(0.,-3.); ao_[4] = vec2(2.,2.); ao_[5] = vec2(-2.,2.); ao_[6] = vec2(2.,-2.); ao_[7] = vec2(-2.,-2.);',
    '  for (int j = 0; j < 8; j++) { float dn2 = lin(texture2D(tD, vUv + ao_[j] * px).r); ao += clamp((d0 - dn2) / d0 * 9.0, 0.0, 1.0); }',
    '  vec3 col = aces(c); col *= 1.0 - ao * 0.055;',   /* 화면공간 AO: 가까운 물체 옆 먼 쪽이 어두워져 입체감 */
    '  float L = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col = mix(vec3(L), col, 1.38);',                                   /* 채도 ↑ */
    '  col = (col - 0.5) * 1.16 + 0.5;',                                   /* 대비 ↑ */
    '  col = mix(col, col * vec3(0.5, 0.58, 1.0) + vec3(0.0, 0.01, 0.05), smoothstep(0.6, 0.05, L) * 0.55);',   /* 그림자는 짙은 남색 쪽으로 */
    '  col = mix(col, col * vec3(1.06, 0.98, 0.9), smoothstep(0.55, 0.95, L) * 0.5);',                         /* 밝은 곳은 따뜻하게 */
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
    var _dpr = dprNow(), _dot = /[?&]px=\d/.test(location.search) ? PX * _dpr : Math.max(1.5, _dpr * 0.5 * _dotUser()) * ([1, 1.15, 1.35, 1.7][Q.lvl] || 1);   // 기본: 기기 픽셀 기준으로 도트 크기를 정해 폰에서도 선명(DPR2→3px, DPR3→5px)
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
  keyLight.shadow.mapSize.set(2048, 2048); keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.02;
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

