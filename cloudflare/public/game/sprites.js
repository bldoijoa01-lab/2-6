/* 수강신청 체스 도트 스프라이트 (16x16, 외부 이미지 없이 코드로 생성)
   - 몸통: 공통 교복 학생. 교과(군)마다 옷 색 · 소품 · 머리 장식이 다름
   - 과목 이름 해시로 머리색/피부색이 달라져 110개 과목이 서로 다른 캐릭터처럼 보임 */
(function () {
  var PAL = { k: '#1b1626', w: '#ffffff', x: '#94a3b8', n: '#a16207', r: '#ef4444', y: '#facc15', g: '#22c55e', b: '#3b82f6', c: '#22d3ee', p: '#a855f7', o: '#fb923c' };
  var HAIRS = ['#2b2118', '#5b3a1e', '#a8651f', '#161a2b', '#7c3aed', '#be3a4a'];
  var SKINS = ['#ffd9b8', '#f1c08e', '#c98f5f'];
  // 머리·얼굴·교복 (몸통 10칸, 좌우 3칸 여백) — o 외곽선 h 머리 s 피부 e 눈 u 교복 a 포인트 d 바지
  var BODY = [
    '..........',
    '.oooooooo.',
    'ohhhhhhhho',
    'ohhhhhhhho',
    'ohhsssshho',
    'osesssseso',
    'osssssssso',
    '.osssssso.',
    '.ouuuuuuo.',
    'ouuuuuuuuo',
    'ouuuaauuuo',
    'ouuuaauuuo',
    'ouuuuuuuuo',
    '.oddddddo.',
    '.odd..ddo.',
    '.oo....oo.'
  ];
  // 손에 든 5x5 소품 (오른쪽 아래)
  var ITEM = {
    '국어': ['nnnnn', 'nwwwn', 'nwkwn', 'nwwwn', 'nnnnn'],
    '수학': ['xxxxx', 'xcccx', 'xxxxx', 'xkxkx', 'xxxxx'],
    '영어': ['bbbbb', 'bwbwb', 'bwwwb', 'bwbwb', 'bbbbb'],
    '사회': ['.ccc.', 'cggcc', 'cgcgc', 'ccggc', '.ccc.'],
    '과학': ['..w..', '..w..', '.ggg.', 'ggggg', '.ggg.'],
    '체육': ['.rrr.', 'rrkrr', 'rkkkr', 'rrkrr', '.rrr.'],
    '예술': ['.ppp.', 'pyprp', 'pppbp', 'pgppp', '.ppp.'],
    '기술가정정보': ['xxxxx', 'xcccx', 'xcccx', 'xxxxx', 'kkkkk'],
    '제2외국어': ['nrrrr', 'nrrrr', 'nwwww', 'nwwww', 'n....'],
    '교양': ['rr.rr', 'rrrrr', 'rrrrr', '.rrr.', '..r..']
  };
  // 머리 장식: [행 번호들, 색] (머리띠·베레모 등)
  var HEAD = {
    '체육': { rows: [3], col: '#ef4444' },
    '예술': { rows: [1, 2], col: '#a855f7' },
    '기술가정정보': { rows: [3], col: '#22d3ee' },
    '과학': { rows: [4], col: '#e2e8f0', glass: true },
    '수학': { rows: [], glass: true }
  };
  var SHIRT = { '국어': '#fb7185', '수학': '#60a5fa', '영어': '#34d399', '사회': '#fbbf24', '과학': '#a78bfa', '체육': '#f97316', '예술': '#f472b6', '기술가정정보': '#2dd4bf', '제2외국어': '#818cf8', '교양': '#a3e635' };
  var cache = {};

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(v) { return Math.max(0, Math.min(255, Math.round(v * f))); } return '#' + ((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1); }

  // ---- 32x32 고해상도 도트 (셰이딩 + 자동 외곽선) ----
  var STY = ['short', 'bob', 'spiky', 'long'];
  function build(name, group, team, flash) {
    var key = name + '|' + group + '|' + team + '|' + flash;
    if (cache[key]) return cache[key];
    var h = hash(name), hair = HAIRS[h % HAIRS.length], skin = SKINS[(h >>> 3) % SKINS.length], sty = STY[(h >>> 6) % STY.length];
    var shirt = team === 1 ? '#e11d48' : (SHIRT[group] || '#94a3b8'), head = HEAD[group] || {}, pants = team === 1 ? '#7f1d3a' : '#2b3558';
    var N = 32, A = []; for (var yy = 0; yy < N; yy++) A.push(new Array(N).fill(null));
    function P(x, y, col) { if (x >= 0 && x < N && y >= 0 && y < N) A[y][x] = col; }
    function R(x, y, w, hh, col) { for (var j = 0; j < hh; j++) for (var i = 0; i < w; i++) P(x + i, y + j, col); }
    function spans(y0, list, col) { list.forEach(function (sp, j) { for (var x = sp[0]; x <= sp[1]; x++) P(x, y0 + j, col); }); }
    var hl = shade(hair, 1.45), hd = shade(hair, 0.72), sd = shade(skin, 0.86), ud = shade(shirt, 0.78), uh = shade(shirt, 1.18);
    // 다리 + 신발
    R(12, 27, 3, 3, pants); R(17, 27, 3, 3, pants); R(12, 29, 3, 1, shade(pants, 0.8)); R(17, 29, 3, 1, shade(pants, 0.8));
    R(11, 30, 4, 2, '#f1f5f9'); R(17, 30, 4, 2, '#f1f5f9'); R(11, 31, 4, 1, '#94a3b8'); R(17, 31, 4, 1, '#94a3b8');
    // 치마/바지 윗단
    R(11, 24, 10, 3, pants); R(11, 26, 10, 1, shade(pants, 0.82));
    // 팔 + 손
    R(8, 18, 3, 7, shirt); R(8, 18, 1, 7, ud); R(8, 25, 3, 2, skin); R(21, 18, 3, 7, shirt); R(23, 18, 1, 7, ud); R(21, 25, 3, 2, skin);
    // 몸통(교복) + 하이라이트/그림자
    R(11, 17, 10, 8, shirt); R(11, 17, 10, 1, uh); R(19, 18, 2, 7, ud); R(11, 23, 10, 2, ud);
    // 칼라 + 리본/타이
    R(13, 17, 6, 2, '#ffffff'); R(14, 19, 4, 1, '#e2e8f0'); R(15, 18, 2, 4, team === 1 ? '#fde68a' : '#ef4444'); R(15, 18, 1, 4, shade(team === 1 ? '#fde68a' : '#ef4444', 1.2)); R(14, 22, 4, 1, shade(shirt, 0.65));
    // 목
    R(14, 16, 4, 2, sd);
    // 머리: 뒷머리(스타일별) → 얼굴 → 앞머리
    if (sty === 'bob' || sty === 'long') { R(9, 8, 14, sty === 'long' ? 15 : 10, hair); R(9, 10, 2, sty === 'long' ? 13 : 8, hd); R(21, 10, 2, sty === 'long' ? 13 : 8, hd); }
    spans(3, [[12, 19], [10, 21], [9, 22], [8, 23]], hair);   // 정수리
    R(8, 7, 16, 3, hair);
    spans(10, [[9, 22], [9, 22], [9, 22], [9, 22], [10, 21], [10, 21], [11, 20]], skin);   // 얼굴
    R(9, 12, 1, 3, sd); R(22, 12, 1, 3, sd); R(10, 16, 12, 1, sd);
    // 앞머리
    R(9, 9, 14, 2, hair); R(9, 11, 3, 1, hair); R(20, 11, 3, 1, hair);
    if (sty === 'spiky') { P(11, 2, hair); P(15, 1, hair); P(16, 1, hair); P(20, 2, hair); R(13, 2, 1, 1, hair); R(18, 2, 1, 1, hair); }
    if (sty === 'short') R(14, 11, 4, 1, hair);
    // 머리 하이라이트
    R(11, 5, 4, 1, hl); R(10, 7, 3, 1, hl); R(18, 4, 3, 1, hl); R(10, 9, 12, 1, hd);
    // 눈 (흰자 + 검은 눈동자 + 반짝)
    R(12, 12, 3, 3, '#ffffff'); R(18, 12, 3, 3, '#ffffff'); R(13, 12, 2, 3, '#1b1626'); R(19, 12, 2, 3, '#1b1626'); P(13, 12, '#ffffff'); P(19, 12, '#ffffff');
    // 볼터치 + 입
    R(11, 15, 2, 1, '#fb9aa0'); R(20, 15, 2, 1, '#fb9aa0'); R(15, 16, 2, 1, '#9b2c3c');
    // 교과 머리 장식
    if (group === '체육') { R(9, 9, 14, 2, '#ef4444'); R(9, 9, 14, 1, '#fca5a5'); }
    if (group === '예술') { R(8, 2, 16, 3, '#a855f7'); R(10, 1, 11, 1, '#a855f7'); R(8, 4, 16, 1, '#7e22ce'); R(18, 1, 2, 2, '#e9d5ff'); }
    if (group === '기술가정정보') { R(8, 8, 16, 1, '#22d3ee'); R(7, 9, 2, 5, '#0e7490'); R(23, 9, 2, 5, '#0e7490'); R(9, 8, 14, 1, '#67e8f9'); }
    if (head.glass) { R(11, 11, 5, 1, '#e2e8f0'); R(11, 15, 5, 1, '#e2e8f0'); R(11, 11, 1, 5, '#e2e8f0'); R(15, 11, 1, 5, '#e2e8f0'); R(17, 11, 5, 1, '#e2e8f0'); R(17, 15, 5, 1, '#e2e8f0'); R(17, 11, 1, 5, '#e2e8f0'); R(21, 11, 1, 5, '#e2e8f0'); R(16, 12, 1, 1, '#e2e8f0'); }
    // 손에 든 소품 (5x5 → 10x10)
    var it = ITEM[group] || ITEM['교양'];
    it.forEach(function (row, y) { for (var x = 0; x < 5; x++) { var ch = row.charAt(x); if (ch !== '.') { var col = PAL[ch]; R(21 + x * 2, 19 + y * 2, 2, 2, col); P(21 + x * 2, 19 + y * 2, shade(col, 1.25)); } } });
    // 외곽선 (바깥으로 1칸, 어두운 색)
    var out = A.map(function (r) { return r.slice(); }), oc = '#1b1626';
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      if (A[y][x]) continue;
      if ((y > 0 && A[y - 1][x]) || (y < N - 1 && A[y + 1][x]) || (x > 0 && A[y][x - 1]) || (x < N - 1 && A[y][x + 1])) out[y][x] = oc;
    }
    var cv = document.createElement('canvas'); cv.width = N; cv.height = N; var c = cv.getContext('2d');
    for (var y2 = 0; y2 < N; y2++) for (var x2 = 0; x2 < N; x2++) if (out[y2][x2]) { c.fillStyle = flash ? '#ffffff' : out[y2][x2]; c.fillRect(x2, y2, 1, 1); }
    return (cache[key] = cv);
  }

  window.Sprites = {
    canvas: function (name, group, team, flash) { return build(name, group, team || 0, flash ? 1 : 0); },
    url: function (name, group) { var k = 'url|' + name; return cache[k] || (cache[k] = build(name, group, 0, 0).toDataURL()); },
    /* 중심(cx, cy)에 scale 배로 그림. 발 위치가 cy 근처가 되도록 위로 올려 그림 */
    draw: function (ctx, name, group, cx, cy, scale, o) {
      o = o || {};
      var spr = build(name, group, o.team || 0, o.flash ? 1 : 0), w = 16 * scale, bob = o.bob ? Math.round(Math.sin(o.bob) * 0.7) * scale / 2 : 0;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(cx - w * 0.3), Math.round(cy + w * 0.38), Math.round(w * 0.6), Math.max(2, scale));   // 바닥 그림자
      ctx.drawImage(spr, Math.round(cx - w / 2), Math.round(cy - w / 2 + bob), w, w);
    }
  };
})();
