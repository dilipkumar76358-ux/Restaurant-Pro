import type { DishCategory, MenuItem } from "@/types/restaurant";

export const MENU_CATEGORIES: DishCategory[] = [
  "Biryani",
  "Starters",
  "Kebabs",
  "Curries",
  "Indian Breads",
  "Desserts",
  "Beverages",
];

/**
 * Demonstration menu data for Phase 2 UI only.
 * These items, descriptions, availability statuses, INR prices, and local
 * photos under /images/menu/ are illustrative demonstration assets only and
 * do NOT represent Pista House's verified menu or actual restaurant photography.
 * See public/images/menu/CREDITS.md for image attributions.
 */
export const SAMPLE_MENU_ITEMS: MenuItem[] = [
  // ─── Biryani ────────────────────────────────────────────────────────────────
  {
    id: "zafrani-mutton-dum-biryani",
    name: "Zafrani Mutton Dum Biryani",
    category: "Biryani",
    description:
      "Slow-cooked tender goat marinated overnight in saffron, caramelized onions, and house-ground Deccan spices, sealed under aged basmati rice.",
    longDescription:
      "Our showcase demonstration dish highlights the classic Hyderabadi kacchi dum style: spiced goat pieces gently steamed inside a sealed handi beneath fragrant long-grain basmati rice laced with saffron milk, fresh mint, and golden fried onions.",
    priceInr: 440,
    dietary: "non-veg",
    availability: "available",
    spiceLevel: 2,
    portionSize: "Regular (Serves 1–2)",
    highlights: ["Slow dum-cooked", "Includes mirchi ka salan", "Chilled burhani raita"],
    isPopular: true,
    isSignature: true,
    servingNote: "Served with mirchi ka salan & raita",
    image: "/images/menu/biryani/zafrani-mutton-dum-biryani.jpg",
  },
  {
    id: "chicken-dum-biryani",
    name: "Special Chicken Dum Biryani",
    category: "Biryani",
    description:
      "Fragrant long-grain basmati rice layered with yogurt-marinated bone-in chicken, fresh mint, and crisp fried onions.",
    longDescription:
      "A balanced Hyderabadi-style biryani prepared with aromatic whole spices, tender spiced chicken, saffron-tinted grains, and fresh coriander finished under slow steam.",
    priceInr: 340,
    dietary: "non-veg",
    availability: "available",
    spiceLevel: 2,
    portionSize: "Regular (Serves 1–2)",
    highlights: ["Aged basmati rice", "Aromatic whole spices", "Includes salan & raita"],
    servingNote: "Served with salan & burhani raita",
    image: "/images/menu/biryani/chicken-dum-biryani.jpg",
  },
  {
    id: "nizami-veg-dum-biryani",
    name: "Nizami Subz Dum Biryani",
    category: "Biryani",
    description:
      "Seasonal vegetables and soft paneer cubes braised in saffron-infused masala and slow-steamed beneath fluffy basmati.",
    longDescription:
      "A fragrant vegetarian biryani combining green peas, carrots, cauliflower, and golden paneer finished with caramelized shallots, mint leaves, and warm cardamom notes.",
    priceInr: 280,
    dietary: "veg",
    availability: "available",
    spiceLevel: 1,
    portionSize: "Regular (Serves 1–2)",
    highlights: ["Vegetarian friendly", "Saffron & mint layered", "Served with salan"],
    servingNote: "Served with mirchi ka salan & raita",
    image: "/images/menu/biryani/nizami-veg-dum-biryani.jpg",
  },

  // ─── Starters ───────────────────────────────────────────────────────────────
  {
    id: "royal-hyderabadi-haleem",
    name: "Royal Hyderabadi Haleem",
    category: "Starters",
    description:
      "Pounded wheat, lentils, and slow-braised meat finished with clarified ghee, crisp birista, roasted cashews, fresh coriander, and lime.",
    longDescription:
      "Inspired by traditional Deccan slow-cooking methods, this rich savory stew blends cracked wheat, mixed lentils, and tender braised meat until silky smooth, crowned with warm ghee and crunchy fried onions.",
    priceInr: 320,
    dietary: "non-veg",
    availability: "limited",
    spiceLevel: 2,
    portionSize: "Bowl (350 g approx.)",
    highlights: ["Topped with golden ghee", "Roasted cashew garnish", "Fresh lime wedge"],
    isPopular: true,
    isSignature: true,
    servingNote: "Signature specialty (demonstration listing)",
    image: "/images/menu/starters/royal-hyderabadi-haleem.jpg",
  },
  {
    id: "hyderabadi-chicken-65",
    name: "Crispy Chicken 65",
    category: "Starters",
    description:
      "Bite-sized spiced chicken tossed with crackling curry leaves, slit green chilies, and tangy garlic-chili glaze.",
    longDescription:
      "Marinated in ginger, garlic, and warm red chili spices, crisp-fried and finished over high flame with aromatic curry leaves and fresh lime for a vibrant Hyderabadi starter.",
    priceInr: 290,
    dietary: "non-veg",
    availability: "available",
    spiceLevel: 3,
    portionSize: "Plate (Serves 2)",
    highlights: ["High-heat wok toss", "Crisp curry leaves", "Served with onion rings"],
    servingNote: "Best enjoyed hot with mint dip",
    image: "/images/menu/starters/hyderabadi-chicken-65.jpg",
  },
  {
    id: "paneer-pepper-fry",
    name: "Deccan Paneer 65",
    category: "Starters",
    description:
      "Golden cubes of cottage cheese tossed in yogurt, roasted garlic, crushed chili, and fragrant curry leaves.",
    longDescription:
      "A crisp vegetarian starter offering bold South Indian spice notes balanced by cooling spiced yogurt and bright fresh lemon.",
    priceInr: 260,
    dietary: "veg",
    availability: "available",
    spiceLevel: 2,
    portionSize: "Plate (Serves 2)",
    highlights: ["Vegetarian starter", "Fresh cottage cheese", "Tangy curry leaf finish"],
    servingNote: "Served with pickled red onions",
    image: "/images/menu/starters/paneer-pepper-fry.jpg",
  },

  // ─── Kebabs ─────────────────────────────────────────────────────────────────
  {
    id: "charcoal-kebab-platter",
    name: "Deccan Kebab Platter",
    category: "Kebabs",
    description:
      "A sizzling selection of Zafrani Chicken Tikka and Pathar ka Gosht grilled over glowing embers, accompanied by mint chutney and pickled shallots.",
    longDescription:
      "A generous sharing platter created for family tables, pairing saffron-marinated charcoal chicken skewers with deeply spiced stone-seared lamb slices and crisp house accompaniments.",
    priceInr: 520,
    dietary: "non-veg",
    availability: "available",
    spiceLevel: 2,
    portionSize: "Sharing Platter (Serves 2–3)",
    highlights: ["Ember-grilled assortment", "Mint-coriander chutney", "Pickled shallots & lime"],
    isPopular: true,
    servingNote: "Ideal for sharing (2–3 guests)",
    image: "/images/menu/kebabs/charcoal-kebab-platter.jpg",
  },
  {
    id: "paneer-malai-tikka",
    name: "Zafrani Paneer Tikka",
    category: "Kebabs",
    description:
      "Char-grilled cottage cheese medallions marinated in saffron cream, roasted gram flour, and crushed green cardamom.",
    longDescription:
      "Soft paneer blocks layered between sweet bell peppers and charred onions, gently roasted in a clay tandoor until lightly blistered and smoky.",
    priceInr: 295,
    dietary: "veg",
    availability: "available",
    spiceLevel: 1,
    portionSize: "6 Skewered Pieces",
    highlights: ["Clay-tandoor roasted", "Saffron cream marinade", "Served with green chutney"],
    servingNote: "Mild and aromatic vegetarian kebab",
    image: "/images/menu/kebabs/paneer-malai-tikka.jpg",
  },
  {
    id: "pathar-ka-gosht",
    name: "Pathar ka Gosht",
    category: "Kebabs",
    description:
      "Thinly sliced marinated lamb slow-seared on a heated granite slab with black stone flower, warm cloves, and smoky ghee.",
    longDescription:
      "An iconic Hyderabadi delicacy noted for its velvety texture and delicate smoky aroma created by slow searing with clarified butter and royal kabab spices.",
    priceInr: 420,
    dietary: "non-veg",
    availability: "limited",
    spiceLevel: 2,
    portionSize: "Plate (Serves 2)",
    highlights: ["Slow stone-seared", "Subtle smoky spice blend", "Traditional garnish"],
    servingNote: "Sample limited evening batch",
    image: "/images/menu/kebabs/pathar-ka-gosht.jpg",
  },

  // ─── Curries ────────────────────────────────────────────────────────────────
  {
    id: "hyderabadi-mutton-marag",
    name: "Hyderabadi Mutton Marag",
    category: "Curries",
    description:
      "Rich almond-and-cashew scented mutton broth simmered with fragrant whole spices — traditionally served with warm naan.",
    longDescription:
      "A velvety ceremonial curry enriched with ground almonds, cashews, white pepper, and green cardamom, yielding a comforting and aromatic gravy.",
    priceInr: 360,
    dietary: "non-veg",
    availability: "available",
    spiceLevel: 1,
    portionSize: "Handi (Serves 2)",
    highlights: ["Almond & cashew base", "Mild aromatic broth", "Pairs well with naan"],
    servingNote: "Recommended with garlic butter naan",
    image: "/images/menu/curries/hyderabadi-mutton-marag.jpg",
  },
  {
    id: "baghara-baingan",
    name: "Baghara Baingan & Salan",
    category: "Curries",
    description:
      "Heirloom baby brinjals simmered in roasted peanut, white sesame, tamarind, and coconut gravy.",
    longDescription:
      "A signature vegetarian Hyderabadi accompaniment balancing nutty depth from roasted sesame and peanuts with tangy tamarind and gentle tempering spices.",
    priceInr: 260,
    dietary: "veg",
    availability: "available",
    spiceLevel: 2,
    portionSize: "Bowl (Serves 2)",
    highlights: ["Vegetarian classic", "Peanut & sesame gravy", "Tamarind-tempered finish"],
    servingNote: "Classic pairing alongside dum biryani",
    image: "/images/menu/curries/baghara-baingan.jpg",
  },
  {
    id: "nizami-chicken-korma",
    name: "Nizami Chicken Korma",
    category: "Curries",
    description:
      "Tender chicken gently braised in caramelized onion, yogurt, roasted cashew, and fragrant cardamom gravy.",
    longDescription:
      "A lush slow-simmered curry inspired by royal Nizami kitchens, offering mellow sweetness from golden onions and warm fragrant spices.",
    priceInr: 330,
    dietary: "non-veg",
    availability: "unavailable",
    spiceLevel: 1,
    portionSize: "Handi (Serves 2)",
    highlights: ["Creamy onion-nut gravy", "Slow braised", "Demo unavailable state"],
    servingNote: "Marked unavailable to demonstrate badge state",
    image: "/images/menu/curries/nizami-chicken-korma.jpg",
  },

  // ─── Indian Breads ──────────────────────────────────────────────────────────
  {
    id: "garlic-butter-naan",
    name: "Tandoori Garlic Butter Naan",
    category: "Indian Breads",
    description:
      "Hand-stretched leavened flatbread baked in a clay tandoor and brushed with roasted garlic butter and coriander.",
    longDescription:
      "Crisp-bottomed and pillowy inside, finished straight off the tandoor walls with glistening melted butter, minced roasted garlic, and fresh cilantro.",
    priceInr: 75,
    dietary: "veg",
    availability: "available",
    portionSize: "1 Fresh Naan",
    highlights: ["Clay-oven baked", "Roasted garlic butter", "Served warm"],
    image: "/images/menu/indian-breads/garlic-butter-naan.jpg",
  },
  {
    id: "sheermal-saffron-bread",
    name: "Zafrani Sheermal",
    category: "Indian Breads",
    description:
      "Soft, lightly sweetened saffron flatbread brushed with warm milk and clarified ghee.",
    longDescription:
      "Traditionally paired with rich kormas, marag, or kebabs, this golden Mughlai-Deccan bread lends subtle floral sweetness to savory courses.",
    priceInr: 95,
    dietary: "veg",
    availability: "available",
    portionSize: "1 Large Flatbread",
    highlights: ["Saffron-milk brushed", "Delicate sweetness", "Ideal with curries"],
    image: "/images/menu/indian-breads/sheermal-saffron-bread.jpg",
  },
  {
    id: "tandoori-wheat-roti",
    name: "Whole Wheat Tandoori Roti",
    category: "Indian Breads",
    description:
      "Simple whole-wheat flatbread blistered over high clay-oven heat, available plain or brushed with ghee.",
    longDescription:
      "Light, hearty, and lightly smoky — a wholesome everyday accompaniment for our rich slow-simmered gravies.",
    priceInr: 45,
    dietary: "veg",
    availability: "available",
    portionSize: "1 Roti",
    highlights: ["100% whole wheat", "Light char", "Ghee option on request"],
    image: "/images/menu/indian-breads/tandoori-wheat-roti.jpg",
  },

  // ─── Desserts ───────────────────────────────────────────────────────────────
  {
    id: "shahi-double-ka-meetha",
    name: "Shahi Double ka Meetha",
    category: "Desserts",
    description:
      "Ghee-toasted brioche steeped in cardamom-saffron syrup, layered with velvet rabri, crushed green pistachios, and dried rose petals.",
    longDescription:
      "A celebratory Hyderabadi dessert finished with reduced saffron cream, slivered nuts, and delicate floral aroma — rich, comforting, and served warm.",
    priceInr: 220,
    dietary: "veg",
    availability: "available",
    portionSize: "Individual Brass Bowl",
    highlights: ["Saffron rabri layer", "Crushed green pistachios", "Served warm"],
    isPopular: true,
    isSignature: true,
    servingNote: "Served warm",
    image: "/images/menu/desserts/shahi-double-ka-meetha.jpg",
  },
  {
    id: "qubani-ka-meetha",
    name: "Qubani ka Meetha",
    category: "Desserts",
    description:
      "Slow-stewed Hunza apricots infused with rosewater, served warm with chilled fresh malai cream.",
    longDescription:
      "Tangy-sweet dried apricots simmered patiently until jammy and jewel-toned, contrasted beautifully against cool velvety malai.",
    priceInr: 210,
    dietary: "veg",
    availability: "limited",
    portionSize: "Individual Bowl",
    highlights: ["Slow-stewed apricots", "Served with fresh malai", "Rosewater aroma"],
    servingNote: "Limited daily demo batch",
    image: "/images/menu/desserts/qubani-ka-meetha.jpg",
  },
  {
    id: "zafrani-phirni",
    name: "Zafrani Matka Phirni",
    category: "Desserts",
    description:
      "Chilled ground-rice custard gently scented with Kashmiri saffron, green cardamom, and toasted almonds.",
    longDescription:
      "Set slowly inside a small earthen bowl so it stays refreshingly cool, finished with slivered pistachios and a whisper of rosewater.",
    priceInr: 180,
    dietary: "veg",
    availability: "available",
    portionSize: "Chilled Earthen Cup",
    highlights: ["Served chilled", "Saffron & cardamom", "Nutty pistachio garnish"],
    image: "/images/menu/desserts/zafrani-phirni.jpg",
  },

  // ─── Beverages ──────────────────────────────────────────────────────────────
  {
    id: "irani-dum-chai",
    name: "Zafrani Irani Dum Chai",
    category: "Beverages",
    description:
      "Creamy slow-reduced tea steeped with green cardamom and a whisper of saffron.",
    longDescription:
      "An ode to Hyderabad's beloved café culture: velvety boiled milk combined with brisk Assam tea decoction poured hot with a subtle saffron aroma.",
    priceInr: 80,
    dietary: "veg",
    availability: "available",
    portionSize: "Porcelain Cup (150 ml)",
    highlights: ["Slow-reduced milk", "Cardamom & saffron", "Served piping hot"],
    image: "/images/menu/beverages/irani-dum-chai.jpg",
  },
  {
    id: "rose-badam-sharbat",
    name: "Rose & Almond Sharbat",
    category: "Beverages",
    description:
      "Chilled house milk drink delicately perfumed with Damascus rose syrup, crushed pistachios, and soaked almonds.",
    longDescription:
      "A soothing cooling beverage balancing gentle floral sweetness with rich finely ground nuts — perfect alongside spicy starters and biryani.",
    priceInr: 130,
    dietary: "veg",
    availability: "available",
    portionSize: "Tall Glass (250 ml)",
    highlights: ["Served chilled", "Crushed pistachios", "Cooling floral finish"],
    image: "/images/menu/beverages/rose-badam-sharbat.jpg",
  },
  {
    id: "mint-lime-cooler",
    name: "Fresh Mint & Lime Cooler",
    category: "Beverages",
    description:
      "Sparkling lemon cooler muddled with garden mint leaves, roasted cumin pinch, and light cane syrup.",
    longDescription:
      "Crisp, tangy, and revitalizing — ideal as a palate cleanser alongside charcoal kebabs and dum biryani.",
    priceInr: 110,
    dietary: "veg",
    availability: "available",
    portionSize: "Tall Glass (300 ml)",
    highlights: ["Fresh squeezed lime", "Garden mint", "Served over ice"],
    image: "/images/menu/beverages/mint-lime-cooler.jpg",
  },
];

export const POPULAR_DISHES = SAMPLE_MENU_ITEMS.filter((item) => item.isPopular);
