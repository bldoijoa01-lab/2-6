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
