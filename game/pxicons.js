/* 상단 버튼용 도트 아이콘 (이모지 대신 12×12 픽셀) */
(function () {
  var P = { o: '#0a0e1c', g: '#ffe58a', y: '#f5c842', w: '#ffffff', r: '#ff5a6e', b: '#5ad0ff', n: '#3fbf78', k: '#8b95aa', d: '#b8860b', p: '#ff9ac0' };
  var ICON = {
    map: ['............', '.oooooooooo.', '.onnnobbbbo.', '.onnnobbyyo.', '.onnnobbbyo.', '.onnnonbbbo.', '.onnnonnbbo.', '.onnnonnnbo.', '.onnnonnnbo.', '.oooooooooo.', '............', '............'],
    spk: ['............', '......o.....', '.....oko.o..', '..oooako..o.', '..okkkko.o.o', '..okkkko.o.o', '..oooako.o.o', '.....oko..o.', '......o.o...', '............', '............', '............'],
    mute: ['............', '......o.....', '.....oko....', '..oooako.o.o', '..okkkko..o.', '..okkkko..o.', '..oooako.o.o', '.....oko....', '......o.....', '............', '............', '............'],
    ask: ['............', '....oooo....', '...oyyyyo...', '..oyyooyyo..', '..oyyooyyo..', '.....oyyo...', '....oyyo....', '....oyyo....', '............', '....oyyo....', '....oyyo....', '............'],
    dusk: ['............', '.....g......', '..g..g..g...', '............', '....oooo....', '...oyyyyo...', '..oyyyyyyo..', '..oyyyyyyo..', 'oooooooooooo', '.bbbbbbbbbb.', '..bbbbbbbb..', '............'],
    sun: ['.....g......', '.g...g...g..', '...oooooo...', '..oyyyyyyo..', 'gooyyyyyyoog', '..oyyyyyyo..', '..oyyyyyyo..', '...oooooo...', '.g...g...g..', '.....g......', '............', '............'],
    cat: ['............', '.oo......oo.', '.opo....opo.', '.oyyoooooyyo', '.oyyyyyyyyo.', '.oywoyyowyo.', '.oyoyyyyoyo.', '.oyyyoppyyo.', '.oyyyyooyyo.', '..oyyyyyyo..', '...oooooo...', '............']
  };
  function url(k) {
    var rows = ICON[k], c = document.createElement('canvas'); c.width = 12; c.height = 12; var x = c.getContext('2d');
    rows.forEach(function (r, y) { for (var i = 0; i < r.length; i++) { var ch = r[i]; if (ch !== '.') { x.fillStyle = P[ch] || '#fff'; x.fillRect(i, y, 1, 1); } } });
    return c.toDataURL();
  }
  function setIcon(btn, k) {
    var img = btn.querySelector('img.pxi');
    if (img && img.dataset.k === k) return;
    btn.innerHTML = ''; img = document.createElement('img'); img.className = 'pxi'; img.dataset.k = k; img.alt = ''; img.src = url(k); btn.appendChild(img);
  }
  function init() {
    var map = { btnSide: function () { return 'map'; }, btnGuide: function () { return 'ask'; },
      btnTod: function () { var off = false; try { off = localStorage.getItem('tftTod') === 'off'; } catch (e) {} return off ? 'sun' : 'dusk'; },
      btnMute: function () { return window.Sfx26 && Sfx26.isMuted && Sfx26.isMuted() ? 'mute' : 'spk'; } };
    Object.keys(map).forEach(function (id) {
      var b = document.getElementById(id); if (!b || b.dataset.px) return; b.dataset.px = 1;
      setIcon(b, map[id](b));
      if (id === 'btnTod') b.addEventListener('click', function () { setTimeout(function () { setIcon(b, map[id](b)); }, 0); setTimeout(function () { setIcon(b, map[id](b)); }, 120); });
      if (id === 'btnMute') {
        var upd = function () { setIcon(b, map[id](b)); };
        b.addEventListener('click', function () { setTimeout(upd, 0); setTimeout(upd, 120); });
        new MutationObserver(function () { if (!b.querySelector('img.pxi')) upd(); }).observe(b, { childList: true });
      }
    });
    var pet = document.getElementById('btnPet'); if (pet && !pet.querySelector('img') ) setIcon(pet, 'cat');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
