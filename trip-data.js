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
  tokyoStation: { name: "Karaksa Hotel Tokyo Station", dates: "11/29", amount: "$290.33" },
  hakone: { name: "Setsugetsuka Hakone", dates: "11/30–12/01", amount: "$1,182.81" },
  atami: { name: "Furuya Ryokan Atami", dates: "12/02–12/03", amount: "$2,149.02" },
  tokyoNiwa: { name: "Hotel Niwa Tokyo", dates: "12/04–12/05", amount: "$858" }
};

const tripDays = [
  {
    date: "2026-11-29",
    city: "东京",
    cover: "tokyo-station",
    stay: stays.tokyoStation,
    plans: [{ time: "18:00", place: "SUSHI YOSHIKAWA EBISU" }]
  },
  {
    date: "2026-11-30",
    city: "箱根",
    cover: "hakone-ashi",
    stay: stays.hakone,
    plans: [{ time: "12:00", place: "Hair" }]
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
      { time: "18:00", place: "北海道 知梦仁 - 银座店" },
      { time: "21:00", place: "Lond Ginza" }
    ]
  },
  {
    date: "2026-12-05",
    city: "东京",
    cover: "tokyo-tower",
    stay: stays.tokyoNiwa,
    plans: [{ time: "10:00", place: "整体王院长" }]
  },
  { date: "2026-12-06", city: "东京出发", cover: "tokyo-departure" }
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
