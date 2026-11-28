import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const shareLifetime = 60 * 60 * 1_000;
const positionLifetime = 5 * 60 * 1_000;
const membershipLifetime = 30 * 24 * 60 * 60 * 1_000;
const avatars = ["blue", "peach", "mint"];
// The public map uses new sessions and a separate set of keys.
const room = "winter-journal:companions:{public-v1}";
const headers = {
  "Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store"
};

// Keep position updates and deletion atomic so a late upload cannot undo a stop.
const shareScript = `
local session, position, active, revoked = KEYS[1], KEYS[2], KEYS[3], KEYS[4]
local action, share = ARGV[1], ARGV[2]
local now, lifetime, data = tonumber(ARGV[3]), tonumber(ARGV[4]), ARGV[5]

if action == 'leave' then
  redis.call('SET', revoked, '1', 'PX', lifetime)
  redis.call('DEL', session, position)
  redis.call('ZREM', active, position)
  return 1
end

if redis.call('GET', revoked) then return -1 end

if action == 'start' then
  redis.call('SET', session, share, 'PX', lifetime)
  redis.call('DEL', position)
  redis.call('ZREM', active, position)
  return 1
end

if action == 'stop' and redis.call('GET', session) == share then
  redis.call('DEL', session, position)
  redis.call('ZREM', active, position)
  return 1
end

if action == 'update' and redis.call('GET', session) == share then
  local ttl = math.min(lifetime, redis.call('PTTL', session))
  if ttl <= 0 then return 0 end
  local current = redis.call('GET', position)
  if current and cjson.decode(current).updatedAt > now then return 1 end
  redis.call('SET', position, data, 'PX', ttl)
  redis.call('ZREMRANGEBYSCORE', active, '-inf', now)
  redis.call('ZADD', active, now + ttl, position)
  redis.call('PEXPIRE', active, lifetime)
  return 1
end

return 0
`;

function reply(data, status = 200) {
  return Response.json(data, { status, headers });
}

function match(left, right) {
  return left.length === right.length && timingSafeEqual(left, right);
}

function sign(secret, payload) {
  return createHmac("sha256", secret).update(room + ":" + payload).digest();
}

function readMember(request, secret) {
  const authorization = request.headers.get("Authorization") ?? "";
  const token = /^Bearer ([\w-]{1,512})\.([\w-]{43})$/.exec(authorization);
  if (!token || !match(sign(secret, token[1]), Buffer.from(token[2], "base64url"))) return null;
  try {
    const member = JSON.parse(Buffer.from(token[1], "base64url").toString());
    return member.until > Date.now() ? member : null;
  } catch {
    return null;
  }
}

function createStore(url, secret) {
  const active = room + ":active";
  async function command(...args) {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(5_000)
    });
    if (!response.ok) throw new Error("Position store unavailable");
    const { result, error } = await response.json();
    if (error) throw new Error("Position store unavailable");
    return result;
  }
  return {
    async list(now) {
      const keys = await command("ZREVRANGEBYSCORE", active, "+inf", "(" + now, "LIMIT", 0, 50);
      return keys.length > 0 ? command("MGET", ...keys) : [];
    },
    async change(member, action, share, now, lifetime = 0, data = "") {
      const session = room + ":share:" + member.id;
      const position = room + ":position:" + member.id;
      const revoked = room + ":revoked:" + member.id;
      const result = await command("EVAL", shareScript, 4, session, position, active, revoked, action, share, now, lifetime, data);
      if (result === -1) throw new Error("not_joined");
      return result;
    }
  };
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "POST") {
      return Response.json({ error: "method_not_allowed" }, {
        status: 405, headers: { ...headers, Allow: "GET, POST" }
      });
    }

    const redis = [
      [process.env.KV_REST_API_URL?.trim(), process.env.KV_REST_API_TOKEN?.trim()],
      [process.env.UPSTASH_REDIS_REST_URL?.trim(), process.env.UPSTASH_REDIS_REST_TOKEN?.trim()]
    ].find(([url, token]) => url && token);
    if (!redis) return reply({ error: "unconfigured" }, 503);
    const [url, secret] = redis;

    let body;
    if (request.method === "POST") {
      try {
        const text = await request.text();
        if (text.length > 2_048) return reply({ error: "invalid_request" }, 400);
        body = JSON.parse(text);
        if (!body || typeof body !== "object") return reply({ error: "invalid_request" }, 400);
      } catch {
        return reply({ error: "invalid_request" }, 400);
      }
    }

    if (body?.action === "join") {
      const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
      if (!nickname || nickname.length > 24 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(nickname)) {
        return reply({ error: "invalid_nickname" }, 400);
      }
      const avatar = body.avatar;
      if (avatar !== undefined && !avatars.includes(avatar)) return reply({ error: "invalid_avatar" }, 400);
      const member = {
        id: randomBytes(16).toString("hex"), nickname, avatar, until: Date.now() + membershipLifetime
      };
      const payload = Buffer.from(JSON.stringify(member)).toString("base64url");
      return reply({ ...member, token: payload + "." + sign(secret, payload).toString("base64url") }, 201);
    }

    const store = createStore(url, secret);
    const now = Date.now();
    try {
      if (request.method === "GET") {
        const results = await store.list(now);
        return reply({ positions: results.filter(Boolean).map((position) => JSON.parse(position)) });
      }
      const member = readMember(request, secret);
      if (!member) return reply({ error: "not_joined" }, 401);
      if (body.action === "start") {
        if (body.visibility !== "public") return reply({ error: "public_confirmation_required" }, 409);
        const share = randomBytes(16).toString("hex");
        const lifetime = Math.min(shareLifetime, member.until - now);
        if (lifetime <= 0) return reply({ error: "not_joined" }, 401);
        await store.change(member, "start", share, now, lifetime);
        return reply({ share, until: now + lifetime });
      }
      if (body.action === "leave") {
        await store.change(member, "leave", "", now, Math.max(1, member.until - now));
        return reply({ ok: true });
      }

      const { share, latitude, longitude, accuracy } = body;
      if (typeof share !== "string" || !/^[a-f0-9]{32}$/.test(share)) {
        return reply({ error: "invalid_request" }, 400);
      }
      if (body.action === "stop") {
        await store.change(member, "stop", share, now);
        return reply({ ok: true });
      }
      if (body.action !== "update" ||
          !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
          !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
          !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1_000_000) {
        return reply({ error: "invalid_request" }, 400);
      }
      const position = {
        id: member.id,
        nickname: member.nickname,
        avatar: member.avatar ?? "blue",
        latitude: Math.round(latitude * 100_000) / 100_000,
        longitude: Math.round(longitude * 100_000) / 100_000,
        accuracy: Math.round(accuracy),
        updatedAt: now
      };
      const stored = await store.change(member, "update", share, now, positionLifetime, JSON.stringify(position));
      return stored ? reply({ position }) : reply({ error: "sharing_ended" }, 409);
    } catch (error) {
      if (error.message === "not_joined") return reply({ error: "not_joined" }, 401);
      return reply({ error: "unavailable" }, 503);
    }
  }
};
