/* 도트 맵 배경 6종 (256x144 저해상도로 그려 화면 전체에 확대) — 사막 / 초원 / 설원 / 해변 / 화산 / 우주 */
(function () {
  var W = 256, H = 144;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var c, R;
  function px(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  function sky(cols, y1) { var n = cols.length, h = Math.ceil(y1 / n); cols.forEach(function (col, i) { px(0, i * h, W, h + 1, col); }); }
  function disc(cx, cy, r, col) { for (var y = -r; y <= r; y++) { var w = Math.floor(Math.sqrt(r * r - y * y)); px(cx - w, cy + y, w * 2 + 1, 1, col); } }
  function cloud(x, y, col, s) { s = s || 1; px(x + 2 * s, y, 8 * s, 2 * s, col); px(x, y + 2 * s, 14 * s, 2 * s, col); px(x + 4 * s, y - 1 * s, 6 * s, 2 * s, col); }
  function ridge(base, amp, f1, f2, ph, top, fill, shade) {
    for (var x = 0; x < W; x++) {
      var h = Math.round(base + Math.sin(x * f1 + ph) * amp + Math.sin(x * f2 + ph * 2.3) * amp * 0.45);
      px(x, h, 1, H + 30 - h, fill); px(x, h, 1, 1, top);
      if (shade) px(x, h + 1, 1, 2, shade);
    }
  }
  function peaks(base, hgt, n, seed, fill, cap, capH) {
    var r = rng(seed);
    for (var i = 0; i < n; i++) {
      var cx = (i + 0.3 + r() * 0.5) * (W / n), hh = hgt * (0.6 + r() * 0.5), half = hh * 1.1;
      for (var y = 0; y < hh; y++) { var w = Math.round(half * (y / hh)); px(cx - w, base - hh + y, w * 2 + 1, 1, (cap && y < capH) ? cap : fill); }
    }
  }
  function cactus(x, y, col, dk) { px(x, y - 14, 3, 14, col); px(x - 4, y - 10, 2, 6, col); px(x - 4, y - 5, 5, 2, col); px(x + 3, y - 12, 2, 6, col); px(x + 3, y - 7, 4, 2, col); px(x + 1, y - 14, 1, 14, dk); }
  function tree(x, y, leaf, leaf2, trunk) { px(x - 1, y - 6, 3, 7, trunk); disc(x, y - 11, 6, leaf); disc(x - 2, y - 13, 3, leaf2); }
  function pine(x, y, leaf, trunk, snow) { px(x, y - 3, 2, 4, trunk); for (var i = 0; i < 4; i++) { var w = 3 + i * 2, yy = y - 4 - (3 - i) * 4; px(x + 1 - w, yy + 4 * 0, w * 2, 3, leaf); if (snow) px(x + 1 - w, yy, w * 2, 1, snow); } }
  function palm(x, y) { for (var i = 0; i < 16; i++) px(x + Math.round(i * 0.2), y - i, 2, 1, '#8a5a2b'); var tx = x + 3; [[-9, -2], [-6, -5], [0, -6], [6, -4], [9, -1]].forEach(function (d) { px(tx, y - 16, 1, 1, '#2f9e44'); for (var k = 0; k < 9; k++) px(tx + d[0] * k / 9, y - 16 + d[1] * k / 9 + k * k * 0.05, 2, 1, '#2f9e44'); }); }
  function star(x, y, col) { px(x, y, 1, 1, col); }

  var SCENES = [
    function desert() {
      sky(['#ffe9a8', '#ffdc92', '#ffcf80', '#ffc070', '#ffb064', '#ffa25c'], 100);
      disc(196, 44, 22, '#ffd98a'); disc(196, 44, 15, '#fff0b8'); disc(196, 44, 10, '#fffadc');
      cloud(30, 24, '#fff3d0', 1); cloud(120, 34, '#ffedc4', 1);
      ridge(96, 5, 0.03, 0.07, 1, '#f4c27a', '#eaa95b');
      // 피라미드
      [[58, 96, 22], [86, 96, 14]].forEach(function (p) { for (var y = 0; y < p[2]; y++) { var w = Math.round(y * 1.1); px(p[0] - w, p[1] - p[2] + y, w, 1, '#e0a050'); px(p[0], p[1] - p[2] + y, w, 1, '#c68338'); } });
      ridge(110, 6, 0.045, 0.1, 2.5, '#f6c882', '#e8a45a', '#dc9650');
      ridge(124, 5, 0.05, 0.12, 4, '#f0b86a', '#dc9446', '#cf8838');
      cactus(34, 128, '#3f9e4f', '#2d7a3b'); cactus(176, 126, '#3f9e4f', '#2d7a3b'); cactus(228, 130, '#3f9e4f', '#2d7a3b');
      var r = rng(4); for (var i = 0; i < 60; i++) px(r() * W, 118 + r() * 24, 1, 1, '#c98a45');
    },
    function meadow() {
      sky(['#7fcfff', '#92d8ff', '#a6e0ff', '#bde8ff', '#d3f1ff', '#e6f8ff'], 100);
      disc(46, 34, 11, '#fff3a0'); disc(46, 34, 8, '#fffbd0');
      cloud(110, 22, '#ffffff', 1); cloud(180, 36, '#ffffff', 1); cloud(20, 56, '#f2fbff', 1);
      peaks(104, 40, 4, 7, '#a6b9ee', '#ffffff', 8);
      ridge(104, 5, 0.03, 0.08, 1, '#8fe06a', '#6cc84c');
      [24, 70, 150, 214].forEach(function (x) { tree(x, 108, '#2fa84f', '#47c866', '#8a5a2b'); });
      ridge(120, 4, 0.045, 0.1, 3, '#7ed957', '#58bb3e', '#4ba833');
      var r = rng(9); for (var i = 0; i < 40; i++) { var x = r() * W, y = 112 + r() * 28; px(x, y, 1, 1, ['#ff6fa8', '#ffe94d', '#ffffff'][i % 3]); }
    },
    function snow() {
      sky(['#a6d4ff', '#b8defe', '#cbe8ff', '#dcf1ff', '#ebf8ff', '#f4fbff'], 100);
      cloud(40, 20, '#ffffff', 1); cloud(150, 28, '#f6fcff', 1);
      peaks(106, 56, 3, 12, '#8aa6d8', '#ffffff', 16);
      peaks(112, 34, 5, 21, '#a7bde6', '#ffffff', 9);
      ridge(116, 3, 0.04, 0.09, 1, '#ffffff', '#eaf5ff');
      [30, 64, 196, 232].forEach(function (x, i) { pine(x, 116 + (i % 2) * 6, '#2e7d5a', '#6b4a2b', '#ffffff'); });
      ridge(130, 3, 0.05, 0.1, 2, '#ffffff', '#dcecf8', '#cfe2f2');
      var r = rng(3); for (var i = 0; i < 70; i++) px(r() * W, r() * H, 1, 1, '#ffffff');
    },
    function beach() {
      sky(['#6fd0ff', '#86daff', '#9ee3ff', '#b6ecff', '#cff4ff', '#e2fbff'], 84);
      disc(206, 30, 12, '#fff2a0'); disc(206, 30, 8, '#fffbd0');
      cloud(24, 22, '#ffffff', 1); cloud(110, 40, '#ffffff', 1);
      px(0, 84, W, 34, '#39b4e8'); px(0, 84, W, 2, '#8fe0ff');
      var r = rng(6); for (var i = 0; i < 60; i++) { var x = r() * W, y = 88 + r() * 28; px(x, y, 4, 1, '#8fe0ff'); }
      for (var y = 100; y < 118; y += 6) px(0, y, W, 1, '#2fa3d8');
      // 돛단배
      px(150, 80, 1, 12, '#6b4a2b'); for (var k = 0; k < 10; k++) px(151, 80 + k, 8 - Math.floor(k * 0.6), 1, '#ffffff'); px(144, 92, 18, 3, '#b0643a');
      ridge(120, 3, 0.04, 0.09, 2, '#fff0c0', '#f6dfa0', '#ecd08c');
      ridge(130, 3, 0.05, 0.1, 5, '#f6dfa0', '#ecd08c');
      palm(30, 122); palm(222, 126);
      for (var j = 0; j < 40; j++) px(r() * W, 124 + r() * 18, 1, 1, '#d9b870');
    },
    function volcano() {
      sky(['#2a0c1c', '#3d1222', '#55192a', '#74222a', '#9a3226', '#c4502a'], 100);
      cloud(20, 22, '#4a2030', 1); cloud(170, 18, '#4a2030', 1); cloud(110, 40, '#5c2832', 1);
      // 화산
      for (var y = 0; y < 70; y++) { var w = 14 + Math.round(y * 1.5); px(128 - w, 50 + y, w * 2, 1, y < 4 ? '#ff9a2a' : '#3a2230'); px(128 - w, 50 + y, 3, 1, '#2a1620'); }
      px(112, 50, 32, 3, '#ff7a1a'); for (var f = 0; f < 3; f++) px(128 + f * 4 - 4, 53, 2, 40 + f * 6, '#ff6a1a');
      disc(128, 40, 8, '#ff9a2a'); disc(128, 42, 5, '#ffd25a');
      ridge(112, 4, 0.04, 0.09, 1, '#5a3030', '#3a2024');
      ridge(124, 4, 0.05, 0.12, 4, '#4a2828', '#2c181c');
      px(0, 132, W, 40, '#ff6a1a'); px(0, 133, W, 1, '#ffb347');
      var r = rng(8); for (var i = 0; i < 50; i++) px(r() * W, r() * 130, 1, 1, ['#ffb347', '#ff7a1a'][i % 2]);
    },
    function space() {
      sky(['#070a24', '#0b1038', '#111647', '#1a1c5a', '#28206c', '#3a2a7e'], 110);
      var r = rng(15); for (var i = 0; i < 110; i++) star(r() * W, r() * 104, ['#ffffff', '#cfd8ff', '#ffe9a8'][i % 3]);
      disc(62, 44, 18, '#e8985a'); disc(62, 44, 13, '#f2b27a'); px(36, 44, 52, 2, '#ffd9a8'); px(40, 47, 44, 1, '#c97a44');
      disc(200, 30, 10, '#e8ecff'); disc(197, 28, 7, '#ffffff'); px(195, 33, 3, 2, '#c9d0f0');
      for (var s = 0; s < 14; s++) px(150 - s, 20 + s * 0.8, 1, 1, ['#ffffff', '#cfd8ff'][s % 2]);
      ridge(116, 6, 0.04, 0.1, 1, '#6a5ad0', '#443a9a');
      ridge(130, 5, 0.05, 0.12, 3, '#4f43b0', '#2c2570', '#3b3290');
      // 도시 실루엣 + 창문
      for (var b = 0; b < 16; b++) { var bx = 10 + b * 15, bh = 10 + ((b * 37) % 22); px(bx, 134 - bh, 9, bh + 40, '#1f1a55'); for (var w = 0; w < 5; w++) px(bx + 2 + (w % 2) * 4, 136 - bh + w * 4, 1, 2, '#ffe27a'); }
    }
  ];
  var cache = {};
  window.Scenes = {
    count: SCENES.length,
    draw: function (canvas, idx) {
      canvas.width = W; canvas.height = H;
      if (!cache[idx]) { var off = document.createElement('canvas'); off.width = W; off.height = H; c = off.getContext('2d'); c.translate(0, -28); SCENES[idx](); cache[idx] = off; }
      var g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); g.drawImage(cache[idx], 0, 0);
    }
  };
})();
