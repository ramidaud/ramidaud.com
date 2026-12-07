// site-stats: private, live numbers for ramidaud.com/stats/
//
// Lives in the Midlife Survivors Supabase project. The page signs Rami in with an
// email magic link, then calls this function with his access token. The function
// checks the token belongs to the allowed email, then:
//   ?site=rd (default)  ramidaud.com visits from GoatCounter
//   ?history=1          the old site's Google Analytics history (fixed, below)
//   ?site=ms            Midlife Survivors: play stats from public.runs (Rami's own
//                       devices left out, per docs/stats-exclude.md in the game repo)
//                       plus midlifesurvivors.com visits from GoatCounter
// Only totals leave this function: no player IDs, no names.
//
// Secrets (set in Supabase > Edge Functions > Secrets, never in this file):
//   GOATCOUNTER_TOKEN   GoatCounter API key with "Read statistics" permission only
//   STATS_ALLOWED_EMAIL the one email address allowed to read the stats
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
//
// Query: ?days=1..730 (default 7), counted back from today in America/New_York.

import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const GC = { rd: "https://ramidaud.goatcounter.com/api/v0", ms: "https://midlifesurvivors.goatcounter.com/api/v0" };
const EXCLUDE_URL = "https://raw.githubusercontent.com/ramidaud/midlife-survivors/main/docs/stats-exclude.md";
const TZ = "America/New_York";
// The old Adobe Portfolio site, Apr 2023 to Nov 23, 2026, from Google Analytics (My Portfolio - GA4).
// Kept here, behind the sign-in, rather than as a public file. Served with ?history=1.
const HISTORY = {"source":"Google Analytics (My Portfolio - GA4) on the old Adobe Portfolio site","from":"2023-04","to":"2026-11-23","totals":{"views":2764,"users":1941,"sessions":2065,"engaged":282},"months":[{"m":"2023-04","views":74,"users":35},{"m":"2023-05","views":32,"users":24},{"m":"2023-06","views":27,"users":19},{"m":"2023-07","views":45,"users":22},{"m":"2023-08","views":54,"users":49},{"m":"2023-09","views":39,"users":28},{"m":"2023-10","views":25,"users":21},{"m":"2023-11","views":30,"users":22},{"m":"2023-12","views":52,"users":39},{"m":"2024-01","views":53,"users":37},{"m":"2024-02","views":29,"users":24},{"m":"2024-03","views":44,"users":35},{"m":"2024-04","views":52,"users":36},{"m":"2024-05","views":40,"users":33},{"m":"2024-06","views":50,"users":40},{"m":"2024-07","views":36,"users":15},{"m":"2024-08","views":21,"users":19},{"m":"2024-09","views":78,"users":22},{"m":"2024-10","views":29,"users":20},{"m":"2024-11","views":60,"users":44},{"m":"2024-12","views":40,"users":20},{"m":"2025-01","views":48,"users":34},{"m":"2025-02","views":29,"users":21},{"m":"2025-03","views":47,"users":28},{"m":"2025-04","views":58,"users":28},{"m":"2025-05","views":37,"users":25},{"m":"2025-06","views":28,"users":25},{"m":"2025-07","views":67,"users":37},{"m":"2025-08","views":45,"users":30},{"m":"2025-09","views":74,"users":45},{"m":"2025-10","views":175,"users":170},{"m":"2025-11","views":58,"users":56},{"m":"2025-12","views":90,"users":74},{"m":"2026-01","views":108,"users":74},{"m":"2026-02","views":82,"users":64},{"m":"2026-03","views":188,"users":64},{"m":"2026-04","views":72,"users":41},{"m":"2026-05","views":51,"users":39},{"m":"2026-06","views":69,"users":45},{"m":"2026-07","views":0,"users":0},{"m":"2026-08","views":55,"users":38},{"m":"2026-09","views":177,"users":149},{"m":"2026-10","views":178,"users":157},{"m":"2026-11","views":118,"users":99}],"pages":[{"path":"/","name":"Home page","views":960,"users":810},{"path":"/creating-a-star-trail-time-lapse","name":"Star trail time-lapse tutorial","views":539,"users":480},{"path":"/about","name":"About","views":145,"users":130},{"path":"/recent-work","name":"Recent work","views":136,"users":90},{"path":"/ohio-night-sky","name":"Ohio night sky","views":121,"users":105},{"path":"/copy-of-recent-work","name":"Recent work (second copy)","views":117,"users":83},{"path":"/nasa","name":"NASA","views":110,"users":89},{"path":"/portfolios","name":"Portfolios","views":92,"users":72},{"path":"/photojournalism","name":"Photojournalism","views":81,"users":63},{"path":"/landscapes","name":"Landscapes","views":72,"users":68},{"path":"/the-faces-of-glenn","name":"The Faces of Glenn","views":53,"users":50},{"path":"/supermoonfail-cleveland-ohio","name":"Supermoon fail, Cleveland","views":52,"users":24},{"path":"/home","name":"Home (second address)","views":41,"users":29},{"path":"/projects","name":"Projects","views":41,"users":38},{"path":"/portraits","name":"Portraits","views":38,"users":38},{"path":"/the-future-of-deep-space-travel","name":"The future of deep space travel","views":27,"users":25},{"path":"/friends","name":"Friends","views":22,"users":19},{"path":"/video","name":"Video","views":22,"users":21},{"path":"/campus-stories","name":"Campus stories","views":21,"users":15},{"path":"/thankateacher-social-media-campaign","name":"Thank a Teacher campaign","views":21,"users":20},{"path":"/beanastronaut","name":"Be an astronaut","views":19,"users":17},{"path":"/surprise","name":"Surprise","views":16,"users":16},{"path":"/facility-tours","name":"Facility tours","views":6,"users":6},{"path":"/bw","name":"/bw","views":2,"users":2},{"path":"/contact","name":"/contact","views":2,"users":2},{"path":"/dana","name":"/dana","views":2,"users":2},{"path":"/iowa","name":"/iowa","views":1,"users":1},{"path":"/nature-landcape","name":"/nature-landcape","views":1,"users":1},{"path":"/rami-daud-photography-spaces-faces-and-places","name":"/rami-daud-photography-spaces-faces-and-places","views":1,"users":1},{"path":"/recent-work-1","name":"/recent-work-1","views":1,"users":1},{"path":"/ucm-studio-fun","name":"/ucm-studio-fun","views":1,"users":1},{"path":"/weddings","name":"/weddings","views":1,"users":1}],"channels":[{"name":"Direct, apps or bookmarks","sessions":1245,"engaged":117},{"name":"Search","sessions":658,"engaged":145},{"name":"Social","sessions":129,"engaged":9},{"name":"Other sites linking in","sessions":21,"engaged":5},{"name":"Unknown","sessions":12,"engaged":6}],"countries":[{"name":"United States","users":1032,"engaged":235},{"name":"China","users":234,"engaged":0},{"name":"India","users":79,"engaged":8},{"name":"Germany","users":69,"engaged":2},{"name":"Singapore","users":61,"engaged":0},{"name":"United Kingdom","users":45,"engaged":7},{"name":"Canada","users":38,"engaged":4},{"name":"Brazil","users":31,"engaged":2},{"name":"Australia","users":25,"engaged":3},{"name":"Hong Kong","users":24,"engaged":0},{"name":"Ireland","users":23,"engaged":3},{"name":"Japan","users":23,"engaged":0},{"name":"South Korea","users":20,"engaged":0},{"name":"Italy","users":15,"engaged":0},{"name":"Sweden","users":15,"engaged":1},{"name":"Russia","users":14,"engaged":3},{"name":"Bangladesh","users":13,"engaged":2},{"name":"Romania","users":13,"engaged":0},{"name":"(not set)","users":11,"engaged":0},{"name":"France","users":11,"engaged":1},{"name":"Netherlands","users":11,"engaged":0},{"name":"Indonesia","users":10,"engaged":2},{"name":"Taiwan","users":10,"engaged":0},{"name":"Thailand","users":9,"engaged":0},{"name":"Iran","users":7,"engaged":1},{"name":"Philippines","users":7,"engaged":0},{"name":"Spain","users":7,"engaged":0},{"name":"Switzerland","users":6,"engaged":1},{"name":"Malaysia","users":5,"engaged":0},{"name":"Poland","users":5,"engaged":0},{"name":"Greece","users":4,"engaged":0},{"name":"New Zealand","users":4,"engaged":1},{"name":"South Africa","users":4,"engaged":0},{"name":"Türkiye","users":4,"engaged":0},{"name":"Hungary","users":3,"engaged":0},{"name":"Portugal","users":3,"engaged":1},{"name":"Slovakia","users":3,"engaged":0},{"name":"Israel","users":2,"engaged":1},{"name":"Laos","users":2,"engaged":0},{"name":"Mexico","users":2,"engaged":0},{"name":"Morocco","users":2,"engaged":0},{"name":"Norway","users":2,"engaged":0},{"name":"Pakistan","users":2,"engaged":1},{"name":"Saudi Arabia","users":2,"engaged":0},{"name":"Serbia","users":2,"engaged":1},{"name":"Tunisia","users":2,"engaged":0},{"name":"United Arab Emirates","users":2,"engaged":0},{"name":"Vietnam","users":2,"engaged":0},{"name":"Argentina","users":1,"engaged":0},{"name":"Austria","users":1,"engaged":0},{"name":"Belgium","users":1,"engaged":0},{"name":"Bolivia","users":1,"engaged":0},{"name":"Bulgaria","users":1,"engaged":0},{"name":"Chile","users":1,"engaged":0},{"name":"Colombia","users":1,"engaged":0},{"name":"Costa Rica","users":1,"engaged":0},{"name":"Croatia","users":1,"engaged":0},{"name":"Cyprus","users":1,"engaged":0},{"name":"Denmark","users":1,"engaged":1},{"name":"Egypt","users":1,"engaged":0},{"name":"Finland","users":1,"engaged":0},{"name":"Iraq","users":1,"engaged":0},{"name":"Jordan","users":1,"engaged":1},{"name":"Kosovo","users":1,"engaged":0},{"name":"Latvia","users":1,"engaged":0},{"name":"Moldova","users":1,"engaged":0},{"name":"Nepal","users":1,"engaged":0},{"name":"Seychelles","users":1,"engaged":0},{"name":"Sri Lanka","users":1,"engaged":0},{"name":"Syria","users":1,"engaged":0}],"note":"Monthly views and visitors were read from the Google Analytics chart; pages, sources and countries come from its CSV exports for Jan 1, 2020 to Dec 6, 2026. Google counted nothing after the move on Nov 24, 2026."};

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
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const hourFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hour12: false });
const localDate = (at: Date) => dayFmt.format(at);
const localHour = (at: Date) => (+hourFmt.format(at)) % 24;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round1 = (x: number) => Math.round(x * 10) / 10;
const titleCase = (id: string) => String(id || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405, origin);

  // 1. Who is asking?
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Sign in first." }, 401, origin);
  const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
  const { data: who, error: whoErr } = await anon.auth.getUser(jwt);
  if (whoErr || !who?.user?.email) return json({ error: "Your sign-in expired. Sign in again." }, 401, origin);
  const allowed = (Deno.env.get("STATS_ALLOWED_EMAIL") || "").trim().toLowerCase();
  if (!allowed || who.user.email.toLowerCase() !== allowed) {
    return json({ error: "This account can't see these stats." }, 403, origin);
  }

  // 2. Date range, in Rami's dashboard time zone.
  const url = new URL(req.url);
  if (url.searchParams.get("history") === "1") return json({ history: HISTORY }, 200, origin);
  const site = url.searchParams.get("site") === "ms" ? "ms" : "rd";
  const days = Math.min(730, Math.max(1, parseInt(url.searchParams.get("days") || "7", 10) || 7));
  const now = new Date();
  const today = localDate(now);
  const startDay = localDate(new Date(now.getTime() - (days - 1) * 86400000));
  const start = `${startDay}T00:00:00${tzOffset(new Date(`${startDay}T12:00:00Z`))}`;
  const end = now.toISOString();
  const range = { days, start: startDay, end: today, tz: TZ };

  if (site === "rd") {
    const token = Deno.env.get("GOATCOUNTER_TOKEN");
    if (!token) return json({ error: "GOATCOUNTER_TOKEN isn't set in Supabase yet." }, 500, origin);
    try {
      return json({ site, range, fetched: now.toISOString(), ...(await visits(GC.rd, token, start, end)) }, 200, origin);
    } catch (e) {
      return json({ error: String((e as Error).message || e) }, 502, origin);
    }
  }

  // Midlife Survivors: game stats first (they are the point), visits if the key reaches that site.
  try {
    const game = await gameStats(new Date(start), now, startDay, today);
    let v: Record<string, unknown> | null = null, visitsError = "";
    const token = Deno.env.get("GOATCOUNTER_TOKEN");
    if (token) {
      try { v = await visits(GC.ms, token, start, end); }
      catch (e) { visitsError = String((e as Error).message || e); }
    } else visitsError = "GOATCOUNTER_TOKEN isn't set.";
    return json({ site, range, fetched: now.toISOString(), game, visits: v, visitsError }, 200, origin);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 502, origin);
  }
});

