import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, RefreshCw, RotateCcw, CheckCircle2,
  ExternalLink, Clock, Zap, Wrench, ChevronDown, ChevronUp, Rss, Code2, Search,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import DriftRepairForm from "./components/DriftRepairForm";
import { CPDetailItem } from "./components/CPForm";
import { useCPTheme } from "./useCPTheme";
import { normalizeIntelRow } from "./cpIntelligenceUtils";
import { inferFailureType, FAILURE_HINTS, formatDriftTitle } from "./cpSourceUtils";

const stopBubble = (e) => e.stopPropagation();

function DriftCard({
  record,
  expanded,
  repairing,
  onToggle,
  onRepair,
}) {
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const date = record.created_at
    ? new Date(record.created_at).toLocaleString()
    : "—";
  const failureType = inferFailureType(record);
  const isRss = failureType === "rss" || failureType === "fetch";

  return (
    <div
      style={{
        ...cardStyle({ overflow: "hidden", padding: 0 }),
        border: repairing
          ? `1px solid ${cp.accent}55`
          : `1px solid ${cp.danger}33`,
        background: repairing ? `${cp.accent}08` : `${cp.danger}08`,
      }}
    >
      <div
        style={{
          padding: "18px 24px",
          display: "flex",
          alignItems: "flex-start",
          gap: 16,
          cursor: repairing ? "default" : "pointer",
        }}
        onClick={repairing ? undefined : onToggle}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: `${cp.danger}18`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <AlertTriangle size={18} color={cp.danger} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: cp.text }}>
              {record.institution_id}
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                background: `${cp.danger}18`,
                color: cp.danger,
                padding: "2px 9px",
                borderRadius: 20,
                textTransform: "uppercase",
              }}
            >
              DRIFT
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: cp.textMuted,
                background: cp.bgElevated,
                padding: "2px 9px",
                borderRadius: 20,
              }}
            >
              {record.sync_status}
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: cp.warning,
                background: `${cp.warning}18`,
                padding: "2px 9px",
                borderRadius: 20,
              }}
            >
              {failureType}
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              color: cp.textSecondary,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {formatDriftTitle(record)}
          </div>
          <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 6 }}>
            {FAILURE_HINTS[failureType]}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <Clock size={11} color={cp.textMuted} />
            <span style={{ fontSize: 11, color: cp.textMuted }}>{date}</span>
            {record.id != null && (
              <span style={{ fontSize: 10, color: cp.textMuted }}>· ID {record.id}</span>
            )}
            {record.trace_id && (
              <span style={{ fontSize: 10, color: cp.textMuted }}>· trace {String(record.trace_id).slice(0, 8)}…</span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }} onMouseDown={stopBubble} onClick={stopBubble}>
          <button
            type="button"
            onClick={() => onRepair()}
            style={{
              ...btnGhost(),
              borderColor: repairing ? cp.accent : cp.cardBorder,
              color: repairing ? cp.accent : cp.text,
            }}
          >
            <Wrench size={14} />
            {repairing ? "Close" : "Repair"}
          </button>
          {!repairing && (
            expanded ? <ChevronUp size={16} color={cp.textMuted} /> : <ChevronDown size={16} color={cp.textMuted} />
          )}
        </div>
      </div>

      {expanded && !repairing && (
        <div
          style={{ padding: "0 24px 20px", borderTop: `1px solid ${cp.cardBorder}` }}
          onMouseDown={stopBubble}
          onClick={stopBubble}
        >
          <div className="cp-detail-grid" style={{ marginTop: 16 }}>
            <CPDetailItem label="Record ID" value={record.id != null ? String(record.id) : "—"} />
            <CPDetailItem label="Trace ID" value={record.trace_id || "—"} />
            <CPDetailItem label="Sync status" value={record.sync_status || "—"} />
            <CPDetailItem label="Domain" value={record.domain || "—"} />
            <CPDetailItem label="Raw date" value={record.raw_date || "—"} />
            <CPDetailItem label="Failure type" value={failureType} />
            <CPDetailItem label="Source URL" value={record.source_url || "—"} span={2} />
            {record.raw_content_preview && (
              <CPDetailItem label="Content preview" value={record.raw_content_preview} span={2} />
            )}
          </div>
          {record.source_url && (
            <a
              href={record.source_url}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                marginTop: 14,
                fontSize: 12,
                color: cp.accent,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <ExternalLink size={13} /> Open source URL
            </a>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button type="button" onClick={() => onRepair()} style={btnGhost()}>
              {isRss ? <Rss size={14} /> : <Code2 size={14} />}
              Open repair form
            </button>
          </div>
        </div>
      )}

      {repairing && (
        <div
          style={{ padding: "0 16px 20px", borderTop: `1px solid ${cp.cardBorder}` }}
          onMouseDown={stopBubble}
          onClick={stopBubble}
        >
          <DriftRepairForm
            institutionId={record.institution_id}
            record={record}
            onSaved={(msg, type) => onRepair(msg, type)}
            onCancel={() => onRepair()}
          />
        </div>
      )}
    </div>
  );
}

