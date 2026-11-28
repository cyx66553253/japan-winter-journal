const flightByDate = new Map(flightGroups.map((group) => [group.date, group]));
const pageScroller = document.querySelector(".page");
const pages = [...document.querySelectorAll(".page > section")];
const navLinks = [...document.querySelectorAll(".nav-item")];
const dayList = document.querySelector("#dayList");
const dayTemplate = document.querySelector("#dayTemplate");
const tripProgressRoute = document.querySelector("#tripProgressRoute");
const tripProgressStops = document.querySelector("#tripProgressStops");
const tripProgressDate = document.querySelector("#tripProgressDate");
const tripProgressDayLabel = document.querySelector("#tripProgressDayLabel");
const tripProgressDayNumber = document.querySelector("#tripProgressDayNumber");
const tripDayDuration = 24 * millisecondsPerHour;
const tripDayStarts = tripDays.map(({ date }) => Date.parse(date + "T00:00:00" + flightAirports.NRT.utcOffset));
const itineraryIcons = document.querySelector("#itineraryIcons").content;
const trainScheduleDialog = document.querySelector("#trainSchedule");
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
  const finished = pastDays === tripDays.length;
  const dayNumber = Math.max(currentDay + 1, pastDays);
  const dayLabel = finished ? "ENDED" : "DAY";
  const progressText = finished ? dayLabel : `${dayLabel} ${dayNumber}`;
  tripProgressDate.textContent = date;
  tripProgressDayLabel.textContent = dayLabel;
  tripProgressDayNumber.textContent = finished ? "" : dayNumber;
  tripProgressDayNumber.hidden = finished;
  tripProgressRoute.setAttribute("aria-valuetext", `${date} ${progressText}`);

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

function createMapLink(name, query) {
  const url = new URL("https://www.google.com/maps/search/");
  url.search = new URLSearchParams({ api: "1", query });

  const link = document.createElement("a");
  link.className = "plan-action map-link";
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `在 Google 地图中打开 ${name}`);

  const icon = document.createElement("img");
  icon.src = "./assets/google-maps-pin.png";
  icon.alt = "";
  icon.width = 20;
  icon.height = 20;
  link.append(icon);
  link.addEventListener("click", () => {
    icon.animate?.([{ opacity: .55 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
  });
  return link;
}

function openTrainSchedule(schedule, plannedDeparture) {
  const list = trainScheduleDialog.querySelector(".train-schedule-list");
  const body = list.querySelector("tbody");
  trainScheduleDialog.querySelector("h2").textContent = `${schedule.origin} → ${schedule.destination}`;
  const date = formatDate(schedule.date).replace("日周", "日 周");
  trainScheduleDialog.querySelector("#trainScheduleDate").textContent = `${schedule.date.slice(0, 4)}年${date} · 日本时间`;
  trainScheduleDialog.querySelector(".train-schedule-platform").textContent = `${schedule.origin}站台`;
  trainScheduleDialog.querySelector(".train-schedule-source").href = schedule.source;

  const [firstDeparture, lastDeparture] = schedule.departureWindow;
  const trains = schedule.trains.filter(([, departure]) => departure >= firstDeparture && departure <= lastDeparture);
  body.replaceChildren(...trains.map(([name, departure, arrival, platform]) => {
    const row = document.createElement("tr");
    row.insertCell().textContent = name;
    row.cells[0].lang = "ja";
    row.insertCell().textContent = departure;
    row.insertCell().textContent = platform ? `${platform} 号` : "—";
    row.insertCell().textContent = arrival;
    row.classList.toggle("is-planned", departure === plannedDeparture);
    return row;
  }));

  trainScheduleDialog.showModal();
  list.scrollTop = 0;
  const plannedRow = body.querySelector(".is-planned");
  if (plannedRow) {
    const rowPosition = plannedRow.getBoundingClientRect().top - list.getBoundingClientRect().top;
    list.scrollTop = rowPosition - (list.clientHeight - plannedRow.offsetHeight) / 2;
  }
}

function createPlanRow(plan) {
  const row = document.createElement("li");
  row.className = "plan-row";

  const time = document.createElement(plan.time ? "time" : "span");
  time.className = "plan-time";
  if (plan.time) time.dateTime = plan.dateTime ?? plan.time;
  time.textContent = plan.time ?? "待定";
  row.append(time);

  const icon = itineraryIcons.querySelector(`[data-category="${plan.category}"]`);
  if (icon) row.append(icon.cloneNode(true));

  const title = document.createElement("strong");
  title.className = "plan-title";
  title.textContent = plan.place;
  if (plan.lang) title.lang = plan.lang;
  row.append(title);

  const detail = plan.note ?? plan.address;
  if (detail) {
    const address = document.createElement("span");
    address.className = "plan-address";
    if (plan.address || plan.noteLang) address.lang = plan.noteLang ?? "ja";
    address.textContent = detail;
    row.append(address);
  }

  if (plan.address && (plan.mapQuery || plan.category === "dining" || plan.category === "salon")) {
    const query = plan.mapQuery ?? `${plan.mapName ?? plan.place} ${plan.address}`;
    row.classList.add("plan-row--with-action");
    row.append(createMapLink(plan.place, query));
  } else if (plan.schedule) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "plan-action train-schedule-button";
    button.setAttribute("aria-label", `查看${plan.schedule.origin}到${plan.schedule.destination}的新干线班次`);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "trainSchedule");
    button.append(itineraryIcons.querySelector('[data-category="shinkansen"]').cloneNode(true));
    button.addEventListener("click", () => openTrainSchedule(plan.schedule, plan.time));
    row.classList.add("plan-row--with-action");
    row.append(button);
  }

  return row;
}

function renderStay(card, stay) {
  const section = card.querySelector(".day-stay");
  const icon = itineraryIcons.querySelector(`[data-category="${stay.category ?? "onsen"}"]`);
  section.prepend(icon.cloneNode(true));
  section.querySelector("strong").textContent = stay.name;
  section.querySelector("p").textContent = stay.dates;
  if (stay.address) section.append(createMapLink(stay.name, `${stay.mapName ?? stay.name} ${stay.address}`));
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
  const plans = [...(day.preFlightPlans || []), ...flightPlans, ...(day.plans || [])];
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
