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
    mapName: "箱根強羅温泉 季の湯 雪月花", address: "神奈川県足柄下郡箱根町強羅1300-34"
  },
  atami: {
    name: "Furuya Ryokan Atami", category: "onsen", dates: "12/02–12/03", amount: "$2,149.02",
    mapName: "熱海温泉 古屋旅館", address: "静岡県熱海市東海岸町5-24"
  },
  tokyoNiwa: {
    name: "Hotel Niwa Tokyo", category: "hotel", dates: "12/04–12/05", amount: "$858",
    mapName: "庭のホテル 東京", address: "東京都千代田区神田三崎町1-1-16"
  }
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
    plans: [{ time: "12:00", place: "Hair", category: "salon" }]
  },
  { date: "2026-12-01", city: "箱根", cover: "hakone-ashi", stay: stays.hakone },
  { date: "2026-12-02", city: "热海", cover: "atami-coast", stay: stays.atami },
  { date: "2026-12-03", city: "热海", cover: "atami-coast", stay: stays.atami },
  {
    date: "2026-12-04",
    city: "东京",
    cover: "ginza-clock",
    stay: stays.tokyoNiwa,
    plans: [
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
        time: "10:00", place: "整体 王院長（セイタイ オウインチョウ）", category: "salon",
        mapName: "整体 王院長",
        address: "東京都港区東麻布2丁目3-5 第一ビル4階"
      },
      {
        time: "16:30", place: "YOASOBI 演唱会到场", category: "concert",
        address: "東京ドーム（Tokyo Dome） · 東京都文京区後楽1-3-61"
      },
      {
        time: "18:00", place: "YOASOBI 巡回演唱会「超惑星」开场", category: "concert"
      }
    ]
  },
  { date: "2026-12-06", city: "东京", cover: "tokyo-departure" }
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
