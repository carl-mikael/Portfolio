// Click-to-enlarge for images marked with data-zoom. The page works without this script.
(function () {
  // Delegated, so images added later (project overlays on the home page) work too.

  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Enlarged image");
  box.innerHTML = '<button type="button" aria-label="Close">&times;</button><img alt="">';
  document.body.appendChild(box);

  var img = box.querySelector("img");
  var closeBtn = box.querySelector("button");
  var lastFocus = null;

  function open(src, alt) {
    lastFocus = document.activeElement;
    img.src = src;
    img.alt = alt || "";
    box.classList.add("open");
    closeBtn.focus();
  }

  function close() {
    box.classList.remove("open");
    img.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-zoom]");
    if (!el) return;
    var src = el.getAttribute("data-zoom") || (el.querySelector("img") || el).src;
    var alt = (el.querySelector("img") || el).alt;
    open(src, alt);
  });

  box.addEventListener("click", function (e) {
    if (e.target !== img) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && box.classList.contains("open")) close();
  });
})();
