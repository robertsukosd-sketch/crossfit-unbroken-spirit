import { secrets } from "base44:runtime";

const PLACE_ID = 'ChIJmV_f1yr_sUARNEf83Ig3aYM';
const CACHE_TTL_MS = 60 * 60 * 1000; // serve cached reviews for 1 hour
const STALE_FALLBACK_MS = 24 * 60 * 60 * 1000; // keep serving old data for a day
const MIN_FETCH_INTERVAL_MS = 60 * 1000; // at most one upstream call per minute

let cache = { data: null, ts: 0 };
let lastFetchAt = 0;

const JSON_HEADERS = { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' };

function isFresh() {
  return Boolean(cache.data) && Date.now() - cache.ts < CACHE_TTL_MS;
}

function isStale() {
  return Boolean(cache.data) && Date.now() - cache.ts < STALE_FALLBACK_MS;
}

export default async function (req) {
  try {
    if (isFresh()) {
      return Response.json(cache.data, { headers: JSON_HEADERS });
    }

    // The upstream call is bounded globally instead of per caller: no
    // client-supplied header can raise the number of Google API calls.
    const now = Date.now();
    if (now - lastFetchAt < MIN_FETCH_INTERVAL_MS) {
      if (isStale()) {
        return Response.json(cache.data, { headers: { 'Cache-Control': 'public, max-age=60' } });
      }
      return Response.json(
        { error: 'Reviews are temporarily unavailable' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }
    lastFetchAt = now;

    const apiKey = secrets.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 503 });
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}&fields=name,rating,user_ratings_total,reviews&reviews_sort=newest&key=${apiKey}&language=ro`;

    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const data = await res.json();

    if (data.status !== 'OK') {
      console.error('Google Places status:', data.status);
      if (isStale()) {
        return Response.json(cache.data, { headers: { 'Cache-Control': 'public, max-age=60' } });
      }
      return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 502 });
    }

    const { name, rating, user_ratings_total, reviews } = data.result;
    const filteredReviews = (reviews || []).filter((r) => r.text && r.text.trim().length > 0);

    const payload = { name, rating, user_ratings_total, reviews: filteredReviews };
    cache = { data: payload, ts: Date.now() };

    return Response.json(payload, { headers: JSON_HEADERS });
  } catch (error) {
    console.error('getGoogleReviews failed:', error.message);
    if (isStale()) {
      return Response.json(cache.data, { headers: { 'Cache-Control': 'public, max-age=60' } });
    }
    return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 500 });
  }
}