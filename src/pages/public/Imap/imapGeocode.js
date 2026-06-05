/** Approximate centroids for African countries / regions (for map markers when API has no lat/lng). */

const COUNTRY_COORDS = {
  Tanzania: [-6.369, 34.888],
  Kenya: [-0.023, 37.906],
  Nigeria: [9.082, 8.6753],
  Egypt: [26.82, 30.8025],
  "South Africa": [-30.559, 22.9375],
  Ghana: [7.9465, -1.0232],
  Rwanda: [-1.9403, 29.8739],
  Ethiopia: [9.145, 40.4897],
  Morocco: [31.7917, -7.0926],
  Senegal: [14.4974, -14.4524],
  Mali: [17.5707, -3.9962],
  Mozambique: [-18.6657, 35.5296],
  Tunisia: [33.8869, 9.5375],
  Uganda: [1.3733, 32.2903],
  Cameroon: [7.3697, 12.3547],
  "Côte d'Ivoire": [7.54, -5.5471],
  "Ivory Coast": [7.54, -5.5471],
  Zambia: [-13.1339, 27.8493],
  Zimbabwe: [-19.0154, 29.1549],
  Angola: [-11.2027, 17.8739],
  DRC: [-4.0383, 21.7587],
  "Democratic Republic of the Congo": [-4.0383, 21.7587],
  Algeria: [28.0339, 1.6596],
  Sudan: [12.8628, 30.2176],
  Botswana: [-22.3285, 24.6849],
  Namibia: [-22.9576, 18.4904],
  Mauritius: [-20.3484, 57.5522],
  Madagascar: [-18.7669, 46.8691],
};

const REGION_COORDS = {
  "East Africa": [-1.5, 35],
  "West Africa": [10, -5],
  "North Africa": [28, 10],
  "Southern Africa": [-25, 25],
  "Central Africa": [0, 20],
};

function hashJitter(id, scale = 0.35) {
  const str = String(id ?? "");
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) % 1000;
  return [(h % 100) / 100 - 0.5, ((h * 7) % 100) / 100 - 0.5].map((v) => v * scale);
}

export function resolveCoordinates(record) {
  const lat = record?.latitude ?? record?.lat;
  const lng = record?.longitude ?? record?.lng ?? record?.lon;
  if (lat != null && lng != null) {
    return { lat: Number(lat), lng: Number(lng) };
  }

  const country = (record?.country || "").trim();
  const region = (record?.region || "").trim();
  const base =
    (country && COUNTRY_COORDS[country]) ||
    (region && REGION_COORDS[region]) ||
    [-2.5, 22];

  const [jLat, jLng] = hashJitter(record?.id);
  return { lat: base[0] + jLat, lng: base[1] + jLng };
}

export function isWithinBounds(lat, lng, bounds) {
  if (!bounds) return true;
  const [[south, west], [north, east]] = bounds;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}
