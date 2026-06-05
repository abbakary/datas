export function extractApiError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  const detail =
    (typeof data === "string" && data) ||
    data?.detail ||
    data?.message ||
    data?.error ||
    null;

  const code = err?.code;
  const url = err?.config?.baseURL
    ? `${String(err.config.baseURL).replace(/\/$/, "")}${err?.config?.url || ""}`
    : err?.config?.url;

  const parts = [];
  if (status) parts.push(`HTTP ${status}`);
  if (code && !parts.includes(code)) parts.push(code);
  if (detail) parts.push(String(detail));
  if (!detail && err?.message) parts.push(String(err.message));
  if (url) parts.push(`URL: ${url}`);

  return parts.filter(Boolean).join(" • ") || "Request failed.";
}

