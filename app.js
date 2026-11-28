const flightByDate = new Map(flightGroups.map((group) => [group.date, group]));
const pageScroller = document.querySelector(".page");
const pages = [...document.querySelectorAll(".page > section")];
const navLinks = [...document.querySelectorAll(".nav-item")];
const dayList = document.querySelector("#dayList");
const dayTemplate = document.querySelector("#dayTemplate");
const installButton = document.querySelector("#installBtn");
const flightPage = document.querySelector("#flights");
const clockReadoutTemplate = document.querySelector("#clockReadoutTemplate");
const clockDigitPatterns = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const travelClocks = [...flightPage.querySelectorAll(".travel-clock time")].map((element) => ({
  element,
  digits: createClockReadout(element),
  formatter: new Intl.DateTimeFormat("en-GB", {
    timeZone: element.dataset.zone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  })
}));
const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "short"
});

let installPrompt;
let timeTimer;
const departureCountdowns = [];

function createClockReadout(element) {
  const readout = clockReadoutTemplate.content.firstElementChild.cloneNode(true);
  const digits = [];

  for (const pair of readout.querySelectorAll(".clock-digit-pair")) {
    for (let index = 0; index < 2; index++) {
      const digit = document.createElement("span");
      digit.className = "clock-digit";
      for (const name of "abcdefg") {
        const segment = document.createElement("span");
        segment.className = "clock-segment";
        segment.dataset.segment = name;
        digit.append(segment);
      }
      pair.append(digit);
      digits.push(digit);
    }
  }

  element.append(readout);
  return digits;
}

function renderClockReading({ element, digits }, reading) {
  const values = reading.replaceAll(":", "");
  for (let index = 0; index < digits.length; index++) {
    const digit = digits[index];
    const value = values[index];
    if (digit.dataset.value === value) continue;

    digit.dataset.value = value;
    const litSegments = clockDigitPatterns[Number(value)];
    for (const segment of digit.children) {
      segment.classList.toggle("is-lit", litSegments.includes(segment.dataset.segment));
    }
  }

  element.dateTime = reading;
  element.setAttribute("aria-label", element.dataset.label + " " + reading);
}

function flightDepartureDateTime(date, flight) {
  return date + "T" + flight.depart + ":00" + flightAirports[flight.origin].utcOffset;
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

function updateTimeDisplays() {
  clearTimeout(timeTimer);
  if (document.hidden || (flightPage.hidden && location.hash !== "#itinerary")) return;

  const now = new Date();
  if (!flightPage.hidden) {
    for (const clock of travelClocks) {
      renderClockReading(clock, clock.formatter.format(now));
    }
  }

  const timestamp = now.getTime();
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

function createPlanRow(plan) {
  const row = document.createElement("li");
  row.className = "plan-row";

  const time = document.createElement("span");
  time.className = "plan-time";
  if (plan.flight) {
    const departure = document.createElement("time");
    departure.dateTime = plan.departureDateTime;
    departure.textContent = plan.flight.depart;
    time.append(departure, createDepartureCountdown(plan.departureDateTime), "–" + plan.flight.arrive);
  } else {
    time.textContent = plan.time;
  }

  const title = document.createElement(plan.href ? "a" : "strong");
  title.className = "plan-title";
  title.textContent = plan.place;
  if (plan.href) title.href = plan.href;

  row.append(time, title);
  return row;
}

function renderStay(card, stay) {
  const section = card.querySelector(".day-stay");
  const label = document.createElement("span");
  label.className = "stay-label";
  label.textContent = "住宿";

  const details = document.createElement("div");
  const hotel = document.createElement("strong");
  hotel.textContent = stay.name;
  const price = document.createElement("p");
  price.textContent = stay.dates + " · " + stay.amount;
  details.append(hotel, price);

  section.append(label, details);
  section.hidden = false;
}

function appendDay(day, dayIndex) {
  const card = dayTemplate.content.firstElementChild.cloneNode(true);
  const cover = card.querySelector(".day-cover");
  cover.src = "./assets/" + day.cover + ".jpg";
  cover.loading = dayIndex < 2 ? "eager" : "lazy";

  const dayDate = formatDate(day.date);
  card.querySelector(".day-date-label").textContent = dayDate + " · 第 " + (dayIndex + 1) + " 天";
  card.querySelector(".day-title").textContent = day.city;

  const flights = flightByDate.get(day.date)?.flights || [];
  const flightPlans = flights.map((flight) => ({
    flight,
    departureDateTime: flightDepartureDateTime(day.date, flight),
    place: flight.airline + " " + flight.number,
    href: "#flights"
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
  details.querySelector(".airport-terminal").textContent = terminal;
}

function renderFlights() {
  const flightList = document.querySelector("#flightList");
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
      departure.dateTime = flightDepartureDateTime(group.date, flight);
      departure.textContent = flight.depart;
      departure.after(createDepartureCountdown(departure.dateTime));
      const arrival = ticket.querySelector(".ticket-arrive");
      arrival.dateTime = flight.arrive;
      arrival.textContent = flight.arrive;

      renderAirport(ticket, "origin", flight.origin, flight.departureTerminal);
      renderAirport(ticket, "destination", flight.destination, flight.arrivalTerminal);

      tickets.append(ticket);
    }

    flightList.append(section);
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
setupViewport();
document.addEventListener("visibilitychange", updateTimeDisplays);
window.addEventListener("hashchange", syncPage);
syncPage();
