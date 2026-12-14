  // ---- 포탈 시스템: 준비시간엔 내 섬, 전투시간엔 포탈을 타고 친구 섬으로 원정(또는 친구가 내 섬에 방문) ----
  var retFx = null;
  function todOn() { try { return localStorage.getItem('tftTod') !== 'off'; } catch (e) { return true; } }
  function todTarget() {   // 학기 안에서 낮(0) → 노을(0.5) → 밤(1)
    var n = G.sem === 0 ? 3 : 6, k = Math.max(0, Math.min(n - 1, G.round | 0));
    return n > 1 ? k / (n - 1) : 0;
  }
  var arrive = null;   // 게임 시작(캐러셀 끝) 도착 연출: 맵에 포탈이 열리고 내 레전드가 걸어 나옴
  function startArrival() { depart = null; petW.x = -4.8; petW.z = 4.5; petW.tx = petW.tz = null; petW.orb = null; arrive = { t: 0, dur: 1.5 }; if (window.Sfx26) Sfx26.play('portal'); }
  var depart = null;   // 본인 판 → 캐러셀 출발 연출: 포탈이 열리고 내 레전드가 뛰어들어감
  function spawnPortalWarp() {
    var old = document.getElementById('portalWarp'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'portalWarp';
    document.body.appendChild(w);
    setTimeout(function () { if (w.parentNode) w.remove(); }, 520);
  }
  function startDepartToCarousel(cb) {
    if (depart || car) { if (!car && cb) cb(); return; }
    petW.tx = petW.tz = null; petW.orb = null;
    depart = { t: 0, dur: 1.05, cb: cb || null, warp: false, sx: petW.x, sz: petW.z };
    if (window.Sfx26) Sfx26.play('portal');
  }
  // ---- 내 레전드(펫) 이동: 바닥을 누르면(우클릭/탭) 그곳으로 걸어가고, 지나가다 구슬에 닿으면 줍는다 (롤체 방식) ----
  window.__tftPet = function () { return petW; };
  var pickFx = [];
  var petW = { x: -4.8, z: 4.5, rot: 0.7, tx: null, tz: null, orb: null, hop: 0, t: 0 };
  function orbWorld(o) { return { x: ((o.gx != null ? o.gx : 3.5) - 3.75) * 1.18, z: ((o.gy != null ? o.gy : 5.0) - 4) * 1.12 }; }
  function petGo(wx, wz, orb) { petW.tx = Math.max(-5.4, Math.min(5.4, wx)); petW.tz = Math.max(-4.6, Math.min(6.4, wz)); petW.orb = orb || null; }
  function petStep(dt) {
    dt = Math.min(0.05, dt || 0.016); for (var pi = pickFx.length - 1; pi >= 0; pi--) { pickFx[pi].t += dt; if (pickFx[pi].t > 0.6) pickFx.splice(pi, 1); } petW.t += dt; petW.hop = 0;
    if (petW.tx != null) {
      var dx = petW.tx - petW.x, dz = petW.tz - petW.z, d = Math.hypot(dx, dz), st = 4.6 * dt;
      if (d <= st) { petW.x = petW.tx; petW.z = petW.tz; petW.tx = petW.tz = null; petW.orb = null; }
      else { petW.x += dx / d * st; petW.z += dz / d * st; var tr = Math.atan2(dx, dz), df = tr - petW.rot; df = Math.atan2(Math.sin(df), Math.cos(df)); petW.rot += df * Math.min(1, dt * 14); petW.hop = Math.abs(Math.sin(petW.t * 13)) * 0.13; }
    }
    if (G && G.orbs && G.orbs.length && !fight) {   // 닿은 구슬은 자동으로 줍는다
      for (var oi = G.orbs.length - 1; oi >= 0; oi--) {
        var ob = G.orbs[oi], ow = orbWorld(ob), od = Math.hypot(ow.x - petW.x, ow.z - petW.z);
        if (od < 0.55) { collectOrb(oi, true); continue; }
        if (od < 1.5) { var pull = Math.min(1, 3.2 * dt / od); ob.gx += (petW.x - ow.x) / 1.18 * pull; ob.gy += (petW.z - ow.z) / 1.12 * pull; }   // 가까이 가면 구슬이 슬쩍 끌려온다
      }
    }
  }
  function portalState(dt) {   // 3D 맵 포탈 + 내 레전드 동선 계산
    var out = { portal: null, pet: null };
    if (retFx) { retFx.t += dt || 0.016; if (retFx.t > 1.0) retFx = null; }
    if (depart) {
      depart.t += dt || 0.016; var dt0 = depart.t, D0 = depart.dur;
      if (dt0 >= 0.78 && !depart.warp) { depart.warp = true; spawnPortalWarp(); }
      if (dt0 >= D0) { var cb0 = depart.cb; depart = null; if (cb0) cb0(); }
      else {
        var op0 = dt0 < 0.25 ? dt0 / 0.25 : dt0 > D0 - 0.15 ? Math.max(0.2, (D0 - dt0) / 0.15) : 1;
        out.portal = { gx: 3.5, gy: 6.4, p: op0, away: true };
        var u0 = Math.max(0, Math.min(1, (dt0 - 0.12) / 0.7)), e0 = u0 * u0 * (3 - 2 * u0);
        var px0 = (3.5 - 3.75) * 1.18, pz0 = (6.4 - 4) * 1.12;
        out.pet = {
          wx: depart.sx + (px0 - depart.sx) * e0,
          wz: depart.sz + (pz0 - depart.sz) * e0,
          scale: u0 > 0.65 ? Math.max(0.01, 1 - (u0 - 0.65) / 0.35) : 1,
          hop: u0 > 0 && u0 < 1 ? Math.abs(Math.sin(u0 * Math.PI * 3)) * 0.35 : 0,
          rotY: Math.atan2(px0 - depart.sx, pz0 - depart.sz)
        };
      }
      return out;
    }
    if (arrive) {
      arrive.t += dt || 0.016; var t = arrive.t, D = arrive.dur;
      if (t >= D) arrive = null;
      else {
        var op = t < 0.3 ? t / 0.3 : t > D - 0.4 ? (D - t) / 0.4 : 1;
        out.portal = { gx: 3.5, gy: 6.4, p: op, away: false };
        var u = Math.max(0, Math.min(1, (t - 0.3) / 0.8)), e = u * u * (3 - 2 * u), sx = -0.3, sz = 2.7, hx = -4.8, hz = 4.5;
        if (t < 0.3) out.pet = { wx: sx, wz: sz, scale: 0.01, hop: 0, rotY: 0.7 };
        else out.pet = { wx: sx + (hx - sx) * e, wz: sz + (hz - sz) * e, scale: Math.min(1, 0.2 + u * 2.4), hop: u < 1 ? Math.abs(Math.sin(u * Math.PI * 3)) * 0.4 * (1 - u) : 0, rotY: u < 1 ? Math.atan2(hx - sx, hz - sz) : 0.7 };
      }
    }
    if (!out.portal && fight && fight.intro > 0 && !fight.noPortal) {
      var iz = Math.min(1, 1 - fight.intro / fight.introMax), pp;
      if (fight.away) pp = iz < 0.5 ? Math.min(iz / 0.1, 1, (0.5 - iz) / 0.06) : Math.min((iz - 0.5) / 0.08, 1, (1 - iz) / 0.1); else pp = Math.min(iz / 0.1, 1, (1 - iz) / 0.15);
      out.portal = { gx: 3.5, gy: fight.away ? 6.4 : 1.8, p: Math.max(0, pp), away: !!fight.away };
      if (fight.away) {   // 내 레전드도 포탈로 뛰어들었다가 상대 섬 포탈에서 나온다
        var hx2 = petW.x, hz2 = petW.z, pw = { x: (3.5 - 3.75) * 1.18, z: (6.4 - 4) * 1.12 }, pe;
        if (iz < 0.5) { pe = Math.max(0, Math.min(1, (iz - 0.08) / 0.3)); pe = pe * pe * (3 - 2 * pe); out.pet = { wx: hx2 + (pw.x - hx2) * pe, wz: hz2 + (pw.z - hz2) * pe, scale: pe > 0.7 ? Math.max(0.01, 1 - (pe - 0.7) / 0.3) : 1, hop: Math.abs(Math.sin(pe * 9)) * 0.3 * (pe > 0 && pe < 1 ? 1 : 0), rotY: Math.atan2(pw.x - hx2, pw.z - hz2) }; }
        else { pe = Math.max(0, Math.min(1, (iz - 0.56) / 0.3)); pe = pe * pe * (3 - 2 * pe); out.pet = { wx: pw.x + (hx2 - pw.x) * pe, wz: pw.z + (hz2 - pw.z) * pe, scale: pe < 0.3 ? Math.max(0.01, pe / 0.3) : 1, hop: Math.abs(Math.sin(pe * 9)) * 0.3 * (pe > 0 && pe < 1 ? 1 : 0), rotY: Math.atan2(hx2 - pw.x, hz2 - pw.z) }; }
      }
    }
    if (!out.portal && retFx) out.portal = { gx: 3.5, gy: 6.4, p: Math.sin(Math.PI * Math.min(1, retFx.t)), away: true };
    return out;
  }
  function portalSwirl(x, y, size, t, hue) {
    var cols = hue === 1 ? ['#ff9ad5', '#c77dff', '#ffffff'] : ['#7be0ff', '#6a7bff', '#ffffff'];
    ctx.fillStyle = 'rgba(10,6,40,.8)'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.8, size * 0.42, 0, 0, 6.283); ctx.fill();
    for (var ring = 0; ring < 3; ring++) for (var i = 0; i < 26; i++) {
      var a = i / 26 * 6.283 + t * (2.4 - ring * 0.5) * (ring % 2 ? -1 : 1), rr = size * (1 - ring * 0.22);
      ctx.fillStyle = cols[(i + ring) % 3]; var px = Math.round((x + Math.cos(a) * rr * 0.92) / 3) * 3, py = Math.round((y + Math.sin(a) * rr * 0.5) / 3) * 3; ctx.fillRect(px, py, 5 - ring, 5 - ring);
    }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x / 3) * 3 - 3, Math.round(y / 3) * 3 - 3, 6, 6);
  }
  function drawPortalFx(f) {
    if (f.intro > 0 && !f.noPortal) {
      var p = 1 - f.intro / f.introMax, t = performance.now() / 1000, big = Math.sin(Math.PI * Math.min(1, p * 1.05)) ;
      var pos = f.away ? proj(3.5, 6.2) : proj(3.5, 1.8);   // 원정: 내 쪽 / 방문: 상대 쪽에서 포탈이 열린다
      portalSwirl(pos.x, pos.y, 120 * big + 6, t, f.away ? 0 : 1);
      var fl = Math.max(0, 1 - Math.abs(p - 0.5) * 5) * (f.away ? 0.8 : 0.3); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + fl + ')'; ctx.fillRect(0, 0, LW, LH); }
    }
  }
  function drawRetFx(dt) {
    if (!retFx) return; retFx.t += dt; if (retFx.t > 1.0) { retFx = null; return; }
    var p = retFx.t / 1.0, pos = proj(3.5, 6.2); portalSwirl(pos.x, pos.y, 110 * Math.sin(Math.PI * p) + 6, performance.now() / 1000, 0);
    ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.7 - p * 1.4) + ')'; ctx.fillRect(0, 0, LW, LH);
    rich('🏠 집으로 귀환!', LW / 2, 140, 22, '#ffffff', 'rgba(20,20,60,.9)', 6);
  }
  function awayPlaque() {
    if (!fight || fight.specNames) return; var nm = fight.oppName || (fight.oppN ? '친구' : '이웃 반');
    var txt = !fight.oppN ? (fight.away ? (fight.intro > fight.introMax * 0.5 ? '🌀 포탈 이동 중…' : '🏝 몬스터 섬 (원정)') : '👾 몬스터가 쳐들어왔어요!') : fight.away ? (fight.intro > fight.introMax * 0.5 ? '🌀 포탈 이동 중…' : '🏝 ' + nm + '의 섬 (원정)') : '🌀 ' + nm + ' 님이 놀러왔어요!';
    ctx.font = '900 16px system-ui,sans-serif'; var w = ctx.measureText(txt).width + 60; ctx.fillStyle = 'rgba(20,16,40,.88)'; ctx.fillRect(LW / 2 - w / 2, 106, w, 26); ctx.strokeStyle = fight.away ? "#a855f7" : "#d9b44a"; ctx.lineWidth = 3; ctx.strokeRect(LW / 2 - w / 2, 106, w, 26);
    rich(txt, LW / 2, 120, 16, '#ffffff', 'rgba(0,0,0,.6)', 3);
  }

