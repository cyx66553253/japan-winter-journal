const flightAirports = {
  HKG: {
    city: "香港",
    name: "香港国际机场",
    utcOffset: "+08:00",
    departuresUrl: "https://www.hongkongairport.com/tc/flights/departures/passenger.page"
  },
  NRT: {
    city: "东京",
    name: "成田国际机场",
    utcOffset: "+09:00",
    departuresUrl: "https://www.narita-airport.jp/ja/flight/dep-search/"
  },
  SIN: {
    city: "新加坡",
    name: "樟宜机场",
    utcOffset: "+08:00",
    departuresUrl: "https://www.changiairport.com/en/fly/flight-information/departures.html"
  }
};

const flightGateCheckpoints = [1, 1.5, 2, 4, 12, 24];
const flightGateRetrySeconds = 300;
const millisecondsPerHour = 3_600_000;

function flightGateCheckpoint(timeUntilDeparture) {
  if (timeUntilDeparture <= 0) return null;
  return flightGateCheckpoints.find((hours) => timeUntilDeparture <= hours * millisecondsPerHour) ?? null;
}

function flightDepartureDateTime(date, flight) {
  return date + "T" + flight.depart + ":00" + flightAirports[flight.origin].utcOffset;
}

const flightGroups = [
  {
    date: "2026-11-29",
    label: "去程",
    direction: "抵达东京",
    flights: [
      {
        airline: "ANA", number: "NH802", depart: "06:35", arrive: "14:30",
        origin: "SIN", destination: "NRT", departureTerminal: "T2 航站楼", arrivalTerminal: "T1 南翼",
        gateReference: { gate: "E8", checkedAt: "2026-11-29T03:11:00+08:00" },
        theme: "ana"
      },
      {
        airline: "大湾区航空", number: "HB320", depart: "09:05", arrive: "14:10",
        origin: "HKG", destination: "NRT", departureTerminal: "T2 值机 · T1 登机", arrivalTerminal: "T2 航站楼",
        theme: "gba"
      }
    ]
  },
  {
    date: "2026-12-06",
    label: "返程",
    direction: "东京出发",
    flights: [
      {
        airline: "ZIPAIR", number: "ZG63", depart: "15:05", arrive: "21:40",
        origin: "NRT", destination: "SIN", departureTerminal: "T1 北翼", arrivalTerminal: "T1 航站楼",
        theme: "zipair"
      }
    ]
  }
];

const stays = {
  tokyoStation: {
    name: "Karaksa Hotel Tokyo Station", category: "hotel", dates: "11/29", amount: "$290.33",
    address: "東京都中央区八重洲1-5-3"
  },
  hakone: {
    name: "Setsugetsuka Hakone", category: "onsen", dates: "11/30–12/01", amount: "$1,182.81",
    mapName: "季の湯 雪月花", address: "神奈川県足柄下郡箱根町強羅1300-34"
  },
  atami: {
    name: "Furuya Ryokan Atami", category: "onsen", dates: "12/02–12/03", amount: "$2,149.02",
    mapName: "古屋旅館", address: "静岡県熱海市東海岸町5-24"
  },
  tokyoNiwa: {
    name: "Hotel Niwa Tokyo", category: "hotel", dates: "12/04–12/05", amount: "$858",
    mapName: "庭のホテル 東京", address: "東京都千代田区神田三崎町1-1-16"
  }
};

const atamiTokyoSchedule = {
  date: "2026-12-04",
  origin: "热海",
  destination: "东京",
  departureWindow: ["10:00", "18:00"],
  source: "https://timetables.jreast.co.jp/2612/timetable/tt0064/0064020.html",
  // Train name, local departure and arrival, and the verified boarding platform when available.
  trains: [
    ["こだま 900", "06:25", "07:06"],
    ["こだま 902", "06:42", "07:24"],
    ["こだま 904", "06:53", "07:36"],
    ["こだま 906", "07:05", "07:48"],
    ["こだま 908", "07:15", "08:00"],
    ["こだま 910", "07:23", "08:08"],
    ["こだま 912", "07:32", "08:17"],
    ["こだま 914", "07:43", "08:30"],
    ["こだま 916", "07:53", "08:36"],
    ["こだま 918", "08:08", "08:54"],
    ["こだま 920", "08:17", "09:03"],
    ["こだま 800", "08:44", "09:30"],
    ["こだま 922", "09:02", "09:48"],
    ["こだま 802", "09:32", "10:18"],
    ["こだま 804", "10:02", "10:48", 7],
    ["こだま 806", "10:35", "11:18", 7],
    ["こだま 808", "11:02", "11:48", 7],
    ["ひかり 700", "11:05", "11:42", 7],
    ["こだま 810", "11:32", "12:18", 7],
    ["こだま 812", "12:02", "12:48", 7],
    ["こだま 814", "12:35", "13:18", 7],
    ["こだま 816", "13:02", "13:48", 7],
    ["ひかり 704", "13:05", "13:42", 7],
    ["こだま 818", "13:32", "14:18", 7],
    ["こだま 820", "14:02", "14:48", 7],
    ["こだま 822", "14:35", "15:18", 7],
    ["こだま 824", "15:02", "15:48", 7],
    ["こだま 826", "15:32", "16:18", 7],
    ["こだま 828", "16:02", "16:48", 7],
    ["こだま 830", "16:32", "17:18", 7],
    ["こだま 832", "17:02", "17:48", 7],
    ["こだま 834", "17:32", "18:18", 7],
    ["こだま 836", "18:02", "18:48"],
    ["こだま 838", "18:32", "19:18"],
    ["こだま 840", "19:02", "19:48"],
    ["ひかり 716", "19:05", "19:42"],
    ["こだま 842", "19:32", "20:18"],
    ["こだま 844", "20:02", "20:48"],
    ["こだま 846", "20:35", "21:18"],
    ["こだま 848", "21:02", "21:48"],
    ["こだま 850", "21:26", "22:12"],
    ["こだま 852", "22:02", "22:48"],
    ["こだま 854", "22:41", "23:24"]
  ]
};

const shinagawaOdawaraSchedule = {
  date: "2026-11-30",
  origin: "品川",
  destination: "小田原",
  departureWindow: ["13:00", "17:00"],
  source: "https://timetables.jreast.co.jp/2612/timetable/tt0788/0788010.html",
  trains: [
    ["こだま 815", "10:04", "10:30", 24],
    ["こだま 817", "10:34", "11:00", 24],
    ["こだま 819", "11:04", "11:30", 24],
    ["こだま 821", "11:34", "12:00", 24],
    ["ひかり 641", "11:40", "12:06", 24],
    ["こだま 823", "12:04", "12:30", 24],
    ["こだま 825", "12:34", "13:00", 24],
    ["こだま 827", "13:04", "13:30", 24],
    ["こだま 829", "13:34", "14:00", 24],
    ["ひかり 645", "13:40", "14:06", 24],
    ["こだま 831", "14:04", "14:30", 24],
    ["こだま 833", "14:34", "15:00", 24],
    ["こだま 835", "15:04", "15:30", 24],
    ["こだま 837", "15:34", "16:00", 24],
    ["ひかり 649", "15:40", "16:06", 24],
    ["こだま 839", "16:04", "16:30", 24],
    ["こだま 841", "16:34", "17:00", 24],
    ["こだま 843", "17:04", "17:30", 24],
    ["こだま 845", "17:34", "18:00", 24],
    ["ひかり 653", "17:40", "18:06", 24]
  ]
};

