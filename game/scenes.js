/* 도트 맵 6종 — 게임판이 놓인 "땅" 자체를 그린다 (240x180 저해상도 → 720x540으로 확대).
   수평선(HZ) 위는 하늘·원경, 아래는 전부 지면. 판은 이 지면 위에 칠해지는 전장이다. */
(function () {
  var W = 240, H = 230, HZ = 26;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var c;
  function px(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  function sky(cols, y1) { var n = cols.length, h = Math.ceil(y1 / n); cols.forEach(function (col, i) { px(0, i * h, W, h + 1, col); }); }
  function disc(cx, cy, r, col) { for (var y = -r; y <= r; y++) { var w = Math.floor(Math.sqrt(r * r - y * y)); px(cx - w, cy + y, w * 2 + 1, 1, col); } }
  function cloud(x, y, col) { px(x + 2, y, 8, 2, col); px(x, y + 2, 14, 2, col); px(x + 4, y - 1, 6, 2, col); }
  function ridge(base, amp, f1, f2, ph, top, fill, to) {
    for (var x = 0; x < W; x++) { var h = Math.round(base + Math.sin(x * f1 + ph) * amp + Math.sin(x * f2 + ph * 2.3) * amp * 0.45); px(x, h, 1, (to || HZ + 2) - h, fill); px(x, h, 1, 1, top); }
  }
  function peaks(base, hgt, n, seed, fill, cap, capH) {
    var r = rng(seed);
    for (var i = 0; i < n; i++) { var cx = (i + 0.3 + r() * 0.5) * (W / n), hh = hgt * (0.6 + r() * 0.5), half = hh * 1.1; for (var y = 0; y < hh; y++) { var w = Math.round(half * (y / hh)); px(cx - w, base - hh + y, w * 2 + 1, 1, (cap && y < capH) ? cap : fill); } }
  }
  function ground(col, top) { px(0, HZ, W, H - HZ, col); px(0, HZ, W, 1, top || col); }
  function scatter(n, seed, y0, y1, cols, w) { var r = rng(seed); for (var i = 0; i < n; i++) px(r() * W, y0 + r() * (y1 - y0), w || 1, 1, cols[i % cols.length]); }
  function at(x, y, s, fn) { c.save(); c.translate(x, y); c.scale(s, s); fn(); c.restore(); }
  function cactus() { px(0, -14, 3, 14, '#3f9e4f'); px(-4, -10, 2, 6, '#3f9e4f'); px(-4, -5, 5, 2, '#3f9e4f'); px(3, -12, 2, 6, '#3f9e4f'); px(3, -7, 4, 2, '#3f9e4f'); px(1, -14, 1, 14, '#2d7a3b'); }
  function rock(col, dk) { px(-5, -4, 10, 4, col); px(-3, -6, 6, 2, col); px(-5, -1, 10, 1, dk); }
  function tree() { px(-1, -6, 3, 7, '#8a5a2b'); disc(0, -11, 6, '#2fa84f'); disc(-2, -13, 3, '#47c866'); }
  function pine() { px(0, -3, 2, 4, '#6b4a2b'); for (var i = 0; i < 4; i++) { var w = 3 + i * 2, yy = -4 - (3 - i) * 4; px(1 - w, yy, w * 2, 3, '#2e7d5a'); px(1 - w, yy, w * 2, 1, '#ffffff'); } }
  function palm() { for (var i = 0; i < 16; i++) px(Math.round(i * 0.2), -i, 2, 1, '#8a5a2b'); [[-9, -2], [-6, -5], [0, -6], [6, -4], [9, -1]].forEach(function (d) { for (var k = 0; k < 9; k++) px(3 + d[0] * k / 9, -16 + d[1] * k / 9 + k * k * 0.05, 2, 1, '#2f9e44'); }); }
  function tuft(col) { px(0, -2, 1, 2, col); px(2, -3, 1, 3, col); px(-2, -2, 1, 2, col); }

  var SCENES = [
    function desert() {
      sky(['#ffe9a8', '#ffdc92', '#ffcf80', '#ffc070'], HZ);
      disc(186, 14, 11, '#ffd98a'); disc(186, 14, 8, '#fff0b8'); disc(186, 14, 5, '#fffadc'); cloud(26, 8, '#fff3d0'); cloud(120, 14, '#ffedc4');
      ridge(HZ - 2, 2, 0.06, 0.13, 1, '#f4c27a', '#eaa95b', HZ + 1);
      [[56, 20], [82, 12]].forEach(function (p) { for (var y = 0; y < p[1]; y++) { var w = Math.round(y * 1.1); px(p[0] - w, HZ - p[1] + y, w, 1, '#e0a050'); px(p[0], HZ - p[1] + y, w, 1, '#c68338'); } });
      ground('#ecc884', '#f6d79a');
      for (var y = HZ + 5; y < H; y += 7) { ridge(y, 1.5, 0.05, 0.11, y, '#f5d9a2', '#ecc884', y + 3); }
      scatter(120, 4, HZ + 2, H, ['#d9a85e', '#f8e0b0'], 1);
      at(14, 110, 2, cactus); at(226, 138, 2, cactus); at(30, 160, 1, rock.bind(null, '#b98547', '#8f6330')); at(205, 98, 1, cactus); at(212, 170, 1, rock.bind(null, '#b98547', '#8f6330'));
    },
    function meadow() {
      sky(['#7fcfff', '#92d8ff', '#a6e0ff', '#bde8ff'], HZ);
      disc(40, 12, 8, '#fff3a0'); disc(40, 12, 5, '#fffbd0'); cloud(100, 6, '#ffffff'); cloud(170, 14, '#ffffff'); cloud(10, 18, '#f2fbff');
      peaks(HZ, 18, 5, 7, '#a6b9ee', '#ffffff', 5);
      ridge(HZ - 1, 2, 0.06, 0.13, 1, '#8fe06a', '#6cc84c', HZ + 1);
      ground('#74d34f', '#8fe06a');
      var r = rng(11); for (var i = 0; i < 90; i++) { var x = r() * W, y = HZ + 3 + r() * (H - HZ - 4); at(x, y, 1, tuft.bind(null, ['#58bb3e', '#4ba833', '#9be873'][i % 3])); }
      for (var j = 0; j < 36; j++) px(r() * W, HZ + 4 + r() * (H - HZ), 1, 1, ['#ff6fa8', '#ffe94d', '#ffffff'][j % 3]);
      at(16, 100, 2, tree); at(224, 126, 2, tree); at(30, 170, 1, tree); at(214, 80, 1, tree);
    },
    function snow() {
      sky(['#a6d4ff', '#b8defe', '#cbe8ff', '#dcf1ff'], HZ);
      cloud(40, 6, '#ffffff'); cloud(150, 12, '#f6fcff');
      peaks(HZ, 24, 3, 12, '#8aa6d8', '#ffffff', 8); peaks(HZ + 1, 14, 5, 21, '#a7bde6', '#ffffff', 4);
      ground('#f4fbff', '#ffffff');
      for (var y = HZ + 6; y < H; y += 8) ridge(y, 1.5, 0.05, 0.12, y, '#ffffff', '#f4fbff', y + 4);
      scatter(90, 3, HZ, H, ['#c9def1', '#ffffff'], 1); scatter(60, 5, 0, H, ['#ffffff'], 1);
      at(14, 112, 2, pine); at(226, 140, 2, pine); at(28, 168, 1, pine); at(214, 92, 1, pine);
    },
    function beach() {
      sky(['#6fd0ff', '#86daff', '#9ee3ff', '#b6ecff'], HZ);
      disc(196, 12, 8, '#fff2a0'); disc(196, 12, 5, '#fffbd0'); cloud(26, 6, '#ffffff'); cloud(110, 14, '#ffffff');
      px(0, HZ - 4, W, 34, '#39b4e8'); px(0, HZ - 4, W, 2, '#8fe0ff');
      var r = rng(6); for (var i = 0; i < 40; i++) px(r() * W, HZ - 1 + r() * 26, 4, 1, '#8fe0ff');
      px(150, HZ - 12, 1, 12, '#6b4a2b'); for (var k = 0; k < 10; k++) px(151, HZ - 12 + k, 8 - Math.floor(k * 0.6), 1, '#ffffff'); px(144, HZ, 18, 3, '#b0643a');
      for (var y = HZ + 14; y < H; y += 1) { }
      px(0, HZ + 24, W, H - HZ - 24, '#f6dfa0'); ridge(HZ + 24, 2, 0.05, 0.1, 2, '#fff0c0', '#f6dfa0', HZ + 28);
      scatter(110, 8, HZ + 28, H, ['#d9b870', '#fff4cf'], 1);
      at(14, 112, 2, palm); at(224, 140, 2, palm); at(30, 168, 1, rock.bind(null, '#e8b8a0', '#c08870'));
    },
    function volcano() {
      sky(['#2a0c1c', '#3d1222', '#55192a', '#74222a'], HZ);
      cloud(20, 6, '#4a2030'); cloud(180, 4, '#4a2030'); cloud(100, 14, '#5c2832');
      for (var y = 0; y < 30; y++) { var w = 6 + Math.round(y * 0.9); px(120 - w, 2 + y, w * 2, 1, y < 2 ? '#ff9a2a' : '#3a2230'); px(120 - w, 2 + y, 2, 1, '#2a1620'); }
      px(112, 2, 16, 2, '#ff7a1a'); disc(120, -2, 6, '#ffb347'); px(118, 4, 2, 24, '#ff6a1a'); px(124, 4, 2, 18, '#ff6a1a');
      ridge(HZ - 1, 2, 0.06, 0.13, 1, '#5a3030', '#3a2024', HZ + 1);
      ground('#4a3642', '#6a4c5a');
      scatter(160, 9, HZ + 2, H, ['#3a2832', '#5a4452', '#2c1c24'], 2);
      // 용암 균열
      var r = rng(2); [[20, 40], [210, 60], [30, 130], [205, 150], [60, 168]].forEach(function (p) { var x = p[0], y = p[1]; for (var i = 0; i < 22; i++) { px(x, y, 3, 2, '#ff6a1a'); px(x, y, 1, 1, '#ffd25a'); x += (r() < 0.5 ? 2 : -1); y += 3; } });
      scatter(50, 4, 0, H, ['#ffb347', '#ff7a1a'], 1);
    },
    function space() {
      sky(['#070a24', '#0b1038', '#111647', '#1a1c5a'], HZ);
      var r = rng(15); for (var i = 0; i < 80; i++) px(r() * W, r() * HZ, 1, 1, ['#ffffff', '#cfd8ff', '#ffe9a8'][i % 3]);
      disc(36, 12, 9, '#e8985a'); disc(36, 12, 6, '#f2b27a'); px(22, 12, 28, 1, '#ffd9a8'); disc(196, 10, 6, '#e8ecff'); disc(194, 9, 4, '#ffffff');
      for (var b = 0; b < 15; b++) { var bx = 4 + b * 16, bh = 6 + ((b * 37) % 14); px(bx, HZ - bh, 9, bh + 2, '#1f1a55'); for (var w = 0; w < 4; w++) px(bx + 2 + (w % 2) * 4, HZ - bh + 2 + w * 3, 1, 1, '#ffe27a'); }
      ground('#3a3f8a', '#8ff0ff');
      for (var y = HZ + 8; y < H; y += 10) px(0, y, W, 1, '#4a50a8');
      for (var x = 0; x < W; x += 16) px(x, HZ, 1, H - HZ, '#4a50a8');
      scatter(40, 6, HZ + 2, H, ['#6a72d0', '#2c3272'], 2);
      for (var k = 0; k < 7; k++) { var lx = 10 + k * 36, ly = 100 + (k * 23) % 70; px(lx, ly, 3, 3, '#8ff0ff'); px(lx + 1, ly + 1, 1, 1, '#ffffff'); }
    }
  ];
  // 판 바깥 페이지 배경(위→수평선→아래) — 아레나 이미지 가장자리가 자연스럽게 번지도록
  var BG = [['#ffe9a8', '#ffcf80', '#ecc884'], ['#7fcfff', '#bde8ff', '#74d34f'], ['#a6d4ff', '#dcf1ff', '#f4fbff'], ['#6fd0ff', '#b6ecff', '#f6dfa0'], ['#2a0c1c', '#74222a', '#4a3642'], ['#070a24', '#1a1c5a', '#3a3f8a']];
  var cache = {};
  window.Scenes = {
    bg: function (i) { return BG[i]; }, count: SCENES.length, W: W, H: H, HZ: HZ,
    css: function (i, hz) { var b = BG[i]; hz = Math.round(hz || 140); return 'linear-gradient(180deg,' + b[0] + ' 0px,' + b[1] + ' ' + Math.round(hz * 0.8) + 'px,' + b[2] + ' ' + hz + 'px,' + b[2] + ' 100%) fixed'; },
    canvas: function (idx) {
      if (!cache[idx]) { var off = document.createElement('canvas'); off.width = W; off.height = H; c = off.getContext('2d'); SCENES[idx](); cache[idx] = off; }
      return cache[idx];
    }
  };
})();
