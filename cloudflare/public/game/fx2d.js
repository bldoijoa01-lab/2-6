// 수강신청 체스 — PixiJS WebGL 2D VFX & Dynamic Lighting Overlay (자동 폴백 지원)
(function () {
  var LW = 1000, LH = 690;
  var ready = false, app = null, world = null, flashSp = null, dimSp = null;
  var ambLayer = null, auraLayer = null, fxLayer = null, partLayer = null;
  var texGlow, texSpark, texStar, texRing, texBeam, texPillar, texFlare;
  var torches = [], motes = [], auraPool = [], projPool = [], portalSpr = null;
  var rings = [], beams = [], pillars = [], flares = [], parts = [];
  var punch = 0, flashAmt = 0, flashCol = 0xffffff, dimAmt = 0, dimHold = 0, dimTarget = 0, glintsT = 0, portalPeak = false, tNow = 0;

  var SEM_COLS = [
    [0xffb7d5, 0xffe08a, 0xffffff],
    [0x9be873, 0xfff08a, 0x7ce8ff],
    [0xffffff, 0xc7e8ff, 0xa5d8ff],
    [0xffe990, 0x8fe0ff, 0xffffff],
    [0xff7a1a, 0xffd23a, 0xff4500],
    [0x8ff0ff, 0xc77dff, 0xffe27a]
  ];
  var TORCH_POS = [
    { x: 200, y: 52 }, { x: 800, y: 52 },
    { x: 49, y: 604 }, { x: 951, y: 604 }
  ];

  function hexNum(col) {
    if (typeof col === 'number') return col;
    if (typeof col === 'string' && col.charAt(0) === '#') {
      var s = col.slice(1);
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
      var n = parseInt(s, 16);
      if (!isNaN(n)) return n;
    }
    return 0xffffff;
  }

  function ihw(y) { return 310 + 160 * (y - 58) / 582; }

  function mkTex(w, h, drawFn) {
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    drawFn(cv.getContext('2d'), w, h);
    return PIXI.Texture.from(cv);
  }

  function buildTextures() {
    texGlow = mkTex(128, 128, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.65)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    texSpark = mkTex(16, 16, function (c) {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(8, 1); c.lineTo(15, 8); c.lineTo(8, 15); c.lineTo(1, 8); c.closePath(); c.fill();
    });
    texStar = mkTex(32, 32, function (c) {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(16, 1); c.lineTo(19, 13); c.lineTo(31, 16); c.lineTo(19, 19);
      c.lineTo(16, 31); c.lineTo(13, 19); c.lineTo(1, 16); c.lineTo(13, 13);
      c.closePath(); c.fill();
    });
    texRing = mkTex(128, 128, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.5);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.82, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    texBeam = mkTex(64, 16, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.32, 'rgba(255,255,255,0.6)');
      g.addColorStop(0.5, 'rgba(255,255,255,1)');
      g.addColorStop(0.68, 'rgba(255,255,255,0.6)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    texPillar = mkTex(64, 256, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      g.addColorStop(0.5, 'rgba(255,255,255,1)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      var vg = c.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,0)');
      vg.addColorStop(0.35, 'rgba(255,255,255,0.9)');
      vg.addColorStop(0.9, 'rgba(255,255,255,1)');
      vg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = vg; c.fillRect(0, 0, w, h);
    });
    texFlare = mkTex(256, 32, function (c, w, h) {
      var hg = c.createLinearGradient(0, 0, w, 0);
      hg.addColorStop(0, 'rgba(255,255,255,0)');
      hg.addColorStop(0.28, 'rgba(255,255,255,0.45)');
      hg.addColorStop(0.5, 'rgba(255,255,255,1)');
      hg.addColorStop(0.72, 'rgba(255,255,255,0.45)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hg; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      var vg = c.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,0)');
      vg.addColorStop(0.38, 'rgba(255,255,255,0.7)');
      vg.addColorStop(0.5, 'rgba(255,255,255,1)');
      vg.addColorStop(0.62, 'rgba(255,255,255,0.7)');
      vg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = vg; c.fillRect(0, 0, w, h);
    });
  }

  function makeSprite(tex, blend, ax, ay) {
    var s = new PIXI.Sprite(tex);
    s.anchor.set(ax == null ? 0.5 : ax, ay == null ? 0.5 : ay);
    s.blendMode = blend || PIXI.BLEND_MODES.ADD;
    s.visible = false;
    return s;
  }

  function spawnPart(x, y, vx, vy, col, size, life, grav, starTex, addBlend) {
    if (!ready) return;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p.active) {
        p.active = true;
        p.x = x; p.y = y; p.vx = vx; p.vy = vy;
        p.life = life; p.max = life; p.grav = grav || 0;
        p.baseScale = (size || 8) / (starTex ? 32 : 16);
        p.sp.texture = starTex ? texStar : texSpark;
        p.sp.tint = col;
        p.sp.blendMode = addBlend === false ? PIXI.BLEND_MODES.NORMAL : PIXI.BLEND_MODES.ADD;
        p.sp.position.set(x, y);
        p.sp.scale.set(p.baseScale);
        p.sp.alpha = 1;
        p.sp.rotation = Math.random() * 6.283;
        p.sp.visible = true;
        return;
      }
    }
  }

  function spawnRing(x, y, maxR, col, dur) {
    if (!ready) return;
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      if (!r.active) {
        r.active = true; r.life = dur || 0.4; r.max = r.life;
        r.maxScale = Math.max(0.2, (maxR * 2) / 128);
        r.sp.tint = col;
        r.sp.position.set(x, y);
        r.sp.scale.set(0.1, 0.07);
        r.sp.alpha = 0.95;
        r.sp.visible = true;
        return;
      }
    }
  }

  function spawnBeam(x1, y1, x2, y2, col, width) {
    if (!ready) return;
    for (var i = 0; i < beams.length; i++) {
      var b = beams[i];
      if (!b.active) {
        var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
        b.active = true; b.life = 0.22; b.max = 0.22;
        b.sp.tint = col;
        b.sp.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5);
        b.sp.rotation = Math.atan2(dy, dx);
        b.sp.scale.set(len / 64, (width || 18) / 16);
        b.sp.alpha = 1;
        b.sp.visible = true;
        return;
      }
    }
  }

  function spawnPillar(x, y, col, w, h, dur) {
    if (!ready) return;
    for (var i = 0; i < pillars.length; i++) {
      var p = pillars[i];
      if (!p.active) {
        p.active = true; p.life = dur || 0.75; p.max = p.life;
        p.baseSx = (w || 68) / 64;
        p.sp.tint = col;
        p.sp.position.set(x, y + 12);
        p.sp.scale.set(p.baseSx, (h || 260) / 256);
        p.sp.alpha = 0.95;
        p.sp.visible = true;
        return;
      }
    }
  }

  function spawnFlare(x, y, col, w, h, dur) {
    if (!ready) return;
    for (var i = 0; i < flares.length; i++) {
      var f = flares[i];
      if (!f.active) {
        f.active = true; f.life = dur || 0.42; f.max = f.life;
        f.baseSx = (w || 520) / 256;
        f.baseSy = (h || 24) / 32;
        f.sp.tint = col;
        f.sp.position.set(x, y);
        f.sp.scale.set(f.baseSx * 0.4, f.baseSy * 1.4);
        f.sp.alpha = 1;
        f.sp.visible = true;
        return;
      }
    }
  }

  function triggerDim(amt, hold) {
    dimTarget = Math.max(dimTarget, amt);
    dimAmt = Math.max(dimAmt, amt);
    dimHold = Math.max(dimHold, hold || 0.35);
  }

  function initPools() {
    var i;
    for (i = 0; i < TORCH_POS.length; i++) {
      var tg = makeSprite(texGlow, PIXI.BLEND_MODES.ADD);
      tg.position.set(TORCH_POS[i].x, TORCH_POS[i].y);
      tg.visible = true;
      ambLayer.addChild(tg);
      torches.push(tg);
    }
    for (i = 0; i < 24; i++) {
      var ms = makeSprite(texSpark, PIXI.BLEND_MODES.ADD);
      ms.visible = true;
      ambLayer.addChild(ms);
      motes.push({
        sp: ms,
        x: Math.random() * LW,
        y: Math.random() * LH,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 20,
        ph: Math.random() * 6.283,
        sc: 0.28 + Math.random() * 0.35
      });
    }
    portalSpr = makeSprite(texGlow, PIXI.BLEND_MODES.ADD);
    auraLayer.addChild(portalSpr);

    for (i = 0; i < 36; i++) {
      var au = makeSprite(texGlow, PIXI.BLEND_MODES.ADD);
      auraLayer.addChild(au);
      auraPool.push(au);
    }
    for (i = 0; i < 24; i++) {
      var pg = makeSprite(texGlow, PIXI.BLEND_MODES.ADD);
      fxLayer.addChild(pg);
      projPool.push(pg);
    }
    for (i = 0; i < 32; i++) {
      var rg = makeSprite(texRing, PIXI.BLEND_MODES.ADD);
      fxLayer.addChild(rg);
      rings.push({ active: false, sp: rg, life: 0, max: 0.4, maxScale: 1 });
    }
    for (i = 0; i < 16; i++) {
      var bm = makeSprite(texBeam, PIXI.BLEND_MODES.ADD);
      fxLayer.addChild(bm);
      beams.push({ active: false, sp: bm, life: 0, max: 0.22 });
    }
    for (i = 0; i < 8; i++) {
      var pl = makeSprite(texPillar, PIXI.BLEND_MODES.ADD, 0.5, 1);
      fxLayer.addChild(pl);
      pillars.push({ active: false, sp: pl, life: 0, max: 0.75, baseSx: 1 });
    }
    for (i = 0; i < 16; i++) {
      var fl = makeSprite(texFlare, PIXI.BLEND_MODES.ADD);
      fxLayer.addChild(fl);
      flares.push({ active: false, sp: fl, life: 0, max: 0.42, baseSx: 1, baseSy: 1 });
    }
    for (i = 0; i < 420; i++) {
      var pt = makeSprite(texSpark, PIXI.BLEND_MODES.ADD);
      partLayer.addChild(pt);
      parts.push({ active: false, sp: pt, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, grav: 0, baseScale: 1 });
    }
  }

  window.Fx2D = {
    isReady: function () { return ready; },
    init: function (canvasEl) {
      if (ready || !canvasEl || !window.PIXI) return false;
      try {
        app = new PIXI.Application({
          view: canvasEl,
          width: LW,
          height: LH,
          backgroundAlpha: 0,
          antialias: true,
          autoStart: false,
          powerPreference: 'high-performance',
          resolution: Math.min(2, window.devicePixelRatio || 1),
          autoDensity: false
        });
        buildTextures();
        world = new PIXI.Container();
        world.pivot.set(LW / 2, LH / 2);
        world.position.set(LW / 2, LH / 2);
        ambLayer = new PIXI.Container();
        auraLayer = new PIXI.Container();
        fxLayer = new PIXI.Container();
        partLayer = new PIXI.Container();
        world.addChild(ambLayer, auraLayer);
        dimSp = new PIXI.Sprite(PIXI.Texture.WHITE);
        dimSp.width = LW + 40; dimSp.height = LH + 40;
        dimSp.position.set(-20, -20);
        dimSp.tint = 0x050814;
        dimSp.blendMode = PIXI.BLEND_MODES.NORMAL;
        dimSp.alpha = 0;
        dimSp.visible = false;
        world.addChild(dimSp, fxLayer, partLayer);
        flashSp = new PIXI.Sprite(PIXI.Texture.WHITE);
        flashSp.width = LW; flashSp.height = LH;
        flashSp.blendMode = PIXI.BLEND_MODES.ADD;
        flashSp.alpha = 0;
        flashSp.visible = false;
        app.stage.addChild(world, flashSp);
        initPools();
        ready = true;
        return true;
      } catch (e) {
        ready = false;
        return false;
      }
    },
    sync: function (arenaCv) {
      if (!ready || !app || !arenaCv || !app.view) return;
      app.view.style.width = arenaCv.style.width;
      app.view.style.height = arenaCv.style.height;
    },
    hit: function (x, y, col, isCrit, isSkill) {
      if (!ready) return;
      var c = hexNum(col);
      var count = isCrit ? 18 : isSkill ? 12 : 7;
      for (var i = 0; i < count; i++) {
        var a = (i / count) * 6.283 + Math.random() * 0.5;
        var spd = (isCrit ? 170 : 105) * (0.45 + Math.random() * 0.85);
        spawnPart(x, y, Math.cos(a) * spd, Math.sin(a) * spd - 35, isCrit && i % 2 === 0 ? 0xffe45e : c, isCrit ? 11 : 7, 0.32 + Math.random() * 0.2, 220, isCrit && i % 3 === 0, true);
      }
      if (isCrit) {
        spawnPart(x, y, 0, 0, 0xffffff, 42, 0.2, 0, true, true);
        spawnRing(x, y, 48, 0xfde047, 0.28);
        spawnFlare(x, y, 0xfde047, 360, 16, 0.26);
        punch = Math.max(punch, 0.024);
      } else if (isSkill) {
        spawnRing(x, y, 36, c, 0.24);
      }
    },
    flare: function (x, y, col, w, h, dur) {
      if (!ready) return;
      spawnFlare(x, y, hexNum(col), w || 480, h || 22, dur || 0.38);
    },
    skillCast: function (x, y, col, star) {
      if (!ready) return;
      var c = hexNum(col), is3 = star >= 3;
      spawnFlare(x, y, c, is3 ? 620 : 380, is3 ? 28 : 18, 0.38);
      spawnFlare(x, y, 0xffffff, is3 ? 360 : 220, is3 ? 12 : 8, 0.3);
      spawnRing(x, y, is3 ? 86 : 56, c, 0.36);
      if (star >= 2) triggerDim(is3 ? 0.32 : 0.16, is3 ? 0.28 : 0.14);
    },
    beam: function (x1, y1, x2, y2, col) {
      if (!ready) return;
      var c = hexNum(col);
      spawnBeam(x1, y1, x2, y2, c, 22);
      spawnBeam(x1, y1, x2, y2, 0xffffff, 8);
      for (var i = 0; i < 8; i++) {
        var a = Math.random() * 6.283, spd = 60 + Math.random() * 90;
        spawnPart(x2, y2, Math.cos(a) * spd, Math.sin(a) * spd, c, 8, 0.26, 120, true, true);
      }
    },
    ring: function (x, y, radiusPx, col, dur) {
      if (!ready) return;
      spawnRing(x, y, radiusPx, hexNum(col), dur || 0.4);
    },
    ko: function (x, y, col) {
      if (!ready) return;
      var c = hexNum(col);
      spawnRing(x, y, 64, 0xffffff, 0.36);
      spawnRing(x, y, 48, c, 0.32);
      for (var i = 0; i < 22; i++) {
        var a = (i / 22) * 6.283 + Math.random() * 0.25;
        var spd = 95 + Math.random() * 140;
        spawnPart(x, y, Math.cos(a) * spd, Math.sin(a) * spd - 45, i % 3 === 0 ? 0xffffff : c, 10, 0.45 + Math.random() * 0.25, 240, i % 4 === 0, true);
      }
      punch = Math.max(punch, 0.018);
    },
    mergeFx: function (x, y, star) {
      if (!ready) return;
      var is3 = star >= 3;
      var col = is3 ? 0xffd23a : 0x7be0ff;
      if (is3) triggerDim(0.58, 0.65);
      else triggerDim(0.22, 0.22);
      spawnFlare(x, y, col, is3 ? 980 : 520, is3 ? 44 : 22, is3 ? 0.72 : 0.45);
      spawnFlare(x, y, 0xffffff, is3 ? 680 : 320, is3 ? 16 : 10, is3 ? 0.55 : 0.34);
      spawnPillar(x, y, col, is3 ? 96 : 64, is3 ? 320 : 220, is3 ? 0.9 : 0.65);
      spawnPillar(x, y, 0xffffff, is3 ? 36 : 24, is3 ? 300 : 200, is3 ? 0.7 : 0.5);
      spawnRing(x, y, is3 ? 110 : 72, col, is3 ? 0.55 : 0.4);
      var n = is3 ? 42 : 22;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * 6.283 + Math.random() * 0.2;
        var spd = (is3 ? 190 : 125) * (0.4 + Math.random() * 0.8);
        spawnPart(x, y - 10, Math.cos(a) * spd, Math.sin(a) * spd - 80, is3 && i % 3 === 0 ? 0xffffff : col, is3 ? 14 : 10, 0.6 + Math.random() * 0.35, 180, i % 2 === 0, true);
      }
      punch = Math.max(punch, is3 ? 0.042 : 0.02);
      flashAmt = Math.max(flashAmt, is3 ? 0.36 : 0.18);
      flashCol = col;
    },
    victoryFx: function () {
      if (!ready) return;
      triggerDim(0.42, 0.9);
      spawnFlare(500, 330, 0xffe14d, 1080, 46, 0.85);
      spawnFlare(500, 330, 0x52c4ff, 860, 20, 0.7);
      spawnFlare(500, 330, 0xffffff, 720, 12, 0.55);
      var cols = [0xffe14d, 0x52c4ff, 0xff6fa8, 0x74d34f, 0xffffff];
      for (var b = 0; b < 4; b++) {
        var bx = 240 + b * 170, by = 170 + (b % 2) * 70;
        spawnRing(bx, by, 85, cols[b], 0.55);
        for (var i = 0; i < 24; i++) {
          var a = (i / 24) * 6.283 + Math.random() * 0.3, spd = 90 + Math.random() * 140;
          spawnPart(bx, by, Math.cos(a) * spd, Math.sin(a) * spd - 40, cols[(i + b) % cols.length], 11, 0.85 + Math.random() * 0.4, 160, i % 2 === 0, i % 3 !== 0);
        }
      }
      flashAmt = Math.max(flashAmt, 0.24);
      flashCol = 0xffe14d;
    },
    defeatFx: function () {
      if (!ready) return;
      triggerDim(0.56, 0.95);
      spawnFlare(500, 330, 0xe11d48, 960, 36, 0.8);
      spawnFlare(500, 330, 0x94a3b8, 620, 12, 0.65);
      for (var i = 0; i < 40; i++) {
        spawnPart(60 + Math.random() * 880, -10 - Math.random() * 60, (Math.random() - 0.5) * 20, 40 + Math.random() * 60, i % 3 ? 0x64748b : 0x94a3b8, 6, 1.8 + Math.random() * 0.8, 90, false, false);
      }
      spawnRing(500, 330, 200, 0x7f1d1d, 0.7);
      punch = Math.max(punch, 0.024);
      flashAmt = Math.max(flashAmt, 0.22);
      flashCol = 0xb91c1c;
    },
    portalBurst: function (x, y, away) {
      if (!ready) return;
      var col = away ? 0x7be0ff : 0xc77dff;
      spawnRing(x, y, 130, col, 0.5);
      for (var i = 0; i < 28; i++) {
        var a = (i / 28) * 6.283;
        spawnPart(x, y, Math.cos(a) * 150, Math.sin(a) * 90, i % 2 === 0 ? 0xffffff : col, 10, 0.5, 0, true, true);
      }
      flashAmt = Math.max(flashAmt, away ? 0.28 : 0.16);
      flashCol = col;
    },
    update: function (dt, st) {
      if (!ready || !app) return;
      tNow += dt;
      var i, sem = (st && st.sem) || 0, away = !!(st && st.away);
      var mCols = SEM_COLS[Math.min(SEM_COLS.length - 1, sem)];

      // 1. Torches
      for (i = 0; i < torches.length; i++) {
        var tg = torches[i], fl = Math.sin(tNow * 9.5 + i * 1.9) * 0.12 + Math.sin(tNow * 17 + i) * 0.06;
        tg.tint = away ? 0xc084fc : 0xff9a2e;
        tg.scale.set(1.18 + fl);
        tg.alpha = 0.34 + fl * 0.6;
      }

      // 2. Ambient semester motes
      for (i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.x += (m.vx + Math.sin(tNow * 1.6 + m.ph) * 14) * dt;
        m.y += (sem === 4 ? -Math.abs(m.vy) * 1.3 : sem === 2 ? Math.abs(m.vy) * 0.9 : m.vy) * dt;
        if (m.y < -10) { m.y = LH + 10; m.x = Math.random() * LW; }
        if (m.y > LH + 10) { m.y = -10; m.x = Math.random() * LW; }
        if (m.x < -10) m.x = LW + 10;
        if (m.x > LW + 10) m.x = -10;
        m.sp.tint = mCols[i % mCols.length];
        m.sp.position.set(m.x, m.y);
        m.sp.scale.set(m.sc);
        m.sp.alpha = 0.25 + 0.25 * Math.sin(tNow * 2.5 + m.ph);
      }

      // 3. Gold bowl glints
      var intr = (st && st.interest) || 0, cap = (st && st.interestCap) || 5;
      glintsT += dt;
      if (intr > 0 && glintsT >= 0.22) {
        glintsT = 0;
        var bi = Math.floor(Math.random() * intr);
        var by = 470 - (cap > 1 ? bi * 295 / (cap - 1) : 0);
        var sd = Math.random() < 0.5 ? -1 : 1;
        var bx = 500 + sd * (ihw(by) - 2);
        spawnPart(bx + (Math.random() - 0.5) * 14, by - 14, 0, -28 - Math.random() * 18, 0xfff6c0, 8, 0.55, 0, true, true);
      }

      // 4. Portal vortex glow
      var ptl = st && st.portal;
      if (ptl) {
        portalSpr.visible = true;
        portalSpr.position.set(ptl.x, ptl.y);
        portalSpr.tint = ptl.away ? 0x7be0ff : 0xc77dff;
        var psc = Math.sin(Math.PI * Math.min(1, ptl.p * 1.05));
        portalSpr.scale.set(1.8 * psc, 0.95 * psc);
        portalSpr.alpha = 0.72 * psc;
        if (ptl.p >= 0.45 && !portalPeak) { portalPeak = true; this.portalBurst(ptl.x, ptl.y, ptl.away); }
      } else {
        portalSpr.visible = false;
        portalPeak = false;
      }

      // 5. Unit star/skill auras
      var auras = (st && st.auras) || [];
      for (i = 0; i < auraPool.length; i++) {
        var au = auraPool[i];
        if (i < auras.length) {
          var a = auras[i], pulse = 1 + 0.1 * Math.sin(tNow * 5 + i);
          au.visible = true;
          au.position.set(a.x, a.y + 4);
          if (a.castT > 0) {
            au.tint = hexNum(a.col);
            au.scale.set(0.85 + (1 - a.castT / 0.4) * 0.45);
            au.alpha = 0.72 * (a.castT / 0.4);
          } else if (a.star >= 3) {
            au.tint = 0xffd23a;
            au.scale.set(0.75 * pulse, 0.45 * pulse);
            au.alpha = 0.55;
            if (Math.random() < dt * 4.5) {
              spawnPart(a.x + (Math.random() - 0.5) * 24, a.y + 10, 0, -34, 0xffe680, 7, 0.45, 0, true, true);
            }
          } else {
            au.tint = 0x7be0ff;
            au.scale.set(0.55 * pulse, 0.34 * pulse);
            au.alpha = 0.32;
          }
        } else {
          au.visible = false;
        }
      }

      // 6. Projectile glows
      var projs = (st && st.projs) || [];
      for (i = 0; i < projPool.length; i++) {
        var pg = projPool[i];
        if (i < projs.length) {
          pg.visible = true;
          pg.position.set(projs[i].x, projs[i].y);
          pg.tint = hexNum(projs[i].col);
          pg.scale.set(0.32);
          pg.alpha = 0.8;
        } else {
          pg.visible = false;
        }
      }

      // 7. Shockwave rings, beams, pillars, particles
      for (i = 0; i < rings.length; i++) {
        var r = rings[i];
        if (!r.active) continue;
        r.life -= dt;
        if (r.life <= 0) { r.active = false; r.sp.visible = false; continue; }
        var rp = 1 - r.life / r.max;
        var rs = 0.12 + rp * r.maxScale;
        r.sp.scale.set(rs, rs * 0.72);
        r.sp.alpha = (1 - rp) * 0.9;
      }
      for (i = 0; i < beams.length; i++) {
        var b = beams[i];
        if (!b.active) continue;
        b.life -= dt;
        if (b.life <= 0) { b.active = false; b.sp.visible = false; continue; }
        b.sp.alpha = b.life / b.max;
      }
      for (i = 0; i < pillars.length; i++) {
        var pl = pillars[i];
        if (!pl.active) continue;
        pl.life -= dt;
        if (pl.life <= 0) { pl.active = false; pl.sp.visible = false; continue; }
        var pp = pl.life / pl.max;
        pl.sp.scale.x = pl.baseSx * (0.5 + 0.5 * pp);
        pl.sp.alpha = pp * 0.95;
      }
      for (i = 0; i < flares.length; i++) {
        var flr = flares[i];
        if (!flr.active) continue;
        flr.life -= dt;
        if (flr.life <= 0) { flr.active = false; flr.sp.visible = false; continue; }
        var fp = 1 - flr.life / flr.max;
        var easeOut = 1 - Math.pow(1 - Math.min(1, fp * 3.5), 3);
        flr.sp.scale.set(flr.baseSx * (0.35 + 0.75 * easeOut), flr.baseSy * (1.2 - 0.75 * fp));
        flr.sp.alpha = (1 - fp) * 0.95;
      }
      for (i = 0; i < parts.length; i++) {
        var pt = parts[i];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) { pt.active = false; pt.sp.visible = false; continue; }
        pt.vy += pt.grav * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        var pf = pt.life / pt.max;
        pt.sp.position.set(pt.x, pt.y);
        pt.sp.scale.set(pt.baseScale * (0.35 + 0.65 * pf));
        pt.sp.alpha = pf;
        pt.sp.rotation += dt * 4;
      }

      // 8. Camera zoom punch + shake + screen flash
      if (punch > 0) punch = Math.max(0, punch - dt * 0.14);
      var shk = (st && st.shake) || 0;
      var sx = shk > 0 ? (Math.random() - 0.5) * Math.min(1, shk * 4) * 5 : 0;
      var sy = shk > 0 ? (Math.random() - 0.5) * Math.min(1, shk * 4) * 5 : 0;
      world.scale.set(1 + punch);
      world.position.set(LW / 2 + sx, LH / 2 + sy);

      if (dimHold > 0) {
        dimHold = Math.max(0, dimHold - dt);
      } else if (dimAmt > 0) {
        dimAmt = Math.max(0, dimAmt - dt * 1.15);
      }
      if (dimSp) {
        dimSp.visible = dimAmt > 0.005;
        dimSp.alpha = dimAmt;
      }

      if (flashAmt > 0) {
        flashAmt = Math.max(0, flashAmt - dt * 1.8);
        flashSp.visible = flashAmt > 0.005;
        flashSp.tint = flashCol;
        flashSp.alpha = flashAmt;
      } else {
        flashSp.visible = false;
      }

      app.renderer.render(app.stage);
    }
  };
})();
