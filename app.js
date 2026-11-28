const flightByDate = new Map(flightGroups.map((group) => [group.date, group]));
const pageScroller = document.querySelector(".page");
const pages = [...document.querySelectorAll(".page > section")];
const navLinks = [...document.querySelectorAll(".nav-item")];
const dayList = document.querySelector("#dayList");
const dayTemplate = document.querySelector("#dayTemplate");
const tripProgressRoute = document.querySelector("#tripProgressRoute");
const tripProgressStops = document.querySelector("#tripProgressStops");
const tripProgressDate = document.querySelector("#tripProgressDate");
const tripProgressDay = document.querySelector("#tripProgressDay");
const tripDayDuration = 24 * millisecondsPerHour;
const tripDayStarts = tripDays.map(({ date }) => Date.parse(date + "T00:00:00" + flightAirports.NRT.utcOffset));
const itineraryIcons = document.querySelector("#itineraryIcons").content;
const installButton = document.querySelector("#installBtn");
const flightPage = document.querySelector("#flights");
const flightList = document.querySelector("#flightList");
const expiredFlights = document.querySelector("#expiredFlights");
const expiredTicketList = expiredFlights.querySelector(".ticket-list");
const localPreview = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? new URLSearchParams(location.search).get("preview") : null;
const previewTimes = {
  expired: Date.parse("2026-11-29T15:15:00+08:00"),
  day3: tripDayStarts[2] + 12 * millisecondsPerHour
};
const previewTime = Object.hasOwn(previewTimes, localPreview) ? previewTimes[localPreview] : null;
const previewTimeOffset = previewTime === null ? 0 : previewTime - Date.now();
const calendarDateOptions = {
  month: "long",
  day: "numeric",
  weekday: "short"
};
const dateFormatter = new Intl.DateTimeFormat("zh-CN", calendarDateOptions);
const tripDateFormatter = new Intl.DateTimeFormat("zh-CN", { ...calendarDateOptions, timeZone: "Asia/Tokyo" });
const travelClocks = [...flightPage.querySelectorAll(".clock-city")].map((city) => {
  const time = city.querySelector(".clock-time");
  const timeZone = time.dataset.zone;
  return {
    time,
    date: city.querySelector(".clock-date"),
    timeFormatter: new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }),
    dateFormatter: new Intl.DateTimeFormat("zh-CN", { ...calendarDateOptions, timeZone })
  };
});

let installPrompt;
let timeTimer;
let displayedTripDayOffset;
const departureCountdowns = [];
const renderedFlights = [];

function renderClockReading(clock, now) {
  const localDate = clock.dateFormatter.format(now).replace("日周", "日 周");
  const localTime = clock.timeFormatter.format(now);
  if (clock.date.textContent !== localDate) clock.date.textContent = localDate;
  clock.time.textContent = localTime;
  clock.time.dateTime = localTime;
  clock.time.setAttribute("aria-label", clock.time.dataset.label + " " + localDate + " " + localTime);
}

function createDepartureCountdown(dateTime) {
  const element = document.createElement("small");
  element.className = "departure-countdown";
  element.hidden = true;
  departureCountdowns.push({ element, departureAt: Date.parse(dateTime) });
  return element;
}

function formatDepartureCountdown(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return "";

  const totalMinutes = Math.floor(milliseconds / 60_000);
  if (totalMinutes === 0) return "（1分内）";

  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days > 0) parts.push(days + "天");
  if (hours > 0) parts.push(hours + "小时");
  if (minutes > 0) parts.push(minutes + "分");
  return "（" + parts.join("") + "后）";
}

function updateFlightSections(timestamp) {
  const listFor = (flight) => flight.departureAt <= timestamp ? expiredTicketList : flight.activeList;
  if (!renderedFlights.some((flight) => flight.ticket.parentElement !== listFor(flight))) return;

  // Append in itinerary order so section placement is deterministic even if the device clock changes.
  for (const flight of renderedFlights) {
    const list = listFor(flight);
    flight.expiredDate.hidden = list !== expiredTicketList;
    list.append(flight.ticket);
  }

  for (const section of flightList.children) {
    section.hidden = section.querySelector(".ticket-list").childElementCount === 0;
  }
}

