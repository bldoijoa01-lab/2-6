  // ---------- 세련된 시네마틱 2D 승리 / 패배 & 컷인 연출 ----------
  var RES_T = 4.0;
  var cutIn = null, lastSkillCut = 0;
  function triggerCutIn(o) {
    if (!o) return;
    var now = performance.now();
    if (o.kind === 'skill') {
      if (cutIn && cutIn.kind === 'star3') return;
      if (now - lastSkillCut < 1800) return;
      lastSkillCut = now;
    }
    var dur = o.kind === 'star3' ? 1.45 : 0.95;
    cutIn = { kind: o.kind, name: o.name, group: o.group || '교양', skill: o.skill || '', col: o.col || '#ffd23a', star: o.star || 3, t: dur, max: dur };
  }
  function drawAnamorphic(c, x, y, w, h, col, alpha) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha;
    var hg = c.createLinearGradient(x - w / 2, y, x + w / 2, y);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.28, col); hg.addColorStop(0.5, '#ffffff'); hg.addColorStop(0.72, col); hg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hg; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = '#ffffff'; c.globalAlpha = alpha * 0.65;
    c.fillRect(x - w * 0.28, y - 1, w * 0.56, 2);
    c.restore();
  }
  function drawCutInOverlay(ci) {
    if (!resCv) { resCv = document.createElement('canvas'); resCv.id = 'resCv'; resCv.setAttribute('aria-hidden', 'true'); resCv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:60;pointer-events:none'; document.body.appendChild(resCv); }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (resCv.width !== Math.round(W * dpr) || resCv.height !== Math.round(H * dpr)) { resCv.width = Math.round(W * dpr); resCv.height = Math.round(H * dpr); }
    var c = resCv.getContext('2d'), sc = Math.max(0.55, Math.min(W / 1000, H / 690)) * 1.1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.scale(sc, sc);
    var lw = W / sc, lh = H / sc, e = ci.max - ci.t, fadeOut = Math.min(1, ci.t / 0.25);
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    var slide = ease(e / 0.22);
    if (ci.kind === 'star3') {
      // 화면 암전 + 상하 시네마 레터박스 + 골드 아나모픽 컷인
      var barH = 38 * slide * fadeOut;
      c.fillStyle = 'rgba(5,8,20,' + (0.48 * slide * fadeOut) + ')'; c.fillRect(0, 0, lw, lh);
      c.fillStyle = '#050814'; c.fillRect(0, 0, lw, barH); c.fillRect(0, lh - barH, lw, barH);
      var cy = lh * 0.5, bh = 110;
      c.save(); c.globalAlpha = slide * fadeOut;
      var bg = c.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
      bg.addColorStop(0, 'rgba(15,23,42,0)'); bg.addColorStop(0.2, 'rgba(15,23,42,0.92)'); bg.addColorStop(0.8, 'rgba(15,23,42,0.92)'); bg.addColorStop(1, 'rgba(15,23,42,0)');
      c.fillStyle = bg; c.fillRect(0, cy - bh / 2, lw, bh);
      c.fillStyle = '#fbbf24'; c.fillRect(0, cy - 38, lw, 2); c.fillRect(0, cy + 38, lw, 2);
      drawAnamorphic(c, lw / 2, cy - 38, lw * 0.9, 10, '#fde047', 0.85 * fadeOut);
      drawAnamorphic(c, lw / 2, cy + 38, lw * 0.9, 10, '#fde047', 0.85 * fadeOut);
      var sx = lw / 2 - 150 - (1 - slide) * 140;
      var halo = c.createRadialGradient(sx, cy, 4, sx, cy, 72);
      halo.addColorStop(0, 'rgba(253,224,71,' + (0.55 * fadeOut) + ')');
      halo.addColorStop(1, 'rgba(253,224,71,0)');
      c.fillStyle = halo; c.beginPath(); c.arc(sx, cy, 72, 0, 6.283); c.fill();
      var popSc = 1 + 0.18 * Math.sin(slide * Math.PI);
      c.save(); c.translate(sx, cy); c.scale(popSc, popSc); c.imageSmoothingEnabled = false; Sprites.draw(c, ci.name, ci.group, 0, 0, 4.5, { team: 0 }); c.restore();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 14px system-ui,sans-serif'; c.fillStyle = '#fde047'; c.fillText('★★★  3성 각성', lw / 2 - 70, cy - 18);
      c.font = '900 32px system-ui,sans-serif'; c.fillStyle = '#ffffff'; c.fillText(ci.name, lw / 2 - 70, cy + 12);
      c.restore();
    } else {
      // 스킬 시전 사이드 컷인 (컴팩트 슬림 배너)
      var bw = 310, bh2 = 58, bx = -30 + slide * 44, by = 148;
      c.save(); c.globalAlpha = slide * fadeOut;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + bw, by); c.lineTo(bx + bw - 18, by + bh2); c.lineTo(bx - 18, by + bh2); c.closePath();
      c.fillStyle = 'rgba(10,14,32,0.88)'; c.fill();
      c.lineWidth = 2; c.strokeStyle = ci.col; c.stroke();
      if (slide < 0.99) {
        var wx = bx + bw * slide;
        c.save(); c.globalAlpha = (1 - slide) * 0.7; c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(wx - 14, by); c.lineTo(wx + 6, by); c.lineTo(wx - 12, by + bh2); c.lineTo(wx - 32, by + bh2); c.closePath(); c.fill();
        c.restore();
      }
      drawAnamorphic(c, bx + bw * 0.5, by, 280, 12, ci.col, 0.8 * fadeOut);
      var sbob = Math.sin((ci.t || 0) * 14) * 3;
      c.save(); c.translate(bx + 36, by + bh2 / 2 + sbob); c.imageSmoothingEnabled = false; Sprites.draw(c, ci.name, ci.group, 0, 0, 2.4, { team: 0 }); c.restore();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 11px system-ui,sans-serif'; c.fillStyle = ci.col; c.fillText((ci.star >= 3 ? '★★★ ' : '★★ ') + ci.name, bx + 72, by + 18);
      c.font = '900 18px system-ui,sans-serif'; c.fillStyle = '#ffffff'; c.fillText('✨ ' + ci.skill, bx + 72, by + 39);
      c.restore();
    }
    c.restore(); resCv.style.display = '';
  }

  var _iconRe = null, _resPts = null;
  function drawResultBanner(f, ctx, LW, LH) {
    var e = RES_T - f.bannerT, won = f.bannerWon;
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    var back = function (x) { x = Math.max(0, Math.min(1, x)); var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    var cx = LW / 2, cy = LH / 2 - 18, fa = ease(e / 0.3);

    ctx.save();
    // 1. 시네마틱 암전 비네트 + 상하 레터박스
    var vg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(LW, LH) * 0.65);
    vg.addColorStop(0, won ? 'rgba(30,20,6,' + (0.42 * fa) + ')' : 'rgba(18,8,16,' + (0.58 * fa) + ')');
    vg.addColorStop(1, 'rgba(4,6,16,' + (0.86 * fa) + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, LW, LH);

    var barH = 44 * ease(e / 0.28);
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, LW, barH);
    ctx.fillRect(0, LH - barH, LW, barH);

    // 2. 승리 광휘 / 패배 균열 빛줄기
    if (won) {
      var rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340);
      rg.addColorStop(0, 'rgba(253,224,71,' + (0.28 * fa) + ')');
      rg.addColorStop(0.5, 'rgba(56,189,248,' + (0.08 * fa) + ')');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(cx - 340, cy - 340, 680, 680);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(e * 0.25);
      ctx.globalAlpha = 0.16 * fa * Math.max(0, 1 - Math.max(0, e - 2.3) / 0.8);
      ctx.fillStyle = '#fde047';
      for (var ri = 0; ri < 10; ri++) { ctx.rotate(6.283 / 10); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -24); ctx.lineTo(520, 24); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }

    // 3. 중앙 슬릭 다크글래스 리본 + 아나모픽 엣지 스트릭
    var bandH = 128 * ease(e / 0.26);
    if (bandH > 4) {
      var rg2 = ctx.createLinearGradient(0, cy - bandH / 2, 0, cy + bandH / 2);
      rg2.addColorStop(0, 'rgba(10,14,28,0)');
      rg2.addColorStop(0.18, won ? 'rgba(14,20,40,0.92)' : 'rgba(18,12,24,0.94)');
      rg2.addColorStop(0.82, won ? 'rgba(14,20,40,0.92)' : 'rgba(18,12,24,0.94)');
      rg2.addColorStop(1, 'rgba(10,14,28,0)');
      ctx.fillStyle = rg2; ctx.fillRect(0, cy - bandH / 2, LW, bandH);

      var edgeCol = won ? '#fde047' : '#f43f5e';
      var edgeA = 0.9 * fa;
      drawAnamorphic(ctx, cx, cy - bandH * 0.4, LW * 0.88, 10, edgeCol, edgeA);
      drawAnamorphic(ctx, cx, cy + bandH * 0.4, LW * 0.88, 10, won ? '#38bdf8' : '#e11d48', edgeA * 0.8);
    }

    // 4. 아나모픽 메인 빛줄기 (진입 시 강하게 스윕)
    var sweep = Math.max(0, 1 - e / 0.9);
    if (sweep > 0.01) {
      drawAnamorphic(ctx, cx, cy - 4, LW * (0.9 + 0.3 * sweep), 34 * sweep + 8, won ? '#fde047' : '#f43f5e', sweep * 0.95);
    }

    // 5. 아이브로우 + 메인 타이틀 (메탈릭 그라디언트 + 광택 스윕)
    var eyA = ease((e - 0.08) / 0.28);
    ctx.globalAlpha = eyA;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 13px system-ui,sans-serif';
    ctx.fillStyle = won ? '#fde68a' : '#fda4af';
    ctx.fillText(f.banner === 'WINNER' ? 'CHAMPION' : won ? 'ROUND VICTORY' : 'ROUND DEFEAT', cx, cy - 36);

    var ts = won ? back((e - 0.1) / 0.4) : 1;
    var dropY = won ? 0 : (1 - ease((e - 0.06) / 0.32)) * -44;
    var txt = f.banner === 'WINNER' ? 'WINNER' : won ? 'VICTORY' : 'DEFEAT';
    ctx.save(); ctx.translate(cx, cy + 2 + dropY); ctx.scale(Math.max(0.1, ts), Math.max(0.1, ts));
    ctx.font = '900 66px system-ui,sans-serif';
    ctx.shadowColor = won ? 'rgba(251,191,36,0.55)' : 'rgba(244,63,94,0.45)';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 6; ctx.strokeStyle = '#050814'; ctx.strokeText(txt, 0, 0);
    var tg = ctx.createLinearGradient(0, -30, 0, 30);
    if (won) { tg.addColorStop(0, '#fffbeb'); tg.addColorStop(0.5, '#fde047'); tg.addColorStop(1, '#d97706'); }
    else { tg.addColorStop(0, '#f8fafc'); tg.addColorStop(0.55, '#cbd5e1'); tg.addColorStop(1, '#64748b'); }
    ctx.fillStyle = tg; ctx.fillText(txt, 0, 0);
    ctx.shadowBlur = 0;
    // 글자 위를 지나가는 빛 광택
    var sheenX = -260 + ease(e / 1.1) * 520;
    if (e < 1.15) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * (1 - e / 1.15);
      var sg = ctx.createLinearGradient(sheenX - 45, 0, sheenX + 45, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, '#ffffff'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillText(txt, 0, 0); ctx.restore();
    }
    ctx.restore();

    // 6. 부제
    var sa = ease((e - 0.35) / 0.32);
    if (!_iconRe && Icons && Icons.src) _iconRe = new RegExp(Icons.src, 'gu');
    var sub = (f.sub ? f.sub : won ? '★ 생존 ' + ((f.result && f.result.surv) || 0) + '명 · 완승!' : '다음 라운드에서 만회해요');
    if (_iconRe) sub = sub.replace(_iconRe, '★');
    if (sa > 0.02) {
      ctx.globalAlpha = sa;
      ctx.font = '700 15px system-ui,sans-serif';
      ctx.fillStyle = won ? '#fef3c7' : '#cbd5e1';
      ctx.fillText(sub, cx, cy + 44);
    }

    // 7. 세련된 파티클 (승리=빛나는 다이아/리본, 패배=불씨/비)
    if (!_resPts) {
      _resPts = [];
      for (var pk = 0; pk < 44; pk++) _resPts.push([Math.abs((Math.sin(pk * 127.1) * 43758.5) % 1), Math.abs((Math.sin(pk * 311.7) * 12543.1) % 1), Math.abs((Math.sin(pk * 74.7) * 9871.3) % 1)]);
    }
    var N = won ? 44 : 36;
    for (var k = 0; k < N; k++) {
      var rp = _resPts[k], r1 = rp[0], r2 = rp[1], r3 = rp[2];
      if (won) {
        var py = ((e * (120 + r2 * 110) + r1 * LH * 2) % (LH + 40)) - 20;
        var px = r3 * LW + Math.sin(e * 3.5 + k) * 24;
        ctx.save(); ctx.translate(px, py); ctx.rotate(e * 3 + k);
        ctx.globalAlpha = 0.85 * Math.min(1, e * 2.5);
        ctx.fillStyle = ['#fde047', '#38bdf8', '#fb7185', '#4ade80', '#ffffff'][k % 5];
        if (k % 2 === 0) {
          ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 0); ctx.lineTo(0, 5); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillRect(-5, -2, 10, 4);
        }
        ctx.restore();
      } else {
        var qy = ((e * (110 + r2 * 90) + r1 * LH * 2) % (LH + 40)) - 20;
        var qx = r3 * LW;
        ctx.globalAlpha = 0.42 * Math.min(1, e * 2.5);
        ctx.fillStyle = k % 4 === 0 ? '#f43f5e' : '#94a3b8';
        ctx.fillRect(qx, qy, 2, 10 + r2 * 10);
      }
    }
    ctx.restore();
    if (!won && bandH > 4) {
      ctx.save();
      ctx.globalAlpha = (0.45 + 0.35 * Math.sin(e * 8)) * fa;
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var ci2 = -4; ci2 <= 4; ci2++) {
        var crx = cx + ci2 * 56, cry = cy + bandH * 0.4 + 4 + (ci2 % 2 ? 4 : -3);
        if (ci2 === -4) ctx.moveTo(crx, cry); else ctx.lineTo(crx, cry);
      }
      ctx.stroke(); ctx.restore();
    }
    drawDuel(f, ctx, LW, cy + 8, e, ease);
    ctx.globalAlpha = 1;
  }

  function drawDuel(f, ctx, LW, cy, e, ease) {   // 승패 뒤 "상대를 때려 체력이 깎이는" 연출
    var d = f.duel; if (!d || !d.show) return;
    var a = ease((e - 0.7) / 0.35); if (a <= 0) return;
    var y = cy + 168, bw = d.oppHp != null ? 300 : 360, bh = 20, gap = 70, hit = ease((e - 1.55) / 0.12), drain = ease((e - 1.7) / 0.7);
    var meX = d.oppHp != null ? LW / 2 - gap / 2 - bw : LW / 2 - bw / 2, oppX = LW / 2 + gap / 2;
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle';
    function bar(x, name, hp0, lose, isMe) {
      var hp1 = Math.max(0, hp0 - d.dmg), cur = lose ? hp0 + (hp1 - hp0) * drain : hp0, shake = lose && e > 1.55 && e < 2.0 ? Math.sin(e * 90) * 5 * (2.0 - e) / 0.45 : 0, bx = x + shake;
      ctx.font = '16px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 5; ctx.strokeStyle = '#020617'; ctx.fillStyle = '#f8fafc';
      ctx.strokeText(name, bx, y - 22); ctx.fillText(name, bx, y - 22);
      ctx.fillStyle = '#020617'; ctx.fillRect(bx - 3, y - 3, bw + 6, bh + 6); ctx.fillStyle = '#334155'; ctx.fillRect(bx, y, bw, bh);
      if (lose && drain > 0 && drain < 1) { ctx.fillStyle = '#fca5a5'; ctx.fillRect(bx, y, bw * Math.min(1, hp0 / 100), bh); }   // 깎인 만큼 잠깐 남는 붉은 잔상
      ctx.fillStyle = cur > 50 ? '#4ade80' : cur > 25 ? '#fbbf24' : '#ef4444'; ctx.fillRect(bx, y, bw * Math.max(0, Math.min(1, cur / 100)), bh);
      ctx.font = '14px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.strokeStyle = '#020617'; ctx.fillStyle = '#fff';
      ctx.strokeText('❤ ' + Math.round(cur), bx + bw - 6, y + bh / 2 + 1); ctx.fillText('❤ ' + Math.round(cur), bx + bw - 6, y + bh / 2 + 1);
      if (lose && e > 1.55) {
        var fl = Math.max(0, 1 - (e - 1.55) / 0.25); if (fl > 0) { ctx.globalAlpha = a * fl * 0.8; ctx.fillStyle = '#fff'; ctx.fillRect(bx, y, bw, bh); ctx.globalAlpha = a; }
        var py = y - 30 - Math.min(1, (e - 1.55) / 0.9) * 34, pa = Math.max(0, 1 - Math.max(0, e - 2.3) / 0.6);
        ctx.globalAlpha = a * pa; ctx.font = '30px "Galmuri11",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.strokeStyle = '#450a0a'; ctx.fillStyle = '#f87171';
        ctx.strokeText('-' + d.dmg, bx + bw / 2, py); ctx.fillText('-' + d.dmg, bx + bw / 2, py); ctx.globalAlpha = a;
      }
    }
    bar(meX, '나', d.meHp, d.meIsLoser, true);
    if (d.oppHp != null) bar(oppX, d.oppName, d.oppHp, !d.meIsLoser, false);
    // 공격 이펙트: 이긴 쪽에서 진 쪽으로 베기가 날아가 맞는다
    var t = (e - 1.25) / 0.3;
    if (t > 0 && t < 1) {
      var loseX = d.meIsLoser ? meX + bw / 2 : oppX + bw / 2, fromX = d.meIsLoser ? (d.oppHp != null ? oppX + bw / 2 : LW / 2 + 260) : meX + bw / 2;
      var px = fromX + (loseX - fromX) * ease(t), pyy = y + bh / 2;
      var trG = ctx.createLinearGradient(fromX, pyy, px, pyy);
      trG.addColorStop(0, 'rgba(251,191,36,0)'); trG.addColorStop(1, 'rgba(251,191,36,0.75)');
      ctx.strokeStyle = trG; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fromX + (px - fromX) * 0.35, pyy); ctx.lineTo(px, pyy); ctx.stroke();
      ctx.globalAlpha = a; ctx.font = '900 40px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18; ctx.fillText('⚔️', px, pyy); ctx.shadowBlur = 0;
    }
    if (e > 1.55 && e < 1.95) {
      var swP = (e - 1.55) / 0.4, impX = d.meIsLoser ? meX + bw / 2 : oppX + bw / 2, impY = y + bh / 2;
      ctx.save(); ctx.globalAlpha = a * (1 - swP) * 0.9;
      ctx.strokeStyle = swP < 0.35 ? '#ffffff' : '#f43f5e'; ctx.lineWidth = 4 * (1 - swP) + 1;
      ctx.beginPath(); ctx.arc(impX, impY, 10 + swP * 48, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  var resCv = null;
  window.__tftSim = function (A, B, seed, nosyn) {   // 점검용: 헤드리스 전투 시뮬 (밸런스 측정)
    var keep = fight, ev = G.round; fight = null;
    var oldSem = G.sem, oldRound = G.round; G.sem = 0; G.round = 0;
    var aSyn = calcSynergies(A), bSyn = calcSynergies(B), units = [], NS = { grpCounts: {}, aiCount: 0, teachG: {}, seriesActive: [], list: [] }; if (nosyn) { aSyn = NS; bSyn = NS; }
    A.forEach(function (u, i) { units.push(makeCombatUnit(u, 0, aSyn, { x: u.c + 0.5 + hexOff(4 + u.r), y: 4.5 + u.r }, true, i)); });
    B.forEach(function (u, i) { units.push(makeCombatUnit(u, 1, bSyn, { x: 7.5 - (u.c + 0.5 + hexOff(4 + u.r)), y: 3.5 - u.r }, false, i + 3)); });
    fight = { units: units, projs: [], pops: [], fx: [], t: 0, acc: 0, aiLearnT: 0, rng: makeRng(seed), flip: false, myTeam: 0, oppN: 1, oppName: '', specNames: ['A', 'B'],
      reviveUsed: [!(aSyn.grpCounts['제2외국어'] >= 2), !(bSyn.grpCounts['제2외국어'] >= 2)], ai9: [aSyn.aiCount >= 8, bSyn.aiCount >= 8], shake: 0, banner: null, bannerT: 0, done: false };
    var n = 0; while (!fight.done && n++ < 3000) stepCombat(STEP);
    var res = { winner: fight.result ? (fight.result.won ? 0 : 1) : -1, surv: fight.result ? fight.result.surv : 0, t: fight.t, as: aSyn.list.filter(function (x) { return x.tier > 0; }).map(function (x) { return x.key + ':' + x.tier; }), bs: bSyn.list.filter(function (x) { return x.tier > 0; }).map(function (x) { return x.key + ':' + x.tier; }) };
    fight = keep; G.sem = oldSem; G.round = oldRound; return res;
  };
  window.__tftPool = function () { return ALL_SUBJECTS.map(function (s) { return { tags: (s.tags || []).slice(), name: s.name, cost: subjectCost(s), group: s.group, sub: s.sub || '', ai: !!s.ai, range: unitStats(s.name, 1).range, ranged: isRangedGroup(s.group) }; }); };
  window.__tftDuel = function (e, won, oppHp) { drawResultOverlay({ bannerT: RES_T - e, bannerWon: won, result: { surv: 2 }, duel: { dmg: 11, meHp: 80, meIsLoser: !won, oppName: '나래', oppHp: oppHp, show: true } }); };   // 점검용
  function drawResultOverlay(f) {   // 승패 연출은 화면 전체(HUD 위)를 덮는 고정 캔버스에 그린다
    if (!resCv) { resCv = document.createElement('canvas'); resCv.id = 'resCv'; resCv.setAttribute('aria-hidden', 'true'); resCv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:60;pointer-events:none'; document.body.appendChild(resCv); }
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (resCv.width !== Math.round(W * dpr) || resCv.height !== Math.round(H * dpr)) { resCv.width = Math.round(W * dpr); resCv.height = Math.round(H * dpr); }
    var c = resCv.getContext('2d'), sc = Math.max(0.5, Math.min(W / 1000, H / 690)) * 1.15;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.scale(sc, sc);
    drawResultBanner(f, c, W / sc, H / sc); c.restore(); resCv.style.display = '';
  }
  function hideResultOverlay() { if (resCv) resCv.style.display = 'none'; }

  function finishFight(t0, t1) {
    if (fight.done) return; fight.done = true;
    var winner;
    if (t0.length !== t1.length) winner = t0.length > t1.length ? 0 : 1;
    else { var h0 = 0, h1 = 0; t0.forEach(function (u) { h0 += u.hp; }); t1.forEach(function (u) { h1 += u.hp; }); winner = h0 >= h1 ? 0 : 1; }
    var won = winner === fight.myTeam, surv = (winner === 0 ? t0 : t1).length;
    if (!fight.specNames && !G.spec) G.lastStats = fight.units.map(function (u) { return { name: u.name, star: u.star, mine: !!u.mine, d: u.dmgDone || 0, t: u.dmgTaken || 0, h: u.healDone || 0, alive: !!u.alive }; });
    if (won && !fight.oppN && !fight.specNames && !G.spec) G._deadPos = fight.units.filter(function (u) { return u.team !== fight.myTeam; }).slice(0, 4).map(function (u) { var q = fxy(u.x, u.y); return { gx: Math.max(0.5, Math.min(6.5, q.x)), gy: Math.max(0.6, Math.min(3.4, q.y)) }; });
    fight.banner = won ? 'VICTORY' : 'DEFEAT'; fight.bannerT = RES_T; fight.bannerWon = won; fight.result = { won: won, surv: surv };
    if (won && fight.lowPoint && !fight.specNames) fight.sub = '🔥 역전승! 마지막 1명의 기적!';
    (function () { var sm = G.sem < 2, dmg = (sm ? 4 : 7) + surv * (sm ? 2 : 3), op = G.pvp && fight.oppN && G.rs && G.rs.players ? G.rs.players.filter(function (p) { return p.n === fight.oppN; })[0] : null;
      fight.duel = { dmg: dmg, meHp: Math.max(0, G.hp), meIsLoser: !won, oppName: fight.oppName || '상대', oppHp: op ? op.hp : null, show: !fight.specNames && !G.spec && (!won || !!op) }; })();
    if (fight.specNames) { fight.banner = 'WINNER'; fight.bannerWon = true; fight.sub = '🏆 ' + fight.specNames[winner] + ' 승리 · 생존 ' + surv + '명' + (G.spec ? specResult(winner, surv) : ''); if (window.Fx2D) Fx2D.victoryFx(); fight.shake = 0.3; return; }
    if (window.Sfx26) Sfx26.play(won ? 'win' : 'lose');
    if (window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact(won ? 'win' : 'lose', { dur: 3.6 });
    if (window.Arena3D && window.Arena3D.duelBolts) {
      var survUnits = (winner === 0 ? t0 : t1).slice(0, 9).map(function (u) { var q = fxy(u.x, u.y); return { gx: q.x, gy: q.y }; });
      if (survUnits.length) window.Arena3D.duelBolts(survUnits, won ? 4.9 : -4.8, won ? -4.2 : 4.5, won ? '#38bdf8' : '#f43f5e');
    }
    if (window.Fx2D) { if (won) { Fx2D.victoryFx(); setTimeout(function () { if (Fx2D.victoryFx) Fx2D.victoryFx(); }, 700); setTimeout(function () { Fx2D.victoryFx(); }, 1400); } else Fx2D.defeatFx(); }
    fight.shake = won ? 0.3 : 0.55;
  }

  function tickCombat(dtReal) {
    if (!fight) return;
    if (fight.intro > 0) { fight.intro -= dtReal; return; }
    if (fight.hitStop > 0) { fight.hitStop = Math.max(0, fight.hitStop - dtReal); return; }
    // 효과(파티클) 시간은 화면 시간으로, 전투는 고정 스텝으로
    if (fight.slowT > 0) fight.slowT = Math.max(0, fight.slowT - dtReal);
    var sm = fight.slowT > 0 ? 0.35 : speedMul;
    fight.acc += dtReal * sm;
    var guard = 0;
    while (fight.acc >= STEP && !fight.done && guard++ < 12) { stepCombat(STEP); fight.acc -= STEP; }
    if (fight.shake > 0) fight.shake -= dtReal;
    fight.infoT = (fight.infoT || 0) - dtReal; if (fight.infoT <= 0 && !fight.specNames && !G.spec) { fight.infoT = 0.4; if (fight.sel || !selUnit) renderFightInfo(); }
    for (var i = fight.fx.length - 1; i >= 0; i--) {
      var f = fight.fx[i]; f.l -= dtReal;
      if (f.k === 'sp') { f.x += f.vx * dtReal; f.y += f.vy * dtReal; f.vy += 4 * dtReal; } else if (f.k === 'ring') f.r = f.max * (1 - f.l / f.m);
      if (f.l <= 0) fight.fx.splice(i, 1);
    }
    if (fight.done) { fight.bannerT -= dtReal; if (fight.bannerT <= 0) { if (G.spec || fight.specNames) { specFightEnd(); return; } var r = fight.result; endCombat(r.won, r.surv); } }
  }

  function rollItemKey() {
    var r = rng();
    return r < 0.04 && G.sem >= 2 ? 'watch' : r < 0.1 && G.sem >= 1 ? 'sharpener' : r < 0.13 && G.sem >= 2 ? ARTIFACTS[randInt(ARTIFACTS.length)] : BASE_ITEMS[randInt(BASE_ITEMS.length)];
  }
  function dropItem() {
    var r0 = Math.random();
    if (r0 < 0.16) { G.magnets = (G.magnets || 0) + 1; gToast('<b>🧲 자석 제거기 +1</b>', 'syn', 2200); return; }
    if (r0 < 0.28) { G.reforgers = (G.reforgers || 0) + 1; gToast('<b>🔧 재조합기 +1</b>', 'syn', 2200); return; }
    if (G.items.length >= 10) { G.gold += 2; return; }
    G.items.push(rollItemKey());
  }
