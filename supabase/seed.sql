-- Shobha's Kitchen Intelligence System (SKIS v2.0) — Seed Data
-- 1. Allowed Owner email
-- 2. 2026-2027 Maharashtra Marathi Panchang Calendar
-- 3. 12-Month Mumbai Restaurant Business Intel (4 cards per month = 48 cards)

-- ============================================================================
-- 1. ALLOWED OWNERS
-- ============================================================================

insert into public.allowed_owners (email, display_name)
values ('rushimane741@gmail.com', 'Owner')
on conflict (email) do nothing;

-- ============================================================================
-- 2. PANCHANG CALENDAR (2026-2027 MAHARASHTRA MARATHI DATES)
-- ============================================================================

insert into public.panchang_calendar (panchang_date, name_en, name_mr, lock_level, description)
values
  -- 2026
  ('2026-01-14', 'Makar Sankranti & Shattila Ekadashi', 'मकर संक्रांत / षट्तिला एकादशी', 'hard_nv_lock', 'Tilgul festive demand + Ekadashi veg/upvas strict day.'),
  ('2026-01-29', 'Jaya Ekadashi', 'जया एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked on Shop 118, upvas pinned.'),
  ('2026-02-05', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Evening upvas demand spike (Sabudana Khichdi, Wada, Shengdana Amti).'),
  ('2026-02-13', 'Vijaya Ekadashi', 'विजया एकादशी', 'hard_nv_lock', 'Ekadashi fast day — keep non-veg off Shop 118 unless overridden.'),
  ('2026-02-15', 'Mahashivratri', 'महाशिवरात्री', 'hard_nv_lock', 'Major upvas & pure-veg surge across both shops.'),
  ('2026-02-27', 'Amalaki Ekadashi', 'आमलकी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — upvas specials pinned to top.'),
  ('2026-03-06', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas snacks & light satvik dinner focus.'),
  ('2026-03-15', 'Papmochani Ekadashi', 'पापमोचनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — pure-veg & upvas priority.'),
  ('2026-03-19', 'Gudi Padwa', 'गुढीपाडवा', 'festive_surge', 'Marathi New Year — Puran Poli / Shrikhand Puri festive thali surge.'),
  ('2026-03-27', 'Ram Navami', 'रामनवमी', 'hard_nv_lock', 'Auspicious pure-veg day — sweet prasad addon recommended.'),
  ('2026-03-29', 'Kamada Ekadashi', 'कामदा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-03-31', 'Mahavir Jayanti', 'महावीर जयंती', 'hard_nv_lock', 'Strict pure-veg observance across Mumbai offices & families.'),
  ('2026-04-02', 'Hanuman Jayanti', 'हनुमान जयंती', 'hard_nv_lock', 'Auspicious pure-veg day — high morning nashta footfall.'),
  ('2026-04-05', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas afternoon & night demand.'),
  ('2026-04-13', 'Varuthini Ekadashi', 'वरुथिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-04-27', 'Mohini Ekadashi', 'मोहिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — upvas items pinned.'),
  ('2026-05-05', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Sankashti upvas demand.'),
  ('2026-05-13', 'Apara Ekadashi', 'अपरा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-05-27', 'Padmini Ekadashi', 'पद्मिनी एकादशी (अधिक मास)', 'hard_nv_lock', 'Adhik Maas Ekadashi — high satvik/upvas observance.'),
  ('2026-06-03', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2026-06-11', 'Parama Ekadashi', 'परमा एकादशी (अधिक मास)', 'hard_nv_lock', 'Adhik Maas Ekadashi — non-veg locked.'),
  ('2026-06-25', 'Nirjala Ekadashi', 'निर्जला एकादशी', 'hard_nv_lock', 'Major Ekadashi — cold buttermilk/upvas dishes sell fast.'),
  ('2026-07-03', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas demand + monsoon evening tea/nashta.'),
  ('2026-07-10', 'Yogini Ekadashi', 'योगिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-07-25', 'Ashadhi Ekadashi', 'आषाढी एकादशी', 'hard_nv_lock', 'Major Maharashtra Wari day — heavy Sabudana & upvas demand.'),
  ('2026-08-02', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas focus across both branches.'),
  ('2026-08-09', 'Kamika Ekadashi', 'कामिका एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-08-17', '1st Shravan Somvar', 'पहिला श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — non-veg demand drops sharply; pure-veg/upvas focus.'),
  ('2026-08-23', 'Shravana Putrada Ekadashi', 'श्रावण पुत्रदा एकादशी', 'hard_nv_lock', 'Shravan Ekadashi — strict veg & upvas day.'),
  ('2026-08-24', '2nd Shravan Somvar', 'दुसरा श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — Shivamuth & satvik thali push.'),
  ('2026-08-31', '3rd Shravan Somvar', 'तिसरा श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — non-veg locked.'),
  ('2026-09-01', 'Angaraki Sankashti Chaturthi', 'अंगारकी संकष्टी चतुर्थी', 'hard_nv_lock', 'Auspicious Tuesday Sankashti — heavy upvas & pure-veg footfall.'),
  ('2026-09-07', '4th Shravan Somvar & Aja Ekadashi', 'चौथा श्रावण सोमवार / अजा एकादशी', 'hard_nv_lock', 'Final Shravan Somvar + Ekadashi — strong satvik thali demand.'),
  ('2026-09-14', 'Ganesh Chaturthi', 'श्री गणेश चतुर्थी', 'hard_nv_lock', 'Ganeshotsav Day 1 — Ukadiche Modak & pure-veg festive demand.'),
  ('2026-09-18', 'Gauri Avahan', 'गौरी आवाहन', 'soft_veg_day', 'Family home hosting; focus on lighter veg parcel combos.'),
  ('2026-09-19', 'Gauri Pujan', 'गौरी पूजन', 'hard_nv_lock', 'Pure-veg festive thali focus across Mumbai.'),
  ('2026-09-22', 'Parivartini Ekadashi', 'परिवर्तिनी एकादशी', 'hard_nv_lock', 'Ekadashi during Ganeshotsav — non-veg locked.'),
  ('2026-09-25', 'Anant Chaturdashi', 'अनंत चतुर्दशी', 'hard_nv_lock', 'Visarjan day — pure-veg takeaway & quick snack demand.'),
  ('2026-09-29', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas dishes pinned to top.'),
  ('2026-10-06', 'Indira Ekadashi', 'इंदिरा एकादशी', 'hard_nv_lock', 'Pitru Paksha Ekadashi — non-veg locked.'),
  ('2026-10-11', 'Navratri Ghatasthapana', 'नवरात्र घटस्थापना', 'hard_nv_lock', 'Navratri starts — 9 days of high upvas & pure-veg demand.'),
  ('2026-10-18', 'Durga Ashtami', 'दुर्गाष्टमी', 'hard_nv_lock', 'Navratri Ashtami — strict pure-veg & upvas.'),
  ('2026-10-19', 'Maha Navami', 'महानवमी', 'hard_nv_lock', 'Navratri Navami — non-veg locked.'),
  ('2026-10-20', 'Dussehra (Vijayadashami)', 'दसरा (विजयादशमी)', 'festive_surge', 'Festive thali & sweet surge; strong evening dine-in.'),
  ('2026-10-22', 'Papankusha Ekadashi', 'पापांकुशा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2026-10-29', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas dishes pinned.'),
  ('2026-11-05', 'Rama Ekadashi', 'रमा एकादशी', 'hard_nv_lock', 'Pre-Diwali Ekadashi — non-veg locked.'),
  ('2026-11-06', 'Dhanteras', 'धनत्रयोदशी', 'festive_surge', 'Diwali week begins — sweet addons & office parcels.'),
  ('2026-11-08', 'Narak Chaturdashi & Laxmi Pujan', 'नरक चतुर्दशी / लक्ष्मीपूजन', 'hard_nv_lock', 'Laxmi Pujan — pure-veg festive menu.'),
  ('2026-11-10', 'Diwali Padwa (Bali Pratipada)', 'दिवाळी पाडवा', 'festive_surge', 'High family dining & festive thali demand.'),
  ('2026-11-11', 'Bhau Beej', 'भाऊबीज', 'festive_surge', 'Family gathering demand across both shops.'),
  ('2026-11-20', 'Kartiki Ekadashi (Prabodhini)', 'कार्तिकी एकादशी', 'hard_nv_lock', 'Major Maharashtra Ekadashi — strong upvas demand.'),
  ('2026-11-27', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2026-12-04', 'Utpanna Ekadashi', 'उत्पन्ना एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked on Shop 118.'),
  ('2026-12-20', 'Mokshada Ekadashi', 'मोक्षदा एकादशी (गीता जयंती)', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked on Shop 118, upvas dishes pinned.'),
  ('2026-12-27', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Evening upvas snacks & light dinner demand.'),

  -- 2027
  ('2027-01-03', 'Saphala Ekadashi', 'सफला एकादशी', 'hard_nv_lock', 'First Ekadashi of 2027 — non-veg locked.'),
  ('2027-01-14', 'Makar Sankranti', 'मकर संक्रांत', 'festive_surge', 'Tilgul & winter special bhakri/bhaji demand.'),
  ('2027-01-18', 'Pausha Putrada Ekadashi', 'पौष पुत्रदा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-01-25', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas demand spike.'),
  ('2027-02-02', 'Shattila Ekadashi', 'षट्तिला एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-02-17', 'Jaya Ekadashi', 'जया एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-02-24', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-03-04', 'Vijaya Ekadashi', 'विजया एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-03-06', 'Mahashivratri', 'महाशिवरात्री', 'hard_nv_lock', 'Major upvas & pure-veg day.'),
  ('2027-03-19', 'Amalaki Ekadashi', 'आमलकी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-03-25', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-04-02', 'Papmochani Ekadashi', 'पापमोचनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-04-07', 'Gudi Padwa', 'गुढीपाडवा', 'festive_surge', 'Marathi New Year festive thali demand.'),
  ('2027-04-15', 'Ram Navami', 'रामनवमी', 'hard_nv_lock', 'Pure-veg auspicious day.'),
  ('2027-04-17', 'Kamada Ekadashi', 'कामदा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-04-19', 'Mahavir Jayanti', 'महावीर जयंती', 'hard_nv_lock', 'Pure-veg day across both branches.'),
  ('2027-04-21', 'Hanuman Jayanti', 'हनुमान जयंती', 'hard_nv_lock', 'Pure-veg day — strong morning nashta demand.'),
  ('2027-04-24', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-05-02', 'Varuthini Ekadashi', 'वरुथिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-05-17', 'Mohini Ekadashi', 'मोहिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-05-23', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-05-31', 'Apara Ekadashi', 'अपरा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-06-15', 'Nirjala Ekadashi', 'निर्जला एकादशी', 'hard_nv_lock', 'Major Ekadashi — non-veg locked.'),
  ('2027-06-22', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-06-30', 'Yogini Ekadashi', 'योगिनी एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-07-14', 'Ashadhi Ekadashi', 'आषाढी एकादशी', 'hard_nv_lock', 'Major Wari Ekadashi — heavy upvas demand.'),
  ('2027-07-22', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-07-29', 'Kamika Ekadashi', 'कामिका एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-08-09', '1st Shravan Somvar', 'पहिला श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — non-veg locked.'),
  ('2027-08-13', 'Shravana Putrada Ekadashi', 'श्रावण पुत्रदा एकादशी', 'hard_nv_lock', 'Shravan Ekadashi — non-veg locked.'),
  ('2027-08-16', '2nd Shravan Somvar', 'दुसरा श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — non-veg locked.'),
  ('2027-08-20', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-08-23', '3rd Shravan Somvar', 'तिसरा श्रावण सोमवार', 'hard_nv_lock', 'Shravan Monday — non-veg locked.'),
  ('2027-08-28', 'Aja Ekadashi', 'अजा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-08-30', '4th Shravan Somvar', 'चौथा श्रावण सोमवार', 'hard_nv_lock', 'Final Shravan Monday — pure-veg demand.'),
  ('2027-09-04', 'Ganesh Chaturthi', 'श्री गणेश चतुर्थी', 'hard_nv_lock', 'Ganeshotsav Day 1 — pure-veg festive demand.'),
  ('2027-09-12', 'Parivartini Ekadashi', 'परिवर्तिनी एकादशी', 'hard_nv_lock', 'Ekadashi during Ganeshotsav — non-veg locked.'),
  ('2027-09-14', 'Anant Chaturdashi', 'अनंत चतुर्दशी', 'hard_nv_lock', 'Visarjan day — pure-veg takeaway surge.'),
  ('2027-09-19', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-09-26', 'Indira Ekadashi', 'इंदिरा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-09-30', 'Navratri Ghatasthapana', 'नवरात्र घटस्थापना', 'hard_nv_lock', 'Navratri starts — upvas & satvik demand.'),
  ('2027-10-08', 'Durga Ashtami', 'दुर्गाष्टमी', 'hard_nv_lock', 'Navratri Ashtami — non-veg locked.'),
  ('2027-10-09', 'Dussehra (Vijayadashami)', 'दसरा (विजयादशमी)', 'festive_surge', 'Festive thali & sweet surge.'),
  ('2027-10-11', 'Papankusha Ekadashi', 'पापांकुशा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-10-18', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-10-25', 'Rama Ekadashi', 'रमा एकादशी', 'hard_nv_lock', 'Pre-Diwali Ekadashi — non-veg locked.'),
  ('2027-10-29', 'Laxmi Pujan (Diwali)', 'लक्ष्मीपूजन (दिवाळी)', 'hard_nv_lock', 'Diwali pure-veg festive evening.'),
  ('2027-10-30', 'Diwali Padwa', 'दिवाळी पाडवा', 'festive_surge', 'Family dining & festive thali demand.'),
  ('2027-10-31', 'Bhau Beej', 'भाऊबीज', 'festive_surge', 'Festive family thali demand.'),
  ('2027-11-09', 'Kartiki Ekadashi', 'कार्तिकी एकादशी', 'hard_nv_lock', 'Major Maharashtra Ekadashi — non-veg locked.'),
  ('2027-11-17', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-11-24', 'Utpanna Ekadashi', 'उत्पन्ना एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-12-09', 'Mokshada Ekadashi', 'मोक्षदा एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.'),
  ('2027-12-16', 'Sankashti Chaturthi', 'संकष्टी चतुर्थी', 'upvas_focus', 'Upvas items pinned.'),
  ('2027-12-24', 'Saphala Ekadashi', 'सफला एकादशी', 'hard_nv_lock', 'Ekadashi fast day — non-veg locked.')
on conflict (panchang_date) do update
set name_en = excluded.name_en,
    name_mr = excluded.name_mr,
    lock_level = excluded.lock_level,
    description = excluded.description;

-- ============================================================================
-- 3. MONTH INTEL INSIGHTS (12 MONTHS x 4 CARDS = 48 MUMBAI RESTAURANT CARDS)
-- ============================================================================

insert into public.month_intel_insights (month_number, card_order, category, title, summary, action_tip)
values
  -- Month 1: January
  (1, 1, 'Demand & Calendar', 'Post-New Year & Sankranti Reset', 'Office tiffins stabilize after Jan 2 while Makar Sankranti (Jan 14) drives traditional Maharashtrian lunch parcels.', 'Offer a ₹20 Tilgul/Gul Poli festive add-on on Jan 14 across both shops.'),
  (1, 2, 'Produce & Margins', 'Peak Winter Veg Margin Window', 'Green peas, cauliflower, cabbage, and fresh methi hit lowest APMC mandi rates of the year.', 'Push Matar Paneer, Aloo Gobi, and Methi Pitla as high-margin core items.'),
  (1, 3, 'Menu Strategy', 'Warm Bhakri & Spicy Rassa Push', 'Cooler Mumbai mornings and nights lift hot Bhakri + Chicken/Mutton Rassa sales at Shop 118.', 'Keep Bajra/Jowar bhakri cue in T-12 prep for evening shifts.'),
  (1, 4, 'Cash & Ops', 'Salary Week 1st–7th Upgrade', 'Corporate & local staff spend rises during the first week of the month.', 'Schedule high-converting Chicken Sukka & Special Veg Thali combos on days 1–7.'),

  -- Month 2: February
  (2, 1, 'Demand & Calendar', 'Mahashivratri Upvas Spike', 'Mahashivratri brings heavy full-day fasting traffic in Mumbai residential & office belts.', 'Stock extra Sabudana, peanuts, and Rajgira; lock Shop 118 non-veg and promote Upvas combos.'),
  (2, 2, 'Produce & Margins', 'Fresh Val, Vatana & Root Veggies', 'Sweet potatoes (ratalu) and fresh green chana/vatana stay affordable before summer heat.', 'Run Ratalu Kachori or Upvas Batata Bhaji on Ekadashi & Sankashti.'),
  (2, 3, 'Menu Strategy', 'Exam-Season Light Tiffins', 'College/school prep starts reducing late-night dine-in slightly while afternoon parcels stay steady.', 'Keep afternoon Dal-Bhat-Bhaji reliable and fast-moving.'),
  (2, 4, 'Cash & Ops', '28-Day Month Rent Ratio Watch', 'Shorter February leaves 2–3 fewer revenue days against fixed ₹1.32L rent.', 'Trim slow trial dishes early and keep Sunday audits tight.'),

  -- Month 3: March
  (3, 1, 'Demand & Calendar', 'Gudi Padwa, Ram Navami & Holi', 'Gudi Padwa & Ram Navami create peak veg festive parcel demand; Holi weekend spikes Shop 118 non-veg.', 'Pre-plan Shrikhand/Puran Poli add-on for Gudi Padwa and non-veg combo on Dhulivandan.'),
  (3, 2, 'Produce & Margins', 'Summer Heat & Dairy Rise', 'Milk and curd demand climbs as temperatures rise; tomato prices start fluctuating.', 'Lock wholesale Milk Crate pricing and verify curd fermentation timing.'),
  (3, 3, 'Menu Strategy', 'Introduce Coolers & Taak', 'Afternoon footfall drops slightly if dining hall feels hot; masala chaas/kokum sharbat boosts bill size.', 'Add Masala Taak as an easy high-margin afternoon addon.'),
  (3, 4, 'Cash & Ops', 'Financial Year-End Expense Cleanup', 'March closing means vendors settle old credit books.', 'Clear pending credit udhari selectively and verify Sunday Google Sheet archive.'),

  -- Month 4: April
  (4, 1, 'Demand & Calendar', 'Auspicious Pure-Veg Cluster', 'Mahavir Jayanti, Hanuman Jayanti, and Chaitra Ekadashis create multiple pure-veg days.', 'Use Panchang lock on Shop 118 so raw chicken/mutton is never over-ordered on veg days.'),
  (4, 2, 'Produce & Margins', 'Summer Leafy Green Shrinkage', 'Coriander, palak, and methi wilt fast in April heat, raising spoilage.', 'Buy leafy greens daily in smaller batches and store wrapped in damp cloth.'),
  (4, 3, 'Menu Strategy', 'Summer Cooling Curries & Aamras', 'Heavy oily gravies slow down at lunch; Kairi Panha, Aamras, and light Usal/Dal move faster.', 'Rotate in Kairi Dal / Batata Rassa and cut heavy fried nashtas after 11 AM.'),
  (4, 4, 'Cash & Ops', 'Electricity Spike Watch (MSEDCL)', 'Fans, fridges, and freezers run harder in April heat.', 'Monitor fridge gasket seals and track weekly MSEDCL bills against 20% spike threshold.'),

  -- Month 5: May
  (5, 1, 'Demand & Calendar', 'School Vacations & Family Travel Dip', 'Families travel out of Mumbai in May, softening dinner dine-in while bachelor/office lunch holds.', 'Reduce night batch sizes by 10–15% on weekdays; double down on afternoon lunch parcels.'),
  (5, 2, 'Produce & Margins', 'Tomato, Lemon & Onion Volatility', 'Pre-monsoon heat spikes lemon and coriander prices sharply.', 'Switch garnish cues to curry leaves/minimal coriander when mandi price doubles.'),
  (5, 3, 'Menu Strategy', 'Aamras Puri & Light Summer Lunch', 'Mango season drives high-ticket weekend family parcels.', 'Test seasonal Aamras cup addon on weekends (Fri–Sun).'),
  (5, 4, 'Cash & Ops', 'Pre-Monsoon Maintenance & Oil Stock', 'Pre-rain transport delays start in late May.', 'Keep 1 extra 15L Cooking Oil Tin buffer and check LPG burn intervals.'),

  -- Month 6: June
  (6, 1, 'Demand & Calendar', 'Monsoon Arrival & Hot Nashta Boom', 'First Mumbai rains drive massive morning/evening demand for Kanda Bhaji, Batata Vada, Poha, and Chai.', 'Push hot nashta & spicy Misal/Usal at Shop 69 during rain days.'),
  (6, 2, 'Produce & Margins', 'Monsoon Leafy-Green Risk Alert', 'Heavy rain damages spinach/methi/coriander in transit; mud & rot raise prep time and waste.', 'Shift template away from leafy greens to potatoes, gourds, pulses, and sprouted matki/moong.'),
  (6, 3, 'Menu Strategy', 'Nirjala Ekadashi & Dry Pantry Strength', 'Stocking dry pulses (Chana, Rajma, Matki, Chawli) insulates menu from veggie price spikes.', 'Keep 2 pulse-based gravies per week in the shared_veg core.'),
  (6, 4, 'Cash & Ops', 'Rainy-Day Delivery & Walk-in Swing', 'Heavy downpours cut walk-ins sharply on specific evenings.', 'Use Signals tab Rain chip + 1-Tap Plan B Swap to switch to quick-prep backup dishes.'),

  -- Month 7: July
  (7, 1, 'Demand & Calendar', 'Ashadhi Ekadashi & Guru Purnima', 'Ashadhi Ekadashi is one of Maharashtra''s biggest upvas days; non-veg sales drop sharply.', 'Prep Sabudana Khichdi/Wada & Shengdana Amti early; keep Shop 118 strictly veg/upvas.'),
  (7, 2, 'Produce & Margins', 'Peak Monsoon Veggie Spike', 'Tomato, bhindi, and beans often surge 40–80% during July waterlogging.', 'Favor Chana Masala, Soyabean Rassa, Besan Pitla, and Sev Bhaji to protect thali margins.'),
  (7, 3, 'Menu Strategy', 'Comfort Hot Rasam / Dal Tadka', 'Customers crave hot, comforting dal-rice and spicy dry bhaji in continuous rain.', 'Ensure hot Toor/Moong Dal Tadka stays a daily anchor across both branches.'),
  (7, 4, 'Cash & Ops', 'Storage Humidity & Atta/Oil Care', 'High Mumbai humidity spoils open atta sacks and fried snacks fast.', 'Buy atta in controlled cycles and track atta_sack purchase intervals closely.'),

  -- Month 8: August
  (8, 1, 'Demand & Calendar', 'Shravan Month Non-Veg Dip', 'All Shravan Mondays, Ekadashis, and Nag Panchami cause 35–50% non-veg drop in Shop 118.', 'Cut raw chicken/mutton orders on Mon/Thu/Sat and run high-margin Satvik Veg Thalis.'),
  (8, 2, 'Produce & Margins', 'Upvas & Festive Sweet Ingredients', 'Sabudana, singhada, coconut, and jaggery demand climbs all month.', 'Lock bulk rates for Sabudana and groundnuts for the full Shravan run.'),
  (8, 3, 'Menu Strategy', 'Narali Purnima & Rakhi Specials', 'Sweet dishes (Narali Bhat / Gulab Jamun / Sheera) lift average order value.', 'Schedule 1 special sweet addon on Rakhi / Narali Purnima.'),
  (8, 4, 'Cash & Ops', 'Avoid Non-Veg Spoilage at Shop 118', 'Over-prepping chicken in Shravan causes immediate freezer waste.', 'Rely on Mirror+Delta shared_veg core and only prep small fresh non-veg deltas on Wed/Fri/Sun.'),

  -- Month 9: September
  (9, 1, 'Demand & Calendar', 'Ganeshotsav 11-Day Veg Surge', 'Ganpati Chaturthi through Anant Chaturdashi brings huge pure-veg & Ukadiche Modak demand.', 'Enforce Panchang locks on key Ganpati days; prep quick parcel combos for pandal visitors.'),
  (9, 2, 'Produce & Margins', 'Post-Monsoon Supply Recovery', 'Vegetable arrivals improve in late September, stabilizing bhaji food cost.', 'Reintroduce fresh gawar, tendli, and bhendi as prices normalize.'),
  (9, 3, 'Menu Strategy', 'Pitru Paksha Veg-Heavy Fortnight', 'Many regular customers avoid non-veg during Pitru Paksha.', 'Keep Shop 118 non-veg delta lean and spotlight Bharli Vangi, Aloo Gobi, and Dal Fry.'),
  (9, 4, 'Cash & Ops', 'Visarjan Traffic & Staffing', 'Processions slow evening deliveries and staff commute on Anant Chaturdashi.', 'Switch evening menu to low-effort (level 1–2) high-volume items on Visarjan day.'),

  -- Month 10: October
  (10, 1, 'Demand & Calendar', 'Navratri 9-Day Upvas + Dussehra', 'Navratri drives steady upvas lunches/dinners; Dussehra flips into strong festive & non-veg demand.', 'Pin upvas dishes during Navratri and plan heavy Chicken/Mutton prep for Dussehra evening.'),
  (10, 2, 'Produce & Margins', 'October Heat & Fresh Arrival Mix', 'Second summer heat in Mumbai spikes cold beverage/taak demand again.', 'Keep cold drinks and chaas stocked across both counters.'),
  (10, 3, 'Menu Strategy', 'Promote Trial Dishes for Winter', 'With steady post-monsoon footfall, October is ideal to test 2–3 new trial dishes.', 'Tag new recipes as trial and review 3-run Signals before promoting to core.'),
  (10, 4, 'Cash & Ops', 'Pre-Diwali Vendor Credit Audit', 'Wholesale markets tighten credit ahead of Diwali.', 'Reconcile vendor udhari balances via Sunday Audit before Diwali week.'),

  -- Month 11: November
  (11, 1, 'Demand & Calendar', 'Diwali Surge & Kartiki Ekadashi', 'Dhanteras through Bhau Beej sees erratic office traffic (holidays) but strong family takeaway.', 'Confirm holiday closures/half-days early and adjust T-12 cook quantities daily.'),
  (11, 2, 'Produce & Margins', 'New Crop Winter Greens Arrive', 'Fresh Methi, Palak, Green Peas, and Carrot quality improves sharply mid-November.', 'Start shifting dry bhaji slots toward winter greens and Methi Vati/Paratha.'),
  (11, 3, 'Menu Strategy', 'Post-Diwali Non-Veg Rebound', 'Once Diwali + Kartiki Ekadashi pass, Shop 118 non-veg demand rebounds strongly.', 'Restore full Shop 118 Chicken Sukka, Mutton, and Egg Curry rotation.'),
  (11, 4, 'Cash & Ops', 'Bonus & Staff Advance Season', 'Diwali bonus and staff cash advances peak in early November.', 'Log all cash handoffs and salary payouts immediately in the Money tab.'),

  -- Month 12: December
  (12, 1, 'Demand & Calendar', 'Year-End Dining & Ekadashi Anchors', 'Pleasant Mumbai weather lifts evening dine-in; Utpanna & Mokshada Ekadashi anchor veg/upvas days.', 'Keep Shop 118 evening non-veg specials crisp while respecting Ekadashi Panchang locks.'),
  (12, 2, 'Produce & Margins', 'Best Winter Produce Margins', 'Matar, Methi, Gajar, Flower, and Val are abundant and cheap in Vashi/Dadar mandis.', 'Feature Methi, Matar, and Gajar Halwa specials to maximize gross margin.'),
  (12, 3, 'Menu Strategy', 'Weekend Party & Year-End Combos', 'Dec 24–31 brings heavy weekend parcel demand for Chicken Sukka & Biryani/Thalis at Shop 118.', 'Ensure Shop 118 delta slots cover weekend non-veg favorites without overloading morning prep.'),
  (12, 4, 'Cash & Ops', 'Annual Menu & Leak Review', 'Review full-year LPG/Oil/Atta burn intervals and retire low-performing dishes before Jan 1.', 'Use Signals 60-day patterns to lock next year''s 30-day Master Template.');

-- ============================================================================
-- 4. STARTER CORE + BACKUP DISHES & 30-DAY MASTER TEMPLATE (SPRINT 2)
-- ============================================================================

insert into public.dishes (id, name_en, name_local, meal_slot, dish_type, diet_type, status, effort_level, t12_prep_cue, core_ingredients, is_active)
values
  ('a0000000-0000-4000-8000-000000000001', 'Kanda Poha', 'कांदा पोहे', 'morning', 'nashta', 'pure_veg', 'core', 1, 'Clean 5 kg thick poha & chop onions/coriander / पोहे चाळून व कांदा चिरून ठेवा', array['Thick Poha', 'Onion', 'Peanuts', 'Green Chilli', 'Coriander', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000002', 'Masala Chai & Milk', 'मसाला चहा', 'morning', 'addon', 'pure_veg', 'core', 1, 'Verify morning milk crates & ginger stock / सकाळचे दूध क्रेट तपासा', array['Milk', 'Tea Powder', 'Sugar', 'Ginger'], true),
  ('a0000000-0000-4000-8000-000000000003', 'Toor Dal Tadka', 'तूर डाळ तडका', 'afternoon', 'dal', 'pure_veg', 'core', 1, 'Soak 5 kg toor dal & prep garlic-jeera tadka / तूर डाळ भिजवून लसूण फोडणी तयार ठेवा', array['Toor Dal', 'Tomato', 'Onion', 'Garlic', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000004', 'Matki Usal', 'मटकी उसळ', 'afternoon', 'gravy', 'pure_veg', 'core', 2, 'Sprout 4 kg matki & prep kanda-tomato rassa / मटकी मोड आणून वाटण ठेवा', array['Matki', 'Onion', 'Tomato', 'Coriander', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000005', 'Soyabean Rassa', 'सोयाबीन रस्सा', 'night', 'gravy', 'pure_veg', 'core', 2, 'Soak soya chunks & grind onion-tomato base / सोयाबीन भिजवून रस्सा बेस तयार ठेवा', array['Soya Chunks', 'Onion', 'Tomato', 'Ginger Garlic', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000006', 'Methi Bhaji', 'मेथी भाजी', 'night', 'dry_bhaji', 'pure_veg', 'core', 2, 'Pick & wash fresh methi bunches / मेथी निवडून स्वच्छ धुवून ठेवा', array['Methi', 'Garlic', 'Green Chilli', 'Peanuts', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000007', 'Pav Bhaji', 'पाव भाजी', 'night', 'special', 'pure_veg', 'core', 2, 'Boil cauliflower-peas-potato mix & check ladi pav order / पावभाजी उकडून लादी पाव तपासा', array['Ladi Pav', 'Potato', 'Tomato', 'Onion', 'Green Peas', 'Butter'], true),
  ('a0000000-0000-4000-8000-000000000008', 'Egg Curry', 'अंडा करी', 'afternoon', 'gravy', 'non_veg', 'core', 2, 'Boil 120 eggs & prep kanda-khobra masala / अंडी उकडून वाटण तयार ठेवा', array['Eggs', 'Onion', 'Tomato', 'Dry Coconut', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000009', 'Besan Pithla', 'बेसन पिठलं', 'afternoon', 'gravy', 'pure_veg', 'backup', 1, 'Keep besan & green chilli thecha ready (15 min Plan B) / बेसन व ठेचा तयार ठेवा', array['Besan', 'Onion', 'Green Chilli', 'Garlic', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000010', 'Jeera Aloo', 'जीरा आलू', 'afternoon', 'dry_bhaji', 'pure_veg', 'backup', 1, 'Quick boiled potato dice with jeera-coriander / उकडलेले बटाटे जिरे फोडणीसाठी तयार ठेवा', array['Potato', 'Coriander', 'Green Chilli', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000011', 'Upvas Batata Bhaji', 'उपवास बटाटा भाजी', 'morning', 'nashta', 'upvas', 'backup', 1, 'Keep boiled potatoes & roasted peanut powder ready / उकडलेला बटाटा व दाण्याचा कूट तयार ठेवा', array['Potato', 'Peanuts', 'Green Chilli', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000012', 'Sheera', 'रवा शिरा', 'morning', 'nashta', 'pure_veg', 'backup', 1, 'Roast rava & check milk/sugar stock / रवा भाजून व दूध तपासा', array['Rava', 'Milk', 'Sugar', 'Ghee'], true),
  ('a0000000-0000-4000-8000-000000000013', 'Moong Dal Khichdi', 'मूग डाळ खिचडी', 'night', 'dal', 'pure_veg', 'backup', 1, 'Wash rice & moong dal mix (fast Plan B dinner) / तांदूळ व मूग डाळ निवडून ठेवा', array['Rice', 'Moong Dal', 'Onion', 'Tomato', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000014', 'Anda Bhurji', 'अंडा भुर्जी', 'night', 'special', 'non_veg', 'backup', 1, 'Chop onions-tomatoes & verify egg crates / कांदा-टोमॅटो चिरून अंडी क्रेट तपासा', array['Eggs', 'Onion', 'Tomato', 'Green Chilli', 'Cooking Oil'], true)
on conflict (id) do nothing;


-- ============================================================================
-- 5. SPRINT 3 STARTER VENDORS & TRIAL DISHES
-- ============================================================================

insert into public.vendors (name, phone, category, branch_scope, is_non_veg)
select v.name, v.phone, v.category, v.branch_scope::public.branch_code, v.is_non_veg
from (values
  ('Bharat Gas Agency', '9820011001', 'gas', 'BOTH', false),
  ('Gokul Dairy', '9820011002', 'dairy', 'BOTH', false),
  ('Mahalaxmi Kirana', '9820011003', 'kirana', 'BOTH', false),
  ('MSEDCL Electricity', null, 'other', 'BOTH', false),
  ('Konkan Fresh Chicken & Eggs', '9820011004', 'meat_118', 'SHOP_118', true)
) as v(name, phone, category, branch_scope, is_non_veg)
where not exists (
  select 1 from public.vendors existing where lower(existing.name) = lower(v.name)
);

insert into public.dishes (id, name_en, name_local, meal_slot, dish_type, diet_type, status, effort_level, t12_prep_cue, core_ingredients, is_active)
values
  ('a0000000-0000-4000-8000-000000000101', 'Kolhapuri Akkha Masoor', 'कोल्हापुरी अख्खा मसूर', 'afternoon', 'gravy', 'pure_veg', 'trial', 2, 'Soak 3 kg whole black masoor & prep kolhapuri kanda-lasun masala / अख्खा मसूर भिजवून मसाला तयार ठेवा', array['Masoor', 'Onion', 'Tomato', 'Dry Coconut', 'Cooking Oil'], true),
  ('a0000000-0000-4000-8000-000000000102', 'Malvani Chicken Sukka', 'मालवणी चिकन सुक्का', 'night', 'dry_bhaji', 'non_veg', 'trial', 3, 'Marinate 6 kg chicken & roast fresh malvani coconut-spice vatana / मालवणी वाटण व चिकन मॅरिनेट ठेवा', array['Chicken', 'Onion', 'Dry Coconut', 'Malvani Masala', 'Cooking Oil'], true)
on conflict (id) do nothing;

insert into public.menu_template_slots (day_number, branch_scope, meal_slot, dish_id, sort_order)
values
  (6, 'shared_veg', 'afternoon', 'a0000000-0000-4000-8000-000000000101', 10),
  (13, 'shared_veg', 'afternoon', 'a0000000-0000-4000-8000-000000000101', 10),
  (20, 'shared_veg', 'afternoon', 'a0000000-0000-4000-8000-000000000101', 10),
  (6, 'SHOP_118', 'night', 'a0000000-0000-4000-8000-000000000102', 10),
  (20, 'SHOP_118', 'night', 'a0000000-0000-4000-8000-000000000102', 10)
on conflict (day_number, branch_scope, meal_slot, dish_id) do nothing;
