// Projects open full screen on top of the café, in the same document, so the rain sound keeps
// playing. Content comes from the real project pages (projects/<name>/index.html), which also
// work on their own for direct links, reloads and visitors without JavaScript.
//
// Flow: click on the monitor -> zoom into the screen -> fetch page -> show overlay.
// The URL follows along (pushState), so Back closes the overlay and links can be shared.
(function () {
  var scene = window.CafeScene;
  if (!scene || !window.fetch || !window.DOMParser) return;

  var home = location.href.split("#")[0];
  var overlay = document.createElement("div");
  overlay.className = "project-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.hidden = true;
  overlay.innerHTML =
    '<header class="site-header"><div class="wrap">' +
      '<div class="header-left"><button type="button" class="header-back" data-close>&larr; Back to the café</button></div>' +
      '<nav class="nav" aria-label="Main">' +
        '<a href="cv.pdf" target="_blank" rel="noopener">CV <span class="ext" aria-hidden="true">&#8599;</span></a>' +
        '<label class="rain-ctl" title="Rain volume"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5C6 4.5 4 6.8 4 9.2a4 4 0 0 0 8 0C12 6.8 10 4.5 8 1.5z" fill="currentColor"/></svg><input type="range" data-rain-volume min="0" max="0.3" step="0.005" value="0" aria-label="Rain volume"></label>' +
        '<button type="button" class="nav-btn" data-copy="calle.bergbom@gmail.com">Copy email</button>' +
      "</nav></div></header>" +
    '<div class="overlay-body"></div>';
  document.body.appendChild(overlay);
  var body = overlay.querySelector(".overlay-body");
  var cache = {}, lastFocus = null, openUrl = null;

  function isProject(url) { return /\/projects\/[a-z0-9-]+\/index\.html$/i.test(url.split("#")[0].split("?")[0]); }

  function load(url) {
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var main = doc.querySelector("main"), footer = doc.querySelector("footer");
      // make every relative URL absolute against the project page's own address
      [main, footer].forEach(function (root) {
        if (!root) return;
        root.querySelectorAll("[src],[href],[data-zoom]").forEach(function (el) {
          ["src", "href", "data-zoom"].forEach(function (a) {
            var v = el.getAttribute(a);
            if (v && !/^(#|mailto:|https?:)/.test(v)) el.setAttribute(a, new URL(v, url).href);
          });
        });
      });
      var data = { title: doc.title, html: (main ? main.innerHTML : "") + (footer ? footer.outerHTML : "") };
      cache[url] = data;
      return data;
    });
  }

  function show(url, data, push) {
    body.innerHTML = '<main class="overlay-main">' + data.html + "</main>";
    body.scrollTop = 0;
    overlay.hidden = false;
    overlay.setAttribute("aria-label", data.title);
    document.documentElement.classList.add("overlay-open");
    scene.setPaused(true);
    if (window.CafeRain) window.CafeRain.sync();
    document.title = data.title;
    if (push) history.pushState({ project: url }, "", url);
    openUrl = url;
    var h1 = body.querySelector("h1");
    if (h1) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); }
  }

  function open(url, push) {
    var wasOpen = !overlay.hidden;
    if (!wasOpen) lastFocus = document.activeElement;
    var loading = load(url);
    var go = function () {
      loading.then(function (data) { show(url, data, push); })
             .catch(function () { location.href = url; }); // fall back to the plain page
    };
    if (wasOpen) go(); else scene.zoomIn(go);
  }

  function close(pop) {
    if (overlay.hidden) return;
    overlay.hidden = true;
    body.innerHTML = "";
    openUrl = null;
    document.documentElement.classList.remove("overlay-open");
    document.title = homeTitle;
    scene.setPaused(false);
    scene.zoomOut();
    if (!pop) history.pushState({}, "", home);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  var homeTitle = document.title;

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (e.target.closest("[data-close]")) { e.preventDefault(); close(false); return; }
    var a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.origin !== location.origin || !isProject(a.href)) return;
    if (a.href === openUrl) { e.preventDefault(); return; }
    e.preventDefault();
    open(a.href, true);
  });
  document.addEventListener("keydown", function (e) { // capture phase: runs before the lightbox closes itself
    if (e.key === "Escape" && !overlay.hidden && !document.querySelector(".lightbox.open")) close(false);
  }, true);
  window.addEventListener("popstate", function (e) {
    var url = e.state && e.state.project;
    if (url) open(url, false); else close(true);
  });
  history.replaceState({}, "", home);

  // Keyboard selection on the monitor menu: Min-E starts selected; arrows, w/s, j/k and h/l move,
  // Enter opens. Hover moves the selection too, so mouse and keys never disagree.
  var items = [].slice.call(document.querySelectorAll(".screen-ui .ui-projects a"));
  var sel = Math.max(0, items.findIndex(function (a) { return a.classList.contains("is-selected"); }));
  function select(i) {
    sel = (i + items.length) % items.length;
    items.forEach(function (a, k) { a.classList.toggle("is-selected", k === sel); });
  }
  items.forEach(function (a, k) {
    // pointermove, not mouseenter: the zoom back out slides the menu under a resting cursor,
    // which fires mouseenter and would silently change the selection
    a.addEventListener("pointermove", function () { if (sel !== k) select(k); });
    a.addEventListener("focus", function () { select(k); });
  });
  var DOWN = { ArrowDown: 1, s: 1, j: 1, l: 1 }, UP = { ArrowUp: 1, w: 1, k: 1, h: 1 }; // h/l work too, unadvertised
  function typing(t) { // only real text entry keeps the keys for itself
    return t && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT" ||
      (t.tagName === "INPUT" && !/^(range|checkbox|radio|button|submit|reset)$/i.test(t.type)));
  }
  document.addEventListener("keydown", function (e) {
    if (!items.length || !overlay.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = document.activeElement;
    if (e.isTrusted && typing(t)) return;
    // a slider focused from the keyboard keeps its arrow keys
    if (e.isTrusted && t && t.type === "range" && /^Arrow/.test(e.key)) return;
    if (DOWN[e.key]) { e.preventDefault(); select(sel + 1); }
    else if (UP[e.key]) { e.preventDefault(); select(sel - 1); }
    else if (e.key === "Enter") {
      // the on-screen Enter cap (synthetic event) always opens the selection; a physical Enter does
      // too unless a button or link other than the menu has keyboard focus and should get it
      var control = t && t !== document.body && items.indexOf(t) < 0 && t.matches && t.matches("a[href], button");
      if (e.isTrusted && control) return;
      e.preventDefault(); items[sel].click();
    }
  });
  // Mouse use of the slider or the scene's buttons must not leave focus on them, or they would
  // swallow the next key presses. Keyboard (Tab) focus is left alone.
  document.addEventListener("pointerup", function () {
    setTimeout(function () {
      var t = document.activeElement;
      if (t && t !== document.body && t.matches && t.matches(".rain-ctl input, [data-motion-toggle], .ui-links button")) t.blur();
    }, 0);
  });
})();
