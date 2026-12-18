// Rain on the window: one plain <audio loop> element, started directly inside the toggle's click
// (the gesture browsers require). No Web Audio graph.
//
// The file is the recorded loop from assets/audio/CREDITS.md, prepared offline: trimmed, tail
// crossfaded into the head for a seamless loop, low-passed hard (~2.5 kHz) so it sounds muffled,
// as if heard through glass, and compressed so single drops never spike. -20 dBFS RMS in the file;
// the default volume 0.12 plays it at about -38 dBFS. A slider next to the toggle sets the level.
// Ogg Opus first (it loops without encoder gaps), MP3 for browsers without Opus.
//
// Projects open as overlays in the same document, so the sound keeps playing while one is open.
(function () {
  var base = (document.currentScript && document.currentScript.src || location.href).replace(/js\/rain-audio\.js.*$/, "audio/");
  var VOLUME = 0.12;
  try { var saved = parseFloat(localStorage.getItem("cafe-rain-vol")); if (saved >= 0 && saved <= 1) VOLUME = saved; } catch (e) {}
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

  document.addEventListener("input", function (e) {
    if (!e.target.matches || !e.target.matches("[data-rain-volume]")) return;
    audio.volume = VOLUME = parseFloat(e.target.value);
    try { localStorage.setItem("cafe-rain-vol", String(VOLUME)); } catch (err) {}
  });
  document.querySelectorAll("[data-rain-volume]").forEach(function (el) { el.value = VOLUME; });
  document.addEventListener("click", function (e) { // delegated: toggles inside overlays work too
    if (e.target.closest && e.target.closest("[data-rain-toggle]")) set(!on);
  });
  sync();
  window.CafeRain = { sync: sync, isOn: function () { return on; }, src: audio.src, el: audio };
})();