/* ---------- GoatCounter ----------
   GoatCounter allows 500 API requests per key in a rolling window, so calls go one by one, results are kept in
   memory (the core numbers 100 seconds, the lists 5 minutes), a short 429 is waited out, and a long
   one (the allowance spent) stops all calls until its X-Rate-Limit-Reset passes. A list that still can't be read comes back empty and is
   named in "partial", so the page shows everything else. */
const cache = new Map<string, { at: number; v: unknown }>();
let blockedUntil = 0;
const limitMsg = () => `GoatCounter's limit of 500 API requests is used up for now. It resets in about ${Math.max(1, Math.ceil((blockedUntil - Date.now()) / 60000))} min.`;
async function cached<T>(key: string, ttl: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.v as T;
  const v = await fn();
  cache.set(key, { at: Date.now(), v });
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  return v;
}
async function visits(base: string, token: string, start: string, end: string) {
  const day = start.slice(0, 10), tag = `${base}|${day}|${end.slice(0, 10)}`;
  async function gc(path: string, params: Record<string, string | number> = {}, tries = 4) {
    if (Date.now() < blockedUntil) throw new Error(limitMsg());
    const q = new URLSearchParams({ start, end, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
    let last = "";
    for (let attempt = 0; attempt < tries; attempt++) {
      const r = await fetch(`${base}${path}?${q}`, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
      if (r.status === 429) {
        const reset = parseFloat(r.headers.get("X-Rate-Limit-Reset") || r.headers.get("Retry-After") || "2");
        const body = (await r.text().catch(() => "")).slice(0, 160);
        last = `limit ${r.headers.get("X-Rate-Limit-Limit") || "?"}, remaining ${r.headers.get("X-Rate-Limit-Remaining") || "?"}, reset ${reset}s`;
        console.log("goatcounter 429", base, path, last, JSON.stringify(body));
        // a long reset means the allowance is spent: stop asking until it resets
        if (reset > 15) { blockedUntil = Date.now() + reset * 1000; throw new Error(limitMsg()); }
        await sleep(Math.max(1, reset) * 1000 + 250);
        continue;
      }
      if (!r.ok) { const body = (await r.text().catch(() => "")).slice(0, 160); console.log("goatcounter", r.status, base, path, JSON.stringify(body)); throw new Error(`GoatCounter ${path} answered ${r.status}`); }
      return await r.json();
    }
    throw new Error(`GoatCounter ${path} kept saying slow down (${last})`);
  }
  // core numbers: needed for the page to make sense, refreshed every minute
  const total = await cached(`${tag}|total`, 100_000, () => gc("/stats/total"));
  const hits = await cached(`${tag}|hits`, 100_000, () => gc("/stats/hits", { limit: 100 }));
  // lists: change slowly, so a few minutes old is fine
  const partial: string[] = [];
  const opt = async (name: string, path: string, limit: number) => {
    try { return await cached(`${tag}|${name}`, 300_000, () => gc(path, { limit }, 3)); }
    catch { partial.push(name); return null; }
  };
  const refs = await opt("referrers", "/stats/toprefs", 100);
  const locations = await opt("locations", "/stats/locations", 100);
  const campaigns = await opt("campaigns", "/stats/campaigns", 50);
  const sizes = await opt("sizes", "/stats/sizes", 20);
  const systems = await opt("systems", "/stats/systems", 20);
  const browsers = await opt("browsers", "/stats/browsers", 20);
  const list = (x: any) => (x?.stats || []).map((s: any) => ({ name: s.name || "(unknown)", count: s.count || 0 }));
  const rows = ((hits as any)?.hits || []).map((h: any) => ({
    path: String(h.path || "").split("?")[0], title: h.title || "", event: !!h.event, count: h.count || 0,
    daily: (h.stats || []).map((d: any) => ({ day: d.day, n: d.daily || 0 })),
  }));
  const t = total as any;
  return {
    total: t?.total ?? 0,
    totalEvents: t?.total_events ?? 0,
    daily: (t?.stats || []).map((d: any) => ({ day: d.day, n: d.daily || 0, hourly: d.hourly || [] })),
    pages: rows.filter((r: any) => !r.event && !/^Page not found/.test(r.title)),
    events: rows.filter((r: any) => r.event),
    missing: rows.filter((r: any) => !r.event && /^Page not found/.test(r.title)),
    morePages: !!(hits as any)?.more,
    referrers: list(refs), browsers: list(browsers), systems: list(systems), sizes: list(sizes), locations: list(locations), campaigns: list(campaigns),
    partial,
  };
}

/* ---------- Midlife Survivors play stats ---------- */
async function excludedIds(): Promise<Set<string>> {
  const r = await fetch(EXCLUDE_URL);
  if (!r.ok) throw new Error(`Couldn't read the game's stats-exclude list (${r.status}), so play stats are held back.`);
  const ids = new Set<string>();
  for (const m of (await r.text()).matchAll(/^\|\s*`([a-z0-9]{8,32})`\s*\|/gim)) ids.add(m[1]);
  return ids;
}

async function gameStats(from: Date, to: Date, startDay: string, today: string) {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const skip = await excludedIds();
  // Every run, a few columns, paged. Needed for first-seen dates and all-time bests; the table is small.
  const cols = "created_at,player_id,mode,character,outcome,killer,age_reached,duration_sec,score,form,os,avg_fps,slow_frame_pct";
  const all: any[] = [];
  for (let off = 0; off < 50000; off += 1000) {
    const { data, error } = await admin.from("runs").select(cols).order("id", { ascending: true }).range(off, off + 999);
    if (error) throw new Error("Supabase runs: " + error.message);
    all.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const runsAll = all.filter((r) => !skip.has(r.player_id));
  const firstSeen = new Map<string, number>();
  for (const r of runsAll) { const t = Date.parse(r.created_at); if (!firstSeen.has(r.player_id) || t < firstSeen.get(r.player_id)!) firstSeen.set(r.player_id, t); }
  const t0 = from.getTime(), t1 = to.getTime();
  const runs = runsAll.filter((r) => { const t = Date.parse(r.created_at); return t >= t0 && t <= t1; });

  // by day and hour (Eastern)
  const dayIdx = new Map<string, { day: string; n: number; players: Set<string>; hourly: number[] }>();
  for (let d = new Date(`${startDay}T12:00:00Z`); localDate(d) <= today; d = new Date(d.getTime() + 86400000)) {
    const k = localDate(d); dayIdx.set(k, { day: k, n: 0, players: new Set(), hourly: new Array(24).fill(0) });
  }
  const players = new Set<string>();
  for (const r of runs) {
    const at = new Date(r.created_at), k = localDate(at), row = dayIdx.get(k);
    players.add(r.player_id);
    if (row) { row.n++; row.players.add(r.player_id); row.hourly[localHour(at)]++; }
  }
  const newPlayers = [...players].filter((p) => (firstSeen.get(p) || 0) >= t0).length;
  const ended = runs.filter((r) => r.outcome === "died" || r.outcome === "cleared");
  const ages = runs.map((r) => +r.age_reached || 0).filter((a) => a > 0);
  const reach = [45, 50, 55, 60, 65].map((age) => ({ age, pct: ages.length ? Math.round(100 * ages.filter((a) => a >= age).length / ages.length) : 0, n: ages.filter((a) => a >= age).length }));
  const killers = new Map<string, { n: number; ages: number[] }>();
  for (const r of runs.filter((r) => r.outcome === "died" && r.killer)) {
    const k = killers.get(r.killer) || { n: 0, ages: [] }; k.n++; if (r.age_reached) k.ages.push(+r.age_reached); killers.set(r.killer, k);
  }
  const count = (key: string, label?: (v: string) => string) => {
    const m = new Map<string, number>();
    for (const r of runs) { const v = r[key] || "unknown"; m.set(v, (m.get(v) || 0) + 1); }
    return [...m].map(([name, n]) => ({ name: label ? label(name) : name, count: n })).sort((a, b) => b.count - a.count);
  };
  const byOs = new Map<string, { n: number; fps: number[]; slow: number[] }>();
  for (const r of runs) {
    const k = byOs.get(r.os || "unknown") || { n: 0, fps: [], slow: [] }; k.n++;
    if (r.avg_fps) k.fps.push(+r.avg_fps); if (r.slow_frame_pct != null) k.slow.push(+r.slow_frame_pct);
    byOs.set(r.os || "unknown", k);
  }
  const avg = (a: number[]) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const CHAR: Record<string, string> = { officeWorker: "The 9-to-5er", photographer: "The Soccer Dad", gradStudent: "The Grad Student at 45", coldWarCowboy: "The Cold War Cowboy" };
  const OUT: Record<string, string> = { died: "Died", cleared: "Retired", quit: "Quit", restarted: "Restarted" };
  const bestRun = runs.reduce((b, r) => (+r.score || 0) > (+b?.score || 0) ? r : b, null as any);

  return {
    runs: runs.length,
    players: players.size,
    newPlayers,
    returning: players.size - newPlayers,
    retired: runs.filter((r) => r.outcome === "cleared").length,
    deaths: runs.filter((r) => r.outcome === "died").length,
    medianMin: round1(median(ended.map((r) => (+r.duration_sec || 0) / 60))),
    medianAge: round1(median(ended.map((r) => +r.age_reached || 0).filter((a) => a > 0))),
    best: bestRun ? { score: +bestRun.score || 0, age: round1(+bestRun.age_reached || 0) } : null,
    oldest: round1(Math.max(0, ...ages)),
    reach,
    daily: [...dayIdx.values()].map((d) => ({ day: d.day, n: d.n, players: d.players.size, hourly: d.hourly })),
    killers: [...killers].map(([id, k]) => ({ name: titleCase(id), count: k.n, age: round1(avg(k.ages)) })).sort((a, b) => b.count - a.count).slice(0, 8),
    outcomes: count("outcome", (v) => OUT[v] || titleCase(v)),
    characters: count("character", (v) => CHAR[v] || titleCase(v)),
    modes: count("mode", (v) => v === "full" ? "Full Life" : v === "midlife" ? "Midlife" : titleCase(v)),
    forms: count("form", titleCase),
    lag: [...byOs].filter(([, k]) => k.n >= 3).map(([os, k]) => ({ name: os, count: k.n, fps: Math.round(avg(k.fps)), slow: Math.round(avg(k.slow)) })).sort((a, b) => b.count - a.count).slice(0, 6),
    allTime: { runs: runsAll.length, players: firstSeen.size, since: runsAll.length ? localDate(new Date(runsAll[0].created_at)) : null },
    excluded: skip.size,
  };
}
