import { useState, useEffect, useCallback } from "react";
import {
  Plus, Search, RefreshCw, Trash2, Power, PowerOff,
  Edit3, CheckCircle2, AlertTriangle, XCircle, Wifi,
  Rss, Code2, Save, X, Database, FlaskConical,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { CPFormField, CPInput, CPSelect } from "./components/CPForm";
import SourceTestPanel from "./components/SourceTestPanel";
import { buildSourceSavePayload, buildSourcePayload } from "./cpSourceUtils";
import { useCPTheme } from "./useCPTheme";

const DOMAINS = [
  "Budget Data","Trade Data","Fund Data",
  "Private Sector Data","Government Data","Grants & Aid Data",
];
const STATUSES = ["active","inactive"];

const STATUS_META = {
  active:   { color: "#10b981", bg: "rgba(16,185,129,0.12)",  icon: CheckCircle2 },
  degraded: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)",  icon: AlertTriangle },
  halted:   { color: "#ef4444", bg: "rgba(239,68,68,0.12)",   icon: XCircle },
  offline:  { color: "#64748b", bg: "rgba(100,116,139,0.12)", icon: Wifi },
  inactive: { color: "#64748b", bg: "rgba(100,116,139,0.12)", icon: Wifi },
};

const EMPTY_FORM = {
  institution_id: "", url: "", rss_url: "",
  domain: "", status: "active",
  sel_article_container: "", sel_title: "", sel_publish_date: "", sel_content_body: "",
};

