// DRAFT-CONTENT: prices, capacity and copy are placeholders pending client confirmation.
//
// Launch catalogue: 4 fixed-departure group trips (2 Rajasthan, 2 Himachal Pradesh),
// planned for winter departures (Jan–Mar 2027). Routes avoid anything that is shut in
// winter (no Spiti high passes, no Kheerganga camps). All images are Wikimedia Commons
// thumbnails, checked with `curl -sI` (HTTP 200, image/jpeg) on 2027-01-01.

export type SeedPackage = {
  slug: string; // kebab-case, unique
  title: string;
  state: "rajasthan" | "himachal-pradesh";
  destination: string; // display name e.g. "Rajasthan"
  region: "india";
  departureCity: string;
  nights: number;
  days: number; // nights + 1
  basePriceInr: number; // per person, twin/triple sharing, realistic
  oldPriceInr?: number;
  capacity: number; // seats per departure, e.g. 16-24
  categories: Array<
    "weekend" | "group" | "honeymoon" | "family" | "trek" | "bike" | "corporate" | "religious"
  >;
  badge?: "Best Seller" | "Early Bird" | "New" | "Limited Seats";
  summary: string; // 2-3 sentence overview
  highlights: string[]; // 4-6
  inclusions: string[];
  exclusions: string[];
  heroImage: string; // Wikimedia Commons URL, verified HTTP 200
  gallery: string[]; // 3-4 Wikimedia URLs, verified
  itinerary: Array<{ day: number; title: string; description: string }>; // length === days
};

const WM = "?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail";

