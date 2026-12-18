// Live weather. Free Open-Meteo API, no key needed.
// The card answers "do we need umbrellas for the next stop?", plus the next hour where you are.
// One request covers every forecast spot in data.js. The last forecast is saved for offline use.
(function () {
  "use strict";
  var T = window.TRIP, P = T.places, KEYS = Object.keys(P);
  var card = document.getElementById("wx");
  var $ = function (id) { return document.getElementById(id); };
  var hero = $("hero"), more = $("wx-more"), alertEl = $("wx-alert"), themeMeta = $("theme-color");
  var CACHE = "kl-wx-all-v2", REFRESH_MS = 15 * 60e3, lastFetch = 0, busy = false, state = null;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  // Trip times are KL time (UTC+8), whatever the phone is set to.
  function klMs(date, hhmm) { return Date.parse(date + "T" + hhmm + ":00+08:00"); }
  function klHourKey(ms) { var d = new Date(ms + 8 * 3600e3); return d.toISOString().slice(0, 13) + ":00"; }
  function klHourLabel(key) { var h = +key.slice(11, 13); return (h % 12 || 12) + " " + (h < 12 ? "AM" : "PM"); }
  function klClock(ms) {
    var d = new Date(ms + 8 * 3600e3), h = d.getUTCHours(), m = d.getUTCMinutes();
    return (h % 12 || 12) + (m ? ":" + pad(m) : "") + " " + (h < 12 ? "AM" : "PM");
  }
  function klDate(ms) { return new Date(ms + 8 * 3600e3).toISOString().slice(0, 10); }

  // ---- WMO weather codes ----
  function look(code, day) {
    if (code === 0) return { t: "Clear", i: day ? "w-sun" : "w-moon", s: day ? "clear" : "night" };
    if (code <= 2) return { t: code === 1 ? "Mostly clear" : "Partly cloudy", i: day ? "w-psun" : "w-pmoon", s: day ? "clear" : "night" };
    if (code === 3) return { t: "Cloudy", i: "w-cloud", s: day ? "cloudy" : "night" };
    if (code === 45 || code === 48) return { t: "Hazy", i: "w-fog", s: "cloudy" };
    if (code >= 51 && code <= 57) return { t: "Drizzle", i: "w-rain", s: "rain" };
    if (code === 61 || code === 80) return { t: code === 61 ? "Light rain" : "Light showers", i: "w-rain", s: "rain" };
    if (code === 63 || code === 81 || code === 66) return { t: code === 81 ? "Showers" : "Rain", i: "w-rain", s: "rain" };
    if (code === 65 || code === 82 || code === 67) return { t: "Heavy rain", i: "w-rain", s: "storm" };
    if (code >= 95) return { t: "Thunderstorms", i: "w-storm", s: "storm" };
    return { t: "Cloudy", i: "w-cloud", s: "cloudy" };
  }
  var TINT = { clear: "#e2eefa", cloudy: "#e3e9f1", rain: "#d9e3ee", storm: "#d3dbe7", night: "#d6e0ee" };
  function icon(id) { return '<svg class="wi" aria-hidden="true"><use href="#' + id + '"/></svg>'; }

  // ---- the itinerary as a timeline ----
  var items = [];
  T.days.forEach(function (d) {
    d.items.forEach(function (it, i) {
      if (!it.start) return;
      items.push({ day: d, it: it, i: i, start: klMs(d.date, it.start), end: it.end ? klMs(d.date, it.end) : null });
    });
  });
  function late(x) { return window.KLLATE ? window.KLLATE.mins(x.day.date) * 60e3 : 0; }
  function nextStop(now) {
    for (var k = 0; k < items.length; k++) {
      var x = items[k];
      if (x.it.type === "stop" && x.start + late(x) > now) {
        var walk = false; // a walk straight before it means you get wet even if it is indoors
        for (var j = x.i - 1; j >= 0 && x.day.items[j].type === "move"; j--) if (x.day.items[j].mode === "walk") walk = true;
        return { x: x, walk: walk, at: x.start + late(x) };
      }
    }
    return null;
  }
  function herePlace(now) {
    var today = klDate(now), best = null;
    items.forEach(function (x) {
      if (x.it.type !== "stop" || x.day.date !== today || !x.it.at) return;
      if (x.start + late(x) <= now) best = x.it.at;
    });
    if (best) return best;
    var d = T.days.filter(function (d) { return d.date === today; })[0];
    return d && d.base ? d.base : "eco";
  }

  // ---- forecast lookups, also used by the timeline chips ----
  function hourAt(place, ms) {
    if (!state || !state.f[place]) return null;
    var f = state.f[place], i = f.time.indexOf(klHourKey(ms));
    if (i < 0) return null;
    return { p: f.p[i], code: f.code[i], day: f.day[i], temp: f.temp[i], key: f.time[i] };
  }
  window.KLWX = {
    at: function (place, date, hhmm) { return hourAt(place, klMs(date, hhmm)); },
    ready: function () { return !!state; }
  };

  function verdict(stop, h, walk) {
    var p = h.p == null ? 0 : h.p;
    if (stop.out) {
      if (p >= 50 || h.code >= 61) return { t: "Outdoors. Bring umbrellas", wet: true };
      if (p >= 25) return { t: "Outdoors. Rain possible", wet: false };
      return { t: "Outdoors. Looks dry", wet: false };
    }
    if (walk && p >= 40) return { t: "Indoors, but umbrellas for the walk", wet: true };
    return { t: "Indoors", wet: false };
  }

  // ---- render ----
  function render(stale) {
    var now = Date.now(), here = herePlace(now), hp = P[here];
    var nowH = hourAt(here, now);
    if (!nowH) return false;
    var cur = state.cur && state.cur[here] && !stale && now - state.at < 90 * 60e3 ? state.cur[here] : null;
    var L = look(cur ? cur.code : nowH.code, cur ? cur.day : nowH.day);
    hero.setAttribute("data-sky", L.s);
    if (themeMeta) themeMeta.setAttribute("content", TINT[L.s]);

    var ns = nextStop(now), html = "";
    var nextHr = hourAt(here, now + 3600e3);
    if (ns && ns.x.it.at && hourAt(ns.x.it.at, ns.at)) {
      var st = ns.x.it, h = hourAt(st.at, ns.at), sl = look(h.code, h.day), v = verdict(st, h, ns.walk);
      var sd = klDate(ns.at), when = sd === klDate(now) ? klClock(ns.at)
        : (sd === klDate(now + 864e5) ? "tomorrow " : new Date(ns.at).toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Kuala_Lumpur" }) + " ") + klClock(ns.at);
      html = '<span class="wx-loc">Next, ' + when + '</span><span class="wx-stop">' + esc(st.title) + "</span>" +
        '<span class="wx-now">' + icon(sl.i) + "<b>" + Math.round(h.temp) + "°</b></span>" +
        '<span class="wx-rain' + (h.p >= 50 ? " wet" : "") + '">' + icon("w-drop") + (h.p == null ? "-" : h.p) + "% rain</span>" +
        '<span class="wx-verdict' + (v.wet ? " wet" : "") + '">' + v.t + "</span>";
      card.setAttribute("aria-label", "Next stop " + st.title + " at " + when + ", " + Math.round(h.temp) + " degrees, " + h.p + " percent chance of rain. " + v.t + ". Tap for the hourly forecast.");
    } else {
      // Trip over or forecast not out yet: show conditions where you are
      var t = cur ? cur.temp : nowH.temp;
      html = '<span class="wx-loc">' + esc(hp.name) + '</span><span class="wx-now">' + icon(L.i) + "<b>" + Math.round(t) + '°</b></span><span class="wx-verdict">' + L.t + "</span>";
      card.setAttribute("aria-label", hp.name + ", " + Math.round(t) + " degrees, " + L.t + ". Tap for the hourly forecast.");
    }
    if (nextHr) {
      var nl = look(nextHr.code, nextHr.day);
      html += '<span class="wx-next"><span class="wx-h"><i>Next hour</i>' + icon(nl.i) + '<em class="' + (nextHr.p >= 50 ? "wet" : "") + '">' + (nextHr.p == null ? "" : nextHr.p + "%") + "</em></span></span>";
    }
    if (stale) html += '<span class="wx-saved">Saved forecast</span>';
    card.innerHTML = html;
    card.classList.remove("is-loading");

    // Hourly strip where you are
    var f = state.f[here], start = f.time.indexOf(nowH.key);
    $("wx-strip-title").textContent = "Next 8 hours in " + hp.name;
    $("wx-strip").innerHTML = f.time.slice(start, start + 8).map(function (key, k) {
      var j = start + k, l = look(f.code[j], f.day[j]);
      return '<li class="' + (k === 0 ? "cur" : "") + '"><i>' + (k === 0 ? "Now" : klHourLabel(key)) + "</i>" + icon(l.i) + "<b>" + Math.round(f.temp[j]) + "°</b><em>" + icon("w-drop") + (f.p[j] == null ? "-" : f.p[j]) + "%</em></li>";
    }).join("");
    var feels = cur && cur.feels != null ? "Feels like " + Math.round(cur.feels) + "°. " : "";
    $("wx-meta").textContent = feels + (stale ? "Offline, saved " : "Updated ") + ago(state.at) + ".";

    // Rain heads-up where you are, next 2 hours
    var wet = null;
    for (var k = 0; k < 3 && start + k < f.time.length; k++) {
      var j = start + k;
      if (f.p[j] >= 50 || f.code[j] >= 61) { wet = { k: k, p: f.p[j], key: f.time[j], storm: f.code[j] >= 95 }; break; }
    }
    if (wet) {
      alertEl.innerHTML = icon(wet.storm ? "w-storm" : "w-rain") + "<span>" + (wet.storm ? "Storms" : "Rain") + " likely in " + esc(hp.name) + " " + (wet.k === 0 ? "now" : "around " + klHourLabel(wet.key)) + (wet.p != null ? " (" + wet.p + "%)" : "") + ".</span>";
      alertEl.hidden = false;
    } else alertEl.hidden = true;
    return true;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ago(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    return "at " + klClock(ts);
  }

  function parse(resp) {
    var arr = Array.isArray(resp) ? resp : [resp], f = {}, cur = {};
    KEYS.forEach(function (k, n) {
      var r = arr[n]; if (!r || !r.hourly) return;
      f[k] = { time: r.hourly.time, temp: r.hourly.temperature_2m, p: r.hourly.precipitation_probability, code: r.hourly.weather_code, day: r.hourly.is_day };
      if (r.current) cur[k] = { temp: r.current.temperature_2m, feels: r.current.apparent_temperature, code: r.current.weather_code, day: r.current.is_day };
    });
    return { f: f, cur: cur };
  }
  function save() { try { localStorage.setItem(CACHE, JSON.stringify(state)); } catch (e) {} }
  function restore() { try { return JSON.parse(localStorage.getItem(CACHE)); } catch (e) { return null; } }

  function showError() {
    card.classList.remove("is-loading");
    card.innerHTML = '<span class="wx-loc">Weather</span><span class="wx-now">' + icon("w-cloud") + '<b>--°</b></span><span class="wx-verdict">No signal</span><span class="wx-next"><span class="wx-h" style="grid-template-columns:1fr"><i>Tap to retry</i></span></span>';
    card.setAttribute("data-err", "1");
    $("wx-meta").textContent = "The forecast needs data or Wi-Fi.";
  }
  function done(stale) {
    card.removeAttribute("data-err");
    if (!render(stale)) { showError(); return; }
    document.dispatchEvent(new CustomEvent("wx:update"));
  }

  function load(force) {
    if (busy) return;
    if (!state) { var c = restore(); if (c && c.f) { state = c; done(true); } }
    if (!force && Date.now() - lastFetch < 60e3) return;
    busy = true;
    var lat = KEYS.map(function (k) { return P[k].lat; }).join(","), lon = KEYS.map(function (k) { return P[k].lon; }).join(",");
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,apparent_temperature,weather_code,is_day" +
      "&hourly=temperature_2m,precipitation_probability,weather_code,is_day" +
      "&timezone=Asia%2FKuala_Lumpur&forecast_days=7";
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    fetch(url, ctl ? { signal: ctl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (resp) {
        var s = parse(resp); s.at = Date.now();
        state = s; lastFetch = s.at; save(); done(false);
      })
      .catch(function () { if (state) done(true); else showError(); })
      .then(function () { clearTimeout(timer); busy = false; });
  }

  // ---- interactions ----
  card.addEventListener("click", function () {
    if (card.hasAttribute("data-err")) { card.classList.add("is-loading"); load(true); return; }
    var open = card.getAttribute("aria-expanded") === "true";
    card.setAttribute("aria-expanded", open ? "false" : "true");
    more.hidden = open;
  });
  $("wx-refresh").addEventListener("click", function () { $("wx-meta").textContent = "Updating..."; load(true); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - lastFetch > 10 * 60e3) load(true); else if (state) done(false);
  });
  window.addEventListener("online", function () { load(true); });
  document.addEventListener("late:change", function () { if (state) render(Date.now() - lastFetch > 2 * REFRESH_MS); });
  setInterval(function () { if (document.visibilityState === "visible") load(true); }, REFRESH_MS);
  // Re-pick the next stop every minute without refetching
  setInterval(function () { if (state && document.visibilityState === "visible") render(Date.now() - lastFetch > 2 * REFRESH_MS); }, 60e3);

  load(true);
})();
