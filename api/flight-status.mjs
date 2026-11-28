import tripData from "../trip-data.js";

const {
  flightGroups,
  flightGateCheckpoints,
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

function jsonReply(status, gate = null, cacheSeconds = 0) {
  const headers = cacheSeconds > 0
    ? {
      "Cache-Control": "public, max-age=" + cacheSeconds,
      "Vercel-CDN-Cache-Control": "public, s-maxage=" + cacheSeconds
    }
    : { "Cache-Control": "no-store" };
  return Response.json({ status, gate }, { headers });
}

async function fetchDepartureGate(flight, apiKey) {
  const url = new URL("https://api.aviationstack.com/v1/flights");
  url.searchParams.set("access_key", apiKey);
  url.searchParams.set("flight_iata", flight.number);
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) return null;

  const payload = await response.json();
  if (!Array.isArray(payload.data)) return null;

  const match = payload.data.find((item) => {
    const scheduledAt = Date.parse(item?.departure?.scheduled);
    const sameDeparture = item?.flight_date === flight.date ||
      Math.abs(scheduledAt - flight.departureAt) < 4 * millisecondsPerHour;
    return sameDeparture &&
      item?.flight?.iata?.toUpperCase() === flight.number &&
      item?.departure?.iata?.toUpperCase() === flight.origin &&
      item?.arrival?.iata?.toUpperCase() === flight.destination;
  });
  const value = match?.departure?.gate;
  const gate = typeof value === "string" ? value.trim().toUpperCase() : "";
  const validGate = /^(?=.*[A-Z0-9])[A-Z0-9 -]{1,12}$/.test(gate);
  return { gate: validGate ? gate : null };
}

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { Allow: "GET" } });
    }
    const apiKey = process.env.AVIATIONSTACK_API_KEY?.trim();
    const url = new URL(request.url);
    if (!apiKey) return jsonReply("unconfigured");
    if (!url.search) return jsonReply("ready");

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
    if (!lookups.has(cacheKey)) lookups.set(cacheKey, fetchDepartureGate(flight, apiKey).catch(() => null));
    const result = await lookups.get(cacheKey);
    const nextCheckpoint = flightGateCheckpoints[flightGateCheckpoints.indexOf(checkpoint) - 1] ?? 0;
    const cacheUntil = flight.departureAt - nextCheckpoint * millisecondsPerHour;
    const cacheSeconds = Math.max(1, Math.floor((cacheUntil - Date.now()) / 1_000));
    return jsonReply(result ? "ok" : "unavailable", result?.gate ?? null, cacheSeconds);
  }
};
