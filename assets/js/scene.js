// Café scene: first-person view from a walnut bar counter, looking out at a rainy Japanese garden.
// The monitor on the counter is the site's menu.
//
// Everything lives on one 1600-unit-wide "stage" (art drawn from y=-300 to y=900) that is
// scaled and translated to cover the viewport. Layers, back to front:
//   1. static SVG: sky, garden, pond, gravel parking pad, motorcycle   (rasterized once)
//   2. rain canvas over the window                                      (redrawn per frame)
//   3. static SVG: window frame, counter, monitor, keyboard, cup, sleeves
//   4. pendant lamp (its own small SVG, rotated by a pendulum simulation)
//   5. steam (CSS animation) and the menu on the monitor (real HTML)
// Exposes window.CafeScene for the project overlay (zoom into the screen and back).
(function () {
  var host = document.querySelector("[data-scene]");
  if (!host) return;

  var W = 1600, TOP = -300, BOTTOM = 900;
  var WIN = { x: 160, y: -300, w: 1280, h: 905 };            // glass area
  var SCREEN = { x: 270, y: 290, w: 576, h: 340 };           // monitor display
  var PIVOT = { x: 1110, y: -300 }, LAMP_LEN = 330;          // lamp hangs from here
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Reduced motion keeps the ambient scene (slow rain, gentle sway) but drops zoom transitions.
  // The visible motion switch is the hard off.
  var motionOff = false;
  try { motionOff = localStorage.getItem("cafe-motion") === "off"; } catch (e) {}
  function calm() { return reduce.matches ? 0.55 : 1; }

  function rnd(seed) { // deterministic PRNG so the drawing is the same on every load
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function pts(list) { return list.map(function (p) { return f(p[0]) + "," + f(p[1]); }).join(" "); }

  // ================= outside: Japanese garden =================
  // ---- narrow side street seen side-on: a facade parallel to the window, the street running
  // left to right in front of it, the bike parked along the kerb. Low colour, wet greys. ----
  var KERB = 500; // stage y where the pavement meets the road; the road runs to the bottom of the glass
  function rect(x, y, w, h, fill, extra) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (extra || "") + "/>"; }
  // The garage (x 860..1190, y 250..490) is its own layer so the shutter can roll up.
  var GARAGE = { x: 860, y: 250, w: 330, h: KERB - 10 - 250 };
  function alley() {
    var out = "";
    // the building across the alley is close: one plain wall of big concrete blocks
    out += rect(160, -300, 1280, KERB - 10 + 300, "url(#facadeA)");
    var joints = "", row = 0;
    for (var y = -300; y < KERB - 10; y += 62, row++) {
      joints += "M160 " + y + " H1440";
      for (var x = 160 + (row % 2) * 70; x < 1440; x += 140) joints += "M" + x + " " + y + " V" + Math.min(y + 62, KERB - 10);
    }
    out += '<path d="' + joints + '" stroke="#2c2f33" stroke-opacity="0.45" stroke-width="2"/>';
    out += rect(160, KERB - 90, 1280, 80, "url(#damp)");
    // garage opening: lintel and dark jambs; the door and the gym inside are a separate layer
    out += rect(GARAGE.x - 14, GARAGE.y - 28, GARAGE.w + 28, 28, "#34383c") +
           rect(GARAGE.x - 14, GARAGE.y, 14, GARAGE.h, "#3a3e43") + rect(GARAGE.x + GARAGE.w, GARAGE.y, 14, GARAGE.h, "#3a3e43");
    // pavement, kerb, a narrow strip of wet road
    out += rect(160, KERB - 10, 1280, 10, "#7a7f84") + rect(160, KERB, 1280, 8, "#585d62");
    out += rect(160, KERB + 8, 1280, 605 - KERB - 8, "url(#asphalt)");
    [[350, 540, 110], [700, 575, 80], [1300, 560, 120]].forEach(function (pd) {
      out += '<ellipse cx="' + pd[0] + '" cy="' + pd[1] + '" rx="' + pd[2] + '" ry="' + f(pd[2] * 0.07) + '" fill="#8e949a" opacity="0.25"/>';
    });
    return out;
  }
  // Bouldering gym behind the garage door, in garage-local coordinates (330 x 230):
  // a vertical wall, a 30-degree overhang and a slab, with a T-nut bolt grid; holds sit on the grid
  // (never overlapping), colour-coded with start tape; blue crash pads, a sign, a climber.
  function gym() {
    var W = GARAGE.w, H = GARAGE.h, FLOOR = H * 0.8, r = rnd(321), out = "";
    var A = W * 0.42, B = W * 0.78; // panel splits
    out += '<rect width="' + W + '" height="' + H + '" fill="#2a211a"/>';
    out += '<polygon points="0,0 ' + A + ',0 ' + A + ',' + FLOOR + ' 0,' + FLOOR + '" fill="#dcc39c"/>';                 // vertical
    out += '<polygon points="' + A + ',0 ' + B + ',0 ' + (B - 22) + ',' + FLOOR + ' ' + A + ',' + FLOOR + '" fill="#b99a70"/>'; // overhang (in shade)
    out += '<polygon points="' + B + ',0 ' + W + ',0 ' + W + ',' + FLOOR + ' ' + (B - 22) + ',' + FLOOR + '" fill="#e3cda9"/>'; // slab (catches light)
    out += '<path d="M' + A + ' 0 V' + FLOOR + ' M' + B + ' 0 L' + (B - 22) + " " + FLOOR + '" stroke="#8a7050" stroke-width="3"/>';
    // plywood sheet seams and the T-nut grid
    var seams = "", nuts = "";
    for (var y = 0; y < FLOOR; y += 60) seams += "M0 " + y + " H" + W;
    for (var x = 60; x < W; x += 60) seams += "M" + x + " 0 V" + FLOOR;
    out += '<path d="' + seams + '" stroke="#7d6446" stroke-opacity="0.35" stroke-width="1.2"/>';
    for (var gy = 10; gy < FLOOR - 4; gy += 15) for (var gx = 8; gx < W; gx += 15) nuts += '<circle cx="' + gx + '" cy="' + gy + '" r="0.9"/>';
    out += '<g fill="#5a4630" opacity="0.55">' + nuts + "</g>";
    // volumes
    out += '<polygon points="' + (A + 30) + ',40 ' + (A + 70) + ',22 ' + (A + 62) + ',72" fill="#2f6fb0"/><polygon points="' + (A + 30) + ',40 ' + (A + 62) + ',72 ' + (A + 40) + ',70" fill="#245a91"/>';
    out += '<polygon points="30,96 62,80 58,124" fill="#f3c13a"/><polygon points="30,96 58,124 36,120" fill="#d6a520"/>';
    // holds: one per free grid cell, four routes by colour
    var routes = [["#e4572e", "#a83a1c"], ["#3fa7a3", "#2a7a77"], ["#7d5ba6", "#583d7d"], ["#2e8b57", "#1f6340"]];
    var cell = 30, used = {}, holds = "", tape = "";
    function hold(cx, cy, type, c) {
      var col = c[0], dark = c[1], o = '<ellipse cx="' + f(cx + 1.5) + '" cy="' + f(cy + 3) + '" rx="8" ry="4" fill="#000" opacity="0.18"/>';
      if (type === 0) o += '<path d="M' + f(cx - 8) + " " + f(cy + 2) + " C" + f(cx - 8) + " " + f(cy - 7) + " " + f(cx + 8) + " " + f(cy - 7) + " " + f(cx + 8) + " " + f(cy + 2) + " Q" + f(cx) + " " + f(cy - 2) + " " + f(cx - 8) + " " + f(cy + 2) + 'Z" fill="' + col + '"/><path d="M' + f(cx - 6) + " " + f(cy + 1) + " Q" + f(cx) + " " + f(cy - 3) + " " + f(cx + 6) + " " + f(cy + 1) + '" stroke="' + dark + '" stroke-width="2" fill="none"/>';           // jug
      else if (type === 1) o += '<rect x="' + f(cx - 9) + '" y="' + f(cy - 2.5) + '" width="18" height="5" rx="2.5" fill="' + col + '"/><rect x="' + f(cx - 9) + '" y="' + f(cy + 0.5) + '" width="18" height="2" rx="1" fill="' + dark + '"/>'; // crimp
      else if (type === 2) o += '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="9" ry="6.5" fill="' + col + '"/><ellipse cx="' + f(cx - 2.5) + '" cy="' + f(cy - 2.5) + '" rx="4" ry="2.2" fill="#fff" opacity="0.35"/>';  // sloper
      else o += '<path d="M' + f(cx - 4) + " " + f(cy - 8) + " L" + f(cx + 4) + " " + f(cy - 8) + " L" + f(cx + 6) + " " + f(cy + 7) + " L" + f(cx - 6) + " " + f(cy + 7) + 'Z" fill="' + col + '"/><path d="M' + f(cx + 2) + " " + f(cy - 7) + " L" + f(cx + 4) + " " + f(cy + 6) + '" stroke="' + dark + '" stroke-width="1.6"/>';  // pinch
      return o + '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="1.4" fill="#1d1a17"/>';
    }
    routes.forEach(function (c, ri) {
      var x0 = 18 + ri * 78;                       // each route climbs roughly a vertical line
      for (var k = 0; k < 6; k++) {
        var gx = Math.round((x0 + (r() - 0.5) * 50) / cell), gy = Math.round((FLOOR - 26 - k * 30 - r() * 8) / cell);
        var key = gx + "," + gy;
        if (used[key] || gx < 0 || gx * cell > W - 10 || gy < 1) continue;
        used[key] = 1;
        var hx = gx * cell + 12, hy = gy * cell;
        holds += hold(hx, hy, (r() * 4) | 0, c);
        if (k === 0) tape += '<path d="M' + (hx - 6) + " " + (hy + 10) + " l6 6 l6 -6" + '" stroke="' + c[0] + '" stroke-width="3" fill="none"/>';  // start tape
      }
    });
    out += holds + tape;
    // a climber on the overhang: arms up to a hold, feet smeared, chalk bag
    var cx = A + 58, cy = 92;
    out += '<g fill="#2b2522" stroke="#2b2522" stroke-linecap="round">' +
      '<circle cx="' + cx + '" cy="' + (cy - 26) + '" r="7"/>' +
      '<path d="M' + cx + " " + (cy - 18) + " L" + (cx + 2) + " " + (cy + 14) + '" stroke-width="11"/>' +
      '<path d="M' + (cx - 2) + " " + (cy - 14) + " L" + (cx - 12) + " " + (cy - 40) + " M" + (cx + 4) + " " + (cy - 14) + " L" + (cx + 16) + " " + (cy - 38) + '" stroke-width="4.5" fill="none"/>' +
      '<path d="M' + cx + " " + (cy + 14) + " L" + (cx - 16) + " " + (cy + 26) + " L" + (cx - 10) + " " + (cy + 44) + " M" + (cx + 4) + " " + (cy + 14) + " L" + (cx + 20) + " " + (cy + 30) + " L" + (cx + 14) + " " + (cy + 46) + '" stroke-width="5.5" fill="none"/>' +
      '</g><rect x="' + (cx - 1) + '" y="' + (cy + 8) + '" width="7" height="8" rx="2" fill="#e4572e"/>' +
      hold(cx - 12, cy - 44, 0, routes[0]) + hold(cx + 17, cy - 42, 2, routes[0]);
    // sign
    out += '<rect x="' + (W / 2 - 52) + '" y="6" width="104" height="22" rx="3" fill="#1f1b18"/>' +
           '<text x="' + (W / 2) + '" y="22" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="14" letter-spacing="3" fill="#f3c13a">BOULDER</text>';
    // crash pads with seams, a chalk bucket and a brush
    out += '<rect y="' + FLOOR + '" width="' + W + '" height="' + (H - FLOOR) + '" fill="#2b4f78"/>' +
           '<rect y="' + FLOOR + '" width="' + W + '" height="6" fill="#4a79ad"/>' +
           '<path d="M' + (W * 0.34) + " " + FLOOR + " V" + H + " M" + (W * 0.68) + " " + FLOOR + " V" + H + '" stroke="#1d3a5a" stroke-width="2.5"/>' +
           '<rect x="' + (W - 48) + '" y="' + (FLOOR - 14) + '" width="18" height="16" rx="3" fill="#e9e6df"/><ellipse cx="' + (W - 39) + '" cy="' + (FLOOR - 14) + '" rx="9" ry="3" fill="#ffffff"/>';
    // warm strip light and a falloff toward the floor
    out += '<rect x="10" y="0" width="' + (W - 20) + '" height="4" fill="#fff1cf"/><rect width="' + W + '" height="' + H + '" fill="url(#gymlight)"/>';
    return '<svg class="gym" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' +
      '<defs><linearGradient id="gymlight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0" stop-opacity="0.22"/><stop offset="1" stop-color="#3a2a1a" stop-opacity="0.25"/></linearGradient></defs>' + out + "</svg>";
  }

  // ================= motorcycle =================
  // Café-racer build of a W800, drawn from the reference photo (left side, facing left):
  // silver tank, brown ribbed seat, black spoked rims with chunky tyres, small headlight,
  // low bars, black peashooter exhaust, black side box. No logos.
  // Drawn in the photo's pixel space (600x400) and placed with one transform.
  function bike() {
    function wheel(cx, cy, front) {
      var sp = "";
      for (var a = 0; a < 360; a += 9) {
        var t = a * Math.PI / 180, t2 = (a + (a % 18 ? 30 : -30)) * Math.PI / 180;
        sp += "M" + f(cx + Math.cos(t) * 12) + " " + f(cy + Math.sin(t) * 12) + " L" + f(cx + Math.cos(t2) * 60) + " " + f(cy + Math.sin(t2) * 60);
      }
      return '<circle cx="' + cx + '" cy="' + cy + '" r="73.5" fill="none" stroke="#121214" stroke-width="23"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="84" fill="none" stroke="#262629" stroke-width="3" stroke-dasharray="7 5"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="62" fill="none" stroke="#1d1d20" stroke-width="5"/>' +
        '<path d="' + sp + '" stroke="#a7acb2" stroke-width="1.3" opacity="0.9"/>' +
        (front ? '<circle cx="' + cx + '" cy="' + cy + '" r="30" fill="none" stroke="#9ba1a8" stroke-width="7"/>'
               : '<circle cx="' + cx + '" cy="' + cy + '" r="24" fill="#3a3d42"/><circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#8d939a"/>') +
        '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#c9ced4"/>';
    }
    // drawn facing left in the reference photo's pixel space, mirrored about x=1100 to face right
    return '<g transform="translate(2200 0) scale(-1 1)"><g id="bike" transform="translate(872 312.6) scale(0.753)">' +
      wheel(118, 278, true) + wheel(490, 278, false) +
      // fenders: short silver
      '<path d="M140 190 C170 186 196 198 206 214" stroke="#c4c9cf" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M470 184 C505 180 532 186 548 196" stroke="#c4c9cf" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<rect x="540" y="186" width="14" height="9" rx="2" fill="#c22a24"/>' +
      // swingarm, rear shock with black spring
      '<path d="M330 286 L490 278" stroke="#151517" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M442 176 L472 268" stroke="#2a2c30" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M440 192 l16 -4 M444 204 l16 -4 M448 216 l16 -4 M452 228 l16 -4 M456 240 l16 -4 M460 252 l16 -4" stroke="#0e0e10" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="442" cy="176" r="5" fill="#c4c9cf"/><circle cx="472" cy="268" r="5" fill="#c4c9cf"/>' +
      // frame
      '<path d="M188 120 L470 176 M174 150 L236 300 L330 304 L412 238 L470 176 M330 304 L332 286" stroke="#141416" stroke-width="8" fill="none" stroke-linejoin="round"/>' +
      // black side box under the seat
      '<path d="M336 196 C340 186 400 184 410 196 C418 214 410 236 396 238 L350 238 C336 234 330 214 336 196 Z" fill="#0f0f11"/>' +
      '<path d="M348 196 C368 190 392 190 404 198" stroke="#6b6f76" stroke-width="3" fill="none" opacity="0.7"/>' +
      // engine: carb/air box, finned cylinder, silver cases with round covers
      '<rect x="310" y="204" width="24" height="36" rx="5" fill="#1b1b1e"/>' +
      '<path d="M250 194 L308 194 L310 250 L252 250 Z" fill="#b9bfc6"/>' +
      '<g stroke="#717880" stroke-width="2.6"><line x1="250" y1="204" x2="309" y2="204"/><line x1="250" y1="213" x2="309" y2="213"/><line x1="251" y1="222" x2="309" y2="222"/><line x1="251" y1="231" x2="310" y2="231"/><line x1="252" y1="240" x2="310" y2="240"/></g>' +
      '<path d="M244 182 L314 182 L314 196 L244 196 Z" fill="#d3d8dd"/>' +
      '<path d="M236 252 C232 290 252 306 290 306 L350 304 C366 300 368 270 356 250 Z" fill="#a9afb6"/>' +
      '<circle cx="278" cy="276" r="27" fill="#d7dce1"/><circle cx="278" cy="276" r="18" fill="#eef1f4"/><circle cx="330" cy="272" r="14" fill="#c6cbd1"/>' +
      // exhaust: black header down the front, black peashooter running back
      '<path d="M248 214 C222 226 220 280 236 296 C250 308 300 304 390 296" stroke="#18181b" stroke-width="13" fill="none" stroke-linecap="round"/>' +
      '<path d="M388 288 L524 276 L526 290 L390 306 Z" fill="#1c1c1f"/>' +
      '<path d="M392 292 L520 280" stroke="#4a4d52" stroke-width="2.5" opacity="0.8"/>' +
      // centre stand, footpeg
      '<path d="M332 306 L338 346 M330 346 L360 346" stroke="#151517" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="318" y="296" width="24" height="7" rx="3" fill="#2a2a2d"/>' +
      // brown ribbed seat with a small kick-up
      '<path d="M330 150 C334 142 420 144 452 146 C462 144 470 138 474 140 C478 150 470 172 456 178 L338 182 C330 176 328 160 330 150 Z" fill="#5b2b22"/>' +
      '<g stroke="#3e1a14" stroke-width="2">' +
        '<line x1="346" y1="150" x2="346" y2="178"/><line x1="362" y1="148" x2="362" y2="179"/><line x1="378" y1="148" x2="378" y2="179"/><line x1="394" y1="148" x2="394" y2="178"/>' +
        '<line x1="410" y1="148" x2="410" y2="178"/><line x1="426" y1="148" x2="426" y2="178"/><line x1="442" y1="148" x2="442" y2="177"/>' +
      "</g>" +
      '<path d="M336 152 C380 146 430 148 462 146" stroke="#8a4a3a" stroke-width="3" fill="none" opacity="0.8"/>' +
      // silver teardrop tank
      '<path d="M206 176 C204 150 222 124 262 120 C300 116 330 130 336 150 C340 168 332 180 318 182 L214 184 Z" fill="url(#tank)"/>' +
      '<path d="M226 136 C252 124 296 122 322 136" stroke="#ffffff" stroke-width="6" fill="none" opacity="0.7" stroke-linecap="round"/>' +
      '<path d="M220 170 C260 164 300 166 330 172" stroke="#8d939a" stroke-width="2" fill="none"/>' +
      // fork with gaiter, low bars, small gauge, small headlight
      '<path d="M118 278 L150 206" stroke="#1a1a1c" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M150 206 L172 156" stroke="#121214" stroke-width="15"/>' +
      '<path d="M151 198 l14 6 M155 188 l14 6 M159 178 l14 6 M163 168 l14 6" stroke="#3a3d42" stroke-width="2.5"/>' +
      '<path d="M172 156 L190 118" stroke="#a9afb6" stroke-width="10"/>' +
      // steering head: the frame's top and down tubes meet here, the fork turns inside it
      '<path d="M190 108 L170 156" stroke="#141416" stroke-width="15" stroke-linecap="round"/>' +
      '<path d="M186 110 L168 152" stroke="#3a3d42" stroke-width="3"/>' +
      '<rect x="180" y="106" width="34" height="12" rx="4" fill="#1b1b1e"/>' +
      '<path d="M200 110 L238 104" stroke="#1b1b1e" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M222 106 L244 102" stroke="#6b3a2a" stroke-width="10" stroke-linecap="round"/>' +
      '<circle cx="206" cy="100" r="9" fill="#141416" stroke="#9ba1a8" stroke-width="2"/>' +
      '<circle cx="164" cy="138" r="19" fill="#141416"/>' +
      '<ellipse cx="148" cy="138" rx="6" ry="18" fill="#c4c9cf"/>' +
      '<ellipse cx="146" cy="138" rx="3.5" ry="14" fill="#fff1c9"/>' +
      "</g></g>";
  }

  var art1 =
'<svg class="scene-art" viewBox="0 -300 1600 1200" width="1600" height="1200" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c120c"/><stop offset="1" stop-color="#3a2519"/></linearGradient>' +
  '<linearGradient id="overcast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ea3a8"/><stop offset="1" stop-color="#7d8288"/></linearGradient>' +
  '<linearGradient id="mistband" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bec2" stop-opacity="0"/><stop offset="0.55" stop-color="#c3c7cb" stop-opacity="0.55"/><stop offset="0.72" stop-color="#b9bec2" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="facadeA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565b60"/><stop offset="1" stop-color="#43474c"/></linearGradient>' +
  '<linearGradient id="damp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2125" stop-opacity="0"/><stop offset="1" stop-color="#1e2125" stop-opacity="0.35"/></linearGradient>' +
  '<linearGradient id="facadeB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#64696e"/><stop offset="1" stop-color="#51565b"/></linearGradient>' +
  '<linearGradient id="asphalt" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2e3135"/><stop offset="1" stop-color="#5d6267"/></linearGradient>' +
  '<linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5a2c"/><stop offset="1" stop-color="#1e3a26"/></linearGradient>' +
  '<linearGradient id="mossbank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cb83a"/><stop offset="0.4" stop-color="#4f8f26"/><stop offset="1" stop-color="#2c5a1a"/></linearGradient>' +
  '<linearGradient id="mosscap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6d452"/><stop offset="0.45" stop-color="#6aa82e"/><stop offset="1" stop-color="#3a6e20"/></linearGradient>' +
  '<linearGradient id="stone" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#9da49e"/><stop offset="1" stop-color="#687069"/></linearGradient>' +
  '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fd3c0"/><stop offset="0.35" stop-color="#16b0a6"/><stop offset="0.75" stop-color="#0d8f93"/><stop offset="1" stop-color="#0b7487"/></linearGradient>' +
  // velvet moss: fractal noise split into light tips and dark hollows, kept inside the shape
  '<filter id="mossy" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="3" seed="4" result="n"/>' +
    '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.84  0 0 0 0 0.26  1.5 0 0 0 -0.8" result="hi"/><feComposite in="hi" in2="SourceGraphic" operator="in" result="hi2"/>' +
    '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.2  0 0 0 0 0.04  -1.8 0 0 0 0.78" result="lo"/><feComposite in="lo" in2="SourceGraphic" operator="in" result="lo2"/>' +
    '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="lo2"/><feMergeNode in="hi2"/></feMerge></filter>' +
  '<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3b3aa" stop-opacity="0"/><stop offset="1" stop-color="#a3b3aa" stop-opacity="0.55"/></linearGradient>' +
  '<linearGradient id="pond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0c4" stop-opacity="0.95"/><stop offset="0.5" stop-color="#4fa196"/><stop offset="1" stop-color="#2f7a70"/></linearGradient>' +
  '<linearGradient id="gravel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#77756e"/><stop offset="1" stop-color="#94918a"/></linearGradient>' +
  '<linearGradient id="tank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset="0.45" stop-color="#c3c8cd"/><stop offset="1" stop-color="#8c9298"/></linearGradient>' +
  '<radialGradient id="lanternglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe0a8" stop-opacity="0.85"/><stop offset="0.35" stop-color="#ffbf70" stop-opacity="0.28"/><stop offset="1" stop-color="#ffbf70" stop-opacity="0"/></radialGradient>' +
  '<filter id="blur1" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>' +
  '<filter id="blur3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>' +
  '<filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>' +
  '<clipPath id="winclip"><rect x="160" y="-300" width="1280" height="905"/></clipPath>' +
'</defs>' +
'<rect x="0" y="-300" width="1600" height="1200" fill="url(#wall)"/>' +
'<g clip-path="url(#winclip)">' +
  alley() +
'</g>' +
'</svg>';

  // ================= inside: counter, monitor, keyboard, cup, sleeves =================
  function walnutGrain() {
    var r = rnd(77), out = "";
    for (var i = 0; i < 34; i++) {
      var y = 612 + i * 6.4 + r() * 3, d = "M-10 " + f(y), amp = 1 + r() * 3;
      for (var x = 0; x <= 1610; x += 80) d += " Q" + f(x + 40) + " " + f(y + (r() - 0.5) * amp * 2) + " " + f(x + 80) + " " + f(y + (r() - 0.5) * amp);
      out += '<path d="' + d + '" stroke="' + (r() < 0.6 ? "#24130b" : "#7a4d33") + '" stroke-width="' + f(0.6 + r() * 1.4) + '" fill="none" opacity="' + f(0.25 + r() * 0.3) + '"/>';
    }
    return out;
  }

  // 65% keyboard (black case, grey/white caps, red Esc and Enter, Japanese sub-legends),
  // projected onto the counter with simple perspective: far edge narrower than the near edge.
  function keyboard() {
    var CX = 558, Y0 = 704, Y1 = 798, WF = 420, WN = 500;
    function P(u, v) { var hw = (WF + (WN - WF) * v) / 2; return [CX + (u / 16 - 0.5) * 2 * hw, Y0 + (Y1 - Y0) * v]; }
    function quad(u0, v0, u1, v1, dy) { dy = dy || 0; return [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)].map(function (p) { return [p[0], p[1] + dy]; }); }
    var M = "m", A = "a", R = "r", S = "s"; // mod (grey), alpha (white), red, space
    var rows = [
      [["Esc", 1, R], ["1ぬ", 1, A], ["2ふ", 1, A], ["3あ", 1, A], ["4う", 1, A], ["5え", 1, A], ["6お", 1, A], ["7や", 1, A], ["8ゆ", 1, A], ["9よ", 1, A], ["0わ", 1, A], ["-ほ", 1, A], ["=へ", 1, A], ["←", 2, M], ["Home", 1, M]],
      [["Tab", 1.5, M], ["Qた", 1, A], ["Wて", 1, A], ["Eい", 1, A], ["Rす", 1, A], ["Tか", 1, A], ["Yん", 1, A], ["Uな", 1, A], ["Iに", 1, A], ["Oら", 1, A], ["Pせ", 1, A], ["[", 1, A], ["]", 1, A], ["\\む", 1.5, A], ["PgUp", 1, M]],
      [["Caps", 1.75, M], ["Aち", 1, A], ["Sと", 1, A], ["Dし", 1, A], ["Fは", 1, A], ["Gき", 1, A], ["Hく", 1, A], ["Jま", 1, A], ["Kの", 1, A], ["Lり", 1, A], [";れ", 1, A], ["'け", 1, A], ["↵", 2.25, R], ["PgDn", 1, M]],
      [["Shift", 2.25, M], ["Zつ", 1, A], ["Xさ", 1, A], ["Cそ", 1, A], ["Vひ", 1, A], ["Bこ", 1, A], ["Nみ", 1, A], ["Mも", 1, A], [",ね", 1, A], [".る", 1, A], ["/め", 1, A], ["Shift", 1.75, M], ["↑", 1, A], ["End", 1, M]],
      [["Ctrl", 1.25, M], ["Win", 1.25, M], ["Alt", 1.25, M], ["", 6.25, S], ["Alt", 1, M], ["Fn", 1, M], [null, 1], ["←", 1, A], ["↓", 1, A], ["→", 1, A]]
    ];
    // physical key code for each drawn cap, and the key value a click on it should send
    var KEYS = { KeyW: "w", KeyS: "s", KeyJ: "j", KeyK: "k", KeyH: "h", KeyL: "l", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown",
                 ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", Enter: "Enter", Escape: "Escape" };
    var NAMED = { Esc: "Escape", Tab: "Tab", Caps: "CapsLock", Ctrl: "ControlLeft", Win: "MetaLeft", Fn: "Fn", Home: "Home", PgUp: "PageUp",
                  PgDn: "PageDown", End: "End", "\u21b5": "Enter", "\u2191": "ArrowUp", "\u2193": "ArrowDown", "\u2192": "ArrowRight",
                  "-": "Minus", "=": "Equal", "[": "BracketLeft", "]": "BracketRight", ";": "Semicolon", "'": "Quote", ",": "Comma", ".": "Period", "/": "Slash", "\\": "Backslash" };
    var seen = {};
    function keyCode(lab, ri) {
      var c = lab.charAt(0);
      if (lab === "") return "Space";
      if (lab === "\u2190") return ri === 0 ? "Backspace" : "ArrowLeft";
      if (lab === "Shift" || lab === "Alt") { var side = seen[lab] ? "Right" : "Left"; seen[lab] = 1; return lab + side; }
      if (NAMED[lab]) return NAMED[lab];
      if (/[A-Z]/.test(c) && (lab.length === 1 || lab.charCodeAt(1) > 0x3000)) return "Key" + c;
      if (/[0-9]/.test(c)) return "Digit" + c;
      return NAMED[c] || c;
    }
    // per colour: top face, front skirt, side skirts (the sides catch less light)
    var col = { m: ["#c6c5c0", "#a3a29d", "#8f8e8a"], a: ["#f2f1ed", "#d2d0ca", "#bcbab4"], r: ["#ef3d63", "#bd284b", "#a32041"], s: ["#f4f3ef", "#d4d2cc", "#bebcb6"] };
    function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
    function poly(p, fill, extra) { return '<polygon points="' + pts(p) + '" fill="' + fill + '"' + (extra || "") + "/>"; }
    var out = '<defs><linearGradient id="dish" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.45"/><stop offset="0.35" stop-color="#fff" stop-opacity="0"/><stop offset="0.7" stop-color="#000" stop-opacity="0.07"/><stop offset="1" stop-color="#fff" stop-opacity="0.18"/></linearGradient></defs>';
    // case: front face and top plate
    var c = quad(-0.35, -0.08, 16.35, 1.08);
    out += poly([c[3], c[2], [c[2][0] + 2, c[2][1] + 11], [c[3][0] - 2, c[3][1] + 11]], "#08080a");
    out += poly(c, "#18181b");
    out += '<polyline points="' + pts([c[3], c[0], c[1]]) + '" stroke="#3a3a40" stroke-width="1.5" fill="none"/>';
    rows.forEach(function (row, ri) {
      var u = 0, v0 = ri / 5 + 0.012, v1 = (ri + 1) / 5 - 0.012;
      row.forEach(function (k) {
        var w = k[1];
        if (k[0] !== null) {
          // a cap is a frustum: footprint on the plate, smaller top face lifted 4 units
          var cc = col[k[2]], b = quad(u + 0.03, v0, u + w - 0.03, v1), t = quad(u + 0.16, v0 + 0.012, u + w - 0.16, v1 - 0.07, -4);
          var code = keyCode(k[0], ri), kk = KEYS[code] || "";
          out += poly([b[0], b[1], b[2], b[3]], "#0c0c0e", ' opacity="0.55" transform="translate(0 1.5)"') + // contact shadow
                 '<g class="kc" data-code="' + code + '" data-key="' + esc(kk) + '">' +
                 poly([b[0], t[0], t[3], b[3]], cc[2]) + poly([b[1], t[1], t[2], b[2]], cc[2]) +           // side skirts
                 poly([t[3], t[2], b[2], b[3]], cc[1]) +                                                   // front skirt
                 poly(t, cc[0], ' class="tf"') + poly(t, "url(#dish)") + "</g>";                            // dished top
        }
        u += w;
      });
    });
    return '<g font-family="system-ui, sans-serif" font-weight="500">' + out + "</g>";
  }

  // Forearm in a baggy hoodie sleeve, coming from the bottom edge; the hand stays inside the
  // long ribbed cuff (no fingers). p0: elbow end (off-screen), p1: cuff end; w0/w1: widths.
  function sleeve(p0, p1, w0, w1, flip) {
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    function pt(t, side, bulge) {
      var w = (w0 + (w1 - w0) * t) / 2 * (1 + (bulge || 0));
      return [p0[0] + dx * t + nx * w * side, p0[1] + dy * t + ny * w * side];
    }
    var bulges = [0, 0.08, -0.02, 0.1, 0.0, 0.06, 0], a = [], b = [];
    for (var i = 0; i <= 6; i++) { var t = i / 6 * 0.86; a.push(pt(t, 1, bulges[i])); b.push(pt(t, -1, bulges[(i + 3) % 7] * 0.8)); }
    var d = "M" + a.concat(b.reverse()).map(function (p) { return f(p[0]) + " " + f(p[1]); }).join(" L") + " Z";
    var folds = "";
    [0.22, 0.4, 0.58, 0.74].forEach(function (t, i) {
      var s = pt(t, 1, 0), e = pt(t + 0.05, -1, 0), m = pt(t - 0.04, 0, 0);
      folds += '<path d="M' + f(s[0]) + " " + f(s[1]) + " Q" + f(m[0] + ux * 18) + " " + f(m[1] + uy * 18) + " " + f(e[0]) + " " + f(e[1]) + '" stroke="#6e1210" stroke-width="' + (7 - i) + '" fill="none" opacity="0.45" stroke-linecap="round"/>';
    });
    var lit = flip ? -1 : 1, hs = pt(0.1, lit * 0.62, 0), he = pt(0.8, lit * 0.6, 0);
    var hi = '<path d="M' + f(hs[0]) + " " + f(hs[1]) + " L" + f(he[0]) + " " + f(he[1]) + '" stroke="#ee5a48" stroke-width="14" opacity="0.45" stroke-linecap="round" filter="url(#fblur)"/>';
    // ribbed cuff, slightly gathered, ending in a soft rounded edge
    var c0 = pt(0.86, 1, -0.1), c1 = pt(0.86, -1, -0.1), c2 = pt(1.0, -1, -0.16), c3 = pt(1.0, 1, -0.16);
    var tip = [p1[0] + ux * 14, p1[1] + uy * 14];
    var cuff = '<path d="M' + f(c0[0]) + " " + f(c0[1]) + " L" + f(c3[0]) + " " + f(c3[1]) +
      " Q" + f(tip[0] + nx * w1 * 0.42) + " " + f(tip[1] + ny * w1 * 0.42) + " " + f(tip[0]) + " " + f(tip[1]) +
      " Q" + f(tip[0] - nx * w1 * 0.42) + " " + f(tip[1] - ny * w1 * 0.42) + " " + f(c2[0]) + " " + f(c2[1]) +
      " L" + f(c1[0]) + " " + f(c1[1]) + ' Z" fill="#a51e1b"/>';
    var ribs = "";
    for (var q = -0.8; q <= 0.81; q += 0.16) { var r0 = pt(0.865, q, -0.1), r1 = pt(0.995, q * 0.92, -0.16); ribs += "M" + f(r0[0]) + " " + f(r0[1]) + " L" + f(r1[0]) + " " + f(r1[1]) + " "; }
    var seam0 = pt(0.86, 1, -0.1), seam1 = pt(0.86, -1, -0.1);
    return '<path d="' + d + '" fill="url(#sleeve)"/>' + folds + hi + cuff +
      '<path d="' + ribs + '" stroke="#7a1512" stroke-width="2.4" opacity="0.65"/>' +
      '<path d="M' + f(seam0[0]) + " " + f(seam0[1]) + " L" + f(seam1[0]) + " " + f(seam1[1]) + '" stroke="#6e1210" stroke-width="3" opacity="0.6"/>';
  }

  var art2 =
'<svg class="scene-art" viewBox="0 -300 1600 1200" width="1600" height="1200" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<linearGradient id="walnut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1a10"/><stop offset="0.5" stop-color="#4a2b1b"/><stop offset="1" stop-color="#5e3923"/></linearGradient>' +
  '<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a06a44"/><stop offset="0.15" stop-color="#6b4129"/><stop offset="1" stop-color="#3b2214"/></linearGradient>' +
  '<radialGradient id="pool" cx="0.69" cy="0.15" r="0.6"><stop offset="0" stop-color="#ffb35c" stop-opacity="0.42"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="warmwash" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffa64d" stop-opacity="0.16"/><stop offset="0.5" stop-color="#ff9d4d" stop-opacity="0.06"/><stop offset="1" stop-color="#ff9d4d" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="vignette" cx="0.5" cy="0.6" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>' +
  '<linearGradient id="cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbbca6"/><stop offset="0.35" stop-color="#f7efe2"/><stop offset="0.7" stop-color="#e6d8c4"/><stop offset="1" stop-color="#9c8a74"/></linearGradient>' +
  '<radialGradient id="coffee" cx="0.45" cy="0.5" r="0.55"><stop offset="0" stop-color="#1d0d06"/><stop offset="0.72" stop-color="#3a1a0b"/><stop offset="0.9" stop-color="#7a3d16"/><stop offset="1" stop-color="#4a230d"/></radialGradient>' +
  '<linearGradient id="sleeve" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8e1a17"/><stop offset="0.6" stop-color="#bf2a24"/><stop offset="1" stop-color="#cf352c"/></linearGradient>' +
  '<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f1f25"/><stop offset="1" stop-color="#18181d"/></linearGradient>' +
  '<linearGradient id="stand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2a2e"/><stop offset="0.5" stop-color="#4a4a50"/><stop offset="1" stop-color="#232327"/></linearGradient>' +
  '<filter id="fblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>' +
  '<filter id="fsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>' +
'</defs>' +
// window frame: one transom, one mullion (mostly behind the monitor), dark wood
'<g fill="#1a110b">' +
  '<rect x="140" y="-300" width="24" height="910"/><rect x="1436" y="-300" width="24" height="910"/>' +
  '<rect x="160" y="96" width="1280" height="14"/><rect x="752" y="-300" width="16" height="905"/>' +
'</g>' +
'<g fill="#6b4426" opacity="0.45"><rect x="164" y="-300" width="2" height="905"/><rect x="768" y="-300" width="2" height="905"/><rect x="160" y="110" width="1280" height="2"/></g>' +
// walnut bar counter: top, lit front edge, dark space below
'<rect x="0" y="603" width="1600" height="230" fill="url(#walnut)"/>' +
walnutGrain() +
'<rect x="0" y="603" width="1600" height="230" fill="url(#pool)"/>' +
'<rect x="0" y="601" width="1600" height="5" fill="#140b06" opacity="0.85"/>' +
'<rect x="0" y="830" width="1600" height="34" fill="url(#edge)"/>' +
'<rect x="0" y="830" width="1600" height="2" fill="#c48a5c" opacity="0.7"/>' +
'<rect x="0" y="864" width="1600" height="60" fill="#0e0805"/>' +
// monitor on a stand
'<ellipse cx="558" cy="696" rx="120" ry="14" fill="#0a0503" opacity="0.6" filter="url(#fblur)"/>' +
'<path d="M536 640 h44 l6 50 h-56 z" fill="url(#stand)"/>' +
'<ellipse cx="558" cy="692" rx="92" ry="12" fill="#2b2b2f"/><ellipse cx="558" cy="689" rx="88" ry="9" fill="#3b3b41"/>' +
'<rect x="256" y="276" width="604" height="370" rx="9" fill="#151518"/>' +
'<rect x="258" y="278" width="600" height="366" rx="8" fill="#1d1d21"/>' +
'<rect x="270" y="290" width="576" height="340" rx="2" fill="url(#screen)"/>' +
'<rect x="540" y="634" width="36" height="3" rx="1.5" fill="#3a3a40"/>' +
// keyboard
'<ellipse cx="558" cy="806" rx="270" ry="16" fill="#0a0503" opacity="0.55" filter="url(#fblur)"/>' +
keyboard() +
// saucer and black coffee; the handle is drawn first so its ends tuck behind the cup
'<ellipse cx="1180" cy="784" rx="150" ry="30" fill="#0a0503" opacity="0.55" filter="url(#fblur)"/>' +
'<ellipse cx="1180" cy="772" rx="138" ry="33" fill="#d6c8b3"/>' +
'<ellipse cx="1180" cy="767" rx="128" ry="28" fill="#efe5d4"/>' +
'<ellipse cx="1180" cy="770" rx="74" ry="15" fill="#c6b6a0"/>' +
'<path d="M1250 690 C1300 680 1314 712 1300 732 C1290 746 1268 748 1240 744" stroke="#d6c8b3" stroke-width="15" fill="none" stroke-linecap="round"/>' +
'<path d="M1252 690 C1296 684 1306 710 1296 726" stroke="#f3ebde" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"/>' +
'<path d="M1098 668 C1100 726 1116 762 1148 770 L1212 770 C1244 762 1260 726 1262 668 Z" fill="url(#cup)"/>' +
'<ellipse cx="1180" cy="668" rx="82" ry="20" fill="#f6eee2"/>' +
'<ellipse cx="1180" cy="670" rx="73" ry="16" fill="url(#coffee)"/>' +
'<ellipse cx="1158" cy="665" rx="18" ry="3.5" fill="#ffd7a0" opacity="0.6"/>' +
'<path d="M1114 686 C1118 724 1130 750 1150 760" stroke="#fff" stroke-width="5" opacity="0.4" fill="none" stroke-linecap="round"/>' +
// sleeves
'<ellipse cx="300" cy="846" rx="170" ry="40" fill="#0a0503" opacity="0.5" filter="url(#fsoft)"/>' +
'<ellipse cx="1360" cy="830" rx="170" ry="40" fill="#0a0503" opacity="0.5" filter="url(#fsoft)"/>' +
sleeve([70, 1010], [300, 808], 300, 150, false) +
sleeve([1560, 1010], [1318, 790], 300, 150, true) +
'<circle class="wash" cx="1110" cy="140" r="760" fill="url(#warmwash)"/>' +
'<rect x="0" y="-300" width="1600" height="1200" fill="url(#vignette)"/>' +
'</svg>';

  // ================= steampunk pendant lamp (own layer, swings) =================
  // Local coordinates: pivot at (300, 0); the lamp hangs LAMP_LEN below it.
  function chain() {
    var out = "";
    for (var y = 0; y < LAMP_LEN - 20; y += 14) {
      out += (y / 14) % 2 ? '<rect x="298" y="' + y + '" width="4" height="16" rx="2" fill="#6e4a1e"/>'
                          : '<ellipse cx="300" cy="' + (y + 8) + '" rx="5" ry="9" fill="none" stroke="#a0722c" stroke-width="2.5"/>';
    }
    return out;
  }
  function gear(cx, cy, r, teeth) {
    var d = "";
    for (var i = 0; i < teeth * 2; i++) {
      var a = i * Math.PI / teeth, rr = i % 2 ? r : r + 3;
      d += (i ? " L" : "M") + f(cx + Math.cos(a) * rr) + " " + f(cy + Math.sin(a) * rr);
    }
    return '<path d="' + d + ' Z" fill="#b98a35"/><circle cx="' + cx + '" cy="' + cy + '" r="' + f(r * 0.45) + '" fill="#6e4a1e"/>';
  }
  var L0 = LAMP_LEN - 20; // top of the socket
  function y(n) { return L0 + n; }
  var lamp =
'<svg class="scene-lamp" viewBox="-100 0 800 820" width="800" height="820" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<radialGradient id="lampglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd9a0" stop-opacity="0.9"/><stop offset="0.18" stop-color="#ffc070" stop-opacity="0.45"/><stop offset="0.5" stop-color="#ffaa55" stop-opacity="0.12"/><stop offset="1" stop-color="#ffaa55" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5418"/><stop offset="0.45" stop-color="#e7bf6a"/><stop offset="1" stop-color="#6b4612"/></linearGradient>' +
  '<radialGradient id="bulb" cx="0.5" cy="0.55" r="0.55"><stop offset="0" stop-color="#fff6dc"/><stop offset="0.6" stop-color="#ffd07a" stop-opacity="0.75"/><stop offset="1" stop-color="#ff9e3d" stop-opacity="0.35"/></radialGradient>' +
'</defs>' +
'<circle class="lglow" cx="300" cy="' + y(90) + '" r="380" fill="url(#lampglow)"/>' +
chain() +
'<g class="lamp-body">' +
  '<circle cx="300" cy="' + y(75) + '" r="80" fill="transparent"/>' +
  // brass socket with flanges, rivets and a gear
  '<rect x="292" y="' + y(-4) + '" width="16" height="10" rx="2" fill="#6e4a1e"/>' +
  '<rect x="282" y="' + y(6) + '" width="36" height="30" rx="3" fill="url(#brass)"/>' +
  '<rect x="276" y="' + y(2) + '" width="48" height="7" rx="3" fill="url(#brass)"/>' +
  '<rect x="272" y="' + y(34) + '" width="56" height="8" rx="3" fill="url(#brass)"/>' +
  '<g fill="#5a3a10"><circle cx="288" cy="' + y(14) + '" r="1.8"/><circle cx="312" cy="' + y(14) + '" r="1.8"/><circle cx="288" cy="' + y(28) + '" r="1.8"/><circle cx="312" cy="' + y(28) + '" r="1.8"/></g>' +
  gear(328, y(20), 8, 8) +
  // Edison bulb with a glowing filament
  '<path d="M290 ' + y(42) + " C288 " + y(60) + " 262 " + y(72) + " 262 " + y(100) + " C262 " + y(130) + " 282 " + y(144) + " 300 " + y(144) +
    " C318 " + y(144) + " 338 " + y(130) + " 338 " + y(100) + " C338 " + y(72) + " 312 " + y(60) + " 310 " + y(42) + ' Z" fill="url(#bulb)"/>' +
  '<path class="boff" d="M290 ' + y(42) + " C288 " + y(60) + " 262 " + y(72) + " 262 " + y(100) + " C262 " + y(130) + " 282 " + y(144) + " 300 " + y(144) +
    " C318 " + y(144) + " 338 " + y(130) + " 338 " + y(100) + " C338 " + y(72) + " 312 " + y(60) + " 310 " + y(42) + ' Z" fill="#4a4031"/>' +
  '<path class="fil" d="M294 ' + y(48) + " L292 " + y(96) + " L298 " + y(108) + " L302 " + y(96) + " L306 " + y(108) + " L310 " + y(96) + " L306 " + y(48) + '" stroke="#fff3c4" stroke-width="2" fill="none"/>' +
  '<path d="M276 ' + y(92) + " C276 " + y(78) + " 284 " + y(70) + " 290 " + y(66) + '" stroke="#fff" stroke-width="3" fill="none" opacity="0.6" stroke-linecap="round"/>' +
  // brass wire cage
  '<g stroke="#b98a35" stroke-width="2.6" fill="none">' +
    '<path d="M276 ' + y(42) + " C250 " + y(70) + " 248 " + y(120) + " 300 " + y(156) + " C352 " + y(120) + " 350 " + y(70) + " 324 " + y(42) + '"/>' +
    '<path d="M288 ' + y(42) + " C276 " + y(80) + " 278 " + y(126) + " 300 " + y(156) + " C322 " + y(126) + " 324 " + y(80) + " 312 " + y(42) + '"/>' +
    '<ellipse cx="300" cy="' + y(92) + '" rx="46" ry="8"/>' +
    '<ellipse cx="300" cy="' + y(126) + '" rx="32" ry="6"/>' +
  "</g>" +
  '<circle cx="300" cy="' + y(157) + '" r="4" fill="#b98a35"/>' +
"</g>" +
"</svg>";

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

  // ================= build =================
  var menuTpl = document.querySelector("template[data-screen]");
  var bikeLayer = '<svg class="scene-bike" viewBox="860 360 480 250" width="480" height="250" aria-hidden="true" focusable="false">' +
    '<ellipse cx="1100" cy="592" rx="200" ry="11" fill="#2c2b28" opacity="0.45"/>' + bike() + "</svg>";
  var garage = '<div class="scene-garage" aria-hidden="true" style="left:' + GARAGE.x + "px;top:" + GARAGE.y + "px;width:" + GARAGE.w + "px;height:" + GARAGE.h + 'px">' +
    gym() + '<div class="shutter"><i class="handle"></i></div></div>';
  var spill = '<div class="garage-spill" style="left:' + (GARAGE.x - 60) + "px;top:" + (GARAGE.y + GARAGE.h - 6) + "px;width:" + (GARAGE.w + 120) + 'px"></div>';
  host.innerHTML = '<div class="scene-stage">' + art1 + garage + spill + bikeLayer + '<canvas class="scene-rain" width="1" height="1"></canvas>' + art2 + lamp + steam + '<div class="scene-dim"></div>' + "</div>";
  var stage = host.querySelector(".scene-stage");
  var lampEl = host.querySelector(".scene-lamp");
  if (menuTpl) {
    var screenEl = document.createElement("main");
    screenEl.className = "screen-ui";
    screenEl.id = "main";
    screenEl.appendChild(menuTpl.content.cloneNode(true));
    stage.appendChild(screenEl);
  }
  var canvas = host.querySelector(".scene-rain");
  var ctx = canvas.getContext("2d");
  var scale = 1, tx = 0, ty = 0, running = false, paused = false;

  function fitTransform() {
    var vw = host.clientWidth, vh = host.clientHeight;
    var s = Math.max(vw / W, vh / BOTTOM), fx = 820, fy = 520;
    if (vw < vh) { // portrait: zoom out until the monitor fits the width; more sky shows above
      s = Math.max(vh / (BOTTOM - TOP), Math.min(s, vw / 630));
      fx = 558;
    }
    return {
      s: s,
      x: Math.min(0, Math.max(vw - W * s, vw / 2 - fx * s)),
      y: Math.min(-TOP * s, Math.max(vh - BOTTOM * s, vh / 2 - fy * s))
    };
  }
  function apply(t) {
    scale = t.s; tx = t.x; ty = t.y;
    stage.style.transform = "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + scale.toFixed(4) + ")";
  }
  function fit() {
    apply(fitTransform());
    var k = Math.min(scale * (window.devicePixelRatio || 1), 1.5);
    canvas.width = Math.round(WIN.w * k);
    canvas.height = Math.round(WIN.h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawFrame(0);
  }

  // ================= rain =================
  // Fixed pool, O(n) per frame, no allocation in the loop.
  var N = 340, drops = new Float32Array(N * 4); // x, y, speed, length
  var SPL = 56, splashes = new Float32Array(SPL * 3), splashHead = 0;
  var WIND = 0.14, LX = -1e4, LY = -1e4; // warm-lit drops near a light source (none outside now)
  var warm = new Float32Array(N * 3);
  var r = rnd(99);
  function seedDrop(i, anywhere) {
    var depth = r();
    drops[i * 4] = -80 + r() * (WIN.w + 80);
    drops[i * 4 + 1] = anywhere ? r() * WIN.h : -30 - r() * 120;
    drops[i * 4 + 2] = 650 + depth * 850;
    drops[i * 4 + 3] = 10 + depth * 24;
  }
  for (var i = 0; i < N; i++) seedDrop(i, true);
  for (var j = 0; j < SPL; j++) splashes[j * 3 + 2] = 1;

  function drawFrame(dt) {
    ctx.clearRect(0, 0, WIN.w, WIN.h);
    ctx.lineCap = "round"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    var nw = 0;
    for (var i = 0; i < N; i++) {
      var o = i * 4, x = drops[o], y = drops[o + 1], v = drops[o + 2], len = drops[o + 3];
      var k = dt * calm(); y += v * k; x += v * k * WIND;
      var ground = 795 + (v - 650) / 850 * 105; // land on the pavement and road only, never on the wall
      if (y > ground) {
        // the bike covers canvas x 640..1150, y 660..896: a drop landing there is behind it
        if (!(x > 640 && x < 1150 && ground > 660 && ground < 896)) {
          var s = splashHead++ % SPL;
          splashes[s * 3] = x; splashes[s * 3 + 1] = ground; splashes[s * 3 + 2] = 0;
        }
        seedDrop(i, false);
        continue;
      }
      drops[o] = x; drops[o + 1] = y;
      var ddx = x - LX, ddy = y - LY;
      if (ddx * ddx + ddy * ddy < 16900) { warm[nw++] = x; warm[nw++] = y; warm[nw++] = len; continue; }
      ctx.moveTo(x, y); ctx.lineTo(x - len * WIND, y - len);
    }
    ctx.strokeStyle = "rgba(215, 228, 236, 0.38)";
    ctx.stroke();
    if (nw) {
      ctx.beginPath();
      for (var w = 0; w < nw; w += 3) { ctx.moveTo(warm[w], warm[w + 1]); ctx.lineTo(warm[w] - warm[w + 2] * WIND, warm[w + 1] - warm[w + 2]); }
      ctx.strokeStyle = "rgba(255, 214, 150, 0.75)";
      ctx.stroke();
    }
    ctx.beginPath();
    for (var q = 0; q < SPL; q++) {
      var a = splashes[q * 3 + 2];
      if (a >= 1) continue;
      var rx = 2 + a * 11, sx = splashes[q * 3], sy = splashes[q * 3 + 1];
      ctx.moveTo(sx + rx, sy);
      ctx.ellipse(sx, sy, rx, rx * 0.22, 0, 0, Math.PI * 2);
      splashes[q * 3 + 2] = a + dt * 3 * calm();
    }
    ctx.strokeStyle = "rgba(225, 236, 240, 0.32)";
    ctx.stroke();
  }

  // ================= lamp pendulum =================
  // Single-axis damped pendulum: theta'' = -(g/L) sin(theta) - c theta' + faint breeze.
  // theta > 0 swings the lamp to the right (CSS rotates clockwise for positive angles, so we
  // render -theta). Brushing past the lamp adds a small impulse from the pointer's horizontal
  // speed; angular velocity and angle are clamped so it can never get wild. Dragging holds it
  // on a soft spring toward the pointer, limited to the same angle.
  var th = 0, om = 0, K = 5.8, C = 1.5, MAX_TH = 0.44, MAX_OM = 0.9, grab = null, simT = 0;
  function clamp(v, m) { return v > m ? m : v < -m ? -m : v; }
  function lampStep(dt) {
    var steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (var n = 0; n < steps; n++) {
      simT += h;
      var acc = -K * Math.sin(th) - C * om + calm() * (0.03 * Math.sin(simT * 2.3) + 0.012 * Math.sin(simT * 0.9 + 1.3));
      if (grab !== null) acc += 14 * (grab - th) - 3 * om;
      else if (hovering) acc += -10 * om - 20 * th;
      om = clamp(om + acc * h, MAX_OM);
      th += om * h;
      var lim = hovering && grab === null ? 0.05 : MAX_TH;
      if (th > lim) { th = lim; om = Math.min(om, 0); } else if (th < -lim) { th = -lim; om = Math.max(om, 0); }
    }
    lampEl.style.transform = "rotate(" + (-th * 57.2958).toFixed(2) + "deg)";
  }
  function toStage(e) { return [(e.clientX - tx) / scale, (e.clientY - ty) / scale]; }
  var lastP = null;
  host.addEventListener("pointermove", function (e) {
    var p = toStage(e), t = performance.now();
    if (grab !== null) {
      grab = clamp(Math.atan2(p[0] - PIVOT.x, Math.max(40, p[1] - PIVOT.y)), MAX_TH);
    } else if (lastP && running && !hovering) {
      var lx = PIVOT.x + Math.sin(th) * (LAMP_LEN + 70), ly = PIVOT.y + Math.cos(th) * (LAMP_LEN + 70);
      if (Math.abs(p[0] - lx) < 70 && Math.abs(p[1] - ly) < 90) {
        var vx = (p[0] - lastP[0]) / Math.max(8, t - lastP[2]); // stage units per ms
        om = clamp(om + clamp(vx, 3) * 0.12, MAX_OM);
      }
    }
    lastP = [p[0], p[1], t];
  });
  var downAt = null; // a press that moves less than 4px is a click: it switches the lamp on/off
  // A fixed (non-swinging) hit area around the lamp's rest position. While the cursor is over it
  // the lamp is held almost still (heavy damping, at most ~3 degrees), so it never slides out from
  // under the cursor and is easy to click.
  var hit = document.createElement("div"), hovering = false;
  hit.className = "lamp-hit";
  stage.appendChild(hit);
  hit.addEventListener("pointerenter", function () { hovering = true; });
  hit.addEventListener("pointerleave", function () { hovering = false; });
  hit.addEventListener("pointerdown", function (e) {
    downAt = [e.clientX, e.clientY];
    if (!running) return;
    e.preventDefault();
    var p = toStage(e);
    grab = clamp(Math.atan2(p[0] - PIVOT.x, Math.max(40, p[1] - PIVOT.y)), MAX_TH);
    host.setPointerCapture(e.pointerId);
    host.classList.add("grabbing");
  });
  function release() { grab = null; host.classList.remove("grabbing"); }
  host.addEventListener("pointerup", function (e) {
    if (downAt && Math.abs(e.clientX - downAt[0]) + Math.abs(e.clientY - downAt[1]) < 4) host.classList.toggle("lamp-off");
    downAt = null;
    release();
  });
  host.addEventListener("pointercancel", release);

  // ================= loop =================
  var last = 0, raf = 0;
  function loop(t) {
    var dt = Math.max(0, Math.min((t - last) / 1000, 0.05));
    last = t;
    drawFrame(dt);
    lampStep(dt);
    raf = requestAnimationFrame(loop);
  }
  function update() {
    var should = !motionOff && !document.hidden && !paused;
    if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    if (motionOff) { th = 0; om = 0; lampEl.style.transform = ""; }
    host.classList.toggle("still", motionOff);
    var b = document.querySelectorAll("[data-motion-toggle]");
    for (var i = 0; i < b.length; i++) b[i].setAttribute("aria-pressed", String(!motionOff));
  }
  fit();
  update();
  window.addEventListener("resize", function () { if (!stage.classList.contains("zoomed")) fit(); });
  document.addEventListener("visibilitychange", update);
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("[data-motion-toggle]")) return;
    motionOff = !motionOff;
    try { localStorage.setItem("cafe-motion", motionOff ? "off" : "on"); } catch (err) {}
    update();
  });

  // ================= keyboard on the counter =================
  // Caps go down while the matching physical key is held, and clicking a cap presses it: the
  // click is sent to the page as that key, so the menu reacts as if it were typed.
  var caps = {};
  [].forEach.call(host.querySelectorAll(".kc"), function (g) { (caps[g.getAttribute("data-code")] = caps[g.getAttribute("data-code")] || []).push(g); });
  function press(code, down) { (caps[code] || []).forEach(function (g) { g.classList.toggle("down", down); }); }
  document.addEventListener("keydown", function (e) { press(e.code, true); }, true);
  document.addEventListener("keyup", function (e) { press(e.code, false); }, true);
  window.addEventListener("blur", function () { Object.keys(caps).forEach(function (c) { press(c, false); }); });
  host.addEventListener("pointerdown", function (e) {
    var g = e.target.closest && e.target.closest(".kc");
    if (!g) return;
    e.preventDefault();
    var code = g.getAttribute("data-code"), key = g.getAttribute("data-key");
    press(code, true);
    setTimeout(function () { press(code, false); }, 140);
    if (key) document.dispatchEvent(new KeyboardEvent("keydown", { key: key, code: code, bubbles: true }));
  });

  // ================= garage door =================
  var garageEl = host.querySelector(".scene-garage");
  // open: a small tug down, roll up with easing, a bounce at the top. close: roll down, bump the floor.
  garageEl.addEventListener("click", function () {
    var open = !garageEl.classList.contains("open");
    garageEl.classList.toggle("open", open);
    garageEl.classList.toggle("closing", !open);
    host.classList.toggle("garage-open", open);
  });
  garageEl.querySelector(".shutter").addEventListener("animationend", function (e) {
    if (e.animationName === "garage-close") garageEl.classList.remove("closing");
  });

  // ================= API for the project overlay =================
  window.CafeScene = {
    zoomIn: function (done) { // zoom so the monitor's display fills the viewport
      if (reduce.matches) { done(); return; }
      var vw = host.clientWidth, vh = host.clientHeight, s2 = Math.max(vw / SCREEN.w, vh / SCREEN.h);
      stage.classList.add("animating", "zoomed");
      apply({ s: s2, x: vw / 2 - (SCREEN.x + SCREEN.w / 2) * s2, y: vh / 2 - (SCREEN.y + SCREEN.h / 2) * s2 });
      setTimeout(done, 620);
    },
    zoomOut: function () {
      stage.classList.remove("zoomed");
      stage.classList.toggle("animating", !reduce.matches);
      fit();
      setTimeout(function () { stage.classList.remove("animating"); }, 700);
    },
    setPaused: function (v) { paused = v; update(); }
  };
})();
