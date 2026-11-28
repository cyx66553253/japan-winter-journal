const flightByDate = new Map(flightGroups.map((group) => [group.date, group]));
const pageScroller = document.querySelector(".page");
const pages = [...document.querySelectorAll(".page > section")];
const siteHeader = document.querySelector(".site-header");
const exploreTopbar = document.querySelector(".explore-topbar");
const exploreTitle = exploreTopbar.querySelector("h1");
const bottomNav = document.querySelector(".bottom-nav");
const navLinks = [...bottomNav.querySelectorAll(".nav-item")];
const homePage = document.querySelector("#home");
const homePlanList = document.querySelector("#homePlanList");
const homePlanTemplate = document.querySelector("#homePlanTemplate");
const homeEmpty = document.querySelector("#homeEmpty");
const explorePage = document.querySelector("#explore");
const exploreList = document.querySelector("#exploreList");
const exploreBannerTemplate = document.querySelector("#exploreBannerTemplate");
const exploreSpotTemplate = document.querySelector("#exploreSpotTemplate");
const guidesByHash = new Map(exploreGuides.map((guide) => [`explore-${guide.id}`, guide]));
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
let displayedUpcomingPlanIndex;
let activePageId;
let homeScrollTop = 0;
let openedExploreBanner;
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

function formatCountdown(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return "";

  const totalMinutes = Math.floor(milliseconds / 60_000);
  if (totalMinutes === 0) return "1分内";

  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days > 0) parts.push(days + "天");
  if (hours > 0) parts.push(hours + "小时");
  if (minutes > 0) parts.push(minutes + "分");
  return parts.join("") + "后";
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

function renderDepartureGate(flight, gate, state = gate ? "available" : "pending") {
  const missing = state === "unavailable" ? "未获取" : "待定";
  flight.gateValue.textContent = state === "stale" ? "上次 " + gate : gate ?? missing;
  flight.gateLabel.dataset.gateState = state;
  const referenceTime = state === "stale" && !flight.lastGate && flight.gateReference?.checkedAt.slice(11, 16);
  flight.gateLabel.title = referenceTime
    ? referenceTime + " 核对 · 查看机场实时离港信息"
    : "查看机场实时离港信息";
}

async function loadDepartureGate(flight, checkpoint, isRetry = false) {
  const cacheKey = "flight-gate-v2:" + flight.date + ":" + flight.number;
  try {
    if (!flight.lastGate) {
      const legacyKey = "flight-gate-v1:" + flight.date + ":" + flight.number + ":";
      const saved = localStorage.getItem(cacheKey) ?? flightGateCheckpoints
        .filter((hours) => hours >= checkpoint)
        .map((hours) => localStorage.getItem(legacyKey + hours))
        .find(Boolean);
      const savedGate = saved && JSON.parse(saved)?.gate;
      if (typeof savedGate === "string" && savedGate) {
        flight.lastGate = savedGate;
        renderDepartureGate(flight, savedGate, "stale");
      }
    }
  } catch {
    // The lookup still works if browser storage is unavailable.
  }

  const query = new URLSearchParams({ flight: flight.number, date: flight.date, checkpoint: String(checkpoint) });
  const result = await fetch("./api/flight-status?" + query, { cache: "no-store", signal: AbortSignal.timeout(9_000) })
    .then((response) => response.ok ? response.json() : { status: "unavailable" })
    .catch(() => ({ status: "unavailable" }));
  if (flight.gateCheckpoint !== checkpoint) return;
  const { status, gate, refreshAt } = result ?? {};
  const hasGate = status === "ok" && typeof gate === "string" && gate;
  if (checkpoint === 1 || (!hasGate && !isRetry && checkpoint <= 4)) {
    const now = Date.now();
    flight.gateRefreshAt = Number.isFinite(refreshAt) && refreshAt > now ? refreshAt : now + flightGateRetrySeconds * 1_000;
  }

  if (hasGate) {
    flight.lastGate = gate;
    renderDepartureGate(flight, gate);
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ gate }));
    } catch {
      // Reading the trip does not depend on storage permissions.
    }
    return;
  }

  const lastKnownGate = flight.lastGate ?? flight.gateReference?.gate;
  if (lastKnownGate) {
    renderDepartureGate(flight, lastKnownGate, "stale");
  } else {
    renderDepartureGate(flight, null, status === "ok" || status === "waiting" ? "pending" : "unavailable");
  }
}