function updateTripProgress(timestamp) {
  const dayOffset = Math.floor((timestamp - tripDayStarts[0]) / tripDayDuration);
  if (dayOffset === displayedTripDayOffset) return;
  displayedTripDayOffset = dayOffset;

  const currentDay = tripDayStarts.findIndex((start) => timestamp >= start && timestamp < start + tripDayDuration);
  const pastDays = tripDayStarts.filter((start) => timestamp >= start + tripDayDuration).length;
  const markerDay = currentDay >= 0 ? currentDay : Math.max(0, pastDays - 1);
  const position = 100 * markerDay / Math.max(1, tripDays.length - 1);
  tripProgressRoute.style.setProperty("--trip-position", `${position}%`);
  tripProgressRoute.setAttribute("aria-valuenow", Math.round(position));
  tripProgressRoute.classList.toggle("trip-progress-route--running", currentDay >= 0);

  const date = tripDateFormatter.format(timestamp).replace(/(周.)$/u, " ($1)");
  const day = pastDays === tripDays.length ? "ENDED" : `DAY ${Math.max(currentDay + 1, pastDays)}`;
  tripProgressDate.textContent = date;
  tripProgressDay.textContent = day;
  tripProgressRoute.setAttribute("aria-valuetext", `${date} ${day}`);

  tripDayStarts.forEach((start, index) => {
    const past = timestamp >= start + tripDayDuration;
    dayList.children[index].classList.toggle("day-card--past", past);
    const stop = tripProgressStops.children[index];
    stop.classList.toggle("trip-stop--past", past);
    stop.classList.toggle("trip-stop--today", index === currentDay);
  });
}

function renderDepartureGate(flight, gate) {
  const hasGate = typeof gate === "string" && gate.length > 0;
  flight.gateValue.textContent = hasGate ? gate : "待定";
  flight.gateLabel.dataset.gateState = hasGate ? "available" : "pending";
}

async function loadDepartureGate(flight, checkpoint) {
  const cacheKey = "flight-gate-v1:" + flight.date + ":" + flight.number + ":" + checkpoint;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached !== null) {
      renderDepartureGate(flight, JSON.parse(cached).gate);
      return;
    }
  } catch {
    // The shared CDN cache still works if browser storage is unavailable.
  }

  const query = new URLSearchParams({ flight: flight.number, date: flight.date, checkpoint: String(checkpoint) });
  try {
    const response = await fetch("./api/flight-status?" + query, { signal: AbortSignal.timeout(9_000) });
    if (!response.ok) return;
    const { status, gate } = await response.json();
    if (status !== "ok" && status !== "unavailable") return;
    if (flight.gateCheckpoint === checkpoint) renderDepartureGate(flight, gate);

    try {
      localStorage.setItem(cacheKey, JSON.stringify({ gate }));
    } catch {
      // Reading the trip does not depend on storage permissions.
    }
  } catch {
    // The rest of each flight card is already available offline.
  }
}

function updateDepartureGates(timestamp) {
  if (previewTime !== null || location.protocol !== "https:") return;

  for (const flight of renderedFlights) {
    const checkpoint = flightGateCheckpoint(flight.departureAt - timestamp);
    if (flight.gateCheckpoint === checkpoint) continue;

    flight.gateCheckpoint = checkpoint;
    renderDepartureGate(flight, null);
    if (checkpoint !== null) void loadDepartureGate(flight, checkpoint);
  }
}

function updateTimeDisplays() {
  clearTimeout(timeTimer);
  if (document.hidden || (flightPage.hidden && location.hash !== "#itinerary")) return;

  const timestamp = Date.now() + previewTimeOffset;
  const now = new Date(timestamp);
  if (location.hash === "#itinerary") updateTripProgress(timestamp);
  if (!flightPage.hidden) {
    for (const clock of travelClocks) {
      renderClockReading(clock, now);
    }
    updateFlightSections(timestamp);
    updateDepartureGates(timestamp);
  }

  for (const { element, departureAt } of departureCountdowns) {
    const label = formatDepartureCountdown(departureAt - timestamp);
    if (label === element.textContent) continue;
    element.textContent = label;
    element.hidden = !label;
  }

  timeTimer = setTimeout(updateTimeDisplays, 1_000 - (timestamp % 1_000));
}

