// Rain on the window, synthesized once into a seamless 16-second loop, then played on repeat.
//
// Why not live oscillators/noise: continuous filtered noise reads as a storm-like hiss, and
// tonal blips read as "bops". Real rain on glass is thousands of tiny, separate impacts, so the
// loop is built from short noise grains (2-40 ms), each band-passed and enveloped, summed into
// a Float32Array. Grains wrap around the buffer end, so the loop has no seam.
// Cost: about 2,900 grains, roughly 1.5M multiply-adds, done once (~20-60 ms) on first play.
//
// Projects open as overlays in the same document, so the sound keeps playing while one is open.
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  var LOOP_S = 16, TARGET_RMS = 0.022; // about -33 dBFS RMS

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // RBJ band-pass biquad coefficients (constant 0 dB peak gain)
  function bandpass(fc, q, sr) {
    var w = 2 * Math.PI * fc / sr, alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
    return [alpha / a0, 0, -alpha / a0, -2 * Math.cos(w) / a0, (1 - alpha) / a0];
  }

  function render(sr) {
    var n = sr * LOOP_S, L = new Float32Array(n), R = new Float32Array(n), rand = rng(7);
    function grain(start, dur, fc, q, amp, attack) {
      var len = Math.floor(dur * sr), c = bandpass(fc, q, sr), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      var pan = rand(), gl = Math.cos(pan * Math.PI / 2) * amp, gr = Math.sin(pan * Math.PI / 2) * amp;
      var att = Math.max(1, Math.floor(attack * sr)), decay = Math.exp(-6.9 / len); // -60 dB over the grain
      var env = 1;
      for (var i = 0; i < len; i++) {
        var x = rand() * 2 - 1;
        var yv = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = yv;
        var e = i < att ? i / att : (env *= decay);
        var k = (start + i) % n;
        L[k] += yv * e * gl; R[k] += yv * e * gr;
      }
    }
    var t, a;
    // 1. distant patter: many tiny, soft, high-ish taps (the "rain" texture)
    for (t = 0; t < LOOP_S * 170; t++) {
      a = Math.pow(rand(), 3);
      grain(Math.floor(rand() * n), 0.002 + rand() * 0.006, 2200 + rand() * 4200, 1.2, 0.15 + a * 0.6, 0.0004);
    }
    // 2. drops on this window: fewer, a bit lower and longer, clearly separate
    for (t = 0; t < LOOP_S * 9; t++) {
      a = 0.5 + rand() * 0.6;
      grain(Math.floor(rand() * n), 0.01 + rand() * 0.016, 1600 + rand() * 2000, 1.6, a, 0.0015);
    }
    // gentle high cut (one-pole low-pass at ~6 kHz), run twice around the loop to settle the seam
    var p = Math.exp(-2 * Math.PI * 6000 / sr), zl = 0, zr = 0;
    for (var pass = 0; pass < 2; pass++) for (var i = 0; i < n; i++) { zl = L[i] = (1 - p) * L[i] + p * zl; zr = R[i] = (1 - p) * R[i] + p * zr; }
    // normalize to the target loudness
    var ss = 0;
    for (i = 0; i < n; i++) ss += L[i] * L[i] + R[i] * R[i];
    var g = TARGET_RMS / Math.sqrt(ss / (2 * n));
    // soft limiter: no single drop may stand out (peaks stay below about -14 dBFS)
    var T = 0.2;
    for (i = 0; i < n; i++) { L[i] = T * Math.tanh(L[i] * g / T); R[i] = T * Math.tanh(R[i] * g / T); }
    return [L, R];
  }
  window.CafeRainRender = render; // used by the offline level check

  var audio = null, gain = null, src = null, on = false;
  function start() {
    if (!audio) {
      audio = new AC();
      var ch = render(audio.sampleRate), buf = audio.createBuffer(2, ch[0].length, audio.sampleRate);
      buf.getChannelData(0).set(ch[0]); buf.getChannelData(1).set(ch[1]);
      gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination);
      src = audio.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start();
    }
    audio.resume();
    gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(1, audio.currentTime, 0.7);
  }
  function stop() {
    if (!audio) return;
    gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.25);
    setTimeout(function () { if (!on) audio.suspend(); }, 1200);
  }
  function sync() {
    document.querySelectorAll("[data-rain-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(on)); });
  }
  function set(v) {
    on = v; sync();
    if (v) start(); else stop();
  }
  if (!AC) { document.documentElement.classList.add("no-audio"); return; }
  document.addEventListener("click", function (e) { // delegated: toggles inside overlays work too
    if (e.target.closest && e.target.closest("[data-rain-toggle]")) set(!on);
  });
  document.addEventListener("visibilitychange", function () {
    if (!audio || !on) return;
    if (document.hidden) audio.suspend(); else audio.resume();
  });
  window.CafeRain = { sync: sync, isOn: function () { return on; } };
})();