export default function CPDrift() {
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost, btnPrimary } = useCPTheme();
  const [drift, setDrift] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const [working, setWorking] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [repairId, setRepairId] = useState(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(100);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch drift records and failed syncs from intelligence buffer
      const [driftRes, failedRes] = await Promise.all([
        cpService.listBufferEntries({ drift_detected: true, page_size: limit }).catch(() => ({ data: { data: [] } })),
        cpService.listBufferEntries({ sync_status: "FAILED", page_size: limit }).catch(() => ({ data: { data: [] } }))
      ]);

      const driftRecords = (driftRes.data.data || []).map(normalizeIntelRow);
      const errorRecords = (failedRes.data.data || []).map(normalizeIntelRow);

      // Merge and remove duplicates by ID
      const merged = [...driftRecords];
      const driftIds = new Set(driftRecords.map((r) => r.id));

      errorRecords.forEach((r) => {
        if (!driftIds.has(r.id)) {
          merged.push(r);
        }
      });

      // Sort by date descending
      merged.sort((a, b) => {
        const da = a.created_at ? new Date(a.created_at) : 0;
        const db = b.created_at ? new Date(b.created_at) : 0;
        return db - da;
      });

      setDrift(merged);
    } catch (err) {
      showToast(err?.response?.data?.detail || "Failed to load drift records", "error");
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const handleRetryAll = async () => {
    setWorking(true);
    try {
      const res = await cpService.retryDrift();
      showToast(`${res.data.records_queued} records queued for retry`);
      setRepairId(null);
      load();
    } catch (err) {
      showToast(err?.response?.data?.detail || "Retry failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const handleForceSync = async () => {
    setWorking(true);
    try {
      const res = await cpService.forceSync();
      showToast(`${res.data.records_reset} failed records reset to PENDING`);
      load();
    } catch (err) {
      showToast(err?.response?.data?.detail || "Force sync failed", "error");
    } finally {
      setWorking(false);
    }
  };

  const handleRepairToggle = (record) => {
    const key = record.id ?? record.institution_id;
    if (repairId === key) {
      setRepairId(null);
      return;
    }
    setRepairId(key);
    setExpandedId(null);
  };

  const handleRepairSaved = (msg, type = "success") => {
    if (typeof msg === "string") {
      showToast(msg, type);
      if (type !== "error") {
        setRepairId(null);
        load();
      }
    }
  };

  const filtered = drift.filter((d) => {
    const matchesFilter = filter === "all" || d.sync_status === filter;
    if (!matchesFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.institution_id?.toLowerCase().includes(q) ||
      d.raw_title?.toLowerCase().includes(q) ||
      d.source_url?.toLowerCase().includes(q)
    );
  });

  const statusCounts = drift.reduce((acc, d) => {
    acc[d.sync_status] = (acc[d.sync_status] || 0) + 1;
    return acc;
  }, {});

  const byInstitution = useMemo(() => {
    const map = {};
    drift.forEach((d) => {
      map[d.institution_id] = (map[d.institution_id] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [drift]);

  return (
    <CPLayout>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 9999,
            background: toast.type === "error" ? cp.danger : cp.success,
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
            maxWidth: 420,
          }}
        >
          {toast.msg}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: cp.text, margin: 0 }}>Drift Inbox</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
            {drift.length} extraction failures — expand a record for details or click Repair to fix the source inline
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={load} style={btnGhost()}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" onClick={() => navigate("/controlplane/sources")} style={btnGhost()}>
            <Wrench size={14} /> Source Manager
          </button>
          <button type="button" onClick={handleForceSync} disabled={working} style={btnGhost()}>
            <Zap size={14} color={cp.warning} /> Force Sync
          </button>
          <button
            type="button"
            onClick={handleRetryAll}
            disabled={working || drift.length === 0}
            style={{
              ...btnPrimary(working || drift.length === 0),
              background: drift.length > 0 ? `linear-gradient(90deg, ${cp.danger}, #dc2626)` : undefined,
              color: drift.length > 0 ? "#fff" : undefined,
            }}
          >
            <RotateCcw size={14} /> Retry All ({drift.length})
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total Drift", value: drift.length, color: cp.danger },
          { label: "PENDING", value: statusCounts.PENDING || 0, color: cp.warning },
          { label: "FAILED", value: statusCounts.FAILED || 0, color: cp.danger },
          { label: "Institutions", value: byInstitution.length, color: cp.accent },
        ].map(({ label, value, color }) => (
          <div key={label} style={cardStyle({ padding: "18px 22px", border: `1px solid ${color}40` })}>
            <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 12, color: cp.textMuted, marginTop: 4, fontWeight: 600 }}>{label}</div>
          </div>
        ))}
      </div>

      {byInstitution.length > 0 && (
        <div style={{ ...cardStyle({ padding: 20, marginBottom: 24 }) }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: cp.text, marginBottom: 12 }}>
            Affected institutions
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {byInstitution.map(([id, count]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  const first = drift.find((d) => d.institution_id === id);
                  if (first) setRepairId(first.id ?? id);
                }}
                style={{
                  ...btnGhost(),
                  fontSize: 11,
                  padding: "6px 12px",
                }}
              >
                {id} <span style={{ color: cp.danger, marginLeft: 4 }}>({count})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["all", "PENDING", "FAILED", "SYNCED"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              style={{
                padding: "8px 16px",
                borderRadius: 9,
                background: filter === f ? `${cp.danger}18` : cp.bgElevated,
                border: `1px solid ${filter === f ? `${cp.danger}44` : cp.cardBorder}`,
                color: filter === f ? cp.danger : cp.textMuted,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {f === "all" ? `All (${drift.length})` : `${f} (${statusCounts[f] || 0})`}
            </button>
          ))}
        </div>

        <div style={{ ...cardStyle({ flex: 1, minWidth: 220, display: "flex", alignItems: "center", gap: 10, padding: "8px 14px" }) }}>
          <Search size={15} color={cp.textMuted} />
          <input
            className="cp-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search records in inbox..."
            style={{ fontSize: 13, width: "100%", fontFamily: "inherit", border: "none", background: "transparent" }}
          />
        </div>

        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="cp-control"
          style={{ width: "auto", padding: "8px 14px", borderRadius: 9, fontSize: 12 }}
        >
          {[50, 100, 200, 500].map((l) => (
            <option key={l} value={l}>
              Fetch limit: {l}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 200, gap: 10, color: cp.accent }}>
          <RefreshCw size={18} style={{ animation: "spin 1s linear infinite" }} />
          Loading drift records…
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ ...cardStyle({ padding: 60, textAlign: "center" }) }}>
          <CheckCircle2 size={52} color={cp.success} style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: cp.success }}>No drift detected</div>
          <div style={{ fontSize: 13, color: cp.textMuted, marginTop: 6 }}>All sources are extracting cleanly</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((record, i) => {
            const key = record.id ?? `${record.institution_id}-${i}`;
            return (
              <DriftCard
                key={key}
                record={record}
                expanded={expandedId === key}
                repairing={repairId === (record.id ?? record.institution_id)}
                onToggle={() => setExpandedId(expandedId === key ? null : key)}
                onRepair={(msg, type) => {
                  if (msg !== undefined) handleRepairSaved(msg, type);
                  else handleRepairToggle(record);
                }}
              />
            );
          })}
        </div>
      )}
    </CPLayout>
  );
}
