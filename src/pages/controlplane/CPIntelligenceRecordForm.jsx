import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Save, RefreshCw, Database, Brain, FileText,
  Globe, Shield, Building2, AlertTriangle, CheckCircle2
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";

const DOMAINS = [
  "Budget Data", "Trade Data", "Fund Data",
  "Private Sector Data", "Government Data", "Grants & Aid Data"
];

const SYNC_STATUSES = ["PENDING", "SYNCED", "FAILED"];

function FormSection({ title, icon: Icon, children, cp }) {
  return (
    <div style={{
      background: cp.card,
      border: `1px solid ${cp.cardBorder}`,
      borderRadius: 16,
      padding: 28,
      marginBottom: 24
    }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 24,
        paddingBottom: 16,
        borderBottom: `2px solid ${cp.cardBorder}`
      }}>
        <Icon size={20} color={cp.accent} />
        <h2 style={{ fontSize: 16, fontWeight: 800, color: cp.text, margin: 0 }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function FormField({ label, required, children, cp, hint }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{
        fontSize: 12,
        fontWeight: 700,
        color: cp.textMuted,
        display: "block",
        marginBottom: 8,
        textTransform: "uppercase",
        letterSpacing: "0.05em"
      }}>
        {label}
        {required && <span style={{ color: cp.danger, marginLeft: 4 }}>*</span>}
      </label>
      {children}
      {hint && (
        <span style={{ fontSize: 11, color: cp.textMuted, display: "block", marginTop: 5 }}>
          {hint}
        </span>
      )}
    </div>
  );
}

const inputStyle = (cp, extra = {}) => ({
  width: "100%",
  padding: "12px 16px",
  borderRadius: 10,
  border: `1px solid ${cp.cardBorder}`,
  background: cp.bgElevated,
  color: cp.text,
  fontSize: 13,
  fontWeight: 500,
  outline: "none",
  fontFamily: "inherit",
  boxSizing: "border-box",
  ...extra
});

