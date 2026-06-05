/** Default map view — continental Africa */
export const AFRICA_CENTER = [-2.5, 22];
export const AFRICA_ZOOM = 4;
export const AFRICA_BOUNDS = [
  [-35, -18],
  [38, 52],
];

export const TILE_LAYERS = {
  street: {
    id: "street",
    label: "Map",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  satellite: {
    id: "satellite",
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri",
  },
};

export const CATEGORY_KEYS = ["projects", "funds", "trade"];

export const CATEGORY_CONFIG = {
  projects: {
    key: "projects",
    label: "Projects",
    plural: "Projects",
    color: "#0ea5e9",
    detailPath: (id) => `/public/imap/projects/${id}`,
    fullDetailPath: (id) => `/public/project/${id}`,
  },
  funds: {
    key: "funds",
    label: "Funds",
    plural: "Funds",
    color: "#16a34a",
    detailPath: (id) => `/public/imap/funds/${id}`,
    fullDetailPath: (id) => `/public/funds/${id}`,
  },
  trade: {
    key: "trade",
    label: "Trade",
    plural: "Trade",
    color: "#ea580c",
    detailPath: (id) => `/public/imap/trade/${id}`,
    fullDetailPath: (id) => `/public/trade/${id}`,
  },
};

export const AFRICAN_REGIONS = [
  "All Regions",
  "North Africa",
  "West Africa",
  "East Africa",
  "Central Africa",
  "Southern Africa",
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "title", label: "Name A–Z" },
];
