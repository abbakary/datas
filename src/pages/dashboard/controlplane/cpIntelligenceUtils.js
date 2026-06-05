/** Helpers for intelligence / extraction UI */

export function isFetchErrorRow(r) {
  if (!r) return true;
  if (r.extraction_ok === false) return true;
  const title = (r.raw_title || "").trim().toUpperCase();
  if (title === "__FETCH_ERROR__") return true;
  const body = (r.raw_content_preview || r.raw_content || "").toLowerCase();
  return body.includes("rss fetch failed");
}

export function normalizeIntelRow(r) {
  if (!r) return r;
  return {
    ...r,
    extraction_ok: r.extraction_ok !== undefined ? !!r.extraction_ok : !isFetchErrorRow(r),
  };
}

/** Build per-source summary from stats + pending rows (legacy API fallback). */
export function buildSummaryFromStats(statsPayload, pendingRows) {
  const pending = pendingRows.map(normalizeIntelRow);
  const counts = {};
  pending.forEach((r) => {
    const id = r.institution_id;
    if (!counts[id]) counts[id] = { success: 0, error: 0 };
    if (r.extraction_ok) counts[id].success += 1;
    else counts[id].error += 1;
  });

  const perSource = statsPayload?.per_source || [];
  return perSource.map((s) => {
    const c = counts[s.institution_id] || { success: 0, error: 0 };
    const total = Number(s.total) || 0;
    const success = c.success;
    const errors = c.error;
    return {
      institution_id: s.institution_id,
      total,
      success_count: success,
      error_count: errors,
      pending: Number(s.pending) || 0,
      synced: Number(s.synced) || 0,
      drifted: Number(s.drifted) || 0,
      last_seen: s.last_seen,
      success_rate: total ? Math.round((success / total) * 1000) / 10 : 0,
    };
  });
}

export function filterIntelRows(rows, { institution, extraction, syncFilter }) {
  let list = rows.map(normalizeIntelRow);
  if (institution) {
    list = list.filter((r) => r.institution_id === institution);
  }
  if (extraction === "success") {
    list = list.filter((r) => r.extraction_ok);
  } else if (extraction === "error") {
    list = list.filter((r) => !r.extraction_ok);
  }
  if (syncFilter) {
    list = list.filter((r) => r.sync_status === syncFilter);
  }
  return list;
}
