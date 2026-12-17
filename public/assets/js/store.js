/* ==========================================================================
   AURORA BAY RESORT — SHARED STORE
   --------------------------------------------------------------------------
   One module for every page:
     • safe, versioned localStorage helpers
     • money + Bangladeshi number grouping
     • date helpers, weekend logic, offer pricing engine
     • the stay bag (add / edit / remove / totals) with persistence
     • saved guest details and up to six saved contacts
     • local request history (last 20)
     • theme toggle (light / dark, no flash, saved across pages)
     • overlays: bag drawer, scroll lock, focus trap, Esc
     • date range picker used by the landing bar and the room page
     • WhatsApp handoff
   ========================================================================== */

(function () {
  "use strict";

  var CFG = window.CONFIG;
  var KEY = CFG.storageKeys;
  var DAY_MS = 86400000;
  var listeners = [];
  var bagEntries = [];
  var overlayStack = [];
  var lockCount = 0;
  var lastFocus = null;

  /* ---------------------------------------------------------------- utils */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function groupBD(n) {
    var abs = String(Math.abs(Math.round(Number(n) || 0)));
    if (abs.length <= 3) return abs;
    var last3 = abs.slice(-3);
    var rest = abs.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return rest + "," + last3;
  }

  function money(n) {
    if (n === null || n === undefined || isNaN(Number(n))) return "";
    var sign = Number(n) < 0 ? "−" : "";
    return sign + CFG.currency + groupBD(Math.abs(Number(n)));
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, Number(n) || 0));
  }

  /* ----------------------------------------------------------------- dates */

  function parseDate(value) {
    if (value instanceof Date) {
      return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
    }
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return null;
    return new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  }

  function iso(date) {
    var d = parseDate(date);
    if (!d) return "";
    return d.toISOString().slice(0, 10);
  }

  function todayISO() {
    var now = new Date();
    return iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  }

  function addDays(value, days) {
    var d = parseDate(value);
    if (!d) return null;
    return new Date(d.getTime() + days * DAY_MS);
  }

  function nightsBetween(a, b) {
    var start = parseDate(a);
    var end = parseDate(b);
    if (!start || !end) return 0;
    return Math.round((end - start) / DAY_MS);
  }

  function nightsList(checkIn, checkOut) {
    var list = [];
    var count = nightsBetween(checkIn, checkOut);
    for (var i = 0; i < count; i++) list.push(iso(addDays(checkIn, i)));
    return list;
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function fmtDate(value, style) {
    var d = parseDate(value);
    if (!d) return "";
    var day = d.getUTCDate();
    var month = MONTHS_SHORT[d.getUTCMonth()];
    if (style === "short") return day + " " + month;
    if (style === "long") return day + " " + month + " " + d.getUTCFullYear();
    if (style === "full") return DAYS_LONG[d.getUTCDay()] + ", " + day + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
    return day + " " + MONTHS_SHORT[d.getUTCMonth()] + " " + d.getUTCFullYear();
  }

  function fmtRange(checkIn, checkOut, style) {
    var a = parseDate(checkIn);
    var b = parseDate(checkOut);
    if (!a || !b) return "Choose dates";
    var sameMonth = a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
    if (style === "long") {
      if (sameMonth) return a.getUTCDate() + " – " + b.getUTCDate() + " " + MONTHS_SHORT[b.getUTCMonth()] + " " + b.getUTCFullYear();
      if (a.getUTCFullYear() === b.getUTCFullYear()) {
        return a.getUTCDate() + " " + MONTHS_SHORT[a.getUTCMonth()] + " – " + b.getUTCDate() + " " + MONTHS_SHORT[b.getUTCMonth()] + " " + b.getUTCFullYear();
      }
      return fmtDate(a, "long") + " – " + fmtDate(b, "long");
    }
    if (sameMonth) return a.getUTCDate() + "–" + b.getUTCDate() + " " + MONTHS_SHORT[b.getUTCMonth()];
    return fmtDate(a, "short") + " – " + fmtDate(b, "short");
  }

  function dayName(value) {
    var d = parseDate(value);
    return d ? DAYS_SHORT[d.getUTCDay()] : "";
  }

  function isWeekendNight(value) {
    return CFG.weekendNights.indexOf(dayName(value)) !== -1;
  }

  function isPast(value) {
    return iso(value) < todayISO();
  }

  /* ----------------------------------------------------------------- rooms */

  function rooms() {
    return (window.HOTEL && window.HOTEL.rooms) || [];
  }

  function findRoom(id) {
    return rooms().filter(function (r) { return r.id === id; })[0] || null;
  }

  function offers() {
    return (window.HOTEL && window.HOTEL.offers) || [];
  }

  function bestOffer(roomId, checkIn, checkOut) {
    var nights = nightsBetween(checkIn, checkOut);
    var best = null;
    offers().forEach(function (offer) {
      if (offer.roomIds.indexOf(roomId) === -1) return;
      if (nights < (offer.minNights || 1)) return;
      if (iso(checkIn) < offer.validFrom || iso(checkOut) > offer.validTo) return;
      if (offer.checkInDays && offer.checkInDays.indexOf(dayName(checkIn)) === -1) return;
      if (!best || offer.discountPercent > best.discountPercent) best = offer;
    });
    return best;
  }

  /* ------------------------------------------------------------ quote engine */

  function quote(roomId, opts) {
    opts = opts || {};
    var room = findRoom(roomId);
    if (!room) return null;

    var checkIn = iso(opts.checkIn);
    var checkOut = iso(opts.checkOut);
    var nights = nightsBetween(checkIn, checkOut);
    var roomsCount = clamp(opts.rooms || 1, 1, CFG.maxRoomsPerBooking);
    var adults = clamp(opts.adults || CFG.defaultAdults, 1, 20);
    var children = clamp(opts.children || 0, 0, 10);
    var extraBed = !!opts.extraBed;

    var weekdayNights = 0;
    var weekendNights = 0;
    if (nights > 0) {
      nightsList(checkIn, checkOut).forEach(function (d) {
        if (isWeekendNight(d)) weekendNights++;
        else weekdayNights++;
      });
    }

    var weekdayTotal = weekdayNights * room.rate.weekday * roomsCount;
    var weekendTotal = weekendNights * room.rate.weekend * roomsCount;
    var roomTotal = weekdayTotal + weekendTotal;
    var extraBedTotal = extraBed ? room.extraBed * nights * roomsCount : 0;
    var gross = roomTotal + extraBedTotal;

    var offer = nights > 0 ? bestOffer(room.id, checkIn, checkOut) : null;
    var discount = offer ? Math.round((gross * offer.discountPercent) / 100) : 0;
    var net = gross - discount;
    var service = Math.round((net * CFG.serviceChargePercent) / 100);
    var vat = Math.round(((net + service) * CFG.vatPercent) / 100);
    var total = net + service + vat;
    var advance = Math.round((total * CFG.advancePercent) / 100);

    return {
      roomId: room.id,
      room: room,
      checkIn: checkIn,
      checkOut: checkOut,
      nights: nights,
      weekdayNights: weekdayNights,
      weekendNights: weekendNights,
      rooms: roomsCount,
      adults: adults,
      children: children,
      extraBed: extraBed,
      weekdayTotal: weekdayTotal,
      weekendTotal: weekendTotal,
      roomTotal: roomTotal,
      extraBedTotal: extraBedTotal,
      gross: gross,
      offer: offer,
      discount: discount,
      net: net,
      service: service,
      vat: vat,
      total: total,
      advance: advance,
      balance: total - advance,
      perNightFrom: room.rate.weekday,
      key: room.id + "|" + checkIn + "|" + checkOut
    };
  }

  function quoteEntry(entry) {
    return quote(entry.roomId, entry);
  }

  /* --------------------------------------------------------------- stay bag */

  function storageKey() {
    return KEY.stay;
  }

  function normaliseEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    var room = findRoom(raw.roomId);
    if (!room) return null;
    var checkIn = iso(raw.checkIn);
    var checkOut = iso(raw.checkOut);
    var nights = nightsBetween(checkIn, checkOut);
    if (!checkIn || !checkOut || nights < 1 || nights > CFG.maxNights) return null;
    var entry = {
      roomId: room.id,
      checkIn: checkIn,
      checkOut: checkOut,
      adults: clamp(raw.adults || CFG.defaultAdults, 1, 20),
      children: clamp(raw.children || 0, 0, 10),
      rooms: clamp(raw.rooms || 1, 1, CFG.maxRoomsPerBooking),
      extraBed: !!raw.extraBed
    };
    entry.key = room.id + "|" + checkIn + "|" + checkOut;
    return entry;
  }

  function loadBag() {
    var stored = read(storageKey(), []);
    bagEntries = [];
    if (Array.isArray(stored)) {
      stored.forEach(function (raw) {
        var entry = normaliseEntry(raw);
        if (!entry) return;
        var duplicate = bagEntries.some(function (e) { return e.key === entry.key; });
        if (!duplicate) bagEntries.push(entry);
      });
    }
    return bagEntries;
  }

  function persistBag() {
    write(storageKey(), bagEntries);
    renderChrome();
    listeners.forEach(function (fn) { try { fn(); } catch (err) {} });
  }

  function stayRules(roomId) {
    var room = findRoom(roomId);
    return {
      minNights: Math.max(CFG.minNights, (room && room.minNights) || 1),
      maxNights: CFG.maxNights
    };
  }

  function validateStay(roomId, opts) {
    var room = findRoom(roomId);
    if (!room) return { ok: false, reason: "That room is no longer available." };
    var checkIn = iso(opts.checkIn);
    var checkOut = iso(opts.checkOut);
    var nights = nightsBetween(checkIn, checkOut);
    var rules = stayRules(roomId);

    if (!checkIn || !checkOut) return { ok: false, reason: "Choose your check-in and check-out dates." };
    if (isPast(checkIn)) return { ok: false, reason: "Check-in cannot be in the past." };
    if (nights < 1) return { ok: false, reason: "Check-out must be after check-in." };
    if (nights < rules.minNights) {
      return { ok: false, reason: "This stay needs at least " + rules.minNights + " nights." };
    }
    if (nights > rules.maxNights) {
      return { ok: false, reason: "For stays longer than " + rules.maxNights + " nights, please message us." };
    }

    var blockedNight = nightsList(checkIn, checkOut).filter(function (night) {
      return room.blockedDates.indexOf(night) !== -1;
    })[0];
    if (blockedNight) {
      return { ok: false, reason: fmtDate(blockedNight, "long") + " is already taken. Try another range." };
    }

    var roomsCount = clamp(opts.rooms || 1, 1, CFG.maxRoomsPerBooking);
    var adults = Number(opts.adults) || 0;
    var children = Number(opts.children) || 0;
    var bedSlots = (opts.extraBed ? roomsCount : 0);
    if (adults > room.maxAdults * roomsCount + bedSlots) {
      return { ok: false, reason: "This room sleeps " + room.maxAdults + " adults" + (roomsCount > 1 ? " per room" : "") + (opts.extraBed ? ", plus one on an extra bed" : "") + "." };
    }
    if (children > room.maxChildren * roomsCount) {
      return { ok: false, reason: "This room takes up to " + room.maxChildren + " children" + (roomsCount > 1 ? " per room" : "") + "." };
    }
    if (adults < 1) return { ok: false, reason: "Add at least one adult." };

    return { ok: true };
  }

  function bagEntriesWithQuotes() {
    return bagEntries.map(function (entry) {
      return Object.assign({}, entry, { quote: quoteEntry(entry) });
    }).filter(function (entry) { return !!entry.quote; });
  }

  function bagCount() {
    return bagEntries.reduce(function (sum, e) { return sum + (e.rooms || 1); }, 0);
  }

  function bagTotals() {
    var totals = {
      rooms: 0, nights: 0, gross: 0, discount: 0, net: 0, service: 0, vat: 0,
      total: 0, advance: 0, balance: 0, offers: []
    };
    bagEntriesWithQuotes().forEach(function (entry) {
      var q = entry.quote;
      totals.rooms += q.rooms;
      totals.nights += q.nights;
      totals.gross += q.gross;
      totals.discount += q.discount;
      totals.net += q.net;
      totals.service += q.service;
      totals.vat += q.vat;
      totals.total += q.total;
      totals.advance += q.advance;
      totals.balance += q.balance;
      if (q.offer && totals.offers.indexOf(q.offer) === -1) totals.offers.push(q.offer);
    });
    return totals;
  }

  function addToBag(payload) {
    var entry = normaliseEntry(payload);
    if (!entry) return { ok: false, reason: "Those dates or guests are not valid." };
    var check = validateStay(entry.roomId, entry);
    if (!check.ok) return check;

    var index = -1;
    bagEntries.forEach(function (e, i) { if (e.key === entry.key) index = i; });
    if (index >= 0) {
      bagEntries[index] = entry;
      persistBag();
      return { ok: true, updated: true, entry: entry };
    }
    bagEntries.push(entry);
    persistBag();
    return { ok: true, updated: false, entry: entry };
  }

  function updateBag(key, patch) {
    var index = -1;
    bagEntries.forEach(function (e, i) { if (e.key === key) index = i; });
    if (index === -1) return { ok: false, reason: "That stay is no longer in your bag." };

    var merged = Object.assign({}, bagEntries[index], patch);
    var entry = normaliseEntry(merged);
    if (!entry) return { ok: false, reason: "Those dates are not valid." };
    var check = validateStay(entry.roomId, entry);
    if (!check.ok) return check;
    bagEntries[index] = entry;
    persistBag();
    return { ok: true, entry: entry };
  }

  function removeFromBag(key) {
    var before = bagEntries.length;
    bagEntries = bagEntries.filter(function (e) { return e.key !== key; });
    if (bagEntries.length === before) return false;
    persistBag();
    return true;
  }

  function clearBag() {
    bagEntries = [];
    persistBag();
  }

  /* ---------------------------------------------------------------- guest */

  function guest() { return read(KEY.guest, {}) || {}; }
  function saveGuest(data) { write(KEY.guest, data); }
  function clearGuest() {
    try { localStorage.removeItem(KEY.guest); } catch (err) {}
  }

  function contacts() {
    var list = read(KEY.contacts, []);
    return Array.isArray(list) ? list.filter(function (c) { return c && c.phone; }) : [];
  }

  function saveContact(data) {
    var list = contacts();
    var key = (String(data.phone).replace(/\D/g, "") + "|" + String(data.name || "").trim().toLowerCase());
    var next = list.filter(function (c) {
      return (String(c.phone).replace(/\D/g, "") + "|" + String(c.name || "").trim().toLowerCase()) !== key;
    });
    next.unshift({
      name: data.name || "",
      phone: data.phone || "",
      email: data.email || "",
      nationality: data.nationality || "Bangladesh"
    });
    write(KEY.contacts, next.slice(0, 6));
    saveGuest(data);
  }

  function removeContact(index) {
    var list = contacts();
    list.splice(index, 1);
    write(KEY.contacts, list);
  }

  function clearContacts() {
    try { localStorage.removeItem(KEY.contacts); } catch (err) {}
  }

  function history() {
    var list = read(KEY.history, []);
    return Array.isArray(list) ? list : [];
  }

  function addHistory(record) {
    var list = history();
    list.unshift(record);
    write(KEY.history, list.slice(0, 20));
  }

  function viewed() {
    var list = read(KEY.views, []);
    return Array.isArray(list) ? list.filter(findRoom) : [];
  }

  function markViewed(id) {
    if (!findRoom(id)) return;
    var list = viewed().filter(function (x) { return x !== id; });
    list.unshift(id);
    write(KEY.views, list.slice(0, 6));
  }

  /* ---------------------------------------------------------------- toasts */

  function toastContainer() {
    var el = document.getElementById("toasts");
    if (!el) {
      el = document.createElement("div");
      el.id = "toasts";
      el.className = "toasts";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, kind) {
    var host = toastContainer();
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    var icon = kind === "error" ? "alert-circle" : kind === "info" ? "info" : "check";
    el.innerHTML =
      '<span class="toast__icon"><i data-lucide="' + icon + '"></i></span>' +
      '<span class="toast__text">' + esc(message) + "</span>";
    host.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    setTimeout(function () {
      el.classList.remove("is-in");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
    }, 3200);
  }

  /* ---------------------------------------------------------------- theme */

  function currentTheme() {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }

  function metaTheme(color) {
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length === 0) {
      var meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
      metas = [meta];
    }
    Array.prototype.forEach.call(metas, function (m) { m.setAttribute("content", color); });
  }

  function applyTheme(theme, save) {
    var dark = theme === "dark";
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    metaTheme(dark ? "#08191A" : "#F7F3EC");
    if (save) {
      try { localStorage.setItem(KEY.theme, theme); } catch (err) {}
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      var label = btn.querySelector("[data-theme-label]");
      if (label) label.textContent = dark ? "Light mode" : "Dark mode";
    });
    var flag = document.querySelector("[data-theme-flag]");
    if (flag) flag.textContent = dark ? "Night" : "Day";
  }

  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, true);
  }

  /* -------------------------------------------------------------- overlays */

  function lockScroll(on) {
    lockCount = Math.max(0, lockCount + (on ? 1 : -1));
    document.body.classList.toggle("is-locked", lockCount > 0);
  }

  function focusable(root) {
    return Array.prototype.slice.call(root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) {
      return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement;
    });
  }

  function trapFocus(root) {
    function onKey(e) {
      if (e.key !== "Tab") return;
      var items = focusable(root);
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    root.addEventListener("keydown", onKey);
    return function () { root.removeEventListener("keydown", onKey); };
  }

  var traps = {};

  function openOverlay(id, closeFn, options) {
    options = options || {};
    var existing = overlayStack.filter(function (o) { return o.id === id; })[0];
    if (existing) return;
    overlayStack.push({ id: id, close: closeFn });
    lockScroll(true);
    if (!options.noFocus) {
      var root = document.getElementById(id);
      if (root) traps[id] = trapFocus(root);
    }
  }

  function closeOverlay(id) {
    overlayStack = overlayStack.filter(function (o) {
      if (o.id === id) {
        lockScroll(false);
        if (traps[id]) { traps[id](); delete traps[id]; }
        return false;
      }
      return true;
    });
  }

  function closeTopOverlay() {
    var top = overlayStack[overlayStack.length - 1];
    if (top) top.close();
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeTopOverlay();
  });

  /* -------------------------------------------------------------- WhatsApp */

  function waURL(message) {
    var text = String(message || CFG.whatsappGreeting || "");
    if (text.length > 1800) text = text.slice(0, 1794) + "…";
    return "https://wa.me/" + CFG.whatsappNumber + "?text=" + encodeURIComponent(text);
  }

  function openWhatsApp(message) {
    var url = waURL(message);
    var win = null;
    try { win = window.open(url, "_blank", "noopener"); } catch (err) {}
    return { url: url, opened: !!win };
  }

  function reference() {
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var code = "";
    for (var i = 0; i < 4; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    var now = new Date();
    var stamp = String(now.getFullYear()).slice(-2) +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0");
    return CFG.refPrefix + "-" + stamp + "-" + code;
  }

  function nowLabel() {
    return new Date().toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true
    });
  }

  /* ------------------------------------------------------------- site chrome */

  function initChrome() {
    var nav = document.getElementById("site-nav");
    var menu = document.getElementById("mobile-menu");
    var menuBtn = document.getElementById("menu-toggle");
    var menuTrap = null;
    var menuLastFocus = null;

    function onScroll() {
      if (nav) nav.classList.toggle("is-stuck", window.scrollY > 40);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function openMenu() {
      if (!menu) return;
      menuTrap = null;
      menuLastFocus = document.activeElement;
      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.setAttribute("aria-label", "Close menu");
      openOverlay("mobile-menu", closeMenu, { noFocus: true });
      var panel = menu.querySelector(".menu__panel");
      if (panel) menuTrap = trapFocus(panel);
      var first = menu.querySelector(".menu__link");
      setTimeout(function () { if (first) first.focus({ preventScroll: true }); }, 120);
    }

    function closeMenu() {
      if (!menu) return;
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      closeOverlay("mobile-menu");
      if (menuTrap) { menuTrap(); menuTrap = null; }
      if (menuLastFocus && menuLastFocus.focus) menuLastFocus.focus({ preventScroll: true });
    }

    if (menuBtn && menu) {
      menuBtn.addEventListener("click", function () {
        if (menu.classList.contains("is-open")) closeMenu();
        else openMenu();
      });
      menu.addEventListener("click", function (e) {
        if (e.target.closest("[data-menu-close]")) closeMenu();
        if (e.target.closest(".menu__link") || e.target.closest(".menu__foot .btn")) closeMenu();
      });
    }

    var year = document.querySelectorAll("[data-year]");
    Array.prototype.forEach.call(year, function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------------------------------------------------------- drawer */

  var drawerHTML =
    '<div class="scrim" id="scrim" hidden></div>' +
    '<aside class="drawer" id="stay-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true" hidden>' +
      '<div class="drawer__head">' +
        '<div>' +
          '<p class="eyebrow">Your stay</p>' +
          '<h2 class="drawer__title" id="drawer-title">Stay bag <span class="drawer__count" id="drawer-count">(0)</span></h2>' +
        '</div>' +
        '<button class="icon-btn" type="button" id="drawer-close" aria-label="Close stay bag">' +
          '<i data-lucide="x"></i>' +
        '</button>' +
      '</div>' +
      '<div class="drawer__body" id="drawer-items"></div>' +
      '<div class="drawer__foot" id="drawer-foot">' +
        '<div class="drawer__row"><span>Subtotal</span><span id="drawer-net">৳0</span></div>' +
        '<div class="drawer__row drawer__row--muted" id="drawer-offer-row"><span>Offers applied</span><span id="drawer-discount">৳0</span></div>' +
        '<div class="drawer__row drawer__row--muted"><span>VAT + service</span><span id="drawer-tax">৳0</span></div>' +
        '<div class="drawer__row drawer__row--total"><span>Total</span><span id="drawer-total">৳0</span></div>' +
        '<div class="drawer__row drawer__row--advance"><span>Advance to hold <span class="tip-inline" title="Paid after reception confirms availability">?</span></span><span id="drawer-advance">৳0</span></div>' +
        '<a class="btn btn--solid btn--block" href="/booking" id="drawer-checkout">Continue to booking <i data-lucide="arrow-right"></i></a>' +
        '<p class="drawer__note">Nothing is charged here. Reception confirms availability, then you pay the advance manually.</p>' +
      '</div>' +
    '</aside>' +
    '<a class="wa-bubble" id="wa-bubble" href="#" target="_blank" rel="noopener" aria-label="Check availability on WhatsApp">' +
      '<span class="wa-bubble__ring" aria-hidden="true"></span>' +
      '<span class="wa-bubble__icon" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>' +
      '</span>' +
      '<span class="wa-bubble__tip" id="wa-tip">Check availability</span>' +
    '</a>' +
    '<button class="to-top" id="to-top" type="button" aria-label="Back to top">' +
      '<i data-lucide="arrow-up"></i>' +
    '</button>';

  function mountChrome() {
    if (document.getElementById("stay-drawer")) return;
    var host = document.createElement("div");
    host.className = "chrome";
    host.innerHTML = drawerHTML;
    document.body.appendChild(host);

    var bubble = document.getElementById("wa-bubble");
    if (bubble) bubble.href = waURL(CFG.whatsappGreeting);

    document.getElementById("drawer-close").addEventListener("click", closeDrawer);
    document.getElementById("scrim").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
    document.getElementById("drawer-checkout").addEventListener("click", function () {
      if (!bagEntries.length) {
        toast("Your stay bag is empty. Add a room first.", "info");
        return;
      }
      closeDrawer();
    });

    var top = document.getElementById("to-top");
    top.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    showWaTip();
    renderChrome();
    if (window.lucide) window.lucide.createIcons();
  }

  function showWaTip() {
    var seen = null;
    try { seen = localStorage.getItem(KEY.waTip); } catch (err) {}
    if (seen) return;
    var tip = document.getElementById("wa-tip");
    var bubble = document.getElementById("wa-bubble");
    if (!tip || !bubble) return;
    setTimeout(function () {
      bubble.classList.add("show-tip");
      setTimeout(function () { bubble.classList.remove("show-tip"); }, 5200);
      try { localStorage.setItem(KEY.waTip, "1"); } catch (err) {}
    }, 4000);
  }

  function openDrawer() {
    loadBag();
    var drawer = document.getElementById("stay-drawer");
    var scrim = document.getElementById("scrim");
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.hidden = false;
    scrim.hidden = false;
    renderChrome();
    requestAnimationFrame(function () {
      drawer.classList.add("is-open");
      scrim.classList.add("is-open");
    });
    document.body.classList.add("drawer-open");
    var focusTarget = drawer.querySelector("button, a[href]");
    setTimeout(function () { if (focusTarget) focusTarget.focus({ preventScroll: true }); }, 60);
    if (!drawer._trap) drawer._trap = trapFocus(drawer);
    lockScroll(true);
    drawer.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    var drawer = document.getElementById("stay-drawer");
    var scrim = document.getElementById("scrim");
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove("is-open");
    scrim.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
    drawer.setAttribute("aria-hidden", "true");
    if (drawer._trap) { drawer._trap(); drawer._trap = null; }
    lockScroll(false);
    setTimeout(function () {
      if (!drawer.classList.contains("is-open")) {
        drawer.hidden = true;
        scrim.hidden = true;
      }
    }, 320);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
  }

  /* -------------------------------------------------------------- rendering */

  function drawerRow(entry) {
    var q = entry.quote;
    if (!q) return "";
    var room = q.room;
    var guests = q.adults + " adult" + (q.adults > 1 ? "s" : "") + (q.children ? ", " + q.children + " child" + (q.children > 1 ? "ren" : "") : "");
    return '' +
      '<article class="stay-line">' +
        '<img class="stay-line__img" src="' + esc(room.images[0]) + '" alt="' + esc(room.name) + '" loading="lazy" width="160" height="160"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">' +
        '<div class="stay-line__body">' +
          '<div class="stay-line__top">' +
            '<div>' +
              '<p class="stay-line__type">' + esc(room.type) + '</p>' +
              '<h3 class="stay-line__name">' + esc(room.name) + '</h3>' +
            '</div>' +
            '<button class="stay-line__remove" type="button" data-bag-remove="' + esc(entry.key) + '" aria-label="Remove ' + esc(room.name) + '">' +
              '<i data-lucide="trash-2"></i>' +
            '</button>' +
          '</div>' +
          '<p class="stay-line__meta">' + esc(fmtRange(q.checkIn, q.checkOut, "long")) + " · " + q.nights + " night" + (q.nights > 1 ? "s" : "") + '</p>' +
          '<p class="stay-line__meta">' + esc(guests) + " · " + q.rooms + " room" + (q.rooms > 1 ? "s" : "") + (q.extraBed ? " · extra bed" : "") + '</p>' +
          (q.offer ? '<p class="stay-line__offer"><i data-lucide="sparkles"></i>' + esc(q.offer.title) + " −" + q.offer.discountPercent + '%</p>' : '') +
          '<div class="stay-line__bottom">' +
            '<a class="stay-line__edit" href="/room?id=' + encodeURIComponent(room.id) + '&edit=' + encodeURIComponent(entry.key) + '">Edit stay</a>' +
            '<span class="stay-line__price">' + money(q.total) + '</span>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function emptyDrawer() {
    return '' +
      '<div class="empty empty--drawer">' +
        '<span class="empty__icon"><i data-lucide="bed-double"></i></span>' +
        '<h3 class="empty__title">Your stay bag is empty</h3>' +
        '<p class="empty__text">Choose a room and your dates, and it will wait for you here.</p>' +
        '<a class="btn btn--solid btn--sm" href="/#rooms">Browse rooms</a>' +
      '</div>';
  }

  function renderChrome() {
    var items = document.getElementById("drawer-items");
    if (!items) return;
    var list = bagEntriesWithQuotes();
    var totals = bagTotals();

    items.innerHTML = list.length ? list.map(drawerRow).join("") : emptyDrawer();
    document.getElementById("drawer-count").textContent = "(" + bagCount() + ")";
    document.getElementById("drawer-net").textContent = money(totals.net);
    document.getElementById("drawer-tax").textContent = money(totals.service + totals.vat);
    document.getElementById("drawer-total").textContent = money(totals.total);
    document.getElementById("drawer-advance").textContent = money(totals.advance);
    document.getElementById("drawer-foot").classList.toggle("is-empty", list.length === 0);
    var offerRow = document.getElementById("drawer-offer-row");
    offerRow.hidden = totals.discount === 0;
    document.getElementById("drawer-discount").textContent = "−" + money(totals.discount);

    document.querySelectorAll("[data-bag-count]").forEach(function (el) {
      el.textContent = bagCount();
      el.classList.toggle("is-empty", bagCount() === 0);
      var btn = el.closest("[data-open-drawer]");
      if (btn) btn.setAttribute("aria-label", "Open stay bag, " + bagCount() + " room" + (bagCount() === 1 ? "" : "s"));
    });
    document.querySelectorAll("[data-bag-subtotal]").forEach(function (el) {
      el.textContent = money(totals.total);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  function bumpBag() {
    document.querySelectorAll("[data-bag-count]").forEach(function (el) {
      el.classList.remove("is-bumped");
      void el.offsetWidth;
      el.classList.add("is-bumped");
    });
  }

  function flyToBag(sourceEl) {
    var target = document.querySelector("[data-open-drawer] .bag-btn__icon") || document.querySelector("[data-open-drawer]");
    if (!sourceEl || !target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;
    var from = sourceEl.getBoundingClientRect();
    var to = target.getBoundingClientRect();
    var ghost = document.createElement("span");
    ghost.className = "fly-dot";
    ghost.style.left = from.left + from.width / 2 + "px";
    ghost.style.top = from.top + from.height / 2 + "px";
    document.body.appendChild(ghost);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2);
    var dy = to.top + to.height / 2 - (from.top + from.height / 2);
    requestAnimationFrame(function () {
      ghost.style.transform = "translate(" + dx + "px," + dy + "px) scale(.4)";
      ghost.style.opacity = "0.1";
    });
    setTimeout(function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); }, 720);
  }

  /* ------------------------------------------------------- date range picker */

  function monthGrid(year, month, state) {
    var first = new Date(Date.UTC(year, month, 1));
    var startDay = first.getUTCDay();
    var daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    var cells = [];

    for (var i = 0; i < startDay; i++) cells.push('<span class="cal__cell cal__cell--pad"></span>');

    for (var day = 1; day <= daysInMonth; day++) {
      var date = new Date(Date.UTC(year, month, day));
      var value = iso(date);
      var classes = ["cal__cell", "cal__day"];
      var disabled = false;
      var label = value;

      if (isPast(value) || (state.minDate && value < state.minDate)) {
        classes.push("is-past");
        disabled = true;
      }
      if (state.blocked.indexOf(value) !== -1) {
        classes.push("is-blocked");
        label = value + " — no availability for this night";
      }
      if (value === state.viewStart) classes.push("is-start");
      if (value === state.viewEnd) classes.push("is-end");
      if (state.viewStart && state.viewEnd && value > state.viewStart && value < state.viewEnd) classes.push("is-in-range");

      var prevNightBlocked = state.blocked.indexOf(iso(addDays(value, -1))) !== -1;
      if (prevNightBlocked) classes.push("is-after-blocked");

      cells.push(
        '<button type="button" class="' + classes.join(" ") + '" data-date="' + value + '"' +
        (disabled ? " disabled" : "") +
        ' aria-label="' + esc(label) + '"' +
        (value === state.viewStart || value === state.viewEnd ? ' aria-pressed="true"' : "") +
        '><span>' + day + '</span></button>'
      );
    }
    return cells.join("");
  }

  function createPicker(options) {
    var mount = options.mount;
    if (!mount) return null;
    var months = options.months || 2;
    var minNights = options.minNights || CFG.minNights;
    var maxNights = options.maxNights || CFG.maxNights;
    var blocked = options.blocked || [];
    var selectedIn = options.range ? iso(options.range.checkIn) : null;
    var selectedOut = options.range ? iso(options.range.checkOut) : null;
    var hover = null;
    var today = parseDate(todayISO());
    var viewYear = (selectedIn ? parseDate(selectedIn) : today).getUTCFullYear();
    var viewMonth = (selectedIn ? parseDate(selectedIn) : today).getUTCMonth();

    if (!selectedIn) {
      var now = new Date();
      viewYear = now.getFullYear();
      viewMonth = now.getMonth();
    }

    mount.classList.add("cal");
    mount.setAttribute("role", "group");
    mount.setAttribute("aria-label", "Choose check-in and check-out dates");

    function viewStart() {
      if (!selectedIn) return hover || null;
      if (selectedOut) return selectedIn;
      if (hover && hover > selectedIn) return selectedIn;
      return selectedIn;
    }
    function viewEnd() {
      if (selectedOut) return selectedOut;
      if (selectedIn && hover && hover > selectedIn) return hover;
      return null;
    }

    function render() {
      var state = {
        blocked: blocked,
        viewStart: viewStart(),
        viewEnd: viewEnd(),
        minDate: options.minDate || null
      };
      var heads = "";
      for (var m = 0; m < months; m++) {
        var d = new Date(Date.UTC(viewYear, viewMonth + m, 1));
        heads +=
          '<div class="cal__month">' +
            '<div class="cal__month-head"><span>' + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear() + "</span></div>" +
            '<div class="cal__dow">' + DAYS_SHORT.map(function (day) { return "<span>" + day + "</span>"; }).join("") + "</div>" +
            '<div class="cal__grid">' + monthGrid(d.getUTCFullYear(), d.getUTCMonth(), state) + "</div>" +
          "</div>";
      }

      var prevDisabled = viewYear === new Date().getFullYear() && viewMonth <= new Date().getMonth();
      mount.innerHTML =
        '<div class="cal__top">' +
          '<button type="button" class="cal__nav" data-cal="prev" aria-label="Previous month"' + (prevDisabled ? " disabled" : "") + ">" +
            '<i data-lucide="chevron-left"></i></button>' +
          '<p class="cal__hint">' + (selectedIn && !selectedOut ? "Now choose your check-out" : "Select check-in and check-out") + "</p>" +
          '<button type="button" class="cal__nav" data-cal="next" aria-label="Next month">' +
            '<i data-lucide="chevron-right"></i></button>' +
        "</div>" +
        '<div class="cal__months">' + heads + "</div>" +
        '<div class="cal__foot">' +
          '<span class="cal__legend"><span class="cal__key"></span> Weekday rate</span>' +
          '<span class="cal__legend"><span class="cal__key cal__key--weekend"></span> Weekend rate (' + CFG.weekendNights.join(" & ") + ")</span>" +
        "</div>";

      mount.querySelectorAll("[data-cal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var dir = btn.getAttribute("data-cal") === "next" ? 1 : -1;
          var next = new Date(Date.UTC(viewYear, viewMonth + dir, 1));
          var min = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), 1));
          if (next < min) return;
          viewYear = next.getUTCFullYear();
          viewMonth = next.getUTCMonth();
          render();
        });
      });

      mount.querySelectorAll(".cal__day").forEach(function (btn) {
        btn.addEventListener("click", function () { choose(btn.getAttribute("data-date")); });
        if (!btn.disabled) {
          btn.addEventListener("mouseenter", function () {
            if (selectedIn && !selectedOut) {
              hover = btn.getAttribute("data-date");
              paintPreview();
            }
          });
        }
      });

      if (window.lucide) window.lucide.createIcons();
    }

    function paintPreview() {
      var start = viewStart();
      var end = viewEnd();
      mount.querySelectorAll(".cal__day").forEach(function (btn) {
        var value = btn.getAttribute("data-date");
        btn.classList.toggle("is-in-range", !!(start && end && value > start && value < end));
        btn.classList.toggle("is-start", value === start);
        btn.classList.toggle("is-end", value === end);
      });
    }

    function choose(value) {
      if (isPast(value)) return;
      var isBlocked = blocked.indexOf(value) !== -1;
      var starting = !selectedIn || !!selectedOut;
      if (starting && isBlocked) {
        toast("That night is already taken. Pick another check-in date.", "info");
        return;
      }

      if (!selectedIn || (selectedIn && selectedOut)) {
        selectedIn = value;
        selectedOut = null;
        hover = null;
        render();
        return;
      }

      if (value <= selectedIn) {
        selectedIn = value;
        selectedOut = null;
        hover = null;
        render();
        return;
      }

      var nights = nightsBetween(selectedIn, value);
      if (nights < minNights) {
        toast("Minimum stay here is " + minNights + " night" + (minNights > 1 ? "s" : "") + ".", "info");
        return;
      }
      if (nights > maxNights) {
        toast("For stays longer than " + maxNights + " nights, please message us.", "info");
        return;
      }

      var conflict = nightsList(selectedIn, value).some(function (night) {
        return blocked.indexOf(night) !== -1;
      });
      if (conflict) {
        toast("Those dates include an unavailable night. Try another range.", "error");
        return;
      }

      selectedOut = value;
      hover = null;
      render();
      if (options.onChange) {
        options.onChange({ checkIn: selectedIn, checkOut: selectedOut, nights: nights });
      }
    }

    mount.addEventListener("mouseleave", function () {
      hover = null;
      if (selectedIn && !selectedOut) paintPreview();
    });

    render();

    return {
      getRange: function () {
        return selectedIn && selectedOut ? { checkIn: selectedIn, checkOut: selectedOut } : null;
      },
      setRange: function (range) {
        selectedIn = range ? iso(range.checkIn) : null;
        selectedOut = range ? iso(range.checkOut) : null;
        hover = null;
        if (selectedIn) {
          var d = parseDate(selectedIn);
          viewYear = d.getUTCFullYear();
          viewMonth = d.getUTCMonth();
        }
        render();
      },
      setBlocked: function (list) {
        blocked = list || [];
        render();
      },
      refresh: render,
      mount: mount
    };
  }

  /* ------------------------------------------------------------ global wiring */

  function init() {
    loadBag();
    mountChrome();
    initChrome();
    applyTheme(currentTheme(), false);

    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-theme-toggle]")) {
        e.preventDefault();
        toggleTheme();
        return;
      }
      if (e.target.closest("[data-open-drawer]")) {
        e.preventDefault();
        openDrawer();
        return;
      }
      var removeBtn = e.target.closest("[data-bag-remove]");
      if (removeBtn) {
        var key = removeBtn.getAttribute("data-bag-remove");
        removeFromBag(key);
        toast("Removed from your stay bag", "info");
        return;
      }
    });

    var toTop = document.getElementById("to-top");
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (toTop) toTop.classList.toggle("is-visible", window.scrollY > 700);
        document.body.classList.toggle("scrolled", window.scrollY > 24);
        ticking = false;
      });
    }, { passive: true });

    window.addEventListener("storage", function (e) {
      if (e.key === storageKey()) loadBag();
      if (e.key === KEY.theme) applyTheme(e.newValue === "dark" ? "dark" : "light", false);
    });
  }

  var Store = {
    cfg: CFG,
    esc: esc,
    money: money,
    read: read,
    write: write,
    parseDate: parseDate,
    iso: iso,
    todayISO: todayISO,
    addDays: addDays,
    nightsBetween: nightsBetween,
    nightsList: nightsList,
    fmtDate: fmtDate,
    fmtRange: fmtRange,
    dayName: dayName,
    isWeekendNight: isWeekendNight,
    isPast: isPast,
    rooms: rooms,
    findRoom: findRoom,
    offers: offers,
    bestOffer: bestOffer,
    quote: quote,
    quoteEntry: quoteEntry,
    validateStay: validateStay,
    stayRules: stayRules,
    bag: {
      add: addToBag,
      update: updateBag,
      remove: removeFromBag,
      clear: clearBag,
      entries: bagEntriesWithQuotes,
      raw: function () { return bagEntries.slice(); },
      count: bagCount,
      totals: bagTotals,
      refresh: function () { loadBag(); renderChrome(); }
    },
    guest: {
      read: guest,
      save: saveGuest,
      clear: clearGuest,
      contacts: contacts,
      saveContact: saveContact,
      removeContact: removeContact,
      clearContacts: clearContacts
    },
    history: history,
    addHistory: addHistory,
    viewed: viewed,
    markViewed: markViewed,
    toast: toast,
    theme: {
      get: currentTheme,
      set: applyTheme,
      toggle: toggleTheme
    },
    overlay: {
      open: openOverlay,
      close: closeOverlay,
      lock: lockScroll,
      trap: trapFocus
    },
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    bumpBag: bumpBag,
    flyToBag: flyToBag,
    waURL: waURL,
    openWhatsApp: openWhatsApp,
    reference: reference,
    nowLabel: nowLabel,
    createPicker: createPicker,
    onChange: function (fn) { listeners.push(fn); },
    render: renderChrome
  };

  window.Store = Store;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
