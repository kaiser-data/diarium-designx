// Hands the page a single-use ElevenLabs Scribe realtime token, so the API key stays on the server.
// GET  -> { ready, model }   (is live voice configured?)
// POST -> { token }          (one token per recording; same-origin requests only)
const TOKEN_URL = "https://api.elevenlabs.io/v1/single-use-token/realtime_scribe";
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export function onRequestGet({ env }) {
  return json({ ready: Boolean(env.ELEVENLABS_API_KEY), model: env.SCRIBE_MODEL || "scribe_v3_live" });
}

export async function onRequestPost({ request, env }) {
  const host = new URL(request.url).host;
  const origin = request.headers.get("Origin");
  let sameOrigin = false;
  try { sameOrigin = origin !== null && new URL(origin).host === host; } catch { sameOrigin = false; }
  if (!sameOrigin) return json({ error: "Requests from other sites are not allowed." }, 403);
  if (!env.ELEVENLABS_API_KEY) return json({ error: "Live voice is not configured on this server." }, 503);
  const res = await fetch(TOKEN_URL, { method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY } });
  if (!res.ok) return json({ error: `ElevenLabs refused the token request (${res.status}).` }, 502);
  const { token } = await res.json();
  return json({ token });
}