export const seedPackages: SeedPackage[] = [
  // ---------------------------------------------------------------------------
  // 1. Rajasthan desert circuit
  // Price references: wanderon.in "Rajasthan Group Tour Jaipur Jodhpur Jaisalmer 5N/6D"
  // (₹22,999–24,999 pp), thrillophilia.com Jaipur–Jodhpur–Jaisalmer group tour (~₹15,199 pp).
  // Market band for 5N/6D ≈ ₹15k–25k; we sit in the middle.
  // ---------------------------------------------------------------------------
  {
    slug: "rajasthan-desert-circuit-jaipur-jodhpur-jaisalmer",
    title: "Rajasthan Desert Circuit: Jaipur, Jodhpur & Jaisalmer",
    state: "rajasthan",
    destination: "Rajasthan",
    region: "india",
    departureCity: "Jaipur",
    nights: 5,
    days: 6,
    basePriceInr: 18999,
    oldPriceInr: 22999,
    capacity: 20,
    categories: ["group", "family"],
    badge: "Best Seller",
    summary:
      "Six days across Rajasthan's three big cities, from Jaipur's pink bazaars to the blue lanes below Mehrangarh and the golden fort of Jaisalmer. The trip ends with a night in a desert camp at Sam, with a jeep safari, a camel ride and folk music around the fire.",
    highlights: [
      "Amer Fort, Hawa Mahal and a Nahargarh sunset in Jaipur",
      "Mehrangarh Fort and a walk through Jodhpur's blue city",
      "Jaisalmer Fort, one of the few forts in India where people still live",
      "Night in a Swiss-tent desert camp at the Sam sand dunes",
      "Jeep safari, camel ride and a Rajasthani folk evening",
      "One trip captain with the group from Jaipur to Jodhpur",
    ],
    inclusions: [
      "5 nights stay: 2 in Jaipur, 1 in Jodhpur, 1 in Jaisalmer, 1 in a desert camp (twin/triple sharing)",
      "Daily breakfast, plus dinner on all 5 nights (10 meals)",
      "AC Tempo Traveller / coach for the whole route, Jaipur to Jodhpur",
      "Jeep safari, camel ride and cultural evening at the Sam dunes",
      "Dedicated TheTripi trip captain",
      "Tolls, parking, driver allowance and state taxes",
    ],
    exclusions: [
      "Travel to Jaipur and back home from Jodhpur",
      "Monument entry tickets and camera fees",
      "Lunches and any meal not listed",
      "5% GST",
      "Personal expenses, tips and travel insurance",
      "Optional activities such as parasailing or quad biking at the dunes",
    ],
    heroImage: `https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Jaisalmer_Fort%2C_India.jpg/1920px-Jaisalmer_Fort%2C_India.jpg${WM}`,
    gallery: [
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg/1920px-East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/20191210_Mehrangarh_Fort%2C_Jodhpur_1016_7834.jpg/1920px-20191210_Mehrangarh_Fort%2C_Jodhpur_1016_7834.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Sam_Sand_dunes.jpg/1920px-Sam_Sand_dunes.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Sam_Sand_Dunes_-_Jaisalmer_%28409184349%29.jpg/1920px-Sam_Sand_Dunes_-_Jaisalmer_%28409184349%29.jpg${WM}`,
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrive in Jaipur, sunset at Nahargarh",
        description:
          "Meet the group at the hotel by 1 PM. After check-in and a short briefing, drive up to Nahargarh Fort for sunset over the city, then dinner together.",
      },
      {
        day: 2,
        title: "Jaipur: Amer, Hawa Mahal and the bazaars",
        description:
          "Morning at Amer Fort, a photo stop at Jal Mahal, then the City Palace, Jantar Mantar and Hawa Mahal. Free evening in Johari and Bapu Bazaar for block prints and jewellery.",
      },
      {
        day: 3,
        title: "Jaipur to Jodhpur, the blue city",
        description:
          "About 6 hours on the road to Jodhpur. Visit Mehrangarh Fort in the late afternoon and walk down through the blue houses of Navchokiya. Dinner near the clock tower market.",
      },
      {
        day: 4,
        title: "Jodhpur to Jaisalmer",
        description:
          "Stop at Jaswant Thada on the way out, then drive about 5 hours west into the Thar. Evening at Gadisar Lake as the lights come on over the fort.",
      },
      {
        day: 5,
        title: "Jaisalmer Fort and a night at the Sam dunes",
        description:
          "Walk the lanes inside Jaisalmer Fort and see the carved havelis of Patwon ki Haveli. After lunch, head to Sam for a jeep safari and a camel ride at sunset, then folk music, dinner and a bonfire at camp.",
      },
      {
        day: 6,
        title: "Kuldhara and drive back to Jodhpur",
        description:
          "Early breakfast at camp, a short stop at the abandoned village of Kuldhara, then the drive to Jodhpur. Drop at Jodhpur railway station or airport by around 5 PM.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 2. Udaipur, Kumbhalgarh & Mount Abu
  // Price references: wanderon.in Udaipur + Mount Abu 3N/4D and Udaipur + Kumbhalgarh trips
  // (enquiry-priced), thrillophilia.com Udaipur–Mount Abu 4D (~₹15,572) and
  // Udaipur–Kumbhalgarh–Chittorgarh 5D (~₹16,250). Market band for 4N/5D ≈ ₹15k–18k.
  // ---------------------------------------------------------------------------
  {
    slug: "udaipur-kumbhalgarh-mount-abu",
    title: "Udaipur, Kumbhalgarh & Mount Abu",
    state: "rajasthan",
    destination: "Rajasthan",
    region: "india",
    departureCity: "Udaipur",
    nights: 4,
    days: 5,
    basePriceInr: 15999,
    oldPriceInr: 18499,
    capacity: 18,
    categories: ["group", "honeymoon", "family"],
    badge: "New",
    summary:
      "A slower Rajasthan trip through the green Aravalli side of the state. Two nights of lakes and palaces in Udaipur, a night under the walls of Kumbhalgarh, then the marble temples of Ranakpur and Dilwara and the cool air of Mount Abu.",
    highlights: [
      "Boat ride on Lake Pichola with City Palace views",
      "Dharohar folk dance show at Bagore ki Haveli",
      "Kumbhalgarh's 36 km fort wall and its evening light and sound show",
      "Ranakpur's marble Jain temple with 1,444 carved pillars",
      "Sunset at Nakki Lake and the Dilwara temples in Mount Abu",
    ],
    inclusions: [
      "4 nights stay: 2 in Udaipur, 1 in Kumbhalgarh, 1 in Mount Abu (twin/triple sharing)",
      "Daily breakfast and dinner (8 meals)",
      "AC Tempo Traveller for the full route, Udaipur to Udaipur",
      "Lake Pichola boat ride",
      "Dedicated TheTripi trip captain",
      "Tolls, parking, driver allowance and state taxes",
    ],
    exclusions: [
      "Travel to and from Udaipur",
      "Monument and temple entry tickets, camera fees",
      "Kumbhalgarh light and sound show ticket",
      "Lunches and any meal not listed",
      "5% GST",
      "Personal expenses, tips and travel insurance",
    ],
    heroImage: `https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/20191207_City_Palace%2C_Mohan_Temple_and_Lake_Pichola%2C_Udaipur%2C_1523_7262.jpg/1920px-20191207_City_Palace%2C_Mohan_Temple_and_Lake_Pichola%2C_Udaipur%2C_1523_7262.jpg${WM}`,
    gallery: [
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Taj_Lake_Palace_Udaipur_from_City_Palace.jpg/1920px-Taj_Lake_Palace_Udaipur_from_City_Palace.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Kumbhalgarh-fort-udaipur-DSC0166-2.jpg/1920px-Kumbhalgarh-fort-udaipur-DSC0166-2.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Mount_Abu%27s_Nakki_Lake_during_Sunset.jpg/1920px-Mount_Abu%27s_Nakki_Lake_during_Sunset.jpg${WM}`,
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrive in Udaipur, evening on Lake Pichola",
        description:
          "Check in by 1 PM and meet the group. Late afternoon boat ride on Lake Pichola, then watch the sun go down from Ambrai Ghat before dinner in the old city.",
      },
      {
        day: 2,
        title: "Udaipur: palaces, gardens and folk dance",
        description:
          "City Palace in the morning, then Jagdish Temple, Saheliyon ki Bari and Fateh Sagar Lake. In the evening, the Dharohar folk dance show at Bagore ki Haveli.",
      },
      {
        day: 3,
        title: "Udaipur to Kumbhalgarh",
        description:
          "A 2.5-hour drive through the Aravalli hills. Walk a stretch of the fort wall and climb to Badal Mahal for the view, then stay for the light and sound show at dusk. Overnight near the fort.",
      },
      {
        day: 4,
        title: "Ranakpur temple and on to Mount Abu",
        description:
          "Morning at the Ranakpur Jain temple, then about 4 hours to Mount Abu, Rajasthan's only hill station. Evening boating or a walk around Nakki Lake and sunset at Sunset Point.",
      },
      {
        day: 5,
        title: "Dilwara, Guru Shikhar and back to Udaipur",
        description:
          "See the marble carving at the Dilwara temples and drive up to Guru Shikhar, the highest point in the Aravallis. After lunch, return to Udaipur (about 3.5 hours). Drop at the railway station or airport by around 6 PM.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. Manali, Solang & Kasol snow trip
  // Price references: justwravel.com "Manali Kasol Himachal Tour" 6D ex-Delhi (from ₹12,000 + GST),
  // treksandtrails.org Manali–Sissu–Kasol (₹19,999–22,999), thrillophilia.com Manali–Kasol group
  // tours. Market band for Volvo-based 5N/6D ≈ ₹12k–16k.
  // ---------------------------------------------------------------------------
  {
    slug: "manali-solang-kasol-snow-trip",
    title: "Manali, Solang & Kasol Winter Snow Trip",
    state: "himachal-pradesh",
    destination: "Himachal Pradesh",
    region: "india",
    departureCity: "Delhi",
    nights: 5,
    days: 6,
    basePriceInr: 12999,
    oldPriceInr: 15499,
    capacity: 24,
    categories: ["group"],
    badge: "Early Bird",
    summary:
      "A winter trip from Delhi for people who want to see proper snow. Two nights in Manali with a full day at Solang and, when the road is open, through the Atal Tunnel to Sissu, then a quiet night by the Parvati river in Kasol before the Volvo home.",
    highlights: [
      "Snow day at Solang Valley, with the Atal Tunnel and Sissu when open",
      "Hadimba temple, Vashisht hot springs and the cafes of Old Manali",
      "Riverside stay in Kasol and a walk to Chalal village",
      "Manikaran Sahib gurudwara and its hot springs",
      "Bonfire night with the group",
    ],
    inclusions: [
      "AC Volvo (semi-sleeper) Delhi to Manali and Kasol/Bhuntar to Delhi",
      "3 nights stay: 2 in a Manali hotel, 1 in a Kasol riverside cottage or camp (twin/triple sharing)",
      "Breakfast and dinner at all stays (6 meals)",
      "Tempo Traveller for sightseeing and the Manali to Kasol transfer",
      "One bonfire evening (weather permitting)",
      "Dedicated TheTripi trip captain from Delhi",
    ],
    exclusions: [
      "Snow activities at Solang (skiing, snow scooters, ropeway) and snow boot/suit rental",
      "Local 4x4 or chain-fitted taxi if heavy snow stops the Tempo Traveller (paid on the spot)",
      "Room heaters and hot water bags",
      "Lunches and any meal not listed",
      "5% GST",
      "Personal expenses, tips and travel insurance",
    ],
    heroImage: `https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Solang_valley_under_snow%2C_2015.jpg/1920px-Solang_valley_under_snow%2C_2015.jpg${WM}`,
    gallery: [
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Hidimba_Devi_Temple%2C_Dhungri_Manali.jpg/1920px-Hidimba_Devi_Temple%2C_Dhungri_Manali.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Solang_Valley%2C_Manali.jpg/1920px-Solang_Valley%2C_Manali.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Parvati_valley_near_Kasol%2C_Kullu_district_in_Himachal_01.jpg/1920px-Parvati_valley_near_Kasol%2C_Kullu_district_in_Himachal_01.jpg${WM}`,
    ],
    itinerary: [
      {
        day: 1,
        title: "Overnight Volvo from Delhi",
        description:
          "Meet the trip captain at the pickup point in Delhi around 5:30 PM. Board the overnight Volvo to Manali.",
      },
      {
        day: 2,
        title: "Arrive in Manali, Old Manali and Hadimba",
        description:
          "Reach Manali by late morning and check in. After some rest, visit the Hadimba temple in the cedar forest, the Vashisht hot springs, and spend the evening in the cafes of Old Manali.",
      },
      {
        day: 3,
        title: "Snow day at Solang and Sissu",
        description:
          "A full day in the snow at Solang Valley. If the police open the road, continue through the Atal Tunnel to Sissu in Lahaul for frozen waterfalls and wide snowfields. Back to Manali for a bonfire dinner.",
      },
      {
        day: 4,
        title: "Manali to Kasol",
        description:
          "Drive about 3 hours down the Kullu valley and up the Parvati valley to Kasol. Stop at Manikaran Sahib for the hot springs and langar, then settle in by the river.",
      },
      {
        day: 5,
        title: "Chalal walk and Volvo back to Delhi",
        description:
          "Easy morning walk across the river to Chalal village, then free time in Kasol's cafes and Israeli bakeries. Check out and board the evening Volvo to Delhi from Bhuntar or Kasol.",
      },
      {
        day: 6,
        title: "Arrive in Delhi",
        description: "Reach Delhi early in the morning. The trip ends here.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 4. McLeodganj, Triund & Bir Billing
  // Price references: justwravel.com "McLeodganj Triund Bir" 6D ex-Delhi (from ₹15,500 + GST,
  // incl. paragliding, runs weekly Jan–Feb 2027), treksandtrails.org McLeodganj–Bir–Tirthan
  // 6N/7D (₹15,999–16,999). Market band for 5N/6D with paragliding ≈ ₹13k–16k.
  // ---------------------------------------------------------------------------
  {
    slug: "mcleodganj-triund-bir-billing",
    title: "McLeodganj, Triund & Bir Billing",
    state: "himachal-pradesh",
    destination: "Himachal Pradesh",
    region: "india",
    departureCity: "Delhi",
    nights: 5,
    days: 6,
    basePriceInr: 13999,
    oldPriceInr: 16499,
    capacity: 20,
    categories: ["group", "trek"],
    badge: "Limited Seats",
    summary:
      "Monasteries and momos in McLeodganj, a night on the Triund ridge facing the snow-covered Dhauladhars, and a tandem paragliding flight over the Kangra valley at Bir. Bir's flying season runs through winter, and the sky is usually clear in January and February.",
    highlights: [
      "Tsuglagkhang, the Dalai Lama's temple complex, and Bhagsu waterfall",
      "9 km trek to Triund and a night at camp below the Dhauladhar range",
      "Tandem paragliding from Billing to Bir, one of the world's top flying sites",
      "Tibetan colony, Chokling monastery and cafes in Bir",
      "Small group with a trek leader on the Triund day",
    ],
    inclusions: [
      "AC Volvo (semi-sleeper) Delhi to Dharamshala and Bir to Delhi",
      "3 nights stay: 1 in a McLeodganj hotel, 1 in tents at Triund, 1 in a Bir guesthouse (twin/triple sharing; quad in tents)",
      "Breakfast and dinner at all stays, plus packed lunch and evening snacks on the trek (8 meals)",
      "Triund trek with local guide, camping gear and forest permits",
      "One tandem paragliding flight at Bir Billing (15–20 minutes), weather permitting",
      "Private transfers between McLeodganj and Bir",
      "Dedicated TheTripi trip captain from Delhi",
    ],
    exclusions: [
      "GoPro video of the flight (pay the pilot directly)",
      "Monastery and museum entry fees",
      "Lunches on non-trek days and any meal not listed",
      "Room heaters",
      "5% GST",
      "Personal expenses, tips and travel insurance",
    ],
    heroImage: `https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Paragliding_at_Bir%2C_HP.jpg/1920px-Paragliding_at_Bir%2C_HP.jpg${WM}`,
    gallery: [
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/McLeodganj%2C_view.jpg/1920px-McLeodganj%2C_view.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Triund%2C_Dharamsala.jpg/1920px-Triund%2C_Dharamsala.jpg${WM}`,
      `https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Bir_billing%2C_Himchal_pradesh.jpg/1920px-Bir_billing%2C_Himchal_pradesh.jpg${WM}`,
    ],
    itinerary: [
      {
        day: 1,
        title: "Overnight Volvo from Delhi",
        description:
          "Meet the trip captain at Majnu ka Tilla around 6:30 PM and board the overnight Volvo to Dharamshala.",
      },
      {
        day: 2,
        title: "Arrive in McLeodganj",
        description:
          "Transfer up to McLeodganj and check in. Visit Tsuglagkhang and the Tibet Museum, walk to Bhagsu waterfall, then spend the evening in the cafes along Jogiwara Road.",
      },
      {
        day: 3,
        title: "Trek to Triund",
        description:
          "Start from Galu Devi temple for the 9 km climb through oak and rhododendron forest. Reach the ridge by mid-afternoon for views of the Dhauladhars and the Kangra valley, then dinner and a night at camp. If heavy snow closes the campsite, we do Triund as a day hike and stay in McLeodganj.",
      },
      {
        day: 4,
        title: "Descend and drive to Bir",
        description:
          "Sunrise from the ridge, then trek down to McLeodganj. After lunch, drive about 2.5 hours to Bir. Evening at the landing site and dinner in the Tibetan colony.",
      },
      {
        day: 5,
        title: "Paragliding and Volvo back to Delhi",
        description:
          "Drive up to the Billing take-off point for a tandem flight down to Bir. Afternoon at Chokling monastery and the colony cafes, then board the evening Volvo to Delhi.",
      },
      {
        day: 6,
        title: "Arrive in Delhi",
        description: "Reach Delhi early in the morning. The trip ends here.",
      },
    ],
  },
];
