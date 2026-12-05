/**
 * Lightweight in-memory Stale-While-Revalidate cache keyed by restaurantId + endpoint.
 * Makes switching between app tabs instant (0ms loading skeleton) while keeping data fresh.
 */

const store = new Map();
const inflight = new Map();

export function getCached(restaurantId, key) {
  if (!restaurantId) return null;
  return store.get(`${restaurantId}:${key}`) ?? null;
}

export function setCached(restaurantId, key, data) {
  if (!restaurantId) return;
  store.set(`${restaurantId}:${key}`, data);
}

export function clearRestaurantCache(restaurantId) {
  if (!restaurantId) {
    store.clear();
    return;
  }
  const prefix = `${restaurantId}:`;
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) store.delete(k);
  }
}

export async function fetchWithCache(restaurantId, key, url, options = {}) {
  if (inflight.has(`${restaurantId}:${key}`)) {
    return inflight.get(`${restaurantId}:${key}`);
  }

  const promise = (async () => {
    const res = await fetch(url, { cache: 'no-store', ...options });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    if (restaurantId) {
      setCached(restaurantId, key, json);
    }
    return json;
  })().finally(() => {
    inflight.delete(`${restaurantId}:${key}`);
  });

  inflight.set(`${restaurantId}:${key}`, promise);
  return promise;
}

const PREFETCH_ENDPOINTS = [
  ['dashboard', '/api/dashboard'],
  ['invoices:', '/api/invoices'],
  ['inventory', '/api/inventory'],
  ['approvals:pending', '/api/approvals?status=pending'],
  ['suppliers', '/api/suppliers'],
  ['purchase-orders', '/api/purchase-orders'],
  ['activity', '/api/activity'],
  ['settings', '/api/settings'],
];

/**
 * Warms all 8 tab datasets in the background so tab switches render immediately.
 */
export function prefetchAllTabs(restaurantId) {
  if (!restaurantId || typeof window === 'undefined') return;
  for (const [key, url] of PREFETCH_ENDPOINTS) {
    if (!getCached(restaurantId, key)) {
      fetchWithCache(restaurantId, key, url).catch(() => {});
    }
  }
}
