/* ==========================================================================
   AURORA BAY — BOOKING PAGE
   Builds the stay summary and breakdown, validates the guest form, then hands
   the finished booking request to WhatsApp with a reference ID.
   ========================================================================== */

(function () {
  "use strict";

  var S = window.Store;
  var CFG = window.CONFIG;
  var esc = S.esc;
  var money = S.money;
  var els = {};
  var payMethod = "bkash";
  var lastURL = "";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------------- summary */

  function entries() {
    return S.bag.entries();
  }

  function totalsOf(list) {
    var t = { gross: 0, discount: 0, net: 0, service: 0, vat: 0, total: 0, advance: 0, balance: 0, offers: [] };
    list.forEach(function (e) {
      var q = e.quote;
      t.gross += q.gross;
      t.discount += q.discount;
      t.net += q.net;
      t.service += q.service;
      t.vat += q.vat;
      t.total += q.total;
      t.advance += q.advance;
      t.balance += q.balance;
      if (q.offer && !t.offers.some(function (o) { return o.id === q.offer.id; })) t.offers.push(q.offer);
    });
    return t;
  }

  function summaryLine(entry) {
    var q = entry.quote;
    var room = q.room;
    var guests = q.adults + " adult" + (q.adults > 1 ? "s" : "") +
      (q.children ? " · " + q.children + " child" + (q.children > 1 ? "ren" : "") : "");
    return '<div class="summary-line">' +
      '<img src="' + esc(room.images[0]) + '" alt="' + esc(room.name) + '" width="62" height="76" loading="lazy"' +
        ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-room.svg\'">' +
      "<div>" +
        '<p class="summary-line__name">' + esc(room.name) + "</p>" +
        '<p class="summary-line__meta">' + esc(S.fmtRange(q.checkIn, q.checkOut, "long")) + " · " + q.nights + " night" + (q.nights > 1 ? "s" : "") + "</p>" +
        '<p class="summary-line__meta">' + esc(guests) + " · " + q.rooms + " room" + (q.rooms > 1 ? "s" : "") + (q.extraBed ? " · extra bed" : "") + "</p>" +
        '<p class="summary-line__meta"><a class="link-underline" href="/room?id=' + encodeURIComponent(room.id) + "&edit=" + encodeURIComponent(entry.key) + '">Edit</a>' +
          (q.offer ? ' · <span style="color:var(--accent-2)">' + esc(q.offer.title) + "</span>" : "") + "</p>" +
      "</div>" +
      '<span class="summary-line__price">' + money(q.total) + "</span>" +
    "</div>";
  }

  function renderSummary() {
    var list = entries();
    var t = totalsOf(list);

    els.summaryLines.innerHTML = list.map(summaryLine).join("");
    els.summaryCount.textContent = list.length + " stay" + (list.length > 1 ? "s" : "") + " · " + S.bag.count() + " room" + (S.bag.count() > 1 ? "s" : "");
    els.advanceHead.textContent = money(t.advance) + " · " + CFG.advancePercent + "%";

    var rows =
      '<div class="summary-total__row"><span>Room total</span><span>' + money(t.gross) + "</span></div>" +
      (t.discount ? '<div class="summary-total__row" style="color:var(--accent-2)"><span>Offers applied</span><span>−' + money(t.discount) + "</span></div>" : "") +
      '<div class="summary-total__row"><span>Service charge ' + CFG.serviceChargePercent + "%</span><span>" + money(t.service) + "</span></div>" +
      '<div class="summary-total__row"><span>VAT ' + CFG.vatPercent + "%</span><span>" + money(t.vat) + "</span></div>" +
      '<div class="summary-total__row summary-total__row--grand"><span>Total</span><span>' + money(t.total) + "</span></div>" +
      '<div class="summary-total__row summary-total__row--advance"><span>Advance to hold (' + CFG.advancePercent + '%)</span><span>' + money(t.advance) + "</span></div>" +
      '<div class="summary-total__row"><span>Balance at the desk</span><span>' + money(t.balance) + "</span></div>";

    els.summaryTotal.innerHTML = rows;
    els.advanceCopy.textContent = money(t.advance) + " (" + CFG.advancePercent + "% of " + money(t.total) + ")";
    return t;
  }

  /* ------------------------------------------------------------- payment */

  function payDetailHTML() {
    if (payMethod === "bkash") {
      return '<div class="pay-detail__row"><span>bKash number</span><strong>' + esc(CFG.payment.bkash.number) + "</strong></div>" +
        '<div class="pay-detail__row"><span>Account type</span><strong>' + esc(CFG.payment.bkash.type) + "</strong></div>" +
        '<div class="pay-detail__row"><span>Reference</span><strong>Your booking ID</strong></div>' +
        '<p class="pay-detail__note">Send money from your own bKash app, then paste the TrxID below. Add your name and booking reference in the message field so reception can match it.</p>';
    }
    if (payMethod === "bank") {
      return '<div class="pay-detail__row"><span>Bank</span><strong>' + esc(CFG.payment.bank.name) + "</strong></div>" +
        '<div class="pay-detail__row"><span>Account</span><strong>' + esc(CFG.payment.bank.account) + "</strong></div>" +
        '<div class="pay-detail__row"><span>Branch</span><strong>' + esc(CFG.payment.bank.branch) + "</strong></div>" +
        '<div class="pay-detail__row"><span>Routing</span><strong>' + esc(CFG.payment.bank.routing) + "</strong></div>" +
        '<p class="pay-detail__note">Bank transfers can take a working day to appear. Send the request now — reception will hold your dates while it clears.</p>';
    }
    return '<p class="pay-detail__note" style="border:0;padding:0">No payment details are needed now. Reception will confirm availability on WhatsApp and send bKash or bank instructions in the same conversation. Nothing is due until they reply.</p>';
  }

  function setPay(method) {
    payMethod = method;
    $all("[data-pay-option]").forEach(function (label) {
      label.classList.toggle("is-picked", label.getAttribute("data-pay-option") === method);
      var input = label.querySelector("input");
      if (input) input.checked = input.value === method;
    });
    els.payDetail.innerHTML = payDetailHTML();
    clearError();
  }

  /* ------------------------------------------------------------- saved guests */

  function renderSaved() {
    var list = S.guest.contacts();
    els.savedWrap.hidden = list.length === 0;
    els.savedCards.innerHTML = list.map(function (c, i) {
      return '<div class="saved-card" style="cursor:default">' +
        '<button type="button" style="background:none;border:0;text-align:left;padding:0;color:inherit;width:100%;min-height:44px" data-use-contact="' + i + '">' +
          "<strong>" + esc(c.name) + "</strong>" +
          "<span>" + esc(c.phone) + (c.email ? " · " + esc(c.email) : "") + "</span>" +
          '<span class="saved-card__use">Use these details</span>' +
        "</button>" +
        '<button class="saved-card__drop" type="button" data-drop-contact="' + i + '" aria-label="Remove saved guest ' + esc(c.name) + '"><i data-lucide="x"></i></button>' +
      "</div>";
    }).join("");
    if (window.lucide) window.lucide.createIcons();
  }

  function prefill() {
    var g = S.guest.read();
    if (!g) return;
    if (g.name) els.name.value = g.name;
    if (g.phone) els.phone.value = g.phone;
    if (g.email) els.email.value = g.email;
    if (g.nationality) els.nationality.value = g.nationality;
    if (g.arrival) els.arrival.value = g.arrival;
    if (g.referral) els.referral.value = g.referral;
  }

  function fillGuest(g) {
    if (g.name) els.name.value = g.name;
    if (g.phone) els.phone.value = g.phone;
    if (g.email) els.email.value = g.email;
    if (g.nationality) els.nationality.value = g.nationality;
    clearError();
    S.toast("Guest details filled");
    els.name.focus();
  }

  /* ------------------------------------------------------------- validation */

  function clearError() {
    els.error.hidden = true;
    els.errorText.textContent = "";
    $all("[aria-invalid='true']", els.form).forEach(function (f) { f.removeAttribute("aria-invalid"); });
  }

  function showError(message, field) {
    els.errorText.textContent = message;
    els.error.hidden = false;
    els.error.scrollIntoView({ behavior: "smooth", block: "center" });
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.focus({ preventScroll: true });
    }
  }

  function normalisePhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.indexOf("880") === 0) digits = "0" + digits.slice(3);
    return digits;
  }

  function validPhone(value) {
    return /^01[3-9]\d{8}$/.test(normalisePhone(value));
  }

  function validEmail(value) {
    return !value || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function readForm() {
    var requests = els.requests.value.trim();
    var chosen = $all(".chip.is-picked", els.chips).map(function (b) { return b.getAttribute("data-request"); });
    chosen.forEach(function (r) {
      if (requests.toLowerCase().indexOf(r.toLowerCase()) === -1) {
        requests = requests ? requests + ", " + r : r;
      }
    });
    return {
      name: els.name.value.trim(),
      phone: els.phone.value.trim(),
      phoneClean: normalisePhone(els.phone.value),
      email: els.email.value.trim(),
      nationality: els.nationality.value,
      arrival: els.arrival.value,
      referral: els.referral.value,
      requests: requests,
      trx: els.trx.value.trim(),
      pay: payMethod,
      save: els.save.checked
    };
  }

  /* ------------------------------------------------------------- WhatsApp message */

  function offerLine(list) {
    var seen = {};
    var parts = [];
    list.forEach(function (e) {
      var o = e.quote.offer;
      if (!o || seen[o.id]) return;
      seen[o.id] = true;
      parts.push(o.title + " " + o.discountPercent + "% off");
    });
    return parts.join(", ");
  }

  function buildMessage(ref, form, list) {
    var t = totalsOf(list);
    var lines = [];

    lines.push("🏨 ROOM BOOKING REQUEST — Ref: " + ref);
    lines.push("");
    lines.push("👤 Guest: " + form.name + " · 📞 " + form.phoneClean + (form.email ? " · ✉️ " + form.email : ""));
    lines.push("🛏️ Rooms:");

    var shown = list.slice(0, 5);
    shown.forEach(function (entry, i) {
      var q = entry.quote;
      var guests = q.adults + " adult" + (q.adults > 1 ? "s" : "") + (q.children ? ", " + q.children + " child" + (q.children > 1 ? "ren" : "") : "");
      lines.push((i + 1) + ". " + q.room.name + " × " + q.rooms + " (ID: " + q.room.id + ") — " +
        S.fmtRange(q.checkIn, q.checkOut, "long") + " (" + q.nights + " nights) — " + guests + " = " + money(q.total));
      if (q.extraBed || q.room.breakfastIncluded) {
        lines.push("   " + (q.extraBed ? "Extra bed: yes" : "") +
          (q.extraBed && q.room.breakfastIncluded ? " · " : "") +
          (q.room.breakfastIncluded ? "Breakfast: included" : ""));
      }
    });
    if (list.length > shown.length) lines.push("…and " + (list.length - shown.length) + " more stay" + (list.length - shown.length > 1 ? "s" : "") + " in the app.");

    var offers = offerLine(list);
    if (offers) lines.push("Offers: " + offers);
    lines.push("VAT + service: " + money(t.service + t.vat));
    lines.push("Total: " + money(t.total) + " · Advance (" + CFG.advancePercent + "%): " + money(t.advance));
    lines.push("🕑 Arrival: " + form.arrival + (form.requests ? " · 📝 Requests: " + form.requests : ""));
    if (form.trx && form.pay !== "later") {
      lines.push("🔢 TrxID: " + form.trx + (form.pay === "bank" ? " (bank transfer)" : " (bKash)"));
    }
    if (form.nationality) lines.push("🌍 Nationality: " + form.nationality);
    lines.push("Time: " + S.nowLabel());

    var text = lines.join("\n");
    if (text.length > 1750) {
      text = text.slice(0, 1740) + "…\n(Details shortened — see the website for the full stay.)";
    }
    return text;
  }

  /* ------------------------------------------------------------- submit */

  function submit(e) {
    e.preventDefault();
    clearError();

    var list = entries();
    if (!list.length) {
      showEmpty();
      return;
    }

    for (var i = 0; i < list.length; i++) {
      var check = S.validateStay(list[i].roomId, list[i]);
      if (!check.ok) {
        showError(list[i].quote.room.name + ": " + check.reason + " Open the room to change the dates.");
        return;
      }
    }

    var form = readForm();
    if (form.name.length < 2) { showError("Please add the guest's full name.", els.name); return; }
    if (!validPhone(form.phone)) { showError("Please add a valid Bangladeshi mobile number, for example 01712345678.", els.phone); return; }
    if (!validEmail(form.email)) { showError("That email address does not look right — leave it empty if you prefer.", els.email); return; }
    if (!form.nationality) { showError("Please choose a nationality.", els.nationality); return; }

    var t = totalsOf(list);
    var ref = S.reference();
    var message = buildMessage(ref, form, list);
    var url = S.waURL(message);
    lastURL = url;

    if (form.save) {
      S.guest.save({
        name: form.name,
        phone: form.phoneClean,
        email: form.email,
        nationality: form.nationality,
        arrival: form.arrival,
        referral: form.referral
      });
      S.guest.saveContact({
        name: form.name,
        phone: form.phoneClean,
        email: form.email,
        nationality: form.nationality
      });
    }

    S.addHistory({
      ref: ref,
      at: new Date().toISOString(),
      name: form.name,
      rooms: list.map(function (e) { return e.quote.room.name; }),
      dates: S.fmtRange(list[0].quote.checkIn, list[0].quote.checkOut, "long"),
      total: t.total,
      advance: t.advance
    });

    var opened = S.openWhatsApp(message).opened;

    els.ref.textContent = ref;
    els.waAgain.href = url;
    els.formView.hidden = true;
    els.emptyView.hidden = true;
    els.successView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    els.waAgain.focus({ preventScroll: true });
    if (window.lucide) window.lucide.createIcons();
    S.toast(opened ? "WhatsApp opened with your request" : "Request ready — tap Open WhatsApp again");
  }

  /* ------------------------------------------------------------- states */

  function showEmpty() {
    els.formView.hidden = true;
    els.successView.hidden = true;
    els.emptyView.hidden = false;
    renderHistory();
  }

  function renderHistory() {
    var list = S.history();
    if (!list.length) return;
    els.historyBlock.hidden = false;
    els.historyList.innerHTML = list.slice(0, 6).map(function (h) {
      return '<div class="history__item"><strong>' + esc(h.ref) + "</strong>" +
        "<span>" + esc(h.name) + " · " + esc(h.dates || "") + "</span>" +
        "<span>" + money(h.total) + "</span></div>";
    }).join("");
  }

  /* ------------------------------------------------------------- init */

  function cache() {
    els = {
      band: document.querySelector(".page-band"),
      formView: document.getElementById("booking-view"),
      emptyView: document.getElementById("booking-empty"),
      successView: document.getElementById("booking-success"),
      form: document.getElementById("booking-form"),
      name: document.getElementById("guest-name"),
      phone: document.getElementById("guest-phone"),
      email: document.getElementById("guest-email"),
      nationality: document.getElementById("guest-nationality"),
      arrival: document.getElementById("guest-arrival"),
      referral: document.getElementById("guest-referral"),
      requests: document.getElementById("guest-requests"),
      trx: document.getElementById("guest-trx"),
      save: document.getElementById("save-guest"),
      chips: document.getElementById("request-chips"),
      savedWrap: document.getElementById("saved-wrap"),
      savedCards: document.getElementById("saved-cards"),
      summaryLines: document.getElementById("summary-lines"),
      summaryTotal: document.getElementById("summary-total"),
      summaryCount: document.getElementById("summary-count"),
      advanceHead: document.getElementById("advance-head"),
      advanceCopy: document.getElementById("advance-copy"),
      payDetail: document.getElementById("pay-detail"),
      error: document.getElementById("booking-error"),
      errorText: document.getElementById("booking-error-text"),
      sendBtn: document.getElementById("send-btn"),
      ref: document.querySelector("[data-ref]"),
      waAgain: document.querySelector("[data-wa-again]"),
      historyBlock: document.getElementById("history-block"),
      historyList: document.getElementById("history-list")
    };
  }

  function bind() {
    els.form.addEventListener("submit", submit);
    $all("[data-pay-option]").forEach(function (label) {
      label.addEventListener("click", function () { setPay(label.getAttribute("data-pay-option")); });
    });

    els.chips.addEventListener("click", function (e) {
      var chip = e.target.closest("[data-request]");
      if (!chip) return;
      chip.classList.toggle("is-picked");
      chip.setAttribute("aria-pressed", chip.classList.contains("is-picked") ? "true" : "false");
    });

    els.savedCards.addEventListener("click", function (e) {
      var use = e.target.closest("[data-use-contact]");
      var drop = e.target.closest("[data-drop-contact]");
      if (use) {
        var list = S.guest.contacts();
        var c = list[Number(use.getAttribute("data-use-contact"))];
        if (c) fillGuest(c);
        return;
      }
      if (drop) {
        S.guest.removeContact(Number(drop.getAttribute("data-drop-contact")));
        renderSaved();
        S.toast("Saved guest removed", "info");
      }
    });

    document.getElementById("clear-guest").addEventListener("click", function () {
      S.guest.clear();
      S.guest.clearContacts();
      renderSaved();
      S.toast("Saved details cleared from this browser", "info");
    });

    els.successView.addEventListener("click", function (e) {
      if (!e.target.closest("#success-continue")) return;
      S.bag.clear();
      window.location.href = "/#rooms";
    });

    [els.name, els.phone, els.email].forEach(function (field) {
      field.addEventListener("input", function () { field.removeAttribute("aria-invalid"); });
    });
  }

  function init() {
    cache();

    if (window.lucide) window.lucide.createIcons();

    if (!entries().length) {
      showEmpty();
      $all("[data-year]").forEach(function (y) { y.textContent = new Date().getFullYear(); });
      return;
    }

    renderSummary();
    renderSaved();
    prefill();
    setPay("bkash");
    bind();
    els.advanceHead.textContent = money(totalsOf(entries()).advance) + " · " + CFG.advancePercent + "%";

    $all("[data-year]").forEach(function (y) { y.textContent = new Date().getFullYear(); });
    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