function updateDepartureGates(timestamp) {
  if (previewTime !== null || !window.isSecureContext) return;

  for (const flight of renderedFlights) {
    const checkpoint = flightGateCheckpoint(flight.departureAt - timestamp);
    if (flight.gateCheckpoint !== checkpoint) {
      flight.gateCheckpoint = checkpoint;
      flight.gateRefreshAt = null;
      if (checkpoint !== null) void loadDepartureGate(flight, checkpoint);
    } else if (flight.gateRefreshAt !== null && timestamp >= flight.gateRefreshAt) {
      flight.gateRefreshAt = null;
      void loadDepartureGate(flight, checkpoint, true);
    }
  }
}

function updateTimeDisplays() {
  clearTimeout(timeTimer);
  if (document.hidden || !explorePage.hidden) return;

  const timestamp = Date.now() + previewTimeOffset;
  if (!homePage.hidden) {
    const nextStart = updateUpcomingPlans(timestamp);
    if (nextStart !== undefined) {
      const remaining = nextStart - timestamp;
      timeTimer = setTimeout(updateTimeDisplays, Math.min(remaining, remaining % 60_000 + 1));
    }
    return;
  }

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
    const countdown = formatCountdown(departureAt - timestamp);
    const label = countdown ? `（${countdown}）` : "";
    if (label === element.textContent) continue;
    element.textContent = label;
    element.hidden = !label;
  }

  timeTimer = setTimeout(updateTimeDisplays, 1_000 - (timestamp % 1_000));
}

