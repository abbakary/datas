/**
 * Full-width drift repair panel — diagnosis, editable config, and actions.
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  X, RefreshCw, Code2, Rss, Wrench, RotateCcw, ExternalLink,
  AlertCircle, ListChecks, Settings2,
} from "lucide-react";
import { cpService } from "../../../utils/controlplaneApi";
import { CPFormField, CPInput, CPSelect, CPDetailItem } from "./CPForm";
import { useCPTheme } from "../useCPTheme";
import {
  SOURCE_DOMAINS,
  SOURCE_STATUSES,
  EMPTY_SOURCE_FORM,
  validateSourceForm,
  inferFailureType,
  FAILURE_HINTS,
  REPAIR_STEPS,
  formatDriftTitle,
} from "../cpSourceUtils";

const stopPanelBubble = (e) => e.stopPropagation();

function Section({ icon: Icon, title, subtitle, children, cp }) {
  return (
    <section
      style={{
        marginBottom: 24,
        padding: 22,
        borderRadius: 12,
        border: `1px solid ${cp.cardBorder}`,
        background: cp.bgElevated,
      }}
      onMouseDown={stopPanelBubble}
      onClick={stopPanelBubble}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 16 }}>
        {Icon && <Icon size={18} color={cp.accent} style={{ flexShrink: 0, marginTop: 2 }} />}
        <div>
          <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: cp.text }}>{title}</h4>
          {subtitle && (
            <p style={{ margin: "4px 0 0", fontSize: 12, color: cp.textMuted, lineHeight: 1.45 }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function DriftRepairForm({
  institutionId,
  record,
  onSaved,
  onCancel,
}) {
  const navigate = useNavigate();
  const { cp, btnGhost, btnPrimary } = useCPTheme();
  const [form, setForm] = useState(EMPTY_SOURCE_FORM);
  const [sourceId, setSourceId] = useState(null); // numeric source id
  const [sourceMeta, setSourceMeta] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const failureType = inferFailureType(record);
  const hint = FAILURE_HINTS[failureType];
  const steps = REPAIR_STEPS[failureType];
  const needsCSS = !form.rss_url?.trim();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // List sources and find by institution_id to get numeric id
        const res = await cpService.listSources({ page_size: 100 });
        const sources = res.data?.data || [];
        const s = sources.find(
          (x) => x.institution_id === institutionId
        );
        if (cancelled) return;
        if (s) {
          setSourceId(s.id);
          setSourceMeta(s);
          setForm({
            institution_id:        s.institution_id,
            url:                   s.url || "",
            rss_url:               s.rss_url || "",
            domain:                s.domain || "",
            status:                s.status || "active",
            sel_article_container: s.sel_article_container || "",
            sel_title:             s.sel_title || "",
            sel_publish_date:      s.sel_publish_date || "",
            sel_content_body:      s.sel_content_body || "",
          });
        } else {
          setSourceId(null);
          setSourceMeta(null);
          setForm({
            ...EMPTY_SOURCE_FORM,
            institution_id: institutionId,
            url: record?.source_url || "",
          });
        }
      } catch {
        if (!cancelled) {
          setSourceMeta(null);
          setForm({
            ...EMPTY_SOURCE_FORM,
            institution_id: institutionId,
            url: record?.source_url || "",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [institutionId, record?.source_url]);

  const setF = (field, val) => setForm((p) => ({ ...p, [field]: val }));
  const setSel = (field, val) =>
    setForm((p) => ({ ...p, [field]: val }));

  // Save updated source config then retry all drift
  const handleRepair = async () => {
    const e = validateSourceForm(form);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!sourceId) {
      onSaved?.("Source not found in registry — add it via Source Manager first", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        url:                   form.url,
        rss_url:               form.rss_url || null,
        domain:                form.domain,
        status:                form.status,
        sel_article_container: form.sel_article_container || null,
        sel_title:             form.sel_title || null,
        sel_publish_date:      form.sel_publish_date || null,
        sel_content_body:      form.sel_content_body || null,
      };
      await cpService.updateSource(sourceId, payload);
      // Queue all drift records back to PENDING
      const retryRes = await cpService.retryDrift();
      onSaved?.(
        `Source updated — ${retryRes.data?.records_queued ?? 0} drift record(s) queued`,
        "success"
      );
    } catch (err) {
      onSaved?.(err?.response?.data?.detail || "Repair failed", "error");
    } finally {
      setSaving(false);
    }
  };

  // Update selectors only then retry drift
  const handleSelectorsOnly = async () => {
    if (!sourceId) {
      onSaved?.("Source not found in registry", "error");
      return;
    }
    setSaving(true);
    try {
      await cpService.updateSource(sourceId, {
        sel_article_container: form.sel_article_container || null,
        sel_title:             form.sel_title || null,
        sel_publish_date:      form.sel_publish_date || null,
        sel_content_body:      form.sel_content_body || null,
      });
      const retryRes = await cpService.retryDrift();
      onSaved?.(`Selectors updated — ${retryRes.data?.records_queued ?? 0} record(s) queued`, "success");
    } catch (err) {
      onSaved?.(err?.response?.data?.detail || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  // Retry single buffer record — update its sync_status back to PENDING
  const handleRetryRecord = async () => {
    if (!record?.id) return;
    setSaving(true);
    try {
      await cpService.updateBufferSyncStatus(record.id, { sync_status: "PENDING" });
      onSaved?.(`Record #${record.id} reset to PENDING`, "success");
    } catch (err) {
      onSaved?.(err?.response?.data?.detail || "Retry failed", "error");
    } finally {
      setSaving(false);
    }
  };

  // Retry all drift (global)
  const handleRetryAll = async () => {
    setSaving(true);
    try {
      const res = await cpService.retryDrift();
      onSaved?.(`${res.data?.records_queued ?? 0} record(s) queued for retry`, "success");
    } catch (err) {
      onSaved?.(err?.response?.data?.detail || "Retry failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: cp.accent }}>
        <RefreshCw size={20} style={{ animation: "cp-spin 1s linear infinite" }} />
        <style>{`@keyframes cp-spin{to{transform:rotate(360deg)}}`}</style>
        <div style={{ marginTop: 8, fontSize: 13 }}>Loading source configuration…</div>
      </div>
    );
  }

  const recordDate = record?.created_at
    ? new Date(record.created_at).toLocaleString()
    : "—";

  return (
    <div
      role="form"
      aria-label={`Repair source ${institutionId}`}
      style={{
        background: cp.formBg,
        border: `1px solid ${cp.accent}44`,
        borderRadius: 14,
        padding: 24,
        marginTop: 8,
      }}
      onMouseDown={stopPanelBubble}
      onClick={stopPanelBubble}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 16 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: cp.text }}>
            Repair — {institutionId}
          </h3>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: cp.textSecondary, maxWidth: 720, lineHeight: 1.5 }}>
            {hint}
          </p>
          <span style={{ display: "inline-block", marginTop: 10, fontSize: 10, fontWeight: 700, textTransform: "uppercase", padding: "4px 12px", borderRadius: 20, background: `${cp.warning}22`, color: cp.warning }}>
            {failureType} failure
          </span>
        </div>
        <button type="button" onClick={onCancel} style={{ ...btnGhost(), padding: 8 }} aria-label="Close repair">
          <X size={16} />
        </button>
      </div>

      {/* 1. Drift record diagnosis */}
      <Section icon={AlertCircle} title="Drift record" subtitle="What failed during extraction." cp={cp}>
        <div className="cp-detail-grid">
          <CPDetailItem label="Record ID"    value={record?.id != null ? String(record.id) : "—"} />
          <CPDetailItem label="Trace ID"     value={record?.trace_id || "—"} />
          <CPDetailItem label="Institution"  value={record?.institution_id || institutionId} />
          <CPDetailItem label="Sync status"  value={record?.sync_status || "—"} />
          <CPDetailItem label="Domain tag"   value={record?.domain || sourceMeta?.domain || "—"} />
          <CPDetailItem label="Detected at"  value={recordDate} />
          <CPDetailItem label="Failure title" value={formatDriftTitle(record)} span={2} />
          <CPDetailItem
            label="Source URL"
            value={record?.source_url ? (
              <a href={record.source_url} target="_blank" rel="noreferrer" style={{ color: cp.accent }}>{record.source_url}</a>
            ) : "—"}
            span={2}
          />
          {record?.raw_content_preview && (
            <CPDetailItem label="Content preview" value={record.raw_content_preview} span={2} />
          )}
        </div>
      </Section>

      {/* 2. Current source config */}
      {sourceMeta && (
        <Section icon={Rss} title="Current source configuration" subtitle="Loaded from registry — edit below." cp={cp}>
          <div className="cp-detail-grid">
            <CPDetailItem label="Main URL"          value={sourceMeta.url || "—"} span={2} />
            <CPDetailItem label="RSS URL"           value={sourceMeta.rss_url || "(none — CSS mode)"} span={2} />
            <CPDetailItem label="Status"            value={sourceMeta.status || "—"} />
            <CPDetailItem label="Domain"            value={sourceMeta.domain || "—"} />
            <CPDetailItem label="Article container" value={sourceMeta.sel_article_container || "—"} />
            <CPDetailItem label="Title selector"    value={sourceMeta.sel_title || "—"} />
            <CPDetailItem label="Date selector"     value={sourceMeta.sel_publish_date || "—"} />
            <CPDetailItem label="Body selector"     value={sourceMeta.sel_content_body || "—"} />
          </div>
        </Section>
      )}

      {!sourceMeta && (
        <div style={{ padding: "12px 16px", borderRadius: 10, background: `${cp.warning}14`, border: `1px solid ${cp.warning}44`, fontSize: 13, color: cp.warning, marginBottom: 24 }}>
          Source not found in registry. Add it via Source Manager first before repairing.
        </div>
      )}

      {/* 3. Recommended steps */}
      <Section icon={ListChecks} title="Recommended repair steps" subtitle="Follow these in order." cp={cp}>
        <ol style={{ margin: 0, paddingLeft: 20, color: cp.textSecondary, fontSize: 13, lineHeight: 1.7 }}>
          {steps.map((step, i) => <li key={i} style={{ marginBottom: 6 }}>{step}</li>)}
        </ol>
      </Section>

      {/* 4. Editable config */}
      <Section icon={Settings2} title="Edit source configuration" subtitle="Edit directly — save to persist." cp={cp}>
        <div style={{ marginBottom: 18, padding: "12px 14px", borderRadius: 10, border: `1px solid ${cp.cardBorder}`, background: cp.formBgDisabled, fontSize: 13, fontWeight: 600, color: cp.textSecondary }}>
          Institution ID: <span style={{ color: cp.text }}>{form.institution_id || institutionId}</span>
          <span style={{ marginLeft: 12, fontSize: 11, fontWeight: 500, color: cp.textMuted }}>(read-only)</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 18, marginBottom: 18 }}>
          <CPFormField label="Status" required error={errors.status}>
            <CPSelect value={form.status || "active"} onChange={(e) => setF("status", e.target.value)}>
              {SOURCE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </CPSelect>
          </CPFormField>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 18, marginBottom: 18 }}>
          <CPFormField label="Main URL" required error={errors.url} hint="Primary news listing page">
            <CPInput value={form.url || ""} onChange={(e) => setF("url", e.target.value)} error={!!errors.url} placeholder="https://example.org/news" />
          </CPFormField>
          <CPFormField label="RSS URL" error={errors.rss_url} hint="Leave empty for CSS selectors">
            <CPInput value={form.rss_url || ""} onChange={(e) => setF("rss_url", e.target.value)} placeholder="https://example.org/feed.xml" />
          </CPFormField>
        </div>

        <div style={{ marginBottom: 18, maxWidth: 480 }}>
          <CPFormField label="Domain" required error={errors.domain}>
            <CPSelect value={form.domain || ""} onChange={(e) => setF("domain", e.target.value)} error={!!errors.domain}>
              <option value="">Select domain…</option>
              {SOURCE_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </CPSelect>
          </CPFormField>
        </div>

        <div style={{ background: needsCSS ? `${cp.warning}14` : `${cp.accent}10`, border: `1px solid ${needsCSS ? `${cp.warning}44` : cp.cardBorder}`, borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            {needsCSS ? <Code2 size={16} color={cp.warning} /> : <Rss size={16} color={cp.accent} />}
            <span style={{ fontSize: 13, fontWeight: 700, color: cp.text }}>
              CSS Selectors {needsCSS ? "— Required (no RSS)" : "— Optional (RSS active)"}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
            <CPFormField label="Article container" required={needsCSS} error={errors.sel_article_container}>
              <CPInput value={form.sel_article_container || ""} onChange={(e) => setF("sel_article_container", e.target.value)} placeholder="div.news-item" error={!!errors.sel_article_container} />
            </CPFormField>
            <CPFormField label="Title" required={needsCSS} error={errors.sel_title}>
              <CPInput value={form.sel_title || ""} onChange={(e) => setF("sel_title", e.target.value)} placeholder="h3" error={!!errors.sel_title} />
            </CPFormField>
            <CPFormField label="Publish date" required={needsCSS} error={errors.sel_publish_date}>
              <CPInput value={form.sel_publish_date || ""} onChange={(e) => setF("sel_publish_date", e.target.value)} placeholder=".date" error={!!errors.sel_publish_date} />
            </CPFormField>
            <CPFormField label="Content body" required={needsCSS} error={errors.sel_content_body}>
              <CPInput value={form.sel_content_body || ""} onChange={(e) => setF("sel_content_body", e.target.value)} placeholder=".body" error={!!errors.sel_content_body} />
            </CPFormField>
          </div>
        </div>
      </Section>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "flex-end" }}>
        <button type="button" onClick={() => navigate("/controlplane/sources")} style={btnGhost()}>
          <ExternalLink size={14} /> Source Manager
        </button>
        <button type="button" onClick={handleRetryRecord} disabled={saving || !record?.id} style={btnGhost()}>
          <RotateCcw size={14} /> Retry this record
        </button>
        <button type="button" onClick={handleRetryAll} disabled={saving} style={btnGhost()}>
          <RotateCcw size={14} /> Retry all drift
        </button>
        <button type="button" onClick={handleSelectorsOnly} disabled={saving || !sourceId} style={btnGhost()}>
          <Code2 size={14} /> Update selectors only
        </button>
        <button type="button" onClick={onCancel} style={btnGhost()}>
          Cancel
        </button>
        <button type="button" onClick={handleRepair} disabled={saving || !sourceId} style={btnPrimary(saving || !sourceId)}>
          {saving ? <RefreshCw size={14} style={{ animation: "cp-spin 1s linear infinite" }} /> : <Wrench size={14} />}
          {saving ? "Saving…" : "Save & repair source"}
        </button>
      </div>
    </div>
  );
}
