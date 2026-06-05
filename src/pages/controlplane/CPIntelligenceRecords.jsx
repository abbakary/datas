import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search, RefreshCw, Eye, ChevronLeft, ChevronRight, Plus,
  Edit2, Trash2, Filter, Database, CheckCircle2, AlertTriangle,
  XCircle, Clock, Brain, TrendingUp, Calendar, MapPin, Building2
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";

const PAGE_SIZE = 20;

const SYNC_STATUS_COLORS = {
  SYNCED: { color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  PENDING: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  FAILED: { color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
};

function StatusBadge({ status, cp }) {
  const meta = SYNC_STATUS_COLORS[status] || SYNC_STATUS_COLORS.PENDING;
  return (
    <span style={{
      fontSize: 10,
      fontWeight: 700,
      background: meta.bg,
      color: meta.color,
      padding: "4px 12px",
      borderRadius: 20,
      textTransform: "uppercase",
      display: "inline-block"
    }}>
      {status}
    </span>
  );
}

function ConfidenceBadge({ score, cp }) {
  if (!score) return <span style={{ fontSize: 11, color: cp.textMuted }}>—</span>;
  const color = score >= 0.8 ? cp.success : score >= 0.5 ? cp.warning : cp.danger;
  return (
    <span style={{
      fontSize: 11,
      fontWeight: 700,
      color,
      background: `${color}18`,
      padding: "3px 10px",
      borderRadius: 20
    }}>
      {(score * 100).toFixed(0)}%
    </span>
  );
}

function RecordRow({ record, onView, onEdit, onDelete, cp }) {
  const date = record.created_at ? new Date(record.created_at).toLocaleDateString() : "—";
  const hasAI = !!record.ai_classified_at;

  return (
    <tr
      style={{
        borderBottom: `1px solid ${cp.cardBorder}`,
        cursor: "pointer",
        transition: "background 0.15s"
      }}
      onClick={() => onView(record)}
      onMouseEnter={(e) => { e.currentTarget.style.background = cp.rowHover; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      <td style={{ padding: "14px 16px", fontSize: 11, color: cp.textMuted, fontWeight: 600 }}>
        #{record.id}
      </td>
      <td style={{ padding: "14px 16px" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: cp.text }}>
          {record.institution_id}
        </span>
      </td>
      <td style={{ padding: "14px 16px", maxWidth: 300 }}>
        <span style={{
          fontSize: 12,
          color: cp.textSecondary,
          display: "block",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}>
          {record.raw_title || "—"}
        </span>
      </td>
      <td style={{ padding: "14px 16px" }}>
        <span style={{
          fontSize: 10,
          fontWeight: 700,
          background: cp.accentDim,
          color: cp.accent,
          padding: "3px 10px",
          borderRadius: 20
        }}>
          {record.domain}
        </span>
      </td>
      <td style={{ padding: "14px 16px" }}>
        <StatusBadge status={record.sync_status} cp={cp} />
      </td>
      <td style={{ padding: "14px 16px", textAlign: "center" }}>
        {hasAI ? (
          <CheckCircle2 size={16} color={cp.success} />
        ) : (
          <Clock size={16} color={cp.textMuted} />
        )}
      </td>
      <td style={{ padding: "14px 16px" }}>
        <ConfidenceBadge score={record.ai_confidence_score} cp={cp} />
      </td>
      <td style={{ padding: "14px 16px" }}>
        {record.drift_detected ? (
          <AlertTriangle size={14} color={cp.warning} />
        ) : (
          <span style={{ fontSize: 11, color: cp.textMuted }}>—</span>
        )}
      </td>
      <td style={{ padding: "14px 16px", fontSize: 11, color: cp.textMuted }}>
        {date}
      </td>
      <td style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onView(record); }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: cp.accentDim,
              border: `1px solid ${cp.cardBorder}`,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: cp.accent
            }}
            title="View Details"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit(record); }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: cp.bgElevated,
              border: `1px solid ${cp.cardBorder}`,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: cp.text
            }}
            title="Edit Record"
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(record); }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: `${cp.danger}18`,
              border: `1px solid ${cp.danger}33`,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: cp.danger
            }}
            title="Delete Record"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function CPIntelligenceRecords() {
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({ total: 0, synced: 0, pending: 0, failed: 0, aiClassified: 0, drift: 0 });

  const institutionFilter = searchParams.get("institution") || "";
  const syncFilter = searchParams.get("sync") || "";
  const driftFilter = searchParams.get("drift") === "true";

  const loadStats = useCallback(async () => {
    try {
      const res = await cpService.stats();
      const sources = res.data.sources || [];
      const totals = sources.reduce((acc, s) => ({
        total: acc.total + (s.total || 0),
        synced: acc.synced + (s.synced || 0),
        pending: acc.pending + (s.pending || 0),
        failed: acc.failed + (s.failed || 0),
        aiClassified: acc.aiClassified + (s.ai_classified || 0),
        drift: acc.drift + (s.drifted || 0),
      }), { total: 0, synced: 0, pending: 0, failed: 0, aiClassified: 0, drift: 0 });
      setStats(totals);
    } catch (err) {
      console.error("Failed to load stats", err);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
      if (institutionFilter) params.institution_id = institutionFilter;
      if (syncFilter) params.sync_status = syncFilter;
      if (driftFilter) params.drift_only = true;

      const res = await cpService.listRecords(params);
      setRecords(res.data.records || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error("Failed to load records", err);
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, institutionFilter, syncFilter, driftFilter]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadRecords(); }, [loadRecords]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
    setPage(1);
  };

  const handleDelete = async (record) => {
    if (!confirm(`Delete record #${record.id} from ${record.institution_id}?`)) return;
    try {
      await cpService.deleteRecord(record.id);
      alert("Record deleted");
      loadRecords();
      loadStats();
    } catch (err) {
      alert("Failed to delete: " + (err.response?.data?.detail || err.message));
    }
  };

  const filtered = records.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.institution_id?.toLowerCase().includes(q) ||
      r.raw_title?.toLowerCase().includes(q) ||
      r.trace_id?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <CPLayout>
      <style>{`
        .ir-action-btn { transition: all 0.2s; }
        .ir-action-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
      `}</style>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
            <Database size={28} color={cp.accent} />
            Intelligence Records
          </h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "6px 0 0", maxWidth: 680 }}>
            Full management of intelligence_records table with AI classification data, entities, and sync status
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => { loadStats(); loadRecords(); }}
            style={{ ...btnGhost(), className: "ir-action-btn" }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => navigate("/controlplane/intelligence-records/new")}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: cp.accent,
              border: "none",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              className: "ir-action-btn"
            }}
          >
            <Plus size={16} /> Add Record
          </button>
        </div>
      </div>

      {/* Stats Cards - Single Horizontal Row with reduced height */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(6, 1fr)", 
        gap: 14, 
        marginBottom: 28 
      }}>
        {[
          { label: "Total Records", value: stats.total, color: cp.accent, icon: Database },
          { label: "Synced", value: stats.synced, color: cp.success, icon: CheckCircle2 },
          { label: "Pending", value: stats.pending, color: cp.warning, icon: Clock },
          { label: "Failed", value: stats.failed, color: cp.danger, icon: XCircle },
          { label: "AI Classified", value: stats.aiClassified, color: "#8b5cf6", icon: Brain },
          { label: "Drift Detected", value: stats.drift, color: cp.warning, icon: AlertTriangle },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} style={{ 
            ...cardStyle({ 
              padding: "12px 16px", 
              border: `1px solid ${color}40`,
            })}}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Icon size={16} color={color} />
              <span style={{ fontSize: 10, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                {label}
              </span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color, lineHeight: 1.2 }}>{value.toLocaleString()}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20, alignItems: "center" }}>
        <Filter size={14} color={cp.textMuted} />
        <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase" }}>Filters:</span>

        {["", "PENDING", "SYNCED", "FAILED"].map((s) => (
          <button
            key={s || "all"}
            type="button"
            onClick={() => setFilter("sync", s)}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              border: `1px solid ${syncFilter === s ? cp.accent : cp.cardBorder}`,
              background: syncFilter === s ? cp.accentDim : cp.bgElevated,
              color: syncFilter === s ? cp.accent : cp.textMuted,
            }}
          >
            {s || "All Status"}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setFilter("drift", driftFilter ? "" : "true")}
          style={{
            padding: "8px 16px",
            borderRadius: 9,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            border: `1px solid ${driftFilter ? cp.warning : cp.cardBorder}`,
            background: driftFilter ? `${cp.warning}18` : cp.bgElevated,
            color: driftFilter ? cp.warning : cp.textMuted,
          }}
        >
          {driftFilter ? "✓ Drift Only" : "Drift Filter"}
        </button>

        <div style={{ ...cardStyle({ flex: 1, minWidth: 240, display: "flex", alignItems: "center", gap: 8, padding: "8px 14px" }) }}>
          <Search size={14} color={cp.textMuted} />
          <input
            className="cp-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search institution, title, trace_id..."
            style={{ fontSize: 13, width: "100%", fontFamily: "inherit", border: "none", background: "transparent", outline: "none" }}
          />
        </div>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle({ overflow: "hidden" }) }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1200 }}>
            <thead>
              <tr style={{ background: cp.bgElevated, borderBottom: `2px solid ${cp.cardBorder}` }}>
                {["ID", "Institution", "Title", "Domain", "Sync", "AI", "Confidence", "Drift", "Created", "Actions"].map((h) => (
                  <th key={h} style={{
                    padding: "14px 16px",
                    textAlign: "left",
                    fontSize: 11,
                    fontWeight: 800,
                    color: cp.textMuted,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em"
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} style={{ padding: 48, textAlign: "center", color: cp.accent }}>
                    <RefreshCw size={20} style={{ animation: "cp-spin 1s linear infinite" }} />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: 48, textAlign: "center", color: cp.textMuted }}>
                    No records found
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <RecordRow
                    key={r.id}
                    record={r}
                    onView={(rec) => navigate(`/controlplane/intelligence-records/${rec.id}`)}
                    onEdit={(rec) => navigate(`/controlplane/intelligence-records/${rec.id}/edit`)}
                    onDelete={handleDelete}
                    cp={cp}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 24 }}>
          <span style={{ fontSize: 12, color: cp.textMuted }}>
            Page {page} of {totalPages} · {total} total records
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              style={btnGhost()}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              style={btnGhost()}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </CPLayout>
  );
}