const tripCityReadings = { 东京: "とうきょう", 箱根: "はこね", 热海: "あたみ" };
const tokyoArrivalFlightGroup = flightGroups.find((group) => group.date === "2026-11-29");
const naritaTokyoSchedule = {
  date: tokyoArrivalFlightGroup.date,
  origin: "成田机场 T1",
  destination: "东京",
  service: "成田特快",
  departureWindow: ["15:00", "17:00"],
  source: "https://timetables.jreast.co.jp/2612/timetable/tt1130/1130021.html",
  usualPlatform: 1,
  trains: [
    ["N’EX 12", "10:15", "11:14"],
    ["N’EX 14", "10:45", "11:44"],
    ["N’EX 16", "11:14", "12:14"],
    ["N’EX 18", "11:44", "12:44"],
    ["N’EX 20", "12:20", "13:15"],
    ["N’EX 22", "12:45", "13:45"],
    ["N’EX 24", "13:14", "14:15"],
    ["N’EX 26", "13:44", "14:45"],
    ["N’EX 28", "14:20", "15:15"],
    ["N’EX 30", "14:45", "15:45"],
    ["N’EX 32", "15:14", "16:14"],
    ["N’EX 34", "15:44", "16:45"],
    ["N’EX 36", "16:19", "17:18"],
    ["N’EX 38", "16:44", "17:45"],
    ["N’EX 40", "17:16", "18:18"],
    ["N’EX 42", "17:45", "18:48"]
  ]
};

const tripDays = [
  {
    date: tokyoArrivalFlightGroup.date,
    city: "东京",
    cover: "tokyo-station",
    stay: stays.tokyoStation,
    plans: [
      ...tokyoArrivalFlightGroup.flights.map((flight) => ({
        time: flight.arrive, place: `${flight.airline} ${flight.number} · 抵达成田`, category: "flight",
        note: `${flight.arrivalTerminal} · 入境取行李`
      })).sort((a, b) => a.time.localeCompare(b.time)),
      {
        time: "15:25", place: "成田机场", category: "train",
        note: "T1 B1 · JR 售票处（闸机外）碰面\nT2 一楼 8／18 号站 · 免费接驳车约 10 分钟"
      },
      {
        time: "15:44", place: "成田特快", category: "train",
        note: `N’EX 34 号 · T1 通常 ${naritaTokyoSchedule.usualPlatform} 号站台`,
        schedule: naritaTokyoSchedule
      },
      {
        time: "16:45", place: "东京站", category: "train",
        note: "从八重洲北口出站 · 步行去酒店"
      },
      { time: "17:15", place: "JR 山手线", category: "train", note: "酒店出发" },
      {
        time: "18:00", place: "SUSHI YOSHIKAWA EBISU", category: "dining",
        mapName: "鮨よしかわ 恵比寿",
        address: "東京都渋谷区恵比寿1-6-3 ゼネラル恵比寿イースト1階"
      }
    ]
  },
  {
    date: "2026-11-30",
    city: "箱根",
    cover: "hakone-ashi",
    stay: stays.hakone,
    plans: [
      {
        time: "12:00", place: "Liko by maris", category: "salon",
        address: "東京都港区南青山3-13-22 善光堂ビル2F"
      },
      {
        time: "14:30", place: "表参道 · 出租车", category: "taxi",
        note: "出发前往品川站港南口 · 约 20–30 分钟"
      },
      {
        time: "15:34", place: "东海道新干线 · 品川站上车", category: "train",
        note: "こだま 837 号 · 24 号站台",
        schedule: shinagawaOdawaraSchedule
      },
      {
        time: "16:00", place: "小田原站下车", category: "train"
      },
      {
        time: "16:05", place: "小田原站 · 出租车", category: "taxi",
        note: "出发前往季の湯 雪月花 · 预计 16:40–16:50 抵达"
      }
    ]
  },
  {
    date: "2026-12-01", city: "箱根", cover: "hakone-ashi", stay: stays.hakone,
    plans: [{ time: "10:00", place: "箱根雪月花 · 前台", category: "reception", note: "预约出租车" }]
  },
  {
    date: "2026-12-02",
    city: "热海",
    cover: "atami-coast",
    stay: stays.atami,
    plans: [{ time: "11:00", place: "出租车", category: "taxi", note: "季の湯 雪月花 → 古屋旅館 · 直达" }]
  },
  {
    date: "2026-12-03", city: "热海", cover: "atami-coast", stay: stays.atami,
    plans: [{ time: "10:00", place: "古屋旅馆 · 前台", category: "reception", note: "预约出租车" }]
  },
  {
    date: "2026-12-04",
    city: "东京",
    cover: "ginza-clock",
    stay: stays.tokyoNiwa,
    plans: [
      {
        time: "11:00", place: "古屋旅馆 · 出租车", category: "taxi", note: "出发"
      },
      {
        time: "11:32", place: "东海道新干线 · 热海站上车", category: "train",
        note: "こだま 810 号 · 7 号站台",
        schedule: atamiTokyoSchedule
      },
      {
        time: "12:18", place: "东京站下车", category: "train"
      },
      {
        time: "18:00", place: "北海道 知梦仁 · 银座店", category: "dining",
        mapName: "北海道 知夢仁 銀座店",
        address: "東京都中央区銀座8-2-1 ニッタビル 3F"
      },
      {
        time: "21:00", place: "Lond Ginza", category: "salon",
        address: "東京都中央区銀座2-8-19 FPG links GINZA 2F"
      }
    ]
  },
  {
    date: "2026-12-05",
    city: "东京",
    cover: "tokyo-dome-yoasobi",
    stay: stays.tokyoNiwa,
    plans: [
      {
        time: "10:00", place: "整体 王院長", category: "salon", lang: "ja",
        note: "セイタイ オウインチョウ", noteLang: "ja",
        mapName: "整体 王院長",
        address: "東京都港区東麻布2丁目3-5 第一ビル4階"
      },
      {
        time: "16:30", place: "东京巨蛋", category: "concert",
        note: "YOASOBI 演唱会到场 · 15:30 开放入场",
        address: "東京都文京区後楽1-3-61",
        mapQuery: "東京ドーム 東京都文京区後楽1-3-61"
      },
      {
        time: "18:00", place: "YOASOBI 巡回演唱会「超惑星」", category: "concert",
        titleShimmer: "超惑星",
        note: "演出开场 · 两人均须出示护照原件"
      }
    ]
  },
  {
    date: "2026-12-06",
    city: "东京",
    cover: "tokyo-departure",
    preFlightPlans: [
      {
        time: "11:00", place: "Hotel Niwa Tokyo · 出租车", category: "taxi",
        note: "出发前往京成上野站 · 约 15 分钟"
      },
      {
        time: "11:37", place: "Skyliner · 京成上野站上车", category: "train",
        note: "139 号 · 直达成田机场 T1"
      },
      {
        time: "12:25", place: "成田机场下车", category: "train",
        note: "T1 · 前往北翼 4 楼办理 ZIPAIR 值机"
      }
    ]
  }
];

