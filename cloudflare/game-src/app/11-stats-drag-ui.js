  var synHoverNames = null, synHoverT = null;
  function setSynHover(sy, autoClear) {
    if (synHoverT) { clearTimeout(synHoverT); synHoverT = null; }
    if (!sy) { synHoverNames = null; return; }
    var m = {};
    (sy.mem || []).forEach(function (nm) { m[nm] = true; });
    if (sy.key && G && G.bench) G.bench.forEach(function (u) { if (u && attrsOf(u.name).indexOf(sy.key) >= 0) m[u.name] = true; });
    synHoverNames = m;
    if (autoClear) synHoverT = setTimeout(function () { synHoverNames = null; synHoverT = null; }, 3000);
  }
  function itemRecipesHtml(ik) {
    var it = ITEMS[ik]; if (!it || !it.base) return '';
    var bag = {};
    (G.items || []).forEach(function (x, i) { if (i !== selItemIdx) bag[x] = (bag[x] || 0) + 1; });
    var rows = [];
    BASE_ITEMS.forEach(function (b) {
      var ck = combineItems(ik, b), ci = ck && ITEMS[ck], bi = ITEMS[b];
      if (!ci || !bi) return;
      var has = bag[b] > 0;
      rows.push({ has: has, html: '<span class="it-rec' + (has ? ' has' : '') + '" title="' + esc(ci.desc) + '">' + (has ? '✨ ' : '') + '+' + bi.ico + ' → ' + ci.ico + ' <b>' + esc(ci.name) + '</b></span>' });
    });
    rows.sort(function (a, b) { return (b.has ? 1 : 0) - (a.has ? 1 : 0); });
    return rows.length ? '<div class="it-recs">' + rows.map(function (r) { return r.html; }).join('') + '</div>' : '';
  }
  // ---- 전투 통계 · 전투 중 유닛 정보 ----
  var statMode = 'd';   // 전투 통계 기준: d 딜량 · t 받은 피해 · h 회복
  function statsHtml(list, title) {
    var M = { d: ['⚔ 딜량', 'd'], t: ['🛡 받은 피해', 't'], h: ['💚 회복', 'h'] }, k = M[statMode] ? statMode : 'd';
    var mx = 1, tot = [0, 0]; list.forEach(function (u) { mx = Math.max(mx, u[k] || 0); tot[u.mine ? 0 : 1] += u[k] || 0; });
    var sum = Math.max(1, tot[0] + tot[1]);
    function grp(mine, lab) {
      var g = list.filter(function (u) { return !!u.mine === mine; }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0) || (b.alive ? 1 : 0) - (a.alive ? 1 : 0); });
      if (!g.length) return '';
      return '<div class="os-st-g ' + (mine ? 'me' : 'foe') + '"><b>' + lab + '</b><small>' + Math.round(tot[mine ? 0 : 1]) + '</small></div>' + g.map(function (u) {
        var sg = (SUB_MAP[u.name] || {}).group || '교양', v = Math.round(u[k] || 0);
        return '<div class="os-st-r ' + (mine ? 'me' : 'foe') + (u.alive ? '' : ' dead') + '"><img class="st-ic" alt="" src="' + Sprites.url(u.name, sg) + '"><span class="st-n">' + esc(u.name) + (u.star > 1 ? '<u>★' + u.star + '</u>' : '') + '</span><span class="st-b"><i style="width:' + Math.round((u[k] || 0) / mx * 100) + '%"></i></span><span class="st-v">' + (u.alive ? '' : '✖ ') + v + '</span></div>';
      }).join('');
    }
    return '<div class="os-stats"><div class="os-st-h">' + title + '</div>' +
      '<div class="st-tabs">' + Object.keys(M).map(function (m) { return '<button type="button" data-sm="' + m + '" class="' + (m === k ? 'on' : '') + '">' + M[m][0] + '</button>'; }).join('') + '</div>' +
      '<div class="st-vs"><i class="me" style="width:' + Math.round(tot[0] / sum * 100) + '%"></i><i class="foe" style="width:' + Math.round(tot[1] / sum * 100) + '%"></i></div>' +
      '<div class="st-list">' + grp(true, '우리 팀') + grp(false, '상대 팀') + '</div></div>';
  }
  (function () { var ui = document.getElementById('unitInfo'); if (ui) ui.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-sm]'); if (!b) return; statMode = b.dataset.sm; if (fight) renderFightInfo(); else if (G) renderAll(); }); })();
  function fightUnitAt(e) {
    if (window.Arena3D && window.Arena3D.fightUnitAt) return window.Arena3D.fightUnitAt(e, fight);
    if (!fight) return null;
    var rect = cv.getBoundingClientRect(), x = (e.clientX - rect.left) * (LW / rect.width), y = (e.clientY - rect.top) * (LH / rect.height), best = null, bd = 1e9;
    fight.units.forEach(function (u) {
      if (!u.alive) return;
      var p0 = fpos(u), q = scr(p0.x, p0.y), rad = q.w * 0.36, dx = x - q.x, dy = y - (q.y - rad * 0.9), d = dx * dx + dy * dy;
      if (d < rad * rad * 2.2 && d < bd) { bd = d; best = u; }
    });
    return best;
  }
  var liveDpsCollapsed = false;
  function renderLiveDps() {
    var el = document.getElementById('liveDps'); if (!el) return;
    if (!fight || !fight.units || !fight.units.length || fight.specNames) { el.hidden = true; return; }
    var M = { d: ['⚔ 딜량', 'dmgDone'], t: ['🛡 탱킹', 'dmgTaken'], h: ['💚 회복', 'healDone'] };
    var cfg = M[statMode] || M.d, fld = cfg[1];
    var list = fight.units.slice().sort(function (a, b) { return (b[fld] || 0) - (a[fld] || 0); }).slice(0, 4);
    var mx = Math.max(1, list[0] ? (list[0][fld] || 0) : 1);
    el.hidden = false;
    var ldHtml = '<div class="ld-h"><button type="button" class="ld-mode" data-ld="mode">' + cfg[0] + '</button><button type="button" class="ld-tog" data-ld="tog">' + (liveDpsCollapsed ? '▾' : '▴') + '</button></div>' +
      (liveDpsCollapsed ? '' : '<div class="ld-rows">' + list.map(function (u) {
        var v = Math.round(u[fld] || 0), pct = Math.min(100, Math.round(v / mx * 100));
        return '<div class="ld-r ' + (u.mine ? 'me' : 'foe') + (u.alive ? '' : ' dead') + '"><span class="ld-n">' + esc(u.name) + (u.star > 1 ? '★' + u.star : '') + '</span><span class="ld-b"><i style="width:' + pct + '%"></i></span><span class="ld-v">' + v + '</span></div>';
      }).join('') + '</div>');
    if (el._lastHtml !== ldHtml) { el._lastHtml = ldHtml; el.innerHTML = ldHtml; }
  }
  (function () {
    var ld = document.getElementById('liveDps');
    if (!ld) return;
    ld.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ld]');
      if (!b) return;
      if (b.dataset.ld === 'tog') liveDpsCollapsed = !liveDpsCollapsed;
      else statMode = statMode === 'd' ? 't' : statMode === 't' ? 'h' : 'd';
      if (fight) renderFightInfo();
    });
  })();
  function syncSpeedBtn() {
    var b = document.getElementById('btnSpeed'); if (!b) return;
    if (G && G.pvp) speedMul = 1;
    var show = !!(fight && !G.pvp && !fight.specNames);
    b.hidden = !show;
    if (show) { b.textContent = '⚡ ' + speedMul + '×'; b.classList.toggle('on', speedMul > 1); }
  }
  function renderFightInfo() {
    syncSpeedBtn();
    renderLiveDps();
    var uiEl = document.getElementById('unitInfo'); if (!uiEl || !fight || fight.specNames) return;
    var u = fight.sel && fight.units.indexOf(fight.sel) >= 0 ? fight.sel : null;
    if (!u) { fight.sel = null; var eh = statsHtml(fight.units.map(function (x) { return { name: x.name, star: x.star, mine: !!x.mine, d: x.dmgDone, t: x.dmgTaken, h: x.healDone, alive: x.alive }; }), '📊 실시간 전투 통계') + '<div class="os-uinfo-empty" style="margin-top:6px">전투 중에도 유닛을 누르면 정보가 나와요.</div>'; if (uiEl._lastHtml !== eh) { uiEl._lastHtml = eh; uiEl.innerHTML = eh; } return; }
    var ss = SUB_MAP[u.name] || {}, rl = roleOf(u.name), gm = GROUP_META[u.group] || {}, hpP = Math.max(0, Math.round(u.hp / u.maxHp * 100));
    var fh = '<div class="os-uinfo-card"><div class="os-uinfo-top"><b>' + (u.mine ? '🟦 ' : '🟥 ') + esc(u.name) + ' <span style="color:#fbbf24">' + '★'.repeat(u.star) + '</span></b><span>💰' + u.cost + '</span></div>' +
      (rl ? '<div class="os-role">' + rl.ico + ' <b>' + rl.txt + '</b></div>' : '') +
      '<div class="os-hpbar"><i style="width:' + hpP + '%"></i><em>❤ ' + Math.max(0, Math.round(u.hp)) + ' / ' + u.maxHp + (u.shield > 0 ? ' · 🛡' + Math.round(u.shield) : '') + '</em></div>' +
      '<div class="os-uinfo-stats"><span>⚔️ 공격 ' + u.atk + '</span><span>⚡ 공속 ' + (Math.round(u.aspd * 100) / 100) + '</span><span>🎯 사거리 ' + u.range + '</span><span>🛡 방어 ' + Math.round(u.def) + '</span><span>💥 치명 ' + Math.round(u.crit * 100) + '%</span><span>🔷 마나 ' + Math.round(u.mana) + '/100</span></div>' +
      '<div class="os-uinfo-stats"><span>⚔ 딜량 ' + Math.round(u.dmgDone || 0) + '</span><span>🛡 받은 피해 ' + Math.round(u.dmgTaken || 0) + '</span><span>💚 회복 ' + Math.round(u.healDone || 0) + '</span></div>' +
      '<div style="font-size:12px;color:#2563eb">스킬: <b>' + (gm.skill || '집중') + '</b> — ' + (SKILL_DESC[u.group] || '') + '</div>' +
      (u.items && u.items.length ? '<div class="os-eq">' + u.items.map(function (k) { return '<span class="os-eqb" title="' + ITEMS[k].desc + '">' + ITEMS[k].ico + ' ' + ITEMS[k].name + '</span>'; }).join('') + '</div>' : '') +
      '<button type="button" class="os-sell" id="btnStatBack">📊 통계 보기</button></div>';
    if (uiEl._lastHtml !== fh) { uiEl._lastHtml = fh; uiEl.innerHTML = fh; }
    var bk = document.getElementById('btnStatBack'); if (bk) bk.addEventListener('click', function () { fight.sel = null; renderFightInfo(); });
  }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); if (!G || G.finished || G.peek || !window.Arena3D || !Arena3D.groundAt) return; var gp = Arena3D.groundAt(e); if (gp) petGo(gp.wx, gp.wz); });   // 우클릭 = 이동(롤체)
  cv.addEventListener('pointerdown', function (e) {
    if (G.peek && !G.finished && !fight) {   // 친구 판 구경: 챔피언을 누르면 정보, 빈 곳이면 닫기
      var pt = targetAt(e);
      if (pt && pt.loc === 'peek') { selUnit = { loc: 'peek', idx: pt.idx }; if (window.Sfx26) Sfx26.play('equip'); renderAll(); }
      else if (selUnit) { selUnit = null; var us2 = document.getElementById('unitSideTip'); if (us2) us2.remove(); updSelClass(); renderAll(); }
      return;
    }
    if (G.finished || G.peek) return;
    if (!fight && G.orbs && G.orbs.length) {
      if (window.Arena3D && window.Arena3D.orbAt) { var oi3 = window.Arena3D.orbAt(e, G.orbs); if (oi3 >= 0) { var ow3 = orbWorld(G.orbs[oi3]); petGo(ow3.x, ow3.z, G.orbs[oi3]); return; } }
      else { var orc = cv.getBoundingClientRect(), ox = (e.clientX - orc.left) * (LW / orc.width), oy = (e.clientY - orc.top) * (LH / orc.height); for (var oi = 0; oi < G.orbs.length; oi++) { var oq = proj(G.orbs[oi].gx, G.orbs[oi].gy), orr = Math.max(14, oq.w * 0.5), odx = ox - oq.x, ody = oy - (oq.y - orr * 0.5); if (odx * odx + ody * ody < orr * orr * 1.7) { collectOrb(oi); return; } } }
    }
    if (selItemIdx >= 0) { var te = targetAt(e), ue = te && unitAt(te); if (ue) { equipItem(ue); return; } }
    if (fight && !fight.specNames) { var fu = fightUnitAt(e); if (fu) { fight.sel = fu; selUnit = null; if (window.Sfx26) Sfx26.play('equip'); renderFightInfo(); return; } }
    var t = targetAt(e);
    if (!t || !unitAt(t)) {   // 빈 땅·허공을 누르면 열려 있던 유닛 설명/선택을 닫음, 아무것도 안 열려 있으면 레전드가 그곳으로 이동
      if (!fight && !G.peek && selUnit && selUnit.loc !== 'peek' && t && !unitAt(t)) { moveUnit(selUnit, t); selUnit = null; saveState(); renderAll(); return; }
      if (selItemIdx >= 0) { selItemIdx = -1; renderAll(); return; }
      if (fight && fight.sel) { fight.sel = null; updSelClass(); renderFightInfo(); }
      else if (selUnit) { selUnit = null; G._prev = null; var us = document.getElementById('unitSideTip'); if (us) us.remove(); updSelClass(); renderAll(); }
      else if (window.Arena3D && Arena3D.groundAt) { var gp = Arena3D.groundAt(e); if (gp) petGo(gp.wx, gp.wz); }
      return;
    }
    var u = unitAt(t);
    if (fight) {
      if (t.loc === 'bench' && u) { selUnit = { loc: 'bench', idx: t.idx, id: u.id }; renderAll(); }
      return;
    }
    if (u) { selUnit = t.loc === 'board' ? { loc: 'board', idx: G.board.indexOf(u), r: t.r, c: t.c, id: u.id } : { loc: 'bench', idx: t.idx, id: u.id }; dragBind('unit', { loc: selUnit.loc, idx: selUnit.idx, r: selUnit.r, c: selUnit.c, id: u.id }, e, u); renderAll(); }   // 탭=정보 보기, 끌기=이동
  });
  // ---- 드래그로 옮기기: 유닛(필드↔대기석 이동·교체) · 아이템(유닛에 끌어 장착, 아이템끼리 합성) · 상점 카드(끌어서 사고 바로 배치) · 유닛을 상점 쪽으로 끌면 판매 ----
  var DRAG = null, dragSuppress = false, dragGhost = null;
  function dragBind(kind, data, e, unit, extra) {
    if (e.button) return;
    DRAG = { kind: kind, data: data, unit: unit || null, extra: extra || null, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false };
  }
  function dragBegin() {
    DRAG.moved = true; document.body.classList.add('dragging', 'drag-' + DRAG.kind);
    var g = document.createElement('div'); g.id = 'dragGhost';
    if (DRAG.kind === 'item') g.innerHTML = '<span class="dg-ico">' + ITEMS[G.items[DRAG.data]].ico + '</span>';
    else if (DRAG.kind === 'magnet') g.innerHTML = '<span class="dg-ico">🧲</span>';
    else if (DRAG.kind === 'reforge') g.innerHTML = '<span class="dg-ico">🔧</span>';
    else {
      var nm = DRAG.kind === 'card' ? G.shop[DRAG.data].name : DRAG.unit.name, sg = SUB_MAP[nm] ? SUB_MAP[nm].group : '교양';
      g.innerHTML = '<img alt="" src="' + Sprites.url(nm, sg) + '">' + (DRAG.unit ? '<b>' + '★'.repeat(DRAG.unit.star || 1) + '</b>' : '');
    }
    document.body.appendChild(g); dragGhost = g; if (DRAG.kind === 'unit' || DRAG.kind === 'card') selItemIdx = -1;
    if (DRAG.kind === 'unit' && DRAG.unit) {
      var sw = document.querySelector('.os-shop-wrap');
      if (sw) sw.dataset.sellLabel = '💰 +' + sellValue(DRAG.unit) + ' 학점 판매 · 여기에 놓으세요';
    }
    if (window.Sfx26) Sfx26.play('equip');
  }
  function dragOverSell(x, y) { var el = document.elementFromPoint(x, y); return !!(el && el.closest && el.closest('.os-shop-wrap')); }
  function dragEnd(commit) {
    var d = DRAG; DRAG = null; hoverCell = null;
    var sw = document.querySelector('.os-shop-wrap'); if (sw) delete sw.dataset.sellLabel;
    document.body.classList.remove('dragging', 'drag-unit', 'drag-item', 'drag-card', 'drag-sell'); if (dragGhost) { dragGhost.remove(); dragGhost = null; }
    if (!d || !d.moved) return;
    dragSuppress = true; setTimeout(function () { dragSuppress = false; }, 120);
    if (!commit || fight && d.kind !== 'item' && d.kind !== 'card' || G.finished) { renderAll(); return; }
    var e = { clientX: d.x, clientY: d.y }, t = targetAt(e);
    if (d.kind === 'unit') {
      if (dragOverSell(d.x, d.y)) { selUnit = d.data; sellSelected(); return; }
      if (t && !sameT(d.data, t)) { moveUnit(d.data, t); selUnit = null; }
      saveState(); renderAll();
    } else if (d.kind === 'item') {
      var el = document.elementFromPoint(d.x, d.y), tgt = el && el.closest ? el.closest('.os-it') : null;
      if (tgt && tgt.dataset.idx !== undefined && Number(tgt.dataset.idx) !== d.data) {
        var o = Number(tgt.dataset.idx), cb = combineItems(G.items[d.data], G.items[o]);
        if (cb) { var hi = Math.max(d.data, o), lo = Math.min(d.data, o); G.items.splice(hi, 1); G.items.splice(lo, 1); G.items.push(cb); selItemIdx = -1; if (window.Sfx26) Sfx26.play('equip'); saveState(); renderAll(); return; }
      }
      var u = t && unitAt(t); if (u) { selItemIdx = d.data; equipItem(u); } else { selItemIdx = -1; renderAll(); }
    } else if (d.kind === 'magnet') {
      var mu = t && unitAt(t);
      if (mu && mu.items && mu.items.length && G.magnets > 0) {
        G.magnets--;
        while (mu.items.length) G.items.push(mu.items.pop());
        if (window.Sfx26) Sfx26.play('equip');
        saveState(); renderAll();
      } else if (mu && (!mu.items || !mu.items.length)) {
        gToast('<b>🧲 장착된 아이템이 없어요</b>', '', 2500);
      }
    } else if (d.kind === 'reforge') {
      function rerollKey(k) {
        var it0 = ITEMS[k]; if (!it0) return k;
        var pool = it0.combo ? COMBO_ITEMS : BASE_ITEMS;
        var cands = pool.filter(function (x) { return x !== k; });
        return cands.length ? cands[Math.floor(Math.random() * cands.length)] : k;
      }
      var elR = document.elementFromPoint(d.x, d.y), itElR = elR && elR.closest ? elR.closest('.os-it') : null;
      if (itElR && itElR.dataset.idx !== undefined && G.reforgers > 0) {
        var rIdx = Number(itElR.dataset.idx), oldK = G.items[rIdx], newK = rerollKey(oldK);
        if (oldK && newK !== oldK) { G.reforgers--; G.items[rIdx] = newK; if (window.Sfx26) Sfx26.play('merge2'); gToast('<b>🔧 재조합 완료!</b> ' + ITEMS[newK].ico + ' ' + ITEMS[newK].name, 'syn', 2600); saveState(); renderAll(); }
      } else {
        var ru = t && unitAt(t);
        if (ru && ru.items && ru.items.length && G.reforgers > 0) {
          G.reforgers--;
          ru.items = ru.items.map(rerollKey);
          if (window.Sfx26) Sfx26.play('merge2');
          gToast('<b>🔧 재조합 완료!</b> ' + ru.items.map(function (x) { return ITEMS[x] ? ITEMS[x].ico : ''; }).join(' '), 'syn', 2600);
          saveState(); renderAll();
        } else if (ru && (!ru.items || !ru.items.length)) {
          gToast('<b>🔧 장착된 아이템이 없어요</b>', '', 2500);
        }
      }
    } else if (d.kind === 'card') {
      if (t) buyAndPlace(d.data, t); else renderAll();
    }
  }
  function buyAndPlace(i, t) {
    var before = {}; G.bench.forEach(function (u) { if (u) before[u.id] = 1; });
    var gold0 = G.gold; buySlot(i); if (G.gold === gold0) return;
    var idx = -1; G.bench.forEach(function (u, k) { if (u && !before[u.id]) idx = k; });
    if (idx >= 0) { moveUnit({ loc: 'bench', idx: idx }, t); saveState(); renderAll(); }
  }
  var _orbTipT = 0;
  window.addEventListener('pointermove', function (e) {   // 구슬 위에 마우스를 올리면 내용을 알려줌
    if (e.target !== cv || !G || fight || !G.orbs || !G.orbs.length || !window.Arena3D || !Arena3D.orbAt) { if (cv.title) cv.title = ''; return; }
    var nw = performance.now(); if (nw - _orbTipT < 80) return; _orbTipT = nw;
    var oi = Arena3D.orbAt(e, G.orbs), o = oi >= 0 ? G.orbs[oi] : null;
    cv.title = o ? (o.k === 'gold' ? '💰 학점 +' + o.v : o.k === 'xp' ? '📈 경험치 +' + o.v : o.k === 'mag' ? '🧲 자석 제거기' : (o.big ? '🏺 유물 구슬' : '🎁 아이템 구슬')) : '';
    cv.style.cursor = o ? 'pointer' : '';
  });
  window.addEventListener('pointermove', function (e) {
    if (!DRAG) return;
    DRAG.x = e.clientX; DRAG.y = e.clientY;
    if (!DRAG.moved && Math.hypot(e.clientX - DRAG.sx, e.clientY - DRAG.sy) > 8) { if (fight && DRAG.kind === 'unit') { DRAG = null; return; } dragBegin(); }
    if (!DRAG.moved) return;
    if (e.cancelable) e.preventDefault();
    var dx = e.clientX - (DRAG.lx != null ? DRAG.lx : e.clientX); DRAG.lx = e.clientX;
    var tilt = Math.max(-12, Math.min(12, dx * 0.9));
    dragGhost.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%,-62%) scale(1.15) rotate(' + tilt.toFixed(1) + 'deg)';
    hoverCell = DRAG.kind === 'item' ? null : targetAt(e);
    document.body.classList.toggle('drag-sell', DRAG.kind === 'unit' && dragOverSell(e.clientX, e.clientY));
  }, { passive: false });
  window.addEventListener('pointerup', function () { dragEnd(true); });
  window.addEventListener('pointercancel', function () { dragEnd(false); });
  document.addEventListener('click', function (e) { if (dragSuppress) { e.stopPropagation(); e.preventDefault(); } }, true);

  // 🧲 자석제거기: 장착한 아이템을 다시 빼서 가방으로
  function unequipItem(u, qi) {
    if (G.peek) return;
    if (fight || G.finished || !u || !u.items || !u.items[qi]) return;
    if (!(G.magnets > 0)) { gToast('<b>🧲 자석 제거기가 없어요</b><br><small>몬스터 구슬·캐러셀·승리 보상으로 얻어요</small>', '', 3000); return; }
    G.magnets--;
    var ik = u.items.splice(qi, 1)[0]; G.items.push(ik);
    if (window.Sfx26) Sfx26.play('equip'); saveState(); renderAll();
  }
  var _itClick = { idx: -1, t: 0 };
  function quickEquip(idx) {   // 더블클릭: 선택한 유닛에, 없으면 아이템이 가장 적은 필드 유닛에 바로 장착
    if (G.finished || G.peek) return;
    var ik = G.items[idx]; if (!ik) return;
    var su = selUnit ? (selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : null, cands = [];
    if (su && !(fight && selUnit.loc === 'bench')) cands.push(su);
    else {
      G.board.slice().sort(function (a, b) { return (a.items || []).length - (b.items || []).length; }).forEach(function (c) { cands.push(c); });
      if (!fight) G.bench.forEach(function (c) { if (c) cands.push(c); });
    }
    var t = cands.filter(function (c) { var its = c.items || []; return its.length < 3 || its.some(function (x) { return combineItems(ik, x); }); })[0];
    if (!t) { selItemIdx = -1; gToast('<b>장착할 수 있는 유닛이 없어요</b><br><small>유닛 하나에 아이템은 최대 3개예요</small>', '', 2200); renderAll(); return; }
    var before = G.items.length, nm = ITEMS[ik] ? ITEMS[ik].name : '아이템';
    selItemIdx = idx; equipItem(t);
    if (G.items.length < before) { try { gToast('🎒 <b>' + esc(nm) + '</b> → ' + esc(t.name) + ' 장착!' + (G.bench.indexOf(t) >= 0 ? '<br><small>벤치에 있는 유닛이에요</small>' : ''), 'syn', 1800); } catch (e) {} }
  }
  function equipItem(u) {
    if (selItemIdx < 0 || !u) return;
    if (!u.items) u.items = [];
    var ik0 = G.items[selItemIdx], merged = false;
    for (var q = 0; q < u.items.length; q++) { var cb = combineItems(ik0, u.items[q]); if (cb) { u.items[q] = cb; merged = true; break; } }
    if (!merged && u.items.length >= 3) return;
    var ik = G.items.splice(selItemIdx, 1)[0];
    if (!merged) u.items.push(ik);
    selItemIdx = -1;
    if (fight) liveEquip(u, ik, merged);
    if (window.Sfx26) Sfx26.play('equip');
    saveState(); renderAll();
  }
  // 전투 중 장착: 몬스터/AI 전투는 바로 적용. 사람과 맞붙는 전투(락스텝)는 결과가 어긋나므로 다음 라운드부터. (🧲 빼기는 전투 중 불가)
  function liveEquip(u, ik, merged) {
    if (!fight || fight.specNames) return;
    var cu = fight.units.filter(function (c) { return c.team === fight.myTeam && c.alive && (c.uid === u.id || (c.uid == null && c.name === u.name)); })[0];
    if (!cu) return;
    if (fight.oppN || merged) { pop(cu, '다음 라운드부터', '#fde68a', false); return; }
    var it = ITEMS[ik], m = it && it.m || {};
    if (m.atk) cu.atk = Math.round(cu.atk * (1 + m.atk));
    if (m.hp) { var f = 1 + m.hp; cu.maxHp = Math.round(cu.maxHp * f); cu.hp = Math.round(cu.hp * f); }
    if (m.aspd) cu.aspd *= 1 + m.aspd; if (m.crit) cu.crit = Math.min(0.95, cu.crit + m.crit); if (m.cd) cu.critDmg += m.cd;
    if (m.def) cu.def += m.def; if (m.shield) cu.shield += m.shield; if (m.range) cu.range += m.range; if (m.ls) cu.lifesteal += m.ls;
    if (m.regen) cu.regen += m.regen; if (m.skill) cu.skillMul += m.skill; if (m.mana) cu.manaRate += m.mana;
    if (it.ps) Object.keys(it.ps).forEach(function (pk) { cu.ps[pk] = (cu.ps[pk] || 0) + it.ps[pk]; });
    if (cu.ps.dr) cu.dr = Math.min(0.35, cu.ps.dr);
    cu.items = (cu.items || []).concat(ik);
    pop(cu, '🎒 ' + it.name + '!', '#fbbf24', true); ring(cu.x, cu.y, 0.9, '#fbbf24', 0.4);
  }

  // ---- UI 렌더링 ----
  var sideTipTimer = null;
  function hideSideTip() { var el = document.getElementById('sideTip'); if (el) el.remove(); if (sideTipTimer) { clearTimeout(sideTipTimer); sideTipTimer = null; } }
  function showSideTip(title, body, meta) {
    hideSideTip();
    var d = document.createElement('div'); d.id = 'sideTip';
    d.innerHTML = '<div class="st-h"><span>' + title + '</span><button type="button" class="st-x" aria-label="닫기">✕</button></div>' +
      '<div class="st-sub">' + body + '</div>' + (meta ? '<div class="st-meta">' + meta + '</div>' : '');
    d.querySelector('.st-x').addEventListener('click', hideSideTip);
    document.body.appendChild(d);
    sideTipTimer = setTimeout(hideSideTip, 8000);
  }
  function renderAugRow() {   // 고른 증강을 상단 HUD 아래에 작은 아이콘 줄로 보여준다 (눌러 보면 설명)
    var row = document.getElementById('augRow');
    if (!row) { row = document.createElement('div'); row.id = 'augRow'; document.body.appendChild(row); }
    var list = (G && G.augList) || [];
    var key = list.join(',');
    if (row._k === key) return; row._k = key;
    row.hidden = !list.length;
    row.innerHTML = list.map(function (k) { var a = AUGS.filter(function (x) { return x.k === k; })[0]; return a ? '<span class="ar t' + a.t + '" title="' + esc(a.name + ' — ' + a.desc) + '">' + a.ico + '</span>' : ''; }).join('');
  }
  var _prevGold = null, _prevHp = null, _prevLv = null;
  function bumpEl(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function renderAll() {
    syncSpeedBtn();
    renderLiveDps();
    renderAugRow();
    syncSel();
    document.getElementById('seedBadge').textContent = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    var hpEl = document.getElementById('hudHp'); hpEl.textContent = G.hp;
    if (_prevHp !== null && G.hp !== _prevHp) bumpEl(hpEl, G.hp < _prevHp ? 'hud-hurt' : 'hud-heal');
    _prevHp = G.hp;
    document.getElementById('hudSem').textContent = rdLabel(G.sem, G.round);
    document.getElementById('hudRound').textContent = (isPveRd(G.sem, G.round) ? (G.sem >= 1 ? '몬스터 보스' : '몬스터') : '대전') + ' (' + (gidx(G.sem, G.round) + 1) + '/' + TOTAL_RDS + ')';
    var gdEl = document.getElementById('hudGold'); gdEl.textContent = G.gold;
    if (_prevGold !== null && G.gold !== _prevGold) bumpEl(gdEl, G.gold > _prevGold ? 'hud-up' : 'hud-dn');
    _prevGold = G.gold;
    document.getElementById('hudInt').textContent = '+' + interestOf();
    var ip = document.getElementById('intPips'); if (ip) { var iv = interestOf(), capv = G.interestCap || 5, hh = ''; for (var q = 0; q < capv; q++) hh += '<i' + (q < iv ? ' class="on"' : '') + '></i>'; ip.innerHTML = hh; }
    var stb = document.getElementById('statBox'); if (stb) { var svv = G.streak || 0; stb.innerHTML = '<div><span>전적</span><b>' + (G.wins || 0) + '승 ' + (G.losses || 0) + '패</b></div><div><span>연속</span><b class="' + (svv > 0 ? 'w' : svv < 0 ? 'l' : '') + '">' + (svv > 0 ? '🔥 ' + svv + '연승' : svv < 0 ? '💧 ' + (-svv) + '연패' : '-') + '</b></div><div><span>체력</span><b>❤ ' + G.hp + '</b></div><div><span>이자</span><b>💰 +' + interestOf() + ' / ' + Math.min(8, G.interestCap || 5) + '</b></div>'; }
    var curInt = interestOf(), maxInt = Math.min(8, G.interestCap || 5), nextNeed = curInt < maxInt ? (curInt + 1) * 10 - G.gold : 0;
    var gp = document.querySelector('.sh-gold'); if (gp) { gp.classList.toggle('near-int', nextNeed > 0 && nextNeed <= 3); gp.title = '다음 라운드 수입: 기본 5 + 이자 ' + curInt + ' (10골드마다 +1, 최대 ' + (G.interestCap || 5) + ') + 연승/연패 ' + streakGold() + (nextNeed > 0 && nextNeed <= 3 ? ' · ' + nextNeed + '학점 더 모으면 이자 +' + (curInt + 1) + '!' : ''); }
    var sk = document.getElementById('hudStreak'); if (sk) { var sv = G.streak || 0; sk.hidden = Math.abs(sv) < 2; sk.className = 'sh-streak ' + (sv > 0 ? 'win' : 'lose'); sk.textContent = sv > 0 ? '🔥 ' + sv + '연승 +' + streakGold() : '💧 ' + (-sv) + '연패 +' + streakGold(); sk.title = '연승/연패 보너스: 2~3 +1 · 4 +2 · 5이상 +3 골드'; }
    var curLv = lvOf();
    document.getElementById('hudPop').textContent = 'Lv' + curLv + ' · ' + G.board.length + '/' + popCap();
    if (!G.pvp) { var bf = document.getElementById('btnFight'); bf.textContent = '⚔️ 전투 시작'; bf.disabled = !!fight || G.finished; }
    var xl = document.getElementById('hudLv'); if (xl) { xl.textContent = 'Lv' + curLv; var need = XP_NEED[curLv] || 1; document.getElementById('xpFill').style.width = (curLv >= 9 ? 100 : Math.min(100, (G.xp || 0) / need * 100)) + '%'; document.getElementById('xpTxt').textContent = curLv >= 9 ? 'MAX' : (G.xp || 0) + '/' + need; }
    if (_prevLv !== null && curLv > _prevLv) { bumpEl(xl, 'hud-lvup'); bumpEl(document.getElementById('hudPop'), 'hud-lvup'); }
    _prevLv = curLv;
    var bx = document.getElementById('btnXp');
    if (bx) { bx.innerHTML = lvOf() >= 9 ? '📈 MAX' : '📈 경험치<br><small>4학점</small>'; bx.disabled = G.finished || lvOf() >= 9 || G.gold < 4; }
    var br = document.getElementById('btnReroll'); if (br) { br.disabled = G.finished || (G.gold < 2 && !(G.freeRolls > 0)); br.title = G.freeRolls > 0 ? '🎟️ 무료 새로고침 ' + G.freeRolls + '회 남음' : ''; }
    var mh = document.getElementById('miniHint'); if (mh && !miniHintTimer) mh.textContent = G.pvp ? '섬을 누르면 구경' : '포탈 원정 경로';
    document.getElementById('btnLock').textContent = G.locked ? '🔒' : '🔓';
    document.getElementById('btnLock').classList.toggle('on', G.locked);

    // 시너지
    var syn = calcSynergies(G.peek ? (G.peek.board || []) : G.board);
    var synUp = {};
    if (!G.peek) (function () { var prev = G._tiers, now = {}; syn.list.forEach(function (sy) { now[sy.name] = sy.tier; if (prev && sy.tier > (prev[sy.name] || 0) && sy.tier > 0) { synUp[sy.name] = sy.tier; gToast('<b>' + sy.ico + ' ' + sy.name + ' 시너지 ' + sy.tier + '단계!</b><br><small>' + esc(sy.desc || '') + '</small>', 'syn', 4500); if (window.Sfx26) Sfx26.play('merge2'); } }); G._tiers = now; })();
    document.getElementById('synCount').textContent = (G.peek ? '👀 ' + G.peek.name + ' · ' : '') + syn.activeCount + ' 활성';
    var sl = document.getElementById('synList'); sl.innerHTML = '';
    if (!syn.list.length) {
      sl.innerHTML = '<div class="os-uinfo-empty">필드에 과목을 배치하면 교과 시너지가 켜져요.</div>';
    } else {
      syn.list.slice().sort(function (a, b) { return (b.tier > 0) - (a.tier > 0) || b.tier / b.tiers.length - a.tier / a.tiers.length || b.n - a.n; }).forEach(function (sy, si) {   // 롤체처럼 발동 중인 것부터
        var d = document.createElement('div');
        d.style.setProperty('--si', si);
        d.className = 'os-syn' + (sy.tier > 0 ? (sy.tier === sy.tiers.length ? ' max' : ' on') : '') + (synUp[sy.name] ? ' tier-up' : '');
        d.title = sy.desc + ((sy.mem || []).length ? ' — ' + (sy.mem || []).join(', ') : '');
        d.innerHTML = '<span class="os-syn-n"><i class="si">' + sy.ico + '</i> <span class="sn">' + sy.name + '</span></span><span class="os-syn-t"><b class="tn">' + sy.n + '</b><span class="tt">' + sy.tiers.filter(function (x) { return x < 90; }).map(function (x, i) { return i + 1 === sy.tier ? '<u>' + x + '</u>' : x; }).join(' › ') + '</span></span>' + ((sy.mem || []).length ? '<span class="os-syn-m">' + (sy.mem || []).join(' · ') + '</span>' : '');
        var open = !!(window.__synOpen && window.__synOpen[sy.key || sy.name]);
        var det = document.createElement('div'); det.className = 'os-syn-d'; det.style.display = open ? 'block' : 'none';
        var tl = (sy.tiers || []).filter(function (x) { return x < 90; });
        det.innerHTML = '<div class="os-syn-e">' + (sy.desc || '효과 설명 없음') + '</div>' +
          (tl.length ? '<div class="os-syn-l">필요 인원 ' + tl.map(function (x, i) { return i + 1 === sy.tier ? '<b>' + x + '</b>' : x; }).join(' · ') + '명 (효과 숫자는 이 순서대로) · 지금 <b>' + sy.n + '</b>명' + (sy.tier > 0 ? ' → <b>' + sy.tier + '단계</b> 적용 중' : ' → 아직 미발동') + '</div>' : '') +
          ((sy.mem || []).length ? '<div class="os-syn-l">필드: ' + (sy.mem || []).join(', ') + '</div>' : '');
        d.addEventListener('mouseenter', function () { setSynHover(sy, false); });
        d.addEventListener('mouseleave', function () { setSynHover(null, false); });
        d.classList.add('tap'); d.addEventListener('click', function () {
          setSynHover(sy, true);
          var metaTxt = (tl.length ? '필요 인원 ' + tl.map(function (x, i) { return i + 1 === sy.tier ? '<b>' + x + '</b>' : x; }).join(' · ') + '명 · 현재 <b>' + sy.n + '</b>명' + (sy.tier > 0 ? ' (' + sy.tier + '단계)' : ' (미발동)') : '') +
            ((sy.mem || []).length ? '<br>필드: ' + esc((sy.mem || []).join(', ')) : '');
          showSideTip(sy.ico + ' ' + esc(sy.name), esc(sy.desc || '효과 설명 없음'), metaTxt);
        });
        sl.appendChild(d);
      });
    }

    // 아이템
    var itEl = document.getElementById('itemTray'); itEl.innerHTML = '';
    var mg = document.createElement('div'); mg.className = 'os-mag'; mg.title = '유닛에 끌어다 놓으면 장착한 아이템을 모두 빼요 (또는 유닛 선택 후 ✕)'; mg.innerHTML = '<span>🧲</span> 자석 제거기 <b>×' + (G.magnets || 0) + '</b>';
    mg.addEventListener('pointerdown', function (e) { if (G.magnets > 0 && !fight) dragBind('magnet', 0, e); });
    mg.addEventListener('click', function () { if (dragSuppress) return; showSideTip('🧲 자석 제거기 ×' + (G.magnets || 0), '자석 제거기를 유닛에 끌어다 놓거나, 유닛을 클릭한 뒤 아이템 옆 ✕ 버튼을 누르면 장착된 아이템을 회수해요.', '몬스터 구슬·캐러셀·승리 보상으로 획득'); });
    itEl.appendChild(mg);
    var rf = document.createElement('div'); rf.className = 'os-mag'; rf.title = '유닛이나 가방 아이템에 끌어다 놓으면 다른 아이템으로 재조합해요'; rf.innerHTML = '<span>🔧</span> 재조합기 <b>×' + (G.reforgers || 0) + '</b>';
    rf.addEventListener('pointerdown', function (e) { if (G.reforgers > 0 && !fight) dragBind('reforge', 0, e); });
    rf.addEventListener('click', function () { if (dragSuppress) return; showSideTip('🔧 재조합기 ×' + (G.reforgers || 0), '유닛이나 가방의 아이템에 끌어다 놓으면 같은 등급의 다른 랜덤 아이템으로 바꿔줘요.', '몬스터 구슬·전투 보상으로 획득'); });
    itEl.appendChild(rf);
    if (!G.items.length) {
      itEl.insertAdjacentHTML('beforeend', '<div class="os-uinfo-empty">전투에서 이기면 아이템을 얻어요. (초반 3라운드·중간/기말)</div>');
    } else {
      G.items.forEach(function (ik, idx) {
        var it = ITEMS[ik]; if (!it) return;
        var selKey = selItemIdx >= 0 ? G.items[selItemIdx] : null;
        var canComb = selKey && idx !== selItemIdx && !!combineItems(selKey, ik);
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'os-it' + (selItemIdx === idx ? ' sel' : '') + (canComb ? ' can-comb' : '') + (it.combo ? ' combo' : '') + (it.art ? ' art' : '');
        b.title = it.desc; b.dataset.idx = idx; b.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && !(e.target.closest && e.target.closest('.os-it > span:first-child'))) return; dragBind('item', idx, e); });   // 터치: 아이콘을 끌어서 장착, 글자 쪽은 목록 스크롤
        b.addEventListener('click', function () {
          if (dragSuppress) return;
          var now = Date.now();
          if (_itClick.idx === idx && now - _itClick.t < 450) { _itClick = { idx: -1, t: 0 }; return; }   // 더블클릭/더블탭: 아무 일도 안 함 (자동 장착 없음)
          _itClick = { idx: idx, t: now };
          selItemIdx = selItemIdx === idx ? -1 : idx;   // 한 번 누르면 선택 → 유닛을 누르면 장착
          renderAll();
          if (selItemIdx === idx) showSideTip(it.ico + ' ' + esc(it.name), esc(it.desc), '유닛을 눌러 장착 · 끌어다 놓아도 돼요' + itemRecipesHtml(ik));
        });
        b.innerHTML = '<span>' + it.ico + '</span><span>' + it.name + '<br><small>' + it.desc + '</small></span>';
        // 아이템은 끌어서 장착/합성만 (탭으로는 아무 일도 안 일어나게)
        itEl.appendChild(b);
      });
    }

    var hint = document.createElement('div'); hint.className = 'os-hint'; hint.textContent = '💡 아이템을 끌어서 유닛에 놓으면 장착, 아이템끼리 포개면 합성! 빼려면 유닛을 탭해서 🧲 버튼.'; itEl.appendChild(hint); var dx = document.createElement('button'); dx.type = 'button'; dx.className = 'os-abtn'; dx.id = 'btnItemDex'; dx.textContent = '📖 아이템 도감'; dx.style.cssText = 'min-height:28px;font-size:11px;width:100%'; dx.addEventListener('click', showItemDex); itEl.appendChild(dx);

    // 대기석
    var bnEl = document.getElementById('bench'); bnEl.innerHTML = '';
    G.bench.forEach(function (u, idx) {
      var slot = document.createElement('div');
      var cost = u && SUB_MAP[u.name] ? subjectCost(SUB_MAP[u.name]) : 1;
      var isSel = selUnit && selUnit.loc === 'bench' && selUnit.idx === idx;
      slot.className = 'os-slot' + (u ? ' filled c' + cost : '') + (isSel ? ' sel' : '');
      if (u) {
        var s = SUB_MAP[u.name] || { group: '' };
        slot.innerHTML = '<img class="os-spr" alt="" src="' + Sprites.url(u.name, s.group) + '"><div class="os-stars">' + '★'.repeat(u.star) + '</div><div class="os-uname">' + u.name + '</div><div class="os-ugrp">' + s.group + '</div>' + (u.items && u.items.length ? '<div class="os-uitem">' + u.items.map(function (k) { return ITEMS[k].ico; }).join('') + '</div>' : '');
      }
      slot.addEventListener('click', function () {
        if (fight) return;
        if (u) { selUnit = { loc: 'bench', idx: idx, id: u.id }; renderAll(); }
      });
      bnEl.appendChild(slot);
    });

    // 상점 5칸
    var doShopAnim = _shopRollAnim;
    _shopRollAnim = false;
    var shEl = document.getElementById('shop'); shEl.innerHTML = '';
    G.shop.forEach(function (sl0, i) {
      var s = SUB_MAP[sl0.name], c = s ? subjectCost(s) : 1;
      var own = 0, own1 = 0, own2 = 0; G.board.concat(G.bench).forEach(function (u) { if (u && u.name === sl0.name) { own++; var st0 = u.star || 1; if (st0 === 1) own1++; else if (st0 === 2) own2++; } });
      var merge3 = !sl0.bought && own1 >= 2 && own2 >= 2, merge = !sl0.bought && own1 >= 2, pair = !sl0.bought && own > 0;
      var card = document.createElement('button'); card.type = 'button';
      card.className = 'os-card c' + c + (sl0.bought ? ' bought' : '') + (merge3 ? ' merge merge3' : merge ? ' merge' : (pair ? ' pair' : '')) + (!sl0.bought && remainOf(sl0.name) <= 0 ? ' soldout' : '') + (!sl0.bought && G.gold < c ? ' poor' : '');
      if (doShopAnim) { card.classList.add('roll-in'); card.style.setProperty('--ri', i); }
      card.innerHTML = (merge3 ? '<span class="os-card-flag mg3">★★★ 3성!</span>' : merge ? '<span class="os-card-flag mg">★★ 합성!</span>' : (pair ? '<span class="os-card-flag ow">보유 ×' + own + '</span>' : '')) + (roleOf(sl0.name) ? '<span class="os-card-role">' + roleOf(sl0.name).ico + '<em>' + roleOf(sl0.name).sh + '</em></span>' : '') + '<div class="os-card-top"><span class="os-card-cost">💰 ' + c + '</span><span class="os-card-rem" title="풀에 남은 장수">×' + remainOf(sl0.name) + '</span></div>' +
        '<img class="os-spr os-spr-card" alt="" src="' + Sprites.url(sl0.name, s ? s.group : '교양') + '">' +
        '<div class="os-card-name">' + sl0.name + '</div>' +
        '<div class="os-card-tags">' + attrsOf(sl0.name).map(function (t) { var g = GROUP_META[t]; return '<span>' + (g ? g.ico : (t === 'AI' ? '🤖' : '')) + ' ' + t + '</span>'; }).join('') + '</div>';
      if (!sl0.bought) card.addEventListener('pointerdown', function (e) { dragBind('card', i, e); });
      (function (nm) {
        var lp = null;
        function showPrev() { G._prev = { id: -1, name: nm, star: 1, items: [] }; renderInfoPanel(); }
        function hidePrev() { if (G._prev) { G._prev = null; renderInfoPanel(); } }
        card.addEventListener('mouseenter', function (e) { if (e.pointerType === 'touch' || (DRAG && DRAG.moved)) return; showPrev(); });
        card.addEventListener('mouseleave', hidePrev);
        card.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') return; lp = setTimeout(function () { if (DRAG && DRAG.moved) return; dragSuppress = true; setTimeout(function () { dragSuppress = false; }, 400); showPrev(); setTimeout(hidePrev, 5000); }, 380); });
        ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) { card.addEventListener(ev, function () { if (ev !== 'pointermove' || (DRAG && DRAG.moved)) clearTimeout(lp); if (ev !== 'pointermove') clearTimeout(lp); }); });
      })(sl0.name);
      card.addEventListener('click', function () { buySlot(i); });
      shEl.appendChild(card);
    });

    // 선택 유닛 정보 & 확률
    renderInfoPanel();
    var odds = curOdds();
    document.getElementById('oddsBar').innerHTML = odds.map(function (p, idx) {
      return '<span class="os-odd" style="color:' + COST_COLS[idx + 1] + '">' + (idx + 1) + '코 ' + p + '%</span>';
    }).join('') + (G.luck ? '<span class="os-odd" title="증강 수강신청 운 적용 중 (레벨업해도 유지)">🍀×' + G.luck + '</span>' : '') + (G.freeRolls > 0 ? '<span class="os-odd" title="재수강 쿠폰: 무료 새로고침">🎟️×' + G.freeRolls + '</span>' : '') + (G.augList || []).map(function (k) { var a = AUGS.filter(function (x) { return x.k === k; })[0]; return a ? '<span class="os-odd os-agchip ' + AUG_TIER[a.t].c + '" title="' + a.name + ': ' + a.desc + '">' + a.ico + '</span>' : ''; }).join('');
  }

