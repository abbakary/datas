import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, RefreshCw, ExternalLink, ChevronLeft, ChevronRight, Eye,
  AlertTriangle, CheckCircle2, ArrowRight,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";

const PAGE_SIZE = 15;

const SYNC_META = {
  SYNCED:  { color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  PENDING: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  FAILED:  { color: "#ef4444", bg: "rgba(239,68,68,0.12)"  },
};

function RecordRow({ record, onView }) {
  const { cp } = useCPTheme();
  const meta = SYNC_META[record.sync_status] || SYNC_META.PENDING;
  const date = record.created_at ? new Date(record.created_at).toLocaleString() : "—";
  const ok = record.extraction_ok !== false;

  return (
    <tr
      style={{ borderBottom: `1px solid ${cp.cardBorder}`, cursor: "pointer" }}
      onClick={() => onView(record)}
      onMouseEnter={(e) => { e.currentTarget.style.background = cp.rowHover; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      <td style={{ padding: "12px 16px" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: cp.text }}>{record.institution_id}</span>
      </td>
      <td style={{ padding: "12px 16px", maxWidth: 320 }}>
        <span style={{ fontSize: 12, color: ok ? cp.textSecondary : cp.danger, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {record.raw_title || "—"}
        </span>
      </td>
      <td style={{ padding: "12px 16px" }}>
        <span style={{ fontSize: 10, fontWeight: 700, background: meta.bg, color: meta.color, padding: "3px 10px", borderRadius: 20, textTransform: "uppercase" }}>
          {record.sync_status}
        </span>
      </td>
      <td style={{ padding: "12px 16px" }}>
        {ok ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: cp.success, background: `${cp.success}18`, padding: "3px 9px", borderRadius: 20 }}>
            <CheckCircle2 size={9} /> OK
          </span>
        ) : (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, color: cp.danger, background: `${cp.danger}18`, padding: "3px 9px", borderRadius: 20 }}>
            <AlertTriangle size={9} /> Error
          </span>
        )}
      </td>
      <td style={{ padding: "12px 16px" }}>
        <span style={{ fontSize: 11, color: cp.textMuted }}>{date}</span>
      </td>
      <td style={{ padding: "12px 16px" }}>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onView(record); }}
          style={{ width: 30, height: 30, borderRadius: 8, background: cp.accentDim, border: `1px solid ${cp.cardBorder}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: cp.accent }}
        >
          <Eye size={13} />
        </button>
      </td>
    </tr>
  );
}

export default function CPIntelligence() {
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(100);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page_size: limit };
      let res;
      
      if (tab === "synced") {
        res = await cpService.listBufferEntries({ ...params, sync_status: "SYNCED" });
      } else if (tab === "pending") {
        res = await cpService.listBufferEntries({ ...params, sync_status: "PENDING" });
      } else {
        // drift tab
        res = await cpService.listBufferEntries({ ...params, drift_detected: true });
      }
      
      setRecords(res.data.data || []);
      setPage(1);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [tab, limit]);

  useEffect(() => { load(); }, [load]);

  const filtered = records.filter((r) =>
    r.institution_id?.toLowerCase().includes(search.toLowerCase()) ||
    r.raw_title?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <CPLayout>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: cp.text, margin: 0 }}>Intelligence Explorer</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
            Quick sync-status view — for full scraped content use{" "}
            <button type="button" onClick={() => navigate("/controlplane/extractions")} style={{ background: "none", border: "none", color: cp.accent, fontWeight: 700, cursor: "pointer", padding: 0, fontSize: 13 }}>
              Extracted Feed <ArrowRight size={12} style={{ verticalAlign: "middle" }} />
            </button>
          </p>
        </div>
        <button type="button" onClick={load} style={btnGhost()}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        {[
          { key: "pending", label: "Pending" },
          { key: "synced", label: "Synced" },
          { key: "drift", label: "Drift" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            style={{
              padding: "9px 20px",
              borderRadius: 10,
              background: tab === t.key ? cp.accentDim : cp.bgElevated,
              border: `1px solid ${tab === t.key ? cp.accent : cp.cardBorder}`,
              color: tab === t.key ? cp.accent : cp.textMuted,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
        <div style={{ ...cardStyle({ flex: 1, minWidth: 220, display: "flex", alignItems: "center", gap: 10, padding: "9px 14px" }) }}>
          <Search size={15} color={cp.textMuted} />
          <input
            className="cp-search-input"
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search institution or title..."
            style={{ fontSize: 13, width: "100%", fontFamily: "inherit" }}
          />
        </div>
        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="cp-control"
          style={{ width: "auto", padding: "9px 14px" }}
        >
          {[50, 100, 200, 500].map((l) => <option key={l} value={l}>Limit: {l}</option>)}
        </select>
      </div>

      <div style={{ ...cardStyle({ overflow: "hidden" }) }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: cp.bgElevated, borderBottom: `1px solid ${cp.cardBorder}` }}>
              {["Institution", "Title", "Status", "Extraction", "Stored", ""].map((h) => (
                <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: 48, textAlign: "center", color: cp.accent }}>
                  <RefreshCw size={18} style={{ animation: "spin 1s linear infinite", display: "inline" }} />
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 48, textAlign: "center", color: cp.textMuted }}>No records found</td>
              </tr>
            ) : (
              paged.map((r, i) => (
                <RecordRow
                  key={r.id || i}
                  record={r}
                  onView={(rec) => navigate(`/controlplane/intelligence/${rec.id}`)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20 }}>
          <span style={{ fontSize: 12, color: cp.textMuted }}>Page {page} of {totalPages}</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} style={btnGhost()}><ChevronLeft size={14} /></button>
            <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} style={btnGhost()}><ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </CPLayout>
  );
}
