const ALLOWED_PRIZES = [
  { id: "discount10", label: "خصم 10%", dailyLimit: 1, weight: 12 },
  { id: "consult", label: "استشارة تصميم مجانية", dailyLimit: 5, weight: 35 },
  { id: "gift", label: "هدية عند التعاقد", dailyLimit: 1, weight: 10 },
  { id: "try_again", label: "حظ أوفر", dailyLimit: null, weight: 43 }
];

function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type, authorization",
      "vary": "Origin",
      "cache-control": "no-store"
    }
  });
}

function baghdadDay() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Baghdad", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

function validDevice(value) {
  return typeof value === "string" && /^[a-zA-Z0-9-]{16,80}$/.test(value);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
    if (request.method === "OPTIONS") {
      if (!allowed.includes(origin)) return new Response(null, { status: 403 });
      return new Response(null, { headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type, authorization",
        "access-control-max-age": "86400", "vary": "Origin"
      }});
    }
    if (!allowed.includes(origin)) return json({ error: "origin_not_allowed" }, 403, "null");

    const url = new URL(request.url);
    const id = env.MD_WHEEL.idFromName("global-md-wheel");
    const stub = env.MD_WHEEL.get(id);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "MD Wheel" }, 200, origin);
    }
    if (url.pathname === "/spin" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      if (!validDevice(body.deviceId)) return json({ error: "invalid_device" }, 400, origin);
      return stub.fetch("https://wheel.internal/spin", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ deviceId: body.deviceId })
      }).then(r => withOrigin(r, origin));
    }
    if (url.pathname === "/claim" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      if (!validDevice(body.deviceId) || typeof body.name !== "string" ||
          body.name.trim().length < 2 || body.name.trim().length > 80 ||
          typeof body.phone !== "string" || !/^07[0-9]{9}$/.test(body.phone)) {
        return json({ error: "invalid_claim_details" }, 400, origin);
      }
      return stub.fetch("https://wheel.internal/claim", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ deviceId: body.deviceId, name: body.name.trim(), phone: body.phone })
      }).then(r => withOrigin(r, origin));
    }
    if (url.pathname === "/admin/entries" && request.method === "GET") {
      if (!env.MD_WHEEL_ADMIN_TOKEN ||
          request.headers.get("Authorization") !== `Bearer ${env.MD_WHEEL_ADMIN_TOKEN}`) {
        return json({ error: "unauthorized" }, 401, origin);
      }
      return stub.fetch("https://wheel.internal/admin/entries").then(r => withOrigin(r, origin));
    }
    return json({ error: "not_found" }, 404, origin);
  }
};

async function withOrigin(response, origin) {
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", origin);
  headers.set("vary", "Origin");
  headers.set("cache-control", "no-store");
  return new Response(response.body, { status: response.status, headers });
}

export class MDWheel {
  constructor(state) {
    this.state = state;
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spins (
      device_id TEXT PRIMARY KEY, day TEXT NOT NULL, prize_id TEXT NOT NULL,
      prize_label TEXT NOT NULL, claimed INTEGER NOT NULL DEFAULT 0,
      name TEXT, phone TEXT, code TEXT, created_at TEXT NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS daily_counts (
      day TEXT NOT NULL, prize_id TEXT NOT NULL, count INTEGER NOT NULL,
      PRIMARY KEY(day, prize_id)
    )`);
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/spin" && request.method === "POST") return this.spin(request);
    if (url.pathname === "/claim" && request.method === "POST") return this.claim(request);
    if (url.pathname === "/admin/entries" && request.method === "GET") return this.entries();
    return new Response("Not found", { status: 404 });
  }

  spin(request) {
    const { deviceId } = {};
    return request.json().then(body => {
      const day = baghdadDay();
      const existing = this.sql.exec(
        "SELECT prize_id, prize_label, claimed, code FROM spins WHERE device_id = ?", body.deviceId
      ).toArray()[0];
      if (existing) {
        return Response.json({
          alreadyPlayed: true, prizeId: existing.prize_id, prize: existing.prize_label,
          claimed: Boolean(existing.claimed), code: existing.code || null
        }, { status: 200 });
      }

      const available = ALLOWED_PRIZES.filter(p => p.dailyLimit === null ||
        Number(this.sql.exec(
          "SELECT count FROM daily_counts WHERE day = ? AND prize_id = ?", day, p.id
        ).toArray()[0]?.count || 0) < p.dailyLimit);
      const totalWeight = available.reduce((sum, p) => sum + p.weight, 0);
      let ticket = Math.random() * totalWeight;
      const chosen = available.find(p => (ticket -= p.weight) < 0) || available[available.length - 1];

      // Durable Object executes requests serially; the reservation and count update are one transaction.
      this.sql.exec("BEGIN IMMEDIATE");
      try {
        this.sql.exec(
          "INSERT INTO spins (device_id, day, prize_id, prize_label, claimed, created_at) VALUES (?, ?, ?, ?, 0, ?)",
          body.deviceId, day, chosen.id, chosen.label, new Date().toISOString()
        );
        if (chosen.dailyLimit !== null) {
          this.sql.exec(
            "INSERT INTO daily_counts (day, prize_id, count) VALUES (?, ?, 1) ON CONFLICT(day, prize_id) DO UPDATE SET count = count + 1",
            day, chosen.id
          );
        }
        this.sql.exec("COMMIT");
      } catch (error) {
        this.sql.exec("ROLLBACK");
        if (String(error).includes("UNIQUE")) {
          const again = this.sql.exec("SELECT prize_id, prize_label, claimed, code FROM spins WHERE device_id = ?", body.deviceId).toArray()[0];
          if (again) return Response.json({ alreadyPlayed: true, prizeId: again.prize_id, prize: again.prize_label, claimed: Boolean(again.claimed), code: again.code || null });
        }
        return Response.json({ error: "spin_failed" }, { status: 500 });
      }
      return Response.json({ alreadyPlayed: false, prizeId: chosen.id, prize: chosen.label });
    });
  }

  claim(request) {
    return request.json().then(body => {
      const row = this.sql.exec(
        "SELECT prize_id, prize_label, claimed, code FROM spins WHERE device_id = ?", body.deviceId
      ).toArray()[0];
      if (!row) return Response.json({ error: "no_reserved_prize" }, { status: 404 });
      if (row.claimed) return Response.json({ error: "already_claimed", prize: row.prize_label, code: row.code }, { status: 409 });
      const code = "MD-" + crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
      this.sql.exec(
        "UPDATE spins SET claimed = 1, name = ?, phone = ?, code = ? WHERE device_id = ? AND claimed = 0",
        body.name, body.phone, code, body.deviceId
      );
      return Response.json({ ok: true, prize: row.prize_label, code });
    });
  }

  entries() {
    const rows = this.sql.exec(
      "SELECT device_id, day, prize_label, claimed, name, phone, code, created_at FROM spins ORDER BY created_at DESC LIMIT 500"
    ).toArray();
    return Response.json({ entries: rows, count: rows.length });
  }
}
