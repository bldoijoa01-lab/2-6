(function () {
  'use strict';

  var HEROES = [
    { id: 'sci', ico: '🔬', name: '과학 · 나노 슈트', sub: '나노테크 아머', glow: '#38bdf8', armor1: '#ef4444', armor2: '#7f1d1d', trim: '#fbbf24', desc: '고해상도 2.5D 메탈릭 그라디언트, 아크 리액터 발광, 리펄서 건틀릿 관절 모션입니다.' },
    { id: 'kor', ico: '📖', name: '국어 · 서술형 나이트', sub: '대검 기사', glow: '#fb7185', armor1: '#334155', armor2: '#0f172a', trim: '#f59e0b', desc: '각진 중갑 베벨과 펄럭이는 붉은 망토, 룬 대검을 휘두르는 2.5D 전사입니다.' },
    { id: 'math', ico: '📐', name: '수학 · 아크메이지', sub: '기하학 마법사', glow: '#60a5fa', armor1: '#312e81', armor2: '#1e1b4b', trim: '#38bdf8', desc: '회전하는 기하학 후광과 크리스탈 스태프가 분리 애니메이션되는 마법사입니다.' },
    { id: 'pe', ico: '⚽', name: '체육 · 스트라이커', sub: '부스터 건틀릿', glow: '#fb923c', armor1: '#3f3f46', armor2: '#18181b', trim: '#f97316', desc: '대형 에너지 건틀릿과 스쿼시&스트레치 타격감을 보여주는 돌진형 영웅입니다.' },
    { id: 'art', ico: '🎨', name: '예술 · 하모니 발키리', sub: '프리즘 날개', glow: '#f472b6', armor1: '#f8fafc', armor2: '#94a3b8', trim: '#f472b6', desc: '부드러운 펄 아머와 빛나는 프리즘 날개가 흔들리는 2.5D 발키리입니다.' },
    { id: 'info', ico: '💻', name: '정보 · 사이버 해커', sub: '홀로그램 큐브', glow: '#2dd4bf', armor1: '#1e293b', armor2: '#020617', trim: '#2dd4bf', desc: '궤도를 도는 3D 투영 데이터 큐브와 네온 바이저를 갖춘 해커입니다.' }
  ];

  var LIGHTS = [
    { name: '🌅 황혼 조명', sky1: '#160c18', sky2: '#2d1424', rim: '#ff9a3c', cool: '#38bdf8', torch: '#ff8a2a', tint: 'rgba(255,154,60,0.12)' },
    { name: '🌃 사이버 네온', sky1: '#070a1e', sky2: '#16133a', rim: '#2dd4bf', cool: '#f472b6', torch: '#2dd4bf', tint: 'rgba(56,189,248,0.12)' },
    { name: '☀️ 황금 아레나', sky1: '#0f172a', sky2: '#1e293b', rim: '#fde047', cool: '#60a5fa', torch: '#fbbf24', tint: 'rgba(253,224,71,0.10)' }
  ];

  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var LW = 1000, LH = 690, lightIdx = 0;

  // Perspective board projection (x: -4..4, z: -3..3) -> screen (LW, LH)
  function proj(x, z, y) {
    var k = 1 / (1 + z * 0.085);
    return { x: LW / 2 + x * 92 * k, y: LH * 0.50 + z * 54 * k - (y || 0) * 92 * k, s: k };
  }

  // VFX state
  var vfx = [], projs = [], embers = [], dimAmt = 0, dimHold = 0, camZoom = 1, targetZoom = 1, shake = 0;
  for (var ei = 0; ei < 45; ei++) {
    embers.push({ x: Math.random() * LW, y: Math.random() * LH, vy: -22 - Math.random() * 35, ph: Math.random() * 6.28, sz: 1.5 + Math.random() * 2.5 });
  }

  function addFlare(x, y, col, w, h, dur) { vfx.push({ k: 'flare', x: x, y: y, col: col, w: w || 560, h: h || 24, life: dur || 0.45, max: dur || 0.45 }); }
  function addRing(x, y, col, r, dur) { vfx.push({ k: 'ring', x: x, y: y, col: col, r: r || 120, life: dur || 0.45, max: dur || 0.45 }); }
  function addPillar(x, y, col, dur) { vfx.push({ k: 'pillar', x: x, y: y, col: col, life: dur || 0.85, max: dur || 0.85 }); }
  function addBurst(x, y, col, n) {
    for (var i = 0; i < (n || 18); i++) {
      var a = Math.random() * 6.283, spd = 90 + Math.random() * 190;
      vfx.push({ k: 'part', x: x, y: y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 60, col: i % 3 === 0 ? '#ffffff' : col, sz: 4 + Math.random() * 5, life: 0.45 + Math.random() * 0.3, max: 0.75 });
    }
  }
  function triggerDim(a, h) { dimAmt = Math.max(dimAmt, a); dimHold = Math.max(dimHold, h || 0.35); }

  function showBanner(won, eye, txt, sub) {
    var b = document.getElementById('banner');
    b.className = 'banner show' + (won ? '' : ' lose');
    document.getElementById('bEye').textContent = eye;
    document.getElementById('bTxt').textContent = txt;
    document.getElementById('bSub').textContent = sub;
    setTimeout(function () { b.classList.remove('show'); }, 2800);
  }

  // Draw floating 2.5D island & beveled hex tiles
  function drawStage(t) {
    var lp = LIGHTS[lightIdx];
    var sky = ctx.createLinearGradient(0, 0, 0, LH);
    sky.addColorStop(0, lp.sky1); sky.addColorStop(1, lp.sky2);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, LW, LH);

    // Subtle atmospheric horizon glow
    var hz = ctx.createRadialGradient(LW / 2, LH * 0.42, 40, LW / 2, LH * 0.42, 520);
    hz.addColorStop(0, lp.tint); hz.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, 0, LW, LH);

    // Island trapezoid + cliff depth
    var tl = proj(-4.6, -2.9), tr = proj(4.6, -2.9), br = proj(4.6, 2.9), bl = proj(-4.6, 2.9);
    ctx.save();
    // Cliff underside
    var cg = ctx.createLinearGradient(0, bl.y, 0, bl.y + 88);
    cg.addColorStop(0, '#2a2638'); cg.addColorStop(1, '#110f1a');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y); ctx.lineTo(br.x - 95, br.y + 82); ctx.lineTo(bl.x + 95, bl.y + 82); ctx.closePath(); ctx.fill();

    // Gold trim border
    ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y); ctx.closePath();
    var bg = ctx.createLinearGradient(0, tl.y, 0, bl.y);
    bg.addColorStop(0, '#1e2438'); bg.addColorStop(1, '#131726');
    ctx.fillStyle = bg; ctx.fill();
    var tg = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
    tg.addColorStop(0, '#fbbf24'); tg.addColorStop(0.5, '#fef3c7'); tg.addColorStop(1, '#b45309');
    ctx.lineWidth = 6; ctx.strokeStyle = tg; ctx.stroke();

    // 4x6 Beveled 2.5D Extruded Hex Columns
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 6; c++) {
        var gx = (c - 2.5) * 1.28 + (r % 2 ? 0.32 : -0.32), gz = (r - 1.5) * 1.18;
        var p = proj(gx, gz), rx = 44 * p.s, ry = 24 * p.s, th = 11 * p.s;
        var pts = [];
        for (var k = 0; k < 6; k++) {
          var a = k * Math.PI / 3 + Math.PI / 6;
          pts.push({ x: p.x + Math.cos(a) * rx, y: p.y + Math.sin(a) * ry });
        }
        // Front 3 extruded side faces (indices 0->1, 1->2, 2->3 are bottom-facing in screen space)
        for (var si = 0; si < 3; si++) {
          var pA = pts[si], pB = pts[si + 1];
          ctx.fillStyle = si === 1 ? '#111827' : si === 0 ? '#0f172a' : '#1e293b';
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y - th); ctx.lineTo(pB.x, pB.y - th);
          ctx.lineTo(pB.x, pB.y); ctx.lineTo(pA.x, pA.y);
          ctx.closePath(); ctx.fill();
        }
        ctx.beginPath();
        pts.forEach(function (pt, idx) { if (idx === 0) ctx.moveTo(pt.x, pt.y - th); else ctx.lineTo(pt.x, pt.y - th); });
        ctx.closePath();
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(30,41,59,0.95)' : 'rgba(42,56,82,0.95)';
        ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(148,163,184,0.3)'; ctx.stroke();
      }
    }

    // Center glowing divider
    var d1 = proj(-4.2, 0), d2 = proj(4.2, 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = lp.cool; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.stroke();
    ctx.restore();

    // 4 Corner Torches with dynamic radial glow
    [[-4.35, -2.65], [4.35, -2.65], [-4.35, 2.65], [4.35, 2.65]].forEach(function (pt, idx) {
      var q = proj(pt[0], pt[1]), s = q.s;
      ctx.fillStyle = '#3f3b4d'; ctx.fillRect(q.x - 10 * s, q.y - 34 * s, 20 * s, 34 * s);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(q.x - 12 * s, q.y - 38 * s, 24 * s, 6 * s);
      var fl = Math.sin(t * 10 + idx * 1.9) * 4 * s;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(q.x, q.y - 46 * s, 2, q.x, q.y - 46 * s, 65 * s + fl);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.25, lp.torch); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(q.x, q.y - 46 * s, 65 * s + fl, 0, 6.283); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  // High-Res 2.5D Articulated Hero Renderer (no pixel blocks, metallic bevels + rim lighting!)
  function drawHero25D(a, x, y, sc, t) {
    var h = a.hero, lp = LIGHTS[lightIdx], facing = a.facing || 1;
    var bob = Math.sin(t * (a.walking ? 12 : 3.2) + a.ph) * (a.walking ? 5 : 2.5);
    var stride = a.walking ? Math.sin(t * 12 + a.ph) * 0.45 : 0;
    var atkP = a.atkT > 0 ? Math.sin((1 - a.atkT / 0.25) * Math.PI) : 0;
    var castP = a.castT > 0 ? Math.sin((1 - a.castT / 0.5) * Math.PI) : 0;
    var sqX = 1 + atkP * 0.12 - castP * 0.08, sqY = 1 - atkP * 0.08 + castP * 0.12;
    var teamCol = a.team === 1 ? '#f43f5e' : h.glow;

    ctx.save();
    ctx.translate(x, y);

    // Ground shadow & glowing team ring
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 4 * sc, 28 * sc, 11 * sc, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = teamCol; ctx.lineWidth = 2.5 * sc;
    ctx.beginPath(); ctx.ellipse(0, 4 * sc, 28 * sc, 11 * sc, 0, 0, 6.283); ctx.stroke();

    ctx.scale(facing * sc * sqX, sc * sqY);
    ctx.translate(0, bob);

    // Metallic armor gradient helper
    function armorGrad(x0, y0, x1, y1) {
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, a.hitT > 0 ? '#ffffff' : h.armor1);
      g.addColorStop(1, a.hitT > 0 ? '#fde68a' : h.armor2);
      return g;
    }

    // Back cape / wings
    if (h.id === 'kor') {
      ctx.save(); ctx.rotate(0.14 + Math.sin(t * 4 + a.ph) * 0.06);
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(-30, 2); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (h.id === 'art') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = h.glow; ctx.globalAlpha = 0.72;
      var wf = Math.sin(t * 4 + a.ph) * 0.12;
      ctx.save(); ctx.rotate(-0.35 + wf); ctx.beginPath(); ctx.ellipse(-26, -42, 24, 7, 0, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.save(); ctx.rotate(0.35 - wf); ctx.beginPath(); ctx.ellipse(26, -42, 24, 7, 0, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.restore();
    } else if (h.id === 'math') {
      ctx.save(); ctx.translate(0, -56); ctx.rotate(t * 1.4);
      ctx.strokeStyle = h.glow; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var hi = 0; hi < 6; hi++) {
        var ha = hi * Math.PI / 3;
        if (hi === 0) ctx.moveTo(Math.cos(ha) * 26, Math.sin(ha) * 26);
        else ctx.lineTo(Math.cos(ha) * 26, Math.sin(ha) * 26);
      }
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }

    // Back leg
    ctx.save(); ctx.translate(-7, -18); ctx.rotate(-stride);
    ctx.fillStyle = armorGrad(-5, 0, 5, 18); ctx.beginPath(); ctx.roundRect(-5, 0, 10, 20, 4); ctx.fill();
    ctx.restore();

    // Back arm
    ctx.save(); ctx.translate(-16, -44); ctx.rotate(stride * 0.8 - castP * 1.3);
    ctx.fillStyle = armorGrad(-4, 0, 4, 18); ctx.beginPath(); ctx.roundRect(-4, 0, 9, 20, 4); ctx.fill();
    if (h.id === 'sci' || h.id === 'pe') {
      ctx.fillStyle = h.trim; ctx.beginPath(); ctx.roundRect(-6, 13, 13, 10, 3); ctx.fill();
    }
    ctx.restore();

    // Front leg
    ctx.save(); ctx.translate(7, -18); ctx.rotate(stride);
    ctx.fillStyle = armorGrad(-5, 0, 5, 18); ctx.beginPath(); ctx.roundRect(-5, 0, 10, 20, 4); ctx.fill();
    ctx.restore();

    // Torso (3/4 isometric depth side + top bevel + V-taper front)
    ctx.fillStyle = h.armor2;
    ctx.beginPath(); ctx.moveTo(-17, -50); ctx.lineTo(-23, -54); ctx.lineTo(-17, -22); ctx.lineTo(-11, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = h.trim;
    ctx.beginPath(); ctx.moveTo(-23, -54); ctx.lineTo(11, -54); ctx.lineTo(17, -50); ctx.lineTo(-17, -50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = armorGrad(-16, -52, 16, -16);
    ctx.beginPath(); ctx.moveTo(-17, -50); ctx.lineTo(17, -50); ctx.lineTo(11, -18); ctx.lineTo(-11, -18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = lp.rim; ctx.lineWidth = 1.6; ctx.stroke();

    // Glowing chest core
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = teamCol;
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(6, -37); ctx.lineTo(0, -30); ctx.lineTo(-6, -37); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Beveled Pauldrons
    ctx.fillStyle = h.trim;
    ctx.beginPath(); ctx.roundRect(-22, -54, 12, 11, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(10, -54, 12, 11, 4); ctx.fill();

    // Head + 3/4 Isometric Depth + Glowing Visor
    ctx.save(); ctx.translate(0, -64);
    ctx.fillStyle = h.armor2;
    ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(-16, -15); ctx.lineTo(-16, 7); ctx.lineTo(-11, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = h.trim;
    ctx.beginPath(); ctx.moveTo(-16, -15); ctx.lineTo(6, -15); ctx.lineTo(11, -11); ctx.lineTo(-11, -11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = (h.id === 'math' || h.id === 'art') ? '#f3cfb6' : armorGrad(-11, -11, 11, 11);
    ctx.beginPath(); ctx.roundRect(-11, -11, 22, 22, 6); ctx.fill();
    ctx.strokeStyle = lp.rim; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = teamCol;
    ctx.beginPath(); ctx.roundRect(-7, -3, 15, 5, 2); ctx.fill();
    if (h.id === 'kor') {
      ctx.fillStyle = h.trim; ctx.beginPath(); ctx.moveTo(-3, -11); ctx.lineTo(4, -21); ctx.lineTo(7, -11); ctx.closePath(); ctx.fill();
    } else if (h.id === 'pe') {
      ctx.fillStyle = h.trim; ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(0, -22); ctx.lineTo(9, -11); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Front arm + Signature 2.5D Weapon
    ctx.save(); ctx.translate(16, -44); ctx.rotate(-stride * 0.8 - atkP * 1.45 - castP * 1.3);
    ctx.fillStyle = armorGrad(-4, 0, 4, 18); ctx.beginPath(); ctx.roundRect(-4, 0, 9, 20, 4); ctx.fill();
    if (h.id === 'kor') {
      ctx.fillStyle = h.trim; ctx.fillRect(-3, 15, 12, 4);
      var sg = ctx.createLinearGradient(0, 18, 0, -26);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, h.glow);
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(2, 15); ctx.lineTo(12, 15); ctx.lineTo(7, -28); ctx.closePath(); ctx.fill();
    } else if (h.id === 'math') {
      ctx.fillStyle = h.trim; ctx.fillRect(1, -18, 4, 42);
      ctx.fillStyle = h.glow; ctx.beginPath(); ctx.arc(3, -22, 6, 0, 6.283); ctx.fill();
    } else if (h.id === 'art') {
      ctx.fillStyle = h.trim; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(24, -18); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill();
    } else if (h.id === 'sci' || h.id === 'pe') {
      ctx.fillStyle = h.trim; ctx.beginPath(); ctx.roundRect(-5, 13, 13, 11, 3); ctx.fill();
      ctx.fillStyle = h.glow; ctx.beginPath(); ctx.arc(4, 20, 3.5, 0, 6.283); ctx.fill();
    }
    ctx.restore();

    // Orbiting data cubes for Cyber Hacker
    if (h.id === 'info') {
      for (var ci = 0; ci < 3; ci++) {
        var ca = t * 2.5 + ci * 2.1;
        ctx.fillStyle = h.glow;
        ctx.fillRect(Math.cos(ca) * 28 - 4, -38 + Math.sin(ca) * 10 - 4, 8, 8);
      }
    }

    // 3-Star golden orbiting crown
    if (a.star >= 3) {
      for (var si = 0; si < 3; si++) {
        var sa = t * 2.6 + si * 2.094;
        var sx = Math.cos(sa) * 18, sy = -88 + Math.sin(sa) * 5;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 5, sy); ctx.closePath(); ctx.fill();
      }
    }

    ctx.restore();
  }

  // State: Showcase vs 3v3 Battle
  var mode = 'showcase', selIdx = 0, showUnit = null, actors = [];

  function spawnShowcase(idx) {
    mode = 'showcase'; selIdx = idx; actors = []; projs = [];
    var h = HEROES[idx];
    showUnit = { hero: h, team: 0, x: 0, z: 0.2, facing: 1, star: 1, ph: 0, atkT: 0, castT: 0, hitT: 0, walking: false };
    targetZoom = 1.42;
    document.getElementById('infoTitle').textContent = h.ico + ' ' + h.name;
    document.getElementById('infoDesc').textContent = h.desc;
    Array.prototype.forEach.call(document.getElementById('roster').children, function (el, i) { el.classList.toggle('sel', i === idx); });
  }

  function startBattle() {
    mode = 'battle'; actors = []; projs = []; targetZoom = 1.0;
    document.getElementById('banner').classList.remove('show');
    for (var i = 0; i < 3; i++) {
      var hb = HEROES[(selIdx + i) % 6], hr = HEROES[(selIdx + 3 + i) % 6];
      actors.push({ hero: hb, team: 0, x: (i - 1) * 2.1, z: 1.8, facing: 1, star: 1, hp: 100, maxHp: 100, mana: 30, cd: 0.3 + i * 0.2, range: (hb.id === 'math' || hb.id === 'info') ? 3.4 : 1.35, ph: i, atkT: 0, castT: 0, hitT: 0, alive: true, walking: false });
      actors.push({ hero: hr, team: 1, x: (i - 1) * 2.1, z: -1.8, facing: -1, star: 1, hp: 95, maxHp: 95, mana: 20, cd: 0.4 + i * 0.2, range: (hr.id === 'math' || hr.id === 'info') ? 3.4 : 1.35, ph: i + 2, atkT: 0, castT: 0, hitT: 0, alive: true, walking: false });
    }
  }

  // UI Setup
  var rosterEl = document.getElementById('roster');
  HEROES.forEach(function (h, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hero' + (i === 0 ? ' sel' : '');
    b.innerHTML = '<span style="font-size:20px">' + h.ico + '</span><b>' + h.name.split(' · ')[0] + '</b><small>' + h.sub + '</small>';
    b.addEventListener('click', function () { spawnShowcase(i); });
    rosterEl.appendChild(b);
  });

  document.getElementById('btnSkill').addEventListener('click', function () {
    var u = mode === 'showcase' ? showUnit : actors.find(function (a) { return a.alive && a.team === 0; });
    if (!u) return;
    u.castT = 0.5;
    var p = proj(u.x, u.z, 0.7);
    triggerDim(0.38, 0.35);
    addFlare(p.x, p.y, u.hero.glow, 760, 32, 0.5);
    addRing(p.x, p.y + 30, u.hero.glow, 160, 0.5);
    addBurst(p.x, p.y, u.hero.glow, 26);
    shake = 10;
  });

  document.getElementById('btnStar3').addEventListener('click', function () {
    var u = mode === 'showcase' ? showUnit : actors.find(function (a) { return a.alive && a.team === 0; });
    if (!u) return;
    u.star = 3;
    var p = proj(u.x, u.z, 0.5);
    triggerDim(0.55, 0.65);
    addPillar(p.x, p.y + 30, '#fde047', 0.9);
    addFlare(p.x, p.y, '#fde047', 960, 40, 0.75);
    addRing(p.x, p.y + 30, '#fde047', 210, 0.6);
    addBurst(p.x, p.y, '#fde047', 36);
    shake = 14;
    showBanner(true, '★★★ 3-STAR AWAKENING', u.hero.name.split(' · ')[1], '2.5D 3성 각성!');
  });

  document.getElementById('btnBattle').addEventListener('click', startBattle);
  document.getElementById('btnDir').addEventListener('click', function () {
    if (showUnit) showUnit.facing *= -1;
  });
  document.getElementById('btnLight').addEventListener('click', function () {
    lightIdx = (lightIdx + 1) % LIGHTS.length;
    this.textContent = LIGHTS[lightIdx].name;
  });

  var lastT = performance.now(), battleDone = false;
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    var t = now / 1000;

    // Resize DPR
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }

    var scFit = Math.min(window.innerWidth / LW, window.innerHeight / LH);
    camZoom += (targetZoom - camZoom) * Math.min(1, dt * 6);
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    var sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    var sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = LIGHTS[lightIdx].sky1;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    ctx.save();
    ctx.translate(window.innerWidth / 2 + sx, window.innerHeight / 2 + sy);
    ctx.scale(scFit * camZoom, scFit * camZoom);
    ctx.translate(-LW / 2, -LH / 2);

    drawStage(t);

    // Update battle AI
    if (mode === 'battle') {
      var t0 = actors.filter(function (a) { return a.alive && a.team === 0; });
      var t1 = actors.filter(function (a) { return a.alive && a.team === 1; });
      if ((!t0.length || !t1.length) && !battleDone) {
        battleDone = true;
        var won = t0.length > 0;
        showBanner(won, won ? 'ROUND VICTORY' : 'ROUND DEFEAT', won ? 'VICTORY' : 'DEFEAT', won ? '2.5D 데모 팀 승리!' : '아군 전멸');
        triggerDim(0.45, 0.8);
        addFlare(LW / 2, LH / 2 - 20, won ? '#fde047' : '#f43f5e', 980, 42, 0.85);
      } else if (t0.length && t1.length) {
        battleDone = false;
        actors.forEach(function (a) {
          if (!a.alive) return;
          if (a.atkT > 0) a.atkT = Math.max(0, a.atkT - dt);
          if (a.castT > 0) a.castT = Math.max(0, a.castT - dt);
          if (a.hitT > 0) a.hitT = Math.max(0, a.hitT - dt);
          var foes = a.team === 0 ? t1 : t0, best = foes[0], bd = 999;
          foes.forEach(function (f) { var d = Math.hypot(f.x - a.x, f.z - a.z); if (d < bd) { bd = d; best = f; } });
          if (!best) return;
          var dx = best.x - a.x, dz = best.z - a.z;
          a.facing = dx >= 0 ? 1 : -1;
          if (bd > a.range) {
            a.walking = true;
            a.x += (dx / bd) * 1.55 * dt; a.z += (dz / bd) * 1.55 * dt;
          } else {
            a.walking = false;
            a.cd -= dt;
            if (a.cd <= 0) {
              a.cd = 0.85; a.atkT = 0.25; a.mana += 35;
              var q = proj(a.x, a.z, 0.6), qt = proj(best.x, best.z, 0.6);
              if (a.mana >= 100) {
                a.mana = 0; a.castT = 0.5;
                addFlare(q.x, q.y, a.hero.glow, 520, 22, 0.4);
                addRing(qt.x, qt.y + 20, a.hero.glow, 110, 0.4);
                addBurst(qt.x, qt.y, a.hero.glow, 16);
                best.hp -= 28; best.hitT = 0.16; shake = Math.max(shake, 7);
              } else if (a.range > 2) {
                projs.push({ x: a.x, z: a.z, tgt: best, col: a.hero.glow, dmg: 14 });
              } else {
                best.hp -= 15; best.hitT = 0.12;
                addBurst(qt.x, qt.y, a.hero.glow, 7);
              }
              if (best.hp <= 0 && best.alive) {
                best.alive = false;
                addBurst(qt.x, qt.y, '#ffffff', 22);
                addRing(qt.x, qt.y + 20, '#ffffff', 110, 0.45);
              }
            }
          }
        });
      }
      for (var pi = projs.length - 1; pi >= 0; pi--) {
        var pr = projs[pi];
        if (!pr.tgt.alive) { projs.splice(pi, 1); continue; }
        var d = Math.hypot(pr.tgt.x - pr.x, pr.tgt.z - pr.z);
        if (d < 0.3) {
          pr.tgt.hp -= pr.dmg; pr.tgt.hitT = 0.12;
          var qt2 = proj(pr.tgt.x, pr.tgt.z, 0.6);
          addBurst(qt2.x, qt2.y, pr.col, 8);
          if (pr.tgt.hp <= 0 && pr.tgt.alive) { pr.tgt.alive = false; addBurst(qt2.x, qt2.y, '#ffffff', 20); }
          projs.splice(pi, 1);
        } else {
          pr.x += ((pr.tgt.x - pr.x) / d) * 7.5 * dt;
          pr.z += ((pr.tgt.z - pr.z) / d) * 7.5 * dt;
        }
      }
    } else if (showUnit) {
      if (showUnit.atkT > 0) showUnit.atkT = Math.max(0, showUnit.atkT - dt);
      if (showUnit.castT > 0) showUnit.castT = Math.max(0, showUnit.castT - dt);
      if (showUnit.hitT > 0) showUnit.hitT = Math.max(0, showUnit.hitT - dt);
    }

    // Dim overlay behind heroes/VFX
    if (dimHold > 0) dimHold = Math.max(0, dimHold - dt);
    else if (dimAmt > 0) dimAmt = Math.max(0, dimAmt - dt * 1.1);
    if (dimAmt > 0.005) { ctx.fillStyle = 'rgba(5,8,20,' + dimAmt + ')'; ctx.fillRect(0, 0, LW, LH); }

    // Draw heroes sorted by Z depth
    var drawList = mode === 'showcase' && showUnit ? [showUnit] : actors.filter(function (a) { return a.alive; });
    drawList.sort(function (a, b) { return a.z - b.z; });
    drawList.forEach(function (u) {
      var p = proj(u.x, u.z, 0);
      drawHero25D(u, p.x, p.y, (mode === 'showcase' ? 1.55 : 1.05) * p.s * (u.star >= 3 ? 1.18 : 1), t);
    });

    // Draw projectiles
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    projs.forEach(function (pr) {
      var p = proj(pr.x, pr.z, 0.55);
      var g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 18 * p.s);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, pr.col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 18 * p.s, 0, 6.283); ctx.fill();
    });

    // Ambient embers
    embers.forEach(function (em) {
      em.y += em.vy * dt;
      em.x += Math.sin(t * 1.6 + em.ph) * 14 * dt;
      if (em.y < -10) { em.y = LH + 10; em.x = Math.random() * LW; }
      ctx.fillStyle = LIGHTS[lightIdx].rim; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.arc(em.x, em.y, em.sz, 0, 6.283); ctx.fill();
    });

    // VFX (flares, rings, pillars, burst particles)
    for (var vi = vfx.length - 1; vi >= 0; vi--) {
      var v = vfx[vi]; v.life -= dt;
      if (v.life <= 0) { vfx.splice(vi, 1); continue; }
      var p = 1 - v.life / v.max;
      if (v.k === 'flare') {
        var fw = v.w * (0.4 + 0.8 * Math.min(1, p * 3)), fh = v.h * (1.2 - 0.8 * p);
        ctx.globalAlpha = 1 - p;
        var fg = ctx.createLinearGradient(v.x - fw / 2, v.y, v.x + fw / 2, v.y);
        fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(0.3, v.col); fg.addColorStop(0.5, '#ffffff'); fg.addColorStop(0.7, v.col); fg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fg; ctx.fillRect(v.x - fw / 2, v.y - fh / 2, fw, fh);
      } else if (v.k === 'ring') {
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = v.col; ctx.lineWidth = 4 * (1 - p) + 1;
        ctx.beginPath(); ctx.ellipse(v.x, v.y, (0.2 + p) * v.r, (0.2 + p) * v.r * 0.45, 0, 0, 6.283); ctx.stroke();
      } else if (v.k === 'pillar') {
        var pw = 80 * (1 - p * 0.4);
        ctx.globalAlpha = (1 - p) * 0.85;
        var pg = ctx.createLinearGradient(v.x - pw / 2, 0, v.x + pw / 2, 0);
        pg.addColorStop(0, 'rgba(255,255,255,0)'); pg.addColorStop(0.5, v.col); pg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = pg; ctx.fillRect(v.x - pw / 2, v.y - 360, pw, 360);
      } else if (v.k === 'part') {
        v.vy += 320 * dt; v.x += v.vx * dt; v.y += v.vy * dt;
        ctx.globalAlpha = 1 - p; ctx.fillStyle = v.col;
        ctx.beginPath(); ctx.arc(v.x, v.y, v.sz * (1 - p * 0.6), 0, 6.283); ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  spawnShowcase(0);
  requestAnimationFrame(tick);
})();
