  // ---- 몬스터가 떨어뜨리는 구슬: 눌러서 줍는다 (롤체 방식) ----
  function spawnOrbs(pos) {
    var n = Math.max(1, Math.min(4, pos.length)), orbs = [];
    for (var i = 0; i < n; i++) {
      var p = pos[i] || pos[0] || { gx: 3.5, gy: 2 }, r = rng(), o = { gx: p.gx, gy: p.gy };
      if (i === 0) { o.k = 'item'; o.v = rollItemKey(); }
      else if (r < 0.48) { o.k = 'gold'; o.v = 1 + randInt(3); }
      else if (r < 0.7) { o.k = 'item'; o.v = rollItemKey(); }
      else if (r < 0.80) { o.k = 'mag'; o.v = 1; }
      else if (r < 0.89) { o.k = 'reforge'; o.v = 1; }
      else { o.k = 'xp'; o.v = 2; }
      orbs.push(o);
    }
    if (G.sem >= 1 && G.round === 5) { var bp = pos[0] || { gx: 3.5, gy: 2 }; orbs.push({ gx: bp.gx, gy: bp.gy + 0.8, k: 'item', v: ARTIFACTS[randInt(ARTIFACTS.length)], big: true }); orbs.push({ gx: bp.gx + 0.9, gy: bp.gy + 0.6, k: rng() < 0.5 ? 'mag' : 'reforge', v: 1 }); }   // 스테이지 보스: 유물 구슬
    G.orbs = orbs;
    if (window.Sfx26) Sfx26.play('orbDrop');
    gToast('<b>✨ 구슬이 떨어졌어요!</b><br><small>빛나는 구슬을 눌러서 주워요 (전투 시작 전에 자동으로 모여요)</small>', 'ev', 6000);
  }
  function collectOrb(i, silent) {
    var o = (G.orbs || [])[i]; if (!o) return; G.orbs.splice(i, 1);
    (function () { var w = orbWorld(o); pickFx.push({ x: w.x, z: w.z, t: 0, k: o.k }); })();   // 줍는 순간 퍼지는 링 이펙트
    if (!silent && window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact('orb', { gx: o.gx, gy: o.gy });
    var msg;
    if (o.k === 'gold') { G.gold += o.v; msg = '💰 학점 +' + o.v; }
    else if (o.k === 'xp') { addXp(o.v); msg = '📈 경험치 +' + o.v; }
    else if (o.k === 'mag') { G.magnets = (G.magnets || 0) + 1; msg = '🧲 자석 제거기 +1'; }
    else if (o.k === 'reforge') { G.reforgers = (G.reforgers || 0) + 1; msg = '🔧 재조합기 +1'; }
    else if (G.items.length >= 10) { G.gold += 2; msg = '🎒 가방이 가득 차서 💰 +2'; }
    else { G.items.push(o.v); msg = (ITEMS[o.v] ? ITEMS[o.v].ico + ' ' + ITEMS[o.v].name : '아이템') + ' 획득!'; }
    gToast('<b>' + msg + '</b>', 'syn', 2200);
    if (window.Sfx26) Sfx26.play(o.k === 'item' || o.k === 'mag' ? 'equip' : 'buy');
    saveState(); renderAll();
  }
  function collectAllOrbs() { while (G && G.orbs && G.orbs.length) collectOrb(0, true); }
  function drawOrbs() {
    if (fight || !G || !G.orbs || !G.orbs.length) return;
    var t = performance.now() / 1000;
    G.orbs.forEach(function (o, i) {
      var q = proj(o.gx, o.gy), r = Math.max(9, q.w * 0.28) * (o.big ? 1.4 : 1), bob = Math.sin(t * 3 + i * 1.7) * 3, cy = q.y - r * 0.7 - bob;
      var col = o.k === 'gold' ? '#fbbf24' : o.k === 'xp' ? '#34d399' : o.k === 'mag' ? '#f43f5e' : '#60a5fa';
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 2, r * 0.8, r * 0.25, 0, 0, 6.283); ctx.fill();
      ctx.shadowColor = col; ctx.shadowBlur = 16 + Math.sin(t * 5 + i) * 6;
      var g = ctx.createRadialGradient(q.x - r * 0.3, cy - r * 0.3, r * 0.1, q.x, cy, r); g.addColorStop(0, '#fff'); g.addColorStop(0.45, col); g.addColorStop(1, 'rgba(0,0,0,.4)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, cy, r, 0, 6.283); ctx.fill(); ctx.restore();
    });
  }

  function endCombat(won, survivors) {
    hideResultOverlay();
    var wasFightRound = G.fightRound;
    if (fight && fight.away) retFx = { t: 0 };
    if (window.Sfx26) { Sfx26.setMode('prep', false); if (retFx) Sfx26.play('portal'); }
    fight = null;
    checkMerges(false);
    document.getElementById('fightOverlay').hidden = true;
    document.getElementById('btnAuto').disabled = false;
    document.getElementById('btnReroll').disabled = false;
    document.getElementById('btnFight').disabled = !!G.pvp;

    // 연필깎이 소모 & 스마트워치 패널티
    var watchCount = 0;
    G.board.forEach(function (u) {
      if (!u.items) return;
      u.items = u.items.filter(function (ik) {
        if (ik === 'watch') watchCount++;
        return ik !== 'sharpener';
      });
    });

    if (won) {
      G.wins++;
      G.streak = G.streak >= 0 ? G.streak + 1 : 1;
      if (G.streak === 3 || G.streak === 5 || G.streak === 7) {
        gToast('<b>🔥 ' + G.streak + '연승 돌파!</b><br><small>연승 보너스 +' + streakGold() + '학점</small>', 'syn', 3200);
        if (window.Sfx26) Sfx26.play(G.streak >= 5 ? 'merge3' : 'merge2');
      }
      if (isPveRd(G.sem, G.round)) { spawnOrbs(G._deadPos || []); } else if (Math.random() < 0.3) dropItem();
      G._deadPos = null;
      if (false) G.items.push(ARTIFACTS[randInt(ARTIFACTS.length)]);   // 스테이지 몬스터(보스) 처치 보상: 유물   // 몬스터 라운드는 확정 드랍, PvP 승리는 30%
    } else {
      G.losses++;
      G.streak = G.streak <= 0 ? G.streak - 1 : -1;
    }
    if (window.Arena3D && window.Arena3D.petReact) window.Arena3D.petReact(won ? 'win' : 'lose', { dur: 1.8 });
    G.gold += won ? 1 : 0;

    if (G.pvp) {   // 체력·라운드 진행은 서버가 결정. 결과만 보고하고 다음 라운드를 기다림
      G.fres = { round: wasFightRound, won: won, surv: survivors, pen: watchCount * 12 };
      saveState(); renderAll();
      pvpSendRes();
      return;
    }
    if (watchCount > 0) G.hp = Math.max(0, G.hp - 12 * watchCount);
    if (!won) { G.hp = Math.max(0, G.hp - ((G.sem < 2 ? 4 : 7) + survivors * (G.sem < 2 ? 2 : 3))); }

    if (G.hp <= 0) {
      G.finished = true; saveState(); renderAll();
      showEndModal(false);
      return;
    }

    // 다음 라운드 / 학기 진행
    if (G.round < lastK(G.sem)) {
      G.round++;
    } else if (G.sem < 5) {
      G.sem++; G.round = 0;
    } else {
      G.finished = true; saveState(); renderAll();
      showEndModal(true);
      return;
    }
    startRoundEconomy();
    saveState(); renderAll();
    if (G.sem >= 1 && G.round === 3) { G.carDone = false; G.carRd = gidx(G.sem, G.round); startDepartToCarousel(startCarousel); } else maybeAugment();   // 스테이지 중간 둥글게 둥글게
  }


  // ---- 알림 토스트 (친구 3성 알림 · 이벤트 · 시너지 단계 상승) ----
  function isLandscapePhone() { return !!(window.matchMedia && matchMedia('(orientation:landscape) and (max-height:560px)').matches); }
  function gToast(html, cls, ms) {
    var box = document.getElementById('feedBox');
    if (!box) { box = document.createElement('div'); box.id = 'feedBox'; document.body.appendChild(box); }
    Array.prototype.slice.call(box.children).forEach(function (c) { if (c.innerHTML === html) c.remove(); });   // 같은 알림은 하나만
    var el = document.createElement('div'); el.className = 'os-feed ' + (cls || ''); el.innerHTML = html; box.appendChild(el);
    while (box.children.length > 5) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 500); }, ms || 5000);
  }
  // ---- 이벤트 라운드: 스테이지의 2·5번째 판에 시드로 정해져서 모두 똑같이 적용 ----
  var EVENTS = [
    { k: 'quiz', ico: '📝', name: '쪽지시험', desc: '정답을 맞혔다! 골드 +4' },
    { k: 'lunch', ico: '🍱', name: '급식 맛있는 날', desc: '이번 전투 모두 체력 +25%' },
    { k: 'drink', ico: '⚡', name: '에너지 드링크', desc: '이번 전투 모두 공속 +25%' },
    { k: 'sports', ico: '🥊', name: '체육대회', desc: '이번 전투 모두 공격 +25%' },
    { k: 'night', ico: '📖', name: '야간자율학습', desc: '경험치 +6' },
    { k: 'visit', ico: '🎁', name: '선생님 순시', desc: '아이템 1개 지급' }
  ];
  function eventFor(sem, k) {
    if (!G || sem < 1 || (k !== 1 && k !== 4)) return null;
    return EVENTS[hashSeed(G.seed || 1, gidx(sem, k), 77, 5) % EVENTS.length];
  }

  function startRoundEconomy() {
    G.soloLeft = null; G.soloTotal = 0; G.prepTotal = 0;
    var streakBonus = streakGold(), intr = interestOf();
    G.gold += 5 + intr + streakBonus; addXp(3);
    showIncome(5, intr, streakBonus, G.streak || 0);
    var comN = (calcSynergies(G.board).grpCounts['공통'] || 0);
    var comGold = comN >= 6 ? 4 : comN >= 4 ? 2 : comN >= 2 ? 1 : 0;
    if (comGold > 0) { G.gold += comGold; gToast('<b>📘 공통과목 보너스 +' + comGold + '학점!</b><br><small>공통 ' + comN + '명 배치 보상</small>', 'syn', 3500); }
    G.event = eventFor(G.sem, G.round);
    if (G.event) {
      if (G.event.k === 'quiz') G.gold += 4; else if (G.event.k === 'night') addXp(6); else if (G.event.k === 'visit') dropItem();
      gToast('<b>' + G.event.ico + ' 이벤트 · ' + G.event.name + '</b><br><small>' + G.event.desc + '</small>', 'ev', 6500);
    }
    if (!G.locked) rollShopSlots(); else G.locked = false;
  }

  // ---- 증강 (학기 첫 라운드마다 3택1 · 포기 시 +6학점) ----
  function maybeAugment() {
    var idx = gidx(G.sem, G.round);
    if (AUG_ROUNDS.indexOf(idx) < 0 || (G.augDone || []).indexOf(idx) >= 0 || fight) return;
    G.augDone.push(idx);
    saveState();
    openAugModal(AUG_ROUNDS.indexOf(idx), true);
  }
  function openAugModal(n, real) {
    var m = document.getElementById('modal'), rerolled = false;
    function build(pick) {
      var btns = [];
      if (!rerolled) {
        btns.push({ label: '🎲 다시 뽑기 (1회)', fn: function () {
          rerolled = true;
          var seen = (G.augList || []).concat(pick.map(function (a) { return a.k; }));
          var np = augPick(n, seen);
          if (!np || !np.length) np = augPick(n, G.augList || []);
          if (window.Sfx26) Sfx26.play('reroll');
          build(np);
        } });
      }
      btns.push({ label: '🚪 포기하고 💰+6', fn: function () { G.gold += 6; m.dataset.aug = ''; saveState(); renderAll(); } });
      showModal('✨ 증강 선택 (' + (n + 1) + '/' + AUG_ROUNDS.length + ')', real ? '이번 학기 한 번만! 하나를 골라 영구 강화해요' : '테스트: 원하는 증강을 골라 바로 적용해 보세요', '<div class="os-aug" id="augBox"></div>', btns);
      var box = document.getElementById('augBox');
      pick.forEach(function (ag) {
        var tr = AUG_TIER[ag.t];
        var b = document.createElement('button'); b.type = 'button'; b.className = 'os-augc ' + tr.c;
        b.innerHTML = '<em>' + tr.n + '</em><i class="aug-orb"><big>' + ag.ico + '</big></i><b>' + ag.name + '</b><small>' + ag.desc + '</small>';
        b.addEventListener('click', function () { ag.fn(); augChosen(ag); if (window.Sfx26) Sfx26.play('augPick'); m.hidden = true; m.dataset.aug = ''; m.classList.remove('aug-open'); if (real) saveState(); renderAll(); gToast('<b>' + ag.ico + ' ' + ag.name + '</b> 획득!', 'syn', 2200); });
        box.appendChild(b);
      });
      m.dataset.aug = pick[0].k;
      // 등장 연출: 모달이 튀어나오고, 카드가 하나씩 뒤집히며 공개 (희귀할수록 늦게 · 크게)
      m.classList.add('aug-modal'); m.classList.remove('aug-open'); void m.offsetWidth; m.classList.add('aug-open');
      var cards = box.children, top = 1, wait = 0.45;
      for (var ci = 0; ci < cards.length; ci++) { top = Math.max(top, pick[ci].t); }
      pick.forEach(function (ag, ci) {
        var d = wait + ci * 0.28 + (ag.t - 1) * 0.12; cards[ci].style.animationDelay = d + 's';
        cards[ci].style.pointerEvents = 'none'; setTimeout(function () { cards[ci].style.pointerEvents = ''; }, (d + 0.6) * 1000);
        setTimeout(function () { cards[ci].classList.add('aug-shown'); }, (d + 0.8) * 1000);   // 등장 연출이 끝나면 카드를 '표시 고정' (fill-mode: backwards 라 끝난 뒤 opacity:0 으로 돌아가 사라지던 문제 방지)
        if (window.Sfx26) setTimeout(function () { try { Sfx26.play(ag.t === 3 ? 'merge3' : ag.t === 2 ? 'merge2' : 'buy'); } catch (e) {} }, (d + 0.25) * 1000);
      });
      // 골드·프리즘은 공개되는 순간 '그 카드'에서 빛이 터짐 (링·불꽃·빛기둥 + 카드 펄스)
      pick.forEach(function (ag, ci) {
        if (ag.t < 2) return;
        var d = wait + ci * 0.28 + (ag.t - 1) * 0.12 + 0.42, card = cards[ci], big = ag.t === 3;
        var fx = document.createElement('div'); fx.className = 'aug-fx'; fx.style.left = (card.offsetLeft + card.offsetWidth / 2) + 'px'; fx.style.top = (card.offsetTop + card.offsetHeight / 2 - 20) + 'px';
        fx.style.setProperty('--d', d + 's'); fx.style.setProperty('--c', big ? '#d9a8ff' : '#ffd23f');
        var h = '<i class="aug-ring"></i>' + (big ? '<i class="aug-ring r2"></i><i class="aug-beam"></i>' : '');
        var n = big ? 26 : 12, cols = ['#ff7ad9', '#7ad7ff', '#ffe27a', '#a6ff9e', '#fff'];
        for (var q = 0; q < n; q++) { var ang = Math.random() * 6.283, dist = (big ? 110 : 80) + Math.random() * (big ? 120 : 60); h += '<i class="aug-spark" style="--x:' + Math.round(Math.cos(ang) * dist) + 'px;--y:' + Math.round(Math.sin(ang) * dist) + 'px;' + (big ? '--c:' + cols[q % cols.length] + ';' : '') + 'animation-delay:calc(var(--d) + ' + (Math.random() * 0.12).toFixed(2) + 's)"></i>'; }
        fx.innerHTML = h; box.appendChild(fx);
        setTimeout(function () { card.classList.add('aug-hit'); }, d * 1000);
        setTimeout(function () { fx.remove(); card.classList.remove('aug-hit'); }, (d + 1.6) * 1000);
      });
    }
    build(augPick(n, G.augList || []));
  }
  function closeAugForced() {
    var m = document.getElementById('modal');
    if (m && m.dataset.aug && !m.hidden) { var first = m.querySelector('.os-augc'); if (first) first.click(); }
  }

