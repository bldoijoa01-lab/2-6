  // ---- AI 상대 생성 (학기·라운드별 난이도 + 중간/기말 보스) ----
  var enemyCacheKey = '', enemyCache = null;
  function buildEnemyTeam() {   // PvE: 학생이 아니라 잡몹(슬라임·늑대·박쥐·귀신·폭탄, 학기말엔 골렘 보스)
    var key = G.sem + ':' + G.round;
    if (enemyCacheKey === key && enemyCache) return enemyCache;
    var isBoss = G.sem >= 1 && G.round === 5;
    var gi0 = gidx(G.sem, G.round), count = Math.min(8, POP_CAPS[G.sem] + (isBoss ? 1 : 0)), escale = 1;
    if (gi0 < 3) { count = [1, 2, 3][gi0]; escale = [0.45, 0.55, 0.7][gi0]; }   // 초반 몬스터는 약하게
    var seq = ['졸음슬라임', '지각늑대', '야자박쥐', '졸음슬라임', '시험지귀신', '과제폭탄', '지각늑대', '야자박쥐'], off = (G.sem * 2 + G.round) % seq.length, enemies = [];
    for (var i = 0; i < count; i++) {
      var nm = seq[(i + off) % seq.length];
      if (G.sem < 2 && (nm === '과제폭탄' || nm === '시험지귀신')) nm = '졸음슬라임';   // 초반엔 순한 몹만
      if (isBoss && i === 0) nm = '월요일골렘';
      var star = (G.sem >= 2 && isBoss && i < 2) ? 2 : (G.sem >= 4 && i < 3 ? 2 : 1);
      var m = SUB_MAP[nm], row = m && m.mob && m.mob.ranged ? 0 : 3;
      var col = (i * 2 + Math.floor(i / 3)) % 7;
      while (enemies.some(function (e) { return e.r === row && e.c === col; })) col = (col + 1) % 7;
      enemies.push({ id: 900 + i, name: nm, star: star, items: [], r: row, c: col, hs: escale, as: escale });
    }
    enemyCacheKey = key; enemyCache = enemies;
    return enemies;
  }

  // ---- 자동 전투 엔진 (고정 타임스텝 · 시드 난수 → 두 플레이어가 같은 결과를 계산) ----
  var STEP = 1 / 30, FT_OT1 = 24, FT_OT2 = 36, FT_END = 46;
  function otLabel(t) { if (fight && fight.specNames) return; var el = document.getElementById('fightLabel'), ov = document.getElementById('fightOverlay'); if (el && ov && !ov.hidden) el.textContent = t; }
  function pop2(f, txt) { f.pops.push({ x: 3.5, y: 4, txt: txt, col: '#fb923c', life: 1.4, big: true }); }
  function dist2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function frand() { return fight.rng(); }

  function hexOff(r) { return r % 2 ? 0.5 : 0; }
  function makeCombatUnit(u, team, syn, pos, mine, col) {
    var st = unitStats(u.name, u.star);
    var s = SUB_MAP[u.name] || { group: '교양', ai: false };
    var c = st.cost;
    var hp = st.hp, atk = st.atk, aspd = st.aspd, range = st.range, def = st.def, crit = 0.08, critDmg = 1.5, skillMul = 1, manaRate = 10, shield = 0, revive = 0, lifesteal = 0, regen = 0;
    var gc = syn.grpCounts;
    // 교과 시너지
    if (syn.aiCount >= 2) { var ab = syn.aiCount >= 8 ? 0.65 : syn.aiCount >= 6 ? 0.40 : syn.aiCount >= 4 ? 0.24 : 0.12; hp *= (1 + ab); atk *= (1 + ab); }
    if (gc['국어'] && gc['수학'] && gc['영어']) { hp *= 1.12; atk *= 1.12; }
    if (Object.keys(gc).filter(function (k) { return !GROUP_META[k] || !GROUP_META[k].tag; }).length >= 6) { hp *= 1.28; atk *= 1.28; }
    if (!s.teacher && !s.mob && syn.teachG && syn.teachG[s.sub || s.group]) { hp *= 1.1; atk *= 1.1; }   // 수업 보너스: 같은 교과 쌤이 있으면 과목이 강해짐
    var tagItem = 0, ps = {}, dr = 0;
    Object.keys(gc).forEach(function (tg) {
      var gm0 = GROUP_META[tg]; if (!gm0 || !(gm0.tag || gm0.fxg)) return;
      if (!gm0.all && !(s.tags && s.tags.indexOf(tg) >= 0) && (s.teacher ? s.grp : (s.sub || s.group)) !== tg) return;
      var tr = 0; for (var q = 0; q < gm0.tiers.length; q++) if (gc[tg] >= gm0.tiers[q]) tr = q + 1;
      var fx = tr > 0 ? gm0.fx[tr - 1] : null; if (!fx) return;
      if (gm0.low && c > 3) return;
      if (fx.atk) atk *= (1 + fx.atk); if (fx.hp) hp *= (1 + fx.hp); if (fx.aspd) aspd *= (1 + fx.aspd);
      if (fx.crit) crit += fx.crit; if (fx.cd) critDmg += fx.cd; if (fx.def) def += fx.def; if (fx.shield) shield += fx.shield;
      if (fx.range) range += fx.range; if (fx.regen) regen += fx.regen; if (fx.revive) revive = Math.max(revive, fx.revive);
      if (fx.ls) lifesteal += fx.ls; if (fx.skill) skillMul += fx.skill; if (fx.mana) manaRate += fx.mana; if (fx.item) tagItem += fx.item;
    });
    if (syn.seriesActive.some(function (sn) { return u.name.indexOf(sn) === 0; })) hp *= 1.25;
    // 증강(영구 보너스)
    var ag = u.ag || {};
    if (ag.atk) atk *= (1 + ag.atk); if (ag.hp) hp *= (1 + ag.hp); if (ag.aspd) aspd *= (1 + ag.aspd);
    if (ag.crit) crit += ag.crit; if (ag.cd) critDmg += ag.cd; if (ag.ls) lifesteal += ag.ls; if (ag.skill) skillMul += ag.skill; if (ag.shield) shield += ag.shield; if (ag.def) def += ag.def;

    var itemBoost = 1 + tagItem;
    (u.items || []).forEach(function (ik) {
      var it = ITEMS[ik]; if (!it) return; var m = it.m || {};
      if (m.atk) atk *= (1 + m.atk * itemBoost);
      if (m.hp) hp *= (1 + m.hp * itemBoost);
      if (m.aspd) aspd *= (1 + m.aspd * itemBoost);
      if (m.crit) crit += m.crit * itemBoost;
      if (m.cd) critDmg += m.cd * itemBoost;
      if (m.def) def += m.def * itemBoost;
      if (m.shield) shield += m.shield * itemBoost;
      if (m.range) range += m.range;
      if (m.revive) revive = Math.max(revive, m.revive);
      if (m.ls) lifesteal += m.ls * itemBoost;
      if (m.regen) regen += m.regen * itemBoost;
      if (m.skill) skillMul += m.skill * itemBoost;
      if (m.mana) manaRate += m.mana * itemBoost;
      if (it.ps) Object.keys(it.ps).forEach(function (pk) { ps[pk] = (ps[pk] || 0) + it.ps[pk]; });
    });
    if (ps.dr) dr = Math.min(0.35, ps.dr);
    if (u.hs) hp *= u.hs; if (u.as) atk *= u.as;
    var hexMana = 0, hexShield = 0;
    if (mine && G && Array.isArray(G.hexBuffs) && u.r != null && u.c != null) {
      G.hexBuffs.forEach(function (hb) {
        if (hb.r === u.r && hb.c === u.c) {
          if (hb.k === 'aspd') aspd *= 1.22;
          else if (hb.k === 'mana') hexMana += 35;
          else if (hb.k === 'shield') hexShield += Math.round(hp * 0.22);
        }
      });
    }

    var evb = eventFor(G.sem, G.round); if (evb) { if (evb.k === 'lunch') hp *= 1.25; else if (evb.k === 'drink') aspd *= 1.25; else if (evb.k === 'sports') atk *= 1.25; }   // 이벤트: 양 팀 모두 같게 적용
    return {
      uid: u.id, name: u.name, star: u.star, group: s.group, cost: c, team: team, mine: !!mine, foe: !mine,
      isBoss: !!(s && s.mob && s.mob.boss), bossPhase: 0, bossSkillT: 5.5,
      x: pos.x, y: pos.y, px: pos.x, py: pos.y,
      hp: Math.round(hp), maxHp: Math.round(hp), shield: Math.round(shield + (ps.startShield || 0) * hp + hexShield),
      atk: Math.round(atk), aspd: aspd, range: range, def: def,
      crit: Math.min(0.95, crit), critDmg: critDmg, skillMul: skillMul, manaRate: manaRate, lifesteal: lifesteal, regen: regen,
      items: (u.items || []).slice(0, 3), ps: ps, dr: dr, rampN: 0, shredN: 0, bers: 0, lowDone: 0, auraT: 3, pulseT: 3,
      mana: Math.min(90, (ps.startMana || 0) + hexMana), manaLock: 0, stunImm: 0, cd: 0.35 + col * 0.05, revive: revive, alive: true, flash: 0,
      dmgDone: 0, dmgTaken: 0, healDone: 0, stun: 0, silence: 0, buffAsp: 0, buffAtk: 0, burnT: 0, burnDps: 0, burnSrc: null, atkT: 0, adx: 0, ady: 0, hitT: 0, dieT: 0, castT: 0, spawnT: 0.45, dash: 0
    };
  }

  function hashSeed(a, b, c, d) { var h = 2166136261; [a, b, c, d].forEach(function (v) { h ^= (v | 0) + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13; }); return h >>> 0; }

  // opp: { board: [...] | null(AI), n: 상대 번호(0=AI) } · 반환: 전투 시작
  function startCombat(opp) {
    collectAllOrbs();
    if (fight || G.finished) return;
    if (!G.board.length && !G.pvp) {
      autoDeploy();
      if (!G.board.length) return;
    }
    stopPeek(); selUnit = null; selItemIdx = -1;
    var myN = G.me || 0, oppN = opp && opp.n ? opp.n : 0;
    var mineBoard = (opp && opp.myBoard ? opp.myBoard : snapshotBoard());
    var oppBoard = opp && opp.board ? opp.board : buildEnemyTeam();
    var meFirst = !oppN || myN < oppN;   // 정규 방향: 번호가 작은 쪽이 아래(팀 0)
    var A = meFirst ? mineBoard : oppBoard, B = meFirst ? oppBoard : mineBoard;
    var seed = hashSeed(G.seed, gidx(G.sem, G.round), Math.min(myN, oppN), Math.max(myN, oppN));
    var aSyn = calcSynergies(A), bSyn = calcSynergies(B);
    var aMine = meFirst, units = [];
    A.forEach(function (u, i) { units.push(makeCombatUnit(u, 0, aSyn, { x: u.c + 0.5 + hexOff(4 + u.r), y: 4.5 + u.r }, aMine, i)); });
    B.forEach(function (u, i) { units.push(makeCombatUnit(u, 1, bSyn, oppN ? { x: 7.5 - (u.c + 0.5 + hexOff(4 + u.r)), y: 3.5 - u.r } : { x: u.c + 0.5 + hexOff(u.r), y: u.r + 0.5 }, !aMine, i + 3)); });   // 실제 상대는 180° 돌려 마주 보게
    var flip = !meFirst;
    fight = {
      units: units, projs: [], pops: [], fx: [], t: 0, acc: 0, aiLearnT: 0, rng: makeRng(seed), flip: flip, myTeam: meFirst ? 0 : 1, oppN: oppN, oppName: opp && opp.name || '',
      reviveUsed: [!(aSyn.grpCounts['제2외국어'] >= 2), !(bSyn.grpCounts['제2외국어'] >= 2)],
      ai9: [aSyn.aiCount >= 8, bSyn.aiCount >= 8], shake: 0, banner: null, bannerT: 0, done: false
    };
    // 포탈 시스템: 누가 누구 섬으로 가는지는 두 클라이언트가 같은 값으로 계산 (시드+라운드+번호)
    var hostH = hashSeed(G.seed, gidx(G.sem, G.round), Math.min(myN, oppN) + 7, Math.max(myN, oppN) + 11) % 2, iLow = myN < oppN;
    fight.away = oppN ? ((hostH === 0) !== iLow) : hostH === 0;   // true: 내가 상대 섬으로 원정
    fight.noPortal = !oppN; if (fight.noPortal) fight.away = false;   // 몹전(몬스터 라운드)에는 포탈 없음
    fight.rival = oppN || (1 + hashSeed(G.seed, gidx(G.sem, G.round), 5, 9) % 7);
    fight.intro = fight.introMax = 2.3; petW.tx = petW.tz = null; petW.orb = null;
    if (window.Sfx26) { Sfx26.setMode('combat', G.sem >= 1 && G.round === 5); if (!fight.noPortal) Sfx26.play('portal'); }
    if (!oppN && isPveRd(G.sem, G.round) && G.sem >= 1) {
      var bossU = oppBoard.filter(function (u) { var s0 = SUB_MAP[u.name]; return s0 && s0.mob && s0.mob.boss; })[0] || oppBoard[0];
      fight.shake = Math.max(fight.shake, 0.35);
      if (window.Sfx26) Sfx26.play('ko');
      try { gToast('⚠️ <b>보스 출현!</b> ' + esc(bossU ? bossU.name : '학기말 보스') + '<br><small>처치 시 유물 구슬이 떨어져요!</small>', 'ev', 3200); } catch (e) {}
    } else if (!fight.noPortal) {
      try { gToast(fight.away ? '🌀 <b>상대 섬으로 원정!</b> 파랑 = 우리 팀 · 빨강 = 상대' : '🌀 <b>상대가 쳐들어와요!</b> 파랑 = 우리 팀 · 빨강 = 상대', 'syn', 1800); } catch (e) {}
    }
    document.getElementById('btnFight').disabled = true; if (G.pvp) document.getElementById('btnFight').textContent = '⚔️ 전투 중';
    document.getElementById('btnAuto').disabled = true;
    renderAll();
  }

  function addFx(o) { if (fight.fx.length < 220) fight.fx.push(o); }
  function sparks(x, y, col, n, spd) {
    for (var i = 0; i < n; i++) { var a = (i / n) * 6.283 + frand() * 0.6, v = (spd || 3) * (0.5 + frand()); addFx({ k: 'sp', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, l: 0.4 + frand() * 0.3, m: 0.7, col: col, sz: 3 + frand() * 3 }); }
  }
  function fxPt(gx, gy) { var p0 = fxy(gx, gy); return scr(p0.x, p0.y); }
  function ring(x, y, r, col, l) { addFx({ k: 'ring', x: x, y: y, r: 0.1, max: r, l: l || 0.4, m: l || 0.4, col: col }); if (window.Fx2D && fight) { var q = fxPt(x, y); Fx2D.ring(q.x, q.y, r * q.w, col, l || 0.4); } }
  function beam(a, b, col) { addFx({ k: 'beam', x: a.x, y: a.y, x2: b.x, y2: b.y, l: 0.18, m: 0.18, col: col }); if (window.Fx2D && fight) { var q1 = fxPt(a.x, a.y), q2 = fxPt(b.x, b.y); Fx2D.beam(q1.x, q1.y, q2.x, q2.y, col); } }
  function pop(u, txt, col, big) {
    var life = big ? 1.1 : 0.7;
    fight.pops.push({ x: u.x + (Math.random() - 0.5) * 0.22, y: u.y - 0.55, vx: (Math.random() - 0.5) * 0.9, txt: txt, col: col, life: life, maxLife: life, big: !!big });
  }

  function applyStun(tgt, dur) {
    if (!tgt || !tgt.alive) return;
    if (tgt.stunImm > 0) { pop(tgt, '🛡 면역', '#93c5fd', false); return; }
    tgt.stun = Math.max(tgt.stun || 0, dur);
    tgt.stunImm = dur + 0.6;
    pop(tgt, '💫', '#fde047', false);
  }
  function damageUnit(src, tgt, raw, kind) {
    if (!tgt.alive) return 0;
    var sp = src.ps || {}, tp = tgt.ps || {}, isAtk = kind === 'melee' || kind === 'ranged';
    if (isAtk && tp.dodge && frand() < tp.dodge) { pop(tgt, 'MISS', '#cbd5e1', false); return 0; }
    if (sp.exec && tgt.hp < tgt.maxHp * 0.3) raw *= 1 + sp.exec;
    var isCrit = frand() < src.crit;
    var dmg = raw * (isCrit ? src.critDmg : 1) * (100 / (100 + tgt.def));
    if (tgt.dr) dmg *= 1 - tgt.dr;
    dmg = Math.max(5, Math.round(dmg));
    src.dmgDone = (src.dmgDone || 0) + dmg; tgt.dmgTaken = (tgt.dmgTaken || 0) + dmg;
    var rem = dmg;
    if (tgt.shield > 0) { var ab = Math.min(tgt.shield, rem); tgt.shield -= ab; rem -= ab; }
    tgt.hp -= rem;
    tgt.flash = 0.14; tgt.hitT = 0.18;
    if (tgt.manaLock <= 0) tgt.mana = Math.min(100, tgt.mana + 8);
    if (isAtk) {   // 아이템 특수 효과 (공격 적중 시)
      if (sp.shred && tgt.shredN < 5) { tgt.shredN++; tgt.def = Math.max(0, tgt.def - sp.shred); }
      if (sp.stun && frand() < sp.stun) applyStun(tgt, 0.8);
      if (sp.sil && frand() < sp.sil) { tgt.silence = Math.max(tgt.silence, 2); pop(tgt, '🤐', '#c7d2fe', false); }
      if (sp.burn) { tgt.burnT = 3; tgt.burnDps = src.atk * sp.burn; tgt.burnSrc = src; }
      if (sp.manaHit) src.mana = Math.min(100, src.mana + sp.manaHit);
      if (sp.ramp && src.rampN < 8) { src.rampN++; src.aspd *= 1 + sp.ramp; }
      if (sp.chain) { var cs = null, cd0 = 2.4; fight.units.forEach(function (e) { if (e.alive && e.team !== src.team && e !== tgt) { var dd = dist2(e, tgt); if (dd < cd0) { cd0 = dd; cs = e; } } }); if (cs) damageUnit(src, cs, raw * sp.chain, 'splash'); }
      if (tp.thorns && src.alive) { src.hp -= dmg * tp.thorns; if (src.hp <= 0) { src.hp = 0; src.alive = false; src.dieT = 0.55; } }
    }
    if (tp.lowShield && !tgt.lowDone && tgt.hp > 0 && tgt.hp < tgt.maxHp * 0.35) { tgt.lowDone = 1; tgt.shield += tgt.maxHp * tp.lowShield; ring(tgt.x, tgt.y, 0.9, '#7dd3fc', 0.4); pop(tgt, '🛡️', '#7dd3fc', false); }
    if (src.lifesteal > 0) { var lsv = Math.round(dmg * src.lifesteal); src.hp = Math.min(src.maxHp, src.hp + lsv); src.healDone = (src.healDone || 0) + lsv; }
    var col = GROUP_META[src.group] ? GROUP_META[src.group].col : '#fff';
    sparks(tgt.x, tgt.y, isCrit ? '#fde047' : col, isCrit ? 9 : 4, isCrit ? 4 : 2.5);
    if (window.Sfx26) Sfx26.play(isCrit ? 'crit' : 'hit');
    if (window.Fx2D && fight) { var qh = fxPt(tgt.x, tgt.y); Fx2D.hit(qh.x, qh.y, isCrit ? '#fde047' : col, isCrit, kind === 'skill'); }
    if (isCrit) { fight.shake = Math.max(fight.shake, 0.12); fight.hitStop = Math.max(fight.hitStop || 0, 0.03); }
    var plife = isCrit ? 0.9 : 0.65;
    fight.pops.push({ x: tgt.x + (Math.random() - 0.5) * 0.26, y: tgt.y - 0.35, vx: (Math.random() - 0.5) * 1.25, txt: (isCrit ? '💥' : '') + dmg, col: kind === 'skill' ? '#c084fc' : isCrit ? '#fbbf24' : '#ffffff', life: plife, maxLife: plife, big: isCrit });
    if (tgt.hp <= 0) {
      var tm = tgt.team;
      if (tgt.revive > 0) {
        tgt.hp = Math.round(tgt.maxHp * tgt.revive); tgt.revive = 0; tgt.stun = 0.6;
        pop(tgt, '🩹 부활!', '#34d399', true); ring(tgt.x, tgt.y, 1.2, '#34d399', 0.5);
      } else if (!fight.reviveUsed[tm]) {
        fight.reviveUsed[tm] = true; tgt.hp = Math.round(tgt.maxHp * 0.5);
        pop(tgt, '🗣️ 부활!', '#818cf8', true); ring(tgt.x, tgt.y, 1.2, '#818cf8', 0.5);
      } else {
        tgt.hp = 0; tgt.alive = false; tgt.dieT = 0.55;
        if (sp.killAtk) src.atk = Math.round(src.atk * (1 + sp.killAtk));
        if (sp.killMana) src.mana = Math.min(100, src.mana + sp.killMana);
        if (tp.deathBlast) { ring(tgt.x, tgt.y, 1.6, '#fb923c', 0.5); fight.units.forEach(function (e) { if (e.alive && e.team !== tgt.team && dist2(e, tgt) <= 1.6) damageUnit(tgt, e, tgt.maxHp * tp.deathBlast, 'skill'); }); }
        sparks(tgt.x, tgt.y, '#ffffff', 12, 3.5); ring(tgt.x, tgt.y, 0.9, '#ffffff', 0.35);
        if (window.Sfx26) Sfx26.play('ko');
        if (window.Fx2D && fight) { var qk = fxPt(tgt.x, tgt.y); Fx2D.ko(qk.x, qk.y, col); }
        fight.shake = Math.max(fight.shake, 0.18);
      }
    }
    return dmg;
  }

  function nearestTo(from, list) {
    var best = null, bd = 1e9;
    for (var i = 0; i < list.length; i++) { var d = dist2(from, list[i]); if (d < bd) { bd = d; best = list[i]; } }
    return best;
  }

  function screenFlash(col, big) {
    var el = document.createElement('div'); el.className = 'os-flash' + (big ? ' big' : ''); el.style.setProperty('--fc', col || '#fff'); document.body.appendChild(el); setTimeout(function () { el.remove(); }, 600);
  }
  function castSkill(u, enemies, allies) {
    var meta = GROUP_META[u.group] || { skill: '집중', col: '#fff' }, col = meta.col, mul = u.skillMul, ex = (u.cost || 1) >= 4;
    u.manaLock = 1.0;
    pop(u, (ex ? '🌟 ' : '✨ ') + meta.skill + (ex ? ' EX' : ''), ex ? '#fde047' : col, true);
    if (window.Fx2D && fight) { var qs = fxPt(u.x, u.y); Fx2D.skillCast(qs.x, qs.y, col, u.star); }
    if (u.star >= 2 && u.mine) {
      if (u.star >= 3) { pop(u, '★3 필살기!', '#fde047', true); fight.hitStop = Math.max(fight.hitStop || 0, 0.04); screenFlash(col, true); }
      fight.shake = Math.max(fight.shake, u.star >= 3 ? 0.35 : 0.18);
      triggerCutIn({ kind: 'skill', name: u.name, group: u.group, skill: meta.skill, col: col, star: u.star });
    }
    if (window.Sfx26) Sfx26.play('skill');
    u.castT = 0.4; ring(u.x, u.y, 0.8, col, 0.35);
    var dmg = u.atk * 2.1 * mul, tgt = nearestTo(u, enemies);
    if (u.group === '국어') {   // 서술형 폭탄: 대상 주변 범위 피해 (EX: 범위↑ + 넉백)
      if (!tgt) return; var radK = ex ? 2.25 : 1.7; ring(tgt.x, tgt.y, radK, col, 0.5); fight.fx.push({ k: 'nova', x: tgt.x, y: tgt.y, r: radK, col: col, t: 0, dur: 0.45 }); fight.shake = Math.max(fight.shake, ex ? 0.28 : 0.2);
      enemies.forEach(function (e) { if (dist2(e, tgt) <= radK) { damageUnit(u, e, dmg * 0.85, 'skill'); if (ex && e.alive) { var kx = e.x - tgt.x, ky = e.y - tgt.y, kd = Math.hypot(kx, ky) || 1; e.x = Math.max(0.3, Math.min(7.2, e.x + (kx / kd) * 0.7)); e.y = Math.max(0.3, Math.min(7.7, e.y + (ky / kd) * 0.7)); } } });
    } else if (u.group === '수학') {   // 정답 처리: 가장 약한 적 저격, 체력 낮으면 처형 (EX: 관통 2명 추가 + 처형 28%)
      var weak = null, wr = 2; enemies.forEach(function (e) { var r = e.hp / e.maxHp; if (r < wr) { wr = r; weak = e; } });
      if (!weak) return; beam(u, weak, col); damageUnit(u, weak, dmg * 1.3, 'skill');
      if (weak.alive && weak.hp < weak.maxHp * (ex ? 0.28 : 0.22)) { weak.hp = 0; weak.alive = false; weak.dieT = 0.55; pop(weak, '✔ 정답!', '#fde047', true); sparks(weak.x, weak.y, '#fde047', 14, 4); fight.hitStop = Math.max(fight.hitStop || 0, 0.045); screenFlash('#fde047', true); }
      if (ex) enemies.filter(function (e) { return e.alive && e !== weak; }).slice(0, 2).forEach(function (e) { beam(weak, e, col); damageUnit(u, e, dmg * 0.7, 'skill'); });
    } else if (u.group === '영어') {   // 원어민 속독: 공속 급증 + 즉시 3연사 (EX: 4연사)
      u.buffAsp = 4; fight.fx.push({ k: 'wind', x: u.x, y: u.y, col: col, t: 0, dur: 0.4 }); if (tgt) for (var k = 0; k < (ex ? 4 : 3); k++) fight.projs.push({ x: u.x, y: u.y - 0.1 * k, sx: u.x, sy: u.y - 0.1 * k, tgt: tgt, src: u, col: col, mul: 0.9, delay: k * 0.08, isSkill: true });
    } else if (u.group === '사회') {   // 합의 도출: 아군 전체 보호막 (EX: +80 보호막 + 상태이상 해제)
      allies.forEach(function (a) { a.shield += Math.round((ex ? 210 : 130) * mul); if (ex) { a.stun = 0; a.silence = 0; } ring(a.x, a.y, 0.6, col, 0.4); addFx({ k: 'dome', x: a.x, y: a.y, l: 0.55, m: 0.55, col: col }); });
    } else if (u.group === '과학') {   // 화학 폭발: 범위 피해 + 화상 (EX: 범위↑ + 추가 충격파)
      if (!tgt) return; var radS = ex ? 2.55 : 2.0; ring(tgt.x, tgt.y, radS, col, 0.55); addFx({ k: 'cloud', x: tgt.x, y: tgt.y, r: radS, l: 0.75, m: 0.75, col: col }); fight.shake = Math.max(fight.shake, ex ? 0.32 : 0.25);
      enemies.forEach(function (e) { if (dist2(e, tgt) <= radS) { damageUnit(u, e, dmg * 0.7, 'skill'); e.burnT = 3; e.burnDps = u.atk * 0.3 * mul; e.burnSrc = u; } });
    } else if (u.group === '체육') {   // 전력 질주: 적 후열로 돌진 + 기절 (EX: 추가 광역탄)
      var far = null, fd = -1; enemies.forEach(function (e) { var d = dist2(u, e); if (d > fd) { fd = d; far = e; } });
      if (!far) return;
      var tx = Math.max(0.2, Math.min(7.3, far.x + (u.x < far.x ? -0.6 : 0.6))), ty = Math.max(0.2, Math.min(7.8, far.y));
      var ddx = tx - u.x, ddy = ty - u.y, dlen = Math.hypot(ddx, ddy) || 1;
      sparks(u.x, u.y, col, 8, 3);
      u.adx = ddx / dlen; u.ady = ddy / dlen;
      u.dash = 0.18; u.dashMax = 0.18; u.dashSX = u.x; u.dashSY = u.y; u.dashTX = tx; u.dashTY = ty;
      u.dashTgt = far; u.dashDmg = dmg * (ex ? 1.35 : 1.1); u.dashCol = col; u.dashTrailT = 0;
    } else if (u.group === '예술') {   // 앙상블 합주: 아군 회복 + 공격 버프 (EX: 추가 보호막)
      allies.forEach(function (a) { a.hp = Math.min(a.maxHp, a.hp + Math.round(70 * mul)); if (ex) a.shield += Math.round(80 * mul); a.buffAtk = 5; ring(a.x, a.y, 0.6, col, 0.4); sparks(a.x, a.y, col, 4, 1.5); addFx({ k: 'note', x: a.x, y: a.y, l: 0.7, m: 0.7, col: col }); });
    } else if (u.group === '기술가정정보') {   // 알고리즘: 가까운 3명 연쇄 타격 (EX: 5명 연쇄)
      var list = enemies.slice().sort(function (a, b) { return dist2(u, a) - dist2(u, b); }).slice(0, ex ? 5 : 3);
      list.forEach(function (e) { addFx({ k: 'bolt', x: u.x, y: u.y, x2: e.x, y2: e.y, l: 0.35, m: 0.35, col: col }); damageUnit(u, e, dmg * 0.8, 'skill'); });
    } else if (u.group === '제2외국어') {   // 동시 통역: 침묵 + 짧은 기절 (EX: 추가 유도탄)
      if (!tgt) return; beam(u, tgt, col); fight.fx.push({ k: 'wave', x: u.x, y: u.y, tx: tgt.x, ty: tgt.y, col: col, t: 0, dur: 0.42 }); damageUnit(u, tgt, dmg * 0.8, 'skill'); tgt.silence = 3; applyStun(tgt, 0.6); pop(tgt, '🤐', '#c7d2fe', false);
      if (ex) fight.projs.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tgt: tgt, src: u, col: col, mul: 1.0, delay: 0.08, isSkill: true });
    } else {   // 교양 · 인성 격려: 가장 아픈 아군 회복 (EX: 정화 + 큰 보호막)
      var low = null, lr = 2; allies.forEach(function (a) { var r = a.hp / a.maxHp; if (r < lr) { lr = r; low = a; } });
      if (low) { low.hp = Math.min(low.maxHp, low.hp + Math.round(low.maxHp * 0.3)); low.shield += Math.round((ex ? 200 : 120) * mul); if (ex) { low.stun = 0; low.silence = 0; } ring(low.x, low.y, 0.9, col, 0.5); fight.fx.push({ k: 'heal', x: low.x, y: low.y, col: col, t: 0, dur: 0.55 }); sparks(low.x, low.y, '#bef264', 8, 2); pop(low, '💚', '#bef264', false); }
    }
  }

  function healLowest(allies, amt) {
    var low = null, lr = 2; allies.forEach(function (a) { if (!a.alive) return; var r = a.hp / a.maxHp; if (r < lr) { lr = r; low = a; } });
    if (low) { low.hp = Math.min(low.maxHp, low.hp + Math.round(amt)); ring(low.x, low.y, 0.7, '#86efac', 0.4); pop(low, '💚', '#86efac', false); }
  }
  function afterCast(u, allies) {   // 스킬 시전 후 아이템 효과
    var pz = u.ps; if (!pz) return;
    if (pz.castShield) u.shield += u.maxHp * pz.castShield;
    if (pz.castHeal) healLowest(allies, u.maxHp * pz.castHeal);
    if (pz.castHaste) u.buffAsp = Math.max(u.buffAsp, pz.castHaste);
    if (pz.castRefund) u.mana = Math.min(99, u.mana + pz.castRefund);
  }
  function stepCombat(dt) {
    fight.t += dt; fight.aiLearnT += dt;
    if (fight.aiLearnT >= 2) {
      fight.aiLearnT -= 2;
      fight.units.forEach(function (u) { if (u.alive && fight.ai9[u.team]) { u.atk = Math.round(u.atk * 1.03); u.aspd *= 1.02; } });
    }
    // 추가시간: 24초부터 매초 공격력·공속이 폭증 → 36초부터는 양쪽 모두 최대체력 비례 피해(서든데스)로 반드시 끝낸다
    if (fight.t >= FT_OT1) {
      if (!fight.ot) { fight.ot = 1; fight.otT = 0; otLabel('🔥 추가시간! 공격력·공속 폭증'); pop2(fight, '🔥 추가시간!'); if (window.Sfx26 && Sfx26.setOvertime) Sfx26.setOvertime(true); }
      fight.otT += dt;
      if (fight.otT >= 1) { fight.otT -= 1; fight.units.forEach(function (u) { if (u.alive) { u.atk = Math.round(u.atk * 1.2); u.aspd *= 1.1; } }); }
    }
    if (fight.t >= FT_OT2) {
      if (fight.ot < 2) { fight.ot = 2; otLabel('☠️ 서든데스! 양쪽 모두 피해를 입어요'); pop2(fight, '☠️ 서든데스!'); }
      var sdp = (0.035 + 0.012 * (fight.t - FT_OT2)) * dt;
      fight.units.forEach(function (u) {
        if (!u.alive) return; var d = u.maxHp * sdp;
        if (u.shield > 0) { var ab = Math.min(u.shield, d); u.shield -= ab; d -= ab; }
        u.hp -= d; if (u.hp <= 0) { u.hp = 0; u.alive = false; u.dieT = 0.55; }
      });
    }
    var t0 = [], t1 = [];
    fight.units.forEach(function (u) { if (u.alive) (u.team === 0 ? t0 : t1).push(u); });
    if (G && G.spec && !fight.slowDone && t0.length === 1 && t1.length === 1 && (t0[0].hp < t0[0].maxHp * 0.45 || t1[0].hp < t1[0].maxHp * 0.45)) { fight.slowT = 1.2; fight.slowDone = true; }
    if (!fight.specNames) { var mt = fight.myTeam === 0 ? t0 : t1, et = fight.myTeam === 0 ? t1 : t0; if (mt.length <= 1 && et.length >= 3 && mt.length > 0) fight.lowPoint = true; }   // 역전승 판정용
    if (!t0.length || !t1.length || fight.t > FT_END) { finishFight(t0, t1); return; }
    fight.units.forEach(function (u) {
      u.px = u.x; u.py = u.y;
      if (!u.alive) { if (u.dieT > 0) u.dieT -= dt; return; }
      if (u.flash > 0) u.flash -= dt; if (u.hitT > 0) u.hitT -= dt; if (u.atkT > 0) u.atkT -= dt; if (u.castT > 0) u.castT -= dt; if (u.spawnT > 0) u.spawnT -= dt;
      if (u.manaLock > 0) u.manaLock -= dt; if (u.stunImm > 0) u.stunImm -= dt;
      if (u.silence > 0) u.silence -= dt; if (u.buffAsp > 0) u.buffAsp -= dt; if (u.buffAtk > 0) u.buffAtk -= dt;
      if (u.isBoss) {
        if (u.bossPhase === 0 && u.hp < u.maxHp * 0.5) {
          u.bossPhase = 1; u.shield += Math.round(u.maxHp * 0.28);
          ring(u.x, u.y, 2.2, '#f43f5e', 0.6); pop(u, '🔥 시험 시간 연장! 보호막!', '#fbbf24', true);
          fight.shake = Math.max(fight.shake, 0.3);
        }
        u.bossSkillT -= dt;
        if (u.bossSkillT <= 0) {
          u.bossSkillT = 6.0;
          ring(u.x, u.y, 2.0, '#f43f5e', 0.5); pop(u, '📢 감독관 주의!', '#fb7185', true);
          var bFoes = (u.team === 0 ? t1 : t0);
          bFoes.forEach(function (e) { if (e.alive && dist2(e, u) <= 2.0) { damageUnit(u, e, u.atk * 0.65, 'skill'); e.silence = Math.max(e.silence || 0, 1.2); } });
        }
      }
      if (u.regen > 0) { var rg = u.maxHp * u.regen * dt; u.hp = Math.min(u.maxHp, u.hp + rg); u.healDone = (u.healDone || 0) + rg; }
      if (u.burnT > 0) { u.burnT -= dt; u.hp -= u.burnDps * dt; u.dmgTaken = (u.dmgTaken || 0) + u.burnDps * dt; if (u.burnSrc) u.burnSrc.dmgDone = (u.burnSrc.dmgDone || 0) + u.burnDps * dt; if (u.hp <= 0) { u.hp = 0; u.alive = false; u.dieT = 0.55; sparks(u.x, u.y, '#fb923c', 10, 3); } }
      if (u.stun > 0) { u.stun -= dt; return; }
      if (u.spawnT > 0) return;
      if (u.dash > 0) {
        u.dash -= dt;
        var dp = 1 - Math.max(0, u.dash) / (u.dashMax || 0.18);
        var de = dp < 0.5 ? 2 * dp * dp : 1 - Math.pow(-2 * dp + 2, 2) / 2;
        u.x = u.dashSX + (u.dashTX - u.dashSX) * de;
        u.y = u.dashSY + (u.dashTY - u.dashSY) * de;
        u.dashTrailT = (u.dashTrailT || 0) - dt;
        if (u.dashTrailT <= 0) {
          u.dashTrailT = 0.03;
          addFx({ k: 'dash', x: u.x, y: u.y, l: 0.24, m: 0.24, col: u.dashCol || '#fb923c' });
          sparks(u.x, u.y, u.dashCol || '#fb923c', 3, 2.2);
        }
        if (u.dash <= 0) {
          u.x = u.dashTX; u.y = u.dashTY; u.dash = 0;
          ring(u.x, u.y, 1.2, u.dashCol || '#fb923c', 0.4);
          sparks(u.x, u.y, u.dashCol || '#fb923c', 10, 3.5);
          if (u.dashTgt && u.dashTgt.alive) {
            damageUnit(u, u.dashTgt, u.dashDmg, 'skill');
            applyStun(u.dashTgt, 1.2);
          }
          u.dashTgt = null;
        }
        return;
      }
      var enemies = (u.team === 0 ? t1 : t0).filter(function (e) { return e.alive; });
      var tgt = nearestTo(u, enemies);
      if (!tgt) return;
      if (u.ps) {   // 아이템 특수 효과 (주기·조건)
        var pz = u.ps, al0 = u.team === 0 ? t0 : t1;
        if (pz.berserk && !u.bers && u.hp < u.maxHp * 0.5) { u.bers = 1; u.atk = Math.round(u.atk * (1 + pz.berserk)); pop(u, '😤', '#f87171', false); }
        if (pz.aura) { u.auraT -= dt; if (u.auraT <= 0) { u.auraT = 3; healLowest(al0, u.maxHp * pz.aura); } }
        if (pz.pulse) { u.pulseT -= dt; if (u.pulseT <= 0) { u.pulseT = 4; beam(u, tgt, '#fde047'); damageUnit(u, tgt, u.atk * pz.pulse, 'skill'); } }
      }
      var dist = dist2(u, tgt);
      if (dist > u.range + 0.25) {
        var spd = u.group === '체육' ? 2.1 : 1.5;
        u.x += ((tgt.x - u.x) / dist) * spd * dt; u.y += ((tgt.y - u.y) / dist) * spd * dt;
      } else {
        u.cd -= dt;
        if (u.cd <= 0) {
          var asp = u.aspd * (u.buffAsp > 0 ? 1.6 : 1);
          u.cd = 1 / Math.max(0.4, asp);
          u.adx = (tgt.x - u.x) / (dist || 1); u.ady = (tgt.y - u.y) / (dist || 1); u.atkT = 0.2;
          if (u.manaLock <= 0) u.mana += u.manaRate;
          if (u.mana >= 100 && u.silence <= 0) { u.mana = 0; castSkill(u, enemies, u.team === 0 ? t0 : t1); afterCast(u, u.team === 0 ? t0 : t1); }
          else if (u.mana >= 100) { u.mana = 90; }
          else if (u.range >= 2) fight.projs.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tgt: tgt, src: u, col: GROUP_META[u.group] ? GROUP_META[u.group].col : '#fff', mul: 1, delay: 0, isSkill: false });
          else damageUnit(u, tgt, u.atk * (u.buffAtk > 0 ? 1.2 : 1), 'melee');
        }
      }
    });
    var live = t0.concat(t1);
    for (var si = 0; si < live.length; si++) {
      var ua = live[si];
      if (ua.dash > 0 || ua.spawnT > 0) continue;
      for (var sj = si + 1; sj < live.length; sj++) {
        var ub = live[sj];
        if (ub.dash > 0 || ub.spawnT > 0) continue;
        var sdx = ua.x - ub.x, sdy = ua.y - ub.y, sd = Math.sqrt(sdx * sdx + sdy * sdy);
        if (sd > 0.0001 && sd < 0.58) {
          var push = (0.58 - sd) * 2.2 * dt, px0 = (sdx / sd) * push, py0 = (sdy / sd) * push;
          ua.x = Math.max(0.3, Math.min(7.2, ua.x + px0)); ua.y = Math.max(0.3, Math.min(7.7, ua.y + py0));
          ub.x = Math.max(0.3, Math.min(7.2, ub.x - px0)); ub.y = Math.max(0.3, Math.min(7.7, ub.y - py0));
        }
      }
    }
    for (var i = fight.projs.length - 1; i >= 0; i--) {
      var p = fight.projs[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      if (!p.tgt.alive) { fight.projs.splice(i, 1); continue; }
      p.ox = p.x; p.oy = p.y;
      var dx = p.tgt.x - p.x, dy = p.tgt.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.25) { damageUnit(p.src, p.tgt, p.src.atk * (p.src.buffAtk > 0 ? 1.2 : 1) * (p.mul || 1), 'ranged'); fight.projs.splice(i, 1); }
      else { p.x += (dx / d) * 9 * dt; p.y += (dy / d) * 9 * dt; addFx({ k: 'tr', x: p.x, y: p.y, l: 0.2, m: 0.2, col: p.col }); }
    }
    if (fight.pops.length > 70) fight.pops.splice(0, fight.pops.length - 70);   // 숫자 팝업 상한
    for (var j = fight.pops.length - 1; j >= 0; j--) {
      var pp = fight.pops[j];
      pp.life -= dt; pp.y -= 0.72 * dt;
      if (pp.vx) { pp.x += pp.vx * dt; pp.vx *= Math.max(0, 1 - dt * 3.5); }
      if (pp.life <= 0) fight.pops.splice(j, 1);
    }
  }

