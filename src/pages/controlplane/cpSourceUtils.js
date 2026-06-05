/** Shared source form constants and validation for Control Plane */

export const SOURCE_DOMAINS = [
  "Budget Data",
  "Trade Data",
  "Fund Data",
  "Private Sector Data",
  "Government Data",
  "Grants & Aid Data",
];

// Backend /sources accepts: active | inactive
export const SOURCE_STATUSES = ["active", "inactive"];

export const EMPTY_SOURCE_FORM = {
  institution_id:        "",
  url:                   "",
  rss_url:               "",
  domain:                "",
  status:                "active",
  sel_article_container: "",
  sel_title:             "",
  sel_publish_date:      "",
  sel_content_body:      "",
};

export function buildSourcePayload(form) {
  return {
    institution_id:        form.institution_id?.trim().toUpperCase() || "",
    url:                   form.url?.trim() || "",
    rss_url:               form.rss_url?.trim() || null,
    domain:                form.domain || "",
    sel_article_container: form.sel_article_container?.trim() || null,
    sel_title:             form.sel_title?.trim() || null,
    sel_publish_date:      form.sel_publish_date?.trim() || null,
    sel_content_body:      form.sel_content_body?.trim() || null,
  };
}

export function buildSourceSavePayload(form) {
  return {
    ...buildSourcePayload(form),
    status: form.status || "active",
  };
}

export function validateSourceForm(form) {
  const e = {};
  if (!form.institution_id?.trim()) e.institution_id = "Required";
  if (!form.url?.trim())            e.url = "Required";
  if (!form.domain)                 e.domain = "Required";
  if (!form.status)                 e.status = "Required";
  const needsCSS = !form.rss_url?.trim();
  if (needsCSS) {
    if (!form.sel_article_container?.trim()) e.sel_article_container = "Required when no RSS URL";
    if (!form.sel_title?.trim())             e.sel_title = "Required when no RSS URL";
    if (!form.sel_publish_date?.trim())      e.sel_publish_date = "Required when no RSS URL";
    if (!form.sel_content_body?.trim())      e.sel_content_body = "Required when no RSS URL";
  }
  return e;
}

export function inferFailureType(record) {
  const title = (record?.raw_title || "").toUpperCase();
  if (title.includes("FETCH_ERROR")) return "fetch";
  if (title.includes("SELECTOR") || title.includes("PUBLISH_DATE")) return "selector";
  if (title.includes("404") || title.includes("NOT FOUND")) return "rss";
  return "unknown";
}

export const FAILURE_HINTS = {
  fetch:    "Network or DNS failure — verify URL is reachable, then retry.",
  rss:      "RSS feed may be dead — update RSS URL or switch to CSS scraping.",
  selector: "CSS selector mismatch — update selectors to match the live page layout.",
  unknown:  "Extraction failed — review source config and retry.",
};

export const REPAIR_STEPS = {
  fetch: [
    "Open the source URL in your browser and confirm the page loads.",
    "If using RSS, paste a working feed URL or clear RSS to use CSS scraping.",
    "Set status to active once connectivity is restored.",
    "Save & repair source, then use Retry record to re-queue this item.",
  ],
  rss: [
    "Validate the RSS feed URL returns XML (not HTML error page).",
    "Update RSS URL or remove it and configure CSS selectors instead.",
    "Save & repair source to persist changes and clear drift flags.",
    "Retry all drift after saving.",
  ],
  selector: [
    "Open the live news page and inspect the article HTML structure.",
    "Update article container, title, date, and body selectors below.",
    "Use Update selectors only for quick fixes, or Save & repair for full sync.",
    "Retry record after saving to re-run extraction.",
  ],
  unknown: [
    "Review the drift record details and raw content preview below.",
    "Compare configured URLs and selectors with the live site.",
    "Save & repair source with corrected configuration.",
    "Retry all drift to re-process queued items.",
  ],
};

export function formatDriftTitle(record) {
  const t = record?.raw_title || "";
  if (!t || t === "__FETCH_ERROR__") return "Fetch / extraction error";
  return t.length > 120 ? `${t.slice(0, 120)}…` : t;
}
