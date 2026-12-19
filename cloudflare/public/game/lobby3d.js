/* 3D 대기실: 전체 화면 복셀 광장. 참가자 펫이 돌아다니고(위치는 시간+번호로 계산 → 모두에게 같게 보임), 이모트 말풍선, 떨어지는 코인 줍기 */
(function () {
  function rngOf(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function skyTex() {
    var c = document.createElement('canvas'); c.width = 4; c.height = 256; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#5bb8ff'); gr.addColorStop(0.6, '#a8e0ff'); gr.addColorStop(1, '#eafaff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    var t = new THREE.CanvasTexture(c); return t;
  }
  function labelTex(text, bg, fg) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
    g.font = '700 30px sans-serif'; var w = Math.min(246, g.measureText(text).width + 28);
    g.fillStyle = bg; g.fillRect(128 - w / 2, 8, w, 48); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33, 230);
    var t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  function emoTex(ch) {
    var c = document.createElement('canvas'); c.width = 96; c.height = 96; var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(8, 8, 80, 72); g.fillRect(40, 80, 16, 10); g.fillStyle = '#1b1b3a'; g.fillRect(8, 8, 80, 4); g.fillRect(8, 76, 80, 4); g.fillRect(8, 8, 4, 72); g.fillRect(84, 8, 4, 72);
    g.font = '44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, 48, 46);
    return new THREE.CanvasTexture(c);
  }
  var COLS = [0xfbbf24, 0x38bdf8, 0xf472b6, 0x4ade80, 0xa78bfa, 0xfb7185, 0xfb923c, 0x2dd4bf];
  var _uBox = null, _lMats = {};
  function box(g, w, h, d, x, y, z, col, cast) {
    if (!_uBox) _uBox = new THREE.BoxGeometry(1, 1, 1);
    var mat = _lMats[col] || (_lMats[col] = new THREE.MeshLambertMaterial({ color: col }));
    var m = new THREE.Mesh(_uBox, mat); m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m); return m;
  }
  var SKIN = [0xffd2a8, 0xf2b98a, 0xc98b5e, 0xffe0c4];
  function buildPet(n) {
    var g = new THREE.Group(), q = Math.abs(n), col = COLS[q % COLS.length], hat = COLS[(q * 3 + 2) % COLS.length], skin = SKIN[q % SKIN.length], s = 1.5;
    var body = new THREE.Group(); g.add(body); body.scale.set(s, s, s);
    box(body, 0.5, 0.55, 0.3, 0, 0.62, 0, col);
    var head = box(body, 0.5, 0.5, 0.5, 0, 1.15, 0, skin);
    box(body, 0.08, 0.08, 0.04, -0.12, 1.2, 0.26, 0x1a1a2e); box(body, 0.08, 0.08, 0.04, 0.12, 1.2, 0.26, 0x1a1a2e);
    if (q % 3 === 0) { box(body, 0.56, 0.12, 0.56, 0, 1.45, 0, hat); box(body, 0.4, 0.22, 0.4, 0, 1.58, 0, hat); }
    else if (q % 3 === 1) { box(body, 0.54, 0.16, 0.54, 0, 1.44, 0, hat); box(body, 0.54, 0.06, 0.3, 0, 1.4, 0.36, hat); }
    else { box(body, 0.54, 0.22, 0.54, 0, 1.42, 0, 0x7a5230); }
    var armL = box(body, 0.16, 0.5, 0.16, -0.33, 0.62, 0, skin), armR = box(body, 0.16, 0.5, 0.16, 0.33, 0.62, 0, skin);
    var legL = box(body, 0.2, 0.36, 0.2, -0.13, 0.18, 0, 0x3b4a8a), legR = box(body, 0.2, 0.36, 0.2, 0.13, 0.18, 0, 0x3b4a8a);
    g.userData = { body: body, armL: armL, armR: armR, legL: legL, legR: legR };
    return g;
  }
  function create(host, opt) {
    opt = opt || {};
    var W = function () { return host.clientWidth || innerWidth; }, H = function () { return host.clientHeight || innerHeight; };
    var renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(W(), H());
    var cv = renderer.domElement; cv.className = 'l3-cv'; host.insertBefore(cv, host.firstChild);
    var scene = new THREE.Scene(); scene.background = skyTex(); scene.fog = new THREE.Fog(0xd8f2ff, 45, 100);
    var cam = new THREE.PerspectiveCamera(48, W() / H(), 0.1, 160);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9ac88a, 1.0));
    var sun = new THREE.DirectionalLight(0xfff4dc, 0.9); sun.position.set(-8, 10, 6); scene.add(sun);
    var rnd = rngOf(opt.seed || 7);

    // 정적 상자들을 색별 1개 메시로 합쳐 드로우콜을 크게 줄인다 (나무·풀·울타리·벤치·땅 등 수백 개 → 한 자릿수)
    function bakeStatic() {
      scene.updateMatrixWorld(true);
      var list = []; scene.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && !o.userData.dyn && o.geometry && o.geometry.type === 'BoxGeometry' && o.material && o.material.isMeshLambertMaterial && !o.material.transparent && !o.material.emissive.getHex()) list.push(o); });
      var pos = [], nor = [], col = [], idx = [], base = 0, c = new THREE.Color();
      list.forEach(function (m) {
        var g = m.geometry, p = g.attributes.position, n = g.attributes.normal, mm = m.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(mm), v = new THREE.Vector3();
        c.copy(m.material.color);
        for (var k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(mm); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
        for (k = 0; k < g.index.count; k++) idx.push(g.index.array[k] + base); base += p.count;
        m.parent.remove(m); g.dispose();
      });
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bg.setIndex(idx);
      scene.add(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ vertexColors: true })));
    }
    var i, a, r;
    // 떠 있는 복셀 땅: 체커 잔디 + 흙 단면(계단식)
    var dirt = new THREE.Mesh(new THREE.BoxGeometry(44, 2.4, 32), new THREE.MeshLambertMaterial({ color: 0x8a5a36 })); dirt.position.set(0, -1.3, 0); scene.add(dirt);
    var dirt2 = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 23), new THREE.MeshLambertMaterial({ color: 0x6e4528 })); dirt2.position.set(0, -3.4, 0); scene.add(dirt2);
    var dirt3 = new THREE.Mesh(new THREE.BoxGeometry(20, 2, 13), new THREE.MeshLambertMaterial({ color: 0x5a3820 })); dirt3.position.set(0, -5.4, 0); scene.add(dirt3);
    var tl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.2, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), 44 * 32), m4 = new THREE.Matrix4(), cc = new THREE.Color(), ti = 0;
    for (var gx = -22; gx < 22; gx++) for (var gz = -16; gz < 16; gz++) { m4.makeTranslation(gx + 0.5, -0.1, gz + 0.5); tl.setMatrixAt(ti, m4); tl.setColorAt(ti, cc.setHex(((gx + gz) & 1) ? 0x78d26a : 0x6cc45f).offsetHSL(0, 0, (rnd() - 0.5) * 0.03)); ti++; }
    scene.add(tl);
    // 승강장(나무 판자) + 레일 + 기차
    var plat = box(scene, 36, 0.25, 2.4, 0, 0.12, -4.6, 0xc99a62);
    for (i = -17; i <= 17; i++) box(scene, 0.04, 0.02, 2.4, i + 0.5, 0.26, -4.6, 0xa9784a);
    var track = [];
    function rail(x, z) { box(scene, 1.05, 0.08, 0.12, x, 0.06, z - 0.42, 0x9aa0ad); box(scene, 1.05, 0.08, 0.12, x, 0.06, z + 0.42, 0x9aa0ad); box(scene, 0.16, 0.06, 1.1, x, 0.03, z, 0x7a5230); }
    for (i = -22; i <= 22; i++) rail(i, -7.0);
    var train = new THREE.Group(); train.position.set(0, 0, -7.0); scene.add(train);
    var loco = new THREE.Group(); train.add(loco); loco.position.x = -9;
    box(loco, 2.6, 1.1, 1.3, 0, 0.85, 0, 0x2f6fd8); box(loco, 1.3, 0.7, 1.3, 0.8, 1.7, 0, 0x2a2f46); box(loco, 0.5, 1.0, 0.5, -0.9, 1.7, 0, 0xe8484d); box(loco, 0.7, 0.2, 0.7, -0.9, 2.28, 0, 0x22252f); box(loco, 2.7, 0.2, 1.5, 0, 0.3, 0, 0x2a2f46);
    box(loco, 1.1, 0.5, 0.06, 0.8, 1.72, 0.66, 0xbfe6ff); box(loco, 0.5, 0.5, 0.5, -1.6, 0.6, 0, 0xffd23a);
    var wheels = []; [-0.9, 0.2, 1.0].forEach(function (x) { [-0.7, 0.7].forEach(function (z) { wheels.push(box(loco, 0.6, 0.6, 0.16, x, 0.3, z, 0x15171f)); }); });
    var wag = [], nW = 9; for (i = 0; i < nW; i++) { var wg = new THREE.Group(); wg.position.x = -5.4 + i * 3.3 - 0.0; box(wg, 2.8, 0.2, 1.3, 0, 0.3, 0, 0x2a2f46); var wb = box(wg, 2.6, 0.9, 1.2, 0, 0.9, 0, 0x6b6f80); wb.material = wb.material.clone(); box(wg, 2.7, 0.12, 1.3, 0, 1.4, 0, 0x2a2f46); [-1, 1].forEach(function (xx) { box(wg, 0.5, 0.5, 0.14, xx * 0.8, 0.28, 0.66, 0x15171f); box(wg, 0.5, 0.5, 0.14, xx * 0.8, 0.28, -0.66, 0x15171f); }); train.add(wg); wag.push(wb); }
    var smoke = []; for (i = 0; i < 6; i++) { var sm = box(scene, 0.5, 0.5, 0.5, 0, 0, 0, 0xffffff); sm.material = sm.material.clone(); sm.material.transparent = true; sm.userData.dyn = 1; smoke.push(sm); }
    // 역 간판
    box(scene, 0.2, 2.2, 0.2, -6.2, 1.1, -3.6, 0x7a5230); box(scene, 0.2, 2.2, 0.2, -3.4, 1.1, -3.6, 0x7a5230); box(scene, 3.4, 0.9, 0.2, -4.8, 2.4, -3.6, 0xffd23a); box(scene, 3.0, 0.6, 0.22, -4.8, 2.4, -3.6, 0x2a2f46);
    // 상자·석탄·바위
    [[5.5, -3.6], [6.1, -3.0], [5.8, -4.2]].forEach(function (c, k) { box(scene, 0.8, 0.8, 0.8, c[0], 0.4 + (k === 2 ? 0.8 : 0), c[1], k === 1 ? 0xb97a3c : 0xc99a62); });
    for (i = 0; i < 6; i++) box(scene, 0.5, 0.4 + (i % 2) * 0.3, 0.5, 4.2 + (i % 3) * 0.45, 0.2, -1.6 + Math.floor(i / 3) * 0.5, 0x23252d);
    // 잔디 조각 / 꽃
    for (i = 0; i < 200; i++) { a = (rnd() - 0.5) * 40; r = (rnd() - 0.3) * 26 + 1; if (r < -2) continue; var fl = rnd() < 0.3; box(scene, fl ? 0.16 : 0.12, fl ? 0.2 : 0.34, fl ? 0.16 : 0.12, a, fl ? 0.1 : 0.17, r, fl ? [0xff6fa8, 0xfff06a, 0xffffff, 0xb78cff][i % 4] : 0x4fae52); }
    // 각진 나무 (좌/우/뒤쪽 가장자리)
    train.traverse(function (o) { o.userData.dyn = 1; });
    var trees = [[-19, -1.5], [-20, 2.5], [-19.5, 7], [19, -0.4], [20, 3], [19.4, 8], [-18, -5.5], [18, -5.8], [-15, -10.5], [15.4, -10.6], [-8, -11.5], [4, -12], [11, -11.5], [-21, 11], [21, 12], [-12, 13.5], [12, 14]];
    trees.forEach(function (t, k) { var sc = 0.9 + rnd() * 0.5, pink = k % 4 === 1; box(scene, 0.5 * sc, 1.6 * sc, 0.5 * sc, t[0], 0.8 * sc, t[1], 0x7a5230); box(scene, 2.0 * sc, 1.2 * sc, 2.0 * sc, t[0], 2.1 * sc, t[1], pink ? 0xf6a8c8 : 0x3fae5a); box(scene, 1.3 * sc, 0.9 * sc, 1.3 * sc, t[0], 3.0 * sc, t[1], pink ? 0xffc2dc : 0x57c96d); });
    // 구름
    var clouds = []; for (i = 0; i < 10; i++) { var cg = new THREE.Group(); [[0, 0, 0, 3, 1, 1.6], [1.2, 0.5, 0.2, 2, 1, 1.4], [-1.2, 0.3, 0, 1.8, 0.8, 1.2]].forEach(function (b) { box(cg, b[3], b[4], b[5], b[0], b[1], b[2], 0xffffff); }); cg.position.set(-50 + i * 10.5 + rnd() * 3, 9 + rnd() * 6, -22 - rnd() * 14); scene.add(cg); clouds.push(cg); cg.traverse(function (o) { o.userData.dyn = 1; }); }
    bakeStatic();
    // 반딧불

    // 플레이어
    var pl = {}, list = [], bub = {}, coins = [], score = 0, dead = false, raf = 0, ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), lastCoin = 0;
    function pos(n, t) { var q = (Math.abs(n) % 97) * 1.7; return { x: Math.sin(t / 4300 + q) * Math.cos(t / 9100 + q * 0.6) * 12, z: Math.sin(t / 3700 + q * 1.3 + 1) * 5.5 + 3.5 }; }
    function set(ps, max) {
      list = ps; var seen = {}; var fillN = ps.length;
      wag.forEach(function (wb, k) { wb.material.color.setHex(k < fillN ? COLS[k % COLS.length] : 0x6b6f80); wb.parent.visible = k < Math.max(2, Math.min(nW, max || nW)); });
      ps.forEach(function (p) {
        seen[p.n] = 1;
        if (!pl[p.n]) {
          var g = buildPet(p.n), spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(p.name, p.n === opt.me ? '#ffe14d' : 'rgba(20,16,50,.82)', p.n === opt.me ? '#2c1b02' : '#fff'), depthTest: false, transparent: true })); spr.scale.set(2.6, 0.65, 1); spr.position.y = 2.9; spr.renderOrder = 5; g.add(spr);
          var sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })); sh.rotation.x = -1.5708; sh.position.y = 0.03; g.add(sh);
          var em = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); em.scale.set(1.1, 1.1, 1); em.position.y = 3.9; em.visible = false; em.renderOrder = 6; g.add(em);
          g.userData.em = em; scene.add(g); pl[p.n] = g;
        }
        if (p.em >= 0 && p.n !== opt.me) emote(p.n, p.em, true);
      });
      Object.keys(pl).forEach(function (k) { if (!seen[k]) { scene.remove(pl[k]); delete pl[k]; } });
    }
    function emote(n, k, fromServer) {
      var b = bub[n]; if (fromServer && b && b.k === k && Date.now() - b.t < 4500) return;
      bub[n] = { k: k, t: fromServer && b && b.k === k ? b.t : Date.now() };
      var g = pl[n]; if (!g) return; var em = g.userData.em; if (em.material.map) em.material.map.dispose(); em.material.map = emoTex((opt.icons || [])[k] || '❤'); em.material.needsUpdate = true;
    }
    function spawnCoin(t) {
      var c = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 10), new THREE.MeshLambertMaterial({ color: 0xffd23a, emissive: 0x805a00 })); c.rotation.x = 1.5708;
      var gp = new THREE.Group(); gp.add(c); gp.position.set((Math.random() - 0.5) * 12, 9, (Math.random() - 0.3) * 7); gp.userData = { born: t }; scene.add(gp); coins.push(gp);
    }
    function pick(ev) {
      var rc = cv.getBoundingClientRect(), x = (ev.clientX - rc.left) / rc.width * 2 - 1, y = -((ev.clientY - rc.top) / rc.height) * 2 + 1; mouse.set(x, y); ray.setFromCamera(mouse, cam);
      var hit = ray.intersectObjects(coins, true); if (!hit.length) return;
      var o = hit[0].object; while (o && coins.indexOf(o) < 0) o = o.parent; if (!o) return;
      scene.remove(o); coins.splice(coins.indexOf(o), 1); score++; if (opt.onScore) opt.onScore(score);
    }
    // 내 캐릭터 직접 조종: 방향키·WASD, 땅을 탭하면 그 자리로 걸어간다
    var mine = { on: false, x: 0, z: 0, y: 0, vy: 0, landT: 0, tx: null, tz: null, ry: 0 }, keys = {}, groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), gp0 = new THREE.Vector3();
    function kd(e) {
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      var k = e.key.toLowerCase();
      if ('wasd'.indexOf(k) >= 0 && k.length === 1 || k.indexOf('arrow') === 0) { keys[k] = e.type === 'keydown'; mine.tx = null; if (e.type === 'keydown') e.preventDefault(); }
      else if (e.type === 'keydown' && (e.code === 'Space' || k === ' ')) {
        if (mine.y <= 0.01) {
          if (!mine.on) { var q0 = pos(opt.me, Date.now()); mine.on = true; mine.x = q0.x; mine.z = q0.z; }
          mine.vy = 7.2;
        }
        e.preventDefault();
      } else if (e.type === 'keydown' && k >= '1' && k <= '6' && k.length === 1) {
        var ei = Number(k) - 1;
        emote(opt.me, ei, false);
        if (opt.onEmote) opt.onEmote(ei);
      }
    }
    addEventListener('keydown', kd); addEventListener('keyup', kd);
    function walkTo(ev) {
      var rc = cv.getBoundingClientRect(); mouse.set((ev.clientX - rc.left) / rc.width * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(mouse, cam);
      if (!ray.ray.intersectPlane(groundPlane, gp0)) return;
      if (!mine.on) { var q0 = pos(opt.me, Date.now()); mine.on = true; mine.x = q0.x; mine.z = q0.z; }
      mine.tx = Math.max(-18, Math.min(18, gp0.x)); mine.tz = Math.max(-3, Math.min(13, gp0.z));
    }
    cv.addEventListener('pointerdown', function (ev) { var n0 = score; pick(ev); if (score === n0) walkTo(ev); });
    function resize() { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.fov = cam.aspect < 1 ? 62 : 48; cam.updateProjectionMatrix(); }
    addEventListener('resize', resize); resize();
    var _lt = 0;
    function frame() {
      if (dead) return; raf = requestAnimationFrame(frame);
      if (!cv.isConnected) { destroy(); return; }
      if (document.hidden) return;
      var t = Date.now(), tt = t / 1000;
      if (t - _lt < 26) return; _lt = t;   // 대기실은 ~38fps 로 충분(배터리·발열 절약)
      frame.pt = frame.pt || t; var dtSec = Math.min(0.1, (t - frame.pt) / 1000);
      if (mine.y > 0 || mine.vy > 0) {
        mine.y += mine.vy * dtSec; mine.vy -= 20 * dtSec;
        if (mine.y < 0) { mine.y = 0; mine.vy = 0; mine.landT = 0.22; }
      }
      if (mine.landT > 0) mine.landT = Math.max(0, mine.landT - dtSec);
      var ca = Math.sin(tt * 0.12) * 0.35; cam.position.set(Math.sin(ca) * 14, 15, Math.cos(ca) * 4 + 22); cam.lookAt(0, 0.6, 0.5);
      list.forEach(function (p) {
        var g = pl[p.n]; if (!g) return; var moving = 1, sw0 = 0.7;
        if (p.n === opt.me && (mine.on || keys.w || keys.a || keys.s || keys.d || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright)) {
          if (!mine.on) { var q0 = pos(p.n, t); mine.on = true; mine.x = q0.x; mine.z = q0.z; }
          var dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), dz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0), sp = 6.5 * dtSec;
          if (dx || dz) { var L = Math.hypot(dx, dz); mine.x += dx / L * sp; mine.z += dz / L * sp; mine.ry = Math.atan2(dx, dz); }
          else if (mine.tx != null) { var ex = mine.tx - mine.x, ez = mine.tz - mine.z, d = Math.hypot(ex, ez); if (d < sp + 0.05) { mine.x = mine.tx; mine.z = mine.tz; mine.tx = null; } else { mine.x += ex / d * sp; mine.z += ez / d * sp; mine.ry = Math.atan2(ex, ez); } }
          else sw0 = 0;
          for (var oi = 0; oi < list.length; oi++) {
            var other = list[oi];
            if (other.n === opt.me || !pl[other.n]) continue;
            var og = pl[other.n], bdx = mine.x - og.position.x, bdz = mine.z - og.position.z, bd = Math.hypot(bdx, bdz);
            if (bd > 0.01 && bd < 0.95) {
              var bpush = (0.95 - bd) * 0.35;
              mine.x += (bdx / bd) * bpush; mine.z += (bdz / bd) * bpush;
              if (mine.y <= 0.01) mine.vy = 3.2;
            }
          }
          mine.x = Math.max(-18, Math.min(18, mine.x)); mine.z = Math.max(-3, Math.min(13, mine.z));
          g.position.set(mine.x, mine.y, mine.z); g.rotation.y = mine.ry; if (!sw0) moving = 0;
          if (mine.y > 0.05) { var jv = Math.min(0.18, Math.abs(mine.vy) * 0.025); g.scale.set(1 - jv * 0.5, 1 + jv, 1 - jv * 0.5); }
          else if (mine.landT > 0) { var lp = mine.landT / 0.22; g.scale.set(1 + lp * 0.2, 1 - lp * 0.22, 1 + lp * 0.2); }
          else g.scale.set(1, 1, 1);
        } else if (p.x != null && p.z != null) {   // 다른 친구가 직접 움직이는 중: 받은 위치로 부드럽게 따라간다
          var fx = p.x - g.position.x, fz = p.z - g.position.z, fd = Math.hypot(fx, fz), k2 = Math.min(1, 0.18);
          if (!g.userData.init) { g.position.set(p.x, 0, p.z); g.userData.init = 1; fd = 0; }
          if (fd > 0.08) { g.position.x += fx * k2; g.position.z += fz * k2; g.rotation.y = Math.atan2(fx, fz); } else sw0 = 0;
          if (fd > 14) g.position.set(p.x, 0, p.z);
        } else { var q = pos(p.n, t), q2 = pos(p.n, t + 150); g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(q2.x - q.x, q2.z - q.z); }
        var sw = Math.sin(tt * 9 + p.n) * sw0, u = g.userData; u.body.position.y = Math.abs(sw) * 0.06; u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = sw * 0.8;
        var b = bub[p.n], em = g.userData.em; if (b && t - b.t < 3200) { em.visible = true; em.position.y = 3.9 + Math.sin(tt * 4) * 0.08; var ep = Math.min(1, (t - b.t) / 180), esc = ep < 1 ? (0.5 + 0.7 * Math.sin(ep * Math.PI * 0.7)) : 1, bs = em.userData.bs || (em.userData.bs = em.scale.clone()); em.scale.set(bs.x * esc, bs.y * esc, 1); } else em.visible = false;
      });
      smoke.forEach(function (sm, k) { var ph = ((tt * 0.5 + k / smoke.length) % 1); sm.position.set(-9 - 0.9 + ph * 1.6, 2.5 + ph * 3.2, -7); var z = 0.3 + ph * 0.9; sm.scale.set(z, z, z); sm.material.opacity = 0.85 * (1 - ph); });
      wheels.forEach(function (w, k) { w.position.y = 0.3 + Math.sin(tt * 6 + k) * 0.02; });
      train.position.y = Math.sin(tt * 5) * 0.012;
      clouds.forEach(function (c) { c.position.x += 0.012; if (c.position.x > 56) c.position.x = -56; });
      if (coins.length < 5 && t - lastCoin > 700) { lastCoin = t; spawnCoin(t); }
      coins.slice().forEach(function (c) { if (c.position.y > 0.72) c.position.y = Math.max(0.7, c.position.y - 0.09); else c.position.y = 0.7 + Math.abs(Math.sin(tt * 3.2 + c.userData.born)) * 0.14; c.rotation.y += 0.08; if (t - c.userData.born > 7000) { scene.remove(c); coins.splice(coins.indexOf(c), 1); } });
      frame.pt = t; renderer.render(scene, cam);
    }
    function destroy() { dead = true; removeEventListener('keydown', kd); removeEventListener('keyup', kd); cancelAnimationFrame(raf); removeEventListener('resize', resize); try { renderer.dispose(); } catch (e) {} if (cv.parentNode) cv.parentNode.removeChild(cv); }
    raf = requestAnimationFrame(frame);
    window.__l3info = function () { return renderer.info.render; }; return { me: function () { return mine.on ? { x: mine.x, z: mine.z } : null; }, set: set, emote: emote, destroy: destroy, coins: function () { return score; } };
  }
  window.Lobby3D = { create: create };
})();