export default function CPIntelligenceRecordForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    trace_id: "",
    institution_id: "",
    source_url: "",
    domain: "Budget Data",
    raw_title: "",
    raw_date: "",
    raw_content: "",
    drift_detected: false,
    sync_status: "PENDING",
    ai_summary: "",
    ai_financial_entities: "",
    ai_organizations: "",
    ai_locations: "",
    ai_confidence_score: "",
    ai_reasoning: "",
  });

  const fetchRecord = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await cpService.getRecord(id);
      const r = res.data;
      setForm({
        trace_id: r.trace_id || "",
        institution_id: r.institution_id || "",
        source_url: r.source_url || "",
        domain: r.domain || "Budget Data",
        raw_title: r.raw_title || "",
        raw_date: r.raw_date || "",
        raw_content: r.raw_content || "",
        drift_detected: !!r.drift_detected,
        sync_status: r.sync_status || "PENDING",
        ai_summary: r.ai_summary || "",
        ai_financial_entities: r.ai_financial_entities || "",
        ai_organizations: r.ai_organizations || "",
        ai_locations: r.ai_locations || "",
        ai_confidence_score: r.ai_confidence_score ?? "",
        ai_reasoning: r.ai_reasoning || "",
      });
    } catch (err) {
      setToast({ type: "error", text: err?.response?.data?.detail || "Failed to load record" });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { if (isEdit) fetchRecord(); }, [fetchRecord, isEdit]);

  const set = (key) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.trace_id || !form.institution_id || !form.source_url) {
      setToast({ type: "error", text: "Trace ID, Institution ID and Source URL are required" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        ai_confidence_score: form.ai_confidence_score === "" ? null : parseFloat(form.ai_confidence_score),
        drift_detected: form.drift_detected,
      };

      if (isEdit) {
        await cpService.updateRecord(id, payload);
        setToast({ type: "success", text: "Record updated successfully" });
        setTimeout(() => navigate(`/controlplane/intelligence-records/${id}`), 1200);
      } else {
        const res = await cpService.createRecord(payload);
        setToast({ type: "success", text: "Record created successfully" });
        setTimeout(() => navigate(`/controlplane/intelligence-records/${res.data.id || ""}`), 1200);
      }
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : Array.isArray(detail) ? detail[0]?.msg : "Save failed";
      setToast({ type: "error", text: msg });
    } finally {
      setSaving(false);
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

  return (
    <CPLayout>
      <form onSubmit={handleSave}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28, gap: 16, flexWrap: "wrap" }}>
          <div>
            <button
              type="button"
              onClick={() => navigate(isEdit ? `/controlplane/intelligence-records/${id}` : "/controlplane/intelligence-records")}
              style={{ ...btnGhost(), marginBottom: 12 }}
            >
              <ArrowLeft size={14} /> {isEdit ? "Back to Record" : "Back to Records"}
            </button>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>
              {isEdit ? `Edit Record #${id}` : "New Intelligence Record"}
            </h1>
            <p style={{ fontSize: 13, color: cp.textMuted, margin: "6px 0 0" }}>
              {isEdit ? "Modify the intelligence record details below" : "Create a new intelligence record with full metadata"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={() => navigate(isEdit ? `/controlplane/intelligence-records/${id}` : "/controlplane/intelligence-records")}
              style={btnGhost()}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: "12px 24px",
                borderRadius: 10,
                background: saving ? cp.textMuted : cp.accent,
                border: "none",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: saving ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8
              }}
            >
              {saving ? <RefreshCw size={16} style={{ animation: "cp-spin 1s linear infinite" }} /> : <Save size={16} />}
              {saving ? "Saving..." : "Save Record"}
            </button>
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div style={{
            ...cardStyle({
              padding: "14px 20px",
              marginBottom: 24,
              border: `1px solid ${toast.type === "success" ? cp.success : cp.danger}55`,
              background: toast.type === "success" ? `${cp.success}12` : `${cp.danger}12`,
              display: "flex",
              alignItems: "center",
              gap: 10
            })
          }}>
            {toast.type === "success"
              ? <CheckCircle2 size={18} color={cp.success} />
              : <AlertTriangle size={18} color={cp.danger} />}
            <span style={{ fontSize: 13, fontWeight: 600, color: toast.type === "success" ? cp.success : cp.danger }}>
              {toast.text}
            </span>
          </div>
        )}

        {/* Core Identity */}
        <FormSection title="Core Identity" icon={Database} cp={cp}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            <FormField label="Trace ID" required cp={cp} hint="Unique trace identifier (UUID format)">
              <input
                value={form.trace_id}
                onChange={set("trace_id")}
                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                style={inputStyle(cp)}
              />
            </FormField>
            <FormField label="Institution ID" required cp={cp} hint="Source institution code (e.g. DAILY_NEWS_TZ)">
              <input
                value={form.institution_id}
                onChange={set("institution_id")}
                placeholder="e.g. DAILY_NEWS_TZ"
                style={inputStyle(cp)}
              />
            </FormField>
            <FormField label="Domain" required cp={cp}>
              <select value={form.domain} onChange={set("domain")} style={inputStyle(cp)}>
                {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
            <FormField label="Sync Status" cp={cp}>
              <select value={form.sync_status} onChange={set("sync_status")} style={inputStyle(cp)}>
                {SYNC_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>

          <FormField label="Source URL" required cp={cp} hint="Full URL of the original source">
            <input
              type="url"
              value={form.source_url}
              onChange={set("source_url")}
              placeholder="https://example.gov/article/123"
              style={inputStyle(cp)}
            />
          </FormField>

          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: cp.bgElevated, borderRadius: 10, border: `1px solid ${cp.cardBorder}` }}>
            <input
              type="checkbox"
              id="drift_check"
              checked={form.drift_detected}
              onChange={set("drift_detected")}
              style={{ width: 18, height: 18, cursor: "pointer" }}
            />
            <label htmlFor="drift_check" style={{ fontSize: 13, fontWeight: 600, color: cp.text, cursor: "pointer" }}>
              Drift Detected
              <span style={{ fontSize: 11, color: cp.textMuted, display: "block", fontWeight: 500 }}>
                Mark this record as having drift from expected content
              </span>
            </label>
          </div>
        </FormSection>

        {/* Raw Extracted Content */}
        <FormSection title="Raw Extracted Content" icon={FileText} cp={cp}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
            <FormField label="Raw Title" cp={cp}>
              <input
                value={form.raw_title}
                onChange={set("raw_title")}
                placeholder="Article or content title"
                style={inputStyle(cp)}
              />
            </FormField>
            <FormField label="Raw Date" cp={cp} hint="Publication date from source">
              <input
                value={form.raw_date}
                onChange={set("raw_date")}
                placeholder="e.g. 2024-01-15 or January 15, 2024"
                style={inputStyle(cp)}
              />
            </FormField>
          </div>

          <FormField label="Full Text Content" cp={cp} hint="Raw extracted HTML or text content">
            <textarea
              value={form.raw_content}
              onChange={set("raw_content")}
              rows={10}
              placeholder="Full extracted content..."
              style={{ ...inputStyle(cp), resize: "vertical", lineHeight: 1.6 }}
            />
          </FormField>
        </FormSection>

        {/* AI Classification */}
        <FormSection title="AI Classification Data" icon={Brain} cp={cp}>
          <FormField label="AI Summary" cp={cp} hint="AI-generated summary of the content">
            <textarea
              value={form.ai_summary}
              onChange={set("ai_summary")}
              rows={5}
              placeholder="AI-generated summary..."
              style={{ ...inputStyle(cp), resize: "vertical", lineHeight: 1.6 }}
            />
          </FormField>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
            <FormField label="Financial Entities (JSON)" cp={cp} hint='Array of financial entities, e.g. ["World Bank", "IMF"]'>
              <textarea
                value={form.ai_financial_entities}
                onChange={set("ai_financial_entities")}
                rows={4}
                placeholder='["entity1", "entity2"]'
                style={{ ...inputStyle(cp, { fontFamily: "monospace", fontSize: 12 }), resize: "vertical" }}
              />
            </FormField>
            <FormField label="Organizations (JSON)" cp={cp} hint='Array of detected organizations'>
              <textarea
                value={form.ai_organizations}
                onChange={set("ai_organizations")}
                rows={4}
                placeholder='["org1", "org2"]'
                style={{ ...inputStyle(cp, { fontFamily: "monospace", fontSize: 12 }), resize: "vertical" }}
              />
            </FormField>
            <FormField label="Locations (JSON)" cp={cp} hint='Array of mentioned locations'>
              <textarea
                value={form.ai_locations}
                onChange={set("ai_locations")}
                rows={4}
                placeholder='["Tanzania", "Nairobi"]'
                style={{ ...inputStyle(cp, { fontFamily: "monospace", fontSize: 12 }), resize: "vertical" }}
              />
            </FormField>
            <FormField label="Confidence Score" cp={cp} hint="AI classification confidence (0.0 - 1.0)">
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={form.ai_confidence_score}
                onChange={set("ai_confidence_score")}
                placeholder="e.g. 0.87"
                style={inputStyle(cp)}
              />
            </FormField>
          </div>

          <FormField label="AI Reasoning" cp={cp} hint="Explanation of AI classification decisions">
            <textarea
              value={form.ai_reasoning}
              onChange={set("ai_reasoning")}
              rows={6}
              placeholder="AI reasoning and classification logic..."
              style={{ ...inputStyle(cp, { fontFamily: "monospace", fontSize: 12 }), resize: "vertical", lineHeight: 1.6 }}
            />
          </FormField>
        </FormSection>

        {/* Save Footer */}
        <div style={{
          ...cardStyle({
            padding: "20px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 12,
            background: cp.bgElevated,
            border: `1px solid ${cp.cardBorder}`
          })
        }}>
          <button
            type="button"
            onClick={() => navigate(isEdit ? `/controlplane/intelligence-records/${id}` : "/controlplane/intelligence-records")}
            style={btnGhost()}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: "12px 28px",
              borderRadius: 10,
              background: saving ? cp.textMuted : cp.accent,
              border: "none",
              color: "#fff",
              fontSize: 14,
              fontWeight: 700,
              cursor: saving ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            {saving ? <RefreshCw size={16} style={{ animation: "cp-spin 1s linear infinite" }} /> : <Save size={16} />}
            {saving ? "Saving..." : isEdit ? "Update Record" : "Create Record"}
          </button>
        </div>
      </form>
    </CPLayout>
  );
}
