// Live weather for the hero card. Free Open-Meteo API, no key needed.
// Follows today's area during the trip, caches the last forecast for offline use.
(function () {
  "use strict";
  var T = window.TRIP;
  var card = document.getElementById("wx");
  if (!card) return;
  var hero = document.getElementById("hero");
  var $ = function (id) { return document.getElementById(id); };
  var more = $("wx-more"), alertEl = $("wx-alert"), themeMeta = $("theme-color");
  var REFRESH_MS = 15 * 60 * 1000, lastFetch = 0, busy = false;

  // ---- where are we today? ----
  function place() {
    var now = new Date(), iso = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    var d = T.days.filter(function (x) { return x.date === iso; })[0];
    if (!d || !d.wx) return T.wxBase;
    if (d.wxLater) {
      var m = now.getHours() * 60 + now.getMinutes(), p = d.wxLater.from.split(":");
      if (m >= +p[0] * 60 + +p[1]) return d.wxLater;
    }
    return d.wx;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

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

  function icon(id, cls) { return '<svg class="wi' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function hourLabel(t) { var h = +t.slice(11, 13); return (h % 12 || 12) + " " + (h < 12 ? "AM" : "PM"); }
  function ms(t, off) { return Date.parse(t + ":00Z") - off * 1000; } // API times are local to KL
  function ago(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    var d = new Date(ts);
    return "at " + ((d.getHours() % 12) || 12) + ":" + pad(d.getMinutes()) + " " + (d.getHours() < 12 ? "AM" : "PM");
  }

  // ---- render ----
  function render(data, fetchedAt, stale, loc) {
    var off = data.utc_offset_seconds || 28800, now = Date.now(), H = data.hourly;
    var idx = [];
    for (var i = 0; i < H.time.length; i++) if (ms(H.time[i], off) + 3600e3 > now) idx.push(i);
    if (!idx.length) return false;
    var curI = idx[0], nextI = idx.slice(1);
    var c = data.current && now - ms(data.current.time, off) < 90 * 60e3 && !stale ? data.current : null;
    var temp = c ? c.temperature_2m : H.temperature_2m[curI];
    var code = c ? c.weather_code : H.weather_code[curI];
    var day = c ? c.is_day : H.is_day[curI];
    var L = look(code, day);

    $("wx-loc").textContent = stale ? loc.name + ", saved" : loc.name;
    $("wx-icon").innerHTML = '<use href="#' + L.i + '"/>';
    $("wx-temp").textContent = Math.round(temp) + "°";
    $("wx-cond").textContent = L.t;
    $("wx-next").innerHTML = nextI.slice(0, 2).map(function (j) {
      var p = H.precipitation_probability[j], l = look(H.weather_code[j], H.is_day[j]);
      return '<span class="wx-h"><i>' + hourLabel(H.time[j]) + "</i>" + icon(l.i) + '<em class="' + (p >= 50 ? "wet" : "") + '">' + (p == null ? "" : p + "%") + "</em></span>";
    }).join("");
    card.classList.remove("is-loading");
    card.setAttribute("aria-label", loc.name + ", " + Math.round(temp) + " degrees, " + L.t + ". Tap for the hourly forecast.");

    hero.setAttribute("data-sky", L.s);
    if (themeMeta) themeMeta.setAttribute("content", TINT[L.s]);

    // Hourly strip, next 8 hours
    $("wx-strip").innerHTML = idx.slice(0, 8).map(function (j, k) {
      var p = H.precipitation_probability[j], l = look(H.weather_code[j], H.is_day[j]);
      return '<li class="' + (k === 0 ? "cur" : "") + '"><i>' + (k === 0 ? "Now" : hourLabel(H.time[j])) + "</i>" + icon(l.i) + "<b>" + Math.round(H.temperature_2m[j]) + "°</b><em>" + icon("w-drop") + (p == null ? "-" : p) + "%</em></li>";
    }).join("");
    var feels = c && c.apparent_temperature != null ? "Feels like " + Math.round(c.apparent_temperature) + "°. " : "";
    $("wx-meta").textContent = feels + (stale ? "Offline, saved " : "Updated ") + ago(fetchedAt) + ".";

    // Rain heads-up in the next 2 hours
    var wet = null;
    idx.slice(0, 3).some(function (j, k) {
      var p = H.precipitation_probability[j];
      if (p >= 50 || H.weather_code[j] >= 61) { wet = { k: k, p: p, t: H.time[j], storm: H.weather_code[j] >= 95 }; return true; }
      return false;
    });
    if (wet) {
      var when = wet.k === 0 ? "now" : "around " + hourLabel(wet.t);
      alertEl.innerHTML = icon(wet.storm ? "w-storm" : "w-rain") + "<span>" + (wet.storm ? "Storms" : "Rain") + " likely " + when + (wet.p != null ? " (" + wet.p + "%)" : "") + ". Keep an umbrella handy.</span>";
      alertEl.hidden = false;
    } else alertEl.hidden = true;
    return true;
  }

  function key(loc) { return "kl-wx-" + loc.lat.toFixed(2) + "," + loc.lon.toFixed(2); }
  function readCache(loc) { try { return JSON.parse(localStorage.getItem(key(loc))); } catch (e) { return null; } }
  function writeCache(loc, data) { try { localStorage.setItem(key(loc), JSON.stringify({ at: Date.now(), data: data })); } catch (e) {} }

  function showError(loc) {
    card.classList.remove("is-loading");
    $("wx-loc").textContent = loc.name;
    $("wx-temp").textContent = "--°";
    $("wx-cond").textContent = "No signal";
    $("wx-next").innerHTML = '<span class="wx-h" style="grid-template-columns:1fr"><i>Tap to retry</i></span>';
    $("wx-meta").textContent = "Forecast needs data or Wi-Fi.";
  }

  function load(force) {
    if (busy) return;
    var loc = place(), cached = readCache(loc);
    if (cached && !lastFetch) render(cached.data, cached.at, false, loc);
    if (!force && Date.now() - lastFetch < 60e3) return;
    busy = true;
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + loc.lat + "&longitude=" + loc.lon +
      "&current=temperature_2m,apparent_temperature,weather_code,is_day" +
      "&hourly=temperature_2m,precipitation_probability,weather_code,is_day" +
      "&timezone=Asia%2FKuala_Lumpur&forecast_hours=12";
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    fetch(url, ctl ? { signal: ctl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        lastFetch = Date.now();
        writeCache(loc, data);
        if (!render(data, lastFetch, false, loc)) throw new Error("empty");
      })
      .catch(function () {
        var c = readCache(loc);
        if (!(c && render(c.data, c.at, true, loc))) showError(loc);
      })
      .then(function () { clearTimeout(timer); busy = false; });
  }

  // ---- interactions ----
  card.addEventListener("click", function () {
    if ($("wx-cond").textContent === "No signal") { card.classList.add("is-loading"); load(true); return; }
    var open = card.getAttribute("aria-expanded") === "true";
    card.setAttribute("aria-expanded", open ? "false" : "true");
    more.hidden = open;
  });
  $("wx-refresh").addEventListener("click", function () { $("wx-meta").textContent = "Updating..."; load(true); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && Date.now() - lastFetch > 10 * 60e3) load(true);
  });
  window.addEventListener("online", function () { load(true); });
  setInterval(function () { if (document.visibilityState === "visible") load(true); }, REFRESH_MS);

  load(true);
})();
