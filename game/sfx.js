// 수강신청 체스 — Web Audio API Chiptune BGM & SFX Synthesizer (zero-dependency)
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, masterGain = null, bgmGain = null, sfxGain = null, bgmFilter = null, noiseBuf = null;
  var audioMode = 0;   // 0: BGM+SFX, 1: SFX만, 2: 전체 음소거
  var bgmVol = 1, sfxVol = 1, hapticOn = true;
  try {
    var sm = localStorage.getItem('tft_mute'); audioMode = sm === '1' || sm === '2' ? 2 : sm === 'sfx' ? 1 : 0;
    var bv = parseFloat(localStorage.getItem('tft_bgm_vol')); if (!isNaN(bv)) bgmVol = Math.max(0, Math.min(1, bv));
    var sv = parseFloat(localStorage.getItem('tft_sfx_vol')); if (!isNaN(sv)) sfxVol = Math.max(0, Math.min(1, sv));
    hapticOn = localStorage.getItem('tft_haptic') !== '0';
  } catch (e) {}

  var mode = 'off', bossMode = false, overtimeMode = false, timer = 0, stepIdx = 0, nextNoteTime = 0;
  var lastPlay = {}, comboStep = 0, comboAt = 0;

  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function vibrate(pat) {
    if (!hapticOn) return;
    try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) {}
  }

  function applyAudioMode() {
    if (!ctx) return;
    if (masterGain) masterGain.gain.setValueAtTime(audioMode === 2 ? 0 : 1, ctx.currentTime);
    if (bgmGain) bgmGain.gain.setValueAtTime(audioMode === 0 ? 0.13 * bgmVol : 0, ctx.currentTime);
    if (sfxGain) sfxGain.gain.setValueAtTime(audioMode === 2 ? 0 : 0.26 * sfxVol, ctx.currentTime);
  }

  function ensureCtx() {
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = audioMode === 2 ? 0 : 1;
        if (ctx.createDynamicsCompressor) {
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
          masterGain.connect(comp);
          comp.connect(ctx.destination);
        } else {
          masterGain.connect(ctx.destination);
        }

        bgmFilter = ctx.createBiquadFilter();
        bgmFilter.type = 'lowpass';
        bgmFilter.frequency.value = 2600;
        bgmFilter.connect(masterGain);

        bgmGain = ctx.createGain();
        bgmGain.gain.value = audioMode === 0 ? 0.13 * bgmVol : 0;
        bgmGain.connect(bgmFilter);

        sfxGain = ctx.createGain();
        sfxGain.gain.value = audioMode === 2 ? 0 : 0.26 * sfxVol;
        sfxGain.connect(masterGain);

        var sr = ctx.sampleRate || 44100;
        noiseBuf = ctx.createBuffer(1, Math.floor(sr * 0.25), sr);
        var data = noiseBuf.getChannelData(0);
        for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function noteAt(t, freq, dur, type, vol, dest, slideTo) {
    if (!ctx || !dest || freq <= 0) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseAt(t, dur, hpHz, vol, dest) {
    if (!ctx || !noiseBuf || !dest) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = hpHz || 1800;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // 16-step cozy prep loop (C major / A minor RPG shop feel, BPM 112)
  var PREP_BASS = [48, 0, 55, 0, 57, 0, 52, 0, 53, 0, 48, 0, 55, 0, 55, 0];
  var PREP_ARP  = [60, 64, 67, 72, 64, 67, 71, 67, 65, 69, 72, 69, 67, 71, 74, 71];
  var PREP_LEAD = [72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 69, 0, 71, 0, 74, 0];

  // 16-step energetic combat loop (D minor chiptune battle, BPM 144)
  var CMB_BASS  = [38, 38, 50, 38, 41, 41, 53, 41, 43, 43, 55, 43, 45, 45, 57, 45];
  var CMB_LEAD  = [62, 0, 65, 69, 67, 0, 65, 64, 62, 0, 69, 0, 72, 70, 69, 67];

  // 16-step upbeat carousel loop (F major, BPM 132)
  var CAR_BASS  = [41, 0, 48, 0, 43, 0, 50, 0, 45, 0, 52, 0, 48, 0, 55, 0];
  var CAR_LEAD  = [65, 69, 72, 0, 67, 71, 74, 0, 69, 72, 76, 74, 72, 69, 67, 0];

  function scheduleStep(s, t) {
    if (!ctx || audioMode !== 0 || mode === 'off' || document.hidden) return;
    var tr = bossMode && mode === 'combat' ? 2 : 0;
    if (mode === 'prep') {
      var b = PREP_BASS[s], a = PREP_ARP[s], l = PREP_LEAD[s];
      if (b) noteAt(t, midiHz(b), 0.22, 'triangle', 0.34, bgmGain);
      if (a) noteAt(t, midiHz(a), 0.14, 'sine', 0.16, bgmGain);
      if (l) noteAt(t, midiHz(l), 0.18, 'square', 0.11, bgmGain);
    } else if (mode === 'carousel') {
      var kb = CAR_BASS[s], kl = CAR_LEAD[s];
      if (kb) noteAt(t, midiHz(kb), 0.15, 'triangle', 0.34, bgmGain);
      if (kl) noteAt(t, midiHz(kl), 0.14, 'square', 0.13, bgmGain);
      if (s % 2 === 1) noiseAt(t, 0.03, 6200, 0.05, bgmGain);
    } else if (mode === 'combat') {
      var cb = CMB_BASS[s], cl = CMB_LEAD[s];
      if (cb) noteAt(t, midiHz(cb + tr), 0.13, 'triangle', 0.38, bgmGain);
      if (cl) noteAt(t, midiHz(cl + tr), 0.14, 'square', 0.15, bgmGain);
      if (s % 4 === 0) noteAt(t, 125, 0.09, 'sine', 0.35, bgmGain, 42);
      if (s % 2 === 1) noiseAt(t, 0.035, 5500, 0.08, bgmGain);
    }
  }

  function tickScheduler() {
    if (!ctx || mode === 'off' || audioMode !== 0 || document.hidden) return;
    if (ctx.state === 'suspended') return;
    var bpm = mode === 'combat' ? (overtimeMode ? 180 : 144) : mode === 'carousel' ? 132 : 112;
    var stepDur = 60 / bpm / 2; // 8th-note steps
    if (nextNoteTime < ctx.currentTime) nextNoteTime = ctx.currentTime + 0.02;
    while (nextNoteTime < ctx.currentTime + 0.14) {
      scheduleStep(stepIdx % 16, nextNoteTime);
      nextNoteTime += stepDur;
      stepIdx = (stepIdx + 1) % 16;
    }
  }

  function startLoop() {
    if (timer) return;
    if (ctx) nextNoteTime = ctx.currentTime + 0.04;
    timer = setInterval(tickScheduler, 60);
  }

  function stopLoop() {
    if (timer) { clearInterval(timer); timer = 0; }
  }

  function throttled(name, minMs) {
    var now = performance.now();
    if (lastPlay[name] && now - lastPlay[name] < minMs) return true;
    lastPlay[name] = now;
    return false;
  }

  function playSfx(name) {
    if (audioMode === 2) return;
    var c = ensureCtx();
    if (!c || c.state === 'suspended') return;
    var t = c.currentTime;
    try {
      if (name === 'hit') {
        if (throttled('hit', 55)) return;
        noteAt(t, 210 + Math.random() * 60, 0.06, 'triangle', 0.25, sfxGain, 95);
        noiseAt(t, 0.04, 1400, 0.16, sfxGain);
      } else if (name === 'crit') {
        if (throttled('crit', 45)) return;
        vibrate(14);
        noteAt(t, 440, 0.08, 'sawtooth', 0.3, sfxGain, 160);
        noteAt(t + 0.02, 880, 0.11, 'square', 0.22, sfxGain, 520);
        noiseAt(t, 0.08, 1200, 0.24, sfxGain);
      } else if (name === 'skill') {
        if (throttled('skill', 80)) return;
        noteAt(t, 523.25, 0.08, 'square', 0.18, sfxGain);
        noteAt(t + 0.05, 659.25, 0.08, 'square', 0.18, sfxGain);
        noteAt(t + 0.10, 783.99, 0.14, 'square', 0.2, sfxGain);
      } else if (name === 'ko') {
        if (throttled('ko', 60)) return;
        noteAt(t, 320, 0.18, 'sawtooth', 0.24, sfxGain, 70);
        noiseAt(t, 0.12, 800, 0.22, sfxGain);
      } else if (name === 'buy') {
        var nowC = performance.now();
        if (nowC - comboAt < 950) comboStep = Math.min(7, comboStep + 1); else comboStep = 0;
        comboAt = nowC;
        var pm = Math.pow(2, comboStep / 12);
        noteAt(t, 587.33 * pm, 0.06, 'square', 0.16, sfxGain);
        noteAt(t + 0.05, 880 * pm, 0.09, 'square', 0.18, sfxGain);
      } else if (name === 'sell') {
        noteAt(t, 659.25, 0.05, 'triangle', 0.22, sfxGain);
        noteAt(t + 0.05, 987.77, 0.08, 'triangle', 0.2, sfxGain);
        noteAt(t + 0.10, 1318.5, 0.11, 'sine', 0.18, sfxGain);
      } else if (name === 'reroll') {
        noiseAt(t, 0.05, 2200, 0.14, sfxGain);
        noteAt(t + 0.03, 392, 0.05, 'triangle', 0.16, sfxGain, 587);
      } else if (name === 'xp') {
        noteAt(t, 440, 0.06, 'triangle', 0.2, sfxGain);
        noteAt(t + 0.05, 554.37, 0.06, 'triangle', 0.2, sfxGain);
        noteAt(t + 0.10, 659.25, 0.10, 'triangle', 0.22, sfxGain);
      } else if (name === 'place') {
        noteAt(t, 190, 0.06, 'triangle', 0.26, sfxGain, 110);
      } else if (name === 'equip') {
        noteAt(t, 523.25, 0.05, 'square', 0.15, sfxGain);
        noteAt(t + 0.04, 1046.5, 0.10, 'sine', 0.2, sfxGain);
      } else if (name === 'tick') {
        noteAt(t, 880, 0.05, 'square', 0.12, sfxGain);
      } else if (name === 'tickEnd') {
        noteAt(t, 1318.5, 0.09, 'square', 0.16, sfxGain); noteAt(t + 0.09, 1760, 0.12, 'square', 0.14, sfxGain);
      } else if (name === 'income') {
        noteAt(t, 987.77, 0.07, 'sine', 0.18, sfxGain);
        noteAt(t + 0.07, 1318.5, 0.14, 'sine', 0.2, sfxGain);
      } else if (name === 'interest') {
        [1046.5, 1318.5, 1567.98].forEach(function (f, idx) {
          noteAt(t + idx * 0.05, f, 0.12, 'sine', 0.2, sfxGain);
        });
      } else if (name === 'orbDrop') {
        [880, 1174.66, 1760].forEach(function (f, idx) {
          noteAt(t + idx * 0.045, f, 0.16, 'triangle', 0.18, sfxGain);
        });
      } else if (name === 'augPick') {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, idx) {
          noteAt(t + idx * 0.03, f, 0.24, 'triangle', 0.15, sfxGain);
        });
      } else if (name === 'merge2') {
        var nowM = performance.now();
        if (nowM - comboAt < 950) comboStep = Math.min(7, comboStep + 1); else comboStep = 0;
        comboAt = nowM;
        var pmM = Math.pow(2, comboStep / 12);
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, idx) {
          noteAt(t + idx * 0.055, f * pmM, 0.14, 'square', 0.18, sfxGain);
        });
      } else if (name === 'merge3') {
        vibrate([30, 40, 60]);
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach(function (f, idx) {
          noteAt(t + idx * 0.055, f, 0.22, 'square', 0.2, sfxGain);
        });
      } else if (name === 'portal') {
        noteAt(t, 240, 0.28, 'sine', 0.22, sfxGain, 760);
        noteAt(t + 0.04, 480, 0.24, 'triangle', 0.14, sfxGain, 220);
      } else if (name === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, idx) {
          noteAt(t + idx * 0.09, f, idx === 3 ? 0.34 : 0.11, 'square', 0.2, sfxGain);
        });
      } else if (name === 'lose') {
        vibrate([40, 30, 40]);
        [392, 349.23, 311.13, 261.63].forEach(function (f, idx) {
          noteAt(t + idx * 0.11, f, idx === 3 ? 0.34 : 0.12, 'triangle', 0.24, sfxGain);
        });
      }
    } catch (e) {}
  }

  function onGesture() {
    ensureCtx();
    if (mode !== 'off' && audioMode === 0) startLoop();
  }
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopLoop();
      if (masterGain && ctx) masterGain.gain.setValueAtTime(0, ctx.currentTime);
    } else {
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      applyAudioMode();
      if (ctx) nextNoteTime = ctx.currentTime + 0.04;
      if (mode !== 'off' && audioMode === 0 && ctx) startLoop();
    }
  });

  window.Sfx26 = {
    unlock: function () { onGesture(); },
    isMuted: function () { return audioMode === 2; },
    mode: function () { return audioMode; },
    toggle: function () {
      audioMode = (audioMode + 1) % 3;
      try { localStorage.setItem('tft_mute', audioMode === 2 ? '1' : audioMode === 1 ? 'sfx' : '0'); } catch (e) {}
      ensureCtx();
      applyAudioMode();
      if (audioMode !== 0) stopLoop();
      else if (mode !== 'off') { stepIdx = 0; startLoop(); }
      return audioMode === 2;
    },
    setMode: function (nextMode, isBoss) {
      bossMode = !!isBoss;
      if (nextMode !== 'combat') overtimeMode = false;
      if (mode === nextMode) return;
      mode = nextMode || 'off';
      stepIdx = 0;
      if (ctx) nextNoteTime = ctx.currentTime + 0.05;
      if (mode === 'off') stopLoop();
      else if (audioMode === 0 && ctx) startLoop();
    },
    setOvertime: function (on) { overtimeMode = !!on; },
    vibrate: vibrate,
    getVols: function () { return { bgm: bgmVol, sfx: sfxVol }; },
    setBgmVol: function (v) { bgmVol = Math.max(0, Math.min(1, Number(v) || 0)); try { localStorage.setItem('tft_bgm_vol', String(bgmVol)); } catch (e) {} applyAudioMode(); },
    setSfxVol: function (v) { sfxVol = Math.max(0, Math.min(1, Number(v) || 0)); try { localStorage.setItem('tft_sfx_vol', String(sfxVol)); } catch (e) {} applyAudioMode(); },
    getHaptic: function () { return hapticOn; },
    setHaptic: function (on) { hapticOn = !!on; try { localStorage.setItem('tft_haptic', hapticOn ? '1' : '0'); } catch (e) {} },
    duck: function (ms) {
      if (!ctx || !bgmGain || audioMode !== 0) return;
      try {
        var nowD = ctx.currentTime, base = 0.13 * bgmVol, hold = Math.max(0.25, (ms || 700) / 1000);
        bgmGain.gain.cancelScheduledValues(nowD);
        bgmGain.gain.setValueAtTime(bgmGain.gain.value, nowD);
        bgmGain.gain.linearRampToValueAtTime(base * 0.4, nowD + 0.08);
        bgmGain.gain.setValueAtTime(base * 0.4, nowD + 0.08 + hold);
        bgmGain.gain.linearRampToValueAtTime(base, nowD + 0.08 + hold + 0.25);
      } catch (e) {}
    },
    play: playSfx
  };
})();