// Google Maps and Tabelog scores checked on 2026-11-28. The Google high-score label starts at 4.3.
const exploreGuides = [
  {
    id: "hakone",
    name: "箱根雪月花",
    region: "箱根 · 强罗",
    dates: "11 月 30 日–12 月 2 日",
    visitDates: ["2026-11-30", "2026-12-01"],
    summary: "山间散步 · 玻璃手作 · 豆腐炸排",
    image: "./assets/hakone-ashi.jpg",
    origin: "季の湯 雪月花 神奈川県足柄下郡箱根町強羅1300-34",
    routes: [
      ["箱根雪月花", "11 月 30 日傍晚 · 从小田原进山到强罗后先入住。旅馆离强罗站约 1 分钟，放好行李就可以去泡汤。"],
      ["强罗", "12 月 1 日 · 10:00 请前台预约次日出租车，11:00 去田村银胜亭吃午餐。下午留给雕刻之森，或者把强罗公园和玻璃手作排在一起。"],
      ["大涌谷", "晴天备选 · 想看火山和富士山的话，12 月 1 日留半天给缆车。出门前看能见度和运行状态，12 月 2 日 11:00 要从旅馆出发去热海。"]
    ],
    groups: [
      {
        title: "餐饮",
        spots: [
          {
            // 照片 1 https://www.hakonenavi.jp/wp-content/uploads/2018/01/spot_1253_img01.jpg
            // 照片 2 https://www.hakonenavi.jp/wp-content/uploads/2018/01/spot_1253_img02.jpg
            name: "田村银胜亭 本店",
            photoId: "tamura", photoDescriptions: ["招牌豆腐炸排煮", "强罗本店"],
            localName: "田むら銀かつ亭 本店",
            address: "神奈川県足柄下郡箱根町強羅1300-739",
            access: "步行约 2 分钟",
            hours: ["11:00–14:30 / 17:00–19:00 截单", "11:00–14:30 截单 · 晚餐休息"],
            tags: [["google", "Google 4.1"], ["tabelog", "Tabelog 3.49 · 炸猪排百名店 2018"]],
            description: "招牌是豆腐炸排煮。豆腐夹上肉末炸香，再用鸡蛋和高汤煮成一锅，搭配米饭。",
            tip: "周二只做午餐，周三休息。想吃这家，可以 11:00 左右到店，午餐高峰要给排队留时间。",
            // 箱根官方旅游信息 https://www.hakonenavi.jp/spot/1253
            // 食べログ https://tabelog.com/kanagawa/A1410/A141001/14001492/
            // 百名店选出记录 https://tabelog.com/cn/kanagawa/A1410/A141001/14001492/
          },
          {
            // 照片 1 https://cdn.4travel.jp/img/thumbnails/imk/tips_pict/15/08/97/650x450_15089729.jpg?updated_at=1509977204
            // 照片 2 https://tblg.k-img.com/restaurant/images/Rvw/330031/640x640_rect_3700875c32164553c34e28377ffa8cf1.jpg
            name: "箱根饺子中心",
            photoId: "gyoza", photoDescriptions: ["店里的煎饺", "饺子中心"],
            localName: "餃子センター",
            address: "神奈川県足柄下郡箱根町強羅1300-537",
            access: "步行约 5 分钟",
            hours: ["11:30–15:00 / 17:00–20:00", "11:30–15:00 / 17:00–20:00"],
            tags: [["google", "Google 4.1"], ["tabelog", "Tabelog 3.48"]],
            description: "在旅馆和雕刻之森之间。可以点几种煎饺一起分着吃，店里也有水饺和定食。",
            tip: "田村排得太久时可以改来这家。午餐 14:30、晚餐 19:30 截单，带一点现金。",
            // 店铺官网 https://hakone-gyozacenter.com/
            // 食べログ https://tabelog.com/kanagawa/A1410/A141001/14003374/
          },
          {
            // 照片 1 https://coffeecamp-hakone.com/assets/img/02.jpg
            // 照片 2 https://coffeecamp-hakone.com/assets/img/03.jpg
            name: "COFFEE CAMP",
            photoId: "coffee", photoDescriptions: ["店内一角", "咖啡与轻食"],
            localName: "COFFEE CAMP",
            kana: "コーヒーキャンプ",
            address: "神奈川県足柄下郡箱根町強羅1320-261",
            access: "强罗站旁 · 步行可到",
            hours: ["08:00–16:30 · 16:00 截单", "08:00–16:30 · 16:00 截单"],
            tags: [["google-high", "Google 高分 4.4"], ["tabelog", "Tabelog 3.50"]],
            description: "早上有咖啡和吐司，午间有三明治、意式烩饭。上山前想先坐一会儿，或退房前想买杯咖啡，这里最顺路。",
            tip: "午餐和饮品各有最后点单时间，下午到店前先看官网。",
            // 菜单与营业时间 https://coffeecamp-hakone.com/
            // 食べログ https://tabelog.com/kanagawa/A1410/A141001/14082333/
          },
          {
            // 照片 1 https://itoh-dining.co.jp/gorabrewery/common/img/img235uj0418_1.jpg
            // 照片 2 https://itoh-dining.co.jp/gorabrewery/common/img/img2048f3157_1.jpg
            name: "GORA BREWERY & GRILL",
            localName: "GORA BREWERY & GRILL",
            kana: "ゴウラ ブリュワリーアンドグリル",
            address: "神奈川県足柄下郡箱根町強羅1300-72",
            access: "步行约 6–9 分钟",
            hours: ["13:00–21:00", "13:00–21:00"],
            tags: [["seasonal", "炭火烧烤与精酿"]],
            photoId: "gora-grill",
            photoDescriptions: ["火焰烤肉与精酿", "餐厅内景"],
            description: "主打炭火烤肉和时蔬，也有店里酿的啤酒。入住当晚如果在外吃，可在强罗就近坐下来吃正餐。",
            tip: "晚餐宜提前订位，当天可电话询问。",
            // 店铺信息 https://itoh-dining.co.jp/gorabrewery/
          },
          {
            // 照片 1 https://hakone-no-mori-no-pancake.com/wp-content/uploads/2022/07/img2-285x285.jpg
            // 照片 2 https://hakone-no-mori-no-pancake.com/wp-content/uploads/2022/11/2U1A1843-1.jpg
            name: "箱根森林松饼",
            localName: "箱根の森のパンケーキ",
            address: "神奈川県足柄下郡箱根町強羅1300-407",
            access: "步行约 3–5 分钟",
            hours: ["10:00–17:00 · 16:00 截单", "10:00–17:00 · 16:00 截单"],
            tags: [["seasonal", "现做松饼"]],
            photoId: "pancakes",
            photoDescriptions: ["招牌松饼", "强罗店门面"],
            description: "可以分着吃厚松饼，想吃咸口也有意面和汉堡。",
            tip: "11 月 30 日抵达时可能已过截单时间，留到 12 月 1 日更从容。",
            // 店铺信息 https://hakone-no-mori-no-pancake.com/
          },
          {
            // 照片 1 https://tblg.k-img.com/restaurant/images/Rvw/284543/3b8648cfc2a0cf9fabc9cefbd02f8e1e.jpg
            // 照片 2 https://tblg.k-img.com/restaurant/images/Rvw/248310/0817fc193682db895802632e927635fe.jpg
            name: "箱根银豆腐",
            localName: "箱根 銀豆腐",
            address: "神奈川県足柄下郡箱根町強羅1300-261",
            access: "步行约 2–4 分钟",
            hours: ["07:00 起 · 售完即止", "07:00 起 · 售完即止"],
            tags: [["seasonal", "强罗现舀豆腐"]],
            photoId: "gindofu",
            photoDescriptions: ["现舀嫩豆腐", "强罗站旁店面"],
            description: "在强罗站旁尝一份「しゃくり豆腐」，豆腐刚做好就用勺子舀给客人。",
            tip: "适合 12 月 1 日上午顺路去，供应量随当天制作而定。",
            // 店铺信息 https://www.at-yokohama.net/spots/1142
          },
          {
            // 照片 1 https://godai-fukuan.com/menu_img/%E3%81%9B%E3%81%84%E3%82%8D.JPG
            // 照片 2 https://stat.ameba.jp/user_images/20231104/10/namahamayuka/ba/ea/j/o1080081015359863630.jpg
            name: "五代福庵",
            localName: "箱根そば 五代福庵",
            address: "神奈川県足柄下郡箱根町強羅1300-276",
            access: "步行约 3–5 分钟",
            hours: ["11:00–18:00 · 17:00 截单", null],
            tags: [["seasonal", "强罗荞麦老店"]],
            photoId: "fukuan",
            photoDescriptions: ["店里的荞麦面", "强罗店面"],
            description: "想吃清淡一些，可以点荞麦面。想吃热的可以看看鸭肉荞麦面。",
            tip: "12 月 1 日周二定休。11 月 30 日到强罗后如果赶得及 17:00，可就近吃。",
            // 店铺信息 https://godai-fukuan.com/access.html
          }
        ],
        farther: [
          {
            // 照片 1 https://www.bthjapan.com/img/hakone/bakery02.jpg
            // 照片 2 https://www.bthjapan.com/img/hakone/coffe_vista01.jpg
            name: "Bakery & Table 箱根",
            localName: "ベーカリー＆テーブル 箱根",
            address: "神奈川県足柄下郡箱根町元箱根9-1",
            mode: "driving",
            access: "出租车约 20–30 分钟",
            hours: ["09:00–17:00 · 面包店", "09:00–17:00 · 面包店"],
            tags: [["google", "Google 4.1"], ["seasonal", "芦之湖畔咖啡"]],
            photoId: "bakery", photoDescriptions: ["店内烘焙面包", "临湖用餐区"],
            description: "元箱根港边的面包店。想吃点轻食，可以挑咖喱面包，再到临湖座位喝咖啡看船。",
            tip: "可以和箱根神社同一天去。山区山路和湖边车流会影响用时，回程可请店家协助叫车。",
            // 店铺营业与交通 https://www.bthjapan.com/hakone.php
          },
          {
            // 照片 1 https://image.co-trip.jp/common/userpost/images_l/201902/1020334726261347.jpg
            // 照片 2 https://naraya-cafe.com/wp-content/uploads/2014/07/cafe-1024x683.jpg
            name: "NARAYA CAFE",
            localName: "NARAYA CAFE",
            kana: "ナラヤカフェ",
            address: "神奈川県足柄下郡箱根町宮ノ下404-13",
            mode: "transit",
            access: "登山电车＋步行约 15–25 分钟",
            hours: ["10:30–17:00", "10:30–17:00"],
            tags: [["seasonal", "宫之下足汤咖啡"]],
            photoId: "naraya",
            photoDescriptions: ["葫芦最中", "咖啡馆内"],
            description: "宫之下站旁的足汤咖啡馆，可以点葫芦形最中，自己把甜馅夹进外壳。",
            tip: "可与富士屋酒店排在同一趟，午饭后回宫之下站前坐一会儿。",
            // 店铺信息 https://naraya-cafe.com/access
          },
          {
            // 照片 1 https://www.fujiyahotel.jp/meal/cascade/i70beg00000017pc-img/i70beg0000002i1y.jpg
            // 照片 2 https://www.fujiyahotel.jp/meal/cascade/i70beg00000017pc-img/i70beg00000017t8.jpg
            name: "富士屋酒店 · Cascade",
            localName: "富士屋ホテル レストラン・カスケード",
            address: "神奈川県足柄下郡箱根町宮ノ下359",
            mode: "transit",
            access: "登山电车＋步行约 20–30 分钟",
            hours: ["午餐 11:30–15:00 · 13:30 截单", "午餐 11:30–15:00 · 13:30 截单"],
            tags: [["seasonal", "经典酒店咖喱"]],
            photoId: "cascade",
            photoDescriptions: ["富士屋酒店牛肉咖喱", "卡斯凯德餐厅"],
            description: "富士屋酒店里的西餐厅，可以吃经典牛肉咖喱，也可以看看旧宴会厅保留下来的彩玻璃。",
            tip: "适合 12 月 1 日专程吃午饭。预约时选 Cascade 餐厅。",
            // 店铺信息 https://www.fujiyahotel.jp/meal/cascade/
          },
          {
            // 照片 1 https://tblg.k-img.com/restaurant/images/Rvw/127995/640x640_rect_127995340.jpg
            // 照片 2 https://www.yoshiike.org/_img/area_guide/img_5.jpg
            name: "はつ花 本店",
            localName: "はつ花そば 本店",
            address: "神奈川県足柄下郡箱根町湯本635",
            mode: "transit",
            access: "箱根汤本 · 登山电车＋步行约 40–50 分钟",
            hours: ["10:00–19:00 · 18:45 截单", "10:00–19:00 · 18:45 截单"],
            tags: [["seasonal", "汤本山药荞麦"]],
            photoId: "hatsuhana",
            photoDescriptions: ["山药荞麦面", "汤本桥旁本店"],
            description: "汤本桥边的荞麦老店。可点冷荞麦配山药泥和鸡蛋，也有暖汤面。",
            tip: "适合 11 月 30 日进山途中停一站。若已到强罗，专程往返可以留给 12 月 1 日。",
            // 店铺信息 https://hatsuhana.co.jp/access/
          },
          {
            // 照片 1 https://amasake-chaya.com/img/item_01.jpg
            // 照片 2 https://amasake-chaya.com/img/item_02.jpg
            name: "箱根甘酒茶屋",
            localName: "甘酒茶屋",
            address: "神奈川県足柄下郡箱根町畑宿二子山395-28",
            mode: "driving",
            access: "出租车约 25–40 分钟",
            hours: ["07:00–17:30 · 17:00 截单", "07:00–17:30 · 17:00 截单"],
            tags: [["seasonal", "箱根旧街道茶屋"]],
            photoId: "amazake",
            photoDescriptions: ["米曲甘酒", "黄豆粉力饼"],
            description: "在茅草屋檐下喝一杯热米曲甘酒，配现烤的力饼。",
            tip: "可安排在 12 月 1 日，和芦之湖、箱根神社一起逛。回程先看巴士班次。",
            // 店铺信息 https://amasake-chaya.com/
          },
          {
            // 照片 1 https://image.jimcdn.com/app/cms/image/transf/dimension=294x10000:format=jpg/path/sc95f1a6bf50840d2/image/i0967562cb736f8c5/version/1599810047/image.jpg
            // 照片 2 https://www.hakone.or.jp/files/7118/w016_2020122210052590690.jpg
            name: "荞麦九十九",
            localName: "じねんじょ蕎麦 箱根 九十九",
            address: "神奈川県足柄下郡箱根町仙石原917-11",
            mode: "driving",
            access: "仙石原 · 出租车约 15–25 分钟",
            hours: ["10:00–20:00 · 19:30 截单", "10:00–20:00 · 19:30 截单"],
            tags: [["seasonal", "山药芝麻荞麦"]],
            photoId: "tsukumo",
            photoDescriptions: ["店里打制荞麦面", "仙石原店面"],
            description: "以自然薯荞麦面出名。可以点山药泥和芝麻一起拌的荞麦，想吃热的也有汤面。",
            tip: "12 月 1 日逛完玻璃之森、看过 16:00 亮灯后，可以接着来吃晚饭。",
            // 店铺信息 https://www.hakone-soba.com/
          }
        ]
      },
      {
        title: "体验",
        spots: [
          {
            // 照片 1 https://www.hakone-oam.or.jp/mrmm/media/1366x0_topslides_10312606_103126062.jpg
            // 照片 2 https://www.hakone-oam.or.jp/mrmm/media/1366x0_topslides_10312263_103122626.jpg
            name: "雕刻之森美术馆",
            photoId: "sculpture", photoDescriptions: ["户外雕塑园", "彩玻璃塔内部"],
            localName: "彫刻の森美術館",
            address: "神奈川県足柄下郡箱根町二ノ平1121",
            access: "步行约 11–15 分钟",
            hours: ["09:00–17:00 · 16:30 停止入馆", "09:00–17:00 · 16:30 停止入馆"],
            tags: [["google-high", "Google 高分 4.5"]],
            description: "顺着山坡看户外雕塑，再进毕加索馆。晴天可以登彩玻璃塔看山，预留约 1.5–2 小时。少走路也可从强罗坐一站到雕刻之森站。",
            tip: "儿童攀爬区「网之森」11 月 30 日至 12 月 4 日检修关闭。馆内其他区域可按正常开放安排。",
            // 票价与开放时间 https://www.hakone-oam.or.jp/info/
            // 网之森关闭公告 https://www.hakone-oam.or.jp/newstopics/important.cgi?id=12299715
          },
          {
            // 照片 1 https://www.crafthouse.org/images/img-glassblowing.jpg
            // 照片 2 https://www.crafthouse.org/images/img-pottery.jpg
            name: "箱根 Craft House",
            photoId: "craft", photoDescriptions: ["吹玻璃体验", "陶艺体验"],
            localName: "箱根クラフトハウス",
            address: "神奈川県足柄下郡箱根町強羅1300 箱根強羅公園内",
            access: "步行约 5 分钟 · 公园内",
            hours: ["10:00–17:00", "10:00–16:30 · 陶器彩绘休息"],
            tags: [["google-high", "Google 高分 4.8"]],
            description: "可以一起做吹玻璃、陶艺或喷砂玻璃。想做能马上带走的小纪念品，可以先看喷砂项目，省去等待烧制或寄送。",
            tip: "12 月 1 日 16:00 前入园，陶器彩绘当天休息，电动拉坯照常。各项目的年龄限制、截单时间和交付方式各异。",
            // 营业与入园信息 https://www.crafthouse.org/information.html
            // 体验项目与预约 https://www.crafthouse.org/
          }
        ],
        farther: [
          {
            // 照片 1 https://www.hakone-garasunomori.jp/wp-content/uploads/2025/11/2025.11.07_1dx3_006-1-scaled.jpg
            // 照片 2 https://www.hakone-garasunomori.jp/wp-content/uploads/2025/11/2025.11.01_1dx3_100.jpg
            name: "箱根玻璃之森美术馆",
            localName: "箱根ガラスの森美術館",
            address: "神奈川県足柄下郡箱根町仙石原940-48",
            mode: "transit",
            access: "强罗站搭巴士 · 约 15–30 分钟",
            hours: ["10:00–17:30 · 17:00 停止入馆", "10:00–17:30 · 16:00 亮灯"],
            tags: [["google", "Google 4.2"], ["seasonal", "12 月 1 日起亮灯"]],
            photoId: "glass", photoDescriptions: ["水晶圣诞树", "庭园冬日灯光（往年）"],
            description: "仙石原的威尼斯玻璃美术馆。从庭园穿过水晶玻璃拱桥，再进馆看玻璃器物，下午可留下看圣诞灯饰。",
            tip: "强罗站搭观光设施巡游巴士，在「俵石・箱根ガラスの森前」下车。12 月 1 日 16:00 起点灯，返程前看末班车。",
            // 交通与开放时间 https://www.hakone.or.jp/541
            // 圣诞活动 https://www.hakone-garasunomori.jp/garden/christmas/
          }
        ]
      },
      {
        title: "风景",
        spots: [
          {
            // 照片 1 https://www.hakonenavi.jp/gorapark/img/top_mv_poster.jpg
            // 照片 2 https://www.hakonenavi.jp/gorapark/_wp/wp-content/uploads/2026/11/IMG_20261116_091114084.jpg
            name: "强罗公园",
            photoId: "gora", photoDescriptions: ["公园中央喷泉", "园内红叶"],
            localName: "箱根強羅公園",
            address: "神奈川県足柄下郡箱根町強羅1300",
            access: "步行 4–5 分钟 · 上坡",
            hours: ["09:00–17:00 · 16:30 停止入园", "09:30–16:30 · 16:00 停止入园"],
            tags: [["google", "Google 4.1"]],
            description: "从正门上坡到喷泉，再绕热带植物温室。冬天适合把温室和手作一起逛，园内有台阶，可以不用走完整圈。",
            tip: "成人 ¥650，小学生及以下免费。从旅馆走正门方向更近。",
            // 公园开放时间与门票 https://www.hakonenavi.jp/gorapark/intro/
          },
          {
            // 照片 1 https://www.hakonenavi.jp/assets/img/hakone-ropeway_top/pt-charm01@2x.jpg
            // 照片 2 https://www.hakonenavi.jp/assets/img/hakone-ropeway_top/pt-charm03@2x.jpg
            name: "大涌谷空中缆车",
            photoId: "volcano", photoDescriptions: ["箱根空中缆车", "大涌谷火山景观"],
            localName: "大涌谷・箱根ロープウェイ",
            address: "神奈川県足柄下郡箱根町強羅 早雲山駅",
            mapName: "早雲山駅 箱根ロープウェイ 乗り場",
            mode: "transit",
            access: "强罗 → 早云山 → 大涌谷",
            hours: ["09:00–17:00 · 缆车", "09:00–16:15 · 缆车"],
            tags: [["google-high", "缆车站 Google 高分 4.4"]],
            description: "从强罗坐登山电车的缆索线到早云山，再换空中缆车。看火山蒸气、吃黑鸡蛋，有能见度时再找富士山。往返加停留预留约 2–3 小时。",
            tip: "地图先导到早云山换乘点。大风等情况会停运，出门前看官方运行信息。",
            // 缆车时间与运行状态 https://www.hakonenavi.jp/hakone-ropeway/
          }
        ],
        farther: [
          {
            // 照片 1 https://visitkanagawa.jp/legacy-assets/img/news/photos/large/JVVNi0qA738q3T2jnFFrOCWWsTm34pdBBi5pSvkB-900x600.jpg
            // 照片 2 https://img.cooljapan-videos.com/r/1200x799/files/article_images/5ed84c7dcbacf828f230f27c3c6347dc3bdb357f.jpg
            name: "箱根神社与芦之湖",
            localName: "箱根神社・芦ノ湖",
            address: "神奈川県足柄下郡箱根町元箱根80-1",
            mapName: "箱根神社",
            mode: "driving",
            access: "出租车约 20–35 分钟",
            hours: ["08:15–17:00 · 御守及御朱印", "08:15–17:00 · 御守及御朱印"],
            tags: [["google-high", "神社 Google 高分 4.4"], ["seasonal", "湖畔鸟居"]],
            photoId: "shrine", photoDescriptions: ["芦之湖上的平和鸟居", "林中的神社参道"],
            description: "在杉树林里走一段参道，再到芦之湖边看红色鸟居。湖边可以一路散步到元箱根港。",
            tip: "想和湖上鸟居合照时要给排队留时间。可以从湖岸远看，再走到港边喝咖啡。",
            // 神社交通与参观信息 https://www.hakonenavi.jp/spot/1230
          }
        ]
      }
    ],
    // 雪月花交通与周边 https://dormy-hotels.com/resort/hotels/setsugetsuka/access/
    // 箱根游记（公开社区摘录） https://post.smzdm.com/p/aqkoxq0p/
  },
  {
    id: "atami",
    name: "热海古屋旅馆",
    region: "热海 · 银座海岸",
    dates: "12 月 2 日–12 月 4 日",
    visitDates: ["2026-12-02", "2026-12-03"],
    summary: "海边日落 · 日式洋馆 · 梅园红叶",
    image: "./assets/atami-coast.jpg",
    origin: "古屋旅館 静岡県熱海市東海岸町5-24",
    routes: [
      ["热海银座 · 阳光海滩", "12 月 2 日中午抵达 · 入住前后可以在银座吃点东西、去海边走走。想看 MOA 美术馆就放在今天下午，它周四休馆。"],
      ["来宫神社 · 热海银座 · 热海梅园", "12 月 3 日 · 10:00 请前台预约次日出租车。随后去来宫神社，午饭回银座吃海鲜。下午到梅园看红叶，想看亮灯可以待到 16:30。"],
      ["起云阁", "下雨备选 · 12 月 3 日可改逛起云阁的日式房间和洋馆，回来吃栗子甜点。12 月 4 日 11:00 离开旅馆，早上想再走一段就去海边。"]
    ],
    groups: [
      {
        title: "餐饮",
        spots: [
          {
            // 照片 1 https://s.eximg.jp/exnews/feed/Mogumogunews/Mogumogunews_0185_1.jpg
            // 照片 2 https://www.osakana-atami.com/images/item/dinner_don02.png
            name: "热海银座海鲜食堂",
            photoId: "osakana", photoDescriptions: ["银座本店", "店里的海鲜丼"],
            localName: "熱海銀座 おさかな食堂",
            address: "静岡県熱海市銀座町8-8",
            access: "步行几分钟 · 银座商店街",
            hours: ["11:00–15:00 / 17:00–21:00 · 待确认", "11:00–15:00 / 17:00–21:00"],
            tags: [["google", "Google 3.5"], ["tabelog", "Tabelog 3.49"]],
            description: "这里是银座本店，午餐主打海鲜丼，菜单也有熟食。下午去梅园前想坐下来吃一顿，可以安排在 12 月 3 日。",
            tip: "周三偶有店休，12 月 2 日是否营业待店家确认。想排得稳一点，可以留到 12 月 3 日。",
            // 店铺官网 https://www.osakana-atami.com/
            // 食べログ https://tabelog.com/shizuoka/A2205/A220502/22035141/
            // 釜鹤营业日 https://www.kamaturu.co.jp/kamaturuwasyoku/index.html
          },
          {
            // 照片 1 https://2nd.atami-purin.com/images/top/productimg_atami.jpg
            // 照片 2 https://2nd.atami-purin.com/images/top/shopimg.jpg
            name: "热海布丁 Café 2nd",
            photoId: "pudding", photoDescriptions: ["经典焦糖布丁", "澡堂风格店内"],
            localName: "熱海プリン カフェ2nd",
            address: "静岡県熱海市銀座町10-22",
            access: "步行约 3 分钟",
            hours: ["10:00–18:00", "10:00–18:00"],
            tags: [["google", "Google 4.1"], ["tabelog", "Tabelog 3.55"]],
            description: "银座店把座位做成日式澡堂的样子。经典焦糖布丁适合第一次试，天气好可以外带到海边。",
            tip: "认准「カフェ2nd」。从旅馆去这家更顺路，热海站旁还有另一间店。",
            // 店铺与菜单 https://2nd.atami-purin.com/
            // 食べログ https://tabelog.com/shizuoka/A2205/A220502/22033441/
          },
          {
            // 照片 1 https://aim-e.com/UPFILE/SHOP/brand_00005_5_20240331170610.jpg
            // 照片 2 https://aim-e.com/UPFILE/SHOP/brand_00005_3_20240331170610.jpg
            name: "和栗菓子 kiito 生糸",
            photoId: "kiito", photoDescriptions: ["和栗蒙布朗", "银座店面"],
            localName: "和栗菓子 kiito-生糸-",
            address: "静岡県熱海市銀座町8-9",
            access: "步行几分钟 · 银座商店街",
            hours: ["10:00–17:00 · 堂食截单 15:30", "10:00–17:00 · 堂食截单 15:30"],
            tags: [["google-high", "Google 高分 4.4"], ["tabelog", "Tabelog 3.54"]],
            description: "古屋旅馆参与创办的和栗甜品店。可以看栗泥现挤成细丝，配一杯静冈茶，适合下午在银座停一下。",
            tip: "要坐下来吃，尽量把甜点放到 15:30 前。部分套餐可以在食べログ查看预约。",
            // 店铺营业信息 https://aim-e.com/brand_info.php?id=5
            // 食べログ https://tabelog.com/shizuoka/A2201/A220101/22037694/
          },
          {
            // 照片 1 https://kamanari.jp/assets/images/menu_eat-in_img03.jpg
            // 照片 2 https://kamanari.jp/assets/images/menu_eat-in_img01.jpg
            name: "釜鹤干物 · かまなり",
            localName: "Himono Dining かまなり",
            address: "静岡県熱海市銀座町11-6",
            access: "步行约 4–6 分钟",
            hours: [null, "08:00–16:00"],
            tags: [["seasonal", "热海干物老铺"]],
            photoId: "kamanari",
            photoDescriptions: ["干物定食示例", "店里的鱼料理"],
            description: "釜鹤开的干物餐厅。可以吃烤鱼定食，也可以试试干物配米饭的吃法。",
            tip: "釜鹤和食本店逢周三及每月第一个周四定休，12 月 3 日可到这间干物餐厅吃。",
            // 店铺信息 https://kamanari.jp/
          },
          {
            // 照片 1 https://old.izu-navi.com/wp-content/uploads/2022/09/wantanya03.jpg
            // 照片 2 https://d5h8oiuyizk1v.cloudfront.net/medium_0002_02_wantan_d2eab63290.jpg
            name: "わんたんや",
            localName: "わんたんや",
            kana: "ワンタンヤ",
            address: "静岡県熱海市渚町10-14",
            access: "渚町 · 步行约 5–8 分钟",
            hours: ["11:30–16:00 · 售完即止", null],
            tags: [["seasonal", "热海云吞面老店"]],
            photoId: "wonton",
            photoDescriptions: ["招牌云吞面", "渚町店面"],
            description: "酱油清汤配薄皮云吞，喜欢叉烧可以点叉烧云吞面。",
            tip: "12 月 2 日到热海后可直接来吃午饭，早点到可以减少扑空的机会。",
            // 店铺信息 https://tabelog.com/shizuoka/A2205/A220502/22000008/
          },
          {
            // 照片 1 https://restaurant-scott.com/img/img_top_menu05.jpg
            // 照片 2 https://restaurant-scott.com/img/img_top_main03.jpg
            name: "Scott",
            localName: "レストラン スコット",
            address: "静岡県熱海市渚町10-13",
            access: "步行约 5–8 分钟",
            hours: ["12:00–13:30 / 17:00–19:00 入店", null],
            tags: [["seasonal", "热海炖牛肉老店"]],
            photoId: "scott",
            photoDescriptions: ["招牌炖牛肉", "店内座位"],
            description: "热海的老洋食馆，可以点招牌炖牛肉，或者试试蟹肉奶油可乐饼。",
            tip: "12 月 3 日店休，想吃就安排在 12 月 2 日。店家不接待 3 岁及以下儿童。",
            // 店铺信息 https://restaurant-scott.com/information/index.html
          },
          {
            // 照片 1 https://www.atami-butter-an.com/images/menu/photo_l01.jpg
            // 照片 2 https://www.atami-butter-an.com/images/information/img_202108.jpg
            name: "又一庵 · 热海ばたーあん",
            localName: "又一庵謹製 熱海ばたーあん",
            address: "静岡県熱海市田原本町5-11",
            access: "步行约 13–18 分钟 · 上坡",
            hours: ["10:00–18:00", "10:00–18:00"],
            tags: [["seasonal", "热海站人气伴手礼"]],
            photoId: "butteran",
            photoDescriptions: ["红豆黄油面包", "平和通店面"],
            description: "红豆馅加黄油的软面包，适合买一两个分着吃。",
            tip: "去热海站逛平和通商店街时顺路买，店铺有不定休。",
            // 店铺信息 https://www.atami-butter-an.com/
          },
          {
            // 照片 1 https://isomaru-sushi.jp/wp/wp-content/themes/isomaru/img/store-top/heiwadori/sushi_img.png
            // 照片 2 https://isomaru-sushi.jp/wp/wp-content/uploads/2019/11/main_heiwa02-1024x483.jpg
            name: "磯丸寿司 · 平和通店",
            localName: "すしの磯丸 平和通り店",
            address: "静岡県熱海市田原本町3-6",
            access: "步行约 13–18 分钟 · 上坡",
            hours: ["11:00–20:00", "11:00–18:00"],
            tags: [["seasonal", "车站旁的地鱼寿司"]],
            photoId: "isomaru",
            photoDescriptions: ["寿司拼盘", "平和通店内"],
            description: "平和通商店街上的寿司店，想一次尝到几种鱼，可以点握寿司组合。",
            tip: "12 月 3 日周四收得较早，适合放在午餐或早一点的晚餐。",
            // 店铺信息 https://isomaru-sushi.jp/news/1375/?from=heiwa
          }
        ],
        farther: [
          {
            // 照片 1 https://sho-gyo.com/serviceimg/gourmet/308807/pg-1537963219137-4901.jpg
            // 照片 2 https://sho-gyo.com/serviceimg/gourmet/308807/info.jpg
            name: "笑ぎょ",
            localName: "海の味処 笑ぎょ",
            address: "静岡県熱海市網代55-8 2F",
            mode: "transit",
            access: "网代渔港 · 巴士约 30–45 分钟",
            hours: [null, "11:30–15:00 / 17:00–20:00"],
            tags: [["google", "Google 3.8"], ["seasonal", "渔港地鱼料理"]],
            photoId: "shogyo", photoDescriptions: ["网代地鱼刺身", "餐厅内的渔港景色"],
            description: "在面向网代渔港的二楼吃地鱼。可以选刺身、煮鱼或炸物，活鱿鱼看当天渔获。",
            tip: "可从旅馆附近的「東銀座」搭往网代的巴士。也可乘 JR 伊东线到网代站，再步行约 13 分钟。周三定休，适合 12 月 3 日午餐。",
            // 店家营业与交通 https://sho-gyo.com/print/
            // JR 伊东线区间时间 https://www.ajirogyogyou.com/access
          },
          {
            // 照片 1 https://www.tagasoba.jp/wp-content/uploads/top_img002.jpg
            // 照片 2 https://www.tagasoba.jp/wp-content/uploads/image5.jpg
            name: "蕎麦処 多賀",
            localName: "蕎麦処 多賀",
            kana: "ソバドコロ タガ",
            address: "静岡県熱海市上多賀798",
            mode: "transit",
            access: "伊豆多贺 · 巴士＋步行约 25–40 分钟",
            hours: ["11:00–15:00", null],
            tags: [["seasonal", "古民家手打荞麦"]],
            photoId: "taga",
            photoDescriptions: ["荞麦面与天妇罗", "古民家入口"],
            description: "在带庭院的古民家吃手打荞麦。可以点天妇罗和冷荞麦搭配。",
            tip: "12 月 2 日可安排为到热海后的午餐，也可和 ACAO FOREST 排在同一趟。",
            // 店铺信息 https://www.tagasoba.jp/shop
          }
        ]
      },
      {
        title: "体验",
        spots: [
          {
            // 照片 1 https://www.moaart.or.jp/wp-content/uploads/2025/10/02684105af5aeafe2c6fcda93b72b62b.jpg
            // 照片 2 https://www.moaart.or.jp/wp-content/uploads/2026/06/DSC1131-Edit-1-e1781676906997.jpg
            name: "MOA 美术馆",
            photoId: "moa", photoDescriptions: ["美术馆建筑", "海景花园"],
            localName: "MOA美術館",
            address: "静岡県熱海市桃山町26-2",
            mode: "driving",
            access: "出租车约 10–15 分钟",
            hours: ["09:30–16:30 · 16:00 停止入馆", null],
            tags: [["google-high", "Google 高分 4.3"]],
            description: "山上的美术馆。先走彩光穹顶和长扶梯，然后看展和海景。晴天可以去室外平台俯瞰相模湾。",
            tip: "常规周四休馆，安排在 12 月 2 日周三下午，留约 1.5–2 小时。",
            // 美术馆开放时间与门票 https://www.moaart.or.jp/guide/
          },
          {
            // 照片 1 https://www.city.atami.lg.jp/_res/projects/default_project/_page_/001/002/039/79_map_inst_pic1.jpg
            // 照片 2 https://garden-guide.jp/photo/kiunkaku/kiunkaku08.jpg
            name: "起云阁",
            photoId: "kiunkaku", photoDescriptions: ["起云阁庭园", "洋馆的玻璃日光室"],
            localName: "起雲閣",
            address: "静岡県熱海市昭和町4-2",
            access: "步行约 13 分钟",
            hours: [null, "09:00–17:00 · 16:30 停止入馆"],
            tags: [["google-high", "Google 高分 4.3"]],
            description: "从昔日别墅和旅馆保留下来的建筑群。可以连着看日式榻榻米房间、彩玻璃洋馆和庭园，留 45–60 分钟。",
            tip: "常规周三闭馆，适合放到 12 月 3 日。雨天也能以室内建筑为主。",
            // 热海市官方导览 https://www.city.atami.lg.jp/kiunkaku/1014864.html
          }
        ],
        farther: [
          {
            // 照片 1 https://image.asoview-media.com/image/production/acp/3000023148/48f304c7-87b9-4ebc-80b4-6508e396505e.jpg
            // 照片 2 https://images.keizai.biz/atami_keizai/photonews/1613946149_b.jpg
            name: "ACAO FOREST",
            localName: "ACAO FOREST ハーブワークショップ",
            address: "静岡県熱海市上多賀1027-8",
            mapName: "ACAO FOREST",
            mode: "transit",
            access: "步行＋巴士 · 约 15–25 分钟",
            hours: ["09:30 起 · 手作 16:00 截单", "09:30 起 · 手作 16:00 截单"],
            tags: [["google", "园区 Google 3.9"], ["seasonal", "亲子手作"]],
            photoId: "acao", photoDescriptions: ["香草手作材料", "面海的 COEDA HOUSE"],
            description: "香草手作体验可以用精油、干花和香草做香氛或浴盐。天气好可以顺便逛丘陵花园，在面海的 COEDA HOUSE 休息。",
            tip: "选择只做手作可免付园区门票，项目接待和花园时间分开。可在旅馆附近的「東銀座」搭往网代的巴士。",
            // 体验项目 https://acao.jp/forest/herb-workshop
            // 冬季时间与交通 https://www.ataminews.gr.jp/spot/7
          }
        ]
      },
      {
        title: "风景",
        spots: [
          {
            // 照片 1 http://kinomiya.or.jp/main/wp-content/uploads/2020/12/2120987-1.jpg
            // 照片 2 https://kinomiya.or.jp/main/wp-content/uploads/2020/12/pa140047.jpg
            name: "来宫神社",
            photoId: "kinomiya", photoDescriptions: ["境内御神木大楠", "来宫神社境内"],
            localName: "來宮神社",
            address: "静岡県熱海市西山町43-1",
            access: "步行约 13–15 分钟 · 上坡",
            hours: ["09:00–17:00 · 御守及御朱印", "09:00–17:00 · 御守及御朱印"],
            tags: [["google-high", "Google 高分 4.4"], ["xiaohongshu", "小红书游记推荐"]],
            description: "沿鸟居进神社，往本殿后方看树龄逾两千年的大楠木。下山可以经过糸川，接到银座商店街吃午餐。",
            tip: "带小朋友或走不惯上坡，可以上山打车，回程再下坡散步。",
            // 神社官网 https://kinomiya.or.jp/
            // 大楠木介绍 https://kinomiya.or.jp/top/overview/ookusu/
            // 小红书原文（来宫神社及亲水公园） https://www.xiaohongshu.com/explore/697c8d4f000000000c036cdf
          },
          {
            // 照片 1 https://www.ataminews.gr.jp/storage/post_picture/[640_640]_20230922180217_119-04.jpg
            // 照片 2 https://www.ataminews.gr.jp/storage/post_picture/[640_640]_20230922180218_121-01.JPG
            name: "阳光海滩与亲水公园",
            photoId: "sunbeach", photoDescriptions: ["阳光海滩夜间灯光", "亲水公园 Moon Terrace"],
            localName: "熱海サンビーチ",
            address: "静岡県熱海市東海岸町",
            access: "步行约 2–5 分钟到海边",
            hours: ["全天可散步 · 日落至 22:00 亮灯", "全天可散步 · 日落至 22:00 亮灯"],
            tags: [["google", "海滩 Google 4.2"], ["xiaohongshu", "小红书游记 · 亲水公园"]],
            description: "从海滩沿水边走到亲水公园和 Moon Terrace。想拍合照可以趁天亮，晚一点还能看海滩灯光和山坡上的灯。",
            tip: "海边风大时比银座冷，日落后散一小段就可以回旅馆。",
            // 热海观光协会 · 海滩 https://www.ataminews.gr.jp/spot/119
          },
          {
            // 照片 1 https://www.ataminews.gr.jp/storage/post_picture/20231003105316_IMG_7413.JPG
            // 照片 2 https://www.ataminews.gr.jp/storage/post_picture/20231003105422_2023%E3%83%A9%E3%82%A4%E3%83%88%E3%82%A2%E3%83%83%E3%83%974s.jpg
            name: "热海梅园红叶节",
            photoId: "plum", photoDescriptions: ["梅园秋色", "红叶节夜景（往年）"],
            localName: "熱海梅園もみじまつり",
            address: "静岡県熱海市梅園町8-11",
            mapName: "熱海梅園 Atami Plum Garden",
            mode: "driving",
            access: "从旅馆打车较省力",
            hours: ["白天赏红叶 · 16:30–21:00 亮灯", "白天赏红叶 · 16:30–21:00 亮灯"],
            tags: [["google", "梅园 Google 4.0"], ["seasonal", "红叶节夜间亮灯"]],
            description: "你们入住时正逢红叶节。可以走过溪上的小桥看枫叶，白天颜色更清楚，16:30 后还有夜间灯光。",
            tip: "12 月 3 日下午是最从容的时段。叶色随天气变化，出门前可以看主办方更新的实拍。",
            // 2026 红叶节官方公告 https://www.ataminews.gr.jp/event/148
            // 11 月下旬叶色实拍 https://www.ataminews.gr.jp/notices/481
          }
        ],
        farther: [
          {
            // 照片 1 https://www.ataminews.gr.jp/storage/post_picture/[640_640]_20230922180218_120-02.jpg
            // 照片 2 https://www.jukkoku-cable.jp/guide/jdaa9j00000001rg-img/cablecar1_2.jpg
            name: "十国峠全景缆车",
            localName: "十国峠パノラマケーブルカー",
            address: "静岡県田方郡函南町桑原1400-20",
            mode: "transit",
            access: "巴士＋缆车 · 约 45–55 分钟",
            hours: ["09:00–17:00 · 缆车", "09:00–17:00 · 缆车"],
            tags: [["google", "Google 4.2"], ["seasonal", "晴天看富士山"]],
            photoId: "jukkoku", photoDescriptions: ["十国峠山顶观景台", "十国峠全景缆车"],
            description: "从热海登到山顶，晴天能同时看到富士山、相模湾和骏河湾。缆车上山约 3 分钟，山顶有观景平台。",
            tip: "可在「サンビーチ」搭车，在「十国峠登り口」下车换缆车。班距较长，先看回程车次，云厚或大风时留在市区。",
            // 巴士与缆车接驳 https://www.jukkoku-cable.jp/access/index.html
            // 缆车班距 https://www.jukkoku-cable.jp/guide/index.html
          }
        ]
      }
    ],
    // 古屋旅馆周边问答 https://atami-furuya.co.jp/faq_sightseeing
    // 官方下坡散步路线 https://www.ataminews.gr.jp/courses/32
    // 热海散步路线（公开转载） https://post.smzdm.com/p/arlnm5wq/
  }
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    flightGroups,
    flightGateCheckpoints,
    flightGateRetrySeconds,
    flightGateCheckpoint,
    flightDepartureDateTime,
    millisecondsPerHour
  };
}
