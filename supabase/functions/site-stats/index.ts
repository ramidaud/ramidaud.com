// site-stats: private, live GoatCounter numbers for ramidaud.com/stats/
//
// Lives in the Midlife Survivors Supabase project. The page signs Rami in with an
// email magic link, then calls this function with his access token. The function
// checks the token belongs to the allowed email, then reads GoatCounter's API with
// a read-only key that never leaves Supabase.
//
// Secrets (set in Supabase > Edge Functions > Secrets, never in this file):
//   GOATCOUNTER_TOKEN   GoatCounter API key with "Read statistics" permission only
//   STATS_ALLOWED_EMAIL the one email address allowed to read the stats
//
// Query: ?days=1..90 (default 7), counted back from today in America/New_York.

import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const GC = "https://ramidaud.goatcounter.com/api/v0";
const TZ = "America/New_York";
const ORIGINS = ["https://ramidaud.com", "https://www.ramidaud.com", "https://ramidaud.github.io"];

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Offset of America/New_York from UTC at a given instant, as "-05:00" / "-04:00".
function tzOffset(at: Date) {
  const s = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(at).find((p) => p.type === "timeZoneName")?.value || "GMT-05:00";
  const m = /GMT([+-]\d{2}):?(\d{2})?/.exec(s);
  return m ? `${m[1]}:${m[2] || "00"}` : "-05:00";
}

function localDate(at: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405, origin);

  // 1. Who is asking?
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Sign in first." }, 401, origin);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: who, error: whoErr } = await sb.auth.getUser(jwt);
  if (whoErr || !who?.user?.email) return json({ error: "Your sign-in expired. Sign in again." }, 401, origin);
  const allowed = (Deno.env.get("STATS_ALLOWED_EMAIL") || "").trim().toLowerCase();
  if (!allowed || who.user.email.toLowerCase() !== allowed) {
    return json({ error: "This account can't see these stats." }, 403, origin);
  }

  const token = Deno.env.get("GOATCOUNTER_TOKEN");
  if (!token) return json({ error: "GOATCOUNTER_TOKEN isn't set in Supabase yet." }, 500, origin);

  // 2. Date range, in Rami's dashboard time zone.
  const url = new URL(req.url);
  const days = Math.min(90, Math.max(1, parseInt(url.searchParams.get("days") || "7", 10) || 7));
  const now = new Date();
  const today = localDate(now);
  const startDay = localDate(new Date(now.getTime() - (days - 1) * 86400000));
  const start = `${startDay}T00:00:00${tzOffset(new Date(`${startDay}T12:00:00Z`))}`;
  const end = now.toISOString();

  // 3. GoatCounter, politely (its API allows a few requests a second).
  async function gc(path: string, params: Record<string, string | number> = {}) {
    const q = new URLSearchParams({ start, end, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetch(`${GC}${path}?${q}`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (r.status === 429) { await sleep(1200); continue; }
      if (!r.ok) throw new Error(`GoatCounter ${path} answered ${r.status}`);
      return await r.json();
    }
    throw new Error(`GoatCounter ${path} kept saying slow down`);
  }

  try {
    const [total, hits, refs, browsers] = await Promise.all([
      gc("/stats/total"),
      gc("/stats/hits", { limit: 100 }),
      gc("/stats/toprefs", { limit: 100 }),
      gc("/stats/browsers", { limit: 20 }),
    ]);
    await sleep(1000);
    const [systems, sizes, locations, campaigns] = await Promise.all([
      gc("/stats/systems", { limit: 20 }),
      gc("/stats/sizes", { limit: 20 }),
      gc("/stats/locations", { limit: 100 }),
      gc("/stats/campaigns", { limit: 50 }),
    ]);

    const list = (x: any) => (x?.stats || []).map((s: any) => ({ name: s.name || "(unknown)", count: s.count || 0 }));
    const rows = (hits?.hits || []).map((h: any) => ({
      path: String(h.path || "").split("?")[0],
      title: h.title || "",
      event: !!h.event,
      count: h.count || 0,
      daily: (h.stats || []).map((d: any) => ({ day: d.day, n: d.daily || 0 })),
    }));

    return json({
      range: { days, start: startDay, end: today, tz: TZ },
      fetched: now.toISOString(),
      total: total?.total ?? 0,
      totalEvents: total?.total_events ?? 0,
      daily: (total?.stats || []).map((d: any) => ({ day: d.day, n: d.daily || 0, hourly: d.hourly || [] })),
      pages: rows.filter((r: any) => !r.event && !/^Page not found/.test(r.title)),
      events: rows.filter((r: any) => r.event),
      missing: rows.filter((r: any) => !r.event && /^Page not found/.test(r.title)),
      morePages: !!hits?.more,
      referrers: list(refs),
      browsers: list(browsers),
      systems: list(systems),
      sizes: list(sizes),
      locations: list(locations),
      campaigns: list(campaigns),
    }, 200, origin);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 502, origin);
  }
});
