// Copy-to-clipboard for buttons with data-copy, with a short confirmation toast.
(function () {

  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var timer = null;

  function show(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  document.addEventListener("click", function (e) { // delegated: also covers buttons added later
    var btn = e.target.closest && e.target.closest("[data-copy]");
    if (!btn) return;
    (function () {
      var text = btn.getAttribute("data-copy");
      var done = function () { show("Copied " + text); };
      var fail = function () {
        if (fallbackCopy(text)) done();
        else window.prompt("Copy the email address:", text);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        fail();
      }
    })();
  });
})();
