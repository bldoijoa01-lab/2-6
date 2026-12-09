/* 3D 대기실: 전체 화면 복셀 광장. 참가자 펫이 돌아다니고(위치는 시간+번호로 계산 → 모두에게 같게 보임), 이모트 말풍선, 떨어지는 코인 줍기 */
(function () {
  function rngOf(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function skyTex() {
    var c = document.createElement('canvas'); c.width = 4; c.height = 256; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#3a2f8f'); gr.addColorStop(0.45, '#b46ad8'); gr.addColorStop(0.75, '#ff9a8a'); gr.addColorStop(1, '#ffd9a0'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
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
  function box(g, w, h, d, x, y, z, col, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; }
  function buildPet(n) {
    var g = new THREE.Group(), col = COLS[Math.abs(n) % COLS.length], hat = COLS[(Math.abs(n) * 3 + 2) % COLS.length], s = 1.5;
    var body = new THREE.Group(); g.add(body); body.scale.set(s, s, s);
    box(body, 0.44, 0.34, 0.42, 0, 0.26, 0, col); box(body, 0.32, 0.2, 0.04, 0, 0.24, 0.2, 0xfef3c7);
    box(body, 0.12, 0.18, 0.12, -0.14, 0.5, 0, col); box(body, 0.12, 0.18, 0.12, 0.14, 0.5, 0, col); box(body, 0.14, 0.12, 0.18, 0, 0.2, -0.26, col);
    box(body, 0.07, 0.07, 0.03, -0.1, 0.32, 0.22, 0x0f172a); box(body, 0.07, 0.07, 0.03, 0.1, 0.32, 0.22, 0x0f172a);
    box(body, 0.3, 0.06, 0.3, 0, 0.62, 0, hat); box(body, 0.16, 0.12, 0.16, 0, 0.7, 0, hat);
    var legs = [box(body, 0.1, 0.1, 0.1, -0.12, 0.05, 0.1, col), box(body, 0.1, 0.1, 0.1, 0.12, 0.05, 0.1, col)];
    g.userData = { body: body, legs: legs };
    return g;
  }
  function create(host, opt) {
    opt = opt || {};
    var W = function () { return host.clientWidth || innerWidth; }, H = function () { return host.clientHeight || innerHeight; };
    var renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(W(), H());
    var cv = renderer.domElement; cv.className = 'l3-cv'; host.insertBefore(cv, host.firstChild);
    var scene = new THREE.Scene(); scene.background = skyTex(); scene.fog = new THREE.Fog(0xf3b6a0, 22, 46);
    var cam = new THREE.PerspectiveCamera(48, W() / H(), 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xffe6d0, 0x6a5a9a, 0.95));
    var sun = new THREE.DirectionalLight(0xffb27a, 1.0); sun.position.set(-8, 10, 6); scene.add(sun);
    var rnd = rngOf(opt.seed || 7);
    // 땅
    var ground = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.5, 1.2, 28), new THREE.MeshLambertMaterial({ color: 0x6cc36a, flatShading: true })); ground.position.y = -0.6; scene.add(ground);
    var path = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.04, 28), new THREE.MeshLambertMaterial({ color: 0xe8d29a })); path.position.y = 0.02; scene.add(path);
    var sea = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 0.1, 24), new THREE.MeshLambertMaterial({ color: 0x4aa8e8 })); sea.position.y = -1.3; scene.add(sea);
    var i, a, r;
    // 잔디 조각·꽃
    for (i = 0; i < 90; i++) { a = rnd() * 6.283; r = 2 + rnd() * 8; var fl = rnd() < 0.3; box(scene, fl ? 0.14 : 0.1, fl ? 0.16 : 0.3, fl ? 0.14 : 0.1, Math.cos(a) * r, fl ? 0.1 : 0.15, Math.sin(a) * r, fl ? [0xff6fa8, 0xfff06a, 0xffffff, 0xb78cff][i % 4] : 0x4fae52); }
    // 나무 테두리
    for (i = 0; i < 16; i++) {
      a = i / 16 * 6.283 + rnd() * 0.2; r = 8.3 + rnd() * 1.4; if (Math.sin(a) > 0.35) continue; var tx = Math.cos(a) * r, tz = Math.sin(a) * r, sc = 0.8 + rnd() * 0.5, pink = i % 3 === 0;
      box(scene, 0.4 * sc, 1.4 * sc, 0.4 * sc, tx, 0.7 * sc, tz, 0x7a5230);
      box(scene, 1.9 * sc, 0.9 * sc, 1.9 * sc, tx, 1.7 * sc, tz, pink ? 0xf6a8c8 : 0x3fae5a); box(scene, 1.3 * sc, 0.8 * sc, 1.3 * sc, tx, 2.4 * sc, tz, pink ? 0xffc2dc : 0x57c96d); box(scene, 0.7 * sc, 0.6 * sc, 0.7 * sc, tx, 3.0 * sc, tz, pink ? 0xffd9ea : 0x72dc82);
    }
    // 울타리
    for (i = 0; i < 40; i++) { a = i / 40 * 6.283; if (Math.sin(a) > 0.5) continue; var p = box(scene, 0.12, 0.6, 0.5, Math.cos(a) * 7.6, 0.3, Math.sin(a) * 7.6, 0xc99a62); p.rotation.y = -a; }
    // 가운데 캠프파이어 + 벤치
    for (i = 0; i < 8; i++) { a = i / 8 * 6.283; box(scene, 0.34, 0.26, 0.34, Math.cos(a) * 0.9, 0.13, Math.sin(a) * 0.9, 0x8d8d9b); }
    var fire = box(scene, 0.5, 0.7, 0.5, 0, 0.45, 0, 0xff8a2a), fire2 = box(scene, 0.28, 0.5, 0.28, 0, 0.8, 0, 0xffd24a); fire.material.emissive = new THREE.Color(0x802000); fire2.material.emissive = new THREE.Color(0x806000);
    var fl2 = new THREE.PointLight(0xff9a3a, 1.4, 9); fl2.position.set(0, 1.2, 0); scene.add(fl2);
    [[-3.6, 3.4, 0.6], [3.8, 3.2, -0.6]].forEach(function (b) { var bn = new THREE.Group(); box(bn, 1.6, 0.14, 0.5, 0, 0.45, 0, 0xc78a4a); box(bn, 1.6, 0.5, 0.1, 0, 0.75, -0.22, 0xb67a3c); box(bn, 0.12, 0.45, 0.4, -0.7, 0.22, 0, 0x7a5230); box(bn, 0.12, 0.45, 0.4, 0.7, 0.22, 0, 0x7a5230); bn.position.set(b[0], 0, b[1]); bn.rotation.y = b[2] + 3.14; scene.add(bn); });
    // 반딧불
    var fgm = new THREE.BufferGeometry(), fp = new Float32Array(60 * 3); for (i = 0; i < 60; i++) { fp[i * 3] = (rnd() - 0.5) * 20; fp[i * 3 + 1] = 0.5 + rnd() * 3.5; fp[i * 3 + 2] = (rnd() - 0.5) * 20; } fgm.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    var flies = new THREE.Points(fgm, new THREE.PointsMaterial({ color: 0xfff3a0, size: 0.16, transparent: true, opacity: 0.9 })); scene.add(flies);
    // 플레이어
    var pl = {}, list = [], bub = {}, coins = [], score = 0, dead = false, raf = 0, ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), lastCoin = 0;
    function pos(n, t) { var q = (Math.abs(n) % 97) * 1.7; return { x: Math.sin(t / 3300 + q) * Math.cos(t / 7100 + q * 0.6) * 5.4, z: Math.sin(t / 2700 + q * 1.3 + 1) * 3.6 + 0.6 }; }
    function set(ps) {
      list = ps; var seen = {};
      ps.forEach(function (p) {
        seen[p.n] = 1;
        if (!pl[p.n]) {
          var g = buildPet(p.n), spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(p.name, p.n === opt.me ? '#ffe14d' : 'rgba(20,16,50,.82)', p.n === opt.me ? '#2c1b02' : '#fff'), depthTest: false, transparent: true })); spr.scale.set(2.6, 0.65, 1); spr.position.y = 1.85; spr.renderOrder = 5; g.add(spr);
          var sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })); sh.rotation.x = -1.5708; sh.position.y = 0.03; g.add(sh);
          var em = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); em.scale.set(1.1, 1.1, 1); em.position.y = 2.75; em.visible = false; em.renderOrder = 6; g.add(em);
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
    cv.addEventListener('pointerdown', pick);
    function resize() { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.fov = cam.aspect < 1 ? 62 : 48; cam.updateProjectionMatrix(); }
    addEventListener('resize', resize); resize();
    function frame() {
      if (dead) return; raf = requestAnimationFrame(frame);
      if (!cv.isConnected) { destroy(); return; }
      var t = Date.now(), tt = t / 1000;
      var ca = Math.sin(tt * 0.12) * 0.35; cam.position.set(Math.sin(ca) * 11, 8.2, Math.cos(ca) * 11 + 2); cam.lookAt(0, 0.4, 0.4);
      list.forEach(function (p) {
        var g = pl[p.n]; if (!g) return; var q = pos(p.n, t), q2 = pos(p.n, t + 150), moving = Math.hypot(q2.x - q.x, q2.z - q.z);
        g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(q2.x - q.x, q2.z - q.z);
        var hop = Math.abs(Math.sin(tt * 7 + p.n)) * 0.18; g.userData.body.position.y = hop; g.userData.body.rotation.z = Math.sin(tt * 7 + p.n) * 0.08;
        var b = bub[p.n], em = g.userData.em; if (b && t - b.t < 3200) { em.visible = true; em.position.y = 2.75 + Math.sin(tt * 4) * 0.08; } else em.visible = false;
      });
      fire.scale.y = 1 + Math.sin(tt * 11) * 0.12; fire2.scale.y = 1 + Math.sin(tt * 15 + 1) * 0.2; fl2.intensity = 1.3 + Math.sin(tt * 13) * 0.25;
      var fa = flies.geometry.attributes.position; for (i = 0; i < 60; i++) fa.array[i * 3 + 1] += Math.sin(tt * 1.5 + i) * 0.003; fa.needsUpdate = true;
      if (coins.length < 5 && t - lastCoin > 700) { lastCoin = t; spawnCoin(t); }
      coins.slice().forEach(function (c) { c.position.y = Math.max(0.7, c.position.y - 0.09); c.rotation.y += 0.08; if (t - c.userData.born > 7000) { scene.remove(c); coins.splice(coins.indexOf(c), 1); } });
      renderer.render(scene, cam);
    }
    function destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', resize); try { renderer.dispose(); } catch (e) {} if (cv.parentNode) cv.parentNode.removeChild(cv); }
    raf = requestAnimationFrame(frame);
    return { set: set, emote: emote, destroy: destroy, coins: function () { return score; } };
  }
  window.Lobby3D = { create: create };
})();
