import { secrets } from "base44:runtime";

const PLACE_ID = 'ChIJmV_f1yr_sUARNEf83Ig3aYM';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;

let cache = { data: null, ts: 0 };
const hits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const stamps = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  stamps.push(now);
  hits.set(ip, stamps);
  if (hits.size > 5000) hits.clear();
  return stamps.length > RATE_LIMIT_MAX;
}

export default async function (req) {
  try {
    if (cache.data && Date.now() - cache.ts < CACHE_TTL_MS) {
      return Response.json(cache.data, {
        headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' },
      });
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (isRateLimited(ip)) {
      return Response.json({ error: 'Too many requests' }, { status: 429 });
    }

    const apiKey = secrets.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 503 });
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${PLACE_ID}&fields=name,rating,user_ratings_total,reviews&reviews_sort=newest&key=${apiKey}&language=ro`;

    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const data = await res.json();

    if (data.status !== 'OK') {
      console.error('Google Places status:', data.status);
      return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 502 });
    }

    const { name, rating, user_ratings_total, reviews } = data.result;
    const filteredReviews = (reviews || []).filter((r) => r.text && r.text.trim().length > 0);

    const payload = { name, rating, user_ratings_total, reviews: filteredReviews };
    cache = { data: payload, ts: Date.now() };

    return Response.json(payload, {
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (error) {
    console.error('getGoogleReviews failed:', error.message);
    return Response.json({ error: 'Reviews are temporarily unavailable' }, { status: 500 });
  }
}