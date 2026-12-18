// Café scene: first-person view from a walnut bar counter facing a rainy window.
// The laptop on the counter is the site's menu.
//
// Everything lives on one 1600-unit-wide "stage" (art drawn from y=-300 to y=900) that is
// scaled and translated to cover the viewport. Layers, back to front:
//   1. static SVG: sky, nature, lake, parking spot, motorcycle   (rasterized once)
//   2. rain canvas over the window rectangle                      (redrawn per frame)
//   3. static SVG: window frame, lamp, counter, laptop, cup, sleeves
//   4. steam SVG above the cup (CSS animation) and the laptop menu (real HTML)
(function () {
  var host = document.querySelector("[data-scene]");
  if (!host) return;

  var W = 1600, TOP = -300, BOTTOM = 900;
  var WIN = { x: 160, y: -300, w: 1280, h: 905 };            // glass area
  var SCREEN = { x: 284, y: 314, w: 532, h: 322 };           // laptop display
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function rnd(seed) { // deterministic PRNG so the drawing is the same on every load
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function arc(cx, cy, r, a0, a1) { // SVG arc path between two angles (degrees, 0 = right, clockwise)
    var t0 = a0 * Math.PI / 180, t1 = a1 * Math.PI / 180;
    return "M" + f(cx + r * Math.cos(t0)) + " " + f(cy + r * Math.sin(t0)) +
           " A" + r + " " + r + " 0 " + (Math.abs(a1 - a0) > 180 ? 1 : 0) + " 1 " +
           f(cx + r * Math.cos(t1)) + " " + f(cy + r * Math.sin(t1));
  }

  // ---------- nature ----------
  function ridge(seed, y0, amp, step, color) {
    var r = rnd(seed), d = "M100 700 L100 " + y0;
    for (var x = 100; x <= 1500; x += step) d += " L" + x + " " + f(y0 - r() * amp - Math.sin(x / 210 + seed) * amp * 0.6);
    d += " L1500 700 Z";
    return '<path d="' + d + '" fill="' + color + '"/>';
  }
  function forest(seed, yBase, hMin, hMax, color, density) {
    var r = rnd(seed), out = "";
    for (var x = 110; x < 1500; x += density * (0.6 + r() * 0.8)) {
      var h = hMin + r() * (hMax - hMin), w = h * (0.28 + r() * 0.08), y = yBase + r() * 10;
      var d = "M" + f(x) + " " + f(y - h), tiers = 5; // spruce: stacked jagged tiers
      for (var t = 1; t <= tiers; t++) {
        var ty = y - h + (h * t) / tiers, tw = (w * t) / tiers;
        d += " L" + f(x + tw) + " " + f(ty) + " L" + f(x + tw * 0.45) + " " + f(ty - h / tiers * 0.25);
      }
      for (var t2 = tiers; t2 >= 1; t2--) {
        var ty2 = y - h + (h * t2) / tiers, tw2 = (w * t2) / tiers;
        d += " L" + f(x - tw2 * 0.45) + " " + f(ty2 - h / tiers * 0.25) + " L" + f(x - tw2) + " " + f(ty2);
      }
      out += '<path d="' + d + 'Z"/>';
    }
    return '<g fill="' + color + '">' + out + "</g>";
  }
  function moss() {
    var r = rnd(5), out = "";
    var rocks = [[230, 512, 70, 26], [380, 520, 46, 18], [1300, 508, 90, 30], [1440, 515, 60, 22], [640, 518, 40, 14]];
    rocks.forEach(function (k) {
      out += '<ellipse cx="' + k[0] + '" cy="' + k[1] + '" rx="' + k[2] + '" ry="' + k[3] + '" fill="#3b3f3a"/>';
      out += '<ellipse cx="' + (k[0] - k[2] * 0.1) + '" cy="' + (k[1] - k[3] * 0.45) + '" rx="' + k[2] * 0.85 + '" ry="' + k[3] * 0.6 + '" fill="#4f6b2c"/>';
      out += '<ellipse cx="' + (k[0] - k[2] * 0.25) + '" cy="' + (k[1] - k[3] * 0.65) + '" rx="' + k[2] * 0.45 + '" ry="' + k[3] * 0.3 + '" fill="#6f8f3a" opacity="0.8"/>';
    });
    for (var i = 0; i < 70; i++) { // moss tufts along the shore
      var x = 160 + r() * 1280, y = 500 + r() * 26, s = 6 + r() * 14;
      out += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(s * 1.6) + '" ry="' + f(s * 0.6) + '" fill="' + (r() < 0.5 ? "#4a6a2a" : "#5e7f33") + '"/>';
    }
    for (var j = 0; j < 16; j++) { // ferns
      var fx = 170 + r() * 1260, fy = 520 + r() * 8, fd = "";
      for (var k = -3; k <= 3; k++) fd += "M" + f(fx) + " " + f(fy) + " Q" + f(fx + k * 7) + " " + f(fy - 22) + " " + f(fx + k * 13) + " " + f(fy - 10 - Math.abs(k) * 3) + " ";
      out += '<path d="' + fd + '" stroke="#5f8a36" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    }
    return out;
  }
  function gravel() {
    var r = rnd(11), out = "";
    for (var i = 0; i < 260; i++) {
      var x = 160 + r() * 1280, y = 532 + r() * 72, s = 0.8 + r() * 2.2 * ((y - 520) / 80);
      out += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(s * 1.4) + '" ry="' + f(s * 0.7) + '" fill="' + (r() < 0.5 ? "#6d675d" : "#4a463f") + '"/>';
    }
    return out;
  }
  function glassDrops() {
    var r = rnd(42), out = "";
    for (var i = 0; i < 90; i++) {
      var x = WIN.x + r() * WIN.w, y = -240 + r() * 830, s = 1.2 + r() * 3.4;
      out += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(s) + '" ry="' + f(s * 1.25) + '"/>';
    }
    return '<g fill="#e3ecf2" opacity="0.26">' + out + "</g>";
  }

  // ---------- motorcycle ----------
  // Retro standard in the style of the 2019 W800 (no headlight cowl): parallel twin with a
  // bevel-drive cam tower, 18" spoked wheels, chrome fenders, fork gaiters, twin round gauges,
  // teardrop tank with knee pads, flat bench seat, peashooter muffler. Right side, facing right.
  // Ground y=586, wheels r=64 (about 1px per 5mm), wheelbase 280. No logos or badges.
  function bike() {
    function wheel(cx, disc) {
      var cy = 522, sp = "";
      for (var a = 0; a < 360; a += 10) {
        var t = a * Math.PI / 180, t2 = (a + 38) * Math.PI / 180;
        sp += "M" + f(cx + Math.cos(t) * 7) + " " + f(cy + Math.sin(t) * 7) + " L" + f(cx + Math.cos(t2) * 54) + " " + f(cy + Math.sin(t2) * 54);
      }
      return '<circle cx="' + cx + '" cy="' + cy + '" r="59" fill="none" stroke="#0b0c0e" stroke-width="11"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="54" fill="none" stroke="#c9ced4" stroke-width="3"/>' +
        '<path d="' + sp + '" stroke="#aeb4bb" stroke-width="0.9" opacity="0.85"/>' +
        (disc ? '<circle cx="' + cx + '" cy="' + cy + '" r="21" fill="none" stroke="#9aa0a7" stroke-width="5"/><path d="M' + (cx + 8) + " " + (cy - 26) + ' l14 6 l-2 14 l-14 -4 z" fill="#2b2e33"/>'
              : '<circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#8d939a"/>') +
        '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="#d8dde2"/>';
    }
    var chrome = "#cfd5db", chromeDark = "#8f969e", paint = "#5a1216", paintHi = "#8e2a2c";
    return '<g id="bike" transform="translate(30 0)">' +
      wheel(900, false) + wheel(1180, true) +
      // swingarm and rear shock (chrome spring)
      '<path d="M900 522 L1002 512" stroke="#16181b" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M912 512 L944 452" stroke="#1e2125" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M914 506 l10 -4 M918 498 l10 -4 M922 490 l10 -4 M926 482 l10 -4 M930 474 l10 -4 M934 466 l10 -4" stroke="' + chrome + '" stroke-width="3" stroke-linecap="round"/>' +
      // rear fender (chrome) and tail light
      '<path d="' + arc(900, 522, 70, 200, 318) + '" stroke="' + chrome + '" stroke-width="9" fill="none"/>' +
      '<path d="M836 494 l-12 -12" stroke="' + chrome + '" stroke-width="4"/>' +
      '<rect x="814" y="474" width="16" height="10" rx="3" fill="#c22a24"/>' +
      '<circle cx="846" cy="472" r="4" fill="#f0a23a"/>' +
      // frame
      '<path d="M1112 432 L940 452 L912 512" stroke="#121416" stroke-width="7" fill="none" stroke-linejoin="round"/>' +
      '<path d="M1112 436 L1100 520 L1050 560 L990 552 L944 456" stroke="#121416" stroke-width="7" fill="none" stroke-linejoin="round"/>' +
      // side cover
      '<path d="M948 452 L1002 450 L998 496 C984 500 962 498 956 490 Z" fill="' + paint + '"/>' +
      '<path d="M954 458 L996 456" stroke="' + paintHi + '" stroke-width="2" opacity="0.7"/>' +
      // engine: black cases, silver finned twin cylinders, round side cover
      '<path d="M1000 512 C996 548 1020 562 1050 562 L1090 560 C1106 556 1108 532 1100 512 Z" fill="#202327"/>' +
      '<circle cx="1036" cy="534" r="21" fill="#b8bec5"/><circle cx="1036" cy="534" r="14" fill="#d9dee3"/>' +
      '<path d="M1008 512 L1004 462 L1094 458 L1100 512 Z" fill="#9aa1a8"/>' +
      '<g stroke="#5d646b" stroke-width="2.2">' +
        '<line x1="1005" y1="470" x2="1096" y2="466"/><line x1="1005" y1="478" x2="1097" y2="474"/><line x1="1006" y1="486" x2="1097" y2="482"/>' +
        '<line x1="1006" y1="494" x2="1098" y2="490"/><line x1="1007" y1="502" x2="1099" y2="498"/>' +
      "</g>" +
      '<path d="M1000 462 L1002 446 L1098 442 L1098 458 Z" fill="#b7bec5"/>' +
      '<path d="M1012 446 L1012 440 L1088 437 L1088 443" stroke="#7c838a" stroke-width="3" fill="none"/>' +
      // bevel-drive cam tower: thin chrome tube on the right side
      '<path d="M1092 552 L1090 448" stroke="' + chrome + '" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="1092" cy="552" r="7" fill="' + chromeDark + '"/><circle cx="1090" cy="448" r="7" fill="' + chromeDark + '"/>' +
      // exhaust: header down the front, long peashooter muffler, slightly upswept
      '<path d="M1086 470 C1118 478 1122 530 1100 552 C1086 566 1040 570 1000 566" stroke="' + chrome + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<path d="M1004 560 L828 530 L826 542 L1002 574 Z" fill="' + chrome + '"/>' +
      '<path d="M1000 562 L830 534" stroke="#fff" stroke-width="2" opacity="0.55"/>' +
      '<ellipse cx="826" cy="536" rx="3" ry="6.5" fill="#3a3d41"/>' +
      // footpeg
      '<rect x="980" y="540" width="22" height="7" rx="3" fill="#1a1c1f"/>' +
      // bench seat with a slight step, strap
      '<path d="M872 438 C870 428 880 424 896 424 L960 426 C980 424 996 414 1006 418 L1010 438 Z" fill="#141210"/>' +
      '<path d="M880 428 L1000 422" stroke="#3a3530" stroke-width="2"/>' +
      '<path d="M872 438 L1010 438" stroke="#2a2622" stroke-width="3"/>' +
      // teardrop tank with pinstripe and rubber knee pad (no badge)
      '<path d="M996 436 C994 410 1020 398 1060 398 C1096 398 1116 412 1114 428 C1112 438 1100 442 1080 442 Z" fill="' + paint + '"/>' +
      '<path d="M1010 412 C1030 402 1080 400 1104 410" stroke="' + paintHi + '" stroke-width="5" fill="none" opacity="0.8" stroke-linecap="round"/>' +
      '<path d="M1004 428 C1020 414 1080 410 1110 422" stroke="#e7d6b8" stroke-width="1.6" fill="none" opacity="0.8"/>' +
      '<ellipse cx="1028" cy="428" rx="17" ry="8" fill="#1c1a19"/>' +
      // front fork: chrome stanchion, black gaiter, silver lower leg
      '<path d="M1116 424 L1128 452" stroke="' + chrome + '" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M1127 448 L1146 492" stroke="#16181b" stroke-width="12" stroke-linecap="butt"/>' +
      '<path d="M1128 456 l12 -5 M1132 465 l12 -5 M1136 474 l12 -5 M1140 483 l12 -5" stroke="#3a3e43" stroke-width="2"/>' +
      '<path d="M1145 490 L1180 522" stroke="#b5bbc2" stroke-width="11" stroke-linecap="round"/>' +
      '<rect x="1104" y="418" width="26" height="8" rx="3" fill="#2a2d31" transform="rotate(24 1117 422)"/>' +
      // front fender (chrome)
      '<path d="' + arc(1180, 522, 70, 212, 330) + '" stroke="' + chrome + '" stroke-width="8" fill="none"/>' +
      // handlebar, grip, mirror
      '<path d="M1118 412 C1110 396 1098 390 1078 392" stroke="#c5cbd1" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M1080 392 L1060 394" stroke="#111" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M1102 394 L1094 352" stroke="#c5cbd1" stroke-width="3"/>' +
      '<circle cx="1093" cy="346" r="9" fill="#2a2d31"/><circle cx="1093" cy="346" r="6" fill="#9fb3c4"/>' +
      // twin round gauges and round chrome headlight (no cowl)
      '<circle cx="1118" cy="398" r="9" fill="#1d1f22" stroke="' + chrome + '" stroke-width="2.5"/>' +
      '<circle cx="1136" cy="396" r="9" fill="#1d1f22" stroke="' + chrome + '" stroke-width="2.5"/>' +
      '<path d="M1132 420 C1134 404 1156 400 1166 408 C1172 416 1172 436 1166 442 C1156 450 1134 446 1132 430 Z" fill="' + chrome + '"/>' +
      '<path d="M1140 422 C1142 412 1152 410 1158 414" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/>' +
      '<ellipse cx="1168" cy="425" rx="5" ry="18" fill="#fff1c9"/>' +
      '<circle cx="1150" cy="446" r="4" fill="#f0a23a"/>' +
      "</g>";
  }

  var art1 =
'<svg class="scene-art" viewBox="0 -300 1600 1200" width="1600" height="1200" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c120c"/><stop offset="1" stop-color="#3a2519"/></linearGradient>' +
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2229"/><stop offset="0.55" stop-color="#46545b"/><stop offset="0.8" stop-color="#7c8a88"/><stop offset="1" stop-color="#8d9690"/></linearGradient>' +
  '<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa6a3" stop-opacity="0"/><stop offset="1" stop-color="#9aa6a3" stop-opacity="0.55"/></linearGradient>' +
  '<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a8986"/><stop offset="1" stop-color="#3b4a4a"/></linearGradient>' +
  '<linearGradient id="gravel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c4943"/><stop offset="1" stop-color="#5d5951"/></linearGradient>' +
  '<radialGradient id="lantern" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe0a8" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffbf70" stop-opacity="0.3"/><stop offset="1" stop-color="#ffbf70" stop-opacity="0"/></radialGradient>' +
  '<filter id="blur1" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>' +
  '<filter id="blur3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>' +
  '<filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>' +
  '<clipPath id="winclip"><rect x="160" y="-300" width="1280" height="905"/></clipPath>' +
  '<clipPath id="lakeclip"><rect x="160" y="420" width="1280" height="90"/></clipPath>' +
'</defs>' +
'<rect x="0" y="-300" width="1600" height="1200" fill="url(#wall)"/>' +
'<g clip-path="url(#winclip)">' +
  '<rect x="160" y="-300" width="1280" height="905" fill="url(#sky)"/>' +
  '<g filter="url(#blur3)">' +
    ridge(3, 250, 120, 40, "#55636a") +
    '<rect x="160" y="150" width="1280" height="200" fill="url(#mist)"/>' +
    ridge(8, 330, 60, 30, "#3c4c4c") +
  "</g>" +
  '<g filter="url(#blur1)">' +
    forest(21, 395, 50, 110, "#22362b", 16) +
    '<rect x="160" y="320" width="1280" height="90" fill="url(#mist)" opacity="0.6"/>' +
    forest(34, 425, 60, 150, "#1a2a20", 22) +
  "</g>" +
  // lake with blurred reflection of the far shore
  '<rect x="160" y="420" width="1280" height="90" fill="url(#lake)"/>' +
  '<g clip-path="url(#lakeclip)" opacity="0.45" filter="url(#blur6)"><g transform="translate(0 850) scale(1 -1)">' + forest(34, 425, 60, 150, "#1a2a20", 22) + "</g></g>" +
  '<g stroke="#b9c5c1" stroke-width="1.2" opacity="0.35"><line x1="200" y1="440" x2="420" y2="440"/><line x1="700" y1="452" x2="1000" y2="452"/><line x1="1100" y1="436" x2="1380" y2="436"/><line x1="320" y1="470" x2="560" y2="470"/><line x1="900" y1="482" x2="1200" y2="482"/></g>' +
  moss() +
  // gravel parking spot, wet, with a wooden lantern post
  '<path d="M160 528 C400 520 1100 520 1440 528 L1440 605 L160 605 Z" fill="url(#gravel)"/>' +
  gravel() +
  '<ellipse cx="1040" cy="590" rx="210" ry="12" fill="#2c2b28" opacity="0.55"/>' +
  '<rect x="1362" y="330" width="12" height="262" fill="#2a1d14"/>' +
  '<rect x="1352" y="318" width="32" height="40" rx="4" fill="#1a120c"/>' +
  '<rect x="1358" y="324" width="20" height="28" rx="2" fill="#ffd391"/>' +
  '<circle cx="1368" cy="338" r="140" fill="url(#lantern)"/>' +
  '<ellipse cx="1368" cy="596" rx="110" ry="10" fill="#ffcf8a" opacity="0.18" filter="url(#blur6)"/>' +
  '<g opacity="0.22" transform="translate(0 1176) scale(1 -1)" filter="url(#blur3)"><use href="#bike"/></g>' +
  bike() +
  // haze and condensation
  '<rect x="160" y="-300" width="1280" height="905" fill="#c9d4d6" opacity="0.06"/>' +
  '<rect x="160" y="560" width="1280" height="45" fill="#e6ecee" opacity="0.08"/>' +
  glassDrops() +
'</g>' +
'</svg>';

  // ---------- counter, laptop, cup, sleeves ----------
  function walnutGrain() {
    var r = rnd(77), out = "";
    for (var i = 0; i < 34; i++) {
      var y = 612 + i * 6.4 + r() * 3, d = "M-10 " + f(y), amp = 1 + r() * 3;
      for (var x = 0; x <= 1610; x += 80) d += " Q" + f(x + 40) + " " + f(y + (r() - 0.5) * amp * 2) + " " + f(x + 80) + " " + f(y + (r() - 0.5) * amp);
      out += '<path d="' + d + '" stroke="' + (r() < 0.6 ? "#24130b" : "#7a4d33") + '" stroke-width="' + f(0.6 + r() * 1.4) + '" fill="none" opacity="' + f(0.25 + r() * 0.3) + '"/>';
    }
    return out;
  }

  // Forearm in a baggy sleeve, coming from the bottom edge toward the counter.
  // p0: elbow end (off-screen), p1: cuff end; w0/w1: widths.
  function sleeve(p0, p1, w0, w1, flip) {
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    function pt(t, side, bulge) {
      var w = (w0 + (w1 - w0) * t) / 2 * (1 + (bulge || 0));
      return [p0[0] + dx * t + nx * w * side, p0[1] + dy * t + ny * w * side];
    }
    var bulges = [0, 0.08, -0.02, 0.1, 0.0, 0.06, 0];
    var a = [], b = [];
    for (var i = 0; i <= 6; i++) { var t = i / 6 * 0.86; a.push(pt(t, 1, bulges[i])); b.push(pt(t, -1, bulges[(i + 3) % 7] * 0.8)); }
    var d = "M" + f(a[0][0]) + " " + f(a[0][1]);
    for (var j = 1; j < a.length; j++) d += " L" + f(a[j][0]) + " " + f(a[j][1]);
    for (var k = b.length - 1; k >= 0; k--) d += " L" + f(b[k][0]) + " " + f(b[k][1]);
    d += " Z";
    var folds = "";
    [0.22, 0.4, 0.58, 0.74].forEach(function (t, i) {
      var s = pt(t, 1, 0), e = pt(t + 0.05, -1, 0), m = pt(t - 0.04, 0, 0);
      folds += '<path d="M' + f(s[0]) + " " + f(s[1]) + " Q" + f(m[0] + ux * 18) + " " + f(m[1] + uy * 18) + " " + f(e[0]) + " " + f(e[1]) + '" stroke="#6e1210" stroke-width="' + (7 - i) + '" fill="none" opacity="0.45" stroke-linecap="round"/>';
    });
    var lit = flip ? -1 : 1, hs = pt(0.1, lit * 0.62, 0), he = pt(0.8, lit * 0.6, 0);
    var hi = '<path d="M' + f(hs[0]) + " " + f(hs[1]) + " L" + f(he[0]) + " " + f(he[1]) + '" stroke="#ee5a48" stroke-width="14" opacity="0.45" stroke-linecap="round" filter="url(#fblur)"/>';
    // ribbed cuff, gathered a little narrower than the sleeve
    var c0 = pt(0.86, 1, -0.12), c1 = pt(0.86, -1, -0.12), c2 = pt(0.96, -1, -0.16), c3 = pt(0.96, 1, -0.16);
    var cuff = '<path d="M' + [c0, c3, c2, c1].map(function (p) { return f(p[0]) + " " + f(p[1]); }).join(" L") + ' Z" fill="#a51e1b"/>';
    var ribs = "";
    for (var q = -0.8; q <= 0.81; q += 0.2) { var r0 = pt(0.865, q, -0.12), r1 = pt(0.955, q, -0.16); ribs += "M" + f(r0[0]) + " " + f(r0[1]) + " L" + f(r1[0]) + " " + f(r1[1]) + " "; }
    // fingertips peeking out of the long cuff
    var fingers = "";
    [-0.42, -0.14, 0.14, 0.4].forEach(function (q, n) {
      var base = pt(0.955, q * 0.9, -0.16), len = w1 * (0.13 + (n === 1 || n === 2 ? 0.04 : 0)), fw = w1 * 0.105;
      var tipx = base[0] + ux * len, tipy = base[1] + uy * len;
      fingers += '<path d="M' + f(base[0] - nx * fw) + " " + f(base[1] - ny * fw) + " L" + f(tipx - nx * fw) + " " + f(tipy - ny * fw) +
        " Q" + f(tipx + ux * fw * 1.3) + " " + f(tipy + uy * fw * 1.3) + " " + f(tipx + nx * fw) + " " + f(tipy + ny * fw) +
        " L" + f(base[0] + nx * fw) + " " + f(base[1] + ny * fw) + ' Z" fill="#e6b48f" stroke="#b9835f" stroke-width="1.2"/>' +
        '<path d="M' + f(tipx - nx * fw * 0.4 + ux * 1) + " " + f(tipy - ny * fw * 0.4 + uy * 1) + " L" + f(tipx + nx * fw * 0.4 + ux * 1) + " " + f(tipy + ny * fw * 0.4 + uy * 1) + '" stroke="#f3cfb2" stroke-width="2" stroke-linecap="round" opacity="0.8"/>';
    });
    return '<path d="' + d + '" fill="url(#sleeve)"/>' + folds + hi + fingers +
      cuff + '<path d="' + ribs + '" stroke="#7a1512" stroke-width="2.4" opacity="0.7"/>';
  }

  var art2 =
'<svg class="scene-art" viewBox="0 -300 1600 1200" width="1600" height="1200" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<linearGradient id="walnut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1a10"/><stop offset="0.5" stop-color="#4a2b1b"/><stop offset="1" stop-color="#5e3923"/></linearGradient>' +
  '<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a06a44"/><stop offset="0.15" stop-color="#6b4129"/><stop offset="1" stop-color="#3b2214"/></linearGradient>' +
  '<radialGradient id="pool" cx="0.69" cy="0.15" r="0.6"><stop offset="0" stop-color="#ffb35c" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="lampglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd59a" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffb35c" stop-opacity="0.32"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="vignette" cx="0.5" cy="0.6" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>' +
  '<linearGradient id="cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbbca6"/><stop offset="0.35" stop-color="#f7efe2"/><stop offset="0.7" stop-color="#e6d8c4"/><stop offset="1" stop-color="#9c8a74"/></linearGradient>' +
  '<radialGradient id="coffee" cx="0.45" cy="0.5" r="0.55"><stop offset="0" stop-color="#1d0d06"/><stop offset="0.72" stop-color="#3a1a0b"/><stop offset="0.9" stop-color="#7a3d16"/><stop offset="1" stop-color="#4a230d"/></radialGradient>' +
  '<linearGradient id="sleeve" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8e1a17"/><stop offset="0.6" stop-color="#bf2a24"/><stop offset="1" stop-color="#cf352c"/></linearGradient>' +
  '<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f1f25"/><stop offset="1" stop-color="#18181d"/></linearGradient>' +
  '<linearGradient id="laptopbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7e8088"/><stop offset="1" stop-color="#b5b7bd"/></linearGradient>' +
  '<filter id="fblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>' +
  '<filter id="fsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>' +
'</defs>' +
// window frame: one transom, one mullion, dark wood
'<g fill="#1a110b">' +
  '<rect x="140" y="-300" width="24" height="910"/><rect x="1436" y="-300" width="24" height="910"/>' +
  '<rect x="160" y="96" width="1280" height="14"/><rect x="752" y="-300" width="16" height="905"/>' +
'</g>' +
'<g fill="#6b4426" opacity="0.45"><rect x="164" y="-300" width="2" height="905"/><rect x="768" y="-300" width="2" height="905"/><rect x="160" y="110" width="1280" height="2"/></g>' +
// pendant lamp over the cup
'<line x1="1110" y1="-300" x2="1110" y2="40" stroke="#0d0907" stroke-width="3"/>' +
'<circle cx="1110" cy="86" r="270" fill="url(#lampglow)"/>' +
'<path d="M1074 40 h72 l26 42 h-124 z" fill="#2a1a10"/>' +
'<ellipse cx="1110" cy="83" rx="60" ry="7" fill="#ffd9a0"/>' +
// walnut bar counter: top, lit front edge, dark space below
'<rect x="0" y="603" width="1600" height="230" fill="url(#walnut)"/>' +
walnutGrain() +
'<rect x="0" y="603" width="1600" height="230" fill="url(#pool)"/>' +
'<rect x="0" y="601" width="1600" height="5" fill="#140b06" opacity="0.85"/>' +
'<rect x="0" y="830" width="1600" height="34" fill="url(#edge)"/>' +
'<rect x="0" y="830" width="1600" height="2" fill="#c48a5c" opacity="0.7"/>' +
'<rect x="0" y="864" width="1600" height="60" fill="#0e0805"/>' +
// laptop
'<ellipse cx="550" cy="770" rx="330" ry="22" fill="#0a0503" opacity="0.55" filter="url(#fblur)"/>' +
'<path d="M280 300 h540 a10 10 0 0 1 10 10 v342 h-560 v-342 a10 10 0 0 1 10 -10 z" fill="#2b2c30"/>' +
'<rect x="284" y="314" width="532" height="322" rx="3" fill="url(#screen)"/>' +
'<path d="M272 652 h556 l46 104 a8 8 0 0 1 -7 11 h-634 a8 8 0 0 1 -7 -11 z" fill="url(#laptopbase)"/>' +
'<path d="M296 662 h508 l30 66 h-568 z" fill="#2e2f34" opacity="0.88"/>' +
'<g stroke="#56585f" stroke-width="1.2"><line x1="290" y1="676" x2="810" y2="676"/><line x1="283" y1="692" x2="817" y2="692"/><line x1="276" y1="708" x2="824" y2="708"/></g>' +
'<path d="M480 736 h140 l4 22 h-148 z" fill="#a2a4aa"/>' +
'<path d="M290 652 h520 l70 116 h-660 z" fill="#d7e6ff" opacity="0.05"/>' +
// saucer and black coffee
'<ellipse cx="1180" cy="784" rx="150" ry="30" fill="#0a0503" opacity="0.55" filter="url(#fblur)"/>' +
'<ellipse cx="1180" cy="772" rx="138" ry="33" fill="#d6c8b3"/>' +
'<ellipse cx="1180" cy="767" rx="128" ry="28" fill="#efe5d4"/>' +
'<ellipse cx="1180" cy="770" rx="74" ry="15" fill="#c6b6a0"/>' +
'<path d="M1098 668 C1100 726 1116 762 1148 770 L1212 770 C1244 762 1260 726 1262 668 Z" fill="url(#cup)"/>' +
'<path d="M1258 684 C1310 676 1318 736 1266 740 C1262 732 1262 728 1266 724 C1292 722 1290 694 1256 700 Z" fill="#d9ccb8"/>' +
'<ellipse cx="1180" cy="668" rx="82" ry="20" fill="#f6eee2"/>' +
'<ellipse cx="1180" cy="670" rx="73" ry="16" fill="url(#coffee)"/>' +
'<ellipse cx="1158" cy="665" rx="18" ry="3.5" fill="#ffd7a0" opacity="0.6"/>' +
'<path d="M1114 686 C1118 724 1130 750 1150 760" stroke="#fff" stroke-width="5" opacity="0.4" fill="none" stroke-linecap="round"/>' +
// sleeves: shadows first, then the arms
'<ellipse cx="300" cy="840" rx="170" ry="40" fill="#0a0503" opacity="0.5" filter="url(#fsoft)"/>' +
'<ellipse cx="1360" cy="830" rx="170" ry="40" fill="#0a0503" opacity="0.5" filter="url(#fsoft)"/>' +
sleeve([90, 1010], [352, 792], 300, 150, false) +
sleeve([1560, 1010], [1318, 790], 300, 150, true) +
// warm light and vignette
'<circle cx="1110" cy="86" r="560" fill="#ff9d4d" opacity="0.05" filter="url(#fsoft)"/>' +
'<rect x="0" y="-300" width="1600" height="1200" fill="url(#vignette)"/>' +
'</svg>';

  var steam =
'<svg class="scene-steam" viewBox="0 0 220 300" width="220" height="300" aria-hidden="true" focusable="false">' +
  '<defs><linearGradient id="steamfade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4e6" stop-opacity="0.75"/><stop offset="1" stop-color="#fff4e6" stop-opacity="0"/></linearGradient></defs>' +
  '<g fill="none" stroke="url(#steamfade)" stroke-linecap="round">' +
    '<path class="wisp w1" d="M95 290 C70 240 125 210 100 160 C80 120 120 90 105 40" stroke-width="18"/>' +
    '<path class="wisp w2" d="M125 290 C150 245 100 215 128 170 C150 130 110 100 130 50" stroke-width="14"/>' +
    '<path class="wisp w3" d="M110 290 C95 250 140 230 112 190 C92 160 128 130 112 90" stroke-width="22"/>' +
    '<path class="wisp w4" d="M80 290 C60 250 100 230 78 180 C62 140 96 110 84 70" stroke-width="12"/>' +
    '<path class="wisp w5" d="M140 290 C165 250 130 220 150 180 C168 140 140 110 152 70" stroke-width="12"/>' +
  "</g>" +
"</svg>";

  // The laptop menu is real HTML from the page (<template data-laptop>), placed on the screen.
  var menuTpl = document.querySelector("template[data-laptop]");
  host.innerHTML = '<div class="scene-stage">' + art1 + '<canvas class="scene-rain" width="1" height="1"></canvas>' + art2 + steam + "</div>";
  var stage = host.querySelector(".scene-stage");
  if (menuTpl) {
    var screenEl = document.createElement("main");
    screenEl.className = "laptop-screen";
    screenEl.id = "main";
    screenEl.appendChild(menuTpl.content.cloneNode(true));
    stage.appendChild(screenEl);
  }
  var canvas = host.querySelector(".scene-rain");
  var ctx = canvas.getContext("2d");
  var scale = 1, tx = 0, ty = 0, running = false;

  function fit() {
    var vw = host.clientWidth, vh = host.clientHeight;
    scale = Math.max(vw / W, vh / BOTTOM);
    var fx = 820, fy = 520;
    if (vw < vh) { // portrait: zoom out until the laptop fits the width; more sky shows above
      scale = Math.max(vh / (BOTTOM - TOP), Math.min(scale, vw / 600));
      fx = 550;
    }
    tx = Math.min(0, Math.max(vw - W * scale, vw / 2 - fx * scale));
    ty = Math.min(-TOP * scale, Math.max(vh - BOTTOM * scale, vh / 2 - fy * scale));
    stage.style.transform = "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + scale.toFixed(4) + ")";
    var k = Math.min(scale * (window.devicePixelRatio || 1), 1.5);
    canvas.width = Math.round(WIN.w * k);
    canvas.height = Math.round(WIN.h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (!running) drawFrame(0.016);
  }

  // ---------- rain ----------
  // Fixed pool, O(n) per frame, no allocation in the loop.
  var N = 300, drops = new Float32Array(N * 4); // x, y, speed, length
  var SPL = 48, splashes = new Float32Array(SPL * 3), splashHead = 0;
  var WIND = 0.14, LX = 1368 - WIN.x, LY = 338 - WIN.y; // lantern, canvas coords
  var warm = new Float32Array(N * 3);
  var r = rnd(99);
  function seedDrop(i, anywhere) {
    var depth = r();
    drops[i * 4] = -80 + r() * (WIN.w + 80);
    drops[i * 4 + 1] = anywhere ? r() * WIN.h : -30 - r() * 120;
    drops[i * 4 + 2] = 650 + depth * 850;
    drops[i * 4 + 3] = 9 + depth * 22;
  }
  for (var i = 0; i < N; i++) seedDrop(i, true);
  for (var j = 0; j < SPL; j++) splashes[j * 3 + 2] = 1;

  function drawFrame(dt) {
    ctx.clearRect(0, 0, WIN.w, WIN.h);
    ctx.lineCap = "round"; ctx.lineWidth = 1.1;
    ctx.beginPath();
    var nw = 0;
    for (var i = 0; i < N; i++) {
      var o = i * 4, x = drops[o], y = drops[o + 1], v = drops[o + 2], len = drops[o + 3];
      y += v * dt; x += v * dt * WIND;
      var ground = 730 + (v - 650) / 850 * 170; // far drops land on the lake, near ones on the gravel
      if (y > ground) {
        var s = splashHead++ % SPL;
        splashes[s * 3] = x; splashes[s * 3 + 1] = ground; splashes[s * 3 + 2] = 0;
        seedDrop(i, false);
        continue;
      }
      drops[o] = x; drops[o + 1] = y;
      var dx = x - LX, dy = y - LY;
      if (dx * dx + dy * dy < 19600) { warm[nw++] = x; warm[nw++] = y; warm[nw++] = len; continue; }
      ctx.moveTo(x, y); ctx.lineTo(x - len * WIND, y - len);
    }
    ctx.strokeStyle = "rgba(205, 218, 228, 0.3)";
    ctx.stroke();
    if (nw) {
      ctx.beginPath();
      for (var w = 0; w < nw; w += 3) { ctx.moveTo(warm[w], warm[w + 1]); ctx.lineTo(warm[w] - warm[w + 2] * WIND, warm[w + 1] - warm[w + 2]); }
      ctx.strokeStyle = "rgba(255, 214, 150, 0.7)";
      ctx.stroke();
    }
    ctx.beginPath();
    for (var q = 0; q < SPL; q++) {
      var a = splashes[q * 3 + 2];
      if (a >= 1) continue;
      var rx = 2 + a * 11, sx = splashes[q * 3], sy = splashes[q * 3 + 1];
      ctx.moveTo(sx + rx, sy);
      ctx.ellipse(sx, sy, rx, rx * 0.22, 0, 0, Math.PI * 2);
      splashes[q * 3 + 2] = a + dt * 3;
    }
    ctx.strokeStyle = "rgba(210, 222, 230, 0.28)";
    ctx.stroke();
  }

  var last = 0, raf = 0;
  function loop(t) {
    drawFrame(Math.max(0, Math.min((t - last) / 1000, 0.05)));
    last = t;
    raf = requestAnimationFrame(loop);
  }
  function update() {
    var should = !reduce.matches && !document.hidden;
    if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }
  fit();
  update();
  window.addEventListener("resize", fit);
  document.addEventListener("visibilitychange", update);
  if (reduce.addEventListener) reduce.addEventListener("change", update);

  // ---------- open a project: zoom into the laptop screen, then navigate ----------
  host.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-zoom-link]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || reduce.matches) return;
    e.preventDefault();
    var vw = host.clientWidth, vh = host.clientHeight;
    var s2 = Math.max(vw / SCREEN.w, vh / SCREEN.h);
    var x2 = vw / 2 - (SCREEN.x + SCREEN.w / 2) * s2, y2 = vh / 2 - (SCREEN.y + SCREEN.h / 2) * s2;
    document.documentElement.classList.add("zooming");
    stage.style.transform = "translate(" + x2.toFixed(1) + "px, " + y2.toFixed(1) + "px) scale(" + s2.toFixed(4) + ")";
    setTimeout(function () { window.location.href = a.href; }, 650);
  });
  window.addEventListener("pageshow", function () { // coming back via the back button
    document.documentElement.classList.remove("zooming");
    fit();
  });

  // ---------- rain sound: soft drops on glass over a quiet low bed (Web Audio, no files) ----------
  // Events are scheduled on the audio clock a little ahead of time, so timing is steady and the
  // same engine can be rendered offline to measure its level (window.CafeRain.create).
  function createRain(ac, out) {
    var sr = ac.sampleRate;
    var white = ac.createBuffer(1, sr, sr), wd = white.getChannelData(0);
    for (var i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
    var brown = ac.createBuffer(2, sr * 4, sr);
    for (var c = 0; c < 2; c++) { // brown noise: integrated white noise, energy mostly below 500 Hz
      var d = brown.getChannelData(c), last = 0;
      for (var j = 0; j < d.length; j++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[j] = last * 3.5; }
    }
    // gentle low bed, like rain heard through a wall
    var bed = ac.createBufferSource(); bed.buffer = brown; bed.loop = true;
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    var bg = ac.createGain(); bg.gain.value = 0.12;
    bed.connect(lp); lp.connect(bg); bg.connect(out); bed.start();

    function panned(node) {
      if (!ac.createStereoPanner) { node.connect(out); return; }
      var p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7; node.connect(p); p.connect(out);
    }
    // a drop on the glass: a very short band-passed noise tap with a faint ring
    function tap(t, peak) {
      var s = ac.createBufferSource(); s.buffer = white;
      var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500 + Math.random() * 2500; bp.Q.value = 2.5;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + Math.random() * 0.03);
      s.connect(bp); bp.connect(g); panned(g);
      s.start(t, Math.random() * 0.9, 0.07);
    }
    // now and then a heavier drip from the window frame: a soft falling "plip"
    function drip(t) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(900 + Math.random() * 300, t);
      o.frequency.exponentialRampToValueAtTime(430, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g); panned(g);
      o.start(t); o.stop(t + 0.16);
    }
    var nextTap = ac.currentTime + 0.05, nextDrip = ac.currentTime + 1.5;
    return {
      scheduleUntil: function (until) {
        while (nextTap < until) { // sparse and irregular: ~5 per second, sometimes a short cluster
          tap(nextTap, 0.06 + Math.random() * 0.22);
          nextTap += Math.random() < 0.15 ? 0.03 + Math.random() * 0.06 : 0.09 + Math.random() * 0.25;
        }
        while (nextDrip < until) { drip(nextDrip); nextDrip += 2 + Math.random() * 4.5; }
      },
      reset: function () { nextTap = ac.currentTime + 0.05; nextDrip = ac.currentTime + 1.2; }
    };
  }
  window.CafeRain = { create: createRain };

  var toggles = document.querySelectorAll("[data-rain-toggle]");
  if (!toggles.length) return;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { toggles.forEach(function (b) { b.hidden = true; }); return; }
  var LEVEL = 0.9; // master gain: renders offline at about -33 dBFS RMS, peaks near -18 dBFS
  var audio = null, master = null, engine = null, on = false, timer = 0;

  function pump() { engine.scheduleUntil(audio.currentTime + 0.25); }
  function setOn(v) {
    on = v;
    toggles.forEach(function (b) { b.setAttribute("aria-pressed", String(v)); });
    if (v) {
      if (!audio) {
        audio = new AC();
        master = audio.createGain(); master.gain.value = 0; master.connect(audio.destination);
        engine = createRain(audio, master);
      }
      audio.resume();
      engine.reset();
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(LEVEL, audio.currentTime, 0.8);
      clearInterval(timer); timer = setInterval(pump, 100); pump();
    } else if (audio) {
      clearInterval(timer);
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(0, audio.currentTime, 0.25);
      setTimeout(function () { if (!on) audio.suspend(); }, 1200);
    }
  }
  toggles.forEach(function (b) { b.addEventListener("click", function () { setOn(!on); }); });
  document.addEventListener("visibilitychange", function () {
    if (!audio || !on) return;
    if (document.hidden) { clearInterval(timer); audio.suspend(); }
    else { audio.resume(); engine.reset(); timer = setInterval(pump, 100); }
  });
})();
