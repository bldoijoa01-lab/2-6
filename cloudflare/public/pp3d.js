/* 맞드라이브 3D 뷰 (three.js r149). 코트 좌표(cx -1..1, cy 0..1, cz 높이)를 3D 월드로 옮겨 그림.
   관중석·LED 광고판·다리가 있는 탁구대·전신 선수(2본 IK 팔) · 스윙 모션.
   window.PP3D.create(parent, opts) → { resize, render, project, pointerX, dispose } (WebGL을 못 쓰면 null) */
(function () {
  var TW = 0.76, TL = 1.37, TY = 0.76;   // 탁구대 반폭, 반길이, 윗면 높이 (m)
  function lerp(a, b, t) { return a + (b - a) * t; }

  function create(parent, opts) {
    var T = window.THREE; if (!T) return null;
    opts = opts || {};
    var renderer;
    try { renderer = new T.WebGLRenderer({ antialias: !opts.lite, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    var dom = renderer.domElement; dom.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;pointer-events:none';
    parent.insertBefore(dom, parent.firstChild);
    var scene = new T.Scene(); scene.background = new T.Color(0x1a1040); scene.fog = new T.Fog(0x1a1040, 9, 22);
    var cam = new T.PerspectiveCamera(50, 1, 0.1, 60), camX = 0, W = 1, H = 1, myRole = 1, tm = 0, hit = 0;

    // ---- 조명 ----
    scene.add(new T.HemisphereLight(0xcdb8ff, 0x2a1659, 0.95));
    var dl = new T.DirectionalLight(0xffffff, 0.9); dl.position.set(2, 6, 3); scene.add(dl);
    var sp = new T.PointLight(0xffffff, 0.6, 12); sp.position.set(0, 3.2, 0); scene.add(sp);

    function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
    function box(w, h, d, c) { return new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); }

    // ---- 바닥(보라색 코트) ----
    var floor = new T.Mesh(new T.PlaneGeometry(40, 40), mat(0x5b3bb8)); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    var inner = new T.Mesh(new T.PlaneGeometry(7.6, 12.2), mat(0x6a47cf)); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.004; scene.add(inner);

    // ---- 탁구대 ----
    var table = new T.Group(); scene.add(table);
    var top = box(TW * 2, 0.04, TL * 2, 0x4c9be0); top.position.y = TY - 0.02; table.add(top);
    function line(w, d, x, z) { var l = box(w, 0.002, d, 0xffffff); l.position.set(x, TY + 0.001, z); table.add(l); }
    line(TW * 2, 0.03, 0, -TL + 0.015); line(TW * 2, 0.03, 0, TL - 0.015); line(0.03, TL * 2, -TW + 0.015, 0); line(0.03, TL * 2, TW - 0.015, 0); line(0.012, TL * 2, 0, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { var l = box(0.07, TY - 0.04, 0.07, 0x20232f); l.position.set(p[0] * (TW - 0.12), (TY - 0.04) / 2, p[1] * (TL - 0.3)); table.add(l); });
    var bar = box(TW * 2 - 0.3, 0.05, 0.05, 0x20232f); bar.position.set(0, 0.3, 0); table.add(bar);
    // 네트
    var netC = document.createElement('canvas'); netC.width = 64; netC.height = 16; var nx = netC.getContext('2d'); nx.fillStyle = 'rgba(255,255,255,0.16)'; nx.fillRect(0, 0, 64, 16); nx.strokeStyle = 'rgba(255,255,255,0.8)'; nx.lineWidth = 1; for (var i = 0; i <= 64; i += 4) { nx.beginPath(); nx.moveTo(i, 0); nx.lineTo(i, 16); nx.stroke(); } for (var j = 0; j <= 16; j += 4) { nx.beginPath(); nx.moveTo(0, j); nx.lineTo(64, j); nx.stroke(); }
    var netTex = new T.CanvasTexture(netC); netTex.magFilter = T.NearestFilter;
    var net = new T.Mesh(new T.PlaneGeometry(TW * 2 + 0.3, 0.1525), new T.MeshBasicMaterial({ map: netTex, transparent: true, side: T.DoubleSide })); net.position.set(0, TY + 0.076, 0); table.add(net);
    var tape = box(TW * 2 + 0.3, 0.018, 0.012, 0xffffff); tape.position.set(0, TY + 0.153, 0); table.add(tape);
    [-1, 1].forEach(function (s) { var p = box(0.025, 0.19, 0.025, 0x20232f); p.position.set(s * (TW + 0.15), TY + 0.095, 0); table.add(p); });

    // ---- 광고판 + 관중석 ----
    function adTexture() {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 96; var g = c.getContext('2d');
      g.fillStyle = '#0d0a22'; g.fillRect(0, 0, 1024, 96);
      g.strokeStyle = '#a78bfa'; g.lineWidth = 3; g.strokeRect(2, 2, 1020, 92);
      g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '800 40px sans-serif';
      for (var k = 0; k < 2; k++) {
        var ox = k * 512; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(ox + 28, 28, 40, 40); g.fillRect(ox + 36, 36, 24, 24);
        g.fillStyle = '#fff'; g.fillText('오송고 2-6', ox + 84, 40); g.font = '700 18px sans-serif'; g.fillStyle = '#c4b5fd'; g.fillText('YOUR TURN NOW', ox + 86, 72); g.font = '800 40px sans-serif';
      }
      var t = new T.CanvasTexture(c); t.anisotropy = 4; t.wrapS = T.RepeatWrapping; return t;
    }
    var adT = adTexture(), adMat = new T.MeshBasicMaterial({ map: adT });
    function board(w, x, z, ry) { var m = new T.Mesh(new T.PlaneGeometry(w, w * 96 / 1024 * 1.0), adMat); m.position.set(x, 0.55, z); m.rotation.y = ry; scene.add(m); return m; }
    var b1 = board(11, 0, -4.6, 0); b1.scale.set(1, 1, 1);
    board(8, -3.9, -1.2, Math.PI / 2); board(8, 3.9, -1.2, -Math.PI / 2); board(8, -3.9, 3.6, Math.PI / 2); board(8, 3.9, 3.6, -Math.PI / 2);
    // 관중 (InstancedMesh)
    var crowdN = opts.lite ? 120 : 360, headG = new T.SphereGeometry(0.15, 6, 5), bodyG = new T.BoxGeometry(0.32, 0.36, 0.2);
    var heads = new T.InstancedMesh(headG, new T.MeshLambertMaterial({ color: 0xffffff }), crowdN), bodies = new T.InstancedMesh(bodyG, new T.MeshLambertMaterial({ color: 0xffffff }), crowdN);
    var pos = [], dummy = new T.Object3D(), col = new T.Color(), SK = [0xf1c08e, 0xffd9b8, 0xc98f5f, 0xe0ac7c], SHIRT = [0x7c3aed, 0xa855f7, 0x6366f1, 0xec4899, 0x22d3ee, 0xf59e0b, 0xffffff, 0x8b5cf6];
    (function () {
      var n = 0, rows = 4;
      function stand(x0, z0, dx, dz, len, rx, rz, ry) {   // 한 변의 관중석: rows 단 계단
        var per = Math.ceil(crowdN / 3 / rows);
        for (var r = 0; r < rows && n < crowdN; r++) for (var k = 0; k < per && n < crowdN; k++) {
          var t = k / Math.max(1, per - 1) - 0.5;
          var x = x0 + dx * t * len + rx * r, z = z0 + dz * t * len + rz * r, y = 0.5 + r * 0.55;
          pos.push({ x: x, y: y, z: z, ry: ry, ph: Math.random() * 6.28 });
          heads.setColorAt(n, col.setHex(SK[(Math.random() * SK.length) | 0])); bodies.setColorAt(n, col.setHex(SHIRT[(Math.random() * SHIRT.length) | 0])); n++;
        }
      }
      stand(0, -5.4, 1, 0, 13, 0, -0.9, 0); stand(-4.7, 1, 0, 1, 11, -0.9, 0, Math.PI / 2); stand(4.7, 1, 0, 1, 11, 0.9, 0, -Math.PI / 2);
      for (var q = n; q < crowdN; q++) { pos.push({ x: 0, y: -10, z: 0, ry: 0, ph: 0 }); heads.setColorAt(q, col.setHex(0)); bodies.setColorAt(q, col.setHex(0)); }
    })();
    scene.add(heads); scene.add(bodies);
    // 관중석 단 (바닥판)
    function step(w, d, h, x, y, z, ry) { var s = box(w, h, d, 0x23164f); s.position.set(x, y, z); s.rotation.y = ry || 0; scene.add(s); }
    for (var r = 0; r < 4; r++) { step(15, 1, 0.5 + r * 0.55, 0, (0.5 + r * 0.55) / 2 - 0.25, -5.4 - r * 0.9, 0); step(1, 13, 0.5 + r * 0.55, -4.7 - r * 0.9, (0.5 + r * 0.55) / 2 - 0.25, 1, 0); step(1, 13, 0.5 + r * 0.55, 4.7 + r * 0.9, (0.5 + r * 0.55) / 2 - 0.25, 1, 0); }

    // ---- 공 ----
    var ball = new T.Mesh(new T.SphereGeometry(0.045, 14, 10), new T.MeshBasicMaterial({ color: 0xffffff })); scene.add(ball);
    var bshadow = new T.Mesh(new T.CircleGeometry(0.05, 14), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 })); bshadow.rotation.x = -Math.PI / 2; scene.add(bshadow);
    var trail = [], TN = opts.lite ? 5 : 9;
    for (var ti = 0; ti < TN; ti++) { var tmsh = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })); tmsh.visible = false; scene.add(tmsh); trail.push({ m: tmsh, p: null }); }
    var lastBall = [0, 0, 0];

    // ---- 선수 (전신, 2본 IK 팔) ----
    var UP = new T.Vector3(0, 1, 0), AX = new T.Vector3(), AY = new T.Vector3();
    function limbMesh(r, c) { var m = new T.Mesh(new T.CylinderGeometry(r, r * 0.9, 1, 8), mat(c)); return m; }
    function place(m, a, b) {
      AX.subVectors(b, a); var len = AX.length() || 0.001; m.position.copy(a).addScaledVector(AX, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, AX.normalize());
    }
    function makePlayer(shirt, shorts, hair, number) {
      var g = new T.Group(), body = new T.Group(); g.add(body);
      var skin = 0xf1c08e;
      var torso = new T.Mesh(new T.CapsuleGeometry(0.17, 0.32, 4, 10), mat(shirt)); torso.position.y = 1.22; torso.scale.z = 0.7; body.add(torso);
      var head = new T.Mesh(new T.SphereGeometry(0.12, 12, 10), mat(skin)); head.position.y = 1.66; body.add(head);
      var cap = new T.Mesh(new T.SphereGeometry(0.128, 12, 10, 0, 6.283, 0, 1.75), mat(hair)); cap.position.y = 1.67; body.add(cap);
      var band = new T.Mesh(new T.TorusGeometry(0.125, 0.012, 6, 16), mat(0xffffff)); band.rotation.x = Math.PI / 2; band.position.y = 1.7; body.add(band);
      if (number) {   // 등번호 (뒷면)
        var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(number, 32, 34);
        var nm = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true })); nm.position.set(0, 1.25, 0.125); body.add(nm);
      }
      var sh = box(0.34, 0.2, 0.2, shorts); sh.position.y = 0.97; body.add(sh);
      var legs = [limbMesh(0.065, skin), limbMesh(0.065, skin)], shoes = [box(0.1, 0.06, 0.2, 0xf8fafc), box(0.1, 0.06, 0.2, 0xf8fafc)];
      legs.forEach(function (l, i) { body.add(l); body.add(shoes[i]); });
      var arms = [{ up: limbMesh(0.05, shirt), lo: limbMesh(0.042, skin) }, { up: limbMesh(0.05, shirt), lo: limbMesh(0.042, skin) }];
      arms.forEach(function (a) { body.add(a.up); body.add(a.lo); });
      // 라켓 (오른손)
      var racket = new T.Group(), blade = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.014, 20), mat(0xd9262f)); blade.rotation.x = Math.PI / 2; racket.add(blade);
      var blade2 = new T.Mesh(new T.CylinderGeometry(0.096, 0.096, 0.004, 20), mat(0x111111)); blade2.rotation.x = Math.PI / 2; blade2.position.z = 0.009; racket.add(blade2);
      var handle = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.1, 8), mat(0xc58a4a)); handle.position.y = -0.14; racket.add(handle); racket.position.set(0, 0, 0); body.add(racket);
      var state = { x: 0, swing: 0, lean: 0, pz: 0, face: 1 };
      var V = function (x, y, z) { return new T.Vector3(x, y, z); };
      function arm(a, shoulder, hand, hint) {   // 2본 IK
        var L1 = 0.3, L2 = 0.28, d = AX.subVectors(hand, shoulder).length(), dir = AX.clone().normalize();
        if (d > L1 + L2 - 0.01) { hand = shoulder.clone().addScaledVector(dir, L1 + L2 - 0.01); d = L1 + L2 - 0.01; }
        var al = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - al * al));
        var pole = hint.clone().addScaledVector(dir, -hint.dot(dir)).normalize(), elbow = shoulder.clone().addScaledVector(dir, al).addScaledVector(pole, hh);
        place(a.up, shoulder, elbow); place(a.lo, elbow, hand); return hand;
      }
      g.pose = function (swing, lean, t) {
        var p = swing > 0 ? 1 - swing / 0.24 : 0, s = Math.sin(p * Math.PI), bob = Math.sin(t * 2.4) * 0.012;
        body.rotation.y = swing > 0 ? (p - 0.5) * -0.9 : 0; body.rotation.z = lean * 0.25; body.position.y = bob;
        // 로컬: 몸은 -Z(탁구대)를 봄, 오른손은 +x
        var hand = V(lerp(0.2, 0.42, p) + (swing > 0 ? -0.2 : 0) + 0.0, 1.0 + s * 0.12, -0.32 - s * 0.18);
        if (swing > 0) hand.x = lerp(-0.14, 0.5, p);
        var hR = arm(arms[0], V(0.2, 1.4, 0), hand, V(0.5, -1, 0.4));
        racket.position.copy(hR).add(V(0, 0.15, -0.02)); racket.rotation.set(-0.15 - s * 0.35, (p - 0.5) * 0.4, (p - 0.5) * -0.6);
        arm(arms[1], V(-0.2, 1.4, 0), V(-0.3, 1.0 + s * 0.05, -0.2 - s * 0.1), V(-0.5, -1, 0.3));
        var sw = Math.sin(t * 2.4);
        var stance = 0.14 + Math.abs(lean) * 0.4;
        place(legs[0], V(0.1, 0.9, 0), V(stance, 0.05, -0.04 - sw * 0.01)); place(legs[1], V(-0.1, 0.9, 0), V(-stance, 0.05, 0.04));
        shoes[0].position.set(stance, 0.03, -0.1); shoes[1].position.set(-stance, 0.03, -0.06);
      };
      g.state = state; return g;
    }
    var me = makePlayer(0x1f2937, 0x111827, 0x111111, '88'), opp = makePlayer(0xe11d48, 0x7f1d1d, 0x1b1230, '7');
    scene.add(me); scene.add(opp);
    var prevMeX = 0, prevOppX = 0;

    // ---- 좌표 변환 ----
    function toWorld(cx, cy, cz) {
      var fx = myRole === 2 ? -cx : cx, fy = myRole === 2 ? 1 - cy : cy;
      return new T.Vector3(fx * TW, TY + Math.max(0, cz) * 1.3, TL - fy * TL * 2);
    }
    function project(cx, cy, cz) {
      var v = toWorld(cx, cy, cz).project(cam); var d = cam.position.distanceTo(toWorld(cx, cy, cz));
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, sc: Math.max(0.4, Math.min(1.6, 4.5 / d)) };
    }
    function pointerX(sx) {   // 화면 가로 좌표 → 시점 기준 코트 x (-1..1): 내 쪽 끝선 기준
      var a = new T.Vector3(0, TY, TL).project(cam), b = new T.Vector3(TW, TY, TL).project(cam);
      var c = (a.x * 0.5 + 0.5) * W, e = (b.x * 0.5 + 0.5) * W;
      return (sx - c) / (Math.abs(e - c) || 1);
    }

    function resize(w, h, dpr) {
      W = w; H = h; renderer.setPixelRatio(dpr || 1); renderer.setSize(w, h, false);
      var asp = w / h; cam.aspect = asp; cam.fov = asp >= 1.3 ? 48 : Math.min(84, 48 + (1.3 - asp) * 46); cam.updateProjectionMatrix();
    }

    function render(gs, role, dt) {
      myRole = role; tm += dt; if (hit > 0) hit = Math.max(0, hit - dt);
      var myX = role === 2 ? gs.p2x : gs.p1x, oppX = role === 2 ? gs.p1x : gs.p2x, myS = role === 2 ? gs.p2s : gs.p1s, oppS = role === 2 ? gs.p1s : gs.p2s;
      // 내 선수 (가까운 쪽, 라켓은 racket x 위) / 상대 (먼 쪽, 몸 x는 반대로 오른손이 라켓 위치)
      var fxMe = (role === 2 ? -myX : myX) * TW, fxOpp = (role === 2 ? -oppX : oppX) * TW;
      me.position.set(fxMe - 0.2, 0, TL - 0.04 * TL * 2 + 0.34); me.rotation.y = 0;
      opp.position.set(fxOpp + 0.2, 0, -TL + 0.04 * TL * 2 - 0.34); opp.rotation.y = Math.PI;
      me.pose(myS, Math.max(-0.2, Math.min(0.2, (fxMe - prevMeX) * -6)), tm); opp.pose(oppS, Math.max(-0.2, Math.min(0.2, (fxOpp - prevOppX) * 6)), tm + 1.3);
      prevMeX += (fxMe - prevMeX) * 0.2; prevOppX += (fxOpp - prevOppX) * 0.2;
      // 공
      var b = gs.b, bw = toWorld(b[0], b[1], b[2]); ball.position.copy(bw);
      var pw = b[7] || 0; ball.material.color.setHex(pw === 2 ? 0xffd27a : pw === 1 ? 0x9deaff : 0xffffff);
      bshadow.position.set(bw.x, TY + 0.003, bw.z); var hgt = Math.max(0, bw.y - TY); bshadow.scale.setScalar(Math.max(0.5, 1.3 - hgt * 0.8)); bshadow.material.opacity = Math.max(0.1, 0.45 - hgt * 0.35);
      var mv = Math.abs(b[0] - lastBall[0]) + Math.abs(b[1] - lastBall[1]) + Math.abs(b[2] - lastBall[2]);
      if (mv > 0.0005 && gs.st === 'playing') { for (var i = trail.length - 1; i > 0; i--) trail[i].p = trail[i - 1].p; trail[0].p = bw.clone(); } else if (gs.st !== 'playing') trail.forEach(function (t) { t.p = null; });
      lastBall = [b[0], b[1], b[2]];
      trail.forEach(function (t, i) { if (t.p) { t.m.visible = true; t.m.position.copy(t.p); t.m.scale.setScalar(1 - i / trail.length * 0.7); t.m.material.opacity = 0.35 * (1 - i / trail.length); t.m.material.color.setHex(pw === 2 ? 0xff8a3d : pw === 1 ? 0x5be7ff : 0xffffff); } else t.m.visible = false; });
      // 카메라 (내 뒤쪽 위에서 살짝 비스듬히)
      camX += (fxMe * 0.45 - camX) * Math.min(1, dt * 4);
      var rallyShake = gs.kmh > 90 && gs.st === 'playing' ? Math.sin(tm * 40) * 0.004 : 0;
      cam.position.set(camX + 1.15, 3.25 + rallyShake, TL + 4.3); cam.lookAt(camX * 0.3 - 0.05, TY - 0.05, -0.55);
      // 관중 (살짝 들썩)
      var ex = gs.rl > 3 ? 0.05 : 0.018;
      for (var k = 0; k < pos.length; k++) {
        var q = pos[k]; if (q.y < -5) continue; var jy = Math.abs(Math.sin(tm * 3 + q.ph)) * ex;
        dummy.position.set(q.x, q.y + jy + 0.45, q.z); dummy.rotation.set(0, q.ry, 0); dummy.updateMatrix(); heads.setMatrixAt(k, dummy.matrix);
        dummy.position.set(q.x, q.y + jy + 0.15, q.z); dummy.updateMatrix(); bodies.setMatrixAt(k, dummy.matrix);
      }
      heads.instanceMatrix.needsUpdate = true; bodies.instanceMatrix.needsUpdate = true;
      renderer.render(scene, cam);
    }

    function dispose() {
      try { renderer.dispose(); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { (o.material.map) && o.material.map.dispose(); o.material.dispose(); } }); } catch (e) {}
      if (dom.parentNode) dom.parentNode.removeChild(dom);
    }
    return { resize: resize, render: render, project: project, pointerX: pointerX, dispose: dispose };
  }
  window.PP3D = { create: create };
})();