function syncPage() {
  const hash = location.hash.slice(1);
  const pageId = ["itinerary", "flights"].includes(hash) ? hash : "home";
  for (const page of pages) page.hidden = page.id !== pageId;

  for (const link of navLinks) {
    if (link.hash === "#" + pageId) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  pageScroller.scrollTop = 0;
  updateTimeDisplays();
}

function setupViewport() {
  let viewportFrame = 0;
  let previousTouch;

  function refreshViewportHeight() {
    document.documentElement.style.setProperty("--app-viewport-height", window.innerHeight + "px");
  }

  function scheduleViewportHeight() {
    cancelAnimationFrame(viewportFrame);
    viewportFrame = requestAnimationFrame(refreshViewportHeight);
  }

  refreshViewportHeight();
  window.addEventListener("resize", scheduleViewportHeight);
  window.addEventListener("orientationchange", scheduleViewportHeight);
  window.addEventListener("pageshow", scheduleViewportHeight);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleViewportHeight();
  });

  // Keep a downward touch at the top edge from reaching the browser's refresh gesture.
  document.addEventListener("touchstart", (event) => {
    previousTouch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  document.addEventListener("touchmove", (event) => {
    if (!previousTouch || event.touches.length !== 1 || event.defaultPrevented) return;

    const touch = event.touches[0];
    const moveX = touch.clientX - previousTouch.clientX;
    const moveY = touch.clientY - previousTouch.clientY;
    previousTouch = touch;

    const atTop = !pageScroller.contains(event.target) || pageScroller.scrollTop <= 0;
    if (atTop && moveY > Math.abs(moveX) && event.cancelable) event.preventDefault();
  }, { passive: false });
}

function formatDate(date) {
  return dateFormatter.format(new Date(date + "T00:00:00"));
}

function createMapLink(name, address, mapName = name) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", `${mapName} ${address}`);

  const link = document.createElement("a");
  link.className = "map-link";
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `在 Google 地图中打开 ${name}`);

  const icon = document.createElement("img");
  icon.src = "./assets/google-maps-pin.png";
  icon.alt = "";
  icon.width = 22;
  icon.height = 22;
  link.append(icon);
  return link;
}

function createPlanRow(plan) {
  const row = document.createElement("li");
  row.className = "plan-row";

  const time = document.createElement("time");
  time.className = "plan-time";
  time.dateTime = plan.dateTime ?? plan.time;
  time.textContent = plan.time;
  row.append(time);

  const icon = itineraryIcons.querySelector(`[data-category="${plan.category}"]`);
  if (icon) row.append(icon.cloneNode(true));

  const title = document.createElement("strong");
  title.className = "plan-title";
  title.textContent = plan.place;
  row.append(title);

  if (plan.address) {
    const address = document.createElement("span");
    address.className = "plan-address";
    address.lang = "ja";
    address.textContent = plan.address;
    row.append(address);

    if (plan.category === "dining" || plan.category === "salon") {
      row.classList.add("plan-row--with-map");
      row.append(createMapLink(plan.place, plan.address, plan.mapName));
    }
  }

  return row;
}

function renderStay(card, stay) {
  const section = card.querySelector(".day-stay");
  const icon = itineraryIcons.querySelector(`[data-category="${stay.category ?? "onsen"}"]`);
  section.prepend(icon.cloneNode(true));
  section.querySelector("strong").textContent = stay.name;
  section.querySelector("p").textContent = stay.dates;
  if (stay.address) section.append(createMapLink(stay.name, stay.address, stay.mapName));
  section.hidden = false;
}

