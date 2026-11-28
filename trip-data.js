const flightAirports = {
  HKG: {
    city: "香港",
    name: "香港国际机场",
    utcOffset: "+08:00"
  },
  NRT: {
    city: "东京",
    name: "成田国际机场",
    utcOffset: "+09:00"
  },
  SIN: {
    city: "新加坡",
    name: "樟宜机场",
    utcOffset: "+08:00"
  }
};

const flightGateCheckpoints = [2, 4, 12, 24];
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
        airline: "大湾区航空", number: "HB320", depart: "09:05", arrive: "14:10",
        origin: "HKG", destination: "NRT", departureTerminal: "T2 值机 · T1 登机", arrivalTerminal: "T2 航站楼",
        theme: "gba"
      },
      {
        airline: "ANA", number: "NH802", depart: "06:35", arrive: "14:30",
        origin: "SIN", destination: "NRT", departureTerminal: "T2 航站楼", arrivalTerminal: "T1 南翼",
        theme: "ana"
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

const tripDays = [
  {
    date: "2026-11-29",
    city: "东京",
    cover: "tokyo-station",
    stay: stays.tokyoStation,
    plans: [{
      time: "18:00", place: "SUSHI YOSHIKAWA EBISU", category: "dining",
      mapName: "鮨よしかわ 恵比寿",
      address: "東京都渋谷区恵比寿1-6-3 ゼネラル恵比寿イースト1階"
    }]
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
        time: "14:30", place: "表参道 · 出租车出发", category: "taxi",
        note: "前往品川站港南口 · 约 20–30 分钟"
      },
      {
        time: "15:34", place: "品川站上车", category: "train",
        note: "东海道新干线 · こだま 837 号 · 24 号站台",
        schedule: shinagawaOdawaraSchedule
      },
      {
        time: "16:00", place: "小田原站下车", category: "train"
      },
      {
        time: "16:05", place: "小田原站 · 出租车出发", category: "taxi",
        note: "前往季の湯 雪月花 · 预计 16:40–16:50 抵达"
      }
    ]
  },
  {
    date: "2026-12-01", city: "箱根", cover: "hakone-ashi", stay: stays.hakone,
    plans: [{ time: "10:00", place: "预约出租车", category: "reception" }]
  },
  {
    date: "2026-12-02",
    city: "热海",
    cover: "atami-coast",
    stay: stays.atami,
    plans: [{ time: "11:00", place: "出租车直达", category: "taxi", note: "季の湯 雪月花 → 古屋旅館", noteLang: "ja" }]
  },
  {
    date: "2026-12-03", city: "热海", cover: "atami-coast", stay: stays.atami,
    plans: [{ time: "10:00", place: "预约出租车", category: "reception" }]
  },
  {
    date: "2026-12-04",
    city: "东京",
    cover: "ginza-clock",
    stay: stays.tokyoNiwa,
    plans: [
      {
        time: "11:00", place: "古屋旅馆 · 出租车出发", category: "taxi"
      },
      {
        time: "11:32", place: "热海站上车", category: "train",
        note: "东海道新干线 · こだま 810 号 · 7 号站台",
        schedule: atamiTokyoSchedule
      },
      {
        time: "12:18", place: "东京站下车", category: "train"
      },
      {
        time: "18:00", place: "北海道 知梦仁 - 银座店", category: "dining",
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
        time: "10:00", place: "整体 王院長（セイタイ オウインチョウ）", category: "salon", lang: "ja",
        mapName: "整体 王院長",
        address: "東京都港区東麻布2丁目3-5 第一ビル4階"
      },
      {
        time: "16:30", place: "YOASOBI 演唱会到场", category: "concert",
        address: "東京ドーム（Tokyo Dome） · 東京都文京区後楽1-3-61",
        mapQuery: "東京ドーム 東京都文京区後楽1-3-61"
      },
      {
        time: "18:00", place: "YOASOBI 巡回演唱会「超惑星」开场", category: "concert"
      }
    ]
  },
  {
    date: "2026-12-06",
    city: "东京",
    cover: "tokyo-departure",
    preFlightPlans: [
      {
        time: "11:00", place: "Hotel Niwa Tokyo · 退房出发", category: "taxi",
        note: "出租车前往京成上野站 · 约 15 分钟"
      },
      {
        time: "11:37", place: "京成上野站上车", category: "train",
        note: "Skyliner 139 号 · 直达成田机场第 1 航站楼"
      },
      {
        time: "12:25", place: "成田机场第 1 航站楼下车", category: "train",
        note: "ZIPAIR 值机 · T1 北翼 4 楼"
      }
    ]
  }
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    flightGroups,
    flightGateCheckpoints,
    flightGateCheckpoint,
    flightDepartureDateTime,
    millisecondsPerHour
  };
}
