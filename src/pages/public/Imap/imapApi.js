import { PUBLIC_API_BASE as API_BASE } from "../../../utils/publicApiBase";
import { isWithinBounds, resolveCoordinates } from "./imapGeocode";

const PAGE_SIZE = 48;

const getToken = () =>
  localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

function mapSortBy(sortBy) {
  switch (sortBy) {
    case "title":
      return "title";
    case "newest":
      return "created_at";
    default:
      return "created_at";
  }
}

function buildProjectQuery({ search, filters, page }) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));
  params.set("sort_by", mapSortBy(filters.sortBy));
  params.set("sort_order", filters.sortOrder || "desc");

  const q = (search || "").trim();
  if (q) params.set("search", q);
  if (filters.region && filters.region !== "All Regions")
    params.set("region", filters.region);
  if (filters.country?.trim()) params.set("country", filters.country.trim());
  if (filters.type && filters.type !== "All") params.set("type", filters.type);
  if (filters.status && filters.status !== "All")
    params.set("status", filters.status);
  if (filters.category && filters.category !== "All")
    params.set("category_name", filters.category);

  return params.toString();
}

function buildFundQuery({ search, filters, page }) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));
  params.set("sort_by", mapSortBy(filters.sortBy));
  params.set("sort_order", filters.sortOrder || "desc");

  const q = (search || "").trim();
  if (q) params.set("search", q);
  if (filters.region && filters.region !== "All Regions")
    params.set("region", filters.region);
  if (filters.country?.trim()) params.set("country", filters.country.trim());
  if (filters.type && filters.type !== "All") params.set("type", filters.type);
  if (filters.status && filters.status !== "All")
    params.set("status", filters.status);
  if (filters.category && filters.category !== "All Categories")
    params.set("category_name", filters.category);

  return params.toString();
}

function buildTradeQuery({ search, filters, page }) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));
  params.set("sort_by", mapSortBy(filters.sortBy));
  params.set("sort_order", filters.sortOrder || "desc");

  const q = (search || "").trim();
  if (q) params.set("search", q);
  if (filters.region && filters.region !== "All Regions")
    params.set("region", filters.region);
  if (filters.country?.trim()) params.set("country", filters.country.trim());
  if (filters.type && filters.type !== "All") params.set("type", filters.type);
  if (filters.status && filters.status !== "All")
    params.set("status", filters.status);
  if (filters.category && filters.category !== "All Categories")
    params.set("category_name", filters.category);

  return params.toString();
}

async function fetchJson(path) {
  const res = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export function toMapMarker(category, record) {
  const { lat, lng } = resolveCoordinates(record);
  return {
    id: record.id,
    category,
    lat,
    lng,
    title: record.title,
    description: record.description,
    country: record.country,
    region: record.region,
    status: record.status,
    raw: record,
  };
}

function filterByBounds(markers, bounds) {
  if (!bounds) return markers;
  return markers.filter((m) => isWithinBounds(m.lat, m.lng, bounds));
}

/**
 * @param {'projects'|'funds'|'trade'} category
 */
export async function fetchImapCategory(category, { search, filters, bounds, page = 1 }) {
  let qs;
  if (category === "projects") {
    qs = buildProjectQuery({ search, filters, page });
  } else if (category === "funds") {
    qs = buildFundQuery({ search, filters, page });
  } else if (category === "trade") {
    qs = buildTradeQuery({ search, filters, page });
  } else {
    throw new Error(`Unknown category: ${category}`);
  }

  const endpoint =
    category === "projects"
      ? `/public-projects/?${qs}`
      : category === "funds"
        ? `/public-funds/?${qs}`
        : `/public-trade/?${qs}`;

  const json = await fetchJson(endpoint);
  const rows = Array.isArray(json.data) ? json.data : [];
  const markers = rows.map((row) => toMapMarker(category, row));

  return {
    results: filterByBounds(markers, bounds),
    raw: rows,
    total: json.total ?? markers.length,
    totalPages: json.total_pages ?? 1,
    page: json.page ?? page,
  };
}

const ALL_CATEGORIES = ["projects", "funds", "trade"];

/** Fetch projects, funds, and trade in parallel for the overview map */
export async function fetchAllImapCategories({ search, filters, bounds, page = 1 }) {
  const responses = await Promise.all(
    ALL_CATEGORIES.map((category) =>
      fetchImapCategory(category, { search, filters, bounds, page }).catch(() => ({
        results: [],
        total: 0,
        totalPages: 1,
        page: 1,
      }))
    )
  );

  const results = responses.flatMap((r) => r.results);
  const total = responses.reduce((sum, r) => sum + (r.total || 0), 0);

  return {
    results,
    total,
    totalPages: Math.max(...responses.map((r) => r.totalPages || 1)),
    page,
    byCategory: {
      projects: responses[0].results,
      funds: responses[1].results,
      trade: responses[2].results,
    },
  };
}

export async function fetchImapRecord(category, id) {
  const endpoint =
    category === "projects"
      ? `/public-projects/${id}/`
      : category === "funds"
        ? `/public-funds/${id}/`
        : `/public-trade/${id}/`;
  return fetchJson(endpoint);
}
