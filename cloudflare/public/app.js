// 2-6 알림장 웹앱 v1 — 정적 사이트 (GitHub Pages). 데이터는 data.json 만 고치면 됨.
(function () {
  'use strict';

  // ---------- 첫 진입 스플래시 ----------
  (function () {
    var sp = document.getElementById('splash'); if (!sp) return;
    var seen = false; try { seen = !!sessionStorage.getItem('splash26'); sessionStorage.setItem('splash26', '1'); } catch (e) {}
    if (seen || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { sp.remove(); return; }
    sp.addEventListener('animationend', function (e) { if (e.animationName === 'splashOut') sp.remove(); });
    setTimeout(function () { if (sp.parentNode) sp.remove(); }, 2500);
  })();

  // ---------- helpers ----------
  function logoSvg() {   // 알림장 로고 (index.html 의 #lg-mark 심볼 재사용)
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    s.setAttribute('class', 'logo'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#lg-mark'); s.appendChild(u); return s;
  }
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function head(eyebrow, title) { return h('div', { class: 'card-h' }, [h('div', { class: 'eyebrow', text: eyebrow }), h('h2', { text: title })]); }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  var reduceMotion = function () {
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  // ---------- 모션 헬퍼: 슬라이딩 필 인디케이터 & 부드러운 아코디언 ----------
  var trackedPills = [];
  function syncPill(box, activeBtn) {
    if (!box || !activeBtn) return;
    var apply = function () {
      var w = activeBtn.offsetWidth, h2 = activeBtn.offsetHeight;
      if (!w || !h2) return;
      box.style.setProperty('--pill-x', activeBtn.offsetLeft + 'px');
      box.style.setProperty('--pill-y', activeBtn.offsetTop + 'px');
      box.style.setProperty('--pill-w', w + 'px');
      box.style.setProperty('--pill-h', h2 + 'px');
      box.setAttribute('data-pill', 'ready');
    };
    apply();
    requestAnimationFrame(apply);
  }
  function registerPill(box, getActive) {
    if (!box) return;
    trackedPills = trackedPills.filter(function (item) { return item.box !== box; });
    trackedPills.push({ box: box, getActive: getActive });
    syncPill(box, getActive());
  }
  function refreshAllPills() {
    trackedPills = trackedPills.filter(function (item) { return document.body.contains(item.box); });
    trackedPills.forEach(function (item) {
      var act = item.getActive();
      if (act) syncPill(item.box, act);
    });
  }
  window.addEventListener('resize', function () { requestAnimationFrame(refreshAllPills); }, { passive: true });

  function enhanceDetails(det) {
    if (!det) return det;
    var sum = det.querySelector('summary');
    if (!sum) return det;
    var anim = null;
    sum.addEventListener('click', function (e) {
      if (reduceMotion() || !det.animate) return;
      e.preventDefault();
      if (anim) { anim.cancel(); anim = null; }
      var startH = det.offsetHeight;
      if (det.open) {
        var endH = sum.offsetHeight + 4;
        det.style.overflow = 'hidden';
        anim = det.animate(
          [{ height: startH + 'px', opacity: 1 }, { height: endH + 'px', opacity: 0.92 }],
          { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        anim.onfinish = function () {
          det.removeAttribute('open');
          det.dispatchEvent(new Event('toggle'));
          det.style.height = '';
          det.style.overflow = '';
          anim = null;
        };
        anim.oncancel = function () { det.style.height = ''; det.style.overflow = ''; };
      } else {
        det.setAttribute('open', '');
        det.dispatchEvent(new Event('toggle'));
        var fullH = det.offsetHeight;
        det.style.overflow = 'hidden';
        anim = det.animate(
          [{ height: startH + 'px', opacity: 0.92 }, { height: fullH + 'px', opacity: 1 }],
          { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        anim.onfinish = function () {
          det.style.height = '';
          det.style.overflow = '';
          anim = null;
        };
        anim.oncancel = function () { det.style.height = ''; det.style.overflow = ''; };
      }
    });
    return det;
  }

  function animateSwap(el, dir) {
    if (!el || reduceMotion() || !el.animate) return;
    var dx = dir === 'left' ? -16 : dir === 'right' ? 16 : 0;
    var dy = dx === 0 ? 8 : 0;
    el.animate(
      [{ opacity: 0, transform: 'translate3d(' + dx + 'px,' + dy + 'px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  // "오늘"은 항상 한국 날짜 기준 (자정 00:00 KST)
  function todayKST() {
    var parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
    return Date.UTC(+parts[0], +parts[1] - 1, +parts[2]);
  }
  function toUTC(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(iso, base) { return Math.round((toUTC(iso) - base) / 86400000); }
  function fmt(iso) { var d = new Date(toUTC(iso)); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '(' + DOW[d.getUTCDay()] + ')'; }

  var TODAY = todayKST();
  var DATA = null;

  // ---------- tabs ----------
  var tabBox = document.querySelector('.tabs');
  var nsSegBox = document.getElementById('ns-seg');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var TAB_ORDER = ['teacher', 'home', 'today', 'exam', 'cheer', 'prep', 'naesin', 'me', 'admin', 'more'];
  var curTab = 'home', BOOTED = false;
  var nsSub = 'main';
  function applyNsSub(dir) {
    var g = document.getElementById('panel-grade'), m = document.getElementById('ns-main');
    if (g) g.hidden = nsSub !== 'grade'; if (m) m.hidden = nsSub !== 'main';
    var actBtn = null;
    Array.prototype.forEach.call(document.querySelectorAll('#ns-seg .seg-b'), function (b) {
      var on = b.getAttribute('data-sub') === nsSub;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) actBtn = b;
    });
    if (nsSegBox && actBtn) syncPill(nsSegBox, actBtn);
    if (dir) animateSwap(nsSub === 'grade' ? g : m, dir);
  }
  function selectTab(name) {
    if (name === 'prep' || name === 'exam') name = 'home';   // 기말고사 끝 — 기말고사·시험 대비 탭은 치움(예전 주소는 홈으로)
    if (name === 'grade') { nsSub = 'grade'; name = 'naesin'; }   // 등급컷은 내신 탭 안의 하위 페이지
    var prevIdx = TAB_ORDER.indexOf(curTab);
    var nextIdx = TAB_ORDER.indexOf(name);
    var dir = prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx ? (nextIdx > prevIdx ? 'right' : 'left') : '';
    curTab = name; document.body.setAttribute('data-tab', name);
    var activeBtn = null;
    tabs.forEach(function (t) {
      var tName = t.getAttribute('data-tab');
      var on = tName === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) activeBtn = t;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (panel) {
      var on = panel.id === 'panel-' + name;
      if (on) {
        var wasHidden = panel.hidden;
        panel.hidden = false;
        if (wasHidden && BOOTED) animateSwap(panel, dir);
      } else {
        panel.hidden = true;
        panel.removeAttribute('data-dir');
      }
    });
    if (activeBtn) {
      syncPill(tabBox, activeBtn);
      if (activeBtn.scrollIntoView && !reduceMotion()) {
        try { activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    } else if (tabBox) tabBox.removeAttribute('data-pill');
    var whoBtn = document.getElementById('who');
    if (whoBtn) whoBtn.classList.toggle('active', name === 'me');
    if (name === 'home' && DATA && DATA.me && DATA.me.role !== 'teacher') renderHome();   // 내신·선택과목 등 바뀐 값이 홈에도 바로 반영되게
    if (name === 'naesin') { applyNsSub(''); if (nsSub === 'grade') loadGrade(); else renderNaesin(); }
    if (name === 'me') renderMe();
    if (name === 'admin') renderAdmin();
    requestAnimationFrame(refreshAllPills);
    try { history.replaceState(null, '', '#' + (name === 'naesin' && nsSub === 'grade' ? 'grade' : name)); localStorage.setItem('tab26', JSON.stringify({ t: name === 'naesin' && nsSub === 'grade' ? 'grade' : name, at: Date.now() })); } catch (e) {}
  }
  Array.prototype.forEach.call(document.querySelectorAll('#ns-seg .seg-b'), function (b) {
    b.addEventListener('click', function () {
      var nextSub = b.getAttribute('data-sub');
      var dir = nextSub !== nsSub ? (nextSub === 'grade' ? 'right' : 'left') : '';
      nsSub = nextSub;
      applyNsSub(dir);
      if (nsSub === 'grade') loadGrade(); else renderNaesin();
      requestAnimationFrame(refreshAllPills);
    });
  });
  tabs.forEach(function (t) { t.addEventListener('click', function () { selectTab(t.getAttribute('data-tab')); }); });
  registerPill(tabBox, function () { return document.querySelector('.tab[aria-selected="true"]'); });
  if (nsSegBox) registerPill(nsSegBox, function () { return nsSegBox.querySelector('.seg-b[aria-pressed="true"]'); });

  function setWho(text) {
    var w = document.getElementById('who'), wt = document.getElementById('whoTxt');
    if (wt) wt.textContent = text; else if (w) w.textContent = text;
  }
  (function () {
    var w = document.getElementById('who');
    if (w) w.addEventListener('click', function () {
      if (DATA && DATA.me && DATA.me.role !== 'teacher') { selectTab('me'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
  })();
  document.getElementById('logoutBtn').addEventListener('click', function () { store('tok26', null); store('gk26', null); store('pwlen26', null); store('gcscore26', null); store('pref26', null); store('tab26', null); location.hash = ''; location.reload(); });

  // ---------- 테마 ----------
  (function () {
    var btn = document.getElementById('themeBtn'), root = document.documentElement;
    function apply(t) { if (t) root.setAttribute('data-theme', t); else root.removeAttribute('data-theme'); }
    try { apply(localStorage.getItem('theme26')); } catch (e) {}
    btn.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      var t = dark ? 'light' : 'dark', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var commit = function () { apply(t); try { localStorage.setItem('theme26', t); } catch (e) {} };
      if (document.startViewTransition && !reduce) document.startViewTransition(commit);
      else commit();
    });
  })();

  // ---------- 행사: 내 분야 / 참여자 보기 / 링크 / 공고 ----------
  function trackRow(t, meName) {
    var cls = { '물리': 'phys', '의생명': 'bio', '화학': 'chem' }[t.name] || 'phys';
    return h('div', { class: 'track' }, [h('span', { class: 'chip ' + cls, text: t.name }),
      h('div', null, [h('div', { text: t.topic || '' }),
        h('div', { class: 'names' }, t.members.map(function (m, i) { return h('span', { class: m === meName ? 'hl' : '' }, [m + (i < t.members.length - 1 ? ' ' : '')]); }))])]);
  }
  function participantsBlock(e) {
    var me = DATA.me.name, mine = e.tracks.filter(function (t) { return t.members.indexOf(me) >= 0; });
    var total = e.tracks.reduce(function (s, t) { return s + t.members.length; }, 0);
    var wrap = h('div', { class: 'part' });
    var mineBox = h('div', { class: 'tracks' });
    if (mine.length) { mineBox.appendChild(h('div', { class: 'part-l', text: '내 분야' })); mine.forEach(function (t) { mineBox.appendChild(trackRow(t, me)); }); }
    else mineBox.appendChild(h('div', { class: 'note-sm', text: '이 행사는 내가 참여하는 행사가 아니에요.' }));
    var all = h('div', { class: 'tracks' }); all.hidden = true;
    e.tracks.forEach(function (t) { all.appendChild(trackRow(t, me)); });
    var btn = h('button', { class: 'linkbtn part-btn', type: 'button', text: '참여자 보기 (' + total + '명) ▾' });
    btn.addEventListener('click', function () {
      var showAll = all.hidden;
      all.hidden = !showAll; mineBox.hidden = showAll;
      btn.textContent = all.hidden ? '참여자 보기 (' + total + '명) ▾' : '참여자 접기 ▴';
      animateSwap(showAll ? all : mineBox, '');
    });
    wrap.appendChild(mineBox); wrap.appendChild(btn); wrap.appendChild(all);
    return wrap;
  }
  function infoBlock(info) {
    return enhanceDetails(h('details', { class: 'gc-more evinfo' }, [h('summary', { text: '공고 자세히 보기' }),
      h('div', { class: 'evinfo-t', text: info.title || '' })].concat(info.sections.map(function (s) {
      return h('div', { class: 'evinfo-s' }, [h('b', { text: s.t }), h('ul', null, s.items.map(function (x) { return h('li', { text: x }); }))]);
    }))));
  }
  function evExtras(e) {
    var out = [];
    if (e.tracks) out.push(participantsBlock(e));
    if (e.link) out.push(h('a', { class: 'btn evlink', href: e.link.url, target: '_blank', rel: 'noopener', text: (e.link.label || '열기') + ' ↗' }));
    if (e.info) out.push(infoBlock(e.info));
    return out;
  }

  function isCheckable(e) {
    return !!(e && !e.calOnly && (e.link || e.check || /제출|신청|수요조사|설문|구글\s*폼/.test(e.title || '')));
  }
  function doneKey(e) { return (e.date ? 'ev:' + e.date + '|' : 'nt:') + (e.title || ''); }
  function isDone(e) { var d = prefLoad().done; return !!(d && d[doneKey(e)]); }
  function syncDoneUI() {
    var d = prefLoad().done || {};
    Array.prototype.forEach.call(document.querySelectorAll('.ev[data-done-key]'), function (row) {
      var on = !!d[row.getAttribute('data-done-key')];
      row.classList.toggle('is-done', on);
      var lbl = row.querySelector('.ev-check');
      if (lbl) {
        lbl.classList.toggle('on', on);
        var cb = lbl.querySelector('input'); if (cb) cb.checked = on;
        var sp = lbl.querySelector('span'); if (sp) sp.textContent = on ? '제출·완료함' : '완료 체크';
      }
    });
  }
  function doneCheck(e, row) {
    if (!isCheckable(e) || (DATA && DATA.me && DATA.me.role === 'teacher')) return null;
    var k = doneKey(e), on = isDone(e);
    if (row) { row.setAttribute('data-done-key', k); row.classList.toggle('is-done', on); }
    var cb = h('input', { type: 'checkbox' }); cb.checked = on;
    var txt = h('span', { text: on ? '제출·완료함' : '완료 체크' });
    var lbl = h('label', { class: 'ev-check' + (on ? ' on' : '') }, [cb, txt]);
    if (PREVIEW) cb.disabled = true;
    cb.addEventListener('change', function () {
      var p = prefLoad(); p.done = Object.assign({}, p.done || {});
      if (cb.checked) p.done[k] = 1; else delete p.done[k];
      prefSave(p);
      syncDoneUI();
    });
    return lbl;
  }

  function noticesCard() {
    var ns = DATA.notices || []; if (!ns.length) return null;
    return h('div', { class: 'card notice-card' }, [head('NOTICE', '공지'), h('div', { class: 'card-b' }, ns.map(function (n) {
      var main = h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title', text: n.title }), n.text ? h('div', { class: 'ev-sub', text: n.text }) : null].concat(evExtras(n)));
      var row = h('div', { class: 'ev' }, [main]);
      var ck = doneCheck(n, row); if (ck) main.appendChild(ck);
      return row;
    }))]);
  }

  // ---------- 주간 시간표 · 선택과목 반(A~E) ----------
  var weeklyBox = null;
  function myBlocks() { var b = prefLoad().blocks || {}, mine = myElectives(), out = {}; Object.keys(b).forEach(function (n) { if (mine.indexOf(n) >= 0) out[b[n]] = n; }); return out; }   // 글자 → 과목
  function blocksAssigned() { return Object.keys(myBlocks()).length; }
  function wCell(c) {
    if (!c) return { cls: 'k-self', kids: [] };
    if (c.k === 'block') {
      var sub = myBlocks()[c.b];
      return sub ? { cls: 'k-elective', kids: [h('b', { text: sub }), h('small', { text: c.b + '반' })] }
                 : { cls: 'k-block', kids: [h('b', { text: c.b }), h('small', { text: '선택' })] };
    }
    return { cls: 'k-' + c.k, kids: [h('b', { text: c.t })].concat(c.who ? [h('small', { text: c.who })] : []) };
  }
  function hmS(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function daySchedApp() {   // 오늘 일정 안내에 시간표(1교시 · 08:30~09:10, 점심·청소 …)가 있으면 그날의 특별 일과로 사용
    var iso = isoToday(), evs = (DATA.events || []).filter(function (e) { return e.info && e.date && e.date <= iso && iso <= (e.end || e.date); }), T = function (h2, m2) { return +h2 * 60 + +m2; };
    for (var i = 0; i < evs.length; i++) {
      var rows = [], seen = {}, lunch = null, clean = null, jong = null;
      (evs[i].info.sections || []).forEach(function (sec) { (sec.items || []).forEach(function (t) {
        var m1 = /(\d)교시\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t), m3 = /^점심\s*·\s*(\d{1,2}):(\d{2})(?:\s*[~∼\-–]\s*(\d{1,2}):(\d{2}))?/.exec(t), m4 = /^청소\s*·\s*(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(\d{1,2}):(\d{2})/.exec(t), m2 = /^종례\s*·\s*(\d{1,2}):(\d{2})\s*이후/.exec(t);
        if (m1 && !seen[m1[1]]) { seen[m1[1]] = 1; rows.push({ n: +m1[1], s: T(m1[2], m1[3]), e: T(m1[4], m1[5]) }); }
        if (m3 && !lunch) lunch = { s: T(m3[1], m3[2]), e: m3[3] ? T(m3[3], m3[4]) : null };
        if (m4 && !clean) clean = { s: T(m4[1], m4[2]), e: T(m4[3], m4[4]) };
        if (m2 && jong == null) jong = T(m2[1], m2[2]);
      }); });
      if (rows.length >= 2) { rows.sort(function (a, b) { return a.s - b.s; }); if (lunch && lunch.e == null) lunch.e = clean ? clean.s : jong != null ? jong : lunch.s + 60; return { rows: rows, lunch: lunch, clean: clean, jong: jong, title: evs[i].title }; }
    }
    return null;
  }
  function nowPeriod() {   // 지금 몇 교시인지 (KST) — 주간 시간표 행 번호(오늘 특별 일과가 있으면 그 시각 기준)
    var t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':');
    var m = (+t[0]) * 60 + (+t[1]), W = DATA.weekly, cur = -1;
    var ds = daySchedApp();
    if (ds) { var last = ds.rows[ds.rows.length - 1], cn = -1; ds.rows.forEach(function (p) { if (m >= p.s) cn = p.n; }); if (m >= last.e) return -1; W.rows.forEach(function (r, i) { if (r.n === cn) cur = i; }); return cur; }
    W.rows.forEach(function (r, i) { var s = r.time.split(':'); if (m >= (+s[0]) * 60 + (+s[1])) cur = i; });
    return m >= 16 * 60 + 10 ? -1 : cur;
  }
  function todayDow() { var d = new Date(TODAY).getUTCDay(); return d >= 1 && d <= 5 ? d - 1 : -1; }   // 월0..금4
  function fillWeekly(box) {
    clear(box); var W = DATA.weekly; if (!W) return;
    var dow = todayDow(), np = dow >= 0 ? nowPeriod() : -1, unset = blocksAssigned() < 5;
    var thead = h('tr', null, [h('th', { text: '' })].concat(W.days.map(function (d, i) { return h('th', { class: i === dow ? 'today' : '', text: d }); })));
    var rows = W.rows.map(function (r, ri) {
      var tr = h('tr', null, [h('th', null, [r.n + '교시', h('small', { text: r.time })])]);
      r.cells.forEach(function (c, di) { var x = wCell(c); tr.appendChild(h('td', { class: x.cls + (di === dow ? ' today' : '') + (di === dow && ri === np ? ' now' : '') }, x.kids)); });
      return tr;
    });
    var body = [];
    if (unset && !PREVIEW) {
      var go = h('button', { class: 'nudge notice-b', type: 'button' }, [h('b', { text: '🅰 내 선택과목 반(A~E)을 정해 주세요' }), h('small', { text: (myElectives().length < 5 ? '선택과목을 고른 뒤 ' : '') + '정하면 A~E 칸이 내 과목으로 바뀌어요 →' })]);
      go.addEventListener('click', function () { goTab('me'); });
      body.push(go);
    }
    body.push(h('div', { class: 'tt-wrap' }, [h('table', { class: 'tt wk' }, [h('thead', null, [thead]), h('tbody', null, rows)])]));
    body.push(h('div', { class: 'legend' }, [
      h('span', { class: 'lg' }, [h('i', { style: 'background:var(--blue-t)' }), '공통 수업']),
      h('span', { class: 'lg' }, [h('i', { style: 'background:var(--green-t)' }), '내 선택과목']),
      h('span', { class: 'lg' }, [h('i', { style: 'border:1.5px dashed var(--mute)' }), '선택(반 미정)'])]));
    if (W.note) body.push(h('div', { class: 'note-sm', text: W.note }));
    box.appendChild(h('div', { class: 'card-b' }, body));
  }
  function buildWeeklyCard() {
    var card = h('div', { class: 'card' }, [head('WEEKLY', '주간 시간표')]);
    var box = h('div'); card.appendChild(box); weeklyBox = box; fillWeekly(box); return card;
  }
  function refreshWeekly() { if (weeklyBox && weeklyBox.parentNode) fillWeekly(weeklyBox); }
  // 일과표(주간 시간표)를 사진으로 저장/공유
  function saveWeeklyImage() {
    var W = DATA.weekly, me = DATA.me, dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var Wd = 1080, pad = 44, labW = 118, gap = 8, nd = W.days.length, np = W.rows.length;
    var cw = (Wd - pad * 2 - labW - gap * nd) / nd, ch = 118, headH = 56, top = 190, H = top + headH + np * (ch + gap) + 100;
    var cv = document.createElement('canvas'); cv.width = Wd; cv.height = H; var x = cv.getContext('2d');
    var C = dark ? { ink: '#EAEEFB', sub: '#A6B0CB', head: '#262C3A', lab: '#222735', common: '#1D2A4A', commonT: '#9DB8FF', el: '#173326', self: '#222735', selfT: '#7C8496', dash: '#7C8496' }
                 : { ink: '#1A2040', sub: '#566078', head: '#1A2040', lab: '#E7EAF3', common: '#DCE6FE', commonT: '#2E58D6', el: '#DDF2E8', self: '#ECEEF4', selfT: '#8590A8', dash: '#8590A8' };
    var F = 'PretendardL, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif', blocks = myBlocks();
    function rr(px, py, w, h2, r, fill, stroke) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h2, r); x.arcTo(px + w, py + h2, px, py + h2, r); x.arcTo(px, py + h2, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.setLineDash([8, 6]); x.lineWidth = 2.5; x.strokeStyle = stroke; x.stroke(); x.setLineDash([]); } }
    function cellInfo(c) {
      if (!c) return null;
      if (c.k === 'block') return blocks[c.b] ? { t: blocks[c.b], sub: c.b + '반', k: 'elective' } : { t: c.b, sub: '선택', k: 'block' };
      return { t: c.t, sub: c.who || '', k: c.k };
    }
    (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 40px PretendardL'), document.fonts.load('500 28px PretendardL')]) : Promise.resolve()).catch(function () {}).then(function () {
      var g = x.createLinearGradient(0, 0, Wd, H);
      if (dark) { g.addColorStop(0, '#0A0F22'); g.addColorStop(1, '#190F26'); } else { g.addColorStop(0, '#DCE8FF'); g.addColorStop(0.55, '#F0E4FF'); g.addColorStop(1, '#FFE6EE'); }
      x.fillStyle = g; x.fillRect(0, 0, Wd, H); x.textBaseline = 'middle'; x.textAlign = 'left';
      x.fillStyle = C.sub; x.font = '700 26px ' + F; x.fillText('2-6 알림장  ·  ' + DATA.className, pad, 70);
      x.fillStyle = C.ink; x.font = '800 58px ' + F; x.fillText('내 일과표', pad, 128);
      x.textAlign = 'right'; x.fillStyle = C.commonT; x.font = '800 32px ' + F; x.fillText(me.name + ' · ' + me.n + '번', Wd - pad, 128);
      x.textAlign = 'center';
      W.days.forEach(function (d, i) { var px = pad + labW + gap + i * (cw + gap); rr(px, top, cw, headH, 16, C.head); x.fillStyle = dark ? '#EAEEFB' : '#FFFFFF'; x.font = '800 27px ' + F; x.fillText(d, px + cw / 2, top + headH / 2); });
      W.rows.forEach(function (r, ri) {
        var py = top + headH + gap + ri * (ch + gap);
        rr(pad, py, labW, ch, 16, C.lab); x.fillStyle = C.ink; x.font = '800 26px ' + F; x.fillText(r.n + '교시', pad + labW / 2, py + ch / 2 - 14);
        x.fillStyle = C.sub; x.font = '500 19px ' + F; x.fillText(r.time, pad + labW / 2, py + ch / 2 + 18);
        r.cells.forEach(function (c, di) {
          var ci = cellInfo(c), px = pad + labW + gap + di * (cw + gap);
          if (!ci) { rr(px, py, cw, ch, 16, C.self); return; }
          if (ci.k === 'block') rr(px, py, cw, ch, 16, null, C.dash); else rr(px, py, cw, ch, 16, ci.k === 'common' ? C.common : ci.k === 'elective' ? C.el : C.self);
          x.fillStyle = ci.k === 'common' ? C.commonT : ci.k === 'block' || ci.k === 'self' ? C.selfT : C.ink;
          var big = ci.t.length > 6 ? 21 : ci.t.length > 4 ? 24 : 28;
          x.font = '800 ' + big + 'px ' + F; x.fillText(ci.t, px + cw / 2, py + ch / 2 - (ci.sub ? 13 : 0), cw - 12);
          if (ci.sub) { x.fillStyle = C.sub; x.font = '600 18px ' + F; x.fillText(ci.sub, px + cw / 2, py + ch / 2 + 22, cw - 12); }
        });
      });
      x.textAlign = 'right'; x.fillStyle = C.sub; x.font = '500 22px ' + F; x.fillText('class-26.bldoijoa01.workers.dev', Wd - pad, H - 44);
      cv.toBlob(function (blob) {
        if (!blob) return;
        var name = '내-일과표-' + me.name + '.png', file = null;
        try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: '내 일과표' }).catch(function () {});
        else { var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
      }, 'image/png');
    });
  }
  function showWeekly() { goTab('today'); setTimeout(function () { var b = document.querySelectorAll('#panel-today .seg-b'); if (b[2]) b[2].click(); }, 60); }

  // 홈: 오늘 시간표
  function todayTimetableCard() {
    var W = DATA.weekly, dow = todayDow(); if (!W) return null;
    var np = nowPeriod(), dn = W.days[dow];
    if (dow < 0) return null;
    var ds = daySchedApp(), rows;
    function trow(r, ri, label) {
      var x = wCell(r.cells[dow]); if (!r.cells[dow]) return null;
      return h('div', { class: 'tday' + (ri === np ? ' now' : '') }, [h('span', { class: 'tday-p', text: r.n + '교시' }), h('span', { class: 'tday-t', text: label || r.time }),
        h('span', { class: 'tday-s' + (x.cls === 'k-block' ? ' unset' : '') }, x.kids.map(function (k) { return k.cloneNode(true); }))]);
    }
    if (ds) {   // 오늘은 특별 일과: 교시별 시작~끝, 점심·청소 포함
      var list = [];
      ds.rows.forEach(function (p) { var ri = -1; W.rows.forEach(function (r, i) { if (r.n === p.n) ri = i; }); if (ri >= 0) { var el0 = trow(W.rows[ri], ri, hmS(p.s) + '~' + hmS(p.e)); if (el0) list.push({ s: p.s, el: el0 }); } });
      if (ds.lunch) list.push({ s: ds.lunch.s, el: h('div', { class: 'tday' }, [h('span', { class: 'tday-p', text: '점심' }), h('span', { class: 'tday-t', text: hmS(ds.lunch.s) + '~' + hmS(ds.lunch.e) }), h('span', { class: 'tday-s' }, [h('b', { text: '🍚 중식' })])]) });
      if (ds.clean) list.push({ s: ds.clean.s, el: h('div', { class: 'tday' }, [h('span', { class: 'tday-p', text: '청소' }), h('span', { class: 'tday-t', text: hmS(ds.clean.s) + '~' + hmS(ds.clean.e) }), h('span', { class: 'tday-s' }, [h('b', { text: '🧹 청소·하교' })])]) });
      list.sort(function (a, b) { return a.s - b.s; }); rows = list.map(function (x) { return x.el; });
      rows.push(h('div', { class: 'note-sm', text: '⚡ 오늘은 특별 일과예요 · ' + ds.title.replace(/\(.*?\)/g, '').trim() + (ds.jong != null ? ' · 종례 ' + hmS(ds.jong) + ' 이후' : '') }));
    } else rows = W.rows.map(function (r, ri) { return trow(r, ri); });
    var more = h('button', { class: 'linkbtn', type: 'button', text: '주간 시간표 보기 →' });
    more.addEventListener('click', function () { goTab('today'); setTimeout(function () { var b = document.querySelectorAll('#panel-today .seg-b'); if (b[2]) b[2].click(); }, 60); });
    return h('div', { class: 'card' }, [head('TODAY', dn + '요일 시간표'), h('div', { class: 'card-b' }, rows.concat([more]))]);
  }

  // ---------- 내 일정 (개인 일정: 내 비밀번호로 암호화되어 저장·동기화) ----------
  var todayView = (function () { try { var v = localStorage.getItem('sub_today26'); return ['list', 'cal', 'week', 'jr'].indexOf(v) >= 0 ? v : 'list'; } catch (e) { return 'list'; } })(), calState = null;
  function myEvents() { var v = prefLoad().myEvents; return Array.isArray(v) ? v : []; }
  function saveMyEvents(list) { var p2 = prefLoad(); p2.myEvents = list; prefSave(p2); }
  function listable(e) { return !e.calOnly; }   // calOnly 일정(퇴사·입사)은 캘린더에만 — 목록·홈 일정에는 안 나옴 (알림장에는 기본으로 들어감)
  function allEvents() { return DATA.events.concat(myEvents().map(function (e) { return Object.assign({}, e, { mine: true }); })); }
  function delMyEvent(id) { saveMyEvents(myEvents().filter(function (e) { return e.id !== id; })); renderToday(); renderHome(); }
  function pinBtn(e) {   // 일정을 내 알림장에 담기/빼기 (담으면 7일 전부터 알림장·푸시에 나옴)
    if (e.mine || e.calOnly || PREVIEW || !DATA.me || DATA.me.role === 'teacher' || !Array.isArray(DATA.pins)) return null;
    var key = e.date + '|' + e.title, b = h('button', { class: 'linkbtn pin-b', type: 'button' });
    function paint() { var on = DATA.pins.indexOf(key) >= 0; b.textContent = on ? '★ 내 알림장에 담김' : '☆ 내 알림장에 담기'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    b.addEventListener('click', function () {
      var on = DATA.pins.indexOf(key) < 0; b.disabled = true;
      msgApi('pins', { key: key, on: on }).then(function (j) {
        b.disabled = false; if (!j._ok) { alert('저장하지 못했어요.'); return; }
        DATA.pins = j.pins; paint();
        fetch('/api/data', { headers: { authorization: 'Bearer ' + (load('tok26') || '') }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { DATA.daily = d.daily; DATA.today = d.today; }).catch(function () {});   // 알림장에 바로 반영
      });
    });
    paint(); return b;
  }
  function myBadge(e) { return e.mine ? h('span', { class: 'chip mine', text: '내 일정' }) : (e.target ? h('span', { class: 'chip target', text: e.targetLabel || '대상자' }) : (Array.isArray(e.audience) ? h('span', { class: 'chip target', text: '대상자 ' + e.audience.length + '명' }) : null)); }
  function myDelBtn(e) {
    if (!e.mine) return null;
    var b = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' });
    b.addEventListener('click', function () { if (confirm('"' + e.title + '" 일정을 지울까요?')) delMyEvent(e.id); });
    return b;
  }
  function addEventForm(preset) {
    var title = h('input', { class: 'field', type: 'text', placeholder: '일정 이름 (예: 수행 제출, 병원)', maxlength: '40', 'aria-label': '일정 이름' });
    var date = h('input', { class: 'field', type: 'date', 'aria-label': '날짜' });
    var end = h('input', { class: 'field', type: 'date', 'aria-label': '끝나는 날(선택)' });
    var note = h('input', { class: 'field', type: 'text', placeholder: '메모 (선택)', maxlength: '60', 'aria-label': '메모' });
    date.value = preset || ''; var err = h('div', { class: 'badmsg' });
    var save = h('button', { class: 'btn', type: 'button', text: '저장' }), cancel = h('button', { class: 'btn out', type: 'button', text: '취소' });
    var form = h('div', { class: 'card addform' }, [h('div', { class: 'card-b' }, [
      h('div', { class: 'ev-title', text: '내 일정 추가' }),
      title, h('label', { class: 'af-l' }, ['날짜', date]), h('label', { class: 'af-l' }, ['끝나는 날 (여러 날일 때만)', end]), note, err,
      h('div', { class: 'af-btns' }, [save, cancel]),
      h('div', { class: 'note-sm', text: '🔒 내 일정은 나만 볼 수 있어요. 내 비밀번호로 암호화되어 저장돼요.' })])]);
    save.addEventListener('click', function () {
      var t = title.value.trim();
      if (!t) { err.textContent = '일정 이름을 넣어 주세요.'; return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { err.textContent = '날짜를 골라 주세요.'; return; }
      if (end.value && end.value < date.value) { err.textContent = '끝나는 날이 시작보다 빠를 수 없어요.'; return; }
      var list = myEvents();
      if (list.length >= 100) { err.textContent = '내 일정은 100개까지 저장할 수 있어요.'; return; }
      var ev = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: t, date: date.value };
      if (end.value && end.value !== date.value) ev.end = end.value;
      if (note.value.trim()) ev.note = note.value.trim();
      list.push(ev); saveMyEvents(list);
      if (calState) { var d0 = new Date(toUTC(ev.date)); calState.year = d0.getUTCFullYear(); calState.month = d0.getUTCMonth(); calState.sel = null; }
      renderToday(); renderHome();
    });
    cancel.addEventListener('click', function () { form.remove(); });
    return form;
  }

  // ---------- 홈 ----------
  function pvEmpty() { return PREVIEW && PREVIEW.shared ? '이 학생은 아직 선택과목을 고르지 않았어요' : '이 학생의 정보가 아직 공유되지 않았어요'; }   // 공유는 학생이 앱을 열면 자동으로 됨: 공유는 됐는데 과목이 비면 '안 골랐다', 공유 자체가 없으면 '아직 공유 전'
  function pvEmptyDesc() { return PREVIEW && PREVIEW.shared ? '학생이 선택과목을 고르면 여기서 볼 수 있어요. (미리보기: 읽기 전용)' : '학생이 앱을 한 번 열면 자동으로 공유돼요. (미리보기: 읽기 전용)'; }
  function goTab(name) { if (PREVIEW && name === 'me') return;   // 교사 미리보기에서는 '내 정보'로 보낼 수 없음(그 학생의 화면을 보는 중)
    if (name === 'exam' && examView !== 'main') { examView = 'main'; renderExamSeg(); } selectTab(name); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  var FINISH_URL = 'https://grade-two-finish-2026.gritty-ocean-9121.chatgpt.site/';
  function finishBanner() {   // 홈 맨 위: 2학년 마무리 사이트로 바로 들어가는 큰 배너
    var b = h('a', { class: 'finish-banner', href: FINISH_URL, target: '_blank', rel: 'noopener' }, [
      h('span', { class: 'fb-e', text: '🎓' }),
      h('span', { class: 'fb-t' }, [h('small', { text: '2학년 마무리 2026' }), h('b', { text: '여기서 바로 확인하기' })]),
      h('span', { class: 'fb-go', text: '들어가기 →' })]);
    return b;
  }
  function renderHome() {
    var p = document.getElementById('panel-home'); clear(p);
    var me = DATA.me, mv = DATA.move;
    var upcoming = allEvents().filter(function (e) { return listable(e) && diffDays(e.end || e.date, TODAY) >= 0; })
      .sort(function (a, b) { return toUTC(a.date) - toUTC(b.date); });
    var exam = upcoming.filter(function (e) { return /기말/.test(e.title); })[0];
    var others = upcoming.filter(function (e) { return e !== exam; });

    function stat(label, big, sub, onClick, cls) {
      var el = h('button', { class: 'stat ' + (cls || ''), type: 'button' }, [
        h('div', { class: 'stat-l', text: label }), h('div', { class: 'stat-big', text: big }), h('div', { class: 'stat-s', text: sub })]);
      el.addEventListener('click', onClick); return el;
    }
    // 인사
    p.appendChild(h('div', { class: 'greet' }, [h('div', { class: 'greet-hi', text: me.name + '님, 안녕 👋' }),
      h('div', { class: 'greet-s', text: PREVIEW && PREVIEW.guest ? '둘러보기 모드 · 모든 내용은 샘플이에요' : me.role === 'other' ? ((me.cls ? me.cls + ' · ' : '') + '미니게임 & 급식·일정') : me.n + '번 · ' + DATA.className })]));
    p.appendChild(finishBanner());   // 2학년 마무리 사이트 배너
    if (me.role === 'other') {
      if (window.Game26) {
        var gb0 = h('button', { class: 'btn', type: 'button', text: '🎮 미니게임 시작' });
        gb0.addEventListener('click', function () { window.Game26.hub({ lite: true }); });
        p.appendChild(h('div', { class: 'card' }, [head('MINI GAME', '🎮 미니게임'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '♟️ 수강신청 체스(오송고 롤토체스) · 🏓 맞드라이브 탁구(1:1 실시간 대결)' }), gb0])]));
      }
      var ml = DATA.today && DATA.today.meals;
      if (ml && (ml.lunch || ml.dinner)) {
        var mrows = [];
        if (ml.lunch) mrows.push(h('div', { class: 'me-row' }, [h('span', { text: '점심' }), h('b', { text: ml.lunch })]));
        if (ml.dinner) mrows.push(h('div', { class: 'me-row' }, [h('span', { text: '저녁' }), h('b', { text: ml.dinner })]));
        p.appendChild(h('div', { class: 'card' }, [head('TODAY MEAL', '🍚 오늘의 급식'), h('div', { class: 'card-b' }, mrows)]));
      }
      var oRows = upcoming.slice(0, 4).map(function (e) {
        var when = e.end ? fmt(e.date) + '~' + fmt(e.end) : fmt(e.date);
        return h('div', { class: 'ev' }, [h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title', text: e.title }), h('div', { class: 'ev-sub' }, [h('b', { text: when })])]), ddayBadge(e)]);
      });
      var oMore = h('button', { class: 'linkbtn', type: 'button', text: '일정 전체 보기 →' });
      oMore.addEventListener('click', function () { goTab('today'); });
      p.appendChild(h('div', { class: 'card' }, [head('UP NEXT', '다가오는 학사일정'), h('div', { class: 'card-b' }, oRows.length ? oRows.concat([oMore]) : [h('div', { class: 'empty', text: '예정된 일정이 없어요.' })])]));
      return;
    }
    var ss0 = selfStudyCard(); if (ss0) p.appendChild(ss0);   // 자습 중 내가 직접 나가요/돌아왔어요 체크
    var qvc = quickVoteCard(); if (qvc) p.appendChild(qvc);   // 📊 실시간 1초 퀵 투표
    var mc0 = msgCard(); if (mc0) p.appendChild(mc0);   // 받은 쪽지
    var bd0 = boardSlot(); if (bd0) p.appendChild(bd0);   // 수업 의견 (의견 받는 중일 때만)
    var pn0 = pushNudge(); if (pn0) p.appendChild(pn0);   // 알림 켜기 안내
    p.appendChild(dailyCard());   // 오늘의 알림장
    var jhc = jongryeHomeCard(); if (jhc) p.appendChild(jhc);   // 오늘의 종례 안내사항
    var chc = cheerCard(false); if (chc) p.appendChild(chc);   // 💌 기말고사 응원 (기말 기간에만)
    if (!PREVIEW) {   // 쪽지 보내기 (눌러서 펼침 — 펼칠 때 받는 사람 목록을 불러옴)
      var mdet = h('details', { class: 'card el-card msg-det' }, [h('summary', { class: 'el-sum' }, [h('div', null, [h('div', { class: 'eyebrow', text: 'MESSAGE' }), h('h2', { text: '💌 쪽지 보내기' })]), h('span', { class: 'el-count', text: '친구에게' })])]), mfilled = false;
      function fillMsg() { if (mfilled || !mdet.open) return; mfilled = true; var c = msgComposer(); c.className = 'msg-inner'; var hd = c.querySelector('.card-h'); if (hd) hd.parentNode.removeChild(hd); mdet.appendChild(c); }
      mdet.addEventListener('toggle', fillMsg);
      if (MSG_REPLY) { mdet.setAttribute('open', ''); fillMsg(); setTimeout(function () { mdet.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100); }
      p.appendChild(mdet);
    }

    var grid = [];
    (DATA.ddays || []).forEach(function (x) {
      var n = diffDays(x.date, TODAY); if (n < 0) return;
      var d3 = new Date(toUTC(x.date));
      grid.push(stat(x.title, n === 0 ? 'D-DAY' : 'D-' + n, d3.getUTCFullYear() + '/' + (d3.getUTCMonth() + 1) + '/' + d3.getUTCDate() + '(' + DOW[d3.getUTCDay()] + ')', function () { goTab('today'); setTimeout(function () { var b = document.querySelectorAll('#panel-today .seg-b'); if (b[1]) b[1].click(); }, 60); }));
    });
    var ns = nsStat();
    if (ns) grid.push(stat('내신 평균', nsFmt(ns.avg), '9등급제 ' + c9txt(ns.avg), function () { goTab('naesin'); }));
    grid.push(stat('학기말 등급 확률', '계산하기', '중간·기말 점수로 목표 등급 확률 보기 →', function () { window.__gcCalc = true; goTab('grade'); }, 'hot'));
    grid.push(stat('예정 일정', upcoming.length + '개', others[0] ? '다음: ' + others[0].title : '예정 없음', function () { goTab('today'); }));
    (DATA.notices || []).forEach(function (n) {
      var nb = h('button', { class: 'nudge notice-b', type: 'button' }, [h('b', { text: '📢 ' + n.title }), h('small', { text: (n.text || '') + ' →' })]);
      nb.addEventListener('click', function () { goTab('today'); });
      p.appendChild(nb);
    });
    var myEv = upcoming.filter(function (e) { return e.tracks && e.tracks.some(function (t) { return t.members.indexOf(me.name) >= 0; }); })[0];
    if (myEv) {
      var mt = myEv.tracks.filter(function (t) { return t.members.indexOf(me.name) >= 0; })[0], dd2 = diffDays(myEv.date, TODAY);
      var mc = h('button', { class: 'myev', type: 'button' }, [h('div', { class: 'stat-l', text: '내 행사 · ' + fmt(myEv.date) + (dd2 >= 0 ? ' · D' + (dd2 ? '-' + dd2 : '-DAY') : '') }),
        h('div', { class: 'stat-big', text: myEv.title }), h('div', { class: 'stat-s myev-s', text: '내 분야: ' + mt.name + ' · ' + (mt.topic || '') })]);
      mc.addEventListener('click', function () { goTab('today'); });
      p.appendChild(mc);
    }
    p.appendChild(h('div', { class: 'stats' }, grid));

    // 다음 일정 미리보기
    var rows = others.slice(0, 3).map(function (e) {
      var d = diffDays(e.date, TODAY), when = e.end ? fmt(e.date) + '~' + fmt(e.end) : fmt(e.date);
      var main = h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title', text: e.title }), h('div', { class: 'ev-sub' }, [h('b', { text: when })])]);
      var row = h('div', { class: 'ev' }, [main, ddayBadge(e)]);
      var ck = doneCheck(e, row); if (ck) main.appendChild(ck);
      return row;
    });
    var more = h('button', { class: 'linkbtn', type: 'button', text: '일정 전체 보기 →' });
    more.addEventListener('click', function () { goTab('today'); });
    p.appendChild(h('div', { class: 'card' }, [head('UP NEXT', '다가오는 일정'), h('div', { class: 'card-b' }, rows.concat(rows.length ? [more] : [h('div', { class: 'empty', text: '예정된 일정이 없어요. 평화 ✌️' })]))]));
  }

  // ---------- 캘린더 (전체 DOM 파괴 없이 인플레이스 날짜 선택 & 방향성 월 전환) ----------
  function buildCalendar() {
    var t = new Date(TODAY);
    if (!calState) calState = { year: t.getUTCFullYear(), month: t.getUTCMonth(), sel: null };
    var st = calState, wrap = h('div', { class: 'card cal-card' });
    var titleEl = h('h2', { text: '' });
    var prev = h('button', { class: 'cal-nav', type: 'button', 'aria-label': '이전 달', text: '‹' });
    var next = h('button', { class: 'cal-nav', type: 'button', 'aria-label': '다음 달', text: '›' });
    var top = h('div', { class: 'cal-top' }, [prev, h('div', { class: 'cal-title' }, [h('div', { class: 'eyebrow', text: 'CALENDAR' }), titleEl]), next]);
    var grid = h('div', { class: 'cal-grid' });
    var listTitle = h('div', { class: 'cal-list-t' });
    var listEvents = h('div', { class: 'cal-events' });
    wrap.appendChild(top);
    wrap.appendChild(h('div', { class: 'card-b' }, [grid, listTitle, listEvents]));

    var cellMap = {};
    function iso(y, m, d) { return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + d).slice(-2); }
    function eventsOn(key) {
      return allEvents().filter(function (e) { return key >= e.date && key <= (e.end || e.date); });
    }
    function renderEventList(animate) {
      clear(listEvents);
      var year = st.year, month = st.month, sel = st.sel;
      var days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      var shown = sel ? eventsOn(sel) : allEvents().filter(function (e) { var m = iso(year, month, 1), n = iso(year, month, days); return (e.end || e.date) >= m && e.date <= n; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      listTitle.textContent = sel ? fmt(sel) : (month + 1) + '월 일정';
      var rows = shown.length ? shown.map(function (e) {
        var when = e.end ? fmt(e.date) + '~' + fmt(e.end) : fmt(e.date);
        var main = h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title' }, [e.title, myBadge(e)]), h('div', { class: 'ev-sub' }, [h('b', { text: when }), e.note ? ' · ' + e.note : ''])].concat(evExtras(e)).concat([myDelBtn(e), pinBtn(e)]));
        var row = h('div', { class: 'ev' }, [main, ddayBadge(e)]);
        var ck = doneCheck(e, row); if (ck) main.appendChild(ck);
        return row;
      }) : [h('div', { class: 'empty', text: '이 날은 일정이 없어요.' })];
      rows.forEach(function (r) { listEvents.appendChild(r); });
      if (animate) animateSwap(listEvents, '');
    }
    function drawMonth(dir) {
      clear(grid); cellMap = {};
      var year = st.year, month = st.month;
      titleEl.textContent = year + '년 ' + (month + 1) + '월';
      DOW.forEach(function (d, i) { grid.appendChild(h('div', { class: 'cal-dow' + (i === 0 ? ' sun' : i === 6 ? ' sat' : ''), text: d })); });
      var first = new Date(Date.UTC(year, month, 1)).getUTCDay(), days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      for (var i = 0; i < first; i++) grid.appendChild(h('div', { class: 'cal-cell blank' }));
      var mStart = iso(year, month, 1), mEnd = iso(year, month, days);
      var mEvs = allEvents().filter(function (e) { return (e.end || e.date) >= mStart && e.date <= mEnd; })
        .sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : ((y.end || y.date) > (x.end || x.date) ? 1 : -1); });
      var laneEnd = [];
      mEvs.forEach(function (e) { var l = 0; while (laneEnd[l] !== undefined && laneEnd[l] >= e.date) l++; laneEnd[l] = e.end || e.date; e.__lane = l; });
      var LANES = 2;
      function kindOf(e) { return e.mine ? 'mine' : /기말|중간|고사|수능/.test(e.title) ? 'exam' : (diffDays(e.date, TODAY) <= 7 && diffDays(e.date, TODAY) >= 0 ? 'hot' : 'norm'); }
      var todayKey = iso(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
      for (var d = 1; d <= days; d++) (function (d) {
        var key = iso(year, month, d), dow = (first + d - 1) % 7;
        var cls = 'cal-cell' + (key === todayKey ? ' today' : '') + (key === st.sel ? ' sel' : '') + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
        var cell = h('button', { class: cls, type: 'button', 'aria-label': (month + 1) + '월 ' + d + '일' }, [h('span', { class: 'cal-d', text: String(d) })]);
        var covering = mEvs.filter(function (e) { return key >= e.date && key <= (e.end || e.date); });
        var bn = h('div', { class: 'cal-bns' });
        var maxLane = -1; covering.forEach(function (e) { if (e.__lane < LANES && e.__lane > maxLane) maxLane = e.__lane; });
        for (var L = 0; L <= maxLane; L++) {
          var ev = covering.filter(function (e) { return e.__lane === L; })[0];
          if (!ev) { bn.appendChild(h('span', { class: 'cal-bn spacer' })); continue; }
          var en = ev.end || ev.date, isStart = key === ev.date || dow === 0 || d === 1, isEnd = key === en || dow === 6 || d === days;
          var pos = (key === ev.date && key === en) ? 'single' : (!isStart || !isEnd) ? (isStart ? 'start' : isEnd ? 'end' : 'mid') : 'single';
          if (key !== ev.date && dow === 0 && key !== en) pos = 'start';
          bn.appendChild(h('span', { class: 'cal-bn k-' + kindOf(ev) + ' ' + pos, text: isStart ? (ev.short || ev.title.slice(0, 5)) : '' }));
        }
        var hidden = covering.filter(function (e) { return e.__lane >= LANES; }).length;
        if (hidden) bn.appendChild(h('span', { class: 'cal-more', text: '+' + hidden }));
        cell.appendChild(bn);
        cellMap[key] = cell;
        cell.addEventListener('click', function () {
          var prevSel = st.sel;
          st.sel = key === prevSel ? null : key;
          if (prevSel && cellMap[prevSel]) cellMap[prevSel].classList.remove('sel');
          if (st.sel && cellMap[st.sel]) cellMap[st.sel].classList.add('sel');
          renderEventList(true);
        });
        grid.appendChild(cell);
      })(d);
      if (dir) {
        animateSwap(grid, dir);
        animateSwap(titleEl, dir);
      }
      renderEventList(!!dir);
    }
    prev.addEventListener('click', function () { st.month--; if (st.month < 0) { st.month = 11; st.year--; } st.sel = null; drawMonth('left'); });
    next.addEventListener('click', function () { st.month++; if (st.month > 11) { st.month = 0; st.year++; } st.sel = null; drawMonth('right'); });
    drawMonth('');
    return wrap;
  }

  // ---------- 선생님 공유 (학생 기기에서 교사 공개키로 암호화한 사본 · 서버/운영자/다른 학생은 못 읽음) ----------
  var shareTimer = null;
  function pushShare() {
    if (PREVIEW || !DATA || !DATA.me || DATA.me.role === 'teacher') return;
    clearTimeout(shareTimer);
    shareTimer = setTimeout(doShare, 1200);
  }
  function doShare() {
    var tok = load('tok26'); if (!tok) return;
    fetch('/api/teacherkeys', { headers: { authorization: 'Bearer ' + tok }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.keys || !j.keys.length) return;
      var prefs = Object.assign({}, prefLoad()); delete prefs.myEvents;   // 내 개인 일정은 공유하지 않음
      var content = { v: 1, n: DATA.me.n, name: DATA.me.name, scores: gcLoad(), prefs: prefs, at: Date.now() };
      return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']).then(function (K) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return Promise.all([crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, K, te.encode(JSON.stringify(content))), crypto.subtle.exportKey('raw', K)]).then(function (res) {
          return Promise.all(j.keys.map(function (k) {
            return crypto.subtle.importKey('jwk', k.pub, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt'])
              .then(function (pub) { return crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, res[1]); })
              .then(function (w) { return [String(k.n), b64e(w)]; });
          })).then(function (pairs) {
            var keys = {}; pairs.forEach(function (x) { keys[x[0]] = x[1]; });
            return fetch('/api/share', { method: 'PUT', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ iv: b64e(iv), data: b64e(res[0]), keys: keys }) });
          });
        });
      });
    }).catch(function () {});
  }
  // 교사: 내 키쌍 준비 (비밀키는 내 비밀번호로 잠가서 서버에 둠 → 운영자도 못 풂) + 학생 사본 풀기
  var TKEY = null, TSHARES = {}, SETUP_CODE = null;   // SETUP_CODE: 교사가 첫 로그인에 쓴 교사 코드 (메모리에만, 열쇠 교체 후 지움)
  function newTeacherKeypair(wrap) {
    return crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']).then(function (kp) {
      return Promise.all([crypto.subtle.exportKey('jwk', kp.publicKey), crypto.subtle.exportKey('pkcs8', kp.privateKey)]).then(function (r) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, wrap, r[1]).then(function (ct) { return tApi('keys', { pub: r[0], priv: { iv: b64e(iv), data: b64e(ct) } }); }).then(function () { return kp; });
      });
    });
  }
  // 학생이 먼저 쓴 경우: 사전 열쇠(교사 코드로 잠금)를 열어 두고, 내 비밀번호용 새 열쇠로 교체한 뒤 학생 사본의 감싼 열쇠를 다시 감쌈
  function adoptProvisional(rec, wrap) {
    if (!SETUP_CODE) return Promise.reject(new Error('code'));
    return crypto.subtle.importKey('raw', te.encode(SETUP_CODE), 'PBKDF2', false, ['deriveKey']).then(function (km) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: te.encode('class26-tkey-code|' + DATA.me.n), iterations: 200000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (ck) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.priv.iv) }, ck, b64d(rec.priv.data)); })
      .then(function (pk) { return crypto.subtle.importKey('pkcs8', pk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']); })
      .then(function (oldPriv) {
        return newTeacherKeypair(wrap).then(function (kp) {
          return tApi('shares').then(function (j) {
            var me = String(DATA.me.n);
            return Promise.all(Object.keys(j.shares || {}).map(function (n) {
              var w = j.shares[n].keys && j.shares[n].keys[me]; if (!w) return null;
              return crypto.subtle.decrypt({ name: 'RSA-OAEP' }, oldPriv, b64d(w))
                .then(function (raw) { return crypto.subtle.encrypt({ name: 'RSA-OAEP' }, kp.publicKey, raw); })
                .then(function (nw) { return tApi('rewrap', { n: parseInt(n, 10), key: b64e(nw) }); }).catch(function () {});
            }));
          }).then(function () { SETUP_CODE = null; return kp.privateKey; });
        });
      });
  }
  function ensureTeacherKeys() {
    if (TKEY) return Promise.resolve(TKEY);
    return storedKey().then(function (wrap) {
      if (!wrap) return null;
      return tApi('mykey').then(function (rec) {
        if (rec && rec.provisional) return adoptProvisional(rec, wrap).catch(function () { return null; });   // 미리 만들어 둔 열쇠: 교사 코드로 열어서 내 비밀번호용으로 교체
        var open = rec && rec.priv ? crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.priv.iv) }, wrap, b64d(rec.priv.data))
          .then(function (pk) { return crypto.subtle.importKey('pkcs8', pk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']); }) : Promise.reject(new Error('none'));
        return open.catch(function () {   // 처음이거나 비밀번호가 바뀐 경우: 새 키쌍 (이전 사본은 학생이 다시 로그인하면 새로 만들어짐)
          return crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']).then(function (kp) {
            return Promise.all([crypto.subtle.exportKey('jwk', kp.publicKey), crypto.subtle.exportKey('pkcs8', kp.privateKey)]).then(function (r) {
              var iv = crypto.getRandomValues(new Uint8Array(12));
              return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, wrap, r[1]).then(function (ct) {
                return tApi('keys', { pub: r[0], priv: { iv: b64e(iv), data: b64e(ct) } });
              }).then(function () { return kp.privateKey; });
            });
          });
        });
      });
    }).then(function (k) { TKEY = k; return k; }).catch(function () { return null; });
  }
  function loadShares() {
    return ensureTeacherKeys().then(function (key) {
      if (!key) return {};
      return tApi('shares').then(function (j) {
        var out = {}, me = String(DATA.me.n);
        return Promise.all(Object.keys(j.shares || {}).map(function (n) {
          var s = j.shares[n], w = s.keys && s.keys[me]; if (!w) return null;
          return crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, b64d(w))
            .then(function (raw) { return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']); })
            .then(function (K) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(s.iv) }, K, b64d(s.data)); })
            .then(function (pt) { out[n] = JSON.parse(td.decode(pt)); }).catch(function () {});
        })).then(function () { TSHARES = out; return out; });
      });
    });
  }

  // ---------- 점수 암호화 (내 비밀번호에서 만든 키로 브라우저에서 암호화 → 서버엔 암호문만) ----------
  var te = new TextEncoder(), td = new TextDecoder();
  function b64e(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function b64d(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function deriveKey(pw, n) {
    return crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (km) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: te.encode('class26-scores|' + n), iterations: 200000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    });
  }
  function rememberKey(pw, n) {
    return deriveKey(pw, n).then(function (k) { return crypto.subtle.exportKey('raw', k); })
      .then(function (raw) { store('gk26', b64e(raw)); }).catch(function () {});
  }
  function storedKey() {
    var raw = load('gk26'); if (!raw) return Promise.resolve(null);
    return crypto.subtle.importKey('raw', b64d(raw), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']).catch(function () { return null; });
  }
  function encryptJSON(key, obj) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, te.encode(JSON.stringify(obj)))
      .then(function (ct) { return { iv: b64e(iv), data: b64e(ct) }; });
  }
  function decryptJSON(key, blob) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(blob.iv) }, key, b64d(blob.data)).then(function (pt) { return JSON.parse(td.decode(pt)); });
  }
  var PREVIEW = null;   // 교사가 학생 화면을 미리보는 중일 때 그 학생 정보
  var PKEY = 'pref26';
  function prefLoad() { if (PREVIEW) return PREVIEW.prefs || {}; try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch (e) { return {}; } }
  function prefSave(o) {
    if (PREVIEW) return;
    try {   // 항목별로 마지막 수정 시각을 기록: 다른 기기와 합칠 때 더 최근에 바꾼 쪽을 살림
      var old = prefLoad(), ts = Object.assign({}, old._ts || {}), now = Date.now();
      Object.keys(o).forEach(function (k) { if (k !== '_ts' && JSON.stringify(o[k]) !== JSON.stringify(old[k])) ts[k] = now; });
      Object.keys(old).forEach(function (k) { if (k !== '_ts' && !(k in o)) ts[k] = now; });
      o._ts = ts; localStorage.setItem(PKEY, JSON.stringify(o));
    } catch (e) {}
    pushScores();
  }
  function mergePrefs(loc, srv) {   // 항목별: 더 최근에 바꾼 쪽이 이김 (기록이 없으면 서버 우선)
    var lt = loc._ts || {}, st = srv._ts || {}, out = {}, ts = {};
    var keys = {}; Object.keys(loc).concat(Object.keys(srv)).forEach(function (k) { if (k !== '_ts') keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var l = lt[k] || 0, s = st[k] || 0, useLocal = l > s || (l === s && !(k in srv) && (k in loc));
      var win = useLocal ? loc : srv;
      if (k in win) out[k] = win[k];
      if (Math.max(l, s)) ts[k] = Math.max(l, s);
    });
    out._ts = ts; return out;
  }
  function normName(s) { return String(s || '').replace(/\s+/g, '').replace(/Ⅱ/g, 'II').replace(/Ⅰ/g, 'I').replace(/[*]/g, ''); }
  var pushTimer = null;
  function pushScores() {
    if (PREVIEW) return;
    pushShare();
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      storedKey().then(function (key) {
        if (!key) return;
        return encryptJSON(key, { v: 2, scores: gcLoad(), prefs: prefLoad() }).then(function (blob) {
          return fetch('/api/scores', { method: 'PUT', headers: { authorization: 'Bearer ' + (load('tok26') || ''), 'content-type': 'application/json' }, body: JSON.stringify(blob) });
        });
      }).catch(function () {});
    }, 800);
  }
  function syncScores() {
    if (PREVIEW) return Promise.resolve(false);
    return storedKey().then(function (key) {
      if (!key) return false;
      return fetch('/api/scores', { headers: { authorization: 'Bearer ' + (load('tok26') || '') }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j) return false;
          if (!j.blob) { if (Object.keys(gcLoad()).length || Object.keys(prefLoad()).length) pushScores(); return true; }
          return decryptJSON(key, j.blob).then(function (obj) {
            var srvScores = obj && obj.v === 2 ? (obj.scores || {}) : (obj || {}), srvPrefs = obj && obj.v === 2 ? (obj.prefs || {}) : {};
            var mergedS = Object.assign({}, gcLoad(), srvScores), mergedP = mergePrefs(prefLoad(), srvPrefs);
            try { var ln = (prefLoad().naesin || {}).sems || {}, sn = (srvPrefs.naesin || {}).sems || {}; if (Object.keys(ln).length || Object.keys(sn).length) mergedP.naesin = { sems: Object.assign({}, ln, sn) }; } catch (e) {}   // 학기별로 합침
            gcSave(mergedS); try { localStorage.setItem(PKEY, JSON.stringify(mergedP)); } catch (e) {}
            if (!(obj && obj.v === 2) || JSON.stringify(mergedS) !== JSON.stringify(srvScores) || JSON.stringify(mergedP) !== JSON.stringify(srvPrefs)) pushScores();
            return true;
          });
        }).catch(function () { return false; });
    });
  }

  // 교사: 학생 화면 미리보기 (읽기 전용)
  function enterPreview(n, name) {
    Promise.all([tApi('preview?n=' + n), loadShares()]).then(function (res) {
      var d = res[0], sh = res[1][String(n)];
      if (!d || !d.me) return;
      PREVIEW = { n: n, name: name, scores: sh ? sh.scores || {} : {}, prefs: sh ? sh.prefs || {} : {}, shared: !!sh }; DATA = d;
      GC_STATE = GC_STATE === 'loading' ? GC_STATE : (GC ? 'dirty' : 'idle');
      document.body.classList.remove('teacher'); document.body.classList.remove('admin'); document.body.classList.add('preview');
      var bar = document.getElementById('previewBar'); bar.hidden = false;
      document.getElementById('previewWho').textContent = '👀 ' + name + '(' + n + '번) 학생 화면 · 읽기 전용' + (sh ? ' · 성적 공유됨' : ' · 아직 공유 데이터 없음(학생이 한 번 로그인하면 생겨요)');
      setWho(name + ' · ' + n + '번');
      clear(document.getElementById('panel-exam'));
      renderMe(); renderNaesin(); renderMore(); renderHome(); renderToday(); renderExamJump(); renderTable(); renderMove(); renderCaution(); tagExamCards();
      selectTab('home'); window.scrollTo({ top: 0 });
    });
  }
  function enterGuest() {   // 게스트 둘러보기: 서버·계정 없이 샘플 데이터로 앱을 읽기 전용으로 체험
    if (!window.makeDemo) return;
    PREVIEW = { guest: true, n: 15, name: '게스트', scores: {}, prefs: JSON.parse(JSON.stringify(window.DEMO_PREFS)) };
    var sems = {};   // 샘플 내신 (1-1, 1-2, 2-1)
    ['1-1', '1-2', '2-1'].forEach(function (k, ki) { var gs = [[1, 2, 1, 2, 2, 1], [2, 2, 3, 2, 2, 3], [2, 3, 2, 3, 3, 2]][ki]; sems[k] = nsDefault(k).map(function (r, i) { r.g = r.x ? 0 : gs[i % gs.length]; return r; }); });
    PREVIEW.prefs.naesin = { sems: sems };
    var demo = window.makeDemo(TODAY); demo.tutorial = true;   // 게스트는 시작할 때 첫 카드뉴스(가이드)를 보여 줌
    init(demo);
    document.body.classList.add('preview');
    document.getElementById('previewBar').hidden = false;
    document.getElementById('previewWho').textContent = '👀 게스트 둘러보기 · 샘플 데이터 · 읽기 전용';
    document.getElementById('previewExit').textContent = '로그인하러 가기';
    setWho('게스트');
  }
  function enterGuest() {   // 게스트 둘러보기: 서버·계정 없이 샘플 데이터로 앱을 읽기 전용으로 체험
    if (!window.makeDemo) return;
    PREVIEW = { guest: true, n: 0, name: '게스트', scores: {}, prefs: JSON.parse(JSON.stringify(window.DEMO_PREFS)) };
    var sems = {};   // 샘플 내신 (1-1, 1-2, 2-1)
    ['1-1', '1-2', '2-1'].forEach(function (k, ki) { var gs = [[1, 2, 1, 2, 2, 1], [2, 2, 3, 2, 2, 3], [2, 3, 2, 3, 3, 2]][ki]; sems[k] = nsDefault(k).map(function (r, i) { r.g = r.x ? 0 : gs[i % gs.length]; return r; }); });
    PREVIEW.prefs.naesin = { sems: sems };
    init(window.makeDemo(TODAY));
    document.body.classList.add('preview');
    document.getElementById('previewBar').hidden = false;
    document.getElementById('previewWho').textContent = '👀 게스트 둘러보기 · 샘플 데이터 · 읽기 전용';
    document.getElementById('previewExit').textContent = '로그인하러 가기';
    setWho('게스트');
  }
  function enterGuest() {   // 게스트 둘러보기: 서버·계정 없이 샘플 데이터로 앱을 읽기 전용으로 체험
    if (!window.makeDemo) return;
    PREVIEW = { guest: true, n: 0, name: '게스트', scores: {}, prefs: JSON.parse(JSON.stringify(window.DEMO_PREFS)) };
    var sems = {};   // 샘플 내신 (1-1, 1-2, 2-1)
    ['1-1', '1-2', '2-1'].forEach(function (k, ki) { var gs = [[1, 2, 1, 2, 2, 1], [2, 2, 3, 2, 2, 3], [2, 3, 2, 3, 3, 2]][ki]; sems[k] = nsDefault(k).map(function (r, i) { r.g = r.x ? 0 : gs[i % gs.length]; return r; }); });
    PREVIEW.prefs.naesin = { sems: sems };
    init(window.makeDemo(TODAY));
    document.body.classList.add('preview');
    document.getElementById('previewBar').hidden = false;
    document.getElementById('previewWho').textContent = '👀 게스트 둘러보기 · 샘플 데이터 · 읽기 전용';
    document.getElementById('previewExit').textContent = '로그인하러 가기';
    setWho('게스트');
  }
  function exitPreview() {
    if (PREVIEW && PREVIEW.guest) { location.hash = ''; location.reload(); return; }
    if (PREVIEW && PREVIEW.guest) { location.hash = ''; location.reload(); return; }
    if (PREVIEW && PREVIEW.guest) { location.hash = ''; location.reload(); return; }
    PREVIEW = null; GC_STATE = GC ? 'dirty' : 'idle'; document.body.classList.remove('preview'); document.getElementById('previewBar').hidden = true;
    fetch('/api/data', { headers: { authorization: 'Bearer ' + load('tok26') }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      DATA = d; document.body.classList.add('teacher');
      setWho(DATA.me.name + ' 선생님');
      renderMore(); renderToday(); renderTeacher(); selectTab('teacher'); window.scrollTo({ top: 0 });
    });
  }
  document.getElementById('previewExit').addEventListener('click', exitPreview);

  // ---------- 첫 가입 튜토리얼 (카드뉴스 스타일 · 한 장씩 스르륵 나타났다 사라짐) ----------
  var TUT_STEPS = [
    { k: 'WELCOME', e: '👋', c1: '#DCE8FF', c2: '#E9DEFF', t: '2-6 **알림장**에\n오신 걸 환영해요', d: '일정, 시험, 시간표, 내신까지.\n내 선택과목에 맞춰 한곳에서 볼 수 있는 우리 반 전용 공간이에요.', l: ['우리반전용', '내시간표', '내신계산', '공지·일정'] },
    { k: 'HOME', e: '🏠', c1: '#FFE9D6', c2: '#FFD6E0', t: '들어오면 제일 먼저,\n**홈**', d: '오늘 챙길 것만 쏙 모아서 보여줘요.', l: ['기말고사_D-day', '수능_D-day', '내원반·특별실', '오늘시간표', '내행사'] },
    { k: 'CALENDAR', e: '📅', c1: '#D8F3E8', c2: '#D6EEFF', t: '일정은\n**캘린더**로 한눈에', d: '날짜 칸에 일정이 배너로 보이고, 나만의 일정도 직접 추가할 수 있어요.', l: ['일정배너', '＋내일정추가', '주간시간표', '자동정리'] },
    { k: 'EXAM', e: '📝', c1: '#FFF1C9', c2: '#FFE0D2', t: '시험 준비는\n**기말고사** 탭에서', d: '내 선택과목만 모은 시간표를 사진으로 저장하고, 이동교실과 내 고사장 자리도 확인해요.', l: ['내시간표', '사진저장', '이동교실', '내자리', '유의사항'] },
    { k: 'GRADES', e: '📊', c1: '#E2DEFF', c2: '#D3E4FF', t: '학기별 등급 넣으면\n**총 내신**이 짠!', d: '1학년부터 입력해서 평균을 계산하고, 등급컷과 기말 목표 계산기도 쓸 수 있어요.', l: ['총내신평균', '등급컷', '내예상등급', '기말목표계산기'] },
    { k: 'FIRST STEP', e: '🎒', c1: '#FFD9E4', c2: '#FFE9C7', t: '제일 먼저 할 일,\n**내 정보**!', d: '2학기 선택과목 5개를 고르고 A~E 반을 정하면 시간표가 내 과목으로 바뀌고 내신이 열려요.', l: ['선택과목5개', 'A~E반정하기', '일과표사진저장'] },
    { k: 'SAFE', e: '🔒', c1: '#D5F2E3', c2: '#D9E8FF', t: '내 성적은\n**안전**해요', d: '점수와 내신은 암호화돼요. 관리자는 볼 수 없고, 나와 담임 선생님만 볼 수 있어요.', l: ['비밀번호는나만', '친구는못봐요', '잊으면선생님께'] },
    { k: 'ALERT', e: '🔔', c1: '#FFE3E8', c2: '#E6E1FF', t: '매일 아침\n**알림**으로 받아요', d: '일정·일과·급식을 알림장 알림으로 알려 드려요.\n켜도 나중에 더보기에서 언제든 끌 수 있어요!', l: ['아침알림장', '전날저녁알림', '시각선택'], alert: true },
    { k: 'START', e: '🚀', c1: '#6A7BFF', c2: '#9A6BF0', t: '준비 끝!\n**시작**해 볼까요?', d: '먼저 내 정보에서 선택과목을 골라 주세요.', l: [], final: true }
  ];
  function richTitle(t) {   // **강조** 를 형광펜 처리, 줄바꿈 유지
    var out = [];
    t.split('\n').forEach(function (line, li) {
      if (li) out.push(h('br'));
      line.split(/\*\*(.+?)\*\*/).forEach(function (seg, k) { if (!seg) return; out.push(k % 2 ? h('mark', { text: seg }) : document.createTextNode(seg)); });
    });
    return out;
  }
  function showTutorial(opts) {
    opts = opts || {};
    var N = TUT_STEPS.length, i = 0, busy = false;
    var bars = h('div', { class: 'cn-bars' }); TUT_STEPS.forEach(function () { bars.appendChild(h('i', null, [h('b')])); });
    var num = h('div', { class: 'cn-num' }), skip = h('button', { class: 'cn-skip', type: 'button', text: '건너뛰기' });
    var stage = h('div', { class: 'cn-stage' });
    var brand = h('div', { class: 'cn-brand' }, [logoSvg(), h('b', { text: '2-6 알림장' })]);
    var back = h('button', { class: 'cn-arrow', type: 'button', 'aria-label': '이전', text: '‹' }), next = h('button', { class: 'cn-next', type: 'button', text: '다음' });
    var card = h('div', { class: 'cn' }, [bars, h('div', { class: 'cn-top' }, [num, skip]), stage, h('div', { class: 'cn-foot' }, [brand, h('div', { class: 'cn-nav' }, [back, next])])]);
    var wrap = h('div', { class: 'modal cn-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '사용 안내' }, [card]);
    function paint() {
      var s = TUT_STEPS[i];
      card.style.setProperty('--c1', s.c1); card.style.setProperty('--c2', s.c2); card.classList.toggle('final', !!s.final);
      num.innerHTML = ''; num.appendChild(h('b', { text: ('0' + (i + 1)).slice(-2) })); num.appendChild(h('span', { text: ' / ' + ('0' + N).slice(-2) }));
      Array.prototype.forEach.call(bars.children, function (el, k) { el.className = k < i ? 'done' : (k === i ? 'on' : ''); });
      clear(stage);
      stage.appendChild(h('div', { class: 'cn-water', text: ('0' + (i + 1)).slice(-2) }));
      stage.appendChild(h('div', { class: 'cn-e', text: s.e }));
      stage.appendChild(h('div', { class: 'cn-k', text: s.k }));
      stage.appendChild(h('div', { class: 'cn-t' }, richTitle(s.t)));
      stage.appendChild(h('div', { class: 'cn-d', text: s.d }));
      var tags = h('div', { class: 'cn-tags' }); s.l.forEach(function (x, k) { var tg = h('span', { text: '#' + x }); tg.style.animationDelay = (0.4 + k * 0.12) + 's'; tags.appendChild(tg); });
      stage.appendChild(tags);
      if (s.alert && !(PREVIEW && PREVIEW.guest)) {   // 가입 직후 알림 켜기 유도 (버튼을 눌러야 브라우저 권한 창이 떠서 실수로 차단하는 일을 줄임)
        var slot = h('div', { class: 'cn-alert' }); stage.appendChild(slot);
        if (iosNeedsInstall()) slot.appendChild(h('small', { text: '아이폰은 홈 화면에 추가한 앱에서 더보기 → 알림을 켤 수 있어요.' }));
        else if (!PUSH_OK) slot.appendChild(h('small', { text: '이 브라우저는 알림을 지원하지 않아요.' }));
        else pushState().then(function (st) {
          clear(slot);
          if (st === 'on') { slot.appendChild(h('b', { text: '✅ 이미 켜져 있어요' })); return; }
          if (st === 'denied') { slot.appendChild(h('small', { text: '알림이 차단돼 있어요. 더보기 → 알림 설정에서 허용 방법을 볼 수 있어요.' })); return; }
          var eb = h('button', { class: 'cn-enable', type: 'button', text: '🔔 알림 켜기' });
          eb.addEventListener('click', function () { eb.disabled = true; pushEnable().then(function (r) { clear(slot); slot.appendChild(r === 'on' ? h('b', { text: '✅ 켰어요! 내일 아침부터 와요' }) : h('small', { text: '나중에 더보기 → 알림 설정에서 켤 수 있어요.' })); }).catch(function () { eb.disabled = false; }); });
          slot.appendChild(eb);
        });
      }
      back.style.visibility = i === 0 ? 'hidden' : 'visible'; skip.style.visibility = i === N - 1 ? 'hidden' : 'visible';
      next.textContent = i === N - 1 ? '시작하기' : '다음 →';
      stage.className = 'cn-stage in';
    }
    function go(to) {
      if (busy) return; busy = true;
      stage.className = 'cn-stage ' + (to < i ? 'out-prev' : 'out');
      setTimeout(function () { i = to; paint(); setTimeout(function () { busy = false; }, 320); }, 260);
    }
    function close() {
      document.removeEventListener('keydown', onKey);
      wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 350);
      if (!opts.replay) {
        if (!(PREVIEW && PREVIEW.guest)) store('tutorial26', 'done');
        if (DATA && DATA.tutorial) { DATA.tutorial = false; if (!(PREVIEW && PREVIEW.guest)) fetch('/api/tutorial-done', { method: 'POST', headers: { authorization: 'Bearer ' + load('tok26') } }).catch(function () {}); }   // 서버 표시 지우기
      }
    }
    function onKey(e) { if (e.key === 'ArrowRight') next.click(); else if (e.key === 'ArrowLeft' && i > 0) back.click(); else if (e.key === 'Escape') close(); }
    next.addEventListener('click', function () { if (i >= N - 1) { if (!busy) close(); } else go(i + 1); });
    back.addEventListener('click', function () { if (i > 0) go(i - 1); });
    skip.addEventListener('click', close);
    // 좌우 스와이프
    var sx = null; card.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    card.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (dx < -50 && i < N - 1) go(i + 1); else if (dx > 50 && i > 0) go(i - 1); });
    document.addEventListener('keydown', onKey);
    paint(); document.body.appendChild(wrap);
  }

  // ---------- 선택과목 명단 읽기 (엑셀·CSV·붙여넣기) ----------
  function splitLine(line) {
    var d = line.indexOf('\t') >= 0 ? '\t' : (line.indexOf(',') >= 0 ? ',' : null);
    if (!d) return line.trim().split(/\s{2,}|\s+/);
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) { var ch = line[i]; if (ch === '"') { q = !q; } else if (ch === d && !q) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur); return out;
  }
  function parseText(text) { return text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); }).map(splitLine); }
  function inflateRaw(u8) {
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(u8); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function readXlsx(buf) {   // .xlsx(zip) → 첫 시트의 2차원 표
    var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1, i;
    for (i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('zip'));
    var cnt = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), files = {}, dec = new TextDecoder();
    for (i = 0; i < cnt; i++) {
      var comp = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
      files[dec.decode(u8.slice(p + 46, p + 46 + nl))] = { comp: comp, csz: csz, lho: lho }; p += 46 + nl + el + cl;
    }
    function get(name) {
      var f = files[name]; if (!f) return Promise.resolve(null);
      var ds0 = f.lho + 30 + dv.getUint16(f.lho + 26, true) + dv.getUint16(f.lho + 28, true), raw = u8.slice(ds0, ds0 + f.csz);
      return (f.comp === 0 ? Promise.resolve(raw) : inflateRaw(raw)).then(function (b) { return dec.decode(b); });
    }
    var sheetName = Object.keys(files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort()[0];
    return Promise.all([get('xl/sharedStrings.xml'), get(sheetName)]).then(function (r) {
      var P = new DOMParser(), ss = [];
      if (r[0]) Array.prototype.forEach.call(P.parseFromString(r[0], 'text/xml').getElementsByTagName('si'), function (si) { ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
      var rows = [];
      Array.prototype.forEach.call(P.parseFromString(r[1] || '<x/>', 'text/xml').getElementsByTagName('c'), function (c) {
        var ref = c.getAttribute('r') || '', m = /^([A-Z]+)(\d+)$/.exec(ref); if (!m) return;
        var col = 0; for (var k = 0; k < m[1].length; k++) col = col * 26 + (m[1].charCodeAt(k) - 64); col--;
        var rI = parseInt(m[2], 10) - 1, t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
        if (t === 's' && v) val = ss[parseInt(v.textContent, 10)] || ''; else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join(''); else if (v) val = v.textContent;
        (rows[rI] = rows[rI] || [])[col] = val;
      });
      return rows.filter(Boolean);
    });
  }
  // 표 → 학생별 {n, name, el2[], blocks{}} (과목명은 교육과정 편성표 이름과 맞춤)
  function mapOfficial(rows, students) {
    var opts = window.ELECTIVES.sem2.options, byName = {}, out = [], skipped = 0;
    students.forEach(function (s) { byName[normName(s.name)] = s; });
    function matchOpt(txt) {
      var n = normName(txt), ex = opts.filter(function (o) { return normName(o.n) === n; })[0];
      if (ex) return ex;
      var part = opts.filter(function (o) { return n.indexOf(normName(o.n)) >= 0; }).sort(function (x, y) { return y.n.length - x.n.length; });
      return part[0] || null;
    }
    rows.forEach(function (row) {
      var cells = row.map(function (c) { return String(c == null ? '' : c).trim(); }), st = null, nn = null;
      cells.forEach(function (c) { var s = byName[normName(c)]; if (s && !st) st = s; });
      cells.slice(0, 3).forEach(function (c) { if (nn === null && /^\d{1,3}$/.test(c)) nn = parseInt(c, 10); });
      if (!st && nn) st = students.filter(function (s) { return s.n === nn; })[0] || null;
      if (!st) { skipped++; return; }
      var el = [], bl = {};
      cells.forEach(function (c, ci) {
        if (!c || normName(c) === normName(st.name) || /^\d{1,3}$/.test(c)) return;
        var letter = null, name = c;
        var m = /^(.*?)[\s(\[:\-·]*([A-E])\s*반?\s*[)\]]?$/.exec(c) || /^([A-E])\s*반?\s*[:\-·]?\s*(.+)$/.exec(c);
        if (m) { if (/^[A-E]$/.test(m[1])) { letter = m[1]; name = m[2]; } else { name = m[1]; letter = m[2]; } }
        var o = matchOpt(name);
        if (o) { if (el.indexOf(o.n) < 0) el.push(o.n); if (letter) bl[o.n] = letter; return; }
        if (/^[A-E]$/.test(c) && ci > 0) { var prev = matchOpt(cells[ci - 1]); if (prev) bl[prev.n] = c; }
      });
      out.push({ n: st.n, name: st.name, el2: el, blocks: bl });
    });
    return { rows: out, skipped: skipped };
  }
  function readUploadFile(file) {
    var nm = file.name.toLowerCase();
    if (/\.(xlsx|xlsm)$/.test(nm)) return file.arrayBuffer().then(readXlsx);
    if (/\.(csv|tsv|txt)$/.test(nm) || /^text\//.test(file.type)) return file.text().then(parseText);
    return Promise.resolve(null);   // 그 외(PDF·사진·한글 등)는 자동으로 못 읽음 → 원본 보관
  }
  function uploadRaw(file) {
    return file.arrayBuffer().then(function (buf) {
      return fetch('/api/teacher/upload', { method: 'POST', headers: { authorization: 'Bearer ' + load('tok26'), 'x-filename': encodeURIComponent(file.name), 'content-type': file.type || 'application/octet-stream' }, body: buf }).then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); });
    });
  }

  // ---------- 관리자 대시보드 (가입 현황 · 받은 제출 · 업로드 파일) ----------
  function aApi(path, body) {
    return fetch('/api/admin/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + (load('tok26') || ''), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); });
  }
  function dlFile(key, name) {
    fetch('/api/admin/file?key=' + encodeURIComponent(key), { headers: { authorization: 'Bearer ' + load('tok26') } }).then(function (r) { return r.blob(); }).then(function (bl) {
      var u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    });
  }
  var adminCache = null;
  function renderAdmin() {
    var p = document.getElementById('panel-admin'); if (!p || !DATA || !DATA.me.admin) return; clear(p);
    var onlyNo = false, last = adminCache;
    var skelGrid = h('div', { class: 'adm-skel-grid' }, [h('div', { class: 'adm-skel-box' }), h('div', { class: 'adm-skel-box' }), h('div', { class: 'adm-skel-box' }), h('div', { class: 'adm-skel-box' }), h('div', { class: 'adm-skel-box' })]);
    var top = h('div', { class: 'card' }, [head('ADMIN', '관리자 대시보드'), h('div', { class: 'card-b' }, [skelGrid])]);
    var body = h('div', { class: 'adm-fade' }, [h('div', { class: 'adm-skel-card' }), h('div', { class: 'adm-skel-card' })]);
    p.appendChild(top); p.appendChild(body);
    function load2(force) {
      return aApi('overview').then(function (j) {
        if (!j._ok) throw new Error('x');
        var same = last && !force && last.students.length === j.students.length && last.submissions.length === j.submissions.length && last.uploads.length === j.uploads.length;
        adminCache = last = j;
        if (!same) draw(!force);
      }).catch(function () { if (!last) { clear(top.lastChild); top.lastChild.appendChild(h('div', { class: 'empty', text: '불러오지 못했어요. 다시 눌러 주세요.' })); clear(body); } });
    }
    function draw(anim) {
      var j = last, S = j.students, cnt = function (f) { return S.filter(f).length; };
      var refresh = h('button', { class: 'linkbtn', type: 'button', text: '↻ 새로고침' });
      refresh.addEventListener('click', function () { refresh.textContent = '불러오는 중…'; load2(true); });
      var stat = function (l, v, s) { return h('div', { class: 'adm-stat' }, [h('small', { text: l }), h('b', { text: v }), s ? h('em', { text: s }) : null]); };
      var t = j.teachers[0];
      clear(top.lastChild);
      top.lastChild.appendChild(h('div', { class: 'adm-stats' }, [
        stat('가입', cnt(function (s) { return s.active; }) + ' / ' + S.length, '명'),
        stat('선생님 공유', String(cnt(function (s) { return s.shared; })), '명'),
        stat('학교 명단 반영', String(cnt(function (s) { return s.official; })), '명'),
        stat('받은 제출', String(j.submissions.length), '건'),
        stat('선생님 로그인', t ? (t.loggedIn ? '완료' : '아직') : '-', t ? t.name : '')]));
      top.lastChild.appendChild(h('div', { class: 'note-sm', text: '관리자는 암호화된 성적·내신은 볼 수 없어요. 가입 여부, 공유 여부, 학생이 보낸 선택과목·파일만 보여요.  마지막 갱신 ' + new Date(j.at).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }) }));
      top.lastChild.appendChild(refresh);
      if (anim) animateSwap(top.lastChild, '');
      clear(body);
      var bcc2 = boardControlCard(); if (bcc2) body.appendChild(bcc2); body.appendChild(jongryeAdminCard()); body.appendChild(classroomAlertCard()); body.appendChild(remoteCard()); body.appendChild(cleanLogCard()); body.appendChild(outLogCard());   // 전자칠판 띄우기는 맨 위
      var pnow = h('button', { class: 'btn out', type: 'button', text: '📣 지금 알림장 푸시 보내기 (테스트·재발송)' });
      pnow.addEventListener('click', function () { if (!confirm('알림을 켠 모든 학생에게 지금 오늘의 알림장을 보낼까요?')) return; pnow.disabled = true; aApi('push-now', {}).then(function (j) { pnow.disabled = false; alert(j._ok ? '보냄 ' + j.sent + '건 · 실패 ' + j.failed + '건 · 만료 정리 ' + j.gone + '건 · 건너뜀(보낼 내용 없음) ' + j.skipped + '명' : '실행하지 못했어요.'); }); });
      var reqOn = DATA.pushRequired !== false, reqSw = h('button', { class: 'sw' + (reqOn ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': reqOn ? 'true' : 'false', 'aria-label': '알림 필수' }, [h('i')]);
      reqSw.addEventListener('click', function () { var nv = !(DATA.pushRequired !== false); reqSw.disabled = true; aApi('setting', { pushRequired: nv }).then(function (j) { reqSw.disabled = false; if (!j._ok) { alert('바꾸지 못했어요.'); return; } DATA.pushRequired = nv; reqSw.classList.toggle('on', nv); reqSw.setAttribute('aria-checked', nv ? 'true' : 'false'); }); });
      body.appendChild(h('div', { class: 'card' }, [head('NOTIFICATION', '알림장 푸시'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '알림을 켠 학생에게만 가요. 시각은 학생마다 정해요(기본 아침 7:30, 저녁 20:00).' }),
        h('div', { class: 'push-row' }, [h('div', null, [h('b', { text: '알림 필수' }), h('small', { text: '켜면 학생이 알림을 켜기 전에는 앱을 못 써요 (교사·관리자 제외)' })]), reqSw]), pnow])]));
      body.appendChild(msgComposer());

      // 학생 표
      var tgl = h('button', { class: 'linkbtn', type: 'button', text: onlyNo ? '전체 보기' : '미가입만 보기' });
      tgl.addEventListener('click', function () { onlyNo = !onlyNo; draw(); });
      var rows = S.filter(function (s) { return !onlyNo || !s.active; }).map(function (s) {
        var ok = function (v, t) { return h('span', { class: 'adm-dot' + (v ? ' on' : ''), title: t, text: v ? '●' : '○' }); };
        return h('div', { class: 'adm-row' + (s.active ? '' : ' off') }, [h('span', { class: 'srow-n', text: s.n + '번' }), h('span', { class: 'srow-name', text: s.name }), ok(s.active, '가입'), ok(s.shared, '선생님 공유'), ok(s.official, '학교 명단'), h('span', { class: 'adm-sub', text: s.subs ? '✉' + s.subs : '' })]);
      });
      body.appendChild(h('div', { class: 'card' }, [head('STUDENTS', '학생 현황'), h('div', { class: 'card-b' }, [
        h('div', { class: 'adm-legend' }, [h('span', { text: '가입' }), h('span', { text: '공유' }), h('span', { text: '명단' }), h('span', { text: '제출' })]), tgl].concat(rows))]));

      // 받은 제출
      var inbox = j.submissions.length ? j.submissions.map(function (s) {
        var when = new Date(s.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        var kids = [h('div', { class: 'ev-title' }, [s.n + '번 ' + s.name, h('span', { class: 'chip', text: when })])];
        if (s.text) kids.push(h('div', { class: 'sub-text', text: s.text }));
        if (s.file) { var d1 = h('button', { class: 'linkbtn', type: 'button', text: '📎 ' + s.file.name + ' (' + Math.max(1, Math.round(s.file.size / 1024)) + 'KB) 받기' }); d1.addEventListener('click', function () { dlFile(s.key, s.file.name); }); kids.push(d1); }
        if (s.text) {
          var ap = h('button', { class: 'linkbtn', type: 'button', text: '글 읽어서 적용' });
          ap.addEventListener('click', function () {
            var cells = s.text.split(/[\n,;、\/·]+/).map(function (x) { return x.trim(); }).filter(Boolean), m = mapOfficial([[s.name].concat(cells)], S), r0 = m.rows[0];
            if (!r0 || !r0.el2.length) { alert('과목을 찾지 못했어요. 직접 확인해 주세요.'); return; }
            if (!confirm(s.n + '번 ' + s.name + '의 선택과목을 이렇게 적용할까요?\n' + r0.el2.map(function (n) { return n + (r0.blocks[n] ? '(' + r0.blocks[n] + ')' : ''); }).join(', ') + (r0.el2.length !== 5 ? '\n⚠ ' + r0.el2.length + '과목만 읽었어요' : ''))) return;
            aApi('official', { rows: [{ n: r0.n, el2: r0.el2, blocks: r0.blocks }] }).then(function (r) { alert(r._ok ? '적용했어요.' : '적용하지 못했어요.'); load2(); });
          });
          kids.push(ap);
        }
        var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' });
        del.addEventListener('click', function () { if (confirm('이 제출을 지울까요?')) aApi('submission-delete', { key: s.key }).then(load2); });
        kids.push(del);
        return h('div', { class: 'sub-item' }, kids);
      }) : [h('div', { class: 'empty', text: '아직 받은 제출이 없어요.' })];
      body.appendChild(h('div', { class: 'card' }, [head('INBOX', '학생이 보낸 선택과목'), h('div', { class: 'card-b' }, inbox)]));

      // 업로드된 파일 (선생님이 올린 명단 원본)
      var ups = j.uploads.length ? j.uploads.map(function (u) {
        var d2 = h('button', { class: 'linkbtn', type: 'button', text: '받기' }); d2.addEventListener('click', function () { dlFile(u.key, u.name || 'file'); });
        return h('div', { class: 'srow adm-up' }, [h('span', { class: 'srow-name', text: u.name || u.key }), h('span', { class: 'srow-st', text: Math.max(1, Math.round((u.size || 0) / 1024)) + 'KB' }), h('span', { class: 'srow-st', text: u.by || '' }), d2]);
      }) : [h('div', { class: 'empty', text: '올라온 파일이 없어요.' })];
      body.appendChild(h('div', { class: 'card' }, [head('FILES', '올라온 명단 파일'), h('div', { class: 'card-b' }, ups)]));
    }
    if (last) draw(false);
    load2(!last);
  }

  // ---------- 교사 도구 ----------
  function tApi(path, body) {
    return fetch('/api/teacher/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + (load('tok26') || ''), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); });
  }
  function renderTeacher() {
    var p = document.getElementById('panel-teacher'); clear(p);
    p.appendChild(h('div', { class: 'greet' }, [h('div', { class: 'greet-hi', text: DATA.me.name + ' 선생님, 안녕하세요 👋' }), h('div', { class: 'greet-s', text: DATA.className + ' 교사 도구' })]));
    var bcc = boardControlCard(); if (bcc) p.appendChild(bcc); p.appendChild(jongryeAdminCard()); p.appendChild(classroomAlertCard()); p.appendChild(remoteCard()); p.appendChild(cleanLogCard()); p.appendChild(outLogCard());   // 수업 의견 보드(전자칠판) — 선생님 화면 맨 위
    p.appendChild(dailyCard());
    p.appendChild(msgComposer());


    // 부반장의 쪽지: 전체 선택과목 명단 요청 (명단이 다 올라올 때까지 맨 위에 표시, 로그인 때 팝업으로 한 번)
    var noteSlot = h('div'); p.appendChild(noteSlot);
    Promise.all([tApi('official'), tApi('students')]).then(function (res) {
      var have = Object.keys(res[0].official || {}).length, total = (res[1].students || []).length;
      if (!total || have >= total) return;
      var tn = DATA.teacherNote || {}, from = tn.from || '부반장';
      var body = tn.text || '선생님 안녕하세요, ' + from + '입니다. 알림장이 학생마다 선택과목에 맞게 시간표·자리·내신을 보여줄 수 있도록, 2학년 6반 전체 학생의 선택과목 명단(가능하면 A~E 반까지)을 올려 주시면 좋겠어요. 형식은 아무거나 괜찮아요. 엑셀·CSV·복사 붙여넣기는 바로 반영되고, PDF·사진·한글 파일도 올리시면 제가 읽어서 넣을게요.';
      function goRoster() { var c = document.getElementById('roster-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      var banner = h('button', { class: 'nudge notice-b', type: 'button' }, [h('b', { text: '📩 ' + from + '의 쪽지 · 전체 명단을 올려 주세요' }), h('small', { text: '현재 ' + have + ' / ' + total + '명 반영됨 · 아무 형식, 파일 가능 →' })]);
      banner.addEventListener('click', goRoster); noteSlot.appendChild(banner);
      if (have === 0 && load('tnote26') !== 'done') {   // 처음 한 번 팝업
        var go = h('button', { class: 'btn', type: 'button', text: '명단 올리러 가기 →' }), later = h('button', { class: 'linkbtn', type: 'button', text: '나중에 할게요' });
        var card = h('div', { class: 'modal-card welcome' }), wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, [card]);
        function close() { store('tnote26', 'done'); wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 300); }
        card.appendChild(h('div', { class: 'wl-head' }, [h('span', { class: 'wl-av', text: '📩' }), h('div', null, [h('b', { text: from + '의 쪽지' }), h('small', { text: '2-6 알림장' })])]));
        card.appendChild(h('div', { class: 'wl-bubble', text: body }));
        card.appendChild(go); card.appendChild(later);
        go.addEventListener('click', function () { close(); setTimeout(goRoster, 350); }); later.addEventListener('click', close);
        document.body.appendChild(wrap);
      }
    });

    // 선택과목 명단 올리기 (엑셀·CSV·붙여넣기는 자동으로 읽고, 그 외 파일은 원본을 보관)
    var fileIn = h('input', { type: 'file', class: 'field', 'aria-label': '명단 파일 (아무 형식)' });
    var paste = h('textarea', { class: 'field', rows: '4', placeholder: '엑셀에서 복사해서 붙여넣어도 돼요 (번호, 이름, 선택과목 5개, 반)', 'aria-label': '명단 붙여넣기' });
    var readBtn = h('button', { class: 'btn', type: 'button', text: '읽기 / 올리기' }), omsg = h('div', { class: 'note-sm' }), prev = h('div'), applyBtn = h('button', { class: 'btn', type: 'button', text: '학생 화면에 적용' });
    applyBtn.hidden = true; var parsed = null;
    readBtn.addEventListener('click', function () {
      omsg.textContent = ''; clear(prev); applyBtn.hidden = true; parsed = null;
      var f = fileIn.files && fileIn.files[0], txt = paste.value.trim();
      if (!f && !txt) { omsg.textContent = '파일을 고르거나 명단을 붙여넣어 주세요.'; return; }
      readBtn.disabled = true; omsg.textContent = '읽는 중…';
      var rowsP = f ? readUploadFile(f).catch(function () { return null; }) : Promise.resolve(parseText(txt));
      var rawP = f ? uploadRaw(f).catch(function () { return { _ok: false }; }) : Promise.resolve(null);   // 파일은 항상 원본도 보관
      Promise.all([rowsP, rawP, tApi('students')]).then(function (res) {
        readBtn.disabled = false;
        var rows = res[0], saved = res[1], students = res[2].students || [];
        if (!rows) { omsg.textContent = saved && saved._ok ? '이 형식은 자동으로 읽을 수 없어서 파일을 그대로 보관했어요. 운영자가 읽어서 반영해 줄게요. ✅' : '이 형식은 읽지 못했고 파일 보관도 실패했어요. 다른 형식으로 다시 올려 주세요.'; return; }
        var m = mapOfficial(rows, students); parsed = m.rows;
        if (!m.rows.length) { omsg.textContent = '학생을 찾지 못했어요. 이름이나 번호가 들어 있는지 확인해 주세요.' + (saved && saved._ok ? ' (파일은 보관했어요)' : ''); return; }
        omsg.textContent = m.rows.length + '명 읽음' + (m.skipped ? ' · 학생이 아닌 줄 ' + m.skipped + '개 제외' : '') + '. 확인 후 [적용]을 눌러 주세요.' + (saved && saved._ok ? ' (원본 파일도 보관했어요)' : '');
        m.rows.forEach(function (r) {
          var bad = r.el2.length !== 5;
          prev.appendChild(h('div', { class: 'srow-sum' + (bad ? ' warn' : ''), text: r.n + '번 ' + r.name + ' · ' + r.el2.length + '과목' + (bad ? ' ⚠' : '') + ' · ' + r.el2.map(function (n) { return n + (r.blocks[n] ? '(' + r.blocks[n] + ')' : ''); }).join(', ') }));
        });
        applyBtn.hidden = false;
      }).catch(function () { readBtn.disabled = false; omsg.textContent = '읽는 중 문제가 생겼어요.'; });
    });
    applyBtn.addEventListener('click', function () {
      if (!parsed) return; applyBtn.disabled = true;
      tApi('official', { rows: parsed.map(function (r) { return { n: r.n, el2: r.el2, blocks: r.blocks }; }) }).then(function (j) {
        applyBtn.disabled = false; omsg.textContent = j._ok ? j.saved + '명의 선택과목을 학생 화면에 반영했어요. ✅ (학생이 다시 열면 학교 명단 기준으로 바뀌어요)' : '적용하지 못했어요.'; if (j._ok) { applyBtn.hidden = true; clear(prev); }
      });
    });
    p.appendChild(h('div', { class: 'card', id: 'roster-card' }, [head('ROSTER', '선택과목 명단 올리기'), h('div', { class: 'card-b' }, [
      h('div', { class: 'note-sm', text: '학교 수강 신청 결과를 아무 형식으로나 올려 주세요. 엑셀(.xlsx)·CSV·텍스트는 자동으로 읽고, PDF·사진·한글(hwp) 등은 파일을 그대로 보관해요. 선택과목은 암호화하지 않고 저장돼요.' }),
      fileIn, paste, readBtn, omsg, prev, applyBtn])]));

    // 학생이 보낸 선택과목 목록
    var subBox = h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '불러오는 중…' })]);
    p.appendChild(h('div', { class: 'card' }, [head('INBOX', '학생이 보낸 선택과목'), subBox]));
    function drawSubs() {
      Promise.all([tApi('submissions'), tApi('students')]).then(function (res) {
        var subs = res[0].submissions || [], students = res[1].students || []; clear(subBox);
        if (!subs.length) { subBox.appendChild(h('div', { class: 'empty', text: '아직 받은 게 없어요.' })); return; }
        subs.forEach(function (s) {
          var when = new Date(s.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
          var kids = [h('div', { class: 'ev-title' }, [s.n + '번 ' + s.name, h('span', { class: 'chip', text: when })])];
          if (s.text) kids.push(h('div', { class: 'sub-text', text: s.text }));
          var btns = h('div', { class: 'af-btns' });
          if (s.file) {
            var dl = h('button', { class: 'linkbtn', type: 'button', text: '📎 ' + s.file.name + ' (' + Math.round(s.file.size / 1024) + 'KB) 받기' });
            dl.addEventListener('click', function () {
              fetch('/api/teacher/submission-file?key=' + encodeURIComponent(s.key), { headers: { authorization: 'Bearer ' + load('tok26') } }).then(function (r) { return r.blob(); }).then(function (bl) {
                var u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = s.file.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
              });
            });
            kids.push(dl);
          }
          if (s.text) {
            var ap = h('button', { class: 'linkbtn', type: 'button', text: '글 읽어서 적용' });
            ap.addEventListener('click', function () {
              var cells = s.text.split(/[\n,;、\/·]+/).map(function (x) { return x.trim(); }).filter(Boolean);
              var m = mapOfficial([[s.name].concat(cells)], students), r0 = m.rows[0];
              if (!r0 || !r0.el2.length) { alert('과목을 찾지 못했어요. 직접 확인해 주세요.'); return; }
              if (!confirm(s.n + '번 ' + s.name + '의 선택과목을 이렇게 적용할까요?\n' + r0.el2.map(function (n) { return n + (r0.blocks[n] ? '(' + r0.blocks[n] + ')' : ''); }).join(', ') + (r0.el2.length !== 5 ? '\n⚠ ' + r0.el2.length + '과목만 읽었어요' : ''))) return;
              tApi('official', { rows: [{ n: r0.n, el2: r0.el2, blocks: r0.blocks }] }).then(function (j) { alert(j._ok ? '적용했어요.' : '적용하지 못했어요.'); });
            });
            kids.push(ap);
          }
          var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' });
          del.addEventListener('click', function () { if (confirm('이 제출을 지울까요?')) tApi('submission-delete', { key: s.key }).then(drawSubs); });
          kids.push(del);
          subBox.appendChild(h('div', { class: 'sub-item' }, kids));
        });
      });
    }
    drawSubs();

    // 1) 일정·공지 올리기
    var kind = h('select', { class: 'field', 'aria-label': '종류' }, [h('option', { value: 'event', text: '일정 (날짜 있음)' }), h('option', { value: 'notice', text: '공지 (날짜 없음)' })]);
    var title = h('input', { class: 'field', type: 'text', maxlength: '80', placeholder: '제목 (예: 수행평가 제출)' });
    var date = h('input', { class: 'field', type: 'date', 'aria-label': '날짜' });
    var end = h('input', { class: 'field', type: 'date', 'aria-label': '끝나는 날(선택)' });
    var note = h('input', { class: 'field', type: 'text', maxlength: '120', placeholder: '메모 / 공지 내용 (선택)' });
    var link = h('input', { class: 'field', type: 'url', placeholder: '링크 (선택, https://…)' });
    var msg = h('div', { class: 'badmsg' }), post = h('button', { class: 'btn', type: 'button', text: '올리기' });
    var dateRow = h('div', null, [h('label', { class: 'af-l' }, ['날짜', date]), h('label', { class: 'af-l' }, ['끝나는 날 (여러 날일 때만)', end])]);
    kind.addEventListener('change', function () { dateRow.hidden = kind.value === 'notice'; });
    post.addEventListener('click', function () {
      msg.textContent = '';
      if (!title.value.trim()) { msg.textContent = '제목을 넣어 주세요.'; return; }
      if (kind.value === 'event' && !date.value) { msg.textContent = '날짜를 골라 주세요.'; return; }
      var body = { op: 'add', kind: kind.value, title: title.value, link: link.value || undefined };
      if (kind.value === 'event') { body.date = date.value; body.end = end.value || undefined; body.note = note.value; } else body.text = note.value;
      post.disabled = true;
      tApi('content', body).then(function (j) {
        post.disabled = false;
        if (!j._ok) { msg.textContent = '올리지 못했어요. 입력을 확인해 주세요.'; return; }
        return fetch('/api/data', { headers: { authorization: 'Bearer ' + load('tok26') }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { DATA = d; renderTeacher(); renderToday(); });
      }).catch(function () { post.disabled = false; msg.textContent = '연결에 실패했어요.'; });
    });
    p.appendChild(h('div', { class: 'card' }, [head('POST', '일정·공지 올리기'), h('div', { class: 'card-b' }, [kind, title, dateRow, note, link, msg, post,
      h('div', { class: 'note-sm', text: '올리면 학생 화면의 일정·공지에 바로 나와요. (참여자 명단·자세한 공고문은 아직 직접 요청해 주세요)' })])]));

    // 2) 올라간 일정·공지 관리
    var mk = [];
    (DATA.notices || []).forEach(function (n) { mk.push({ k: 'notice', title: n.title, sub: '공지' + (n.text ? ' · ' + n.text : '') }); });
    DATA.events.filter(listable).sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (e) { mk.push({ k: 'event', title: e.title, date: e.date, sub: fmt(e.date) + (e.end ? '~' + fmt(e.end) : '') + (e.note ? ' · ' + e.note : '') }); });
    p.appendChild(h('div', { class: 'card' }, [head('MANAGE', '올라간 일정·공지'), h('div', { class: 'card-b' }, mk.map(function (m) {
      var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' });
      del.addEventListener('click', function () {
        if (!confirm('"' + m.title + '"을(를) 지울까요? 학생 화면에서도 사라져요.')) return;
        tApi('content', { op: 'delete', kind: m.k, title: m.title, date: m.date }).then(function () {
          return fetch('/api/data', { headers: { authorization: 'Bearer ' + load('tok26') }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { DATA = d; renderTeacher(); renderToday(); });
        });
      });
      return h('div', { class: 'ev' }, [h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title', text: m.title }), h('div', { class: 'ev-sub', text: m.sub })]), del]);
    }))]));

    // 3) 학생 현황 · 비밀번호 초기화
    var box = h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '불러오는 중…' })]);
    p.appendChild(h('div', { class: 'card' }, [head('STUDENTS', '학생 현황'), box]));
    function drawStudents() {
      Promise.all([tApi('students'), loadShares()]).then(function (res) { var j = res[0]; var shares = res[1] || {};
        clear(box); if (!j.students) { box.appendChild(h('div', { class: 'empty', text: '불러오지 못했어요.' })); return; }
        var on = j.students.filter(function (s) { return s.active; }).length;
        var nsh = j.students.filter(function (s) { return shares[String(s.n)]; }).length;
        box.appendChild(h('div', { class: 'note-sm', text: '가입 ' + on + ' / ' + j.students.length + '명 · 성적 공유 ' + nsh + '명. 학생의 점수·내신·선택과목은 선생님 전용으로 암호화돼 공유돼요(운영자·다른 학생은 못 봐요). 비밀번호 초기화하면 학생은 반 코드로 다시 설정하고 저장한 점수는 사라져요.' }));
        j.students.forEach(function (s) {
          var rst = h('button', { class: 'linkbtn del-b', type: 'button', text: '초기화' }); rst.disabled = !s.active;
          rst.addEventListener('click', function () {
            if (!confirm(s.n + '번 ' + s.name + ' 학생의 비밀번호를 초기화할까요?')) return;
            tApi('reset', { n: s.n }).then(drawStudents);
          });
          var view = h('button', { class: 'linkbtn', type: 'button', text: '화면 보기' });
          view.addEventListener('click', function () { enterPreview(s.n, s.name); });
          var sh = shares[String(s.n)], sumTxt = '';
          if (sh) {
            var pr = sh.prefs || {}, ns = pr.naesin && pr.naesin.sems ? nsTotal(pr.naesin.sems) : null;
            sumTxt = '선택 ' + (pr.el2 || []).length + '/5' + (ns && ns.avg != null ? ' · 내신 ' + nsFmt(ns.avg) : '') + ' · 점수 ' + Object.keys(sh.scores || {}).filter(function (k) { return k.indexOf('perf-') !== 0; }).length + '과목';
          }
          box.appendChild(h('div', { class: 'srow-wrap' }, [h('div', { class: 'srow' }, [h('span', { class: 'srow-n', text: s.n + '번' }), h('span', { class: 'srow-name', text: s.name }),
            h('span', { class: 'srow-st' + (s.active ? ' on' : ''), text: s.active ? (sh ? '공유' : '가입') : '아직' }), view, rst]), sumTxt ? h('div', { class: 'srow-sum', text: sumTxt }) : null]));
        });
      });
    }
    drawStudents();
  }

  // ---------- 더보기 (업데이트 내역 · 만든 사람) ----------
  var KIND = { feature: ['새 기능', 'new'], design: ['디자인', 'design'], fix: ['수정', 'fix'] };
  function cleanCard() {   // 이달 청소배정표 (내 당번은 강조)
    var c = DATA.clean; if (!c || !Array.isArray(c.zones)) return null;
    var me = DATA.me && DATA.me.name, mine = 0, rows = [];
    c.zones.forEach(function (z) {
      (z.rows || []).forEach(function (r, i) {
        var isMe = (r.who || []).indexOf(me) >= 0, isHand = r.handover === me; if (isMe || isHand) mine++;
        var place = z.zone + (r.task ? ' · ' + r.task : '') + (z.note && i === 0 ? ' [' + z.note + ']' : '');
        rows.push(h('div', { class: 'cl-row' + (isMe ? ' me' : isHand ? ' hand' : '') }, [h('div', { class: 'cl-p', text: place }), h('div', { class: 'cl-w', text: r.who.join(', ') + (r.handover ? ' (인수인계: ' + r.handover + ')' : '') })]));
      });
    });
    var det = h('details', { class: 'card el-card cl-card' }, [h('summary', { class: 'el-sum' }, [h('div', null, [h('div', { class: 'eyebrow', text: 'CLEANING' }), h('h2', { text: '🧹 ' + (c.title || '청소배정표') })]), h('span', { class: 'el-count', text: mine ? '내 당번 있음' : '' })]), h('div', { class: 'el-body' }, rows)]);
    if (mine) det.setAttribute('open', '');
    return det;
  }
  function renderMore() {
    var p = document.getElementById('panel-more'); if (!p || !DATA) return; clear(p);
    try { renderCheerTab(); } catch (e) {}
    var isOther = DATA.me && DATA.me.role === 'other';
    if (!PREVIEW && DATA.me.role !== 'teacher' && !isOther) p.appendChild(pushCard());
    if (!isOther) p.appendChild(jongryeMoreCard());
    if (!PREVIEW && window.Game26) { var lite = !(DATA.me.role === 'teacher' || DATA.me.admin), gb = h('button', { class: 'btn', type: 'button', text: '🎮 게임 시작' }); gb.addEventListener('click', function () { window.Game26.hub({ lite: lite }); }); p.appendChild(h('div', { class: 'card' }, [head('MINI GAME', '🎮 미니게임'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: lite ? '🏓 맞드라이브 탁구(각자 패드에서 1:1 실시간 대결) · ♟️ 수강신청 체스(방을 만들어 친구들과 같은 판으로 롤토체스)' : '⚔️ 2인 대전(한 화면을 둘로 나눠 마주 보고 결투: 🔥 버튼으로 발사, 가운데 선은 못 넘어요) · ⭕ 원 그리기(한 번에 원을 그려 정확도 도전)' }), gb])])); }
    var clc = isOther ? null : cleanCard(); if (clc) p.appendChild(clc);
    var about = DATA.about || {}, ups = (DATA.updates || []).slice().sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : 0; });
    p.appendChild(h('div', { class: 'card' }, [head('UPDATES', '업데이트 내역'), h('div', { class: 'card-b' },
      ups.length ? ups.map(function (u) {
        var k = KIND[u.kind] || ['업데이트', 'new'], d = new Date(toUTC(u.date));
        return h('div', { class: 'up' }, [h('div', { class: 'up-top' }, [h('span', { class: 'up-k ' + k[1], text: k[0] }), h('span', { class: 'up-d', text: (d.getUTCMonth() + 1) + '/' + d.getUTCDate() })]),
          h('div', { class: 'up-t', text: u.title }), u.detail ? h('div', { class: 'up-s', text: u.detail }) : null]);
      }) : [h('div', { class: 'empty', text: '아직 업데이트 기록이 없어요.' })])]));
    if (DATA.me.role !== 'teacher' && !isOther) {
      var again = h('button', { class: 'btn', type: 'button', text: '📖 사용 가이드 다시 보기' }); again.addEventListener('click', function () { showTutorial({ replay: true }); });
      p.appendChild(h('div', { class: 'card' }, [head('GUIDE', '사용 가이드'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '처음 들어왔을 때 본 안내를 다시 볼 수 있어요.' }), again])]));
    }
    var people = (about.people || []).map(function (x) { return h('div', { class: 'me-row' }, [h('span', { text: x.role }), h('b', { text: x.name })]); });
    var notes = (about.notes || []).map(function (n) { return h('div', { class: 'note-sm', text: n }); });
    p.appendChild(h('div', { class: 'card' }, [head('CREDITS', '만든 사람'), h('div', { class: 'card-b' }, people.concat(notes))]));
  }

  // ---------- 내신 추이 그래프 (SVG) ----------
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, kids) {
    var el = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) el.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function nsChart(sems, mode, instant) {   // mode: 'g5' (5등급제) | 'g9' (9등급제 환산 범위의 가운데 값)
    var W = 340, H = 214, L = 34, R = 14, T = 20, B = 40, iw = W - L - R, ih = H - T - B;
    var is9 = mode === 'g9', lo = 1, hi = is9 ? 9 : 5, ticks = is9 ? [1, 3, 5, 7, 9] : [1, 2, 3, 4, 5];
    var conv = function (v) { if (v == null) return null; if (!is9) return v; var c = conv9(v); return c ? (c.min + c.max) / 2 : null; };
    var X = function (i) { return L + (NS_SEMS.length === 1 ? iw / 2 : iw * i / (NS_SEMS.length - 1)); };
    var Y = function (v) { return T + ih * (v - lo) / (hi - lo); };   // 위쪽이 1등급(좋음)
    var cs = 0, cc = 0, pts = [], cum = [];
    NS_SEMS.forEach(function (sm, i) {
      var r = semAvg(nsRows(sems, sm[0])); if (r.credits) { cs += r.sum; cc += r.credits; }
      var v = conv(r.avg), cv = conv(cc ? cs / cc : null);
      pts.push(v == null ? null : { x: X(i), y: Y(v), v: v, i: i, f: !!NS_FUT[sm[0]] });
      cum.push(cv == null ? null : { x: X(i), y: Y(cv), v: cv, i: i });
    });
    function path(arr) { var d = '', pen = false; arr.forEach(function (p) { if (!p) { pen = false; return; } d += (pen ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' '; pen = true; }); return d.trim(); }
    var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart' + (instant ? ' instant' : ''), role: 'img', 'aria-label': '학기별 내신 추이 그래프' });
    svg.appendChild(sv('defs', null, [sv('linearGradient', { id: 'cg1', x1: '0', x2: '1', y1: '0', y2: '0' }, [sv('stop', { offset: '0', 'stop-color': '#3B6CF5' }), sv('stop', { offset: '.55', 'stop-color': '#8A5BE6' }), sv('stop', { offset: '1', 'stop-color': '#E85AA0' })])]));
    ticks.forEach(function (t) {   // 눈금과 가로선
      svg.appendChild(sv('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), class: 'ch-grid' }));
      svg.appendChild(sv('text', { x: L - 8, y: Y(t) + 3.5, class: 'ch-ytxt', 'text-anchor': 'end' }, [String(t)]));
    });
    NS_SEMS.forEach(function (sm, i) { svg.appendChild(sv('text', { x: X(i), y: H - 20, class: 'ch-xtxt', 'text-anchor': 'middle' }, [sm[1].replace('학년 ', '-').replace('학기', '').replace('1학', '1').replace('2학', '2').replace('3학', '3')])); });
    NS_SEMS.forEach(function (sm, i) { svg.appendChild(sv('text', { x: X(i), y: H - 6, class: 'ch-xtxt sub', 'text-anchor': 'middle' }, [sm[1].slice(0, 3)])); });
    var dc = path(cum);
    if (dc) svg.appendChild(sv('path', { d: dc, class: 'ch-cum', pathLength: '1' }));      // 누적 평균(점선)
    var dl = path(pts);
    if (dl) svg.appendChild(sv('path', { d: dl, class: 'ch-line', pathLength: '1', stroke: 'url(#cg1)' }));   // 학기 평균(실선)
    pts.forEach(function (p) {
      if (!p) return;
      svg.appendChild(sv('circle', { cx: p.x, cy: p.y, r: 5, class: 'ch-dot' + (p.f ? ' fut' : ''), style: 'animation-delay:' + (0.25 + p.i * 0.18) + 's' }));
      svg.appendChild(sv('text', { x: p.x, y: Math.max(12, p.y - 11), class: 'ch-val' + (p.f ? ' fut' : ''), 'text-anchor': 'middle', style: 'animation-delay:' + (0.3 + p.i * 0.18) + 's' }, [(Math.round(p.v * 100) / 100).toFixed(2)]));
    });
    var any = pts.some(Boolean);
    if (!any) svg.appendChild(sv('text', { x: W / 2, y: H / 2 - 6, class: 'ch-empty', 'text-anchor': 'middle' }, ['등급을 넣으면 그래프가 그려져요']));
    return svg;
  }

  // ---------- 내신 (학기별 등급 입력 → 총 내신 평균) ----------
  var NS_SEMS = [['1-1', '1학년 1학기'], ['1-2', '1학년 2학기'], ['2-1', '2학년 1학기'], ['2-2', '2학년 2학기'], ['3-1', '3학년 1학기']];
  var NS_FUT = { '2-2': 1, '3-1': 1 };   // 아직 성적이 안 나온 학기: 흐리게, 재미로 해보는 용도
  var NS_BASE = {   // 편성표의 공통·일반 과목 (이름, 단위, 내신 반영 기본값). 반영 여부는 학교 기준에 맞게 직접 바꿀 수 있어요
    '1-1': [['공통국어1', 4], ['공통수학1', 4], ['공통영어1', 4], ['한국사1', 3], ['통합사회1', 4], ['통합과학1', 4], ['과학탐구실험1', 1, 1], ['체육Ⅰ', 2, 1], ['음악/미술', 2, 1], ['기술·가정/정보', 3]],
    '1-2': [['공통국어2', 4], ['공통수학2', 4], ['공통영어2', 4], ['한국사2', 3], ['통합사회2', 4], ['통합과학2', 4], ['과학탐구실험2', 1, 1], ['체육Ⅱ', 2, 1], ['음악/미술', 2, 1], ['정보/기술·가정', 3]],
    '2-1': [['문학', 4], ['대수', 4], ['영어Ⅰ', 4], ['스포츠문화', 1, 1], ['음악 연주와 창작/미술 창작', 2, 1]],
    '2-2': [['화법과 언어', 4], ['미적분Ⅰ', 4], ['영어Ⅱ', 4], ['스포츠과학', 1, 1], ['음악 연주와 창작/미술 창작', 2, 1]],
    '3-1': [['독서와 작문', 3], ['확률과 통계', 3], ['심화 영어', 3], ['스포츠생활1', 2, 1]]   // 2025학년도 입학생 교육과정 편성표(변경안) 기준
  };
  // 2022 개정: 융합선택 과목은 성취도(A~E)만 나오고 석차등급이 없어요
  function elTag(name) {
    var E = window.ELECTIVES, nn = normName(name), t = null;
    if (E) Object.keys(E).forEach(function (k) { (E[k].options || []).forEach(function (o) { if (t == null && normName(o.n) === nn) t = o.t || ''; }); });
    return t;
  }
  function noRank(name) { var t = elTag(name); return !!t && t.indexOf('융합') >= 0; }   // 융합선택만 석차등급 없음 (진로선택은 석차등급 나옴)
  // 3-1에 저장본이 있어도 공통 과목(독서와 작문·확률과 통계·심화 영어)이 빠졌으면 채움 (직접 삭제한 과목은 다시 넣지 않음)
  function ensure31(sems) {
    if (!sems['3-1']) return false;
    var gone = Array.isArray(sems._d31) ? sems._d31 : [], ch = false;
    NS_BASE['3-1'].slice().reverse().forEach(function (b) {
      if (gone.indexOf(b[0]) >= 0) return;
      if (!sems['3-1'].some(function (r) { return normName(r.n) === normName(b[0]); })) { sems['3-1'].unshift({ n: b[0], cr: b[1], g: 0, x: b[2] ? 1 : 0 }); ch = true; }
    });
    if (!sems._c31) {   // 예전 기본값(4단위)으로 들어가 있던 공통 과목을 편성표대로 3단위로 한 번만 고침
      sems['3-1'].forEach(function (r) { var b = NS_BASE['3-1'].filter(function (x) { return normName(x[0]) === normName(r.n); })[0]; if (b && r.cr === 4 && b[1] === 3) { r.cr = 3; ch = true; } });
      sems._c31 = 1; ch = true;
    }
    if (ch) nsSave(sems);
    return ch;
  }
  function nsLoad() { var s = (prefLoad().naesin || {}).sems; return s && typeof s === 'object' ? s : {}; }
  function nsSave(sems) { var p2 = prefLoad(); p2.naesin = { sems: sems }; prefSave(p2); }
  function nsDefault(key) {
    var rows = (NS_BASE[key] || []).map(function (r) { return { n: r[0], cr: r[1], g: 0, x: r[2] ? 1 : 0 }; });
    var pr = prefLoad(), picks = key === '2-1' ? pr.el1 : key === '2-2' ? pr.el2 : key === '3-1' ? pr.y3s1 : null;   // 내 정보에서 고른 선택과목 불러오기
    (picks || []).forEach(function (n) { rows.push({ n: n, cr: 3, g: 0, x: noRank(n) ? 1 : 0 }); });
    if (key === '2-1') (pr.el1lib || []).forEach(function (n) { rows.push({ n: n, cr: 2, g: 0, x: 1 }); });
    if (key === '3-1') (pr.y3s1art || []).forEach(function (n) { rows.push({ n: n, cr: 2, g: 0, x: 1 }); });
    return rows;
  }
  function nsRows(sems, key) { return sems[key] || nsDefault(key); }
  function semAvg(rows) {
    var s = 0, c = 0; rows.forEach(function (r) { if (!r.x && r.g >= 1 && r.g <= 5 && r.cr > 0) { s += r.g * r.cr; c += r.cr; } });
    return { avg: c ? s / c : null, credits: c, sum: s };
  }
  function nsTotal(sems, assume) {
    var s = 0, c = 0, n = 0;
    NS_SEMS.forEach(function (sm) { var r = semAvg(nsRows(sems, sm[0])); if (r.credits) { s += r.sum; c += r.credits; n++; } });
    return { avg: c ? s / c : null, credits: c, sems: n, sum: s, c: c };
  }
  function nsStat() { var t = nsTotal(nsLoad()); return t.avg == null ? null : t; }
  var nsFmtPre = 0;
  // 5등급제 평균 → 9등급제 환산 범위 (충청남도교육청 진학정보 내신 변환 규칙표, 2026 기준)
  function conv9(avg) {
    if (avg == null || !window.CONV9) return null;
    var x = Math.round(avg * 100); if (x < 100 || x > 500) return null;
    var r = window.CONV9.rows[x - 100]; return r ? { min: r[1], max: r[2] } : null;
  }
  function c9txt(avg) { var c = conv9(avg); return c ? c.min.toFixed(2) + ' ~ ' + c.max.toFixed(2) + '등급' : '-'; }
  var c9State = { open: false, val: '' };   // 직접 입력 칸 상태(내신을 고쳐서 카드가 다시 그려져도 유지)
  function c9card(avg) {
    var by = (window.CONV9 && window.CONV9.baseYear) || '2026';
    var main = h('div', { class: 'c9-main' }, [h('small', { text: '9등급제로 환산 (참고)' }), h('b', { text: avg == null ? '-' : c9txt(avg) })]);
    var inp = h('input', { class: 'field c9-in', type: 'text', inputmode: 'decimal', placeholder: '5등급제 평균 (1.00~5.00)', 'aria-label': '5등급제 평균 직접 입력' }), out = h('div', { class: 'c9-out', text: '숫자를 넣으면 9등급제 범위가 나와요.' });
    function calcManual() {
      var v = inp.value.trim().replace(',', '.'); c9State.val = inp.value;
      if (!v) { out.textContent = '숫자를 넣으면 9등급제 범위가 나와요.'; return; }
      if (!/^\d+(\.\d{1,2})?$/.test(v) || +v < 1 || +v > 5) { out.textContent = '1.00~5.00 사이 숫자(소수 둘째 자리까지)로 넣어 주세요.'; return; }
      out.textContent = '5등급제 ' + (+v).toFixed(2) + ' → 9등급제 ' + c9txt(+v) + ' 사이';
    }
    inp.addEventListener('input', calcManual);
    inp.value = c9State.val; if (c9State.val) calcManual();
    var tbl = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(function (g) { return h('div', { class: 'c9-row' }, [h('span', { text: g.toFixed(2) }), h('b', { text: c9txt(g) })]); });
    return h('div', { class: 'c9' }, [main,
      h('div', { class: 'note-sm', text: avg == null ? '내신 등급을 넣으면 9등급제 환산 범위가 나와요.' : '5등급제 평균 ' + nsFmt(avg) + '은 9등급제로 ' + c9txt(avg) + ' 사이예요.' }),
      (function () { var d = enhanceDetails(h('details', { class: 'gc-more' }, [h('summary', { text: '직접 입력해서 환산 · 대표값 표' }), inp, out, h('div', { class: 'c9-tbl' }, [h('div', { class: 'c9-row hd' }, [h('span', { text: '5등급제' }), h('span', { text: '9등급제 범위' })])].concat(tbl))])); if (c9State.open) d.setAttribute('open', ''); d.addEventListener('toggle', function () { c9State.open = d.open; }); return d; })(),
      h('div', { class: 'note-sm c9-src', text: '대학마다 환산 방식이 달라서 참고용이에요. 출처: 충청남도교육청 진학정보(jinhakai.pen.go.kr) 내신 변환 · ' + by + ' 기준' })]);
  }
  var nsFmt = function (v) { return v == null ? '-' : (Math.round(v * 100) / 100).toFixed(2); };

  function renderNaesin() {
    var p = document.getElementById('ns-main'); if (!p || !DATA) return; clear(p);
    var nPicked = myElectives().length;
    if (nPicked < 5) {   // 선택과목을 먼저 골라야 성적(내신)을 입력할 수 있음
      var go = h('button', { class: 'btn', type: 'button', text: '선택과목 고르러 가기 →' });
      go.addEventListener('click', function () { goTab('me'); });
      if (PREVIEW) { p.appendChild(h('div', { class: 'card' }, [head('LOCKED', pvEmpty()), h('div', { class: 'card-b' }, [h('div', { class: 'gate-ic', text: '🔐' }), h('div', { class: 'note-sm', text: pvEmptyDesc() })])])); return; }
      p.appendChild(h('div', { class: 'card' }, [head('LOCKED', '먼저 선택과목을 골라 주세요'), h('div', { class: 'card-b' }, [
        h('div', { class: 'gate-ic', text: '🔐' }),
        h('div', { class: 'note-sm', text: '내신(학기별 성적)은 2학기 선택과목(택5)을 먼저 고른 뒤에 입력할 수 있어요. 지금 ' + nPicked + ' / 5 선택했어요.' }),
        go])]));
      return;
    }
    var sems = nsLoad();
    ensure31(sems);
    var summary = h('div', { class: 'card ns-sum' }), cards = h('div');
    p.appendChild(h('div', { class: 'note-sm ns-intro', text: '학기별로 과목의 등급(1~5)과 단위수를 넣으면 단위수 가중 평균을 계산해요. 체육·예술·과학탐구실험 등은 기본으로 평균에서 빼 뒀고, 학교 기준에 맞게 "반영"을 켜고 끌 수 있어요.' }));
    p.appendChild(secureNote(!!load('gk26')));
    var chartCard = h('div', { class: 'card ns-chart' }), chartMode = 'g5';
    p.appendChild(summary); p.appendChild(chartCard); p.appendChild(cards);
    var chartSvgWrap = h('div'), chartNote = h('span', { class: 'ch-note' });
    var chartSeg = h('div', { class: 'seg' });
    [['5등급제', 'g5'], ['9등급제 환산', 'g9']].forEach(function (m) {
      var b = h('button', { class: 'seg-b', type: 'button', text: m[0], 'aria-pressed': chartMode === m[1] ? 'true' : 'false' });
      b.addEventListener('click', function () {
        if (chartMode === m[1]) return;
        chartMode = m[1];
        Array.prototype.forEach.call(chartSeg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        syncPill(chartSeg, b);
        drawChart(false);
      });
      chartSeg.appendChild(b);
    });
    registerPill(chartSeg, function () { return chartSeg.querySelector('.seg-b[aria-pressed="true"]'); });
    chartCard.appendChild(h('div', { class: 'card-b' }, [
      h('div', { class: 'ns-ch-h' }, [h('div', null, [h('div', { class: 'eyebrow', text: 'TREND' }), h('h2', { text: '학기별 추이' })]), chartSeg]),
      chartSvgWrap,
      h('div', { class: 'ch-legend' }, [h('span', { class: 'lg' }, [h('i', { class: 'ln' }), '학기 평균']), h('span', { class: 'lg' }, [h('i', { class: 'ln dash' }), '누적 평균']), chartNote])
    ]));
    function drawChart(instant) {
      clear(chartSvgWrap);
      chartSvgWrap.appendChild(nsChart(sems, chartMode, !!instant));
      chartNote.textContent = '위쪽일수록 좋은 등급' + (chartMode === 'g9' ? ' · 9등급제는 환산 범위의 가운데 값' : '');
    }

    function persist() { nsSave(sems); drawSummary(); drawChart(true); }
    function drawSummary() {
      clear(summary);
      var t = nsTotal(sems);
      var per = NS_SEMS.map(function (sm) { var r = semAvg(nsRows(sems, sm[0])), c9 = conv9(r.avg); return h('div', { class: 'ns-per' + (NS_FUT[sm[0]] ? ' fut' : '') }, [h('small', { text: sm[1] }), h('b', { text: r.avg == null ? '-' : nsFmt(r.avg) }), h('em', { text: c9 ? '9등급 ' + c9.min.toFixed(2) + '~' + c9.max.toFixed(2) : '' })]); });
      var kids = [h('div', { class: 'eyebrow', text: '총 내신 평균 (단위수 가중)' }), h('div', { class: 'ns-avg', text: nsFmt(t.avg) }),
        h('div', { class: 'note-sm', text: t.avg == null ? '아래에 등급을 넣으면 계산돼요.' : t.sems + '개 학기 · 반영 ' + t.credits + '단위' }), h('div', { class: 'ns-pers' }, per), c9card(t.avg)];
      // 이번 학기(2-2) 가정: 아직 등급이 없는 학기의 평균을 가정해서 총 평균을 미리 보기
      var r22 = nsRows(sems, '2-2'), cr22 = r22.reduce(function (a, r) { return a + (!r.x && r.cr > 0 ? r.cr : 0); }, 0), has22 = semAvg(r22).credits > 0;
      if (!has22 && cr22 > 0) {
        var base = nsTotal(sems), out = h('div', { class: 'ns-what-v' }), rng = h('input', { class: 'semrange', type: 'range', min: '1', max: '5', step: '0.1', value: '2.5', 'aria-label': '2학년 2학기 가정 평균 등급' });
        var upd = function () {
          var x = parseFloat(rng.value), c = base.c + cr22, tot = (base.sum + x * cr22) / c;
          clear(out); out.appendChild(h('div', null, ['2학년 2학기를 평균 ', h('b', { text: x.toFixed(1) }), '등급으로 받으면 → 총 평균 ', h('b', { class: 'ns-accent', text: nsFmt(tot) }), h('small', { class: 'c9-what', text: ' (9등급제 ' + c9txt(tot) + ')' })]));
        };
        rng.addEventListener('input', upd); upd();
        kids.push(h('div', { class: 'ns-what' }, [h('div', { class: 'needs-h', text: '🎚 이번 학기(2-2) 가정해 보기' }), rng, h('div', { class: 'rr' }, [h('span', { text: '1등급' }), h('span', { text: '5등급' })]), out,
          h('div', { class: 'note-sm', text: '2-2 반영 ' + cr22 + '단위 기준 · 기말이 끝나고 등급을 넣으면 이 가정은 사라져요.' })]));
      }
      summary.appendChild(h('div', { class: 'card-b' }, kids));
    }
    function drawCards() {
      clear(cards);
      NS_SEMS.forEach(function (sm, si) {
        var key = sm[0], rows = nsRows(sems, key), avgEl = h('span', { class: 'ns-savg' }), c9El = h('small', { class: 'ns-c9' }), meta = h('span', { class: 'el-gcount' });
        var list = h('div', { class: 'ns-rows' }), panelOpen = null;   // 선택과목 추가 패널: 여러 개 고르는 동안 열린 채로 유지
        function head2() { var r = semAvg(rows), c9 = conv9(r.avg); avgEl.textContent = r.avg == null ? '-' : nsFmt(r.avg); c9El.textContent = c9 ? '9등급제 ' + c9.min.toFixed(2) + ' ~ ' + c9.max.toFixed(2) : ''; meta.textContent = r.credits + '단위'; }
        function save() { sems[key] = rows; persist(); head2(); }
        function drawRows() {
          clear(list);
          rows.forEach(function (r, ri) {
            var on = h('button', { class: 'ns-on' + (r.x ? '' : ' on'), type: 'button', 'aria-pressed': r.x ? 'false' : 'true', title: '내신 반영', text: r.x ? '제외' : '반영' });
            on.addEventListener('click', function () { r.x = r.x ? 0 : 1; on.className = 'ns-on' + (r.x ? '' : ' on'); on.textContent = r.x ? '제외' : '반영'; on.setAttribute('aria-pressed', r.x ? 'false' : 'true'); save(); });
            var nm = h('input', { class: 'ns-name', type: 'text', maxlength: '24', value: r.n, 'aria-label': '과목명' });
            nm.addEventListener('input', function () { r.n = nm.value; save(); });
            var cr = h('input', { class: 'ns-cr', type: 'number', min: '1', max: '9', step: '1', value: String(r.cr), 'aria-label': '단위수', inputmode: 'numeric' });
            cr.addEventListener('input', function () { r.cr = Math.max(0, Math.min(9, parseInt(cr.value, 10) || 0)); save(); });
            var gs = h('div', { class: 'ns-g' });
            [1, 2, 3, 4, 5].forEach(function (g) {
              var b = h('button', { class: 'ns-gb g' + g + (r.g === g ? ' on' : ''), type: 'button', 'aria-pressed': r.g === g ? 'true' : 'false', text: String(g) });
              b.addEventListener('click', function () { r.g = r.g === g ? 0 : g; Array.prototype.forEach.call(gs.children, function (x, k) { var o = r.g === k + 1; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o ? 'true' : 'false'); }); save(); });
              gs.appendChild(b);
            });
            var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제', 'aria-label': r.n + ' 삭제' });
            del.addEventListener('click', function () { if (key === '3-1' && NS_BASE['3-1'].some(function (b) { return b[0] === r.n; })) { sems._d31 = (sems._d31 || []).concat([r.n]); } rows.splice(ri, 1); save(); drawRows(); });
            list.appendChild(h('div', { class: 'ns-row' + (r.x ? ' off' : '') }, [h('div', { class: 'ns-r1' }, [nm, cr, on]), noRank(r.n) ? h('div', { class: 'ns-nr', text: '석차등급 없음 · 융합선택 (성취도만)' }) : null, h('div', { class: 'ns-r2' }, [gs, del])]));
          });
          // 2학년 선택과목은 내 정보에서 고르지 않았어도 여기서 바로 골라 추가할 수 있게
          if (key === '2-1' || key === '2-2' || key === '3-1') {
            var EL = window.ELECTIVES, opts = key === '2-1' ? EL.sem1.options.concat(EL.liberal.options.map(function (o) { return Object.assign({ lib: 1 }, o); })) : key === '3-1' ? EL.y3s1.options.concat(EL.y3s1art.options.map(function (o) { return Object.assign({ lib: 1 }, o); })) : EL.sem2.options;
            var have = function (n) { return rows.some(function (r) { return normName(r.n) === normName(n); }); };
            var hasEl = opts.some(function (o) { return have(o.n); });
            if (!hasEl) list.appendChild(h('div', { class: 'note-sm ns-hint', text: sm[1] + ' 선택과목이 아직 없어요. 아래에서 내가 들은 과목을 골라 추가해 주세요.' }));
            var wrapC = h('div', { class: 'el-chips' }), byG = {}, order = [];
            opts.forEach(function (o) { var g = o.lib ? '교양' : o.g; if (!byG[g]) { byG[g] = []; order.push(g); } byG[g].push(o); });
            order.forEach(function (g) {
              wrapC.appendChild(h('div', { class: 'el-g', text: g }));
              var wg = h('div', { class: 'el-chips' });
              byG[g].forEach(function (o) {
                var on = have(o.n), b = h('button', { class: 'el-chip' + (on ? ' on dis' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', text: o.n });
                b.addEventListener('click', function () { if (have(o.n)) return; rows.push({ n: o.n, cr: o.lib ? 2 : 3, g: 0, x: o.lib || noRank(o.n) ? 1 : 0 }); panelOpen = true; save(); drawRows(); });
                wg.appendChild(b);
              });
              wrapC.appendChild(wg);
            });
            var pan = enhanceDetails(h('details', { class: 'gc-more ns-addpanel' }, [h('summary', { text: '＋ 선택과목 골라서 추가' }), wrapC]));
            if (panelOpen === null ? !hasEl : panelOpen) pan.setAttribute('open', '');
            pan.addEventListener('toggle', function () { panelOpen = pan.open; });
            list.appendChild(pan);
          }
          var add = h('button', { class: 'linkbtn', type: 'button', text: '＋ 과목 직접 추가' });
          add.addEventListener('click', function () { rows.push({ n: '', cr: 3, g: 0, x: 0 }); save(); drawRows(); var ins = list.querySelectorAll('.ns-name'); if (ins.length) ins[ins.length - 1].focus(); });
          list.appendChild(add);
          var inc = rows.filter(function (r) { return !r.x && noRank(r.n); });
          if (inc.length) {
            var ex = h('button', { class: 'linkbtn', type: 'button', text: '석차등급 없는 과목 ' + inc.length + '개 내신에서 제외' });
            ex.addEventListener('click', function () { inc.forEach(function (r) { r.x = 1; }); save(); drawRows(); });
            list.appendChild(ex);
          }
          // 선택과목을 내 정보에서 새로 고른 경우 불러오기
          if (key === '2-1' || key === '2-2' || key === '3-1') {
            var picks = (prefLoad()[key === '2-1' ? 'el1' : key === '3-1' ? 'y3s1' : 'el2'] || []).filter(function (n) { return !rows.some(function (r) { return r.n === n; }); });
            if (picks.length) {
              var imp = h('button', { class: 'linkbtn', type: 'button', text: '내 선택과목 ' + picks.length + '개 불러오기' });
              imp.addEventListener('click', function () { picks.forEach(function (n) { rows.push({ n: n, cr: 3, g: 0, x: noRank(n) ? 1 : 0 }); }); save(); drawRows(); });
              list.appendChild(imp);
            }
          }
        }
        head2(); drawRows();
        var box = enhanceDetails(h('details', { class: 'card el-card' + (NS_FUT[key] ? ' fut' : '') }, [h('summary', { class: 'el-sum' }, [h('div', null, [h('div', { class: 'eyebrow', text: key + ' · 평균' + (NS_FUT[key] ? ' · 아직 성적 전 · 재미로 해보기 ✨' : '') }), h('h2', null, [sm[1] + ' ', avgEl]), c9El]), meta]), h('div', { class: 'el-body' }, [list])]));
        if (si >= 2) box.setAttribute('open', '');
        cards.appendChild(box);
      });
    }
    drawSummary(); drawChart(); drawCards();
  }

  // ---------- 보안 안내 문구 ----------
  function secureBanner(compact) {
    var rows = [['🙅', '관리자', '저장된 내용을 볼 수 없어요'], ['👤', '나', '내 비밀번호로 볼 수 있어요'], ['👩‍🏫', '담임 선생님', '선생님 전용 열쇠로 볼 수 있어요'], ['🚫', '다른 친구들', '볼 수 없어요']];
    var det = enhanceDetails(h('details', { class: 'secure-det' }, [h('summary', { text: '자세히 보기' }), h('ul', null, [
      h('li', null, [h('b', { text: '암호 방식 ' }), 'AES-256-GCM(변조까지 감지하는 인증 암호화) + 선생님 공유용 RSA-OAEP']),
      h('li', null, [h('b', { text: '열쇠 ' }), '내 비밀번호 + PBKDF2-SHA256 20만 회로 내 기기 안에서만 만들어요. 비밀번호와 열쇠는 서버로 보내지 않아요.']),
      h('li', null, [h('b', { text: '서버 저장 ' }), '점수·내신은 저장되기 전에 이미 내 기기에서 암호화돼, 서버에는 읽을 수 없는 암호문만 있어요.']),
      h('li', null, [h('b', { text: '선택과목 ' }), '학교 수강 명단 기준으로 선생님이 올린 선택과목·반 정보는 암호화 대상이 아니에요. (성적이 아닌 학교 명단 정보)']),
      h('li', null, [h('b', { text: '선생님 공유 ' }), '선생님이 학생 지도에 쓰도록, 점수·내신·내가 고른 선택과목의 사본이 선생님 전용 열쇠로 암호화돼 함께 저장돼요. 개인 일정은 공유하지 않아요.']),
      h('li', null, [h('b', { text: '비밀번호 분실 ' }), '열쇠를 복구할 수 없어서, 초기화하면 저장된 점수는 사라져요.']),
      h('li', null, [h('b', { text: '주의 ' }), '내 비밀번호를 아는 사람은 볼 수 있어요. 짧은 비밀번호(6자 미만)는 암호가 약해요. 비밀번호는 나만 알고 있어야 해요.'])
        ].concat(parseInt(load('pwlen26') || '99', 10) < 6 ? [h('li', { class: 'weak' }, [h('b', { text: '⚠ 약한 비밀번호 ' }), '지금 비밀번호가 6자 미만이라 암호가 약해요. 6자 이상으로 바꾸는 걸 권장해요. (담임 선생님께 초기화 요청 후 다시 설정)'])] : []))]));
    return h('div', { class: 'secure-big compact' }, [
      h('div', { class: 'sb-head' }, [h('span', { class: 'sb-ic', text: '🔒' }), h('div', null, [h('div', { class: 'sb-t', text: '내 성적은 암호화돼요' }), h('div', { class: 'sb-s', text: '관리자는 볼 수 없고, 나와 담임 선생님만 볼 수 있어요' })])]),
      det]);
  }
  // 열쇠가 없는 기기(이전 버전으로 로그인한 상태): 비밀번호를 한 번 넣으면 그 자리에서 열쇠를 만들어 암호화를 켬
  function enableBox() {
    var pw = h('input', { class: 'field', type: 'password', placeholder: '내 비밀번호', autocomplete: 'current-password', 'aria-label': '내 비밀번호' });
    var btn = h('button', { class: 'btn', type: 'button', text: '암호화 켜기' }), err = h('div', { class: 'badmsg' });
    function go() {
      if (!pw.value || !DATA || !DATA.me) return;
      btn.disabled = true; err.textContent = '확인 중…';
      api('/api/login', { name: DATA.me.name, number: DATA.me.n, secret: pw.value }).then(function (j) {
        if (j.status === 429) { btn.disabled = false; err.textContent = '많이 틀렸어요. 10분 뒤에 다시 시도하세요.'; return; }
        if (j.status !== 200 || j.setup) { btn.disabled = false; err.textContent = '비밀번호가 맞지 않아요.'; return; }
        store('tok26', j.token); store('pwlen26', String(pw.value.length));
        return rememberKey(pw.value, DATA.me.n).then(function () { return syncScores(); }).then(function () { pushShare(); setTimeout(function () { location.reload(); }, 600); });
      }).catch(function () { btn.disabled = false; err.textContent = '연결에 실패했어요.'; });
    }
    btn.addEventListener('click', go); pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    return h('div', { class: 'sb-enable' }, [h('div', { class: 'sb-warn', text: '이 기기는 아직 암호화 열쇠가 없어요. 비밀번호를 한 번 입력하면 열쇠를 만들어 암호화 저장과 동기화를 켜요.' }), h('div', { class: 'sb-enable-row' }, [pw, btn]), err]);
  }
  function secureNote(synced) {
    var card = secureBanner(true);
    if (!synced) card.insertBefore(enableBox(), card.lastChild);
    return card;
  }
  // 로그인 직후 한 번 크게 알려 주기
  function showSecureModal() {
    var seen = false; try { seen = !!localStorage.getItem('secack26'); } catch (e) {}
    if (seen || (DATA && DATA.me && DATA.me.role === 'teacher') || PREVIEW) return;
    var ok = h('button', { class: 'btn', type: 'button', text: '확인했어요' });
    var wrap = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, [h('div', { class: 'modal-card' }, [secureBanner(false), ok])]);
    ok.addEventListener('click', function () { try { localStorage.setItem('secack26', '1'); } catch (e) {} wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 300); });
    document.body.appendChild(wrap);
  }

  // ---------- 내 정보 (선택과목) ----------
  // 선생님이 올린 학교 기준 선택과목 명단이 있으면 내 선택으로 반영 (학생 화면에서는 잠금)
  function applyOfficial() {
    var off = DATA && DATA.official; if (!off || PREVIEW) return;
    var pr = prefLoad(), changed = false;
    if (JSON.stringify(pr.el2 || []) !== JSON.stringify(off.el2 || [])) { pr.el2 = off.el2.slice(); changed = true; }
    var bl = Object.assign({}, pr.blocks || {});
    Object.keys(bl).forEach(function (n) { if (off.el2.indexOf(n) < 0) delete bl[n]; });
    Object.keys(off.blocks || {}).forEach(function (n) { if (bl[n] !== off.blocks[n]) { Object.keys(bl).forEach(function (m) { if (bl[m] === off.blocks[n] && m !== n) delete bl[m]; }); bl[n] = off.blocks[n]; } });
    if (JSON.stringify(bl) !== JSON.stringify(pr.blocks || {})) { pr.blocks = bl; changed = true; }
    // 내신 2학기(2-2)에 학교 기준 선택과목 반영: 이미 저장된 학기 표에도 빠진 과목을 추가(입력한 등급은 그대로), 점수를 안 넣은 다른 선택과목 행은 정리
    var nsv = (pr.naesin && pr.naesin.sems) || null, rows2 = nsv && nsv['2-2'];
    if (Array.isArray(rows2) && Array.isArray(off.el2)) {
      var optNames = {}; ((window.ELECTIVES && window.ELECTIVES.sem2 && window.ELECTIVES.sem2.options) || []).forEach(function (o) { optNames[o.n] = 1; });
      var kept = rows2.filter(function (r) { return !(optNames[r.n] && off.el2.indexOf(r.n) < 0 && !(r.g >= 1)); }), have = {};
      kept.forEach(function (r) { have[r.n] = 1; });
      off.el2.forEach(function (n) { if (!have[n]) kept.push({ n: n, cr: 3, g: 0, x: noRank(n) ? 1 : 0 }); });
      if (JSON.stringify(kept) !== JSON.stringify(rows2)) { nsv['2-2'] = kept; changed = true; }
    }
    if (changed) prefSave(pr);
  }
  function pruneElectives() {   // 개설되지 않아 목록에서 빠진 2학기 과목을 이미 골라 둔 경우 정리
    if (PREVIEW || !window.ELECTIVES || !window.ELECTIVES.sem2) return;
    var ok = {}; window.ELECTIVES.sem2.options.forEach(function (o) { ok[o.n] = 1; });
    var pr = prefLoad(); if (!Array.isArray(pr.el2)) return;
    var keep = pr.el2.filter(function (n) { return ok[n]; });
    if (keep.length === pr.el2.length) return;
    var gone = pr.el2.filter(function (n) { return !ok[n]; });
    pr.el2 = keep; if (pr.blocks) gone.forEach(function (n) { delete pr.blocks[n]; });
    prefSave(pr);
  }
  function myElectives() { var v = prefLoad().el2; return Array.isArray(v) ? v : []; }
  var SEM_CARDS = [
    { eyebrow: '2학년 · 지금', title: '2학기', open: true, groups: [['el2', 'sem2']] },
    { eyebrow: '3학년 · 내년', title: '3학년 1학기', groups: [['y3s1', 'y3s1'], ['y3s1art', 'y3s1art']] },
    { eyebrow: '3학년 · 내년', title: '3학년 2학기', groups: [['y3s2', 'y3s2'], ['y3s2lib', 'y3s2lib']] },
    { eyebrow: '2학년 · 지난 학기', title: '1학기', groups: [['el1', 'sem1'], ['el1lib', 'liberal']] }
  ];
  function renderMe() {
    var p = document.getElementById('panel-me'); if (!p || !DATA) return; clear(p);
    var E = window.ELECTIVES, me = DATA.me, prefs = prefLoad();
    var gcNames = {};   // 등급컷 자료가 있는 과목
    if (GC) GC.subjects.forEach(function (s) { gcNames[normName(s.subject)] = 1; });

    p.appendChild(h('div', { class: 'card' }, [head('MY ACCOUNT', '내 정보'), h('div', { class: 'card-b' }, [
      h('div', { class: 'me-row' }, [h('span', { text: '이름' }), h('b', { text: me.name })]),
      h('div', { class: 'me-row' }, [h('span', { text: '번호' }), h('b', { text: me.n + '번' })]),
      h('div', { class: 'me-row' }, [h('span', { text: '반' }), h('b', { text: DATA.className })]),
      h('div', { class: 'me-row' }, [h('span', { text: '기숙사' }), h('b', { text: me.dorm ? '기숙사생 · ' + me.dorm + '호' : '통학생' })])
    ])]));

    // 한 학기 = 한 카드. 선택과목·교양(예술)은 칸을 나눠서 따로 고름
    function semCard(cfg) {
      var count = h('span', { class: 'el-count' }), sels = {}, groups = [];
      var content = h('div', { class: 'el-body' });
      function total() {
        var need = 0, have = 0;
        groups.forEach(function (g) { need += g.def.pick; have += Math.min(sels[g.key].length, g.def.pick); });
        count.textContent = have + ' / ' + need + ' 선택';
      }
      cfg.groups.forEach(function (gc, gi) {
        var key = gc[0], def = E[gc[1]];
        var sel = (Array.isArray(prefs[key]) ? prefs[key] : []).slice(); sels[key] = sel; groups.push({ key: key, def: def });
        var gcount = h('span', { class: 'el-gcount' }), btns = [];
        function update() {
          gcount.textContent = sel.length + ' / ' + def.pick;
          btns.forEach(function (x) {
            var on = sel.indexOf(x.o.n) >= 0, full = !on && sel.length >= def.pick;
            x.b.classList.toggle('on', on); x.b.classList.toggle('dis', full); x.b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          total();
        }
        var sec = h('div', { class: 'el-sec' }, [h('div', { class: 'el-sh' }, [h('div', null, [h('b', { text: def.title }), h('small', { text: '택' + def.pick + ' · ' + def.credits + '학점' + (key === 'el2' && DATA.official ? ' · ✓ 학교 명단 기준' : '') })]), gcount])]);
        var byG = {}, order = [];
        def.options.forEach(function (o) { if (!byG[o.g]) { byG[o.g] = []; order.push(o.g); } byG[o.g].push(o); });
        order.forEach(function (g) {
          sec.appendChild(h('div', { class: 'el-g', text: g }));
          var wrap = h('div', { class: 'el-chips' });
          byG[g].forEach(function (o) {
            var b = h('button', { class: 'el-chip', type: 'button', 'aria-pressed': 'false', text: o.n });
            if (key === 'el2' && gcNames[normName(o.n)]) b.appendChild(h('i', { class: 'el-dot', title: '등급컷 자료 있음' }));
            b.addEventListener('click', function () {
              if (key === 'el2' && DATA.official) return;   // 학교 명단 기준이라 바꿀 수 없음
              var on = sel.indexOf(o.n) >= 0, full = !on && sel.length >= def.pick;
              if (on) sel.splice(sel.indexOf(o.n), 1); else if (!full) sel.push(o.n); else return;
              prefs[key] = sel; prefSave(prefs); update();
              if (key === 'el2') {
                syncCta(); GC_STATE = GC_STATE === 'done' ? 'dirty' : GC_STATE; renderHome(); refreshTable();
                if (typeof drawBlocks === 'function') { drawBlocks(); refreshWeekly(); }
                // 5개를 다 고르면 바로 내 시간표로 (칩이 눌리는 모션이 보이도록 잠깐 뒤에)
                if (sel.length === def.pick) setTimeout(function () { goTab('exam'); setTimeout(function () { jumpTo('sec-table'); }, 80); }, 650);
              }
            });
            btns.push({ o: o, b: b }); wrap.appendChild(b);
          });
          sec.appendChild(wrap);
        });
        update(); content.appendChild(sec);
      });
      var cta = null;
      if (cfg.open) {
        cta = h('button', { class: 'btn el-cta', type: 'button', text: '내 시간표 확인하기 →' });
        cta.addEventListener('click', function () { goTab('exam'); setTimeout(function () { jumpTo('sec-table'); }, 80); });
      }
      function syncCta() { if (cta) cta.hidden = (sels.el2 || []).length < 5; }
      syncCta();
      var box = enhanceDetails(h('details', { class: 'card el-card' }, [h('summary', { class: 'el-sum' }, [h('div', null, [h('div', { class: 'eyebrow', text: cfg.eyebrow }), h('h2', { text: cfg.title })]), count]), content, cta]));
      if (cfg.open) box.setAttribute('open', '');
      total();
      return box;
    }
    p.appendChild(semCard(SEM_CARDS[0]));
    p.appendChild(h('div', { class: 'note-sm el-hint', text: '파란 점이 있는 과목은 등급컷 자료가 있어요. 고른 과목은 등급컷 탭과 기말 목표 계산기에 먼저 나와요.' }));

    // 선택과목 반(A~E): 고른 과목마다 몇 반인지
    var blkCard = h('div', { class: 'card' });
    function drawBlocks() {
      clear(blkCard);
      var mine = myElectives(), bl = prefLoad().blocks || {};
      blkCard.appendChild(h('div', { class: 'el-sum', style: 'cursor:default' }, [h('div', null, [h('div', { class: 'eyebrow', text: 'A ~ E' }), h('h2', { text: '내 선택과목 반' })]),
        h('span', { class: 'el-count', text: blocksAssigned() + ' / ' + Math.max(mine.length, 1) + ' 정함' })]));
      var body = h('div', { class: 'el-body' });
      if (!mine.length) body.appendChild(h('div', { class: 'note-sm', text: '위에서 2학기 선택과목을 먼저 골라 주세요.' }));
      else {
        body.appendChild(h('div', { class: 'note-sm', text: '시간표의 A~E 중 과목마다 내 반을 골라 주세요. 한 글자는 한 과목만 쓸 수 있어요.' }));
        mine.forEach(function (name) {
          var row = h('div', { class: 'blk-row' }, [h('div', { class: 'blk-n', text: name + (((DATA.official && DATA.official.blocks) || {})[name] ? ' ✓' : '') })]);
          var chips = h('div', { class: 'blk-chips' });
          ['A', 'B', 'C', 'D', 'E'].forEach(function (L) {
            var offB = (DATA.official && DATA.official.blocks) || {}, lockedB = !!offB[name];
            var on = bl[name] === L, usedBy = Object.keys(bl).filter(function (n) { return n !== name && bl[n] === L && mine.indexOf(n) >= 0; })[0];
            var b = h('button', { class: 'el-chip blk' + (on ? ' on' : '') + (usedBy || (lockedB && !on) ? ' dis' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', text: L, title: usedBy ? usedBy + '이(가) 사용 중' : '' });
            b.addEventListener('click', function () {
              if (lockedB) return;
              var p2 = prefLoad(), m2 = p2.blocks || {};
              if (m2[name] === L) delete m2[name]; else { Object.keys(m2).forEach(function (n) { if (m2[n] === L) delete m2[n]; }); m2[name] = L; }
              p2.blocks = m2; prefSave(p2); drawBlocks(); refreshWeekly(); renderHome();
            });
            chips.appendChild(b);
          });
          row.appendChild(chips); body.appendChild(row);
        });
      }
      if (mine.length >= 5 && blocksAssigned() >= mine.length) {   // 반을 다 정하면: 일과표 보러가기 / 저장
        var see = h('button', { class: 'btn', type: 'button', text: '일과표 보러 가기 →' });
        see.addEventListener('click', showWeekly);
        var save = h('button', { class: 'btn out', type: 'button', text: '📷 사진으로 저장' });
        save.addEventListener('click', saveWeeklyImage);
        body.appendChild(h('div', { class: 'blk-done' }, [h('div', { class: 'note-sm', text: '✅ 선택과목 반을 모두 정했어요. 내용은 자동으로 저장돼요.' }), h('div', { class: 'af-btns' }, [see, save])]));
      }
      blkCard.appendChild(body);
    }
    drawBlocks();
    p.appendChild(blkCard);

    p.appendChild(h('div', { class: 'el-next', text: '내년 · 지난 학기' }));
    SEM_CARDS.slice(1).forEach(function (c) { p.appendChild(semCard(c)); });
    var out = h('button', { class: 'btn out', type: 'button', text: '로그아웃' });
    out.addEventListener('click', function () { document.getElementById('logoutBtn').click(); });
    p.appendChild(out);
  }

  // ---------- 등급컷 (gradecut 계산 로직을 내장) ----------
  var GC = null, GC_STATE = 'idle', GC_SYNC = false, GKEY = 'gcscore26';
  function gcLoad() { if (PREVIEW) return PREVIEW.scores || {}; try { return JSON.parse(localStorage.getItem(GKEY) || '{}'); } catch (e) { return {}; } }
  function gcSave(o) { if (PREVIEW) return; try { localStorage.setItem(GKEY, JSON.stringify(o)); } catch (e) {} }
  function gradeGate() {
    var n = myElectives().length;
    if (n >= 5) return false;
    var p = document.getElementById('panel-grade'); clear(p);
    var go = h('button', { class: 'btn', type: 'button', text: '선택과목 고르러 가기 →' });
    go.addEventListener('click', function () { goTab('me'); });
    if (PREVIEW) { p.appendChild(h('div', { class: 'card' }, [head('LOCKED', pvEmpty()), h('div', { class: 'card-b' }, [h('div', { class: 'gate-ic', text: '🔐' }), h('div', { class: 'note-sm', text: pvEmptyDesc() })])])); if (GC_STATE === 'done') GC_STATE = 'dirty'; return true; }
    p.appendChild(h('div', { class: 'card' }, [head('LOCKED', '먼저 선택과목을 골라 주세요'), h('div', { class: 'card-b' }, [
      h('div', { class: 'gate-ic', text: '🔐' }),
      h('div', { class: 'note-sm', text: '내가 듣는 과목의 등급컷과 기말 목표를 보려면, 2학기 선택과목(택5)을 먼저 골라야 해요. 지금 ' + n + ' / 5 선택했어요.' }),
      go])]));
    if (GC_STATE === 'done') GC_STATE = 'dirty';
    return true;
  }
  function loadGrade() {
    if (gradeGate()) return;
    var p = document.getElementById('panel-grade');
    if (PREVIEW && PREVIEW.guest) { clear(p); p.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '과목별 등급컷은 로그인하면 볼 수 있어요 🔒' })])])); return; }
    if (GC_STATE === 'dirty') { GC_STATE = 'done'; renderGrade(); return; }
    if (GC_STATE === 'loading' || GC_STATE === 'done') return;
    GC_STATE = 'loading'; clear(p);
    p.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '등급컷을 불러오는 중이에요…' })])]));
    fetch('/api/cuts', { headers: { authorization: 'Bearer ' + (load('tok26') || '') }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { GC = j; return syncScores().then(function (ok) { GC_SYNC = ok; GC_STATE = 'done'; renderGrade(); renderMe(); }); })
      .catch(function () {
        GC_STATE = 'idle'; clear(p);
        p.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '등급컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.' })])]));
      });
  }
  // ---------- 등급컷: 합계 슬라이더 · 총평 (전자칠판과 같은 자료: /api/boardcuts = 등급컷 아카이브 board.json) ----------
  var GS_BD = null, GS_LOAD = 'idle', GS_COL = ['#d43d63', '#ef8fa8', '#e8a93a', '#7f9fd0', '#aab2bf'];   // 등급 색은 등급컷 아카이브와 같음
  function gsLoad(cb) {
    if (GS_BD) { cb(); return; }
    if (GS_LOAD === 'loading') return; GS_LOAD = 'loading';
    fetch('/api/boardcuts', { headers: { authorization: 'Bearer ' + (load('tok26') || '') }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { if (j && j.subjects) GS_BD = window.GradeCut && window.GradeCut.boardRaw ? window.GradeCut.boardRaw(j) : j; GS_LOAD = 'idle'; cb(); })
      .catch(function () { GS_LOAD = 'idle'; cb(); });
  }
  function gsErf(x) { var t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
  function gsProbs(sj, x) {   // [1~5등급 확률(%)] — 컷을 가운데 값 ± 불확실 범위의 정규분포로 본 대략치
    var cum = [0], prev = 0, i;
    for (i = 0; i < 4; i++) { var c = sj.cuts[i], sd = Math.max((c.sum_hi - c.sum_lo) / 3, 0.5), p = Math.max(0.5 * (1 + gsErf((x - c.sum) / sd / Math.SQRT2)), prev); cum.push(p); prev = p; }
    cum.push(1); var out = []; for (i = 1; i <= 5; i++) out.push(Math.max(0, cum[i] - cum[i - 1]) * 100);
    var r = out.map(Math.round), d = 100 - r.reduce(function (a, b) { return a + b; }, 0); r[out.indexOf(Math.max.apply(null, out))] += d; return r;
  }
  function gsHasFin(sj) { return !!(sj.diff || sj.basis === 'actual' || sj.basis === 'teacher_adjusted'); }
  function gsR1(v) { return Math.round(v * 10) / 10; }
  function gsAssume() {
    var rows = [['① 내 수행은 만점(50점)', '학기말 원점수 = 수행 50 + (중간+기말)÷4 이고 수행은 만점으로 둔 점수예요. 수행에서 1점 깎였다면 학기말 점수도 1점 깎인 거예요'],
      ['② 다른 친구 수행도 모두 만점', '가장 빡빡한 기준이에요. 실제로 친구들 수행이 깎였다면 컷은 이보다 낮아질 수 있어요'],
      ['③ 기말 컷은 아직 추정', '기말 점수·석차 제보가 모이면 바뀌어요. 등급 확률은 대략치라서 참고용으로만 봐 주세요']];
    return h('div', { class: 'gs-warn' }, [h('b', { class: 'gs-warn-t', text: '⚠️ 수행평가는 이렇게 가정했어요 — 꼭 읽어 주세요' })].concat(rows.map(function (r) { return h('div', { class: 'gs-warn-r' }, [h('b', { text: r[0] }), h('span', { text: r[1] })]); })));
  }
  // 모든 과목 = 합계 컷이 계산된 과목(board.json) + 아카이브엔 있지만 중간 자료가 없는 과목(중간고사 없는 과목 등)
  function gsAll() {
    var out = (GS_BD && GS_BD.subjects ? GS_BD.subjects : []).slice(), have = {}; out.forEach(function (x) { have[x.subject] = 1; });
    if (GC) GC.subjects.forEach(function (d) { if (/기말/.test(d.exam) && !have[d.subject]) { have[d.subject] = 1; out.push({ id: d.id, subject: d.subject, n: d.n || null, cuts: [], noData: true, rc: d.c || [] }); } });
    return out;
  }
  function gsRcOn(sj) { return !!(sj.noData && (sj.rc || []).some(function (v) { return String(v || '').trim(); })); }
  function gsOpen(sj) { return gsHasFin(sj) || gsRcOn(sj); }
  function gsCommon(sj) { var d = GC && GC.subjects.filter(function (x) { return x.subject === sj.subject; })[0]; return !!(d && d.common); }
  function gsQr() { return h('a', { class: 'linkbtn gs-report', href: 'https://bldoijoa01-lab.github.io/gradecut/', target: '_blank', rel: 'noopener', text: '📮 정보 제보하기 (등급컷 아카이브) ↗' }); }
  var GS_X = (function () { try { var v = parseFloat(localStorage.getItem('gcsum26r') || '90'); return v >= 40 && v <= 100 ? v : 90; } catch (e) { return 90; } })(), GS_SEL = '';
  function gsMyInfo(sj, scores) {
    var G = window.GradeCut, midSub = null, finSub = null;
    if (GC && GC.subjects) {
      var target = normName(sj.subject);
      GC.subjects.forEach(function (d) {
        if (d.subject !== sj.subject && normName(d.subject) !== target) return;
        if (/중간/.test(d.exam)) midSub = d;
        else if (/기말/.test(d.exam)) finSub = d;
      });
    }
    function numOf(raw, max) {
      var s = String(raw || '').trim();
      if (!s || !G || G.badNum(s, 0, max)) return null;
      return parseFloat(s);
    }
    var mid = midSub ? numOf(scores[midSub.id], 100) : null;
    var fin = finSub ? numOf(scores[finSub.id], 100) : null;
    var perfRaw = (midSub && scores['perf-' + midSub.id]) || (finSub && scores['perf-' + finSub.id]) || '';
    var wtd = midSub || finSub, PMx = (wtd && wtd.wt && wtd.wt.perf) || 50, KWx = 200 / ((wtd && wtd.wt && wtd.wt.written) || 50);
    var perf = numOf(perfRaw, PMx);
    var cr = (finSub && finSub.cr) || (midSub && midSub.cr) || sj.cr || 1;
    if (sj.noData) return { mid: null, fin: fin, perf: null, perfAdj: 0, sum: fin, hasBoth: fin != null, cr: cr };
    if (sj.basis === 'teacher_adjusted') {   // 수행 70% + 지필 30%: 학기말 원점수 = 수행(70점 만점) + 지필×0.3
      var p70 = finSub ? numOf(scores['perf70-' + finSub.id], 70) : null, okT = fin != null && p70 != null;
      return { mid: null, fin: fin, perf: p70, perfAdj: 0, sum: okT ? gsR1(Math.max(40, Math.min(100, p70 + 0.3 * fin))) : null, hasBoth: okT, cr: cr, teach: true };
    }
    var perfAdj = perf != null ? Math.round((PMx - perf) * 10) / 10 : 0;   // 수행에서 깎인 점수(원점수에서도 그만큼 깎임)
    var hasBoth = mid != null && fin != null;
    var sum = hasBoth ? Math.max(40, Math.min(100, gsR1(PMx - perfAdj + (mid + fin) / KWx))) : null;
    return { mid: mid, fin: fin, perf: perf, perfAdj: perfAdj, sum: sum, hasBoth: hasBoth, cr: cr };
  }
  function gsPredGrade(sj, info) {
    if (!info || !info.hasBoth) return null;
    var G = window.GradeCut;
    if (sj.noData) {
      if (!G || ![0, 1, 2, 3].every(function (i) { return G.parse(sj.rc[i]); })) return null;
      var g = 5; for (var i = 3; i >= 0; i--) if (info.sum >= G.parse(sj.rc[i]).n) g = i + 1;
      return { g: g, pct: null };
    }
    if (gsHasFin(sj)) {
      var pr = gsProbs(sj, info.sum), best = pr.indexOf(Math.max.apply(null, pr));
      return { g: best + 1, pct: pr[best] };
    }
    return null;
  }
  function gsDrawSum(box, visible) {
    clear(box);
    if (!GS_BD) { box.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: GS_LOAD === 'loading' ? '합계 컷을 불러오는 중이에요…' : '합계 컷을 못 불러왔어요. 잠시 후 다시 눌러 보세요.' })])])); return; }
    var subs = gsAll().filter(function (x) { return visible(x); }).sort(function (a, b) { return (gsOpen(b) ? 1 : 0) - (gsOpen(a) ? 1 : 0) || (b.n || 0) - (a.n || 0); });
    if (!subs.length) { box.appendChild(h('div', { class: 'empty', text: '보여 줄 과목이 없어요. 위의 "전체 과목 보기"를 눌러 보세요.' })); return; }
    var scores = gcLoad(), myMap = {};
    subs.forEach(function (x) { var info = gsMyInfo(x, scores); myMap[x.id] = { info: info, pred: gsPredGrade(x, info) }; });
    var graded = subs.filter(function (x) { return myMap[x.id].pred; });
    if (graded.length) {
      var wSum = 0, wCr = 0;
      graded.forEach(function (x) { var w = myMap[x.id].info.cr || 1; wSum += myMap[x.id].pred.g * w; wCr += w; });
      var avgG = (Math.round(wSum / wCr * 100) / 100).toFixed(2);
      var pills = h('div', { class: 'gs-mypills' });
      graded.forEach(function (x) {
        var pg = myMap[x.id].pred.g, dot = h('i'); dot.style.background = GS_COL[pg - 1];
        var pb = h('button', { class: 'gs-mypill', type: 'button' }, [dot, x.subject + ' ' + pg + '등급']);
        pb.addEventListener('click', function () { GS_SEL = x.id; gsDrawSum(box, visible); });
        pills.appendChild(pb);
      });
      box.appendChild(h('div', { class: 'card gc-sum' }, [h('div', { class: 'card-b' }, [
        h('div', { class: 'gc-sumb' }, [
          h('div', null, [h('div', { class: 'eyebrow', text: '내 학기말 예상 평균 등급 (입력 점수 기준)' }), h('div', { class: 'gc-avg', text: avgG })]),
          h('div', { class: 'note-sm', text: graded.length + '과목 반영 · 클릭하면 해당 과목으로 이동' })
        ]),
        pills
      ])]));
    }
    var sj = subs.filter(function (x) { return x.id === GS_SEL; })[0] || subs[0]; GS_SEL = sj.id;
    var tabs = h('div', { class: 'jump gs-tabs' });
    subs.forEach(function (x) {
      var prd = myMap[x.id].pred;
      var lbl = (gsOpen(x) ? '' : '🔒 ') + x.subject + (prd ? ' · ' + prd.g + '등급' : '');
      var b = h('button', { class: 'jump-b' + (gsOpen(x) ? '' : ' gs-lock'), type: 'button', 'aria-pressed': x.id === sj.id ? 'true' : 'false', text: lbl });
      b.addEventListener('click', function () { GS_SEL = x.id; gsDrawSum(box, visible); });
      tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var my = myMap[sj.id].info;
    var card = h('div', { class: 'card gs-card' }), body = h('div', { class: 'card-b' }); card.appendChild(body);
    body.appendChild(h('div', { class: 'gs-name', text: sj.subject }));
    body.appendChild(h('div', { class: 'ev-sub', text: (sj.n ? '응시 ' + sj.n + '명' : '') + (gsHasFin(sj) ? (sj.basis === 'estimated' ? ' · 기말 컷은 추정' : ' · 기말 실제 분포') : '') }));
    box.appendChild(card);
    if (sj.noData) {   // 중간고사 없는 과목: 수행을 합친 학기말 원점수 컷 (반영 비율이 과목마다 달라 제보로 채움)
      body.appendChild(h('div', { class: 'gs-note' }, [h('b', { text: '📝 중간고사가 없는 과목이에요 — 수행평가를 합친 학기말 원점수 기준' }), h('span', { text: '수행 반영 비율이 과목마다 달라서 컷은 학생들 제보로 채우고 있어요. 원점수 기준 컷만 보여요.' })]));
      if (!gsRcOn(sj)) { body.appendChild(h('div', { class: 'empty', text: '🔒 학기말 원점수 컷이 아직 없어요. 수행까지 합친 내 학기말 점수와 컷·석차를 아시면 제보해 주세요!' })); body.appendChild(gsQr()); return; }
      var G = window.GradeCut, cb = h('div', { class: 'cuts' });
      [0, 1, 2, 3].forEach(function (i) { var pr = G.parse(sj.rc[i]); cb.appendChild(h('div', { class: 'cut' + (!pr ? ' none' : pr.unsure ? ' est' : '') }, [h('small', { text: (i + 1) + '컷' }), h('b', { text: pr ? (pr.unsure ? '≈' : '') + G.num(pr.n) : '—' })])); });
      body.appendChild(cb);
      if ([0, 1, 2, 3].every(function (i) { return G.parse(sj.rc[i]); })) {
        var initR = my.fin != null ? my.fin : 80;
        var myBoxN = null, resetN = null;
        if (my.fin != null) {
          resetN = h('button', { class: 'gs-mybtn', type: 'button', text: '내 점수로' }); resetN.hidden = true;
          myBoxN = h('div', { class: 'gs-my ok' }, [h('span', { text: '✅ 내 입력 점수 반영 · 학기말 ' + my.fin + '점' }), resetN]);
          body.appendChild(myBoxN);
        }
        var rg = h('input', { class: 'gs-rng', type: 'range', min: '0', max: '100', step: '0.5', value: String(initR), 'aria-label': '내 학기말 원점수' }), out = h('div', { class: 'gs-nres' });
        var calc = function () {
          var v = parseFloat(rg.value), g = 5; for (var i = 3; i >= 0; i--) if (v >= G.parse(sj.rc[i]).n) g = i + 1;
          clear(out); out.appendChild(h('b', { text: v + '점' })); var r = h('strong', { text: '→ ' + g + '등급' }); r.style.color = GS_COL[g - 1]; out.appendChild(r);
          if (resetN) resetN.hidden = (v === my.fin);
        };
        if (resetN) resetN.addEventListener('click', function () { rg.value = String(my.fin); calc(); });
        rg.addEventListener('input', calc); calc(); body.appendChild(h('div', { class: 'note-sm', text: '내 학기말 원점수(수행 합산)' })); body.appendChild(rg); body.appendChild(out);
      } else body.appendChild(h('div', { class: 'note-sm', text: '컷이 4개 다 모이면 점수를 넣어 등급을 볼 수 있어요' }));
      body.appendChild(h('div', { class: 'note-sm', text: '≈ 표시는 추정 컷이에요 · 학기말 원점수 기준 컷이에요' })); body.appendChild(gsQr()); return;
    }
    if (!gsHasFin(sj)) { body.appendChild(h('div', { class: 'empty', text: '🔒 아직 기말 관련 정보가 없어요. 점수·석차·컷을 아시면 제보해 주세요. 정보가 모이면 이 과목도 열려요!' })); body.appendChild(gsQr()); return; }
    var curX = my.hasBoth ? my.sum : GS_X;
    var myBanner = h('div', { class: 'gs-my' + (my.hasBoth ? ' ok' : (my.mid != null || my.fin != null) ? ' part' : '') });
    var myTxt = h('span'), myReset = null;
    myBanner.appendChild(myTxt);
    if (my.hasBoth) {
      myTxt.textContent = my.teach ? '✅ 내 점수 반영 · 수행 ' + my.perf + '/70 + 지필 ' + my.fin + '×0.3 = 학기말 ' + my.sum + '점' : '✅ 내 점수 반영 · 중간 ' + my.mid + ' + 기말 ' + my.fin + (my.perf != null ? ' + 수행 ' + my.perf + '/50' : ' + 수행 50/50(가정)') + ' → 학기말 ' + my.sum + '점';
      myReset = h('button', { class: 'gs-mybtn', type: 'button', text: '내 점수로' });
      myReset.addEventListener('click', function () { setX(my.sum); });
      myBanner.appendChild(myReset);
    } else if (my.mid == null && my.fin == null) {
      myTxt.textContent = '💡 [과목 컷] 탭에 중간·기말 점수를 입력하면 여기 학기말 예측에 자동 반영돼요';
    }
    body.appendChild(myBanner);
    var cuts = sj.cuts.slice().sort(function (a, b) { return a.grade - b.grade; }), pc = function (v) { return Math.max(0, Math.min(100, (v - 40) / 60 * 100)); };
    var head1 = h('div', { class: 'gs-head' }), big = h('b', { class: 'gs-big' }), pct = h('small', { class: 'gs-pct' }); head1.appendChild(h('small', { text: '내 학기말 점수로 보면' })); head1.appendChild(big); head1.appendChild(pct); body.appendChild(head1);
    var ruler = h('div', { class: 'gs-ruler' }), bar = h('div', { class: 'gs-bar' }), edges = [40].concat(cuts.slice().reverse().map(function (k) { return k.sum; }), [100]);
    for (var g = 5; g >= 1; g--) { var i0 = 5 - g, wide = pc(edges[i0 + 1]) - pc(edges[i0]) >= 17, sg = h('div', { class: 'gs-seg' }, [h('b', { text: wide ? g + '등급' : String(g) })]); sg.style.left = pc(edges[i0]) + '%'; sg.style.width = (pc(edges[i0 + 1]) - pc(edges[i0])) + '%'; sg.style.background = GS_COL[g - 1]; bar.appendChild(sg); }
    cuts.forEach(function (k) {
      var z = h('div', { class: 'gs-zone' }); z.style.left = pc(k.sum_lo) + '%'; z.style.width = Math.max(0.5, pc(k.sum_hi) - pc(k.sum_lo)) + '%'; bar.appendChild(z);
      var t = h('div', { class: 'gs-tick' }, [h('b', { text: String(gsR1(k.sum)) }), h('small', { text: '예상' + k.grade + '컷' })]); t.style.left = pc(k.sum) + '%'; ruler.appendChild(t);
    });
    var s1 = cuts[0];   // 안정 1컷을 눈금자 위에 따로 표시
    if (s1 && s1.safe != null && isFinite(s1.safe)) {
      var s1l = h('div', { class: 'gs-safe1l' }); s1l.style.left = pc(s1.safe) + '%'; bar.appendChild(s1l);
      var s1p = h('div', { class: 'gs-safe1', text: '✅ 안정 1컷 ' + s1.safe + '점↑' }); s1p.style.left = Math.max(16, Math.min(84, pc(s1.safe))) + '%'; ruler.appendChild(s1p);
    }
    var mark = h('div', { class: 'gs-mark' }), markn = h('span'); mark.appendChild(markn); bar.appendChild(mark); ruler.appendChild(bar);
    var ax = h('div', { class: 'gs-ax' }); [40, 60, 80, 100].forEach(function (t) { var a = h('span', { text: String(t) }); a.style.left = pc(t) + '%'; ax.appendChild(a); }); ruler.appendChild(ax);
    body.appendChild(h('div', { class: 'gs-cap', text: '📌 예상 컷 = 컷이 될 것 같은 점수 · 확정 아님' }));
    body.appendChild(ruler);
    body.appendChild(h('div', { class: 'note-sm', text: '빗금 = 경계 구간(기말 컷에 따라 등급이 갈릴 수 있어요) · 눈금자를 눌러 끌어도 돼요' }));
    var num = h('b', { class: 'gs-num', text: String(curX) }), rng = h('input', { class: 'gs-rng', type: 'range', min: '40', max: '100', step: '0.5', value: String(curX), 'aria-label': '학기말 원점수' });
    function paint() {
      var pr = gsProbs(sj, curX), best = pr.indexOf(Math.max.apply(null, pr)); num.textContent = curX; rng.value = curX; mark.style.left = pc(curX) + '%'; markn.textContent = curX; mark.classList.toggle('flip', curX > 94);
      big.textContent = (best + 1) + '등급'; big.style.color = GS_COL[best]; pct.textContent = pr[best] + '%' + (pr[best] < 70 ? ' 정도' : '') + ' 가능성';
      if (myReset) myReset.hidden = (curX === my.sum);
      if (!my.hasBoth && my.mid != null) {
        var estF = Math.max(0, Math.min(100, Math.round(((curX - 50) * 4 - my.mid) * 10) / 10));
        myTxt.textContent = '📝 내 중간 ' + my.mid + '점 기준 · 학기말 ' + curX + '점은 기말 약 ' + estF + '점 가정 ([과목 컷]에 기말 입력 시 자동 합산)';
      } else if (!my.hasBoth && my.fin != null) {
        var estM = Math.max(0, Math.min(100, Math.round(((curX - 50) * 4 - my.fin) * 10) / 10));
        myTxt.textContent = '📝 내 기말 ' + my.fin + '점 기준 · 학기말 ' + curX + '점은 중간 약 ' + estM + '점 가정 ([과목 컷]에 중간 입력 시 자동 합산)';
      }
    }
    function setX(v) {
      curX = Math.max(40, Math.min(100, Math.round(v * 2) / 2));
      if (!my.hasBoth) { GS_X = curX; try { localStorage.setItem('gcsum26r', String(GS_X)); } catch (e) {} }
      paint();
    }
    rng.addEventListener('input', function () { setX(parseFloat(rng.value) || 0); });
    var drag = false; function at(e) { var r = bar.getBoundingClientRect(); setX(40 + (e.clientX - r.left) / r.width * 60); }
    bar.addEventListener('pointerdown', function (e) { drag = true; try { bar.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
    bar.addEventListener('pointermove', function (e) { if (drag) at(e); }); bar.addEventListener('pointerup', function () { drag = false; }); bar.addEventListener('pointercancel', function () { drag = false; });
    function stp(t, d) { var b = h('button', { class: 'gs-step', type: 'button', text: t }); b.addEventListener('click', function () { setX(curX + d); }); return b; }
    body.appendChild(h('div', { class: 'gs-sl' }, [h('small', { text: '학기말 원점수 (수행 만점 가정 · 100점 만점)' }), num, rng, h('div', { class: 'gs-sl-r' }, [stp('−5', -5), stp('−0.5', -0.5), stp('+0.5', 0.5), stp('+5', 5)])]));
    body.appendChild(h('div', { class: 'gs-exp' }, [h('div', {}, [h('b', { text: '📍 예상 컷' }), document.createTextNode(' 컷이 이쯤 될 것 같다는 예측값 · 딱 이 점수면 N등급일 확률은 반반')]), h('div', {}, [h('b', { text: '✅ 안정 컷' }), document.createTextNode(' 이 점수 이상이면 컷이 예상보다 높게 나와도 N등급 유지 · 거의 확실')])]));
    var sf = h('div', { class: 'gs-safe' });
    cuts.forEach(function (k) { var b = h('button', { class: 'gs-sb', type: 'button' }, [h('small', { text: k.grade + '등급' }), h('b', { text: k.safe + '점↑' }), h('span', { text: '안정 컷 · 예상 컷 ' + gsR1(k.sum) + '점' })]); b.style.borderTopColor = GS_COL[k.grade - 1]; b.firstChild.style.color = GS_COL[k.grade - 1]; b.addEventListener('click', function () { setX(k.safe); }); sf.appendChild(b); });
    body.appendChild(sf); paint(); box.appendChild(gsAssume()); box.appendChild(gsQr());
  }
  function gsDrawReview(box, visible) {
    clear(box);
    if (!GS_BD) { box.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: GS_LOAD === 'loading' ? '총평을 불러오는 중이에요…' : '총평 자료를 못 불러왔어요. 잠시 후 다시 눌러 보세요.' })])])); return; }
    var every = gsAll(), open = every.filter(function (x) { return gsHasFin(x) && x.basis !== 'teacher_adjusted'; }), shut = every.filter(function (x) { return !gsHasFin(x); });
    if (!open.length) { box.appendChild(h('div', { class: 'empty', text: '아직 기말 정보가 모인 과목이 없어요.' })); return; }
    var c1 = function (x) { return x.cuts[0].sum; }, low = open.slice().sort(function (a, b) { return c1(a) - c1(b); })[0], high = open.slice().sort(function (a, b) { return c1(b) - c1(a); })[0];
    function tile(ic, t, big, sm) { return h('div', { class: 'gs-tile' }, [h('small', { text: ic + ' ' + t }), h('b', { text: big }), h('span', { text: sm })]); }
    box.appendChild(h('div', { class: 'gs-hero' }, [tile('📉', '1등급 컷이 가장 낮은 과목', low.subject, '학기말 ' + gsR1(c1(low)) + '점↑ (안정권 ' + low.cuts[0].safe + '점↑)'), tile('📈', '1등급 컷이 가장 높은 과목', high.subject, '학기말 ' + gsR1(c1(high)) + '점↑ (안정권 ' + high.cuts[0].safe + '점↑)'), tile('📚', '정보가 모인 과목', open.length + ' / ' + every.length + '과목', '나머지 ' + shut.length + '과목은 기말 또는 중간 정보 없음')]));
    function lab(dx) { var a = Math.abs(dx); return (a >= 10 ? '훨씬 ' : a >= 5 ? '꽤 ' : '조금 ') + (dx >= 0 ? '쉬웠어요' : '어려웠어요'); }
    open.filter(visible).sort(function (a, b) { return (b.n || 0) - (a.n || 0); }).forEach(function (x) {
      var dx = x.diff ? x.diff.dx : 0, gz = h('div', { class: 'gs-gz' }, [h('small', { text: '어려움' }), h('div', { class: 'gs-gzt' }, [h('i')]), h('small', { text: '쉬움' })]);
      gz.querySelector('i').style.left = Math.max(2, Math.min(98, 50 + dx / 20 * 50)) + '%';
      var chips = h('div', { class: 'gs-chips' }); x.cuts.slice(0, 3).forEach(function (k) { var b = h('div', { class: 'gs-chip' }, [h('small', { text: k.grade + '등급' }), h('b', { text: k.safe + '↑' })]); b.style.borderTopColor = GS_COL[k.grade - 1]; chips.appendChild(b); });
      box.appendChild(h('div', { class: 'card gs-card' }, [h('div', { class: 'card-b' }, [
        h('div', { class: 'gs-rvhd' }, [h('div', null, [h('div', { class: 'gs-name', text: x.subject }), h('div', { class: 'ev-sub', text: (x.n ? '응시 ' + x.n + '명' : '') + (x.perfect ? ' · 만점 ' + x.perfect + '명' : '') })]), h('span', { class: 'gs-tag ' + (dx >= 0 ? 'e' : 'h'), text: (dx >= 0 ? '😌 ' : '😰 ') + lab(dx) })]),
        gz, h('div', { class: 'note-sm', text: '중간 대비 ' + (dx > 0 ? '+' : '') + dx + '점 (추정)' }), chips,
        x.diff && x.diff.why ? h('details', { class: 'gs-why' }, [h('summary', { text: '근거 보기' }), h('div', { class: 'note-sm', text: x.diff.why })]) : null])]));
    });
    if (shut.length) box.appendChild(h('div', { class: 'note-sm gs-shut', text: '🔒 아직 기말 정보가 없는 과목: ' + shut.map(function (x) { return x.subject; }).join(', ') }));
    box.appendChild(gsAssume()); box.appendChild(gsQr());
  }
  function renderGrade() {
    var p = document.getElementById('panel-grade'); clear(p);
    var G = window.GradeCut, scores = gcLoad();
    var exams = []; GC.subjects.forEach(function (s) { if (exams.indexOf(s.exam) < 0) exams.push(s.exam); });
    var exam = exams[0];
    var summary = h('div', { class: 'card gc-sum' });
    var list = h('div', { class: 'gc-list' });
    var asof = GC.updated ? new Date(GC.updated).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

    p.appendChild(h('div', { class: 'card' }, [head('GRADE CUT ARCHIVE', '오송고 등급컷 아카이브'), h('div', { class: 'card-b' }, [
      h('div', { class: 'note-sm', text: '오송고 2학년 시험 기준 · 학생들이 모은 정보예요 (학교 공식 자료 아님). 5등급제: 1컷 상위 10% · 2컷 34% · 3컷 66% · 4컷 90%' }),
      secureNote(GC_SYNC),
      h('div', { class: 'note-sm', text: asof ? '등급컷 업데이트 ' + asof : '' }),
      h('a', { class: 'linkbtn', href: 'https://bldoijoa01-lab.github.io/gradecut/', target: '_blank', rel: 'noopener', text: '원본 사이트(수행 점수·성적표 이미지 등) ↗' })
    ])]));
    var mineNames = myElectives().map(normName), showAll = false;
    function visible(d) { return showAll || !mineNames.length || d.common || mineNames.indexOf(normName(d.subject)) >= 0; }
    var cutView = h('div'), calcView = h('div'), sumView = h('div'), revView = h('div'); calcView.hidden = sumView.hidden = revView.hidden = true;
    var seg = h('div', { class: 'seg gs-seg-b' }), curView = cutView;
    function gsVisible(x) { return showAll || !mineNames.length || gsCommon(x) || mineNames.indexOf(normName(x.subject)) >= 0; }
    function drawGs() { if (curView === sumView) gsDrawSum(sumView, gsVisible); else if (curView === revView) gsDrawReview(revView, gsVisible); }
    [['과목 컷', cutView], ['학기말·확률', sumView], ['총평', revView], ['기말 목표 계산기', calcView]].forEach(function (v, i) {
      var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': i === 0 ? 'true' : 'false' });
      b.addEventListener('click', function () {
        var prev = curView, to = v[1], dir = [cutView, sumView, revView, calcView].indexOf(to) > [cutView, sumView, revView, calcView].indexOf(prev) ? 'right' : 'left';
        [cutView, calcView, sumView, revView].forEach(function (x) { x.hidden = x !== to; });
        curView = to;
        Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        syncPill(seg, b);
        if (to === calcView) drawCalc();
        if (to === sumView || to === revView) { drawGs(); gsLoad(function () { if (curView === to) drawGs(); }); }
        if (prev !== to) animateSwap(to, dir);
      });
      seg.appendChild(b);
    });
    registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
    p.appendChild(seg);
    if (window.__gcCalc) { window.__gcCalc = false; var cb2 = seg.children[1]; if (cb2) setTimeout(function () { cb2.click(); }, 0); }   // 홈의 '학기말 등급 확률'에서 들어오면 기말 목표 계산기부터
    if (mineNames.length) {
      var allBtn = h('button', { class: 'linkbtn all-toggle', type: 'button', text: '내 선택과목만 보는 중 · 전체 과목 보기' });
      allBtn.addEventListener('click', function () { showAll = !showAll; allBtn.textContent = showAll ? '전체 과목 보는 중 · 내 과목만 보기' : '내 선택과목만 보는 중 · 전체 과목 보기'; drawList(); drawCalc(); drawGs(); });
      p.appendChild(allBtn);
    } else {
      var go = h('button', { class: 'linkbtn all-toggle', type: 'button', text: '내 정보에서 선택과목을 고르면 내 과목만 모아 볼 수 있어요 →' });
      go.addEventListener('click', function () { goTab('me'); });
      p.appendChild(go);
    }
    p.appendChild(cutView); p.appendChild(calcView); p.appendChild(sumView); p.appendChild(revView);
    var chips = null;
    if (exams.length > 1) {
      chips = h('div', { class: 'jump' });
      exams.forEach(function (ex) {
        var b = h('button', { class: 'jump-b', type: 'button', text: ex, 'aria-pressed': ex === exam ? 'true' : 'false' });
        b.addEventListener('click', function () { exam = ex; Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); drawList(); });
        chips.appendChild(b);
      });
      cutView.appendChild(chips);
    }
    cutView.appendChild(summary); cutView.appendChild(list);

    function cutBox(i, v) {
      var pr = G.parse(v), t = String(v || '').trim();
      return h('div', { class: 'cut' + (!pr ? ' none' : pr.unsure ? ' est' : '') }, [h('small', { text: (i + 1) + '컷' }), h('b', { text: pr ? (pr.unsure ? '≈' : '') + G.num(pr.n) + (/x/i.test(t) ? '+' : '') : '—' })]);
    }
    function drawSummary(rows) {
      clear(summary);
      var graded = rows.filter(function (r) { return r.g; });
      if (!graded.length) { summary.appendChild(h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '아래 과목에 내 점수를 넣으면 등급과 예상 석차가 나와요.' })])); return; }
      var sum = 0, cr = 0, unsure = false;
      graded.forEach(function (r) { var w = r.d.cr || 1; sum += r.g.n * w; cr += w; if (r.g.u) unsure = true; });
      var avg = (Math.round(sum / cr * 100) / 100).toFixed(2);
      summary.appendChild(h('div', { class: 'card-b gc-sumb' }, [
        h('div', null, [h('div', { class: 'eyebrow', text: '내 평균 등급 (단위수 가중)' }), h('div', { class: 'gc-avg', text: avg })]),
        h('div', { class: 'note-sm', text: graded.length + '과목 입력' + (unsure ? ' · 일부는 추정 컷 기준이라 바뀔 수 있어요' : '') })]));
    }
    function drawList() {
      clear(list);
      var subs = GC.subjects.filter(function (s) { return s.exam === exam && visible(s); })
        .sort(function (a, b) { return (b.common ? 1 : 0) - (a.common ? 1 : 0); });
      var rows = [];
      subs.forEach(function (d) {
        var row = { d: d, g: null }; rows.push(row);
        var badge = h('div', { class: 'gb none' }, [h('b', { text: '—' }), h('i', { text: '점수 입력' })]);
        var info = h('div', { class: 'gc-info' });
        var msg = h('small', { class: 'badmsg' });
        var inp = h('input', { class: 'field gc-in', type: 'text', inputmode: 'decimal', placeholder: '내 점수', 'aria-label': d.subject + ' 내 점수', autocomplete: 'off' });
        inp.value = scores[d.id] || '';
        function calc(save) {
          var raw = inp.value.trim(); clear(info); msg.textContent = '';
          inp.classList.remove('bad'); row.g = null;
          if (save) { if (raw) scores[d.id] = raw; else delete scores[d.id]; gcSave(scores); pushScores(); }
          var bad = G.badNum(raw, 0, 100) ? '0~100 사이 숫자로 넣어 주세요' : G.scoreIssue(d, raw);
          if (bad) { inp.classList.add('bad'); msg.textContent = bad; }
          var x = Object.assign({}, d, { my: bad ? '' : raw }), g = bad ? null : G.gradeInfo(x);
          row.g = g;
          badge.className = 'gb ' + (g ? 'g' + g.n + (g.u ? ' part' : '') : 'none');
          clear(badge);
          if (!raw || bad) { badge.className = 'gb none'; badge.appendChild(h('b', { text: '—' })); badge.appendChild(h('i', { text: '점수 입력' })); }
          else if (!g) { badge.appendChild(h('b', { text: '?' })); badge.appendChild(h('i', { text: '컷 대기' })); }
          else { badge.appendChild(h('b', { text: g.n + (g.below ? '↓' : '') })); badge.appendChild(h('i', { text: g.below ? '등급 이하' : g.prob && g.u ? '확률 ' + g.pmax + '%' : g.u ? '등급?' : '등급' })); }
          if (g && g.tip) info.appendChild(h('div', { class: 'gc-tip', text: g.tip }));
          var r = (!bad && raw) ? G.rankOf(x) : null;
          if (r) {
            var pct = Math.max(0.1, r.frac * 100); pct = pct < 10 ? pct.toFixed(1) : Math.round(pct);
            var kids;
            if (r.below) kids = ['상위 ' + Math.round(r.frac * 100) + '% 밖'];
            else if (r.rank) {
              kids = [(r.sim && r.lo !== r.hi ? '약 ' : ''), h('b', { text: r.rank + '등' }), '/' + r.N + ' · 상위 ' + pct + '%'];
              if (r.sim && r.lo !== r.hi) kids.push(h('span', { class: 'gc-rng', text: ' (90% 범위 ' + r.lo + '~' + r.hi + '등)' }));
            } else kids = ['상위 약 ' + pct + '%'];
            info.appendChild(h('div', { class: 'gc-rank' }, kids));
          }
          drawSummary(rows);
        }
        inp.addEventListener('input', function () { calc(true); });

        var facts = (d.facts || []).length || d.note;
        var detail = facts ? enhanceDetails(h('details', { class: 'gc-more' }, [h('summary', { text: '자세히 보기' }),
          h('ul', null, (d.facts || []).map(function (f) { return h('li', { text: f }); })),
          d.note ? h('div', { class: 'note-sm', text: d.note }) : null])) : null;

        var cutsEl = h('div', { class: 'cuts' }, [0, 1, 2, 3].map(function (i) { return cutBox(i, (d.c || [])[i]); }));
        var meta = [d.avg ? '평균 ' + String(d.avg).replace('x', '') : null, d.n ? '응시 ' + d.n + '명' : null, d.cr ? d.cr + '단위' : null].filter(Boolean).join(' · ');
        var noCuts = !(d.c || []).some(function (v) { return String(v || '').trim(); });
        list.appendChild(h('div', { class: 'card gc-card' }, [h('div', { class: 'card-b' }, [
          h('div', { class: 'gc-top' }, [
            h('div', null, [h('div', { class: 'gc-name' }, [d.subject, d.alias ? h('span', { class: 'chip', text: d.alias }) : null, d.common ? h('span', { class: 'chip phys', text: '공통' }) : null]),
              h('div', { class: 'ev-sub', text: meta || '정보 수집 중' })]),
            badge]),
          noCuts ? h('div', { class: 'empty', text: '아직 등급컷 정보가 없어요.' }) : cutsEl,
          h('div', { class: 'gc-inrow' }, [inp, info]), msg, detail])]));
        calc(false);
      });
      drawSummary(rows);
    }

    function drawCalc() {
      clear(calcView);
      calcView.appendChild(h('div', { class: 'card' }, [head('FINAL EXAM GOAL', '기말 목표 계산기'), h('div', { class: 'card-b' }, [
        h('div', { class: 'note-sm', text: '중간 점수를 넣은 과목의 학기말 등급 확률과, 목표 등급에 필요한 기말 등수·점수를 계산해요. 학기말 = 중간 25% + 기말 25% + 수행 50%, 다른 학생 수행은 모두 만점으로 봐요. 기말 난이도·분포는 아직 몰라서 중간과 비슷하다고 보고 여러 경우를 섞어요.' }),
        h('div', { class: 'note-sm', text: '점수는 [과목 컷] 화면에서 넣어요.' })
      ])]));
      var subs = GC.subjects.filter(function (s) { return s.exam === exam && visible(s); }), any = false;
      subs.forEach(function (d) {
        var raw = (scores[d.id] || '').trim();
        if (!raw || G.badNum(raw, 0, 100) || G.scoreIssue(d, raw)) return;
        any = true;
        var mid = Object.assign({}, d, { my: raw });
        var perfIn = h('input', { class: 'field gc-in', type: 'text', inputmode: 'decimal', placeholder: '수행 /' + G.PM(mid), 'aria-label': d.subject + ' 내 수행 점수' });
        perfIn.value = scores['perf-' + d.id] || '';
        var out = h('div', { class: 'calc-out' });
        var slider = h('input', { class: 'semrange', type: 'range', min: '0', max: '100', step: '0.5', value: String(Math.min(100, parseFloat(raw))), 'aria-label': d.subject + ' 기말 목표 점수' });
        var probHeadB = h('b', { text: '' }), probHeadSm = h('small', { text: '' });
        var probs = h('div', { class: 'probs' }, [h('div', { class: 'probs-h' }, [probHeadB, probHeadSm])]);
        var barFills = [], barVals = [];
        for (var k = 0; k < 5; k++) {
          var fill = h('i', { class: 'g' + (k + 1) }), val = h('span', { class: 'pr-v', text: '0%' });
          barFills.push(fill); barVals.push(val);
          probs.appendChild(h('div', { class: 'pr' }, [h('span', { class: 'pr-l', text: (k + 1) + '등급' }), h('div', { class: 'pr-bar' }, [fill]), val]));
        }
        var rafId = 0;
        function drawProbs() {
          rafId = 0;
          var ps = perfIn.value.trim(), fx = parseFloat(slider.value);
          var r = G.semGp(mid, null, fx, G.badNum(ps, 0, G.PM(mid)) ? '' : ps);
          if (!r) { probs.hidden = true; return; }
          probs.hidden = false;
          probHeadB.textContent = '기말 ' + fx + '점이면';
          probHeadSm.textContent = ' · 내 학기말 원점수 약 ' + (Math.round(r.raw * 10) / 10);
          r.gp.forEach(function (v, idx) {
            var pc = Math.round(v * 100);
            var ratio = Math.max(pc, pc ? 2 : 0) / 100;
            barFills[idx].style.transform = 'scaleX(' + ratio + ')';
            barVals[idx].textContent = pc + '%';
          });
        }
        function scheduleProbs() {
          if (!rafId) rafId = requestAnimationFrame(drawProbs);
        }
        function drawNeed() {
          clear(out);
          var ps = perfIn.value.trim(), bad = G.badNum(ps, 0, G.PM(mid)), info;
          try { info = G.semInfo(mid, null, '', bad ? '' : ps); } catch (e) { info = null; }
          if (!info || !info.M) { out.appendChild(h('div', { class: 'empty', text: '이 과목은 분포 정보가 아직 부족해서 계산할 수 없어요.' })); return; }
          if (bad) out.appendChild(h('div', { class: 'badmsg', text: '수행 점수는 0~50 사이로 넣어 주세요. 지금은 만점으로 계산했어요.' }));
          out.appendChild(h('div', { class: 'needs-h', text: '🎯 학기말 등급별 기말 목표' }));
          info.need.forEach(function (x) {
            var body;
            if (x.from === 0) body = '기말 몇 등이든 유력해요';
            else if (x.from === null) body = '기말 만점이어도 어려워요 (' + x.best + '%)';
            else body = ['기말 ', h('b', { text: '약 ' + x.rank + '등' }), ' 안' + (x.rlo !== x.rhi ? ' (' + x.rlo + '~' + x.rhi + '등)' : ''),
              h('small', { text: '점수로는 ' + x.from + '점 이상' + (x.sr ? ' · 난이도에 따라 ' + (x.sr[0] == null ? 0 : x.sr[0]) + '~' + (x.sr[1] == null ? '100점↑' : x.sr[1] + '점') : '') })];
            out.appendChild(h('div', { class: 'nb g' + (x.g + 1) }, [h('em', { text: (x.g + 1) + '등급' }), h('div', null, Array.isArray(body) ? body : [body])]));
          });
          out.appendChild(h('div', { class: 'needs-h', text: '🎚 기말 점수를 움직여 보세요' }));
          out.appendChild(slider); out.appendChild(h('div', { class: 'rr' }, [h('span', { text: '0점' }), h('span', { text: '100점' })]));
          out.appendChild(probs); drawProbs();
        }
        perfIn.addEventListener('input', function () { var v = perfIn.value.trim(); if (v) scores['perf-' + d.id] = v; else delete scores['perf-' + d.id]; gcSave(scores); pushScores(); drawNeed(); });
        slider.addEventListener('input', scheduleProbs);
        calcView.appendChild(h('div', { class: 'card gc-card' }, [h('div', { class: 'card-b' }, [
          h('div', { class: 'gc-top' }, [h('div', null, [h('div', { class: 'gc-name', text: d.subject }), h('div', { class: 'ev-sub', text: '중간 ' + raw + '점' })]), perfIn]), out])]));
        drawNeed();
      });
      if (!any) calcView.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '[과목 컷]에서 중간 점수를 넣은 과목이 아직 없어요.' })])]));
    }
    drawList();
  }

  // ---------- 기말고사 (시간표 + 이동교실 + 유의사항 한 곳에) ----------
  function jumpTo(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function renderExamJump() {
    var p = document.getElementById('panel-exam');
    var items = [['sec-table', '시간표'], ['sec-move', '이동교실'], ['sec-special', '특별실'], ['sec-caution', '유의사항']];
    p.appendChild(h('div', { class: 'jump' }, items.map(function (it) {
      var b = h('button', { class: 'jump-b', type: 'button', text: it[1] });
      b.addEventListener('click', function () { jumpTo(it[0]); }); return b;
    })));
  }
  function tagExamCards() {
    var map = { 'EXAM TIMETABLE': 'sec-table', 'MOVING ROOM': 'sec-move', 'SPECIAL ROOM': 'sec-special', 'NOTICE': 'sec-caution' };
    Array.prototype.forEach.call(document.querySelectorAll('#panel-exam .card'), function (c) {
      var e = c.querySelector('.eyebrow'); if (e && map[e.textContent]) c.id = map[e.textContent];
    });
  }

  // ---------- 일정 ----------
  function ddayBadge(ev) {
    var d = diffDays(ev.date, TODAY);
    var end = ev.end ? diffDays(ev.end, TODAY) : d;
    var cls = 'dday', txt;
    if (d > 0) { txt = 'D-' + d; if (d <= 7) cls += ' hot'; if (ev.end) cls += ' final'; }
    else if (end >= 0) { txt = d === 0 ? 'D-DAY' : '진행 중'; cls += d === 0 ? ' hot' : ' ing'; }
    else return null;
    return h('div', { class: cls, text: txt });
  }
  function renderToday() {
    var p = document.getElementById('panel-today'); clear(p);
    var byDate = function (a, b) { return toUTC(a.date) - toUTC(b.date); };
    var base = DATA.events.filter(function (e) { return listable(e) && diffDays(e.end || e.date, TODAY) >= 0; }).sort(byDate);   // 반 공통 일정(헤더용)
    var upcoming = allEvents().filter(function (e) { return listable(e) && diffDays(e.end || e.date, TODAY) >= 0; }).sort(byDate);   // 내 일정 포함
    var hot = upcoming.filter(function (e) { return diffDays(e.date, TODAY) <= 7; });
    var rest = upcoming.filter(function (e) { return diffDays(e.date, TODAY) > 7; });

    // 포스터식 요소: 오늘 체크 띠 + 스타버스트(가장 가까운 일정)
    var nx = base[0], burst = document.getElementById('burst');
    if (nx) {
      var nd = diffDays(nx.date, TODAY), nb = ddayBadge(nx);
      burst.hidden = false; clear(burst);
      burst.appendChild(h('b', { text: nb ? nb.textContent : '' }));
      burst.appendChild(h('span', { text: nx.title.length > 14 ? nx.title.slice(0, 13) + '…' : nx.title }));
    } else burst.hidden = true;

    function evRow(e) {
      var d = diffDays(e.date, TODAY);
      var when = e.end ? fmt(e.date) + '~' + fmt(e.end) : fmt(e.date);
      var sub = h('div', { class: 'ev-sub' }, [h('b', { text: d === 0 ? '오늘 ' + when : when }), e.note ? ' · ' + e.note : '']);
      var main = h('div', { class: 'ev-main' }, [h('div', { class: 'ev-title' }, [e.title, myBadge(e)]), sub]);
      evExtras(e).forEach(function (x) { main.appendChild(x); });
      var dl = myDelBtn(e); if (dl) main.appendChild(dl);
      var pb = pinBtn(e); if (pb) main.appendChild(pb);
      var row = h('div', { class: 'ev' }, [main, ddayBadge(e)]);
      var ck = doneCheck(e, row); if (ck) main.appendChild(ck);
      return row;
    }

    var body = [];
    if (nx) body.push(h('div', { class: 'check' }, [h('b', { text: '오늘 체크!' }), ' ' + (diffDays(nx.date, TODAY) === 1 ? '내일 ' : '') + nx.title]));
    if (hot.length) { body.push(h('div', { class: 'tag', text: '🔥 중요!!' })); hot.forEach(function (e) { body.push(evRow(e)); }); }
    if (rest.length) { body.push(h('div', { class: 'tag blue', text: '📌 좀중요' })); rest.forEach(function (e) { body.push(evRow(e)); }); }
    if (!upcoming.length) body.push(h('div', { class: 'empty', text: '예정된 일정이 없어요. 평화 ✌️' }));
    var isOther = DATA.me && DATA.me.role === 'other';
    if (!isOther && DATA.electiveNote) body.push(h('div', { class: 'elect', text: '📣 ' + DATA.electiveNote }));
    var listCard = h('div', { class: 'card view-card sched-list' }, [head('SCHEDULE', isOther ? '학사 일정' : '수행·시험 일정'), h('div', { class: 'card-b' }, body)]);
    var calCard = buildCalendar();
    var seg = h('div', { class: 'seg' });
    if (isOther) {
      var viO = todayView === 'cal' ? 1 : 0;
      listCard.hidden = viO !== 0; calCard.hidden = viO !== 1;
      [['목록', listCard], ['캘린더', calCard]].forEach(function (v, i) {
        var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': i === viO ? 'true' : 'false' });
        b.addEventListener('click', function () {
          todayView = i === 1 ? 'cal' : 'list';
          listCard.hidden = i !== 0; calCard.hidden = i !== 1;
          Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          syncPill(seg, b);
        });
        seg.appendChild(b);
      });
      registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
      p.appendChild(seg); p.appendChild(listCard); p.appendChild(calCard);
      return;
    }
    var weeklyCard = buildWeeklyCard();
    var jrCard = jrLogCard();
    var VIEWS = ['list', 'cal', 'week', 'jr'], vi = Math.max(0, VIEWS.indexOf(todayView));
    listCard.hidden = vi !== 0; calCard.hidden = vi !== 1; weeklyCard.hidden = vi !== 2; jrCard.hidden = vi !== 3; if (vi === 3) jrCard.load();
    [['목록', listCard], ['캘린더', calCard], ['주간 시간표', weeklyCard], ['지난 조회/종례', jrCard]].forEach(function (v, i) {
      var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': i === vi ? 'true' : 'false' });
      b.addEventListener('click', function () {
        var prevIdx = VIEWS.indexOf(todayView);
        if (prevIdx === i) return;
        todayView = VIEWS[i]; try { localStorage.setItem('sub_today26', todayView); } catch (e) {}
        var pn = document.getElementById('panel-today'); if (pn) { pn.style.minHeight = pn.offsetHeight + 'px'; setTimeout(function () { pn.style.minHeight = ''; }, 340); }   // 높이가 확 줄어 화면이 튀지 않게
        listCard.hidden = v[1] !== listCard; calCard.hidden = v[1] !== calCard; weeklyCard.hidden = v[1] !== weeklyCard; jrCard.hidden = v[1] !== jrCard; if (v[1] === jrCard) jrCard.load();
        Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        syncPill(seg, b);
        if (prevIdx !== i) animateSwap(v[1], i > prevIdx ? 'right' : 'left');
      });
      seg.appendChild(b);
    });
    registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
    var addBtn = h('button', { class: 'linkbtn add-ev', type: 'button', text: '＋ 내 일정 추가' });
    var formSlot = h('div');
    addBtn.addEventListener('click', function () {
      if (formSlot.firstChild) { clear(formSlot); return; }
      var fm = addEventForm(calState && calState.sel ? calState.sel : '');
      formSlot.appendChild(fm);
      animateSwap(fm, '');
    });
    var nc = noticesCard(); if (nc) p.appendChild(nc);
    p.appendChild(h('div', { class: 'seg-row' }, [seg, addBtn])); p.appendChild(formSlot);
    if (!PREVIEW && DATA.me.role !== 'teacher') {   // 일정 알림 설정 (펼칠 때 불러옴)
      var pdet = h('details', { class: 'card el-card push-det' }, [h('summary', { class: 'el-sum' }, [h('div', null, [h('div', { class: 'eyebrow', text: 'NOTIFICATION' }), h('h2', { text: '🔔 알림 설정' })]), h('span', { class: 'el-count', text: '일정 알림' })])]), pfilled = false;
      pdet.addEventListener('toggle', function () { if (!pdet.open) return; var old = pdet.querySelector('.push-inner'); if (old) old.remove(); pfilled = true; pdet.appendChild(pushCard(true)); });   // 열 때마다 현재 상태로 새로
      p.appendChild(pdet);
    }
    p.appendChild(listCard); p.appendChild(calCard); p.appendChild(weeklyCard); p.appendChild(jrCard);
  }

  // ---------- 기말 시간표 ----------
  var ttCard = null, ttMine = true;
  // 내 선택과목에 맞춰 칸 고르기: 선택 칸이 여러 과목이면 내 과목만, 내 과목이 없으면 자습 칸
  function myCell(c) {
    if (c.k !== 'elective') return { t: c.t, k: c.k };
    var mine = myElectives().map(normName);
    var hit = c.t.split('/').map(function (x) { return x.trim(); }).filter(function (x) { return mine.indexOf(normName(x)) >= 0; });
    return hit.length ? { t: hit.join(' / '), k: 'elective' } : { t: '시험 없음', k: 'self' };
  }
  function ttCells(d, pi, mineView) { var c = d.cells[pi]; return mineView ? myCell(c) : { t: c.t, k: c.k }; }
  function buildTableCard() {
    var ex = DATA.exam, hasMine = myElectives().length > 0, mineView = hasMine && ttMine;
    var titleH2 = h('h2', { text: mineView ? '내 기말고사 시간표' : '2학기 기말고사 시간표 (2학년)' });
    var headerEl = h('div', { class: 'card-h' }, [h('div', { class: 'eyebrow', text: 'EXAM TIMETABLE' }), titleH2]);
    var thead = h('tr', null, [h('th', { text: '' })].concat(ex.days.map(function (d) {
      return h('th', { class: diffDays(d.date, TODAY) === 0 ? 'today' : '', text: d.label });
    })));
    var cellRefs = [];
    var rows = ex.periods.map(function (per, pi) {
      var tr = h('tr', null, [h('th', null, [per.name, h('small', { text: (per.prep ? per.prep + ' · ' : '') + per.time })])]);
      var rowRefs = [];
      ex.days.forEach(function (d) {
        var c = ttCells(d, pi, mineView);
        var tdEl = h('td', { class: 'k-' + c.k + (diffDays(d.date, TODAY) === 0 ? ' today' : ''), text: c.t });
        rowRefs.push({ d: d, td: tdEl });
        tr.appendChild(tdEl);
      });
      cellRefs.push(rowRefs);
      return tr;
    });
    var table = h('table', { class: 'tt' }, [h('thead', null, [thead]), h('tbody', null, rows)]);
    var lgElectTxt = document.createTextNode(mineView ? '내 선택과목' : '선택 ( / = 둘 중 내 과목 )');
    var lgSelfTxt = document.createTextNode(mineView ? '자습 · 시험 없음' : '자습');
    function updateInPlace() {
      var mv = myElectives().length > 0 && ttMine;
      titleH2.textContent = mv ? '내 기말고사 시간표' : '2학기 기말고사 시간표 (2학년)';
      lgElectTxt.nodeValue = mv ? '내 선택과목' : '선택 ( / = 둘 중 내 과목 )';
      lgSelfTxt.nodeValue = mv ? '자습 · 시험 없음' : '자습';
      cellRefs.forEach(function (rowRefs, pi) {
        rowRefs.forEach(function (ref) {
          var c = ttCells(ref.d, pi, mv);
          ref.td.className = 'k-' + c.k + (diffDays(ref.d.date, TODAY) === 0 ? ' today' : '');
          ref.td.textContent = c.t;
        });
      });
      if (!reduceMotion()) {
        table.classList.remove('morphing');
        void table.offsetWidth;
        table.classList.add('morphing');
      }
    }
    var morning = ex.morning.map(function (m) { return m.name + ' ' + m.time; }).join(' · ');
    var body = [];
    if (hasMine) {
      var seg = h('div', { class: 'seg' });
      [['내 시간표', true], ['전체', false]].forEach(function (v) {
        var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': ttMine === v[1] ? 'true' : 'false' });
        b.addEventListener('click', function () {
          if (ttMine === v[1]) return;
          ttMine = v[1];
          Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          syncPill(seg, b);
          updateInPlace();
        });
        seg.appendChild(b);
      });
      registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
      body.push(seg);
    } else {
      var go = h('button', { class: 'linkbtn', type: 'button', text: '내 정보에서 선택과목을 고르면 내 시간표만 볼 수 있어요 →' });
      go.addEventListener('click', function () { goTab('me'); });
      body.push(go);
    }
    body.push(h('div', { class: 'scroll-hint', text: '← 옆으로 밀어서 보기 →' }));
    body.push(h('div', { class: 'tt-wrap' }, [table]));
    body.push(h('div', { class: 'legend' }, [
      h('span', { class: 'lg' }, [h('i', { style: 'background:var(--blue-t)' }), '공통']),
      h('span', { class: 'lg' }, [h('i', { style: 'background:var(--green-t)' }), lgElectTxt]),
      h('span', { class: 'lg' }, [h('i', { style: 'background:var(--gray-t)' }), lgSelfTxt])
    ]));
    body.push(h('div', { class: 'note-sm' }, [morning + ' · 점심 있음 (', h('b', { text: fmt(ex.noLunchDate) + '만 점심 없음' }), ')']));
    var photo = h('button', { class: 'btn', type: 'button', text: '📷 사진으로 저장' });
    photo.addEventListener('click', function () { saveTimetableImage(myElectives().length > 0, photo); });
    body.push(photo);
    var card = h('div', { class: 'card', id: 'sec-table' }, [headerEl, h('div', { class: 'card-b' }, body)]);
    card._hasMine = hasMine;
    card._updateInPlace = updateInPlace;
    return card;
  }
  function refreshTable() {
    if (!ttCard || !ttCard.parentNode) return;
    var hasMineNow = myElectives().length > 0;
    if (ttCard._hasMine === hasMineNow && ttCard._updateInPlace) {
      ttCard._updateInPlace();
      return;
    }
    var n = buildTableCard(); n.classList.add('swap-in'); ttCard.parentNode.replaceChild(n, ttCard); ttCard = n;
    requestAnimationFrame(refreshAllPills);
  }
  function renderTable() {
    ttCard = buildTableCard(); document.getElementById('panel-exam').appendChild(ttCard);
  }




  // ---------- 쪽지 (관리자 → 학생) ----------
  function msgApi(path, body) {
    return fetch('/api/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + (load('tok26') || ''), 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); });
  }
  function msgCard() {   // 홈: 받은 쪽지
    var ms = (DATA.messages || []); if (!ms.length || PREVIEW) return null;
    var unread = ms.filter(function (m) { return !m.read; }), box = h('div', { class: 'card msg-card' });
    function one(m) {
      var rd = h('button', { class: 'btn msg-ok', type: 'button', text: '확인했어요' });
      rd.addEventListener('click', function () { m.read = true; msgApi('msg-read', { id: m.id }); renderHome(); });
      var rp = m.fromN ? h('button', { class: 'linkbtn', type: 'button', text: '↩ 답장' }) : null;
      if (rp) rp.addEventListener('click', function () { MSG_REPLY = m.fromN; if (!m.read) { m.read = true; msgApi('msg-read', { id: m.id }); } goTab('home'); });
      return h('div', { class: 'msg' + (m.read ? ' read' : '') }, [h('div', { class: 'msg-h' }, [h('b', { text: '💌 ' + m.from }), h('small', { text: kstText(m.at) }), m.read ? null : h('span', { class: 'msg-new', text: 'NEW' })]), h('p', { class: 'msg-t', text: m.text }), h('div', { class: 'msg-act' }, [m.read ? null : rd, rp])]);
    }
    box.appendChild(head('MESSAGE', unread.length ? '쪽지가 왔어요 (' + unread.length + ')' : '받은 쪽지'));
    var body = h('div', { class: 'card-b' });
    unread.forEach(function (m) { body.appendChild(one(m)); });
    var old = ms.filter(function (m) { return m.read; });
    if (old.length) body.appendChild(h('details', { class: 'gc-more' }, [h('summary', { text: '읽은 쪽지 (' + old.length + ')' })].concat(old.map(one))));
    box.appendChild(body);
    if (!unread.length) box.classList.add('msg-quiet');
    return box;
  }
  function kstText(at) {   // 서버가 UTC로 저장한 시각('YYYY-MM-DDTHH:MM')을 한국 시간 'MM-DD HH:mm' 으로
    try {
      var t = new Date(/Z|[+-]\d\d:?\d\d$/.test(at) ? at : at + 'Z'); if (isNaN(t)) return String(at);
      var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(t).forEach(function (x) { p[x.type] = x.value; });
      return p.month + '-' + p.day + ' ' + (p.hour === '24' ? '00' : p.hour) + ':' + p.minute;
    } catch (e) { return String(at).replace('T', ' ').slice(5); }
  }
  var MSG_REPLY = null;   // 답장: 받는 사람 미리 선택
  function msgGet(path) { return fetch('/api/' + path, { headers: { authorization: 'Bearer ' + (load('tok26') || '') }, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); }); }
  function msgComposer() {   // 쪽지 보내기 (학생은 한 번에 5명까지, 관리자·선생님은 전체 가능) + 내가 보낸 쪽지
    var power = DATA.me.admin || DATA.me.role === 'teacher', maxTo = power ? 40 : 5, pre = MSG_REPLY;
    if (pre) setTimeout(function () { if (MSG_REPLY === pre) MSG_REPLY = null; }, 4000);   // 답장 대상은 잠깐만 유지
    var box = h('div', { class: 'card msg-compose' }), sel = {}, sent = h('div', { class: 'msg-sent' });
    var chips = h('div', { class: 'el-chips msg-to' }), ta = h('textarea', { class: 'field', rows: '3', maxlength: '300', placeholder: '쪽지 내용 (300자까지)' });
    var cnt = h('small', { class: 'msg-cnt', text: '받는 사람을 골라 주세요' }), send = h('button', { class: 'btn', type: 'button', text: '쪽지 보내기' });
    function upd() { var n = Object.keys(sel).length; cnt.textContent = n ? n + '명 선택' + (power ? '' : ' (최대 ' + maxTo + '명)') : '받는 사람을 골라 주세요' + (power ? '' : ' (최대 ' + maxTo + '명)'); }
    var list = [];
    function paint() { Array.prototype.forEach.call(chips.querySelectorAll('.msg-chip'), function (c, i) { var on = !!sel[list[i].n]; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); }); upd(); }
    msgGet('classmates').then(function (j) {
      if (!j._ok) return; list = j.students.filter(function (s) { return s.n !== DATA.me.n; });
      if (power) { var allB = h('button', { class: 'el-chip', type: 'button', text: '전체 선택' }); allB.addEventListener('click', function () { var all = Object.keys(sel).length === list.length; list.forEach(function (s) { if (all) delete sel[s.n]; else sel[s.n] = 1; }); paint(); }); chips.appendChild(allB); }
      list.forEach(function (s) {
        var c = h('button', { class: 'el-chip msg-chip', type: 'button', 'aria-pressed': 'false', text: s.n + ' ' + s.name });
        c.addEventListener('click', function () { if (sel[s.n]) delete sel[s.n]; else { if (Object.keys(sel).length >= maxTo) { alert('한 번에 ' + maxTo + '명까지 보낼 수 있어요.'); return; } sel[s.n] = 1; } paint(); });
        chips.appendChild(c);
      });
      if (pre && list.some(function (s) { return s.n === pre; })) sel[pre] = 1;
      paint();
    });
    function loadSent() {
      msgGet('msgs-sent').then(function (j) {
        clear(sent); if (!j._ok || !j.msgs.length) return;
        sent.appendChild(h('div', { class: 'eyebrow', text: '내가 보낸 쪽지' }));
        j.msgs.slice(0, 15).forEach(function (m) {
          var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' });
          del.addEventListener('click', function () { if (!confirm(m.name + '에게 보낸 쪽지를 지울까요? 받은 사람 화면에서도 사라져요.')) return; msgApi('msg-del', { n: m.n, id: m.id }).then(loadSent); });
          sent.appendChild(h('div', { class: 'msg-row' }, [h('div', null, [h('b', { text: m.n + '번 ' + m.name }), h('span', { class: 'msg-st' + (m.read ? ' ok' : ''), text: m.read ? '읽음' : '안 읽음' }), h('small', { text: kstText(m.at) })]), h('p', { text: m.text }), del]));
        });
      });
    }
    send.addEventListener('click', function () {
      var to = Object.keys(sel).map(Number), text = ta.value.trim();
      if (!to.length) { alert('받는 사람을 골라 주세요.'); return; } if (!text) { alert('내용을 써 주세요.'); return; }
      if (!confirm(to.length + '명에게 쪽지를 보낼까요?')) return;
      send.disabled = true;
      msgApi('msg', { to: to, text: text }).then(function (j) { send.disabled = false; if (!j._ok) { alert(j.error === 'too_many' ? '오늘 보낼 수 있는 쪽지를 다 썼어요. 내일 다시 보내 주세요.' : '보내지 못했어요.'); return; } ta.value = ''; sel = {}; paint(); alert(j.sent + '명에게 보냈어요.'); loadSent(); });
    });
    box.appendChild(head('MESSAGE', '쪽지 보내기'));
    box.appendChild(h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '고른 사람의 홈 화면에만 보여요. 이름이 함께 표시되고, 받은 사람이 "확인했어요"를 누르면 읽음으로 바뀌어요. 장난·괴롭힘 쪽지는 안 돼요!' }), chips, cnt, ta, send, sent]));
    loadSent(); return box;
  }


  // ---------- 푸시 알림 (매일 아침 오늘의 알림장) ----------
  var PUSH_OK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function iosNeedsInstall() { var ios = /iphone|ipad|ipod/i.test(navigator.userAgent); var standalone = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); return ios && !standalone; }
  function urlB64ToU8(s) { var pad = '='.repeat((4 - s.length % 4) % 4), raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, function (c) { return c.charCodeAt(0); }); }
  function refreshPushViews() { if (PREVIEW || !DATA || !DATA.me || DATA.me.role === 'teacher') return; try { renderMore(); } catch (e) {} }   // 다른 곳에서 켜고 끄면 더보기의 토글도 맞춰 줌
  function pushSwReg() { return navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; }); }
  function pushState() {   // 'unsupported' | 'ios-install' | 'denied' | 'on' | 'off'
    if (!PUSH_OK) return Promise.resolve(iosNeedsInstall() ? 'ios-install' : 'unsupported');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (s) { return s && Notification.permission === 'granted' ? 'on' : 'off'; }).catch(function () { return 'off'; });
  }
  function pushEnable() {
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') return 'denied';
      return Promise.all([pushSwReg(), fetch('/api/push/key').then(function (r) { return r.json(); })]).then(function (r) {
        return r[0].pushManager.getSubscription().then(function (old) { return old || r[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(r[1].key) }); });
      }).then(function (sub) { return msgApi('push/subscribe', { sub: sub.toJSON() }); }).then(function (j) { if (j._ok) { store('pushever26', '1'); if (DATA && DATA.me) DATA.me.pushEver = true; } setTimeout(refreshPushViews, 0); return j._ok ? 'on' : 'off'; });
    });
  }
  function pushDisable() {
    return navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (s) { if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return msgApi('push/unsubscribe', { endpoint: ep }); }); }).then(function () { setTimeout(refreshPushViews, 0); return 'off'; });
  }
  function pushCard(compact) {   // 알림 켜기/끄기 + 종류 선택 + 테스트 (compact: 일정 탭 안에 넣을 때 머리말 없이)
    var box = h('div', { class: compact ? 'push-inner' : 'card push-card' }), body = h('div', { class: 'card-b' });
    if (!compact) box.appendChild(head('NOTIFICATION', '🔔 알림 설정')); box.appendChild(body);
    function draw(st) {
      clear(body);
      body.appendChild(h('div', { class: 'note-sm', text: '알림에는 일정·일과·급식 제목만 들어가요. 이름이나 성적은 들어가지 않아요.' }));
      if (st === 'unsupported') { body.appendChild(h('div', { class: 'empty', text: '이 브라우저는 알림을 지원하지 않아요. 크롬(안드로이드)이나 홈 화면에 추가한 앱(아이폰)에서 켜 주세요.' })); return; }
      if (st === 'ios-install') { body.appendChild(h('div', { class: 'push-ios' }, [h('b', { text: '아이폰은 먼저 홈 화면에 추가해야 해요' }), h('ol', null, [h('li', { text: '사파리에서 이 사이트를 열고 아래 공유 버튼(□↑)을 눌러요' }), h('li', { text: '"홈 화면에 추가"를 눌러요' }), h('li', { text: '홈 화면에 생긴 "2-6 알림장" 앱을 열고, 더보기에서 알림을 켜요' })]), h('small', { text: 'iOS 16.4 이상에서만 돼요.' })])); return; }
      if (st === 'denied') {   // 한 번 차단하면 웹은 다시 팝업을 못 띄움 → 기기별 안내 + 허용하고 돌아오면 자동으로 켜짐
        var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua), android = /android/i.test(ua), samsung = /samsungbrowser/i.test(ua);
        var steps = ios ? ['휴대폰 설정 앱을 열어요', '"알림"을 눌러요', '목록에서 "2-6 알림장"을 찾아 "알림 허용"을 켜요']
          : android ? [samsung ? '주소창 옆 ≡ 메뉴 → 설정 → 사이트 및 다운로드 → 사이트 권한 → 알림' : '주소창 왼쪽 자물쇠(또는 ⓘ) 아이콘을 눌러요', samsung ? '이 사이트를 찾아 "허용"으로 바꿔요' : '"권한" 또는 "사이트 설정"을 눌러요', samsung ? '' : '"알림"을 "허용"으로 바꿔요'].filter(Boolean)
          : ['주소창 왼쪽의 자물쇠(또는 ⓘ) 아이콘을 눌러요', '"알림"을 "허용"으로 바꿔요'];
        body.appendChild(h('div', { class: 'push-ios' }, [h('b', { text: '🔕 알림이 차단돼 있어요' }), h('div', { class: 'note-sm', text: '한 번 차단하면 앱에서 다시 물어볼 수 없어요(브라우저 규칙). 아래 순서로 허용하고 이 화면으로 돌아오시면 자동으로 켜져요.' }),
          h('ol', null, steps.map(function (s) { return h('li', { text: s }); })), h('small', { text: ios ? '홈 화면에 추가한 앱이 아니라 사파리로 열었다면 먼저 "홈 화면에 추가"를 해 주세요.' : '그래도 안 되면 사이트 설정에서 "권한 재설정"을 눌러 다시 시도해 주세요.' })]));
        var re = h('button', { class: 'btn', type: 'button', text: '허용했어요 — 다시 확인' }); re.addEventListener('click', function () { re.disabled = true; recheck(true); });
        body.appendChild(re); return;
      }
      var on = st === 'on', sw = h('button', { class: 'sw' + (on ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': '알림 받기' }, [h('i')]);
      sw.addEventListener('click', function () {   // 토글: 켜면 권한 요청 + 구독, 끄면 구독 해제
        sw.disabled = true; sw.classList.toggle('on', !on); sw.setAttribute('aria-checked', !on ? 'true' : 'false');
        (on ? pushDisable() : pushEnable()).then(draw).catch(function () { alert('알림을 바꾸지 못했어요. 잠시 뒤에 다시 해 주세요.'); draw(on ? 'on' : 'off'); });
      });
      body.appendChild(h('div', { class: 'push-row' }, [h('div', null, [h('b', { text: '알림 받기' }), h('small', { class: on ? 'on' : '', text: on ? '✅ 이 기기에서 받는 중이에요' : '이 기기에서는 꺼져 있어요' })]), sw]));
      if (st === 'on') {   // 어떤 알림을 받을지
        var opts = h('div', { class: 'push-opts' });
        body.appendChild(opts);
        msgApi('push/status', {}).then(function (j) {
          var o = j.opts || { daily: true, eve: true };
          function slots(from, to) { var out = []; for (var m = from; m <= to; m += 30) out.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2)); return out; }
          [['daily', 'dailyAt', '☀️ 아침 알림장 (일정·일과·급식)', slots(300, 600)], ['eve', 'eveAt', '🌙 저녁 알림 (내일 일정이 있을 때만)', slots(960, 1410)]].forEach(function (x) {
            var cb = h('input', { type: 'checkbox', id: 'po-' + x[0] + (compact ? 'c' : '') }); cb.checked = o[x[0]] !== false;
            var sel = h('select', { class: 'field push-time', 'aria-label': x[2] + ' 시각' }, x[3].map(function (t) { var op = h('option', { value: t, text: t }); if (t === (o[x[1]] || (x[0] === 'daily' ? '07:30' : '20:00'))) op.selected = true; return op; }));
            sel.disabled = !cb.checked;
            cb.addEventListener('change', function () { var b = {}; b[x[0]] = cb.checked; sel.disabled = !cb.checked; msgApi('push/opts', b); });
            sel.addEventListener('change', function () { var b = {}; b[x[1]] = sel.value; msgApi('push/opts', b).then(function (j) { if (!j._ok) alert('시각을 바꾸지 못했어요.'); }); });
            opts.appendChild(h('div', { class: 'push-opt' }, [h('label', { class: 'push-opt-l', for: cb.id }, [cb, h('span', { text: x[2] })]), h('div', { class: 'push-when' }, [h('small', { text: '알림 시각' }), sel])]));
          });
        });
      }
      if (st === 'on') { var t = h('button', { class: 'linkbtn', type: 'button', text: '테스트 알림 보내기' }); t.addEventListener('click', function () { t.textContent = '보내는 중…'; msgApi('push/test', {}).then(function (j) { t.textContent = '테스트 알림 보내기'; alert(j.delivered ? '알림을 보냈어요! 곧 도착해요.' : '보내지 못했어요. 알림을 껐다 다시 켜 보세요.'); }); }); body.appendChild(t); }
    }
    function recheck(manual) {   // 설정에서 허용하고 돌아오면 자동으로 켜기
      pushState().then(function (st) {
        if (st === 'off' && Notification.permission === 'granted' && lastSt === 'denied') { pushEnable().then(draw).catch(function () { draw('off'); }); return; }
        draw(st); if (manual && st === 'denied') alert('아직 차단돼 있어요. 설정에서 알림을 "허용"으로 바꿔 주세요.');
      });
    }
    var lastSt = null, origDraw = draw; draw = function (st) { lastSt = st; origDraw(st); };
    function onBack() { if (!document.body.contains(box)) { document.removeEventListener('visibilitychange', onBack); window.removeEventListener('focus', onBack); return; } if (lastSt === 'denied' && !document.hidden) recheck(false); }
    document.addEventListener('visibilitychange', onBack); window.addEventListener('focus', onBack);
    try { if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'notifications' }).then(function (ps) { ps.onchange = function () { if (document.body.contains(box)) recheck(false); }; }).catch(function () {}); } catch (e) {}
    pushState().then(draw); return box;
  }
  // 알림이 꺼진 사람에게: 홈 맨 위 큰 배너(닫기 없음) + 접속할 때 팝업(하루 한 번 "나중에" 가능). 일정을 놓치면 곤란하니까 확실히 알려 줌
  function pushEver() { return !!(DATA && DATA.me && DATA.me.pushEver) || load('pushever26') === '1'; }   // 한 번 켜 본 사람은 이후 꺼도 막지 않음
  function pushPromptKind(st) { return st === 'off' ? 'enable' : st === 'denied' ? 'fix' : st === 'ios-install' ? 'install' : null; }
  function pushNudge() {
    if (PREVIEW || !DATA.me || DATA.me.role === 'teacher' || pushEver()) return null;
    var slot = h('div', { class: 'push-slot' });
    pushState().then(function (st) {
      var kind = pushPromptKind(st); if (!kind) return;
      var title = kind === 'enable' ? '🔔 알림이 꺼져 있어요!' : kind === 'fix' ? '🔕 알림이 차단돼 있어요!' : '📲 아이폰은 앱으로 추가해야 알림이 와요!';
      var sub = kind === 'enable' ? '일정·수행평가·급식을 놓치기 쉬워요. 지금 켜 두세요 →' : kind === 'fix' ? '허용하는 방법을 알려 드릴게요 →' : '홈 화면에 추가하는 방법을 보여 드릴게요 →';
      var b = h('button', { class: 'nudge push-nudge push-alert', type: 'button' }, [h('b', { text: title }), h('small', { text: sub })]);
      b.addEventListener('click', function () {
        if (kind !== 'enable') { goTab('more'); return; }
        b.disabled = true; pushEnable().then(function (s) { if (s === 'on') { slot.removeChild(b); alert('알림을 켰어요! 내일 아침부터 와요 🔔'); } else { b.disabled = false; if (s === 'denied') { renderHome(); } } }).catch(function () { b.disabled = false; });
      });
      slot.appendChild(b);
    });
    return slot;
  }
  var gateEl = null;
  function pushGateSteps() {   // 차단됐을 때 허용 방법 (기기별)
    var ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua), android = /android/i.test(ua);
    return ios ? ['휴대폰 설정 앱을 열어요', '"알림"을 눌러요', '"2-6 알림장"을 찾아 "알림 허용"을 켜요'] : android ? ['주소창 왼쪽 자물쇠(또는 ⓘ) 아이콘을 눌러요', '"권한" 또는 "사이트 설정"을 눌러요', '"알림"을 "허용"으로 바꿔요'] : ['주소창 왼쪽의 자물쇠(또는 ⓘ) 아이콘을 눌러요', '"알림"을 "허용"으로 바꿔요'];
  }
  function maybePushPrompt() {   // 접속 직후: 알림이 꺼져 있으면 안내. 관리자가 '필수'로 켜 두면 알림을 켜기 전에는 앱을 못 쓰게 막음
    if (PREVIEW || !DATA || !DATA.me || DATA.me.role === 'teacher' || DATA.me.admin || pushEver()) return;   // 교사·관리자, 그리고 한 번 켜 본 사람은 제외(끄는 건 자유)
    if (document.querySelector('.modal:not(.push-gate)')) { setTimeout(maybePushPrompt, 1500); return; }   // 카드뉴스 보는 중이면 끝나고
    var required = DATA.pushRequired !== false;
    if (required && load('pushexempt26') === isoToday()) return;   // 알림이 안 되는 기기는 오늘 하루 통과
    if (!required && load('pushsnooze26') === isoToday()) return;
    pushState().then(function (st) {
      var kind = pushPromptKind(st); if (!kind) { if (gateEl) { gateEl.remove(); gateEl = null; } return; }
      if (gateEl) return;
      var wrapCls = 'modal' + (required ? ' push-gate' : '');
      var titleTxt = kind === 'enable' ? '알림을 켜야 사용할 수 있어요' : kind === 'fix' ? '알림이 차단돼 있어서 사용할 수 없어요' : '앱으로 추가해야 사용할 수 있어요';
      var msg = kind === 'enable' ? '수행평가·시험·행사 일정과 오늘 급식, 일과를 알림으로 보내 드려요. 알림을 켜지 않으면 중요한 일정을 놓칠 수 있어서, 처음에 한 번은 켜야 알림장을 볼 수 있어요.' : kind === 'fix' ? '알림이 꺼져 있으면 알림장을 볼 수 없어요. 아래 순서로 알림을 "허용"으로 바꾸고 이 화면으로 돌아오면 자동으로 열려요.' : '아이폰은 사파리에서 "홈 화면에 추가"한 앱으로 열어야 알림을 받을 수 있어요. 홈 화면에 생긴 "2-6 알림장" 앱으로 다시 들어와 알림을 켜 주세요.';
      var parts = [h('div', { class: 'pm-e', text: kind === 'enable' ? '🔔' : kind === 'fix' ? '🔕' : '📲' }), h('h2', { text: titleTxt }), h('p', { text: msg })];
      if (kind === 'fix') parts.push(h('ol', { class: 'pm-steps' }, pushGateSteps().map(function (s) { return h('li', { text: s }); })));
      if (kind === 'install') parts.push(h('ol', { class: 'pm-steps' }, [h('li', { text: '사파리에서 이 사이트를 열고 공유 버튼(□↑)을 눌러요' }), h('li', { text: '"홈 화면에 추가"를 눌러요' }), h('li', { text: '홈 화면의 "2-6 알림장" 앱을 열어요' })]));
      var go = h('button', { class: 'btn', type: 'button', text: kind === 'enable' ? '🔔 알림 켜고 시작하기' : '허용했어요 — 다시 확인' });
      parts.push(go);
      if (kind !== 'install') parts.push(h('div', { class: 'pm-note', text: '✅ 켜도 나중에 더보기에서 언제든 끌 수 있어요. 끄더라도 앱은 계속 쓸 수 있어요.' }));
      var later = null;
      if (!required) { later = h('button', { class: 'linkbtn', type: 'button', text: '오늘은 나중에' }); later.addEventListener('click', function () { store('pushsnooze26', isoToday()); closeG(); }); parts.push(later); }
      else if (kind === 'install') { var ex = h('button', { class: 'linkbtn', type: 'button', text: 'iOS 16.4 미만이라 추가해도 안 돼요' }); ex.addEventListener('click', function () { store('pushexempt26', isoToday()); closeG(); }); parts.push(ex); }   // 알림 자체가 불가능한 기기는 오늘만 통과
      var wrap = h('div', { class: wrapCls, role: 'dialog', 'aria-modal': 'true' }, [h('div', { class: 'modal-card push-modal' }, parts)]);
      gateEl = wrap;
      function closeG() { wrap.remove(); if (gateEl === wrap) gateEl = null; }
      function recheck() { pushState().then(function (s2) { if (!pushPromptKind(s2)) { closeG(); renderHome(); return; } if (s2 === 'off' && kind === 'fix' && Notification.permission === 'granted') pushEnable().then(function (r) { if (r === 'on') { closeG(); renderHome(); } }).catch(function () {}); }); }
      go.addEventListener('click', function () {
        if (kind === 'enable') { go.disabled = true; pushEnable().then(function (s) { go.disabled = false; if (s === 'on') { closeG(); renderHome(); } else if (s === 'denied') { closeG(); maybePushPrompt(); } }).catch(function () { go.disabled = false; }); }
        else { go.disabled = true; pushState().then(function (s2) { go.disabled = false; if (!pushPromptKind(s2)) { closeG(); renderHome(); } else if (s2 === 'off' && Notification.permission === 'granted') { pushEnable().then(function (r) { if (r === 'on') { closeG(); renderHome(); } }); } else alert('아직 알림이 꺼져 있어요. 설정에서 알림을 허용해 주세요.'); }); }
      });
      function back() { if (!document.body.contains(wrap)) { document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back); return; } if (kind !== 'enable' && !document.hidden) recheck(); }
      document.addEventListener('visibilitychange', back); window.addEventListener('focus', back);
      document.body.appendChild(wrap);
    });
  }


  // ---------- 수업 의견 보드 (학생: 의견 올리기 / 교사·관리자: 전자칠판 화면 열기) ----------
  function boardCompose(j) {
    var box = h('div', { class: 'card bd-compose' }), body = h('div', { class: 'card-b' });
    var ta = h('textarea', { class: 'field', rows: '2', maxlength: '80', placeholder: '내 의견을 짧게 써 보세요 (80자까지)' });
    var anon = h('input', { type: 'checkbox', id: 'bd-anon' }), cnt = h('small', { class: 'bd-cnt' }), msg = h('div', { class: 'bd-msg' }), send = h('button', { class: 'btn', type: 'button', text: '💬 전자칠판에 올리기' });
    var mine = j.mine || 0, max = j.max || 0;
    function paint() { cnt.textContent = max > 0 ? ('내가 올린 의견 ' + mine + ' / ' + max) : ('내가 올린 의견 ' + mine + '개 · 제한 없이 올릴 수 있어요'); send.disabled = max > 0 && mine >= max && !j.power; }
    paint();
    send.addEventListener('click', function () {
      var t = ta.value.trim(); if (!t) { msg.textContent = '내용을 써 주세요'; return; }
      send.disabled = true; msg.textContent = '';
      window.Board26.api('post', { text: t, anon: anon.checked }).then(function (r) {
        if (r._ok) { ta.value = ''; mine = r.mine; msg.textContent = '✅ 전자칠판에 올렸어요!'; msg.className = 'bd-msg ok'; }
        else { msg.className = 'bd-msg'; msg.textContent = r.error === 'closed' ? '지금은 의견을 받지 않아요' : r.error === 'slow' ? '조금만 천천히! 잠깐 뒤에 다시 올려 주세요' : r.error === 'max' ? '이번 수업에는 더 올릴 수 없어요' : '올리지 못했어요'; if (r.mine != null) mine = r.mine; }
        paint(); setTimeout(function () { msg.textContent = ''; }, 3500);
      }).catch(function () { msg.textContent = '올리지 못했어요. 다시 해 주세요'; send.disabled = false; });
    });
    body.appendChild(h('div', { class: 'bd-q', text: j.topic || '수업 의견을 올려 주세요' }));
    [ta, h('label', { class: 'bd-anon', for: 'bd-anon' }, [anon, h('span', { text: '익명으로 올리기' })]), h('div', { class: 'note-sm', text: '익명이어도 선생님은 작성자를 확인할 수 있어요. 존중하는 말만 써요 🙏' }), send, cnt, msg].forEach(function (x) { body.appendChild(x); });
    box.appendChild(head('CLASS BOARD', '💬 수업 의견')); box.appendChild(body); return box;
  }
  function boardSlot() {   // 홈: 선생님이 의견 받기를 열어 둔 동안만 나타남
    if (PREVIEW || !DATA.me || DATA.me.role === 'teacher' || !window.Board26) return null;
    var slot = h('div', { class: 'bd-slot' });
    window.Board26.api('state').then(function (j) { if (j._ok && j.open) slot.appendChild(boardCompose(j)); }).catch(function () {});
    return slot;
  }
  function boardControlCard() {   // 교사 도구·관리자 탭: 전자칠판 화면 열기
    if (!window.Board26) return null;
    var open = h('button', { class: 'btn', type: 'button', text: '🖥 전자칠판에 띄우기' }); open.addEventListener('click', function () { window.Board26.show({ power: true }); });
    var link = h('div', { class: 'note-sm', text: '전자칠판 컴퓨터에서 이 앱에 로그인한 뒤 "전자칠판에 띄우기"를 누르세요. 화면 위쪽에서 질문을 정하고 "받기 열기"를 누르면 학생 폰 홈에 의견 칸이 나타나요. 올라온 의견은 말풍선으로 떠올라요. 말풍선을 누르면 작성자 확인·삭제가 돼요.' });
    return h('div', { class: 'card' }, [head('CLASS BOARD', '💬 수업 의견 보드'), h('div', { class: 'card-b' }, [link, open])]);
  }

  // ---------- 오늘의 종례 안내사항 (관리자 실시간 입력 → 전자칠판 반영 + 학생 지난 종례 조회) ----------
  function jongryeApi(body, qs) {
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    return fetch('/api/jongrye' + (qs || ''), { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json(); });
  }
  function openJongryeHistory() {
    var ov = h('div', { class: 'jr-modal' }), card = h('div', { class: 'jr-mcard' });
    var top = h('div', { class: 'jr-mtop' }, [h('h3', { text: '📣 조회/종례 안내사항 기록' }), h('button', { class: 'linkbtn', type: 'button', text: '✕ 닫기' })]);
    var list = h('div', { class: 'jr-mlist' }, [h('div', { class: 'adm-skel-card' })]);
    top.lastChild.addEventListener('click', function () { ov.remove(); });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) ov.remove(); });
    card.appendChild(top); card.appendChild(list); ov.appendChild(card); document.body.appendChild(ov);
    fillJrList(list);
  }
  function fillJrList(list) {   // 지난 조회/종례 기록 목록 (일정 탭·더보기 창 공용): 저장해 둔 목록을 먼저 바로 보여 주고 최신 것으로 갱신
    function render(j) {
      clear(list);
      var logs = (j && j.logs) || {}, dates = Object.keys(logs).sort().reverse();
      if (!dates.length) { list.appendChild(h('div', { class: 'empty', text: '아직 저장된 조회/종례 기록이 없어요.' })); return; }
      dates.forEach(function (iso) {
        var r = logs[iso], isToday = iso === j.today;
        var meta = (r.by ? r.by + ' · ' : '') + new Date(r.at).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
        list.appendChild(h('div', { class: 'jr-item' + (isToday ? ' today' : '') }, [
          h('div', { class: 'jr-item-h' }, [h('b', { text: (isToday ? '오늘 · ' : '') + fmt(iso) }), h('small', { text: meta })]),
          jrEntriesBlock(r)
        ]));
      });
    }
    var cached = null; try { cached = JSON.parse(localStorage.getItem('jrlog26') || 'null'); } catch (e) {}
    if (cached && cached.logs) render(cached);
    jongryeApi(null, '?days=45').then(function (j) {
      if (!(j && j.logs)) { if (!cached) { clear(list); list.appendChild(h('div', { class: 'empty', text: '불러오지 못했어요.' })); } return; }
      var key = JSON.stringify(j.logs); try { localStorage.setItem('jrlog26', JSON.stringify(j)); } catch (e) {}
      if (!cached || JSON.stringify(cached.logs) !== key) render(j);
    }).catch(function () { if (!cached) { clear(list); list.appendChild(h('div', { class: 'empty', text: '불러오지 못했어요.' })); } });
  }
  function jrRuleSummary(text) {   // 요약이 저장되지 않은 옛 기록용 간단 요약 (핵심어 있는 문장 위주)
    var t = String(text || '').replace(/[ \t]+/g, ' ').trim(); if (!t) return [];
    var sents = t.split(/(?<=[.!?。])\s+|\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (sents.length <= 1) sents = t.split(/(?<=(?:니다|세요|어요|아요|해요|죠|네요|예요|이에요|요|다))\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    sents = sents.map(function (x) { return x.replace(/^[-•·]\s*/, ''); }).filter(function (x) { return x.length >= 4; });
    var K = /내일|오늘|까지|제출|시험|수행|평가|준비|지참|청소|마감|신청|발표|월요일|화요일|수요일|목요일|금요일|\d+\s*(?:월|일|시|분|교시)|공지|조용|이동|확인/, keyed = sents.filter(function (x) { return K.test(x); });
    return (keyed.length ? keyed : sents).slice(0, 6).map(function (x) { return x.length > 60 ? x.slice(0, 59) + '…' : x; });
  }
  function jrLogCard() {
    var list = h('div', { class: 'jr-mlist' }, [h('div', { class: 'adm-skel-card' })]), loaded = false;
    var card = h('div', { class: 'card view-card jr-logcard' }, [head('HOMEROOM LOG', '지난 조회/종례'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '선생님이 조회·종례에 하신 말씀을 요약해서 날짜별로 모아 둬요. (최근 45일)' }), list])]);
    card.load = function () { if (loaded) return; loaded = true; fillJrList(list); };
    return card;
  }
  function jrSummaryBlock(jr) {   // 요약이 있으면 글머리 요약을 먼저, 원문은 눌러서 펼침 (없으면 원문 그대로)
    var lines = jr.summary && jr.summary.lines && jr.summary.lines.length ? jr.summary.lines : (jr.text.length > 40 ? jrRuleSummary(jr.text) : []);
    if (!lines.length) return h('div', { class: 'jr-text', text: jr.text });
    var raw = h('div', { class: 'jr-text', text: jr.text }), tg = h('button', { class: 'linkbtn', type: 'button', text: '원문 보기 ▾' });
    raw.hidden = true; tg.addEventListener('click', function () { raw.hidden = !raw.hidden; tg.textContent = raw.hidden ? '원문 보기 ▾' : '원문 접기 ▴'; });
    return h('div', null, [h('div', { class: 'jr-sumlabel', text: '📝 요약' }), h('ul', { class: 'jr-sum' }, lines.map(function (t) { return h('li', { text: t }); })), tg, raw]);
  }
  function jrEntriesBlock(jr) {   // 끝낸 조회/종례(요약) + 진행 중인 안내사항을 차례로
    var kids = [], KL = { jo: '🌅 조회', jong: '📣 종례' };
    (jr.hist || []).forEach(function (e) { kids.push(h('div', { class: 'jr-ent' }, [h('div', { class: 'jr-entl', text: (KL[e.kind] || '📢') + (e.at ? ' · ' + new Date(e.at).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }) : '') }), jrSummaryBlock({ text: e.text, summary: e.summary })])); });
    if (jr.text) kids.push(h('div', { class: 'jr-ent' }, [(jr.hist && jr.hist.length) ? h('div', { class: 'jr-entl', text: '📢 지금 안내사항' }) : null, jrSummaryBlock(jr)]));
    return h('div', null, kids);
  }
  // ---------- 💌 기말고사 응원 한마디 (기말고사 2주 전 ~ 시험 마지막 날에만 보임, 전자칠판 '응원' 탭과 같은 벽) ----------
  function cheerInPeriod() {   // 기말고사 2주 전 ~ 시험 마지막 날
    var s0 = '', z = ''; (DATA.events || []).forEach(function (e) { if (e.date && /기말고사/.test(e.title)) { if (!s0 || e.date < s0) s0 = e.date; var en = e.end || e.date; if (!z || en > z) z = en; } });
    if (!s0) return false; var iso = isoToday(); return !(diffDays(s0, toUTC(iso)) > 14 || iso > z);
  }
  function cheerCard(full) {   // full=true: 응원 탭의 전체 벽 / false: 홈의 요약 카드
    if (!cheerInPeriod()) return null;
    var canDel = !!(DATA.me && (DATA.me.admin || DATA.me.role === 'teacher'));
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    function api(b) { return fetch('/api/cheer', { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._st = r.status; return j; }); }); }
    var from = h('input', { type: 'text', class: 'rc-in', maxlength: '30', placeholder: '이름 (비우면 내 이름)' }), tx = h('textarea', { class: 'rc-in wide', rows: full ? '3' : '2', placeholder: '응원을 남겨요 (길게 써도 돼요 · 칠판 응원 벽에 붙어요)' });
    var st = h('div', { class: 'note-sm', text: '' }), list = h('div', { class: 'cheer-list' + (full ? ' full' : '') }), all = false, data = [];
    var send = h('button', { class: 'btn', type: 'button', text: '💌 붙이기' }), more = h('button', { class: 'linkbtn', type: 'button', text: '전체 보기' });
    function paint() {
      clear(list); var arr = data.slice().reverse(); if (!arr.length) list.appendChild(h('div', { class: 'note-sm', text: '아직 응원이 없어요. 첫 응원을 남겨 주세요!' }));
      (full || all ? arr : arr.slice(0, 4)).forEach(function (x) {
        var kids = [h('div', { text: x.text, style: 'white-space:pre-wrap' }), h('small', { text: (x.teacher ? '👩‍🏫 ' : '') + x.from })];
        var lk = h('button', { class: 'cheer-lk', type: 'button', text: '🔗 링크' }); lk.addEventListener('click', function () { var u = location.origin + '/cheer?id=' + encodeURIComponent(x.id); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { st.textContent = '🔗 이 응원만 보는 링크를 복사했어요'; }).catch(function () { prompt('이 링크를 복사하세요', u); }); }); kids.push(lk);
        if (canDel || x.mine) { var d = h('button', { class: 'cheer-del', type: 'button', text: '삭제', 'aria-label': '이 응원 삭제' }); d.addEventListener('click', function () { if (!confirm('이 응원을 지울까요?')) return; api({ op: 'del', id: x.id }).then(function (j) { if (j && j.list) { data = j.list; paint(); } else st.textContent = '⚠ 지우지 못했어요'; }); }); kids.push(d); }
        list.appendChild(h('div', { class: 'cheer-n' + (x.teacher ? ' t' : ''), style: '--h:' + x.hue }, kids));
      });
      more.style.display = !full && arr.length > 4 ? '' : 'none'; more.textContent = all ? '접기' : '전체 보기 (' + arr.length + ')';
    }
    function load() { api().then(function (j) { if (j && j.list) { data = j.list; paint(); } }).catch(function () {}); }
    send.addEventListener('click', function () { var t = tx.value.trim(); if (!t) { st.textContent = '응원 내용을 써 주세요'; return; } send.disabled = true; api({ text: t, from: from.value.trim() }).then(function (j) { send.disabled = false; if (j && j.list) { data = j.list; tx.value = ''; st.textContent = '✅ 칠판 응원 벽에 붙였어요!'; paint(); } else st.textContent = j && j._st === 429 ? '너무 빨라요. 잠시 후 다시 (10분에 5개까지)' : '붙이지 못했어요'; }).catch(function () { send.disabled = false; st.textContent = '연결이 불안정해요'; }); });
    more.addEventListener('click', function () { all = !all; paint(); });
    var c = h('div', { class: 'card cheer-card' }, [head('CHEER', '💌 기말고사 응원'), h('div', { class: 'card-b' }, [h('div', { class: 'note-sm', text: '시험 보는 우리 반에게 응원을! 전자칠판 \'응원\' 벽에 바로 붙어요.' }), from, tx, h('div', { class: 'rc-row' }, [send, more]), st, list])]);
    load(); if (full) { var iv = setInterval(function () { if (!document.body.contains(c)) { clearInterval(iv); return; } if (!document.hidden) load(); }, 12000); }
    return c;
  }
  function renderCheerTab() {   // 학생·교사 모두 보는 '응원' 탭(응원 기간에만 표시)
    var tb = document.getElementById('tab-cheer'), p = document.getElementById('panel-cheer'); if (!tb || !p || !DATA) return;
    var on = cheerInPeriod(); tb.style.display = on ? '' : 'none'; clear(p);
    if (!on) { if (curTab === 'cheer') selectTab('home'); return; }
    var c = cheerCard(true); if (c) p.appendChild(c);
  }
  function jongryeHomeCard() {
    var jr = DATA && DATA.jongrye;
    if (!jr || !(jr.text || (jr.hist && jr.hist.length))) return null;
    var meta = (jr.by ? jr.by + ' · ' : '') + (jr.at ? new Date(jr.at).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }) : '');
    var hist = h('button', { class: 'linkbtn', type: 'button', text: '지난 안내사항 보기 →' });
    hist.addEventListener('click', openJongryeHistory);
    return h('div', { class: 'card jr-card' }, [head('JONGRYE', '📣 오늘의 조회/종례 안내'), h('div', { class: 'card-b' }, [
      jrEntriesBlock(jr),
      meta ? h('div', { class: 'jr-meta', text: '작성: ' + meta }) : null,
      hist
    ])]);
  }
  function jongryeMoreCard() {
    var jr = DATA && DATA.jongrye;
    var btn = h('button', { class: 'btn out', type: 'button', text: '📜 지난 조회/종례 안내 보기 (최근 30일)' });
    btn.addEventListener('click', openJongryeHistory);
    var preview = jr && (jr.text || (jr.hist && jr.hist.length)) ? jrEntriesBlock(jr) : h('div', { class: 'note-sm', text: '오늘 등록된 조회/종례 안내사항이 아직 없어요. 지난 기록을 확인할 수 있어요.' });
    return h('div', { class: 'card' }, [head('JONGRYE', '📣 조회/종례 안내사항'), h('div', { class: 'card-b' }, [preview, btn])]);
  }
  function jongryeAdminCard() {
    var ta = h('textarea', { class: 'field jr-ta', rows: '4', maxlength: '800', placeholder: '오늘의 조회/종례 안내사항을 입력하세요.\n입력하는 대로 교실 전자칠판 조회/종례 화면에 실시간 반영돼요!' });
    ta.value = (DATA && DATA.jongrye && DATA.jongrye.text) || '';
    var status = h('div', { class: 'note-sm jr-st', text: ta.value ? '✅ 현재 칠판에 반영됨' : '입력하면 0.35초 후 자동으로 전자칠판에 반영돼요' });
    var showBtn = h('button', { class: 'btn out', type: 'button', text: '📣 칠판 조회/종례 화면 띄우기' });
    var clrBtn = h('button', { class: 'linkbtn', type: 'button', text: '내용 비우기' });
    var histBtn = h('button', { class: 'linkbtn', type: 'button', text: '지난 안내사항 보기 →' });
    var tmr = null, lastSent = ta.value, busy = false;
    function sendNow(text) {
      if (busy) return;
      busy = true;
      status.textContent = '📡 칠판에 반영 중…';
      jongryeApi({ text: text }).then(function (j) {
        busy = false;
        if (j && j.ok) {
          DATA.jongrye = j.rec || null;
          lastSent = text;
          if (ta.value !== lastSent) { sendNow(ta.value); return; }
          var hm = new Date().toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
          status.textContent = text.trim() ? '✅ 칠판에 실시간 반영됨 (' + hm + ')' : '🧹 안내사항을 비웠어요';
        } else status.textContent = '⚠ 반영하지 못했어요. 다시 시도해 주세요';
      }).catch(function () { busy = false; status.textContent = '⚠ 연결 확인 중…'; });
    }
    ta.addEventListener('input', function () {
      status.textContent = '✍ 입력 중…';
      if (!tmr) {
        tmr = setTimeout(function () { tmr = null; if (ta.value !== lastSent) sendNow(ta.value); }, 300);
      }
    });
    showBtn.addEventListener('click', function () {
      var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
      fetch('/api/kiosk/cmd', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ cmd: 'mode', args: { m: 'jongrye' } }) })
        .then(function (r) { return r.json(); }).then(function (j) { status.textContent = j.ok ? '📣 전자칠판을 조회/종례 화면으로 전환했어요' : '⚠ 전환하지 못했어요'; }).catch(function () {});
    });
    clrBtn.addEventListener('click', function () { if (ta.value && confirm('오늘의 조회/종례 안내사항을 지울까요?')) { clearTimeout(tmr); ta.value = ''; sendNow(''); } });
    histBtn.addEventListener('click', openJongryeHistory);
    jongryeApi(null, '?days=1').then(function (j) {
      if (j && j.logs) {
        var r = j.logs[j.today]; DATA.jongrye = r || null;
        if (document.activeElement !== ta) { ta.value = (r && r.text) || ''; lastSent = ta.value; if (r && r.text) status.textContent = '✅ 현재 칠판에 반영됨'; }
      }
    }).catch(function () {});
    return h('div', { class: 'card' }, [head('JONGRYE LIVE', '📣 오늘의 조회/종례 안내사항 (실시간 칠판 연동)'), h('div', { class: 'card-b' }, [ta, status, h('div', { class: 'jr-btns' }, [showBtn, clrBtn, histBtn])])]);
  }

  // 전자칠판 리모컨: 관리자·교사 폰에서 교실 전자칠판을 원격으로 조작
  function remoteCard() {
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    function kapi(path, body) { return fetch('/api/kiosk/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); }); }
    var status = h('div', { class: 'rc-status', text: '전자칠판 연결 확인 중…' }), body = h('div', { class: 'card-b' }), box = h('div', { class: 'card rc-card' }, [head('REMOTE', '🎛 전자칠판 리모컨'), body]), live = h('div', { class: 'rc-live' });
    var toast = h('div', { class: 'note-sm', text: '' });
    function send(cmd, args, label) { return kapi('cmd', { cmd: cmd, args: args || {} }).then(function (j) { toast.textContent = j.ok ? '✅ ' + (label || '보냈어요') + ' (전자칠판에 2~3초 안에 반영)' : '⚠ 보내지 못했어요'; setTimeout(refresh, 3500); return j; }); }
    function btn(label, fn, cls) { var b = h('button', { class: 'btn out rc-b' + (cls ? ' ' + cls : ''), type: 'button', text: label }); b.addEventListener('click', fn); return b; }
    function sec(title, kids) { return h('div', { class: 'rc-sec' }, [h('b', { text: title }), h('div', { class: 'rc-row' }, kids)]); }
    var MODES = [['today', '🏠 오늘'], ['clean', '🧹 청소'], ['jongrye', '🌅 조회', 'jo'], ['jongrye', '📣 종례', 'jong'], ['study', '📖 자습'], ['vote', '📊 투표'], ['alert', '🔔 알림'], ['dday', '⏳ 디데이'], ['seat', '🪑 자리'], ['pick', '🎲 뽑기'], ['group', '👥 모둠'], ['board', '💬 의견 보드'], ['game', '🎮 미니게임']], modeBtns = {};
    var curLocked = false, curBlack = false;
    var gameWarn = h('div', { class: 'rc-warn', style: 'display:none' });
    var lockBtn = btn('🔒 터치 잠금', function () { send('lock', { on: !curLocked }, curLocked ? '잠금 해제' : '화면 잠금'); });
    var blackBtn = btn('⬛ 화면 가리기', function () { send('blackout', { on: !curBlack }, curBlack ? '화면 켜기' : '화면 가리기'); });
    body.appendChild(status);
    body.appendChild(gameWarn);
    body.appendChild(sec('⚡ 즉시 원격 통제', [
      btn('🛑 게임·팝업 강제 종료', function () { send('exitall', {}, '강제 종료'); }, 'rc-danger'),
      btn('🏠 칠판 앱으로 복귀', function () { send('wake', {}, '칠판 앱 불러오기'); send('exitall', {}, '복귀 완료'); }),
      lockBtn,
      blackBtn,
      btn('🌙 다크', function () { send('theme', { theme: 'dark' }, '다크 모드'); }),
      btn('☀ 라이트', function () { send('theme', { theme: 'light' }, '라이트 모드'); })
    ]));
    body.appendChild(sec('화면 전환', MODES.map(function (m) { var b = btn(m[1], function () { send('mode', { m: m[0], view: m[2] }, m[1] + ' 화면'); }); modeBtns[m[0] + (m[2] || '')] = b; return b; }).concat([btn('👻 괴담', function () { send('mode', { m: 'game', g: 'ghost' }, '괴담 화면'); })])));
    body.appendChild(sec('자리 바꾸기', [btn('🔀 자리 섞기', function () { send('seat', { action: 'shuffle' }, '자리 섞기'); }), btn('↺ 처음 배치', function () { send('seat', { action: 'reset' }, '처음 배치'); }), btn('🔢 번호순', function () { send('seat', { action: 'num' }, '번호순'); })]));
    var gn = h('input', { type: 'number', class: 'rc-in', min: '2', max: '10', value: '6', inputmode: 'numeric' });
    body.appendChild(sec('발표자 · 모둠', [btn('🎲 발표자 뽑기', function () { send('pick', { action: 'go' }, '발표자 뽑기'); }), btn('처음부터', function () { send('pick', { action: 'reset' }, '뽑기 초기화'); }), gn, h('span', { text: '모둠' }), btn('🔀 모둠 섞기', function () { send('group', { n: +gn.value || 6 }, '모둠 나누기'); })]));
    var msg = h('input', { type: 'text', class: 'rc-in wide', maxlength: '120', placeholder: '전자칠판에 크게 띄울 공지 (예: 조용히 해주세요)' });
    body.appendChild(sec('공지 띄우기', [msg, btn('📢 띄우기', function () { if (msg.value.trim()) send('banner', { text: msg.value.trim() }, '공지 띄움'); }), btn('✕ 내리기', function () { send('banner', { text: '' }, '공지 내림'); })]));
    var photoId = '', photoPrev = h('div', { class: 'note-sm', text: '' }), photoIn = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    function clearPhoto() { photoId = ''; photoPrev.textContent = ''; photoIn.value = ''; }
    photoIn.addEventListener('change', function () {   // 사진을 작게 줄여(가로 1280px, JPEG) 올린 뒤, 다음에 보내는 방송·알림에 붙임
      var f = photoIn.files && photoIn.files[0]; if (!f) return; photoPrev.textContent = '📷 사진 올리는 중…'; var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () { var sc = Math.min(1, 1280 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        fetch('/api/annimg', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ data: cv.toDataURL('image/jpeg', 0.72) }) }).then(function (r) { return r.json(); }).then(function (j) { if (j.id) { photoId = j.id; photoPrev.textContent = ''; var th = h('img', { src: cv.toDataURL('image/jpeg', 0.4), style: 'max-height:5em; border-radius:.5em; vertical-align:middle' }), x = h('button', { class: 'linkbtn', type: 'button', text: '✕ 사진 빼기' }); x.addEventListener('click', clearPhoto); photoPrev.appendChild(document.createTextNode('📷 첨부됨 ')); photoPrev.appendChild(th); photoPrev.appendChild(x); } else { photoPrev.textContent = '⚠ 사진을 올리지 못했어요'; } }).catch(function () { photoPrev.textContent = '⚠ 사진을 올리지 못했어요'; }); };
      img.onerror = function () { photoPrev.textContent = '⚠ 사진을 읽지 못했어요'; }; img.src = u;
    });
    body.appendChild(sec('📷 사진 공지 (아래 긴급 방송·알림 방송에 붙여서 보내요)', [btn('📷 사진 고르기', function () { photoIn.click(); }), photoIn, photoPrev]));
    var annMsg = h('textarea', { class: 'rc-in wide', rows: '2', maxlength: '300', placeholder: '전자칠판 전체 화면에 크게 띄울 방송 (예: 지금 소방 훈련을 시작합니다. 복도로 이동하세요)' }), annSecs = h('select', { class: 'rc-in' }, [h('option', { value: '0', text: '확인 누를 때까지' }), h('option', { value: '30', text: '30초 뒤 닫힘' }), h('option', { value: '120', text: '2분 뒤 닫힘' })]), annSt = h('div', { class: 'note-sm', text: '' });
    body.appendChild(sec('📢 긴급 방송 (전체 화면)', [annMsg, annSecs, btn('📢 방송하기', function () { var t = annMsg.value.trim() || (photoId ? '📷 사진 공지' : ''); if (!t) { toast.textContent = '방송 내용을 써 주세요'; return; } if (!confirm('전자칠판에 전체 화면으로 방송할까요?\n\n' + t)) return; send('announce', { text: t, secs: parseInt(annSecs.value, 10) || 0, ttl: 30, img: photoId }, '방송을 보냈어요 — 칠판이 꺼져 있어도 켜지면 30분 안에 표시돼요').then(function () { annMsg.value = ''; clearPhoto(); }); }, 'rc-on'), btn('✕ 방송 내리기', function () { send('annclear', {}, '방송을 내렸어요'); })]));
    var apkSt = h('div', { class: 'note-sm', text: '' }); body.appendChild(apkSt);
    body.appendChild(annSt);
    var ntcMsg = h('input', { type: 'text', class: 'rc-in wide', maxlength: '300', placeholder: '위쪽 노란 띠로 흘려 보낼 알림 (예: 5교시 전에 체육복으로 갈아입으세요)' }), ntcSecs = h('select', { class: 'rc-in' }, [h('option', { value: '60', text: '1분' }), h('option', { value: '120', selected: 'selected', text: '2분' }), h('option', { value: '180', text: '3분' })]), ntcTts = h('input', { type: 'checkbox', checked: 'checked' }), ntcSt = h('div', { class: 'note-sm', text: '' });
    body.appendChild(sec('🔔 알림 방송 (노란 띠 + 한 번 읽어 주기)', [ntcMsg, ntcSecs, h('label', { class: 'rc-chk' }, [ntcTts, h('span', { text: ' 읽어 주기' })]), btn('🔔 알림 보내기', function () { var t = ntcMsg.value.trim() || (photoId ? '📷 사진 공지' : ''); if (!t) { toast.textContent = '알림 내용을 써 주세요'; return; } send('notice', { text: t, secs: parseInt(ntcSecs.value, 10) || 120, tts: ntcTts.checked, img: photoId }, '알림 방송을 보냈어요').then(function () { ntcMsg.value = ''; clearPhoto(); }); }, 'rc-on'), btn('✕ 알림 내리기', function () { send('ntcclear', {}, '알림을 내렸어요'); })]));
    body.appendChild(ntcSt);
    // ---- 자주 쓰는 방송 문구 템플릿(이 기기에 저장): 눌러서 긴급·알림 입력칸에 채움 ----
    var TPL_KEY = 'bc_tpl26', TPL_DEF = ['5교시 전에 체육복으로 갈아입으세요', '복도에서는 조용히 이동해 주세요', '청소 시간입니다. 맡은 구역을 정리해요', '종례합니다. 자리에 앉아 주세요'], tplLast = ntcMsg, tplBox = h('div', { class: 'tpl-box' });
    function tplLoad() { try { var v = JSON.parse(localStorage.getItem(TPL_KEY) || 'null'); if (Array.isArray(v)) return v.filter(function (t) { return typeof t === 'string' && t; }).slice(0, 20); } catch (e) {} return TPL_DEF.slice(); }
    function tplSave(v) { try { localStorage.setItem(TPL_KEY, JSON.stringify(v.slice(0, 20))); } catch (e) {} }
    [annMsg, ntcMsg].forEach(function (f) { f.addEventListener('focus', function () { tplLast = f; }); });
    function tplPaint() {
      clear(tplBox); tplLoad().forEach(function (t, i) {
        var chip = h('span', { class: 'tpl-chip' }, [h('button', { type: 'button', class: 'tpl-use', text: t.length > 22 ? t.slice(0, 22) + '…' : t, title: t }), h('button', { type: 'button', class: 'tpl-x', text: '✕', 'aria-label': '템플릿 삭제' })]);
        chip.firstChild.addEventListener('click', function () { tplLast.value = t; try { tplLast.focus(); } catch (e) {} });
        chip.lastChild.addEventListener('click', function () { var v = tplLoad(); v.splice(i, 1); tplSave(v); tplPaint(); });
        tplBox.appendChild(chip);
      });
      var add = h('button', { type: 'button', class: 'linkbtn', text: '💾 지금 쓴 문구를 템플릿으로 저장' });
      add.addEventListener('click', function () { var t = (tplLast.value || '').trim(); if (!t) { toast.textContent = '저장할 문구를 먼저 써 주세요'; return; } var v = tplLoad(); if (v.indexOf(t) < 0) v.unshift(t); tplSave(v); tplPaint(); toast.textContent = '✅ 템플릿으로 저장했어요'; });
      tplBox.appendChild(add);
    }
    tplPaint(); body.appendChild(h('div', { class: 'note-sm', text: '📝 자주 쓰는 문구 (눌러서 위 입력칸에 채워요)' })); body.appendChild(tplBox);
    var ddName = h('input', { type: 'text', class: 'rc-in wide', maxlength: '20', placeholder: '디데이 이름 (예: 수학여행)' }), ddDate = h('input', { type: 'date', class: 'rc-in' }), ddList = h('div', { class: 'rc-out' });
    function ddFetch(b) { return fetch('/api/dday', { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined, cache: 'no-store' }).then(function (r) { return r.json(); }); }
    function ddPaint(list) { clear(ddList); if (!list.length) { ddList.appendChild(h('div', { class: 'note-sm', text: '직접 추가한 디데이가 없어요' })); return; } list.forEach(function (c) { var d = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' }); d.addEventListener('click', function () { ddFetch({ op: 'del', id: c.id }).then(function (j) { if (j.list) ddPaint(j.list); }); }); ddList.appendChild(h('div', { class: 'rc-orow' }, [h('span', { text: (c.emoji ? c.emoji + ' ' : '') + c.label + ' · ' + c.date }), d])); }); }
    body.appendChild(sec('⏳ 디데이 추가 (전자칠판 디데이 탭에 표시)', [ddName, ddDate, btn('＋ 추가', function () { if (!ddName.value.trim() || !ddDate.value) { toast.textContent = '이름과 날짜를 입력해 주세요'; return; } ddFetch({ label: ddName.value.trim(), date: ddDate.value, emoji: '🎓' }).then(function (j) { if (j.list) { ddPaint(j.list); ddName.value = ''; toast.textContent = '✅ 디데이를 추가했어요'; } else toast.textContent = '⚠ 추가하지 못했어요'; }); }, 'rc-on')]));
    body.appendChild(ddList); ddFetch().then(function (j) { ddPaint(j.list || []); }).catch(function () {});
    var hlist = h('div', { class: 'rc-out' });
    function paintHistList(list) { clear(hlist); if (!list.length) { hlist.appendChild(h('div', { class: 'note-sm', text: '아직 보낸 방송이 없어요' })); return; } list.slice(0, 15).forEach(function (x) { var d = new Date(x.at + 9 * 3600e3), tm = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); var full = false, tx = h('span', { text: (x.type === 'ann' ? '🚨 ' : '🔔 ') + x.text.slice(0, 60) + (x.text.length > 60 ? '… (눌러서 전체 보기)' : '') + ' · ' + tm, style: 'cursor:pointer; flex:1' }), bd = h('b', { text: x.seenAt ? '칠판 표시됨 ✓' : '⏳ 칠판 미확인', style: 'white-space:nowrap; font-size:.85em; padding:.15em .6em; border-radius:99px; background:' + (x.seenAt ? 'rgba(52,199,89,.18); color:#1c8a3d' : 'rgba(255,159,10,.2); color:#b26a00') });
        tx.addEventListener('click', function () { full = !full; tx.textContent = (x.type === 'ann' ? '🚨 ' : '🔔 ') + (full ? x.text : x.text.slice(0, 60) + (x.text.length > 60 ? '… (눌러서 전체 보기)' : '')) + ' · ' + tm + (x.by ? ' · ' + x.by : ''); });
        hlist.appendChild(h('div', { class: 'rc-orow' }, [tx, bd])); }); }
    function loadHist() { kapi('hist').then(function (j) { if (j && j.list) paintHistList(j.list); }).catch(function () {}); }
    body.appendChild(h('b', { class: 'rc-h', text: '📜 방송 기록 (최근)' })); body.appendChild(hlist); loadHist();
    var histIv = setInterval(function () { if (!document.body.contains(box)) { clearInterval(histIv); return; } if (!document.hidden) loadHist(); }, 10000);
    body.appendChild(sec('📲 칠판 앱 설치·업데이트', [h('a', { class: 'btn out rc-b', href: '/app', text: '⬇ 칠판 앱(APK) 받기 / 업데이트', style: 'text-decoration:none; display:inline-block' }), h('span', { class: 'note-sm', text: '칠판의 크롬에서 ' + location.host + '/app 을 열어도 돼요' })]));
    var pkgIn = h('input', { type: 'text', class: 'rc-in wide', maxlength: '100', placeholder: '다른 앱 패키지 이름 (예: com.kakao.talk)' });
    function launchApp(pkg, label) { send('launch', { pkg: pkg }, label + ' 켜기 요청을 보냈어요 (칠판 앱이 켜져 있어야 해요)'); }
    body.appendChild(sec('📱 칠판에서 앱 켜기', [btn('🏠 칠판 화면(우리 앱)', function () { launchApp('kr.class26.board', '칠판 화면'); }), btn('▶ 유튜브', function () { launchApp('com.google.android.youtube', '유튜브'); }), btn('🌐 크롬', function () { launchApp('com.android.chrome', '크롬'); }), btn('⚙ 설정', function () { launchApp('com.android.settings', '설정'); }), pkgIn, btn('켜기', function () { var v = pkgIn.value.trim(); if (!/^[A-Za-z0-9_.]{3,100}$/.test(v)) { toast.textContent = '패키지 이름을 확인해 주세요'; return; } launchApp(v, v); })]));
    body.appendChild(h('div', { class: 'note-sm', text: '칠판에 우리 앱(APK) 최신 버전이 깔려 있어야 해요. 자동으로 안 열리면 칠판 화면에 뜬 "앱 열기" 알림을 눌러 주세요.' }));
    var volLbl = h('span', { class: 'note-sm', text: '현재 볼륨: —' });
    body.appendChild(sec('🔊 칠판 볼륨 조절', [btn('🔇 음소거/해제', function () { send('vol', { act: 'mute' }, '볼륨 음소거/해제'); }), btn('🔉 -', function () { send('vol', { act: 'down' }, '볼륨 내림'); }), btn('🔊 +', function () { send('vol', { act: 'up' }, '볼륨 올림'); }), btn('50%', function () { send('vol', { act: 'set', pct: 50 }, '볼륨 50%'); }), btn('100%', function () { send('vol', { act: 'set', pct: 100 }, '볼륨 100%'); }), volLbl]));
    var vQ = h('input', { type: 'text', class: 'rc-in wide', maxlength: '120', placeholder: '투표 질문 (예: 오늘 간식은?)' }), vOpts = h('input', { type: 'text', class: 'rc-in wide', maxlength: '180', placeholder: '선택지 쉼표로 구분 (예: 피자, 치킨, 떡볶이)' });
    function vApi(b) { return fetch('/api/vote', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
    body.appendChild(sec('📊 실시간 퀵 투표', [
      vQ, vOpts,
      btn('⭕/❌ OX', function () { vOpts.value = 'O, X'; }),
      btn('👍 찬성/반대', function () { vOpts.value = '찬성, 반대'; }),
      btn('📊 투표 시작', function () {
        var q = vQ.value.trim(), opts = vOpts.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        if (!q || opts.length < 2) { toast.textContent = '질문과 선택지 2개 이상을 써 주세요'; return; }
        vApi({ action: 'start', q: q, opts: opts }).then(function (j) { if (j.ok) { toast.textContent = '✅ 투표를 시작했어요!'; send('mode', { m: 'vote' }, '투표 화면'); } else toast.textContent = '⚠ 시작하지 못했어요'; });
      }, 'rc-on'),
      btn('🔒 마감', function () { vApi({ action: 'close' }).then(function (j) { if (j.ok) toast.textContent = '🔒 투표를 마감했어요'; }); }),
      btn('✕ 종료', function () { vApi({ action: 'clear' }).then(function (j) { if (j.ok) toast.textContent = '투표를 종료했어요'; }); })
    ]));
    var tMin = h('input', { type: 'number', class: 'rc-in', min: '1', max: '120', value: '5', inputmode: 'numeric' }), tLbl = h('input', { type: 'text', class: 'rc-in', maxlength: '20', placeholder: '이름 (예: 모둠 활동)' });
    body.appendChild(sec('⏱ 원격 타이머', [
      btn('1분', function () { send('timer', { secs: 60, label: tLbl.value.trim() || '1분 타이머' }, '1분 타이머'); }),
      btn('3분', function () { send('timer', { secs: 180, label: tLbl.value.trim() || '3분 타이머' }, '3분 타이머'); }),
      btn('5분', function () { send('timer', { secs: 300, label: tLbl.value.trim() || '5분 타이머' }, '5분 타이머'); }),
      btn('10분', function () { send('timer', { secs: 600, label: tLbl.value.trim() || '10분 타이머' }, '10분 타이머'); }),
      tMin, tLbl,
      btn('▶ 시작', function () { var m = Math.max(1, Math.min(120, parseInt(tMin.value, 10) || 5)); send('timer', { secs: m * 60, label: tLbl.value.trim() || (m + '분 타이머') }, m + '분 타이머'); }, 'rc-on'),
      btn('✕ 닫기', function () { send('timer', { secs: 0 }, '타이머 닫기'); })
    ]));
    var ttsIn = h('textarea', { class: 'rc-in wide', rows: '4', maxlength: '3000', placeholder: '칠판 스피커로 읽을 긴 안내문이나 공지를 입력하세요 (최대 3,000자 · 다른 앱 위에서도 작동)' });
    var ttsCnt = h('span', { class: 'note-sm', text: '0 / 3,000자' });
    ttsIn.addEventListener('input', function () { ttsCnt.textContent = ttsIn.value.length + ' / 3,000자'; });
    var ttsRate = h('select', { class: 'rc-in' }, [h('option', { value: '0.8', text: '천천히 (0.8×)' }), h('option', { value: '1.0', selected: 'selected', text: '보통 (1.0×)' }), h('option', { value: '1.2', text: '빠르게 (1.2×)' })]);
    body.appendChild(sec('🗣 칠판으로 말하기 (TTS · 장문 지원)', [
      ttsIn, ttsRate, ttsCnt,
      btn('🗣 읽어 주기', function () { var t = ttsIn.value.trim(); if (!t) return; send('tts', { text: t, rate: parseFloat(ttsRate.value) || 1.0 }, '음성 읽기 (' + t.length + '자)'); }, 'rc-on'),
      btn('🔇 말하기 중지', function () { send('ttsstop', {}, '말하기 중지'); })
    ]));
    body.appendChild(sec('기타', [btn('🔔 딩동', function () { send('chime', {}, '딩동'); }), btn('🔄 화면 새로고침', function () { if (confirm('전자칠판 화면을 새로고침할까요?')) send('reload', {}, '새로고침'); })]));
    var outBox = h('div', { class: 'rc-out' }), outSel = h('select', { class: 'rc-in wide' }), outWhy = h('input', { type: 'text', class: 'rc-in wide', maxlength: '25', placeholder: '자세한 내용 (선택)' }), outRs = h('select', { class: 'rc-in wide' }, [h('option', { value: '📖 밖에서 공부', text: '📖 밖에서 공부' }), h('option', { value: '기타', text: '기타' })]), outList = [];
    function oapi(b) { return fetch('/api/out', { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json(); }); }
    function paintOut() { clear(outBox); var now = outList.filter(function (e) { return !e.back; }); if (!now.length) outBox.appendChild(h('div', { class: 'note-sm', text: '지금 자리를 비운 사람이 없어요' })); now.forEach(function (e) { var r = h('div', { class: 'rc-orow' }, [h('span', { text: e.name + ' · ' + e.reason }), btn('돌아옴', function () { oapi({ op: 'back', id: e.id }).then(function (j) { if (j.list) { outList = j.list; paintOut(); send('outsync', {}, e.name + ' 돌아옴'); } }); })]); outBox.appendChild(r); }); }
    function loadOut() { oapi().then(function (j) { outList = (j.logs && j.logs[j.today]) || []; paintOut(); }).catch(function () {}); }
    outSel.appendChild(h('option', { value: '', text: '이름 선택' })); 
    fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { (j.students || []).forEach(function (st) { outSel.appendChild(h('option', { value: st.name, text: st.n + ' ' + st.name })); }); }).catch(function () {});
    body.appendChild(h('div', { class: 'rc-sec' }, [h('b', { text: '자습 중 교실 이탈' }), h('div', { class: 'rc-row' }, [outSel, outRs, outWhy, btn('🚪 이탈 등록', function () { if (!outSel.value) { toast.textContent = '이름을 선택해 주세요'; return; } oapi({ op: 'out', name: outSel.value, reason: outRs.value + (outWhy.value.trim() ? ' · ' + outWhy.value.trim() : '') }).then(function (j) { if (j.list) { outList = j.list; outWhy.value = ''; paintOut(); send('outsync', {}, '이탈 등록'); } else toast.textContent = j.error === 'already' ? '이미 나가 있는 사람이에요' : '⚠ 등록하지 못했어요'; }); })]), outBox]));
    var cleanBox = h('div', { class: 'rc-clean' }); body.appendChild(h('div', { class: 'rc-sec' }, [h('b', { text: '청소 체크 (오늘)' }), cleanBox]));
    body.appendChild(toast); body.appendChild(h('b', { class: 'rc-h', text: '전자칠판 현재 화면' })); body.appendChild(live);
    var C = DATA.clean, names = []; if (C && C.zones) C.zones.forEach(function (z) { (z.rows || []).forEach(function (r) { (r.who || []).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); }); });
    var done = {}, lastCleanSig = '', lastLiveSig = '';
    function paintClean() {
      var sig = JSON.stringify(done); if (sig === lastCleanSig) return; lastCleanSig = sig;
      clear(cleanBox); if (!names.length) { cleanBox.appendChild(h('div', { class: 'empty', text: '이번 달 청소표가 없어요' })); return; } names.forEach(function (n) { var b = btn((done[n] ? '✓ ' : '') + n, function () { var d = !done[n]; fetch('/api/clean', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ name: n, done: d }) }).then(function (r) { return r.json(); }).then(function (j) { if (j.log) { done = j.log; paintClean(); send('cleansync', {}, n + (d ? ' 체크' : ' 체크 취소')); } }); }, done[n] ? 'rc-on' : ''); cleanBox.appendChild(b); });
    }
    function loadClean() { fetch('/api/clean?days=1', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { done = (j.logs && j.logs[j.today]) || {}; paintClean(); }).catch(function () {}); }
    function paintLive(st) {
      var sig = st ? JSON.stringify({ m: st.mode, g: st.activeGame, b: st.boardOpen, l: st.locked, k: st.blackout, a: st.alert, p: st.pick, gr: st.group, s: st.seat }) : 'off';
      if (sig === lastLiveSig) return; lastLiveSig = sig;
      clear(live);
      if (!st) { gameWarn.style.display = 'none'; curLocked = false; curBlack = false; lockBtn.textContent = '🔒 터치 잠금'; blackBtn.textContent = '⬛ 화면 가리기'; return; }
      curLocked = !!st.locked; curBlack = !!st.blackout;
      lockBtn.textContent = curLocked ? '🔓 잠금 해제' : '🔒 터치 잠금'; lockBtn.classList.toggle('rc-on', curLocked);
      blackBtn.textContent = curBlack ? '☀ 화면 켜기' : '⬛ 화면 가리기'; blackBtn.classList.toggle('rc-on', curBlack);
      var running = st.activeGame || (st.boardOpen ? '의견 보드' : '');
      if (running) {
        clear(gameWarn); gameWarn.style.display = '';
        gameWarn.appendChild(h('span', { text: '🎮 지금 칠판에서 실행 중: ' + running }));
        gameWarn.appendChild(btn('🛑 즉시 강제 종료', function () { send('exitall', {}, running + ' 강제 종료'); }, 'rc-danger'));
      } else gameWarn.style.display = 'none';
      Object.keys(modeBtns).forEach(function (k) { modeBtns[k].classList.toggle('rc-on', k.indexOf(st.mode) === 0); });
      live.appendChild(h('div', { text: '화면: ' + ((MODES.filter(function (m) { return m[0] === st.mode; })[0] || ['', st.mode])[1]) + (running ? ' · 실행 중: ' + running : '') + (st.locked ? ' · 🔒 잠김' : '') + (st.blackout ? ' · ⬛ 가려짐' : '') + (st.alert ? ' · 공지 표시 중: ' + st.alert : '') }));
      if (st.pick) live.appendChild(h('div', { text: '🎲 ' + (st.pick.now ? '방금 뽑힌 사람: ' + st.pick.now : '아직 안 뽑았어요') + (st.pick.picked.length ? ' · 지금까지: ' + st.pick.picked.join(', ') : '') }));
      if (st.group && st.group.groups.length) st.group.groups.forEach(function (g, i) { live.appendChild(h('div', { class: 'rc-g', text: (i + 1) + '모둠: ' + g.join(', ') })); });
      if (st.seat && st.seat.seats) { var rows = []; st.seat.seats.forEach(function (col, ci) { col.forEach(function (r, ri) { rows[ri] = rows[ri] || []; rows[ri][ci] = r.filter(Boolean).join(' · '); }); }); live.appendChild(h('div', { class: 'rc-seat' }, rows.map(function (r) { return h('div', { text: r.map(function (x) { return x || '—'; }).join('  |  ') }); }))); }
    }
    function refresh() {
      if (!document.body.contains(box)) { clearInterval(iv); return; }
      if (document.hidden) return;
      kapi('state').then(function (j) { if (j.error) { status.textContent = '권한이 없어요'; return; } apkSt.textContent = !j.apk ? '📱 칠판 앱(APK): 연결 안 됨 (앱이 꺼졌거나 옛 버전이에요)' : '📱 칠판 앱(APK) 연결됨' + (j.apk.v ? ' (v' + j.apk.v + ')' : '') + ' · 다른 앱 위에 띄우기 ' + (j.apk.ov ? '✅' : '❌ (칠판에서 설정 필요 → 다른 앱이 떠 있을 땐 "앱 켜기"가 알림으로만 와요)') + (j.apk.fsi ? '' : ' · 전체화면 알림 ❌') + (j.apk.ovErr ? ' · ⚠ 오버레이 오류: ' + j.apk.ovErr : '');
      volLbl.textContent = (j.apk && typeof j.apk.vol === 'number' && j.apk.vol >= 0) ? ('현재 볼륨: ' + j.apk.vol + '%') : '현재 볼륨: —';
      var annOk = j.ann && ((j.state && j.state.annSeen === j.ann.id) || (j.apk && j.apk.annSeen === j.ann.id));
      annSt.textContent = j.ann ? (annOk ? '📢 최근 방송: 칠판에 표시됨 ✓ — ' : '📢 최근 방송: 아직 칠판이 받지 못했어요 (꺼져 있으면 켜질 때 표시돼요) — ') + j.ann.text.slice(0, 40) : '';
      var ntcOk = j.ntc && ((j.state && j.state.ntcSeen === j.ntc.id) || (j.apk && j.apk.ntcSeen === j.ntc.id));
      ntcSt.textContent = j.ntc ? (ntcOk ? '🔔 최근 알림: 칠판에 표시됨 ✓ — ' : '🔔 최근 알림: 아직 칠판이 받지 못했어요 — ') + j.ntc.text.slice(0, 40) : '';
      status.textContent = j.online ? '🟢 전자칠판 연결됨' : '🔴 전자칠판이 꺼져 있거나 연결이 없어요 (전자칠판 계정으로 로그인된 화면이 켜져 있어야 해요)'; status.classList.toggle('off', !j.online); paintLive(j.online ? j.state : null); if (j.online && j.state && j.state.clean) { done = {}; Object.keys(j.state.clean).forEach(function (n) { if (j.state.clean[n]) done[n] = 1; }); paintClean(); } }).catch(function () {});
    }
    var iv = setInterval(refresh, 3500); refresh(); loadClean(); loadOut();
    return box;
  }

  // ---------- 학생 홈: 실시간 1초 퀵 투표 ----------
  function quickVoteCard() {
    if (PREVIEW && PREVIEW.guest) return null;
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    var box = h('div', { class: 'card qv-card' }), body = h('div', { class: 'card-b' });
    box.style.display = 'none';
    box.appendChild(head('QUICK VOTE', '📊 실시간 퀵 투표')); box.appendChild(body);
    var lastQvSig = '';
    function paint(v) {
      var sig = v ? JSON.stringify(v) : 'none';
      if (sig === lastQvSig) return; lastQvSig = sig;
      if (!v) { box.style.display = 'none'; return; }
      box.style.display = '';
      clear(body);
      body.appendChild(h('div', { class: 'qv-q', text: v.q }));
      body.appendChild(h('div', { class: 'note-sm', text: (v.open ? '🟢 투표 진행 중' : '🔒 마감됨') + ' · 총 ' + v.total + '명 참여' }));
      var list = h('div', { class: 'qv-list' });
      v.opts.forEach(function (opt, idx) {
        var cnt = v.counts[idx] || 0, pct = v.total ? Math.round(cnt * 100 / v.total) : 0, mine = v.my === idx;
        var b = h('button', { class: 'qv-opt' + (mine ? ' on' : ''), type: 'button', disabled: !v.open });
        var fill = h('span', { class: 'qv-fill' }); fill.style.width = pct + '%';
        var row = h('span', { class: 'qv-row' }, [h('span', { text: (mine ? '✓ ' : '') + opt }), h('b', { text: cnt + '표 (' + pct + '%)' })]);
        b.appendChild(fill); b.appendChild(row);
        b.addEventListener('click', function () {
          if (!v.open) return;
          fetch('/api/vote', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ action: 'cast', idx: idx }) })
            .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) paint(j.vote); }).catch(function () {});
        });
        list.appendChild(b);
      });
      body.appendChild(list);
    }
    function pull() {
      if (!document.body.contains(box)) { clearInterval(iv); return; }
      if (document.hidden) return;
      fetch('/api/vote', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.ok) paint(j.vote); }).catch(function () {});
    }
    var iv = setInterval(pull, 5000);
    setTimeout(pull, 50);
    return box;
  }

  // 교실 알림 (학생 호출 · 게시 공지 · classroom-alert-cloud 외부 연동)
  function classroomAlertCard() {
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    function capi(path, body) {
      return fetch('/api/ca/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? { authorization: 'Bearer ' + tk() } : { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store'
      }).then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); });
    }
    function syncBoard() {
      fetch('/api/kiosk/cmd', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ cmd: 'casync', args: {} }) }).catch(function () {});
    }
    var body = h('div', { class: 'card-b ca-card' }), box = h('div', { class: 'card' }, [head('CLASSROOM ALERT', '📢 교실 알림 (학생 호출 · 공지)'), body]);
    var infoBan = h('div', { class: 'ca-info-ban' }, [
      h('b', { text: '🔗 기존 교실 알림(classroom-alert) 사이트 통합 안내' }),
      h('span', { text: '박준선 학생이 원래 있던 교실 알림 사이트에 우연히 접속하게 되면서, 기존 사이트에 올라오는 공지·호출도 2-6 알림장(전자칠판)으로 함께 전달되도록 통합했습니다. 아래에서 외부 계정을 연결하면 다른 선생님이 기존 사이트에서 보낸 알림도 바로 뜹니다.' })
    ]);
    var toast = h('div', { class: 'note-sm ca-toast', text: '' });
    var extBox = h('div', { class: 'ca-ext' }), extOpen = false;
    var mode = 'call', photoData = '', state = { calls: [], posts: [], extCalls: [], extPosts: [], ext: { connected: false } };

    var tCall = h('button', { class: 'seg-b', type: 'button', 'aria-pressed': 'true', text: '📣 학생 호출' });
    var tPost = h('button', { class: 'seg-b', type: 'button', 'aria-pressed': 'false', text: '📌 게시 공지' });
    var seg = h('div', { class: 'seg' }, [tCall, tPost]);

    // 학생 호출 폼
    var callWrap = h('div', { class: 'ca-pane' });
    var stuSel = h('select', { class: 'rc-in wide' }, [h('option', { value: '', text: '학생 명단에서 고르기 (선택)' })]);
    var stuIn = h('input', { type: 'text', class: 'rc-in wide', maxlength: '30', placeholder: '학생 이름 직접 입력 (예: 김민수)' });
    stuSel.addEventListener('change', function () { if (stuSel.value) stuIn.value = stuSel.value; });
    fetch('/api/classmates', { headers: { authorization: 'Bearer ' + tk() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      (j.students || []).forEach(function (st) { stuSel.appendChild(h('option', { value: st.name, text: st.n + ' ' + st.name })); });
    }).catch(function () {});
    var placeIn = h('input', { type: 'text', class: 'rc-in wide', maxlength: '30', placeholder: '호출 장소 (예: 교무실, 상담실, 보건실)' });
    var teacherIn = h('input', { type: 'text', class: 'rc-in wide', maxlength: '30', value: (DATA.me && DATA.me.name) || '', placeholder: '선생님 성함' });
    var alsoExt = h('input', { type: 'checkbox' }), alsoExtLbl = h('label', { class: 'ca-chk' }, [alsoExt, h('span', { text: '연결된 classroom-alert-cloud 학급에도 동시 전송' })]);
    alsoExtLbl.hidden = true;
    var callBtn = h('button', { class: 'btn pri', type: 'button', text: '📣 전자칠판에 호출 띄우기' });
    callBtn.addEventListener('click', function () {
      var student = stuIn.value.trim(), place = placeIn.value.trim(), teacher = teacherIn.value.trim() || (DATA.me && DATA.me.name) || '선생님';
      if (!student || !place) { toast.textContent = '⚠ 학생 이름과 호출 장소를 모두 입력하세요'; return; }
      callBtn.disabled = true; toast.textContent = '전송 중…';
      capi('call', { student: student, place: place, teacher: teacher, alsoExternal: alsoExt.checked }).then(function (j) {
        callBtn.disabled = false;
        if (!j._ok) { toast.textContent = '⚠ ' + (j.error || '보내지 못했어요'); return; }
        state = j; stuIn.value = ''; stuSel.value = '';
        toast.textContent = '✅ 전자칠판에 호출을 띄웠어요' + (alsoExt.checked ? (j.extSent ? ' (외부 서버 전송 완료)' : ' (외부 서버 전송 실패)') : '');
        syncBoard(); paintList();
      }).catch(function () { callBtn.disabled = false; toast.textContent = '⚠ 연결 오류'; });
    });
    callWrap.appendChild(h('div', { class: 'rc-row' }, [stuSel, stuIn, placeIn, teacherIn]));
    callWrap.appendChild(alsoExtLbl);
    callWrap.appendChild(h('div', { class: 'ca-actions' }, [callBtn]));

    // 게시 공지 폼
    var postWrap = h('div', { class: 'ca-pane' }); postWrap.hidden = true;
    var pTitle = h('input', { type: 'text', class: 'rc-in wide', maxlength: '80', placeholder: '공지 제목 (예: 5교시 강당 집합 안내)' });
    var pBody = h('textarea', { class: 'rc-in wide ca-ta', maxlength: '1000', placeholder: '자세한 내용 (선택)' });
    var pLink = h('input', { type: 'text', class: 'rc-in wide', maxlength: '300', placeholder: '안내 링크 URL (입력 시 전자칠판에 QR코드 생성)' });
    var pExp = h('select', { class: 'rc-in wide' }, [
      h('option', { value: '3600', text: '1시간 동안 표시' }),
      h('option', { value: '10800', text: '3시간 동안 표시' }),
      h('option', { value: '43200', text: '오늘(12시간) 표시' }),
      h('option', { value: '86400', text: '내일까지(24시간) 표시' }),
      h('option', { value: '604800', text: '일주일 동안 표시' })
    ]);
    var pUrgent = h('input', { type: 'checkbox' }), pSound = h('input', { type: 'checkbox' }); pSound.checked = true;
    var photoIds = [], upBusy = 0, pFile = h('input', { type: 'file', accept: 'image/*', multiple: 'multiple' }), pThumbs = h('div', { class: 'ca-thumbs' }), pClrImg = h('button', { class: 'btn out rc-b', type: 'button', text: '사진 모두 지우기' }), pCnt = h('div', { class: 'note-sm', text: '사진은 한 번에 여러 장 고를 수 있어요 (최대 10장)' });
    pClrImg.hidden = true;
    function paintThumbs() {
      clear(pThumbs); photoIds.forEach(function (p, i) { var w = h('div', { class: 'ca-th' }, [h('img', { src: p.thumb }), h('button', { type: 'button', text: '✕', 'aria-label': '이 사진 빼기' })]); w.querySelector('button').addEventListener('click', function () { photoIds.splice(i, 1); paintThumbs(); }); pThumbs.appendChild(w); });
      pClrImg.hidden = !photoIds.length; pCnt.textContent = photoIds.length ? '📷 ' + photoIds.length + '장 첨부됨 (최대 10장)' + (upBusy ? ' · 올리는 중 ' + upBusy + '장…' : '') : (upBusy ? '📷 올리는 중 ' + upBusy + '장…' : '사진은 한 번에 여러 장 고를 수 있어요 (최대 10장)');
    }
    pClrImg.addEventListener('click', function () { photoIds = []; pFile.value = ''; paintThumbs(); });
    function upOne(f) {   // 사진 한 장을 줄여(가로 1280px JPEG) 서버에 올리고 번호를 받음
      return new Promise(function (res) {
        var u = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
          var sc = Math.min(1, 1280 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
          var data = cv.toDataURL('image/jpeg', 0.78); if (data.length > 880000) data = cv.toDataURL('image/jpeg', 0.55);
          var tc = document.createElement('canvas'); tc.width = 120; tc.height = Math.max(1, Math.round(120 * cv.height / cv.width)); tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height);
          fetch('/api/annimg', { method: 'POST', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: JSON.stringify({ data: data }) }).then(function (r) { return r.json(); }).then(function (j) { res(j.id ? { id: j.id, thumb: tc.toDataURL('image/jpeg', 0.6) } : null); }).catch(function () { res(null); });
        };
        im.onerror = function () { res(null); }; im.src = u;
      });
    }
    pFile.addEventListener('change', function () {
      var files = Array.prototype.slice.call(pFile.files || []); pFile.value = ''; if (!files.length) return;
      var room = 10 - photoIds.length; if (files.length > room) { toast.textContent = '사진은 최대 10장까지예요 (' + room + '장만 올려요)'; files = files.slice(0, Math.max(0, room)); }
      upBusy += files.length; paintThumbs();
      files.reduce(function (pr, f) { return pr.then(function () { return upOne(f).then(function (r) { upBusy--; if (r) photoIds.push(r); else toast.textContent = '⚠ 사진 한 장을 올리지 못했어요'; paintThumbs(); }); }); }, Promise.resolve());
    });
    var postBtn = h('button', { class: 'btn pri', type: 'button', text: '📌 전자칠판에 공지 올리기' });
    postBtn.addEventListener('click', function () {
      var title = pTitle.value.trim(); if (!title) { toast.textContent = '⚠ 공지 제목을 입력하세요'; return; }
      if (upBusy) { toast.textContent = '사진을 올리는 중이에요. 잠시 후 다시 눌러 주세요'; return; } postBtn.disabled = true; toast.textContent = '올리는 중…';
      var expMs = Date.now() + (Number(pExp.value) || 3600) * 1000;
      capi('post', { title: title, body: pBody.value.trim(), link: pLink.value.trim(), urgent: pUrgent.checked, sound: pSound.checked, expires: expMs, photoIds: photoIds.map(function (p) { return p.id; }), author: (DATA.me && DATA.me.name) || '선생님' }).then(function (j) {
        postBtn.disabled = false;
        if (!j._ok) { toast.textContent = '⚠ ' + (j.error || '올리지 못했어요'); return; }
        state = j; pTitle.value = ''; pBody.value = ''; pLink.value = ''; photoIds = []; pFile.value = ''; paintThumbs();
        toast.textContent = '✅ 전자칠판에 공지를 올렸어요'; syncBoard(); paintList();
      }).catch(function () { postBtn.disabled = false; toast.textContent = '⚠ 연결 오류'; });
    });
    postWrap.appendChild(h('div', { class: 'rc-row' }, [pTitle, pBody, pLink, pExp]));
    postWrap.appendChild(h('div', { class: 'ca-opts' }, [
      h('label', { class: 'ca-chk' }, [pUrgent, h('span', { text: '긴급 공지' })]),
      h('label', { class: 'ca-chk' }, [pSound, h('span', { text: '알림음 울리기' })])
    ]));
    postWrap.appendChild(h('div', { class: 'rc-row' }, [pFile, pClrImg])); postWrap.appendChild(pCnt); postWrap.appendChild(pThumbs);
    postWrap.appendChild(h('div', { class: 'ca-actions' }, [postBtn]));

    function setTab(m) {
      mode = m; callWrap.hidden = m !== 'call'; postWrap.hidden = m !== 'post';
      tCall.setAttribute('aria-pressed', m === 'call' ? 'true' : 'false');
      tPost.setAttribute('aria-pressed', m === 'post' ? 'true' : 'false');
    }
    tCall.addEventListener('click', function () { setTab('call'); });
    tPost.addEventListener('click', function () { setTab('post'); });

    var listBox = h('div', { class: 'ca-list' });
    function paintExt() {
      clear(extBox);
      var ex = state.ext || {};
      alsoExtLbl.hidden = !ex.connected;
      if (ex.connected) {
        var row = h('div', { class: 'ca-ext-row' }, [
          h('span', { class: 'ca-ext-st', text: '🟢 외부 classroom-alert 연동: ' + (ex.className || '학급') + ' (' + ex.username + ')' + (ex.error ? ' · ⚠ ' + ex.error : '') })
        ]);
        var sel = h('select', { class: 'rc-in' });
        (ex.classes || []).forEach(function (c) { var op = h('option', { value: String(c.id), text: c.name }); if (c.id === ex.classId) op.selected = true; sel.appendChild(op); });
        sel.addEventListener('change', function () {
          capi('ext', { action: 'class', classId: Number(sel.value) }).then(function (j) { if (j._ok) { state = j; paintExt(); paintList(); syncBoard(); toast.textContent = '✅ 외부 수신 반 변경됨'; } });
        });
        var dis = h('button', { class: 'btn out rc-b', type: 'button', text: '연결 해제' });
        dis.addEventListener('click', function () {
          if (!confirm('외부 classroom-alert-cloud 연동을 해제할까요?')) return;
          capi('ext', { action: 'disconnect' }).then(function (j) { if (j._ok) { state = j; paintExt(); paintList(); syncBoard(); } });
        });
        row.appendChild(sel); row.appendChild(dis); extBox.appendChild(row);
        if (ex.autoLogin) { var al = h('div', { class: 'ca-ext-row' }, [h('span', { class: 'note-sm', text: '🔄 자동 재로그인 켜짐 — 세션이 끊겨도 스스로 다시 로그인해요 (비밀번호는 암호화해서 보관)' }), h('button', { class: 'btn out rc-b', type: 'button', text: '저장된 비밀번호 지우기' })]); al.lastChild.addEventListener('click', function () { if (!confirm('저장된 비밀번호를 지울까요? 이후 세션이 끊기면 다시 연결해야 해요.')) return; capi('ext', { action: 'forget' }).then(function (j) { if (j._ok) { state = j; paintExt(); toast.textContent = '🔓 저장된 비밀번호를 지웠어요'; } }); }); extBox.appendChild(al); }
        else extBox.appendChild(h('div', { class: 'note-sm', text: '자동 재로그인 꺼짐 — 세션이 끊기면 \'연결 해제\' 후 다시 연결해 주세요.' }));
      } else {
        var hdr = h('div', { class: 'ca-ext-row' }, [
          h('span', { class: 'note-sm', text: '외부 classroom-alert-cloud 서버와 연동하면 다른 선생님이 보낸 호출·공지도 2-6 전자칠판에 바로 뜹니다.' }),
          h('button', { class: 'btn out rc-b', type: 'button', text: extOpen ? '접기' : '🔗 외부 서버 연결' })
        ]);
        hdr.lastChild.addEventListener('click', function () { extOpen = !extOpen; paintExt(); });
        extBox.appendChild(hdr);
        if (extOpen) {
          var uIn = h('input', { type: 'text', class: 'rc-in', placeholder: '아이디 (예: 김민수)' });
          var pwIn = h('input', { type: 'password', class: 'rc-in', placeholder: '비밀번호' });
          var remChk = h('input', { type: 'checkbox' }); remChk.checked = true; var remLbl = h('label', { class: 'rc-chk', style: 'display:block; margin:6px 0' }, [remChk, h('span', { text: ' 자동으로 다시 로그인 (세션이 끊겨도 계속 연동 · 비밀번호는 암호화해서 서버에 보관, 언제든 지울 수 있어요)' })]);
          var go = h('button', { class: 'btn pri rc-b', type: 'button', text: '연결하기' });
          go.addEventListener('click', function () {
            go.disabled = true;
            capi('ext', { action: 'connect', username: uIn.value.trim(), password: pwIn.value, remember: remChk.checked }).then(function (j) {
              go.disabled = false;
              if (!j._ok) { toast.textContent = '⚠ ' + (j.error || '연결 실패'); return; }
              state = j; extOpen = false; paintExt(); paintList(); syncBoard(); toast.textContent = '✅ 외부 classroom-alert 서버와 연결됐어요';
            }).catch(function () { go.disabled = false; toast.textContent = '⚠ 연결 오류'; });
          });
          extBox.appendChild(h('div', { class: 'rc-row ca-ext-form' }, [uIn, pwIn, go])); extBox.appendChild(remLbl);
        }
      }
    }
    function paintList() {
      clear(listBox);
      var allCalls = [].concat(state.calls || [], state.extCalls || []);
      var allPosts = [].concat(state.posts || [], state.extPosts || []);
      if (!allCalls.length && !allPosts.length) { listBox.appendChild(h('div', { class: 'note-sm', text: '최근 보낸 호출이나 게시 공지가 없어요' })); return; }
      allPosts.forEach(function (p) {
        var r = h('div', { class: 'rc-orow ca-item' });
        r.appendChild(h('span', { text: (p.urgent ? '🚨 [긴급 공지] ' : '📌 [공지] ') + p.title + (p.ext ? ' (외부)' : '') }));
        if (!p.ext) {
          var del = h('button', { class: 'btn out rc-b', type: 'button', text: '내리기' });
          del.addEventListener('click', function () { capi('post', { action: 'remove', id: p.id }).then(function (j) { if (j._ok) { state = j; paintList(); syncBoard(); } }); });
          r.appendChild(del);
        }
        listBox.appendChild(r);
      });
      allCalls.slice(0, 10).forEach(function (c) {
        var st = c.cancelled ? '취소됨' : c.acked ? '칠판 확인함' : c.ext ? '외부 수신' : '전송됨';
        var r = h('div', { class: 'rc-orow ca-item' });
        r.appendChild(h('span', { text: '📣 ' + c.body.replace(/\n/g, ' ') + ' · [' + st + ']' }));
        if (!c.ext && !c.cancelled && !c.acked) {
          var can = h('button', { class: 'btn out rc-b', type: 'button', text: '취소' });
          can.addEventListener('click', function () { capi('call', { action: 'cancel', id: c.id }).then(function (j) { if (j._ok) { state = j; paintList(); syncBoard(); } }); });
          r.appendChild(can);
        }
        listBox.appendChild(r);
      });
    }
    var caFirst = true;
    function loadCA() {
      if (!caFirst && !document.body.contains(box)) { clearInterval(caIv); return; }   // 처음 한 번은 카드가 화면에 붙기 전이라도 불러옴 (전엔 여기서 멈춰 아무것도 안 떴음)
      if (!caFirst && document.hidden) return;
      caFirst = false;
      capi('state?sync=1').then(function (j) { if (j && j._ok) { state = j; paintExt(); paintList(); } }).catch(function () {});
    }
    body.appendChild(infoBan); body.appendChild(extBox); body.appendChild(seg); body.appendChild(callWrap); body.appendChild(postWrap); body.appendChild(toast);
    body.appendChild(h('b', { class: 'rc-h', text: '최근 호출 · 게시 공지' })); body.appendChild(listBox);
    var caIv = setInterval(loadCA, 6000); loadCA();
    return box;
  }


  // 자습 체크: 학생이 자기 폰·패드에서 직접 '나가요 / 돌아왔어요' 를 누르면 전자칠판 자습 화면에 바로 표시돼요 (본인 것만)
  function selfStudyCard() {
    if (PREVIEW || !DATA || !DATA.me || DATA.me.role === 'teacher' || DATA.me.role === 'board') return null;
    var tk = function () { try { return localStorage.getItem('tok26') || ''; } catch (e) { return ''; } };
    function sapi(body) { return fetch('/api/out/self', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tk(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._ok = r.ok; return j; }); }); }
    var body = h('div', { class: 'card-b' }), box = h('div', { class: 'card self-card' }, [head('SELF STUDY', '📖 자습 체크 (내가 직접)'), body]);
    var st = h('div', { class: 'self-st', text: '불러오는 중…' }), toast = h('div', { class: 'note-sm', text: '' }), why = h('input', { type: 'text', class: 'rc-in wide', maxlength: '25', placeholder: '자세한 내용 (선택)' });
    var rs = h('select', { class: 'rc-in wide' }, [h('option', { value: '📖 밖에서 공부', text: '📖 밖에서 공부' }), h('option', { value: '기타', text: '기타' })]);
    var goBtn = h('button', { class: 'btn pri', type: 'button', text: '🚪 나가요' }), backBtn = h('button', { class: 'btn pri', type: 'button', text: '✅ 돌아왔어요' });
    var form = h('div', { class: 'self-form' }, [rs, why, goBtn]); var cur = null, tmr = 0;
    function hm(ts) { var d = new Date(ts + 9 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
    function paint() {
      form.hidden = !!cur; backBtn.hidden = !cur;
      if (cur) { var mins = Math.max(0, Math.round((Date.now() - cur.out) / 60000)); st.textContent = '🚪 밖에 나가 있어요 · ' + hm(cur.out) + '부터 ' + mins + '분째 (' + cur.reason + ')'; st.className = 'self-st out'; }
      else { st.textContent = '🪑 자리에 있어요'; st.className = 'self-st in'; }
    }
    function apply(j) { if (!j || !j._ok) { toast.textContent = j && j.error === 'already' ? '이미 나가 있어요' : j && j.error === 'not_out' ? '나간 기록이 없어요' : j && j.error === 'too_many' ? '잠시 뒤에 다시 눌러 주세요' : '⚠ 처리하지 못했어요'; return; } cur = j.out || null; paint(); }
    goBtn.addEventListener('click', function () { goBtn.disabled = true; sapi({ op: 'out', reason: rs.value, why: why.value.trim() }).then(function (j) { goBtn.disabled = false; apply(j); if (j && j._ok) { toast.textContent = '🚪 전자칠판 자습 화면에 표시됐어요'; why.value = ''; } }).catch(function () { goBtn.disabled = false; toast.textContent = '⚠ 연결 오류'; }); });
    backBtn.addEventListener('click', function () { backBtn.disabled = true; sapi({ op: 'back' }).then(function (j) { backBtn.disabled = false; apply(j); if (j && j._ok) toast.textContent = '✅ 돌아온 걸로 표시했어요'; }).catch(function () { backBtn.disabled = false; toast.textContent = '⚠ 연결 오류'; }); });
    body.appendChild(st); body.appendChild(form); body.appendChild(backBtn); body.appendChild(toast);
    body.appendChild(h('div', { class: 'note-sm', text: '자습 중 자리를 비울 때 눌러 두면 전자칠판 자리표에 바로 표시돼요. 돌아오면 꼭 "돌아왔어요"를 눌러 주세요.' }));
    function load() { if (!document.body.contains(box) && tmr) { clearInterval(tmr); return; } sapi().then(apply).catch(function () {}); }
    tmr = setInterval(load, 20000); sapi().then(apply).catch(function () { st.textContent = '불러오지 못했어요'; }); setInterval(function () { if (cur && document.body.contains(box)) paint(); }, 30000);
    return box;
  }

  // 교실 이탈 기록 (자습 중): 교사·관리자만
  function outLogCard() {
    var body = h('div', { class: 'card-b' }), box = h('div', { class: 'card' }, [head('OUT LOG', '🚪 교실 이탈 기록'), body]), list = h('div', { class: 'cl-log' });
    body.appendChild(h('div', { class: 'note-sm', text: '자습 중 전자칠판·리모컨에서 등록한 이탈과 사유예요. (최근 14일)' })); body.appendChild(list);
    var tk = ''; try { tk = localStorage.getItem('tok26') || ''; } catch (e) {}
    function hm(ts) { var d = new Date(ts + 9 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
    fetch('/api/out?days=14', { headers: { authorization: 'Bearer ' + tk }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var days = Object.keys(j.logs || {}).sort().reverse(); if (!days.length) { list.appendChild(h('div', { class: 'empty', text: '아직 이탈 기록이 없어요' })); return; }
      days.forEach(function (d) { var row = h('div', { class: 'cl-logrow' }, [h('b', { text: d.slice(5).replace('-', '/') + ' · ' + j.logs[d].length + '건' })]); j.logs[d].forEach(function (e) { row.appendChild(h('div', { class: 'cl-ok', text: e.name + ' · ' + e.reason + ' · ' + hm(e.out) + (e.back ? '~' + hm(e.back) + ' (' + Math.max(1, Math.round((e.back - e.out) / 60000)) + '분)' : ' (복귀 미확인)') })); }); list.appendChild(row); });
    }).catch(function () { list.appendChild(h('div', { class: 'empty', text: '기록을 불러오지 못했어요' })); });
    return box;
  }

  // 청소 기록 (전자칠판에서 체크한 내용): 교사·관리자만
  function cleanLogCard() {
    var body = h('div', { class: 'card-b' }), box = h('div', { class: 'card' }, [head('CLEAN LOG', '🧹 청소 기록'), body]);
    var C = DATA.clean, total = []; if (C && C.zones) C.zones.forEach(function (z) { (z.rows || []).forEach(function (r) { (r.who || []).forEach(function (n) { if (total.indexOf(n) < 0) total.push(n); }); }); });
    body.appendChild(h('div', { class: 'note-sm', text: '전자칠판 "청소" 화면에서 이름을 눌러 체크하면 여기에 날짜별로 쌓여요. (최근 14일)' }));
    var list = h('div', { class: 'cl-log' }); body.appendChild(list);
    var tk = ''; try { tk = localStorage.getItem('tok26') || ''; } catch (e) {}
    fetch('/api/clean?days=14', { headers: { authorization: 'Bearer ' + tk }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var days = Object.keys(j.logs || {}).sort().reverse();
      if (!days.length) { list.appendChild(h('div', { class: 'empty', text: '아직 체크한 기록이 없어요' })); return; }
      days.forEach(function (d) {
        var l = j.logs[d], names = Object.keys(l).sort(function (a, b) { return l[a] - l[b]; }), miss = total.filter(function (n) { return !l[n]; });
        var row = h('div', { class: 'cl-logrow' }, [h('b', { text: d.slice(5).replace('-', '/') + ' · 완료 ' + names.length + (total.length ? '/' + total.length : '') + '명' }), h('div', { class: 'cl-ok', text: '✓ ' + names.join(', ') })]);
        if (total.length && miss.length) row.appendChild(h('div', { class: 'cl-miss', text: '미체크 ' + miss.join(', ') }));
        list.appendChild(row);
      });
    }).catch(function () { list.appendChild(h('div', { class: 'empty', text: '기록을 불러오지 못했어요' })); });
    return box;
  }

  // ---------- 오늘의 알림장 (날짜별 전달사항·준비물·숙제) ----------
  var DAILY_KINDS = { pin: ['⭐', '내 일정'], notice: ['📢', '전달'], prep: ['🎒', '준비물'], hw: ['📝', '숙제·수행'], time: ['⏰', '시간·장소'] };
  function addIso(iso, n) { return new Date(toUTC(iso) + n * 86400000).toISOString().slice(0, 10); }
  function isoToday() { return new Date(TODAY).toISOString().slice(0, 10); }
  function dailyApi(body) { return DATA.me.role === 'teacher' ? tApi('daily', body) : aApi('daily', body); }
  function dailyCard() {
    var canEdit = !PREVIEW && (DATA.me.role === 'teacher' || DATA.me.admin), box = h('div', { class: 'card daily-card' });
    function items(list) {
      return h('ul', { class: 'dl-list' }, list.map(function (i) { var k = DAILY_KINDS[i.k] || DAILY_KINDS.notice; return h('li', { class: 'dl-' + i.k }, [h('span', { class: 'dl-k', text: k[0] + ' ' + k[1] }), h('span', { class: 'dl-t', text: i.t })]); }));
    }
    function view() {
      clear(box);
      var daily = DATA.daily || {}, today = isoToday(), cur = daily[today];
      var past = Object.keys(daily).filter(function (d) { return d < today; }).sort().reverse().slice(0, 7);
      var future = Object.keys(daily).filter(function (d) { return d > today; }).sort()[0];
      var body = h('div', { class: 'card-b' });
      box.appendChild(head('TODAY NOTE', '오늘의 알림장'));
      var iso0 = today, nsEv = (DATA.events || []).filter(function (e) { return e.noSchool && e.date <= iso0 && iso0 <= (e.end || e.date); })[0];
      var td = DATA.today, ttc = DATA.me.role !== 'teacher' && !nsEv ? todayTimetableCard() : null;   // 등교 안 하는 날(수능일 등)은 일과 대신 안내   // 오늘 일과·급식도 알림장에 같이
      if (cur) {
        var mineItems = [];   // 내가 직접 추가한 개인 일정(내 비밀번호로 암호화돼 이 기기에만 있음)도 오늘·내일 것은 알림장에 같이
        myEvents().forEach(function (e) { var s = e.date, en = e.end || e.date, tm = addIso(today, 1); if (s <= today && today <= en) mineItems.push({ k: 'pin', t: '오늘 ' + e.title }); else if (s === tm) mineItems.push({ k: 'pin', t: '내일 ' + e.title }); });
        body.appendChild(items(cur.items.concat(mineItems)));
      }
      if (ttc) { var tb = ttc.querySelector('.card-b'), tdet = h('details', { class: 'gc-more dl-sec', open: '' }, [h('summary', { text: '🕘 오늘 일과' })]); Array.prototype.slice.call(tb.children).forEach(function (c) { tdet.appendChild(c); }); body.appendChild(tdet); }
      if (td && td.meals && td.meals.length) {
        var mdet = h('details', { class: 'gc-more dl-sec', open: '' }, [h('summary', { text: '🍚 오늘 급식' })]);
        td.meals.forEach(function (m) { mdet.appendChild(h('div', { class: 'meal' }, [h('div', { class: 'meal-h' }, [h('b', { text: m.name }), m.tag ? h('small', { text: '⭐ ' + m.tag }) : null, m.kcal ? h('small', { text: m.kcal + 'kcal' }) : null]), h('div', { class: 'meal-d', text: m.dishes.join(' · ') })])); });
        if (!DATA.me.dorm && DATA.me.role !== 'teacher') mdet.appendChild(h('div', { class: 'note-sm', text: '조식은 기숙사생에게만 보여요.' }));
        body.appendChild(mdet);
      }
      if (cur) { body.appendChild(h('div', { class: 'dl-by', text: fmt(today) + ' · ' + (cur.auto ? '자동 작성' : (cur.by || '')) + (cur.at && cur.at.length > 10 ? ' · ' + kstText(cur.at).slice(6) + ' 업데이트' : '') })); }
      else body.appendChild(h('div', { class: 'empty', text: '오늘 알림장은 아직 안 올라왔어요. 올라오면 여기에 떠요 📒' }));
      if (future) { var fd = daily[future]; body.appendChild(h('details', { class: 'gc-more dl-more' }, [h('summary', { text: '📅 ' + fmt(future) + ' 알림장 미리 보기' }), items(fd.items)])); }
      if (past.length) body.appendChild(h('details', { class: 'gc-more dl-more' }, [h('summary', { text: '지난 알림장 (' + past.length + ')' })].concat(past.map(function (d) { return h('div', { class: 'dl-day' }, [h('b', { text: fmt(d) }), items(daily[d].items)]); }))));
      if (canEdit) { var ed = h('button', { class: 'linkbtn', type: 'button', text: '✏️ 알림장 쓰기 · 편집' }); ed.addEventListener('click', edit); body.appendChild(ed); }
      box.appendChild(body);
    }
    function edit() {
      clear(box); box.appendChild(head('TODAY NOTE', '알림장 쓰기'));
      var body = h('div', { class: 'card-b' }), dateIn = h('input', { class: 'field', type: 'date', value: isoToday(), 'aria-label': '날짜' }), rows = [], list = h('div', { class: 'dl-edit' });
      function load() { rows = ((DATA.daily || {})[dateIn.value] || { items: [] }).items.map(function (i) { return { k: i.k, t: i.t }; }); if (!rows.length) rows.push({ k: 'notice', t: '' }); draw(); }
      function draw() {
        clear(list);
        rows.forEach(function (r, ri) {
          var sel = h('select', { class: 'field dl-sel', 'aria-label': '종류' }, Object.keys(DAILY_KINDS).map(function (k) { var o = h('option', { value: k, text: DAILY_KINDS[k][0] + ' ' + DAILY_KINDS[k][1] }); if (k === r.k) o.selected = true; return o; }));
          sel.addEventListener('change', function () { r.k = sel.value; });
          var inp = h('input', { class: 'field dl-in', type: 'text', maxlength: '160', placeholder: '내용 (예: 내일 체육복 지참)', value: r.t, 'aria-label': '내용' });
          inp.addEventListener('input', function () { r.t = inp.value; });
          var del = h('button', { class: 'linkbtn del-b', type: 'button', text: '삭제' }); del.addEventListener('click', function () { rows.splice(ri, 1); if (!rows.length) rows.push({ k: 'notice', t: '' }); draw(); });
          list.appendChild(h('div', { class: 'dl-row' }, [sel, inp, del]));
        });
      }
      var add = h('button', { class: 'linkbtn', type: 'button', text: '＋ 줄 추가' }); add.addEventListener('click', function () { rows.push({ k: 'notice', t: '' }); draw(); });
      var save = h('button', { class: 'btn', type: 'button', text: '올리기' }), cancel = h('button', { class: 'linkbtn', type: 'button', text: '취소' }), del2 = h('button', { class: 'linkbtn del-b', type: 'button', text: '이 날 알림장 지우기' });
      function done(j, items) { if (!j._ok) { save.disabled = false; alert('저장하지 못했어요.'); return; } DATA.daily = DATA.daily || {}; if (items.length) DATA.daily[dateIn.value] = { items: items, by: DATA.me.role === 'teacher' ? '선생님' : DATA.me.name, at: new Date().toISOString().slice(0, 16) }; else delete DATA.daily[dateIn.value]; view(); }
      save.addEventListener('click', function () { var items = rows.filter(function (r) { return r.t.trim(); }).map(function (r) { return { k: r.k, t: r.t.trim() }; }); save.disabled = true; dailyApi({ op: 'set', date: dateIn.value, items: items }).then(function (j) { done(j, items); }); });
      del2.addEventListener('click', function () { if (!confirm(fmt(dateIn.value) + ' 알림장을 지울까요?')) return; dailyApi({ op: 'delete', date: dateIn.value }).then(function (j) { done(j, []); }); });
      cancel.addEventListener('click', view); dateIn.addEventListener('change', load);
      [h('div', { class: 'note-sm', text: '날짜를 바꿔서 내일·다음 주 알림장을 미리 써 둘 수도 있어요. 학생은 읽기만 돼요.' }), dateIn, list, add, h('div', { class: 'pr-act' }, [save, cancel, del2])].forEach(function (x) { body.appendChild(x); });
      box.appendChild(body); load();
    }
    view(); return box;
  }

  // ---------- 시험 대비 (과목별 시험 범위 · 팁) ----------
  var prepMine = true;
  var examView = (function () { try { var v = localStorage.getItem('sub_exam26'); return v === 'prep' ? 'prep' : 'main'; } catch (e) { return 'main'; } })();   // 기말고사 탭 안: 'main'(시간표·이동 공지) | 'prep'(시험 대비)
  function examBox() { var pe = document.getElementById('panel-exam'), b = pe.querySelector('.prep-box'); if (!b) { b = h('div', { class: 'prep-box' }); pe.appendChild(b); } return b; }
  function applyExamView() { var pe = document.getElementById('panel-exam'); if (!pe) return; pe.classList.toggle('show-prep', examView === 'prep'); if (examView === 'prep') renderPrep(); }
  function renderExamSeg(teacherOnly) {   // 기말고사 탭 맨 위: [시간표·이동 | 시험 대비] 전환 (교사는 시험 대비만)
    var pe = document.getElementById('panel-exam'); if (!pe) return;
    var old = pe.querySelector('.exam-seg'); if (old) old.parentNode.removeChild(old);
    if (teacherOnly) examView = 'prep';
    else {
      var seg = h('div', { class: 'seg exam-seg' });
      [['시간표 · 이동', 'main'], ['시험 대비', 'prep']].forEach(function (v) {
        var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': examView === v[1] ? 'true' : 'false' });
        b.addEventListener('click', function () {
          if (examView === v[1]) return; examView = v[1]; try { localStorage.setItem('sub_exam26', examView); } catch (e) {}
          Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          syncPill(seg, b); applyExamView(); window.scrollTo({ top: 0 });
        });
        seg.appendChild(b);
      });
      registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
      pe.insertBefore(seg, pe.firstChild);
    }
    examBox(); applyExamView();
  }
  function prepSubjects(mine) {   // 시간표 순서대로 과목 목록 (내 과목만 / 전체)
    var ex = DATA.exam, out = [], seen = {};
    ex.days.forEach(function (d) {
      ex.periods.forEach(function (per, pi) {
        var c = mine ? myCell(d.cells[pi]) : d.cells[pi];
        if (c.k === 'self') return;
        c.t.split('/').forEach(function (s) {
          s = s.trim(); if (!s || s === '자습' || s === '시험 없음' || seen[s]) return; seen[s] = 1;
          out.push({ name: s, date: d.date, label: d.label, period: per.name, time: per.time, kind: c.k });
        });
      });
    });
    return out;
  }
  function prepApi(body) {
    var t = DATA.me.role === 'teacher';
    return (t ? tApi('prep', body) : aApi('prep', body));
  }
  function renderPrep() {
    var p = examBox(); if (!DATA || !DATA.exam) return; clear(p);
    var canEdit = !PREVIEW && (DATA.me.role === 'teacher' || DATA.me.admin), hasMine = DATA.me.role !== 'teacher' && myElectives().length > 0;
    var first = DATA.exam.days[0], dd = first ? diffDays(first.date, TODAY) : null;
    var top = [h('div', { class: 'eyebrow', text: 'FINAL EXAM PREP' }), h('h2', { text: '기말고사 대비' }),
      h('div', { class: 'pr-dd', text: dd == null ? '' : dd > 0 ? '첫 시험(' + first.label + ')까지 D-' + dd : dd === 0 ? '오늘 시험 시작!' : '시험 기간이에요' })];
    var kids = [h('div', { class: 'card-b' }, top.concat([h('div', { class: 'note-sm', text: '과목별 시험 범위와 공부 팁이에요. ' + (canEdit ? '각 카드의 ✏️ 편집으로 직접 써 주세요.' : '관리자·선생님이 알게 된 대로 채워 가요. 정정이 있을 수 있으니 수업 시간 공지도 꼭 확인!') })]))];
    var listWrap = h('div');
    function drawPrepList(dir) {
      clear(listWrap);
      var mine = hasMine && prepMine, prep = DATA.prep || {}, list = prepSubjects(mine);
      var common = prep['전체'];
      if (common || canEdit) listWrap.appendChild(prepCard({ name: '전체', label: '모든 과목 공통', period: '', time: '', kind: 'common', common: true }, prep['전체'], canEdit));
      if (!list.length) listWrap.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [h('div', { class: 'empty', text: '표시할 과목이 없어요.' })])]));
      list.forEach(function (s) { listWrap.appendChild(prepCard(s, prep[s.name], canEdit)); });
      if (dir) animateSwap(listWrap, dir);
    }
    if (hasMine) {
      var seg = h('div', { class: 'seg' });
      [['내 과목', true], ['전체', false]].forEach(function (v) {
        var b = h('button', { class: 'seg-b', type: 'button', text: v[0], 'aria-pressed': prepMine === v[1] ? 'true' : 'false' });
        b.addEventListener('click', function () {
          if (prepMine === v[1]) return;
          prepMine = v[1];
          Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          syncPill(seg, b);
          drawPrepList(v[1] ? 'left' : 'right');
        });
        seg.appendChild(b);
      });
      registerPill(seg, function () { return seg.querySelector('.seg-b[aria-pressed="true"]'); });
      kids[0].appendChild(seg);
    } else if (DATA.me.role !== 'teacher') {
      var go = h('button', { class: 'linkbtn', type: 'button', text: '내 정보에서 선택과목을 고르면 내 과목만 볼 수 있어요 →' });
      go.addEventListener('click', function () { goTab('me'); });
      kids[0].appendChild(go);
    }
    p.appendChild(h('div', { class: 'card pr-top' }, kids));
    p.appendChild(listWrap);
    drawPrepList('');
  }
  function prepCard(s, info, canEdit) {
    var body = h('div', { class: 'card-b pr-body' }), box = h('div', { class: 'card pr-card pk-' + s.kind });
    function view() {
      clear(body);
      var d = s.date ? diffDays(s.date, TODAY) : null;
      var meta = s.common ? '모두에게 해당' : s.label + ' ' + s.period + ' · ' + s.time;
      body.appendChild(h('div', { class: 'pr-h' }, [h('div', null, [h('h3', { text: s.common ? '📌 전체 공지·팁' : s.name }), h('small', { text: meta })]), d != null && d >= 0 ? h('span', { class: 'pr-d' + (d <= 3 ? ' soon' : ''), text: d === 0 ? 'D-DAY' : 'D-' + d }) : null]));
      if (info && info.range) body.appendChild(h('div', { class: 'pr-range' }, [h('b', { text: '시험 범위' }), h('p', { text: info.range })]));
      if (info && info.tips && info.tips.length) body.appendChild(h('div', { class: 'pr-tips' }, [h('b', { text: '공부 팁' }), h('ul', null, info.tips.map(function (t) { return h('li', { text: t }); }))]));
      if (!info) body.appendChild(h('div', { class: 'pr-empty', text: '아직 올라온 내용이 없어요. 범위가 나오면 채워질 거예요.' }));
      else if (info.at) body.appendChild(h('div', { class: 'pr-by', text: info.at + ' 업데이트' + (info.by ? ' · ' + info.by : '') }));
      if (canEdit) { var ed = h('button', { class: 'linkbtn', type: 'button', text: '✏️ 편집' }); ed.addEventListener('click', edit); body.appendChild(ed); }
    }
    function edit() {
      clear(body);
      var rg = h('textarea', { class: 'field pr-ta', rows: '3', placeholder: '시험 범위 (예: 교과서 3~5단원, 프린트 12~20쪽)', maxlength: '400' }), tp = h('textarea', { class: 'field pr-ta', rows: '4', placeholder: '공부 팁 — 한 줄에 하나씩', maxlength: '1200' });
      rg.value = (info && info.range) || ''; tp.value = ((info && info.tips) || []).join('\n');
      var save = h('button', { class: 'btn', type: 'button', text: '저장' }), cancel = h('button', { class: 'linkbtn', type: 'button', text: '취소' }), del = h('button', { class: 'linkbtn del-b', type: 'button', text: '내용 지우기' });
      save.addEventListener('click', function () {
        save.disabled = true;
        prepApi({ op: 'set', subject: s.name, range: rg.value, tips: tp.value.split('\n') }).then(function (j) {
          if (!j._ok) { save.disabled = false; alert('저장하지 못했어요.'); return; }
          DATA.prep = DATA.prep || {};
          var tips = tp.value.split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
          if (!rg.value.trim() && !tips.length) delete DATA.prep[s.name]; else DATA.prep[s.name] = { range: rg.value.trim(), tips: tips, by: DATA.me.role === 'teacher' ? '선생님' : DATA.me.name, at: new Date().toISOString().slice(0, 10) };
          info = DATA.prep[s.name]; view();
        });
      });
      cancel.addEventListener('click', view);
      del.addEventListener('click', function () { if (!confirm('이 과목 내용을 지울까요?')) return; prepApi({ op: 'delete', subject: s.name }).then(function (j) { if (j._ok) { if (DATA.prep) delete DATA.prep[s.name]; info = null; view(); } }); });
      body.appendChild(h('div', { class: 'pr-h' }, [h('div', null, [h('h3', { text: s.name })])]));
      [rg, tp].forEach(function (x) { body.appendChild(x); });
      body.appendChild(h('div', { class: 'pr-act' }, [save, cancel, del]));
    }
    view(); box.appendChild(body); return box;
  }

  // 시간표를 사진(PNG)으로: 캔버스에 직접 그려서 저장/공유
  function saveTimetableImage(mineView, btn) {
    var ex = DATA.exam, me = DATA.me, mv = mineView && ttMine;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var W = 1080, pad = 48, labW = 150, gap = 10, nd = ex.days.length, np = ex.periods.length;
    var cw = (W - pad * 2 - labW - gap * nd) / nd, ch = 150, headH = 64, top = 210;
    var H = top + headH + np * (ch + gap) + 150;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var C = dark ? { bg: '#0F1218', ink: '#EAEEFB', sub: '#A6B0CB', head: '#262C3A', lab: '#222735', common: '#1D2A4A', commonT: '#9DB8FF', el: '#173326', self: '#222735', selfT: '#7C8496' }
                 : { bg: '#EAF0FF', ink: '#1A2040', sub: '#566078', head: '#1A2040', lab: '#E7EAF3', common: '#DCE6FE', commonT: '#2E58D6', el: '#DDF2E8', self: '#ECEEF4', selfT: '#8590A8' };
    function rr(px, py, w, h2, r, fill) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h2, r); x.arcTo(px + w, py + h2, px, py + h2, r); x.arcTo(px, py + h2, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); x.fillStyle = fill; x.fill(); }
    function wrap(text, cx, cy, maxW, lh) {
      var words = text.split(' '), lines = [], cur = '';
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
      if (cur) lines.push(cur);
      var y0 = cy - (lines.length - 1) * lh / 2;
      lines.forEach(function (l, i) { x.fillText(l, cx, y0 + i * lh); });
    }
    var F = 'PretendardL, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 40px PretendardL'), document.fonts.load('500 28px PretendardL')]) : Promise.resolve()).catch(function () {}).then(function () {
      var g = x.createLinearGradient(0, 0, W, H);
      if (dark) { g.addColorStop(0, '#0A0F22'); g.addColorStop(1, '#190F26'); } else { g.addColorStop(0, '#DCE8FF'); g.addColorStop(0.55, '#F0E4FF'); g.addColorStop(1, '#FFE6EE'); }
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.textBaseline = 'middle'; x.textAlign = 'left';
      x.fillStyle = C.sub; x.font = '700 26px ' + F; x.fillText('2-6 알림장  ·  2학기 기말고사', pad, 78);
      x.fillStyle = C.ink; x.font = '800 60px ' + F; x.fillText(mv ? '내 시간표' : '기말고사 시간표', pad, 142);
      if (mv) { x.textAlign = 'right'; x.fillStyle = C.commonT; x.font = '800 34px ' + F; x.fillText(me.name + ' · ' + me.n + '번', W - pad, 142); }
      x.textAlign = 'center';
      ex.days.forEach(function (d, i) {
        var px = pad + labW + gap + i * (cw + gap);
        rr(px, top, cw, headH, 18, C.head); x.fillStyle = dark ? '#EAEEFB' : '#FFFFFF'; x.font = '800 28px ' + F; x.fillText(d.label, px + cw / 2, top + headH / 2);
      });
      ex.periods.forEach(function (per, pi) {
        var py = top + headH + gap + pi * (ch + gap);
        rr(pad, py, labW, ch, 18, C.lab);
        x.fillStyle = C.ink; x.font = '800 30px ' + F; x.fillText(per.name, pad + labW / 2, py + ch / 2 - 18);
        x.fillStyle = C.sub; x.font = '500 20px ' + F; x.fillText(per.time, pad + labW / 2, py + ch / 2 + 20);
        ex.days.forEach(function (d, i) {
          var c = ttCells(d, pi, mv), px = pad + labW + gap + i * (cw + gap);
          rr(px, py, cw, ch, 18, c.k === 'common' ? C.common : c.k === 'elective' ? C.el : C.self);
          x.fillStyle = c.k === 'common' ? C.commonT : c.k === 'self' ? C.selfT : C.ink;
          x.font = (c.k === 'self' ? '500 ' : '800 ') + '27px ' + F; wrap(c.t, px + cw / 2, py + ch / 2, cw - 24, 34);
        });
      });
      x.textAlign = 'left'; x.fillStyle = C.sub; x.font = '500 24px ' + F;
      x.fillText(ex.morning.map(function (m) { return m.name + ' ' + m.time; }).join(' · '), pad, H - 84);
      x.fillText('점심 있음 · ' + fmt(ex.noLunchDate) + '만 점심 없음', pad, H - 44);
      x.textAlign = 'right'; x.fillText('class-26.bldoijoa01.workers.dev', W - pad, H - 44);
      cv.toBlob(function (blob) {
        if (!blob) return;
        var name = '기말고사-시간표' + (mv ? '-' + me.name : '') + '.png', file = null;
        try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: '기말고사 시간표' }).catch(function () {});
        } else {
          var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        }
      }, 'image/png');
    });
  }

  // ---------- 이동교실 (로그인한 계정 기준 자동 판별) ----------
  function renderMove() {
    var p = document.getElementById('panel-exam');
    var mv = DATA.move, me = DATA.me, n = me.n;

    var numOut = h('div', { class: 'result' });
    if (n <= mv.frontCount) {
      numOut.classList.add('go');
      numOut.appendChild(h('strong', { text: me.name + '(' + n + '번) → ' + mv.otherRoom + ' 교실로 이동!' }));
      numOut.appendChild(document.createTextNode(mv.moveTime + ' 사이에 이동 (예비령 08:40 전까지 도착). 책상 번호순 착석.'));
      numOut.appendChild(h('div', { class: 'note-sm', style: 'margin-top:6px', text: '※ 빈 번호(자퇴·전출 등)가 있으면 앞번호 컷이 밀려요. 애매하면 담임쌤께 확인!' }));
    } else {
      numOut.classList.add('go');
      numOut.appendChild(h('strong', { text: me.name + '(' + n + '번) → ' + mv.ownRoom + '로 이동!' }));
      numOut.appendChild(document.createTextNode(mv.moveTime + ' 사이에 이동해요. 1학년 6반 앞번호 ' + mv.frontCount + '명과 함께 시험을 봐요.'));
    }
    p.appendChild(h('div', { class: 'card' }, [head('MOVING ROOM', '① 내 원반 이동'), h('div', { class: 'card-b' }, [
      numOut, seatBlock(),
      h('ul', { class: 'rules' }, mv.rules.map(function (r) { return h('li', { text: r }); }))
    ])]));

    var kids = [];
    if (!DATA.special.length) {
      kids.push(h('div', { class: 'result none', text: me.name + ' → 특별실 응시 과목 없음 (원반 이동 규칙만 확인!)' }));
    } else {
      DATA.special.forEach(function (s) {
        var chipCls = s.room.indexOf('외국어') === 0 ? 'ext' : 'pub';
        kids.push(h('div', { class: 'sp-row' }, [
          h('div', { class: 'sp-top' }, [h('span', { class: 'sp-sub', text: s.subject }), h('span', { class: 'chip ' + chipCls, text: '4층 ' + s.room })]),
          h('div', { class: 'sp-when', text: s.label + ' 시작' })
        ]));
      });
      kids.push(h('div', { class: 'callout', text: DATA.specialNote }));
    }
    p.appendChild(h('div', { class: 'card' }, [head('SPECIAL ROOM', '② 내 특별실(4층) 응시'), h('div', { class: 'card-b' }, kids)]));
  }

  // ---------- 내 고사장 자리배치도 (이동 공지 카드 안에 작게: 5열 · 66676, 홀수열=원반 · 짝수열=이동반, 번호순) ----------
  function seatBlock() {
    var mv = DATA.move, me = DATA.me;
    var cols = (mv.seats && mv.seats.cols) || [6, 6, 6, 7, 6], front = mv.frontCount, rows = Math.max.apply(null, cols);
    function seq(isOdd) {   // 열 순서대로 앞(칠판)에서 뒤로 채움
      var out = [];
      cols.forEach(function (n, ci) { if ((ci % 2 === 0) === isOdd) for (var r = 0; r < n; r++) out.push({ c: ci, r: r }); });
      return out;
    }
    var odd = seq(true), even = seq(false);   // odd: 원반 18명, even: 이동반 13명
    var moved = me.n <= front, room = moved ? mv.otherRoom : mv.ownRoom;
    var mine = moved ? even[me.n - 1] : odd[me.n - front - 1];
    var grid = h('div', { class: 'seat-grid sm', style: 'grid-template-columns:repeat(' + cols.length + ',1fr)' });
    for (var r = 0; r < rows; r++) cols.forEach(function (n, ci) {
      if (r >= n) { grid.appendChild(h('div', { class: 'seat blank' })); return; }
      var isOdd = ci % 2 === 0, list = isOdd ? odd : even, idx = list.findIndex(function (s) { return s.c === ci && s.r === r; });
      var num = isOdd ? front + 1 + idx : idx + 1, isMe = mine && mine.c === ci && mine.r === r;
      grid.appendChild(h('div', { class: 'seat ' + (isOdd ? 'own' : 'mv') + (isMe ? ' me' : '') }, [h('b', { text: isMe ? '★' : String(num) })]));
    });
    return h('div', { class: 'seatbox' }, [
      h('div', { class: 'seat-line' }, [h('b', { text: '내 자리' }), ' ' + room + ' · ' + (mine.c + 1) + '열 앞에서 ' + (mine.r + 1) + '번째']),
      h('div', { class: 'seat-board', text: '칠판 · 교탁' }),
      h('div', { class: 'seat-cols' }, cols.map(function (n, ci) { return h('span', { text: (ci + 1) + '열' }); })), grid,
      h('div', { class: 'seat-leg' }, [h('span', { class: 'lg' }, [h('i', { style: 'background:var(--blue-t)' }), '홀수열 원반']), h('span', { class: 'lg' }, [h('i', { style: 'background:var(--amber-t)' }), '짝수열 이동반']), h('span', { text: '← 운동장쪽 창가' })])]);
  }

  // ---------- 유의사항 ----------
  function renderCaution() {
    var p = document.getElementById('panel-exam');
    p.appendChild(h('div', { class: 'card' }, [head('NOTICE', '시험 유의사항'), h('div', { class: 'card-b' },
      DATA.cautions.map(function (c) {
        return h('div', { class: 'cau' }, [h('div', null, [h('div', { class: 'cau-t', text: c.t }), h('div', { class: 'cau-s', text: c.s })])]);
      }))]));
  }

  // ---------- init ----------
  function init(data) {
    DATA = data;
    if (data.me && data.me.role === 'board' && window.Kiosk26) { window.Kiosk26.start(data); return; }   // 전자칠판 계정: 교실용 전용 화면
    document.body.classList.remove('locked');
    document.body.classList.add('enter'); setTimeout(function () { document.body.classList.remove('enter'); BOOTED = true; }, 1700);
    var who = document.getElementById('who'); who.hidden = false;
    var isT = DATA.me.role === 'teacher', isOther = DATA.me.role === 'other';
    setWho(isT ? DATA.me.name + ' 선생님' : isOther ? ((DATA.me.cls ? DATA.me.cls + ' ' : '') + DATA.me.name) : DATA.me.name + ' · ' + DATA.me.n + '번');
    document.body.classList.toggle('teacher', isT);
    document.body.classList.toggle('other', isOther);
    document.body.classList.toggle('admin', !!DATA.me.admin);
    var d = new Date(TODAY);
    document.getElementById('todayLabel').textContent = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '(' + DOW[d.getUTCDay()] + ')';
    document.getElementById('updated').textContent = isOther ? ((DATA.me.cls ? '오송고 ' + DATA.me.cls : '다른 반') + ' · 미니게임 · 급식 · 학사일정') : DATA.className + ' 알림장 · 마지막 업데이트 ' + fmt(DATA.updated);
    if (isOther) {
      renderMore(); renderHome(); renderToday();
      var tsO = (location.hash || '').replace('#', '');
      selectTab(['home', 'today', 'more'].indexOf(tsO) >= 0 ? tsO : 'home');
      return;
    }
    if (isT) {   // 교사 계정: 학생 전용 화면(홈·기말고사·등급컷·내 정보)은 만들지 않음
      renderMore(); renderToday(); renderTeacher(); renderExamSeg(true);
      var ts = (location.hash || '').replace('#', '');
      if (!ts) { try { var lt2 = JSON.parse(localStorage.getItem('tab26') || 'null'); if (lt2 && lt2.t && Date.now() - lt2.at < 12 * 3600e3) ts = lt2.t; } catch (e) {} }
      selectTab(['teacher', 'today', 'more'].indexOf(ts) >= 0 ? ts : 'teacher');
      if (ts === 'board' && window.Board26) setTimeout(function () { window.Board26.show({ power: true, onExit: function () { try { history.replaceState(null, '', '#teacher'); } catch (e) {} } }); }, 400);
      return;
    }
    pruneElectives();
    applyOfficial();
    clear(document.getElementById('panel-exam'));
    renderMe(); renderMore(); renderHome(); renderToday(); renderExamJump(); renderTable(); renderMove(); renderCaution();
    tagExamCards(); renderExamSeg();
    pushShare();
    var before = JSON.stringify([prefLoad(), gcLoad()]);
    syncScores().then(function (ok) {   // 다른 기기에서 저장한 선택과목·성적을 불러와 화면 갱신
      if (!ok || PREVIEW) return;
      if (JSON.stringify([prefLoad(), gcLoad()]) === before) return;   // 같은 기기라 바뀐 게 없으면 다시 그리지 않음 (모션이 두 번 나오던 원인)
      pruneElectives();
      document.body.classList.add('no-anim');
      setTimeout(function () { document.body.classList.remove('no-anim'); }, 120);
      clear(document.getElementById('panel-exam'));
      renderMe(); renderNaesin(); renderHome(); renderToday(); renderExamJump(); renderTable(); renderMove(); renderCaution(); tagExamCards(); renderExamSeg();
      if (GC_STATE === 'done') GC_STATE = 'dirty';
    });
    setTimeout(function () { if (load('tutorial26') === '1' || DATA.tutorial) showTutorial(); }, 1100);
    setTimeout(maybePushPrompt, 2600);   // 꺼져 있으면 알림 켜라고 안내 (카드뉴스 중이면 건너뜀)
    var start = (location.hash || '').replace('#', '');
    if (!start) { try { var lt = JSON.parse(localStorage.getItem('tab26') || 'null'); if (lt && lt.t && Date.now() - lt.at < 12 * 3600e3) start = lt.t; } catch (e) {} }   // 주소에 탭이 없으면(앱 아이콘으로 다시 열기 등) 마지막으로 본 탭
    start = { table: 'exam', move: 'exam', caution: 'exam' }[start] || start;
    if (start === 'board' && DATA.me.admin && window.Board26) setTimeout(function () { window.Board26.show({ power: true, onExit: function () { try { history.replaceState(null, '', '#home'); } catch (e) {} } }); }, 400);
    selectTab(['home', 'today', 'exam', 'prep', 'grade', 'naesin', 'me', 'more', 'admin'].indexOf(start) >= 0 && (start !== 'admin' || DATA.me.admin) ? start : 'home');
  }

  // ---------- 로그인 (서버: 이름+번호) ----------
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function api(path, body) {
    return fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { j.status = r.status; return j; }); });
  }
  function card(kids) { document.body.classList.add('locked'); var p = document.getElementById('panel-today'); p.hidden = false; clear(p); p.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, kids)])); }

  function showLogin(msg, pre) {
    pre = pre || {};
    var nameIn = h('input', { type: 'text', class: 'login-in', placeholder: '이름', autocomplete: 'username' });
    var numIn = h('input', { type: 'text', class: 'login-in', placeholder: '번호 (다른 반은 반 입력, 예: 2-3)' });
    var pwIn = h('input', { type: 'password', class: 'login-in', placeholder: '비밀번호 (2-6 처음이면 반 코드)', autocomplete: 'current-password' });
    nameIn.value = pre.name || ''; numIn.value = pre.number || '';
    var err = h('div', { class: 'empty', text: msg || '' });
    var btn = h('button', { class: 'btn', type: 'button', text: '입장' });
    function go() {
      var rawN = numIn.value.trim();
      if (!nameIn.value || !rawN || !pwIn.value) return;
      btn.disabled = true; err.textContent = '확인 중…';
      var isNum = /^\d+$/.test(rawN);
      var payload = isNum ? { name: nameIn.value, number: parseInt(rawN, 10), secret: pwIn.value } : { name: nameIn.value, cls: rawN, secret: pwIn.value };
      api('/api/login', payload).then(function (j) {
        if (j.status === 429) { btn.disabled = false; err.textContent = '많이 틀렸어요. 10분 뒤에 다시 시도하세요.'; }
        else if (j.status !== 200) { btn.disabled = false; err.textContent = '이름·번호(반)·비밀번호가 맞지 않아요.'; }
        else if (j.setup) { SETUP_CODE = pwIn.value; showSetup(j.token, parseInt(rawN, 10)); }
        else { store('tok26', j.token); store('pwlen26', String(pwIn.value.length)); rememberKey(pwIn.value, isNum ? parseInt(rawN, 10) : 0).then(loadData); }
      }).catch(function () { btn.disabled = false; err.textContent = '연결에 실패했어요. 다시 시도하세요.'; });
    }
    btn.addEventListener('click', go);
    pwIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    var signupBtn = h('button', { class: 'btn out', type: 'button', text: '✨ 다른 반 친구 회원가입' });
    signupBtn.addEventListener('click', showSignup);
    var guestBtn = h('button', { class: 'btn out guest-btn', type: 'button', text: '👀 게스트로 둘러보기' });
    guestBtn.addEventListener('click', enterGuest);
    card([h('div', { class: 'login-brand' }, [logoSvg(), h('b', { text: '2-6 알림장' })]), h('div', { class: 'login-sub', text: '우리 반은 이름·번호·비밀번호, 다른 반 친구는 반(예: 2-3)·이름·비밀번호로 입장하세요.' }), nameIn, numIn, pwIn, btn, err, h('div', { class: 'guest-or', text: '또는' }), signupBtn, guestBtn]);
  }

  function showSignup() {
    var clsIn = h('input', { type: 'text', class: 'login-in', placeholder: '반 (예: 2-3, 1-5)' });
    var nameIn = h('input', { type: 'text', class: 'login-in', placeholder: '이름', autocomplete: 'username' });
    var p1 = h('input', { type: 'password', class: 'login-in', placeholder: '비밀번호 (4자 이상)', autocomplete: 'new-password' });
    var p2 = h('input', { type: 'password', class: 'login-in', placeholder: '비밀번호 확인', autocomplete: 'new-password' });
    var err = h('div', { class: 'empty', text: '' });
    var btn = h('button', { class: 'btn', type: 'button', text: '가입하고 시작하기' });
    var back = h('button', { class: 'btn out', type: 'button', text: '← 로그인으로 돌아가기' });
    function go() {
      var cls = clsIn.value.trim(), name = nameIn.value.trim();
      if (!cls || name.length < 2) { err.textContent = '반과 이름을 입력해 주세요.'; return; }
      if (p1.value.length < 4) { err.textContent = '비밀번호는 4자 이상으로 정하세요.'; return; }
      if (p1.value !== p2.value) { err.textContent = '비밀번호가 서로 달라요.'; return; }
      btn.disabled = true; err.textContent = '가입 중…';
      api('/api/signup', { cls: cls, name: name, password: p1.value }).then(function (j) {
        if (j.status === 409) { btn.disabled = false; err.textContent = '이미 같은 반·이름으로 가입된 계정이 있어요. 로그인 화면에서 입장하세요.'; }
        else if (j.status === 429) { btn.disabled = false; err.textContent = '잠시 후 다시 시도하세요.'; }
        else if (j.status !== 200) { btn.disabled = false; err.textContent = '가입에 실패했어요. 입력을 확인하세요.'; }
        else { store('tok26', j.token); store('pwlen26', String(p1.value.length)); loadData(); }
      }).catch(function () { btn.disabled = false; err.textContent = '연결에 실패했어요.'; });
    }
    btn.addEventListener('click', go);
    p2.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    back.addEventListener('click', function () { showLogin(); });
    card([h('div', { class: 'login-brand' }, [logoSvg(), h('b', { text: '다른 반 친구 가입' })]), h('div', { class: 'login-sub', text: '가입하면 미니게임(수강신청 체스·맞드라이브 탁구), 급식, 학사일정을 함께 이용할 수 있어요.' }), clsIn, nameIn, p1, p2, btn, err, back]);
  }

  function showSetup(setupToken, num) {
    var p1 = h('input', { type: 'password', class: 'login-in', placeholder: '새 비밀번호 (4자 이상)', autocomplete: 'new-password' });
    var p2 = h('input', { type: 'password', class: 'login-in', placeholder: '새 비밀번호 확인', autocomplete: 'new-password' });
    var err = h('div', { class: 'empty', text: '' });
    var btn = h('button', { class: 'btn', type: 'button', text: '비밀번호 정하고 입장' });
    function go() {
      if (p1.value.length < 4) { err.textContent = '4자 이상으로 정하세요.'; return; }
      if (p1.value !== p2.value) { err.textContent = '두 번 입력한 비밀번호가 달라요.'; return; }
      btn.disabled = true;
      api('/api/setpw', { token: setupToken, password: p1.value }).then(function (j) {
        if (j.status === 200) { store('tok26', j.token); store('pwlen26', String(p1.value.length)); store('tutorial26', '1'); rememberKey(p1.value, num).then(loadData); }
        else { btn.disabled = false; err.textContent = '시간이 지났어요. 처음부터 다시 입장하세요.'; }
      }).catch(function () { btn.disabled = false; err.textContent = '연결에 실패했어요.'; });
    }
    btn.addEventListener('click', go);
    p2.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    card([h('div', { class: 'login-brand' }, [logoSvg(), h('b', { text: '비밀번호 설정' })]), h('div', { class: 'login-sub', text: '반 코드 확인 완료! 나만의 비밀번호를 정하세요. 다음부터는 이 비밀번호로 입장해요. (잊어버리면 담당자에게 초기화 요청)' }), p1, p2, h('div', { class: 'note-sm', text: '4자리 숫자도 가능해요. 다만 짧을수록 남이 맞히기 쉽고, 내 점수 암호도 약해져요. 6자 이상을 권장해요.' }), btn, err]);
  }

  var appLoaderEl = null;
  function showAppLoader() {
    if (appLoaderEl) return;
    var card = h('div', { class: 'ld-card' }, [
      h('div', { class: 'ld-orb' }, [logoSvg()]),
      h('div', { class: 'ld-txt', text: '2-6 알림장 불러오는 중…' }),
      h('div', { class: 'ld-bars' }, [h('div', { class: 'ld-bar' }), h('div', { class: 'ld-bar s' })])
    ]);
    appLoaderEl = h('div', { class: 'app-loader', 'aria-live': 'polite' }, [card]);
    document.body.appendChild(appLoaderEl);
  }
  function hideAppLoader() {
    if (!appLoaderEl) return;
    var el = appLoaderEl; appLoaderEl = null;
    el.classList.add('out');
    setTimeout(function () { el.remove(); }, 360);
  }

  function loadData() {
    var tok = load('tok26');
    if (!tok) { hideAppLoader(); return showLogin(); }
    showAppLoader();
    fetch('/api/data', { headers: { authorization: 'Bearer ' + tok }, cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401) { store('tok26', null); hideAppLoader(); showLogin('로그인이 만료됐어요. 다시 입장하세요.'); return null; }
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (d) { if (d) { hideAppLoader(); init(d); } })
      .catch(function () {
        hideAppLoader();
        var p = document.getElementById('panel-today'); clear(p);
        p.appendChild(h('div', { class: 'card' }, [h('div', { class: 'card-b' }, [
          h('div', { class: 'empty', text: '데이터를 못 불러왔어요. 잠시 후 다시 시도하세요.' })])]));
      });
  }
  loadData();

  // ---------- 새 버전 자동 확인: 배포되면 알아서 새로고침 ----------
  // 전자칠판: 1분마다 확인, 게임·받아쓰기·의견 보드 중이 아닐 때 자동 새로고침 / 학생 앱: 앱으로 돌아올 때(백그라운드→화면) 바로 새로고침, 쓰는 중에 새 버전이 나오면 작은 알림 줄을 띄움
  (function () {
    var cur = window.BUILD, pending = false; if (!cur) return;
    function isKiosk() { return document.body.classList.contains('kiosk'); }
    function busy() { return !!document.querySelector('.gm-root, .bd-root, .ks-jnote.rec, .ks-recbadge, .ks-modal, input:focus, textarea:focus, .modal, .jr-modal'); }
    var lastTouch = Date.now(); ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { lastTouch = Date.now(); }, true); });
    function idleLong() { return Date.now() - lastTouch > 180000 && !document.querySelector('.gm-root, .ks-jnote.rec, .ks-recbadge'); }   // 3분 동안 아무도 안 만졌으면(창이 열려 있거나 입력칸이 선택된 채 방치돼도) 새 버전으로 바꿈 — 게임·받아쓰기 중만 제외
    function reload() { try { location.reload(); } catch (e) {} }
    function banner() {
      if (document.getElementById('updbar')) return;
      var b = h('button', { id: 'updbar', class: 'updbar', type: 'button', text: '🔄 새 버전이 나왔어요 · 눌러서 새로고침' }); b.addEventListener('click', reload); document.body.appendChild(b);
    }
    function onNew(returning) {
      pending = true;
      if (isKiosk()) { if (!busy() || idleLong()) reload(); return; }
      if (returning && !busy()) { reload(); return; }   // 앱으로 막 돌아온 순간엔 바로
      banner();
    }
    function check(returning) {
      fetch('/api/version', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.v && j.v !== cur) onNew(returning === true); }).catch(function () {});
    }
    var bootAt = Date.now();   // 24시간 넘게 켜 둔 칠판은 아무도 안 만지는 틈(3분 유휴·창 없음)에 한 번 새로고침: 메모리 누적·오래된 화면 방지
    setInterval(function () { if (pending && isKiosk() && (!busy() || idleLong())) { reload(); return; } if (isKiosk() && Date.now() - bootAt > 86400000 && !busy() && idleLong()) { reload(); return; } if (isKiosk() || !document.hidden) check(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; check(true); });   // 앱으로 돌아왔을 때 바로 확인
    window.addEventListener('focus', function () { check(true); });
  })();
})();
