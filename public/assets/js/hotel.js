/* ==========================================================================
   AURORA BAY RESORT — CONTENT & RATES
   --------------------------------------------------------------------------
   Everything the site shows lives here. Add, remove or edit entries freely;
   pages re-render from this file. Photo URLs are copyright-free CDN links —
   see assets/CREDITS.md for the full list of sources.
   ========================================================================== */

(function () {
  "use strict";

  /* One helper keeps every CDN URL short and consistently sized. */
  var photo = function (id, w, h) {
    var url = "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=" + w + "&q=80";
    return h ? url + "&h=" + h : url;
  };

  var ROOMS = [
    {
      id: "bay-deluxe",
      name: "Bay Deluxe",
      type: "Deluxe room",
      tagline: "Teak shutters, garden light, a bed you will not want to leave.",
      size: "320 sq ft",
      bed: "King bed",
      maxAdults: 2,
      maxChildren: 1,
      view: "Garden",
      rate: { weekday: 8500, weekend: 9800 },
      extraBed: 1500,
      breakfastIncluded: true,
      blockedDates: ["2026-12-31", "2027-01-15"],
      badge: "Best value",
      featured: true,
      description:
        "Our quietest room opens onto the coconut garden rather than the sea, which is exactly why regulars ask for it. A king bed dressed in handloom cotton, a writing desk under the fan, and a rain shower behind frosted glass. Breakfast is served on the veranda if you ask.",
      amenities: ["Rain shower", "Garden veranda", "Breakfast included", "Air conditioning", "Tea & coffee tray", "Smart TV", "In-room safe", "Daily housekeeping"],
      images: [
        photo("1631049307264-da0ec9d70304", 1400, 1000),
        photo("1522771739844-6a9f6d5f14af", 1400, 1000),
        photo("1584622650111-993a426fbf0a", 1400, 1000)
      ]
    },
    {
      id: "ocean-premier",
      name: "Ocean View Premier",
      type: "Premier room",
      tagline: "Wake to the Bay of Bengal, four floors above the palms.",
      size: "380 sq ft",
      bed: "King bed",
      maxAdults: 2,
      maxChildren: 1,
      view: "Sea",
      rate: { weekday: 11500, weekend: 13200 },
      extraBed: 1800,
      breakfastIncluded: true,
      blockedDates: ["2026-12-24", "2026-12-25"],
      badge: "Most booked",
      featured: true,
      description:
        "A wide balcony, two loungers and nothing between you and the horizon. The room is built around the view: low furniture, warm brass reading lights, and a bath positioned so the sea is still there when you close the shutters halfway. Breakfast for two is included.",
      amenities: ["Private sea-view balcony", "Soaking tub", "Breakfast included", "Nespresso machine", "Air conditioning", "Smart TV", "Mini bar", "Twice-daily housekeeping"],
      images: [
        photo("1618773928121-c32242e63f39", 1400, 1000),
        photo("1602002418082-a4443e081dd1", 1400, 1000),
        photo("1596178065887-1198b6148b2b", 1400, 1000)
      ]
    },
    {
      id: "lagoon-twin",
      name: "Lagoon Twin",
      type: "Twin room",
      tagline: "Two beds, one long balcony, the pool just below.",
      size: "340 sq ft",
      bed: "Twin beds",
      maxAdults: 2,
      maxChildren: 2,
      view: "Pool",
      rate: { weekday: 9000, weekend: 10400 },
      extraBed: 1500,
      breakfastIncluded: false,
      blockedDates: ["2027-02-04"],
      badge: "",
      featured: false,
      description:
        "Made for friends travelling together and parents with older children. Two proper single beds — not a sofa bed — a wide balcony over the lagoon pool, and a bathroom with double basins so nobody queues. Breakfast can be added at check-in.",
      amenities: ["Pool-view balcony", "Two single beds", "Double vanity", "Air conditioning", "Smart TV", "Tea & coffee tray", "In-room safe", "Blackout curtains"],
      images: [
        photo("1595576508898-0ad5c879a061", 1400, 1000),
        photo("1616594039964-ae9021a400a0", 1400, 1000),
        photo("1615460549969-36fa19521a4f", 1400, 1000)
      ]
    },
    {
      id: "aurora-suite",
      name: "Aurora Suite",
      type: "Suite",
      tagline: "A living room for slow afternoons, a bedroom for early nights.",
      size: "620 sq ft",
      bed: "King bed + sofa bed",
      maxAdults: 3,
      maxChildren: 2,
      view: "Sea",
      rate: { weekday: 17500, weekend: 19500 },
      extraBed: 2200,
      breakfastIncluded: true,
      blockedDates: ["2026-12-24", "2026-12-25", "2026-12-31"],
      badge: "Honeymoon favourite",
      featured: true,
      description:
        "Two rooms and a corner of sea. The sitting room holds a velvet sofa, a record player and a bar trolley; the bedroom closes behind a sliding teak door. We set up fresh flowers and a candlelit dinner on the terrace for honeymoon stays — tell us when you book.",
      amenities: ["Separate living room", "Sea-view terrace", "Breakfast included", "Record player", "Bar trolley", "Soaking tub", "Butler on call", "Evening turndown"],
      images: [
        photo("1590490360182-c33d57733427", 1400, 1000),
        photo("1578683010236-d716f9a3f461", 1400, 1000),
        photo("1584622650111-993a426fbf0a", 1400, 1000)
      ]
    },
    {
      id: "coral-family",
      name: "Coral Family Suite",
      type: "Family suite",
      tagline: "Room for the whole family, and a door that closes at bedtime.",
      size: "700 sq ft",
      bed: "Two queen beds",
      maxAdults: 4,
      maxChildren: 2,
      view: "Pool",
      rate: { weekday: 19500, weekend: 22000 },
      extraBed: 1800,
      breakfastIncluded: true,
      blockedDates: ["2027-01-01"],
      badge: "Sleeps 6",
      featured: false,
      description:
        "A parents' bedroom, a children's room with two queen beds, and a shared balcony over the lagoon pool. We add a cot, a step stool and a night light on request at no charge. The kids' club is a two-minute walk through the garden.",
      amenities: ["Two connected bedrooms", "Pool-view balcony", "Breakfast for four", "Cot on request", "Kids' club access", "Two bathrooms", "Board games", "Laundry service"],
      images: [
        photo("1616594039964-ae9021a400a0", 1400, 1000),
        photo("1595576508898-0ad5c879a061", 1400, 1000),
        photo("1615460549969-36fa19521a4f", 1400, 1000)
      ]
    },
    {
      id: "teakwood-villa",
      name: "Teakwood Villa",
      type: "Private villa",
      tagline: "A garden villa with its own plunge pool and outdoor shower.",
      size: "900 sq ft",
      bed: "King bed",
      maxAdults: 3,
      maxChildren: 2,
      view: "Garden",
      rate: { weekday: 24000, weekend: 27000 },
      extraBed: 2500,
      breakfastIncluded: true,
      blockedDates: ["2026-12-30", "2026-12-31", "2027-01-14"],
      badge: "Private pool",
      featured: true,
      description:
        "Set back among old teak and frangipani, this villa is the one guests photograph most. A plunge pool cools the afternoon, the outdoor shower runs hot at dusk, and breakfast arrives in a basket at the hour you choose. Utterly private, no shared walls.",
      amenities: ["Private plunge pool", "Outdoor rain shower", "Breakfast in villa", "Garden deck", "Bose speaker", "Mini bar", "Daily turndown", "Bicycles included"],
      images: [
        photo("1611892440504-42a792e24d32", 1400, 1000),
        photo("1566665797739-1674de7a421a", 1400, 1000),
        photo("1596178065887-1198b6148b2b", 1400, 1000)
      ]
    },
    {
      id: "sunrise-penthouse",
      name: "Sunrise Penthouse",
      type: "Penthouse",
      tagline: "The top floor, a wraparound terrace, sunrise over the water.",
      size: "1,100 sq ft",
      bed: "King bed",
      maxAdults: 4,
      maxChildren: 2,
      view: "Sea",
      rate: { weekday: 32000, weekend: 36000 },
      extraBed: 3000,
      breakfastIncluded: true,
      blockedDates: ["2026-12-31"],
      badge: "Top floor",
      featured: true,
      description:
        "Our highest room, with glass on three sides and a terrace that wraps from sunrise to sunset. A dining table for six, a proper coffee setup and a bath you can fill while watching fishing boats return. Airport transfers are included for stays of three nights or more.",
      amenities: ["Wraparound terrace", "Panoramic sea view", "Breakfast included", "Dining for six", "Espresso machine", "Freestanding bath", "Airport transfer (3+ nights)", "Private check-in"],
      images: [
        photo("1582719478250-c89cae4dc85b", 1400, 1000),
        photo("1571003123894-1f0594d2b5d9", 1400, 1000),
        photo("1602002418082-a4443e081dd1", 1400, 1000)
      ]
    },
    {
      id: "lighthouse-residence",
      name: "The Lighthouse Residence",
      type: "Residence",
      tagline: "Two bedrooms, a private lawn, and the sea at the end of it.",
      size: "1,450 sq ft",
      bed: "King + twin",
      maxAdults: 6,
      maxChildren: 3,
      view: "Sea",
      rate: { weekday: 45000, weekend: 50000 },
      extraBed: 3500,
      breakfastIncluded: true,
      minNights: 3,
      blockedDates: ["2026-12-20", "2026-12-21"],
      badge: "Whole residence",
      featured: false,
      description:
        "A self-contained residence for families and long stays: two bedrooms, a full kitchen, a dining room and a private lawn that ends at the sand. A housekeeper comes each morning; a chef can be arranged for dinner with a day's notice. Minimum three nights.",
      amenities: ["Two bedrooms", "Full private kitchen", "Private lawn", "Sea access", "Breakfast included", "Housekeeper daily", "Private chef on request", "Two parking spaces"],
      images: [
        photo("1578683010236-d716f9a3f461", 1400, 1000),
        photo("1582719478250-c89cae4dc85b", 1400, 1000),
        photo("1602002418082-a4443e081dd1", 1400, 1000)
      ]
    }
  ];

  var OFFERS = [
    {
      id: "winter-sun",
      title: "Winter Sun",
      subtitle: "15% off sea-facing stays",
      description:
        "November through February is the kindest season on this coast. Save 15% on any sea-view room for two nights or more, breakfast included.",
      discountPercent: 15,
      validFrom: "2026-11-15",
      validTo: "2027-02-28",
      roomIds: ["ocean-premier", "aurora-suite", "sunrise-penthouse", "lighthouse-residence"],
      minNights: 2,
      code: "SUN15",
      accent: "brass"
    },
    {
      id: "honeymoon-bloom",
      title: "Honeymoon in Bloom",
      subtitle: "20% off suites + dinner for two",
      description:
        "A suite, flowers in the room, a candlelit dinner on the terrace and a late check-out at 2 PM. Twenty percent off the room rate for stays of two nights or longer.",
      discountPercent: 20,
      validFrom: "2026-11-01",
      validTo: "2027-03-31",
      roomIds: ["aurora-suite", "teakwood-villa", "sunrise-penthouse"],
      minNights: 2,
      code: "BLOOM20",
      accent: "rose"
    },
    {
      id: "family-tide",
      title: "Family Tide",
      subtitle: "12% off family suites",
      description:
        "Book three nights or more in a family suite and take 12% off, with breakfast for four and a free kids' club pass. Extra beds for children under six are complimentary.",
      discountPercent: 12,
      validFrom: "2026-11-15",
      validTo: "2027-01-31",
      roomIds: ["coral-family", "lagoon-twin"],
      minNights: 3,
      code: "TIDE12",
      accent: "sea"
    },
    {
      id: "weekday-escape",
      title: "Weekday Escape",
      subtitle: "10% off Sunday to Wednesday",
      description:
        "The coast is quieter midweek. Stay two nights or more starting on a Sunday, Monday or Tuesday and save 10% on any room, breakfast included.",
      discountPercent: 10,
      validFrom: "2026-11-01",
      validTo: "2027-04-30",
      roomIds: ["bay-deluxe", "ocean-premier", "lagoon-twin", "coral-family", "teakwood-villa"],
      minNights: 2,
      checkInDays: ["Sun", "Mon", "Tue"],
      code: "MIDWEEK10",
      accent: "sand"
    }
  ];

  var AMENITIES = [
    { icon: "waves", title: "Private beach access", text: "A short boardwalk through the palms to a quiet stretch of sand." },
    { icon: "droplets", title: "Lagoon pool", text: "18-metre pool, shaded loungers and a shallow children's edge." },
    { icon: "utensils", title: "Two restaurants", text: "Sea-facing dining and a wood-fired grill, both open to guests and visitors." },
    { icon: "flower-2", title: "Bay Spa", text: "Four treatment rooms, local mustard oil and a steam room." },
    { icon: "bike", title: "Bicycles & kayaks", text: "Complimentary for guests; Marine Drive is flat and made for slow rides." },
    { icon: "plane", title: "Airport transfers", text: "Cox's Bazar airport is 20 minutes away; we meet you at arrivals." },
    { icon: "baby", title: "Family care", text: "Cots, step stools, a kids' club and early dinners on request." },
    { icon: "wifi", title: "Fibre Wi-Fi", text: "Fast enough for calls in every room, villa and by the pool." }
  ];

  var DINING = [
    {
      id: "bay-terrace",
      name: "The Bay Terrace",
      cuisine: "Coastal Bangladeshi",
      hours: "7:00 AM – 10:30 PM",
      note: "Breakfast, lunch and dinner · sea-facing terrace",
      image: photo("1559339352-11d035aa65de", 1200, 900),
      alt: "Sea-facing terrace restaurant with white tables at dusk",
      menu: [
        { name: "Chittagong mezbani beef", price: 950 },
        { name: "Grilled bay fish, mustard & lime", price: 1250 },
        { name: "Shorshe ilish with steamed rice", price: 1150 },
        { name: "Coconut panna cotta", price: 380 }
      ]
    },
    {
      id: "ember-salt",
      name: "Ember & Salt",
      cuisine: "Wood-fired grill",
      hours: "6:00 PM – 11:30 PM",
      note: "Dinner only · reservations recommended",
      image: photo("1517248135467-4c7edcad34c4", 1200, 900),
      alt: "Moody wood-panelled grill restaurant with candlelit tables",
      menu: [
        { name: "Coastal seafood platter for two", price: 3400 },
        { name: "Charred pomfret, burnt lime", price: 1650 },
        { name: "Smoked duck breast", price: 1850 },
        { name: "Date & tamarind pudding", price: 420 }
      ]
    },
    {
      id: "palm-court",
      name: "Palm Court Café",
      cuisine: "Coffee, tea & light plates",
      hours: "8:00 AM – 9:00 PM",
      note: "All day · no reservation needed",
      image: photo("1552566626-52f8b828add9", 1200, 900),
      alt: "Warm café interior with timber tables and hanging lights",
      menu: [
        { name: "Sylhet leaf tea, cardamom", price: 180 },
        { name: "Espresso / flat white", price: 260 },
        { name: "Avocado & egg on sourdough", price: 620 },
        { name: "Saffron cheesecake", price: 390 }
      ]
    }
  ];

  var EXPERIENCES = [
    {
      id: "sunrise-walk",
      title: "Sunrise beach walk",
      meta: "60 minutes · free for guests",
      text: "Meet our naturalist at the boardwalk at 5:40 AM. Barefoot on cold sand, past the fishing boats, back for breakfast.",
      image: photo("1507525428034-b723cf961d3e", 900, 1100),
      alt: "Sunrise over a wide beach with gentle surf"
    },
    {
      id: "marine-drive",
      title: "Marine Drive by bicycle",
      meta: "2–3 hours · bicycles included",
      text: "Eighty kilometres of road where the hill meets the sea. We pack water and point you to the quiet stretches.",
      image: photo("1500375592092-40eb2168fd21", 900, 1100),
      alt: "Ocean swell breaking under a pale sky"
    },
    {
      id: "sonadia",
      title: "Sonadia Island boat trip",
      meta: "Half day · ৳2,400 per person",
      text: "A traditional boat to a spit of sand where the only sound is water. Lunch of grilled fish on the beach.",
      image: photo("1505228395891-9a51e7e86bf6", 900, 1100),
      alt: "Aerial view of turquoise shallows with small fishing boats"
    },
    {
      id: "bay-spa",
      title: "Bay Spa ritual",
      meta: "90 minutes · ৳3,800",
      text: "Warm mustard oil, a full-body massage and a steam room afterwards. Book a day ahead for sunset slots.",
      image: photo("1544161515-4ab6ce6db874", 900, 1100),
      alt: "Massage therapist working with warm oil in a spa"
    },
    {
      id: "seafood-table",
      title: "The fisherman's table",
      meta: "Evening · ৳4,200 for two",
      text: "Choose your fish at the morning catch, then sit down while our kitchen grills it over coconut husk.",
      image: photo("1555939594-58d7cb561ad1", 900, 1100),
      alt: "Grilled seafood platter with chilli and lime on a dark table"
    },
    {
      id: "hill-country",
      title: "Hill-country day trip",
      meta: "Full day · ৳6,500 per person",
      text: "Leave the coast early for the bamboo hills behind Ramu and be back for tea. Includes lunch and a guide.",
      image: photo("1544735716-392fe2489ffa", 900, 1100),
      alt: "Palm trees on a sandy shoreline under a blue sky"
    }
  ];

  var REVIEWS = [
    {
      name: "Nusrat Jahan",
      city: "Dhaka",
      rating: 5,
      date: "February 2026",
      stay: "Ocean View Premier",
      text:
        "We came for two nights and stayed four. The balcony is the whole point — coffee at sunrise, the sea doing its thing. Staff remembered our names and our tea order by day two.",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80"
    },
    {
      name: "Arif Hossain",
      city: "Chattogram",
      rating: 5,
      date: "January 2026",
      stay: "Teakwood Villa",
      text:
        "The villa is genuinely private, which is rare. Plunge pool in the afternoon, outdoor shower at night, breakfast in a basket at 9. Worth every taka for an anniversary.",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80"
    },
    {
      name: "Sadia Rahman",
      city: "Sylhet",
      rating: 5,
      date: "December 2025",
      stay: "Coral Family Suite",
      text:
        "Travelling with a four-year-old and my parents, and it worked. They set up the cot before we arrived and the kids' club bought us two quiet afternoons.",
      avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=120&h=120&q=80"
    },
    {
      name: "Tanvir Ahmed",
      city: "London",
      rating: 4,
      date: "December 2025",
      stay: "Sunrise Penthouse",
      text:
        "Booked on WhatsApp from London and it was painless — the advance went through bKash with a cousin's help, and everything was confirmed in an hour. The terrace at 6 AM is the memory I brought home.",
      avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=120&h=120&q=80"
    },
    {
      name: "Farhana Kabir",
      city: "Dhaka",
      rating: 5,
      date: "November 2025",
      stay: "Aurora Suite",
      text:
        "The kind of hotel that does not try too hard. Simple food cooked properly, quiet music, no queue at breakfast. The honeymoon dinner on the terrace was a lovely surprise.",
      avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&h=120&q=80"
    },
    {
      name: "Rezaul Karim",
      city: "Khulna",
      rating: 4,
      date: "October 2025",
      stay: "Bay Deluxe",
      text:
        "Great value for what you get. The garden room is cooler than the sea-facing ones in the afternoon, which the staff warned us about — good advice. Breakfast paratha was excellent.",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80"
    }
  ];

  var GALLERY = [
    { src: photo("1540541338287-41700207dee6", 1000, 1250), alt: "Aerial view of the resort pool meeting the sea", tall: true },
    { src: photo("1559339352-11d035aa65de", 1000, 800), alt: "The Bay Terrace restaurant at dusk" },
    { src: photo("1611892440504-42a792e24d32", 1000, 800), alt: "Teakwood Villa bedroom with garden doors open" },
    { src: photo("1519046904884-53103b34b206", 1000, 1250), alt: "Palm trees leaning over the beach", tall: true },
    { src: photo("1602002418082-a4443e081dd1", 1000, 800), alt: "Freestanding bath overlooking the sea" },
    { src: photo("1596178065887-1198b6148b2b", 1000, 800), alt: "Garden pool framed by palms and frangipani" },
    { src: photo("1507525428034-b723cf961d3e", 1000, 1250), alt: "Sunrise over the Bay of Bengal", tall: true },
    { src: photo("1551882547-ff40c63fe5fa", 1000, 800), alt: "Pool terrace with palms at sunset" },
    { src: photo("1571003123894-1f0594d2b5d9", 1000, 800), alt: "Infinity pool at dusk with cabanas" },
    { src: photo("1520454974749-611b7248ffdb", 1000, 1250), alt: "A single palm on the shoreline", tall: true }
  ];

  var FAQS = [
    {
      q: "What are the check-in and check-out times?",
      a: "Check-in opens at 2:00 PM and check-out is by 12:00 noon. Early check-in and late check-out are free when the room allows — ask us on WhatsApp the day before you travel and we will hold it if we can."
    },
    {
      q: "Do you charge for children?",
      a: "Children under six stay free when sharing with parents using existing bedding. Ages six to eleven pay ৳1,200 per night for an extra bed, including breakfast. Please tell us ages when you request the room so we can set it up properly."
    },
    {
      q: "How does the advance payment work?",
      a: "Reception confirms availability on WhatsApp, then asks for a 30% advance by bKash or bank transfer. Your dates are held for 12 hours while you pay. The balance is settled at the desk on arrival — cards and cash both work."
    },
    {
      q: "What is your cancellation policy?",
      a: "Cancel more than seven days before arrival and the advance is refunded in full, or held as credit for a year. Between seven days and 48 hours, we refund half. Inside 48 hours the advance is not refundable, but we will always try to move your dates instead."
    },
    {
      q: "Is the beach private?",
      a: "The beach is public, as all beaches in Bangladesh are, but our boardwalk opens onto the quietest stretch in Kolatoli. It is a three-minute walk through the palms and there are no vendors on our side."
    },
    {
      q: "Can you arrange airport pickup?",
      a: "Yes. Cox's Bazar airport is 20 minutes away. A car and driver is ৳1,200 each way, free for Sunrise Penthouse and The Lighthouse Residence stays of three nights or more. Send us your flight number when you book."
    }
  ];

  var TIPS = [
    { title: "Getting here", text: "Fly into Cox's Bazar (CXB) — 20 minutes by car. From Dhaka, overnight buses leave every hour and take 9–11 hours." },
    { title: "Best months", text: "November to February is dry and calm. March to May is hot but the sea is flat and clear. We close the beach side during the monsoon in June–July." },
    { title: "What to pack", text: "Linen, sandals, high-factor sunscreen and a light layer for evenings. The resort lends umbrellas and beach mats; you do not need to bring towels." },
    { title: "Local etiquette", text: "Swimwear is fine on the beach and by the pool. When walking into town or the market, shoulders and knees covered is the comfortable choice." }
  ];

  window.HOTEL = {
    rooms: ROOMS,
    offers: OFFERS,
    amenities: AMENITIES,
    dining: DINING,
    experiences: EXPERIENCES,
    reviews: REVIEWS,
    gallery: GALLERY,
    faqs: FAQS,
    tips: TIPS,
    stats: [
      { value: "42", label: "Rooms, suites & villas" },
      { value: "4.9", label: "Guest rating", sub: "612 verified stays" },
      { value: "18", label: "Years on this coast" },
      { value: "3", label: "Restaurants & bars" }
    ],
    photo: photo
  };
})();