function appendDay(day, dayIndex) {
  const card = dayTemplate.content.firstElementChild.cloneNode(true);
  const cover = card.querySelector(".day-cover");
  cover.src = "./assets/" + day.cover + ".jpg";
  cover.loading = dayIndex < 2 ? "eager" : "lazy";

  const dayDate = formatDate(day.date).replace(/(周.)$/u, " ($1)");
  card.querySelector(".day-date-label").textContent = `${dayDate} DAY ${dayIndex + 1}`;
  card.querySelector(".day-title").textContent = day.city;
  card.querySelector(".day-reading").textContent = tripCityReadings[day.city] ?? "";

  const stop = document.createElement("li");
  stop.className = "trip-stop";
  stop.textContent = dayIndex + 1;
  tripProgressStops.append(stop);

  const flights = flightByDate.get(day.date)?.flights || [];
  const flightPlans = flights.map((flight) => ({
    time: flight.depart,
    dateTime: flightDepartureDateTime(day.date, flight),
    place: flight.airline + " " + flight.number,
    category: "flight"
  }));
  const plans = [...flightPlans, ...(day.plans || [])];
  card.querySelector(".empty-day").hidden = plans.length > 0;
  card.querySelector(".plan-list").append(...plans.map(createPlanRow));

  if (day.stay) renderStay(card, day.stay);
  dayList.append(card);
}

function renderAirport(ticket, side, code, terminal) {
  const airport = flightAirports[code];
  const details = ticket.querySelector(".ticket-" + side);
  ticket.querySelector(".ticket-" + side + "-code").textContent = code;
  details.querySelector(".airport-city").textContent = airport.city;
  details.querySelector(".airport-name").textContent = airport.name;
  ticket.querySelector(".ticket-" + side + "-terminal").textContent = terminal;
}

function renderFlights() {
  const groupTemplate = document.querySelector("#flightGroupTemplate");
  const ticketTemplate = document.querySelector("#flightTemplate");

  for (const group of flightGroups) {
    const section = groupTemplate.content.firstElementChild.cloneNode(true);
    const heading = section.querySelector(".flight-group-title");
    heading.id = "flights-" + group.date;
    section.setAttribute("aria-labelledby", heading.id);
    const tickets = section.querySelector(".ticket-list");
    const flightDate = formatDate(group.date).replace("日周", "日 周");
    const groupDate = heading.querySelector("time");
    groupDate.dateTime = group.date;
    groupDate.textContent = flightDate;

    for (const flight of group.flights) {
      const ticket = ticketTemplate.content.firstElementChild.cloneNode(true);
      ticket.dataset.theme = flight.theme;
      ticket.querySelector(".ticket-airline").textContent = flight.airline;
      ticket.querySelector(".ticket-number").textContent = flight.number;
      ticket.querySelector(".ticket-direction").textContent = group.label + " · " + group.direction;

      const departure = ticket.querySelector(".ticket-depart");
      const departureDateTime = flightDepartureDateTime(group.date, flight);
      departure.dateTime = departureDateTime;
      departure.textContent = flight.depart;
      departure.after(createDepartureCountdown(departureDateTime));
      const arrival = ticket.querySelector(".ticket-arrive");
      arrival.dateTime = flight.arrive;
      arrival.textContent = flight.arrive;

      renderAirport(ticket, "origin", flight.origin, flight.departureTerminal);
      renderAirport(ticket, "destination", flight.destination, flight.arrivalTerminal);

      const expiredDate = ticket.querySelector(".ticket-expired-date");
      expiredDate.dateTime = group.date;
      expiredDate.textContent = flightDate;
      renderedFlights.push({
        ticket,
        expiredDate,
        date: group.date,
        number: flight.number,
        gateLabel: ticket.querySelector(".airport-gate"),
        gateValue: ticket.querySelector(".gate-value"),
        gateCheckpoint: null,
        activeList: tickets,
        departureAt: Date.parse(departureDateTime)
      });
      tickets.append(ticket);
    }

    flightList.insertBefore(section, expiredFlights);
  }
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

tripDays.forEach(appendDay);
renderFlights();
document.querySelector("#tripProgressDemo").hidden = previewTime === null;
document.querySelector("#flightDemoNote").hidden = previewTime === null;
setupViewport();
document.addEventListener("visibilitychange", updateTimeDisplays);
window.addEventListener("hashchange", syncPage);
syncPage();
