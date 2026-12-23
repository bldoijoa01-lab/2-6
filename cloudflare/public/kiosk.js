window.__KIOSK = 1;
// 전자칠판 전용 화면 (role 'board' 계정으로 로그인했을 때): 교실에 띄워 두는 대시보드 + 수업 도구
// 오늘(알림장·일과·급식·일정·청소) / 의견 보드 / 발표자 뽑기 / 모둠 나누기
(function () {
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var KIND_META = {
    pin: { label: '중요', cls: 'pin' },
    notice: { label: '공지', cls: 'notice' },
    prep: { label: '준비물', cls: 'prep' },
    hw: { label: '과제', cls: 'hw' },
    time: { label: '시간', cls: 'time' }
  };
  var ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    clean: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    announce: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    study: '<path d="M2 5a2 2 0 0 1 2-2h6a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4a2 2 0 0 1-2-2z"/><path d="M22 5a2 2 0 0 0-2-2h-6a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h7a2 2 0 0 0 2-2z"/>',
    seat: '<rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="4" width="7" height="6" rx="1.5"/><rect x="3" y="14" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/>',
    game: '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="11" r=".8" fill="currentColor"/><circle cx="17.5" cy="13" r=".8" fill="currentColor"/>',
    board: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    pick: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>',
    group: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    notice: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    meal: '<path d="M4 3v7a3 3 0 0 0 3 3v8"/><path d="M7 3v7"/><path d="M10 3v7a3 3 0 0 1-3 3"/><path d="M17 3v18"/><path d="M17 3c2 0 3 2.5 3 6s-1 4-3 4"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    broom: '<path d="M14.5 3.5l6 6"/><path d="M18 7l-8.5 8.5"/><path d="M9.5 15.5L4 17l3 3 1.5-5.5z"/><path d="M5 13l6 6"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8" y1="21" x2="16" y2="21"/>',
    shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    reset: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    door: '<path d="M13 4h5a2 2 0 0 1 2 2v14H4V6a2 2 0 0 1 2-2h7z"/><path d="M13 4v16"/><circle cx="10.5" cy="12" r=".8" fill="currentColor"/>',
    fullscreen: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M6.34 17.66l-1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };
  function svgIcon(name) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'ks-svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || ICONS.notice;
    return s;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function tok() { return load('tok26') || ''; }
  var CLK = 0;   // 칠판 기기 시계 오차(ms) — 서버 시각과 맞춰서 보정
  function syncClock() {
    var t0 = Date.now();
    fetch('/api/health', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var t1 = Date.now(); if (!j || !j.t || t1 - t0 > 3000) return;   // 응답이 느리면 믿을 수 없으니 버림
      CLK = j.t - (t0 + t1) / 2;
    }).catch(function () {});
  }
  syncClock(); setInterval(syncClock, 30 * 60 * 1000);
  function kst() { return new Date(Date.now() + CLK + 9 * 3600e3); }               // UTC getter로 읽으면 한국 시각
  function isoOf(d) { return d.toISOString().slice(0, 10); }
  function toUTC(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function pad(n) { return ('0' + n).slice(-2); }
  function beep(times) {                                                      // 타이머 종료음 (WebAudio)
    try { var C = window.AudioContext || window.webkitAudioContext, a = new C(); for (var i = 0; i < (times || 3); i++) { (function (i) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(a.destination); var t = a.currentTime + i * 0.55; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.start(t); o.stop(t + 0.5); })(i); } } catch (e) {}
  }

  function chime() {   // 딩동 (전환 알림)
    try { var C = window.AudioContext || window.webkitAudioContext, a = new C(); [[660, 0], [523, 0.5]].forEach(function (n) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = n[0]; o.connect(g); g.connect(a.destination); var t = a.currentTime + n[1]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.start(t); o.stop(t + 1); }); } catch (e) {}
  }
  var SCHED_DEF = { cs: '16:10', js: '16:25', ee: '16:30', msg: '자리에 앉아 주세요', auto: true, chime: true, hs: '08:20', he: '08:30', smsg: '조용히 자습해요 🤫' };   // 청소 시작 · 종례 시작 · 끝 / 자습 시작·끝   // 청소 시작 · 종례 시작 · 끝
  function loadSched() { var s = {}; try { s = JSON.parse(load('ks_sched') || '{}'); } catch (e) {} var o = {}; Object.keys(SCHED_DEF).forEach(function (k) { o[k] = s[k] != null ? s[k] : SCHED_DEF[k]; }); return o; }
  function mins(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }

  function start(data) {
    var D = data, mode = 'today', timers = [], root = el('div', 'ks-root'), head = el('div', 'ks-head'), main = el('div', 'ks-main'), dock = el('div', 'ks-dock');
    var clockEl = el('div', 'ks-clock'), dateEl = el('div', 'ks-date'), periodEl = el('div', 'ks-period'), caBadgeEl = el('button', 'ks-period ks-cabadge'), suEl = el('div', 'ks-period ks-sucd'), examEl = el('div', 'ks-period ks-examcd');
    caBadgeEl.type = 'button'; caBadgeEl.style.display = 'none';
    var hl = el('div', 'ks-hl'), hmeta = el('div', 'ks-hmeta'), dateline = el('div', 'ks-dateline');
    dateline.appendChild(el('span', 'ks-classbadge', D.className || '2-6'));
    dateline.appendChild(dateEl);
    hmeta.appendChild(dateline);
    hmeta.appendChild(periodEl);
    hl.appendChild(clockEl);
    hl.appendChild(el('div', 'ks-hdiv'));
    hl.appendChild(hmeta);
    var hr = el('div', 'ks-hr'), prow = el('div', 'ks-prow');
    var logBtnEl = el('button', 'ks-period ks-logbtn', '🔔 알림 기록'); logBtnEl.type = 'button'; logBtnEl.addEventListener('click', function () { setMode('alert'); });
    var updBtnEl = el('button', 'ks-period ks-updbtn'); updBtnEl.type = 'button'; updBtnEl.style.display = 'none';   // 앱 새 버전이 있으면 헤더에 '앱 업데이트' 표시
    (function () {
      var inWv = /; wv\)/.test(navigator.userAgent), bridge = !!window.AndroidApp;
      function chk() {
        if (!inWv && !bridge) return;   // 일반 브라우저에서는 앱 업데이트와 무관
        fetch('/app/version', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
          var latest = parseInt(v, 10) || 0; if (!latest) return;
          if (bridge) { var cur = 0; try { cur = window.AndroidApp.version(); } catch (e) {} if (latest > cur) { updBtnEl.textContent = '📱 앱 업데이트 (v' + latest + ')'; updBtnEl.style.display = ''; updBtnEl.onclick = function () { try { window.AndroidApp.checkUpdate(); } catch (e) {} }; } else updBtnEl.style.display = 'none'; }
          else { updBtnEl.textContent = '📱 앱 업데이트'; updBtnEl.style.display = ''; updBtnEl.onclick = function () { var ov = el('div', 'ks-modal'), c = el('div', 'ks-mcard'); c.appendChild(el('h2', null, '📱 앱 업데이트')); c.appendChild(el('div', 'ks-note', '이 칠판 앱은 옛 버전이라 앱 안에서 업데이트할 수 없어요. 칠판의 크롬 브라우저 주소창에 아래 주소를 입력해 설치 파일을 받아 설치해 주세요. (이번 한 번만 하면 이후엔 앱 안에서 업데이트돼요)')); c.appendChild(el('div', 'ks-sec', location.host + '/app')); var x = el('button', 'ks-btn big', '닫기'); x.type = 'button'; x.addEventListener('click', function () { ov.remove(); }); c.appendChild(x); ov.appendChild(c); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov); }; }
        }).catch(function () {});
      }
      setTimeout(chk, 4000); setInterval(chk, 30 * 60000);
    })();
    prow.appendChild(updBtnEl); prow.appendChild(logBtnEl); prow.appendChild(caBadgeEl); prow.appendChild(examEl); prow.appendChild(suEl); hr.appendChild(prow);
    var atmo = el('div', 'ks-atmo'); atmo.setAttribute('aria-hidden', 'true');
    atmo.appendChild(el('div', 'ks-orb ks-orb-a'));
    atmo.appendChild(el('div', 'ks-orb ks-orb-b'));
    atmo.appendChild(el('div', 'ks-ring'));
    head.appendChild(hl); head.appendChild(hr);
    root.appendChild(atmo); root.appendChild(head); root.appendChild(main); root.appendChild(dock);
    // 2학년 마무리 사이트 QR — 어느 화면에서든 늘 오른쪽 아래에 떠 있음
    (function () { var q = el('div', 'ks-qrfix'), qi = el('img'); qi.src = '/finish-qr.svg'; qi.alt = '2학년 마무리 QR'; var qt = el('div', 'ks-qrt'); qt.appendChild(el('small', null, '2학년 마무리')); qt.appendChild(el('b', null, 'QR 찍어서 들어가기')); q.appendChild(qt); q.appendChild(qi); head.appendChild(q);
      q.addEventListener('click', function () {   // 터치하면 멀리서도 찍을 수 있게 크게 띄움 (아무 데나 누르면 닫힘)
        if (root.querySelector('.ks-qrbig')) return;
        var ov = el('div', 'ks-modal ks-qrbig'), bi = el('img'); bi.src = '/finish-qr.svg'; bi.alt = 'QR';
        ov.appendChild(bi); ov.appendChild(el('b', null, '2학년 마무리 사이트')); ov.appendChild(el('small', null, '카메라로 찍어서 들어가요 · 화면을 누르면 닫혀요'));
        ov.addEventListener('click', function () { ov.remove(); }); root.appendChild(ov);
        setTimeout(function () { if (ov.parentNode) ov.remove(); }, 120000);
      }); })();
    document.body.classList.add('kiosk'); document.body.classList.remove('locked');
    var scale = parseFloat(load('ks_scale') || '1'); root.style.setProperty('--ks', scale);
    var lite = load('ks_lite') !== '0';   // 가벼운 화면(기본 켜짐): 블러·반짝이는 배경 효과를 꺼서 성능 낮은 전자칠판에서도 부드럽게
    root.classList.toggle('ks-lite', lite); document.body.classList.toggle('lite', lite); window.KS_LITE = lite;
    function applyLite(v) { lite = v; store('ks_lite', v ? '1' : '0'); root.classList.toggle('ks-lite', v); document.body.classList.toggle('lite', v); window.KS_LITE = v; }
    var theme = load('ks_theme') === 'light' ? 'light' : 'dark';
    root.classList.toggle('ks-light', theme === 'light');
    function applyTheme(next) { theme = next === 'light' ? 'light' : 'dark'; store('ks_theme', theme); root.classList.toggle('ks-light', theme === 'light'); if (dock.childNodes.length) paintDock(); }
    var names = null;   // 학생 이름(뽑기·모둠)
    var stLbl = null, stRng = null, KAPI = {}, alertEl = null, alertText = '', SC = loadSched(), barEl = null, cdEl = null, cdEnd = 0, lastPhase = null;
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function resetTimers() { timers.forEach(clearTimeout); timers = []; }

    // ---------- 공통: 시각·교시 ----------
    // ---- 오늘 일과 시간: 오늘 일정에 '시간표'(예: "1교시 · 08:30~09:20 · 수업", "종례 · 12:20 이후")가 있으면 그걸 우선, 없으면 주간 시간표(+50분) ----
    function hmStr(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
    function daySched() {
      var iso = isoOf(kst()), evs = (D.events || []).filter(function (e) { return e.info && e.date && e.date <= iso && iso <= (e.end || e.date); });
      for (var i = 0; i < evs.length; i++) {
        var rows = [], jong = null, lunch = null, clean = null, seen = {}, T = function (h, m) { return +h * 60 + +m; };
        (evs[i].info.sections || []).forEach(function (sec) { (sec.items || []).forEach(function (t) {
          var m1 = /(\d)교시\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t), m2 = /^종례\s*·\s*(\d{1,2}):(\d{2})\s*이후/.exec(t),
              m3 = /^점심\s*·\s*(\d{1,2}):(\d{2})(?:\s*[~∼\-–]\s*(\d{1,2}):(\d{2}))?/.exec(t), m4 = /^청소\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t);
          if (m1 && !seen[m1[1]]) { seen[m1[1]] = 1; rows.push({ n: +m1[1], s: T(m1[2], m1[3]), e: T(m1[4], m1[5]) }); }
          if (m2 && jong == null) jong = T(m2[1], m2[2]);
          if (m3 && !lunch) lunch = { s: T(m3[1], m3[2]), e: m3[3] ? T(m3[3], m3[4]) : null };
          if (m4 && !clean) clean = { s: T(m4[1], m4[2]), e: T(m4[3], m4[4]) };
        }); });
        if (rows.length >= 2) { rows.sort(function (a, b) { return a.s - b.s; }); if (lunch && lunch.e == null) lunch.e = clean ? clean.s : jong != null ? jong : lunch.s + 60; return { rows: rows, jong: jong, lunch: lunch, clean: clean, title: evs[i].title }; }
      }
      return null;
    }
    function periods() {
      var W = D.weekly, ds = daySched(); if (ds) return ds.rows.map(function (r) { return { n: r.n, s: r.s, e: r.e, row: W ? W.rows.filter(function (x) { return x.n === r.n; })[0] || null : null, special: true }; });
      if (!W) return []; return W.rows.map(function (w) { var p = w.time.split(':'), st = +p[0] * 60 + +p[1]; return { n: w.n, s: st, e: st + 50, row: w }; });
    }
    function SCe() {   // 청소·종례 시각: 오늘 일정에 '종례 · HH:MM 이후'가 있으면 그 시각부터(청소 15분 → 종례 5분)
      var ds = daySched(); if (!ds || (ds.jong == null && !ds.clean)) return SC;
      var o = {}; Object.keys(SC).forEach(function (k) { o[k] = SC[k]; });
      if (ds.clean) { o.cs = hmStr(ds.clean.s); o.js = hmStr(Math.max(ds.clean.s + 1, ds.clean.e - 5)); o.ee = hmStr(ds.clean.e); }   // 청소 시각이 명시된 날: 청소 끝 5분 전부터 종례
      else { o.cs = hmStr(ds.jong); o.js = hmStr(ds.jong + 15); o.ee = hmStr(ds.jong + 20); }
      return o;
    }
    function cellName(P, dow) { var c = P && P.row && P.row.cells && P.row.cells[dow - 1]; return !c ? '' : c.k === 'block' ? c.b + ' 선택' : (c.t || ''); }
    function lunchWin() {   // 점심시간: 오늘 일정에 적혀 있으면 그것, 없으면 시간표에서 교시 사이가 30분 이상 벌어진 구간(보통 4·5교시 사이)
      var ds = daySched(); if (ds && ds.lunch) return ds.lunch;
      var P = periods(); for (var i = 0; i + 1 < P.length; i++) if (P[i + 1].s - P[i].e >= 30) return { s: P[i].e, e: P[i + 1].s };
      return null;
    }
    function leftTxt(sec) { var mn = Math.ceil(sec / 60); return mn >= 1 ? mn + '분' : '곧'; }
    function curPeriod() {
      var k = kst(), dow = k.getUTCDay(), m = k.getUTCHours() * 60 + k.getUTCMinutes(), ns = m * 60 + k.getUTCSeconds(), P = periods();
      if (!P.length || dow < 1 || dow > 5) return { idx: -1, text: dow === 0 || dow === 6 ? '주말' : '' };
      for (var i = 0; i < P.length; i++) if (m >= P[i].s && m < P[i].e) { var nm = cellName(P[i], dow); return { idx: i, text: P[i].n + '교시' + (nm ? ' ' + nm : '') + ' · ' + leftTxt(P[i].e * 60 - ns) + (P[i].e * 60 - ns > 60 ? ' 남음' : '') }; }
      var lw = lunchWin(); if (lw && m >= lw.s && m < lw.e) return { idx: -1, text: '점심시간 · ' + leftTxt(lw.e * 60 - ns) + ' 남음 (~' + hmStr(lw.e) + ')' };
      for (var j = 0; j < P.length; j++) if (m < P[j].s) { var nx = cellName(P[j], dow); return { idx: -1, text: j === 0 ? '등교 전' : '쉬는 시간 · 다음 ' + P[j].n + '교시' + (nx ? ' ' + nx : '') + ' ' + hmStr(P[j].s) + ' (' + leftTxt(P[j].s * 60 - ns) + (P[j].s * 60 - ns > 60 ? ' 후' : '') + ')' }; }
      return { idx: -1, text: '수업 끝' };
    }
    function phase() {   // 평일(등교일)의 청소/종례 시간대인지
      var k = kst(), iso = isoOf(k), dow = k.getUTCDay(), m = k.getUTCHours() * 60 + k.getUTCMinutes();
      if (dow < 1 || dow > 5) return null;
      if ((D.events || []).some(function (e) { return e.noSchool && e.date <= iso && iso <= (e.end || e.date); })) return null;
      var E = SCe();
      if (m >= mins(E.cs) && m < mins(E.js)) return 'clean';
      if (m >= mins(SC.hs) && m < mins(SC.he)) return 'jo';
      if (m >= mins(E.js) && m < mins(E.ee)) return 'jongrye';
      return null;
    }
    function gameBusy() { return !!(window.Game26 && window.Game26.active && window.Game26.active()); }
    var lastClock = '', lastDate = '', lastPeriodText = '';
    function tick() {
      if (document.hidden || gameBusy()) return;
      var k = kst(), clkS = pad(k.getUTCHours()) + ':' + pad(k.getUTCMinutes());
      if (clkS !== lastClock) { lastClock = clkS; clockEl.textContent = clkS; }
      var dtS = (k.getUTCMonth() + 1) + '월 ' + k.getUTCDate() + '일 ' + DOW[k.getUTCDay()] + '요일';
      if (dtS !== lastDate) { lastDate = dtS; dateEl.textContent = dtS; }
      var p = curPeriod(), pTxt = p.text;
      if (mode === 'today' && p.idx !== lastIdx) { lastIdx = p.idx; paintToday(true); }
      var ph = phase(), cls = p.idx >= 0 ? 'live' : '';
      var nowSec = k.getUTCHours() * 3600 + k.getUTCMinutes() * 60 + k.getUTCSeconds(), toJo = mins(SC.hs) * 60 - nowSec, dw = k.getUTCDay();
      if (dw >= 1 && dw <= 5 && toJo > 0 && nowSec >= 6 * 3600 && !(D.events || []).some(function (e) { var i0 = isoOf(k); return e.noSchool && e.date <= i0 && i0 <= (e.end || e.date); })) {   // 조회 시작 전 카운트다운
        pTxt = '조회까지 ' + (toJo >= 3600 ? Math.floor(toJo / 3600) + ':' : '') + pad(Math.floor(toJo % 3600 / 60)) + ':' + pad(toJo % 60);
        cls = 'ks-cdchip' + (toJo <= 60 ? ' soon' : '');
      }
      if (ph) { pTxt = ph === 'clean' ? '청소 시간' : ph === 'jo' ? '조회 시간' : '종례 시간'; cls = 'live'; }
      if (pTxt !== lastPeriodText) { lastPeriodText = pTxt; periodEl.textContent = pTxt; periodEl.style.display = pTxt ? '' : 'none'; }
      periodEl.classList.remove('ks-cdchip', 'soon', 'live');
      if (cls) cls.split(' ').forEach(function (c) { periodEl.classList.add(c); });
      if (ph !== lastPhase) {   // 시간대가 바뀔 때 자동 전환 (설정에서 끌 수 있음)
        var prev = lastPhase; lastPhase = ph;
        if (SC.auto) {
          if (ph && mode === 'grade') { /* 등급컷을 보는 중이면 조회·청소·종례 시간이 돼도 화면을 뺏지 않음 */ }
          else if (ph) { jView = ph === 'jo' ? 'jo' : ph === 'jongrye' ? 'jong' : jView; setMode(ph === 'jo' ? 'jongrye' : ph); if (SC.chime) chime(); }
          else if (prev && (mode === 'clean' || mode === 'jongrye')) setMode('today');
        }
      }
      paintSuneung();
      if (barEl) {   // 자습: 지금 교시(일과 시간표) 기준 남은 시간
        var w = studyWin(), nowS = k.getUTCHours() * 3600 + k.getUTCMinutes() * 60 + k.getUTCSeconds();
        if (w) { cdEnd = w.e * 60; barEl.style.width = Math.max(0, Math.min(100, (nowS - w.s * 60) / Math.max(1, (w.e - w.s) * 60) * 100)).toFixed(1) + '%'; if (stLbl) stLbl.textContent = (w.brk ? '다음 수업 ' : (w.n + '교시 ') + '끝 ') + pad(Math.floor(w.e / 60)) + ':' + pad(w.e % 60); if (stRng) stRng.textContent = w.brk ? '쉬는 시간' : pad(Math.floor(w.s / 60)) + ':' + pad(w.s % 60) + ' ~ ' + pad(Math.floor(w.e / 60)) + ':' + pad(w.e % 60); }
        else { cdEnd = 0; barEl.style.width = '0'; if (stLbl) stLbl.textContent = '수업 시간이 아니에요'; if (stRng) stRng.textContent = ''; }
      }
      if (cdEl) { var left = Math.max(0, cdEnd - (k.getUTCHours() * 3600 + k.getUTCMinutes() * 60 + k.getUTCSeconds())); cdEl.textContent = pad(Math.floor(left / 60)) + ':' + pad(left % 60); }
    }
    var lastIdx = -2;

    // ---------- 안내 요약(조회/종례 끝 때 AI가 정리) 배너 ----------
    var sumBox = null;
    function paintSum() {
      if (!sumBox || !sumBox.isConnected) return; clear(sumBox); var sm = D.jongrye && D.jongrye.summary;
      if ((!sm || !sm.lines || !sm.lines.length) && D.jongrye && D.jongrye.hist && D.jongrye.hist.length) { var le = D.jongrye.hist[D.jongrye.hist.length - 1]; sm = le.summary && { lines: le.summary.lines, at: le.summary.at || le.at, kind: le.kind }; }
      if (!sm || !sm.lines || !sm.lines.length) { sumBox.style.display = 'none'; return; }
      sumBox.style.display = ''; var h1 = el('div', 'ks-sumh'); h1.appendChild(el('b', null, sm.kind === 'jo' ? '오늘 조회 요약' : sm.kind === 'jong' ? '오늘 종례 요약' : '오늘의 안내 요약')); h1.appendChild(el('small', null, hm(sm.at) + ' 정리')); sumBox.appendChild(h1);
      var ul = el('ul', 'ks-suml'); sm.lines.forEach(function (t) { ul.appendChild(el('li', null, t)); }); sumBox.appendChild(ul);
      sumBox.classList.add('ks-tap'); sumBox.onclick = function () { openFullText('📋 ' + h1.firstChild.textContent, sm.lines.join('\n'), hm(sm.at) + ' 정리'); };
    }

    // ---------- 오늘 대시보드 ----------
    var todayEl = null;
    function card(title, iconName, metaText) {
      var c = el('div', 'ks-card'), h = el('div', 'ks-ch');
      var ce = el('span', 'ks-ce'); ce.appendChild(svgIcon(iconName)); h.appendChild(ce);
      h.appendChild(el('b', null, title));
      if (metaText) h.appendChild(el('span', 'ks-cmeta', metaText));
      c.appendChild(h); return c;
    }
    function paintToday(keep) {
      if (!todayEl) { todayEl = el('div', 'ks-today'); }
      clear(todayEl); todayEl.classList.toggle('ks-noreveal', !!keep); var k = kst(), iso = isoOf(k), dow = k.getUTCDay();
      var noSchool = (D.events || []).filter(function (e) { return e.noSchool && e.date <= iso && iso <= (e.end || e.date); })[0];
      // 알림장
      var daily = (D.daily || {})[iso], items = (daily && daily.items) || [{ k: 'notice', t: '오늘 알림장이 아직 없어요' }];
      var c1 = card('오늘의 알림장', 'notice', daily && daily.items ? items.length + '건' : ''), ul = el('ul', 'ks-list');
      items.forEach(function (i) {
        var km = KIND_META[i.k] || KIND_META.notice, li = el('li', 'ks-ni ks-ni-' + km.cls);
        li.appendChild(el('span', 'ks-tag', km.label)); li.appendChild(el('span', 'ks-t', i.t)); li.classList.add('ks-tap'); li.addEventListener('click', function () { openFullText('📝 ' + km.label, i.t, dayLabel(iso)); }); ul.appendChild(li);
      });
      c1.appendChild(ul);
      var appUrl = /^https:/.test(location.protocol) ? location.origin + '/' : 'https://class-26.bldoijoa01.workers.dev/', qrSrc = function (n) { return 'https://api.qrserver.com/v1/create-qr-code/?size=' + n + 'x' + n + '&margin=8&data=' + encodeURIComponent(appUrl); };
      var qrRow = el('div', 'ks-appqr ks-tap'), qrImg = el('img'); qrImg.alt = '2-6 알림장 QR'; qrImg.src = qrSrc(240); qrImg.addEventListener('error', function () { qrImg.style.display = 'none'; });
      var qrTx = el('div'); qrTx.appendChild(el('b', null, '📱 폰으로 알림장 보기')); qrTx.appendChild(el('small', null, 'QR 스캔 → 2-6 알림장 · 누르면 크게')); qrRow.appendChild(qrImg); qrRow.appendChild(qrTx);
      qrRow.addEventListener('click', function () {
        var ov = el('div', 'ks-modal ks-fulltx'), cd = el('div', 'ks-mcard ks-qrbig'); cd.appendChild(el('h2', null, '📱 2-6 알림장 QR'));
        var big = el('img', 'ks-qrbig-img'); big.alt = 'QR'; big.src = qrSrc(600); cd.appendChild(big); cd.appendChild(el('div', 'ks-fullt', '휴대폰 카메라로 스캔하면 알림장이 열려요')); cd.appendChild(el('small', null, appUrl));
        var close = el('button', 'ks-btn big', '닫기'); close.type = 'button'; close.addEventListener('click', function () { ov.remove(); }); cd.appendChild(close); ov.appendChild(cd); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); document.body.appendChild(ov);
      });
      c1.appendChild(qrRow); todayEl.appendChild(c1);
      // 일과
      var c2 = card('오늘 일과', 'clock', DOW[dow] + '요일'), W = D.weekly, p = curPeriod(); c2.classList.add('ks-b');
      if (noSchool) c2.appendChild(el('div', 'ks-empty', '오늘은 ' + noSchool.title.replace(/\(.*\)/, '') + '이라 수업이 없어요'));
      else if (!W || dow < 1 || dow > 5) c2.appendChild(el('div', 'ks-empty', '주말이에요 · 휴식 시간'));
      else periods().forEach(function (P, i) {
        var cell = P.row && P.row.cells[dow - 1]; if (!cell) return;
        var name = cell.k === 'block' ? cell.b + ' 선택' : cell.t, isNow = i === p.idx, row = el('div', 'ks-tt' + (isNow ? ' now' : '')); row.dataset.s = P.s;
        row.appendChild(el('span', 'ks-tp', P.n + '교시')); row.appendChild(el('span', 'ks-tm', P.special ? hmStr(P.s) + '~' + hmStr(P.e) : hmStr(P.s))); row.appendChild(el('span', 'ks-ts', name));
        if (isNow) row.appendChild(el('span', 'ks-nowtag', '진행 중'));
        c2.appendChild(row);
      });
      var dsx = daySched(), lwx = lunchWin(); if (lwx && !noSchool && dow >= 1 && dow <= 5) { var lr = el('div', 'ks-tt lunch'); lr.appendChild(el('span', 'ks-tp', '점심')); lr.appendChild(el('span', 'ks-tm', hmStr(lwx.s) + '~' + hmStr(lwx.e))); lr.appendChild(el('span', 'ks-ts', '중식')); var rowsEl = c2.querySelectorAll('.ks-tt'), put = false; Array.prototype.forEach.call(rowsEl, function (re) { if (!put && +re.dataset.s > lwx.s) { c2.insertBefore(lr, re); put = true; } }); if (!put) c2.appendChild(lr); }
      if (dsx && dsx.clean && !noSchool && dow >= 1 && dow <= 5) { var cr = el('div', 'ks-tt'); cr.appendChild(el('span', 'ks-tp', '청소')); cr.appendChild(el('span', 'ks-tm', hmStr(dsx.clean.s) + '~' + hmStr(dsx.clean.e))); cr.appendChild(el('span', 'ks-ts', '청소 · 하교')); c2.appendChild(cr); }
      if (dsx && !noSchool && dow >= 1 && dow <= 5) { var tag = el('div', 'ks-ttnote', '특별 일과 · ' + dsx.title.replace(/\(.*?\)/g, '').trim() + (dsx.jong != null ? ' · 종례 ' + hmStr(dsx.jong) + ' 이후' : '')); c2.appendChild(tag); }
      todayEl.appendChild(c2);
      // 급식
      var c3 = card('오늘 급식', 'meal'); c3.classList.add('ks-c'); var meals = (D.today && D.today.date === iso ? D.today.meals : []) || [], hm = k.getUTCHours() * 60 + k.getUTCMinutes();
      var now = hm < 540 ? '조식' : hm < 840 ? '중식' : '석식';
      if (!meals.length) c3.appendChild(el('div', 'ks-empty', '오늘 급식 정보가 없어요'));
      meals.forEach(function (m) {
        var b = el('div', 'ks-meal' + (m.name === now ? ' now' : '')), h = el('div', 'ks-mh');
        h.appendChild(el('b', null, m.name));
        if (m.name === now) h.appendChild(el('span', 'ks-mbadge', '현재')); if (m.tag) h.appendChild(el('span', 'ks-mbadge', '⭐ ' + m.tag));
        if (m.kcal) h.appendChild(el('small', null, m.kcal + 'kcal'));
        b.appendChild(h); b.appendChild(el('div', 'ks-md', m.dishes.join(' · '))); b.classList.add('ks-tap'); b.addEventListener('click', function () { openFullText('🍚 오늘 ' + m.name, m.dishes.join('\n'), m.kcal ? m.kcal + 'kcal' : ''); }); c3.appendChild(b);
      });
      todayEl.appendChild(c3);
      // 다가오는 일정
      var c4 = card('다가오는 일정', 'calendar'); c4.classList.add('ks-d'); var up = (D.events || []).filter(function (e) { return !e.calOnly && Math.round((toUTC(e.end || e.date) - toUTC(iso)) / 86400000) >= 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 6);
      if (!up.length) c4.appendChild(el('div', 'ks-empty', '예정된 일정이 없어요'));
      up.forEach(function (e) { var d = Math.round((toUTC(e.date) - toUTC(iso)) / 86400000), r = el('div', 'ks-ev'); r.appendChild(el('span', 'ks-evt', e.title)); var badge = el('span', 'ks-dd' + (d <= 1 ? ' hot' : ''), d < 0 ? '진행 중' : d === 0 ? 'D-DAY' : 'D-' + d); r.appendChild(badge); r.classList.add('ks-tap'); r.addEventListener('click', function () { var ds = e.date + (e.end && e.end !== e.date ? ' ~ ' + e.end : ''); openFullText('📅 ' + e.title, ds + (d < 0 ? '\n진행 중' : d === 0 ? '\n오늘이에요!' : '\nD-' + d), e.noSchool ? '수업이 없는 날이에요' : ''); }); c4.appendChild(r); });
         // 홈(오늘) 화면: 다가오는 일정 카드 아래에 QR
      todayEl.appendChild(c4);
      // 청소
      var C = D.clean; if (C && C.zones && !noSchool && dow >= 1 && dow <= 5 && (!C.until || iso <= C.until) && (!C.from || iso >= C.from)) {
        var c5 = card('청소 당번', 'broom'); c5.classList.add('ks-e');
        C.zones.forEach(function (z) { (z.rows || []).forEach(function (r) { var row = el('div', 'ks-cl'); row.appendChild(el('span', 'ks-clp', (z.zone + ' ' + (r.task || '')).replace(/\(\d+\)/g, '').trim())); row.appendChild(el('span', 'ks-clw', r.who.join(', '))); c5.appendChild(row); }); });
        todayEl.appendChild(c5);
      }
      var xc = extraCards(iso); if (xc) todayEl.appendChild(xc);
      if (!keep) { main.scrollTop = 0; }
    }
    // ---- 학급 정보(오늘의 한마디·생일·1인 1역): 앱에서 교사·관리자가 입력, 칠판 오늘 화면 맨 아래에 표시 ----
    var CI = null, QUOTES = ['오늘 하루도 천천히, 그러나 꾸준히!', '작은 노력이 쌓이면 큰 변화가 돼요', '실수는 배움의 다른 이름이에요', '할 수 있다고 믿는 순간 이미 반은 온 거예요', '어제보다 한 걸음만 더!', '서로 도와주면 어려운 일도 가벼워져요', '지금의 땀방울이 내일의 나를 만들어요', '포기하지 않으면 끝이 아니에요', '친절한 한마디가 누군가의 하루를 바꿔요', '오늘 배운 것 하나만 기억해도 성공!', '쉬는 시간도 공부만큼 소중해요', '질문하는 사람이 가장 많이 배워요', '시작이 반이에요. 일단 펴 보자!', '비교는 어제의 나와 해요', '고마워요, 미안해요, 괜찮아요 — 세 마디면 충분해요', '집중 15분, 그 뒤엔 스트레칭!', '완벽하지 않아도 괜찮아요, 계속하는 게 중요해요', '웃는 얼굴이 우리 반의 분위기를 만들어요', '정리정돈은 마음정리의 시작', '오늘의 노력은 반드시 어딘가에서 빛나요'];
    function loadCI() { fetch('/api/classinfo', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { CI = j; if (mode === 'today') paintToday(true); } }).catch(function () {}); }
    setTimeout(loadCI, 2500); setInterval(loadCI, 10 * 60 * 1000);
    function extraCards(iso) {
      var parts = [], md = iso.slice(5), dayN = Math.floor((toUTC(iso) - toUTC(iso.slice(0, 4) + '-01-01')) / 86400000);
      var q = (CI && CI.quote) || QUOTES[dayN % QUOTES.length], xq = el('div', 'ks-xc ks-xq'); xq.appendChild(el('small', null, '💬 오늘의 한마디')); xq.appendChild(el('b', null, q)); parts.push(xq);
      var bd = (CI && CI.birthdays) || [], today = bd.filter(function (b) { return b.md === md; }).map(function (b) { return b.name; });
      var soon = bd.map(function (b) { var d = Math.round((toUTC(iso.slice(0, 4) + '-' + b.md) - toUTC(iso)) / 86400000); return { n: b.name, d: d, md: b.md }; }).filter(function (b) { return b.d > 0 && b.d <= 7; }).sort(function (a, b2) { return a.d - b2.d; });
      if (today.length || soon.length) { var xb = el('div', 'ks-xc ks-xb' + (today.length ? ' hot' : '')); xb.appendChild(el('small', null, '🎂 생일')); xb.appendChild(el('b', null, today.length ? today.join(', ') + ' 생일 축하해요! 🎉' : soon[0].n + ' · ' + soon[0].md.replace('-', '/') + ' (D-' + soon[0].d + ')')); parts.push(xb); }
      var roles = (CI && CI.roles) || []; if (roles.length) { var xr = el('div', 'ks-xc ks-xr'); xr.appendChild(el('small', null, '📌 1인 1역')); var rl = el('div', 'ks-xrl'); roles.slice(0, 14).forEach(function (r) { var s = el('span'); s.appendChild(el('i', null, r.role)); s.appendChild(document.createTextNode(' ' + r.who.join(', '))); rl.appendChild(s); }); xr.appendChild(rl); parts.push(xr); }
      var w = el('div', 'ks-extra'); parts.forEach(function (p) { w.appendChild(p); }); return w;
    }

    // ---------- 청소 시간 ----------
    function cleanZones() {
      var C = D.clean, iso = isoOf(kst()); if (!C || !C.zones || (C.until && iso > C.until) || (C.from && iso < C.from)) return null;
      return C.zones;
    }
    function banner(cls, iconName, title, sub, endHM, endLabel) {
      var b = el('div', 'ks-ban ' + cls), l = el('div', 'ks-banl'), ic = el('span', 'ks-bane');
      ic.appendChild(svgIcon(iconName)); l.appendChild(ic);
      var t = el('div'); t.appendChild(el('div', 'ks-bant', title)); if (sub) t.appendChild(el('div', 'ks-bans', sub)); l.appendChild(t); b.appendChild(l);
      cdEl = el('b', 'ks-cd'); cdEnd = mins(endHM) * 60; var r = el('div', 'ks-banr'); r.appendChild(el('small', null, endLabel)); r.appendChild(cdEl); b.appendChild(r); return b;
    }
    // 청소 체크: 이름을 누르면 ✓ (오늘 날짜로 서버에 저장 → 선생님·관리자가 앱에서 기록 확인)
    var CL = D.cleanlog || {}, chips = [], sumEl = null, cleanSeq = 0, cleanBusy = 0, cleanChain = Promise.resolve();
    function api(method, body) {
      return fetch('/api/clean', { method: method, headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    function chk(name) {
      var b = el('button', 'ks-who'); b.type = 'button'; b.dataset.name = name; chips.push(b); paintChip(b);
      b.addEventListener('click', function () {
        var now = Date.now();
        if (now - (b._tap || 0) < 350) return;   // 전자칠판 터치 바운스(이중 클릭) 방지
        b._tap = now;
        var done = !CL[name], seq = ++cleanSeq;
        if (done) CL[name] = now; else delete CL[name];
        chips.forEach(function (c) { if (c.dataset.name === name) paintChip(c); });
        paintSummary();
        cleanBusy++;
        cleanChain = cleanChain.then(function () { return api('POST', { name: name, done: done }); }).then(function (j) {
          cleanBusy--;
          if (seq === cleanSeq && j && j.log) { CL = j.log; paintChips(); }
        }).catch(function () {
          cleanBusy--;
          if (seq === cleanSeq) {
            if (done) delete CL[name]; else CL[name] = 1;
            chips.forEach(function (c) { if (c.dataset.name === name) paintChip(c); });
            paintSummary();
          }
        });
      }); return b;
    }
    function paintChip(b) {
      var n = b.dataset.name, on = !!CL[n];
      if (b._on === on && b.firstChild) return;
      b._on = on;
      b.classList.toggle('done', on);
      if (!b.firstChild) { b.appendChild(el('span', 'ks-ck', on ? '✓' : '')); b.appendChild(document.createTextNode(n)); }
      else { b.firstChild.textContent = on ? '✓' : ''; }
    }
    var zoneCards = [];
    function paintSummary() {
      var all = {}; chips.forEach(function (b) { all[b.dataset.name] = 1; });
      var tot = Object.keys(all).length, dn = Object.keys(all).filter(function (n) { return CL[n]; }).length;
      if (sumEl) {
        var pct = tot ? Math.round((dn / tot) * 100) : 0;
        sumEl.firstChild.textContent = '청소 완료 ' + dn + ' / ' + tot + '명 (' + pct + '%)';
        if (sumEl._bar) sumEl._bar.style.width = pct + '%';
        sumEl.classList.toggle('all', tot > 0 && dn === tot);
      }
      zoneCards.forEach(function (z) {
        var done = z.btns.length > 0 && z.btns.every(function (b) { return !!CL[b.dataset.name]; });
        z.el.classList.toggle('zdone', done);
      });
    }
    function paintChips() {
      chips.forEach(paintChip);
      paintSummary();
    }
    function pullLog() {
      if (cleanBusy > 0) return;
      var seq = cleanSeq;
      api('GET').then(function (j) {
        if (cleanBusy === 0 && seq === cleanSeq && j && j.logs) { CL = j.logs[j.today] || {}; paintChips(); }
      }).catch(function () {});
    }
    // ---- 고사 직전 최종 점검 체크리스트(학교 안내): 청소 화면 맨 위 카드. 눌러서 ✓ 하면 서버에 저장돼 새로고침해도 유지(그날 기준) ----
    var EXAM_CHECK = { from: '2026-12-04', until: '2026-12-07', groups: [
      ['1. 책상 배열 확인', ['고사 계획에 따라 각 학급 실정에 맞게 배치 (4열~5열 등)', '전체 이동 학생 수를 고려해 <b>책걸상 31개 반드시 확보</b>']],
      ['2. 학급 환경 정돈', ['모든 <b>게시판</b>의 모든 부착물 제거', '<b>책상</b> 위 오염(낙서·스티커 등) 제거 및 <b>서랍 속 비우기</b>', '<b>측면 책꽂이</b> 정리 및 개인 사물 비우기', '학급에 비치된 전자기기 <b>충전함 내부 모두 비우기</b>', '전자칠판 <b>전원 슬립모드</b> 후 <b>미닫이 칠판</b>으로 닫아두기']],
      ['3. 고사 관련 안내지 부착', ['학급 표지판에 <b>고사실(원반)-이동반 표찰</b> 부착 <span class="ks-chkr">※ 변경된 학급 배치도 참고</span>', '학급 LED 전광판 전원 OFF (혹은 고사실 표시)', '<b>정기시험 학생 유의사항</b> 및 <b>고사 시간표(A3)</b> 부착', '<b>선택과목 응시 현황</b> 부착 (교탁 위 혹은 칠판)', '시험 당일 칠판에 고사 정보 작성 (교시별·학년별 고사 정보, 학급별 재적-응시-결시 현황)', '<1학년-2학년> 자리 배치를 <b>열만 간단히</b> 칠판에 표시 (예: 1,3,5열 2학년 / 2,4열 1학년)']]
    ] };
    function chkCard() {
      var iso = isoOf(kst()); if (iso < EXAM_CHECK.from || iso > EXAM_CHECK.until) return null;
      var card = el('div', 'ks-zone ks-chkcard'), hdr = el('div', 'ks-zhdr'), tot = 0, items = [];
      var ttl = el('div', 'ks-zn', '📋 고사 직전 최종 점검'); hdr.appendChild(ttl); var badge = el('span', 'ks-zbadge', '0 / 0'); hdr.appendChild(badge); card.appendChild(hdr);
      var cols = el('div', 'ks-chkcols');
      EXAM_CHECK.groups.forEach(function (g) {
        var gb = el('div', 'ks-chkg'); gb.appendChild(el('div', 'ks-chkt', g[0]));
        g[1].forEach(function (t) {
          var id = ++tot, row = el('button', 'ks-chki'); row.type = 'button'; row.dataset.id = id;
          row.appendChild(el('span', 'ks-chkb', '')); var tx = el('span', 'ks-chkx'); tx.innerHTML = t; row.appendChild(tx);   // 고정 문구라 HTML 안전
          row.addEventListener('click', function () {
            var now = Date.now(); if (now - (row._tap || 0) < 350) return; row._tap = now;
            var key = 'chk:' + id, done = !CL[key]; if (done) CL[key] = now; else delete CL[key]; cleanSeq++; paint();
            cleanBusy++; cleanChain = cleanChain.then(function () { return api('POST', { name: key, done: done }); }).then(function () { cleanBusy--; }).catch(function () { cleanBusy--; });
          });
          items.push(row); gb.appendChild(row);
        });
        cols.appendChild(gb);
      });
      // 탭: 📋 점검 / 🪑 책걸상 배치 (시험실 402호·406호, 5열 6-6-6-7-6)
      var tabs = el('div', 'ks-chktabs'), desks = el('div', 'ks-dkwrap'), tabBtns = [], names = {};
      function deskRoom(title, tag, owners) {
        var r = el('div', 'ks-dkroom'), h2 = el('div', 'ks-dkh'); h2.appendChild(el('b', null, title)); h2.appendChild(el('span', null, tag)); r.appendChild(h2); r.appendChild(el('div', 'ks-dkpod', '교탁 · 칠판 (앞)'));
        var g = el('div', 'ks-dkgrid'), RW = [6, 6, 6, 7, 6];
        RW.forEach(function (n, ci) {
          var col = el('div', 'ks-dkcol'), own = owners[ci]; col.appendChild(el('div', 'ks-dkch' + (own ? ' me' : ''), (ci + 1) + '열 ' + (own ? '우리 반' : '1학년')));
          for (var ri = 0; ri < 7; ri++) { var d = el('div', 'ks-dk' + (ri >= n ? ' empty' : own ? ' me' : ' org')); if (ri < n) { if (own) { var no = own[ri]; d.appendChild(el('small', null, no + '번')); d.appendChild(el('b', null, names[no] || '')); } else d.appendChild(el('small', null, '1학년')); } col.appendChild(d); }
          g.appendChild(col);
        });
        r.appendChild(g); return r;
      }
      function seq(a, b2) { var o = []; for (var i = a; i <= b2; i++) o.push(i); return o; }
      function paintDesks() {
        clear(desks);
        desks.appendChild(deskRoom('4층 406호 (표찰 1-6)', '앞번호 1~13번 · 1학년 18명 + 우리 반 13명', [null, seq(1, 6), null, seq(7, 13), null]));
        desks.appendChild(deskRoom('4층 402호 (표찰 2-6)', '뒷번호 14~31번 · 우리 반 18명 + 1학년 13명', [seq(14, 19), null, seq(20, 25), null, seq(26, 31)]));
      }
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (s0) { names[s0.n] = s0.name; }); if (card.isConnected) paintDesks(); }).catch(function () {});
      paintDesks();
      var curTab = 'chk'; try { curTab = load('ks_chktab') === 'desk' ? 'desk' : 'chk'; } catch (e) {}
      function showTab(t) { curTab = t; store('ks_chktab', t); cols.hidden = t !== 'chk'; desks.hidden = t !== 'desk'; tabBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); }); }
      [['chk', '📋 점검 체크리스트'], ['desk', '🪑 책걸상 배치']].forEach(function (x) { var b = el('button', 'ks-chip', x[1]); b.type = 'button'; b.dataset.t = x[0]; b.addEventListener('click', function () { showTab(x[0]); }); tabBtns.push(b); tabs.appendChild(b); });
      card.appendChild(tabs); card.appendChild(cols); card.appendChild(desks); showTab(curTab);
      function paint() { var n = 0; items.forEach(function (r) { var on = !!CL['chk:' + r.dataset.id]; r.classList.toggle('on', on); r.firstChild.textContent = on ? '✓' : ''; if (on) n++; }); badge.textContent = n + ' / ' + tot; ttl.textContent = '📋 고사 직전 최종 점검  ' + n + ' / ' + tot + (n === tot ? '  ✅ 완료!' : ''); card.classList.toggle('alldone', n === tot); }
      paint(); var iv2 = setInterval(function () { if (card.isConnected) paint(); }, 2000); cleanups.push(function () { clearInterval(iv2); });
      return card;
    }
    function paintClean() {
      chips = []; zoneCards = []; var box = el('div', 'ks-cleanbox'), zs = cleanZones();
      box.appendChild(banner('clean', 'clean', '차분하게 청소 시간', SCe().cs + ' ~ ' + SCe().js + ' · 맡은 구역을 조용히 정리해요', SCe().js, '종례까지'));
      sumEl = el('div', 'ks-sumbar');
      var sumTxt = el('div', 'ks-sumtxt', '청소 완료 0 / 0명 (0%)');
      var prog = el('div', 'ks-cprog'), fill = el('div', 'ks-cprog-fill'); prog.appendChild(fill);
      sumEl.appendChild(sumTxt); sumEl.appendChild(prog); sumEl._bar = fill;
      var grid = el('div', 'ks-zones');
      if (!zs) grid.appendChild(el('div', 'ks-empty big', '이번 달 청소배정표가 없어요 · 학급 구역을 함께 정리해요'));
      else zs.forEach(function (z) {
        var c = el('div', 'ks-zone'), zBtns = [];
        var hdr = el('div', 'ks-zhdr');
        hdr.appendChild(el('div', 'ks-zn', z.zone.replace(/\(\d+\)/g, '').trim()));
        hdr.appendChild(el('span', 'ks-zbadge', '✓ 완료'));
        c.appendChild(hdr);
        if (z.note) c.appendChild(el('div', 'ks-zt', z.note));
        (z.rows || []).forEach(function (r) {
          var row = el('div', 'ks-zr');
          if (r.task) row.appendChild(el('span', 'ks-ztask', r.task.replace(/\(\d+\)/g, '')));
          var zw = el('span', 'ks-zw');
          r.who.forEach(function (nm) { var btn = chk(nm); zBtns.push(btn); zw.appendChild(btn); });
          row.appendChild(zw); c.appendChild(row);
          if (r.handover) c.appendChild(el('div', 'ks-zh', '인수인계 ' + r.handover));
        });
        zoneCards.push({ el: c, btns: zBtns });
        grid.appendChild(c);
      });
      var cc = chkCard(); if (cc) box.appendChild(cc);
      box.appendChild(sumEl); box.appendChild(grid); main.appendChild(box); paintChips(); pullLog();
      var iv = setInterval(pullLog, 15000); cleanups.push(function () { clearInterval(iv); sumEl = null; chips = []; zoneCards = []; });
    }
    function tomorrowItems() {   // 종례 때 알려 줄 내일 일정
      var tm = new Date(kst().getTime() + 86400000), iso = isoOf(tm), out = [];
      (D.events || []).forEach(function (e) { if (e.calOnly) return; var s = e.date, en = e.end || e.date; if (s === iso) out.push('내일 ' + e.title + (e.note ? ' · ' + e.note.split(' · ')[0] : '')); else if (en === iso && en > s) out.push('내일 마감 · ' + e.title); });
      return out.slice(0, 6);
    }
    // ---------- 종례 ----------
    var JR = D.jongrye || null, jrBox = null, histBox = null, jView = null;   // jView: 'jo'(조회) | 'jong'(종례), 비어 있으면 오전=조회 오후=종례
    // 안내사항에 받아쓰기 통합: 🎙를 켜면 말씀이 글자로 안내사항 끝에 줄 단위로 쌓이고 바로 저장·학생 반영 (소리는 저장 안 함)
    var dictOn = false, dictRec = null, dictInterim = '', dictMsg = '', dictFail = 0, dictAt = 0, jrPending = 0, jrQ = Promise.resolve(), jrLive = null;
    function jrSave(text) {
      jrPending++;
      jrQ = jrQ.then(function () { return fetch('/api/jongrye', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify({ text: text }) }).then(function (r) { return r.json(); }); })
        .then(function (j) { jrPending--; if (j && j.ok && jrPending === 0 && !dictOn) { JR = j.rec || null; D.jongrye = JR; paintJrNote(); } }).catch(function () { jrPending--; });
    }
    function jrSet(text) { JR = text ? { text: text, by: '받아쓰기', at: Date.now() } : null; D.jongrye = JR; paintJrNote(); jrSave(text); }
    // 받아쓰기는 문장을 한 문단으로 쭉 이어 붙임(줄바꿈 없음). 기존 안내사항(dictBase) 뒤에 새 문단으로 시작
    var dictBase = '', dictSent = [];
    function dictText() { return dictBase + (dictSent.length ? (dictBase ? '\n' : '') + dictSent.join(' ') : ''); }
    function dictAppend(line) {
      // 일부 기기(안드로이드 크롬)는 확정 결과를 '앞 문장+새 단어'로 계속 다시 보내므로: 직전 문장의 연장이면 교체, 같거나 더 짧으면 무시
      var n = function (x) { return x.replace(/\s+/g, ''); }, last = dictSent[dictSent.length - 1];
      if (last) {
        if (n(line) === n(last) || n(last).indexOf(n(line)) === 0) return;
        if (n(line).indexOf(n(last)) === 0) dictSent[dictSent.length - 1] = line; else dictSent.push(line);
      } else dictSent.push(line);
      var t = dictText();
      while (t.length > 800) { if (dictBase) { var i = dictBase.indexOf('\n'); dictBase = i > -1 ? dictBase.slice(i + 1) : ''; } else if (dictSent.length > 1) dictSent.shift(); else break; t = dictText(); }
      jrSet(t.slice(-800));
    }
    function fitNote(t) {   // 한 화면에: 줄이 많으면 옆 칸으로 이어 붙이고, 그래도 넘치면 글자를 줄임
      t.classList.remove('cols'); t.style.height = ''; t.style.fontSize = '';
      var lim = window.innerHeight * 0.34; if (t.scrollHeight <= lim) return;
      t.classList.add('cols'); t.style.height = lim + 'px';
      var fs = 1.65; for (var i = 0; i < 14 && t.scrollWidth > t.clientWidth + 2 && fs > 0.8; i++) { fs -= 0.1; t.style.fontSize = fs + 'em'; }
    }
    var dictBadge = null;
    function paintBadge() {
      if (dictBadge) { dictBadge.remove(); dictBadge = null; }
      if (!dictOn || mode === 'jongrye') return;   // 안내사항 화면에서는 카드에 표시되므로 다른 화면에서만 작은 표시
      dictBadge = el('button', 'ks-recbadge', '🔴 받아쓰기 중 · 누르면 끝내기'); dictBadge.type = 'button'; dictBadge.addEventListener('click', function () { dictStop(); }); root.appendChild(dictBadge);
    }
    function dictStop(msg) {
      dictOn = false; dictInterim = ''; dictMsg = msg || ''; try { if (nativeOk()) window.AndroidApp.sttStop(); } catch (e) {} aiStopAll(); if (dictRec) { try { dictRec.onend = null; dictRec.stop(); } catch (e) {} dictRec = null; } paintJrNote(); paintBadge();
    }
    // ---- 고정밀 받아쓰기(AI): 마이크 소리를 5~12초 조각으로 잘라 서버(Whisper)에 보내 글자로 받음. 무음 조각은 보내지 않음 ----
    var aiQBusy = 0, aiStream = null, aiRec = null, aiCtx = null, aiQ = Promise.resolve(), aiTimer = 0, aiSeg = null;
    function engine() { return load('ks_stt2') === 'ai' ? 'ai' : 'chrome'; }   // 기본은 '기본 인식'(브라우저 음성 인식: 즉시 반영). AI 인식은 느리고 엉뚱한 말이 섞여서 원할 때만 켜는 방식
    function aiStopAll() { clearInterval(aiTimer); aiTimer = 0; try { if (aiRec && aiRec.state !== 'inactive') { aiSeg = null; aiRec.stop(); } } catch (e) {} aiRec = null; if (aiStream) { aiStream.getTracks().forEach(function (t) { t.stop(); }); aiStream = null; } if (aiCtx) { try { aiCtx.close(); } catch (e) {} aiCtx = null; } }
    function aiUpload(blob) {   // 서버 요청은 바로 병렬로 보내고(대기열에 쌓이지 않게), 화면에 넣는 건 말한 순서대로
      if (!dictOn) return; aiQBusy++; dictInterim = '🎧 인식 중 …'; if (jrLive && jrLive.isConnected) jrLive.textContent = dictInterim;
      var req = fetch('/api/stt', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': blob.type || 'audio/webm' }, body: blob }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); });
      aiQ = aiQ.then(function () {
        return req.then(function (j) { aiQBusy = Math.max(0, aiQBusy - 1); if (!aiQBusy) { dictInterim = ''; if (jrLive && jrLive.isConnected) jrLive.textContent = ''; } if (!dictOn) return; if (j && j.ok) { dictMsg = ''; if (j.text) return aiReveal(j.text); } else if (j && (j.error === 'no_ai' || j.error === 'ai_fail')) { dictMsg = 'AI 받아쓰기를 쓸 수 없어요 → 기본(크롬) 방식으로 바꿔요'; store('ks_stt2', 'chrome'); stopAiStartChrome(); } })
          .catch(function () { aiQBusy = Math.max(0, aiQBusy - 1); dictMsg = '연결이 불안정해요 · 자동으로 다시 시도 중'; paintJrNote(); });
      });
    }
    function aiReveal(text) {   // 받아온 문장을 한 번에 툭 넣지 않고 단어 단위로 빠르게 타이핑하듯 보여 줌(체감 속도↑). 저장은 다 나온 뒤 한 번만
      return new Promise(function (res) {
        var n = function (x) { return x.replace(/\s+/g, ''); }, last = dictSent[dictSent.length - 1];
        if (last && (n(text) === n(last) || n(last).indexOf(n(text)) === 0)) return res();
        var words = text.split(' '), i = 0, idx, replace = last && n(text).indexOf(n(last)) === 0;
        if (replace) idx = dictSent.length - 1; else { dictSent.push(''); idx = dictSent.length - 1; }
        var iv = setInterval(function () {
          i += Math.max(1, Math.ceil(words.length / 12));
          if (i >= words.length || !dictOn) { clearInterval(iv); dictSent[idx] = text; var t = dictText(); while (t.length > 800 && dictSent.length > 1) { dictSent.shift(); idx--; t = dictText(); } jrSet(t.slice(-800)); res(); }
          else { dictSent[idx] = words.slice(0, i).join(' '); JR = { text: dictText(), by: '받아쓰기', at: Date.now() }; D.jongrye = JR; paintJrNote(); }
        }, 55);
      });
    }
    function stopAiStartChrome() { aiStopAll(); if (dictOn) dictRun(); paintJrNote(); }
    function aiRun() {
      if (!navigator.mediaDevices || !window.MediaRecorder) { store('ks_stt2', 'chrome'); dictMsg = '이 브라우저는 AI 받아쓰기를 지원하지 않아 기본 방식으로 바꿨어요'; dictRun(); return; }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (stream) {
        if (!dictOn) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        aiStream = stream; var C = window.AudioContext || window.webkitAudioContext; aiCtx = new C(); var an = aiCtx.createAnalyser(); an.fftSize = 1024; aiCtx.createMediaStreamSource(stream).connect(an); var data = new Uint8Array(an.fftSize);
        var mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0] || '';
        var nf = 0.008;   // 주변 소음 크기(조용할 때 계속 갱신): 말소리 기준을 환경에 맞춰 자동으로 잡음
        function startSeg() {
          var chunks = [], rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), seg = { t0: Date.now(), sp: 0, peak: 0, quietSince: 0, rec: rec }; aiSeg = seg; aiRec = rec;
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () { if ((seg.sp >= 6 || (seg.sp >= 2 && seg.peak > 0.06)) && chunks.length) aiUpload(new Blob(chunks, { type: rec.mimeType || 'audio/webm' })); };   // 말소리가 0.6초 이상 있었던 조각 + 0.2초 이상이면서 소리가 또렷하게 큰 짧은 한마디('네', '응')만 전송(잡음만 있는 조각을 AI에 보내면 엉뚱한 말을 지어냄)
          rec.start();
        }
        aiTimer = setInterval(function () {   // 0.1초마다 소리 크기 감시: 말이 1.5초 이상 쌓인 뒤 0.35초 쉬면 그 자리에서 자르고(문장 끝), 5초가 넘으면 무조건 자름 → 짧게 끊어 보내 빨리 반영
          if (!aiSeg) return; an.getByteTimeDomainData(data); var sum = 0; for (var i = 0; i < data.length; i++) { var v = (data[i] - 128) / 128; sum += v * v; } var rms = Math.sqrt(sum / data.length), now = Date.now();
          var thr = Math.max(0.018, nf * 2.8), talk = rms > thr;
          if (!talk) nf = nf * 0.97 + rms * 0.03;
          if (talk) { aiSeg.sp++; aiSeg.quietSince = 0; if (rms > aiSeg.peak) aiSeg.peak = rms; } else if (!aiSeg.quietSince) aiSeg.quietSince = now;
          var age = now - aiSeg.t0;
          dictInterim = aiSeg.sp >= 3 ? '🎙 듣는 중 ●●●' : ''; if (jrLive && jrLive.isConnected && dictInterim.indexOf('🎙') === 0) jrLive.textContent = dictInterim; else if (jrLive && jrLive.isConnected && aiQBusy === 0) jrLive.textContent = '';
          var sentenceEnd = (age > 1500 && aiSeg.sp >= 6 && aiSeg.quietSince && now - aiSeg.quietSince > 350) || (age > 900 && aiSeg.sp >= 2 && aiSeg.sp < 6 && aiSeg.peak > 0.06 && aiSeg.quietSince && now - aiSeg.quietSince > 650);   // 짧은 한마디는 0.65초 쉬면 바로 보냄
          if (sentenceEnd || age > 5000 || (age > 3000 && aiSeg.sp < 2)) { var r = aiSeg.rec; startSeg(); try { r.stop(); } catch (e) {} }   // 새 조각을 먼저 시작하고 이전 조각을 멈춰서 끊기는 순간의 말도 겹쳐 녹음
        }, 100);
        startSeg();
      }).catch(function () { dictStop('마이크 사용을 허용해 주세요 (주소창 왼쪽 자물쇠)'); });
    }
    // ---- 앱(APK) 안에서는 앱이 직접 끊김 없이 녹음해 서버 Whisper로 받아쓰기(고성능). 브라우저 음성 인식·MediaRecorder 방식보다 말이 빠지지 않음 ----
    function nativeOk() { try { return !!(window.AndroidApp && window.AndroidApp.sttAvailable && window.AndroidApp.sttAvailable()); } catch (e) { return false; } }
    function basicOk() { try { return !!(window.AndroidApp && window.AndroidApp.sttBasicAvailable && window.AndroidApp.sttBasicAvailable()); } catch (e) { return false; } }
    function nativeBasic() { return nativeOk() && basicOk() && engine() !== 'ai'; }   // 앱 안에서도 '기본 인식'(바로 글자) / '고성능 인식'(Whisper) 선택
    function nativeRun() {
      window.__sttEvent = function (e) {
        if (!e) return;
        if (e.type === 'on') { dictMsg = ''; paintJrNote(); return; }
        if (e.type === 'off') { if (dictOn) dictStop('받아쓰기가 멈췄어요 · 다시 눌러 주세요'); return; }
        if (!dictOn) return;
        if (e.type === 'partial') { dictInterim = e.text || ''; paintJrNoteSoon(); return; }
        if (e.type === 'final') { dictInterim = ''; if (e.text && e.text.trim()) dictAppend(e.text.trim()); return; }
        if (e.type === 'sp') { if (nativeBasic()) { if (jrLive && jrLive.isConnected && !dictInterim) jrLive.textContent = '🎙 듣는 중 ●●●'; } else if (!aiQBusy) { dictInterim = '🎙 듣는 중 ●●●'; if (jrLive && jrLive.isConnected) jrLive.textContent = dictInterim; } }
        else if (e.type === 'busy') { aiQBusy = e.n || 0; dictInterim = aiQBusy ? '🎧 인식 중 …' : ''; if (jrLive && jrLive.isConnected) jrLive.textContent = dictInterim; }
        else if (e.type === 'text') { dictMsg = ''; aiQ = aiQ.then(function () { return dictOn ? aiReveal(e.text) : null; }); }
        else if (e.type === 'err') { dictMsg = e.msg || '받아쓰기 오류'; paintJrNote(); }
      };
      try { if (nativeBasic()) window.AndroidApp.sttBasicStart(); else window.AndroidApp.sttStart(); } catch (e) { dictStop('받아쓰기를 시작하지 못했어요'); }
    }
    function dictRun() {
      if (nativeOk()) { nativeRun(); return; }
      if (engine() === 'ai') { aiRun(); return; }
      if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { aiRun(); return; }   // 브라우저 음성 인식이 없으면(앱 화면 등) AI 방식으로
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = new SR(); dictRec = r; r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; dictAt = Date.now();
      r.onresult = function (e) { var interim = ''; for (var i = e.resultIndex; i < e.results.length; i++) { var t = e.results[i][0].transcript; if (e.results[i].isFinal) { if (t.trim()) dictAppend(t.trim()); } else interim += t; } dictInterim = interim; paintJrNoteSoon(); };   // 말하는 대로 흐린 글자가 바로 문단 끝에 이어 보이고, 확정되면 진해짐
      r.onspeechstart = function () { if (jrLive && jrLive.isConnected && !dictInterim) jrLive.textContent = '🎙 듣는 중 ●●●'; };
      r.onerror = function (e) { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') dictStop('마이크 사용을 허용해 주세요 (주소창 왼쪽 자물쇠)'); else if (e.error === 'network' || e.error === 'audio-capture') { dictMsg = '연결이 불안정해요 (' + (e.error === 'network' ? '인터넷' : '마이크') + ') · 자동으로 다시 시도 중'; paintJrNote(); } };
      r.onend = function () {   // 크롬은 말이 없으면 끊김 → 다시 이어 듣되, 금방 계속 끊기면(소리 나는 기기에서 반복음 방지) 멈춤
        if (!dictOn) return; if (dictInterim && dictInterim.trim() && dictInterim.indexOf('🎙') !== 0 && dictInterim.indexOf('🎧') !== 0) { dictAppend(dictInterim.trim()); } dictInterim = ''; var ran = Date.now() - dictAt;   // 끊기는 순간 아직 확정 안 된 말도 버리지 않고 저장
         dictFail = ran < 4000 ? Math.min(dictFail + 1, 6) : 0;   // 끄기 전까지는 계속 이어 듣되, 자꾸 끊기면 간격을 늘려 반복음을 줄임
        setTimeout(function () { if (dictOn) { try { dictRun(); } catch (e2) { dictFail = 6; setTimeout(function () { if (dictOn) { try { dictRun(); } catch (e3) {} } }, 5000); } } }, ran < 4000 ? Math.min(1200 + dictFail * 1200, 8000) : 0);   // 정상적으로 듣다 끊긴 경우는 거의 바로 이어 들음
      };
      try { r.start(); } catch (e) { dictStop('받아쓰기를 시작하지 못했어요'); }
    }
    function dictToggle() {
      if (dictOn) { dictStop(); return; }
      if (!(window.SpeechRecognition || window.webkitSpeechRecognition) && !nativeOk() && !(navigator.mediaDevices && window.MediaRecorder)) { dictMsg = '이 브라우저는 받아쓰기를 지원하지 않아요 (크롬을 써 주세요)'; paintJrNote(); return; }
      dictOn = true; dictFail = 0; dictMsg = ''; dictBase = (JR && JR.text) || ''; dictSent = []; dictRun(); paintJrNote(); paintBadge();
    }
    // ---- 지난 조회/종례: 가장 최근 기록 1개를 기본으로 보여 주고, 버튼으로 최근 45일을 더 봄 ----
    var pastCache = null, pastAt = 0, pastBox = null;
    function loadPast(cb) {
      if (pastCache && Date.now() - pastAt < 60000) { cb(pastCache); return; }
      fetch('/api/jongrye?days=45', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.logs) { pastCache = j; pastAt = Date.now(); cb(j); } else cb(pastCache); }).catch(function () { cb(pastCache); });
    }
    function pastEntries(j, skipToday) {   // 날짜 최신순 → 같은 날은 늦게 끝낸 것부터. {iso, kind, at, text, lines}
      var out = []; if (!j || !j.logs) return out;
      Object.keys(j.logs).sort().reverse().forEach(function (iso) {
        if (skipToday && iso === j.today) return;
        var r = j.logs[iso], list = [];
        (r.hist || []).forEach(function (e) { list.push({ iso: iso, kind: e.kind, at: e.at, text: e.text || '', lines: (e.summary && e.summary.lines) || [] }); });
        if (r.text) list.push({ iso: iso, kind: r.kind || null, at: r.at, text: r.text, lines: (r.summary && r.summary.lines) || [] });
        list.sort(function (p, q) { return (q.at || 0) - (p.at || 0); }); out = out.concat(list);
      });
      return out;
    }
    function dayLabel(iso) { var p = iso.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); return (+p[1]) + '월 ' + (+p[2]) + '일 ' + '일월화수목금토'.charAt(d.getUTCDay()) + '요일'; }
    function entryCard(e, open) {
      var KL = { jo: '🌅 조회', jong: '📣 종례' }, d = el('details', 'ks-hcard'); d.open = !!open;
      var sm = el('summary'); sm.appendChild(el('b', null, dayLabel(e.iso) + ' · ' + (KL[e.kind] || '📢 안내'))); if (e.at) sm.appendChild(el('small', null, ' · ' + hm(e.at))); d.appendChild(sm);
      var lines = e.lines.length ? e.lines : (e.text ? e.text.split(/\n+/).filter(Boolean).slice(0, 6) : []), ul = el('ul', 'ks-suml'); lines.forEach(function (t) { ul.appendChild(el('li', null, t)); }); d.appendChild(ul);
      if (e.text && e.lines.length) { var rb = el('button', 'ks-chip', '원문 보기'), raw = el('div', 'ks-hraw', e.text); raw.hidden = true; rb.type = 'button'; rb.addEventListener('click', function () { raw.hidden = !raw.hidden; rb.textContent = raw.hidden ? '원문 보기' : '원문 접기'; }); d.appendChild(rb); d.appendChild(raw); }
      return d;
    }
    function openPastModal() {
      var ov = el('div', 'ks-modal'), card = el('div', 'ks-mcard ks-pastm'); card.appendChild(el('h2', null, '📜 지난 조회/종례')); var body = el('div', 'ks-pastl'); body.appendChild(el('div', 'ks-note', '불러오는 중…')); card.appendChild(body);
      var close = el('button', 'ks-btn', '닫기'); close.type = 'button'; close.addEventListener('click', function () { ov.remove(); }); card.appendChild(close); ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
      loadPast(function (j) {
        clear(body); var list = pastEntries(j, false); if (!list.length) { body.appendChild(el('div', 'ks-note', '아직 저장된 조회/종례 기록이 없어요.')); return; }
        var last = ''; list.forEach(function (e) { body.appendChild(entryCard(e, e === list[0])); });
      });
    }
    function paintPast() {
      if (!pastBox) return; clear(pastBox);
      var more = el('button', 'ks-btn', '더 보기 · 최근 45일 →'); more.type = 'button'; more.addEventListener('click', openPastModal);
      var todayHas = !!(JR && JR.hist && JR.hist.length);   // 오늘 이미 끝낸 게 있으면 위 카드가 가장 최근 기록이라 따로 안 띄움
      loadPast(function (j) {
        if (!pastBox) return; clear(pastBox);
        if (todayHas) pastBox.appendChild(el('div', 'ks-pasth', '📜 지난 기록'));
        if (!todayHas) { var e = pastEntries(j, true)[0]; if (!e) pastBox.appendChild(el('div', 'ks-note', '아직 지난 조회/종례 기록이 없어요')); if (e) { pastBox.appendChild(el('div', 'ks-pasth', '📜 가장 최근 기록')); pastBox.appendChild(entryCard(e, true)); } }
        pastBox.appendChild(more);
      });
    }
    function paintHist() {   // 이미 끝낸 조회/종례의 요약본(접을 수 있는 카드)
      if (!histBox) return; clear(histBox);
      var KL = { jo: '오늘 조회 요약', jong: '오늘 종례 요약' };
      ((JR && JR.hist) || []).forEach(function (e, i, arr) {
        var d = el('details', 'ks-hcard'); if (i === arr.length - 1) d.open = true;
        var sm = el('summary'); sm.appendChild(el('b', null, KL[e.kind] || '안내 요약')); if (e.at) sm.appendChild(el('small', null, ' · ' + hm(e.at) + ' 정리')); d.appendChild(sm);
        var ul = el('ul', 'ks-suml'); ((e.summary && e.summary.lines) || []).forEach(function (t) { ul.appendChild(el('li', null, t)); }); d.appendChild(ul);
        var rawBtn = el('button', 'ks-chip', '원문 보기'), raw = el('div', 'ks-hraw', e.text || ''); raw.hidden = true; rawBtn.type = 'button'; rawBtn.addEventListener('click', function () { raw.hidden = !raw.hidden; rawBtn.textContent = raw.hidden ? '원문 보기' : '원문 접기'; });
        d.appendChild(rawBtn); d.appendChild(raw); histBox.appendChild(d);
      });
    }
    var jrSoonT = 0;
    function paintJrNoteSoon() { if (jrSoonT) return; jrSoonT = setTimeout(function () { jrSoonT = 0; paintJrNote(); }, lite ? 350 : 160); }   // 받아쓰기 중간 글자는 자주 그리지 않음(레이아웃 계산이 무거움)
    function paintJrNote(flash) {
      paintHist();
      if (!jrBox) return; clear(jrBox); jrLive = null; jrBox.classList.toggle('rec', dictOn);
      var hdr = el('div', 'ks-jnote-h');
      var ttl = el('span', 'ks-jtitle'); ttl.appendChild(svgIcon('announce')); ttl.appendChild(document.createTextNode('오늘의 안내사항')); hdr.appendChild(ttl);
      if (JR && JR.text) { var meta = (JR.by ? JR.by + ' · ' : '') + (JR.at ? hm(JR.at) : ''); if (meta) hdr.appendChild(el('small', 'ks-jnote-m', meta)); }
      var tools = el('span', 'ks-jtools');
      var mic = el('button', 'ks-chip' + (dictOn ? ' on rec' : ''), dictOn ? '듣는 중 · 끝내기' : '받아쓰기'); mic.type = 'button'; mic.addEventListener('click', dictToggle); tools.appendChild(mic);
      var eng = el('button', 'ks-chip', nativeOk() ? (nativeBasic() ? '기본 인식' : '🎯 고성능 인식') : engine() === 'ai' ? 'AI 인식' : '기본 인식'); eng.type = 'button'; eng.title = '받아쓰기 방식 바꾸기'; if (nativeOk() && !basicOk()) eng.disabled = true; else eng.addEventListener('click', function () { store('ks_stt2', engine() === 'ai' ? 'chrome' : 'ai'); var was = dictOn; if (was) { dictStop(); dictToggle(); } else paintJrNote(); }); tools.appendChild(eng);
      if (JR && JR.text) { var un = el('button', 'ks-chip', '마지막 줄 지우기'); un.type = 'button'; un.addEventListener('click', function () { if (dictSent.length) { dictSent.pop(); jrSet(dictText()); return; } var L = JR.text.split('\n'); L.pop(); dictBase = L.join('\n'); jrSet(dictBase); }); tools.appendChild(un);
        var all = el('button', 'ks-chip', '전체 지우기'), armed = null; all.type = 'button';
        all.addEventListener('click', function () { if (!armed) { all.textContent = '한 번 더 누르면 삭제'; all.classList.add('rec'); armed = setTimeout(function () { armed = null; all.textContent = '전체 지우기'; all.classList.remove('rec'); }, 3000); return; } clearTimeout(armed); armed = null; dictBase = ''; dictSent = []; jrSet(''); });   // 실수 방지: 3초 안에 한 번 더 누르면 삭제
        tools.appendChild(all); }
      hdr.appendChild(tools); jrBox.appendChild(hdr);
      if (dictMsg) jrBox.appendChild(el('div', 'ks-jnote-e', dictMsg));
      var liveTxt = dictOn && dictInterim && engine() === 'chrome' ? dictInterim : '';   // 기본(크롬) 인식: 말하는 중인 글자를 바로 이어서 보여 줌
      if ((JR && JR.text) || liveTxt) {
        var nt = el('div', 'ks-jnote-t'), lines = ((JR && JR.text) || '').split('\n').filter(function (x) { return x.trim(); }), lastEl = null;
        lines.forEach(function (ln) { lastEl = el('div', 'ks-jline', ln); nt.appendChild(lastEl); });
        if (liveTxt) { var host = (dictSent.length && lastEl) ? lastEl : nt.appendChild(el('div', 'ks-jline')); host.appendChild(el('span', 'ks-jinterim', (host.textContent ? ' ' : '') + liveTxt)); }
        jrBox.appendChild(nt); jrBox.classList.remove('empty'); if (jrBox.isConnected) fitNote(nt);
      }
      else if (!liveTxt) { jrBox.appendChild(el('div', 'ks-jnote-e', '받아쓰기를 켜고 말씀하시거나, 관리자 화면에서 입력하면 여기에 표시돼요')); jrBox.classList.add('empty'); }
      if (dictOn) { jrLive = el('div', 'ks-jlive', engine() === 'ai' ? dictInterim : ''); jrBox.appendChild(jrLive); }
      if (flash) { jrBox.classList.remove('flash'); void jrBox.offsetWidth; jrBox.classList.add('flash'); }
    }
    function pullJongrye() {
      fetch('/api/jongrye?days=1', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.logs) { JR = j.logs[j.today] || null; D.jongrye = JR; paintJrNote(); } })
        .catch(function () {});
    }
    // 2028학년도 수능(2027-11-18 목) 입실 완료 08:10(KST)까지 남은 초 — 헤더의 'n교시 수업 중' 왼쪽에 표시. 평가원 시행계획 확정 시 바뀔 수 있음
    var SUNEUNG_AT = Date.UTC(2027, 10, 18, 8, 10, 0) - 9 * 3600e3;
    function nextExam() {   // 다가오는 시험(기말고사·중간고사)의 첫 시험 시작 시각까지
      var now = Date.now(), best = null;
      function consider(date, time, label) { var p = String(time).split(':'); var ms = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +p[0], +p[1] || 0) - 9 * 3600e3; if (ms > now && (!best || ms < best.ms)) best = { ms: ms, date: date, label: label }; }
      if (D.exam && D.exam.days && D.exam.days.length) consider(D.exam.days[0].date, ((D.exam.periods && D.exam.periods[0] && D.exam.periods[0].time) || '08:50').split('~')[0], '기말고사');
      (D.events || []).forEach(function (e) { if (e.date && /중간고사|기말고사/.test(e.title)) consider(e.date, '08:50', /중간/.test(e.title) ? '중간고사' : '기말고사'); });
      return best;
    }
    function paintExam() {
      var x = nextExam(); clear(examEl);
      if (!x) { examEl.style.display = 'none'; return; }
      var left = Math.max(0, Math.floor((x.ms - Date.now()) / 1000)), dd = Math.round((Date.UTC(+x.date.slice(0, 4), +x.date.slice(5, 7) - 1, +x.date.slice(8, 10)) - Date.UTC(kst().getUTCFullYear(), kst().getUTCMonth(), kst().getUTCDate())) / 864e5);
      examEl.style.display = '';
      examEl.appendChild(el('span', 'ks-cdlbl', x.label + ' ' + (dd <= 0 ? 'D-DAY' : 'D-' + dd)));
      examEl.appendChild(el('b', 'ks-cdval', left.toLocaleString('ko-KR') + '초'));
    }
    function paintSuneung() {
      paintExam();
      var left = Math.max(0, Math.floor((SUNEUNG_AT - Date.now()) / 1000));
      clear(suEl);
      suEl.appendChild(el('span', 'ks-cdlbl', '수능'));
      suEl.appendChild(el('b', 'ks-cdval', left.toLocaleString('ko-KR') + '초'));
    }
    // ---------- 디데이: 멍하니 바라보는 카운트다운 (별똥별 · 오로라 · 모래시계 · 모닥불 · 벚꽃 + 직접 추가) ----------
    var ddCustom = [], ddCustomAt = 0;
    function ddApi(body) { return fetch('/api/dday', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json(); }); }
    function ddTargets() {
      var out = [], now = Date.now(), x = nextExam();
      ddCustom.forEach(function (c) { var p = String(c.date).split('-'), tm = String(c.time || '00:00').split(':'), ms = Date.UTC(+p[0], +p[1] - 1, +p[2], +tm[0], +tm[1] || 0) - 9 * 3600e3; out.push({ id: 'c:' + c.id, cid: c.id, label: (c.emoji ? c.emoji + ' ' : '') + c.label, ms: ms, custom: true }); });
      if (x) out.push({ id: 'exam', label: x.label, ms: x.ms });
      out.push({ id: 'suneung', label: '2028 수능', ms: SUNEUNG_AT });
      var seen = {}, today = isoOf(kst());
      (D.events || []).filter(function (e) { return e.date && e.date > today && !/중간고사|기말고사|수능|대학수학능력/.test(e.title) && !e.noSchool; }).sort(function (p, q) { return p.date < q.date ? -1 : 1; }).forEach(function (e) {
        if (out.length >= 9 || seen[e.title]) return; seen[e.title] = 1;
        var ms = Date.UTC(+e.date.slice(0, 4), +e.date.slice(5, 7) - 1, +e.date.slice(8, 10), 0, 0) - 9 * 3600e3; if (ms > now) out.push({ id: 'ev:' + e.date + e.title, label: e.title.length > 14 ? e.title.slice(0, 13) + '…' : e.title, ms: ms });
      });
      return out;
    }
    // 숫자가 롤러처럼 굴러 바뀌는 오도미터 (카운트다운이라 숫자가 줄어들 때 위에서 내려오는 방향)
    function makeOdo(host) {
      var cur = '', slots = [];
      function build(txt) {
        clear(host); slots = [];
        for (var i = 0; i < txt.length; i++) {
          var ch = txt.charAt(i);
          if (/\d/.test(ch)) { var w = el('span', 'ks-odo'), stp = el('span', 'ks-odos'); for (var d = -1; d <= 10; d++) stp.appendChild(el('span', null, String((d + 10) % 10))); w.appendChild(stp); host.appendChild(w); var v = +ch; stp.style.transform = 'translateY(-' + (v + 1) + 'em)'; slots.push({ st: stp, v: v, num: true }); }
          else { host.appendChild(el('span', 'ks-odc', ch)); slots.push({ num: false }); }
        }
      }
      function roll(sl, nv) {
        var from = sl.v + 1, to = nv + 1, wrap = sl.v === 0 && nv === 9;   // 0 → 9 는 위에 붙여 둔 9 로 내려갔다가 제자리로
        if (wrap) to = 0;
        if (Math.abs(to - from) > 3 && !wrap) { sl.st.style.transform = 'translateY(-' + to + 'em)'; sl.v = nv; return; }
        try { sl.st.animate([{ transform: 'translateY(-' + from + 'em)' }, { transform: 'translateY(-' + to + 'em)' }], { duration: 540, easing: 'cubic-bezier(.16,1,.3,1)' }); } catch (e) {}
        sl.st.style.transform = 'translateY(-' + (wrap ? 10 : to) + 'em)'; sl.v = nv;
      }
      return { set: function (txt) {
        if (txt.replace(/\d/g, '0') !== cur.replace(/\d/g, '0')) { build(txt); cur = txt; return; }
        for (var i = 0; i < txt.length; i++) if (txt.charAt(i) !== cur.charAt(i) && slots[i] && slots[i].num) roll(slots[i], +txt.charAt(i));
        cur = txt;
      } };
    }
    function ddAddForm(onDone) {   // 디데이 추가 창
      var ov = el('div', 'ks-modal'), card = el('div', 'ks-mcard'); card.appendChild(el('h2', null, '⏳ 디데이 추가'));
      var nm = el('input', 'ks-in'); nm.type = 'text'; nm.maxLength = 20; nm.placeholder = '이름 (예: 수학여행, 생일)'; var dt = el('input', 'ks-in'); dt.type = 'date'; var tm = el('input', 'ks-in'); tm.type = 'time';
      var picked = '🎓', ec = el('div', 'ks-row'); ['🎓', '📝', '🎂', '✈️', '🎉', '💪', '❤️', '⭐'].forEach(function (e) { var b = el('button', 'ks-chip' + (e === picked ? ' on' : ''), e); b.type = 'button'; b.addEventListener('click', function () { picked = e; Array.prototype.forEach.call(ec.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); }); ec.appendChild(b); });
      function row(l, inp) { var r = el('div', 'ks-row left'); r.appendChild(el('span', 'ks-lbl', l)); r.appendChild(inp); card.appendChild(r); }
      row('이름', nm); row('날짜', dt); row('시각 (선택)', tm); var er = el('div', 'ks-row left'); er.appendChild(el('span', 'ks-lbl', '아이콘')); er.appendChild(ec); card.appendChild(er);
      var msg = el('div', 'ks-note', ''), ok = el('button', 'ks-btn big', '추가하기'), cc = el('button', 'ks-btn', '취소'); ok.type = cc.type = 'button';
      ok.addEventListener('click', function () {
        if (!nm.value.trim() || !dt.value) { msg.textContent = '이름과 날짜를 입력해 주세요'; return; } ok.disabled = true;
        ddApi({ label: nm.value.trim(), date: dt.value, time: tm.value || '00:00', emoji: picked }).then(function (j) { if (j && j.list) { ddCustom = j.list; ddCustomAt = Date.now(); ov.remove(); onDone(j.list[j.list.length - 1]); } else { ok.disabled = false; msg.textContent = '추가하지 못했어요 (권한 또는 입력을 확인해 주세요)'; } }).catch(function () { ok.disabled = false; msg.textContent = '연결이 불안정해요'; });
      });
      cc.addEventListener('click', function () { ov.remove(); }); var rr = el('div', 'ks-row'); rr.appendChild(ok); rr.appendChild(cc); card.appendChild(msg); card.appendChild(rr); ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
    }
    function paintDday() {
      var box = el('div', 'ks-dy'), cv = el('canvas', 'ks-dycv'), ctx = cv.getContext('2d'), ov = el('div', 'ks-dyov'), top = el('div', 'ks-dytop ks-dyctl'), bot = el('div', 'ks-dybot ks-dyctl');
      var targets = ddTargets(), ti = 0, scene = 0, unit = 'day', st = load('ks_dd_t'), manage = false, reached = false;
      try { scene = Math.max(0, Math.min(4, parseInt(load('ks_dd_s') || '0', 10) || 0)); unit = load('ks_dd_u') || 'day'; } catch (e) {}
      function pickSaved() { ti = 0; targets.forEach(function (t, i) { if (t.id === st) ti = i; }); }
      pickSaved();
      var lblEl = el('div', 'ks-dyl'), numEl = el('div', 'ks-dyn'), segs = el('div', 'ks-dysegs'), segOdo = {}, numOdo = makeOdo(numEl);
      ['d', 'h', 'm', 's'].forEach(function (k) { var w = el('div', 'ks-dyseg'), v = el('b'), u = el('small', null, { d: '일', h: '시간', m: '분', s: '초' }[k]); w.appendChild(v); w.appendChild(u); segs.appendChild(w); segOdo[k] = makeOdo(v); });
      ov.appendChild(lblEl); ov.appendChild(numEl); ov.appendChild(segs);
      box.appendChild(cv); box.appendChild(ov); box.appendChild(top); box.appendChild(bot); main.appendChild(box);
      function chip(par, text, on, fn) { var b = el('button', 'ks-chip' + (on ? ' on' : ''), text); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); par.appendChild(b); return b; }
      function pulseSwitch() { ov.classList.remove('ks-dysw'); void ov.offsetWidth; ov.classList.add('ks-dysw'); }
      var SCN = ['🌌 별똥별', '🌈 오로라', '⏳ 모래시계', '🔥 모닥불', '🌸 벚꽃'];
      function paintCtl() {
        clear(top); clear(bot);
        targets.forEach(function (t, i) {
          chip(top, t.label + (manage && t.custom ? '  ✕' : ''), i === ti, function () {
            if (manage && t.custom) { if (window.confirm('"' + t.label + '" 디데이를 지울까요?')) ddApi({ op: 'del', id: t.cid }).then(function (j) { if (j && j.list) { ddCustom = j.list; targets = ddTargets(); pickSaved(); paintCtl(); tickText(true); } }); return; }
            ti = i; store('ks_dd_t', t.id); st = t.id; reached = false; pulseSwitch(); paintCtl(); tickText(true);
          });
        });
        chip(top, '＋ 추가', false, function () { ddAddForm(function (c) { targets = ddTargets(); st = 'c:' + c.id; store('ks_dd_t', st); pickSaved(); pulseSwitch(); paintCtl(); tickText(true); }); });
        if (ddCustom.length) chip(top, manage ? '완료' : '🗑 관리', manage, function () { manage = !manage; paintCtl(); });
        if (targets[ti]) chip(top, 'ℹ 자세히', false, function () {
          var t = targets[ti], dt = new Date(t.ms + 9 * 3600e3), k = kst(), t0 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()), t1 = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()), cal = Math.round((t1 - t0) / 864e5), wk = 0;
          for (var q = 1; q <= cal; q++) { var wd2 = new Date(t0 + q * 864e5).getUTCDay(); if (wd2 >= 1 && wd2 <= 5) wk++; }
          var left = Math.max(0, t.ms - Date.now()), hrs = Math.floor(left / 3600e3);
          var lines = [dt.getUTCFullYear() + '년 ' + (dt.getUTCMonth() + 1) + '월 ' + dt.getUTCDate() + '일 ' + '일월화수목금토'.charAt(dt.getUTCDay()) + '요일'];
          if (cal > 0) { lines.push('D-' + cal + (cal >= 7 ? ' · 약 ' + Math.floor(cal / 7) + '주 ' + (cal % 7) + '일' : '') + ' 남았어요'); lines.push('주말을 빼면 평일 ' + wk + '일'); lines.push('시간으로는 ' + hrs.toLocaleString('ko-KR') + '시간'); }
          else lines.push(cal === 0 ? '바로 오늘이에요! 🎉' : '이미 지난 날이에요');
          openFullText('⏳ ' + t.label, lines.join('\n'), t.custom ? '직접 추가한 디데이' : '학사 일정');
        });
        SCN.forEach(function (n, i) { chip(bot, n, i === scene, function () { scene = i; store('ks_dd_s', String(i)); initScene(); paintCtl(); }); });
        bot.appendChild(el('span', 'ks-dysp', ''));
        [['day', '일'], ['hour', '시간'], ['min', '분'], ['sec', '초']].forEach(function (u) { chip(bot, u[1], unit === u[0], function () { unit = u[0]; store('ks_dd_u', u[0]); pulseSwitch(); paintCtl(); tickText(true); }); });
      }
      var frac = 1, leftMs = 0;
      function tickText() {
        var t = targets[ti]; if (!t) { lblEl.textContent = '다가오는 일정이 없어요 · ＋ 추가로 디데이를 만들어요'; return; }
        var left = Math.max(0, t.ms - Date.now()); leftMs = t.ms - Date.now(); var sec = Math.floor(left / 1000), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
        var tk2 = new Date(t.ms + 9 * 3600e3), k = kst(), cal = Math.round((Date.UTC(tk2.getUTCFullYear(), tk2.getUTCMonth(), tk2.getUTCDate()) - Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate())) / 864e5);
        var big = unit === 'day' ? (cal <= 0 ? 'D-DAY' : 'D-' + cal) : unit === 'hour' ? Math.floor(sec / 3600).toLocaleString('ko-KR') + '시간' : unit === 'min' ? Math.floor(sec / 60).toLocaleString('ko-KR') + '분' : sec.toLocaleString('ko-KR') + '초';
        lblEl.textContent = t.label + ' · ' + (tk2.getUTCMonth() + 1) + '월 ' + tk2.getUTCDate() + '일';
        numOdo.set(big); segOdo.d.set(String(d)); segOdo.h.set(pad(h)); segOdo.m.set(pad(m)); segOdo.s.set(pad(s));
        reached = leftMs <= 0;
        var wd = left <= 45 * 864e5 ? 45 : left <= 200 * 864e5 ? 200 : 730; frac = Math.max(0.04, Math.min(1, left / (wd * 864e5)));
      }
      var W = 0, H = 0, DPR = lite ? 0.75 : Math.min(1.5, window.devicePixelRatio || 1), T = 0, raf = 0, lastF = 0, dead = false, fadeA = 1, caches = {}, sprites = {};
      var stars = [], shoot = [], sand = [], fire = [], petals = [], fw = [], nextShoot = 1.2, nextFw = 0.4;
      var SBINS = 65, sandBins = [], sandTop = [], sandRest = [];
      function resize() { W = box.clientWidth || 1600; H = box.clientHeight || 800; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); caches = {}; }
      function offscreen(key, fn) { if (caches[key]) return caches[key]; var c = document.createElement('canvas'); c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); var x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); fn(x); caches[key] = c; return c; }
      function sprite(key, size, fn) { if (sprites[key]) return sprites[key]; var c = document.createElement('canvas'); c.width = c.height = size; fn(c.getContext('2d'), size); sprites[key] = c; return c; }
      function initScene() {
        stars = []; sand = []; shoot = []; fire = []; petals = []; fw = []; fadeA = 1; var n = lite ? 90 : 180;
        sandBins = []; for (var sb = 0; sb < SBINS; sb++) sandBins.push(0); sandTop = []; sandRest = [];
        for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), r: 0.5 + Math.random() * 1.6, p: Math.random() * 6.28 });
        for (var j = 0; j < (lite ? 38 : 70); j++) petals.push({ x: Math.random() * W, y: Math.random() * H, vy: 28 + Math.random() * 38, sw: 0.6 + Math.random() * 1.4, ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 1.6, s: 0.6 + Math.random() * 0.9 });
        box.dataset.scene = String(scene);
        box.classList.toggle('hg', scene === 2);
      }
      function rcx() { return scene === 2 ? W * 0.66 : W * 0.5; }
      // ---- 장면 1: 별똥별 + 은하수 + 성운 ----
      function sceneStars(dt) {
        var bg = offscreen('stars-bg', function (x) {
          var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#01020a'); g1.addColorStop(0.55, '#090f2e'); g1.addColorStop(1, '#2a1250'); x.fillStyle = g1; x.fillRect(0, 0, W, H);
          x.save(); x.translate(W * 0.5, H * 0.45); x.rotate(-0.42);   // 은하수 띠
          for (var q = 0; q < 700; q++) { var u = (Math.random() - 0.5) * W * 1.5, v = (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.18; x.fillStyle = 'rgba(' + (180 + Math.random() * 60) + ',' + (190 + Math.random() * 50) + ',255,' + (0.05 + Math.random() * 0.4) + ')'; x.fillRect(u, v, 1 + Math.random() * 1.4, 1 + Math.random() * 1.4); }
          var gm = x.createLinearGradient(0, -H * 0.2, 0, H * 0.2); gm.addColorStop(0, 'rgba(150,130,255,0)'); gm.addColorStop(0.5, 'rgba(170,150,255,.10)'); gm.addColorStop(1, 'rgba(150,130,255,0)'); x.fillStyle = gm; x.fillRect(-W, -H * 0.2, W * 2, H * 0.4); x.restore();
        });
        ctx.drawImage(bg, 0, 0, W, H);
        [[0.22, 0.32, '110,80,255'], [0.78, 0.62, '50,170,255'], [0.5, 0.88, '255,90,180']].forEach(function (nb, i) {
          var cx = (nb[0] + Math.sin(T * 0.05 + i * 2) * 0.07) * W, cy = (nb[1] + Math.cos(T * 0.04 + i) * 0.05) * H, r = Math.max(W, H) * 0.4, gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); gg.addColorStop(0, 'rgba(' + nb[2] + ',.17)'); gg.addColorStop(1, 'rgba(' + nb[2] + ',0)'); ctx.fillStyle = gg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        });
        stars.forEach(function (s) {
          s.x -= (3 + s.z * 22) * dt; if (s.x < -4) { s.x = W + 4; s.y = Math.random() * H; }
          var al = 0.3 + 0.7 * Math.abs(Math.sin(T * (0.5 + s.z) + s.p));
          ctx.globalAlpha = al; ctx.fillStyle = s.z > 0.82 ? '#cfe3ff' : '#fff';
          var rad = s.r * (0.55 + s.z * 0.9);
          ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, 6.283); ctx.fill();
          if (!lite && s.z > 0.88) {
            ctx.strokeStyle = 'rgba(205,225,255,' + (al * 0.55) + ')'; ctx.lineWidth = 1;
            var fl = rad * 4.5;
            ctx.beginPath(); ctx.moveTo(s.x - fl, s.y); ctx.lineTo(s.x + fl, s.y); ctx.moveTo(s.x, s.y - fl); ctx.lineTo(s.x, s.y + fl); ctx.stroke();
          }
        });
        ctx.globalAlpha = 1; nextShoot -= dt;
        if (nextShoot <= 0) { nextShoot = 1.8 + Math.random() * 3.2; var sx = Math.random() * W * 0.8 + W * 0.2, sy = Math.random() * H * 0.45; shoot.push({ x: sx, y: sy, vx: -(620 + Math.random() * 520), vy: 300 + Math.random() * 260, life: 1 }); }
        ctx.globalCompositeOperation = 'lighter';
        for (var i = shoot.length - 1; i >= 0; i--) {
          var q = shoot[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.8; if (q.life <= 0) { shoot.splice(i, 1); continue; }
          var tx = q.x - q.vx * 0.3, ty = q.y - q.vy * 0.3, g2 = ctx.createLinearGradient(q.x, q.y, tx, ty); g2.addColorStop(0, 'rgba(255,255,255,' + q.life + ')'); g2.addColorStop(0.4, 'rgba(160,190,255,' + q.life * 0.5 + ')'); g2.addColorStop(1, 'rgba(120,150,255,0)');
          ctx.strokeStyle = g2; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(tx, ty); ctx.stroke();
          var hg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 14); hg.addColorStop(0, 'rgba(255,255,255,' + q.life + ')'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.fillRect(q.x - 14, q.y - 14, 28, 28);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // ---- 장면 2: 오로라 (커튼 + 물결 띠 + 산 실루엣) ----
      function sceneAurora(dt) {
        var bg = offscreen('au-bg', function (x) {
          var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#020612'); g1.addColorStop(1, '#0a1a2e'); x.fillStyle = g1; x.fillRect(0, 0, W, H);
          for (var q = 0; q < 110; q++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + Math.random() * 0.6) + ')'; x.fillRect(Math.random() * W, Math.random() * H * 0.65, 1 + Math.random(), 1 + Math.random()); }
        });
        ctx.drawImage(bg, 0, 0, W, H);
        var cols = ['60,255,170', '70,170,255', '170,100,255', '60,230,230', '255,120,200'];
        ctx.globalCompositeOperation = 'lighter';
        for (var b = 0; b < 5; b++) {
          var base = H * (0.26 + b * 0.085), amp = H * (0.065 + b * 0.012), f = 0.0022 + b * 0.0007, sp = 0.22 + b * 0.08;
          // 커튼: 띠 아래로 부드럽게 늘어지는 빛 (한 장의 면으로 그려 계단이 안 보이게)
          var step = lite ? 30 : 18, pts = [];
          for (var x = -step; x <= W + step; x += step) { var y = base + Math.sin(x * f + T * sp + b) * amp + Math.sin(x * f * 2.3 - T * sp * 0.7) * amp * 0.45, hh = H * (0.16 + 0.1 * Math.sin(x * 0.011 + T * 0.4 + b)); pts.push([x, y, hh]); }
          var gc = ctx.createLinearGradient(0, base - amp * 1.5, 0, base + amp * 1.5 + H * 0.28); gc.addColorStop(0, 'rgba(' + cols[b] + ',.26)'); gc.addColorStop(1, 'rgba(' + cols[b] + ',0)');
          ctx.fillStyle = gc; ctx.beginPath(); pts.forEach(function (q, i) { if (!i) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }); for (var pi2 = pts.length - 1; pi2 >= 0; pi2--) ctx.lineTo(pts[pi2][0], pts[pi2][1] + pts[pi2][2]); ctx.closePath(); ctx.fill();
          [[110, 0.045], [56, 0.07], [18, 0.12]].forEach(function (pass) {
            ctx.strokeStyle = 'rgba(' + cols[b] + ',' + pass[1] + ')'; ctx.lineWidth = pass[0]; ctx.lineCap = 'round'; ctx.beginPath();
            for (var x2 = -40; x2 <= W + 40; x2 += 28) { var y2 = base + Math.sin(x2 * f + T * sp + b) * amp + Math.sin(x2 * f * 2.3 - T * sp * 0.7) * amp * 0.45; if (x2 === -40) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
            ctx.stroke();
          });
        }
        ctx.globalCompositeOperation = 'source-over';
        var mt = offscreen('au-mt', function (x) {
          [['#050c18', 0.84, 0.05, 0.004], ['#02060d', 0.9, 0.07, 0.0065]].forEach(function (L) { x.fillStyle = L[0]; x.beginPath(); x.moveTo(0, H); for (var i = 0; i <= W; i += 8) x.lineTo(i, H * L[1] - Math.abs(Math.sin(i * L[3] + L[1] * 9)) * H * L[2] - Math.sin(i * L[3] * 2.7) * H * 0.02); x.lineTo(W, H); x.closePath(); x.fill(); });
        });
        ctx.drawImage(mt, 0, 0, W, H);
        // 잔잔한 밤 호수 반사광
        var lk = ctx.createLinearGradient(0, H * 0.89, 0, H);
        lk.addColorStop(0, 'rgba(6,16,32,.92)'); lk.addColorStop(1, 'rgba(18,52,72,.85)');
        ctx.fillStyle = lk; ctx.fillRect(0, H * 0.89, W, H * 0.11);
        for (var r2 = 0; r2 < 3; r2++) {
          var ry = H * (0.91 + r2 * 0.028), rx = W * (0.25 + r2 * 0.25) + Math.sin(T * 0.4 + r2) * 35;
          var rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, W * 0.22);
          rg.addColorStop(0, 'rgba(' + cols[r2] + ',.14)'); rg.addColorStop(1, 'rgba(' + cols[r2] + ',0)');
          ctx.fillStyle = rg; ctx.fillRect(0, H * 0.89, W, H * 0.11);
        }
      }
      // ---- 장면 3: 모래시계 (2D 입자 물리 · 사면 굴림 · 안식각 눈사태 · 유리벽 반사 · 터치 충격) ----
      var SAND_COLS = ['#FFF3C4', '#FFE094', '#F5BE58', '#DE9B32'];
      function sceneSand(dt) {
        var bg = offscreen('sd-bg', function (x) { var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#140c20'); g1.addColorStop(0.55, '#26142e'); g1.addColorStop(1, '#3b1c2c'); x.fillStyle = g1; x.fillRect(0, 0, W, H); });
        ctx.drawImage(bg, 0, 0, W, H);
        var cx = W * 0.27, top0 = H * 0.13, bot0 = H * 0.87, neck = (top0 + bot0) / 2, hw = Math.min(W * 0.17, H * 0.3), gw = hw * 0.07, tH = neck - top0, bH = bot0 - neck;
        var gl = ctx.createRadialGradient(cx, neck, 0, cx, neck, hw * 2.2); gl.addColorStop(0, 'rgba(255,195,100,' + (0.22 + 0.05 * Math.sin(T * 1.7)) + ')'); gl.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - hw * 2.2, neck - hw * 2.2, hw * 4.4, hw * 4.4);
        var bulbPath = function () {
          ctx.beginPath(); ctx.moveTo(cx - hw, top0); ctx.lineTo(cx + hw, top0);
          ctx.bezierCurveTo(cx + hw, top0 + tH * 0.56, cx + gw, neck - tH * 0.18, cx + gw, neck);
          ctx.bezierCurveTo(cx + gw, neck + bH * 0.18, cx + hw, bot0 - bH * 0.56, cx + hw, bot0);
          ctx.lineTo(cx - hw, bot0);
          ctx.bezierCurveTo(cx - hw, bot0 - bH * 0.56, cx - gw, neck + bH * 0.18, cx - gw, neck);
          ctx.bezierCurveTo(cx - gw, neck - tH * 0.18, cx - hw, top0 + tH * 0.56, cx - hw, top0);
          ctx.closePath();
        };
        var wAt = function (y) { var u = Math.abs(y - neck) / tH; return gw + (hw - gw) * Math.pow(u, 0.82); };
        var fillTop = tH * frac, yTop = neck - fillTop, fillBot = bH * (1 - frac) * 0.94;
        // 안식각 눈사태 완화 (높이 차이가 임계를 넘으면 인접 빈으로 사면 이동)
        var maxDiff = 1.35;
        for (var pass = 0; pass < 3; pass++) {
          for (var k = 0; k < SBINS; k++) {
            sandBins[k] *= (1 - 0.004 * dt * 60);
            if (k > 0 && sandBins[k] - sandBins[k - 1] > maxDiff) { var d1 = (sandBins[k] - sandBins[k - 1] - maxDiff) * 0.42; sandBins[k] -= d1; sandBins[k - 1] += d1 * 0.96; }
            if (k < SBINS - 1 && sandBins[k] - sandBins[k + 1] > maxDiff) { var d2 = (sandBins[k] - sandBins[k + 1] - maxDiff) * 0.42; sandBins[k] -= d2; sandBins[k + 1] += d2 * 0.96; }
          }
        }
        var binAt = function (x) { return Math.max(0, Math.min(SBINS - 1, ((x - (cx - hw)) / (2 * hw)) * (SBINS - 1))); };
        var binH = function (x) { var f0 = binAt(x), i0 = Math.floor(f0), i1 = Math.min(SBINS - 1, i0 + 1), fr = f0 - i0; return sandBins[i0] * (1 - fr) + sandBins[i1] * fr; };
        var surfY = function (x) {
          var nx = Math.min(1, Math.abs(x - cx) / Math.max(1, hw));
          return Math.min(bot0 - 2, bot0 - fillBot * Math.pow(Math.max(0, 1 - nx), 0.76) - binH(x));
        };
        // 유리 안쪽 은은한 광택
        ctx.fillStyle = 'rgba(255,255,255,.045)'; bulbPath(); ctx.fill();
        ctx.save(); bulbPath(); ctx.clip();
        // 윗모래: 깔때기 + 깔때기 경사를 미끄러지는 표면 입자
        var sg = ctx.createLinearGradient(0, yTop, 0, neck); sg.addColorStop(0, '#FFE29E'); sg.addColorStop(1, '#E5A238'); ctx.fillStyle = sg;
        ctx.beginPath(); ctx.moveTo(cx - wAt(yTop) - 6, yTop); ctx.quadraticCurveTo(cx, yTop + Math.min(fillTop * 0.52, hw * 0.36), cx + wAt(yTop) + 6, yTop); ctx.lineTo(cx + gw + 4, neck); ctx.lineTo(cx - gw - 4, neck); ctx.closePath(); ctx.fill();
        var topW = Math.max(gw, wAt(yTop) - 4);
        if (fillTop > 8 && sandTop.length < (lite ? 24 : 45) && Math.random() < 0.65) {
          var side = Math.random() < 0.5 ? -1 : 1, spx = side * (gw + Math.random() * Math.max(2, topW - gw));
          sandTop.push({ x: cx + spx, vx: -side * (10 + Math.random() * 24), r: 1.3 + Math.random() * 1.1, col: SAND_COLS[Math.floor(Math.random() * 4)] });
        }
        for (var ti2 = sandTop.length - 1; ti2 >= 0; ti2--) {
          var tp = sandTop[ti2], dx = cx - tp.x, sgn = dx >= 0 ? 1 : -1;
          tp.vx += sgn * 115 * dt; tp.x += tp.vx * dt;
          if (Math.abs(tp.x - cx) <= gw * 0.9 || fillTop <= 8) { sandTop.splice(ti2, 1); continue; }
          var uTop = Math.min(1, Math.abs(tp.x - cx) / Math.max(1, topW));
          var funY = yTop + Math.min(fillTop * 0.52, hw * 0.36) * (1 - uTop * uTop) * 0.5;
          ctx.fillStyle = tp.col; ctx.beginPath(); ctx.arc(tp.x, funY + tp.r, tp.r, 0, 6.283); ctx.fill();
        }
        // 아랫모래: 동적 높이장 기반 퇴적 언덕
        var pg = ctx.createLinearGradient(0, bot0 - fillBot - 20, 0, bot0); pg.addColorStop(0, '#F5C469'); pg.addColorStop(1, '#C48224'); ctx.fillStyle = pg;
        ctx.beginPath(); ctx.moveTo(cx - hw, bot0);
        for (var px = -1; px <= 1.001; px += 0.04) ctx.lineTo(cx + px * hw, surfY(cx + px * hw));
        ctx.lineTo(cx + hw, bot0); ctx.closePath(); ctx.fill();
        // 사면에 정착한 입자 레이어(모래알 질감)
        for (var ri = sandRest.length - 1; ri >= 0; ri--) {
          var rp = sandRest[ri], ry = surfY(rp.x) - rp.r * 0.6;
          rp.a -= dt * 0.22; if (rp.a <= 0) { sandRest.splice(ri, 1); continue; }
          ctx.globalAlpha = Math.min(0.9, rp.a); ctx.fillStyle = rp.col; ctx.beginPath(); ctx.arc(rp.x, ry, rp.r, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // 2D 입자 물리 시뮬레이션: 중력 · 탄성 반사 · 유리벽 충돌 · 사면 구르기
        var spawn = lite ? 3 : 6, maxP = lite ? 140 : 280;
        for (var i = 0; i < spawn; i++) {
          if (sand.length < maxP) sand.push({
            x: cx + (Math.random() - 0.5) * gw * 1.1, y: neck - 2 + Math.random() * 4,
            vx: (Math.random() - 0.5) * 26, vy: 55 + Math.random() * 65,
            r: 1.35 + Math.random() * 1.25, col: SAND_COLS[Math.floor(Math.random() * 4)],
            bounces: 0, roll: false
          });
        }
        for (var j = sand.length - 1; j >= 0; j--) {
          var p = sand[j];
          if (!p.roll) {
            p.vy += 840 * dt;
            p.vx *= 1 - dt * 0.35;
            p.x += p.vx * dt; p.y += p.vy * dt;
          } else {
            var slpR = (surfY(p.x + 4) - surfY(p.x - 4)) / 8;
            p.vx += slpR * 540 * dt;
            p.vx *= 1 - dt * 3.2;
            p.x += p.vx * dt;
            p.y = surfY(p.x) - p.r;
            if (Math.abs(p.vx) < 12 && Math.abs(slpR) < 0.45) {
              var bIdx = Math.round(binAt(p.x));
              sandBins[bIdx] = Math.min(bH * 0.4, sandBins[bIdx] + 0.55);
              if (sandRest.length < (lite ? 55 : 110)) sandRest.push({ x: p.x, r: p.r, col: p.col, a: 1 });
              sand.splice(j, 1); continue;
            }
          }
          // 곡선 유리벽 반사 충돌
          var lim = wAt(Math.min(bot0, Math.max(neck, p.y))) - p.r - 3;
          if (p.x > cx + lim) { p.x = cx + lim; p.vx = -Math.abs(p.vx) * 0.48 - 10; p.roll = false; }
          else if (p.x < cx - lim) { p.x = cx - lim; p.vx = Math.abs(p.vx) * 0.48 + 10; p.roll = false; }
          // 모래 언덕 표면 충돌 + 법선 반사 + 사면 구르기 전환
          var sy = surfY(p.x);
          if (!p.roll && p.y + p.r >= sy) {
            p.y = sy - p.r;
            var slp = (surfY(p.x + 4) - surfY(p.x - 4)) / 8;
            var len = Math.hypot(slp, 1) || 1, nx = -slp / len, ny = -1 / len;
            var vn = p.vx * nx + p.vy * ny;
            if (vn < 0) {
              var rest = p.bounces === 0 ? 0.35 : 0.18;
              p.vx -= (1 + rest) * vn * nx; p.vy -= (1 + rest) * vn * ny;
              p.vx = p.vx * 0.78 + (Math.random() - 0.5) * (p.bounces === 0 ? 75 : 22);
              p.bounces++;
              var bHit = Math.round(binAt(p.x));
              sandBins[bHit] = Math.min(bH * 0.4, sandBins[bHit] + 0.22);
            }
            if (p.bounces >= 3 || Math.abs(p.vy) < 38) p.roll = true;
          }
          if (p.y > bot0 + 6) { sand.splice(j, 1); continue; }
          ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
        ctx.restore();
        // 곡선 유리 테두리 · 반사 하이라이트 · 브론즈 메탈 받침
        ctx.strokeStyle = 'rgba(255,245,225,.55)'; ctx.lineWidth = 3.2; bulbPath(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - hw * 0.76, top0 + 18); ctx.quadraticCurveTo(cx - hw * 0.62, neck - tH * 0.32, cx - gw * 2.2, neck - 18); ctx.stroke();
        [[top0 - 18], [bot0]].forEach(function (cap) {
          var cg = ctx.createLinearGradient(cx - hw - 14, cap[0], cx + hw + 14, cap[0]);
          cg.addColorStop(0, '#4c2c1e'); cg.addColorStop(0.35, '#8f5b3a'); cg.addColorStop(0.5, '#b67d54'); cg.addColorStop(0.75, '#72442d'); cg.addColorStop(1, '#3b2116');
          ctx.fillStyle = cg; roundR(ctx, cx - hw - 14, cap[0], hw * 2 + 28, 18, 8); ctx.fill();
        });
      }
      function roundR(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
      // ---- 장면 4: 모닥불 ----
      function sceneFire(dt) {
        var bg = offscreen('fr-bg', function (x) {
          var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#04060f'); g1.addColorStop(0.65, '#101627'); g1.addColorStop(1, '#1c1410'); x.fillStyle = g1; x.fillRect(0, 0, W, H);
          for (var q = 0; q < 70; q++) { x.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.6) + ')'; x.fillRect(Math.random() * W, Math.random() * H * 0.55, 1 + Math.random(), 1 + Math.random()); }
          x.fillStyle = '#06080f'; for (var t = 0; t < 22; t++) { var tx = (t / 21) * W + Math.sin(t * 7) * 30, th = H * (0.2 + 0.16 * Math.abs(Math.sin(t * 3.1))), tw = H * 0.07; x.beginPath(); x.moveTo(tx - tw, H * 0.78); x.lineTo(tx, H * 0.78 - th); x.lineTo(tx + tw, H * 0.78); x.closePath(); x.fill(); }
          x.fillStyle = '#120d0a'; x.fillRect(0, H * 0.78, W, H * 0.22);
        });
        ctx.drawImage(bg, 0, 0, W, H);
        var fx = rcxFire(), fy = H * 0.8, fl = 0.85 + 0.15 * Math.sin(T * 13) * Math.sin(T * 7.3);
        var glow = ctx.createRadialGradient(fx, fy - H * 0.06, 0, fx, fy - H * 0.06, H * 0.55); glow.addColorStop(0, 'rgba(255,150,50,' + 0.34 * fl + ')'); glow.addColorStop(1, 'rgba(255,100,20,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
        var spF = sprite('flame', 64, function (c, s) { var g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,240,170,1)'); g.addColorStop(0.35, 'rgba(255,150,40,.7)'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); });
        var nF = lite ? 3 : 5; for (var i = 0; i < nF; i++) if (fire.length < (lite ? 90 : 160)) fire.push({ x: fx + (Math.random() - 0.5) * H * 0.07, y: fy, vx: (Math.random() - 0.5) * 20, vy: -(70 + Math.random() * 90), l: 0, m: 0.9 + Math.random() * 0.7, s: H * (0.05 + Math.random() * 0.05), spark: Math.random() < 0.12 });
        ctx.globalCompositeOperation = 'lighter';
        for (var j = fire.length - 1; j >= 0; j--) {
          var p = fire[j]; p.l += dt; if (p.l >= p.m) { fire.splice(j, 1); continue; } var u = p.l / p.m;
          p.x += (p.vx + Math.sin(T * 3 + p.y * 0.02) * 22) * dt; p.y += p.vy * dt * (p.spark ? 1.5 : 1); p.vx *= 1 - dt * 0.5;
          if (p.spark) { ctx.fillStyle = 'rgba(255,' + Math.round(200 - u * 120) + ',80,' + (1 - u) + ')'; ctx.fillRect(p.x, p.y, 2.4, 2.4); }
          else { var sz = p.s * (1 - u * 0.55); ctx.globalAlpha = (1 - u) * 0.8; ctx.drawImage(spF, p.x - sz, p.y - sz, sz * 2, sz * 2); }
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        var bed = ctx.createRadialGradient(fx, fy + 2, 0, fx, fy + 2, H * 0.13);
        bed.addColorStop(0, 'rgba(255,130,40,.45)'); bed.addColorStop(1, 'rgba(255,60,10,0)');
        ctx.fillStyle = bed; ctx.fillRect(fx - H * 0.14, fy - H * 0.04, H * 0.28, H * 0.08);
        ctx.fillStyle = '#2b1a10'; [[-0.3, 1], [0.3, -1]].forEach(function (L) { ctx.save(); ctx.translate(fx, fy + 6); ctx.rotate(L[0]); roundR(ctx, -H * 0.1, -H * 0.012, H * 0.2, H * 0.03, H * 0.012); ctx.fill(); ctx.restore(); });
      }
      function rcxFire() { return rcx(); }
      // ---- 장면 5: 벚꽃 ----
      function sceneSakura(dt) {
        var bg = offscreen('sk-bg', function (x) {
          var g1 = x.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, '#2a1840'); g1.addColorStop(0.5, '#7a4a79'); g1.addColorStop(1, '#f0a9a4'); x.fillStyle = g1; x.fillRect(0, 0, W, H);
          var m = x.createRadialGradient(W * 0.8, H * 0.2, 0, W * 0.8, H * 0.2, H * 0.4); m.addColorStop(0, 'rgba(255,240,230,.55)'); m.addColorStop(1, 'rgba(255,240,230,0)'); x.fillStyle = m; x.fillRect(0, 0, W, H);
          x.strokeStyle = '#1b1020'; x.lineCap = 'round';   // 가지 + 꽃송이
          [[0, 0.12, W * 0.38, H * 0.3, 14], [W, 0.04, W * 0.62, H * 0.22, 12]].forEach(function (B) {
            x.lineWidth = B[4]; x.beginPath(); x.moveTo(B[0], H * B[1]); x.quadraticCurveTo((B[0] + B[2]) / 2, H * B[1] + 60, B[2], B[3]); x.stroke();
            for (var q = 0; q < 70; q++) { var t = Math.random(), bx = B[0] + (B[2] - B[0]) * t + (Math.random() - 0.5) * 120, by = H * B[1] + (B[3] - H * B[1]) * t + (Math.random() - 0.5) * 110; x.fillStyle = 'rgba(255,' + Math.round(170 + Math.random() * 50) + ',' + Math.round(190 + Math.random() * 40) + ',' + (0.55 + Math.random() * 0.4) + ')'; x.beginPath(); x.arc(bx, by, 5 + Math.random() * 9, 0, 6.283); x.fill(); }
          });
        });
        ctx.drawImage(bg, 0, 0, W, H);
        if (!lite) {
          for (var bk = 0; bk < 5; bk++) {
            var bx2 = W * (0.14 + bk * 0.18) + Math.sin(T * 0.25 + bk * 2) * 24, by2 = H * (0.28 + (bk % 2) * 0.34) + Math.cos(T * 0.2 + bk) * 18, br = H * (0.06 + (bk % 3) * 0.025);
            var bg2 = ctx.createRadialGradient(bx2, by2, 0, bx2, by2, br); bg2.addColorStop(0, 'rgba(255,210,230,.12)'); bg2.addColorStop(1, 'rgba(255,180,210,0)');
            ctx.fillStyle = bg2; ctx.fillRect(bx2 - br, by2 - br, br * 2, br * 2);
          }
        }
        var sp = sprite('petal', 40, function (c, s) { var g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, '#ffe3ee'); g.addColorStop(1, '#ff9ec0'); c.fillStyle = g; c.beginPath(); c.moveTo(s * 0.5, s * 0.08); c.bezierCurveTo(s * 0.95, s * 0.2, s * 0.9, s * 0.8, s * 0.5, s * 0.95); c.bezierCurveTo(s * 0.1, s * 0.8, s * 0.05, s * 0.2, s * 0.5, s * 0.08); c.fill(); });
        petals.forEach(function (p) {
          p.y += p.vy * dt; p.x += (Math.sin(T * p.sw + p.ph) * 26 + 14) * dt; p.rot += p.vr * dt; if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; } if (p.x > W + 20) p.x = -20;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(T * p.sw + p.ph))); var s2 = 18 * p.s; ctx.globalAlpha = 0.9; ctx.drawImage(sp, -s2 / 2, -s2 / 2, s2, s2); ctx.restore();
        });
        ctx.globalAlpha = 1;
      }
      // ---- 공통: 정밀 워치 다이얼 60눈금 + 초 링 + 초마다 퍼지는 물결, 목표 도달 시 불꽃놀이 ----
      var DY_RGB = ['150,190,255', '85,238,198', '255,204,115', '255,158,88', '255,168,208'];
      function ringAndFx(dt) {
        var cx = rcx(), cy = H * 0.5, R = Math.min(W, H) * 0.4, ms = ((leftMs % 60000) + 60000) % 60000, f = ms / 60000, ph = 1 - ((leftMs % 1000) + 1000) % 1000 / 1000;
        var rgb = DY_RGB[scene] || DY_RGB[0];
        ctx.save(); ctx.lineCap = 'round';
        // 바깥쪽 미세 회전 오비탈 점선 링
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(T * 0.03);
        ctx.setLineDash([2, 10]); ctx.strokeStyle = 'rgba(' + rgb + ',.14)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, R * 1.055, 0, 6.283); ctx.stroke();
        ctx.restore();
        // 60초 정밀 워치 눈금
        for (var tk = 0; tk < 60; tk++) {
          var ang = -Math.PI / 2 + (tk / 60) * 6.283, maj = tk % 5 === 0, lit = (tk / 60) <= f;
          var rIn = R - (maj ? 10 : 5), rOut = R - 1;
          ctx.strokeStyle = lit ? 'rgba(' + rgb + ',' + (maj ? '.65' : '.32') + ')' : 'rgba(255,255,255,' + (maj ? '.14' : '.06') + ')';
          ctx.lineWidth = maj ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn); ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
        var a0 = -Math.PI / 2, a1 = a0 + 6.283 * f; ctx.strokeStyle = 'rgba(' + rgb + ',.62)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.stroke();
        var hx = cx + Math.cos(a1) * R, hy2 = cy + Math.sin(a1) * R, hgd = ctx.createRadialGradient(hx, hy2, 0, hx, hy2, 24); hgd.addColorStop(0, 'rgba(255,255,255,.98)'); hgd.addColorStop(0.35, 'rgba(' + rgb + ',.55)'); hgd.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = hgd; ctx.fillRect(hx - 24, hy2 - 24, 48, 48);
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.18 * (1 - ph)) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R * (1 + 0.14 * ph), 0, 6.283); ctx.stroke();   // 초마다 퍼지는 물결
        ctx.restore();
        if (reached) {   // D-DAY 도착: 불꽃놀이
          nextFw -= dt; if (nextFw <= 0) { nextFw = 0.7 + Math.random() * 0.8; var bx = W * (0.15 + Math.random() * 0.7), by = H * (0.15 + Math.random() * 0.4), hue = Math.random() * 360; for (var i = 0; i < (lite ? 36 : 64); i++) { var a = Math.random() * 6.283, sp2 = 80 + Math.random() * 260; fw.push({ x: bx, y: by, vx: Math.cos(a) * sp2, vy: Math.sin(a) * sp2, l: 0, m: 1.1 + Math.random() * 0.6, h: hue + Math.random() * 40 }); } }
          ctx.globalCompositeOperation = 'lighter';
          for (var j = fw.length - 1; j >= 0; j--) { var p = fw[j]; p.l += dt; if (p.l > p.m) { fw.splice(j, 1); continue; } p.vy += 160 * dt; p.vx *= 1 - dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillStyle = 'hsla(' + p.h + ',100%,65%,' + (1 - p.l / p.m) + ')'; ctx.fillRect(p.x, p.y, 3, 3); }
          ctx.globalCompositeOperation = 'source-over';
        } else if (fw.length) fw = [];
      }
      function frame(now) {
        if (dead) return; raf = requestAnimationFrame(frame);
        if (document.hidden || gameBusy()) return;
        if (lite && now - lastF < 33) return; var dt = Math.min(0.06, (now - lastF) / 1000 || 0.016); lastF = now; T += dt;
        [sceneStars, sceneAurora, sceneSand, sceneFire, sceneSakura][scene](dt); ringAndFx(dt);
        if (fadeA > 0) { ctx.fillStyle = 'rgba(0,0,0,' + fadeA + ')'; ctx.fillRect(0, 0, W, H); fadeA = Math.max(0, fadeA - dt * 1.4); }   // 장면이 바뀔 때 부드럽게 밝아짐
      }
      resize(); initScene(); paintCtl(); tickText(); raf = requestAnimationFrame(frame);
      var iv = setInterval(tickText, 200), idleT = 0;
      function wake(ev) {
        box.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { box.classList.add('idle'); }, 7000);
        if (ev && ev.type === 'pointerdown' && scene === 2) {
          var rc = box.getBoundingClientRect(), px = ev.clientX - rc.left, py = ev.clientY - rc.top;
          sand.forEach(function (p) { var d = Math.hypot(p.x - px, p.y - py); if (d < 150) { p.roll = false; p.bounces = 0; p.vx += (p.x - px) * 2.2 + (Math.random() - 0.5) * 90; p.vy -= 140 + (150 - d); } });
          for (var si = sandRest.length - 1; si >= 0; si--) {
            var rp = sandRest[si];
            if (Math.abs(rp.x - px) < 120) { sand.push({ x: rp.x, y: py, vx: (rp.x - px) * 2.2 + (Math.random() - 0.5) * 90, vy: -180 - Math.random() * 110, r: rp.r, col: rp.col, bounces: 0, roll: false }); sandRest.splice(si, 1); }
          }
        }
      }   // 멍때릴 땐 조작 버튼이 사라지고, 건드리면 다시 나타남
      box.addEventListener('pointerdown', wake); box.addEventListener('pointermove', wake); wake();
      var rs = function () { resize(); initScene(); }; window.addEventListener('resize', rs);
      cleanups.push(function () { dead = true; cancelAnimationFrame(raf); clearInterval(iv); clearTimeout(idleT); window.removeEventListener('resize', rs); });
      // 직접 추가한 디데이 목록을 서버에서 받아 와서 갱신 (1분 이상 지났을 때)
      if (Date.now() - ddCustomAt > 5000) ddApi().then(function (j) { if (j && j.list) { ddCustom = j.list; ddCustomAt = Date.now(); if (!dead) { targets = ddTargets(); pickSaved(); paintCtl(); tickText(); } } }).catch(function () {});
    }
    function paintJongrye() {
      var box = el('div', 'ks-jbox'), jv = jView || (JR && JR.hist && JR.hist.length ? 'jong' : (kst().getUTCHours() < 12 ? 'jo' : 'jong')), jo = jv === 'jo';   // 조회를 끝냈으면 다시 열 때 종례 화면
      var tg = el('div', 'ks-jtog'); [['jo', '조회'], ['jong', '종례']].forEach(function (x) { var b = el('button', 'ks-chip' + (jv === x[0] ? ' on' : ''), x[1]); b.type = 'button'; b.addEventListener('click', function () { if (jv !== x[0]) { jView = x[0]; setMode('jongrye'); } }); tg.appendChild(b); });
      var fin = el('button', 'ks-chip ks-endbtn', jo ? '조회 끝' : '종례 끝'); fin.type = 'button'; fin.addEventListener('click', function () {
        if (fin.disabled) return; fin.disabled = true; fin.textContent = '저장·요약 중…'; var kind = jo ? 'jo' : 'jong'; dictStop();
        var done = false; function go() { if (done) return; done = true; jView = null; setMode('today'); }
        setTimeout(go, 15000);   // 요약이 늦어져도 화면은 넘어감 (원문은 이미 저장됨)
        jrQ.then(function () { return (JR && JR.text) ? fetch('/api/jongrye', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify({ summarize: true, kind: kind }) }).then(function (r) { return r.json(); }) : null; })
          .then(function (j) { if (j && j.rec) { JR = j.rec; D.jongrye = JR; } }).catch(function () {}).then(go);
      }); tg.appendChild(fin); box.appendChild(tg);   // 일찍 끝나면 눌러서 오늘 화면으로
      if (jo) box.appendChild(banner('jong', 'announce', '조회 시간', SC.hs + ' ~ ' + SC.he, SC.he, '조회 끝까지'));
      else box.appendChild(banner('jong', 'announce', '종례 시간', SCe().js + ' ~ ' + SCe().ee, SCe().ee, '종례 끝까지'));
      var jrow = el('div', 'ks-jrow'), jleft = el('div', 'ks-jleft');   // 왼쪽: 오늘의 안내사항(받아쓰기) · 오른쪽: 지난 기록 → 글줄이 너무 길어지지 않게 나눔
      histBox = el('div', 'ks-jhist'); jleft.appendChild(histBox);
      jrBox = el('div', 'ks-jnote'); jleft.appendChild(jrBox); jrow.appendChild(jleft);
      pastBox = el('div', 'ks-jpast'); jpostBox = el('div', 'ks-jposts'); var jright = el('div', 'ks-jright'); jright.appendChild(jpostBox); jright.appendChild(pastBox); jrow.appendChild(jright); box.appendChild(jrow); paintPast(); paintJPosts(); paintJrNote(); cleanups.push(function () { jrBox = null; histBox = null; pastBox = null; jpostBox = null; });
   // 받아쓰기는 다른 화면으로 가도 계속 듣고, 끄기 버튼을 눌러야 멈춤
      var cols = el('div', 'ks-jcols'), iso = isoOf(kst()), daily = (D.daily || {})[iso];
      var c1 = card('오늘의 알림장', 'notice'), ul = el('ul', 'ks-list');
      ((daily && daily.items) || [{ k: 'notice', t: '오늘 알림장이 없어요' }]).slice(0, 5).forEach(function (i) {
        var km = KIND_META[i.k] || KIND_META.notice, li = el('li', 'ks-ni ks-ni-' + km.cls);
        li.appendChild(el('span', 'ks-tag', km.label)); li.appendChild(el('span', 'ks-t', i.t)); ul.appendChild(li);
      }); c1.appendChild(ul);
      var c2, ul2 = el('ul', 'ks-list');
      if (jo) {   // 조회: 오늘 일과(시간표)
        c2 = card('오늘 일과', 'clock'); var W = D.weekly, dow = kst().getUTCDay(), line = [];
        if (W && dow >= 1 && dow <= 5) periods().forEach(function (P) { var cell = P.row && P.row.cells[dow - 1]; if (cell) line.push(P.n + '교시 ' + (cell.k === 'block' ? cell.b + ' 선택' : cell.t) + (P.special ? ' (' + hmStr(P.s) + '~' + hmStr(P.e) + ')' : '')); });
        (line.length ? line : ['오늘은 수업이 없어요']).forEach(function (t) { var li = el('li'); li.appendChild(el('span', 'ks-t', t)); ul2.appendChild(li); }); c2.appendChild(ul2);
      } else {
        c2 = card('내일 챙길 것', 'calendar'); var tm = tomorrowItems(); (tm.length ? tm : ['내일 특별한 일정은 없어요']).forEach(function (t) { var li = el('li'); li.appendChild(el('span', 'ks-t', t)); ul2.appendChild(li); }); c2.appendChild(ul2);
      }
      cols.appendChild(c1); cols.appendChild(c2); box.appendChild(cols); main.appendChild(box);
      pullJongrye();
    }

    // ---------- 자습 중 교실 이탈 ----------
    var OUT = [], outBox = null, REASONS = ['📖 밖에서 공부', '기타'];
    function outApi(body) { return fetch('/api/out', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json(); }); }
    function hm(ts) { var d = new Date(ts + 9 * 3600e3); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
    function pullOut() { outApi().then(function (j) { if (j && j.logs) { OUT = j.logs[j.today] || []; paintOut(); } }).catch(function () {}); }
    function paintOut() {
      paintSeatMap();
      if (!outBox) return; clear(outBox);
      var now = OUT.filter(function (e) { return !e.back; }), back = OUT.filter(function (e) { return e.back; });
      var h1 = el('div', 'ks-oh'), tt = el('div', 'ks-ott'); tt.appendChild(el('b', null, '교실 이탈')); tt.appendChild(el('span', 'ks-ocnt' + (now.length ? ' on' : ''), now.length + '명')); h1.appendChild(tt);
      var tl = el('div', 'ks-otl'), add = el('button', 'ks-chip on', '＋ 등록'); add.type = 'button'; add.addEventListener('click', function () { openOut(); }); tl.appendChild(add);
      if (now.length > 1) { var all = el('button', 'ks-chip', '모두 돌아옴'); all.type = 'button'; all.addEventListener('click', function () { OUT.forEach(function (e) { if (!e.back) e.back = Date.now(); }); paintOut(); outApi({ op: 'backall' }).then(function (j) { if (j && j.list) { OUT = j.list; paintOut(); } }); }); tl.appendChild(all); }
      h1.appendChild(tl); outBox.appendChild(h1);
      if (!now.length) outBox.appendChild(el('div', 'ks-onone', '지금 자리를 비운 사람이 없어요'));
      // 사유별로 묶어 이름 칩으로 (많아져도 한눈에). 칩을 누르면 돌아옴
      var groups = {}; now.forEach(function (e) { var k = e.reason.split(' · ')[0]; (groups[k] = groups[k] || []).push(e); });
      Object.keys(groups).forEach(function (k) {
        var g = el('div', 'ks-og'), gh = el('div', 'ks-ogh', k + ' · ' + groups[k].length + '명'); g.appendChild(gh); var chips = el('div', 'ks-ochips');
        groups[k].sort(function (a, b) { return a.out - b.out; }).forEach(function (e) {
          var min = Math.max(0, Math.round((Date.now() - e.out) / 60000)), c = el('button', 'ks-ochip' + (min >= 15 ? ' long' : '')); c.type = 'button'; c.title = e.reason + ' · ' + hm(e.out) + '부터';
          c.appendChild(el('b', null, e.name)); c.appendChild(el('small', null, min + '분')); if (e.reason.indexOf(' · ') > -1) c.appendChild(el('i', null, e.reason.split(' · ').slice(1).join(' · ')));
          c.addEventListener('click', function () { e.back = Date.now(); paintOut(); outApi({ op: 'back', id: e.id }).then(function (j) { if (j && j.list) { OUT = j.list; paintOut(); } }); });
          chips.appendChild(c);
        });
        g.appendChild(chips); outBox.appendChild(g);
      });
      if (now.length) outBox.appendChild(el('small', 'ks-oback', '이름을 누르면 "돌아옴"'));
      if (back.length) outBox.appendChild(el('small', 'ks-oback', '오늘 다녀온 ' + back.length + '건'));
    }
    function openOut(pre) {   // pre: 자리표에서 누른 이름(문자열)이면 미리 선택. 여러 명을 골라 한 번에 등록
      var ov = el('div', 'ks-modal'), card = el('div', 'ks-mcard wide'), picked = {}, reason = '';
      card.appendChild(el('h2', null, '🚪 교실 이탈 등록'));
      var grid = el('div', 'ks-ngrid'), rs = el('div', 'ks-row left'), txt = el('input', 'ks-in'), ok = el('button', 'ks-btn big', '등록'), msg = el('div', 'ks-note', '이름을 여러 명 눌러 고르고, 사유(밖에서 공부 / 기타)를 골라 주세요');
      txt.type = 'text'; txt.placeholder = '자세한 내용 (선택, 예: 화장실)'; txt.style.width = '16em'; txt.maxLength = 30;
      function cnt() { var n = Object.keys(picked).length; ok.textContent = n ? n + '명 등록' : '등록'; }
      var away = {}; OUT.forEach(function (e) { if (!e.back) away[e.name] = 1; });
      getNames(function (all) { all.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (st) {
        var b = el('button', 'ks-nbtn' + (away[st.name] ? ' away' : ''), st.name); b.type = 'button'; b.disabled = !!away[st.name];
        if (typeof pre === 'string' && pre === st.name) { picked[st.name] = 1; b.classList.add('sel'); }
        b.addEventListener('click', function () { if (picked[st.name]) { delete picked[st.name]; b.classList.remove('sel'); } else { picked[st.name] = 1; b.classList.add('sel'); } cnt(); });
        grid.appendChild(b); }); cnt(); });
      REASONS.forEach(function (r) { var c = el('button', 'ks-chip', r); c.type = 'button'; c.addEventListener('click', function () { reason = r; Array.prototype.forEach.call(rs.querySelectorAll('.ks-chip'), function (x) { x.classList.remove('on'); }); c.classList.add('on'); }); rs.appendChild(c); });
      var clr = el('button', 'ks-chip', '선택 해제'); clr.type = 'button'; clr.addEventListener('click', function () { picked = {}; Array.prototype.forEach.call(grid.children, function (x) { x.classList.remove('sel'); }); cnt(); });
      ok.addEventListener('click', function () {
        var names = Object.keys(picked); if (!names.length) { msg.textContent = '먼저 이름을 눌러 주세요 (여러 명 가능)'; return; } if (!reason.trim()) { msg.textContent = '사유를 골라 주세요'; return; }
        ok.disabled = true; outApi({ op: 'out', names: names, reason: reason + (txt.value.trim() ? ' · ' + txt.value.trim() : '') }).then(function (j) { if (j && j.list) { OUT = j.list; paintOut(); ov.remove(); } else { ok.disabled = false; msg.textContent = j && j.error === 'already' ? '이미 나가 있는 사람들이에요' : '등록하지 못했어요'; } }).catch(function () { ok.disabled = false; msg.textContent = '연결이 불안정해요'; });
      });
      var cancel = el('button', 'ks-btn', '닫기'); cancel.addEventListener('click', function () { ov.remove(); }); var row = el('div', 'ks-row'); row.appendChild(ok); row.appendChild(cancel);
      var tr = el('div', 'ks-row left'); tr.appendChild(txt); tr.appendChild(clr);
      card.appendChild(grid); card.appendChild(rs); card.appendChild(tr); card.appendChild(msg); card.appendChild(row);
      ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
    }

    // ---------- 자습 시간 ----------
    function studyWin() {   // 오늘 일과 기준: 수업 중이면 그 교시 끝까지, 쉬는 시간이면 다음 수업 시작까지 (분 단위)
      var k = kst(), dow = k.getUTCDay(), m = k.getUTCHours() * 60 + k.getUTCMinutes(), P = periods(); if (!P.length || dow < 1 || dow > 5) return null;
      for (var i = 0; i < P.length; i++) if (m >= P[i].s && m < P[i].e) return { s: P[i].s, e: P[i].e, n: P[i].n };
      for (var j = 0; j < P.length; j++) if (m < P[j].s) return { s: m, e: P[j].s, n: 0, brk: true };
      return null;
    }
    // ---- 자습 화면 자리표: 자리에 있는 사람은 밝게, 교실을 비운 사람(이탈 등록)은 점선·흐림 + 사유·경과 시간. 자리를 누르면 이탈 등록/돌아옴 ----
    var seatMapEl = null;
    function paintSeatMap() {
      if (!seatMapEl || !seatMapEl.isConnected) return; clear(seatMapEl);
      var seats = seatsLoad(), away = {}, total = 0, out = 0; OUT.forEach(function (e) { if (!e.back) away[e.name] = e; });
      var grid = el('div', 'ks-sgrid');
      seats.forEach(function (col) {
        var c = el('div', 'ks-scol');
        col.forEach(function (row) {
          var r = el('div', 'ks-srow');
          row.forEach(function (v) {
            if (!v) { r.appendChild(el('div', 'ks-sdesk empty')); return; }
            total++; var e = away[v], d = el('button', 'ks-sdesk' + (e ? ' away' : ' here')); d.type = 'button'; d.appendChild(el('span', 'ks-dn', v));
            if (e) { out++; var min = Math.max(0, Math.round((Date.now() - e.out) / 60000)); d.appendChild(el('small', 'ks-dr', '🚪 ' + e.reason.split(' · ')[0].replace(/^\S+\s/, '') + ' · ' + min + '분')); }
            d.addEventListener('click', function () { if (e) { e.back = Date.now(); paintOut(); outApi({ op: 'back', id: e.id }).then(function (j) { if (j && j.list) { OUT = j.list; paintOut(); } }); } else openOut(v); });
            r.appendChild(d);
          });
          c.appendChild(r);
        });
        grid.appendChild(c);
      });
      var hd = el('div', 'ks-smaph'); hd.appendChild(el('b', null, '교실 자리표')); hd.appendChild(el('span', 'ks-smapc', '재석 ' + (total - out) + ' / ' + total + '명')); var oc = el('span', 'ks-smapc o' + (out ? ' on' : ''), out ? '이탈 ' + out + '명' : '전원 재석'); hd.appendChild(oc);
      var lg = el('div', 'ks-smapl', '이름을 누르면 이탈 등록 · 빨간 자리(나간 사람)를 누르면 "돌아옴"');
      seatMapEl.appendChild(hd); seatMapEl.appendChild(grid); seatMapEl.appendChild(el('div', 'ks-podium small', '교탁')); seatMapEl.appendChild(lg);
      var sn = el('div', 'ks-selfnote'); sn.appendChild(el('b', null, '📱 내 폰·패드에서도 체크할 수 있어요!')); sn.appendChild(el('span', null, ' 알림장(' + location.host + ') 접속 → 홈 → 📖 자습 체크 → 「나가요」 / 「돌아왔어요」 를 눌러요')); seatMapEl.appendChild(sn);
    }
    function paintStudy() {
      var box = el('div', 'ks-study'), side = el('div', 'ks-side'), mainc = el('div', 'ks-smain');
      var c1 = el('div', 'ks-sbox'); c1.appendChild(el('small', null, '현재 시각')); var clk = el('b', 'ks-sclock'); c1.appendChild(clk);
      var c2 = el('div', 'ks-sbox'); stLbl = el('small', null, '자습 종료'); c2.appendChild(stLbl); cdEl = el('b', 'ks-cd ks-scd'); cdEnd = 0; c2.appendChild(cdEl); c2.appendChild(el('small', null, '남았어요'));
      var bar = el('div', 'ks-sbar'); barEl = el('i'); bar.appendChild(barEl); c2.appendChild(bar); stRng = el('small', 'ks-srange'); c2.appendChild(stRng);
      var c3 = el('div', 'ks-sbox'); c3.appendChild(el('small', null, '내일 챙길 것')); var tm = tomorrowItems(), ul = el('ul', 'ks-slist'); (tm.length ? tm : ['특별한 일정 없음']).slice(0, 4).forEach(function (t) { ul.appendChild(el('li', null, t)); }); c3.appendChild(ul);
      var nBox = el('div', 'ks-sbox ks-noise'), nTop = el('div', 'ks-noise-top'), nBtn = el('button', 'ks-btn', '🎙 소음 측정 켜기'), nSens = el('button', 'ks-btn', '보통');
      nBtn.type = nSens.type = 'button'; nTop.appendChild(el('small', null, '🎙 교실 소음 게이지')); nTop.appendChild(nSens); nTop.appendChild(nBtn); nBox.appendChild(nTop);
      var nBars = el('div', 'ks-nbars'), barEls = []; for (var nb = 0; nb < 16; nb++) { var bEl = el('i'); nBars.appendChild(bEl); barEls.push(bEl); } nBox.appendChild(nBars);
      var nSt = el('div', 'ks-nst', '대기 중 (버튼을 눌러 켜세요)'); nBox.appendChild(nSt);
      var sensIdx = 1, SENS = [['엄격', 0.035], ['보통', 0.065], ['여유', 0.11]], nStream = null, nAc = null, nRaf = 0, nOn = false, loudSince = 0, lastHush = 0;
      nSens.addEventListener('click', function () { sensIdx = (sensIdx + 1) % SENS.length; nSens.textContent = SENS[sensIdx][0]; });
      function stopNoise() {
        nOn = false; cancelAnimationFrame(nRaf); nRaf = 0;
        if (nStream) { try { nStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {} nStream = null; }
        if (nAc) { try { nAc.close(); } catch (e) {} nAc = null; }
        nBtn.textContent = '🎙 소음 측정 켜기'; nBox.classList.remove('warn', 'loud'); barEls.forEach(function (x) { x.style.height = '12%'; }); nSt.textContent = '대기 중';
      }
      function startNoise() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { nSt.textContent = '이 환경에서는 마이크를 쓸 수 없어요'; return; }
        nSt.textContent = '마이크 연결 중…';
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          if (!document.body.contains(nBox)) { stream.getTracks().forEach(function (tr) { tr.stop(); }); return; }
          nStream = stream; nOn = true; nBtn.textContent = '⏹ 측정 끄기';
          var AC = window.AudioContext || window.webkitAudioContext; nAc = new AC();
          var src = nAc.createMediaStreamSource(stream), an = nAc.createAnalyser(); an.fftSize = 256; src.connect(an);
          var buf = new Uint8Array(an.frequencyBinCount), smooth = 0;
          (function loop() {
            if (!nOn) return;
            an.getByteTimeDomainData(buf);
            var sum = 0; for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
            var rms = Math.sqrt(sum / buf.length); smooth = smooth * 0.78 + rms * 0.22;
            var thr = SENS[sensIdx][1], ratio = Math.min(1.4, smooth / thr);
            barEls.forEach(function (b, idx) {
              var w = 1 - Math.abs(idx - 7.5) / 10;
              var hPct = Math.max(12, Math.min(100, Math.round(12 + ratio * 75 * w + (Math.random() * 6 * ratio))));
              b.style.height = hPct + '%';
            });
            var now = Date.now();
            if (smooth >= thr) {
              if (!loudSince) loudSince = now;
              if (now - loudSince > 2500) {
                nBox.classList.add('loud'); nBox.classList.remove('warn');
                nSt.textContent = '🔴 🤫 조금만 조용히 해 주세요!';
                if (now - lastHush > 15000) { lastHush = now; chime(); }
              } else { nBox.classList.add('warn'); nBox.classList.remove('loud'); nSt.textContent = '🟡 조금 웅성거려요'; }
            } else if (smooth >= thr * 0.65) {
              loudSince = 0; nBox.classList.add('warn'); nBox.classList.remove('loud'); nSt.textContent = '🟡 조용히 집중하는 중';
            } else {
              loudSince = 0; nBox.classList.remove('warn', 'loud'); nSt.textContent = '🟢 아주 조용해요';
            }
            nRaf = requestAnimationFrame(loop);
          })();
        }).catch(function () { nSt.textContent = '마이크 권한이 없거나 장치가 없어요'; });
      }
      nBtn.addEventListener('click', function () { if (nOn) stopNoise(); else startNoise(); });
      outBox = el('div', 'ks-sbox ks-outbox'); side.appendChild(c1); side.appendChild(c2); side.appendChild(nBox); side.appendChild(outBox); paintOut(); pullOut();
      mainc.appendChild(el('div', 'ks-smsg', SC.smsg)); seatMapEl = el('div', 'ks-smap'); mainc.appendChild(seatMapEl); paintSeatMap();   // 자리표: 빠진 사람이 한눈에
      box.appendChild(side); box.appendChild(mainc); main.appendChild(box);
      function t2() { var k = kst(); clk.textContent = pad(k.getUTCHours()) + ':' + pad(k.getUTCMinutes()) + ':' + pad(k.getUTCSeconds()); }
      t2(); var iv = setInterval(t2, 1000), iv2 = setInterval(pullOut, 10000), iv3 = setInterval(paintOut, 30000); cleanups.push(function () { stopNoise(); clearInterval(iv); clearInterval(iv2); clearInterval(iv3); seatMapEl = null; barEl = null; stLbl = null; stRng = null; outBox = null; });
    }

    // ---------- 자리 바꾸기 ----------
    // 교실 배치(칠판 반대편에서 본 모습, 교탁이 아래): 3분단 × 2열, 맨 오른쪽 분단 맨 앞 한 칸은 혼자 앉는 자리
    var SEAT_DEF = [[['이민진', '박윤서'], ['성시윤', '박상범'], ['김관우', '김경하'], ['김태연', '이서연'], ['박준선', '유예준']],
      [['고준서', '이수환'], ['이윤지', '이채민'], ['윤희선', '유동경'], ['오은혁', '송은준'], ['이찬민', '김진호']],
      [['김서연', null], ['정수진', '최호연'], ['한호승', '신재경'], ['안채빈', '김가빈'], ['윤기원', '김성현'], ['강다연', '정서진']]];
    var SEAT_SEED = { id: '2026-12-02a', seats: [[['박윤서', '김경하'], ['김태연', '신재경'], ['이민진', '김가빈'], ['강다연', '이서연'], ['고준서', '정서진']],
      [['윤기원', '박준선'], ['정수진', '안채빈'], ['최호연', '박상범'], ['김진호', '김성현'], ['오은혁', '송은준']],
      [['이채민', null], ['유예준', '한호승'], ['김서연', '김관우'], ['성시윤', '유동경'], ['윤희선', '이윤지'], ['이수환', '이찬민']]] };   // 11/30에 칠판에서 섞은 자리(사진)를 저장해 둔 것 — 한 번만 적용
    // ---- 자리 배치를 서버에도 저장: 칠판을 초기화해도 복구되고, 서버 쪽이 더 최근이면 그걸 이어받음 ----
    function seatPush(seats) { try { fetch('/api/seats', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify({ seats: seats }) }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.at) store('ks_seats_at', String(j.at)); }).catch(function () {}); } catch (e) {} }
    function seatPull(done) { try { fetch('/api/seats', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; var la = parseInt(load('ks_seats_at') || '0', 10) || 0; if (j.seats && j.at && j.at > la) { store('ks_seats', JSON.stringify(j.seats)); store('ks_seats_at', String(j.at)); if (done) done(true); } else if (!j.seats) { try { seatPush(seatsLoad()); } catch (e) {} } }).catch(function () {}); } catch (e) {} }
    setTimeout(function () { seatPull(function () { if (mode === 'seat') setMode('seat'); }); }, 4000);
    function seatsLoad() {
      try { if (load('ks_seat_seed') !== SEAT_SEED.id) { store('ks_seats', JSON.stringify(SEAT_SEED.seats)); store('ks_seat_seed', SEAT_SEED.id); } } catch (e) {} try { var j = JSON.parse(load('ks_seats') || 'null'); if (j && j.length === 3) return j; } catch (e) {} return JSON.parse(JSON.stringify(SEAT_DEF)); }
    // ---------- 자리 바꾸기: 3가지 연출(추첨 쇼 · 카드 뒤집기 · 날아가기) ----------
    function paintSeat() {
      var seats = seatsLoad(), box = el('div', 'ks-seat'), grid = el('div', 'ks-sgrid'), sel = null, ctl = el('div', 'ks-row'), note = el('div', 'ks-note'), deskEls = [];
      var fx = { mode: 'show', fast: false, sound: false, avoid: true }; try { var sf = JSON.parse(load('ks_seatfx') || 'null'); if (sf) Object.keys(fx).forEach(function (k) { if (sf[k] !== undefined) fx[k] = sf[k]; }); } catch (e) {}
      function saveFx() { store('ks_seatfx', JSON.stringify(fx)); }
      var run = null;   // 진행 중인 연출 { skip: fn }
      // 자리 번호(flat 순서)와 위치, 앞자리(교탁 쪽 맨 앞줄) 정보
      function slotsOf() { var out = []; seats.forEach(function (c, ci) { c.forEach(function (r, ri) { r.forEach(function (v, si) { if (v) out.push({ ci: ci, ri: ri, si: si, front: ri === c.length - 1, name: v }); }); }); }); return out; }
      function flat() { return slotsOf().map(function (x) { return x.name; }); }
      function put(names) { var k = 0; seats.forEach(function (c) { c.forEach(function (r) { for (var i = 0; i < r.length; i++) if (r[i]) r[i] = names[k++]; }); }); }
      function pairIdx() { var k = 0, out = []; seats.forEach(function (c) { c.forEach(function (r) { var cnt = 0, first = -1; r.forEach(function (v) { if (v) { if (first < 0) first = k; cnt++; k++; } }); if (cnt === 2) out.push([first, first + 1]); }); }); return out; }
      function pk(a2, b2) { return a2 < b2 ? a2 + '|' + b2 : b2 + '|' + a2; }
      function smartShuffle() {   // 지난번과 같은 짝이 최대한 안 나오게 여러 번 섞어서 가장 좋은 걸 고름
        var cur = flat(), pidx = pairIdx(), old = {}; if (fx.avoid) pidx.forEach(function (p) { old[pk(cur[p[0]], cur[p[1]])] = 1; });
        var best = null, bs = 1e9, tries = fx.avoid ? 400 : 1;
        for (var t = 0; t < tries; t++) { var cand = shuffle(cur), sc = 0; pidx.forEach(function (p) { if (old[pk(cand[p[0]], cand[p[1]])]) sc++; }); if (sc < bs) { bs = sc; best = cand; if (sc === 0) break; } }
        return best;
      }
      var dirty = false, sbar = el('div', 'ks-sbar'); sbar.hidden = true;
      function commit() { store('ks_seats', JSON.stringify(seats)); seatPush(seats); dirty = false; sbar.hidden = true; }
      function save() { dirty = true; sbar.hidden = false; }   // 바꾼 자리는 '저장'을 눌러야 확정 (자습 자리표에도 그때 반영)
      function revert() { seats = seatsLoad(); sel = null; dirty = false; sbar.hidden = true; draw(true); note.textContent = '저장해 둔 자리로 되돌렸어요'; }
      (function () { var t = el('span', null, '✏️ 아직 저장하지 않은 자리예요'), ok = el('button', 'ks-btn big', '✅ 이 자리로 저장'), no = el('button', 'ks-btn', '↩ 되돌리기'); ok.type = no.type = 'button';
        ok.addEventListener('click', function () { if (run) return; commit(); note.textContent = '✅ 자리를 저장했어요 (자습 자리표에도 반영돼요)'; }); no.addEventListener('click', function () { if (run) return; revert(); });
        sbar.appendChild(t); sbar.appendChild(ok); sbar.appendChild(no); })();
      seatGuard = { dirty: function () { return dirty; }, commit: commit, revert: function () { dirty = false; } };
      cleanups.push(function () { seatGuard = null; });
      // ----- 소리 (기본 꺼짐) -----
      var ac2 = null; function fxBeep(f, d, v) { if (!fx.sound) return; try { ac2 = ac2 || new (window.AudioContext || window.webkitAudioContext)(); var o = ac2.createOscillator(), g2 = ac2.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(g2); g2.connect(ac2.destination); var t0 = ac2.currentTime; g2.gain.setValueAtTime(v || 0.05, t0); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.start(t0); o.stop(t0 + d + 0.02); } catch (e) {} }
      function draw(anim) {
        clear(grid); deskEls = []; var ix = 0, k = 0;
        seats.forEach(function (col, ci) {
          var c = el('div', 'ks-scol');
          col.forEach(function (row, ri) { var r = el('div', 'ks-srow'); row.forEach(function (v, si) {
            if (!v) { r.appendChild(el('div', 'ks-sdesk empty')); return; }
            var d = el('button', 'ks-sdesk' + (sel && sel[0] === ci && sel[1] === ri && sel[2] === si ? ' sel' : ''), v); d.type = 'button'; if (anim) d.style.animationDelay = (ix * 28) + 'ms'; if (anim) d.classList.add('shuf'); ix++; deskEls[k++] = d;
            d.addEventListener('click', function () {
              if (run) return;
              if (!sel) { sel = [ci, ri, si]; draw(); return; }
              var a2 = seats[sel[0]][sel[1]], t2 = a2[sel[2]]; a2[sel[2]] = seats[ci][ri][si]; seats[ci][ri][si] = t2; sel = null; save(); draw(); note.textContent = '두 자리를 바꿨어요';
            }); r.appendChild(d); }); c.appendChild(r); });
          grid.appendChild(c);
        });
      }
      var wrap = el('div', 'ks-swrap'), ov = el('div', 'ks-fxov'); ov.hidden = true;
      function showOv(html, cls) { ov.hidden = false; ov.className = 'ks-fxov' + (cls ? ' ' + cls : ''); ov.textContent = html; }
      function hideOv() { ov.hidden = true; }
      function finish(names, frontWinners, extra) {   // 연출 끝: 결과 확정·저장
        run = null; draw(false); hideOv(); setBusy(false);
        note.textContent = '새 자리 완성! ' + (frontWinners && frontWinners.length ? '앞자리 당첨: ' + frontWinners.join(', ') + ' · ' : '') + (extra || '') + '두 자리를 차례로 누르면 서로 바뀌어요';
        var front = el('div', 'ks-fxfront'); if (frontWinners && frontWinners.length) { front.appendChild(el('b', null, '🎉 앞자리 당첨')); frontWinners.forEach(function (n) { front.appendChild(el('span', 'ks-fxchip', n)); }); box.insertBefore(front, note); later(function () { front.remove(); }, 9000); }
      }
      var busyBtns = [];
      function setBusy(b) { busyBtns.forEach(function (x) { x.disabled = b; x.classList.toggle('dis', b); }); skipBtn.hidden = !b; }

      // ===== 1) 추첨 쇼: 빈 책상에서 한 명씩 슬롯머신처럼 돌다가 확정 (뒤→앞, 앞자리는 마지막에) =====
      function runShow(target) {
        var sl = slotsOf(), n = sl.length, order = sl.map(function (x, i) { return i; }).sort(function (p, q) { return sl[p].ri - sl[q].ri || sl[p].ci - sl[q].ci || sl[p].si - sl[q].si; });
        deskEls.forEach(function (d) { d.textContent = '?'; d.className = 'ks-sdesk fx-wait'; });
        var front = [], skipped = false, F = fx.fast ? 0.28 : 1, names = flat();
        function end() { put(target); save(); finish(target, front); }
        run = { skip: function () { skipped = true; resetTimers(); order.forEach(function (k) { if (sl[k].front) front.push(target[k]); }); front = front.filter(function (v, i, a2) { return a2.indexOf(v) === i; }); end(); } };
        var cd = fx.fast ? 1 : 3;
        function count(c) {
          if (skipped) return; if (c === 0) { showOv('🎰 추첨 시작!', 'go'); fxBeep(880, 0.3, 0.07); later(function () { hideOv(); reveal(0); }, 700 * (fx.fast ? 0.5 : 1)); return; }
          showOv(String(c), 'cnt'); fxBeep(440 + (3 - c) * 120, 0.15, 0.06); later(function () { count(c - 1); }, fx.fast ? 380 : 850);
        }
        function reveal(i) {
          if (skipped) return; if (i >= n) { later(end, 600 * F + 200); return; }
          var k = order[i], d = deskEls[k], left = n - i, dur = (left > 7 ? 420 : 420 + (7 - left) * 380) * F, last = left === 1;
          d.className = 'ks-sdesk fx-spin'; if (left <= 3) showOv(last ? '마지막 한 자리는…' : '남은 자리 ' + left + '개', 'sus');
          var t0 = Date.now(); (function spin() {
            if (skipped) return; if (Date.now() - t0 >= dur) {
              d.textContent = target[k]; d.className = 'ks-sdesk fx-land' + (sl[k].front ? ' fx-front' : ''); fxBeep(sl[k].front ? 880 : 520 + (i % 6) * 40, 0.12, 0.06);
              if (sl[k].front) { front.push(target[k]); showOv('🎉 앞자리 당첨! ' + target[k], 'front'); later(function () { if (!skipped && ov.className.indexOf('front') > -1) hideOv(); }, 1100 * F + 250); } else if (left > 3) hideOv();
              if (last) { showOv('🎊 ' + target[k] + '!', 'front'); }
              later(function () { reveal(i + 1); }, (last ? 500 : 140) * F + 60); return;
            }
            d.textContent = names[(Math.random() * names.length) | 0]; fxBeep(300 + Math.random() * 50, 0.03, 0.02); later(spin, 70);
          })();
        }
        count(cd);
      }

      // ===== 2) 카드 뒤집기: 뒷면 카드가 섞인 뒤 터치(또는 자동)로 한 장씩 뒤집힘 =====
      function runCards(target) {
        var sl = slotsOf(), n = sl.length, flipped = {}, front = [], cnt = 0, skipped = false, F = fx.fast ? 0.3 : 1;
        deskEls.forEach(function (d, k) { d.textContent = '🂠'; d.className = 'ks-sdesk fx-card'; d.style.animationDelay = (Math.random() * 0.4).toFixed(2) + 's'; });
        grid.classList.add('fx-shuffling'); showOv('🃏 카드를 섞는 중…', 'sus'); fxBeep(260, 0.5, 0.04);
        var autoBtn = el('button', 'ks-btn big', '▶ 자동으로 뒤집기'); autoBtn.type = 'button'; autoBtn.hidden = true; ctl.appendChild(autoBtn);
        function flip(k, quick) {
          if (flipped[k] || skipped) return; flipped[k] = 1; var d = deskEls[k]; d.classList.add('fx-out'); fxBeep(440 + (cnt % 8) * 50, 0.08, 0.05);
          later(function () { d.textContent = target[k]; d.className = 'ks-sdesk fx-land' + (sl[k].front ? ' fx-front' : ''); d.style.animationDelay = '0s'; cnt++;
            if (sl[k].front) { front.push(target[k]); showOv('🎉 앞자리 당첨! ' + target[k], 'front'); later(function () { hideOv(); }, 900 * F + 200); }
            if (cnt === n) later(end, 700); }, quick ? 40 : 190);
        }
        function end() { autoBtn.remove(); grid.classList.remove('fx-shuffling'); put(target); save(); finish(target, front); }
        run = { skip: function () { skipped = true; resetTimers(); sl.forEach(function (x, k) { if (x.front) front.push(target[k]); }); end(); } };
        later(function () {
          grid.classList.remove('fx-shuffling'); deskEls.forEach(function (d, k) { d.style.animationDelay = '0s'; d.addEventListener('click', function () { if (run) flip(k); }); });
          showOv('카드를 눌러 뒤집어 보세요! (또는 ▶ 자동)', 'sus'); autoBtn.hidden = false;
        }, 1500 * F + 200);
        autoBtn.addEventListener('click', function () {
          autoBtn.hidden = true; hideOv(); var left = []; sl.forEach(function (x, k) { if (!flipped[k]) left.push(k); }); left.sort(function (p, q) { return sl[p].ri - sl[q].ri || sl[p].ci - sl[q].ci; });
          (function step(i) { if (skipped || i >= left.length) return; flip(left[i]); later(function () { step(i + 1); }, (i >= left.length - 5 ? 600 : 380) * F + 40); })(0);
        });
      }

      // ===== 3) 날아가기: 모두의 이름표가 옛 자리에서 새 자리로 날아감 (위치 이동 애니메이션만 사용) =====
      function runFly(target) {
        var sl = slotsOf(), cur = sl.map(function (x) { return x.name; }), rects = deskEls.map(function (d) { return d.getBoundingClientRect(); }), wr = wrap.getBoundingClientRect(), skipped = false, F = fx.fast ? 0.4 : 1;
        var newIdx = {}; target.forEach(function (nm, i) { newIdx[nm] = i; });
        var clones = [], far = { d: -1, nm: '' }, front = [], done = 0, total = cur.length;
        deskEls.forEach(function (d) { d.style.visibility = 'hidden'; });
        var order = shuffle(cur.map(function (x, i) { return i; }));
        function end() { clones.forEach(function (c) { c.remove(); }); deskEls.forEach(function (d) { d.style.visibility = ''; }); put(target); save(); finish(target, front, far.d > 0 ? '최장거리 이동: ' + far.nm + ' · ' : ''); }
        run = { skip: function () { skipped = true; resetTimers(); target.forEach(function (nm, i) { if (sl[i].front && front.indexOf(nm) < 0) front.push(nm); }); end(); } };
        showOv('✈️ 이름표 출발!', 'go'); fxBeep(660, 0.25, 0.06); later(hideOv, 900 * F);
        order.forEach(function (k, oi) {
          var nm = cur[k], to = newIdx[nm], a = rects[k], b = rects[to], c = el('div', 'ks-sdesk fx-fly', nm);
          c.style.left = (a.left - wr.left) + 'px'; c.style.top = (a.top - wr.top) + 'px'; c.style.width = a.width + 'px'; c.style.height = a.height + 'px'; wrap.appendChild(c); clones.push(c);
          var dx = b.left - a.left, dy = b.top - a.top, dist = Math.hypot(dx, dy); if (dist > far.d) far = { d: dist, nm: nm };
          var dur = (900 + Math.min(900, dist * 0.9)) * F + 150, delay = oi * 55 * F, arc = -Math.min(160, 40 + dist * 0.2) * (oi % 2 ? 1 : -1), rot = (Math.random() * 16 - 8);
          var anim = c.animate([{ transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 0 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 + arc) + 'px) rotate(' + rot + 'deg) scale(1.15)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(0deg) scale(1)', offset: 1 }], { duration: dur, delay: delay, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'both' });
          anim.onfinish = function () { if (skipped) return; c.classList.add('fx-landed'); fxBeep(500 + (done % 7) * 60, 0.05, 0.04); if (sl[to].front) { front.push(nm); } done++; if (done === total) { later(function () { if (front.length) showOv('🎉 앞자리 당첨! ' + front.join(' · '), 'front'); later(function () { end(); }, front.length ? 1400 * F + 300 : 300); }, 250); } };
        });
      }

      function start() {
        if (run) return; sel = null; note.textContent = '두근두근… 자리를 정하는 중!'; setBusy(true); showOv('', ''); hideOv(); var target = smartShuffle();
        if (fx.mode === 'cards') runCards(target); else if (fx.mode === 'fly') runFly(target); else runShow(target);
      }
      // ===== 🙋 자리 고르기: 순서를 정하고, 그 순서대로 한 명씩 원하는 자리를 직접 찍어서 앉기 =====
      var pkPanel = null;
      function pkClose() { if (pkPanel) { pkPanel.remove(); pkPanel = null; } }
      function pkSetup() {
        if (run) return; pkClose(); sel = null; pkPanel = el('div', 'ks-pkp'); box.insertBefore(pkPanel, wrap);
        pkPanel.appendChild(el('b', 'ks-pkh', '🙋 자리 고르기 · 먼저 순서를 정해요'));
        var row = el('div', 'ks-row'); pkPanel.appendChild(row);
        function chip(label, fn) { var b = el('button', 'ks-chip', label); b.type = 'button'; b.addEventListener('click', fn); row.appendChild(b); return b; }
        chip('🎲 무작위 순서', function () { getNames(function (all) { pkBegin(shuffle(all.map(function (x) { return x.name; }))); }); });
        chip('🔢 번호 순서', function () { getNames(function (all) { pkBegin(all.slice().sort(function (p, q) { return p.n - q.n; }).map(function (x) { return x.name; })); }); });
        chip('🔢 번호 거꾸로', function () { getNames(function (all) { pkBegin(all.slice().sort(function (p, q) { return q.n - p.n; }).map(function (x) { return x.name; })); }); });
        chip('✍️ 직접 정하기', function () { pkManual(); });
        chip('✕ 취소', function () { pkClose(); });
      }
      function pkManual() {   // 이름을 누르는 순서가 곧 고르는 순서 (안 누른 사람은 마지막에 무작위)
        pkClose(); pkPanel = el('div', 'ks-pkp'); box.insertBefore(pkPanel, wrap);
        pkPanel.appendChild(el('b', 'ks-pkh', '✍️ 이름을 누르는 순서대로 고르게 돼요'));
        var picked = [], list = el('div', 'ks-pkn'), seq = el('div', 'ks-pkseq', '아직 아무도 안 골랐어요'); pkPanel.appendChild(seq); pkPanel.appendChild(list);
        getNames(function (all) {
          var chips = {};
          all.slice().sort(function (p, q) { return p.n - q.n; }).forEach(function (x) { var b = el('button', 'ks-chip', x.name); b.type = 'button'; chips[x.name] = b; b.addEventListener('click', function () { var i = picked.indexOf(x.name); if (i >= 0) { picked.splice(i, 1); b.classList.remove('on'); } else { picked.push(x.name); b.classList.add('on'); } seq.textContent = picked.length ? picked.map(function (n, k) { return (k + 1) + '. ' + n; }).join('   ') : '아직 아무도 안 골랐어요'; }); list.appendChild(b); });
          var r2 = el('div', 'ks-row'), go2 = el('button', 'ks-btn big', '▶ 이 순서로 시작'), cc = el('button', 'ks-btn', '✕ 취소'); go2.type = cc.type = 'button';
          go2.addEventListener('click', function () { var rest = shuffle(all.map(function (x) { return x.name; }).filter(function (n) { return picked.indexOf(n) < 0; })); pkBegin(picked.concat(rest)); }); cc.addEventListener('click', pkClose); r2.appendChild(go2); r2.appendChild(cc); pkPanel.appendChild(r2);
        });
      }
      function pkBegin(order) {
        pkClose(); if (!order.length) return; var n = deskEls.length, assign = {}, pos = 0, hist = [];
        if (order.length !== n) { note.textContent = '학생 수(' + order.length + '명)와 자리 수(' + n + '개)가 달라요'; if (order.length > n) return; }
        setBusy(true); run = { skip: function () { fillRest(); } }; skipBtn.textContent = '🎲 남은 사람은 랜덤';
        pkPanel = el('div', 'ks-pkp'); box.insertBefore(pkPanel, wrap);
        var head = el('div', 'ks-pkcur'), nextEl = el('div', 'ks-pkq'), r3 = el('div', 'ks-row'); pkPanel.appendChild(head); pkPanel.appendChild(nextEl);
        var un = el('button', 'ks-btn', '↩ 방금 선택 취소'), sk = el('button', 'ks-btn', '⏭ 이 사람은 뒤로'), qt = el('button', 'ks-btn', '✕ 그만두기'); un.type = sk.type = qt.type = 'button';
        un.addEventListener('click', function () { if (!hist.length) return; var k = hist.pop(); delete assign[k]; pos--; paint(); });
        sk.addEventListener('click', function () { if (pos < order.length - 1) { order.push(order.splice(pos, 1)[0]); paint(); } });
        qt.addEventListener('click', function () { if (!confirm('자리 고르기를 그만둘까요? (지금까지 고른 건 사라져요)')) return; done(false); });
        r3.appendChild(un); r3.appendChild(sk); r3.appendChild(qt); pkPanel.appendChild(r3);
        function paint() {
          deskEls.forEach(function (d, k) { d.textContent = assign[k] || ''; d.className = 'ks-sdesk' + (assign[k] ? ' fx-land' : ' pk-free'); });
          if (pos >= order.length) { head.textContent = '✅ 모두 골랐어요!'; nextEl.textContent = ''; return; }
          head.textContent = '지금 차례 · ' + order[pos] + '  (' + (pos + 1) + ' / ' + order.length + ')'; nextEl.textContent = '다음: ' + (order.slice(pos + 1, pos + 6).join(' → ') || '마지막이에요') + (order.length - pos - 1 > 5 ? ' …' : '');
          note.textContent = '👆 ' + order[pos] + ' 님이 앉고 싶은 자리를 눌러 주세요';
        }
        function pickSeat(k) { if (pos >= order.length || assign[k]) return; assign[k] = order[pos]; hist.push(k); pos++; paint(); if (pos >= order.length) later(function () { done(true); }, 700); }
        function fillRest() { var free = []; deskEls.forEach(function (d, k) { if (!assign[k]) free.push(k); }); shuffle(free); for (; pos < order.length; pos++) assign[free.shift()] = order[pos]; paint(); later(function () { done(true); }, 700); }
        function done(ok) {
          pkClose(); skipBtn.textContent = '⏭ 건너뛰기';
          if (!ok) { run = null; setBusy(false); draw(false); note.textContent = '자리 고르기를 그만뒀어요 (원래 자리 그대로)'; return; }
          var target = []; deskEls.forEach(function (d, k) { target[k] = assign[k]; }); var sl = slotsOf(), front = []; sl.forEach(function (x, k) { if (x.front) front.push(target[k]); });
          put(target); save(); finish(target, front, '');
        }
        deskEls.forEach(function (d, k) { d.addEventListener('click', function () { pickSeat(k); }); });
        paint();
      }
      var go = el('button', 'ks-btn big', '🎲 자리 섞기'), pkBtn = el('button', 'ks-btn', '🙋 자리 고르기'), rs = el('button', 'ks-btn', '처음 배치로'), by = el('button', 'ks-btn', '번호순'), pic = el('button', 'ks-btn', '📷 사진 저장'), skipBtn = el('button', 'ks-btn', '⏭ 건너뛰기');
      pkBtn.addEventListener('click', pkSetup); [go, pkBtn, rs, by, pic, skipBtn].forEach(function (b2) { b2.type = 'button'; }); skipBtn.hidden = true; busyBtns = [go, pkBtn, rs, by, pic];
      go.addEventListener('click', start); skipBtn.addEventListener('click', function () { if (run) run.skip(); });
      rs.addEventListener('click', function () { if (run) return; seats = JSON.parse(JSON.stringify(SEAT_DEF)); sel = null; save(); draw(true); note.textContent = '처음 배치로 돌아왔어요'; });
      by.addEventListener('click', function () { if (run) return; getNames(function (all) { var a2 = all.slice().sort(function (p2, q2) { return p2.n - q2.n; }).map(function (x) { return x.name; }); if (a2.length === flat().length) { put(a2); save(); draw(true); note.textContent = '번호순으로 앉아 봤어요'; } else note.textContent = '학생 수가 달라서 번호순은 못 만들었어요'; }); });
      pic.addEventListener('click', function () {   // 현재 자리표를 사진(PNG)으로 저장
        var W2 = 1600, H2 = 900, cv2 = document.createElement('canvas'); cv2.width = W2; cv2.height = H2; var c2 = cv2.getContext('2d'); c2.fillStyle = '#0f1226'; c2.fillRect(0, 0, W2, H2);
        c2.fillStyle = '#fff'; c2.font = '800 44px system-ui,sans-serif'; c2.textAlign = 'center'; var d0 = kst(); c2.fillText('2학년 6반 자리표 · ' + (d0.getUTCMonth() + 1) + '/' + d0.getUTCDate(), W2 / 2, 70);
        var cw = 118, ch2 = 78, gap = 10, colGap = 60, widths = seats.map(function (c3) { return Math.max.apply(null, c3.map(function (r) { return r.length; })) * (cw + gap) - gap; }), totalW = widths.reduce(function (a3, b3) { return a3 + b3; }, 0) + colGap * (seats.length - 1), x0 = (W2 - totalW) / 2, maxRows = Math.max.apply(null, seats.map(function (c3) { return c3.length; }));
        var cx = x0; seats.forEach(function (c3, ci) { var y0 = 130 + (maxRows - c3.length) * (ch2 + gap); c3.forEach(function (r, ri) { r.forEach(function (v, si) { if (!v) return; var x = cx + si * (cw + gap), y = y0 + ri * (ch2 + gap); c2.fillStyle = 'rgba(255,255,255,.12)'; c2.strokeStyle = 'rgba(255,255,255,.4)'; c2.lineWidth = 2; c2.beginPath(); c2.roundRect ? c2.roundRect(x, y, cw, ch2, 14) : c2.rect(x, y, cw, ch2); c2.fill(); c2.stroke(); c2.fillStyle = '#fff'; c2.font = '800 30px system-ui,sans-serif'; c2.fillText(v, x + cw / 2, y + ch2 / 2 + 11); }); }); cx += widths[ci] + colGap; });
        c2.fillStyle = 'rgba(255,255,255,.18)'; c2.fillRect(W2 / 2 - 110, H2 - 90, 220, 54); c2.fillStyle = '#fff'; c2.font = '800 28px system-ui,sans-serif'; c2.fillText('교탁', W2 / 2, H2 - 54);
        cv2.toBlob(function (bl) { if (!bl) return; var a3 = document.createElement('a'); a3.href = URL.createObjectURL(bl); a3.download = 'seats-' + (d0.getUTCMonth() + 1) + '-' + d0.getUTCDate() + '.png'; document.body.appendChild(a3); a3.click(); setTimeout(function () { a3.remove(); URL.revokeObjectURL(a3.href); }, 800); note.textContent = '📷 자리표를 사진으로 저장했어요'; }, 'image/png');
      });
      // 연출 선택 줄
      var opt = el('div', 'ks-row ks-fxopt');
      function chipGroup(items, get, set) { var g3 = el('div', 'ks-fxg'); items.forEach(function (it) { var b4 = el('button', 'ks-chip' + (get() === it[0] ? ' on' : ''), it[1]); b4.type = 'button'; b4.addEventListener('click', function () { if (run) return; set(it[0]); saveFx(); Array.prototype.forEach.call(g3.children, function (x) { x.classList.remove('on'); }); b4.classList.add('on'); }); g3.appendChild(b4); }); return g3; }
      opt.appendChild(chipGroup([['show', '🎰 추첨 쇼'], ['cards', '🃏 카드 뒤집기'], ['fly', '✈️ 날아가기']], function () { return fx.mode; }, function (v) { fx.mode = v; }));
      opt.appendChild(chipGroup([[false, '🎬 풀 연출'], [true, '⚡ 빠르게']], function () { return fx.fast; }, function (v) { fx.fast = v; }));
      var snd = el('button', 'ks-chip' + (fx.sound ? ' on' : ''), fx.sound ? '🔊 소리' : '🔇 소리'); snd.type = 'button'; snd.addEventListener('click', function () { fx.sound = !fx.sound; saveFx(); snd.classList.toggle('on', fx.sound); snd.textContent = fx.sound ? '🔊 소리' : '🔇 소리'; fxBeep(660, 0.1, 0.05); });
      var av = el('button', 'ks-chip' + (fx.avoid ? ' on' : ''), fx.avoid ? '👥 지난 짝 피하기 ✓' : '👥 지난 짝 피하기'); av.type = 'button'; av.addEventListener('click', function () { fx.avoid = !fx.avoid; saveFx(); av.classList.toggle('on', fx.avoid); av.textContent = fx.avoid ? '👥 지난 짝 피하기 ✓' : '👥 지난 짝 피하기'; });
      opt.appendChild(snd); opt.appendChild(av);
      KAPI.seat = { shuffle: function () { go.click(); }, reset: function () { rs.click(); }, num: function () { by.click(); }, state: function () { return { seats: seats, mode: fx.mode }; } };
      [go, pkBtn, rs, by, pic, skipBtn].forEach(function (x) { ctl.appendChild(x); }); note.textContent = '연출을 고르고 🎲 자리 섞기! · 자리를 누르고 다른 자리를 누르면 서로 바뀌어요 · 배치는 이 전자칠판에 저장돼요';
      wrap.appendChild(grid); wrap.appendChild(el('div', 'ks-podium', '교탁')); wrap.appendChild(ov);
      box.appendChild(opt); box.appendChild(ctl); box.appendChild(sbar); box.appendChild(wrap); box.appendChild(note); main.appendChild(box); draw();
    }

    var cleanups = [];

    // ---------- 학생 이름 불러오기 ----------
    function getNames(cb) {
      if (names) return cb(names);
      fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { names = (j.students || []).map(function (s) { return { n: s.n, name: s.name }; }); cb(names); }).catch(function () { cb([]); });
    }
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    // ---------- 발표자 뽑기 ----------
    var picked = [];
    function paintPick() {
      var box = el('div', 'ks-pick'), stage = el('div', 'ks-pickstage'), big = el('div', 'ks-pickname', '대기 중'), sub = el('div', 'ks-picksub', '버튼을 눌러 발표자를 뽑아요');
      stage.appendChild(big); stage.appendChild(sub);
      var excl = true, exBtn = el('button', 'ks-chip on', '뽑힌 사람 제외 ✓'); exBtn.type = 'button'; exBtn.addEventListener('click', function () { excl = !excl; exBtn.classList.toggle('on', excl); exBtn.textContent = '뽑힌 사람 제외' + (excl ? ' ✓' : ''); });
      var go = el('button', 'ks-btn big', '발표자 뽑기'), clr = el('button', 'ks-btn', '처음부터'), hist = el('div', 'ks-hist'), busy = false;
      go.type = 'button'; clr.type = 'button';
      function paintHist() { clear(hist); picked.forEach(function (p) { hist.appendChild(el('span', 'ks-hchip', p.n + ' ' + p.name)); }); }
      go.addEventListener('click', function () {
        if (busy) return;
        getNames(function (all) {
          var pool = all.filter(function (s) { return !excl || !picked.some(function (p) { return p.n === s.n; }); });
          if (!pool.length) { sub.textContent = '모두 뽑았어요 · "처음부터"를 눌러 주세요'; return; }
          busy = true; stage.classList.remove('hit'); var win = pool[Math.floor(Math.random() * pool.length)], i = 0, delay = 55, steps = 0;
          (function spin() { var s = pool[Math.floor(Math.random() * pool.length)]; big.textContent = s.name; sub.textContent = s.n + '번'; steps++; delay *= 1.085; if (delay < 420) { later(spin, delay); } else { big.textContent = win.name; sub.textContent = win.n + '번 당첨'; stage.classList.add('hit'); picked.push(win); paintHist(); busy = false; beep(1); } })();
        });
      });
      clr.addEventListener('click', function () { picked = []; paintHist(); big.textContent = '대기 중'; sub.textContent = '버튼을 눌러 발표자를 뽑아요'; stage.classList.remove('hit'); });
      var row = el('div', 'ks-row'); row.appendChild(go); row.appendChild(exBtn); row.appendChild(clr);
      KAPI.pick = { go: function () { go.click(); }, reset: function () { clr.click(); }, state: function () { return { picked: picked.map(function (p) { return p.n + ' ' + p.name; }), now: stage.classList.contains('hit') ? big.textContent : '' }; } };
      box.appendChild(stage); box.appendChild(row); box.appendChild(hist); main.appendChild(box); paintHist();
    }

    // ---------- 모둠 나누기 ----------
    var groupN = 6, lastGroups = [];
    function paintGroup() {
      var box = el('div', 'ks-group'), ctl = el('div', 'ks-row'), out = el('div', 'ks-groups');
      var minus = el('button', 'ks-chip', '－'), plus = el('button', 'ks-chip', '＋'), lab = el('b', 'ks-glab', groupN + '모둠'), go = el('button', 'ks-btn big', '모둠 구성');
      minus.type = 'button'; plus.type = 'button'; go.type = 'button';
      function draw() { lab.textContent = groupN + '모둠'; }
      minus.addEventListener('click', function () { groupN = Math.max(2, groupN - 1); draw(); });
      plus.addEventListener('click', function () { groupN = Math.min(10, groupN + 1); draw(); });
      go.addEventListener('click', function () {
        getNames(function (all) {
          var sh = shuffle(all), groups = []; for (var g = 0; g < groupN; g++) groups.push([]);
          sh.forEach(function (s, i) { groups[i % groupN].push(s); });
          clear(out);
          lastGroups = groups.map(function (g) { return g.map(function (x) { return x.name; }); });
          groups.forEach(function (g, gi) { var c = el('div', 'ks-gcard'); c.style.animationDelay = (gi * 90) + 'ms'; c.appendChild(el('div', 'ks-gh', (gi + 1) + '모둠 · ' + g.length + '명')); g.forEach(function (s) { c.appendChild(el('div', 'ks-gn', s.name)); }); out.appendChild(c); });
        });
      });
      KAPI.group = { set: function (n) { groupN = Math.max(2, Math.min(10, parseInt(n, 10) || 6)); draw(); go.click(); }, go: function () { go.click(); }, state: function () { return { n: groupN, groups: lastGroups }; } };
      [minus, lab, plus, go].forEach(function (x) { ctl.appendChild(x); }); box.appendChild(ctl); box.appendChild(out); main.appendChild(box);
      go.click();
    }

    // ---------- 설정 ----------
    function openSettings() {
      var ov = el('div', 'ks-modal'), card = el('div', 'ks-mcard');
      card.appendChild(el('h2', null, '전자칠판 설정'));
      var th = el('div', 'ks-row left'); th.appendChild(el('span', 'ks-lbl', '화면 테마'));
      [['다크 모드', 'dark'], ['라이트 모드', 'light']].forEach(function (tOpt) {
        var b = el('button', 'ks-chip' + (theme === tOpt[1] ? ' on' : ''), tOpt[0]); b.type = 'button';
        b.addEventListener('click', function () {
          applyTheme(tOpt[1]);
          Array.prototype.forEach.call(th.querySelectorAll('.ks-chip'), function (x) { x.classList.remove('on'); }); b.classList.add('on');
        });
        th.appendChild(b);
      });
      card.appendChild(th);
      var tr = el('div', 'ks-row left'); tr.appendChild(el('span', 'ks-lbl', '읽어주기 속도'));
      [['느리게', 0.85], ['보통', 1], ['빠르게', 1.25]].forEach(function (o) {
        var b = el('button', 'ks-chip' + (Math.abs(ttsScale() - o[1]) < 0.02 ? ' on' : ''), o[0]); b.type = 'button';
        b.addEventListener('click', function () { store('ks_tts_scale', String(o[1])); Array.prototype.forEach.call(tr.querySelectorAll('.ks-chip'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); speakWeb('읽어주기 속도 테스트입니다.', 0.95); });
        tr.appendChild(b);
      });
      card.appendChild(tr);
      var pf = el('div', 'ks-row left'); pf.appendChild(el('span', 'ks-lbl', '화면 효과'));
      [['⚡ 가벼운 화면 (권장)', true], ['✨ 화려한 효과', false]].forEach(function (o) { var b = el('button', 'ks-chip' + (lite === o[1] ? ' on' : ''), o[0]); b.type = 'button'; b.addEventListener('click', function () { applyLite(o[1]); Array.prototype.forEach.call(pf.querySelectorAll('.ks-chip'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); }); pf.appendChild(b); });
      card.appendChild(pf); card.appendChild(el('div', 'ks-note', '버벅이면 "가벼운 화면"을 쓰세요. 블러·움직이는 배경을 꺼요.'));
      var sz = el('div', 'ks-row left'); sz.appendChild(el('span', 'ks-lbl', '글자 크기'));
      [['보통', 1], ['크게', 1.15], ['아주 크게', 1.3]].forEach(function (s) { var b = el('button', 'ks-chip' + (Math.abs(scale - s[1]) < 0.01 ? ' on' : ''), s[0]); b.type = 'button'; b.addEventListener('click', function () { scale = s[1]; store('ks_scale', String(scale)); root.style.setProperty('--ks', scale); Array.prototype.forEach.call(sz.querySelectorAll('.ks-chip'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); }); sz.appendChild(b); });
      card.appendChild(sz);
      function field(label, type, val, onChange, w) { var r = el('div', 'ks-row left'); r.appendChild(el('span', 'ks-lbl', label)); var i = el('input', 'ks-in'); i.type = type; i.value = val; if (w) i.style.width = w; i.addEventListener('change', function () { onChange(i.value); store('ks_sched', JSON.stringify(SC)); lastPhase = undefined; }); r.appendChild(i); return r; }
      function toggle(label, key) { var b = el('button', 'ks-chip' + (SC[key] ? ' on' : ''), label + (SC[key] ? ' 켜짐' : ' 꺼짐')); b.type = 'button'; b.addEventListener('click', function () { SC[key] = !SC[key]; store('ks_sched', JSON.stringify(SC)); b.classList.toggle('on', SC[key]); b.textContent = label + (SC[key] ? ' 켜짐' : ' 꺼짐'); }); return b; }
      card.appendChild(el('div', 'ks-sec', '청소 · 종례 시간'));
      card.appendChild(field('청소 시작', 'time', SC.cs, function (v) { SC.cs = v; })); card.appendChild(field('종례 시작', 'time', SC.js, function (v) { SC.js = v; })); card.appendChild(field('종례 끝', 'time', SC.ee, function (v) { SC.ee = v; }));
      card.appendChild(field('종례 문구', 'text', SC.msg, function (v) { SC.msg = v || SCHED_DEF.msg; }, '16em'));
      card.appendChild(el('div', 'ks-sec', '자습 화면 (끝나는 시각은 일과 시간표의 교시 끝에 맞춰요)'));
      card.appendChild(field('자습 문구', 'text', SC.smsg, function (v) { SC.smsg = v || SCHED_DEF.smsg; }, '16em'));
      card.appendChild(el('div', 'ks-sec', '조회 시간')); card.appendChild(field('조회 시작', 'time', SC.hs, function (v) { SC.hs = v; })); card.appendChild(field('조회 끝', 'time', SC.he, function (v) { SC.he = v; }));
      var tg = el('div', 'ks-row left'); tg.appendChild(toggle('시간 되면 자동 전환', 'auto')); tg.appendChild(toggle('딩동 소리', 'chime')); card.appendChild(tg);
      card.appendChild(el('div', 'ks-sec', '전자칠판 앱 (방송이 올 때 화면을 켜고 앞으로 올려 줘요)'));
      var ap = el('a', 'ks-btn', '📱 앱 설치 파일 받기'); ap.href = '/app'; ap.setAttribute('download', 'class26-board.apk'); ap.style.textDecoration = 'none'; ap.style.display = 'inline-block';
      if (window.AndroidApp) {
        var avr = el('div', 'ks-row left'), ovOk = null, pkgOk = null;
        try { if (window.AndroidApp.canDrawOverlays) ovOk = !!window.AndroidApp.canDrawOverlays(); } catch (e) {}
        try { if (window.AndroidApp.canInstallPackages) pkgOk = !!window.AndroidApp.canInstallPackages(); } catch (e) {}
        avr.appendChild(el('span', 'ks-lbl', '앱 v' + window.AndroidApp.version() + (ovOk !== null ? ' · 오버레이 ' + (ovOk ? '✅' : '❌') : '') + (pkgOk !== null ? ' · 자동업데이트 ' + (pkgOk ? '✅' : '❌') : '')));
        var avb = el('button', 'ks-btn', '🔄 업데이트 확인'); avb.type = 'button'; avb.addEventListener('click', function () { try { window.AndroidApp.checkUpdate(); } catch (e) {} }); avr.appendChild(avb);
        if (window.AndroidApp.openOverlaySettings) { var ovb = el('button', 'ks-btn', '🪟 오버레이 권한'); ovb.type = 'button'; ovb.addEventListener('click', function () { try { window.AndroidApp.openOverlaySettings(); } catch (e) {} }); avr.appendChild(ovb); }
        if (window.AndroidApp.testOverlay) { var tsb = el('button', 'ks-btn', '🧪 공지 띠 테스트'); tsb.type = 'button'; tsb.addEventListener('click', function () { try { window.AndroidApp.testOverlay(); } catch (e) {} }); avr.appendChild(tsb); }
        card.appendChild(avr);
      }
      var apr = el('div', 'ks-row left'); apr.appendChild(ap); apr.appendChild(el('span', 'ks-note', (/; wv\)/.test(navigator.userAgent) ? '지금 앱으로 실행 중이에요 · ' : '') + '주소로 직접 받으려면 ' + location.host + '/app')); card.appendChild(apr);
      var fs = el('button', 'ks-btn', '전체화면'); fs.type = 'button'; fs.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); });
      var wl = el('div', 'ks-note', wakeLock ? '화면이 꺼지지 않게 유지 중이에요' : '이 브라우저는 화면 꺼짐 방지를 지원하지 않거나 아직 켜지지 않았어요');
      var caNote = el('div', 'ks-note', caExtInfo && caExtInfo.connected ? ('교실 알림 외부 연동: ' + (caExtInfo.className || '') + ' (' + caExtInfo.username + ')' + (caExtInfo.error ? ' · ' + caExtInfo.error : '')) : '교실 알림 외부 연동: 미연결 (교사 도구에서 설정)');
      var out = el('button', 'ks-btn danger', '로그아웃'); out.type = 'button'; out.addEventListener('click', function () { if (window.confirm('전자칠판 계정을 로그아웃할까요? 다시 로그인하려면 비밀번호가 필요해요.')) { store('tok26', null); store('gk26', null); location.hash = ''; location.reload(); } });
      var close = el('button', 'ks-btn', '닫기'); close.type = 'button'; close.addEventListener('click', function () { ov.remove(); });
      var row = el('div', 'ks-row'); row.appendChild(fs); row.appendChild(close); card.appendChild(wl); card.appendChild(caNote); card.appendChild(row); card.appendChild(out);
      ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
    }

    // ---------- 모드 전환 ----------
    var MODES = [
      ['today', 'home', '오늘'],
      ['clean', 'clean', '청소'],
      ['jongrye', 'announce', '조회/종례'],
      ['study', 'study', '자습'],
      ['vote', 'board', '퀵 투표'],
      ['alert', 'announce', '알림'],
      ['dday', 'clock', '디데이'],
      ['grade', 'board', '등급컷'],
      ['cheer', 'notice', '응원'],
      ['seat', 'seat', '자리'],
      ['game', 'game', '미니게임'],
      ['board', 'board', '의견 보드'],
      ['pick', 'pick', '발표자'],
      ['group', 'group', '모둠']
    ];
    // ---------- 💌 기말고사 응원 (기말고사 2주 전부터 시험 마지막 날까지만 보이는 탭) ----------
    function cheerOn() {
      var a = '', z = ''; (D.events || []).forEach(function (e) { if (e.date && /기말고사/.test(e.title)) { if (!a || e.date < a) a = e.date; var en = e.end || e.date; if (!z || en > z) z = en; } });
      if (D.exam && D.exam.days && D.exam.days.length) { var d0 = D.exam.days[0].date, d1 = D.exam.days[D.exam.days.length - 1].date; if (!a || d0 < a) a = d0; if (!z || d1 > z) z = d1; }
      if (!a) return false; var today = isoOf(kst()), from = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - 14 * 864e5).toISOString().slice(0, 10); return today >= from && today <= z;
    }
    function cheerApi(body) { return fetch('/api/cheer', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    function paintCheer() {
      var box = el('div', 'ks-ch2'), head = el('div', 'ks-ch2h'), wall = el('div', 'ks-ch2w'), list = [], show = false, si = 0, showT = 0;
      head.appendChild(el('h2', null, '💌 기말고사 응원')); head.appendChild(el('div', 'ks-ch2s', '시험 준비하는 우리 반에게 한마디! 쓰면 바로 벽에 붙어요'));
      var form = el('div', 'ks-ch2f'), fi = el('input', 'ks-in'), ti = el('textarea', 'ks-in ks-ch2t'), sb = el('button', 'ks-btn big', '💌 붙이기'), mb = el('button', 'ks-btn', '🎞 하나씩 크게'), msg = el('span', 'ks-ch2m');
      fi.type = 'text'; fi.maxLength = 30; fi.placeholder = '이름 (선생님 성함 등)'; ti.rows = 2; ti.placeholder = '응원 한마디를 써 주세요'; sb.type = mb.type = 'button';
      try { fi.value = load('ks_cheer_from') || ''; } catch (e) {}
      form.appendChild(fi); form.appendChild(ti); form.appendChild(sb); form.appendChild(mb); form.appendChild(msg);
      box.appendChild(head); box.appendChild(form); box.appendChild(wall); main.appendChild(box);
      function note(x, big) {
        var n = el('div', 'ks-ch2n' + (x.teacher ? ' t' : '') + (big ? ' big' : '') + (!big && x.text.length > 180 ? ' long' : '')); n.style.setProperty('--h', String(x.hue)); n.style.setProperty('--r', ((x.hue % 7) - 3) * 0.7 + 'deg');
        var tx0 = el('div', 'ks-ch2x', x.text); if (big) { var L0 = x.text.length; tx0.style.fontSize = (L0 > 700 ? 1.05 : L0 > 350 ? 1.5 : L0 > 160 ? 2 : 2.6) + 'em'; } n.appendChild(tx0); n.appendChild(el('b', 'ks-ch2b', (x.teacher ? '👩‍🏫 ' : '') + x.from));
        if (!big) { var d = el('button', 'ks-ch2d', '✕'); d.type = 'button'; d.addEventListener('click', function (e) { e.stopPropagation(); if (window.confirm('이 응원을 지울까요?')) cheerApi({ op: 'del', id: x.id }).then(function (j) { if (j && j.list) { list = j.list; paint(); } }); }); n.appendChild(d); n.addEventListener('click', function () { openFullText('💌 ' + x.from, x.text, ''); }); }
        return n;
      }
      function paint() {
        clear(wall); wall.classList.toggle('show', show);
        if (!list.length) { wall.appendChild(el('div', 'ks-empty', '아직 응원이 없어요. 첫 번째 응원을 남겨 주세요!')); return; }
        if (show) { wall.appendChild(note(list[si % list.length], true)); return; }
        list.slice().reverse().forEach(function (x) { wall.appendChild(note(x, false)); });
      }
      function load2() { cheerApi().then(function (j) { if (j && j.list && !show) { var changed = j.list.length !== list.length || (j.list[j.list.length - 1] || {}).id !== (list[list.length - 1] || {}).id; list = j.list; if (changed) paint(); } else if (j && j.list) list = j.list; }).catch(function () {}); }
      sb.addEventListener('click', function () {
        var t = ti.value.trim(), f = fi.value.trim(); if (!t) { msg.textContent = '응원 내용을 써 주세요'; return; } sb.disabled = true; msg.textContent = '';
        cheerApi({ text: t, from: f }).then(function (j) { sb.disabled = false; if (j && j.list) { list = j.list; ti.value = ''; try { store('ks_cheer_from', f); } catch (e) {} msg.textContent = '✅ 붙였어요!'; paint(); setTimeout(function () { msg.textContent = ''; }, 2500); } else msg.textContent = j && j._st === 429 ? '잠깐만요, 너무 빨라요 (10분에 5개까지)' : '붙이지 못했어요'; }).catch(function () { sb.disabled = false; msg.textContent = '연결이 불안정해요'; });
      });
      ti.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) sb.click(); });   // 줄바꿈은 Enter, 붙이기는 Ctrl+Enter 또는 버튼
      mb.addEventListener('click', function () { show = !show; mb.textContent = show ? '🧱 벽으로 보기' : '🎞 하나씩 크게'; form.classList.toggle('hide', show); clearInterval(showT); if (show) { si = list.length - 1; showT = setInterval(function () { si = (si + list.length - 1) % Math.max(1, list.length); paint(); }, 7000); } paint(); });
      load2(); var iv = setInterval(load2, 12000); cleanups.push(function () { clearInterval(iv); clearInterval(showT); });
    }
    // ---- 알림 안 읽음 표시(칠판 기기에 저장): 독의 '알림' 버튼에 숫자 배지 ----
    var alRead = {}; try { alRead = JSON.parse(load('ks_alert_read') || '{}') || {}; } catch (e) { alRead = {}; }
    var alUnread = 0;
    function alIsRead(key) { return !!alRead[key]; }
    function alMark(keys) { var ch = false; keys.forEach(function (x) { if (!alRead[x]) { alRead[x] = Date.now(); ch = true; } }); if (ch) { var ks = Object.keys(alRead); if (ks.length > 300) ks.sort(function (a, b) { return alRead[a] - alRead[b]; }).slice(0, ks.length - 300).forEach(function (x) { delete alRead[x]; }); store('ks_alert_read', JSON.stringify(alRead)); } return ch; }
    function alCount(items) { var n = items.filter(function (x) { return !alIsRead(x.key) && Date.now() - (x.at || 0) < 3 * 86400e3; }).length; if (n !== alUnread) { alUnread = n; try { paintDock(); } catch (e) {} } }
    function alBadgeLoop() { try { fetchAlertItems(function (it) { alCount(it); }); } catch (e) {} }
    setTimeout(alBadgeLoop, 6000); setInterval(function () { if (mode !== 'alert' && !document.hidden) alBadgeLoop(); }, 30000);
    function paintDock() {
      clear(dock);
      MODES.forEach(function (m) {
        if (m[0] === 'cheer' && !cheerOn()) return;   // 응원 탭은 기말고사 기간에만
        var b = el('button', 'ks-dbtn' + (mode === m[0] ? ' on' : '')); b.type = 'button'; if (mode === m[0]) b.setAttribute('aria-current', 'page'); b.setAttribute('aria-label', m[2]);
        var ic = el('span', 'ks-de'); ic.appendChild(svgIcon(m[1]));
        b.appendChild(ic); b.appendChild(el('span', 'ks-dl', m[2])); if (m[0] === 'alert' && alUnread > 0) b.appendChild(el('span', 'ks-dbadge', alUnread > 9 ? '9+' : String(alUnread)));
        b.addEventListener('click', function () { setMode(m[0]); }); dock.appendChild(b);
      });
      var tBtn = el('button', 'ks-dbtn small ks-tbtn'); tBtn.type = 'button';
      var tTitle = theme === 'light' ? '다크 모드로 전환' : '라이트 모드로 전환';
      tBtn.title = tTitle; tBtn.setAttribute('aria-label', tTitle);
      var tic = el('span', 'ks-de'); tic.appendChild(svgIcon(theme === 'light' ? 'moon' : 'sun')); tBtn.appendChild(tic);
      tBtn.addEventListener('click', function () { applyTheme(theme === 'light' ? 'dark' : 'light'); });
      dock.appendChild(tBtn);
      var s = el('button', 'ks-dbtn small'); s.type = 'button'; s.title = '설정'; s.setAttribute('aria-label', '설정');
      var sic = el('span', 'ks-de'); sic.appendChild(svgIcon('settings')); s.appendChild(sic);
      s.addEventListener('click', openSettings); dock.appendChild(s);
    }
    var seatGuard = null;
    function setMode(m, force) {
      if (!force && mode === 'seat' && m !== 'seat' && seatGuard && seatGuard.dirty()) {   // 자리를 바꾼 뒤 저장 안 하고 다른 화면으로 가려 할 때
        var g = seatGuard, ov2 = el('div', 'ks-askov'), bx = el('div', 'ks-ask'); bx.appendChild(el('b', null, '바꾼 자리를 저장할까요?')); bx.appendChild(el('p', null, '저장하지 않으면 이전 자리로 돌아가요.'));
        var y = el('button', 'ks-btn big', '✅ 저장하고 이동'), n2 = el('button', 'ks-btn', '저장 안 함'), c = el('button', 'ks-btn', '계속 보기'); y.type = n2.type = c.type = 'button';
        y.addEventListener('click', function () { ov2.remove(); g.commit(); setMode(m, true); }); n2.addEventListener('click', function () { ov2.remove(); g.revert(); setMode(m, true); }); c.addEventListener('click', function () { ov2.remove(); });
        bx.appendChild(y); bx.appendChild(n2); bx.appendChild(c); ov2.appendChild(bx); root.appendChild(ov2); return;
      }
      if (m === 'game') { if (window.Game26) window.__KIOSK = 1; window.Game26.hub({ kiosk: true, onExit: function () { paintDock(); } }); return; }
      if (m === 'board') { if (window.Board26) window.Board26.show({ power: true, onExit: function () { paintDock(); } }); return; }
      if (m !== 'board' && m !== 'game') store('ks_mode', JSON.stringify({ m: m, v: jView, at: Date.now() })); try { history.replaceState(null, '', '#k-' + m); } catch (e) {}   // 새로고침·자동 업데이트 후에도 보던 화면 유지 (저장소 + 주소 뒤 #k-화면)
      cleanups.forEach(function (f) { f(); }); cleanups = []; KAPI = {}; resetTimers(); cdEl = null; mode = m; setTimeout(paintBadge, 0); clear(main); main.scrollTop = 0; paintDock(); root.classList.toggle('ks-solid', m === 'clean' || m === 'jongrye' || m === 'study'); root.classList.toggle('ks-cleanmode', m === 'clean');
      if (m === 'today') { todayEl = null; paintToday(); sumBox = el('div', 'ks-sumbn'); main.appendChild(sumBox); paintSum(); main.appendChild(todayEl); lastIdx = -2; tick(); }
      else if (m === 'clean') { paintClean(); tick(); } else if (m === 'jongrye') { paintJongrye(); tick(); } else if (m === 'study') { paintStudy(); tick(); } else if (m === 'seat') paintSeat();
      else if (m === 'pick') paintPick(); else if (m === 'group') paintGroup(); else if (m === 'dday') paintDday(); else if (m === 'cheer') paintCheer(); else if (m === 'alert') paintAlerts(); else if (m === 'vote') paintVote(); else if (m === 'grade') paintGrade();
    }

    // ---------- 📊 등급컷 (학생들이 모은 과목별 1~4컷, 읽기 전용 · 기말 직후 교실에서 같이 보는 용) ----------
    function paintGrade() {
      var box = el('div', 'ks-gc'), head = el('div', 'ks-gch'), bar = el('div', 'ks-gcbar'), sl = el('div', 'ks-gcsl'), grid = el('div', 'ks-gcg');
      var G = window.GradeCut, GCD = null, BD = null, exam = '', filt = load('ks_gc_f') || 'all', view = ({ raw: 1, review: 1 })[load('ks_gc_v')] ? load('ks_gc_v') : 'sum';
      var AUTO_STEPS = [30, 60, 180, 300, 0], AUTO_LABELS = { 30: '30초', 60: '1분', 180: '3분', 300: '5분', 0: '끔' };
      var savedAuto = parseInt(load('ks_gc_auto'), 10);
      var autoSec = AUTO_STEPS.indexOf(savedAuto) >= 0 ? savedAuto : 60;
      var lastCutsSig = '', lastBdSig = '', lastCheck = 0, lastErr = false, updatedUntil = 0, loading = false, dead = false, nextAt = 0, hlTimer = 0;
      var rctl = el('div', 'ks-gcrctl'), asof = el('span', 'ks-gcas', '');
      var autoBtn = el('button', 'ks-chip', ''), refBtn = el('button', 'ks-chip ks-gcref', '↻ 새로고침');
      autoBtn.type = refBtn.type = 'button';
      autoBtn.title = '눌러서 자동 새로고침 간격 변경 (30초 · 1분 · 3분 · 5분 · 끔)';
      rctl.appendChild(asof); rctl.appendChild(autoBtn); rctl.appendChild(refBtn);
      var X = parseFloat(load('ks_gc_xr') || '90'); if (!(X >= 40 && X <= 100)) X = 90;   // 학기말 원점수(수행 만점 가정) 40~100
      var ht = el('div', 'ks-gcht'), sub = el('div', 'ks-gcs', ''); ht.appendChild(el('h2', null, '📊 등급컷')); ht.appendChild(sub); head.appendChild(ht);
      var qr = el('div', 'ks-gcqr'), qi = el('img'); qi.alt = '등급컷 아카이브 QR'; qi.src = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 31 31%22 shape-rendering=%22crispEdges%22%3E%3Cpath fill=%22%23ffffff%22 d=%22M0 0h31v31H0z%22/%3E%3Cpath stroke=%22%23000000%22 d=%22M1 1.5h7m2 0h4m3 0h4m2 0h7M1 2.5h1m5 0h1m4 0h2m1 0h4m4 0h1m5 0h1M1 3.5h1m1 0h3m1 0h1m1 0h5m2 0h1m2 0h2m2 0h1m1 0h3m1 0h1M1 4.5h1m1 0h3m1 0h1m1 0h2m3 0h3m1 0h1m4 0h1m1 0h3m1 0h1M1 5.5h1m1 0h3m1 0h1m1 0h3m1 0h1m3 0h1m1 0h3m1 0h1m1 0h3m1 0h1M1 6.5h1m5 0h1m1 0h2m2 0h1m1 0h2m1 0h1m2 0h1m1 0h1m5 0h1M1 7.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M9 8.5h1m2 0h2m1 0h1M1 9.5h1m1 0h5m5 0h6m4 0h5M4 10.5h1m1 0h1m10 0h9m3 0h1M1 11.5h2m1 0h4m1 0h1m1 0h1m2 0h1m1 0h2m1 0h1m2 0h3M2 12.5h2m2 0h1m3 0h1m2 0h1m1 0h1m1 0h1m3 0h1m2 0h1m1 0h1m1 0h1M1 13.5h3m1 0h5m2 0h5m1 0h1m1 0h1m5 0h2M1 14.5h1m1 0h1m6 0h2m3 0h1m1 0h1m2 0h6m3 0h1M3 15.5h1m1 0h1m1 0h3m1 0h1m3 0h3m3 0h3m1 0h3M2 16.5h2m4 0h4m1 0h1m1 0h1m1 0h1m1 0h1m1 0h5m2 0h1M1 17.5h1m1 0h1m2 0h2m1 0h1m1 0h1m2 0h2m2 0h1m1 0h1m5 0h2M1 18.5h1m2 0h1m3 0h3m1 0h2m1 0h1m2 0h3m1 0h4m1 0h1m1 0h1M1 19.5h1m1 0h1m3 0h1m1 0h2m1 0h2m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1M1 20.5h1m1 0h2m3 0h3m1 0h2m3 0h1m1 0h1m3 0h2m3 0h1M1 21.5h1m3 0h3m1 0h3m1 0h2m3 0h1m2 0h5m1 0h3M9 22.5h6m2 0h1m2 0h2m3 0h5M1 23.5h7m2 0h3m1 0h4m2 0h2m1 0h1m1 0h3M1 24.5h1m5 0h1m1 0h2m2 0h1m1 0h2m4 0h1m3 0h1m2 0h2M1 25.5h1m1 0h3m1 0h1m1 0h5m4 0h1m2 0h5m1 0h3M1 26.5h1m1 0h3m1 0h1m1 0h1m4 0h1m2 0h1m1 0h1m6 0h4M1 27.5h1m1 0h3m1 0h1m1 0h1m2 0h3m1 0h1m1 0h2m2 0h7M1 28.5h1m5 0h1m3 0h1m2 0h1m2 0h1m1 0h4m3 0h1m1 0h1M1 29.5h7m1 0h1m2 0h1m5 0h2m5 0h1m1 0h1%22/%3E%3C/svg%3E"; qr.appendChild(qi);
      var qt = el('div', 'ks-gcqt'); qt.appendChild(el('b', null, '📮 정보 제보는 여기서!')); qt.appendChild(el('small', null, 'QR을 찍으면 등급컷 아카이브가 열려요. 성적표의 점수·석차, 컷·평균을 알려 주세요')); qr.appendChild(qt); head.appendChild(qr);
      box.appendChild(head); box.appendChild(bar); box.appendChild(sl); box.appendChild(grid); main.appendChild(box);
      var warnEl = null;   // 수행 가정 안내: 스크롤 영역 밖(화면 아래 고정)이라 화면이 낮아도 항상 보임
      function msg(t) { clear(grid); grid.classList.remove('one'); grid.appendChild(el('div', 'ks-empty', t)); }
      function cutBox(i, v) {
        var pr = G && G.parse(v), t = String(v || '').trim(), b = el('div', 'ks-gcc' + (!pr ? ' none' : pr.unsure ? ' est' : ''));
        b.appendChild(el('small', null, (i + 1) + '컷')); b.appendChild(el('b', null, pr ? (pr.unsure ? '≈' : '') + G.num(pr.n) + (/x/i.test(t) ? '+' : '') : '—')); return b;
      }
      // ----- 합계 점수 → 등급 확률 (컷을 가운데 값 ± 불확실 범위의 정규분포로 보고 계산한 대략치) -----
      function erf(x) { var t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
      function phi(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
      function probs(sj, x) {   // [1~5등급 확률(%)]
        var cum = [0], i, prev = 0;
        for (i = 0; i < 4; i++) { var c = sj.cuts[i], sd = Math.max((c.sum_hi - c.sum_lo) / 3, 0.5), p = phi((x - c.sum) / sd); p = Math.max(p, prev); cum.push(p); prev = p; }
        cum.push(1); var out = []; for (i = 1; i <= 5; i++) out.push(Math.max(0, cum[i] - cum[i - 1]) * 100);
        var r = out.map(Math.round), d = 100 - r.reduce(function (a, b) { return a + b; }, 0), m = out.indexOf(Math.max.apply(null, out)); r[m] += d; return r;
      }
      var GCOL = ['#d43d63', '#ef8fa8', '#e8a93a', '#7f9fd0', '#aab2bf'];   // 등급컷 아카이브(--g1~g5)와 같은 색
      function paintStatus() {
        var parts = [];
        if (Date.now() < updatedUntil) parts.push('✨ 방금 갱신됨');
        var base = view !== 'raw' ? (BD && BD.cuts_updated ? '컷 기준 ' + fmtAt(BD.cuts_updated) : '') : (GCD && GCD.updated ? '업데이트 ' + fmtAt(GCD.updated) : '');
        if (base) parts.push(base);
        if (lastCheck) {
          var kd = new Date(lastCheck + 9 * 3600e3);
          parts.push('확인 ' + pad(kd.getUTCHours()) + ':' + pad(kd.getUTCMinutes()));
        }
        if (lastErr) parts.push('연결 지연');
        asof.textContent = parts.join(' · ');
      }
      function paintAutoBtn() {
        if (autoSec > 0) {
          autoBtn.className = 'ks-chip on';
          var rem = loading ? '…' : Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)) + '초';
          autoBtn.textContent = '🔄 자동 ' + AUTO_LABELS[autoSec] + ' · ' + rem;
        } else {
          autoBtn.className = 'ks-chip';
          autoBtn.textContent = '⏸ 자동 끔';
        }
      }
      function paintRefBtn() {
        refBtn.textContent = loading ? '↻ 확인 중…' : '↻ 새로고침';
        refBtn.disabled = loading;
      }
      function paintBar() {
        clear(bar);
        function chip(txt, on, fn) { var b = el('button', 'ks-chip' + (on ? ' on' : ''), txt); b.type = 'button'; b.addEventListener('click', fn); bar.appendChild(b); }
        chip('🎯 학기말 점수 → 등급 확률', view === 'sum', function () { view = 'sum'; try { store('ks_gc_v', 'sum'); } catch (e) {} paintAll(); });
        chip('📝 총평', view === 'review', function () { view = 'review'; try { store('ks_gc_v', 'review'); } catch (e) {} paintAll(); });
        chip('📋 원점수 컷', view === 'raw', function () { view = 'raw'; try { store('ks_gc_v', 'raw'); } catch (e) {} paintAll(); });
        if (view === 'raw' && GCD) {
          var exams = []; GCD.subjects.forEach(function (s) { if (exams.indexOf(s.exam) < 0) exams.push(s.exam); });
          if (exams.length > 1) exams.forEach(function (ex) { chip(ex, ex === exam, function () { exam = ex; try { store('ks_gc_e', ex); } catch (e) {} paintBar(); paintList(); }); });
          [['all', '전체'], ['common', '공통'], ['elec', '선택']].forEach(function (f) { chip(f[1], filt === f[0], function () { filt = f[0]; try { store('ks_gc_f', filt); } catch (e) {} paintBar(); paintList(); }); });
        }
        bar.appendChild(rctl);
        paintStatus(); paintAutoBtn(); paintRefBtn();
      }
      var sumNum = null, sumRng = null, setX = function () {};
      function paintSlider() {
        clear(sl); sl.hidden = view !== 'sum'; if (view !== 'sum') return;
        var lab = el('div', 'ks-gcsl-l'); lab.appendChild(el('small', null, '학기말 원점수 (수행 만점 가정 · 100점 만점)')); sumNum = el('b', null, String(X)); lab.appendChild(sumNum);
        sumRng = el('input', 'ks-gcrng'); sumRng.type = 'range'; sumRng.min = 40; sumRng.max = 100; sumRng.step = 0.5; sumRng.value = X;
        setX = function (v) { X = Math.max(40, Math.min(100, Math.round(v * 2) / 2)); sumRng.value = X; if (sumNum) sumNum.textContent = X; try { store('ks_gc_xr', String(X)); } catch (e) {} paintProbs(); }; var set = setX;
        sumRng.addEventListener('input', function () { set(parseFloat(sumRng.value) || 40); });
        function step(t, d) { var b = el('button', 'ks-chip', t); b.type = 'button'; b.addEventListener('click', function () { set(X + d); }); return b; }
        var row = el('div', 'ks-gcsl-r'); row.appendChild(step('−5', -5)); row.appendChild(step('−0.5', -0.5)); row.appendChild(sumRng); row.appendChild(step('+0.5', 0.5)); row.appendChild(step('+5', 5));
        sl.appendChild(lab); sl.appendChild(row);
      }
      var SEL = load('ks_gc_s') || '', view1 = null;   // 합계 화면: 과목 하나를 크게 (view1 = 지금 그려 둔 요소들)
      function allSubs() {   // 합계 컷이 계산된 과목(board.json) + 아카이브에는 있지만 중간 자료가 없어 계산 못 한 과목(잠금)
        var out = (BD && BD.subjects ? BD.subjects : []).slice(), have = {}; out.forEach(function (x) { have[x.subject] = 1; });
        if (GCD) GCD.subjects.forEach(function (d) { if (/기말/.test(d.exam) && !have[d.subject]) { have[d.subject] = 1; out.push({ id: d.id, subject: d.subject, n: d.n || null, cuts: [], noData: true, rc: d.c || [], cr: d.cr }); } });
        return out;
      }
      function rcOn(sj) { return !!(sj.noData && (sj.rc || []).some(function (v) { return String(v || '').trim(); })); }
      function isOpen(sj) { return hasFin(sj) || rcOn(sj); }
      function hasFin(sj) { return !!(sj.diff || sj.basis === 'actual' || sj.basis === 'teacher_adjusted'); }
      function r1(v) { return Math.round(v * 10) / 10; }
      function pctOf(v) { return Math.max(0, Math.min(100, (v - 40) / 60 * 100)); }
      function paintProbs() {
        if (!view1) return;
        var v = view1, pr = probs(v.sj, X), best = pr.indexOf(Math.max.apply(null, pr));
        v.mark.style.left = pctOf(X) + '%'; v.markn.textContent = X;
        v.mark.classList.toggle('flip', X > 94); v.mark.style.setProperty('--gc', GCOL[best]);
        v.big.textContent = (best + 1) + '등급'; v.big.style.color = GCOL[best];
        v.pct.textContent = pr[best] + '%' + (pr[best] < 70 ? ' 정도' : '') + ' 가능성';
        v.rows.forEach(function (r, i) { r.fill.style.width = pr[i] + '%'; r.val.textContent = pr[i] + '%'; r.row.classList.toggle('on', i === best); });
      }
      function assumeBox() {   // 수행평가를 어떻게 가정했는지 학생들이 꼭 알도록
        var bx = el('div', 'ks-gcwarn'); bx.appendChild(el('b', 'ks-gcwt', '⚠️ 수행평가는 이렇게 가정했어요 — 꼭 읽어 주세요'));
        var row = el('div', 'ks-gcwr');
        [['① 내 수행은 만점(50점)', '학기말 원점수 = 수행 50 + (중간+기말)÷4 이고 수행은 만점으로 둔 점수예요. 수행에서 1점 깎였다면 학기말 점수도 1점 깎인 거예요'],
         ['② 다른 친구 수행도 모두 만점', '가장 빡빡한 기준이에요. 실제로 친구들 수행이 깎였다면 컷은 이보다 낮아질 수 있어요'],
         ['③ 기말 컷은 아직 추정', '기말 점수·석차 제보가 모이면 바뀌어요. 등급 확률은 대략치라서 참고용으로만 봐 주세요']].forEach(function (t) {
          var c = el('div', 'ks-gcwc'); c.appendChild(el('b', null, t[0])); c.appendChild(el('span', null, t[1])); row.appendChild(c); });
        bx.appendChild(row); return bx;
      }
      function paintSum() {
        clear(grid); view1 = null; grid.classList.add('one');
        if (!BD || !BD.subjects || !BD.subjects.length) { msg('합계 컷 자료를 아직 못 불러왔어요.'); return; }
        if (warnEl) warnEl.hidden = false;
        var subs = allSubs().sort(function (a, b) { return (isOpen(b) ? 1 : 0) - (isOpen(a) ? 1 : 0) || (b.n || 0) - (a.n || 0); });
        var sj = subs.filter(function (x) { return x.id === SEL; })[0] || subs[0]; SEL = sj.id;
        var tabs = el('div', 'ks-gctabs');
        subs.forEach(function (x) { var b = el('button', 'ks-chip' + (x.id === sj.id ? ' on' : '') + (isOpen(x) ? '' : ' lock'), (isOpen(x) ? '' : '🔒 ') + x.subject); b.type = 'button'; b.addEventListener('click', function () { SEL = x.id; try { store('ks_gc_s', SEL); } catch (e) {} paintSum(); }); tabs.appendChild(b); });
        grid.appendChild(tabs);
        var c = el('div', 'ks-gcone'), hd = el('div', 'ks-gcohd');
        var l = el('div'); l.appendChild(el('div', 'ks-gcn big', sj.subject)); l.appendChild(el('div', 'ks-gcm', (sj.n ? '응시 ' + sj.n + '명' : '') + (hasFin(sj) ? (sj.basis === 'estimated' ? ' · 기말 컷은 추정' : ' · 기말 실제 분포') : '')));
        hd.appendChild(l); c.appendChild(hd);
        if (warnEl) warnEl.hidden = !!sj.noData;
        if (sj.noData) {   // 중간고사가 없는 과목: 수행을 합친 학기말 원점수 컷 (반영 비율이 과목마다 달라 제보로 채움)
          var nb = el('div', 'ks-gcnomid'); nb.appendChild(el('b', null, '📝 중간고사가 없는 과목이에요 — 수행평가를 합친 학기말 원점수 기준'));
          nb.appendChild(el('span', null, '수행 반영 비율이 과목마다 달라서, 컷은 학생들 제보로 채우고 있어요. 원점수 기준 컷만 보여요.')); c.appendChild(nb);
          if (!rcOn(sj)) { var lk0 = el('div', 'ks-gclockbig'); lk0.appendChild(el('b', null, '🔒 학기말 원점수 컷이 아직 없어요')); lk0.appendChild(el('span', null, '수행까지 합친 내 학기말 점수와 컷·석차를 아시면 오른쪽 위 QR로 제보해 주세요. 컷이 모이면 이 과목도 열려요!')); c.appendChild(lk0); grid.appendChild(c); return; }
          var cr = el('div', 'ks-gcr'); [0, 1, 2, 3].forEach(function (i) { cr.appendChild(cutBox(i, sj.rc[i])); }); c.appendChild(cr);
          var allc = [0, 1, 2, 3].every(function (i) { var q = G.parse(sj.rc[i]); return q; });
          if (allc) {
            var res = el('div', 'ks-gcnres'), rg = el('input', 'ks-gcrng'); rg.type = 'range'; rg.min = 0; rg.max = 100; rg.step = 0.5; rg.value = 80;
            var rv = el('b', 'ks-gcnv', ''), rr = el('div', 'ks-gcnr', '');
            function calcN() { var v = parseFloat(rg.value), g = 5; for (var i = 3; i >= 0; i--) { if (v >= G.parse(sj.rc[i]).n) g = i + 1; } rv.textContent = v + '점'; rr.textContent = '→ ' + g + '등급'; rr.style.color = GCOL[g - 1]; }
            rg.addEventListener('input', calcN); calcN(); res.appendChild(el('small', null, '내 학기말 원점수(수행 합산)')); res.appendChild(rv); res.appendChild(rg); res.appendChild(rr); c.appendChild(res);
          } else c.appendChild(el('div', 'ks-gcno', '컷이 4개 다 모이면 점수를 넣어 등급을 볼 수 있어요'));
          c.appendChild(el('div', 'ks-gclegd', '≈ 표시는 추정 컷이에요 · 학기말 원점수 기준 컷이에요')); grid.appendChild(c); return;
        }
        if (!hasFin(sj)) {
          var lk = el('div', 'ks-gclockbig'); lk.appendChild(el('b', null, sj.noData ? '🔒 아직 중간·기말 정보가 모두 없어요' : '🔒 아직 기말 관련 정보가 없어요')); lk.appendChild(el('span', null, (sj.noData ? '중간 점수·컷도 아직 없어서 합계 컷을 계산할 수 없어요. ' : '') + '점수·석차·컷을 아시면 오른쪽 위 QR로 제보해 주세요. 정보가 모이면 이 과목도 열려요!')); c.appendChild(lk); grid.appendChild(c); return;
        }
        var big = el('b', 'ks-gcbig xl', ''), pct = el('small', 'ks-gcpct', ''), bg = el('div', 'ks-gcbg'); bg.appendChild(el('small', null, '내 학기말 점수로 보면')); bg.appendChild(big); bg.appendChild(pct); hd.appendChild(bg);
        // ----- 등급 눈금자: 40~100점 위에 5~1등급 구간을 색으로, 컷 근처 경계 구간은 빗금으로 -----
        var ruler = el('div', 'ks-gcrl'), bar = el('div', 'ks-gcrlbar'), cuts = sj.cuts.slice().sort(function (a, b) { return a.grade - b.grade; });
        var edges = [40].concat(cuts.slice().reverse().map(function (k) { return k.sum; }), [100]);   // 5등급 시작=0, 4등급 시작=4컷 …, 1등급 끝=200
        for (var g = 5; g >= 1; g--) {
          var i0 = 5 - g, lo = edges[i0], hi = edges[i0 + 1], seg = el('div', 'ks-gcrls'); seg.style.left = pctOf(lo) + '%'; seg.style.width = (pctOf(hi) - pctOf(lo)) + '%'; seg.style.background = GCOL[g - 1];
          seg.appendChild(el('b', null, g + '등급')); bar.appendChild(seg);
        }
        cuts.forEach(function (k) {
          var zone = el('div', 'ks-gcrlz'); zone.style.left = pctOf(k.sum_lo) + '%'; zone.style.width = Math.max(0.4, pctOf(k.sum_hi) - pctOf(k.sum_lo)) + '%'; zone.title = k.text; bar.appendChild(zone);
          var tk = el('div', 'ks-gcrlt'); tk.style.left = pctOf(k.sum) + '%'; tk.appendChild(el('b', null, r1(k.sum) + '점')); tk.appendChild(el('small', null, '예상 ' + k.grade + '컷')); ruler.appendChild(tk);
        });
        var s1 = cuts[0];   // 안정 1컷: 눈금자 위에 따로 크게 표시 (예상 1컷과 구분)
        if (s1 && s1.safe != null && isFinite(s1.safe)) {
          var s1l = el('div', 'ks-gcsafe1l'); s1l.style.left = pctOf(s1.safe) + '%'; bar.appendChild(s1l);
          var s1p = el('div', 'ks-gcsafe1'); s1p.style.left = Math.max(9, Math.min(91, pctOf(s1.safe))) + '%'; s1p.textContent = '✅ 안정 1컷 ' + s1.safe + '점↑'; ruler.appendChild(s1p);
        }
        var mark = el('div', 'ks-gcmk'), markn = el('span', null, ''); mark.appendChild(markn); bar.appendChild(mark);
        ruler.appendChild(bar);
        var ax = el('div', 'ks-gcax'); [40, 60, 80, 100].forEach(function (t) { var a = el('span', null, String(t)); a.style.left = pctOf(t) + '%'; ax.appendChild(a); }); ruler.appendChild(ax);
        var drag = false; function at(e) { var r = bar.getBoundingClientRect(); setX(40 + (e.clientX - r.left) / r.width * 60); }
        bar.addEventListener('pointerdown', function (e) { drag = true; try { bar.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
        bar.addEventListener('pointermove', function (e) { if (drag) at(e); });
        bar.addEventListener('pointerup', function () { drag = false; }); bar.addEventListener('pointercancel', function () { drag = false; });
        c.appendChild(el('div', 'ks-gcrl-cap', '📌 예상 컷 = 컷이 될 것 같은 점수 · 확정 아님'));
        c.appendChild(ruler);
        c.appendChild(el('div', 'ks-gclegd', '빗금 = 경계 구간 (기말 컷에 따라 등급이 갈릴 수 있어요) · 눈금자를 눌러 끌어도 돼요'));
        sl.classList.add('in'); c.appendChild(sl);   // 슬라이더는 눈금자 아래(안정 컷 카드 위)로
        var ex = el('div', 'ks-gcexp');   // 예상 컷 vs 안정 컷: 헷갈리지 않게 한 번 설명
        var ex1 = el('div'); ex1.appendChild(el('b', null, '📍 예상 컷')); ex1.appendChild(document.createTextNode(' 컷이 이쯤 될 것 같다는 예측값 · 딱 이 점수면 N등급일 확률은 반반')); ex.appendChild(ex1);
        var ex2 = el('div'); ex2.appendChild(el('b', null, '✅ 안정 컷')); ex2.appendChild(document.createTextNode(' 이 점수 이상이면 컷이 예상보다 높게 나와도 N등급 유지 · 거의 확실')); ex.appendChild(ex2);
        c.appendChild(ex);
        var sf = el('div', 'ks-gcsf');   // 등급별 안정 컷 한눈에 (누르면 그 점수로 이동)
        cuts.forEach(function (k) {
          var bx = el('button', 'ks-gcsb'); bx.type = 'button'; bx.style.setProperty('--gc', GCOL[k.grade - 1]);
          bx.appendChild(el('small', null, k.grade + '등급')); bx.appendChild(el('b', null, k.safe + '점↑')); bx.appendChild(el('span', null, '안정 컷'));
          bx.appendChild(el('em', null, '예상 컷 ' + r1(k.sum) + '점')); bx.addEventListener('click', function () { setX(k.safe); }); sf.appendChild(bx);
        });
        c.appendChild(sf);
        var rows = [];   // 등급별 확률 막대는 뺌 (위쪽 '내 합계로 보면 N등급' 큰 글씨로만 표시)
        grid.appendChild(c);
        view1 = { sj: sj, big: big, pct: pct, mark: mark, markn: markn, rows: rows }; paintProbs();
      }
      function paintReview() {   // 총평: 기말 난이도·만점자·합계 컷을 과목별 카드와 한 줄 요약으로
        clear(grid); view1 = null; grid.classList.add('one');
        if (!BD || !BD.subjects || !BD.subjects.length) { msg('총평 자료를 아직 못 불러왔어요.'); return; }
        var every = allSubs(), open = every.filter(function (x) { return hasFin(x) && x.basis !== 'teacher_adjusted'; }), shut = every.filter(function (x) { return !hasFin(x); });
        function dxOf(x) { return x.diff ? x.diff.dx : 0; }
        function lab(dx) { var a = Math.abs(dx); return (a >= 10 ? '훨씬 ' : a >= 5 ? '꽤 ' : '조금 ') + (dx >= 0 ? '쉬웠어요' : '어려웠어요'); }
        function c1(x) { return x.cuts[0].sum; }
        var low = open.slice().sort(function (a, b) { return c1(a) - c1(b); })[0], high = open.slice().sort(function (a, b) { return c1(b) - c1(a); })[0];
        var wrap = el('div', 'ks-gcrv'), hero = el('div', 'ks-gcrvh');
        function tile(ic, t, big, sm, cls) { var d = el('div', 'ks-gcrvt ' + (cls || '')); d.appendChild(el('small', null, ic + ' ' + t)); d.appendChild(el('b', null, big)); d.appendChild(el('span', null, sm)); hero.appendChild(d); }
        tile('📉', '1등급 컷이 가장 낮은 과목', low.subject, '학기말 ' + r1(c1(low)) + '점↑ (안정권 ' + low.cuts[0].safe + '점↑)', 'e');
        tile('📈', '1등급 컷이 가장 높은 과목', high.subject, '학기말 ' + r1(c1(high)) + '점↑ (안정권 ' + high.cuts[0].safe + '점↑)', 'h');
        tile('📚', '정보가 모인 과목', open.length + ' / ' + every.length + '과목', '나머지 ' + shut.length + '과목은 기말 또는 중간 정보 없음', '');
        wrap.appendChild(hero);
        var cg = el('div', 'ks-gcrvg');
        open.slice().sort(function (a, b) { return (b.n || 0) - (a.n || 0); }).forEach(function (x) {
          var dx = dxOf(x), c = el('div', 'ks-gcrvc'), hd = el('div', 'ks-gcrvhd');
          var l = el('div'); l.appendChild(el('div', 'ks-gcn', x.subject)); l.appendChild(el('div', 'ks-gcm', (x.n ? '응시 ' + x.n + '명' : '') + (x.perfect ? ' · 만점 ' + x.perfect + '명' : '')));
          var tag = el('div', 'ks-gcrvtag ' + (dx >= 0 ? 'e' : 'h'), (dx >= 0 ? '😌 ' : '😰 ') + lab(dx)); hd.appendChild(l); hd.appendChild(tag); c.appendChild(hd);
          var gz = el('div', 'ks-gcrvz'), tr = el('div', 'ks-gcrvzt'), mk = el('i'); mk.style.left = Math.max(2, Math.min(98, 50 + dx / 20 * 50)) + '%'; tr.appendChild(mk); gz.appendChild(el('small', null, '어려움')); gz.appendChild(tr); gz.appendChild(el('small', null, '쉬움')); c.appendChild(gz);
          c.appendChild(el('div', 'ks-gcrvd', '중간 대비 ' + (dx > 0 ? '+' : '') + dx + '점 (추정)'));
          var cs = el('div', 'ks-gcrvcs'); x.cuts.slice(0, 3).forEach(function (k) { var b = el('div', 'ks-gcrvcut'); b.style.setProperty('--gc', GCOL[k.grade - 1]); b.appendChild(el('small', null, k.grade + '등급')); b.appendChild(el('b', null, k.safe + '↑')); cs.appendChild(b); }); c.appendChild(cs);
          if (x.diff && x.diff.why) c.appendChild(el('div', 'ks-gcrvw', x.diff.why));
          cg.appendChild(c);
        });
        wrap.appendChild(cg);
        var ft = el('div', 'ks-gcrvf', (shut.length ? '🔒 아직 기말 정보가 없는 과목: ' + shut.map(function (x) { return x.subject; }).join(', ') + ' — 오른쪽 위 QR로 제보해 주세요 · ' : '') + '안정 컷 = 안정권 점수(이 이상이면 어떤 경우에도 그 등급권)예요.');
        wrap.appendChild(ft); grid.appendChild(wrap);
      }
      function paintList() {
        clear(grid); grid.classList.remove('one');
        if (!GCD) { msg('등급컷을 불러오는 중이에요…'); return; }
        var subs = GCD.subjects.filter(function (s) { return s.exam === exam && (filt === 'all' || (filt === 'common') === !!s.common); })
          .sort(function (a, b) { return (b.common ? 1 : 0) - (a.common ? 1 : 0); });
        if (!subs.length) { msg('이 시험의 등급컷이 아직 없어요.'); return; }
        subs.forEach(function (d) {
          var c = el('div', 'ks-gcard'), top = el('div', 'ks-gct'), nm = el('div', 'ks-gcn', d.subject);
          if (d.common) nm.appendChild(el('span', 'ks-gcchip', '공통')); else if (d.alias) nm.appendChild(el('span', 'ks-gcchip', d.alias));
          var meta = [d.avg ? '평균 ' + String(d.avg).replace('x', '') : null, d.n ? '응시 ' + d.n + '명' : null, d.cr ? d.cr + '단위' : null].filter(Boolean).join(' · ');
          top.appendChild(nm); top.appendChild(el('div', 'ks-gcm', meta || '정보 수집 중')); c.appendChild(top);
          if (!(d.c || []).some(function (v) { return String(v || '').trim(); })) c.appendChild(el('div', 'ks-gcno', '아직 등급컷 정보가 없어요'));
          else { var row = el('div', 'ks-gcr'); [0, 1, 2, 3].forEach(function (i) { row.appendChild(cutBox(i, (d.c || [])[i])); }); c.appendChild(row); }
          grid.appendChild(c);
        });
      }
      function paintAll() {
        sub.textContent = view === 'review' ? '이번 기말, 과목별로 어땠는지 한눈에 · 학생들이 모은 추정 정보 (학교 공식 자료 아님)' : view === 'sum' ? '과목을 고르고 학기말 원점수를 맞춰 보면 어디부터 몇 등급인지, 예상 등급 확률이 나와요 · 학생들이 모은 추정 정보 (학교 공식 자료 아님)' : '오송고 2학년 · 학생들이 모은 정보 (학교 공식 자료 아님) · 1컷 상위 10% · 2컷 34% · 3컷 66% · 4컷 90%';
        if (warnEl) { warnEl.remove(); warnEl = null; }
        if (view !== 'raw') { warnEl = assumeBox(); box.appendChild(warnEl); }
        paintBar(); paintSlider(); if (view === 'sum') paintSum(); else if (view === 'review') paintReview(); else paintList();
      }
      function fmtAt(t) { return t ? new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; }
      function get(u) { return fetch(u, { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
      function loadAll(manual) {
        if (loading || dead) return;
        loading = true; paintAutoBtn(); paintRefBtn();
        var q = manual ? '?fresh=1' : '', ok1 = false, ok2 = false, ch1 = false, ch2 = false, hadAny = !!(GCD || BD);
        var p1 = get('/api/cuts' + q).then(function (j) {
          if (!j || !j.subjects) throw new Error('bad');
          ok1 = true;
          var first = !GCD, sig = JSON.stringify(j);
          if (sig !== lastCutsSig) { lastCutsSig = sig; ch1 = true; }
          GCD = j;
          if (first) { var exams = []; j.subjects.forEach(function (s) { if (exams.indexOf(s.exam) < 0) exams.push(s.exam); }); var sv = load('ks_gc_e'); var has = function (x) { return j.subjects.some(function (s) { return s.exam === x && (s.c || []).some(function (v) { return String(v || '').trim(); }); }); }; exam = exams.indexOf(sv) >= 0 ? sv : (exams.filter(function (x) { return /기말/.test(x) && has(x); })[0] || exams.filter(has).pop() || exams[0] || ''); }
        }).catch(function () {});
        var p2 = get('/api/boardcuts' + q).then(function (j) {
          if (j && j.subjects) {
            ok2 = true;
            var sig2 = JSON.stringify(j);
            if (sig2 !== lastBdSig) { lastBdSig = sig2; ch2 = true; }
            BD = G && G.boardRaw ? G.boardRaw(j) : j;
          }
        }).catch(function () {});
        Promise.all([p1, p2]).then(function () {
          if (dead) return;
          if (!ok1 && !ok2) {
            lastErr = true;
            if (view !== 'raw' && !BD && !view1) { paintAll(); msg('합계 컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.'); }
            else if (view === 'raw' && !GCD) { paintAll(); msg('등급컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.'); }
            else paintStatus();
            return;
          }
          lastCheck = Date.now(); lastErr = false;
          if (view !== 'raw' && !BD && !view1) { paintAll(); msg('합계 컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.'); return; }
          if (view === 'raw' && !GCD) { paintAll(); msg('등급컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.'); return; }
          if (hadAny && !ch1 && !ch2) { paintStatus(); return; }
          if (hadAny && (ch1 || ch2)) {
            updatedUntil = Date.now() + 15000;
            clearTimeout(hlTimer);
            hlTimer = setTimeout(function () { if (!dead) paintStatus(); }, 15000);
          }
          if (view === 'sum' && view1 && document.activeElement === sumRng) { paintStatus(); return; }   // 슬라이더를 만지는 중엔 다시 그리지 않음
          var sc = grid.scrollTop;
          paintAll();
          grid.scrollTop = sc;
        }).then(function () {
          if (dead) return;
          loading = false;
          nextAt = autoSec > 0 ? Date.now() + autoSec * 1000 : 0;
          paintAutoBtn(); paintRefBtn();
        });
      }
      autoBtn.addEventListener('click', function () {
        var idx = AUTO_STEPS.indexOf(autoSec);
        autoSec = AUTO_STEPS[(idx + 1) % AUTO_STEPS.length];
        store('ks_gc_auto', String(autoSec));
        nextAt = autoSec > 0 ? Date.now() + autoSec * 1000 : 0;
        paintAutoBtn();
      });
      refBtn.addEventListener('click', function () { loadAll(true); });
      if (!G) { msg('등급컷 계산 모듈을 못 불러왔어요. 새로고침해 보세요.'); return; }
      paintAll(); msg('등급컷을 불러오는 중이에요…'); loadAll(false);
      var iv = setInterval(function () {
        if (dead) return;
        if (autoSec > 0 && !document.hidden && !loading && nextAt && Date.now() >= nextAt) loadAll(false);
        else paintAutoBtn();
      }, 1000);
      function onVis() {
        if (!dead && !document.hidden && autoSec > 0 && !loading && nextAt && Date.now() >= nextAt) loadAll(false);
      }
      document.addEventListener('visibilitychange', onVis);
      cleanups.push(function () {
        dead = true; clearInterval(iv); clearTimeout(hlTimer);
        document.removeEventListener('visibilitychange', onVis);
      });
    }

    // ---------- 📊 실시간 1초 퀵 투표 ----------
    function paintVote() {
      var box = el('div', 'ks-vote'); main.appendChild(box);
      function vapi(b) { return fetch('/api/vote', { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined, cache: 'no-store' }).then(function (r) { return r.json(); }); }
      var curId = null, lastVoteSig = '';
      function draw(v) {
        var sig = v ? JSON.stringify(v) : 'empty';
        if (sig === lastVoteSig) return;
        lastVoteSig = sig;
        if (!v) {
          if (curId === 'empty') return;
          curId = 'empty'; clear(box);
          var card = el('div', 'ks-vcard');
          card.appendChild(el('h2', null, '📊 실시간 1초 퀵 투표'));
          card.appendChild(el('div', 'ks-note', '칠판이나 선생님 폰에서 투표를 시작하면 학생 폰 홈에 바로 떠요!'));
          var qIn = el('input', 'ks-in ks-vin'); qIn.type = 'text'; qIn.maxLength = 120; qIn.placeholder = '질문 입력 (예: 오늘 자습 시간 음악 틀까요?)';
          var oIn = el('input', 'ks-in ks-vin'); oIn.type = 'text'; oIn.maxLength = 180; oIn.placeholder = '선택지 쉼표 구분 (예: O, X 또는 피자, 치킨, 떡볶이)';
          var pre = el('div', 'ks-row');
          function mkPre(label, qTxt, oTxt) { var b = el('button', 'ks-btn', label); b.type = 'button'; b.addEventListener('click', function () { if (!qIn.value.trim()) qIn.value = qTxt; oIn.value = oTxt; }); return b; }
          pre.appendChild(mkPre('⭕/❌ OX 투표', 'OX 퀴즈!', 'O, X'));
          pre.appendChild(mkPre('👍 찬성 / 👎 반대', '찬성 vs 반대', '찬성, 반대'));
          pre.appendChild(mkPre('🍕 간식 후보 4개', '오늘 간식은?', '피자, 치킨, 떡볶이, 버거'));
          var go = el('button', 'ks-btn big', '📊 투표 시작하기'); go.type = 'button';
          go.addEventListener('click', function () {
            var q = qIn.value.trim(), opts = oIn.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
            if (!q || opts.length < 2) return;
            vapi({ action: 'start', q: q, opts: opts }).then(function (j) { if (j && j.ok) draw(j.vote); });
          });
          card.appendChild(qIn); card.appendChild(oIn); card.appendChild(pre); card.appendChild(go);
          box.appendChild(card); return;
        }
        curId = v.id; clear(box);
        var wrap = el('div', 'ks-vlive');
        var top = el('div', 'ks-vtop');
        top.appendChild(el('span', 'ks-vbadge' + (v.open ? ' on' : ''), (v.open ? '🟢 진행 중' : '🔒 마감됨') + ' · ' + v.total + '명 참여'));
        var ctl = el('div', 'ks-row');
        var tog = el('button', 'ks-btn', v.open ? '🔒 투표 마감' : '🔓 다시 열기'); tog.type = 'button';
        tog.addEventListener('click', function () { vapi({ action: v.open ? 'close' : 'reopen' }).then(function (j) { if (j && j.ok) draw(j.vote); }); });
        var clr = el('button', 'ks-btn danger', '✕ 투표 종료'); clr.type = 'button';
        clr.addEventListener('click', function () { vapi({ action: 'clear' }).then(function (j) { if (j && j.ok) draw(j.vote); }); });
        ctl.appendChild(tog); ctl.appendChild(clr); top.appendChild(ctl); wrap.appendChild(top);
        wrap.appendChild(el('div', 'ks-vq', v.q));
        var bars = el('div', 'ks-vbars'), VCOLS = ['#8B7BFF', '#38D9A9', '#FFB74D', '#FF6B8B', '#4FC3F7', '#BA68C8'];
        var maxC = Math.max.apply(null, [1].concat(v.counts || []));
        v.opts.forEach(function (opt, idx) {
          var cnt = v.counts[idx] || 0, pct = v.total ? Math.round(cnt * 100 / v.total) : 0, col = VCOLS[idx % VCOLS.length];
          var row = el('div', 'ks-vrow' + (cnt > 0 && cnt === maxC && !v.open ? ' win' : ''));
          var hdr = el('div', 'ks-vrh'); hdr.appendChild(el('b', null, opt)); hdr.appendChild(el('span', null, cnt + '표 (' + pct + '%)'));
          var track = el('div', 'ks-vtrack'), fill = el('div', 'ks-vfill');
          fill.style.width = pct + '%'; fill.style.background = col;
          track.appendChild(fill); row.appendChild(hdr); row.appendChild(track); bars.appendChild(row);
        });
        wrap.appendChild(bars);
        wrap.appendChild(el('div', 'ks-vfoot', '📱 학생 폰 2-6 알림장 홈에서 지금 바로 투표할 수 있어요!'));
        box.appendChild(wrap);
      }
      function pull() { if (document.hidden || gameBusy()) return; vapi().then(function (j) { if (j && j.ok) draw(j.vote); }).catch(function () {}); }
      pull();
      var iv = setInterval(pull, 2000);
      cleanups.push(function () { clearInterval(iv); });
    }

    // ---------- 원격 제어 (관리자·교사 폰 → 전자칠판) ----------
    function showAlert(text) {
      if (alertEl) { alertEl.remove(); alertEl = null; } alertText = text || ''; if (!alertText) return;
      alertEl = el('div', 'ks-alert'); alertEl.appendChild(el('div', 'ks-alert-t', alertText)); var x = el('button', 'ks-alert-x', '✕ 닫기'); x.addEventListener('click', function () { showAlert(''); }); alertEl.appendChild(x); root.appendChild(alertEl);
    }
    // ---- 긴급 방송: 어떤 화면이든 전체 화면으로 크게 덮고 소리를 울림. 확인을 눌렀거나 정한 시간이 지나면 닫힘. 서버가 방송을 보관하므로 칠판이 늦게 켜져도 받아 옴 ----
    var annEl = null, annTimer = 0, annSeen = 0, annSnd = 0; try { annSeen = parseInt(load('ks_ann') || '0', 10) || 0; } catch (e) {}
    function annClose(id) { if (annEl) { annEl.remove(); annEl = null; } clearTimeout(annTimer); clearInterval(annSnd); annSnd = 0; if (id) { annSeen = id; store('ks_ann', String(id)); } }
    function annPhoto(id, cls) {   // 사진 공지: 로그인 정보가 필요해서 내려받아 보여 줌
      var im = el('img', cls || 'ks-ann-img'); fetch('/api/annimg?id=' + encodeURIComponent(id), { headers: { authorization: 'Bearer ' + tok() } }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) im.src = URL.createObjectURL(b); else im.remove(); }).catch(function () { im.remove(); }); return im;
    }
    function postPhoto(u, cls) {   // 게시 공지 첨부 사진: 우리 반 공지는 사진 자체, 선생님 서버 공지는 우리 서버 경유(로그인 필요)
      var im = el('img', cls || 'ks-full-img'); im.alt = '공지 첨부 사진';
      if (String(u).indexOf('/api/') === 0) fetch(u, { headers: { authorization: 'Bearer ' + tok() } }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) im.src = URL.createObjectURL(b); else im.remove(); }).catch(function () { im.remove(); }); else im.src = u;
      im.addEventListener('click', function () { var ov = el('div', 'ks-modal ks-fulltx'), big = el('img', 'ks-full-img'); big.style.maxHeight = '92vh'; big.style.maxWidth = '94vw'; ov.appendChild(big); ov.addEventListener('click', function () { ov.remove(); }); root.appendChild(ov); big.src = im.src; });
      return im;
    }
    var galCache = {};
    function galUrl(id, cb) { if (galCache[id]) return cb(galCache[id]); fetch('/api/annimg?id=' + encodeURIComponent(id), { headers: { authorization: 'Bearer ' + tok() } }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) { galCache[id] = URL.createObjectURL(b); cb(galCache[id]); } }).catch(function () {}); }
    function openGallery(ids, start) {   // 사진 여러 장: 크게 보며 ◀ ▶ 로 넘김
      var i = start || 0, ov = el('div', 'ks-galv'), im = el('img'), nav = el('div', 'ks-galn'), pv = el('button', 'ks-btn', '◀'), cnt = el('span'), nx = el('button', 'ks-btn', '▶'), cl = el('button', 'ks-btn big', '닫기'); pv.type = nx.type = cl.type = 'button';
      function show() { cnt.textContent = (i + 1) + ' / ' + ids.length; im.removeAttribute('src'); galUrl(ids[i], function (u) { im.src = u; }); }
      pv.addEventListener('click', function () { i = (i + ids.length - 1) % ids.length; show(); }); nx.addEventListener('click', function () { i = (i + 1) % ids.length; show(); }); cl.addEventListener('click', function () { ov.remove(); });
      if (ids.length > 1) { nav.appendChild(pv); nav.appendChild(cnt); nav.appendChild(nx); } nav.appendChild(cl); ov.appendChild(im); ov.appendChild(nav); root.appendChild(ov); show();
    }
    function galleryNode(ids) { var g = el('div', 'ks-gal'); ids.forEach(function (id, i) { var im = el('img'); im.alt = '공지 사진 ' + (i + 1); galUrl(id, function (u) { im.src = u; }); im.addEventListener('click', function () { openGallery(ids, i); }); g.appendChild(im); }); return g; }
    function annShow(a) {
      annClose(0); annSeen = a.id; store('ks_ann', String(a.id)); annEl = el('div', 'ks-ann'); var bx = el('div', 'ks-ann-b');
      bx.appendChild(el('div', 'ks-ann-h', '📢 안내 방송')); bx.appendChild(el('div', 'ks-ann-t', a.text)); if (a.img) bx.appendChild(annPhoto(a.img)); var meta = el('div', 'ks-ann-m', (a.by ? a.by + ' · ' : '') + hm(a.at)); bx.appendChild(meta);
      var x = el('button', 'ks-btn big', '✓ 확인'); x.type = 'button'; x.addEventListener('click', function () { annClose(a.id); }); bx.appendChild(x); annEl.appendChild(bx); document.body.appendChild(annEl);   // 미니게임·의견 보드 위에도 뜨도록 화면 맨 위(body)에 붙임
      if (a.sound !== false) { var n = 0; chime(); annSnd = setInterval(function () { if (++n >= 3) { clearInterval(annSnd); annSnd = 0; return; } chime(); }, 2500); }
      if (a.secs > 0) annTimer = setTimeout(function () { annClose(a.id); }, a.secs * 1000);
    }
    function annSync(a) { if (!a) { if (annEl) annClose(annSeen); return; } if (a.id !== annSeen) annShow(a); }   // 방송이 서버에서 사라지면(교사가 내림) 칠판에서도 닫음
    // ---- 알림 방송: 위쪽 노란 띠에 글이 오른쪽으로 흘러가며(기본 2분) 처음에 딩동 소리 후 한 번만 읽어 줌. 긴급 방송과 별개 ----
    var ntcCa = false, ntcEl = null, ntcRaf = 0, ntcTimer = 0, ntcSeen = 0; try { ntcSeen = parseInt(load('ks_ntc') || '0', 10) || 0; } catch (e) {}
    function ttsScale() { var v = parseFloat(load('ks_tts_scale') || '1'); return v > 0.4 && v < 2 ? v : 1; }   // 칠판 설정: 읽어주기 속도(느리게 0.85 / 보통 1 / 빠르게 1.25)
    function stopSpeakWeb() {
      try { if (window.AndroidApp && window.AndroidApp.stopSpeak) window.AndroidApp.stopSpeak(); } catch (e) {}
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    }
    function speakWeb(text, rate) {
      if (!text) return;
      var clean = String(text).trim().slice(0, 3000), r = Math.max(0.5, Math.min(1.8, (parseFloat(rate) || 0.95) * ttsScale()));
      if (!clean) return;
      if (window.AndroidApp && window.AndroidApp.speak) {
        try { window.AndroidApp.speak(clean, r); return; } catch (e) {}
      }
      try {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        var ko = null;
        try { var vs = speechSynthesis.getVoices() || []; for (var vi = 0; vi < vs.length; vi++) { if (/^ko/i.test(vs[vi].lang)) { ko = vs[vi]; break; } } } catch (e) {}
        var pos = 0, len = clean.length;
        while (pos < len) {
          var end = Math.min(len, pos + 140);
          if (end < len) {
            var cut = -1;
            for (var i = end - 1; i > pos + 30; i--) { if ('\n.!?'.indexOf(clean[i]) >= 0) { cut = i + 1; break; } }
            if (cut < 0) { for (var j = end - 1; j > pos + 45; j--) { if (clean[j] === ',' || clean[j] === ' ') { cut = j + 1; break; } } }
            if (cut > pos) end = cut;
          }
          var part = clean.slice(pos, end).trim();
          if (part) {
            var u = new SpeechSynthesisUtterance(part);
            u.lang = 'ko-KR'; u.rate = r; if (ko) u.voice = ko;
            speechSynthesis.speak(u);
          }
          pos = end;
        }
      } catch (e) {}
    }
    function ntcClose(id) { if (ntcEl) { ntcEl.remove(); ntcEl = null; } cancelAnimationFrame(ntcRaf); clearTimeout(ntcTimer); stopSpeakWeb(); if (id && typeof id === 'number') { ntcSeen = id; store('ks_ntc', String(id)); } }
    function openFullText(title, text, meta, imgId) {   // 흐르는 띠·기록을 눌렀을 때 전체 내용을 큰 글씨로
      var ov = el('div', 'ks-modal ks-fulltx'), card = el('div', 'ks-mcard'); card.appendChild(el('h2', null, title)); var ft = el('div', 'ks-fullt', text); { var L1 = String(text).length; if (L1 > 900) ft.style.fontSize = '1.25em'; else if (L1 > 450) ft.style.fontSize = '1.6em'; else if (L1 > 220) ft.style.fontSize = '1.95em'; } card.appendChild(ft); if (imgId) card.appendChild(annPhoto(imgId, 'ks-full-img')); if (meta) card.appendChild(el('small', 'ks-fullm', meta));
      var close = el('button', 'ks-btn big', '닫기'); close.type = 'button'; close.addEventListener('click', function () { ov.remove(); }); card.appendChild(close); ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
    }
    function ntcShow(n) {
      ntcClose(0); ntcCa = typeof n.id !== 'number'; if (typeof n.id === 'number') { ntcSeen = n.id; store('ks_ntc', String(n.id)); }
      ntcEl = el('div', 'ks-ntc');
      var badge = el('div', 'ks-ntc-badge', n.badge || (ntcCa ? '📌 공지' : '🔔 알림'));
      var wrap = el('div', 'ks-ntc-wrap'), tx = el('div', 'ks-ntc-t'); wrap.appendChild(tx);
      var closeBtn = el('button', 'ks-ntc-x', '✕'); closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', '닫기');
      closeBtn.addEventListener('click', function (e) { e.stopPropagation(); ntcClose(n.id); });
      var bar = el('div', 'ks-ntc-bar');
      ntcEl.appendChild(badge); ntcEl.appendChild(wrap); ntcEl.appendChild(closeBtn); ntcEl.appendChild(bar);
      document.body.appendChild(ntcEl);
      ntcEl.addEventListener('click', function () { openFullText(ntcCa ? '📌 교실 공지' : '🔔 알림', n.text, '누르면 전체 내용을 볼 수 있어요'); });
      // 글을 이어 붙여 여러 번 깔아 두고 한 칸 폭만큼 돌려 쓰기 → 흐르는 동안 빈 구간 없이 항상 글이 보임
      var unit = el('span', 'ks-ntc-u', n.text + '\u00A0\u00A0\u00A0●\u00A0\u00A0\u00A0'); tx.appendChild(unit);
      var uw = unit.offsetWidth || 400, Wd = wrap.clientWidth || ntcEl.clientWidth || 1920, copies = Math.ceil(Wd / uw) + 2;
      for (var ci = 1; ci < copies; ci++) tx.appendChild(unit.cloneNode(true));
      var totalMs = Math.max(1000, (n.secs || 120) * 1000);
      var x = -uw, last = 0, end = Date.now() + totalMs, spd = Math.max(220, Wd / 6);   // 오른쪽으로 흐름: 화면 폭을 약 6초에 건넘 (px/초)
      (function step(t) { if (!ntcEl) return; var rem = end - Date.now(); if (rem <= 0) { ntcClose(n.id); return; } var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; x += spd * dt; if (x >= 0) x -= uw; tx.style.transform = 'translateX(' + x + 'px)'; bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, rem / totalMs)) + ')'; ntcRaf = requestAnimationFrame(step); })(0);
      if (n.img) { var pv = document.getElementById('ks-ntcphoto'); if (pv) pv.remove(); openFullText('🔔 ' + (n.by ? n.by + ' 선생님 공지' : '알림'), n.text, '', n.img); var fo = root.querySelector('.ks-fulltx:last-child'); if (fo) { fo.id = 'ks-ntcphoto'; setTimeout(function () { if (fo.isConnected) fo.remove(); }, 90000); } }
      chime(); if (n.tts !== false) later2(function () { speakWeb(n.text, 0.95); }, 1700);
    }
    function later2(fn, ms) { ntcTimer = setTimeout(fn, ms); }
    function ntcSync(n) { if (!n) { if (ntcEl && !ntcCa) ntcClose(ntcSeen); return; }   // 교실 알림 띠(ca-)는 서버 방송이 없어도 2분간 유지
      if (n.id !== ntcSeen) ntcShow(n); }
    // ---- 알림 기록: 최근 방송(긴급·알림)과 교실 알림(학생 호출·게시 공지)을 시간순으로 한 곳에서 봄 ----
    // ---------- 🔔 알림 탭: 방송·학생 호출·게시 공지를 한 곳에서 (왼쪽 목록 → 오른쪽 상세) ----------
    function fetchAlertItems(cb) {
      var hdr = { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' };
      Promise.all([
        fetch('/api/kiosk/hist', { method: 'POST', headers: hdr, body: '{}', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { list: [] }; }).catch(function () { return { list: [] }; }),
        fetch('/api/ca/state?sync=1&force=1', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
      ]).then(function (res) {
        var items = [], ca = res[1] || {}, now = Date.now();
        (res[0].list || []).forEach(function (h) { items.push({ key: 'h' + h.id + h.type, cat: 'bc', at: h.at, icon: h.type === 'ann' ? '🚨' : '🔔', kind: h.type === 'ann' ? '긴급 방송' : '알림 방송', title: h.text, body: '', img: h.img || '', by: h.by, st: h.seenAt ? '칠판 표시됨 ✓' : '칠판 미확인' }); });
        [].concat(ca.calls || [], ca.extCalls || []).forEach(function (c) { var tx = String(c.body || '').replace(/\s*\n\s*/g, ' '); items.push({ key: 'c' + c.id, cat: 'call', at: c.created, icon: '📣', kind: '학생 호출' + (c.ext ? ' (외부)' : ''), title: tx, body: '', by: c.teacher_name || '', st: c.cancelled ? '취소됨' : c.acked ? '확인 완료 ✓' : '확인 전', live: !c.cancelled && !c.acked }); });
        [].concat(ca.posts || [], ca.extPosts || []).forEach(function (p) { items.push({ key: 'p' + p.id, cat: 'post', at: p.created, icon: p.urgent ? '🚨' : '📌', kind: (p.urgent ? '긴급 ' : '') + '게시 공지' + (p.ext ? ' (외부)' : ''), title: p.title, body: p.body || '', by: p.author || '', st: p.expires ? (p.expires > now ? hm(p.expires) + '까지 게시' : '게시 종료') : '', live: !p.expires || p.expires > now, link: p.link || '', photo: p.photo_url || '', photos: p.photos || [] }); });
        items.sort(function (p, q) { return (q.at || 0) - (p.at || 0); }); cb(items.slice(0, 60), ca.ext || { connected: false }, (ca.extPosts || []).length);
      });
    }
    function paintAlerts() {
      var box = el('div', 'ks-al'), qIn = el('input', 'ks-in ks-alq'), q = '', extEl = el('div', 'ks-alext'), left = el('div', 'ks-all'), right = el('div', 'ks-alr'), chips = el('div', 'ks-alc'), listEl = el('div', 'ks-alist'), items = [], filt = 'all', sel = '';
      qIn.type = 'search'; qIn.placeholder = '🔍 알림 검색 (제목·보낸 사람)'; qIn.addEventListener('input', function () { q = qIn.value.trim().toLowerCase(); paintList(); }); left.appendChild(extEl); left.appendChild(qIn); left.appendChild(chips); left.appendChild(listEl); box.appendChild(left); box.appendChild(right); main.appendChild(box);
      function stamp(at) { var d = new Date((at || 0) + 9 * 3600e3); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
      function detail() {
        clear(right); var it = items.filter(function (x) { return x.key === sel; })[0]; if (it && alMark([it.key])) { alCount(items); }
        if (!it) { right.appendChild(el('div', 'ks-empty', '왼쪽에서 알림을 누르면 자세히 볼 수 있어요')); return; }
        var kh = el('div', 'ks-ald-k');
        if (it.live) kh.appendChild(el('span', 'ks-live-dot'));
        kh.appendChild(document.createTextNode(it.icon + ' ' + it.kind + (it.live ? '  · 지금 게시 중' : '')));
        right.appendChild(kh);
        right.appendChild(el('div', 'ks-ald-t', it.title)); if (it.body) right.appendChild(el('div', 'ks-ald-b', it.body));
        right.appendChild(el('div', 'ks-ald-m', stamp(it.at) + (it.by ? ' · ' + it.by : '') + (it.st ? ' · ' + it.st : '')));
        if (it.link) {
          if (/^https?:\/\//i.test(it.link)) {
            var a = el('a', 'ks-btn ks-ald-link', '🔗 링크 열기'); a.href = it.link; a.target = '_blank'; a.rel = 'noopener noreferrer';
            right.appendChild(a);
          } else {
            right.appendChild(el('div', 'ks-ald-m', '🔗 ' + it.link));
          }
        }
        if (it.img) right.appendChild(annPhoto(it.img, 'ks-full-img'));
        if (it.photo) right.appendChild(postPhoto(it.photo, 'ks-full-img'));
        if (it.photos && it.photos.length) right.appendChild(galleryNode(it.photos));
      }
      function paintList() {
        clear(listEl); var shown = items.filter(function (x) { return (filt === 'all' || x.cat === filt) && (!q || (String(x.title) + ' ' + x.kind + ' ' + (x.by || '') + ' ' + (x.body || '')).toLowerCase().indexOf(q) >= 0); });
        if (!shown.length) listEl.appendChild(el('div', 'ks-note', '아직 받은 알림이 없어요'));
        shown.forEach(function (it) {
          var r = el('div', 'ks-ali' + (it.key === sel ? ' on' : '') + (it.live ? ' live' : '') + (alIsRead(it.key) ? '' : ' unread'));
          var hd = el('b');
          if (it.live) hd.appendChild(el('span', 'ks-live-dot'));
          if (!alIsRead(it.key)) hd.appendChild(el('span', 'ks-unr', 'NEW'));
          hd.appendChild(document.createTextNode(it.icon + ' ' + it.kind + (it.photo || it.img ? ' 📷' : '') + (it.photos && it.photos.length ? ' 📷' + it.photos.length : '')));
          r.appendChild(hd); r.appendChild(el('small', null, stamp(it.at) + (it.st ? ' · ' + it.st : '')));
          r.appendChild(el('div', 'ks-alx', it.title)); r.addEventListener('click', function () { sel = it.key; alMark([it.key]); alCount(items); paintList(); detail(); }); listEl.appendChild(r);
        });
      }
      function paintChips() {
        clear(chips);
        var cnt = { all: items.length, post: 0, call: 0, bc: 0 };
        items.forEach(function (x) { if (cnt[x.cat] !== undefined) cnt[x.cat]++; });
        [['all', '전체'], ['post', '📌 게시 공지'], ['call', '📣 호출'], ['bc', '📢 방송']].forEach(function (c) {
          var b = el('button', 'ks-chip' + (filt === c[0] ? ' on' : ''), c[1] + ' (' + cnt[c[0]] + ')');
          b.type = 'button'; b.addEventListener('click', function () { filt = c[0]; paintChips(); paintList(); }); chips.appendChild(b);
        });
      }
      function paintExt(ext, n) {
        var ok = ext && ext.connected && !ext.error, t = !ext || !ext.connected ? '⚪ 선생님 교실 알림 연동: 연결 안 됨 (폰 앱 교실 알림 카드에서 연결해야 선생님이 올린 공지가 와요)' : ext.error ? '🔴 교실 알림 연동 오류: ' + ext.error : '🟢 선생님 교실 알림 연동 중 · ' + (ext.className || '') + ' · 마지막 확인 ' + (ext.lastSync ? hm(ext.lastSync) : '-') + ' · 게시 중 외부 공지 ' + n + '개';
        if (ok) { var dg = ext.diag; if (dg && dg.dropped && dg.dropped.length) { extEl.className = 'ks-alext bad'; extEl.textContent = '⚠ 선생님 서버 공지 ' + dg.raw + '개 중 ' + dg.dropped.length + '개를 못 띄웠어요 — ' + dg.dropped.map(function (d) { return d.title + '(' + d.why + ')'; }).join(', '); } else if (dg && dg.msgs && dg.msgs.raw && dg.msgs.noBody === dg.msgs.raw) { extEl.className = 'ks-alext bad'; extEl.textContent = '⚠ 선생님 서버 호출 ' + dg.msgs.raw + '건이 왔지만 내용(body)이 없어 못 띄웠어요 — 서버가 보낸 항목: ' + dg.msgs.keys.join(', '); } else { extEl.className = 'ks-alext'; extEl.textContent = ''; } return; }   // 정상 연동일 땐 따로 표시하지 않음 (연결 안 됨·오류일 때만 안내)
        extEl.className = 'ks-alext bad'; extEl.textContent = t;
      }
      function refresh() { fetchAlertItems(function (it, ext, n) { paintExt(ext, n); items = it; alCount(items); if (!sel || !items.some(function (x) { return x.key === sel; })) { var f = items.filter(function (x) { return x.live; })[0] || items[0]; sel = f ? f.key : ''; } paintChips(); paintList(); detail(); }); }
      paintChips(); listEl.appendChild(el('div', 'ks-note', '불러오는 중…')); detail(); refresh();
      var iv = setInterval(refresh, 10000); cleanups.push(function () { clearInterval(iv); });
    }
    function openAlertLog() {
      var ov = el('div', 'ks-modal'), card = el('div', 'ks-mcard ks-logm'); card.appendChild(el('h2', null, '🔔 알림 기록')); var body = el('div', 'ks-logl'); body.appendChild(el('div', 'ks-note', '불러오는 중…')); card.appendChild(body);
      var close = el('button', 'ks-btn', '닫기'); close.type = 'button'; close.addEventListener('click', function () { ov.remove(); }); card.appendChild(close); ov.appendChild(card); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); root.appendChild(ov);
      var hdr = { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' };
      Promise.all([
        fetch('/api/kiosk/hist', { method: 'POST', headers: hdr, body: '{}', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { list: [] }; }).catch(function () { return { list: [] }; }),
        fetch('/api/ca/state', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
      ]).then(function (res) {
        var items = [];
        (res[0].list || []).forEach(function (h) { items.push({ at: h.at, icon: h.type === 'ann' ? '🚨' : '🔔', kind: h.type === 'ann' ? '긴급 방송' : '알림 방송', text: h.text, by: h.by, st: h.seenAt ? '칠판 표시됨 ✓' : '칠판 미확인' }); });
        var ca = res[1] || {};
        [].concat(ca.calls || [], ca.extCalls || []).forEach(function (c) { items.push({ at: c.created, icon: '📣', kind: '학생 호출' + (c.ext ? ' (외부)' : ''), text: String(c.body || '').replace(/\s*\n\s*/g, ' '), by: c.teacher_name || '', st: c.cancelled ? '취소됨' : c.acked ? '확인 완료 ✓' : '확인 전' }); });
        [].concat(ca.posts || [], ca.extPosts || []).forEach(function (p) { items.push({ at: p.created, icon: p.urgent ? '🚨' : '📌', kind: (p.urgent ? '긴급 ' : '') + '게시 공지' + (p.ext ? ' (외부)' : ''), text: p.title + (p.body ? ' · ' + String(p.body).replace(/\s*\n\s*/g, ' ') : ''), by: p.author || '', st: '' }); });
        items.sort(function (p, q) { return (q.at || 0) - (p.at || 0); });
        clear(body); if (!items.length) { body.appendChild(el('div', 'ks-note', '아직 받은 알림이 없어요')); return; }
        items.slice(0, 40).forEach(function (it) {
          var r = el('div', 'ks-logi'), d = new Date((it.at || 0) + 9 * 3600e3); var tm = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
          var h = el('div', 'ks-logh'); h.appendChild(el('b', null, it.icon + ' ' + it.kind)); h.appendChild(el('small', null, tm + (it.by ? ' · ' + it.by : '') + (it.st ? ' · ' + it.st : ''))); r.appendChild(h); r.appendChild(el('div', 'ks-logt', it.text)); r.addEventListener('click', function () { openFullText(it.icon + ' ' + it.kind, it.text, tm + (it.by ? ' · ' + it.by : '') + (it.st ? ' · ' + it.st : '')); }); body.appendChild(r);
        });
      });
    }
    var locked = false, lockEl = null, blackout = false, blackEl = null, rTimerEl = null, rTimerIv = 0;
    function closeOverlays() {
      if (window.Game26 && window.Game26.closeAll) window.Game26.closeAll();
      if (window.Board26 && window.Board26.close) window.Board26.close();
      [].forEach.call(root.querySelectorAll('.ks-modal,.ks-askov'), function (n) { try { n.remove(); } catch (e) {} });
    }
    function setLocked(on) {
      locked = !!on;
      if (lockEl) { lockEl.remove(); lockEl = null; }
      if (!locked) return;
      lockEl = el('div', 'ks-lock-ov');
      var pill = el('div', 'ks-lock-pill', '🔒 화면 잠김 (리모컨으로 해제)'), holdT = 0;
      pill.addEventListener('pointerdown', function () { holdT = setTimeout(function () { setLocked(false); }, 4000); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { pill.addEventListener(ev, function () { clearTimeout(holdT); }); });
      lockEl.appendChild(pill); document.body.appendChild(lockEl);
    }
    function setBlackout(on, txt) {
      blackout = !!on;
      if (blackEl) { blackEl.remove(); blackEl = null; }
      if (!blackout) return;
      blackEl = el('div', 'ks-blackout');
      blackEl.appendChild(el('div', 'ks-black-t', txt || '수업에 집중해 주세요'));
      blackEl.appendChild(el('div', 'ks-black-c', clockEl.textContent));
      document.body.appendChild(blackEl);
    }
    function setRemoteTimer(secs, label) {
      clearInterval(rTimerIv);
      if (rTimerEl) { rTimerEl.remove(); rTimerEl = null; }
      if (!secs || secs <= 0) return;
      var endAt = Date.now() + secs * 1000;
      rTimerEl = el('div', 'ks-rtimer');
      var lb = el('span', 'ks-rt-l', '⏱ ' + (label || '타이머')), tm = el('b', 'ks-rt-t', ''), xb = el('button', 'ks-rt-x', '✕');
      xb.type = 'button'; xb.addEventListener('click', function () { setRemoteTimer(0); });
      rTimerEl.appendChild(lb); rTimerEl.appendChild(tm); rTimerEl.appendChild(xb);
      document.body.appendChild(rTimerEl);
      function upd() {
        var rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        tm.textContent = pad(Math.floor(rem / 60)) + ':' + pad(rem % 60);
        if (rem <= 0) { clearInterval(rTimerIv); rTimerEl.classList.add('done'); chime(); }
      }
      upd(); rTimerIv = setInterval(upd, 500);
    }
    function runCmd(c) {
      var a = c.args || {};
      if (c.cmd === 'exitall') { closeOverlays(); setBlackout(false); showAlert(''); }
      else if (c.cmd === 'mode' && a.m) {
        closeOverlays();
        if (a.m === 'board') { setMode('board', true); return; }
        if (a.m === 'game') { if (a.g && window.Game26 && window.Game26[a.g]) window.Game26[a.g]({ onExit: function () { paintDock(); } }); else setMode('game', true); return; }
        if (a.m === 'jongrye' && (a.view === 'jo' || a.view === 'jong')) { jView = a.view; setMode('jongrye', true); }
        else if (a.m !== mode) setMode(a.m, true);
      }
      else if (c.cmd === 'seat') { closeOverlays(); if (mode !== 'seat') setMode('seat', true); var S = KAPI.seat; if (S && S[a.action]) S[a.action](); }
      else if (c.cmd === 'pick') { closeOverlays(); if (mode !== 'pick') setMode('pick', true); if (KAPI.pick) (a.action === 'reset' ? KAPI.pick.reset : KAPI.pick.go)(); }
      else if (c.cmd === 'group') { closeOverlays(); if (mode !== 'group') setMode('group', true); if (KAPI.group) KAPI.group.set(a.n); }
      else if (c.cmd === 'lock') { if (a.on) closeOverlays(); setLocked(!!a.on); }
      else if (c.cmd === 'blackout') { if (a.on) closeOverlays(); setBlackout(!!a.on, a.text); }
      else if (c.cmd === 'timer') setRemoteTimer(parseInt(a.secs, 10) || 0, a.label || '');
      else if (c.cmd === 'tts' && a.text) { if (!(window.AndroidApp && window.AndroidApp.speak)) { chime(); speakWeb(String(a.text).slice(0, 3000), a.rate || 1.0); } }
      else if (c.cmd === 'ttsstop') stopSpeakWeb();
      else if (c.cmd === 'theme' && a.theme) applyTheme(a.theme);
      else if (c.cmd === 'annclear') annClose(0);
      else if (c.cmd === 'banner') showAlert(a.text ? String(a.text).slice(0, 120) : '');
      else if (c.cmd === 'cleansync') { if (mode === 'clean') pullLog(); else api('GET').then(function (j) { if (j && j.logs) CL = j.logs[j.today] || {}; }).catch(function () {}); }
      else if (c.cmd === 'jongryesync') { if (dictOn || jrPending) return; JR = a.rec || null; D.jongrye = JR; if (mode === 'jongrye') paintJrNote(true); paintSum(); }
      else if (c.cmd === 'outsync') { if (outBox) pullOut(); }
      else if (c.cmd === 'casync') { caPull(true); }
      else if (c.cmd === 'chime') chime();
      else if (c.cmd === 'reload') location.reload();
    }
    // ---------- 교실 알림 (전체 화면 오버레이 팝업 · 학생 호출 & 게시 공지) ----------
    var jpostBox = null;
    function paintJPosts() {   // 종례 화면: 지금 게시 중인 공지(교실 알림 게시 공지, 외부 연동 포함)를 한눈에
      if (!jpostBox) return; clear(jpostBox);
      var posts = caItems.filter(function (x) { return x.t === 'post'; }); if (!posts.length) { jpostBox.style.display = 'none'; return; } jpostBox.style.display = '';
      jpostBox.appendChild(el('div', 'ks-pasth', '📌 게시 공지'));
      posts.forEach(function (p) {
        var c = el('div', 'ks-jpost' + (p.urgent ? ' urgent' : '')); c.appendChild(el('b', 'ks-jpt', (p.urgent ? '🚨 ' : '') + p.title));
        if (p.body) c.appendChild(el('div', 'ks-jpb', p.body));
        var meta = (p.author ? p.author + ' · ' : '') + (p.expires ? hm(p.expires) + '까지' : ''); if (meta) c.appendChild(el('small', null, meta));
        c.appendChild(el('em', 'ks-jmore', (p.photos && p.photos.length ? '📷 ' + p.photos.length + '장 · ' : '') + '눌러서 자세히 ›')); c.addEventListener('click', function () { var ix = caItems.indexOf(p); if (ix < 0) return; caIdx = ix; renderCAOverlay(); }); jpostBox.appendChild(c);
      });
    }
    var caItems = [], caIdx = 0, caOv = null, caSeen = {}, caDismissed = {}, caExtInfo = null, caPhotoUrl = null;
    try { caSeen = JSON.parse(load('ks_ca_seen') || '{}') || {}; } catch (e) { caSeen = {}; }   // 한 번 뜬 공지·호출은 새로고침해도 다시 팝업으로 뜨지 않음
    function caSaveSeen() { var now = Date.now(); Object.keys(caSeen).forEach(function (k) { if (now - (caSeen[k] || 0) > 14 * 86400e3) delete caSeen[k]; }); store('ks_ca_seen', JSON.stringify(caSeen)); }
    function callTone() {
      try { var C = window.AudioContext || window.webkitAudioContext, a = new C(); [[784, 0], [1046, 0.2], [1318, 0.4]].forEach(function (n) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = n[0]; o.connect(g); g.connect(a.destination); var t = a.currentTime + n[1]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.start(t); o.stop(t + 0.75); }); } catch (e) {}
    }
    function caSig(it) { return it.t + ':' + it.id + ':' + (it.created || 0) + ':' + (it.title || '') + ':' + (it.body || ''); }
    function closeCAOverlay() {
      if (caPhotoUrl) { try { URL.revokeObjectURL(caPhotoUrl); } catch (e) {} caPhotoUrl = null; }
      if (caOv) { caOv.remove(); caOv = null; }
    }
    function paintCABadge() {
      if (!caItems.length) { caBadgeEl.style.display = 'none'; return; }
      caBadgeEl.style.display = '';
      var hasUrgent = caItems.some(function (x) { return x.t === 'call' || x.urgent; });
      caBadgeEl.classList.toggle('hot', hasUrgent);
      caBadgeEl.textContent = '교실 알림 ' + caItems.length + '건';
    }
    caBadgeEl.addEventListener('click', function () { if (caItems.length) { caIdx = 0; renderCAOverlay(); } });
    function renderCAOverlay() {
      if (!caItems.length) { closeCAOverlay(); return; }
      if (caIdx >= caItems.length) caIdx = 0;
      if (caIdx < 0) caIdx = caItems.length - 1;
      var it = caItems[caIdx];
      if (!caOv) { caOv = el('div', 'ks-ca-ov'); root.appendChild(caOv); }
      if (caPhotoUrl) { try { URL.revokeObjectURL(caPhotoUrl); } catch (e) {} caPhotoUrl = null; }
      clear(caOv);
      var card = el('div', 'ks-ca-card' + (it.t === 'call' ? ' call' : it.urgent ? ' urgent' : ''));
      var top = el('div', 'ks-ca-top');
      var badges = el('div', 'ks-ca-badges');
      badges.appendChild(el('span', 'ks-ca-badge' + (it.t === 'call' ? ' call' : it.urgent ? ' urgent' : ''), it.t === 'call' ? '학생 호출' : it.urgent ? '긴급 · 게시 공지' : '게시 공지'));
      if (it.ext) badges.appendChild(el('span', 'ks-ca-ext', '외부 연동'));
      top.appendChild(badges);
      var nav = el('div', 'ks-ca-nav');
      if (caItems.length > 1) {
        var prev = el('button', 'ks-btn', '◀'); prev.type = 'button'; prev.addEventListener('click', function () { caIdx--; renderCAOverlay(); });
        var cnt = el('span', 'ks-ca-cnt', (caIdx + 1) + ' / ' + caItems.length);
        var next = el('button', 'ks-btn', '▶'); next.type = 'button'; next.addEventListener('click', function () { caIdx++; renderCAOverlay(); });
        nav.appendChild(prev); nav.appendChild(cnt); nav.appendChild(next);
      }
      var act = el('button', 'ks-btn big', it.t === 'call' ? '확인 완료' : '잠시 닫기'); act.type = 'button';
      act.addEventListener('click', function () {
        if (it.t === 'call') {
          caItems = caItems.filter(function (x) { return x.id !== it.id; });
          paintCABadge();
          fetch('/api/ca/call', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify({ action: 'ack', id: it.id }) }).catch(function () {});
          if (caItems.length) renderCAOverlay(); else closeCAOverlay();
        } else {
          caDismissed[caSig(it)] = 1;
          closeCAOverlay();
        }
      });
      nav.appendChild(act); top.appendChild(nav); card.appendChild(top);
      var body = el('div', 'ks-ca-body');
      if (it.t === 'call') {
        body.appendChild(el('div', 'ks-ca-calltxt', it.body));
        var cm = new Date(it.created + 9 * 3600e3);
        body.appendChild(el('div', 'ks-ca-meta', (it.teacher_name || '선생님') + ' 선생님 · ' + pad(cm.getUTCHours()) + ':' + pad(cm.getUTCMinutes()) + ' 호출'));
      } else {
        body.appendChild(el('div', 'ks-ca-title', it.title));
        var expD = new Date((it.expires || Date.now()) + 9 * 3600e3);
        body.appendChild(el('div', 'ks-ca-meta', (it.author || '선생님') + ' · ' + (expD.getUTCMonth() + 1) + '/' + expD.getUTCDate() + ' ' + pad(expD.getUTCHours()) + ':' + pad(expD.getUTCMinutes()) + '까지'));
        if (it.body) body.appendChild(el('div', 'ks-ca-text', it.body));
        if (it.photo_url || it.link || (it.photos && it.photos.length)) {
          var media = el('div', 'ks-ca-media');
          if (it.photos && it.photos.length) media.appendChild(galleryNode(it.photos));
          if (it.photo_url) {
            var img = el('img', 'ks-ca-photo'); img.alt = '공지 첨부 사진';
            if (it.photo_url.indexOf('/api/') === 0) {
              fetch(it.photo_url, { headers: { authorization: 'Bearer ' + tok() } }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (!b || !img.isConnected) return; caPhotoUrl = URL.createObjectURL(b); img.src = caPhotoUrl; }).catch(function () {});
            } else img.src = it.photo_url;
            media.appendChild(img);
          }
          if (it.link) {
            var qbox = el('div', 'ks-ca-qr');
            var qimg = el('img'); qimg.alt = '안내 링크 QR'; qimg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(it.link);
            qimg.addEventListener('error', function () { qimg.style.display = 'none'; });
            qbox.appendChild(qimg);
            var hostTxt = it.link; try { hostTxt = new URL(it.link).hostname; } catch (e) {}
            qbox.appendChild(el('b', null, '휴대폰으로 QR 스캔'));
            qbox.appendChild(el('small', null, hostTxt));
            media.appendChild(qbox);
          }
          body.appendChild(media);
        }
      }
      card.appendChild(body); caOv.appendChild(card);
    }
    var caBusy = false, lastCaSig = '';
    function caPull(force) {
      if (!force && (document.hidden || gameBusy())) return;
      if (caBusy) return; caBusy = true;
      fetch('/api/ca/state?sync=1' + (force ? '&force=1' : ''), { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          caBusy = false; if (!j) return;
          caExtInfo = j.ext || null;
          var calls = [].concat(j.calls || [], j.extCalls || []).filter(function (c) { return !c.acked && !c.cancelled; }).map(function (c) { return { t: 'call', id: c.id, body: c.body, teacher_name: c.teacher_name, created: c.created, ext: !!c.ext, sound: true }; });
          var posts = [].concat(j.posts || [], j.extPosts || []).map(function (p) { return { t: 'post', id: p.id, title: p.title, body: p.body, author: p.author, urgent: !!p.urgent, sound: p.sound !== false, expires: p.expires, link: p.link, photo_url: p.photo_url, photos: p.photos || [], created: p.created, ext: !!p.ext }; });
          caItems = calls.concat(posts);
          var cSig = caItems.map(caSig).join('|');
          if (cSig !== lastCaSig) { lastCaSig = cSig; paintCABadge(); paintJPosts(); }
          var newIdx = -1, wantSound = false, seenChanged = false;
          caItems.forEach(function (it, idx) {
            var sg = caSig(it);
            if (!caSeen[sg]) { caSeen[sg] = Date.now(); seenChanged = true; if (newIdx < 0 && !caDismissed[sg]) newIdx = idx; if (it.sound !== false) wantSound = true; }
          });
          if (seenChanged) caSaveSeen();
          if (newIdx >= 0) {
            caIdx = newIdx; renderCAOverlay(); if (wantSound) callTone();
            var topIt = caItems[newIdx];
            var tickText = topIt.t === 'call'
              ? topIt.body.replace(/\s*\n\s*/g, ' ')
              : (topIt.urgent ? '[긴급] ' : '') + topIt.title + (topIt.body ? ' · ' + topIt.body.replace(/\s*\n\s*/g, ' ') : '');
            ntcShow({ id: 'ca-' + topIt.t + '-' + topIt.id + '-' + (topIt.created || 0), text: tickText, secs: 120, tts: false });
          }
          else if (caOv && !caItems.length) closeCAOverlay();
        }).catch(function () { caBusy = false; });
    }
    setInterval(function () { caPull(false); }, 5000);
    var rSince = null, rBusy = false, bellSeen = load('ks_bell') || '';
    function remoteState() {
      var st = {
        mode: mode, at: Date.now(), alert: alertText, annSeen: annSeen, annOpen: !!annEl, ntcSeen: ntcSeen,
        activeGame: (window.Game26 && window.Game26.active) ? window.Game26.active() : '',
        boardOpen: (window.Board26 && window.Board26.active) ? window.Board26.active() : false,
        locked: locked, blackout: blackout, theme: theme
      };
      try { Object.keys(KAPI).forEach(function (k) { st[k] = KAPI[k].state(); }); } catch (e) {}
      if (mode === 'clean') { var all = {}; chips.forEach(function (b) { all[b.dataset.name] = !!CL[b.dataset.name]; }); st.clean = all; }
      return st;
    }
    function rpoll() {
      var hr = kst().getUTCHours(), delay = document.hidden ? 12000 : gameBusy() ? 4000 : mode === 'jongrye' ? (lite ? 1500 : 800) : (hr >= 7 && hr < 22 ? 3000 : 15000);
      if (!rBusy) { rBusy = true;
        fetch('/api/kiosk/poll', { method: 'POST', headers: { authorization: 'Bearer ' + tok(), 'content-type': 'application/json' }, body: JSON.stringify({ since: rSince, state: remoteState() }), cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { rBusy = false; if (!j) return; rSince = j.last; annSync(j.ann); ntcSync(j.ntc); if (j.bell && j.bell.sig && j.bell.sig !== bellSeen) { bellSeen = j.bell.sig; store('ks_bell', bellSeen); ntcShow({ id: 'bell-' + j.bell.sig, text: j.bell.text, secs: j.bell.secs || 110, tts: false, badge: '⏰ 수업 예고' }); } (j.cmds || []).forEach(function (c) { try { runCmd(c); } catch (e) {} }); }).catch(function () { rBusy = false; });
      }
      setTimeout(rpoll, delay);
    }

    // ---------- 데이터 새로 고침 · 화면 켜짐 유지 ----------
    var wakeLock = null;
    function keepAwake() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; w.addEventListener('release', function () { wakeLock = null; }); }).catch(function () {}); } catch (e) {} }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !wakeLock) keepAwake(); });
    function refresh() { fetch('/api/data', { headers: { authorization: 'Bearer ' + tok() }, cache: 'no-store' }).then(function (r) { if (r.status === 401) { store('tok26', null); location.reload(); return null; } return r.ok ? r.json() : null; }).then(function (d) { if (d && d.me) { D = d; if (mode === 'today') { paintToday(true); } } }).catch(function () {}); }
    setInterval(tick, 1000); setInterval(refresh, 5 * 60 * 1000); keepAwake();
    document.body.appendChild(root);
    var startMode = 'today', hm0 = /^#k-(\w+)/.exec(location.hash || ''); try { var sm = JSON.parse(load('ks_mode') || 'null'); if (hm0) sm = { m: hm0[1], v: sm && sm.v, at: Date.now() }; /* 주소에 #k-화면이 있으면 우선 */ if (sm && sm.m && Date.now() - sm.at < 12 * 3600e3 && MODES.some(function (x) { return x[0] === sm.m && x[0] !== 'board' && x[0] !== 'game'; })) { startMode = sm.m; if (sm.v === 'jo' || sm.v === 'jong') jView = sm.v; } } catch (e) {}
    setMode(startMode); tick(); setTimeout(rpoll, 1500); setTimeout(function () { caPull(false); }, 900);
  }
  window.Kiosk26 = { start: start };
})();
