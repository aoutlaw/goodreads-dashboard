/* Settings gear: opens the Settings panel with
   Reset recommendations (confirm, then a confirmation message with Undo) and
   Reading sources (Kindle, Amazon, Audible, Spotify).
   PROTOTYPE ONLY: nothing here talks to a real service. The reset and the
   source connections are just remembered in this browser (localStorage). */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var store = (window.Shell && window.Shell.store) || function () { return null; };

  var wrap = $("#settings-panel");
  var panel = $(".settings__panel", wrap);
  var gear = $("[data-settings-open]");
  if (!wrap || !gear) return;

  // ---------- Open / close the panel ----------
  var lastFocus = null;
  function openPanel() {
    if (window.Shell && window.Shell.closePop) window.Shell.closePop();
    lastFocus = document.activeElement;
    wrap.hidden = false;
    gear.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    panel.focus();
  }
  function closePanel() {
    if (wrap.hidden) return;
    wrap.hidden = true;
    gear.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  gear.setAttribute("aria-expanded", "false");
  gear.addEventListener("click", function (e) { e.stopPropagation(); openPanel(); });
  wrap.addEventListener("click", function (e) { if (e.target.closest("[data-settings-close]")) closePanel(); });
  document.addEventListener("keydown", function (e) {
    if (wrap.hidden || resetDlg.open) return;
    if (e.key === "Escape") { e.preventDefault(); closePanel(); return; }
    if (e.key === "Tab") { // keep keyboard focus inside the panel
      var f = panel.querySelectorAll("button, a[href], input");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---------- Confirmation message with Undo ----------
  var snack = $("[data-snack]");
  var snackTimer;
  function showSnack(msg, onUndo) {
    snack.innerHTML = "";
    var text = document.createElement("span"); text.textContent = msg; snack.appendChild(text);
    if (onUndo) {
      var undo = document.createElement("button"); undo.type = "button"; undo.textContent = "Undo";
      undo.addEventListener("click", function () { hideSnack(); onUndo(); });
      snack.appendChild(undo);
    }
    snack.hidden = false;
    clearTimeout(snackTimer);
    snackTimer = setTimeout(hideSnack, 5000);
  }
  function hideSnack() { snack.hidden = true; }

  // ---------- Reset recommendations ----------
  var resetDlg = $("#reset-dialog");
  $("[data-reset-open]").addEventListener("click", function () { resetDlg.returnValue = ""; resetDlg.showModal(); });
  resetDlg.addEventListener("close", function () {
    if (resetDlg.returnValue !== "reset") return;
    var before = store("gr-recs-reset");
    store("gr-recs-reset", String(Date.now()));
    closePanel();
    showSnack("Recommendations reset", function () {
      if (before) store("gr-recs-reset", before); else try { localStorage.removeItem("gr-recs-reset"); } catch (e) {}
      showSnack("Your recommendations are back");
    });
  });

  // ---------- Reading sources ----------
  var SOURCES = [
    { id: "kindle",  name: "Kindle",  off: "Not connected. Ebook pages are typed in by hand.",            on: "Connected · syncs pages", connected: true },
    { id: "amazon",  name: "Amazon",  off: "Not connected. Print and ebook orders could add to your shelves.", on: "Connected · adds print and ebook orders" },
    { id: "audible", name: "Audible", off: "Not connected. Listening hours are typed in as a %.",        on: "Connected · syncs listening hours" },
    { id: "spotify", name: "Spotify", off: "Not connected. Spotify audiobooks could count toward hours.", on: "Connected · syncs audiobook hours" }
  ];
  var saved = {};
  try { saved = JSON.parse(store("gr-sources") || "{}") || {}; } catch (e) { saved = {}; }
  var list = $("[data-sources]");
  SOURCES.forEach(function (s) {
    var isOn = s.id in saved ? saved[s.id] : !!s.connected;
    var li = document.createElement("li"); li.className = "source";
    li.innerHTML = '<span><span class="source__name"></span><span class="source__status"></span></span>' +
                   '<button class="button button--secondary button--small" type="button"></button>';
    li.querySelector(".source__name").textContent = s.name;
    var status = li.querySelector(".source__status");
    var btn = li.querySelector("button");
    function render() {
      li.classList.toggle("is-connected", isOn);
      status.textContent = (isOn ? "✓ " + s.on : s.off);
      btn.textContent = isOn ? "Disconnect" : "Connect";
      btn.setAttribute("aria-label", (isOn ? "Disconnect " : "Connect ") + s.name);
    }
    btn.addEventListener("click", function () {
      isOn = !isOn; saved[s.id] = isOn; store("gr-sources", JSON.stringify(saved)); render();
      showSnack(s.name + (isOn ? " connected (prototype)" : " disconnected"));
    });
    render();
    list.appendChild(li);
  });
})();
