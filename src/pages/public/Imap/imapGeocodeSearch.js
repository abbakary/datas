/**
 * Location search via OpenStreetMap Nominatim (Africa-biased viewbox).
 */

const AFRICA_VIEWBOX = "-18,-35,52,38"; // west,south,east,north

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

let lastRequestAt = 0;

async function rateLimit() {
  const now = Date.now();
  const wait = Math.max(0, 1100 - (now - lastRequestAt));
  if (wait > 0) await delay(wait);
  lastRequestAt = Date.now();
}

/**
 * @param {string} query
 * @returns {Promise<Array<{ id: string, label: string, sublabel: string, lat: number, lng: number }>>}
 */
export async function searchLocations(query) {
  const q = (query || "").trim();
  if (q.length < 2) return [];

  await rateLimit();

  const params = new URLSearchParams({
    q,
    format: "json",
    addressdetails: "1",
    limit: "6",
    viewbox: AFRICA_VIEWBOX,
    bounded: "0",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en",
      },
    }
  );

  if (!res.ok) throw new Error("Location search failed");

  const data = await res.json();
  if (!Array.isArray(data)) return [];

  return data.map((item) => ({
    id: String(item.place_id),
    label: item.display_name?.split(",").slice(0, 2).join(",") || item.name,
    sublabel: item.display_name || "",
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
  }));
}
