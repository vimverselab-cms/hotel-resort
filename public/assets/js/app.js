/* ==========================================================================
   AURORA BAY — LANDING PAGE UI
   Renders rooms, amenities, dining, experiences, offers, gallery, reviews and
   the FAQ from HOTEL; wires the hero booking bar, filters, sliders and 3D.
   ========================================================================== */

(function () {
  "use strict";

  var S = window.Store;
  var H = window.HOTEL;
  var CFG = window.CONFIG;
  var esc = S.esc;
  var money = S.money;

  var state = {
    guests: "any",
    view: "any",
    price: "any",
    sort: "recommended",
    expanded: false,
    range: null,
    adults: CFG.defaultAdults,
    children: CFG.defaultChildren,
    rooms: 1
  };

  var els = {};
  var picker = null;
  var reviewIndex = 0;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function roomCapacity(room) {
    return room.maxAdults + room.maxChildren;
  }

  function withRangeLinks(roomId) {
    var base = "/room?id=" + encodeURIComponent(roomId);
    if (state.range) {
      base += "&checkin=" + state.range.checkIn + "&checkout=" + state.range.checkOut +
        "&adults=" + state.adults + "&children=" + state.children;
    }
    return base;
  }

  /* ------------------------------------------------------------ room cards */

  function sliderHTML(room) {
    return '' +
      '<div class="room-slider" data-slider>' +
        room.images.map(function (src, i) {
          return '<img class="room-slider__img' + (i === 0 ? " is-active" : "") + '" src="' + esc(src) + '" alt="' + esc(room.name) + " photo " + (i + 1) + '"' +
            ' width="1400" height="1000" loading="lazy" data-slide-img="' + i + '"' +
            ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">';
        }).join("") +
        '<button class="room-slider__nav room-slider__nav--prev" type="button" data-slide="-1" aria-label="Previous photo of ' + esc(room.name) + '"><i data-lucide="chevron-left"></i></button>' +
        '<button class="room-slider__nav room-slider__nav--next" type="button" data-slide="1" aria-label="Next photo of ' + esc(room.name) + '"><i data-lucide="chevron-right"></i></button>' +
        '<div class="room-slider__dots" aria-hidden="true">' +
          room.images.map(function (_, i) {
            return '<span class="room-slider__dot' + (i === 0 ? " is-active" : "") + '" data-dot="' + i + '"></span>';
          }).join("") +
        '</div>' +
        '<span class="room-slider__count"><span data-slide-index>1</span> / ' + room.images.length + '</span>' +
        (room.badge ? '<span class="room-card__badge badge badge--glass">' + esc(room.badge) + '</span>' : "") +
      '</div>';
  }

  function priceHTML(room) {
    var offer = state.range ? S.bestOffer(room.id, state.range.checkIn, state.range.checkOut) : null;
    if (state.range) {
      var q = S.quote(room.id, {
        checkIn: state.range.checkIn,
        checkOut: state.range.checkOut,
        adults: state.adults,
        children: state.children,
        rooms: state.rooms
      });
      return '<p class="price"><span class="price__label">Total · ' + q.nights + ' night' + (q.nights > 1 ? "s" : "") + (q.offer ? " · " + esc(q.offer.title) : "") + '</span>' +
        "<strong>" + money(q.total) + "</strong>" +
        '<span class="price__unit">' + esc(S.fmtRange(q.checkIn, q.checkOut)) + " · incl. taxes</span></p>";
    }
    if (offer) {
      /* the offer badge is rendered next to the room type in roomCard() */
    }
    return '<p class="price"><span class="price__label">From</span><strong>' + money(room.rate.weekday) + "</strong>" +
      '<span class="price__unit">weekday / night · weekend ' + money(room.rate.weekend) + "</span></p>";
  }

  function roomCard(room) {
    var offer = state.range ? S.bestOffer(room.id, state.range.checkIn, state.range.checkOut) : null;
    var badge = offer
      ? '<span class="badge badge--brass">' + esc(offer.title) + " −" + offer.discountPercent + "%</span>"
      : "";
    return '' +
      '<article class="room-card" data-room="' + esc(room.id) + '">' +
        '<div class="room-card__media">' + sliderHTML(room) + "</div>" +
        '<div class="room-card__body">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">' +
            '<p class="room-card__type">' + esc(room.type) + " · " + esc(room.view) + " view</p>" +
            badge +
          "</div>" +
          '<h3 class="room-card__name"><a href="' + withRangeLinks(room.id) + '">' + esc(room.name) + "</a></h3>" +
          '<p class="room-card__tagline">' + esc(room.tagline) + "</p>" +
          '<ul class="specs">' +
            '<li><i data-lucide="maximize"></i>' + esc(room.size) + "</li>" +
            '<li><i data-lucide="bed-double"></i>' + esc(room.bed) + "</li>" +
            '<li><i data-lucide="users"></i>' + room.maxAdults + " adults · " + room.maxChildren + " children</li>" +
            '<li><i data-lucide="waves"></i>' + esc(room.view) + " view</li>" +
          "</ul>" +
          '<div class="room-card__perks">' +
            (room.breakfastIncluded ? '<span class="badge">Breakfast included</span>' : "") +
            '<span class="badge">Extra bed ' + money(room.extraBed) + "</span>" +
            (room.minNights ? '<span class="badge">Min ' + room.minNights + " nights</span>" : "") +
          "</div>" +
          '<div class="room-card__foot">' +
            priceHTML(room) +
            '<div class="room-card__cta">' +
              '<a class="btn btn--outline btn--sm" href="' + withRangeLinks(room.id) + '">View room</a>' +
              '<a class="btn btn--solid btn--sm" href="' + withRangeLinks(room.id) + '">Check dates</a>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<span class="tilt-glare" aria-hidden="true"></span>' +
      "</article>";
  }

  function filtersActive() {
    return state.guests !== "any" || state.view !== "any" || state.price !== "any" || state.sort !== "recommended";
  }

  function filteredRooms() {
    var list = H.rooms.slice();

    if (state.guests !== "any") {
      var needed = parseInt(state.guests, 10);
      if (needed === 5) list = list.filter(function (r) { return roomCapacity(r) >= 5; });
      else list = list.filter(function (r) { return roomCapacity(r) >= needed; });
    }

    if (state.view !== "any") {
      list = list.filter(function (r) { return r.view === state.view; });
    }

    if (state.price !== "any") {
      list = list.filter(function (r) {
        if (state.price === "under10") return r.rate.weekday < 10000;
        if (state.price === "10to25") return r.rate.weekday >= 10000 && r.rate.weekday <= 25000;
        return r.rate.weekday > 25000;
      });
    }

    if (state.sort === "low") list.sort(function (a, b) { return a.rate.weekday - b.rate.weekday; });
    if (state.sort === "high") list.sort(function (a, b) { return b.rate.weekday - a.rate.weekday; });
    if (state.sort === "recommended") {
      list.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    }

    return list;
  }

  function renderRooms() {
    var list = filteredRooms();
    var limit = filtersActive() || state.expanded ? H.rooms.length : 4;
    var visible = list.slice(0, limit);

    els.roomList.innerHTML = visible.map(roomCard).join("");
    els.roomEmpty.hidden = list.length > 0;
    els.roomList.style.display = list.length ? "" : "none";

    els.count.textContent = list.length
      ? "Showing " + visible.length + " of " + list.length + " room" + (list.length > 1 ? "s" : "")
      : "No matches";
    els.reset.hidden = !filtersActive();
    els.more.hidden = filtersActive() || state.expanded || list.length <= 4;
    els.more.textContent = "Show all eight rooms";

    if (window.lucide) window.lucide.createIcons();
    observeFade(els.roomList);
  }

  /* ------------------------------------------------------------ other sections */

  function renderStats() {
    els.stats.innerHTML = H.stats.map(function (s) {
      return '<div class="stat"><div class="stat__value">' + esc(s.value) + "</div>" +
        '<div class="stat__label">' + esc(s.label) + "</div>" +
        (s.sub ? '<span class="stat__sub">' + esc(s.sub) + "</span>" : "") + "</div>";
    }).join("");
  }

  function renderAmenities() {
    els.amenities.innerHTML = H.amenities.map(function (a) {
      return '<article class="amenity"><span class="amenity__icon"><i data-lucide="' + esc(a.icon) + '"></i></span>' +
        "<h3>" + esc(a.title) + "</h3><p>" + esc(a.text) + "</p></article>";
    }).join("");
  }

  function renderDining() {
    els.dining.innerHTML = H.dining.map(function (v) {
      return '' +
        '<article class="venue" tabindex="0" data-venue aria-label="' + esc(v.name) + ' menu">' +
          '<div class="venue__inner">' +
            '<div class="venue__face venue__face--front">' +
              '<img src="' + esc(v.image) + '" alt="' + esc(v.alt) + '" width="1200" height="900" loading="lazy"' +
                ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-gallery.svg\'">' +
              '<div class="venue__caption">' +
                '<p class="eyebrow">' + esc(v.cuisine) + "</p>" +
                "<h3>" + esc(v.name) + "</h3>" +
                "<p>" + esc(v.hours) + "</p>" +
                '<span class="venue__flip">See tonight\'s menu <i data-lucide="corner-up-right"></i></span>' +
              "</div>" +
            "</div>" +
            '<div class="venue__face venue__face--back">' +
              "<h3>" + esc(v.name) + "</h3>" +
              '<p class="tiny">' + esc(v.cuisine) + " · " + esc(v.hours) + "</p>" +
              '<ul class="menu-list">' +
                v.menu.map(function (m) {
                  return '<li><span class="menu-list__row"><span>' + esc(m.name) + "</span><span>" + money(m.price) + "</span></span></li>";
                }).join("") +
              "</ul>" +
              '<p class="venue__note">' + esc(v.note) + "</p>" +
              '<button class="venue__back-btn" type="button" data-venue-close><i data-lucide="rotate-ccw"></i> Back to the room</button>' +
            "</div>" +
          "</div>" +
        "</article>";
    }).join("");
  }

  function renderExperiences() {
    els.xp.innerHTML = H.experiences.map(function (x) {
      return '<article class="xp-card">' +
        '<img src="' + esc(x.image) + '" alt="' + esc(x.alt) + '" width="900" height="1100" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-gallery.svg\'">' +
        '<div class="xp-card__body"><p class="xp-card__meta">' + esc(x.meta) + "</p>" +
        "<h3>" + esc(x.title) + "</h3><p>" + esc(x.text) + "</p></div></article>";
    }).join("");
  }

  function countdownHTML(until, mini) {
    return '<div class="countdown' + (mini ? " countdown--mini" : "") + '" data-countdown="' + esc(until) + 'T23:59:59" aria-label="Offer ends ' + esc(S.fmtDate(until, "long")) + '">' +
      '<div class="countdown__unit"><strong data-cd="days">0</strong><span>Days</span></div>' +
      '<div class="countdown__unit"><strong data-cd="hours">0</strong><span>Hrs</span></div>' +
      '<div class="countdown__unit"><strong data-cd="mins">0</strong><span>Min</span></div>' +
      '<div class="countdown__unit"><strong data-cd="secs">0</strong><span>Sec</span></div>' +
      "</div>";
  }

  function offerLink(offer) {
    var text = "Hi Aurora Bay, I would like to claim the " + offer.title + " offer (" + offer.discountPercent +
      "% off, code " + offer.code + "). Please check availability for my dates.";
    return S.waURL(text);
  }

  function renderOffers() {
    var feature = H.offers[0];
    els.offerFeature.innerHTML = '' +
      '<article class="offer offer--feature">' +
        '<div class="offer__top"><div><p class="eyebrow">' + esc(feature.subtitle) + "</p>" +
          '<h3 style="margin-top:8px">' + esc(feature.title) + "</h3></div>" +
          '<span class="offer__pct">' + feature.discountPercent + "<sup>%</sup><small style='display:block;font-family:var(--font-sans);font-size:9px;letter-spacing:.18em;color:var(--deep-muted);text-align:right'>OFF</small></span>" +
        "</div>" +
        "<p>" + esc(feature.description) + "</p>" +
        countdownHTML(feature.validTo) +
        '<p class="offer__meta"><span>Valid to ' + esc(S.fmtDate(feature.validTo, "long")) + "</span><span>Min " + feature.minNights + " nights</span><span>Code " + esc(feature.code) + "</span></p>" +
        '<a class="btn btn--brass" href="' + offerLink(feature) + '" target="_blank" rel="noopener">Claim this offer <i data-lucide="arrow-up-right"></i></a>' +
      "</article>";

    els.offerList.innerHTML = H.offers.slice(1).map(function (o) {
      return '<article class="offer offer--compact">' +
        '<span class="offer__pct">' + o.discountPercent + "<sup>%</sup></span>" +
        '<div class="offer__copy"><h3>' + esc(o.title) + "</h3><p>" + esc(o.subtitle) + " · min " + o.minNights + " nights</p></div>" +
        '<div class="offer__cta">' + countdownHTML(o.validTo, true) +
          '<a class="btn btn--ghost btn--sm" href="' + offerLink(o) + '" target="_blank" rel="noopener" style="color:var(--accent)">Claim <i data-lucide="arrow-up-right"></i></a>' +
        "</div>" +
      "</article>";
    }).join("");
  }

  function renderGallery() {
    els.gallery.innerHTML = H.gallery.map(function (g, i) {
      return '<button class="tile js-fade" type="button" data-gallery="' + i + '" aria-label="Open photo: ' + esc(g.alt) + '">' +
        '<img src="' + esc(g.src) + '" alt="' + esc(g.alt) + '" width="1000" height="' + (g.tall ? 1250 : 800) + '" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-gallery.svg\'">' +
        '<span class="tile__zoom"><i data-lucide="maximize-2"></i></span></button>';
    }).join("");
  }

  function renderReviews() {
    els.reviewTrack.innerHTML = H.reviews.map(function (r) {
      return '<article class="review" role="tabpanel" aria-label="Review by ' + esc(r.name) + '">' +
        '<p class="review__text">' + esc(r.text) + "</p>" +
        '<div class="review__who">' +
          '<img class="review__avatar" src="' + esc(r.avatar) + '" alt="' + esc(r.name) + '" width="46" height="46" loading="lazy"' +
            ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-avatar.svg\'">' +
          "<div><p class=\"review__name\">" + esc(r.name) + " · " + esc(r.city) + "</p>" +
          '<p class="review__meta">' + esc(r.stay) + " · " + esc(r.date) + '</p></div>' +
          '<span class="stars" aria-label="' + r.rating + ' out of 5" style="margin-left:auto">' +
            new Array(r.rating + 1).join('<i data-lucide="star"></i>') +
          "</span>" +
        "</div></article>";
    }).join("");

    els.reviewDots.innerHTML = H.reviews.map(function (r, i) {
      return '<button class="reviews__dot' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" data-review="' + i + '" aria-label="Review by ' + esc(r.name) + '" aria-selected="' + (i === 0) + '"></button>';
    }).join("");
  }

  function setReview(index) {
    reviewIndex = (index + H.reviews.length) % H.reviews.length;
    els.reviewTrack.style.transform = "translateX(" + (-reviewIndex * 100) + "%)";
    $all("[data-review]", els.reviewDots).forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === reviewIndex);
      dot.setAttribute("aria-selected", i === reviewIndex ? "true" : "false");
    });
  }

  function renderFaq() {
    els.faq.innerHTML = H.faqs.map(function (f, i) {
      return '<div class="acc__item">' +
        '<button class="acc__trigger" type="button" aria-expanded="false" aria-controls="faq-panel-' + i + '">' +
          "<span>" + esc(f.q) + '</span><span class="acc__icon" aria-hidden="true"></span>' +
        "</button>" +
        '<div class="acc__panel" id="faq-panel-' + i + '"><div><p>' + esc(f.a) + "</p></div></div>" +
      "</div>";
    }).join("");
  }

  function renderTips() {
    els.tips.innerHTML = H.tips.map(function (t) {
      return '<div class="tip"><div><h3>' + esc(t.title) + "</h3><p>" + esc(t.text) + "</p></div></div>";
    }).join("");
  }

  /* ------------------------------------------------------------ countdowns */

  function tickCountdowns() {
    var now = Date.now();
    $all("[data-countdown]").forEach(function (el) {
      var end = new Date(el.getAttribute("data-countdown")).getTime();
      var diff = Math.max(0, end - now);
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff % 86400000) / 3600000);
      var mins = Math.floor((diff % 3600000) / 60000);
      var secs = Math.floor((diff % 60000) / 1000);
      var map = { days: days, hours: hours, mins: mins, secs: secs };
      Object.keys(map).forEach(function (key) {
        var out = el.querySelector('[data-cd="' + key + '"]');
        if (out) out.textContent = String(map[key]).padStart(2, "0");
      });
    });
  }

  /* ------------------------------------------------------------ filters */

  function syncFilterInputs() {
    els.fGuests.value = state.guests;
    els.fView.value = state.view;
    els.fPrice.value = state.price;
    els.fSort.value = state.sort;
  }

  function resetFilters() {
    state.guests = "any";
    state.view = "any";
    state.price = "any";
    state.sort = "recommended";
    syncFilterInputs();
    renderRooms();
  }

  /* ------------------------------------------------------------ booking bar */

  function guestsLabel() {
    var out = state.adults + " adult" + (state.adults > 1 ? "s" : "");
    if (state.children) out += " · " + state.children + " child" + (state.children > 1 ? "ren" : "");
    return out;
  }

  function syncBar() {
    var inValue = els.checkinValue;
    var outValue = els.checkoutValue;
    if (state.range) {
      inValue.textContent = S.fmtDate(state.range.checkIn, "long");
      outValue.textContent = S.fmtDate(state.range.checkOut, "long");
      inValue.classList.remove("is-empty");
      outValue.classList.remove("is-empty");
    } else {
      inValue.textContent = "Add date";
      outValue.textContent = "Add date";
      inValue.classList.add("is-empty");
      outValue.classList.add("is-empty");
    }
    els.guestsValue.textContent = guestsLabel();
    els.roomsValue.textContent = state.rooms;
  }

  function togglePop(pop, on) {
    pop.hidden = !on;
    var trigger = pop.id === "guests-pop" ? els.guestsOpen : null;
    if (trigger) trigger.setAttribute("aria-expanded", on ? "true" : "false");
  }

  function openCalendar(trigger) {
    els.calPop.hidden = false;
    els.checkinBtn.setAttribute("aria-expanded", "true");
    els.checkoutBtn.setAttribute("aria-expanded", "true");
    if (!picker) {
      picker = S.createPicker({
        mount: els.calPop,
        months: window.innerWidth < 768 ? 1 : 2,
        blocked: [],
        onChange: function (range) {
          state.range = range;
          syncBar();
          renderRooms();
          closeCalendar();
          S.toast(S.fmtRange(range.checkIn, range.checkOut, "long") + " · " + range.nights + " nights selected");
        }
      });
    } else {
      picker.refresh();
    }
    var first = els.calPop.querySelector(".cal__nav");
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
  }

  function closeCalendar() {
    els.calPop.hidden = true;
    els.checkinBtn.setAttribute("aria-expanded", "false");
    els.checkoutBtn.setAttribute("aria-expanded", "false");
  }

  /* ------------------------------------------------------------ lightbox */

  var lbx = {
    index: 0,
    root: null,
    lastFocus: null
  };

  function buildLightbox() {
    var root = document.createElement("div");
    root.className = "lbx";
    root.id = "lightbox";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Photo viewer");
    root.innerHTML = '' +
      '<button class="lbx__close" type="button" data-lbx-close aria-label="Close photo viewer"><i data-lucide="x"></i></button>' +
      '<button class="lbx__nav lbx__nav--prev" type="button" data-lbx-prev aria-label="Previous photo"><i data-lucide="arrow-left"></i></button>' +
      '<button class="lbx__nav lbx__nav--next" type="button" data-lbx-next aria-label="Next photo"><i data-lucide="arrow-right"></i></button>' +
      '<figure class="lbx__figure"><img class="lbx__img" alt="" data-lbx-img>' +
      '<figcaption class="lbx__caption" data-lbx-caption></figcaption>' +
      '<span class="lbx__count" data-lbx-count></span></figure>';
    document.body.appendChild(root);
    return root;
  }

  function showLightbox(index) {
    if (!lbx.root) lbx.root = buildLightbox();
    lbx.index = (index + H.gallery.length) % H.gallery.length;
    lbx.lastFocus = document.activeElement;
    var item = H.gallery[lbx.index];
    var img = $("[data-lbx-img]", lbx.root);
    img.src = item.src;
    img.alt = item.alt;
    img.onerror = function () { img.src = "/assets/img/fallback-gallery.svg"; };
    $("[data-lbx-caption]", lbx.root).textContent = item.alt;
    $("[data-lbx-count]", lbx.root).textContent = (lbx.index + 1) + " / " + H.gallery.length;
    lbx.root.hidden = false;
    S.overlay.open("lightbox", closeLightbox);
    var closeBtn = $("[data-lbx-close]", lbx.root);
    if (closeBtn) setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 40);
    if (window.lucide) window.lucide.createIcons();
  }

  function closeLightbox() {
    if (!lbx.root) return;
    lbx.root.hidden = true;
    S.overlay.close("lightbox");
    if (lbx.lastFocus && lbx.lastFocus.focus) lbx.lastFocus.focus({ preventScroll: true });
  }

  function lightboxKeys(e) {
    if (!lbx.root || lbx.root.hidden) return;
    if (e.key === "ArrowRight") showLightbox(lbx.index + 1);
    if (e.key === "ArrowLeft") showLightbox(lbx.index - 1);
  }

  function inPath(e, selector) {
    if (typeof e.composedPath === "function") {
      return e.composedPath().some(function (node) {
        return node.nodeType === 1 && node.matches && node.matches(selector);
      });
    }
    return !!(e.target.closest && e.target.closest(selector));
  }

  /* ------------------------------------------------------------ 3D + reveal */

  function initHeroParallax() {
    var cards = els.heroCards;
    var hero = $(".hero");
    if (!cards) return;
    requestAnimationFrame(function () { hero.classList.add("is-ready"); });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    var targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = null;

    function loop() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      cards.style.setProperty("--mx", currentX.toFixed(3));
      cards.style.setProperty("--my", currentY.toFixed(3));
      if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }

    hero.addEventListener("mousemove", function (e) {
      var rect = hero.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(loop);
    });

    hero.addEventListener("mouseleave", function () {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }

  function initTilt() {
    if (window.matchMedia("(hover: none)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    els.roomList.addEventListener("mousemove", function (e) {
      var card = e.target.closest(".room-card");
      if (!card) return;
      var rect = card.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width;
      var py = (e.clientY - rect.top) / rect.height;
      card.style.transform = "perspective(1400px) rotateX(" + ((0.5 - py) * 3.2).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * 3.2).toFixed(2) + "deg)";
      card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    });

    els.roomList.addEventListener("mouseleave", function () {
      $all(".room-card", els.roomList).forEach(function (card) { card.style.transform = ""; });
    });

    els.roomList.addEventListener("mouseout", function (e) {
      var card = e.target.closest(".room-card");
      if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
    });
  }

  function observeReveal() {
    if (!("IntersectionObserver" in window)) {
      $all(".reveal").forEach(function (el) { el.classList.add("is-inview"); });
      $all(".rating-bar__fill").forEach(function (el) { el.style.width = el.getAttribute("data-fill") + "%"; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-inview");
        $all(".rating-bar__fill", entry.target).forEach(function (bar) {
          bar.style.width = bar.getAttribute("data-fill") + "%";
        });
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -60px 0px" });
    $all(".reveal").forEach(function (el) { io.observe(el); });
  }

  function observeFade(root) {
    $all(".js-fade img", root).forEach(function (img) {
      if (img.complete) {
        img.classList.add("is-loaded");
      } else {
        img.addEventListener("load", function () { img.classList.add("is-loaded"); }, { once: true });
        img.addEventListener("error", function () { img.classList.add("is-loaded"); }, { once: true });
      }
    });
  }

  /* ------------------------------------------------------------ reveal */

  function cache() {
    els = {
      roomList: $("#room-list"),
      roomEmpty: $("#room-empty"),
      count: $("#filter-count"),
      reset: $("#filter-reset"),
      more: $("#room-more"),
      fGuests: $("#filter-guests"),
      fView: $("#filter-view"),
      fPrice: $("#filter-price"),
      fSort: $("#filter-sort"),
      stats: $("#stats"),
      amenities: $("#amenities-grid"),
      dining: $("#dining-grid"),
      xp: $("#xp-track"),
      offerFeature: $("#offer-feature"),
      offerList: $("#offer-list"),
      gallery: $("#gallery-grid"),
      reviewTrack: $("#review-track"),
      reviewDots: $("#review-dots"),
      faq: $("#faq-list"),
      tips: $("#tips-list"),
      heroCards: $("#hero-cards"),
      checkinBtn: $("#bar-checkin"),
      checkoutBtn: $("#bar-checkout"),
      checkinValue: $("#bar-checkin-value"),
      checkoutValue: $("#bar-checkout-value"),
      calPop: $("#cal-pop"),
      guestsPop: $("#guests-pop"),
      guestsOpen: $("#guests-open"),
      guestsValue: $("#guests-value"),
      roomsValue: $("#rooms-value"),
      bookbar: $("#bookbar"),
      bookbarSlot: $("#bookbar-slot"),
      form: $("#hero-booking")
    };
  }

  function bind() {
    /* bar dates */
    els.checkinBtn.addEventListener("click", function () { openCalendar(els.checkinBtn); });
    els.checkoutBtn.addEventListener("click", function () { openCalendar(els.checkoutBtn); });

    document.addEventListener("click", function (e) {
      if (!els.calPop.hidden && !inPath(e, "#cal-pop") && !inPath(e, "#bar-checkin") && !inPath(e, "#bar-checkout")) {
        closeCalendar();
      }
      if (!els.guestsPop.hidden && !inPath(e, "#guests-pop") && !inPath(e, "#guests-open")) {
        togglePop(els.guestsPop, false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!els.calPop.hidden) closeCalendar();
        if (!els.guestsPop.hidden) togglePop(els.guestsPop, false);
      }
    });

    /* guests */
    els.guestsOpen.addEventListener("click", function (e) {
      e.stopPropagation();
      var on = els.guestsPop.hidden;
      togglePop(els.guestsPop, on);
      if (on) {
        var first = els.guestsPop.querySelector(".stepper__btn");
        if (first) first.focus({ preventScroll: true });
      }
    });

    els.guestsPop.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-step]");
      if (!btn) return;
      var wrap = btn.closest("[data-guest-stepper]");
      var kind = wrap.getAttribute("data-guest-stepper");
      var delta = Number(btn.getAttribute("data-step"));
      if (kind === "adults") state.adults = Math.min(8, Math.max(1, state.adults + delta));
      else state.children = Math.min(6, Math.max(0, state.children + delta));
      $('[data-guest-value="' + kind + '"]', wrap).textContent = state[kind];
      syncBar();
    });

    /* rooms stepper */
    document.querySelector("[data-room-stepper]").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-step]");
      if (!btn) return;
      state.rooms = Math.min(CFG.maxRoomsPerBooking, Math.max(1, state.rooms + Number(btn.getAttribute("data-step"))));
      syncBar();
    });

    /* filters */
    els.fGuests.addEventListener("change", function () { state.guests = els.fGuests.value; state.expanded = false; renderRooms(); });
    els.fView.addEventListener("change", function () { state.view = els.fView.value; state.expanded = false; renderRooms(); });
    els.fPrice.addEventListener("change", function () { state.price = els.fPrice.value; state.expanded = false; renderRooms(); });
    els.fSort.addEventListener("change", function () { state.sort = els.fSort.value; renderRooms(); });
    els.reset.addEventListener("click", resetFilters);
    $("#empty-reset").addEventListener("click", resetFilters);
    els.more.addEventListener("click", function () {
      state.expanded = true;
      renderRooms();
      S.toast("Showing all eight rooms", "info");
    });

    /* hero search */
    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      var total = state.adults + state.children;
      state.guests = total >= 5 ? "5" : (total >= 2 ? String(total) : "any");
      syncFilterInputs();
      state.expanded = true;
      renderRooms();
      var target = document.getElementById("rooms");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      var msg = state.range
        ? S.fmtRange(state.range.checkIn, state.range.checkOut, "long") + " · " + total + " guests"
        : total + " guests";
      S.toast("Showing rooms for " + msg, "info");
    });

    /* room slider + venue flip + gallery via delegation */
    document.addEventListener("click", function (e) {
      var slideBtn = e.target.closest("[data-slide]");
      if (slideBtn) {
        var slider = slideBtn.closest("[data-slider]");
        var imgs = $all("[data-slide-img]", slider);
        var active = imgs.findIndex(function (img) { return img.classList.contains("is-active"); });
        var next = (active + Number(slideBtn.getAttribute("data-slide")) + imgs.length) % imgs.length;
        imgs.forEach(function (img, i) { img.classList.toggle("is-active", i === next); });
        $all("[data-dot]", slider).forEach(function (dot, i) { dot.classList.toggle("is-active", i === next); });
        var counter = $("[data-slide-index]", slider);
        if (counter) counter.textContent = next + 1;
        return;
      }

      var dot = e.target.closest("[data-dot]");
      if (dot) {
        var wrap = dot.closest("[data-slider]");
        var index = Number(dot.getAttribute("data-dot"));
        $all("[data-slide-img]", wrap).forEach(function (img, i) { img.classList.toggle("is-active", i === index); });
        $all("[data-dot]", wrap).forEach(function (d, i) { d.classList.toggle("is-active", i === index); });
        var count = $("[data-slide-index]", wrap);
        if (count) count.textContent = index + 1;
        return;
      }

      var venue = e.target.closest("[data-venue]");
      if (venue && !e.target.closest("[data-venue-close]") && !e.target.closest("a")) {
        if (window.matchMedia("(hover: none)").matches) venue.classList.toggle("is-flipped");
        return;
      }

      var tile = e.target.closest("[data-gallery]");
      if (tile) {
        showLightbox(Number(tile.getAttribute("data-gallery")));
        return;
      }

      var reviewDot = e.target.closest("[data-review]");
      if (reviewDot) setReview(Number(reviewDot.getAttribute("data-review")));
    });

    document.addEventListener("keydown", function (e) {
      var venue = e.target.closest ? e.target.closest("[data-venue]") : null;
      if (venue && (e.key === "Enter" || e.key === " ") && e.target === venue) {
        e.preventDefault();
        venue.classList.toggle("is-flipped");
      }
    });

    /* gallery lightbox buttons */
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-lbx-close]")) closeLightbox();
      if (e.target.closest("[data-lbx-prev]")) showLightbox(lbx.index - 1);
      if (e.target.closest("[data-lbx-next]")) showLightbox(lbx.index + 1);
    });
    document.addEventListener("keydown", lightboxKeys);

    /* reviews */
    $("#review-prev").addEventListener("click", function () { setReview(reviewIndex - 1); });
    $("#review-next").addEventListener("click", function () { setReview(reviewIndex + 1); });

    /* experiences carousel */
    function scrollXp(dir) {
      var card = els.xp.querySelector(".xp-card");
      var step = card ? card.getBoundingClientRect().width + 20 : 300;
      els.xp.scrollBy({ left: dir * step * 2, behavior: "smooth" });
    }
    $("#xp-prev").addEventListener("click", function () { scrollXp(-1); });
    $("#xp-next").addEventListener("click", function () { scrollXp(1); });

    /* accordion */
    els.faq.addEventListener("click", function (e) {
      var trigger = e.target.closest(".acc__trigger");
      if (!trigger) return;
      var open = trigger.getAttribute("aria-expanded") === "true";
      $all(".acc__trigger", els.faq).forEach(function (btn) { btn.setAttribute("aria-expanded", "false"); });
      trigger.setAttribute("aria-expanded", open ? "false" : "true");
    });

    /* bookbar docked shadow */
    var onScroll = function () {
      if (els.bookbar) els.bookbar.classList.toggle("is-stuck", window.scrollY > window.innerHeight * 0.55);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initBubbleTuck() {
    var bubble = document.getElementById("wa-bubble");
    var slot = document.getElementById("bookbar-slot");
    if (!bubble || !slot) return;

    function sync() {
      var mobile = window.matchMedia("(max-width: 768px)").matches;
      var rect = slot.getBoundingClientRect();
      var visible = rect.top < window.innerHeight && rect.bottom > 0;
      bubble.classList.toggle("is-tucked", mobile && visible);
    }

    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  function init() {
    cache();
    if (!els.roomList) return;

    renderStats();
    renderAmenities();
    renderDining();
    renderExperiences();
    renderOffers();
    renderGallery();
    renderReviews();
    renderFaq();
    renderTips();
    renderRooms();
    syncBar();
    bind();
    initHeroParallax();
    initTilt();
    initBubbleTuck();
    observeReveal();
    observeFade(document);
    tickCountdowns();
    setInterval(tickCountdowns, 1000);

    var year = document.querySelector("[data-year]");
    if (year) year.textContent = new Date().getFullYear();

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
