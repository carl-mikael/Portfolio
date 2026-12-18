// Café scene: a first-person view of a table by a rainy window.
// Layers (back to front) live on one 1600x900 "stage" that is scaled to cover the viewport:
//   1. static SVG (room, window, street, bike, table, laptop, cup, sleeves), rasterized once
//   2. rain canvas, clipped to the window rectangle
//   3. small steam SVG above the cup (CSS-animated)
// Static layers never repaint; only the rain canvas and the steam change per frame.
(function () {
  var host = document.querySelector("[data-scene]");
  if (!host) return;

  var W = 1600, H = 900;
  var WIN = { x: 160, y: 40, w: 1280, h: 560 }; // window opening, stage coords
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- 1. static SVG ----------
  function rnd(seed) { // small deterministic PRNG so the drawing is stable between loads
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function buildings() {
    var r = rnd(7), out = "", lit = "";
    var x = WIN.x - 40;
    while (x < WIN.x + WIN.w + 40) {
      var w = 90 + r() * 140, top = 150 + r() * 170;
      out += '<rect x="' + x.toFixed(0) + '" y="' + top.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (480 - top).toFixed(0) + '"/>';
      for (var wy = top + 22; wy < 440; wy += 34) {
        for (var wx = x + 14; wx < x + w - 20; wx += 30) {
          if (r() < 0.22) lit += '<rect x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="14" height="18" rx="1"/>';
        }
      }
      x += w + 6 + r() * 24;
    }
    return '<g fill="#1c2430">' + out + '</g><g fill="#f2b766" opacity="0.55">' + lit + '</g>';
  }

  function glassDrops() {
    var r = rnd(42), out = "";
    for (var i = 0; i < 70; i++) {
      var x = WIN.x + r() * WIN.w, y = WIN.y + 40 + r() * (WIN.h - 60), s = 1.2 + r() * 3.2;
      out += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + s.toFixed(1) + '" ry="' + (s * 1.25).toFixed(1) + '"/>';
    }
    return '<g fill="#dfe8f2" opacity="0.28">' + out + "</g>";
  }

  function grain() {
    var out = "";
    for (var x = -900; x <= 2500; x += 46) {
      var x2 = 800 + (x - 800) * 1.9; // lines fan out toward the viewer
      out += '<line x1="' + x + '" y1="604" x2="' + x2.toFixed(0) + '" y2="900"/>';
    }
    return '<g stroke="#2a160c" stroke-width="1.4" opacity="0.28">' + out + "</g>";
  }

  // A generic retro standard motorcycle, side view, facing left. No badges or logos.
  function bike() {
    function wheel(cx) {
      var spokes = "";
      for (var a = 0; a < 180; a += 15) {
        var t = a * Math.PI / 180, dx = Math.cos(t) * 52, dy = Math.sin(t) * 52;
        spokes += '<line x1="' + (cx - dx).toFixed(1) + '" y1="' + (520 - dy).toFixed(1) + '" x2="' + (cx + dx).toFixed(1) + '" y2="' + (520 + dy).toFixed(1) + '"/>';
      }
      return '<circle cx="' + cx + '" cy="520" r="62" fill="none" stroke="#0c0e12" stroke-width="13"/>' +
             '<circle cx="' + cx + '" cy="520" r="54" fill="none" stroke="#5b636f" stroke-width="2"/>' +
             '<g stroke="#7a828d" stroke-width="1" opacity="0.7">' + spokes + "</g>" +
             '<circle cx="' + cx + '" cy="520" r="9" fill="#4d545e"/>';
    }
    return '<g id="bike">' +
      wheel(900) + wheel(1130) +
      // rear shocks and swingarm
      '<path d="M1130 520 L1030 505" stroke="#1a1d22" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M1108 512 L1090 438" stroke="#9aa2ad" stroke-width="7" stroke-linecap="round"/>' +
      // engine block with cylinder fins
      '<path d="M965 500 L960 452 L1000 440 L1050 446 L1058 500 Z" fill="#2b3038"/>' +
      '<g stroke="#8b939e" stroke-width="2.4" opacity="0.8"><line x1="968" y1="456" x2="1010" y2="448"/><line x1="968" y1="466" x2="1012" y2="458"/><line x1="969" y1="476" x2="1014" y2="468"/><line x1="970" y1="486" x2="1016" y2="478"/></g>' +
      '<circle cx="1036" cy="482" r="13" fill="#7d858f"/>' +
      // frame and front fork
      '<path d="M960 452 L940 408 L1010 405 L1092 432" stroke="#14171c" stroke-width="8" fill="none" stroke-linejoin="round"/>' +
      '<path d="M900 520 L945 392" stroke="#a9b1bb" stroke-width="8" stroke-linecap="round"/>' +
      // fenders
      '<path d="M840 498 A64 64 0 0 1 952 478" stroke="#2a1416" stroke-width="7" fill="none"/>' +
      '<path d="M1096 470 A66 66 0 0 1 1190 492" stroke="#2a1416" stroke-width="7" fill="none"/>' +
      // exhaust (peashooter)
      '<path d="M1000 496 C1030 520 1070 522 1100 514 L1188 500" stroke="#8f979f" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      // teardrop tank, flat bench seat, tail
      '<path d="M948 404 C958 376 1010 370 1040 384 C1050 392 1046 410 1030 414 L962 416 Z" fill="#6e1c1f"/>' +
      '<path d="M962 392 C990 382 1020 382 1034 390" stroke="#d8c7b6" stroke-width="3" fill="none" opacity="0.55"/>' +
      '<path d="M1036 404 L1150 410 C1160 412 1160 424 1150 426 L1040 424 Z" fill="#17130f"/>' +
      '<path d="M1148 420 L1182 432 L1180 442 L1140 436 Z" fill="#2a1416"/>' +
      '<rect x="1180" y="432" width="10" height="7" rx="2" fill="#e0453a"/>' +
      // handlebar, mirrors, round headlight
      '<path d="M950 386 C935 370 925 362 905 360" stroke="#1a1d22" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="925" cy="398" r="17" fill="#c9cfd6"/>' +
      '<circle cx="923" cy="398" r="12" fill="#fff4d6"/>' +
      "</g>";
  }

  var svg =
'<svg class="scene-art" viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22160f"/><stop offset="1" stop-color="#3a2519"/></linearGradient>' +
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18202b"/><stop offset="0.55" stop-color="#3b4656"/><stop offset="0.85" stop-color="#5a5459"/><stop offset="1" stop-color="#3a3a40"/></linearGradient>' +
  '<linearGradient id="street" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c323b"/><stop offset="1" stop-color="#3e434b"/></linearGradient>' +
  '<linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2114"/><stop offset="0.45" stop-color="#5e3620"/><stop offset="1" stop-color="#7d4a2b"/></linearGradient>' +
  '<radialGradient id="pool" cx="0.62" cy="0.82" r="0.55"><stop offset="0" stop-color="#ffb35c" stop-opacity="0.42"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="lampglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd59a" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffb35c" stop-opacity="0.35"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="streetglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe0a8" stop-opacity="0.85"/><stop offset="0.4" stop-color="#ffbf70" stop-opacity="0.25"/><stop offset="1" stop-color="#ffbf70" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>' +
  '<linearGradient id="cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbf3e6"/><stop offset="0.55" stop-color="#e6d8c4"/><stop offset="1" stop-color="#9c8a74"/></linearGradient>' +
  '<radialGradient id="coffee" cx="0.45" cy="0.5" r="0.55"><stop offset="0" stop-color="#1d0d06"/><stop offset="0.75" stop-color="#3a1a0b"/><stop offset="0.92" stop-color="#7a3d16"/><stop offset="1" stop-color="#4a230d"/></radialGradient>' +
  '<linearGradient id="sleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2483c"/><stop offset="0.5" stop-color="#c22a24"/><stop offset="1" stop-color="#7d1715"/></linearGradient>' +
  '<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23232a"/><stop offset="1" stop-color="#18181d"/></linearGradient>' +
  '<linearGradient id="laptopbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d8f96"/><stop offset="1" stop-color="#b9bbc1"/></linearGradient>' +
  '<filter id="blur2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter>' +
  '<filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>' +
  '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>' +
  '<clipPath id="winclip"><rect x="160" y="40" width="1280" height="560"/></clipPath>' +
'</defs>' +
// room
'<rect width="1600" height="900" fill="url(#wall)"/>' +
// outside, seen through the glass
'<g clip-path="url(#winclip)">' +
  '<rect x="160" y="40" width="1280" height="560" fill="url(#sky)"/>' +
  '<g filter="url(#blur2)">' + buildings() + '</g>' +
  // street lamp
  '<rect x="1288" y="190" width="7" height="300" fill="#0f1318"/>' +
  '<path d="M1270 186 h44 l-8 14 h-28 z" fill="#0f1318"/>' +
  '<circle cx="1292" cy="204" r="120" fill="url(#streetglow)"/>' +
  '<path d="M1278 204 L1200 480 L1390 480 L1306 204 Z" fill="#ffd38f" opacity="0.07"/>' +
  // wet sidewalk and road
  '<rect x="160" y="470" width="1280" height="130" fill="url(#street)"/>' +
  '<rect x="160" y="468" width="1280" height="4" fill="#5d636c"/>' +
  '<ellipse cx="1292" cy="560" rx="120" ry="18" fill="#ffcf8a" opacity="0.22" filter="url(#blur6)"/>' +
  '<g opacity="0.25" transform="translate(0 1168) scale(1 -1)" filter="url(#blur6)"><use href="#bike-shape"/></g>' +
  '<g id="bike-shape">' + bike() + '</g>' +
  '<ellipse cx="1015" cy="586" rx="200" ry="10" fill="#0a0c10" opacity="0.45" filter="url(#blur6)"/>' +
  // rain haze and condensation on the glass
  '<rect x="160" y="40" width="1280" height="560" fill="#c7d3e0" opacity="0.07"/>' +
  '<rect x="160" y="470" width="1280" height="130" fill="#dfe6ee" opacity="0.06"/>' +
  glassDrops() +
  '<path d="M300 40 L520 40 L240 600 L160 600 L160 330 Z" fill="#fff" opacity="0.025"/>' +
'</g>' +
'</svg>';

  var front =
'<svg class="scene-art" viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">' +
// window frame (dark wood)
'<g fill="#1a110b">' +
  '<rect x="140" y="20" width="1320" height="24"/>' +
  '<rect x="140" y="20" width="24" height="590"/>' +
  '<rect x="1436" y="20" width="24" height="590"/>' +
  '<rect x="592" y="40" width="16" height="560"/>' +
  '<rect x="1196" y="40" width="16" height="560"/>' +
  '<rect x="160" y="150" width="1280" height="12"/>' +
'</g>' +
'<g fill="#6b4426" opacity="0.5"><rect x="164" y="44" width="2" height="556"/><rect x="608" y="40" width="2" height="560"/><rect x="1212" y="40" width="2" height="560"/></g>' +
// pendant lamp
'<line x1="1010" y1="0" x2="1010" y2="58" stroke="#0d0907" stroke-width="3"/>' +
'<circle cx="1010" cy="104" r="260" fill="url(#lampglow)"/>' +
'<path d="M974 58 h72 l26 42 h-124 z" fill="#2a1a10"/>' +
'<ellipse cx="1010" cy="101" rx="60" ry="7" fill="#ffd9a0"/>' +
// table top against the window
'<rect x="0" y="596" width="1600" height="304" fill="url(#table)"/>' +
grain() +
'<rect x="0" y="596" width="1600" height="304" fill="url(#pool)"/>' +
'<rect x="0" y="594" width="1600" height="10" fill="#8a5a36"/>' +
'<rect x="0" y="603" width="1600" height="6" fill="#24130a" opacity="0.6"/>' +
// laptop
'<ellipse cx="560" cy="860" rx="300" ry="30" fill="#140a05" opacity="0.45" filter="url(#blur6)"/>' +
'<path d="M352 448 h416 a10 10 0 0 1 10 10 v302 h-436 v-302 a10 10 0 0 1 10 -10 z" fill="#2c2d31"/>' +
'<rect x="362" y="460" width="396" height="290" rx="3" fill="url(#screen)"/>' +
'<g opacity="0.95">' +
  '<rect x="362" y="460" width="396" height="18" fill="#2b2b33"/>' +
  '<circle cx="374" cy="469" r="3" fill="#e0453a"/><circle cx="386" cy="469" r="3" fill="#e8b74a"/><circle cx="398" cy="469" r="3" fill="#5aa469"/>' +
  '<rect x="362" y="478" width="64" height="272" fill="#1b1b20"/>' +
  '<g fill="#5b5b66"><rect x="372" y="492" width="40" height="5" rx="2"/><rect x="380" y="506" width="34" height="5" rx="2"/><rect x="380" y="520" width="30" height="5" rx="2"/><rect x="372" y="534" width="38" height="5" rx="2"/><rect x="380" y="548" width="28" height="5" rx="2"/></g>' +
  '<g>' +
    '<rect x="442" y="494" width="70" height="6" rx="2" fill="#7d7a73"/>' +
    '<rect x="442" y="512" width="40" height="6" rx="2" fill="#f0885f"/><rect x="488" y="512" width="90" height="6" rx="2" fill="#8ec5c0"/>' +
    '<rect x="458" y="530" width="56" height="6" rx="2" fill="#f0885f"/><rect x="520" y="530" width="120" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="458" y="548" width="34" height="6" rx="2" fill="#e8d48a"/><rect x="498" y="548" width="80" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="474" y="566" width="110" height="6" rx="2" fill="#d9d6cf"/><rect x="590" y="566" width="40" height="6" rx="2" fill="#8ec5c0"/>' +
    '<rect x="474" y="584" width="64" height="6" rx="2" fill="#e8d48a"/>' +
    '<rect x="458" y="602" width="20" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="442" y="620" width="96" height="6" rx="2" fill="#7d7a73"/>' +
    '<rect x="442" y="638" width="40" height="6" rx="2" fill="#f0885f"/><rect x="488" y="638" width="70" height="6" rx="2" fill="#8ec5c0"/>' +
    '<rect x="458" y="656" width="140" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="458" y="674" width="60" height="6" rx="2" fill="#e8d48a"/><rect x="524" y="674" width="50" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="442" y="692" width="20" height="6" rx="2" fill="#d9d6cf"/>' +
    '<rect x="442" y="710" width="2" height="12" fill="#f2e9d8" class="caret"/>' +
  '</g>' +
'</g>' +
'<rect x="362" y="460" width="396" height="290" fill="#9ec9ff" opacity="0.04"/>' +
'<path d="M330 760 h460 l46 92 a8 8 0 0 1 -7 11 h-538 a8 8 0 0 1 -7 -11 z" fill="url(#laptopbase)"/>' +
'<path d="M350 770 h420 l30 58 h-480 z" fill="#2f3035" opacity="0.85"/>' +
'<g stroke="#5a5c63" stroke-width="1.2"><line x1="342" y1="784" x2="778" y2="784"/><line x1="334" y1="798" x2="786" y2="798"/><line x1="327" y1="813" x2="793" y2="813"/></g>' +
'<path d="M500 836 h120 l4 20 h-128 z" fill="#a5a7ad"/>' +
'<path d="M362 750 h396 l-40 30 h-316 z" fill="#cfe2ff" opacity="0.06"/>' +
// saucer and black coffee
'<ellipse cx="1190" cy="808" rx="170" ry="40" fill="#140a05" opacity="0.5" filter="url(#blur6)"/>' +
'<ellipse cx="1190" cy="792" rx="160" ry="44" fill="#d9ccb8"/>' +
'<ellipse cx="1190" cy="786" rx="150" ry="38" fill="#efe5d4"/>' +
'<ellipse cx="1190" cy="790" rx="88" ry="20" fill="#cbbca6"/>' +
'<path d="M1088 672 C1090 740 1110 784 1150 790 L1230 790 C1270 784 1290 740 1292 672 Z" fill="url(#cup)"/>' +
'<path d="M1290 690 C1350 684 1360 750 1300 752 C1296 744 1296 740 1300 736 C1330 734 1330 702 1288 708 Z" fill="#cbbca6"/>' +
'<ellipse cx="1190" cy="672" rx="102" ry="26" fill="#f6eee2"/>' +
'<ellipse cx="1190" cy="674" rx="92" ry="21" fill="url(#coffee)"/>' +
'<ellipse cx="1160" cy="668" rx="22" ry="4" fill="#ffd7a0" opacity="0.55"/>' +
'<path d="M1104 690 C1108 735 1122 765 1146 778" stroke="#fff" stroke-width="5" opacity="0.35" fill="none" stroke-linecap="round"/>' +
// left sleeve, resting by the laptop
'<path d="M-40 760 C60 740 170 770 250 812 C276 826 282 862 262 900 L-40 900 Z" fill="url(#sleeve)"/>' +
'<path d="M40 790 C110 800 170 830 210 870" stroke="#7d1715" stroke-width="10" fill="none" opacity="0.55" stroke-linecap="round"/>' +
'<path d="M230 806 C266 812 300 836 304 872 C300 892 286 900 270 900 L222 900 C246 870 250 840 230 806 Z" fill="#a81f1c"/>' +
'<path d="M290 830 C320 836 336 856 330 878 C324 896 300 900 280 896 C300 876 304 850 290 830 Z" fill="#b4231f"/>' +
'<g stroke="#7d1715" stroke-width="3" opacity="0.6"><line x1="246" y1="816" x2="236" y2="898"/><line x1="262" y1="824" x2="254" y2="898"/><line x1="278" y1="836" x2="272" y2="898"/></g>' +
// right sleeve, reaching for the cup (oversized: only fingertips show)
'<path d="M1640 640 C1540 650 1440 690 1376 732 C1350 752 1352 800 1380 822 C1440 860 1560 860 1640 850 Z" fill="url(#sleeve)"/>' +
'<path d="M1600 690 C1520 705 1450 735 1410 770" stroke="#7d1715" stroke-width="12" fill="none" opacity="0.5" stroke-linecap="round"/>' +
'<path d="M1560 800 C1500 812 1450 812 1410 800" stroke="#e2483c" stroke-width="6" fill="none" opacity="0.5" stroke-linecap="round"/>' +
'<path d="M1386 722 C1350 728 1320 752 1318 780 C1320 806 1344 826 1378 826 C1362 800 1360 756 1386 722 Z" fill="#a81f1c"/>' +
'<path d="M1330 744 C1306 746 1288 762 1290 782 C1294 800 1312 810 1330 806 C1318 790 1316 762 1330 744 Z" fill="#b4231f"/>' +
'<g stroke="#7d1715" stroke-width="3" opacity="0.6"><line x1="1360" y1="732" x2="1352" y2="818"/><line x1="1344" y1="742" x2="1338" y2="812"/><line x1="1332" y1="756" x2="1328" y2="804"/></g>' +
// warm light and vignette over everything
'<circle cx="1010" cy="104" r="520" fill="#ff9d4d" opacity="0.06" filter="url(#soft)"/>' +
'<rect width="1600" height="900" fill="url(#vignette)"/>' +
'</svg>';

  // ---------- 3. steam ----------
  var steam =
'<svg class="scene-steam" viewBox="0 0 220 300" width="220" height="300" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="steamfade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4e6" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
  '<g fill="none" stroke="url(#steamfade)" stroke-linecap="round">' +
    '<path class="wisp w1" d="M95 290 C70 240 125 210 100 160 C80 120 120 90 105 40" stroke-width="18"/>' +
    '<path class="wisp w2" d="M125 290 C150 245 100 215 128 170 C150 130 110 100 130 50" stroke-width="14"/>' +
    '<path class="wisp w3" d="M110 290 C95 250 140 230 112 190 C92 160 128 130 112 90" stroke-width="22"/>' +
    '<path class="wisp w4" d="M80 290 C60 250 100 230 78 180 C62 140 96 110 84 70" stroke-width="12"/>' +
    '<path class="wisp w5" d="M140 290 C165 250 130 220 150 180 C168 140 140 110 152 70" stroke-width="12"/>' +
  '</g>' +
'</svg>';

  host.innerHTML =
    '<div class="scene-stage">' + svg +
    '<canvas class="scene-rain" width="1" height="1"></canvas>' + front + steam + '</div>';

  var stage = host.querySelector(".scene-stage");
  var canvas = host.querySelector(".scene-rain");
  var ctx = canvas.getContext("2d");
  var scale = 1;

  function fit() {
    var vw = host.clientWidth, vh = host.clientHeight;
    // Project pages show only a strip of the scene above the paper: fit the stage to that strip
    // and centre on the table, so the cup and laptop stay in view.
    var paper = document.querySelector(".paper"), peek = host.hasAttribute("data-scene-peek") && paper;
    if (peek) vh = Math.min(vh, paper.offsetTop + 40);
    scale = Math.max(vw / W, vh / H);
    // Keep the focal point (between the bike and the cup) centered, without exposing the stage edges.
    var FX = 1010, FY = peek ? 640 : 520;
    var tx = Math.min(0, Math.max(vw - W * scale, vw / 2 - FX * scale));
    var ty = Math.min(0, Math.max(vh - H * scale, vh / 2 - FY * scale));
    stage.style.transform = "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + scale + ")";
    // Canvas backing store: just enough pixels for the window at the current scale, capped at 2x.
    var k = Math.min(scale * (window.devicePixelRatio || 1), 2);
    canvas.width = Math.round(WIN.w * k);
    canvas.height = Math.round(WIN.h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (!running) drawFrame(0);
  }

  // ---------- 2. rain ----------
  // Fixed-size particle pool: O(n) per frame, no allocation in the loop.
  var N = 260, drops = new Float32Array(N * 4); // x, y, speed, length
  var SPL = 40, splashes = new Float32Array(SPL * 3), splashHead = 0; // x, y, age
  var WIND = 0.16, LAMP_X = 1292 - WIN.x, LAMP_Y = 204 - WIN.y;
  var r = rnd(99);

  function seedDrop(i, anywhere) {
    var depth = r(); // 0 far, 1 near
    drops[i * 4] = -60 + r() * (WIN.w + 60);
    drops[i * 4 + 1] = anywhere ? r() * WIN.h : -40 - r() * 80;
    drops[i * 4 + 2] = 700 + depth * 900;   // px/s
    drops[i * 4 + 3] = 10 + depth * 22;     // streak length
  }
  for (var i = 0; i < N; i++) seedDrop(i, true);
  for (var j = 0; j < SPL; j++) splashes[j * 3 + 2] = 1;

  function drawFrame(dt) {
    ctx.clearRect(0, 0, WIN.w, WIN.h);
    ctx.lineCap = "round";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    var warm = [];
    for (var i = 0; i < N; i++) {
      var o = i * 4, x = drops[o], y = drops[o + 1], v = drops[o + 2], len = drops[o + 3];
      y += v * dt; x += v * dt * WIND;
      var ground = 440 + (v - 700) / 900 * 110; // nearer drops land lower on the street
      if (y > ground) {
        var s = splashHead++ % SPL;
        splashes[s * 3] = x; splashes[s * 3 + 1] = ground; splashes[s * 3 + 2] = 0;
        seedDrop(i, false);
        continue;
      }
      drops[o] = x; drops[o + 1] = y;
      var dx = x - LAMP_X, dy = y - LAMP_Y;
      if (dx * dx + dy * dy < 22500) { warm.push(x, y, len); continue; }
      ctx.moveTo(x, y); ctx.lineTo(x - len * WIND, y - len);
    }
    ctx.strokeStyle = "rgba(196, 212, 232, 0.32)";
    ctx.stroke();
    if (warm.length) { // drops passing through the street lamp's light
      ctx.beginPath();
      for (var w = 0; w < warm.length; w += 3) { ctx.moveTo(warm[w], warm[w + 1]); ctx.lineTo(warm[w] - warm[w + 2] * WIND, warm[w + 1] - warm[w + 2]); }
      ctx.strokeStyle = "rgba(255, 214, 150, 0.7)";
      ctx.stroke();
    }
    ctx.beginPath();
    for (var s2 = 0; s2 < SPL; s2++) {
      var a = splashes[s2 * 3 + 2];
      if (a >= 1) continue;
      var rx = 2 + a * 10;
      ctx.moveTo(splashes[s2 * 3] + rx, splashes[s2 * 3 + 1]);
      ctx.ellipse(splashes[s2 * 3], splashes[s2 * 3 + 1], rx, rx * 0.25, 0, 0, Math.PI * 2);
      splashes[s2 * 3 + 2] = a + dt * 3.5;
    }
    ctx.strokeStyle = "rgba(200, 214, 230, 0.25)";
    ctx.stroke();
  }

  var running = false, last = 0, raf = 0;
  function loop(t) {
    var dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    drawFrame(dt);
    raf = requestAnimationFrame(loop);
  }
  function visible() { // the scene is fixed; on the home page the paper panel can cover it entirely
    var cover = document.querySelector(".paper");
    return !cover || cover.getBoundingClientRect().top > 64; // 64 = header height
  }
  function update() {
    var should = !reduce.matches && !document.hidden && visible();
    if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }

  fit();
  update();
  if (!running) drawFrame(0.016); // reduced motion: one still frame of rain
  window.addEventListener("resize", fit);
  document.addEventListener("visibilitychange", update);
  window.addEventListener("scroll", update, { passive: true });
  if (reduce.addEventListener) reduce.addEventListener("change", update);

  // ---------- rain sound (procedural, Web Audio) ----------
  var toggles = document.querySelectorAll("[data-rain-toggle]");
  if (!toggles.length) return;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { toggles.forEach(function (b) { b.hidden = true; }); return; }

  var audio = null, master = null, on = false, dropTimer = 0, noise = null;

  function makeNoise(ac) {
    var len = ac.sampleRate * 2, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) { // pink-ish noise (Paul Kellet's economy filter)
        var white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        d[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }
    }
    return buf;
  }

  function startAudio() {
    audio = new AC();
    noise = makeNoise(audio);
    master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);

    // steady rain, muffled by the glass
    var src = audio.createBufferSource(); src.buffer = noise; src.loop = true;
    var lp = audio.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400; lp.Q.value = 0.3;
    var hp = audio.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 180;
    var bed = audio.createGain(); bed.gain.value = 0.55;
    src.connect(lp); lp.connect(hp); hp.connect(bed); bed.connect(master);
    // slow gusts
    var lfo = audio.createOscillator(); lfo.frequency.value = 0.06;
    var depth = audio.createGain(); depth.gain.value = 0.15;
    lfo.connect(depth); depth.connect(bed.gain); lfo.start();
    // low rumble of the street
    var src2 = audio.createBufferSource(); src2.buffer = noise; src2.loop = true; src2.playbackRate.value = 0.5;
    var lp2 = audio.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 220;
    var rum = audio.createGain(); rum.gain.value = 0.5;
    src2.connect(lp2); lp2.connect(rum); rum.connect(master);
    src.start(); src2.start();
  }

  function drop() { // one droplet tapping the window: a short band-passed noise burst
    var t = audio.currentTime;
    var s = audio.createBufferSource(); s.buffer = noise;
    var bp = audio.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800 + Math.random() * 3200; bp.Q.value = 6;
    var g = audio.createGain();
    var peak = 0.08 + Math.random() * 0.22;
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04 + Math.random() * 0.05);
    var out = g;
    if (audio.createStereoPanner) { var p = audio.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); out = p; }
    s.connect(bp); bp.connect(g); out.connect(master);
    s.start(t, Math.random() * 1.8, 0.1);
    dropTimer = setTimeout(drop, 18 + Math.random() * 70);
  }

  function setOn(v) {
    on = v;
    toggles.forEach(function (b) {
      b.setAttribute("aria-pressed", String(v));
    });
    if (v) {
      if (!audio) startAudio();
      audio.resume();
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(0.7, audio.currentTime, 0.6);
      clearTimeout(dropTimer); drop();
    } else if (audio) {
      clearTimeout(dropTimer);
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(0, audio.currentTime, 0.25);
      setTimeout(function () { if (!on) audio.suspend(); }, 1200);
    }
  }

  toggles.forEach(function (b) { b.addEventListener("click", function () { setOn(!on); }); });
  document.addEventListener("visibilitychange", function () {
    if (!audio || !on) return;
    if (document.hidden) { clearTimeout(dropTimer); audio.suspend(); }
    else { audio.resume(); drop(); }
  });
})();
