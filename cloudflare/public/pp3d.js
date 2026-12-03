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

    // ---- 선수 (전신 · 2본 IK 팔/다리 · 표정 · 머리모양 · 스윙 단계) ----
    var UP = new T.Vector3(0, 1, 0), AX = new T.Vector3();
    function limbMesh(r0, r1, c) { return new T.Mesh(new T.CylinderGeometry(r0, r1, 1, 10), mat(c)); }
    function place(m, a, b) { AX.subVectors(b, a); var len = AX.length() || 0.001; m.position.copy(a).addScaledVector(AX, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, AX.normalize()); }
    function ik(up, lo, s, h, L1, L2, hint) {   // 어깨/골반 s → 손/발 h, 관절은 hint 방향으로 굽힘
      var dir = new T.Vector3().subVectors(h, s), d = dir.length(); dir.normalize();
      if (d > L1 + L2 - 0.01) { h = s.clone().addScaledVector(dir, L1 + L2 - 0.01); d = L1 + L2 - 0.01; }
      var al = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - al * al));
      var pole = hint.clone().addScaledVector(dir, -hint.dot(dir)).normalize(), mid = s.clone().addScaledVector(dir, al).addScaledVector(pole, hh);
      place(up, s, mid); place(lo, mid, h); return { mid: mid, end: h };
    }
    function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function labelTex(txt, col) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var x = c.getContext('2d');
      x.fillStyle = 'rgba(10,8,30,.78)'; x.beginPath(); x.roundRect ? x.roundRect(4, 8, 248, 48, 22) : x.rect(4, 8, 248, 48); x.fill();
      x.strokeStyle = col; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.font = '800 28px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var t = String(txt || ''); if (t.length > 9) t = t.slice(0, 9) + '…'; x.fillText(t, 128, 34);
      var tx = new T.CanvasTexture(c); return tx;
    }
    function makePlayer(o) {
      var g = new T.Group(), body = new T.Group(); g.add(body);
      var HIP = 0.84, skin = o.skin || 0xf1c08e, shirt = o.shirt, accent = o.accent || 0xffffff, shorts = o.shorts, hairC = o.hair;
      // 골반·반바지
      var pelvis = new T.Mesh(new T.CylinderGeometry(0.16, 0.17, 0.2, 12), mat(shorts)); pelvis.scale.z = 0.72; pelvis.position.y = HIP; body.add(pelvis);
      // 상체(어깨가 넓고 허리가 좁은 테이퍼) + 칼라 + 가슴 줄무늬
      var chest = new T.Group(); chest.position.y = HIP + 0.05; body.add(chest);
      var torso = new T.Mesh(new T.CylinderGeometry(0.205, 0.155, 0.5, 14), mat(shirt)); torso.scale.z = 0.66; torso.position.y = 0.3; chest.add(torso);
      var stripe = new T.Mesh(new T.CylinderGeometry(0.2, 0.19, 0.045, 14), mat(accent)); stripe.scale.z = 0.66; stripe.position.y = 0.42; chest.add(stripe);
      var collar = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 6, 14), mat(accent)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.56; chest.add(collar);
      [-1, 1].forEach(function (sd) { var sph = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), mat(shirt)); sph.position.set(sd * 0.21, 0.5, 0); chest.add(sph); });
      if (o.number) {
        var c = document.createElement('canvas'); c.width = 96; c.height = 96; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '900 70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; x.strokeText(o.number, 48, 52); x.fillText(o.number, 48, 52);
        var nm = new T.Mesh(new T.PlaneGeometry(0.26, 0.26), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true })); nm.position.set(0, 0.32, 0.108); chest.add(nm);
        var nm2 = nm.clone(); nm2.scale.set(0.45, 0.45, 1); nm2.rotation.y = Math.PI; nm2.position.set(0.1, 0.42, -0.108); chest.add(nm2);   // 앞 가슴 작은 번호
      }
      // 목·머리(얼굴 · 머리카락 · 머리띠)
      var neck = new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 0.1, 8), mat(skin)); neck.position.y = 0.62; chest.add(neck);
      var head = new T.Group(); head.position.y = 0.72; chest.add(head);
      var skull = new T.Mesh(new T.SphereGeometry(0.125, 16, 12), mat(skin)); skull.scale.set(1, 1.08, 1.02); skull.position.y = 0.1; head.add(skull);
      [-1, 1].forEach(function (sd) {
        var ear = new T.Mesh(new T.SphereGeometry(0.028, 6, 5), mat(skin)); ear.position.set(sd * 0.125, 0.1, 0.0); head.add(ear);
        var eye = new T.Mesh(new T.SphereGeometry(0.018, 8, 6), new T.MeshBasicMaterial({ color: 0x15111f })); eye.position.set(sd * 0.05, 0.11, -0.114); head.add(eye);
        var hl = new T.Mesh(new T.SphereGeometry(0.006, 4, 4), new T.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(sd * 0.05 + 0.006, 0.118, -0.131); head.add(hl);
        var brow = box(0.05, 0.01, 0.01, hairC); brow.position.set(sd * 0.052, 0.15, -0.115); brow.rotation.z = sd * -0.12; head.add(brow);
        var cheek = new T.Mesh(new T.SphereGeometry(0.02, 6, 5), new T.MeshBasicMaterial({ color: 0xff9aa2, transparent: true, opacity: 0.55 })); cheek.position.set(sd * 0.075, 0.06, -0.105); cheek.scale.z = 0.4; head.add(cheek);
      });
      var mouth = box(0.04, 0.008, 0.008, 0x7a2f3a); mouth.position.set(0, 0.04, -0.12); head.add(mouth);
      var cap = new T.Mesh(new T.SphereGeometry(0.133, 16, 12, 0, 6.283, 0, 1.9), mat(hairC)); cap.scale.set(1.02, 1.1, 1.05); cap.position.set(0, 0.105, 0.012); head.add(cap);
      if (o.style === 'spiky') { for (var q = 0; q < 6; q++) { var cn = new T.Mesh(new T.ConeGeometry(0.035, 0.1, 6), mat(hairC)); var ang = q / 6 * 6.283; cn.position.set(Math.cos(ang) * 0.07, 0.24, Math.sin(ang) * 0.07 + 0.01); cn.rotation.set(Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5); head.add(cn); } }
      if (o.style === 'pony') { var pb = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), mat(hairC)); pb.position.set(0, 0.2, 0.13); head.add(pb); var pt = limbMesh(0.03, 0.012, hairC); pt.position.set(0, 0.1, 0.19); pt.scale.set(1, 0.24, 1); head.add(pt); }
      if (o.style === 'bun') { var bn = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), mat(hairC)); bn.position.set(0, 0.27, 0.02); head.add(bn); }
      if (o.band) { var band = new T.Mesh(new T.TorusGeometry(0.128, 0.014, 6, 18), mat(o.band)); band.rotation.x = Math.PI / 2; band.position.y = 0.16; band.scale.set(1.02, 1.05, 1); head.add(band); }
      // 팔 (반팔 + 손목 밴드 + 손)
      var arms = [0, 1].map(function () { var A = { up: limbMesh(0.055, 0.05, shirt), lo: limbMesh(0.042, 0.036, skin), band: limbMesh(0.046, 0.046, accent), hand: new T.Mesh(new T.SphereGeometry(0.044, 8, 6), mat(skin)) }; body.add(A.up); body.add(A.lo); body.add(A.band); body.add(A.hand); return A; });
      // 다리 (허벅지·종아리·양말·운동화)
      var legs = [0, 1].map(function () { var Lg = { up: limbMesh(0.075, 0.058, skin), lo: limbMesh(0.055, 0.045, skin), sock: limbMesh(0.05, 0.05, 0xf8fafc), shoe: new T.Mesh(new T.CapsuleGeometry(0.048, 0.14, 4, 8), mat(o.shoe || accent)), sole: box(0.1, 0.018, 0.25, 0xf8fafc) }; Lg.shoe.rotation.x = Math.PI / 2; [Lg.up, Lg.lo, Lg.sock, Lg.shoe, Lg.sole].forEach(function (m) { body.add(m); }); return Lg; });
      // 라켓
      var racket = new T.Group(), blade = new T.Mesh(new T.CylinderGeometry(0.098, 0.098, 0.016, 22), mat(0xd9262f)); blade.rotation.x = Math.PI / 2; racket.add(blade);
      var rim = new T.Mesh(new T.TorusGeometry(0.098, 0.006, 6, 22), mat(0xf8fafc)); racket.add(rim);
      var back = new T.Mesh(new T.CylinderGeometry(0.097, 0.097, 0.004, 22), mat(0x111111)); back.rotation.x = Math.PI / 2; back.position.z = 0.01; racket.add(back);
      var handle = new T.Mesh(new T.CylinderGeometry(0.016, 0.018, 0.11, 8), mat(0xc58a4a)); handle.position.y = -0.15; racket.add(handle); body.add(racket);
      // 이름표
      var tag = new T.Sprite(new T.SpriteMaterial({ map: null, depthTest: false, transparent: true })); tag.scale.set(0.9, 0.225, 1); tag.position.y = 2.28; tag.renderOrder = 10; g.add(tag);
      var tagName = '';
      var st = { px: null, step: 0, prevSwing: 0 };
      var L1 = 0.31, L2 = 0.29, FL1 = 0.43, FL2 = 0.42;
      g.setName = function (n, colHex) { if (n === tagName) return; tagName = n; if (tag.material.map) tag.material.map.dispose(); tag.material.map = labelTex(n, colHex); tag.material.needsUpdate = true; };
      g.pose = function (swing, vel, t, look, wantPoint) {
        var p = swing > 0 ? 1 - swing / 0.24 : -1, hit = p >= 0;
        var breathe = Math.sin(t * 2.4) * 0.006, bounce = Math.abs(Math.sin(t * 5)) * 0.014, run = Math.min(1, Math.abs(vel) * 9);
        st.step += run * 0.4 + 0.03;
        // 스윙 3단계: 백스윙(0~.3) → 임팩트(.3~.6) → 팔로스루(.6~1)
        var hx, hy, hz, yaw, tilt;
        if (!hit) { hx = 0.24; hy = 0.98 + breathe; hz = -0.28; yaw = Math.sin(t * 1.6) * 0.04; tilt = 0; }
        else if (p < 0.3) { var u = sm(p / 0.3); hx = lerp(0.24, 0.42, u); hy = lerp(0.98, 0.84, u); hz = lerp(-0.28, -0.04, u); yaw = lerp(0, -0.55, u); tilt = lerp(0, 0.5, u); }
        else if (p < 0.6) { var u2 = sm((p - 0.3) / 0.3); hx = lerp(0.42, 0.02, u2); hy = lerp(0.84, 1.04, u2); hz = lerp(-0.04, -0.5, u2); yaw = lerp(-0.55, 0.45, u2); tilt = lerp(0.5, -0.3, u2); }
        else { var u3 = sm((p - 0.6) / 0.4); hx = lerp(0.02, -0.16, u3); hy = lerp(1.04, 1.24, u3); hz = lerp(-0.5, -0.3, u3); yaw = lerp(0.45, 0.65, u3); tilt = lerp(-0.3, -0.6, u3); }
        var lunge = hit ? Math.sin(p * Math.PI) * 0.1 : 0;
        body.rotation.y = yaw * 0.55; chest.rotation.y = yaw * 0.45; chest.rotation.z = -vel * 1.2; chest.rotation.x = 0.1 + (hit ? Math.sin(p * Math.PI) * 0.12 : 0);
        body.position.set(0, bounce - (hit ? 0.04 : 0), -lunge);
        // 발: 어깨너비 스탠스, 움직이면 번갈아 스텝
        var sw = Math.sin(st.step), cw = Math.cos(st.step), fw = 0.2 + run * 0.03;
        var ft = [V(fw + sw * 0.1 * run, 0.04 + Math.max(0, sw) * 0.08 * run, -0.06 + cw * 0.05 * run), V(-fw - sw * 0.1 * run, 0.04 + Math.max(0, -sw) * 0.08 * run, 0.12 - cw * 0.05 * run)];
        if (hit) { ft[0].z -= 0.12 * Math.sin(p * Math.PI); ft[1].z += 0.05; }
        [0, 1].forEach(function (i) {
          var f = ft[i].clone().sub(body.position).applyAxisAngle(UP, -body.rotation.y);   // 발은 바닥에 고정 (몸이 움직여도 미끄러지지 않게 몸 좌표로 변환)
          var hip = V(i === 0 ? 0.1 : -0.1, HIP - 0.06, 0), r = ik(legs[i].up, legs[i].lo, hip, V(f.x, f.y + 0.07, f.z), FL1, FL2, V(0, 0.2, -1));
          legs[i].sock.position.copy(r.end).add(V(0, 0.09, 0)); legs[i].sock.scale.set(1, 0.16, 1);
          legs[i].shoe.position.set(f.x, f.y + 0.06, f.z - 0.04); legs[i].sole.position.set(f.x, f.y + 0.012, f.z - 0.03);
        });
        // 오른팔 (라켓) / 왼팔 (균형)
        var sh0 = V(0.21, 0.5, 0).applyEuler(chest.rotation).add(chest.position), sh1 = V(-0.21, 0.5, 0).applyEuler(chest.rotation).add(chest.position);
        var hand = V(hx, hy, hz), rr = ik(arms[0].up, arms[0].lo, sh0, hand, L1, L2, V(0.7, -1, 0.5));
        arms[0].hand.position.copy(rr.end); place(arms[0].band, rr.end.clone().lerp(rr.mid, 0.2), rr.end.clone().lerp(rr.mid, 0.3)); arms[0].band.scale.y = 0.04;
        racket.position.copy(rr.end).add(V(0, 0.14, 0)); racket.rotation.set(-0.25 + tilt * 0.3, tilt * 0.35, -tilt * 0.5);
        var lh = V(-0.3 - (hit ? Math.sin(p * Math.PI) * 0.1 : 0), 0.96 + (hit ? Math.sin(p * Math.PI) * 0.08 : 0), -0.18 + (hit ? -0.05 : 0)), lr = ik(arms[1].up, arms[1].lo, sh1, lh, L1, L2, V(-0.7, -1, 0.5));
        arms[1].hand.position.copy(lr.end); place(arms[1].band, lr.end.clone().lerp(lr.mid, 0.2), lr.end.clone().lerp(lr.mid, 0.3)); arms[1].band.scale.y = 0.04;
        // 시선: 공을 따라 고개 회전
        if (look) { var lv = look.clone().sub(g.position); lv.applyQuaternion(g.quaternion.clone().invert()); var yw = Math.atan2(-lv.x, -lv.z), pt = Math.atan2(lv.y - 1.6, Math.hypot(lv.x, lv.z)); head.rotation.y = Math.max(-0.9, Math.min(0.9, yw * 0.75)) - body.rotation.y - chest.rotation.y; head.rotation.x = Math.max(-0.5, Math.min(0.4, -pt * 0.6)); }
        if (wantPoint) { head.rotation.z = Math.sin(t * 14) * 0.05; }
      };
      g.state = st; return g;
    }
    var me = makePlayer({ shirt: 0x1e293b, accent: 0x5be7ff, shorts: 0x0f172a, hair: 0x15111f, band: 0x5be7ff, number: '88', style: 'short', shoe: 0x5be7ff, skin: 0xf1c08e });
    var opp = makePlayer({ shirt: 0xe11d48, accent: 0xffffff, shorts: 0x7f1d1d, hair: 0x2b1a0e, band: 0xffffff, number: '7', style: 'pony', shoe: 0xffffff, skin: 0xffd9b8 });
    scene.add(me); scene.add(opp);
    var prevMeX = null, prevOppX = null;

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

    function render(gs, role, dt, view) {
      var spec = view === 'spec'; myRole = spec ? 1 : role; role = myRole; tm += dt;
      var myX = role === 2 ? gs.p2x : gs.p1x, oppX = role === 2 ? gs.p1x : gs.p2x, myS = role === 2 ? gs.p2s : gs.p1s, oppS = role === 2 ? gs.p1s : gs.p2s;
      var fxMe = (role === 2 ? -myX : myX) * TW, fxOpp = (role === 2 ? -oppX : oppX) * TW;
      var b = gs.b, bw = toWorld(b[0], b[1], b[2]);
      me.position.set(fxMe - 0.24, 0, TL - 0.04 * TL * 2 + 0.34); me.rotation.y = 0;
      opp.position.set(fxOpp + 0.24, 0, -TL + 0.04 * TL * 2 - 0.34); opp.rotation.y = Math.PI;
      var dMe = prevMeX == null ? 0 : fxMe - prevMeX, dOp = prevOppX == null ? 0 : fxOpp - prevOppX; prevMeX = fxMe; prevOppX = fxOpp;
      var happy = gs.st === 'point' || gs.st === 'over';
      me.pose(myS, Math.max(-0.25, Math.min(0.25, dMe * 8)), tm, bw, happy && gs.w === (role === 2 ? 2 : 1));
      opp.pose(oppS, Math.max(-0.25, Math.min(0.25, -dOp * 8)), tm + 1.3, bw, happy && gs.w === (role === 2 ? 1 : 2));
      var n1 = role === 2 ? gs.p2n : gs.p1n, n2 = role === 2 ? gs.p1n : gs.p2n;
      me.setName(spec ? n1 : (n1 || '나'), '#5BE7FF'); opp.setName(n2 || '상대', '#FF7C9C');
      // 공
      ball.position.copy(bw);
      var pw = b[7] || 0; ball.material.color.setHex(pw === 2 ? 0xffd27a : pw === 1 ? 0x9deaff : 0xffffff);
      bshadow.position.set(bw.x, TY + 0.003, bw.z); var hgt = Math.max(0, bw.y - TY); bshadow.scale.setScalar(Math.max(0.5, 1.3 - hgt * 0.8)); bshadow.material.opacity = Math.max(0.1, 0.45 - hgt * 0.35);
      var mv = Math.abs(b[0] - lastBall[0]) + Math.abs(b[1] - lastBall[1]) + Math.abs(b[2] - lastBall[2]);
      if (mv > 0.0005 && gs.st === 'playing') { for (var i = trail.length - 1; i > 0; i--) trail[i].p = trail[i - 1].p; trail[0].p = bw.clone(); } else if (gs.st !== 'playing') trail.forEach(function (t) { t.p = null; });
      lastBall = [b[0], b[1], b[2]];
      trail.forEach(function (t, i) { if (t.p) { t.m.visible = true; t.m.position.copy(t.p); t.m.scale.setScalar(1 - i / trail.length * 0.7); t.m.material.opacity = 0.35 * (1 - i / trail.length); t.m.material.color.setHex(pw === 2 ? 0xff8a3d : pw === 1 ? 0x5be7ff : 0xffffff); } else t.m.visible = false; });
      // 카메라
      var rallyShake = gs.kmh > 90 && gs.st === 'playing' ? Math.sin(tm * 40) * 0.004 : 0;
      if (spec) {   // 중계: 옆 위에서 천천히 흔들리는 방송 카메라
        var ox = 3.4 + Math.sin(tm * 0.18) * 0.7; cam.position.set(ox, 3.0 + rallyShake, 4.9 + Math.cos(tm * 0.13) * 0.3); cam.lookAt(0.1, TY + 0.25, 0);
      } else {
        camX += (fxMe * 0.45 - camX) * Math.min(1, dt * 4);
        cam.position.set(camX + 1.15, 3.25 + rallyShake, TL + 4.3); cam.lookAt(camX * 0.3 - 0.05, TY - 0.05, -0.55);
      }
      // 관중 (랠리가 길면 더 크게 들썩)
      var ex = gs.rl > 3 || happy ? 0.06 : 0.018;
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
