// -----------------------------------------------------------------------------
// Aussie Broadband cloud client.
//
// There is no public API: this talks to the one the My Aussie customer portal
// uses (the same one Home Assistant's `aussie_broadband` integration relies on
// through pyaussiebb). The session is a cookie obtained by logging in; it is
// kept in memory only and never logged. The password is never written to disk.
// -----------------------------------------------------------------------------

export const AUTH_URL = 'https://myaussie-auth.aussiebroadband.com.au/login';
export const API_URL = 'https://myaussie-api.aussiebroadband.com.au';
const TIMEOUT_MS = 20_000;

// Service types that have no data quota (voice and mobile lines): the usage
// endpoint used here is the broadband one.
const NON_BROADBAND = /mobile|voip|phone|voice|telephon/i;

export class AussieError extends Error {
  constructor(message, { status, code } = {}) {
    super(message);
    this.name = 'AussieError';
    this.status = status;
    // 'credentials' | 'network' | 'api'
    this.code = code ?? 'api';
  }
}

/**
 * Create a client. `fetchImpl` is injectable so the tests never touch the
 * network.
 */
export function createClient({ username, password, fetchImpl = globalThis.fetch } = {}) {
  let cookie = null;

  async function request(url, options = {}) {
    try {
      return await fetchImpl(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      throw new AussieError(`Aussie Broadband is unreachable: ${err.message}`, { code: 'network' });
    }
  }

  async function login() {
    if (!username || !password) {
      throw new AussieError('Username and password are required', { code: 'credentials' });
    }
    const response = await request(AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (response.status === 401 || response.status === 403 || response.status === 400) {
      throw new AussieError('Login refused: check the username and password', {
        status: response.status,
        code: 'credentials',
      });
    }
    if (!response.ok) {
      throw new AussieError(`Login failed (HTTP ${response.status})`, { status: response.status });
    }
    const cookies = response.headers?.getSetCookie?.() ?? [];
    cookie = cookies.map((c) => c.split(';')[0]).join('; ');
    if (!cookie) {
      throw new AussieError('Login did not return a session', { status: response.status });
    }
  }

  // GET with the session; log in first, and once more when the session expired.
  async function get(path) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!cookie) {
        await login();
      }
      const response = await request(`${API_URL}${path}`, {
        headers: { Accept: 'application/json', Cookie: cookie },
      });
      if (response.status === 401 || response.status === 403) {
        cookie = null;
        continue;
      }
      if (!response.ok) {
        throw new AussieError(`Aussie Broadband answered HTTP ${response.status}`, {
          status: response.status,
        });
      }
      return response.json();
    }
    throw new AussieError('Session refused after a new login', { code: 'credentials' });
  }

  return {
    login,

    /** The broadband services of the account: [{ id, name, type, plan }]. */
    async getServices() {
      const body = await get('/services');
      const list = Array.isArray(body) ? body : (body?.data ?? []);
      return list
        .filter((s) => s && s.service_id !== undefined && !NON_BROADBAND.test(s.type ?? ''))
        .map((s) => ({
          id: String(s.service_id),
          name: s.description || s.name || `Service ${s.service_id}`,
          type: s.type ?? '',
          plan: s.plan ?? '',
        }));
    },

    /** Data usage of a service, in the units the portal gives (MB). */
    async getUsage(serviceId) {
      const body = await get(`/broadband/${encodeURIComponent(serviceId)}/usage`);
      return parseUsage(body);
    },
  };
}

const num = (value) => (Number.isFinite(Number(value)) && value !== null ? Number(value) : null);

/** Normalize the usage payload; unlimited plans have no `remaining`. */
export function parseUsage(body = {}) {
  const used = num(body.usedMb);
  const remaining = num(body.remainingMb);
  const total = used !== null && remaining !== null ? used + remaining : null;
  return {
    usedMb: used,
    downloadedMb: num(body.downloadedMb),
    uploadedMb: num(body.uploadedMb),
    remainingMb: remaining,
    daysRemaining: num(body.daysRemaining),
    daysTotal: num(body.daysTotal),
    usedPercent: total ? Math.min(100, Math.round((used / total) * 1000) / 10) : null,
  };
}
