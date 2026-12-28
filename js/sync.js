// Cloud Sync client for kid-friendly Sync Codes (e.g. KOALA-4829)
// Default endpoint works automatically on Cloudflare Pages Functions (/api/sync/:code).
// You can also point SYNC_API_BASE to any external Worker or REST backend.

export const SYNC_API_BASE = '/api/sync';

const CODE_WORDS = [
  'KOALA', 'QUOKKA', 'MOCHI', 'BERRY', 'KITTY',
  'WOMBAT', 'SUNNY', 'STARRY', 'PUDDING', 'MINTY',
  'PEACH', 'CLOUD', 'DAISY', 'HONEY', 'LUCKY'
];

export function generateSyncCode() {
  const word = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
  const num = String(1000 + Math.floor(Math.random() * 9000));
  return `${word}-${num}`;
}

export function normalizeSyncCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
}

export function isValidSyncCode(code) {
  return /^[A-Z]{3,10}-\d{4}$/.test(code);
}

/**
 * Push a profile to the cloud sync endpoint.
 * Returns { ok: boolean, status: 'synced' | 'offline' | 'error', message?: string }
 */
export async function pushProfileToCloud(profile) {
  if (!profile || !profile.syncCode) {
    return { ok: false, status: 'offline', message: 'No sync code set' };
  }
  const code = normalizeSyncCode(profile.syncCode);
  if (!isValidSyncCode(code)) {
    return { ok: false, status: 'error', message: 'Invalid sync code format' };
  }

  profile.updatedAt = Date.now();

  try {
    const res = await fetch(`${SYNC_API_BASE}/${encodeURIComponent(code)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile })
    });

    if (res.status === 404 || res.status === 405 || res.status === 501) {
      return {
        ok: false,
        status: 'offline',
        message: 'Local preview mode — cloud sync activates once deployed!'
      };
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, status: 'error', message: errText || `Sync failed (${res.status})` };
    }

    return { ok: true, status: 'synced' };
  } catch {
    return { ok: false, status: 'offline', message: 'Offline — saved locally on this device' };
  }
}

/**
 * Pull a profile from the cloud sync endpoint by code.
 * Returns { ok: boolean, profile?: object, status: 'synced' | 'not_found' | 'offline' | 'error', message?: string }
 */
export async function pullProfileFromCloud(rawCode) {
  const code = normalizeSyncCode(rawCode);
  if (!isValidSyncCode(code)) {
    return { ok: false, status: 'error', message: 'Use a code like KOALA-4829' };
  }

  try {
    const res = await fetch(`${SYNC_API_BASE}/${encodeURIComponent(code)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.status === 404) {
      // Distinguish between "code not found in API" vs "static server has no /api route"
      if (contentType.includes('application/json')) {
        return { ok: false, status: 'not_found', message: `No profile found for ${code}` };
      }
      return {
        ok: false,
        status: 'offline',
        message: 'Local preview mode — deploy to Cloudflare Pages to enable cloud sync!'
      };
    }

    if (!res.ok) {
      return { ok: false, status: 'error', message: `Sync error (${res.status})` };
    }

    const data = await res.json();
    if (!data || !data.profile || !data.profile.name) {
      return { ok: false, status: 'error', message: 'Unexpected data from cloud' };
    }

    return { ok: true, status: 'synced', profile: data.profile };
  } catch {
    return { ok: false, status: 'offline', message: 'Could not reach sync server' };
  }
}
