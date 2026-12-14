  // ---- 시간 제한 (롤체처럼): 준비 30초(초반 3라운드)·40초, 시간이 끝나면 자동으로 전투 시작. 전투도 38초 제한(시간 끝나면 남은 체력으로 판정) ----
  var tmLast = -1;
  function prepTotalSec() { return (gidx(G.sem, G.round)) < 3 ? 30 : 40; }
  function timerTick(dt) {
    var bar = document.getElementById('timeBar'); if (!bar) return;
    var show = false, frac = 0, left = 0, kind = 'prep';
    var blocked = !G || G.spec || G.finished || car || !document.getElementById('home').hidden || !document.getElementById('modal').hidden || lobbyEl;
    if (G && !blocked) {
      if (fight) {
        if (!fight.intro || fight.intro <= 0) { kind = 'fight'; show = true; left = Math.max(0, FT_END - fight.t); frac = left / FT_END; }
      } else if (G.pvp) {
        if (G.rs && G.rs.phase === 'prep' && !G.out) {
          left = Math.max(0, (G.phaseEndLocal - Date.now()) / 1000); G.prepTotal = Math.max(G.prepTotal || 0, left);
          show = true; frac = G.prepTotal ? Math.min(1, left / G.prepTotal) : 0;
        } else G.prepTotal = 0;
      } else {
        if (G.soloLeft == null) { G.soloTotal = prepTotalSec(); G.soloLeft = G.soloTotal; }
        if (!G.soloTotal) G.soloTotal = prepTotalSec();
        G.soloLeft = Math.max(0, G.soloLeft - dt); left = G.soloLeft; frac = left / G.soloTotal; show = true;
        if (G.soloLeft <= 0) { G.soloLeft = null; G.soloTotal = 0; if (!G.board.length) autoDeploy(); if (G.board.length) startCombat(); else { G.soloLeft = prepTotalSec(); G.soloTotal = G.soloLeft; } show = false; }
        var pill = document.getElementById('pillTimer'), ph = document.getElementById('timerPh'), ht = document.getElementById('hudTimer');
        if (show) { pill.hidden = false; ph.textContent = '🛒'; ht.textContent = Math.ceil(left); pill.classList.toggle('calm', left > 10); }
      }
    }
    if (G) G.prepLeftNow = (show && kind === 'prep') ? left : null;
    bar.hidden = !show;
    if (!show) { tmLast = -1; if (G && !G.pvp && !G.spec) document.getElementById('pillTimer').hidden = true; return; }
    var i = bar.firstElementChild; i.style.width = (frac * 100).toFixed(1) + '%';
    var danger = kind === 'prep' && left <= 5, warn = left <= 10;
    bar.className = 'tm-' + kind + (danger ? ' danger' : warn ? ' warn' : '');
    var sec = Math.ceil(left);
    if (kind === 'prep' && sec !== tmLast) { if (sec <= 5 && sec > 0 && window.Sfx26) Sfx26.play(sec <= 3 ? 'tickEnd' : 'tick'); }
    tmLast = sec;
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016); lastTime = now;
    if (fight) tickCombat(dt);
    timerTick(dt);
    if (cutIn) {
      cutIn.t -= dt;
      if (cutIn.t <= 0) { cutIn = null; if (!fight || !fight.banner) hideResultOverlay(); }
      else if (!fight || !fight.banner) drawCutInOverlay(cutIn);
    }
    if (G) drawArena(dt);
    drawSeaFx(now); drawMini(now);
  }

  function initTestBar() {
    hideHome();
    initNewGame(7777);
    G.gold = 99; G.magnets = 3; G.reforgers = 2;
    G.items = ['pencil', 'pen', 'eraser', 'ruler'];
    G.board = [
      { id: G.nextId++, name: '공통국어', star: 1, items: [], r: 1, c: 2 },
      { id: G.nextId++, name: '공통수학', star: 1, items: [], r: 2, c: 4 }
    ];
    G.orbs = [
      { k: 'gold', v: 4, gx: 2.2, gy: 5.5 },
      { k: 'item', v: 'sharp', gx: 5.2, gy: 5.5 }
    ];
    renderAll();
    var old = document.getElementById('testBar'); if (old) old.remove();
    var bar = document.createElement('div'); bar.id = 'testBar';
    var pxMode = 2;
    function tbtn(label, fn) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }
    tbtn('💰 +50골드', function () { G.gold += 50; renderAll(); });
    tbtn('⬆️ Lv+1', function () { G.lv = Math.min(9, lvOf() + 1); renderAll(); });
    tbtn('⭐ 합성 테스트', function () {
      var su = selUnit ? (selUnit.loc === 'board' ? G.board[selUnit.idx] : G.bench[selUnit.idx]) : (G.board[0] || G.bench.find(Boolean));
      var nm = su ? su.name : '공통국어';
      var need = su ? 2 : 3;
      for (var k = 0; k < need; k++) {
        var ei = G.bench.indexOf(null);
        if (ei >= 0) G.bench[ei] = { id: G.nextId++, name: nm, star: 1, items: [] };
      }
      checkMerges(); renderAll();
    });
    tbtn('🎒 템+3 / 🧲+1', function () {
      for (var k = 0; k < 3; k++) G.items.push(rollItemKey());
      G.magnets = (G.magnets || 0) + 1;
      renderAll();
    });
    tbtn('🔮 구슬 소환', function () {
      G.orbs = (G.orbs || []).concat([
        { k: 'gold', v: 5, gx: 2.0, gy: 5.2 },
        { k: 'item', v: rollItemKey(), gx: 3.7, gy: 5.6 },
        { k: 'xp', v: 2, gx: 5.4, gy: 5.2 }
      ]);
      renderAll();
    });
    tbtn('🗺️ 맵 전환', function () {
      G.sem = ((G.sem || 0) + 1) % 6;
      gToast('<b>' + curMap().name + '</b> 테마 전환', '', 2500);
      renderAll();
    });
    var pb = tbtn('🔍 도트(2x)', function () {
      pxMode = pxMode === 1 ? 2 : pxMode === 2 ? 3 : 1;
      if (window.__setPx) window.__setPx(pxMode);
      pb.textContent = '🔍 도트(' + pxMode + 'x)';
    });
    tbtn('🧬 증강', function () { openAugModal(Math.floor(Math.random() * AUG_ROUNDS.length), false); });
    tbtn('🎠 캐러셀', function () { if (!fight) { G.carDone = false; startDepartToCarousel(startCarousel); } });
    tbtn('🧑‍🏫 비밀모드', function () {
      G.secret = !G.secret; rollShopSlots(); renderAll();
      gToast('<b>' + (G.secret ? '🧑‍🏫 비밀모드 ON' : '📚 일반모드 ON') + '</b>', '', 2500);
    });
    tbtn('📺 중계 테스트', function () { bar.remove(); startSpecTest(); });
    tbtn('✕ 닫기', function () { bar.remove(); });
    document.body.appendChild(bar);
    gToast('<b>🧪 테스트 샌드박스</b><br><small>골드·합성·아이템·자석·구슬·맵·도트필터·비밀모드를 자유롭게 테스트하세요!</small>', 'syn', 5000);
  }

  fetch('./subjects.json').then(function (r) { return r.json(); }).then(function (data) {
    var merged = [], seenC = {};
    (data.subjects || []).forEach(function (s) {   // 공통과목은 1·2 학기 구분 없이 하나로 통합 (공통영어1·2 → 공통영어)
      if (s.type === '공통' || /\d+$/.test(s.name)) {   // 숫자 붙은 과목은 모두 통합 (체육1·2 → 체육, 스포츠 생활1·2 → 스포츠 생활)
        var base = s.name.replace(/\d+$/, ''); NAME_ALIAS[s.name] = base;
        if (seenC[base]) return; seenC[base] = 1;
        s = Object.assign({}, s, { name: base });
      }
      merged.push(s);
    });
    var SUBMAP = {
      '물리': ['물리학', '역학과 에너지', '전자기와 양자', '물리 과제연구'], '화학': ['화학', '물질과 에너지', '화학 반응의 세계', '화학 세미나'],
      '생명': ['생명과학', '세포와 물질대사', '생물의 유전', '생명과학세미나'], '지구': ['지구과학', '지구시스템과학', '행성우주과학', '천문학 세미나'],
      '역사': ['한국사', '세계사', '동아시아 역사 기행', '역사로 탐구하는 현대 세계'], '지리': ['세계시민과 지리', '한국지리 탐구', '여행지리', '기후변화와 지속가능한 세계'],
      '일반사회': ['통합사회', '정치', '경제', '사회문제 탐구', '사회와 문화', '법과 사회', '금융과 경제생활'], '윤리': ['윤리와 사상', '인문학과 윤리', '현대사회와 윤리', '윤리문제 탐구']
    };
    merged.forEach(function (s) { Object.keys(SUBMAP).forEach(function (k) { if (SUBMAP[k].indexOf(s.name) >= 0) s.sub = k; }); });   // 시너지용 세부 그룹 (도트·스킬은 s.group 그대로)
    // 챔피언 정리: 비슷한 과목을 합쳐 수를 줄임 (예전 저장·보드는 가까운 챔피언으로 자동 교체)
    var MERGE = { '인공지능 수학': '경제 수학', '전문 수학': '경제 수학', '수학과 문화': '수학과제 탐구', '심화 영어 독해와 작문': '심화 영어', '금융과 경제생활': '사회문제 탐구', '법과 사회': '정치',
      '음악과 미디어': '음악 연주와 창작', '미술과 매체': '미술 창작', '지식 재산 일반': '소프트웨어와 생활', '창의 공학 설계': '소프트웨어와 생활', '중국 문화': '중국어 회화', '일본 문화': '일본어 회화',
      '인간과 경제활동': '인간과 심리', '논술': '논리와 사고', '과학의 역사와 문화': '융합과학 탐구' };
    Object.keys(MERGE).forEach(function (k) { NAME_ALIAS[k] = MERGE[k]; });
    merged = merged.filter(function (s) { return !MERGE[s.name]; });
    // 속성: 모든 챔피언이 (교과 + 태그 1~2개 [+AI]) 2~3개 속성. 시너지 하나에 최대 9명
    var AI9 = ['기술･가정', '정보', '데이터 과학', '로봇과 공학세계', '인공지능 기초', '소프트웨어와 생활', '매체 의사소통', '융합과학 탐구', '경제 수학'];
    merged.forEach(function (s) { s.ai = AI9.indexOf(s.name) >= 0; });
    var TAGL = {
      '탱커': ['체육', '스포츠 과학', '스포츠 문화', '스포츠 생활', '한국사', '통합사회', '세계사', '윤리와 사상', '사회와 문화'],
      '근딜': ['공통국어', '문학', '화법과 언어', '독서와 작문', '문학과 영상', '기술･가정', '정보', '로봇과 공학세계', '데이터 과학'],
      '원딜': ['공통수학', '대수', '미적분Ⅰ', '미적분Ⅱ', '기하', '공통영어', '영어Ⅰ', '영어Ⅱ', '심화 영어'],
      '서포터': ['음악', '미술', '음악 연주와 창작', '미술 창작', '진로와 직업', '인간과 심리', '교육의 이해', '보건', '인간과 철학'],
      '실험': ['통합과학', '과학탐구실험', '물리학', '화학', '생명과학', '지구과학', '역학과 에너지', '물질과 에너지', '화학 반응의 세계'],
      '탐구': ['물리 과제연구', '화학 세미나', '생명과학세미나', '천문학 세미나', '수학과제 탐구', '융합과학 탐구', '주제 탐구 독서', '사회문제 탐구', '윤리문제 탐구'],
      '환경': ['생태와 환경', '기후변화와 환경생태', '기후변화와 지속가능한 세계', '한국지리 탐구', '세계시민과 지리', '여행지리', '지구시스템과학', '행성우주과학'],
      '글로벌': ['일본어', '중국어', '일본어 회화', '중국어 회화', '세계 문화와 영어', '영어 발표와 토론', '영미 문학 읽기', '미디어 영어', '동아시아 역사 기행'],
      '시사': ['경제', '정치', '경제 수학', '확률과 통계', '매체 의사소통', '역사로 탐구하는 현대 세계', '인문학과 윤리', '현대사회와 윤리', '독서 토론과 글쓰기'],
      '논리': ['전자기와 양자', '세포와 물질대사', '생물의 유전', '논리와 사고', '인공지능 기초', '소프트웨어와 생활'],
      '공통': ['공통국어', '공통수학', '공통영어', '한국사', '통합사회', '통합과학', '과학탐구실험']
    };
    merged.forEach(function (s) { s.tags = Object.keys(TAGL).filter(function (t) { return TAGL[t].indexOf(s.name) >= 0; }); });
    var NT = {
      '탱커': { ico: '🛡️', col: '#60a5fa', tiers: [2, 4, 6, 8], desc: '체력 +12/25/45/75% · 방어 +12/25/45/80', fx: [{ hp: .12, def: 12 }, { hp: .25, def: 25 }, { hp: .45, def: 45 }, { hp: .75, def: 80 }] },
      '근딜': { ico: '⚔️', col: '#f87171', tiers: [2, 4, 6, 8], desc: '공격 +12/26/45/75% · 흡혈 6/12/18/28%', fx: [{ atk: .12, ls: .06 }, { atk: .26, ls: .12 }, { atk: .45, ls: .18 }, { atk: .75, ls: .28 }] },
      '원딜': { ico: '🎯', col: '#34d399', tiers: [2, 4, 6, 8], desc: '공속 +14/30/52/85%', fx: [{ aspd: .14 }, { aspd: .30 }, { aspd: .52 }, { aspd: .85 }] },
      '서포터': { ico: '💚', col: '#f472b6', tiers: [2, 4, 6, 8], desc: '회복 1.5/3/5/8% · 보호막 +80/180/320/550', fx: [{ regen: .015, shield: 80 }, { regen: .03, shield: 180 }, { regen: .05, shield: 320 }, { regen: .08, shield: 550 }] },
      '실험': { ico: '⚗️', col: '#a78bfa', tiers: [2, 4, 6, 8], desc: '스킬피해 +15/32/58/95% · 마나 +4/8/12/18', fx: [{ skill: .15, mana: 4 }, { skill: .32, mana: 8 }, { skill: .58, mana: 12 }, { skill: .95, mana: 18 }] },
      '탐구': { ico: '🔎', col: '#fbbf24', tiers: [2, 4, 6, 8], desc: '공격 +10/22/40/68% · 치명 +8/18/30/50%', fx: [{ atk: .10, crit: .08 }, { atk: .22, crit: .18 }, { atk: .40, crit: .30 }, { atk: .68, crit: .50 }] },
      '환경': { ico: '🌿', col: '#4ade80', tiers: [2, 4, 6, 7], desc: '회복 1.5/3/5/7.5% · 방어 +12/26/45/70', fx: [{ regen: .015, def: 12 }, { regen: .03, def: 26 }, { regen: .05, def: 45 }, { regen: .075, def: 70 }] },
      '글로벌': { ico: '🌐', col: '#38bdf8', tiers: [2, 4, 6, 8], desc: '치명 +10/22/36/55% · 공속 +12/26/44/70%', fx: [{ crit: .10, aspd: .12 }, { crit: .22, aspd: .26 }, { crit: .36, aspd: .44 }, { crit: .55, aspd: .70 }] },
      '시사': { ico: '📰', col: '#fb923c', tiers: [2, 4, 6, 8], desc: '공격 +10/22/40/65% · 보호막 +100/220/380/600', fx: [{ atk: .10, shield: 100 }, { atk: .22, shield: 220 }, { atk: .40, shield: 380 }, { atk: .65, shield: 600 }] },
      '논리': { ico: '🧩', col: '#c084fc', tiers: [2, 4, 5], desc: '스킬피해 +18/40/70% · 마나 +6/12/18', fx: [{ skill: .18, mana: 6 }, { skill: .40, mana: 12 }, { skill: .70, mana: 18 }] },
      '공통': { ico: '📘', col: '#38bdf8', tiers: [2, 4, 6], desc: '체력·공격 +15/35/65% (6명 공속 +20%) · 매 라운드 +1/2/4학점', fx: [{ hp: .15, atk: .15 }, { hp: .35, atk: .35 }, { hp: .65, atk: .65, aspd: .2 }] }
    };
    Object.keys(NT).forEach(function (k) { var t = NT[k]; GROUP_META[k] = { ico: t.ico, col: t.col, tiers: t.tiers, skill: '속성', desc: t.desc, tag: true, fx: t.fx, all: false }; });
    ALL_SUBJECTS = merged;
    ALL_SUBJECTS.forEach(function (s) { SUB_MAP[s.name] = s; });
    if (window.SECRET) {   // 비밀모드: 쌤 유닛 + 태그 시너지
      var SE = window.SECRET;
      Object.keys(SE.TAGS).forEach(function (k) { var t = SE.TAGS[k]; GROUP_META[k] = { ico: t.ico, col: t.col, tiers: t.tiers, skill: '인성 격려', desc: t.desc, tag: true, fx: t.fx, all: !!t.all }; });
      SE.TEACHERS.forEach(function (t) { SUB_MAP[t.name] = t; });
    }
    Sprites.MOBS.forEach(function (m) { SUB_MAP[m.name] = { name: m.name, group: '잡몹', type: '잡몹', ai: false, mob: m }; });   // PvE 잡몹 (상점 풀에는 안 들어감)
    var qs = new URLSearchParams(location.search), urlRoom = (qs.get('room') || '').replace(/\D/g, '').slice(0, 4), urlSeed = qs.get('seed');
    if (qs.get('spec') === 'test' || qs.get('spectest') === '1') { startSpecTest(); rafId = requestAnimationFrame(loop); return; }
    if (specCode.length === 4) { startSpectate(specCode); rafId = requestAnimationFrame(loop); return; }
    var saved = loadState();
    if (saved) { var fixN = function (u) { if (u && NAME_ALIAS[u.name]) u.name = NAME_ALIAS[u.name]; }; (saved.board || []).forEach(fixN); (saved.bench || []).forEach(fixN); (saved.shop || []).forEach(function (x) { if (x && NAME_ALIAS[x.name]) x.name = NAME_ALIAS[x.name]; }); }
    if (saved && saved.pvp && !saved.pvpOver && !saved.finished && saved.room && !urlRoom) {   // 진행 중이던 방 대전 복귀
      G = saved; G._rngFn = makeRng(G.rngState || G.seed); renderAll();
      G.rs = null; G.fightRound = -1; pvpStart();
      gToast('<b>🔄 진행 중이던 방 #' + saved.room + '에 다시 연결했어요!</b>', 'syn', 3500);
    } else {
      var keep = saved && !saved.pvp && !saved.finished && !urlRoom && (!urlSeed || Number(urlSeed) === saved.seed) ? saved : null;
      initNewGame(urlSeed ? Number(urlSeed) : undefined);   // 뒤에 깔리는 빈 판 (방/연습에서 시작하면 새로 만들어짐)
      hm.saved = keep; showHome();
      if (qs.get('test') === '1') { initTestBar(); }
      else if (urlRoom) { homeMsg('방에 들어가는 중…'); joinAndLobby(urlRoom, true); }
      else {
        try {
          var lb = JSON.parse(localStorage.getItem('osong_tft_lobby') || 'null');
          if (lb && /^\d{4}$/.test(lb.code || '') && Date.now() - (lb.at || 0) < 600000) {
            homeMsg('이전 대기실 #' + lb.code + '에 재연결 중…'); joinAndLobby(lb.code, true);
          }
        } catch (e) {}
      }
    }
    rafId = requestAnimationFrame(loop);
    if (window.ChampModels && ChampModels.prewarm) setTimeout(function () { ChampModels.prewarm(); }, 1200);   // 챔피언 모델·스프라이트 캐시를 유휴 시간에 미리 채움 (perf)
  });

  var _errShown = 0;
  function showErrGuard(msg) {
    var now = Date.now();
    if (now - _errShown < 8000) return;
    _errShown = now;
    var el = document.getElementById('errGuard');
    if (!el) {
      el = document.createElement('div'); el.id = 'errGuard'; el.className = 'os-err-guard';
      document.body.appendChild(el);
    }
    var txt = String(msg || '알 수 없는 오류').slice(0, 90);
    el.innerHTML = '<span>⚠️ ' + esc(txt) + '</span><button type="button" class="eg-rel">🔄 새로고침</button><button type="button" class="eg-x">✕</button>';
    el.querySelector('.eg-rel').addEventListener('click', function () { location.reload(); });
    el.querySelector('.eg-x').addEventListener('click', function () { el.remove(); });
  }
  window.addEventListener('error', function (e) { showErrGuard(e && e.message); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    showErrGuard(r && r.message ? r.message : String(r || '비동기 오류'));
  });
})();
