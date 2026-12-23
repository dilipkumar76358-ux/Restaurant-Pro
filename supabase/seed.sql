-- =============================================================================
-- RestaurantPro (Pista House Kurnool) — Demonstration Seed Data
-- Run AFTER 0001_schema_and_rls.sql and 0002_storage.sql.
-- Safe to re-run (idempotent via ON CONFLICT DO NOTHING).
--
-- IMPORTANT: Contains demonstration menu items & placeholder contact info only.
-- Replace with verified Pista House Kurnool data via the Admin Dashboard.
-- =============================================================================

do $$
declare
  v_restaurant_id uuid;
  v_cat_biryani uuid;
  v_cat_starters uuid;
  v_cat_kebabs uuid;
  v_cat_curries uuid;
  v_cat_breads uuid;
  v_cat_desserts uuid;
  v_cat_beverages uuid;
begin
  -- 1. Restaurant record
  insert into public.restaurants (slug, name, city, state, country, is_active)
  values ('pista-house-kurnool', 'Pista House', 'Kurnool', 'Andhra Pradesh', 'India', true)
  on conflict (slug) do update set name = excluded.name
  returning id into v_restaurant_id;

  -- 2. Settings record
  insert into public.restaurant_settings (
    restaurant_id,
    display_name,
    tagline,
    phone,
    email,
    address_line_1,
    address_line_2,
    opening_hours_json,
    delivery_enabled,
    takeaway_enabled,
    delivery_fee_inr,
    announcement_text,
    announcement_active,
    homepage_intro_title,
    homepage_intro_body
  )
  values (
    v_restaurant_id,
    'Pista House',
    'Hyderabadi Dum Craft, Served in Kurnool',
    '+91 00000 00000 (Placeholder)',
    'hello@pistahouse-kurnool.example',
    'Sample Address — Main Road, Near Raj Vihar',
    'Kurnool, Andhra Pradesh 518001, India',
    '[{"days":"Monday – Thursday","hours":"12:00 PM – 10:30 PM (Sample)"},{"days":"Friday – Sunday","hours":"12:00 PM – 11:30 PM (Sample)"}]'::jsonb,
    true,
    true,
    40,
    'Demo Mode: Menu prices and offers shown are sample data.',
    false,
    'A Royal Welcome to Kurnool',
    'Inspired by centuries-old Hyderabadi kitchens, Pista House brings patient slow cooking, fragrant saffron rice, and generous hospitality together under one roof in Kurnool, Andhra Pradesh.'
  )
  on conflict (restaurant_id) do nothing;

  -- 3. Menu categories
  insert into public.menu_categories (restaurant_id, slug, name, sort_order, is_active) values
    (v_restaurant_id, 'biryani', 'Biryani', 1, true),
    (v_restaurant_id, 'starters', 'Starters', 2, true),
    (v_restaurant_id, 'kebabs', 'Kebabs', 3, true),
    (v_restaurant_id, 'curries', 'Curries', 4, true),
    (v_restaurant_id, 'indian-breads', 'Indian Breads', 5, true),
    (v_restaurant_id, 'desserts', 'Desserts', 6, true),
    (v_restaurant_id, 'beverages', 'Beverages', 7, true)
  on conflict (restaurant_id, slug) do nothing;

  select id into v_cat_biryani from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'biryani';
  select id into v_cat_starters from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'starters';
  select id into v_cat_kebabs from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'kebabs';
  select id into v_cat_curries from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'curries';
  select id into v_cat_breads from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'indian-breads';
  select id into v_cat_desserts from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'desserts';
  select id into v_cat_beverages from public.menu_categories where restaurant_id = v_restaurant_id and slug = 'beverages';

  -- 4. Demonstration menu items (using existing local optimized /images/menu/* assets)
  insert into public.menu_items (
    restaurant_id, category_id, slug, name, description, long_description, price_inr,
    dietary, availability, spice_level, portion_size, highlights, serving_note,
    image_url, is_popular, is_signature, is_published, is_active, sort_order
  ) values
    (v_restaurant_id, v_cat_biryani, 'zafrani-mutton-dum-biryani', 'Zafrani Mutton Dum Biryani',
      'Slow-cooked tender goat marinated overnight in saffron, caramelized onions, and house-ground Deccan spices, sealed under aged basmati rice.',
      'Our showcase demonstration dish highlights the classic Hyderabadi kacchi dum style beneath fragrant long-grain basmati rice laced with saffron milk and fresh mint.',
      440, 'non-veg', 'available', 2, 'Regular (Serves 1–2)',
      array['Slow dum-cooked','Includes mirchi ka salan','Chilled burhani raita'],
      'Served with mirchi ka salan & raita',
      '/images/menu/biryani/zafrani-mutton-dum-biryani.jpg', true, true, true, true, 1),
    (v_restaurant_id, v_cat_biryani, 'chicken-dum-biryani', 'Special Chicken Dum Biryani',
      'Fragrant long-grain basmati rice layered with yogurt-marinated bone-in chicken, fresh mint, and crisp fried onions.',
      'A balanced Hyderabadi-style biryani prepared with aromatic whole spices, tender spiced chicken, saffron-tinted grains, and fresh coriander.',
      340, 'non-veg', 'available', 2, 'Regular (Serves 1–2)',
      array['Aged basmati rice','Aromatic whole spices','Includes salan & raita'],
      'Served with salan & burhani raita',
      '/images/menu/biryani/chicken-dum-biryani.jpg', false, false, true, true, 2),
    (v_restaurant_id, v_cat_biryani, 'nizami-veg-dum-biryani', 'Nizami Subz Dum Biryani',
      'Seasonal vegetables and soft paneer cubes braised in saffron-infused masala and slow-steamed beneath fluffy basmati.',
      'A fragrant vegetarian biryani combining green peas, carrots, cauliflower, and golden paneer finished with caramelized shallots and mint leaves.',
      280, 'veg', 'available', 1, 'Regular (Serves 1–2)',
      array['Vegetarian friendly','Saffron & mint layered','Served with salan'],
      'Served with mirchi ka salan & raita',
      '/images/menu/biryani/nizami-veg-dum-biryani.jpg', false, false, true, true, 3),
    (v_restaurant_id, v_cat_starters, 'royal-hyderabadi-haleem', 'Royal Hyderabadi Haleem',
      'Pounded wheat, lentils, and slow-braised meat finished with clarified ghee, crisp birista, roasted cashews, fresh coriander, and lime.',
      'Inspired by traditional Deccan slow-cooking methods, blending cracked wheat, mixed lentils, and tender braised meat until silky smooth.',
      320, 'non-veg', 'limited', 2, 'Bowl (350 g approx.)',
      array['Topped with golden ghee','Roasted cashew garnish','Fresh lime wedge'],
      'Signature specialty (demonstration listing)',
      '/images/menu/starters/royal-hyderabadi-haleem.jpg', true, true, true, true, 4),
    (v_restaurant_id, v_cat_starters, 'hyderabadi-chicken-65', 'Crispy Chicken 65',
      'Bite-sized spiced chicken tossed with crackling curry leaves, slit green chilies, and tangy garlic-chili glaze.',
      'Marinated in ginger, garlic, and warm red chili spices, crisp-fried and finished over high flame with aromatic curry leaves and fresh lime.',
      290, 'non-veg', 'available', 3, 'Plate (Serves 2)',
      array['High-heat wok toss','Crisp curry leaves','Served with onion rings'],
      'Best enjoyed hot with mint dip',
      '/images/menu/starters/hyderabadi-chicken-65.jpg', false, false, true, true, 5),
    (v_restaurant_id, v_cat_starters, 'paneer-pepper-fry', 'Deccan Paneer 65',
      'Golden cubes of cottage cheese tossed in yogurt, roasted garlic, crushed chili, and fragrant curry leaves.',
      'A crisp vegetarian starter offering bold South Indian spice notes balanced by cooling spiced yogurt and fresh lemon.',
      260, 'veg', 'available', 2, 'Plate (Serves 2)',
      array['Vegetarian starter','Fresh cottage cheese','Tangy curry leaf finish'],
      'Served with pickled red onions',
      '/images/menu/starters/paneer-pepper-fry.jpg', false, false, true, true, 6),
    (v_restaurant_id, v_cat_kebabs, 'charcoal-kebab-platter', 'Deccan Kebab Platter',
      'A sizzling selection of Zafrani Chicken Tikka and Pathar ka Gosht grilled over glowing embers, accompanied by mint chutney and pickled shallots.',
      'A generous sharing platter created for family tables, pairing saffron-marinated charcoal chicken skewers with deeply spiced stone-seared lamb slices.',
      520, 'non-veg', 'available', 2, 'Sharing Platter (Serves 2–3)',
      array['Ember-grilled assortment','Mint-coriander chutney','Pickled shallots & lime'],
      'Ideal for sharing (2–3 guests)',
      '/images/menu/kebabs/charcoal-kebab-platter.jpg', true, false, true, true, 7),
    (v_restaurant_id, v_cat_kebabs, 'paneer-malai-tikka', 'Zafrani Paneer Tikka',
      'Char-grilled cottage cheese medallions marinated in saffron cream, roasted gram flour, and crushed green cardamom.',
      'Soft paneer blocks layered between sweet bell peppers and charred onions, gently roasted in a clay tandoor.',
      295, 'veg', 'available', 1, '6 Skewered Pieces',
      array['Clay-tandoor roasted','Saffron cream marinade','Served with green chutney'],
      'Mild and aromatic vegetarian kebab',
      '/images/menu/kebabs/paneer-malai-tikka.jpg', false, false, true, true, 8),
    (v_restaurant_id, v_cat_kebabs, 'pathar-ka-gosht', 'Pathar ka Gosht',
      'Thinly sliced marinated lamb slow-seared on a heated granite slab with black stone flower, warm cloves, and smoky ghee.',
      'An iconic Hyderabadi delicacy noted for its velvety texture and delicate smoky aroma created by slow searing with clarified butter.',
      420, 'non-veg', 'limited', 2, 'Plate (Serves 2)',
      array['Slow stone-seared','Subtle smoky spice blend','Traditional garnish'],
      'Sample limited evening batch',
      '/images/menu/kebabs/pathar-ka-gosht.jpg', false, false, true, true, 9),
    (v_restaurant_id, v_cat_curries, 'hyderabadi-mutton-marag', 'Hyderabadi Mutton Marag',
      'Rich almond-and-cashew scented mutton broth simmered with fragrant whole spices — traditionally served with warm naan.',
      'A velvety ceremonial curry enriched with ground almonds, cashews, white pepper, and green cardamom.',
      360, 'non-veg', 'available', 1, 'Handi (Serves 2)',
      array['Almond & cashew base','Mild aromatic broth','Pairs well with naan'],
      'Recommended with garlic butter naan',
      '/images/menu/curries/hyderabadi-mutton-marag.jpg', false, false, true, true, 10),
    (v_restaurant_id, v_cat_curries, 'baghara-baingan', 'Baghara Baingan & Salan',
      'Heirloom baby brinjals simmered in roasted peanut, white sesame, tamarind, and coconut gravy.',
      'A signature vegetarian Hyderabadi accompaniment balancing nutty depth from roasted sesame and peanuts with tangy tamarind.',
      260, 'veg', 'available', 2, 'Bowl (Serves 2)',
      array['Vegetarian classic','Peanut & sesame gravy','Tamarind-tempered finish'],
      'Classic pairing alongside dum biryani',
      '/images/menu/curries/baghara-baingan.jpg', false, false, true, true, 11),
    (v_restaurant_id, v_cat_curries, 'nizami-chicken-korma', 'Nizami Chicken Korma',
      'Tender chicken gently braised in caramelized onion, yogurt, roasted cashew, and fragrant cardamom gravy.',
      'A lush slow-simmered curry inspired by royal Nizami kitchens, offering mellow sweetness from golden onions and warm fragrant spices.',
      330, 'non-veg', 'unavailable', 1, 'Handi (Serves 2)',
      array['Creamy onion-nut gravy','Slow braised','Demo unavailable state'],
      'Marked unavailable to demonstrate badge state',
      '/images/menu/curries/nizami-chicken-korma.jpg', false, false, true, true, 12),
    (v_restaurant_id, v_cat_breads, 'garlic-butter-naan', 'Tandoori Garlic Butter Naan',
      'Hand-stretched leavened flatbread baked in a clay tandoor and brushed with roasted garlic butter and coriander.',
      'Crisp-bottomed and pillowy inside, finished straight off the tandoor walls with glistening melted butter and roasted garlic.',
      75, 'veg', 'available', null, '1 Fresh Naan',
      array['Clay-oven baked','Roasted garlic butter','Served warm'], '',
      '/images/menu/indian-breads/garlic-butter-naan.jpg', false, false, true, true, 13),
    (v_restaurant_id, v_cat_breads, 'sheermal-saffron-bread', 'Zafrani Sheermal',
      'Soft, lightly sweetened saffron flatbread brushed with warm milk and clarified ghee.',
      'Traditionally paired with rich kormas, marag, or kebabs, lending subtle floral sweetness to savory courses.',
      95, 'veg', 'available', null, '1 Large Flatbread',
      array['Saffron-milk brushed','Delicate sweetness','Ideal with curries'], '',
      '/images/menu/indian-breads/sheermal-saffron-bread.jpg', false, false, true, true, 14),
    (v_restaurant_id, v_cat_breads, 'tandoori-wheat-roti', 'Whole Wheat Tandoori Roti',
      'Simple whole-wheat flatbread blistered over high clay-oven heat, available plain or brushed with ghee.',
      'Light, hearty, and lightly smoky — a wholesome everyday accompaniment for slow-simmered gravies.',
      45, 'veg', 'available', null, '1 Roti',
      array['100% whole wheat','Light char','Ghee option on request'], '',
      '/images/menu/indian-breads/tandoori-wheat-roti.jpg', false, false, true, true, 15),
    (v_restaurant_id, v_cat_desserts, 'shahi-double-ka-meetha', 'Shahi Double ka Meetha',
      'Ghee-toasted brioche steeped in cardamom-saffron syrup, layered with velvet rabri, crushed green pistachios, and dried rose petals.',
      'A celebratory Hyderabadi dessert finished with reduced saffron cream, slivered nuts, and delicate floral aroma.',
      220, 'veg', 'available', null, 'Individual Brass Bowl',
      array['Saffron rabri layer','Crushed green pistachios','Served warm'],
      'Served warm',
      '/images/menu/desserts/shahi-double-ka-meetha.jpg', true, true, true, true, 16),
    (v_restaurant_id, v_cat_desserts, 'qubani-ka-meetha', 'Qubani ka Meetha',
      'Slow-stewed Hunza apricots infused with rosewater, served warm with chilled fresh malai cream.',
      'Tangy-sweet dried apricots simmered patiently until jammy and jewel-toned, contrasted against cool velvety malai.',
      210, 'veg', 'limited', null, 'Individual Bowl',
      array['Slow-stewed apricots','Served with fresh malai','Rosewater aroma'],
      'Limited daily demo batch',
      '/images/menu/desserts/qubani-ka-meetha.jpg', false, false, true, true, 17),
    (v_restaurant_id, v_cat_desserts, 'zafrani-phirni', 'Zafrani Matka Phirni',
      'Chilled ground-rice custard gently scented with Kashmiri saffron, green cardamom, and toasted almonds.',
      'Set slowly inside a small earthen bowl, finished with slivered pistachios and a whisper of rosewater.',
      180, 'veg', 'available', null, 'Chilled Earthen Cup',
      array['Served chilled','Saffron & cardamom','Nutty pistachio garnish'], '',
      '/images/menu/desserts/zafrani-phirni.jpg', false, false, true, true, 18),
    (v_restaurant_id, v_cat_beverages, 'irani-dum-chai', 'Zafrani Irani Dum Chai',
      'Creamy slow-reduced tea steeped with green cardamom and a whisper of saffron.',
      'Velvety boiled milk combined with brisk Assam tea decoction poured hot with a subtle saffron aroma.',
      80, 'veg', 'available', null, 'Porcelain Cup (150 ml)',
      array['Slow-reduced milk','Cardamom & saffron','Served piping hot'], '',
      '/images/menu/beverages/irani-dum-chai.jpg', false, false, true, true, 19),
    (v_restaurant_id, v_cat_beverages, 'rose-badam-sharbat', 'Rose & Almond Sharbat',
      'Chilled house milk drink delicately perfumed with Damascus rose syrup, crushed pistachios, and soaked almonds.',
      'A soothing cooling beverage balancing gentle floral sweetness with finely ground nuts.',
      130, 'veg', 'available', null, 'Tall Glass (250 ml)',
      array['Served chilled','Crushed pistachios','Cooling floral finish'], '',
      '/images/menu/beverages/rose-badam-sharbat.jpg', false, false, true, true, 20),
    (v_restaurant_id, v_cat_beverages, 'mint-lime-cooler', 'Fresh Mint & Lime Cooler',
      'Sparkling lemon cooler muddled with garden mint leaves, roasted cumin pinch, and light cane syrup.',
      'Crisp, tangy, and revitalizing — ideal as a palate cleanser alongside charcoal kebabs and dum biryani.',
      110, 'veg', 'available', null, 'Tall Glass (300 ml)',
      array['Fresh squeezed lime','Garden mint','Served over ice'], '',
      '/images/menu/beverages/mint-lime-cooler.jpg', false, false, true, true, 21)
  on conflict (restaurant_id, slug) do nothing;
end $$;

-- -----------------------------------------------------------------------------
-- MANUAL ADMIN PROVISIONING (Run AFTER registering your account in the app)
-- Replace 'you@example.com' with your real email address.
-- NEVER grant platform_super_admin through public registration.
-- -----------------------------------------------------------------------------
--
-- Option A: Grant Platform Super Admin (manages all restaurants)
--   update public.profiles set is_super_admin = true where email = 'you@example.com';
--
-- Option B: Grant Restaurant Admin for Pista House Kurnool only
--   insert into public.restaurant_staff (restaurant_id, user_id, role, is_active)
--   select r.id, u.id, 'restaurant_admin', true
--   from public.restaurants r
--   join auth.users u on u.email = 'manager@example.com'
--   where r.slug = 'pista-house-kurnool'
--   on conflict (restaurant_id, user_id) do update set role = excluded.role, is_active = true;
