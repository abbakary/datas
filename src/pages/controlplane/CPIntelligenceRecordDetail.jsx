import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, Edit2, Trash2, ExternalLink, Calendar,
  Database, Shield, AlertTriangle, CheckCircle2, Brain, TrendingUp,
  MapPin, Building2, DollarSign, Clock, Globe, Hash, FileText
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";

function DetailSection({ title, icon: Icon, children, cp }) {
  return (
    <div style={{
      background: cp.card,
      border: `1px solid ${cp.cardBorder}`,
      borderRadius: 16,
      padding: 24,
      marginBottom: 20
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 20,
        paddingBottom: 12,
        borderBottom: `2px solid ${cp.cardBorder}`
      }}>
        <Icon size={20} color={cp.accent} />
        <h2 style={{ fontSize: 16, fontWeight: 800, color: cp.text, margin: 0 }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function DetailRow({ label, value, icon: Icon, cp, multiline = false }) {
  if (value === undefined || value === null) return null;
  
  return (
    <div style={{
      display: "flex",
      alignItems: multiline ? "flex-start" : "center",
      gap: 12,
      padding: "12px 0",
      borderBottom: `1px solid ${cp.cardBorder}22`
    }}>
      {Icon && <Icon size={16} color={cp.textMuted} style={{ flexShrink: 0, marginTop: multiline ? 2 : 0 }} />}
      <div style={{ flex: 1, display: "flex", flexDirection: multiline ? "column" : "row", gap: multiline ? 6 : 12 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, minWidth: multiline ? "auto" : 180 }}>
          {label}
        </span>
        <span style={{
          fontSize: 13,
          color: cp.text,
          fontWeight: 600,
          wordBreak: "break-word",
          flex: 1
        }}>
          {value}
        </span>
      </div>
    </div>
  );
}

function JSONDisplay({ data, cp }) {
  if (!data) return <span style={{ fontSize: 12, color: cp.textMuted }}>No data</span>;
  
  let parsed;
  try {
    parsed = typeof data === "string" ? JSON.parse(data) : data;
  } catch {
    return <pre style={{ fontSize: 11, color: cp.textMuted, margin: 0 }}>{String(data)}</pre>;
  }

  if (Array.isArray(parsed)) {
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {parsed.map((item, i) => (
          <span key={i} style={{
            fontSize: 11,
            fontWeight: 600,
            background: cp.accentDim,
            color: cp.accent,
            padding: "4px 12px",
            borderRadius: 20,
            border: `1px solid ${cp.accent}33`
          }}>
            {typeof item === "object" ? JSON.stringify(item) : String(item)}
          </span>
        ))}
      </div>
    );
  }

  return (
    <pre style={{
      fontSize: 11,
      color: cp.textSecondary,
      background: cp.bgElevated,
      padding: 12,
      borderRadius: 8,
      overflow: "auto",
      maxHeight: 200,
      margin: 0
    }}>
      {JSON.stringify(parsed, null, 2)}
    </pre>
  );
}

export default function CPIntelligenceRecordDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost } = useCPTheme();

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRecord = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await cpService.getRecord(id);
      setRecord(res.data);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load record");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchRecord(); }, [fetchRecord]);

  const handleDelete = async () => {
    if (!confirm(`Delete record #${id}?`)) return;
    try {
      await cpService.deleteRecord(id);
      alert("Record deleted");
      navigate("/controlplane/intelligence-records");
    } catch (err) {
      alert("Failed to delete: " + (err.response?.data?.detail || err.message));
    }
  };

  if (loading) {
    return (
      <CPLayout>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
          <RefreshCw size={32} color={cp.accent} style={{ animation: "cp-spin 1s linear infinite" }} />
        </div>
      </CPLayout>
    );
  }

  if (error || !record) {
    return (
      <CPLayout>
        <div style={{ ...cardStyle({ padding: 40, textAlign: "center" }) }}>
          <p style={{ fontSize: 14, color: cp.danger, marginBottom: 20 }}>{error || "Record not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/controlplane/intelligence-records")}
            style={btnGhost()}
          >
            <ArrowLeft size={14} /> Back to Records
          </button>
        </div>
      </CPLayout>
    );
  }

  const createdDate = record.created_at ? new Date(record.created_at).toLocaleString() : "—";
  const updatedDate = record.updated_at ? new Date(record.updated_at).toLocaleString() : "—";
  const aiClassifiedDate = record.ai_classified_at ? new Date(record.ai_classified_at).toLocaleString() : "Not classified yet";

  return (
    <CPLayout>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <button
            type="button"
            onClick={() => navigate("/controlplane/intelligence-records")}
            style={{
              ...btnGhost(),
              marginBottom: 12
            }}
          >
            <ArrowLeft size={14} /> Back to Records
          </button>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>
            Intelligence Record #{record.id}
          </h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "6px 0 0" }}>
            {record.institution_id} · {record.domain}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={fetchRecord} style={btnGhost()}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => navigate(`/controlplane/intelligence-records/${id}/edit`)}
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
              gap: 8
            }}
          >
            <Edit2 size={14} /> Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: `${cp.danger}18`,
              border: `1px solid ${cp.danger}33`,
              color: cp.danger,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {/* Status Bar */}
      <div style={{
        ...cardStyle({ padding: 16, marginBottom: 20, background: cp.accentDim, border: `1px solid ${cp.accent}33` })
      }}>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted }}>SYNC STATUS:</span>
            <span style={{
              fontSize: 12,
              fontWeight: 800,
              color: record.sync_status === "SYNCED" ? cp.success : record.sync_status === "FAILED" ? cp.danger : cp.warning
            }}>
              {record.sync_status}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted }}>DRIFT:</span>
            {record.drift_detected ? (
              <span style={{ fontSize: 12, fontWeight: 800, color: cp.warning }}>⚠ Detected</span>
            ) : (
              <span style={{ fontSize: 12, fontWeight: 800, color: cp.success }}>✓ None</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted }}>AI CONFIDENCE:</span>
            <span style={{ fontSize: 12, fontWeight: 800, color: cp.accent }}>
              {record.ai_confidence_score ? `${(record.ai_confidence_score * 100).toFixed(1)}%` : "N/A"}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(450px, 1fr))", gap: 20 }}>
        {/* Basic Information */}
        <DetailSection title="Basic Information" icon={Database} cp={cp}>
          <DetailRow label="Record ID" value={record.id} icon={Hash} cp={cp} />
          <DetailRow label="Trace ID" value={record.trace_id} icon={Shield} cp={cp} />
          <DetailRow label="Institution ID" value={record.institution_id} icon={Building2} cp={cp} />
          <DetailRow label="Domain" value={record.domain} icon={Globe} cp={cp} />
          <DetailRow label="Source URL" value={
            record.source_url ? (
              <a href={record.source_url} target="_blank" rel="noreferrer" style={{ color: cp.accent, textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}>
                {record.source_url.substring(0, 60)}... <ExternalLink size={12} />
              </a>
            ) : "—"
          } icon={ExternalLink} cp={cp} multiline />
        </DetailSection>

        {/* Timestamps */}
        <DetailSection title="Timestamps" icon={Calendar} cp={cp}>
          <DetailRow label="Created At" value={createdDate} icon={Clock} cp={cp} />
          <DetailRow label="Updated At" value={updatedDate} icon={Clock} cp={cp} />
          <DetailRow label="AI Classified At" value={aiClassifiedDate} icon={Brain} cp={cp} />
        </DetailSection>
      </div>

      {/* Raw Content */}
      <DetailSection title="Extracted Content" icon={FileText} cp={cp}>
        <DetailRow label="Title" value={record.raw_title || "—"} cp={cp} multiline />
        <DetailRow label="Date" value={record.raw_date || "—"} cp={cp} />
        <div style={{ marginTop: 16 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            Full Content
          </span>
          <div style={{
            background: cp.bgElevated,
            border: `1px solid ${cp.cardBorder}`,
            borderRadius: 12,
            padding: 20,
            maxHeight: 400,
            overflow: "auto"
          }}>
            {record.raw_content ? (
              <div
                dangerouslySetInnerHTML={{ __html: record.raw_content }}
                style={{ fontSize: 13, lineHeight: 1.7, color: cp.textSecondary }}
              />
            ) : (
              <span style={{ fontSize: 12, color: cp.textMuted }}>No content available</span>
            )}
          </div>
        </div>
      </DetailSection>

      {/* AI Classification Results */}
      <DetailSection title="AI Classification & Analysis" icon={Brain} cp={cp}>
        <div style={{ marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            AI Summary
          </span>
          <div style={{
            background: cp.bgElevated,
            border: `1px solid ${cp.cardBorder}`,
            borderRadius: 12,
            padding: 16,
            fontSize: 13,
            lineHeight: 1.6,
            color: cp.textSecondary
          }}>
            {record.ai_summary || <span style={{ color: cp.textMuted }}>No AI summary generated yet</span>}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            <DollarSign size={14} style={{ display: "inline", marginRight: 6 }} />
            Financial Entities
          </span>
          <JSONDisplay data={record.ai_financial_entities} cp={cp} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            <Building2 size={14} style={{ display: "inline", marginRight: 6 }} />
            Organizations
          </span>
          <JSONDisplay data={record.ai_organizations} cp={cp} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            <MapPin size={14} style={{ display: "inline", marginRight: 6 }} />
            Locations
          </span>
          <JSONDisplay data={record.ai_locations} cp={cp} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, display: "block", marginBottom: 8 }}>
            AI Reasoning
          </span>
          <div style={{
            background: cp.bgElevated,
            border: `1px solid ${cp.cardBorder}`,
            borderRadius: 12,
            padding: 16,
            fontSize: 12,
            lineHeight: 1.6,
            color: cp.textSecondary,
            fontFamily: "monospace"
          }}>
            {record.ai_reasoning || <span style={{ color: cp.textMuted }}>No reasoning data</span>}
          </div>
        </div>

        <DetailRow
          label="Confidence Score"
          value={record.ai_confidence_score ? `${(record.ai_confidence_score * 100).toFixed(2)}%` : "N/A"}
          icon={TrendingUp}
          cp={cp}
        />
      </DetailSection>
    </CPLayout>
  );
}
