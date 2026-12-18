// Trip data. Edit here; the page renders from this file.
// Times are 24h "HH:MM". kind: food | shop | fun | sight | stay. mode: grab | lrt | walk | train.
window.TRIP = {
  title: "Kuala Lumpur",
  start: "2026-12-19",
  end: "2026-12-23",
  party: "2 adults and 3 teens (17, 17, 15)",
  base: "ViiA Residences, KL Eco City",
  flightOut: "18:30",

  days: [
    {
      id: "day-1", date: "2026-12-19", title: "Arrival and Mid Valley",
      area: "KL Eco City, Mid Valley, Chow Kit", spend: [90, 145], sky: "storm",
      notes: [
        { icon: "umbrella", text: "Afternoon thunderstorms are likely, so the day stays indoors." },
        { icon: "chat", text: "Book Heritage Pizza for 5 by WhatsApp before you land." }
      ],
      items: [
        { type: "move", mode: "train", text: "Airport to ViiA by 6-seater Grab, or KLIA Ekspres to KL Sentral then 1 LRT stop to Abdullah Hukum." },
        { type: "stop", kind: "stay", start: "10:20", end: "12:15", title: "Drop bags at ViiA Residences",
          summary: "The concierge holds luggage until 3:00 PM check-in.",
          chips: ["Check-in 3:00 PM"],
          links: [{ label: "Map", map: "ViiA Residences KL Eco City" }] },
        { type: "move", mode: "walk", text: "Covered link bridge to The Gardens Mall" },
        { type: "stop", kind: "shop", start: "12:15", end: "17:30", title: "Mid Valley and The Gardens",
          summary: "Lunch, then streetwear for the teens, all under one roof.",
          chips: ["Free entry", "10 AM to 10 PM"],
          tips: ["Lunch at Oriental Kopi or Verrona Hills.", "Shops: JD Sports, Crossover, Foot Locker, Uniqlo."],
          links: [{ label: "Map", map: "Mid Valley Megamall Kuala Lumpur" }] },
        { type: "move", mode: "grab", start: "17:45", end: "18:30", text: "Freshen up at ViiA, then Grab to Jalan Doraisamy. 20 to 30 min in Saturday traffic." },
        { type: "stop", kind: "food", start: "18:30", end: "20:30", title: "Heritage Pizza KL",
          summary: "Cold-fermented dough pizza in Chow Kit.",
          chips: ["RM45 to 75 pp", "Non-halal"], flag: "Book ahead",
          tips: ["Saturday tables and dough batches sell out early.", "WhatsApp +60 16-921 3798"],
          links: [{ label: "WhatsApp", url: "https://wa.me/60169213798", primary: true, icon: "chat" },
                  { label: "Map", map: "Heritage Pizza KL Jalan Doraisamy" },
                  { label: "Facebook", url: "https://www.facebook.com/HeritagePizzaKL/" }] }
      ]
    },
    {
      id: "day-2", date: "2026-12-20", title: "Bukit Bintang loop",
      area: "Berjaya Times Square and Pavilion KL", spend: [145, 205],
      notes: [
        { icon: "clock", text: "Reach Dragon-i just before 6:00 PM to beat the Sunday queue." }
      ],
      items: [
        { type: "move", mode: "grab", start: "10:30", end: "11:00", text: "ViiA to Berjaya Times Square, 20 to 25 min" },
        { type: "stop", kind: "fun", start: "11:00", end: "14:30", title: "Berjaya Times Square",
          summary: "Indoor roller coaster, bowling and indie fashion, with lunch inside.",
          chips: ["Coaster RM65 to 75", "10 AM to 10 PM"],
          tips: ["The Theme Park is on Level 5 and is optional.", "Indie fashion shops are on the upper floors."],
          links: [{ label: "Map", map: "Berjaya Times Square Kuala Lumpur" }] },
        { type: "move", mode: "walk", text: "10 min walk along Bukit Bintang or the covered walkways" },
        { type: "stop", kind: "shop", start: "14:30", end: "17:45", title: "Pavilion Kuala Lumpur",
          summary: "Tokyo Street, Pop Mart, Bape and the Christmas displays.",
          chips: ["Free entry", "10 AM to 10 PM"],
          tips: ["Tokyo Street is on Level 6."],
          links: [{ label: "Map", map: "Pavilion Kuala Lumpur" }] },
        { type: "stop", kind: "food", start: "17:45", end: "19:30", title: "Dragon-i Peking Duck",
          summary: "Whole Peking duck set, plus xiao long bao and la mian.",
          chips: ["RM45 to 70 pp", "Non-halal", "Pavilion Level 1"], flag: "Before 6 PM",
          tips: ["The duck set is about RM89."],
          links: [{ label: "Map", map: "Dragon-i Peking Duck Pavilion Kuala Lumpur" },
                  { label: "Restaurant", url: "https://www.pavilion-kl.com/store/dragon-i-peking-duck/" }] }
      ]
    },
    {
      id: "day-3", date: "2026-12-21", title: "Dim sum and Sunway",
      area: "Subang Jaya and Sunway", spend: [75, 125],
      notes: [
        { icon: "clock", text: "Early start: leave ViiA at 8:00 AM." },
        { icon: "info", text: "Foo Hing has a 40-minute dine-in limit." }
      ],
      items: [
        { type: "move", mode: "grab", start: "08:00", end: "08:30", text: "ViiA to Taipan USJ, 20 to 25 min" },
        { type: "stop", kind: "food", start: "08:30", end: "09:45", title: "Foo Hing Dim Sum",
          summary: "Baked Portuguese egg tarts, siew mai, har gao and prawn cheong fun.",
          chips: ["RM25 to 40 pp", "Non-halal"], flag: "40 min limit",
          tips: ["A Monday morning avoids the weekend queues."],
          links: [{ label: "Map", map: "Foo Hing Dim Sum Taipan USJ" },
                  { label: "Website", url: "https://foohingdimsum.com.my/" }] },
        { type: "move", mode: "grab", start: "09:45", end: "10:05", text: "Grab, 10 to 15 min. Or LRT to USJ 7, then the BRT Sunway Line." },
        { type: "stop", kind: "fun", start: "10:05", end: "17:00", title: "Sunway Pyramid",
          summary: "Ice skating, archery, drift karting and streetwear, with bubble tea breaks.",
          chips: ["Free entry", "10 AM to 10 PM"],
          links: [{ label: "Map", map: "Sunway Pyramid Mall" }] },
        { type: "move", mode: "grab", start: "17:00", text: "Grab back to ViiA" }
      ]
    },
    {
      id: "day-4", date: "2026-12-22", title: "Chinatown",
      area: "Petaling Street, REXKL, Central Market", spend: [55, 95],
      notes: [
        { icon: "walk", text: "No Grabs needed today. It is all LRT and short walks." }
      ],
      items: [
        { type: "move", mode: "lrt", start: "09:00", end: "09:20", text: "Abdullah Hukum to Pasar Seni, Kelana Jaya Line, 3 stops. About RM2 each." },
        { type: "stop", kind: "food", start: "09:20", end: "11:30", title: "Petaling Street breakfast",
          summary: "Kaya toast and half-boiled eggs at Ho Kow, or wantan mee at Koon Kee.",
          chips: ["RM15 to 30 pp"],
          tips: ["Ho Kow is closed on Mondays, so Tuesday works.", "Grab muah chee and apam balik from the stalls."],
          links: [{ label: "Ho Kow", map: "Ho Kow Hainam Kopitiam Kuala Lumpur" },
                  { label: "Koon Kee", map: "Koon Kee Wantan Mee Petaling Street" }] },
        { type: "move", mode: "walk", text: "4 min walk to Jalan Sultan" },
        { type: "stop", kind: "sight", start: "11:30", end: "13:30", title: "REXKL",
          summary: "An old cinema turned BookXcess maze bookstore, indie shops and a food hall.",
          chips: ["Free entry"],
          tips: ["Food hall vendors rest on Mondays, so all are open on Tuesday."],
          links: [{ label: "Map", map: "REXKL Jalan Sultan Kuala Lumpur" }] },
        { type: "move", mode: "walk", text: "6 min walk" },
        { type: "stop", kind: "shop", start: "13:30", end: "16:00", title: "Central Market and Kwai Chai Hong",
          summary: "Air-conditioned craft and batik shopping, then photos at the lane murals.",
          chips: ["Free entry", "10 AM to 10 PM"],
          links: [{ label: "Central Market", map: "Central Market Kuala Lumpur" },
                  { label: "Kwai Chai Hong", map: "Kwai Chai Hong Kuala Lumpur" }] },
        { type: "move", mode: "lrt", start: "16:00", text: "LRT from Pasar Seni back to Abdullah Hukum" }
      ]
    },
    {
      id: "day-5", date: "2026-12-23", title: "Luge, lunch, fly home",
      area: "Rawang, Pudu, KL Eco City", spend: [135, 165],
      notes: [
        { icon: "shoe", text: "Closed-toe shoes for everyone at the luge." },
        { icon: "umbrella", text: "Heavy rain in the morning? Swap with Day 3 and spend it at Sunway Pyramid." },
        { icon: "plane", text: "Leave ViiA for the airport by 3:45 PM at the latest." }
      ],
      items: [
        { type: "stop", kind: "stay", start: "08:45", end: "09:15", title: "Check out and store bags",
          summary: "Leave suitcases with the ViiA concierge and travel light.",
          links: [] },
        { type: "move", mode: "grab", start: "09:15", end: "10:00", text: "ViiA to Gamuda Luge Gardens, Rawang. 40 to 45 min" },
        { type: "stop", kind: "fun", start: "10:00", end: "12:15", title: "Skyline Luge Kuala Lumpur",
          summary: "The Joy of Luge bundle: 4 rides each.",
          chips: ["About RM92 pp"], flag: "Closed-toe shoes",
          tips: ["Book online before the day.", "The Hyfly Zipline is closed for maintenance."],
          links: [{ label: "Book tickets", url: "https://kualalumpur.skylineluge.com/", primary: true, icon: "ticket" },
                  { label: "Map", map: "Skyline Luge Kuala Lumpur Gamuda Luge Gardens Rawang" }] },
        { type: "move", mode: "grab", start: "12:15", end: "13:00", text: "Rawang to Pudu Ulu, 40 to 45 min" },
        { type: "stop", kind: "food", start: "13:00", end: "14:15", title: "Restoran Char Siew Yoong",
          summary: "Caramelised char siew and crispy siew yoke.",
          chips: ["RM20 to 35 pp", "Non-halal", "10:30 AM to 4:30 PM"], flag: "Arrive by 1 PM",
          tips: ["The signature roasts sell out, so do not be late."],
          links: [{ label: "Map", map: "Restoran Char Siew Yoong Pudu Ulu" }] },
        { type: "move", mode: "grab", start: "14:15", text: "Grab back to ViiA, about 20 min" },
        { type: "stop", kind: "stay", start: "14:35", end: "15:45", title: "Collect bags and head to the airport",
          summary: "Leave by 3:30 to 3:45 PM for the 6:30 PM flight.",
          tips: ["Grab to KLIA or KLIA2 takes 45 to 60 min.", "Or 10 min to KL Sentral for the KLIA Ekspres."],
          links: [{ label: "KL Sentral", map: "KL Sentral KLIA Ekspres" }] }
      ]
    }
  ],

  checklist: [
    { id: "ck-pizza", text: "Heritage Pizza, table for 5", sub: "Sat 19 Dec, by WhatsApp" },
    { id: "ck-luge", text: "Skyline Luge, 5 Joy of Luge bundles", sub: "Wed 23 Dec, about RM92 each" },
    { id: "ck-coaster", text: "Times Square Theme Park", sub: "Sun 20 Dec, optional, can decide on the day" },
    { id: "ck-grab", text: "Grab app set to GrabCar Plus (6-seater)", sub: "Most road trips need the bigger car" },
    { id: "ck-shoes", text: "Pack closed-toe shoes for all 5", sub: "Required at the luge" }
  ],

  budget: [
    { label: "Food and dining", min: 1400, max: 2200, note: "RM280 to 440 per person" },
    { label: "Activities and tickets", min: 780, max: 900, note: "Luge bundles, optional theme park" },
    { label: "Local transport", min: 400, max: 620, note: "6-seater Grabs and LRT" }
  ],
  budgetTotal: [2580, 3720],
  budgetPer: [515, 745]
};
