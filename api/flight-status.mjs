import tripData from "../trip-data.js";

const {
  flightGroups,
  flightGateCheckpoints,
  flightGateRetrySeconds,
  flightGateCheckpoint,
  flightDepartureDateTime,
  millisecondsPerHour
} = tripData;
const plannedFlights = flightGroups.flatMap(({ date, flights }) => flights.map((flight) => ({
  date,
  number: flight.number,
  origin: flight.origin,
  destination: flight.destination,
  departureAt: Date.parse(flightDepartureDateTime(date, flight))
})));
const lookups = new Map();

function jsonReply(status, gate = null, refreshAt, reason) {
  const cacheSeconds = Math.floor((refreshAt - Date.now()) / 1_000);
  const headers = cacheSeconds > 0
    ? {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "public, s-maxage=" + cacheSeconds
    }
    : { "Cache-Control": "no-store" };
  return Response.json({ status, gate, refreshAt, reason }, { headers });
}

function normalizeGate(value) {
  const gate = typeof value === "string" ? value.trim().toUpperCase() : "";
  return /^(?=.*[A-Z0-9])[A-Z0-9 -]{1,12}$/.test(gate) && !["TBD", "N/A", "NA"].includes(gate) ? gate : null;
}

async function fetchHongKongGate(flight) {
  const url = new URL("https://www.hongkongairport.com/flightinfo-rest/rest/flights");
  url.search = new URLSearchParams({ date: flight.date, lang: "en", cargo: "false", arrival: "false" });
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3_000) });
    if (!response.ok) return null;
    const days = await response.json();
    const day = days.find((entry) => entry.date === flight.date && entry.arrival === false && entry.cargo === false);
    const match = day?.list?.find((entry) => entry.destination?.includes(flight.destination) &&
      entry.flight?.some(({ no }) => no?.replace(/\s/g, "") === flight.number));
    return match ? { status: "ok", gate: normalizeGate(match.gate) } : null;
  } catch {
    return null;
  }
}

async function fetchAviationstackGate(flight, apiKey) {
  if (!apiKey) return { status: "unconfigured", gate: null };
  const url = new URL("https://api.apilayer.net/aviationstack/v1/flights");
  url.searchParams.set("flight_iata", flight.number);
  let response;
  try {
    response = await fetch(url, {
      headers: { apikey: apiKey },
      redirect: "error",
      signal: AbortSignal.timeout(4_000)
    });
  } catch (error) {
    return { status: "unavailable", gate: null, reason: error.name === "TimeoutError" ? "upstream_timeout" : "upstream_network" };
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(payload?.data)) {
    const providerCode = payload?.error?.code;
    const knownCodes = ["invalid_access_key", "inactive_user", "usage_limit_reached", "function_access_restricted", "https_access_restricted", "rate_limit_reached"];
    const reason = knownCodes.includes(providerCode)
      ? providerCode
      : response.ok ? "upstream_invalid_response" : "upstream_http_" + response.status;
    return { status: "unavailable", gate: null, reason };
  }

  const match = payload.data.find((item) => {
    const scheduledAt = Date.parse(item?.departure?.scheduled);
    const sameDeparture = item?.flight_date === flight.date ||
      Math.abs(scheduledAt - flight.departureAt) < 4 * millisecondsPerHour;
    return sameDeparture &&
      typeof item?.flight?.iata === "string" && item.flight.iata.toUpperCase() === flight.number &&
      typeof item?.departure?.iata === "string" && item.departure.iata.toUpperCase() === flight.origin &&
      typeof item?.arrival?.iata === "string" && item.arrival.iata.toUpperCase() === flight.destination;
  });
  return { status: "ok", gate: normalizeGate(match?.departure?.gate) };
}

async function fetchDepartureGate(flight, apiKey) {
  if (flight.origin === "HKG") {
    const official = await fetchHongKongGate(flight);
    if (official) return official;
  }
  const result = await fetchAviationstackGate(flight, apiKey);
  if (result.reason) console.warn("Flight gate lookup failed", flight.number, flight.date, result.reason);
  return result;
}

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { Allow: "GET" } });
    }
    const apiKey = process.env.AVIATIONSTACK_API_KEY?.trim();
    const url = new URL(request.url);
    if (!url.search) return jsonReply(apiKey ? "ready" : "unconfigured");

    const number = url.searchParams.get("flight");
    const date = url.searchParams.get("date");
    const checkpoint = Number(url.searchParams.get("checkpoint"));
    const flight = plannedFlights.find((item) => item.number === number && item.date === date);
    const query = new URLSearchParams({ flight: number, date, checkpoint: String(checkpoint) });
    if (!flight || url.search !== "?" + query.toString() || !flightGateCheckpoints.includes(checkpoint)) {
      return Response.json({ error: "invalid_flight_checkpoint" }, { status: 400 });
    }

    // Exact query keys give each flight and checkpoint an independent shared CDN cache entry.
    const now = Date.now();
    if (flightGateCheckpoint(flight.departureAt - now) !== checkpoint) return jsonReply("waiting");

    const cacheKey = query.toString();
    if (!lookups.has(cacheKey)) {
      lookups.set(cacheKey, fetchDepartureGate(flight, apiKey).finally(() => lookups.delete(cacheKey)));
    }
    const result = await lookups.get(cacheKey);
    const nextCheckpoint = flightGateCheckpoints[flightGateCheckpoints.indexOf(checkpoint) - 1] ?? 0;
    const cacheUntil = flight.departureAt - nextCheckpoint * millisecondsPerHour;
    const refreshAt = checkpoint === 1 || !result.gate
      ? Math.min(cacheUntil, Date.now() + flightGateRetrySeconds * 1_000)
      : cacheUntil;
    return jsonReply(result.status, result.gate, refreshAt, result.reason);
  }
};
