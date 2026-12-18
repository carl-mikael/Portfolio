// Rain on the window: one plain <audio loop> element controlled by a volume slider that starts
// at zero. Moving it above zero starts playback (the drag is the user gesture browsers require),
// zero pauses it. No Web Audio graph.
//
// The file is Moodist's "rain on car roof" recording (assets/audio/CREDITS.md), unprocessed apart
// from a plain gain to -26 dBFS RMS and an equal-power 1 s crossfade of its tail into its head, so
// the ~9 s loop has no seam. Ogg Opus first (it loops without encoder gaps), MP3 otherwise.
//
// Projects open as overlays in the same document, so the sound keeps playing while one is open;
// every slider on the page shows the same level.
(function () {
  var base = (document.currentScript && document.currentScript.src || location.href).replace(/js\/rain-audio\.js.*$/, "audio/");
  var audio = document.createElement("audio");
  audio.loop = true;
  audio.preload = "none";
  audio.volume = 0;
  audio.src = base + (audio.canPlayType('audio/ogg; codecs="opus"') ? "rain-loop.ogg" : "rain-loop.mp3");
  var level = 0;

  function sync() {
    document.querySelectorAll("[data-rain-volume]").forEach(function (el) {
      el.value = level;
      el.style.setProperty("--fill", (level / parseFloat(el.max || 1) * 100) + "%");
      var box = el.closest(".rain-ctl");
      if (box) box.classList.toggle("is-on", level > 0);
    });
  }
  function setLevel(v) {
    level = v;
    audio.volume = v;
    if (v > 0 && audio.paused) {
      var p = audio.play(); // inside the slider's input event, so the browser allows it
      if (p && p.catch) p.catch(function (err) { if (window.console) console.warn("Rain sound could not start:", err); });
    } else if (v === 0 && !audio.paused) {
      audio.pause();
    }
    sync();
  }
  document.addEventListener("input", function (e) {
    if (e.target.matches && e.target.matches("[data-rain-volume]")) setLevel(parseFloat(e.target.value) || 0);
  });
  sync();
  window.CafeRain = { sync: sync, level: function () { return level; }, isOn: function () { return level > 0; }, src: audio.src, el: audio };
})();
