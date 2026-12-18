// Rain on the window: one plain <audio loop> element, started directly inside the toggle's click
// (the gesture browsers require). No Web Audio graph.
//
// The file is the recorded loop from assets/audio/CREDITS.md, prepared offline: trimmed, tail
// equal-power crossfaded into the head so it loops without a seam, filtered soft, and normalised
// to -21 dBFS RMS. Played at volume 0.55 that is about -26 dBFS: quiet, but clearly audible.
// Ogg Opus first (it loops without encoder gaps), MP3 for browsers without Opus.
//
// Projects open as overlays in the same document, so the sound keeps playing while one is open.
(function () {
  var base = (document.currentScript && document.currentScript.src || location.href).replace(/js\/rain-audio\.js.*$/, "audio/");
  var VOLUME = 0.55;
  var audio = document.createElement("audio");
  audio.loop = true;
  audio.preload = "none";
  audio.volume = VOLUME;
  var ogg = audio.canPlayType('audio/ogg; codecs="opus"');
  audio.src = base + (ogg ? "rain-loop.ogg" : "rain-loop.mp3");
  var on = false;

  function sync() {
    document.querySelectorAll("[data-rain-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(on));
      var label = b.querySelector(".rain-label");
      if (label) label.textContent = on ? (b.dataset.on || "Rain: on") : (b.dataset.off || "Rain: off");
    });
  }
  function set(v) {
    on = v;
    if (on) {
      var p = audio.play(); // called synchronously inside the click
      if (p && p.catch) p.catch(function (err) { on = false; sync(); if (window.console) console.warn("Rain sound could not start:", err); });
    } else {
      audio.pause();
    }
    sync();
  }
  audio.addEventListener("error", function () { on = false; sync(); });

  document.addEventListener("click", function (e) { // delegated: toggles inside overlays work too
    if (e.target.closest && e.target.closest("[data-rain-toggle]")) set(!on);
  });
  sync();
  window.CafeRain = { sync: sync, isOn: function () { return on; }, src: audio.src, el: audio };
})();
