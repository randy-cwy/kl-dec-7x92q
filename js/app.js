(function () {
  "use strict";
  var T = window.TRIP;
  var view = document.getElementById("view");
  var tabsEl = document.getElementById("tabs");
  var statusEl = document.getElementById("status");
  var KEY_TAB = "kl-trip-tab", KEY_CK = "kl-trip-checks";

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ic(name, cls) { return '<svg class="ic' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function day(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mins(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function fmt(hhmm) {
    var m = mins(hhmm), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + ":" + (mm < 10 ? "0" : "") + mm + " " + ap;
  }
  function dur(a, b) {
    var d = mins(b) - mins(a), h = Math.floor(d / 60), m = d % 60;
    return (h ? h + " hr" : "") + (h && m ? " " : "") + (m ? m + " min" : "");
  }
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function mapUrl(q) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); }
  function rm(n) { return "RM" + n.toLocaleString("en-US"); }

  var today = new Date(); today.setHours(0, 0, 0, 0);
  function todayIndex() {
    for (var i = 0; i < T.days.length; i++) if (+day(T.days[i].date) === +today) return i;
    return -1;
  }
  function nowMins() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

  // ---------- hero status ----------
  (function () {
    var s = day(T.start), e = day(T.end), di = todayIndex(), n = Math.round((s - today) / 864e5), txt;
    if (di >= 0) txt = "Day " + (di + 1) + " of " + T.days.length + ", enjoy";
    else if (today > e) txt = "Trip complete. Welcome home";
    else if (n === 1) txt = "Starts tomorrow";
    else txt = "Starts in " + n + " days";
    statusEl.textContent = txt;
  })();

  // ---------- tabs ----------
  var ids = ["plan"].concat(T.days.map(function (d) { return d.id; })).concat(["budget"]);
  var ti = todayIndex();
  tabsEl.innerHTML =
    '<button class="stub" role="tab" data-t="plan">' + ic("list") + "<small>Plan</small></button>" +
    T.days.map(function (d, i) {
      var dt = day(d.date);
      return '<button class="stub' + (i === ti ? " today" : "") + '" role="tab" data-t="' + d.id + '" aria-label="Day ' + (i + 1) + ", " + WDL[dt.getDay()] + " " + dt.getDate() + ' December">' +
        "<small>" + WD[dt.getDay()] + "</small><b>" + dt.getDate() + "</b><small>Day " + (i + 1) + "</small></button>";
    }).join("") +
    '<button class="stub" role="tab" data-t="budget">' + ic("wallet") + "<small>Budget</small></button>";
  var stubs = [].slice.call(tabsEl.querySelectorAll(".stub"));

  // ---------- day view ----------
  function nowState(d, idx) {
    // returns {cur, next} item indexes among stops for today, or null if not today
    if (idx !== todayIndex()) return null;
    var n = nowMins(), cur = -1, next = -1;
    d.items.forEach(function (it, i) {
      if (it.type !== "stop") return;
      if (n >= mins(it.start) && n < mins(it.end)) cur = i;
      else if (next < 0 && mins(it.start) > n) next = i;
    });
    return { n: n, cur: cur, next: next };
  }

  function nowCard(d, st) {
    if (!st) return "";
    if (st.cur >= 0) {
      var it = d.items[st.cur], a = mins(it.start), b = mins(it.end), pct = Math.max(2, Math.min(100, (st.n - a) / (b - a) * 100));
      return '<a class="now" href="#stop-' + st.cur + '"><span class="lbl">Now</span><h3>' + esc(it.title) + "</h3><p>Until " + fmt(it.end) +
        (st.next >= 0 ? ". Next: " + esc(d.items[st.next].title) + " at " + fmt(d.items[st.next].start) : "") +
        '</p><div class="bar"><i style="width:' + pct.toFixed(0) + '%"></i></div></a>';
    }
    if (st.next >= 0) {
      var nx = d.items[st.next], wait = mins(nx.start) - st.n;
      return '<a class="now" href="#stop-' + st.next + '"><span class="lbl">Next, in ' + (wait >= 60 ? Math.floor(wait / 60) + " hr " : "") + (wait % 60) + " min</span><h3>" + esc(nx.title) + "</h3><p>" + fmt(nx.start) + " to " + fmt(nx.end) + "</p></a>";
    }
    return "";
  }

  function stopHtml(it, i, st) {
    var cls = "stop k-" + it.kind;
    if (st) {
      if (i === st.cur) cls += " is-now";
      else if (mins(it.end) <= st.n) cls += " is-past";
    }
    var chips = (it.flag ? '<li class="flag">' + esc(it.flag) + "</li>" : "") + (it.chips || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    var tips = it.tips && it.tips.length
      ? '<details class="tips"><summary>' + ic("chevron") + "Tips</summary><ul>" + it.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>"
      : "";
    var acts = (it.links || []).map(function (l) {
      var href = l.map ? mapUrl(l.map) : l.url;
      return '<a class="btn' + (l.primary ? " primary" : "") + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + ic(l.icon || (l.map ? "pin" : "link")) + esc(l.label) + "</a>";
    }).join("");
    return '<li class="' + cls + '" id="stop-' + i + '"><div class="mark">' + ic(it.kind) + '</div><div class="card">' +
      '<p class="t">' + fmt(it.start) + " to " + fmt(it.end) + "<span>" + dur(it.start, it.end) + "</span></p>" +
      "<h3>" + esc(it.title) + "</h3>" + (it.summary ? '<p class="sum">' + esc(it.summary) + "</p>" : "") +
      (chips ? '<ul class="chips">' + chips + "</ul>" : "") + tips +
      (acts ? '<div class="acts">' + acts + "</div>" : "") + "</div></li>";
  }

  function moveHtml(it) {
    return '<li class="move"><div class="mark">' + ic(it.mode) + "</div><p>" + (it.start ? "<b>" + fmt(it.start) + "</b>" : "") + esc(it.text) + "</p></li>";
  }

  function renderDay(idx) {
    var d = T.days[idx], dt = day(d.date), st = nowState(d, idx);
    var notes = (d.notes || []).map(function (n) { return '<div class="note">' + ic(n.icon) + "<span>" + esc(n.text) + "</span></div>"; }).join("");
    var items = d.items.map(function (it, i) { return it.type === "stop" ? stopHtml(it, i, st) : moveHtml(it); }).join("");
    var end = idx === T.days.length - 1 ? '<p class="end">' + ic("plane") + "Flight departs " + fmt(T.flightOut) + "</p>" : "";
    return '<div class="view-in"><header class="dayhead"><p class="when">Day ' + (idx + 1) + ", " + WDL[dt.getDay()] + " " + dt.getDate() + " December</p>" +
      "<h2>" + esc(d.title) + '</h2><p class="where">' + ic("pin") + esc(d.area) + "</p>" +
      '<span class="spend">Spend <b>' + rm(d.spend[0]) + " to " + d.spend[1] + "</b> per person</span></header>" +
      nowCard(d, st) + (notes ? '<div class="notes">' + notes + "</div>" : "") +
      '<ol class="tl">' + items + "</ol>" + end + "</div>";
  }

  // ---------- plan view ----------
  function renderPlan() {
    var saved = {}; try { saved = JSON.parse(load(KEY_CK) || "{}"); } catch (e) {}
    var done = T.checklist.filter(function (c) { return saved[c.id]; }).length;
    var tIdx = todayIndex(), started = today >= day(T.start);
    var nowBit = tIdx >= 0 ? nowCard(T.days[tIdx], nowState(T.days[tIdx], tIdx)).replace('href="#stop-', 'data-go="' + T.days[tIdx].id + '" href="#' + T.days[tIdx].id + '" data-stop="') : "";

    var days = T.days.map(function (d, i) {
      var dt = day(d.date);
      return '<li><button class="dayrow' + (i === tIdx ? " today" : "") + '" data-go="' + d.id + '"><span class="d"><small>' + WD[dt.getDay()] + "</small><b>" + dt.getDate() + "</b></span>" +
        "<span><h3>" + esc(d.title) + "</h3><p>" + esc(d.area) + "</p></span>" + ic("chevron") + "</button></li>";
    }).join("");

    var checks = T.checklist.map(function (c) {
      return '<li><label><input type="checkbox" id="' + c.id + '"' + (saved[c.id] ? " checked" : "") + '><span class="bx">' + ic("check") + '</span><span class="tx"><b>' + esc(c.text) + "</b><small>" + esc(c.sub) + "</small></span></label></li>";
    }).join("");

    return '<div class="view-in">' + (nowBit ? '<h2 class="sect">Happening today</h2>' + nowBit : "") +
      '<h2 class="sect">Five days</h2><ul class="days">' + days + "</ul>" +
      '<h2 class="sect">' + (started ? "Bookings" : "Before you fly") + '</h2><div class="box"><div class="prog" style="margin-top:10px"><span class="track"><i id="prog" style="width:' + (done / T.checklist.length * 100) + '%"></i></span><span id="progtx">' + done + " of " + T.checklist.length + " done</span></div>" +
      '<ul class="check" id="checks">' + checks + "</ul></div>" +
      '<h2 class="sect">Getting around</h2><div class="box"><ul class="ways">' +
      "<li>" + ic("grab") + "<span><b>GrabCar Plus (6-seater)</b>Fits all five. Use it for every road trip.</span></li>" +
      "<li>" + ic("lrt") + "<span><b>Abdullah Hukum LRT</b>A short walk from ViiA, on the Kelana Jaya Line.</span></li>" +
      "<li>" + ic("train") + "<span><b>Airport</b>Arrival: pre-booked private pickup, 45 to 55 min. Departure: Grab to KLIA, or KLIA Ekspres from KL Sentral.</span></li>" +
      "<li>" + ic("stay") + "<span><b>ViiA Residences, KL Eco City</b>Check-in 3:00 PM Sat. The concierge holds bags on arrival and departure. Mid Valley is across the link bridge.</span></li>" +
      "<li>" + ic("umbrella") + "<span><b>Rain plan</b>Heavy rain on Wednesday morning? Swap Day 3 and Day 5.</span></li>" +
      "</ul></div></div>";
  }

  // ---------- budget view ----------
  function renderBudget() {
    var maxDay = 260, maxCat = 2700;
    function bar(min, max, scale) { return '<div class="range"><i style="left:' + (min / scale * 100).toFixed(1) + "%;width:" + ((max - min) / scale * 100).toFixed(1) + '%"></i></div>'; }
    var perDay = T.days.map(function (d, i) {
      var dt = day(d.date);
      return '<li><div class="top"><b>Day ' + (i + 1) + ", " + WD[dt.getDay()] + " " + dt.getDate() + "</b><span>" + rm(d.spend[0]) + " to " + d.spend[1] + "</span></div><small>" + esc(d.title) + "</small>" + bar(d.spend[0], d.spend[1], maxDay) + "</li>";
    }).join("");
    var cats = T.budget.map(function (c) {
      return '<li><div class="top"><b>' + esc(c.label) + "</b><span>" + rm(c.min) + " to " + c.max.toLocaleString("en-US") + "</span></div><small>" + esc(c.note) + "</small>" + bar(c.min, c.max, maxCat) + "</li>";
    }).join("");
    return '<div class="view-in"><div class="total"><p>Estimated 5-day total for the group</p><b>' + rm(T.budgetTotal[0]) + " to " + T.budgetTotal[1].toLocaleString("en-US") + "</b><p>" + rm(T.budgetPer[0]) + " to " + T.budgetPer[1] + " per person</p></div>" +
      '<h2 class="sect">By category</h2><div class="box"><ul class="bars">' + cats + "</ul></div>" +
      '<h2 class="sect">Per person, by day</h2><div class="box"><ul class="bars">' + perDay + "</ul></div>" +
      '<p class="fine">Excludes hotel, flights, clothes shopping and the pre-booked airport pickup. Day 2 includes the optional theme park.</p></div>';
  }

  // ---------- routing ----------
  var current = null;
  function show(id, opts) {
    opts = opts || {};
    if (ids.indexOf(id) < 0) id = "plan";
    var changed = id !== current;
    current = id;
    stubs.forEach(function (s) {
      var on = s.getAttribute("data-t") === id;
      s.setAttribute("aria-selected", on ? "true" : "false");
      if (on && changed && s.scrollIntoView) s.scrollIntoView({ inline: "center", block: "nearest", behavior: opts.instant ? "auto" : "smooth" });
    });
    var di = T.days.findIndex(function (d) { return d.id === id; });
    view.innerHTML = id === "plan" ? renderPlan() : id === "budget" ? renderBudget() : renderDay(di);
    if (opts.silent) view.querySelectorAll(".view-in").forEach(function (v) { v.classList.remove("view-in"); });
    store(KEY_TAB, id);
    if (!opts.fromHash && location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    if (changed && !opts.keepScroll) {
      var top = document.querySelector(".hero").offsetHeight;
      if (window.scrollY > top) window.scrollTo(0, top);
    }
    if (opts.stop != null) {
      var el = document.getElementById("stop-" + opts.stop);
      if (el) el.scrollIntoView({ block: "start" });
    }
  }

  tabsEl.addEventListener("click", function (e) {
    var b = e.target.closest(".stub"); if (b) show(b.getAttribute("data-t"));
  });
  view.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { e.preventDefault(); show(g.getAttribute("data-go"), { stop: g.getAttribute("data-stop") }); return; }
    var n = e.target.closest("a.now");
    if (n) { e.preventDefault(); var el = document.querySelector(n.getAttribute("href")); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  view.addEventListener("change", function (e) {
    if (!e.target.closest("#checks")) return;
    var boxes = [].slice.call(view.querySelectorAll("#checks input")), o = {}, done = 0;
    boxes.forEach(function (b) { if (b.checked) { o[b.id] = 1; done++; } });
    store(KEY_CK, JSON.stringify(o));
    document.getElementById("prog").style.width = (done / boxes.length * 100) + "%";
    document.getElementById("progtx").textContent = done + " of " + boxes.length + " done";
  });
  // Arrow keys move between stubs
  tabsEl.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var i = ids.indexOf(current) + (e.key === "ArrowRight" ? 1 : -1);
    if (i >= 0 && i < ids.length) { show(ids[i]); stubs[i].focus(); }
  });
  window.addEventListener("hashchange", function () { show(location.hash.slice(1), { fromHash: true }); });

  var start = location.hash.slice(1);
  if (ids.indexOf(start) < 0) start = ti >= 0 ? T.days[ti].id : (load(KEY_TAB) || "plan");
  show(start, { fromHash: true, instant: true, keepScroll: true });
  // During the trip, open straight onto today's plan
  if (ti >= 0 && start === T.days[ti].id) window.scrollTo(0, document.querySelector(".hero").offsetHeight);

  // Refresh the Now card each minute on today's view
  setInterval(function () {
    if (todayIndex() < 0) return;
    if (current === T.days[todayIndex()].id || current === "plan") {
      var y = window.scrollY; show(current, { silent: true, keepScroll: true, fromHash: true }); window.scrollTo(0, y);
    }
  }, 60000);

  // Shadow on the strip once it sticks
  var strip = document.getElementById("strip");
  function onScroll() { strip.classList.toggle("stuck", window.scrollY >= document.querySelector(".hero").offsetHeight - 1); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Offline support
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
