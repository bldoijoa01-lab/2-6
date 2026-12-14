  // ---- 실시간 대전 (서버는 타이머·상대·체력만 관리, 전투는 각자 같은 시드로 계산) ----
  var pvp = { timer: null, ui: null, busy: false, lastAt: 0 };
  function pvpStart() {
    pvpStop(); G.pvp = true;
    pvp.timer = setInterval(pvpPoll, 1200); pvp.ui = setInterval(pvpUi, 250); roomApi({ op: 'legend', code: G.room, l: myLegend() }); pvpPoll();
  }
  function pvpStop() { stopPeek(); if (pvp.timer) clearInterval(pvp.timer); if (pvp.ui) clearInterval(pvp.ui); pvp.timer = pvp.ui = null; pvp.busy = false; document.getElementById('pillTimer').hidden = true; document.getElementById('rankPanel').hidden = true; var rs0 = document.getElementById('rankStrip'); if (rs0) rs0.hidden = true; }
  function pvpBody() {
    var r = G.rs;
    if (r && r.phase === 'fight' && G.fres && G.fres.round === r.round) return { op: 'fres', code: G.room, round: G.fres.round, won: G.fres.won, surv: G.fres.surv, pen: G.fres.pen };
    if (r && r.phase === 'prep' && !G.out && !fight) return { op: G.ready ? 'ready' : 'board', code: G.room, board: snapshotBoard(), bench: G.bench.filter(Boolean).map(function (u) { return { name: u.name, star: u.star }; }), gold: G.gold | 0, lv: lvOf(), augs: (G.augList || []).slice(0, 4) };
    return { op: 'get', code: G.room };
  }
  function pvpPoll() {
    if (!G || !G.pvp || G.pvpOver || pvp.busy) return;
    var now = Date.now();
    if (document.hidden && now - (pvp.lastAt || 0) < 3500) return;
    pvp.lastAt = now;
    pvp.busy = true;
    roomApi(pvpBody()).then(function (j) {
      pvp.busy = false;
      if (!G || !G.pvp) return;
      if (j && j.room) pvpApply(j.room);
      else if (j && (j.error === 'no_room' || j.error === 'not_member')) { pvpStop(); G.pvpOver = true; showHome(); homeMsg('방이 사라졌어요.'); }
    });
  }
  function pvpSendRes() { pvpPoll(); }

  function handleFeed(r) {
    if (!r.feed) return;
    var mx = 0; r.feed.forEach(function (f) { if (f.id > mx) mx = f.id; });
    if (G.feedSeen == null) { G.feedSeen = mx; return; }   // 처음 들어왔을 때 옛 알림은 건너뜀
    r.feed.forEach(function (f) {
      if (f.id <= G.feedSeen) return;
      if (f.n === G.me) return;
      var big = f.star === 3;
      gToast(big ? '⭐⭐⭐ <b>' + esc(f.name) + '</b> 님이 <b>' + esc(f.unit) + '</b> 3성 완성!!' : '🔥 <b>' + esc(f.name) + '</b> 님이 ' + f.cost + '코스트 <b>' + esc(f.unit) + '</b> ★2 완성', big ? 'feat3' : 'feat2', big ? 7000 : 5000);
      if (window.Sfx26) Sfx26.play(big ? 'merge3' : 'merge2');
    });
    G.feedSeen = Math.max(G.feedSeen, mx);
  }
  function roundSummary(r) {   // 지난 라운드에서 누가 누구를 이겼는지
    var last = r.last || []; if (!last.length) return;
    var nm = {}; r.players.forEach(function (p) { nm[p.n] = p.name; });
    var rows = last.filter(function (x) { return x.won && x.opp; }).map(function (x) { var op = last.filter(function (y) { return y.n === x.opp; })[0]; return '<div><b>' + esc(x.name) + '</b> ⚔ ' + esc(nm[x.opp] || '?') + (op ? ' <small>(남은 ❤' + op.hp + ')</small>' : '') + '</div>'; });
    if (rows.length) gToast('<b>📣 지난 라운드 결과</b><br><small>' + rows.slice(0, 5).join('') + '</small>', 'sum', 7000);
  }
  function pvpApply(r) {
    if (fight && fight.specNames && !G.spec && (r.phase !== 'fight' || r.round !== fight.watchRound)) { stopWatch(); }
    if (r.taken && !G.poolPending) G.taken = r.taken;
    handleFeed(r);
    G.rs = r; G.pvpRound = r.round; G.phaseEndLocal = r.phaseEnd - (r.now - Date.now());
    if (r.me) G.hp = r.me.hp;
    renderRank(r);
    if (r.status === 'over') { pvpFinish(r, true); return; }
    if (r.me && !r.me.alive) { if (!G.out) { G.out = true; G.finished = true; renderAll(); pvpFinish(r, false); } return; }
    if (r.round > G.pvpApplied) {   // 새 라운드 시작: 수입·상점·증강
      G.pvpApplied = r.round; var dd = decIdx(r.round); G.sem = dd.sem; G.round = dd.k;
      G.ready = false; G.fres = null; G.fightRound = -1;
      if (r.round > 0) roundSummary(r);
      startRoundEconomy(); saveState(); renderAll();
      if (r.carR === r.round && r.round > 0) { G.carDone = false; G.carRd = r.round; startDepartToCarousel(startCarousel); } else maybeAugment();   // 스테이지 중간 둥글게 둥글게
    }
    if (r.phase === 'fight' && !fight && G.fightRound !== r.round && !G.fres) {
      G.fightRound = r.round; closeAugForced();
      var o = r.opp || { n: 0 }; G.oppExtra = o.n ? { bench: o.bench || [], gold: o.gold | 0 } : null;
      if (!G.board.length && !o.n) autoDeploy();
      startCombat(o.n ? { n: o.n, name: o.name, board: o.board, myBoard: r.myBoard } : { n: 0 });
    }
    if (r.phase === 'prep') { var b = document.getElementById('btnFight'); b.disabled = !!G.ready || !!fight; b.textContent = G.ready ? '⏳ 다른 친구 기다리는 중' : '✅ 준비 완료'; }
    else if (!fight) { document.getElementById('btnFight').textContent = (G.fres && r.fw != null) ? '⏳ ' + r.fw + '명 전투 중' : '⚔️ 전투 중'; }
    waitBanner(r);
  }
  function waitBanner(r) {   // 내 전투가 먼저 끝났을 때: 아직 진행 중인 친구가 있다고 알려줌
    var el = document.getElementById('waitBanner');
    var on = G && G.pvp && !fight && !G.out && !G.finished && r && r.phase === 'fight' && G.fres && G.fres.round === r.round && r.fw > 0;
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'waitBanner'; el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:55;padding:8px 14px;background:rgba(15,23,42,.92);border:2px solid #fbbf24;border-radius:10px;color:#fde68a;font:800 14px system-ui,sans-serif;text-align:center;pointer-events:none;max-width:92vw'; document.body.appendChild(el); }
    el.hidden = false; el.innerHTML = '⏳ 아직 전투가 진행 중이에요<br><small style="font-weight:600;color:#e5e7eb">' + r.fw + '명이 싸우는 중 · 끝나면 바로 다음 라운드예요 (순위의 이름을 누르면 구경해요)</small>';
  }
  function pvpUi() {
    if (!G || !G.pvp || !G.rs) return;
    var r = G.rs, pill = document.getElementById('pillTimer'), left = Math.max(0, Math.ceil((G.phaseEndLocal - Date.now()) / 1000));
    pill.hidden = false;
    document.getElementById('timerPh').textContent = r.phase === 'prep' ? '🛒' : '⚔️';
    document.getElementById('hudTimer').textContent = r.status === 'over' ? '-' : left;
    pill.classList.toggle('calm', left > 10 || r.phase !== 'prep');
    if (r.phase === 'prep' && !G.ready && !G.out && Date.now() >= G.phaseEndLocal - 300) {
      if (!G.board.length) autoDeploy();
      G.ready = true; pvpPoll();
    }
  }
  function renderRank(r) {
    var rp = document.getElementById('rankPanel'), el = document.getElementById('pvpRank'); rp.hidden = false;
    var oppN = r.opp && r.opp.n;
    var list = r.players.slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp); });
    var rs = document.getElementById('rankStrip');
    if (rs && !G.spec) { rs.hidden = true; rs.innerHTML = list.map(function (p, i) { return '<div class="rs-i' + (p.n === G.me ? ' me' : '') + (p.n === oppN ? ' foe' : '') + (p.alive ? '' : ' dead') + '" data-n="' + p.n + '"><i style="width:' + Math.max(0, p.hp) + '%"></i><b>' + (i + 1) + '</b><span>' + esc(p.name) + '</span><em>' + (p.alive ? p.hp : '✖') + '</em></div>'; }).join(''); placeStrip(); }
    var rkHtml = list.map(function (p, i) {   // 롤체식 우측 로스터: 순위 · 레전드 · 이름 · HP바 · 상대 표시(⚔)
      var hpv = Math.max(0, p.hp | 0), tone = hpv > 60 ? 'hi' : hpv > 30 ? 'mid' : 'lo';
      return '<div class="os-rk-i' + (p.n === G.me ? ' me' : ' visit') + (p.n === oppN ? ' foe' : '') + (p.alive ? '' : ' dead') + (G.peek && G.peek.n === p.n ? ' peeking' : '') + '" data-n="' + p.n + '">' +
        '<span class="rk-pos">' + (i + 1) + '</span><span class="rk-pt"><img class="px-pet-s" alt="" src="' + petUrl(p.lg | 0) + '">' + (p.n === oppN ? '<u class="rk-vs">⚔</u>' : '') + '</span>' +
        '<span class="rk-mid"><b class="rk-nm">' + esc(p.name) + (r.phase === 'prep' && p.ready ? ' <small>✔</small>' : '') + '</b><span class="rk-bar ' + tone + '"><i style="width:' + Math.min(100, hpv) + '%"></i></span></span>' +
        (p.alive && (p.st | 0) >= 2 ? '<u class="rk-st w" title="연승">🔥' + p.st + '</u>' : p.alive && (p.st | 0) <= -2 ? '<u class="rk-st l" title="연패">❄' + (-p.st) + '</u>' : '') + '<span class="rk-hp">' + (p.alive ? hpv : '✖') + '</span>' + (p.em >= 0 ? '<u class="os-emo-show rk-emo">' + EMO_ICONS[p.em] + '</u>' : '') + '</div>';
    }).join('');
    if (el._rk !== rkHtml) { el._rk = rkHtml; el.innerHTML = rkHtml; }   // 같으면 다시 안 그림(클릭 도중 요소 교체 방지)
  }
  function standHtml(r) {
    var st = r.standings || r.players.slice().sort(function (a, b) { return (b.alive - a.alive) || (b.hp - a.hp); }).map(function (p, i) { return { rank: i + 1, n: p.n, name: p.name, hp: p.hp, alive: p.alive }; });
    return st.map(function (p) { return '<div style="display:flex;justify-content:space-between;padding:4px 0;' + (p.n === G.me ? 'color:#0369a1;font-weight:900' : '') + '"><span>' + (p.rank === 1 ? '👑' : p.rank + '위') + ' ' + esc(p.name) + '</span><b>' + (p.alive ? '❤️ ' + p.hp : '탈락') + '</b></div>'; }).join('');
  }

  function awardsHtml(st) {
    function top(key) { var b = null; st.forEach(function (p) { if ((p[key] | 0) > 0 && (!b || p[key] > b[key])) b = p; }); return b; }
    var A = [['🔥 최다 연승', top('ms'), '연승', 'ms'], ['⚔ 최다 승리', top('wins'), '승', 'wins'], ['⭐ 3성 장인', top('ft'), '번', 'ft']].filter(function (a) { return a[1]; });
    if (!A.length) return '';
    return '<div style="margin-top:10px;padding-top:8px;border-top:2px dashed #cbd5e1"><b>🏅 오늘의 어워드</b>' + A.map(function (a) { return '<div style="padding:2px 0">' + a[0] + ' — <b>' + esc(a[1].name) + '</b> (' + a[1][a[3]] + a[2] + ')</div>'; }).join('') + '</div>';
  }
  function pvpFinish(r, over) {
    var st = r.standings || [], mine = st.filter(function (x) { return x.n === G.me; })[0];
    if (over) {
      if (G.pvpOver) return; G.pvpOver = true; G.finished = true; pvpStop(); document.getElementById('pillTimer').hidden = true;
      var champ = mine && mine.rank === 1;
      showModal(champ ? '🏆 우승!' : '🏁 게임 종료', mine ? '최종 ' + mine.rank + '위 / ' + st.length + '명' : '', standHtml(r) + awardsHtml(st), [{ label: '🏠 방 화면으로', pri: true, fn: function () { showStart(); } }]);
    } else {
      showModal('💥 탈락!', '남은 친구들의 결과를 지켜볼 수 있어요', standHtml(r), [{ label: '👀 관전', pri: true }, { label: '🏠 방 화면으로', fn: function () { pvpStop(); G.pvpOver = true; showStart(); } }]);
    }
  }

  // ---- 리틀 레전드 · 친구 판 놀러가기 · 이모트 ----
  var EMO_ICONS = ['❤', '⭐', '💥', '🔥', '💤', '❓'], EMO_TIPS = ['좋아요', '굿!', '헉!', '불타오른다', '졸려', '??'];
  var petUrls = {};
  function petUrl(i) { return petUrls[i] || (petUrls[i] = Icons.pet(i).toDataURL()); }
  function myLegend() { var v = 0; try { v = Number(localStorage.getItem('tft_legend')) || 0; } catch (e) {} return Math.max(0, Math.min(5, v)); }
  function setLegend(i) { try { localStorage.setItem('tft_legend', String(i)); } catch (e) {} document.getElementById('petImg').src = petUrl(i); if (G && G.pvp && G.room) roomApi({ op: 'legend', code: G.room, l: i }); }
  function drawPet(i, x, y, size, name) {
    var bob = Math.round(Math.sin(performance.now() / 260 + x) * 1.5);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = 'rgba(20,20,50,.25)'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.4, size * 0.12, 0, 0, 6.283); ctx.fill();
    ctx.drawImage(Icons.pet(i), Math.round(x - size / 2), Math.round(y - size + bob), size, size);
    if (name) { ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; var tw = ctx.measureText(name).width + 8; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.round(x - tw / 2), Math.round(y + 2), Math.round(tw), 13); ctx.fillStyle = '#1e2a55'; ctx.fillText(name, x, y + 9); }
  }
  var peekTimer = null;
  function stopPeek() {
    if (peekTimer) { clearInterval(peekTimer); peekTimer = null; }
    if (selUnit && selUnit.loc === 'peek') { selUnit = null; var us3 = document.getElementById('unitSideTip'); if (us3) us3.remove(); }
    if (G && G.peek) { G.peek = null; if (G.pvp && G.room) roomApi({ op: 'unpeek', code: G.room }); }
    if (!fight) document.getElementById('fightOverlay').hidden = true;
    document.getElementById('fightOverlay').classList.remove('peek'); selUnit = null;
  }
  function peekPlayer(n) {
    if (!G || !G.pvp || n === G.me || G.pvpOver) return;
    if (fight && fight.specNames) { if (G.watchN === n) { stopWatch(); renderAll(); } else { stopWatch(); peekPlayer(n); } return; }
    if (fight) return;
    if (G.rs && G.rs.phase === 'fight' && ((G.fres && G.fres.round === G.rs.round) || G.out)) { stopPeek(); watchFight(n); return; }
    if (G.peek && G.peek.n === n) { stopPeek(); renderAll(); return; }
    function fetchPeek() { roomApi({ op: 'peek', code: G.room, n: n }).then(function (j) {
      if (!j || !j.peek || fight) return; var _pk = G.peek && G.peek.n === j.peek.n ? JSON.stringify(G.peek.board) : null; G.peek = j.peek; G.peek.gold = G.peek.gold | 0; if (_pk !== JSON.stringify(G.peek.board)) renderAll();   // 판이 바뀌었을 때만 시너지/정보 패널 갱신
      var ov = document.getElementById('fightOverlay'); ov.hidden = false; ov.classList.add('peek');
      document.getElementById('fightLabel').textContent = '👀 ' + j.peek.name + ' 님의 판 구경 중 · ❤ ' + (j.peek.hp | 0) + ' · 💰 ' + (j.peek.gold | 0) + ' — 눌러서 돌아가기';
    }); }
    if (peekTimer) clearInterval(peekTimer);
    fetchPeek(); peekTimer = setInterval(fetchPeek, 1500);
  }
  document.getElementById('fightOverlay').addEventListener('click', function () { if (G && !G.spec && fight && fight.specNames) { stopWatch(); renderAll(); return; } if (G && G.peek && !G.spec) { stopPeek(); renderAll(); } });
  document.getElementById('rankStrip').addEventListener('click', function (e) { var r = e.target.closest ? e.target.closest('.rs-i') : null; if (r && r.dataset.n && G && G.pvp && Number(r.dataset.n) !== G.me) peekPlayer(Number(r.dataset.n)); });
  document.getElementById('pvpRank').addEventListener('click', function (e) { var r = e.target.closest ? e.target.closest('.os-rk-i') : null; if (r && r.dataset.n) { if (G && G.spec) specFocus(Number(r.dataset.n)); else peekPlayer(Number(r.dataset.n)); } });
  (function buildEmoRow() {
    var row = document.getElementById('emoRow'); if (!row) return;
    EMO_ICONS.forEach(function (ic, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-emo-b'; b.title = EMO_TIPS[k]; b.textContent = ic;
      b.addEventListener('click', function () { if (G && G.pvp && G.room) roomApi({ op: 'emote', code: G.room, k: k }).then(function (j) { if (j && j.room) { G.rs = j.room; renderRank(j.room); } }); });
      row.appendChild(b);
    });
  })();
  document.getElementById('petImg').src = petUrl(myLegend());
  document.getElementById('btnPet').addEventListener('click', function () {
    showModal('🐾 리틀 레전드 고르기', '내 판을 지키고, 친구 판에 놀러 갈 때 같이 가는 친구예요', '<div class="os-aug" id="petBox"></div>', [{ label: '닫기' }]);
    var box = document.getElementById('petBox'), m = document.getElementById('modal');
    Icons.petNames.forEach(function (nm, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-augc' + (i === myLegend() ? ' sel' : '');
      b.innerHTML = '<img class="px-pet-l" alt="" src="' + petUrl(i) + '"><b>' + nm + '</b>';
      b.addEventListener('click', function () { setLegend(i); m.hidden = true; });
      box.appendChild(b);
    });
  });
  document.getElementById('btnXp').addEventListener('click', buyXp);

  // ---- 버튼 이벤트 ----
  var btnTod = document.getElementById('btnTod');
  if (btnTod) {
    var syncTod = function () { var on = todOn(); btnTod.title = on ? '시간대 변화 켜짐 (누르면 낮 고정)' : '낮 고정 (누르면 시간대 변화)'; };
    syncTod();
    btnTod.addEventListener('click', function () { try { localStorage.setItem('tftTod', todOn() ? 'off' : 'on'); } catch (e) {} syncTod(); });
  }
  var btnSpeed = document.getElementById('btnSpeed');
  if (btnSpeed) {
    btnSpeed.addEventListener('click', function () {
      if (G && G.pvp) return;
      speedMul = speedMul === 1 ? 2 : 1;
      this.textContent = '⚡ ' + speedMul + '×';
      this.classList.toggle('on', speedMul > 1);
      if (window.Sfx26) Sfx26.play('buy');
    });
  }
  var btnMute = document.getElementById('btnMute');
  if (btnMute && window.Sfx26) {
    var syncMuteBtn = function () {
      var md = Sfx26.mode ? Sfx26.mode() : (Sfx26.isMuted() ? 2 : 0);
      btnMute.textContent = md === 2 ? '🔇' : md === 1 ? '🔈' : '🔊';
      btnMute.title = (md === 2 ? '전체 음소거 (누르면 켜기)' : md === 1 ? '효과음만 켜짐 (배경음 끔)' : '배경음+효과음 켜짐') + ' (우클릭/길게: 볼륨·진동)';
    };
    syncMuteBtn();
    var volSkipClick = false, volHoldT = 0;
    function toggleVolPop() {
      var old = document.getElementById('volPop');
      if (old) { old.remove(); return; }
      var vs = Sfx26.getVols ? Sfx26.getVols() : { bgm: 1, sfx: 1 };
      var hap = Sfx26.getHaptic ? Sfx26.getHaptic() : true;
      var pop = document.createElement('div');
      pop.id = 'volPop'; pop.className = 'os-vol-pop';
      pop.innerHTML =
        '<label>🎵 BGM <input id="volBgm" type="range" min="0" max="100" value="' + Math.round(vs.bgm * 100) + '"></label>' +
        '<label>🔊 효과음 <input id="volSfx" type="range" min="0" max="100" value="' + Math.round(vs.sfx * 100) + '"></label>' +
        '<label class="vhap"><input id="volHap" type="checkbox"' + (hap ? ' checked' : '') + '> 📳 진동(햅틱)</label>';
      document.body.appendChild(pop);
      var rc = btnMute.getBoundingClientRect();
      pop.style.top = Math.round(rc.bottom + 6) + 'px';
      pop.style.right = Math.max(8, Math.round(window.innerWidth - rc.right)) + 'px';
      pop.querySelector('#volBgm').addEventListener('input', function () { if (Sfx26.setBgmVol) Sfx26.setBgmVol(this.value / 100); });
      pop.querySelector('#volSfx').addEventListener('input', function () { if (Sfx26.setSfxVol) Sfx26.setSfxVol(this.value / 100); });
      pop.querySelector('#volHap').addEventListener('change', function () { if (Sfx26.setHaptic) Sfx26.setHaptic(this.checked); });
      setTimeout(function () {
        document.addEventListener('pointerdown', function onOut(ev) {
          if (!pop.isConnected) { document.removeEventListener('pointerdown', onOut); return; }
          if (!pop.contains(ev.target) && ev.target !== btnMute) { pop.remove(); document.removeEventListener('pointerdown', onOut); }
        });
      }, 0);
    }
    btnMute.addEventListener('contextmenu', function (e) { e.preventDefault(); toggleVolPop(); });
    btnMute.addEventListener('pointerdown', function (e) {
      if (e.button === 2) return;
      volSkipClick = false;
      clearTimeout(volHoldT);
      volHoldT = setTimeout(function () { volSkipClick = true; toggleVolPop(); }, 450);
    });
    btnMute.addEventListener('pointerup', function () { clearTimeout(volHoldT); });
    btnMute.addEventListener('pointercancel', function () { clearTimeout(volHoldT); });
    btnMute.addEventListener('click', function () {
      if (volSkipClick) { volSkipClick = false; return; }
      var m = Sfx26.toggle();
      syncMuteBtn();
      if (!m) Sfx26.play('buy');
    });
  }
  if ('ontouchstart' in window) { var ih = document.querySelector('.os-left .os-panel-h:nth-of-type(2) small'); if (ih) ih.textContent = '아이콘을 끌어요'; }
  [['.os-pill.hp', '❤️ 내신 체력', '0이 되면 탈락해요. 지면 상대 생존 유닛 수만큼 더 깎여요.'], ['.os-pill.pop', '👥 필드 인원', '필드에 낼 수 있는 과목 수예요. 레벨이 오르면 늘어나요.'], ['.sh-gold', '💰 학점(골드)', '10골드마다 이자 +1 (최대 5). 연승·연패 보너스도 받아요.'], ['#oddsBar', '🎲 상점 확률', '내 레벨에서 1~5코스트 과목이 나올 확률이에요. 레벨이 오르면 비싼 과목이 잘 나와요.'], ['.sh-lv', '📈 레벨 / 경험치', '경험치를 사거나 매 라운드 +3 얻으면 레벨업해요. 레벨이 높을수록 필드 인원이 늘어요.'], ['#pillTimer', '⏱️ 남은 시간', '준비 시간이 끝나면 자동으로 전투가 시작돼요.']].forEach(function (h) {
    var el = document.querySelector(h[0]); if (el) { el.addEventListener('click', function () { gToast('<b>' + h[1] + '</b><br><small>' + h[2] + '</small>', '', 4500); }); el.style.cursor = 'help'; }
  });
  document.getElementById('btnSynDex').addEventListener('click', showSynDex);
  document.getElementById('btnReroll').addEventListener('click', function () {
    if (G.finished || (G.gold < 2 && !(G.freeRolls > 0))) return;
    if (G.freeRolls > 0) G.freeRolls--; else G.gold -= 2;
    rollShopSlots(); if (window.Sfx26) Sfx26.play('reroll'); saveState(); renderAll();
  });
  var hoverT = null;   // 마우스가 올라간 유닛 칸 (E 판매 · W 이동용)
  document.addEventListener('mousemove', function (e) {
    if (!G || car || DRAG) return;
    if (e.target !== cv) { hoverT = null; return; }   // 상점·패널 등 UI 위에서는 뒤에 가려진 유닛을 잡지 않음
    try { var t = targetAt(e); hoverT = t && unitAt(t) ? t : null; } catch (_) { hoverT = null; }
  });
  window.__tftHover = function () { return hoverT; };   // 점검용
  function hotUnitT() {   // 마우스 아래 유닛 → 없으면 선택된 유닛
    if (hoverT && unitAt(hoverT)) return hoverT;
    syncSel();
    if (selUnit) return selUnit.loc === 'board' ? { loc: 'board', r: selUnit.r, c: selUnit.c, idx: selUnit.idx } : { loc: 'bench', idx: selUnit.idx };
    return null;
  }
  window.addEventListener('keydown', function (e) {   // 롤체 단축키: D 리롤 · F 경험치 · E 판매 · W 이동 · 1~5 상점 구매 (+ R 리롤 · L 잠금 · Esc 선택 해제)
    if (!G || e.ctrlKey || e.metaKey || e.altKey || car || !document.getElementById('home').hidden || !document.getElementById('modal').hidden) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var k = (e.key || '').toLowerCase(), cd = e.code || '';
    if (k === 'escape') { if (selUnit) { selUnit = null; renderAll(); } return; }
    if (e.repeat && !/^Digit/.test(cd)) return;
    var dg = /^Digit([1-5])$/.exec(cd);
    if (dg) { buySlot(Number(dg[1]) - 1); e.preventDefault(); return; }
    if (k === 'd' || k === 'ㅇ' || k === 'r' || k === 'ㄱ') { if (!fight) document.getElementById('btnReroll').click(); }
    else if (k === 'f' || k === 'ㄹ') { var bx = document.getElementById('btnXp'); if (bx && !bx.disabled) bx.click(); }
    else if (k === 'l' || k === 'ㅣ') document.getElementById('btnLock').click();
    else if (k === 'e' || k === 'ㄷ') {
      var ht = hoverT && unitAt(hoverT) ? hoverT : null;
      if (!ht) { sellSelected(); return; }
      var hu = unitAt(ht);
      selUnit = ht.loc === 'board' ? { loc: 'board', idx: G.board.indexOf(hu), r: ht.r, c: ht.c, id: hu.id } : { loc: 'bench', idx: ht.idx, id: hu.id };
      hoverT = null; sellSelected();
    }
    else if (k === 'w' || k === 'ㅈ') {
      if (fight) return;
      var wt = hotUnitT(); if (!wt) return;
      var wu = unitAt(wt); if (!wu) return;
      if (wt.loc === 'board') { var fb = G.bench.indexOf(null); if (fb >= 0) { moveUnit({ loc: 'board', r: wt.r, c: wt.c }, { loc: 'bench', idx: fb }); selUnit = null; hoverT = null; saveState(); renderAll(); } }
      else {
        if (G.board.length >= popCap()) return;
        var spot = null;
        for (var rr = 3; rr >= 0 && !spot; rr--) for (var cc = 0; cc < 7 && !spot; cc++) if (!G.board.some(function (x) { return x.r === rr && x.c === cc; })) spot = { r: rr, c: cc };
        if (spot) { moveUnit({ loc: 'bench', idx: wt.idx }, { loc: 'board', r: spot.r, c: spot.c }); selUnit = null; hoverT = null; saveState(); renderAll(); }
      }
    }
  });
  document.getElementById('btnLock').addEventListener('click', function () {
    G.locked = !G.locked; saveState(); renderAll();
  });
  document.getElementById('btnAuto').addEventListener('click', autoDeploy);
  document.getElementById('btnFight').addEventListener('click', function () {
    if (G && G.pvp) { if (G.ready || fight || G.finished) return; if (!G.board.length) autoDeploy(); G.ready = true; this.disabled = true; pvpPoll(); renderAll(); return; }
    startCombat();
  });
  document.getElementById('btnSide').addEventListener('click', function () { document.body.classList.toggle('side-open'); });
  document.getElementById('seedBadge').addEventListener('click', function () {
    var url = location.origin + '/game/' + (G.room ? '?room=' + G.room : '?seed=' + G.seed);
    try { navigator.clipboard.writeText(url); } catch (e) {}
    var self = this, back = G.room ? '방 ' + G.room : '시드 #' + G.seed;
    this.textContent = '링크 복사됨!'; setTimeout(function () { self.textContent = back; }, 1200);
  });
  document.getElementById('btnGuide').addEventListener('click', function () {
    showModal('📖 수강신청 체스 가이드', '오송고 110개 과목으로 즐기는 오토배틀러',
      '1) 아래 상점에서 과목을 구매해 대기석·필드에 배치하세요.<br>2) 같은 과목 3개가 모이면 자동으로 ★2성/★3성으로 진화해요.<br>3) 교과(국·수·영·사·과 등)와 🤖AI특화 시너지를 맞춰보세요.<br>4) 중간/기말고사를 이기면 시험 아이템을 얻어요.<br>5) 같은 시드 URL(?seed=번호)로 친구와 점수를 겨뤄보세요!<br>6) 🐾 내 레전드는 바닥을 우클릭(폰은 빈 땅 탭)하면 걸어가요. ✨ 구슬 위를 지나가거나 눌러서 주워요.<br>7) 👀 오른쪽 순위에서 친구 이름을 누르면 친구 판에 놀러가서 시너지·챔피언 정보를 볼 수 있어요.<br>8) ⚔ 전투 중에도 챔피언을 누르면 정보가 나와요. 🖼 버튼으로 화질(길게 누르면 선명도)을 바꿔요.',
      [{ label: '확인', pri: true }]);
  });

