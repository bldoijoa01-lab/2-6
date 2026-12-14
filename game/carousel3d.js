/* 둥글게 둥글게(캐러셀) 3D 무대: 로직(단위좌표)은 app.js 그대로, 그리는 것만 three.js 복셀 섬으로 */
(function () {
  var K = 1.4, R3 = 5 * K;   // 단위좌표 1 = 월드 5
  window.Car3D = {
    create: function (host, opt) {
      if (!window.THREE || !window.Arena3D || !Arena3D.buildChamp) return null;
      var cv = document.createElement('canvas'), rd;
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated';
      try { rd = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return null; }
      rd.setPixelRatio(1); rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFShadowMap; rd.outputEncoding = THREE.sRGBEncoding;
      host.insertBefore(cv, host.firstChild);
      var sc = new THREE.Scene(), land = opt.land, sky = new THREE.Color(opt.sky || '#7ec8f5');
      sc.background = sky; sc.fog = new THREE.Fog(sky, 40, 90);
      var cam = new THREE.PerspectiveCamera(34, 1, 0.1, 200), lw = 0, lh = 0;
      sc.add(new THREE.HemisphereLight(0xffffff, 0x9ad0a0, 0.78));
      var key = new THREE.DirectionalLight(0xfff6e0, 0.7); key.position.set(-6, 14, 8); key.castShadow = true; var smz = (host.clientWidth || innerWidth) < 800 ? 512 : 1024; key.shadow.mapSize.set(smz, smz);
      key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12; key.shadow.camera.far = 40; key.shadow.bias = -0.0006; sc.add(key);
      var mats = {}; function M(c) { return mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c })); }
      var BX = new THREE.BoxGeometry(1, 1, 1);
      function box(x, y, z, w, h, d, col, par, sh) { var m = new THREE.Mesh(BX, M(col)); m.scale.set(w, h, d); m.position.set(x, y, z); if (sh !== false) { m.castShadow = true; m.receiveShadow = true; } (par || sc).add(m); return m; }
      function dk(hex, f) { var c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); }
      var L0 = new THREE.Color(land[0]).getHex(), L1 = new THREE.Color(land[1]).getHex(), L2 = new THREE.Color(land[2]).getHex();
      // 바다
      var sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: new THREE.Color(opt.sea || '#2a6fb0') })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; sea.receiveShadow = true; sc.add(sea);
      var foam = []; for (var fi = 0; fi < 46; fi++) { var fa = Math.random() * 6.28, fr = (9 + Math.random() * 16) * K; var fm = box(Math.cos(fa) * fr, -1.15, Math.sin(fa) * fr, 0.9 + Math.random() * 0.8, 0.06, 0.28, 0xffffff, null, false); fm.userData.ph = Math.random() * 6.28; foam.push(fm); }
      // 섬: 계단식 층 + 잔디 윗면
      var isl = new THREE.Group(); sc.add(isl);
      function cyl(r, h, y, col, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, h, seg || 28), M(col)); m.position.y = y; m.castShadow = true; m.receiveShadow = true; isl.add(m); return m; }
      for (var li = 0; li < 6; li++) cyl(8.6 * K - li * 0.18, 0.5, -0.95 + li * 0.5, li % 2 ? dk(L2, 0.85) : L2, 28);
      cyl(8.7 * K, 0.35, 2.15, L1, 28); cyl(8.2 * K, 0.2, 2.45, L0, 28);
      var TOP = 2.55;
      var inner = cyl(6.2 * K, 0.1, TOP - 0.02, dk(L1, 1.05), 28);
      // 판자 길(도는 길)
      for (var pi = 0; pi < 72; pi++) { var pa = pi / 72 * 6.2832, pr = R3 * 0.5; var pb = box(Math.cos(pa) * pr * 1.0, TOP + 0.04, Math.sin(pa) * pr * 1.0, 0.62 * K, 0.1, 0.34 * K, pi % 2 ? dk(L0, 0.92) : dk(L0, 1.06), isl, false); pb.rotation.y = -pa; }
      // 가운데 나침반 문양
      box(0, TOP + 0.05, 0, 3.6 * K, 0.08, 0.3, dk(L1, 0.7), isl, false); box(0, TOP + 0.05, 0, 0.3, 0.08, 3.6 * K, dk(L1, 0.7), isl, false); box(0, TOP + 0.08, 0, 0.7, 0.1, 0.7, dk(L2, 0.9), isl, false);
      // 횃불 8개
      var flames = [];
      for (var ti = 0; ti < 8; ti++) { var ta = ti / 8 * 6.2832 + 0.39, tx = Math.cos(ta) * 8.0 * K, tz = Math.sin(ta) * 8.0 * K;
        box(tx, TOP + 0.6, tz, 0.3, 1.2, 0.3, 0x5a3a1e, isl); box(tx, TOP + 1.3, tz, 0.5, 0.18, 0.5, 0x3a2a1a, isl);
        var f1 = box(tx, TOP + 1.6, tz, 0.34, 0.5, 0.34, 0xff8a1a, isl, false), f2 = box(tx, TOP + 1.7, tz, 0.18, 0.34, 0.18, 0xffe27a, isl, false); f1.userData.ph = f2.userData.ph = ti * 2; flames.push([f1, f2]); }
      // 돌·풀
      for (var di = 0; di < 70; di++) { var da = Math.random() * 6.28, dr = (5.4 + Math.random() * 2.4) * K; if (di % 3 === 0) box(Math.cos(da) * dr, TOP + 0.12, Math.sin(da) * dr, 0.34, 0.24, 0.3, 0xaab0bc, isl); else { box(Math.cos(da) * dr, TOP + 0.2, Math.sin(da) * dr, 0.1, 0.36, 0.1, 0x3f9a45, isl, false); box(Math.cos(da) * dr + 0.12, TOP + 0.15, Math.sin(da) * dr, 0.1, 0.26, 0.1, 0x6fcf6a, isl, false); } }
      // 구름
      var clouds = []; for (var ci = 0; ci < 6; ci++) { var cg = new THREE.Group(); for (var cj = 0; cj < 4; cj++) box(cj * 1.1 - 1.6, (cj % 2) * 0.35, 0, 1.4, 0.8, 1.2, 0xffffff, cg, false); cg.position.set(-30 + ci * 12, 9 + (ci % 3) * 2, -22 - (ci % 2) * 6); sc.add(cg); clouds.push(cg); }
      // 학기 테마 파티클
      var sem = (opt.sem | 0) % 6;
      var ambCols = [0xffc2d4, 0xf6d08a, 0xffffff, 0xa5f3fc, 0xff7832, 0xd8b4fe];
      var ambCount = 28, ambPos = new Float32Array(ambCount * 3);
      for (var ai = 0; ai < ambCount; ai++) {
        ambPos[ai * 3] = (Math.random() - 0.5) * 30;
        ambPos[ai * 3 + 1] = TOP + 0.5 + Math.random() * 9.5;
        ambPos[ai * 3 + 2] = (Math.random() - 0.5) * 30;
      }
      var ambGeo = new THREE.BufferGeometry();
      ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
      var ambMat = new THREE.PointsMaterial({ color: ambCols[sem] || 0xffc2d4, size: 0.28, transparent: true, opacity: 0.85 });
      sc.add(new THREE.Points(ambGeo, ambMat));
      // 캐릭터 풀
      var pool = {}, itemTex = {}, fxs = [], _fxFree = [], _fxTotal = 0;
      var _pG = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      function spawnCarFx(x, y, z, vx, vy, vz, col, l) {
        var m = _fxFree.pop();
        if (!m) {
          if (_fxTotal >= 48) return;
          _fxTotal++;
          m = new THREE.Mesh(_pG, new THREE.MeshBasicMaterial({ color: col, transparent: true }));
          sc.add(m);
        } else {
          m.material.color.setHex(col); m.material.opacity = 1; m.visible = true;
        }
        m.position.set(x, y, z);
        fxs.push({ m: m, vx: vx, vy: vy, vz: vz, l: l });
      }
      // 3D 포탈 (도착·출발 공용): 보라 소용돌이 + 어두운 코어 + 바닥 빛무리
      var carPortal = new THREE.Group(), carPortalTex = null, carPortalDisc, carPortalR1, carPortalR2;
      (function () {
        carPortal.visible = false; sc.add(carPortal);
        var pcv = document.createElement('canvas'); pcv.width = pcv.height = 128; var pg = pcv.getContext('2d');
        var prg = pg.createRadialGradient(64, 64, 4, 64, 64, 62);
        prg.addColorStop(0, 'rgba(255,255,255,1)'); prg.addColorStop(0.35, 'rgba(255,255,255,.55)'); prg.addColorStop(1, 'rgba(255,255,255,0)');
        pg.fillStyle = prg; pg.fillRect(0, 0, 128, 128);
        for (var arm = 0; arm < 4; arm++) {
          pg.beginPath();
          for (var i = 0; i <= 40; i++) { var t = i / 40, a = arm * Math.PI / 2 + t * 5.2, r = 6 + t * 54; var x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; i ? pg.lineTo(x, y) : pg.moveTo(x, y); }
          pg.strokeStyle = 'rgba(255,255,255,.9)'; pg.lineWidth = 7; pg.stroke();
        }
        carPortalTex = new THREE.CanvasTexture(pcv);
        carPortalDisc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32), new THREE.MeshBasicMaterial({ map: carPortalTex, color: 0xc77dff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        carPortalDisc.position.set(0, 1.55, 0.04); carPortal.add(carPortalDisc);
        var pCore = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28), new THREE.MeshBasicMaterial({ color: 0x0b0418, transparent: true, opacity: 0.94, depthWrite: false, side: THREE.DoubleSide }));
        pCore.position.y = 1.55; carPortal.add(pCore);
        var pGlow = new THREE.Mesh(new THREE.CircleGeometry(2.1, 28), new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.32, depthWrite: false }));
        pGlow.rotation.x = -Math.PI / 2; pGlow.position.y = 0.05; carPortal.add(pGlow);
        carPortalR1 = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.44, 24), new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
        carPortalR1.position.set(0, 1.55, 0.06); carPortal.add(carPortalR1);
        carPortalR2 = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.06, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, depthWrite: false, side: THREE.DoubleSide }));
        carPortalR2.position.set(0, 1.55, 0.08); carPortal.add(carPortalR2);
      })();
      function toW(ux, uy, phi) { var c = Math.cos(phi), s = Math.sin(phi); return { x: (ux * c - uy * s) * R3, z: (ux * s + uy * c) * R3 }; }
      function itemSprite(k) {
        var t = itemTex[k]; if (!t) { var ic = opt.itemIc(k); if (!ic) return null; var tx = new THREE.CanvasTexture(ic); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; t = itemTex[k] = new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }); }
        var sp = new THREE.Sprite(t); sp.scale.set(0.5, 0.5, 1); return sp;
      }
      function getUnit(key, mk) { var r = pool[key]; if (!r) { r = pool[key] = mk(); sc.add(r.g); } return r; }
      var tmp = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP);
      function proj(x, y, z) { tmp.set(x, y, z).project(cam); return { x: (tmp.x * 0.5 + 0.5) * lw, y: (-tmp.y * 0.5 + 0.5) * lh }; }
      function resize() {
        lw = host.clientWidth || innerWidth; lh = host.clientHeight || innerHeight; rd.setSize(lw, lh, false); cam.aspect = lw / lh;
        var th = Math.tan(cam.fov * Math.PI / 360), pit = 44 * Math.PI / 180, d = Math.max(11.4 * K * 0.95 / (th * cam.aspect), 9.4 * K * 0.95 / th * 0.98 * Math.sin(pit) / 0.848 + 1.2);
        cam.position.set(0, TOP + d * Math.sin(pit), d * Math.cos(pit) + 0.4); cam.lookAt(0, TOP, 0.3 + (lw < 600 ? 0 : 0)); cam.updateProjectionMatrix();
      }
      resize();
      var lastNow = 0;
      var api = {
        resize: resize,
        pick: function (cx, cy, phi) {
          var r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), cam);
          var h = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, h)) return null;
          var c = Math.cos(-phi), s = Math.sin(-phi), X = h.x / R3, Z = h.z / R3; return { x: X * c - Z * s, y: X * s + Z * c };
        },
        frame: function (st, now) {
          if (document.hidden) return [];
          var dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 1 / 60;
          lastNow = now;
          var step60 = dt * 60;
          var T = now / 1000, LB = [], phi = st.phi || 0, cfg = opt;
          foam.forEach(function (f) { f.position.x += 0.24 * dt; if (f.position.x > 26) f.position.x = -26; f.scale.x = 0.9 + Math.sin(T * 1.4 + f.userData.ph) * 0.4; });
          flames.forEach(function (f, i) { var fl = Math.sin(T * 9 + f[0].userData.ph) > 0 ? 1 : 0; f[0].scale.y = 0.5 + fl * 0.18; f[1].scale.y = 0.34 + fl * 0.12; });
          clouds.forEach(function (c, i) { c.position.x += 0.6 * dt; if (c.position.x > 40) c.position.x = -40; });
          var ap = ambGeo.attributes.position;
          var avy = sem === 4 ? 0.9 : sem === 1 ? -0.3 : sem === 5 ? -0.22 : sem === 2 ? -0.55 : -0.42;
          var avx = sem === 1 ? 0.95 : 0;
          for (var ai2 = 0; ai2 < ambCount; ai2++) {
            var ay = ap.getY(ai2) + avy * dt;
            if (avy > 0 && ay > TOP + 10.5) ay = TOP + 0.5;
            else if (avy < 0 && ay < TOP + 0.2) ay = TOP + 10.2;
            var ax = ap.getX(ai2) + avx * dt + Math.sin(T * (sem === 2 ? 1.8 : 1.1) + ai2) * (sem === 2 ? 0.015 : 0.008);
            if (ax > 15) ax = -15; else if (ax < -15) ax = 15;
            ap.setY(ai2, ay); ap.setX(ai2, ax);
          }
          ap.needsUpdate = true;
          var seen = {};
          if (st.ready) {
            st.cs.forEach(function (cc) {
              var key = 'c' + cc.i, r = getUnit(key, function () {
                var g = new THREE.Group(), ch = Arena3D.buildChamp(cc.name, 1, false, cfg.group(cc.name)); g.add(ch);
                var ped = box(0, 0.11, 0, 1.0, 0.22, 1.0, cfg.costCol(cc.name), g), ped2 = box(0, 0.24, 0, 0.84, 0.08, 0.84, 0x2b2347, g, false);
                var ic = itemSprite(cc.item); if (ic) g.add(ic); return { g: g, ch: ch, ic: ic, name: cc.name };
              });
              seen[key] = 1; if (cc.by) { r.g.visible = false; return; }
              var a = cc.i / st.N * 6.2832 + st.rt * cfg.ROT - Math.PI / 2, w = toW(Math.cos(a) * cfg.RING, Math.sin(a) * cfg.RING, phi);
              r.g.visible = true; r.g.scale.setScalar(1.5); r.g.position.set(w.x, TOP + 0.02, w.z); r.ch.position.y = 0.26 + Math.abs(Math.sin(T * 3 + cc.i)) * 0.12; r.ch.rotation.y = Math.sin(T * 1.5 + cc.i) * 0.3;
              if (r.ic) { r.ic.position.set(0, 2.0 + Math.sin(T * 3 + cc.i) * 0.1, 0); if (r.ic.material) r.ic.material.rotation = Math.sin(T * 2.2 + cc.i) * 0.14; }
              var sp = proj(w.x, TOP - 0.1, w.z + 0.8); LB.push({ t: cc.name, x: sp.x, y: sp.y + 8, c: '#2b2347', o: '#fff' });
            });
            st.ps.forEach(function (p, i) {
              var key = 'p' + i, r = getUnit(key, function () {
                var g = new THREE.Group(), ch = Arena3D.buildChamp(p.spr, 1, !p.me, cfg.group(p.spr)); g.add(ch);
                var cage = new THREE.Group(); box(0, 0.05, 0, 1.5, 0.1, 1.5, 0x46407a, cage, false); [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]].forEach(function (o) { box(o[0], 0.3, o[1], 0.12, 0.6, 0.12, 0xffe14d, cage); }); g.add(cage);
                return { g: g, ch: ch, cage: cage, spr: p.spr, lx: 0, lz: 0, mv: 0, ang: 0, cageT: 0, cageSpark: false };
              });
              seen[key] = 1;
              var w = toW(p.x, p.y, phi), dx = w.x - r.lx, dz = w.z - r.lz, sp2 = Math.hypot(dx, dz);
              var a1 = 1 - Math.pow(1 - 0.35, step60), m1 = 1 - Math.pow(1 - 0.3, step60), m0 = Math.pow(0.82, step60), a0 = 1 - Math.pow(1 - 0.1, step60);
              if (sp2 > 0.24 * dt) { r.ang += angDiff(Math.atan2(dx, dz), r.ang) * a1; r.mv += (1 - r.mv) * m1; }
              else { r.mv *= m0; r.ang += angDiff(0, r.ang) * a0; }
              r.lx = w.x; r.lz = w.z;
              var hop = Math.abs(Math.sin(T * 14 + i)) * 0.14 * r.mv, b = r.ch.userData.body;
              var scU = 1.5, extraY = 0;
              if (p.me) {
                if (st.enterScale != null && st.enterScale < 1) {
                  scU *= Math.max(0.05, st.enterScale);
                  extraY += Math.sin(st.enterScale * Math.PI) * 0.45;
                }
                if (st.exitDive > 0) {
                  scU *= Math.max(0.03, 1 - st.exitDive);
                  extraY += Math.sin(st.exitDive * Math.PI) * 0.4;
                  if (st.exitDive > 0.1 && !r.exitBurst) {
                    r.exitBurst = true;
                    for (var ei = 0; ei < 14; ei++) {
                      var ea = ei / 14 * 6.2832 + Math.random() * 0.3, esp = 1.6 + Math.random() * 1.8;
                      spawnCarFx(w.x, TOP + 0.8, w.z, Math.cos(ea) * esp, 1.6 + Math.random() * 2.0, Math.sin(ea) * esp, [0xc77dff, 0xffffff, 0x38bdf8][ei % 3], 0.55);
                    }
                  }
                } else { r.exitBurst = false; }
              }
              r.g.scale.setScalar(scU); r.g.position.set(w.x, TOP + 0.02 + hop + extraY, w.z); r.ch.rotation.y = r.ang;
              if (b) { b.rotation.z = Math.sin(T * 14 + i) * 0.1 * r.mv; b.scale.y = 1 + Math.sin(T * 2.6 + i) * 0.025 * (1 - r.mv); }
              if (!st.goDone) {
                r.cageT = 0; r.cageSpark = false;
                r.cage.visible = true; r.cage.position.y = Math.abs(Math.sin(T * 10 + i)) * 0.03; r.cage.rotation.y = Math.sin(T * 22 + i) * 0.035; r.cage.scale.set(1, 1, 1);
              } else {
                r.cage.rotation.y = 0;
                if (!r.cageSpark) {
                  r.cageSpark = true;
                  for (var si = 0; si < 8; si++) {
                    var sa = si / 8 * 6.2832 + Math.random() * 0.3, ssp = 1.4 + Math.random() * 1.4;
                    spawnCarFx(w.x + Math.cos(sa) * 0.7, TOP + 0.45, w.z + Math.sin(sa) * 0.7, Math.cos(sa) * ssp, 1.4 + Math.random() * 1.6, Math.sin(sa) * ssp, [0xffe14d, 0xffffff, 0x9ad0ff][si % 3], 0.45);
                  }
                }
                r.cageT = Math.min(0.25, r.cageT + dt);
                var pCage = r.cageT / 0.25, eCage = pCage * pCage;
                r.cage.position.y = -0.85 * eCage;
                r.cage.scale.set(1 - 0.25 * eCage, Math.max(0.05, 1 - 0.95 * eCage), 1 - 0.25 * eCage);
                r.cage.visible = r.cageT < 0.25;
              }
              if (p.got && !r.gi) { r.gi = itemSprite(p.got.item); if (r.gi) { r.gi.position.y = 2.1; r.g.add(r.gi); } }
              var sp = proj(w.x, TOP + 2.9 + hop, w.z);
              if (p.me) LB.push({ t: '나', x: sp.x, y: sp.y - 4, c: '#2b2347', o: '#ffe14d' }); else LB.push({ t: (p.name || '').slice(0, 6), x: sp.x, y: proj(w.x, TOP - 0.15, w.z + 0.8).y + 10, c: '#4a2f8a', o: '#fff' });
            });
          }
          Object.keys(pool).forEach(function (k) { if (!seen[k]) pool[k].g.visible = false; });
          var portalOpen = Math.max(st.enterP || 0, st.exitP || 0);
          if (st.ready && st.me && portalOpen > 0.01) {
            var pw = toW(st.me.hx, st.me.hy, phi);
            carPortal.visible = true;
            carPortal.position.set(pw.x, TOP + 0.04, pw.z);
            carPortal.scale.setScalar(Math.max(0.05, portalOpen) * 1.35 * (1 + 0.04 * Math.sin(T * 8)));
            carPortalDisc.rotation.z -= dt * 3.8;
            carPortalR1.rotation.z += dt * 2.5; carPortalR1.scale.setScalar(1 + 0.06 * Math.sin(T * 6));
            carPortalR2.rotation.z -= dt * 3.1; carPortalR2.scale.setScalar(1 + 0.06 * Math.cos(T * 6));
          } else {
            carPortal.visible = false;
          }
          // 이펙트: 새 fx 를 입자로
          st.fx.forEach(function (f) { if (f.s3 || !f.u) return; f.s3 = 1; var w = toW(f.u.x, f.u.y, phi); for (var i = 0; i < 18; i++) { var a = Math.random() * 6.28, sp = 1 + Math.random() * 2; spawnCarFx(w.x, TOP + 0.8, w.z, Math.cos(a) * sp, 2 + Math.random() * 2.5, Math.sin(a) * sp, [0xffffff, 0xffe14d, 0x9ad0ff][i % 3], 1); } });
          for (var q = fxs.length - 1; q >= 0; q--) {
            var e = fxs[q];
            e.l -= 1.5 * dt;
            e.vy -= 7.2 * dt;
            e.m.position.x += e.vx * dt;
            e.m.position.y += e.vy * dt;
            e.m.position.z += e.vz * dt;
            e.m.material.opacity = Math.max(0, Math.min(1, e.l));
            if (e.l <= 0) { e.m.visible = false; _fxFree.push(e.m); fxs.splice(q, 1); }
          }
          rd.render(sc, cam);
          return LB;
        },
        dispose: function () {
          /* 종료 시 장면의 지오메트리·재질·텍스처를 모두 dispose: 공유 지오메트리(GCACHE 등)에 이 렌더러의 'dispose' 리스너가 남아
             렌더러·WebGL 컨텍스트가 계속 붙잡히는 누수 방지. (공유 자원은 아레나가 다음 사용 때 알아서 다시 올림) */
          try {
            sc.traverse(function (o) {
              if (o.geometry && o.geometry.dispose) o.geometry.dispose();
              var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
              ms.forEach(function (m) { if (m && m.dispose) m.dispose(); });
            });
            Object.keys(mats).forEach(function (k) { mats[k].dispose(); });
            Object.keys(itemTex).forEach(function (k) { var t = itemTex[k]; if (t) { if (t.map) t.map.dispose(); t.dispose(); } });
            if (carPortalTex) carPortalTex.dispose();
            _pG.dispose(); BX.dispose();
            fxs.length = 0; pool = {};
          } catch (e) {}
          try { rd.dispose(); rd.forceContextLoss(); } catch (e) {} if (cv.parentNode) cv.parentNode.removeChild(cv);
        }
      };
      function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d; }
      return api;
    }
  };
})();
