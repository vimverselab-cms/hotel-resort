/* ==========================================================================
   AURORA BAY RESORT — OWNER CONFIGURATION
   --------------------------------------------------------------------------
   This is the only file a buyer needs to edit for brand, contact, charges and
   storage names. Everything else reads from CONFIG.
   ========================================================================== */

const CONFIG = {
  /* --- brand ------------------------------------------------------------ */
  brandName: "Aurora Bay Resort",
  brandShort: "Aurora Bay",
  brandMark: "AB",
  tagline: "A quiet stretch of the Bay of Bengal",
  location: "Marine Drive, Cox's Bazar 4700, Bangladesh",
  shortLocation: "Cox's Bazar, Bangladesh",

  /* --- booking contact -------------------------------------------------- */
  whatsappNumber: "8801817807594", // international format, digits only
  phone: "+880 1817 807594",
  altPhone: "+880 1841 220 118",
  email: "stay@aurorabay.com.bd",
  reservationsHours: "Every day, 8:00 AM – 11:00 PM (BST)",

  /* --- references & money ---------------------------------------------- */
  refPrefix: "AB",
  currency: "৳",
  locale: "en-BD",
  advancePercent: 30,
  vatPercent: 15,
  serviceChargePercent: 10,

  /* --- stay rules ------------------------------------------------------- */
  weekendNights: ["Thu", "Fri"], // nights charged at the weekend rate
  checkIn: "14:00",
  checkOut: "12:00",
  minNights: 1,
  maxNights: 21,
  maxRoomsPerBooking: 6,
  defaultAdults: 2,
  defaultChildren: 0,

  /* --- manual payment (customer pays, then types the TrxID) ------------- */
  payment: {
    bkash: { number: "01817 807594", type: "Personal", label: "bKash" },
    bank: {
      label: "Bank transfer",
      name: "BRAC Bank",
      account: "Aurora Bay Resort Ltd · 1501 204 556 7890",
      branch: "Gulshan Avenue, Dhaka",
      routing: "060261726"
    }
  },

  /* --- storage keys (versioned; shared by every page) ------------------- */
  storageKeys: {
    theme: "ab.theme.v1",
    stay: "ab.stay.v1",
    guest: "ab.guest.v1",
    contacts: "ab.contacts.v1",
    history: "ab.history.v1",
    views: "ab.views.v1",
    waTip: "ab.wa-tip.v1"
  },

  /* --- map & social ----------------------------------------------------- */
  mapEmbed: "https://www.google.com/maps?q=Marine+Drive,+Cox's+Bazar,+Bangladesh&output=embed",
  mapLink: "https://maps.google.com/?q=Marine+Drive,+Cox's+Bazar,+Bangladesh",
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    tiktok: "https://tiktok.com/"
  },
  whatsappGreeting: "Hi Aurora Bay, I want to check room availability."
};

window.CONFIG = CONFIG;
