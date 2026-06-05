/** Shared source form validation for Control Plane */

export const SOURCE_DOMAINS = [
  "Budget Data",
  "Trade Data",
  "Fund Data",
  "Private Sector Data",
  "Government Data",
  "Grants & Aid Data",
];

export const SOURCE_STATUSES = ["active", "degraded", "halted", "offline"];

export const EMPTY_SOURCE_FORM = {
  institution_id: "",
  url: "",
  rss_url: "",
  domain: "",
  status: "active",
  selectors: {
    article_container: "",
    title: "",
    publish_date: "",
    content_body: "",
  },
};

export function validateSourceForm(form) {
  const e = {};
  if (!form.institution_id?.trim()) e.institution_id = "Required";
  if (!form.url?.trim()) e.url = "Required";
  if (!form.domain) e.domain = "Required";
  if (!form.status) e.status = "Required";
  const needsCSS = !form.rss_url?.trim();
  if (needsCSS) {
    if (!form.selectors?.article_container?.trim()) e.article_container = "Required when no RSS URL";
    if (!form.selectors?.title?.trim()) e.title = "Required when no RSS URL";
    if (!form.selectors?.publish_date?.trim()) e.publish_date = "Required when no RSS URL";
    if (!form.selectors?.content_body?.trim()) e.content_body = "Required when no RSS URL";
  }
  return e;
}

export function sourceToPayload(form) {
  return {
    institution_id: form.institution_id,
    url: form.url,
    rss_url: form.rss_url || null,
    domain: form.domain,
    status: form.status,
    selectors: {
      article_container: form.selectors.article_container || "div",
      title: form.selectors.title || "h1",
      publish_date: form.selectors.publish_date || ".date",
      content_body: form.selectors.content_body || "p",
    },
  };
}

export function inferFailureType(record) {
  const title = (record?.raw_title || "").toUpperCase();
  if (title.includes("FETCH_ERROR")) return "fetch";
  if (title.includes("SELECTOR") || title.includes("PUBLISH_DATE")) return "selector";
  if (title.includes("404") || title.includes("NOT FOUND")) return "rss";
  return "unknown";
}

export const FAILURE_HINTS = {
  fetch: "Network or DNS failure — verify URL is reachable, then retry.",
  rss: "RSS feed may be dead — update RSS URL or switch to CSS scraping.",
  selector: "CSS selector mismatch — update selectors to match the live page layout.",
  unknown: "Extraction failed — review source config and retry.",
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
    "Retry the institution or individual record after saving.",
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
    "Retry record or institution to re-process queued items.",
  ],
};

export function formatDriftTitle(record) {
  const t = record?.raw_title || "";
  if (!t || t === "__FETCH_ERROR__") return "Fetch / extraction error";
  return t.length > 120 ? `${t.slice(0, 120)}…` : t;
}
