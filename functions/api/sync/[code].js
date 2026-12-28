// Cloudflare Pages Function: /api/sync/:code
// Requires a KV namespace binding named TIMESTABLES_KV in Cloudflare Pages settings (or wrangler.toml).

const CODE_RE = /^[A-Z]{3,10}-\d{4}$/;
const MAX_PAYLOAD_BYTES = 100_000; // 100 KB generous cap per profile

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet(context) {
  const { params, env } = context;
  const code = String(params.code || '').toUpperCase();

  if (!CODE_RE.test(code)) {
    return jsonResponse({ error: 'Invalid sync code format' }, 400);
  }
  if (!env.TIMESTABLES_KV) {
    return jsonResponse({ error: 'TIMESTABLES_KV binding is not configured' }, 500);
  }

  const raw = await env.TIMESTABLES_KV.get(`profile:${code}`);
  if (!raw) {
    return jsonResponse({ error: 'Profile not found' }, 404);
  }

  return new Response(raw, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestPut(context) {
  const { params, request, env } = context;
  const code = String(params.code || '').toUpperCase();

  if (!CODE_RE.test(code)) {
    return jsonResponse({ error: 'Invalid sync code format' }, 400);
  }
  if (!env.TIMESTABLES_KV) {
    return jsonResponse({ error: 'TIMESTABLES_KV binding is not configured' }, 500);
  }

  const text = await request.text();
  if (text.length > MAX_PAYLOAD_BYTES) {
    return jsonResponse({ error: 'Profile payload too large' }, 413);
  }

  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400);
  }

  if (!payload || !payload.profile || typeof payload.profile.name !== 'string') {
    return jsonResponse({ error: 'Missing profile object' }, 400);
  }

  // Prevent older device state from clobbering newer cloud state
  const existingRaw = await env.TIMESTABLES_KV.get(`profile:${code}`);
  if (existingRaw) {
    try {
      const existing = JSON.parse(existingRaw);
      const existingTs = existing?.profile?.updatedAt || 0;
      const incomingTs = payload.profile.updatedAt || 0;
      if (existingTs > incomingTs) {
        return jsonResponse({ ok: true, skipped: 'cloud_newer', profile: existing.profile }, 200);
      }
    } catch {
      // Overwrite corrupted entry
    }
  }

  payload.profile.syncCode = code;
  payload.profile.updatedAt = payload.profile.updatedAt || Date.now();

  await env.TIMESTABLES_KV.put(`profile:${code}`, JSON.stringify({ profile: payload.profile }));
  return jsonResponse({ ok: true, updatedAt: payload.profile.updatedAt }, 200);
}
