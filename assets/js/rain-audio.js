// Rain on the window: a recorded loop (assets/audio/rain-on-window.mp3, see assets/audio/CREDITS.md),
// pre-filtered offline (high-pass 90 Hz, low-pass ~4.2 kHz) so it is soft and dark, like rain heard
// from inside. Played softly, about -27 dBFS RMS: quiet, but audible on laptop speakers
// (-36 dBFS, the previous level, was effectively silent).
//
// MP3 files carry encoder padding, so looping the decoded buffer as-is clicks at the seam.
// On first play the buffer is trimmed and its tail is equal-power crossfaded into its head,
// which makes a seamless loop: O(n) once, ~1.4M samples.
//
// Projects open as overlays in the same document, so the sound keeps playing while one is open.
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  var SRC = (document.currentScript && document.currentScript.src || location.href).replace(/js\/rain-audio\.js.*$/, "audio/rain-on-window.mp3");
  var LEVEL = 1.4, XFADE = 2.5, TRIM = 0.06;

  function seamless(ac, buf) {
    var sr = buf.sampleRate, trim = Math.floor(TRIM * sr), x = Math.floor(XFADE * sr);
    var n = buf.length - 2 * trim - x, out = ac.createBuffer(buf.numberOfChannels, n, sr);
    for (var c = 0; c < buf.numberOfChannels; c++) {
      var src = buf.getChannelData(c), dst = out.getChannelData(c);
      for (var i = 0; i < n; i++) dst[i] = src[trim + i];
      for (var j = 0; j < x; j++) { // head fades in while the (dropped) tail fades out
        var t = j / x, tail = src[trim + n + j];
        dst[j] = dst[j] * Math.sin(t * Math.PI / 2) + tail * Math.cos(t * Math.PI / 2);
      }
    }
    return out;
  }

  var audio = null, gain = null, ready = null, on = false;
  function prepare() {
    if (ready) return ready;
    audio = new AC();
    gain = audio.createGain(); gain.gain.value = 0;
    var lp = audio.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5000; lp.Q.value = 0.5;
    gain.connect(lp); lp.connect(audio.destination);
    ready = fetch(SRC).then(function (r) { return r.arrayBuffer(); })
      .then(function (data) { return new Promise(function (res, rej) { audio.decodeAudioData(data, res, rej); }); })
      .then(function (buf) {
        var s = audio.createBufferSource();
        s.buffer = seamless(audio, buf); s.loop = true; s.connect(gain); s.start();
      });
    return ready;
  }
  function start() {
    prepare().then(function () {
      if (!on) return;
      audio.resume();
      gain.gain.cancelScheduledValues(audio.currentTime);
      gain.gain.setTargetAtTime(LEVEL, audio.currentTime, 1.2); // slow, soft fade in
    });
    audio.resume(); // inside the click, so the browser allows audio
  }
  function stop() {
    if (!audio) return;
    gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.4);
    setTimeout(function () { if (!on) audio.suspend(); }, 2000);
  }
  function sync() {
    document.querySelectorAll("[data-rain-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(on)); });
  }
  function set(v) { on = v; sync(); if (v) start(); else stop(); }

  if (!AC || !window.fetch) { document.documentElement.classList.add("no-audio"); return; }
  document.addEventListener("click", function (e) { // delegated: toggles inside overlays work too
    if (e.target.closest && e.target.closest("[data-rain-toggle]")) set(!on);
  });
  document.addEventListener("visibilitychange", function () {
    if (!audio || !on) return;
    if (document.hidden) audio.suspend(); else audio.resume();
  });
  window.CafeRain = { sync: sync, isOn: function () { return on; }, src: SRC };
})();
