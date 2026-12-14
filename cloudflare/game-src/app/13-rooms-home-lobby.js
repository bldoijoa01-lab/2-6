  // ---- 방 (만들기 / 참가 / 대기실) ----
  function tok() { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } }
  // 실시간 연결(WebSocket): 요청마다 HTTP를 새로 열지 않고 한 줄로 주고받음. 안 되면 HTTP로 자동 대체.
  var WS = { s: null, ready: false, pend: {}, seq: 0, fails: 0, openAt: 0, connecting: false };
  function wsConnect() {
    if (WS.connecting || (WS.s && WS.s.readyState <= 1) || WS.fails >= 3 || typeof WebSocket === 'undefined') return;
    WS.connecting = true;
    var s;
    try { s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/tft/ws?t=' + encodeURIComponent(tok())); } catch (e) { WS.connecting = false; WS.fails++; return; }
    WS.s = s; WS.openAt = Date.now();
    s.onopen = function () { WS.ready = true; WS.connecting = false; WS.fails = 0; };
    s.onmessage = function (ev) {
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      WS.lastRx = Date.now();
      if (m && m.push === 'sync') {
        if (G && G.pvp && !G.pvpOver && G.room === m.code && typeof pvpPoll === 'function') pvpPoll();
        if (G && G.spec && G.room === m.code && typeof specPoll === 'function' && SPEC) { SPEC.reqAt = 0; specPoll(); }
        return;
      }
      if (!m || m.id == null) return;
      var p = WS.pend[m.id]; if (!p) return; delete WS.pend[m.id]; clearTimeout(p.t);
      var j = m.body || {}; j._st = m.status; p.res(j);
    };
    var dead = function () {
      if (WS.s !== s) return;
      if (!WS.ready) WS.fails++;
      WS.ready = false; WS.connecting = false; WS.s = null;
      var ps = WS.pend; WS.pend = {};
      Object.keys(ps).forEach(function (k) { clearTimeout(ps[k].t); httpRoom(ps[k].body).then(ps[k].res); });
      setTimeout(wsConnect, 1000);
    };
    s.onclose = dead; s.onerror = dead;
  }
  function wsKill() {   // 조용히 끊긴(반쯤 열린) 연결을 정리하고 다시 연결
    var s = WS.s; WS.s = null; WS.ready = false; WS.connecting = false;
    if (s) { try { s.onclose = s.onerror = null; s.close(); } catch (e) {} }
    var ps = WS.pend; WS.pend = {};
    Object.keys(ps).forEach(function (k) { clearTimeout(ps[k].t); httpRoom(ps[k].body).then(ps[k].res); });
    setTimeout(wsConnect, 400);
  }
  function wsProbe() {   // 핑을 보내 3초 안에 아무 응답이 없으면 죽은 연결로 판단
    if (!(WS.ready && WS.s && WS.s.readyState === 1)) return;
    var t0 = Date.now(); try { WS.s.send('{"ping":1}'); } catch (e) { wsKill(); return; }
    setTimeout(function () { if (WS.ready && (WS.lastRx || 0) < t0) wsKill(); }, 3000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wsProbe(); });
  window.addEventListener('online', function () { wsKill(); });
  window.addEventListener('pageshow', function () { wsProbe(); });
  function httpRoom(body) {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 9000) : 0;
    return fetch('/api/tft/room', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: ac ? ac.signal : undefined })
      .then(function (r) { clearTimeout(tm); return r.json().then(function (j) { j._st = r.status; return j; }); })
      .catch(function () { clearTimeout(tm); return { error: 'net', _st: 0 }; });
  }
  function roomApi(body) {
    if (body && body.op === 'create' && !body.rid) body.rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    wsConnect();
    if (!(WS.ready && WS.s && WS.s.readyState === 1)) return httpRoom(body);
    return new Promise(function (res) {
      var id = ++WS.seq;
      var t = setTimeout(function () { if (WS.pend[id]) { delete WS.pend[id]; wsKill(); httpRoom(body).then(res); } }, body.op === 'create' || body.op === 'start' ? 7000 : 3500);   // 답이 없으면 끊긴 연결로 보고 버리고 새로 연결
      WS.pend[id] = { res: res, t: t, body: body };
      try { WS.s.send(JSON.stringify({ id: id, body: body })); } catch (e) { delete WS.pend[id]; clearTimeout(t); httpRoom(body).then(res); }
    });
  }
  setInterval(function () { if (!document.hidden) wsProbe(); }, 20000);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rankHtml(room, me) {
    var res = room.results || [];
    if (!res.length) return '🏆 아직 끝낸 사람이 없어요';
    var h = '<div style="font-weight:800;margin-bottom:4px">🏆 방 ' + room.code + ' 순위 <small style="font-weight:400;opacity:.7">(' + res.length + '/' + room.players.length + '명 완료)</small></div>';
    res.forEach(function (r, i) {
      h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;' + (r.n === me ? 'color:#67e8f9;font-weight:800' : '') + '"><span>' + (i === 0 ? '👑' : (i + 1) + '.') + ' ' + esc(r.name) + (r.grad ? ' 🎓' : '') + '</span><b>' + r.score + '점</b></div>';
    });
    return h;
  }
  var lobbyEl = null, lobbyTimer = null;
  function closeLobby() { if (lobbyTimer) { clearInterval(lobbyTimer); lobbyTimer = null; } if (lobbyEl) { lobbyEl.remove(); lobbyEl = null; } }
  function lobbyShell(title, sub) {
    closeLobby();
    var ov = document.createElement('div'); ov.className = 'os-modal os-lobby';
    var c = document.createElement('div'); c.className = 'os-mcard';
    var h2 = document.createElement('h2'); h2.textContent = title; var p = document.createElement('p'); p.textContent = sub || '';
    var body = document.createElement('div'); body.className = 'os-lbody'; var bt = document.createElement('div'); bt.className = 'os-mbtns';
    c.appendChild(h2); c.appendChild(p); c.appendChild(body); c.appendChild(bt); ov.appendChild(c); document.body.appendChild(ov); lobbyEl = ov;
    return { body: body, btns: bt, sub: p, title: h2 };
  }
  function lbtn(parent, label, pri, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'os-abtn' + (pri ? ' pri' : ''); b.textContent = label; b.addEventListener('click', fn); parent.appendChild(b); return b;
  }
  function errText(j) {
    if (j && j._st === 401) return '로그인이 필요해요. 반 홈에서 로그인한 뒤 다시 열어 주세요.';
    if (j && j.error === 'no_room') return '그 방을 찾을 수 없어요. 코드를 확인해 주세요.';
    if (j && j.error === 'full') return '방이 가득 찼어요.';
    if (j && j.error === 'kicked') return '이 방에서 강퇴되어 다시 들어갈 수 없어요.';
    if (j && j.error === 'slow') return '너무 빠르게 눌렀어요. 잠깐 뒤에 다시!';
    if (j && j.error === 'too_many') return '요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.';
    if (j && j.error === 'bad_pw') return '비밀번호가 맞지 않아요.';
    try { console.warn('room api error', JSON.stringify(j)); } catch (e) {}
    return '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요. (오류: ' + (j && (j.error || j._st) || '무응답') + (j && j._st ? '/' + j._st : '') + ')';
  }
  // ---- 메인 화면 ----
  var hm = { raf: 0, last: 0, map: 0, walkers: [], pets: [], clouds: [], saved: null };
  function homeMsg(t) { var m = document.getElementById('hmMsg'); if (m) m.textContent = t || ''; }
  function hideHome() { document.getElementById('home').hidden = true; if (hmRoomsTimer) { clearInterval(hmRoomsTimer); hmRoomsTimer = null; } if (hm.raf) { cancelAnimationFrame(hm.raf); hm.raf = 0; } }
  function showStart() { showHome(); }
  function showHome() {
    if (window.Sfx26) Sfx26.setMode('off', false);
    if (G && G.pvp) { pvpStop(); G.pvpOver = true; try { localStorage.removeItem('osong_tft_v1'); localStorage.removeItem('osong_tft_lobby'); } catch (e) {} }
    closeLobby(); homeMsg('');
    var home = document.getElementById('home'); home.hidden = false;
    loadHomeRooms(); if (hmRoomsTimer) clearInterval(hmRoomsTimer); hmRoomsTimer = setInterval(function () { if (!lobbyEl) loadHomeRooms(); }, 3000);
    document.getElementById('hmCont').hidden = !hm.saved;
    if (!hm.walkers.length) {
      var names = ALL_SUBJECTS.map(function (x) { return x.name; }), r = makeRng(Date.now() % 100000);
      for (var i = 0; i < 9; i++) hm.walkers.push({ name: names[Math.floor(r() * names.length)], x: r() * 400, y: 0.7 + r() * 0.22, v: (r() < 0.5 ? -1 : 1) * (10 + r() * 14), ph: r() * 6 });
      for (var j = 0; j < 4; j++) hm.pets.push({ i: Math.floor(r() * 6), x: r() * 400, y: 0.74 + r() * 0.2, v: (r() < 0.5 ? -1 : 1) * (14 + r() * 10), ph: r() * 6 });
      for (var k = 0; k < 5; k++) hm.clouds.push({ x: r() * 400, y: 0.05 + r() * 0.2, v: 2 + r() * 4 });
      hm.map = Math.floor(r() * 6);
    }
    hm.last = performance.now(); if (!hm.raf) hm.raf = requestAnimationFrame(homeLoop);
  }
  function homeLoop(now) {
    hm.raf = requestAnimationFrame(homeLoop);
    if (document.hidden || document.getElementById('home').hidden) return;
    var hcv = document.getElementById('hmCv'), PSz = 3, lw = Math.ceil(innerWidth / PSz), lh = Math.ceil(innerHeight / PSz), dt = Math.min(0.05, (now - hm.last) / 1000); hm.last = now;
    if (hcv.width !== lw || hcv.height !== lh) { hcv.width = lw; hcv.height = lh; }
    var c = hcv.getContext('2d'); c.imageSmoothingEnabled = false;
    var bgc = Scenes.bg(hm.map), g = c.createLinearGradient(0, 0, 0, lh * 0.4); g.addColorStop(0, bgc[0]); g.addColorStop(1, bgc[1]); c.fillStyle = g; c.fillRect(0, 0, lw, lh);
    var k = Math.max(lw / Scenes.W, (lh * 0.6) / (Scenes.H - Scenes.HZ)), offY = lh * 0.4 - Scenes.HZ * k, sw = Scenes.W * k, offX = (lw - sw) / 2;
    c.fillStyle = bgc[2]; c.fillRect(0, lh * 0.4, lw, lh);
    c.drawImage(Scenes.canvas(hm.map), offX, offY, sw, Scenes.H * k);
    hm.clouds.forEach(function (cl) { cl.x += cl.v * dt; if (cl.x > lw + 30) cl.x = -40; c.fillStyle = 'rgba(255,255,255,.85)'; var x = Math.round(cl.x), y = Math.round(cl.y * lh); c.fillRect(x + 4, y, 16, 4); c.fillRect(x, y + 4, 28, 4); c.fillRect(x + 8, y - 3, 12, 4); });
    var list = [];
    hm.walkers.forEach(function (w) { w.x += w.v * dt; if (w.x > lw + 20) w.x = -20; if (w.x < -20) w.x = lw + 20; list.push({ y: w.y, draw: function () { var s = SUB_MAP[w.name] || { group: '교양' }; c.save(); c.translate(Math.round(w.x), Math.round(w.y * lh)); if (w.v < 0) c.scale(-1, 1); Sprites.draw(c, w.name, s.group, 0, 0, 2, { bob: now / 120 + w.ph }); c.restore(); } }); });
    hm.pets.forEach(function (p) { p.x += p.v * dt; if (p.x > lw + 20) p.x = -20; if (p.x < -20) p.x = lw + 20; list.push({ y: p.y, draw: function () { var b = Math.round(Math.sin(now / 130 + p.ph) * 1.5); c.save(); c.translate(Math.round(p.x), Math.round(p.y * lh)); if (p.v < 0) c.scale(-1, 1); c.fillStyle = 'rgba(20,20,50,.25)'; c.fillRect(-9, 0, 18, 2); c.drawImage(Icons.pet(p.i), -12, -24 + b, 24, 24); c.restore(); } }); });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.draw(); });
  }
  // ---- 방 목록 (탁구처럼 코드 없이 목록에서 바로 참가·구경) ----
  var hmRoomsTimer = null;
  function loadHomeRooms() {
    if (document.hidden) return;
    var box = document.getElementById('hmRooms'); if (!box || document.getElementById('home').hidden) return;
    roomApi({ op: 'list' }).then(function (j) {
      if (document.getElementById('home').hidden) return;
      if (!j || !j.rooms) { box.innerHTML = '<div class="hm-rempty">' + (j && j._st === 401 ? '로그인이 필요해요' : '방 목록을 불러오지 못했어요') + '</div>'; return; }
      box.innerHTML = '';
      if (!j.rooms.length) { box.innerHTML = '<div class="hm-rempty">열린 방이 없어요.<br>방을 만들어 친구를 불러 보세요!</div>'; return; }
      j.rooms.forEach(function (r) {
        var row = document.createElement('div'); row.className = 'hm-room ' + r.status;
        var st = r.status === 'lobby' ? '🟡 대기중' : r.status === 'playing' ? '🔴 진행 ' + (r.round + 1) + '/' + TOTAL_RDS : '🏁 종료';
        var info = document.createElement('div'); info.className = 'hm-rinfo';
        info.innerHTML = '<b>' + esc(r.title || (r.host + '의 방')) + (r.pub ? '' : ' 🔒') + (r.secret ? ' 🤫' : '') + '</b><small>' + st + ' · ' + (r.status === 'playing' ? r.alive + '/' + r.total + '명 생존' : r.total + '/' + r.max + '명') + (r.prepSec && r.prepSec !== 40 ? (r.prepSec < 30 ? ' · ⚡' + r.prepSec + 's' : ' · ☕' + r.prepSec + 's') : '') + ' · #' + r.code + '</small><small class="hm-rn">' + esc((r.names || []).join(' · ')) + '</small>';
        var act = document.createElement('button'); act.type = 'button'; act.className = 'hm-b sm';
        if (r.mine && r.status !== 'over') { act.textContent = r.status === 'lobby' ? '입장' : '↩ 재입장'; act.classList.add('pri'); act.addEventListener('click', function () { homeMsg('들어가는 중…'); joinAndLobby(r.code, true); }); }
        else if (r.status === 'lobby') {
          if (r.total >= r.max) { act.textContent = '꽉 참'; act.disabled = true; }
          else { act.textContent = '⚡ 참가'; act.classList.add('pri'); act.addEventListener('click', function () { homeMsg('들어가는 중…'); joinAndLobby(r.code, true); }); }
        } else { act.textContent = '📺 구경'; act.addEventListener('click', function () { location.href = '/game/?spec=' + r.code; }); }
        row.appendChild(info); row.appendChild(act); box.appendChild(row);
      });
    });
  }
  (function wireHome() {
    document.getElementById('hmTitle').addEventListener('click', function () { hm.map = (hm.map + 1) % 6; });
    document.getElementById('hmCreate').addEventListener('click', function () {
      showModal('🏠 방 만들기', '이름과 인원을 정해요', '<div class="cr-f"><label>방 이름 <small>(선택)</small></label><input id="crTitle" class="hm-in cr-in" maxlength="14" placeholder="예: 점심시간 한판" autocomplete="off"></div>' +
        '<div class="cr-f"><label>최대 인원</label><select id="crMax" class="hm-in cr-in">' + [2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map(function (n) { return '<option value="' + n + '"' + (n === 8 ? ' selected' : '') + '>' + n + '명</option>'; }).join('') + '</select></div>' +
        '<div class="cr-f"><label>준비 시간</label><select id="crPrep" class="hm-in cr-in"><option value="20">⚡ 빠름 (20초)</option><option value="40" selected>⏱️ 보통 (40초)</option><option value="55">☕ 여유 (55초)</option></select></div>' +
        '<label class="cr-chk"><input id="crPub" type="checkbox" checked> 목록에 공개 <small>(끄면 코드를 아는 친구만 들어와요)</small></label>' +
        '<label class="cr-chk"><input id="crSec" type="checkbox"> 🔒 비밀모드 <small>(비밀번호 필요)</small></label><div class="cr-f" id="crPwBox" hidden><input id="crPw" class="hm-in cr-in" type="password" inputmode="numeric" maxlength="8" placeholder="비밀번호" autocomplete="off"></div>',
        [{ label: '만들기', pri: true, fn: function () {
          var body = { op: 'create', title: document.getElementById('crTitle').value, max: Number(document.getElementById('crMax').value), prepSec: Number(document.getElementById('crPrep').value), pub: document.getElementById('crPub').checked };
          if (document.getElementById('crSec').checked) { body.secret = true; body.pw = document.getElementById('crPw').value; }
          homeMsg('방을 만드는 중…'); roomApi(body).then(function (j) { if (j && j.room) { homeMsg(''); lobby(j.room, j.me); } else homeMsg(errText(j)); });
        } }, { label: '취소' }]);
    });
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'crSec') { var bx = document.getElementById('crPwBox'); bx.hidden = !e.target.checked; if (e.target.checked) document.getElementById('crPw').focus(); } });
    document.getElementById('hmQuick').addEventListener('click', function () {
      homeMsg('빠른 참가 중…'); roomApi({ op: 'quick' }).then(function (j) { if (j && j.room) { homeMsg(''); lobby(j.room, j.me); } else homeMsg(errText(j)); });
    });
    document.getElementById('hmRef').addEventListener('click', function () { loadHomeRooms(); });
    document.getElementById('hmJoin').addEventListener('click', function () {
      var c = document.getElementById('hmCode').value.replace(/\D/g, ''); if (c.length !== 4) { homeMsg('4자리 코드를 입력해 주세요.'); return; }
      homeMsg('들어가는 중…'); joinAndLobby(c, true);
    });
    document.getElementById('hmSolo').addEventListener('click', function () { hideHome(); initNewGame(1000 + Math.floor(Math.random() * 9000)); startCarousel(); });
    var hmt = document.getElementById('hmTest');
    if (hmt) hmt.addEventListener('click', function () { initTestBar(); });
    var hmst = document.getElementById('hmSpecTest');
    if (hmst) hmst.addEventListener('click', function () { startSpecTest(); });
    document.getElementById('hmCont').addEventListener('click', function () {
      if (!hm.saved) return; G = hm.saved; G._rngFn = makeRng(G.rngState || G.seed); hm.saved = null; hideHome(); renderAll();
    });
    document.getElementById('hmPet').addEventListener('click', function () { document.getElementById('btnPet').click(); });
    document.getElementById('hmGuide').addEventListener('click', function () { document.getElementById('btnGuide').click(); });
  })();
  function joinAndLobby(code, fromHome) {
    if (!lobbyEl && !fromHome) showStartBg();
    roomApi({ op: 'join', code: code }).then(function (j) {
      if (j && j.room) { homeMsg(''); lobby(j.room, j.me); return; }
      closeLobby(); showHome(); homeMsg(errText(j));
    });
  }
  function showStartBg() { lobbyShell('♟️ 수강신청 체스', '방에 들어가는 중…'); }
  function lobby(room, me) {
    var code = room.code, started = false, seen = null;
    try { localStorage.setItem('osong_tft_lobby', JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
    var sh = lobbyShell('🏠 ' + (room.title || '방') + ' #' + code, room.pub === false ? '🔒 비공개 — 코드를 알려 주세요' : '목록에 공개된 방이에요 · 코드로도 들어올 수 있어요');
    lobbyEl.classList.add('os-lobby3d');
    sh.bar = document.createElement('div'); sh.bar.className = 'l3-bar'; var barW = document.createElement('div'); barW.className = 'l3-barw'; barW.appendChild(sh.bar); sh.body.parentNode.insertBefore(barW, sh.btns);
    sh.body.innerHTML = '<div class="os-bigcode">' + code + '</div><div id="rmPl" class="os-plist"></div><div class="l3-hud"><span id="wrScore" class="l3-score">🪙 0</span><span id="wrEmo" class="l3-emo"></span></div><div id="rmMsg" class="os-lmsg"></div>';
    var l3emo = sh.body.querySelector('#wrEmo'), l3sc = sh.body.querySelector('#wrScore');
    var wr = window.Lobby3D ? Lobby3D.create(lobbyEl, { me: me, seed: Number(code) || 7, icons: EMO_ICONS, onScore: function (n) { l3sc.textContent = '🪙 ' + n; } }) : { set: function () {}, emote: function () {} };
    EMO_ICONS.forEach(function (ic, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'os-emo-b'; b.title = EMO_TIPS[k]; b.textContent = ic;
      b.addEventListener('click', function () { wr.emote(me, k); roomApi({ op: 'emote', code: code, k: k }); });
      l3emo.appendChild(b);
    });
    var pl = sh.body.querySelector('#rmPl'), msg = sh.body.querySelector('#rmMsg');
    pl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.l3-kick'); if (!b) return;
      var n = Number(b.getAttribute('data-n')), who = (room.players.filter(function (x) { return x.n === n; })[0] || {}).name || '이 친구';
      if (!confirm(who + ' 님을 강퇴할까요? (이 방에 다시 못 들어와요)')) return;
      roomApi({ op: 'kick', code: code, n: n }).then(function (j) { if (j && j.room) { paint(j.room); say('🚫 ' + who + ' 님을 강퇴했어요'); } else say(errText(j)); });
    });
    var link = location.origin + '/game/?room=' + code;
    function say(t) { msg.textContent = t; clearTimeout(say.t); say.t = setTimeout(function () { if (msg.textContent === t) msg.textContent = ''; }, 3500); }
    function copyInvite() {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ title: '수강신청 체스', text: '같이 하자! 방 코드 ' + code, url: link }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(link).then(function () { say('초대 링크를 복사했어요!'); }, function () { say('코드 ' + code + ' 를 알려 주세요.'); }); } catch (e) { say('코드 ' + code + ' 를 알려 주세요.'); }
    }
    sh.body.querySelector('.os-bigcode').addEventListener('click', copyInvite);
    lbtn(sh.btns, '🔗 초대', false, copyInvite);
    var go = lbtn(sh.btns, '▶ 게임 시작', true, function () {
      go.disabled = true; roomApi({ op: 'start', code: code }).then(function (j) { if (j && j.room) begin(j.room); else { go.disabled = false; msg.textContent = errText(j); } });
    });
    var early = lbtn(sh.btns, '지금 인원으로 시작', false, function () { if (!confirm('정원이 다 차지 않았어요. 지금 인원으로 시작할까요?')) return; roomApi({ op: 'start', code: code }).then(function (j) { if (j && j.room) begin(j.room); else msg.textContent = errText(j); }); }); early.style.display = 'none';
    lbtn(sh.btns, '← 나가기', false, function () { try { localStorage.removeItem('osong_tft_lobby'); } catch (e) {} roomApi({ op: 'leave', code: code }); showStart(); });
    function begin(r) { if (started) return; started = true; try { localStorage.removeItem('osong_tft_lobby'); } catch (e) {} document.title = '수강신청 체스'; wr.destroy && wr.destroy(); closeLobby(); hideHome(); initNewGame(r.seed, r.code, r.secret); G.pvp = true; G.me = me; G.rngState = hashSeed(r.seed, me, 991, 3); G._rngFn = null; /* 같은 방이어도 상점·증강 뽑기는 사람마다 다르게 */ G.carNames = (r.players || []).filter(function (x) { return x.n !== me; }).map(function (x) { return x.name; }); G.pvpApplied = 0; G.fightRound = -1; G.rs = null; saveState(); pvpStart(); startCarousel(); }
    function paint(r) {
      var prev = seen; seen = {}; r.players.forEach(function (p) { seen[p.n] = p.name; });
      if (prev) {
        r.players.forEach(function (p) { if (!prev[p.n] && p.n !== me) say('👋 ' + p.name + ' 님이 들어왔어요'); });
        Object.keys(prev).forEach(function (k) { if (!seen[k]) say('🚪 ' + prev[k] + ' 님이 나갔어요'); });
        if (r.host === me && room && room.host !== me) say('👑 이제 내가 방장이에요');
      }
      room = r; var isHost = r.host === me; wr.set(r.players, r.max);
      document.title = '(' + r.players.length + '/' + (r.max || 12) + ') 수강신청 체스 대기실';
      sh.sub.textContent = r.players.length + ' / ' + (r.max || 12) + '명 · ' + (isHost ? (r.players.length >= (r.max || 12) ? '모두 모였어요! 시작하세요' : '친구를 기다리는 중') : '방장이 시작하길 기다리는 중');
      pl.classList.toggle('dense', r.players.length > 8);
      var LC = ['#fbbf24', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa', '#fb7185', '#fb923c', '#2dd4bf'], mx = r.max || 12, shown = Math.min(mx, Math.max(8, r.players.length));
      pl.innerHTML = r.players.map(function (p) { return '<div class="l3-pr' + (p.n === me ? ' me' : '') + '"><i style="background:' + LC[Math.abs(p.n) % 8] + '"></i><b>' + esc(p.name) + '</b>' + (p.n === r.host ? '<em>👑</em>' : (isHost && p.n !== me ? '<button type="button" class="l3-kick" data-n="' + p.n + '" title="강퇴">✖</button>' : '')) + '</div>'; }).join('') + Array(Math.max(0, shown - r.players.length) + 1).join('<div class="l3-pr empty"><i></i><b>대기 중…</b></div>') + (mx > shown ? '<div class="l3-more">+' + (mx - shown) + '자리 더</div>' : '');
      sh.title.textContent = '🏠 ' + (r.title || '방'); sh.bar.style.width = Math.min(100, r.players.length / mx * 100) + '%';
      var full = r.players.length >= (r.max || 12);
      go.style.display = isHost ? '' : 'none'; go.disabled = !full; go.textContent = full ? '▶ 게임 시작' : '⏳ ' + r.players.length + '/' + (r.max || 12) + ' 모이면 시작';
      if (isHost && !full && r.players.length >= 2) { early.style.display = ''; early.textContent = '지금 ' + r.players.length + '명으로 시작'; } else early.style.display = 'none';
      if (r.status === 'playing') begin(r);
    }
    paint(room); say('🎮 방향키/WASD 또는 땅을 탭해서 걸어다녀 보세요');
    lobbyTimer = setInterval(function () {
      if (lobbyEl && lobbyEl.__wr) lobbyEl.__wr();
      var mp = wr.me && wr.me(), pb = { op: 'move', code: code }; if (mp) { pb.x = mp.x; pb.z = mp.z; }
      roomApi(pb).then(function (j) {
        if (started) return;
        if (j && j.error === 'kicked') { closeLobby(); document.title = '수강신청 체스'; showHome(); homeMsg('방장이 강퇴해서 나왔어요.'); return; }
        if (j && j.error === 'net') { say('📡 연결이 불안정해요… 다시 연결하는 중'); return; }
        if (j && j.room) { if (j.room.players.some(function (p) { return p.n === me; })) paint(j.room); else roomApi({ op: 'join', code: code }).then(function (j2) { if (j2 && j2.error === 'kicked') { wr.destroy && wr.destroy(); closeLobby(); document.title = '수강신청 체스'; showHome(); homeMsg('방장이 강퇴해서 나왔어요.'); } }); }
        else if (j && j.error === 'no_room') { showHome(); homeMsg('방이 사라졌어요.'); }
      });
    }, 1000);
  }