function SourceCard({ source, onEdit, onToggle, onDelete, editing }) {
  const { cp, cardStyle } = useCPTheme();
  const meta = STATUS_META[source.status] || STATUS_META.inactive;
  const Icon = meta.icon;
  const isCSS = !source.rss_url;

  return (
    <div style={{
      ...cardStyle({ padding: "20px 24px", transition: "all 0.2s ease" }),
      border: `1px solid ${editing ? cp.accent + "55" : cp.cardBorder}`,
      background: editing ? cp.accentDim : cp.card,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: cp.text }}>{source.institution_id}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: meta.bg, color: meta.color, fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              <Icon size={10} /> {source.status}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: isCSS ? "rgba(139,92,246,0.12)" : "rgba(245,158,11,0.12)", color: isCSS ? "#8b5cf6" : "#f59e0b", fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 20 }}>
              {isCSS ? <><Code2 size={10} /> CSS</> : <><Rss size={10} /> RSS</>}
            </span>
            <span style={{ fontSize: 11, color: "#64748b", background: "rgba(255,255,255,0.05)", padding: "2px 9px", borderRadius: 20 }}>{source.domain}</span>
          </div>
          <div style={{ fontSize: 12, color: cp.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{source.url}</div>
          {source.rss_url && <div style={{ fontSize: 11, color: "#f59e0b", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>RSS: {source.rss_url}</div>}
          <div style={{ fontSize: 10, color: cp.textMuted, marginTop: 4 }}>ID: {source.id} · {source.institution_id}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button onClick={() => onEdit(source)} title="Edit" style={{ width: 34, height: 34, borderRadius: 9, background: editing ? "rgba(97,197,195,0.15)" : "rgba(255,255,255,0.06)", border: `1px solid ${editing ? "rgba(97,197,195,0.3)" : "rgba(255,255,255,0.1)"}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: editing ? "#61C5C3" : "#94a3b8" }}>
            {editing ? <X size={15} /> : <Edit3 size={15} />}
          </button>
          <button onClick={() => onToggle(source)} title={source.status === "inactive" ? "Enable" : "Disable"} style={{ width: 34, height: 34, borderRadius: 9, background: source.status === "inactive" ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.08)", border: `1px solid ${source.status === "inactive" ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.15)"}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: source.status === "inactive" ? "#10b981" : "#ef4444" }}>
            {source.status === "inactive" ? <Power size={15} /> : <PowerOff size={15} />}
          </button>
          <button onClick={() => onDelete(source)} title="Delete" style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444" }}>
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CPSources() {
  const { cp, cardStyle, btnGhost, btnPrimary } = useCPTheme();
  const [sources,  setSources]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState("all");
  const [editId,   setEditId]   = useState(null);   // numeric source.id being edited
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [errors,   setErrors]   = useState({});
  const [saving,   setSaving]   = useState(false);
  const [testing,  setTesting]  = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError,  setTestError]  = useState(null);
  const [toast,    setToast]    = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    try {
      const res = await cpService.listSources({ page_size: 100 });
      setSources(res.data?.data || []);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const validate = (f) => {
    const e = {};
    if (!f.institution_id.trim()) e.institution_id = "Required";
    if (!f.url.trim())            e.url = "Required";
    if (!f.domain)                e.domain = "Required";
    if (!f.status)                e.status = "Required";
    const needsCSS = !f.rss_url.trim();
    if (needsCSS) {
      if (!f.sel_article_container.trim()) e.sel_article_container = "Required when no RSS URL";
      if (!f.sel_title.trim())             e.sel_title = "Required when no RSS URL";
      if (!f.sel_publish_date.trim())      e.sel_publish_date = "Required when no RSS URL";
      if (!f.sel_content_body.trim())      e.sel_content_body = "Required when no RSS URL";
    }
    return e;
  };

  const handleSave = async () => {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const payload = buildSourceSavePayload(form);
      if (editId) {
        await cpService.updateSource(editId, payload);
        showToast(`Source updated`);
      } else {
        await cpService.addSource(payload);
        showToast(`Source "${payload.institution_id}" added`);
      }
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
      setErrors({});
      setTestResult(null);
      setTestError(null);
      load();
    } catch (err) {
      showToast(err?.response?.data?.detail || "Save failed", "error");
    } finally { setSaving(false); }
  };

  const handleTestFetch = async () => {
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      showToast("Fix form errors before testing", "error");
      return;
    }
    setTesting(true);
    setTestResult(null);
    setTestError(null);
    try {
      const res = await cpService.scraperTestSource(buildSourcePayload(form));
      setTestResult(res.data);
      if (res.data?.success) {
        showToast("Fetch test passed — safe to save");
      } else {
        showToast(res.data?.message || "Fetch test failed — review config", "error");
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || "Test request failed";
      setTestError(typeof msg === "string" ? msg : JSON.stringify(msg));
      showToast("Fetch test failed", "error");
    } finally {
      setTesting(false);
    }
  };

  const handleEdit = (source) => {
    if (editId === source.id) { setEditId(null); return; }
    setEditId(source.id);
    setShowForm(false);
    setForm({
      institution_id:        source.institution_id,
      url:                   source.url,
      rss_url:               source.rss_url || "",
      domain:                source.domain,
      status:                source.status,
      sel_article_container: source.sel_article_container || "",
      sel_title:             source.sel_title || "",
      sel_publish_date:      source.sel_publish_date || "",
      sel_content_body:      source.sel_content_body || "",
    });
    setErrors({});
    setTestResult(null);
    setTestError(null);
  };

  const openAddForm = () => {
    setShowForm(true);
    setEditId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setTestResult(null);
    setTestError(null);
  };

  // Toggle uses numeric id with /sources/{id}/status
  const handleToggle = async (source) => {
    try {
      const next = source.status === "inactive" ? "active" : "inactive";
      await cpService.updateStatus(source.id, next);
      showToast(`${source.institution_id} ${next === "active" ? "enabled" : "disabled"}`);
      load();
    } catch (err) { showToast(err?.response?.data?.detail || "Action failed", "error"); }
  };

  // Delete uses numeric id
  const handleDelete = async (source) => {
    if (!window.confirm(`Delete "${source.institution_id}"? This cannot be undone.`)) return;
    try {
      await cpService.deleteSource(source.id);
      showToast(`${source.institution_id} deleted`);
      load();
    } catch (err) { showToast(err?.response?.data?.detail || "Delete failed", "error"); }
  };

  const setF = (field, val) => {
    setForm(p => ({ ...p, [field]: val }));
    setTestResult(null);
    setTestError(null);
  };

  const filtered = sources.filter(s => {
    const matchSearch = s.institution_id.toLowerCase().includes(search.toLowerCase()) || s.domain.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || s.status === filter || (filter === "rss" && s.rss_url) || (filter === "css" && !s.rss_url);
    return matchSearch && matchFilter;
  });

  const needsCSS = !form.rss_url.trim();
  const isEditing = (id) => editId === id;

  const renderForm = () => (
    <div style={{
      background: cp.formBg,
      border: `1px solid ${cp.formBorder}`,
      borderRadius: 16,
      padding: 32,
      marginBottom: 24,
      boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 800, color: cp.text, margin: 0 }}>
            {editId ? `Edit — ${form.institution_id}` : "Add New Source"}
          </h3>
          <p style={{ fontSize: 12, color: cp.textMuted, margin: "4px 0 0" }}>
            {needsCSS ? "CSS selectors required — no RSS URL provided" : "RSS mode — CSS selectors optional"}
            {" · "}
            Use <strong style={{ color: cp.accent }}>Test Fetch</strong> before saving to catch fetch errors early.
          </p>
        </div>
        <button type="button" onClick={() => { setShowForm(false); setEditId(null); setErrors({}); }} style={{ ...btnGhost(), padding: 8, width: 34, height: 34, justifyContent: "center" }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        <CPFormField label="Institution ID" required error={errors.institution_id} hint="e.g. WORLD_BANK_TZ">
          <CPInput
            value={form.institution_id}
            onChange={(e) => setF("institution_id", e.target.value.toUpperCase())}
            placeholder="WORLD_BANK_TZ"
            error={errors.institution_id}
            disabled={!!editId}
          />
        </CPFormField>
        <CPFormField label="Status" required error={errors.status}>
          <CPSelect value={form.status} onChange={(e) => setF("status", e.target.value)} error={errors.status}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </CPSelect>
        </CPFormField>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        <CPFormField label="Main URL" required error={errors.url} hint="Primary news page URL">
          <CPInput value={form.url} onChange={(e) => setF("url", e.target.value)} placeholder="https://example.com/news" error={errors.url} />
        </CPFormField>
        <CPFormField label="RSS URL" error={errors.rss_url} hint="Leave empty to use CSS/Playwright scraping">
          <CPInput value={form.rss_url} onChange={(e) => setF("rss_url", e.target.value)} placeholder="https://example.com/feed.xml (optional)" />
        </CPFormField>
      </div>

      <div style={{ marginBottom: 24 }}>
        <CPFormField label="Domain" required error={errors.domain}>
          <CPSelect value={form.domain} onChange={(e) => setF("domain", e.target.value)} error={errors.domain}>
            <option value="">Select domain...</option>
            {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
          </CPSelect>
        </CPFormField>
      </div>

      <div style={{
        background: needsCSS ? "rgba(139,92,246,0.1)" : cp.bgElevated,
        border: `1px solid ${needsCSS ? "rgba(139,92,246,0.35)" : cp.cardBorder}`,
        borderRadius: 12,
        padding: 24,
        marginBottom: 24,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
          <Code2 size={16} color={needsCSS ? "#a78bfa" : cp.textMuted} />
          <span style={{ fontSize: 13, fontWeight: 700, color: needsCSS ? "#c4b5fd" : cp.textSecondary }}>
            CSS Selectors {needsCSS ? "— Required" : "— Optional (RSS active)"}
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <CPFormField label="Article Container" required={needsCSS} error={errors.sel_article_container} hint="e.g. div.news-item">
            <CPInput value={form.sel_article_container} onChange={(e) => setF("sel_article_container", e.target.value)} placeholder="div.news-item" error={errors.sel_article_container} />
          </CPFormField>
          <CPFormField label="Title Selector" required={needsCSS} error={errors.sel_title} hint="e.g. h3.title">
            <CPInput value={form.sel_title} onChange={(e) => setF("sel_title", e.target.value)} placeholder="h3" error={errors.sel_title} />
          </CPFormField>
          <CPFormField label="Publish Date Selector" required={needsCSS} error={errors.sel_publish_date} hint="e.g. .date, time">
            <CPInput value={form.sel_publish_date} onChange={(e) => setF("sel_publish_date", e.target.value)} placeholder=".date" error={errors.sel_publish_date} />
          </CPFormField>
          <CPFormField label="Content Body Selector" required={needsCSS} error={errors.sel_content_body} hint="e.g. .article-body, p">
            <CPInput value={form.sel_content_body} onChange={(e) => setF("sel_content_body", e.target.value)} placeholder=".body" error={errors.sel_content_body} />
          </CPFormField>
        </div>
      </div>

      <SourceTestPanel
        result={testResult}
        loading={testing}
        error={testError}
        cp={cp}
        cardStyle={cardStyle}
      />

      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button type="button" onClick={() => { setShowForm(false); setEditId(null); setErrors({}); setTestResult(null); setTestError(null); }} style={btnGhost()}>
          Cancel
        </button>
        <button
          type="button"
          onClick={handleTestFetch}
          disabled={testing || saving}
          style={{
            ...btnGhost(),
            borderColor: `${cp.accent}55`,
            color: cp.accent,
          }}
        >
          {testing ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : <FlaskConical size={14} />}
          {testing ? "Testing…" : "Test Fetch"}
        </button>
        <button type="button" onClick={handleSave} disabled={saving || testing} style={btnPrimary(saving || testing)}>
          {saving ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Save size={14} />}
          {saving ? "Saving..." : "Save Source"}
        </button>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <CPLayout page="sources">
      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 9999, background: toast.type === "error" ? "#ef4444" : "#10b981", color: "#fff", padding: "12px 20px", borderRadius: 12, fontSize: 13, fontWeight: 600, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
          {toast.msg}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: cp.text, margin: 0 }}>Source Manager</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>{sources.length} sources registered</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={load} style={btnGhost()}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" onClick={openAddForm} style={btnPrimary()}>
            <Plus size={15} /> Add Source
          </button>
        </div>
      </div>

      {showForm && !editId && renderForm()}

      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ ...cardStyle({ flex: 1, minWidth: 220, display: "flex", alignItems: "center", gap: 10, padding: "9px 14px" }) }}>
          <Search size={15} color={cp.textMuted} />
          <input
            className="cp-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search institution or domain..."
            style={{ fontSize: 13, width: "100%", fontFamily: "inherit" }}
          />
        </div>
        {["all","active","inactive","rss","css"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "9px 16px", borderRadius: 10, background: filter === f ? "rgba(97,197,195,0.15)" : "rgba(255,255,255,0.04)", border: `1px solid ${filter === f ? "rgba(97,197,195,0.3)" : "rgba(255,255,255,0.08)"}`, color: filter === f ? "#61C5C3" : "#64748b", fontSize: 12, fontWeight: 600, cursor: "pointer", textTransform: "capitalize" }}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 200, gap: 10, color: "#61C5C3" }}>
          <RefreshCw size={18} style={{ animation: "spin 1s linear infinite" }} /> Loading sources...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "#475569" }}>
          <Database size={40} color="#334155" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 15, fontWeight: 600 }}>No sources found</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map(source => (
            <div key={source.id}>
              <SourceCard source={source} onEdit={handleEdit} onToggle={handleToggle} onDelete={handleDelete} editing={isEditing(source.id)} />
              {isEditing(source.id) && renderForm()}
            </div>
          ))}
        </div>
      )}
    </CPLayout>
  );
}
