/**
 * Extracted Feed — view scraped rows from intelligence_buffer (success vs fetch errors).
 */
import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  RefreshCw, Search, Eye, ExternalLink, ChevronLeft, ChevronRight,
  CheckCircle2, XCircle, AlertTriangle, Filter, Database,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { CPDetailItem } from "./components/CPForm";
import { useCPTheme } from "./useCPTheme";
import {
  normalizeIntelRow,
  buildSummaryFromStats,
  filterIntelRows,
} from "./cpIntelligenceUtils";

const PAGE_SIZE = 20;

function ExtractionBadge({ ok }) {
  const { cp } = useCPTheme();
  if (ok) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: cp.success, background: `${cp.success}18`, padding: "3px 10px", borderRadius: 20 }}>
        <CheckCircle2 size={10} /> Extracted
      </span>
    );
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: cp.danger, background: `${cp.danger}18`, padding: "3px 10px", borderRadius: 20 }}>
      <XCircle size={10} /> Fetch error
    </span>
  );
}

function SourceSummaryCard({ source, active, onClick }) {
  const { cp, cardStyle } = useCPTheme();
  const rate = source.success_rate ?? 0;
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...cardStyle({
          padding: "16px 18px",
          textAlign: "left",
          cursor: "pointer",
          width: "100%",
          border: active ? `2px solid ${cp.accent}` : `1px solid ${cp.cardBorder}`,
          background: active ? cp.accentDim : cp.card,
        }),
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 800, color: cp.text, marginBottom: 8 }}>
        {source.institution_id}
      </div>
      <div style={{ display: "flex", gap: 12, fontSize: 11, color: cp.textMuted, flexWrap: "wrap" }}>
        <span style={{ color: cp.success }}>{source.success_count} OK</span>
        <span style={{ color: cp.danger }}>{source.error_count} errors</span>
        <span>{source.total} total</span>
      </div>
      <div style={{ marginTop: 10, height: 4, borderRadius: 2, background: cp.bgElevated, overflow: "hidden" }}>
        <div style={{ width: `${rate}%`, height: "100%", background: rate > 50 ? cp.success : cp.warning, borderRadius: 2 }} />
      </div>
      <div style={{ fontSize: 10, color: cp.textMuted, marginTop: 4 }}>{rate}% success rate</div>
    </button>
  );
}

