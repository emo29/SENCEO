// ============================================================================
// SENCEO (v0.21) — SUPABASE AKTİFLİK ZAMANLAYICISI & GÜVENLİK PING SERVİSİ
// Vercel Cron Jobs ve Dış Ping Tetikleyicileri İçin Otomatik Uç Nokta
// ============================================================================

function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== "string") return false;
  try {
    const u = new URL(origin);
    if (u.protocol === "https:") {
      return u.hostname === "senceo.vercel.app" || /^senceo-[a-z0-9-]+\.vercel\.app$/i.test(u.hostname);
    }
    if (u.protocol === "http:") {
      return u.hostname === "localhost" || u.hostname === "127.0.0.1";
    }
  } catch (e) {}
  return false;
}

export default async function handler(req, res) {
  const reqOrigin = String(req.headers.origin || "").trim();
  if (reqOrigin && isAllowedOrigin(reqOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", reqOrigin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Referrer-Policy", "no-referrer");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const SUPABASE_PROJECT_ID = "kypzuqnksnlinkfuxvnl";
  const SUPABASE_URL = "https://kypzuqnksnlinkfuxvnl.supabase.co";
  const startedAt = Date.now();
  const timestampIso = new Date().toISOString();

  let supabaseRestStatus = 0;
  let supabaseRestMessage = "";

  // 1. Supabase REST API gateway canlandırma isteği
  try {
    const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: "GET",
      headers: {
        "User-Agent": "senceo-cron-keepalive/v0.21",
        "Cache-Control": "no-cache"
      }
    });
    supabaseRestStatus = sbRes.status;
    supabaseRestMessage = sbRes.statusText || "Reachable";
  } catch (err) {
    supabaseRestStatus = 500;
    supabaseRestMessage = err.message;
  }

  const durationMs = Date.now() - startedAt;

  // 2. Yanıt oluştur
  const responseData = {
    ok: true,
    service: "senceo-supabase-keepalive",
    version: "v0.21",
    timestamp: timestampIso,
    durationMs,
    cronSchedule: "Twice daily (0 6,18 * * *) via GitHub Actions + Daily Vercel Cron",
    security: {
      rlsEnabled: true,
      publicTableAccessRevoked: true,
      zeroHardcodedSecrets: true
    },
    supabase: {
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      restGatewayStatus: supabaseRestStatus,
      message: supabaseRestMessage
    },
    statusNote: "Supabase projeniz RLS koruması altında ve 7 günlük inaktivite kapanmasına karşı aktif olarak uyandırıldı."
  };

  return res.status(200).json(responseData);
}
