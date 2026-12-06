/* 도트 아이콘 (8x8 + 자동 외곽선). 이모지를 쓰지 않고 화면의 모든 이모지 문자를 도트 그림으로 바꿔 준다.
   - DOM: MutationObserver가 텍스트 안의 이모지를 <img class="px-ic">로 치환
   - 캔버스: Icons.canvas(name)을 drawImage로 그림 */
(function () {
  var PAL = { k: '#2b2347', w: '#ffffff', W: '#cbd5e1', r: '#ef4444', R: '#b91c1c', o: '#fb923c', y: '#facc15', Y: '#ca8a04', g: '#22c55e', G: '#15803d', b: '#3b82f6', B: '#1d4ed8', c: '#22d3ee', p: '#a855f7', P: '#7e22ce', m: '#f472b6', n: '#b9792f', N: '#6b3f12', s: '#ffd9b8', x: '#94a3b8', X: '#64748b', l: '#a3e635' };
  var G8 = {
    heart: ['.rr..rr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrR', '.rrrrrR.', '..rrrR..', '...rR...', '........'],
    coin: ['..yyyy..', '.yyYYyy.', 'yyyYyyyy', 'yyyYYyyy', 'yyyyyYyy', 'yyYYYyyy', '.yyyyyy.', '..yyyy..'],
    user: ['..ssss..', '.ssssss.', '.ssssss.', '..ssss..', '.bbbbbb.', 'bbbbbbbb', 'bbbbbbbb', '.bb..bb.'],
    clock: ['..wwww..', '.wwwkww.', 'wwwwkwww', 'wwwwkkww', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '..wwww..'],
    cart: ['k.......', 'kkxxxxxx', '.kxxxxxX', '..xxxxXX', '..xxxxX.', '...kkk..', '..k..k..', '..y..y..'],
    sword: ['......ww', '.....www', '....www.', '...www..', 'y.www...', '.yww....', '.nY.....', 'n.......'],
    shield: ['bbbbbbbb', 'bwwbbbbb', 'bwbbbbbB', 'bbbbbbbB', '.bbbbbB.', '.bbbbbB.', '..bbbB..', '...bB...'],
    star: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyYYyy.', '.yy..yy.', '........'],
    bolt: ['....yy..', '...yy...', '..yyy...', '.yyyyyy.', '...yyy..', '..yy....', '..y.....', '.y......'],
    fire: ['...r....', '..rr.r..', '..rrrr..', '.rroorr.', '.roooor.', '.royyor.', '..oyyo..', '...oo...'],
    book: ['.rrrrrr.', 'rrwwwwwR', 'rrwkwkwR', 'rrwwwwwR', 'rrwkwkwR', 'rrwwwwwR', '.RRRRRR.', '........'],
    tri: ['y.......', 'yy......', 'yyy.....', 'yYyy....', 'yyyyy...', 'yYyYyy..', 'yyyyyyy.', '........'],
    abc: ['..bbbb..', '.bbbbbb.', '.bb..bb.', '.bb..bb.', '.bbbbbb.', '.bb..bb.', '.bb..bb.', '........'],
    globe: ['..bbbb..', '.bggbbb.', 'bgggbbbb', 'bbggggbb', 'bbbgggbb', '.bbgbbb.', '..bbbb..', '........'],
    flask: ['..wwww..', '...ww...', '...ww...', '..pppp..', '.pppppp.', 'pppwpppp', 'pppppppp', '.pppppp.'],
    ball: ['..wwww..', '.wwkkww.', 'wwkwwkww', 'wkwwwwkw', 'wwkwwkww', '.wwkkww.', '..wwww..', '........'],
    palette: ['..nnnn..', '.nnnnnnn', 'nrnnynnn', 'nnnnnnnn', 'nbnnnnnn', 'nnngnnn.', '.nnnnn..', '........'],
    chip: ['.x.x.x..', 'xxxxxxx.', 'xcccccx.', 'xcXXXcx.', 'xcXXXcx.', 'xcccccx.', 'xxxxxxx.', '.x.x.x..'],
    speech: ['.wwwwww.', 'wwwwwwww', 'wwkwkwkw', 'wwwwwwww', '.wwwwww.', '..ww....', '.w......', '........'],
    sprout: ['..gg.gg.', '.ggggggg', '..gggg..', '...gG...', '...gG...', '..nnnn..', '.nnnnnn.', '.nnnnnn.'],
    robot: ['...y....', '..xxxx..', '.xxxxxx.', '.xcxxcx.', '.xxxxxx.', '.xkkkkx.', '..xxxx..', '.xx..xx.'],
    crown: ['y..y..y.', 'yy.yy.yy', 'yyyyyyyy', 'yyyyyyyy', 'yrYyyrYy', 'yyyyyyyy', 'yyyyyyyy', '........'],
    rainbow: ['..rrrr..', '.roooor.', 'royyyyor', 'rogggyor', 'rog..gor', 'rob..bor', 'bb....bb', '........'],
    link: ['..xxx...', '.x...x..', '.x...xxx', '..xxx..x', '...x...x', '...xxxxx', '........', '........'],
    pencil: ['......rr', '.....ryr', '....yyr.', '...yyy..', '..yyy...', '.syy....', 'sNy.....', 'N.......'],
    pen: ['......bb', '.....bBb', '....bbb.', '...bbb..', '..bbb...', '.kbb....', 'kk......', '........'],
    bandage: ['........', '.ssssss.', 'ssswwsss', 'sswkkwss', 'ssswwsss', '.ssssss.', '........', '........'],
    eraser: ['........', '..mmmmm.', '.mmmmmm.', 'mwwwwmm.', 'wwwwwmm.', 'wwwwww..', '........', '........'],
    gear: ['..x..x..', '.xxxxxx.', 'xxxkkxxx', '.xkxxkx.', '.xkxxkx.', 'xxxkkxxx', '.xxxxxx.', '..x..x..'],
    watch: ['..XXXX..', '..XXXX..', '.xxxxxx.', 'xxcccxxx', 'xxcwcxxx', 'xxcccxxx', '.xxxxxx.', '..XXXX..'],
    sparkle: ['...y....', '...y....', '..yyy...', 'yyyyyyy.', '..yyy...', '...y.y..', '.....yy.', '.....y..'],
    zzz: ['.ppppp..', '....p...', '...p....', '..ppppp.', '........', '.....yy.', '......y.', '.....yy.'],
    mute: ['.xxxxxr.', 'xxxxxrxx', 'xxxxrxxx', 'xxxrxxxx', 'xxrxxxx.', '.rxxxx..', 'r.xx....', '........'],
    plus: ['..gggg..', '..gggg..', 'gggggggg', 'gggggggg', 'gggggggg', 'gggggggg', '..gggg..', '..gggg..'],
    check: ['........', '......gg', '.....ggg', 'g...ggg.', 'gg.ggg..', '.ggg....', '..g.....', '........'],
    lock: ['..yyyy..', '.y....y.', '.y....y.', 'yyyyyyyy', 'yyykkyyy', 'yyykkyyy', 'yyyyyyyy', 'yyyyyyyy'],
    unlock: ['..yyyy..', '.y....y.', '.y......', 'yyyyyyyy', 'yyykkyyy', 'yyykkyyy', 'yyyyyyyy', 'yyyyyyyy'],
    dice: ['wwwwwwww', 'wkwwwwkw', 'wwwwwwww', 'wwwkwwww', 'wwwwwwww', 'wkwwwwkw', 'wwwwwwww', 'wwwwwwww'],
    bag: ['..nnnn..', '.n....n.', 'nnnnnnnn', 'nnYYYYnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', '.nnnnnn.'],
    tree: ['..gggg..', '.gggggg.', 'gggGgggg', 'gggggGgg', '.gggggg.', '...nn...', '...nn...', '..nnnn..'],
    cloud: ['........', '..www...', '.wwwwww.', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '........', '........'],
    flower: ['..mm....', '.mmmm.m.', 'mmyymmmm', '.mmmm.m.', '..mm....', '..g.....', '..g.....', '.gg.....'],
    chair: ['n.......', 'n.......', 'nnnnnn..', 'nnnnnn..', 'n....n..', 'n....n..', 'n....n..', 'n....n..'],
    bell: ['...yy...', '..yyyy..', '.yyyyyy.', '.yyyyyy.', '.yyyyyy.', 'yyyyyyyy', '........', '...yy...'],
    scope: ['....xxx.', '...xxxx.', '..xxxx..', '.xxxx...', 'xxxx....', '.x.x....', 'x...x...', 'x...x...'],
    candle: ['...o....', '..oyo...', '..oyo...', '..www...', '..www...', '..www...', '..www...', '.nnnnn..'],
    scroll: ['nnnnnnnn', '.wwwwww.', '.wkwkkw.', '.wwwwww.', '.wkkwkw.', '.wwwwww.', 'nnnnnnnn', '........'],
    feather: ['......cc', '....cccc', '...cccc.', '..cccc..', '.cccc...', 'ccc.....', 'c.......', 'n.......'],
    bento: ['kkkkkkkk', 'kwwrrggk', 'kwwrrggk', 'kkkkkkkk', 'kyyoobbk', 'kyyoobbk', 'kkkkkkkk', '........'],
    rice: ['...ww...', '..wwww..', '.wwwwww.', 'wwwwwwww', 'wwwkkwww', 'wwkkkkww', '.kkkkkk.', '........'],
    milk: ['..bbbb..', '.bwwwwb.', '.bwwwwb.', '.bbbbbb.', '.bwwwwb.', '.bwwwwb.', '.bwwwwb.', '.bbbbbb.'],
    apple: ['....g...', '..gg....', '.rrrrrr.', 'rrwrrrrr', 'rrrrrrrr', 'rrrrrrrR', '.rrrrrR.', '..rr.R..'],
    moon: ['..yyyy..', '.yyy....', 'yyy.....', 'yyy.....', 'yyy.....', '.yyy....', '..yyyyy.', '........'],
    cap: ['...BB...', '.BBBBBB.', 'BBBBBBBB', '.BBBBBB.', '..BBBB..', 'y.......', 'y.......', 'yy......'],
    pin: ['..rrrr..', '.rrwwrr.', '.rrwwrr.', '.rrrrrr.', '..rrrr..', '...rr...', '...r....', '........'],
    trophy: ['y.yyyy.y', 'yyyyyyyy', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '...yy...', '..yyyy..', '.YYYYYY.'],
    eye: ['........', '.wwwwww.', 'wwwbbwww', 'wwbkkbww', 'wwwbbwww', '.wwwwww.', '........', '........'],
    house: ['...rr...', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', '.wwwwww.', '.wwnnww.', '.wwnnww.', '.wwnnww.'],
    key: ['.yyy....', 'y...y...', 'y...y...', '.yyy....', '..y.....', '..yy....', '..y.....', '..yy....'],
    clip: ['..xxxx..', '.wwwwww.', '.wkkkkw.', '.wwwwww.', '.wkkkkw.', '.wwwwww.', '.wkkkkw.', '.wwwwww.'],
    bulb: ['..yyyy..', '.yyyyyy.', '.yyyyyy.', '.yyyyyy.', '..yyyy..', '..xxxx..', '..xxxx..', '...xx...'],
    flag: ['nrrrrr..', 'nrrrrrr.', 'nrrrrr..', 'nrrrr...', 'n.......', 'n.......', 'n.......', 'n.......'],
    refresh: ['..bbbb..', '.b....bb', 'b.....bb', 'b....bbb', 'b.......', '.b....b.', '..bbbb..', '........'],
    q: ['..yyyy..', '.yy..yy.', '.....yy.', '....yy..', '...yy...', '...yy...', '........', '...yy...'],
    target: ['..rrrr..', '.rwwwwr.', 'rwrrrrwr', 'rwrwwrwr', 'rwrwwrwr', 'rwrrrrwr', '.rwwwwr.', '..rrrr..'],
    boom: ['y..y..y.', '.yyoyyy.', 'yyooooyy', '.yooooy.', 'yyooooyy', '.yyoyyy.', 'y..y..y.', '........'],
    gift: ['..rr.rr.', '..rrrrr.', 'yyyyyyyy', 'rrrryrrr', 'rrrryrrr', 'rrrryrrr', 'rrrryrrr', 'rrrryrrr'],
    clover: ['.gg..gg.', 'gggggggg', '.gggggg.', 'gggggggg', '.gg..gg.', '...gg...', '...g....', '...g....'],
    pill: ['......rr', '.....rrr', '....rrrw', '...rrrww', '..rwwww.', '.wwwww..', 'wwwww...', 'www.....'],
    safe: ['xxxxxxxx', 'xXXXXXXx', 'xXyyyyXx', 'xXyYYyXx', 'xXyyyyXx', 'xXXXXXXx', 'xxxxxxxx', '.x....x.'],
    dot: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..'],
    magnet: ['rr..bb..', 'rr..bb..', 'rr..bb..', 'rrrbbbbb', 'rrrrbbbb', '.rrrbbb.', '..rrbb..', '........'],
    alien: ['..c..c..', '..cccc..', '.cwkcwkc', '.cccccc.', '.cckkcc.', '..cccc..', '.c.cc.c.', 'c......c'],
    atom: ['..b..b..', '.bbbbbb.', 'b..yy..b', 'b.yyyy.b', 'b..yy..b', '.bbbbbb.', '..b..b..', '........'],
    volcano: ['...oy...', '..oyoo..', '...rr...', '..rrrr..', '.nnrrnn.', '.nnnnnn.', 'nnnnnnnn', 'nnnnnnnn'],
    temple: ['...ww...', '..wwww..', '.wwwwww.', 'wwwwwwww', '.w.w.w.w', '.w.w.w.w', '.w.w.w.w', 'wwwwwwww'],
    compass: ['..xxxx..', '.xwwwwx.', 'xwwrrwwx', 'xwwrrwwx', 'xwwbbwwx', 'xwwbbwwx', '.xwwwwx.', '..xxxx..'],
    scale: ['...yy...', 'yyyyyyyy', '.y..y..y', '.y..y..y', 'yyy.yyyy', '....y...', '...yyy..', '..yyyyy.'],
    yin: ['..kwww..', '.kkwwww.', 'kkkkwwww', 'kkwkwwww', 'kkkkkwww', 'kkkkkkww', '.kkkkkk.', '..kkkk..'],
    glove: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrr.', '.rrrrR..', '.wwwww..', '.wwwww..']
  };
  var EMO = {};
  function reg(name, chars) { Array.from(chars).forEach(function (ch) { EMO[ch.codePointAt(0)] = name; }); }
  reg('heart', '❤💖💗'); reg('coin', '💰🪙'); reg('user', '👥👤🙋🧑'); reg('clock', '⏱⏳⏰🕐'); reg('cart', '🛒'); reg('sword', '⚔🗡'); reg('shield', '🛡🔰');
  reg('star', '⭐🌟'); reg('bolt', '⚡'); reg('fire', '🔥'); reg('book', '📖📚📕'); reg('tri', '📐📏'); reg('abc', '🔤'); reg('globe', '🌍🌎🌏');
  reg('flask', '🔬🧪⚗'); reg('ball', '⚽🏀'); reg('palette', '🎨'); reg('chip', '💻'); reg('speech', '🗣💬'); reg('sprout', '🌱'); reg('robot', '🤖');
  reg('crown', '👑'); reg('rainbow', '🌈'); reg('link', '🔗'); reg('pencil', '✏🖍📝'); reg('pen', '🖊'); reg('bandage', '🩹🚑🩻'); reg('eraser', '🧽');
  reg('gear', '⚙'); reg('watch', '⌚'); reg('sparkle', '✨🧬'); reg('zzz', '💫💤'); reg('mute', '🤐'); reg('plus', '💚💊➕'); reg('check', '✔✅☑');
  reg('lock', '🔒'); reg('unlock', '🔓'); reg('dice', '🎲'); reg('bag', '🎒🧳'); reg('tree', '🌳'); reg('cloud', '☁'); reg('flower', '🌼🌸');
  reg('chair', '🪑🛏'); reg('bell', '🔔'); reg('scope', '🔭'); reg('candle', '🕯'); reg('scroll', '📜'); reg('feather', '🪶'); reg('bento', '🍱');
  reg('rice', '🍙'); reg('milk', '🥛'); reg('apple', '🍎'); reg('moon', '🌙🌃'); reg('cap', '🎓'); reg('pin', '📍'); reg('trophy', '🏆'); reg('eye', '👀');
  reg('house', '🏠'); reg('key', '🔑'); reg('clip', '📋'); reg('bulb', '💡'); reg('flag', '🏁🚩'); reg('refresh', '🔁🔄'); reg('q', '❓❔'); reg('target', '🎯');
  reg('boom', '💥'); reg('gift', '🎁'); reg('clover', '🍀'); reg('safe', '🏦'); reg('dot', '🔴'); reg('alien', '👾'); reg('magnet', '🧲'); reg('atom', '⚛'); reg('volcano', '🌋'); reg('temple', '🏛'); reg('compass', '🧭'); reg('scale', '⚖'); reg('yin', '☯'); reg('glove', '🥊');
  EMO[0x25B6] = 'sword';   // 시작 화살표는 쓰지 않음(▶ → 칼)
  delete EMO[0x25B6];

  var SRC = '(?:[\\u2300-\\u23FF\\u2600-\\u2604\\u2606-\\u27BF\\u2B50\\u2B55]|[\\u{1F300}-\\u{1FAFF}])[\\uFE0F\\u200D]*';
  var cache = {}, urlCache = {};
  function canvas(name) {
    if (cache[name]) return cache[name];
    var g = G8[name]; if (!g) return null;
    var cv = document.createElement('canvas'); cv.width = 10; cv.height = 10; var c = cv.getContext('2d');
    var filled = [];
    g.forEach(function (row, y) { for (var x = 0; x < 8; x++) { var ch = row.charAt(x); if (ch !== '.' && PAL[ch]) filled[(y + 1) * 10 + x + 1] = PAL[ch]; } });
    c.fillStyle = '#2b2347';   // 외곽선
    for (var i = 0; i < 100; i++) {
      if (filled[i]) continue; var x = i % 10, y = (i / 10) | 0;
      if ((x > 0 && filled[i - 1]) || (x < 9 && filled[i + 1]) || (y > 0 && filled[i - 10]) || (y < 9 && filled[i + 10])) c.fillRect(x, y, 1, 1);
    }
    for (var j = 0; j < 100; j++) if (filled[j]) { c.fillStyle = filled[j]; c.fillRect(j % 10, (j / 10) | 0, 1, 1); }
    return (cache[name] = cv);
  }
  function nameOf(ch) { return EMO[ch.codePointAt(0)] || null; }
  function url(name) { return urlCache[name] || (urlCache[name] = canvas(name).toDataURL()); }

  function convText(tn) {
    var p = tn.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|TITLE|OPTION)$/.test(p.nodeName)) return;
    var s = tn.nodeValue, re = new RegExp(SRC, 'gu'); if (!re.test(s)) return;
    re.lastIndex = 0;
    var frag = document.createDocumentFragment(), last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      var nm = nameOf(m[0]);
      if (nm && canvas(nm)) { var im = document.createElement('img'); im.className = 'px-ic'; im.alt = ''; im.src = url(nm); frag.appendChild(im); }
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(frag, tn);
  }
  function convNode(n) {
    if (n.nodeType === 3) { convText(n); return; }
    if (n.nodeType !== 1) return;
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null), list = [], t;
    while ((t = w.nextNode())) list.push(t);
    list.forEach(convText);
  }
  function start() {
    convNode(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === 'characterData') convText(m.target);
        else m.addedNodes.forEach(convNode);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  // 리틀 레전드(펫) 6종 — 10x10 도트
  var PETS = [
    { name: '고양이', pal: { a: '#fbbf6a', b: '#f59e3a', e: '#2b2347', n: '#f472b6' }, g: ['a........a', 'aa......aa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aeaaaaaaea', 'aaaannaaaa', 'abaaaaaaba', '.aaaaaaaa.', '.aaaaaaaa.', '..bb..bb..'] },
    { name: '강아지', pal: { a: '#e8c9a0', b: '#9a6a3a', e: '#2b2347', n: '#2b2347' }, g: ['..aaaaaa..', '.aaaaaaaa.', 'baaaaaaaab', 'bbaeaaeabb', 'bbaaaaaabb', 'b.aaaaaa.b', '..aaannaa.', '..aaaaaa..', '.aaaaaaaa.', '..bb..bb..'] },
    { name: '병아리', pal: { a: '#fde047', b: '#fb923c', e: '#2b2347', n: '#fb923c' }, g: ['....aa....', '...aaaa...', '..aaaaaa..', '.aaaaaaaa.', '.aeaaaaea.', '.aaabbaaa.', '.aaaaaaaa.', '..aaaaaa..', '...a..a...', '..bb..bb..'] },
    { name: '슬라임', pal: { a: '#6ee7b7', b: '#34d399', e: '#2b2347', n: '#ffffff' }, g: ['..........', '...aaaa...', '..aaaaaa..', '.aanaaaaa.', '.aaaaaaaa.', 'aaeaaaaeaa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'abbbbbbbba', '.aaaaaaaa.'] },
    { name: '토끼', pal: { a: '#ffffff', b: '#f9a8d4', e: '#2b2347', n: '#f472b6' }, g: ['.ab....ba.', '.ab....ba.', '.aa....aa.', '.aaaaaaaa.', 'aaaaaaaaaa', 'aeaaaaaaea', 'aaaannaaaa', '.aaaaaaaa.', '.aaaaaaaa.', '..aa..aa..'] },
    { name: '곰', pal: { a: '#c08457', b: '#e8c9a0', e: '#2b2347', n: '#2b2347' }, g: ['aa......aa', 'aaa....aaa', '.aaaaaaaa.', 'aaaaaaaaaa', 'aeaaaaaaea', 'aaabbbbaaa', 'aaabnnbaaa', '.aaabbaaa.', '.aaaaaaaa.', '..aa..aa..'] }
  ];
  var petCache = {};
  function pet(i) {
    i = Math.max(0, Math.min(PETS.length - 1, i | 0)); if (petCache[i]) return petCache[i];
    if (window.ChampModels && ChampModels.has('@pet' + i)) return (petCache[i] = ChampModels.sprite('@pet' + i, 0, 0));
    var P = PETS[i], cv = document.createElement('canvas'); cv.width = 12; cv.height = 12; var c = cv.getContext('2d'), f = [];
    P.g.forEach(function (row, y) { for (var x = 0; x < 10; x++) { var ch = row.charAt(x); if (ch !== '.' && P.pal[ch]) f[(y + 1) * 12 + x + 1] = P.pal[ch]; } });
    c.fillStyle = '#2b2347';
    for (var k = 0; k < 144; k++) { if (f[k]) continue; var x = k % 12, y = (k / 12) | 0; if ((x > 0 && f[k - 1]) || (x < 11 && f[k + 1]) || (y > 0 && f[k - 12]) || (y < 11 && f[k + 12])) c.fillRect(x, y, 1, 1); }
    for (var j = 0; j < 144; j++) if (f[j]) { c.fillStyle = f[j]; c.fillRect(j % 12, (j / 12) | 0, 1, 1); }
    return (petCache[i] = cv);
  }
  window.Icons = { pet: pet, petNames: PETS.map(function (p) { return p.name; }), canvas: canvas, url: url, nameOf: nameOf, src: SRC };
})();
