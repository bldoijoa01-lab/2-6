  // ---- 시너지 도감: 모든 시너지의 단계·효과·구성 과목을 검색/필터로 보기 ----
  function showSynDex() {
    var SE = window.SECRET && window.SECRET.TAGS || {}, secret = !!(G && G.secret);
    var cur = {}; try { calcSynergies(G.board).list.forEach(function (x) { cur[x.key || x.name] = x; }); } catch (e) {}
    function members(g, ai) {
      var out = [];
      Object.keys(SUB_MAP).forEach(function (nm) {
        var s = SUB_MAP[nm]; if (!s || s.mob || s.group === '잡몹') return;
        if (s.teacher && !secret) return;
        var hit = ai ? !!s.ai : (s.teacher ? (s.grp === g || (s.tags || []).indexOf(g) >= 0) : ((s.sub || s.group) === g || (s.tags || []).indexOf(g) >= 0));
        if (hit) out.push(nm);
      });
      return out;
    }
    var own = {}; if (G) G.board.concat(G.bench).forEach(function (u) { if (u) own[u.name] = 1; });
    function chip(nm) {   // 챔피언 칩: 도트 얼굴 + 이름 (코스트 색 테두리, 내가 가진 챔피언은 강조)
      var s = SUB_MAP[nm] || { group: '교양' }, c = 1; try { c = subjectCost(s); } catch (e) {}
      return '<span class="sd-chip c' + c + (own[nm] ? ' own' : '') + '" title="' + esc(nm) + ' · ' + c + '학점"><img alt="" src="' + Sprites.url(nm, s.group) + '"><small>' + esc(nm) + '</small></span>';
    }
    var cats = [{ k: 'subj', t: '📚 교과 시너지', l: [] }, { k: 'attr', t: '🏷️ 계열·속성', l: [] }, { k: 'spec', t: '🌟 특별 시너지', l: [] }];
    if (secret) cats.push({ k: 'tch', t: '🧑‍🏫 선생님 시너지', l: [] });
    Object.keys(GROUP_META).forEach(function (g) {
      var m = GROUP_META[g]; if (!m || m.tiers[0] >= 90 || g === '잡몹') return;
      var isT = !!SE[g]; if (isT && !secret) return;
      var c = isT ? (m.special || (SE[g] && SE[g].special) ? 'spec' : 'tch') : m.tag ? 'attr' : 'subj';
      cats.filter(function (x) { return x.k === c; })[0].l.push({ key: g, name: g, ico: m.ico, col: m.col, tiers: m.tiers, desc: m.desc, mem: members(g, false) });
    });
    var sp = cats.filter(function (x) { return x.k === 'spec'; })[0];
    sp.l.unshift({ key: 'AI', name: 'AI특화', ico: '🤖', col: '#67e8f9', tiers: [2, 4, 6, 8], desc: '공격·체력 +12/24/40/65% · 8명이면 전투 중 자율 학습', mem: members('', true) },
      { key: 'TRIO', name: '수능 트리오', ico: '👑', col: '#fde047', tiers: [3], desc: '국어·수학·영어가 모두 있으면 전 유닛 공격·체력 +12%', mem: members('국어', false).concat(members('수학', false), members('영어', false)).filter(function (n, i, a) { return a.indexOf(n) === i; }) },
      { key: 'FUSION', name: '융합 인재', ico: '🌈', col: '#f0abfc', tiers: [6], desc: '서로 다른 교과 6종 이상이면 전 유닛 올스탯 +28%', mem: [] });
    var body = '<div class="sd"><input id="sdQ" class="sd-q" type="search" placeholder="🔎 시너지·과목 이름 검색" autocomplete="off"><div class="sd-tabs" id="sdTabs"><button type="button" data-k="" class="on">전체</button>' + cats.map(function (c) { return '<button type="button" data-k="' + c.k + '">' + c.t.replace(/^\S+\s/, '') + '</button>'; }).join('') + '</div><div class="sd-list" id="sdList">' +
      cats.map(function (c) {
        return '<h4 data-c="' + c.k + '">' + c.t + ' <small>' + c.l.length + '</small></h4>' + c.l.map(function (x) {
          var st = cur[x.key], tl = x.tiers.filter(function (v) { return v < 90; }), badge = st ? (st.tier > 0 ? '<em class="on">발동 ' + st.tier + '단계 · ' + st.n + '명</em>' : '<em>' + st.n + '명 보유</em>') : '';
          var mem = x.mem.length ? '<div class="sd-m"><span class="sd-ml">필요한 챔피언 ' + x.mem.length + '명 · 가진 ' + x.mem.filter(function (nm) { return own[nm]; }).length + '명</span>' + x.mem.map(chip).join('') + '</div>' : (x.key === 'FUSION' ? '<div class="sd-m"><span class="sd-ml">서로 다른 교과 6종을 모으면 돼요 (아무 챔피언이나 가능)</span></div>' : '');
          return '<div class="sd-r" data-c="' + c.k + '" data-s="' + esc((x.name + ' ' + x.mem.join(' ')).toLowerCase()) + '" style="--c:' + (x.col || '#8f9cc8') + '"><i class="sd-ic">' + x.ico + '</i><div class="sd-b"><div class="sd-h"><b>' + esc(x.name) + '</b><span class="sd-t">' + tl.map(function (v, i) { return st && st.tier === i + 1 ? '<u>' + v + '</u>' : v; }).join(' › ') + '명</span>' + badge + '</div><div class="sd-d">' + esc(x.desc || '효과 설명 없음') + '</div>' + mem + '</div></div>';
        }).join('');
      }).join('') + '</div></div>';
    showModal('📖 시너지 도감', '같은 교과·계열 과목을 모으면 단계별 효과가 켜져요 · 효과 숫자는 단계 순서대로', body, [{ label: '닫기', pri: true }]);
    var m = document.getElementById('modal'); m.classList.add('dex-modal');
    var q = document.getElementById('sdQ'), tab = '';
    function apply() {
      var v = (q.value || '').trim().toLowerCase(), shown = {};
      Array.prototype.forEach.call(document.querySelectorAll('#sdList .sd-r'), function (r) { var ok = (!tab || r.dataset.c === tab) && (!v || r.dataset.s.indexOf(v) >= 0); r.style.display = ok ? '' : 'none'; if (ok) shown[r.dataset.c] = 1; });
      Array.prototype.forEach.call(document.querySelectorAll('#sdList h4'), function (h) { h.style.display = shown[h.dataset.c] ? '' : 'none'; });
    }
    q.addEventListener('input', apply);
    document.getElementById('sdTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.k; Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); apply(); });
  }
  window.__tftSynDex = showSynDex;

  var ALL_SUBJECTS = [];
  var SUB_MAP = {}, NAME_ALIAS = {};
  var G = null;
  var selUnit = null; // { loc: 'board'|'bench', r, c, idx }
  var selItemIdx = -1;
    var hoverCell = null;
  var fight = null; // active combat state
  var speedMul = 1;
  var rafId = 0;
  var lastTime = 0;

  var cv = document.getElementById('arena');
  var ctx = cv.getContext('2d');
  if (window.Fx2D) Fx2D.init(document.getElementById('fxCanvas'));