function syncPage() {
  const hash = location.hash.slice(1);
  const guide = guidesByHash.get(hash);
  const pageId = guide ? "explore" : ["itinerary", "flights", "companions"].includes(hash) ? hash : "home";
  const previousPageId = activePageId;
  if (guide) {
    if (previousPageId === "home") {
      homeScrollTop = pageScroller.scrollTop;
      openedExploreBanner = [...exploreList.children].find((link) => link.hash === location.hash);
    }
    renderExploreGuide(guide);
  }
  for (const page of pages) page.hidden = page.id !== pageId;

  siteHeader.hidden = bottomNav.hidden = pageId === "explore";
  exploreTopbar.hidden = pageId !== "explore";
  for (const link of navLinks) {
    if (link.hash === "#" + pageId) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  const returningHome = previousPageId === "explore" && pageId === "home";
  pageScroller.scrollTop = returningHome ? homeScrollTop : 0;
  if (guide) explorePage.focus({ preventScroll: true });
  if (returningHome) openedExploreBanner?.focus({ preventScroll: true });
  activePageId = pageId;
  syncCompanions();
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

function appendPlanDetails(container, plan, className) {
  for (const [text, lang] of [[plan.note, plan.noteLang], [plan.address, "ja"]]) {
    if (!text) continue;
    const detail = document.createElement("span");
    detail.className = className;
    detail.textContent = text;
    if (lang) detail.lang = lang;
    container.append(detail);
  }
}

function createHomePlan(plan) {
  const card = homePlanTemplate.content.firstElementChild.cloneNode(true);
  card.querySelector(".home-plan-date").textContent = formatDate(plan.date).replace("日周", "日 周");
  const time = card.querySelector("time");
  time.dateTime = plan.dateTime;
  time.textContent = plan.time;

  const title = card.querySelector(".home-plan-heading");
  title.textContent = plan.place;
  if (plan.lang) title.lang = plan.lang;
  const icon = itineraryIcons.querySelector(`[data-category="${plan.category}"]`);
  const emblem = card.querySelector(".home-plan-emblem");
  if (icon) emblem.append(icon.cloneNode(true));

  appendPlanDetails(title.parentElement, plan, "home-plan-detail");
  return card;
}

function updateUpcomingPlans(timestamp) {
  const index = upcomingPlans.findIndex((plan) => plan.startsAt > timestamp);
  const plans = index < 0 ? [] : upcomingPlans.slice(index, index + 2);
  if (index !== displayedUpcomingPlanIndex) {
    displayedUpcomingPlanIndex = index;
    homePlanList.replaceChildren(...plans.map(createHomePlan));
    homeEmpty.hidden = plans.length > 0;
  }
  plans.forEach((plan, position) => {
    const countdown = homePlanList.children[position].querySelector(".home-plan-countdown");
    const label = formatCountdown(plan.startsAt - timestamp);
    if (label !== countdown.textContent) countdown.textContent = label;
  });
  return plans[0]?.startsAt;
}

function createMapLink(name, query, route) {
  const action = route ? "dir" : "search";
  const url = new URL(`https://www.google.com/maps/${action}/`);
  url.search = new URLSearchParams(route ? { api: "1", destination: query, ...route } : { api: "1", query });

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

function renderExploreBanners() {
  for (const [hash, guide] of guidesByHash) {
    const banner = exploreBannerTemplate.content.firstElementChild.cloneNode(true);
    banner.href = `#${hash}`;
    banner.dataset.guide = guide.id;
    banner.querySelector("img").src = guide.image;
    banner.querySelector("strong").textContent = guide.name;
    banner.querySelector(".explore-banner-region").textContent = guide.region;
    banner.querySelector(".explore-banner-summary").textContent = guide.summary;
    exploreList.append(banner);
  }
}

function explorePhotoPath(spot, index) {
  return `./assets/explore-${spot.photoId}-${index + 1}.jpg`;
}

function createExploreSpot(spot, guide, farther = false) {
  const card = exploreSpotTemplate.content.firstElementChild.cloneNode(true);
  const heading = card.querySelector(".explore-spot-heading");
  heading.querySelector("h3").textContent = spot.name;
  const localName = heading.querySelector(".explore-spot-local");
  const subtitle = spot.localName && spot.localName !== spot.name ? spot.localName : spot.kana;
  localName.textContent = subtitle ?? "";
  localName.hidden = !subtitle;
  const destination = `${spot.mapName ?? spot.localName} ${spot.address}`;
  heading.append(createMapLink(spot.name, destination, { origin: guide.origin, travelmode: spot.mode ?? "walking" }));
  card.querySelector(".explore-spot-access").textContent = spot.access;
  const schedule = card.querySelector(".explore-spot-hours");
  for (const [index, date] of guide.visitDates.entries()) {
    const day = document.createElement("div");
    const label = document.createElement("dt");
    const time = document.createElement("time");
    const hours = document.createElement("dd");
    time.dateTime = date;
    time.textContent = formatDate(date).replace("日周", "日 周");
    label.append(time);
    day.classList.toggle("explore-spot-day-closed", spot.hours[index] === null);
    hours.textContent = spot.hours[index] ?? "休息";
    day.append(label, hours);
    schedule.append(day);
  }
  const tags = card.querySelector(".explore-spot-tags");
  const spotTags = farther ? [["farther", "稍远"], ...spot.tags] : spot.tags;
  for (const [tone, label] of spotTags) {
    const tag = document.createElement("li");
    tag.dataset.tone = tone;
    tag.textContent = label;
    tags.append(tag);
  }
  card.querySelector(".explore-spot-description").textContent = spot.description;
  card.querySelector(".explore-spot-tip").textContent = spot.tip;
  const photos = card.querySelector(".explore-spot-photos");
  for (const [index, description] of spot.photoDescriptions.entries()) {
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    const caption = document.createElement("figcaption");
    image.src = explorePhotoPath(spot, index);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    caption.textContent = description;
    figure.append(image, caption);
    photos.append(figure);
  }
  return card;
}

function renderExploreGuide(guide) {
  explorePage.dataset.guide = guide.id;
  explorePage.querySelector("#exploreHeroImage").src = guide.image;
  explorePage.querySelector("#exploreDates").textContent = guide.dates;
  exploreTitle.textContent = guide.name;
  explorePage.querySelector("#exploreRegion").textContent = guide.region;
  explorePage.querySelector("#exploreSummary").textContent = guide.summary;
  const route = explorePage.querySelector(".explore-route");
  route.open = true;
  route.querySelector("#exploreRouteList").replaceChildren(...guide.routes.map(([title, description]) => {
    const item = document.createElement("li");
    const heading = document.createElement("strong");
    const copy = document.createElement("p");
    heading.textContent = title;
    copy.textContent = description;
    item.append(heading, copy);
    return item;
  }));
  explorePage.querySelector("#exploreGroups").replaceChildren(...guide.groups.map(({ title, spots, farther }) => {
    const group = document.createElement("details");
    group.className = "explore-group";
    group.open = true;
    const summary = document.createElement("summary");
    summary.className = "explore-section-summary";
    const heading = document.createElement("h2");
    heading.className = "home-section-title";
    heading.textContent = title;
    summary.append(heading);
    const cards = document.createElement("div");
    cards.className = "explore-spot-list";
    cards.append(...spots.map((spot) => createExploreSpot(spot, guide)));
    const alternatives = document.createElement("div");
    alternatives.className = "explore-farther";
    alternatives.setAttribute("role", "group");
    alternatives.setAttribute("aria-label", "稍远一点的选择");
    const fartherLabel = document.createElement("p");
    fartherLabel.className = "explore-farther-label";
    fartherLabel.textContent = "稍远一点的选择";
    const fartherCards = document.createElement("div");
    fartherCards.className = "explore-spot-list";
    fartherCards.append(...farther.map((spot) => createExploreSpot(spot, guide, true)));
    alternatives.append(fartherLabel, fartherCards);
    group.append(summary, cards, alternatives);
    return group;
  }));
}

function openTrainSchedule(schedule, plannedDeparture) {
  const list = trainScheduleDialog.querySelector(".train-schedule-list");
  const body = list.querySelector("tbody");
  trainScheduleDialog.querySelector("h2").textContent = `${schedule.origin} → ${schedule.destination}`;
  const date = formatDate(schedule.date).replace("日周", "日 周");
  trainScheduleDialog.querySelector("#trainScheduleDate").textContent = `${schedule.date.slice(0, 4)}年${date} · 日本时间`;
  trainScheduleDialog.querySelector(".train-schedule-service").textContent = schedule.service ?? "新干线";
  trainScheduleDialog.querySelector(".train-schedule-platform").textContent = `${schedule.origin}站台`;
  trainScheduleDialog.querySelector(".train-schedule-source").href = schedule.source;

  const [firstDeparture, lastDeparture] = schedule.departureWindow;
  const trains = schedule.trains.filter(([, departure]) => departure >= firstDeparture && departure <= lastDeparture);
  const unlistedPlatform = schedule.usualPlatform ? `通常 ${schedule.usualPlatform} 号` : "—";
  body.replaceChildren(...trains.map(([name, departure, arrival, platform]) => {
    const row = document.createElement("tr");
    row.insertCell().textContent = name;
    row.cells[0].lang = "ja";
    row.insertCell().textContent = departure;
    row.insertCell().textContent = platform ? `${platform} 号` : unlistedPlatform;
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
  const shimmerStart = plan.titleShimmer ? plan.place.indexOf(plan.titleShimmer) : -1;
  if (shimmerStart >= 0) {
    const shimmer = document.createElement("span");
    shimmer.className = "plan-title-shimmer";
    shimmer.textContent = plan.titleShimmer;
    title.append(
      plan.place.slice(0, shimmerStart),
      shimmer,
      plan.place.slice(shimmerStart + plan.titleShimmer.length)
    );
  } else {
    title.textContent = plan.place;
  }
  if (plan.lang) title.lang = plan.lang;
  row.append(title);

  appendPlanDetails(row, plan, "plan-address");

  if (plan.address && (plan.mapQuery || plan.category === "dining" || plan.category === "salon")) {
    const query = plan.mapQuery ?? `${plan.mapName ?? plan.place} ${plan.address}`;
    row.classList.add("plan-row--with-action");
    row.append(createMapLink(plan.place, query));
  } else if (plan.schedule) {
    const { origin, destination, service = "新干线" } = plan.schedule;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "plan-action train-schedule-button";
    button.setAttribute("aria-label", `查看${origin}到${destination}的${service}班次`);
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

function getDayPlans(day) {
  const flights = flightByDate.get(day.date)?.flights ?? [];
  const flightPlans = flights.map((flight) => ({
    time: flight.depart,
    dateTime: flightDepartureDateTime(day.date, flight),
    place: `${flight.airline} ${flight.number}`,
    category: "flight",
    note: `${flightAirports[flight.origin].city} → ${flightAirports[flight.destination].city} · ${flight.departureTerminal}`
  }));
  return [...(day.preFlightPlans ?? []), ...flightPlans, ...(day.plans ?? [])];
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

  card.querySelector(".empty-day").hidden = day.plans.length > 0;
  card.querySelector(".plan-list").append(...day.plans.map(createPlanRow));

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
      const gateLabel = ticket.querySelector(".airport-gate");
      gateLabel.href = flightAirports[flight.origin].departuresUrl;
      const gateReference = Date.parse(flight.gateReference?.checkedAt) <= Date.now() ? flight.gateReference : null;
      const renderedFlight = {
        ticket,
        expiredDate,
        date: group.date,
        number: flight.number,
        gateLabel,
        gateValue: ticket.querySelector(".gate-value"),
        gateCheckpoint: null,
        gateRefreshAt: null,
        lastGate: null,
        gateReference,
        activeList: tickets,
        departureAt: Date.parse(departureDateTime)
      };
      if (gateReference) renderDepartureGate(renderedFlight, gateReference.gate, "stale");
      renderedFlights.push(renderedFlight);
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

function setupOfflinePhotos() {
  const controls = document.querySelector("#offlinePhotos");
  const button = controls.querySelector("button");
  const status = controls.querySelector("p");
  const photos = [...new Set(exploreGuides.flatMap((guide) => guide.groups.flatMap(({ spots, farther }) =>
    [...spots, ...farther].flatMap((spot) => spot.photoDescriptions.map((_, index) => explorePhotoPath(spot, index)))
  )))];

  async function missingPhotos() {
    const saved = await Promise.all(photos.map((photo) => caches.match(photo)));
    return photos.filter((_, index) => !saved[index]);
  }

  async function showOfflineStatus() {
    if (!navigator.serviceWorker.controller || button.disabled) return;
    try {
      button.hidden = (await missingPhotos()).length === 0;
      status.textContent = button.hidden ? "图片已保存，可离线查看" : "建议在 Wi-Fi 下保存";
      controls.hidden = false;
    } catch {
      controls.hidden = true;
    }
  }

  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const cache = await caches.open("winter-journal-assets-v1");
      const missing = await missingPhotos();
      let saved = photos.length - missing.length;
      status.textContent = `正在保存 ${saved} / ${photos.length}`;
      for (let start = 0; start < missing.length; start += 6) {
        const batch = await Promise.allSettled(missing.slice(start, start + 6).map(async (photo) => {
          const response = await fetch(photo, { signal: AbortSignal.timeout(12_000) });
          if (!response.ok || response.redirected) throw new Error("Photo download failed");
          if (!(await cache.match(photo))) await cache.put(photo, response);
        }));
        const completed = batch.filter(({ status }) => status === "fulfilled").length;
        saved += completed;
        status.textContent = `正在保存 ${saved} / ${photos.length}`;
        if (!completed) break;
      }
      const remaining = (await missingPhotos()).length;
      button.hidden = remaining === 0;
      status.textContent = button.hidden ? "图片已保存，可离线查看" : `已保存 ${photos.length - remaining} / ${photos.length}，可继续保存`;
    } catch {
      status.textContent = "离线保存失败，请稍后重试";
    } finally {
      button.disabled = false;
    }
  });

  navigator.serviceWorker.addEventListener("controllerchange", showOfflineStatus);
  void showOfflineStatus();
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  if ("caches" in window) setupOfflinePhotos();
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

const itineraryDays = tripDays.map((day) => ({ ...day, plans: getDayPlans(day) }));
const upcomingPlans = itineraryDays.flatMap(({ date, plans }) => plans.filter((plan) => plan.time).map((plan) => {
  const dateTime = plan.dateTime ?? `${date}T${plan.time}:00${flightAirports.NRT.utcOffset}`;
  return { ...plan, date, dateTime, startsAt: Date.parse(dateTime) };
})).filter((plan) => Number.isFinite(plan.startsAt)).sort((a, b) => a.startsAt - b.startsAt);

itineraryDays.forEach(appendDay);
renderFlights();
renderExploreBanners();
document.querySelector("#tripProgressDemo").hidden = previewTime === null;
document.querySelector("#flightDemoNote").hidden = previewTime === null;
setupViewport();
document.addEventListener("visibilitychange", updateTimeDisplays);
window.addEventListener("pageshow", updateTimeDisplays);
window.addEventListener("hashchange", syncPage);
syncPage();