export default function CPExtractedFeed() {
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [summary, setSummary] = useState([]);
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [apiNotice, setApiNotice] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [allRowsCache, setAllRowsCache] = useState([]);

  const institution = searchParams.get("source") || "";
  const extraction = searchParams.get("extraction") || "all";
  const syncFilter = searchParams.get("sync") || "";

  const loadSummary = useCallback(async () => {
    setApiError(null);
    try {
      // Load all intelligence buffer entries to build summary by institution
      // Handle pagination to get all records
      let allEntries = [];
      let page = 1;
      let hasMore = true;
      
      while (hasMore) {
        const res = await cpService.listBufferEntries({ page_size: 100, page });
        const entries = res.data.data || [];
        allEntries = allEntries.concat(entries);
        hasMore = res.data.has_next || false;
        page += 1;
      }
      
      // Debug: log sample entries to understand structure
      if (allEntries.length > 0) {
        console.log('Sample entry:', allEntries[0]);
      }
      
      // Group by institution_id and calculate stats
      const byInst = {};
      allEntries.forEach(e => {
        if (!byInst[e.institution_id]) {
          byInst[e.institution_id] = { success_count: 0, error_count: 0, total: 0 };
        }
        byInst[e.institution_id].total += 1;
        
        // Check if extraction was successful
        // Success = SYNCED status and no drift detected, or raw_content/raw_title was extracted
        const isExtracted = e.raw_content || e.raw_title;
        const isSynced = e.sync_status === "SYNCED" || e.sync_status === "synced";
        const isSuccess = isExtracted && isSynced;
        
        if (isSuccess) {
          byInst[e.institution_id].success_count += 1;
        } else {
          byInst[e.institution_id].error_count += 1;
        }
      });
      
      // Convert to array and calculate success rates
      const summary = Object.entries(byInst).map(([inst_id, counts]) => ({
        institution_id: inst_id,
        success_count: counts.success_count,
        error_count: counts.error_count,
        total: counts.total,
        success_rate: counts.total > 0 ? Math.round((counts.success_count / counts.total) * 100) : 0,
      }));
      
      setSummary(summary);
      setApiNotice(null);
    } catch (err) {
      setSummary([]);
      const errorMsg = typeof err?.response?.data?.detail === 'string' 
        ? err.response.data.detail 
        : "Could not load data from Control Plane API";
      setApiError(errorMsg);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const params = {
        page_size: PAGE_SIZE,
        page: page,
      };
      if (institution) params.institution_id = institution;
      if (extraction === "error") params.sync_status = "FAILED";
      else if (extraction === "success") params.sync_status = "SYNCED";
      if (syncFilter) params.sync_status = syncFilter;

      const res = await cpService.listBufferEntries(params);
      const rows = (res.data.data || []).map(normalizeIntelRow);
      setRecords(rows);
      setTotal(res.data.total ?? rows.length);
      setAllRowsCache([]);
      setApiNotice(null);
    } catch (err) {
      // Fallback: try to load all from buffer and filter client-side
      try {
        const fallbackRes = await cpService.listBufferEntries({ page_size: 100 });
        const all = filterIntelRows((fallbackRes.data.data || []).map(normalizeIntelRow), {
          institution,
          extraction,
          syncFilter,
        });
        setAllRowsCache(all);
        setTotal(all.length);
        setRecords(all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
        setApiNotice(
          `Showing ${all.length} record(s) from buffer. Pagination happening client-side.`
        );
      } catch (inner) {
        setRecords([]);
        setTotal(0);
        const errorMsg = typeof inner?.response?.data?.detail === 'string' 
          ? inner.response.data.detail 
          : "Failed to load records";
        setApiError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  }, [page, institution, extraction, syncFilter]);

  useEffect(() => { loadSummary(); }, [loadSummary]);
  useEffect(() => { loadRecords(); }, [loadRecords]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
    setPage(1);
  };

  const filtered = records.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.institution_id?.toLowerCase().includes(q) ||
      r.raw_title?.toLowerCase().includes(q) ||
      r.source_url?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const totals = summary.reduce(
    (acc, s) => ({
      ok: acc.ok + (s.success_count || 0),
      err: acc.err + (s.error_count || 0),
      all: acc.all + (s.total || 0),
    }),
    { ok: 0, err: 0, all: 0 }
  );

  return (
    <CPLayout>
      <style>{`
        .cp-extracted-html p { margin: 0 0 0.75em; }
        .cp-extracted-html img { max-width: 100%; height: auto; }
      `}</style>

      {apiError && (
        <div style={{ ...cardStyle({ padding: 14, marginBottom: 16, border: `1px solid ${cp.danger}55`, background: `${cp.danger}12` }) }}>
          <span style={{ fontSize: 13, color: cp.danger, fontWeight: 600 }}>{apiError}</span>
        </div>
      )}
      {apiNotice && !apiError && (
        <div style={{ ...cardStyle({ padding: 14, marginBottom: 16, border: `1px solid ${cp.warning}55`, background: `${cp.warning}12` }) }}>
          <span style={{ fontSize: 12, color: cp.textSecondary, lineHeight: 1.5 }}>{apiNotice}</span>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: cp.text, margin: 0 }}>Extracted Feed</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0", maxWidth: 640, lineHeight: 1.5 }}>
            Live view of what the RSS worker stored in <code style={{ fontSize: 12 }}>intelligence_buffer</code>.
            Green rows are real articles (e.g. DAILY_NEWS_TZ); red rows are fetch failures (__FETCH_ERROR__).
          </p>
        </div>
        <button type="button" onClick={() => { loadSummary(); loadRecords(); }} style={btnGhost()}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Total in DB", value: totals.all, color: cp.accent },
          { label: "Successful extractions", value: totals.ok, color: cp.success },
          { label: "Fetch / RSS errors", value: totals.err, color: cp.danger },
          { label: "Sources tracked", value: summary.length, color: cp.warning },
        ].map(({ label, value, color }) => (
          <div key={label} style={cardStyle({ padding: "16px 20px", border: `1px solid ${color}40` })}>
            <div style={{ fontSize: 26, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 4, fontWeight: 600 }}>{label}</div>
          </div>
        ))}
      </div>

      {summary.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: cp.text, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <Database size={16} color={cp.accent} />
            Per-source extraction results
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
            <button
              type="button"
              onClick={() => setFilter("source", "")}
              style={{
                ...cardStyle({
                  padding: "14px 16px",
                  cursor: "pointer",
                  textAlign: "left",
                  border: !institution ? `2px solid ${cp.accent}` : undefined,
                }),
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: cp.text }}>All sources</div>
              <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 4 }}>{totals.all} records</div>
            </button>
            {summary.map((s) => (
              <SourceSummaryCard
                key={s.institution_id}
                source={s}
                active={institution === s.institution_id}
                onClick={() => setFilter("source", s.institution_id)}
              />
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16, alignItems: "center" }}>
        <Filter size={14} color={cp.textMuted} />
        {[
          { value: "all", label: "All rows" },
          { value: "success", label: "Extracted OK" },
          { value: "error", label: "Fetch errors" },
        ].map(({ value, label }) => {
          const active = extraction === value;
          return (
          <button
            key={value}
            type="button"
            onClick={() => setFilter("extraction", value === "all" ? "" : value)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              border: `1px solid ${active ? cp.accent : cp.cardBorder}`,
              background: active ? cp.accentDim : cp.bgElevated,
              color: active ? cp.accent : cp.textMuted,
            }}
          >
            {label}
          </button>
          );
        })}
        {["", "PENDING", "SYNCED", "FAILED"].map((s) => (
          <button
            key={s || "any-sync"}
            type="button"
            onClick={() => setFilter("sync", s)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              border: `1px solid ${syncFilter === s ? cp.warning : cp.cardBorder}`,
              background: syncFilter === s ? `${cp.warning}18` : cp.bgElevated,
              color: syncFilter === s ? cp.warning : cp.textMuted,
            }}
          >
            {s || "Any sync"}
          </button>
        ))}
        <div style={{ ...cardStyle({ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8, padding: "8px 12px" }) }}>
          <Search size={14} color={cp.textMuted} />
          <input
            className="cp-search-input cp-control"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter current page…"
            style={{ border: "none", background: "transparent", width: "100%", fontSize: 13 }}
          />
        </div>
      </div>

      <div style={{ ...cardStyle({ overflow: "hidden" }) }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: cp.bgElevated, borderBottom: `1px solid ${cp.cardBorder}` }}>
              {["ID", "Institution", "Extraction", "Title", "Article date", "Sync", "Stored", ""].map((h) => (
                <th key={h} style={{ padding: "12px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ padding: 48, textAlign: "center", color: cp.accent }}>
                  <RefreshCw size={18} style={{ animation: "cp-spin 1s linear infinite" }} />
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: 48, textAlign: "center", color: cp.textMuted }}>
                  No records match filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const ok = r.extraction_ok !== false;
                const stored = r.created_at ? new Date(r.created_at).toLocaleString() : "—";
                return (
                  <tr
                    key={r.id}
                    style={{ borderBottom: `1px solid ${cp.cardBorder}`, cursor: "pointer" }}
                    onClick={() => navigate(`/controlplane/extractions/${r.id}`)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = cp.rowHover; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <td style={{ padding: "12px 14px", fontSize: 11, color: cp.textMuted }}>{r.id}</td>
                    <td style={{ padding: "12px 14px", fontSize: 12, fontWeight: 700, color: cp.text }}>{r.institution_id}</td>
                    <td style={{ padding: "12px 14px" }}><ExtractionBadge ok={ok} /></td>
                    <td style={{ padding: "12px 14px", maxWidth: 280 }}>
                      <span style={{ fontSize: 12, color: ok ? cp.textSecondary : cp.danger, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {ok ? r.raw_title : (r.raw_content_preview || r.raw_title || "RSS fetch failed")}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: 11, color: cp.textMuted, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.raw_date || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: 11, fontWeight: 600, color: cp.textMuted }}>{r.sync_status}</td>
                    <td style={{ padding: "12px 14px", fontSize: 11, color: cp.textMuted }}>{stored}</td>
                    <td style={{ padding: "12px 14px" }}>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); navigate(`/controlplane/extractions/${r.id}`); }}
                        style={{ width: 30, height: 30, borderRadius: 8, background: cp.accentDim, border: `1px solid ${cp.cardBorder}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: cp.accent }}
                      >
                        <Eye size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20 }}>
        <span style={{ fontSize: 12, color: cp.textMuted }}>
          Showing {filtered.length} of {total} records · page {page} / {totalPages}
          {institution && ` · source ${institution}`}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btnGhost()}>
            <ChevronLeft size={14} /> Prev
          </button>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={btnGhost()}>
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div style={{ ...cardStyle({ padding: 20, marginTop: 24, border: `1px solid ${cp.warning}44` }) }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <AlertTriangle size={18} color={cp.warning} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 12, color: cp.textSecondary, lineHeight: 1.6 }}>
            <strong style={{ color: cp.text }}>Reading worker logs vs this page</strong>
            <br />
            RSS OK lines (e.g. DAILY_NEWS_TZ with article titles) appear here as <em>Extracted</em> rows with HTML in raw_content.
            RSS ERROR / 404 / SSL failures store <code>__FETCH_ERROR__</code> in raw_title — filter with <em>Fetch errors</em>.
            Fix broken feeds in Source Manager or Drift Inbox, then refresh.
          </div>
        </div>
      </div>
    </CPLayout>
  );
}
