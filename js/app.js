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
  function drop() { return '<svg class="ic" aria-hidden="true"><use href="#w-drop"/></svg>'; }
  function rainAt(place, date, hhmm) { return window.KLWX && window.KLWX.ready() && place ? window.KLWX.at(place, date, hhmm) : null; }
  function copyBtn(text, label, hint) {
    return '<button type="button" class="btn copy" data-copy="' + esc(text) + '"' + (hint ? ' data-hint="' + esc(hint) + '"' : "") + ">" + ic("copy") + esc(label || "Copy for Grab") + "</button>";
  }

  var today = new Date(); today.setHours(0, 0, 0, 0);
  function todayIndex() {
    for (var i = 0; i < T.days.length; i++) if (+day(T.days[i].date) === +today) return i;
    return -1;
  }
  function nowMins() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

  // ---------- running late (this phone only, resets at midnight) ----------
  var KEY_LATE = "kl-trip-late";
  function isoToday() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate(); }
  function lateMins(date) {
    try { var l = JSON.parse(load(KEY_LATE)); return l && l.date === date && date === isoToday() ? l.mins : 0; } catch (e) { return 0; }
  }
  function sh(d, hhmm) {
    var m = hhmm ? lateMins(d.date) : 0; if (!m) return hhmm;
    var t = mins(hhmm) + m, h = Math.floor(t / 60) % 24, mm = t % 60;
    return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm;
  }
  window.KLLATE = { mins: lateMins };

  // ---------- hero status ----------
  function updateStatus() {
    var s = day(T.start), e = day(T.end), di = todayIndex(), n = Math.round((s - today) / 864e5), txt;
    if (di >= 0) txt = "Day " + (di + 1) + " of " + T.days.length + ", enjoy";
    else if (today > e) txt = "Trip complete. Welcome home";
    else if (n === 1) txt = "Starts tomorrow";
    else txt = "Starts in " + n + " days";
    var lm = di >= 0 ? lateMins(T.days[di].date) : 0;
    if (lm) txt = "Day " + (di + 1) + ", running " + lm + " min late";
    statusEl.textContent = txt;
  }
  updateStatus();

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
      if (n >= mins(sh(d, it.start)) && n < mins(sh(d, it.end))) cur = i;
      else if (next < 0 && mins(sh(d, it.start)) > n) next = i;
    });
    return { n: n, cur: cur, next: next };
  }

  function nowCard(d, st) {
    if (!st) return "";
    if (st.cur >= 0) {
      var it = d.items[st.cur], a = mins(sh(d, it.start)), b = mins(sh(d, it.end)), pct = Math.max(2, Math.min(100, (st.n - a) / (b - a) * 100));
      return '<a class="now" href="#stop-' + st.cur + '"><span class="lbl">Now</span><h3>' + esc(it.title) + "</h3><p>Until " + fmt(sh(d, it.end)) +
        (st.next >= 0 ? ". Next: " + esc(d.items[st.next].title) + " at " + fmt(sh(d, d.items[st.next].start)) : "") +
        '</p><div class="bar"><i style="width:' + pct.toFixed(0) + '%"></i></div></a>';
    }
    if (st.next >= 0) {
      var nx = d.items[st.next], wait = mins(sh(d, nx.start)) - st.n;
      return '<a class="now" href="#stop-' + st.next + '"><span class="lbl">Next, in ' + (wait >= 60 ? Math.floor(wait / 60) + " hr " : "") + (wait % 60) + " min</span><h3>" + esc(nx.title) + "</h3><p>" + fmt(sh(d, nx.start)) + " to " + fmt(sh(d, nx.end)) + "</p></a>";
    }
    return "";
  }

  // "Book your Grab" nudge for the next car ride today
  function grabNudge(d, st) {
    if (!st) return "";
    for (var i = 0; i < d.items.length; i++) {
      var it = d.items[i];
      if (it.type !== "move" || it.mode !== "grab" || it.noBook || !it.start) continue;
      var go = mins(sh(d, it.start)), book = go - 5, left = book - st.n;
      if (st.n > go + 10) continue;
      if (left > 45) return "";
      var dest = it.to, name = it.to, hint = it.toHint;
      if (!dest) for (var j = i + 1; j < d.items.length; j++) if (d.items[j].type === "stop") { dest = d.items[j].grab; name = d.items[j].title; break; }
      var head = left > 0 ? "Book a GrabCar Plus in " + (left >= 60 ? "1 hr " + (left - 60) + " min" : left + " min") : "Book your GrabCar Plus now";
      return '<div class="nudge' + (left <= 5 ? " urgent" : "") + '">' + ic("grab") + '<span class="nt"><b>' + head + "</b>For the " + fmt(sh(d, it.start)) + " ride to " + esc(name || "the next stop") + "</span>" +
        (dest ? copyBtn(dest, "Copy address", hint) : "") + "</div>";
    }
    return "";
  }

  function lateBar(d, st) {
    if (!st) return "";
    var last = d.items[d.items.length - 1], endM = mins(sh(d, last.end || last.start));
    if (st.n > endM + 30) return "";
    var m = lateMins(d.date);
    var opts = [0, 15, 30, 60].map(function (v) {
      return '<button type="button" class="chipbtn" data-late="' + v + '" aria-pressed="' + (v === m) + '">' + (v ? "+" + v + " min" : "On time") + "</button>";
    }).join("");
    return '<div class="late' + (m ? " on" : "") + '"><p>' + ic("clock") + "<span>" + (m ? "<b>Running " + m + " min late.</b> Today's remaining times are shifted." : "<b>Running late?</b> Shift the rest of today.") + '</span></p><div class="late-opts" role="group" aria-label="Shift today\'s plan">' + opts + "</div></div>";
  }

  function stopHtml(it, i, st, d) {
    var cls = "stop k-" + it.kind;
    if (st) {
      if (i === st.cur) cls += " is-now";
      else if (mins(sh(d, it.end)) <= st.n) cls += " is-past";
    }
    var past = st && mins(sh(d, it.end)) <= st.n, lm = st && !past ? lateMins(d.date) : 0;
    var s0 = lm ? sh(d, it.start) : it.start, s1 = lm ? sh(d, it.end) : it.end;
    var rain = it.out && !past ? rainAt(it.at, d.date, s0) : null;
    var chips = (rain && rain.p != null ? '<li class="rain' + (rain.p >= 50 ? " wet" : "") + '">' + drop() + rain.p + "% rain at " + fmt(s0).replace(":00", "") + "</li>" : "") +
      (it.flag ? '<li class="flag">' + esc(it.flag) + "</li>" : "") + (it.chips || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    var tips = it.tips && it.tips.length
      ? '<details class="tips"><summary>' + ic("chevron") + "Tips</summary><ul>" + it.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>"
      : "";
    var acts = (it.links || []).map(function (l) {
      var href = l.map ? mapUrl(l.map) : l.url;
      return '<a class="btn' + (l.primary ? " primary" : "") + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + ic(l.icon || (l.map ? "pin" : "link")) + esc(l.label) + "</a>";
    }).join("") + (it.grab ? copyBtn(it.grab) : "");
    return '<li class="' + cls + '" id="stop-' + i + '"><div class="mark">' + ic(it.kind) + '</div><div class="card">' +
      '<p class="t">' + fmt(s0) + " to " + fmt(s1) + "<span>" + (lm ? '<s class="was">was ' + fmt(it.start) + "</s>" : dur(it.start, it.end)) + "</span></p>" +
      "<h3>" + esc(it.title) + "</h3>" + (it.summary ? '<p class="sum">' + esc(it.summary) + "</p>" : "") +
      (chips ? '<ul class="chips">' + chips + "</ul>" : "") + tips +
      (acts ? '<div class="acts">' + acts + "</div>" : "") + "</div></li>";
  }

  function moveHtml(it, i, d, st) {
    var badge = "", t0 = it.start && st && mins(sh(d, it.start)) + 5 > st.n ? sh(d, it.start) : it.start;
    if (it.mode === "walk") {
      var nx = null; for (var j = i + 1; j < d.items.length; j++) if (d.items[j].type === "stop") { nx = d.items[j]; break; }
      var r = nx ? rainAt(nx.at, d.date, t0 || sh(d, nx.start)) : null;
      if (r && r.p >= 40) badge = '<span class="mrain">' + drop() + r.p + "% rain</span>";
    }
    return '<li class="move"><div class="mark">' + ic(it.mode) + "</div><p>" + (it.start ? "<b>" + fmt(t0) + "</b>" : "") + esc(it.text) + badge + "</p></li>";
  }

  function renderDay(idx) {
    var d = T.days[idx], dt = day(d.date), st = nowState(d, idx);
    var notes = (d.notes || []).map(function (n) { return '<div class="note">' + ic(n.icon) + "<span>" + esc(n.text) + "</span></div>"; }).join("");
    var items = d.items.map(function (it, i) { return it.type === "stop" ? stopHtml(it, i, st, d) : moveHtml(it, i, d, st); }).join("");
    var end = idx === T.days.length - 1 ? '<p class="end">' + ic("plane") + "Flight departs " + fmt(T.flightOut) + "</p>" : "";
    return '<div class="view-in"><header class="dayhead"><p class="when">Day ' + (idx + 1) + ", " + WDL[dt.getDay()] + " " + dt.getDate() + " December</p>" +
      "<h2>" + esc(d.title) + '</h2><p class="where">' + ic("pin") + esc(d.area) + "</p>" +
      '<span class="spend">Spend <b>' + rm(d.spend[0]) + " to " + d.spend[1] + "</b> per person</span></header>" +
      nowCard(d, st) + grabNudge(d, st) + lateBar(d, st) + (notes ? '<div class="notes">' + notes + "</div>" : "") +
      '<ol class="tl">' + items + "</ol>" + end + "</div>";
  }

  // ---------- plan view ----------
  function renderPlan() {
    var saved = {}; try { saved = JSON.parse(load(KEY_CK) || "{}"); } catch (e) {}
    var done = T.checklist.filter(function (c) { return saved[c.id]; }).length;
    var tIdx = todayIndex(), started = today >= day(T.start);
    var tst = tIdx >= 0 ? nowState(T.days[tIdx], tIdx) : null;
    var nowBit = tIdx >= 0 ? nowCard(T.days[tIdx], tst).replace('href="#stop-', 'data-go="' + T.days[tIdx].id + '" href="#' + T.days[tIdx].id + '" data-stop="') + grabNudge(T.days[tIdx], tst) + lateBar(T.days[tIdx], tst) : "";

    var days = T.days.map(function (d, i) {
      var dt = day(d.date);
      return '<li><button class="dayrow' + (i === tIdx ? " today" : "") + '" data-go="' + d.id + '"><span class="d"><small>' + WD[dt.getDay()] + "</small><b>" + dt.getDate() + "</b></span>" +
        "<span><h3>" + esc(d.title) + "</h3><p>" + esc(d.area) + "</p></span>" + ic("chevron") + "</button></li>";
    }).join("");

    var checks = T.checklist.map(function (c) {
      return '<li><label><input type="checkbox" id="' + c.id + '"' + (saved[c.id] ? " checked" : "") + '><span class="bx">' + ic("check") + '</span><span class="tx"><b>' + esc(c.text) + "</b><small>" + esc(c.sub) + "</small></span></label></li>";
    }).join("");

    return '<div class="view-in">' + (nowBit ? '<h2 class="sect">Happening today</h2>' + nowBit : "") +
      '<h2 class="sect">Essentials</h2><div class="box"><ul class="ways ess">' +
      "<li>" + ic("stay") + "<span><b>" + esc(T.stay.grab) + "</b>Check-in 3:00 PM Sat. The concierge holds bags on Saturday morning and Wednesday. Mid Valley is across the link bridge." +
      '<span class="acts">' + copyBtn(T.stay.grab) + '<a class="btn" href="' + mapUrl(T.stay.map) + '" target="_blank" rel="noopener">' + ic("pin") + "Map</a></span></span></li>" +
      "<li>" + ic("plane") + "<span><b>Going home, Wed 23 Dec</b>Leave ViiA by 3:30 to 3:45 PM for the " + fmt(T.flightOut) + " flight.</span></li>" +
      "<li>" + ic("phone") + "<span><b>Emergency in Malaysia</b>Police and ambulance 999. Fire and rescue 994. 112 works from any mobile phone." +
      '<span class="acts"><a class="btn sos" href="tel:999">' + ic("phone") + 'Call 999</a><a class="btn" href="tel:994">' + ic("phone") + "Call 994</a></span></span></li>" +
      "</ul></div>" +
      '<h2 class="sect">Five days</h2><ul class="days">' + days + "</ul>" +
      '<h2 class="sect">' + (started ? "Bookings" : "Before you fly") + '</h2><div class="box"><div class="prog" style="margin-top:10px"><span class="track"><i id="prog" style="width:' + (done / T.checklist.length * 100) + '%"></i></span><span id="progtx">' + done + " of " + T.checklist.length + " done</span></div>" +
      '<ul class="check" id="checks">' + checks + "</ul></div>" +
      '<h2 class="sect">Getting around</h2><div class="box"><ul class="ways">' +
      "<li>" + ic("grab") + "<span><b>GrabCar Plus (6-seater)</b>Fits all five. Use it for every road trip.</span></li>" +
      "<li>" + ic("lrt") + "<span><b>Abdullah Hukum LRT</b>A short walk from ViiA, on the Kelana Jaya Line.</span></li>" +
      "<li>" + ic("train") + "<span><b>Airport</b>Arrival: pre-booked private pickup, 45 to 55 min. Departure: Grab to KLIA, or KLIA Ekspres from KL Sentral.</span></li>" +
      "<li>" + ic("umbrella") + "<span><b>Rain plan</b>Heavy rain on Wednesday morning? Swap Day 3 and Day 5.</span></li>" +
      "</ul></div></div>";
  }

  // ---------- budget view ----------
  var FX_KEY = "kl-fx", fx = { rate: 0.311271, at: Date.parse("2026-12-18T00:02:31Z") }, fxDir = "rm", fxAmt = "";
  try { var fxs = JSON.parse(load(FX_KEY)); if (fxs && fxs.rate) fx = fxs; } catch (e) {}
  function sgd(n) { return "S$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 }); }
  function fxCalc() {
    var a = parseFloat(String(fxAmt).replace(/,/g, "")) || 0, v = fxDir === "rm" ? a * fx.rate : a / fx.rate;
    return (fxDir === "rm" ? "S$" : "RM") + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fxRateLine() {
    var d = new Date(fx.at);
    return "RM1 = S$" + fx.rate.toFixed(3) + ". Rate from " + d.getDate() + " " + ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()] + ", for guidance only.";
  }
  function fxFetch() {
    if (Date.now() - fx.at < 12 * 3600e3 && fx.live) return;
    fetch("https://open.er-api.com/v6/latest/MYR").then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.rates && j.rates.SGD) {
        fx = { rate: j.rates.SGD, at: (j.time_last_update_unix || Date.now() / 1000) * 1000, live: true };
        store(FX_KEY, JSON.stringify(fx));
        if (current === "budget") { var r = document.getElementById("fx-rate"); if (r) r.textContent = fxRateLine(); var o = document.getElementById("fx-out"); if (o) o.textContent = fxCalc(); }
      }
    }).catch(function () {});
  }
  function converter() {
    var from = fxDir === "rm" ? "RM" : "S$";
    var presets = (fxDir === "rm" ? [10, 50, 100, 500] : [10, 20, 50, 100]).map(function (n) { return '<button type="button" class="chipbtn" data-fx="' + n + '">' + from + n + "</button>"; }).join("");
    return '<div class="box fx"><div class="fx-head"><h2 class="fx-title">' + (fxDir === "rm" ? "RM to SGD" : "SGD to RM") + '</h2><button type="button" class="fx-swap" id="fx-swap" aria-label="Swap currencies">' + ic("swap") + "Swap</button></div>" +
      '<label class="fx-in" for="fx-in"><span>' + from + '</span><input id="fx-in" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(fxAmt) + '"></label>' +
      '<p class="fx-out" aria-live="polite"><span>About</span> <b id="fx-out">' + fxCalc() + "</b></p>" +
      '<div class="fx-presets">' + presets + "</div>" +
      '<p class="fx-rate" id="fx-rate">' + fxRateLine() + "</p></div>";
  }

  function renderBudget() {
    fxFetch();
    var maxDay = 260, maxCat = 2700;
    function bar(min, max, scale) { return '<div class="range"><i style="left:' + (min / scale * 100).toFixed(1) + "%;width:" + ((max - min) / scale * 100).toFixed(1) + '%"></i></div>'; }
    var perDay = T.days.map(function (d, i) {
      var dt = day(d.date);
      return '<li><div class="top"><b>Day ' + (i + 1) + ", " + WD[dt.getDay()] + " " + dt.getDate() + "</b><span>" + rm(d.spend[0]) + " to " + d.spend[1] + "</span></div><small>" + esc(d.title) + "</small>" + bar(d.spend[0], d.spend[1], maxDay) + "</li>";
    }).join("");
    var cats = T.budget.map(function (c) {
      return '<li><div class="top"><b>' + esc(c.label) + "</b><span>" + rm(c.min) + " to " + c.max.toLocaleString("en-US") + "</span></div><small>" + esc(c.note) + "</small>" + bar(c.min, c.max, maxCat) + "</li>";
    }).join("");
    return '<div class="view-in">' + converter() + '<div class="total"><p>Estimated 5-day total for the group</p><b>' + rm(T.budgetTotal[0]) + " to " + T.budgetTotal[1].toLocaleString("en-US") + "</b><p>" + rm(T.budgetPer[0]) + " to " + T.budgetPer[1] + " per person. About " + sgd(T.budgetTotal[0] * fx.rate) + " to " + sgd(T.budgetTotal[1] * fx.rate).slice(2) + " for the group.</p></div>" +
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
    var openTips = opts.silent ? [].map.call(view.querySelectorAll("details.tips[open]"), function (x) { return x.closest("li[id]").id; }) : [];
    view.innerHTML = id === "plan" ? renderPlan() : id === "budget" ? renderBudget() : renderDay(di);
    if (opts.silent) {
      view.querySelectorAll(".view-in").forEach(function (v) { v.classList.remove("view-in"); });
      openTips.forEach(function (sid) { var x = document.getElementById(sid); if (x) { var t = x.querySelector("details.tips"); if (t) t.open = true; } });
    }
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
  // Copy for Grab
  var toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
  var toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return legacyCopy(t); });
    return legacyCopy(t);
  }
  function legacyCopy(t) {
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); ok ? res() : rej();
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    e.preventDefault();
    var t = b.getAttribute("data-copy"), hint = b.getAttribute("data-hint");
    copyText(t).then(function () { toast("Copied. Paste it into Grab." + (hint ? " " + hint + "." : "")); }, function () { toast(t); });
  });
  view.addEventListener("click", function (e) {
    var p = e.target.closest("[data-fx]");
    if (p) { fxAmt = p.getAttribute("data-fx"); var i = document.getElementById("fx-in"); i.value = fxAmt; document.getElementById("fx-out").textContent = fxCalc(); return; }
    if (e.target.closest("#fx-swap")) { fxDir = fxDir === "rm" ? "sg" : "rm"; fxAmt = ""; var y = window.scrollY; show("budget", { silent: true, keepScroll: true, fromHash: true }); window.scrollTo(0, y); }
  });
  view.addEventListener("click", function (e) {
    var b = e.target.closest("[data-late]"); if (!b) return;
    var m = +b.getAttribute("data-late");
    store(KEY_LATE, JSON.stringify({ date: isoToday(), mins: m }));
    toast(m ? "Shifted the rest of today by " + m + " min." : "Back on the original times.");
    updateStatus();
    var y = window.scrollY; show(current, { silent: true, keepScroll: true, fromHash: true }); window.scrollTo(0, y);
    document.dispatchEvent(new CustomEvent("late:change"));
  });
  view.addEventListener("input", function (e) {
    if (e.target.id !== "fx-in") return;
    fxAmt = e.target.value; document.getElementById("fx-out").textContent = fxCalc();
  });
  // New forecast: refresh rain tags on the open day or plan
  document.addEventListener("wx:update", function () {
    if (current === "budget") return;
    var y = window.scrollY; show(current, { silent: true, keepScroll: true, fromHash: true }); window.scrollTo(0, y);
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
