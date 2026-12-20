import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Hán ngữ cùng Momo · Azure Speech proxy
// Secrets (Supabase → Edge Functions → Secrets): AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (vd: southeastasia)

const VOICES = new Set([
  "zh-CN-XiaoxiaoNeural",
  "zh-CN-YunxiNeural",
  "zh-CN-XiaoyiNeural",
  "zh-CN-YunjianNeural",
  "zh-CN-XiaochenNeural",
  "zh-CN-YunyangNeural",
]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function esc(s: string) {
  return s.replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c] as string)
  );
}

function buildSsml(text: string, voice: string, rate: number, ph?: string) {
  const inner = ph
    ? `<phoneme alphabet="sapi" ph="${esc(ph)}">${esc(text)}</phoneme>`
    : esc(text);
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN">` +
    `<voice name="${voice}"><prosody rate="${rate}%">${inner}</prosody></voice></speak>`;
}

async function synth(region: string, key: string, ssml: string) {
  return await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "hanngu-momo",
    },
    body: ssml,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Chỉ người đã đăng nhập thật (không nhận anon key) + giới hạn mỗi người mỗi ngày
  const SB_URL = Deno.env.get("SUPABASE_URL")!;
  const SB_SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const admin = createClient(SB_URL, SB_SRV, { auth: { persistSession: false } });
  const { data: u, error: ue } = await admin.auth.getUser(tok);
  if (ue || !u?.user) return json({ error: "login_required" }, 401);

  const key = Deno.env.get("AZURE_SPEECH_KEY");
  const regionRaw = (Deno.env.get("AZURE_SPEECH_REGION") || "southeastasia").trim().toLowerCase();
  if (!key) return json({ error: "missing_key" }, 500);
  if (!/^[a-z0-9]+$/.test(regionRaw)) return json({ error: "bad_region" }, 500);

  let body: { text?: string; voice?: string; rate?: number; ph?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }

  const text = String(body.text ?? "").trim().slice(0, 300);
  if (!text) return json({ error: "empty_text" }, 400);
  const { data: allowed, error: qe } = await admin.rpc("hanngu_tts_take", {
    p_uid: u.user.id, p_chars: text.length, p_char_limit: 15000, p_call_limit: 800,
  });
  if (qe) return json({ error: "quota_error" }, 500);
  if (!allowed) return json({ error: "daily_limit" }, 429);
  const voice = VOICES.has(String(body.voice)) ? String(body.voice) : "zh-CN-XiaoxiaoNeural";
  const rate = Math.max(-50, Math.min(30, Math.round(Number(body.rate) || 0)));
  // Optional pinyin hint for single characters, e.g. "le 5"
  const ph = typeof body.ph === "string" && /^[a-z]+ [1-5]$/.test(body.ph) && text.length <= 2 ? body.ph : undefined;

  let r = await synth(regionRaw, key, buildSsml(text, voice, rate, ph));
  if (!r.ok && ph) r = await synth(regionRaw, key, buildSsml(text, voice, rate)); // retry without hint
  if (!r.ok) {
    const detail = (await r.text()).slice(0, 200);
    return json({ error: "azure_error", status: r.status, detail }, 502);
  }
  return new Response(r.body, {
    headers: { ...cors, "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
  });
});
