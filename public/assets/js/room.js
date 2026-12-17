/* ==========================================================================
   AURORA BAY — ROOM PAGE
   Reads ?id=... and renders the room, its gallery and the booking card with a
   live date-range picker, capacity rules and a full price breakdown.
   ========================================================================== */

(function () {
  "use strict";

  var S = window.Store;
  var H = window.HOTEL;
  var CFG = window.CONFIG;
  var esc = S.esc;
  var money = S.money;
  var params = new URLSearchParams(window.location.search);
  var room = S.findRoom(params.get("id"));
  var els = {};
  var picker = null;
  var lbx = { index: 0, root: null };

  var state = {
    adults: CFG.defaultAdults,
    children: CFG.defaultChildren,
    rooms: 1,
    extraBed: false,
    range: null,
    editKey: null
  };

  if (!room) {
    showMissing();
    return;
  }

  S.markViewed(room.id);

  var minNights = Math.max(CFG.minNights, room.minNights || 1);
  var maxAdults = function () { return room.maxAdults * state.rooms + (state.extraBed ? state.rooms : 0); };
  var maxChildren = function () { return room.maxChildren * state.rooms; };

  /* ------------------------------------------------------------ static render */

  function renderMeta() {
    document.title = room.name + " — " + room.type + " in Cox's Bazar | Aurora Bay Resort";
    var desc = room.description.slice(0, 155);
    setMeta("name", "description", desc);
    setMeta("property", "og:title", room.name + " — Aurora Bay Resort");
    setMeta("property", "og:description", desc);
    setMeta("property", "og:image", room.images[0]);
    setMeta("name", "twitter:title", room.name + " — Aurora Bay Resort");
    setMeta("name", "twitter:description", desc);
    setMeta("name", "twitter:image", room.images[0]);
    var crumb = document.getElementById("crumb-name");
    if (crumb) crumb.textContent = room.name;
  }

  function setMeta(attr, key, value) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", value);
  }

  function renderRoom() {
    els.title.textContent = room.name;
    els.tagline.textContent = room.tagline;
    els.description.textContent = room.description;
    els.from.textContent = money(room.rate.weekday);
    els.fromNote.textContent = "weekday night · weekend " + money(room.rate.weekend) + " · VAT & service extra";

    els.specs.innerHTML = [
      { icon: "maximize", label: "Size", value: room.size },
      { icon: "bed-double", label: "Bed", value: room.bed },
      { icon: "users", label: "Sleeps", value: room.maxAdults + " adults · " + room.maxChildren + " children" },
      { icon: "waves", label: "View", value: room.view + " view" }
    ].map(function (s) {
      return '<div class="spec-strip__item"><span>' + esc(s.label) + "</span><strong>" + esc(s.value) + "</strong></div>";
    }).join("");

    els.amenities.innerHTML = room.amenities.map(function (a) {
      return '<li><i data-lucide="check"></i>' + esc(a) + "</li>";
    }).join("");

    els.gallery.innerHTML = room.images.map(function (src, i) {
      return '<button class="room-hero__shot' + (i === 0 ? " room-hero__shot--main" : "") + '" type="button" data-photo="' + i + '" aria-label="Open photo ' + (i + 1) + " of " + room.images.length + '">' +
        '<img src="' + esc(src) + '" alt="' + esc(room.name) + " — photograph " + (i + 1) + '" width="1400" height="1000" loading="' + (i === 0 ? "eager" : "lazy") + '"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">' +
        '<span class="tile__zoom"><i data-lucide="maximize-2"></i></span>' +
        (i === 0 ? '<span class="room-hero__all"><i data-lucide="images"></i> All ' + room.images.length + " photos</span>" : "") +
      "</button>";
    }).join("");

    els.extraBedPrice.textContent = money(room.extraBed);
    renderRecent();
    renderRelated();
  }

  function renderRecent() {
    var ids = S.viewed().filter(function (id) { return id !== room.id; });
    if (!ids.length) return;
    els.recentBlock.hidden = false;
    els.recentRail.innerHTML = ids.map(function (id) {
      var r = S.findRoom(id);
      if (!r) return "";
      return '<a class="recent-card" href="/room?id=' + encodeURIComponent(r.id) + '">' +
        '<img src="' + esc(r.images[0]) + '" alt="' + esc(r.name) + '" width="320" height="240" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">' +
        "<span>" + esc(r.name) + "</span><small>" + money(r.rate.weekday) + " / night</small></a>";
    }).join("");
  }

  function renderRelated() {
    var list = H.rooms.filter(function (r) { return r.id !== room.id; })
      .sort(function (a, b) {
        var sameA = a.view === room.view ? 0 : 1;
        var sameB = b.view === room.view ? 0 : 1;
        return sameA - sameB || Math.abs(a.rate.weekday - room.rate.weekday) - Math.abs(b.rate.weekday - room.rate.weekday);
      })
      .slice(0, 4);

    els.relatedRail.innerHTML = list.map(function (r) {
      return '<a class="recent-card" href="/room?id=' + encodeURIComponent(r.id) + '">' +
        '<img src="' + esc(r.images[0]) + '" alt="' + esc(r.name) + '" width="320" height="240" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">' +
        "<span>" + esc(r.name) + "</span><small>" + esc(r.type) + " · from " + money(r.rate.weekday) + "</small></a>";
    }).join("");
  }

  /* ------------------------------------------------------------ booking card */

  function readParams() {
    var ci = params.get("checkin");
    var co = params.get("checkout");
    var adults = parseInt(params.get("adults"), 10);
    var children = parseInt(params.get("children"), 10);
    var rooms = parseInt(params.get("rooms"), 10);
    var extraBed = params.get("extraBed") === "1";

    if (ci && co && S.nightsBetween(ci, co) > 0) {
      state.range = { checkIn: ci, checkOut: co };
    }

    var edit = params.get("edit");
    if (edit) {
      var existing = S.bag.raw().filter(function (e) { return e.key === edit; })[0];
      if (existing && existing.roomId === room.id) {
        state.editKey = existing.key;
        state.range = { checkIn: existing.checkIn, checkOut: existing.checkOut };
        state.adults = existing.adults;
        state.children = existing.children;
        state.rooms = existing.rooms;
        state.extraBed = existing.extraBed;
      }
    }

    if (adults) state.adults = adults;
    if (children || children === 0) state.children = children;
    if (rooms) state.rooms = Math.min(CFG.maxRoomsPerBooking, rooms);
    if (extraBed) state.extraBed = true;

    state.adults = Math.min(Math.max(1, state.adults), maxAdults());
    state.children = Math.min(Math.max(0, state.children), maxChildren());
  }

  function currentQuote() {
    if (!state.range) return null;
    return S.quote(room.id, {
      checkIn: state.range.checkIn,
      checkOut: state.range.checkOut,
      adults: state.adults,
      children: state.children,
      rooms: state.rooms,
      extraBed: state.extraBed
    });
  }

  function renderBreakdown() {
    var q = currentQuote();
    var label = document.getElementById("stay-label");

    if (!state.range) {
      label.textContent = "Choose dates";
      els.breakdown.innerHTML =
        '<p class="breakdown__empty">Pick your check-in and check-out dates to see the exact total. Weekday rate ' +
        money(room.rate.weekday) + " · weekend " + money(room.rate.weekend) + " per night.</p>";
      els.addBtn.disabled = true;
      els.requestBtn.disabled = true;
      updateSticky(null);
      return;
    }

    label.textContent = q.nights + " night" + (q.nights > 1 ? "s" : "");
    els.addBtn.disabled = false;
    els.requestBtn.disabled = false;

    var rows = [];
    if (q.weekdayNights) {
      rows.push(row(
        q.weekdayNights + " weekday night" + (q.weekdayNights > 1 ? "s" : "") + (q.rooms > 1 ? " × " + q.rooms + " rooms" : ""),
        money(q.weekdayTotal)
      ));
    }
    if (q.weekendNights) {
      rows.push(row(
        q.weekendNights + " weekend night" + (q.weekendNights > 1 ? "s" : "") + (q.rooms > 1 ? " × " + q.rooms + " rooms" : ""),
        money(q.weekendTotal)
      ));
    }
    if (q.extraBedTotal) {
      rows.push(row("Extra bed · " + q.nights + " night" + (q.nights > 1 ? "s" : ""), money(q.extraBedTotal)));
    }
    if (q.discount) {
      rows.push(row("Offer · " + esc(q.offer.title) + " −" + q.offer.discountPercent + "%", "−" + money(q.discount), "offer"));
    }
    rows.push(row("Service charge " + CFG.serviceChargePercent + "%", money(q.service)));
    rows.push(row("VAT " + CFG.vatPercent + "%", money(q.vat)));
    rows.push(row("Total for " + q.nights + " night" + (q.nights > 1 ? "s" : ""), money(q.total), "total"));
    rows.push(row("Advance " + CFG.advancePercent + "% to hold", money(q.advance), "advance"));
    rows.push(row("Balance at the desk", money(q.balance), "advance"));

    var offerNote = q.offer
      ? '<p class="book-card__fine" style="text-align:left;margin-top:4px">' + esc(q.offer.title) + " applied automatically · code " + esc(q.offer.code) + "</p>"
      : "";

    els.breakdown.innerHTML = rows.join("") + offerNote;
    els.error.hidden = true;
    updateSticky(q);
    if (window.lucide) window.lucide.createIcons();
  }

  function row(label, value, kind) {
    var cls = "breakdown__row";
    if (kind === "total") cls += " breakdown__row--total";
    if (kind === "advance") cls += " breakdown__row--advance";
    if (kind === "offer") cls += " breakdown__row--offer";
    return '<div class="' + cls + '"><span>' + label + "</span><span>" + value + "</span></div>";
  }

  function renderSteppers() {
    document.querySelectorAll("[data-stepper]").forEach(function (wrap) {
      var kind = wrap.getAttribute("data-stepper");
      var value = $("[data-value]", wrap);
      if (value) value.textContent = state[kind];
      var dec = wrap.querySelector('[data-step="-1"]');
      var inc = wrap.querySelector('[data-step="1"]');
      var min = kind === "adults" ? 1 : kind === "rooms" ? 1 : 0;
      var max = kind === "adults" ? maxAdults() : kind === "children" ? maxChildren() : CFG.maxRoomsPerBooking;
      if (dec) dec.disabled = state[kind] <= min;
      if (inc) inc.disabled = state[kind] >= max;
    });
    els.extraBed.checked = state.extraBed;
  }

  function capacityMessage() {
    var msg = room.maxAdults + " adult" + (room.maxAdults > 1 ? "s" : "") +
      (room.maxChildren ? " and " + room.maxChildren + " child" + (room.maxChildren > 1 ? "ren" : "") : "") +
      " per room";
    els.pickerError.textContent = "This room sleeps " + msg + (state.extraBed ? ", plus one extra bed" : "") + ".";
    els.pickerError.hidden = false;
  }

  function updateState(patch) {
    var prevRooms = state.rooms;
    Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });

    if (state.adults > maxAdults()) state.adults = maxAdults();
    if (state.children > maxChildren()) state.children = maxChildren();
    if (state.adults < 1) state.adults = 1;

    renderSteppers();
    renderBreakdown();

    if (state.range) {
      var check = S.validateStay(room.id, {
        checkIn: state.range.checkIn,
        checkOut: state.range.checkOut,
        adults: state.adults,
        children: state.children,
        rooms: state.rooms,
        extraBed: state.extraBed
      });
      if (!check.ok) {
        els.pickerError.textContent = check.reason;
        els.pickerError.hidden = false;
      } else {
        els.pickerError.hidden = true;
      }
    } else if (prevRooms !== state.rooms) {
      els.pickerError.hidden = true;
    }
  }

  function buildPicker() {
    picker = S.createPicker({
      mount: els.cal,
      months: 1,
      minNights: minNights,
      maxNights: CFG.maxNights,
      blocked: room.blockedDates,
      range: state.range,
      onChange: function (range) {
        var check = S.validateStay(room.id, {
          checkIn: range.checkIn,
          checkOut: range.checkOut,
          adults: state.adults,
          children: state.children,
          rooms: state.rooms,
          extraBed: state.extraBed
        });
        if (!check.ok) {
          S.toast(check.reason, "error");
          els.pickerError.textContent = check.reason;
          els.pickerError.hidden = false;
          return;
        }
        els.pickerError.hidden = true;
        state.range = range;
        renderBreakdown();
        S.toast(S.fmtRange(range.checkIn, range.checkOut, "long") + " · " + range.nights + " nights", "info");
      }
    });
  }

  /* ------------------------------------------------------------ add / request */

  function collect() {
    if (!state.range) {
      els.pickerError.textContent = "Choose your check-in and check-out dates first.";
      els.pickerError.hidden = false;
      els.cal.scrollIntoView({ behavior: "smooth", block: "center" });
      return null;
    }
    var payload = {
      roomId: room.id,
      checkIn: state.range.checkIn,
      checkOut: state.range.checkOut,
      adults: state.adults,
      children: state.children,
      rooms: state.rooms,
      extraBed: state.extraBed
    };
    var check = S.validateStay(room.id, payload);
    if (!check.ok) {
      els.pickerError.textContent = check.reason;
      els.pickerError.hidden = false;
      S.toast(check.reason, "error");
      return null;
    }
    return payload;
  }

  function addToBag(evt) {
    var payload = collect();
    if (!payload) return null;

    if (state.editKey) S.bag.remove(state.editKey);
    var result = S.bag.add(payload);
    if (!result.ok) {
      S.toast(result.reason || "Could not add this stay.", "error");
      return null;
    }

    state.editKey = result.entry.key;
    S.bumpBag();
    if (evt && evt.currentTarget) S.flyToBag(evt.currentTarget);

    var btn = els.addBtn;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent.trim();
    btn.classList.add("is-added");
    btn.innerHTML = '<i data-lucide="check"></i> Added to bag';
    btn.disabled = true;
    if (window.lucide) window.lucide.createIcons();
    clearTimeout(btn._addedTimer);
    btn._addedTimer = setTimeout(function () {
      btn.classList.remove("is-added");
      btn.innerHTML = btn.dataset.label;
      btn.disabled = false;
      if (window.lucide) window.lucide.createIcons();
    }, 1800);

    S.toast(result.updated ? "Stay updated in your bag" : room.name + " added to your stay bag");
    return result.entry;
  }

  function requestWhatsApp() {
    var payload = collect();
    if (!payload) return;
    if (state.editKey) S.bag.remove(state.editKey);
    var result = S.bag.add(payload);
    if (!result.ok) {
      S.toast(result.reason || "Could not add this stay.", "error");
      return;
    }
    S.toast("Stay saved — add your details to send it", "info");
    setTimeout(function () { window.location.href = "/booking"; }, 260);
  }

  /* ------------------------------------------------------------ lightbox */

  function buildLightbox() {
    var root = document.createElement("div");
    root.className = "lbx";
    root.id = "room-lightbox";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", room.name + " photos");
    root.innerHTML =
      '<button class="lbx__close" type="button" data-lbx-close aria-label="Close photo viewer"><i data-lucide="x"></i></button>' +
      '<button class="lbx__nav lbx__nav--prev" type="button" data-lbx-prev aria-label="Previous photo"><i data-lucide="arrow-left"></i></button>' +
      '<button class="lbx__nav lbx__nav--next" type="button" data-lbx-next aria-label="Next photo"><i data-lucide="arrow-right"></i></button>' +
      '<figure class="lbx__figure"><img class="lbx__img" alt="" data-lbx-img>' +
      '<figcaption class="lbx__caption" data-lbx-caption></figcaption>' +
      '<span class="lbx__count" data-lbx-count></span></figure>';
    document.body.appendChild(root);
    return root;
  }

  function showPhoto(index) {
    if (!lbx.root) lbx.root = buildLightbox();
    var total = room.images.length;
    lbx.index = (index + total) % total;
    var img = $("[data-lbx-img]", lbx.root);
    img.src = room.images[lbx.index];
    img.alt = room.name + " — photograph " + (lbx.index + 1);
    img.onerror = function () { img.src = "/assets/img/fallback-room.svg"; };
    $("[data-lbx-caption]", lbx.root).textContent = room.name + " · " + room.type;
    $("[data-lbx-count]", lbx.root).textContent = (lbx.index + 1) + " / " + total;
    lbx.root.hidden = false;
    S.overlay.open("room-lightbox", closePhoto);
    var close = $("[data-lbx-close]", lbx.root);
    setTimeout(function () { if (close) close.focus({ preventScroll: true }); }, 40);
    if (window.lucide) window.lucide.createIcons();
  }

  function closePhoto() {
    if (!lbx.root) return;
    lbx.root.hidden = true;
    S.overlay.close("room-lightbox");
  }

  /* ------------------------------------------------------------ sticky bar */

  function updateSticky(quote) {
    var bar = document.getElementById("sticky-bar");
    if (!bar) return;
    bar.hidden = false;
    var q = quote || currentQuote();
    if (q) {
      document.getElementById("sticky-label").textContent = q.nights + " nights · total";
      document.getElementById("sticky-price").textContent = money(q.total);
    } else {
      document.getElementById("sticky-label").textContent = "From, per night";
      document.getElementById("sticky-price").textContent = money(room.rate.weekday);
    }
  }

  /* ------------------------------------------------------------ wiring */

  function cache() {
    els = {
      title: document.getElementById("room-title"),
      tagline: document.getElementById("room-tagline"),
      description: document.getElementById("room-description"),
      from: document.getElementById("room-from"),
      fromNote: document.getElementById("room-from-note"),
      gallery: document.getElementById("room-gallery"),
      specs: document.getElementById("room-specs"),
      amenities: document.getElementById("room-amenities"),
      cal: document.getElementById("room-cal"),
      breakdown: document.getElementById("breakdown"),
      error: document.getElementById("picker-error"),
      addBtn: document.getElementById("add-bag"),
      requestBtn: document.getElementById("request-wa"),
      extraBed: document.getElementById("extra-bed"),
      extraBedPrice: document.getElementById("extra-bed-price"),
      recentBlock: document.getElementById("recent-block"),
      recentRail: document.getElementById("recent-rail"),
      relatedRail: document.getElementById("related-rail")
    };
  }

  function bind() {
    document.querySelectorAll("[data-stepper]").forEach(function (wrap) {
      wrap.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-step]");
        if (!btn) return;
        var kind = wrap.getAttribute("data-stepper");
        var delta = Number(btn.getAttribute("data-step"));
        if (kind === "rooms") {
          var next = Math.min(CFG.maxRoomsPerBooking, Math.max(1, state.rooms + delta));
          updateState({ rooms: next });
        } else if (kind === "adults") {
          updateState({ adults: Math.min(maxAdults(), Math.max(1, state.adults + delta)) });
        } else {
          updateState({ children: Math.min(maxChildren(), Math.max(0, state.children + delta)) });
        }
      });
    });

    els.extraBed.addEventListener("change", function () {
      updateState({ extraBed: els.extraBed.checked });
    });

    els.addBtn.addEventListener("click", addToBag);
    els.requestBtn.addEventListener("click", requestWhatsApp);

    els.gallery.addEventListener("click", function (e) {
      var photo = e.target.closest("[data-photo]");
      if (!photo) return;
      showPhoto(Number(photo.getAttribute("data-photo")));
    });

    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-lbx-close]")) closePhoto();
      if (e.target.closest("[data-lbx-prev]")) showPhoto(lbx.index - 1);
      if (e.target.closest("[data-lbx-next]")) showPhoto(lbx.index + 1);
    });

    document.addEventListener("keydown", function (e) {
      if (!lbx.root || lbx.root.hidden) return;
      if (e.key === "ArrowRight") showPhoto(lbx.index + 1);
      if (e.key === "ArrowLeft") showPhoto(lbx.index - 1);
    });

    var touchStart = null;
    document.addEventListener("touchstart", function (e) {
      if (!lbx.root || lbx.root.hidden) return;
      touchStart = e.touches[0].clientX;
    }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (!lbx.root || lbx.root.hidden || touchStart === null) return;
      var delta = e.changedTouches[0].clientX - touchStart;
      if (Math.abs(delta) > 50) showPhoto(lbx.index + (delta < 0 ? 1 : -1));
      touchStart = null;
    }, { passive: true });

    var sticky = document.getElementById("sticky-go");
    if (sticky) {
      sticky.addEventListener("click", function () {
        var card = document.getElementById("book-card");
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(function () {
            var day = els.cal.querySelector(".cal__day:not(:disabled)");
            if (day) day.focus({ preventScroll: true });
          }, 420);
        }
      });
    }
  }

  function init() {
    cache();
    renderMeta();
    renderRoom();
    readParams();
    renderSteppers();
    buildPicker();
    renderBreakdown();
    bind();
    updateSticky(null);
    var year = document.querySelector("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
    if (window.lucide) window.lucide.createIcons();
  }

  function showMissing() {
    var view = document.getElementById("room-view");
    var missing = document.getElementById("room-missing");
    var bar = document.getElementById("sticky-bar");
    if (view) view.hidden = true;
    if (bar) bar.hidden = true;
    if (missing) missing.hidden = false;
    document.title = "Room not found — Aurora Bay Resort";
    if (window.lucide) window.lucide.createIcons();
  }

  function $(sel, root) { return (root || document).querySelector(sel); }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
