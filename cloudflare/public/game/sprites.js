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

  function build(name, group, team, flash) {
    var key = name + '|' + group + '|' + team + '|' + flash;
    if (cache[key]) return cache[key];
    var h = hash(name), hair = HAIRS[h % HAIRS.length], skin = SKINS[(h >> 3) % SKINS.length];
    var shirt = team === 1 ? '#e11d48' : (SHIRT[group] || '#94a3b8'), head = HEAD[group] || {};
    var map = { o: '#1b1626', h: hair, s: skin, e: '#1b1626', u: shirt, a: '#ffffff', d: team === 1 ? '#7f1d3a' : '#2b3558' };
    var cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; var c = cv.getContext('2d');
    function px(x, y, col) { c.fillStyle = flash ? '#ffffff' : col; c.fillRect(x, y, 1, 1); }
    BODY.forEach(function (row, y) {
      for (var x = 0; x < 10; x++) {
        var ch = row.charAt(x); if (ch === '.') continue;
        var col = map[ch];
        if (head.rows && head.rows.indexOf(y) >= 0 && (ch === 'h' || (y === 3 && ch === 'o'))) col = head.col;   // 머리 장식
        if (ch === 'h' && y >= 2 && y <= 3 && (x === 1 || x === 8)) col = shade(hair, 0.8);
        px(3 + x, y, col);
      }
    });
    if (head.glass) { px(6, 5, '#e2e8f0'); px(7, 5, '#e2e8f0'); px(10, 5, '#e2e8f0'); px(11, 5, '#e2e8f0'); }   // 안경
    var it = ITEM[group] || ITEM['교양'];
    it.forEach(function (row, y) { for (var x = 0; x < 5; x++) { var ch = row.charAt(x); if (ch !== '.') px(11 + x, 8 + y, PAL[ch]); } });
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
