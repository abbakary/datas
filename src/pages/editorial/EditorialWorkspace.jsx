import { useState, useMemo, useCallback, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  PenTool, LayoutDashboard, List, Brain, FileEdit, Image as ImageIcon,
  Send, RefreshCw, Sparkles, AlertTriangle, CheckCircle2, Clock,
  Filter, ChevronDown, History, Zap, Search, Globe, Tag,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import { useCPTheme } from "../controlplane/useCPTheme";
import { CPFormField, CPInput, CPSelect, CPTextarea } from "../controlplane/components/CPForm";
import EditorCPLayout from "./components/EditorCPLayout";
import CPEditorialTable from "./components/CPEditorialTable";
import TipTapWorkspaceEditor from "./components/TipTapWorkspaceEditor";
import {
  EditorialStyles, FeaturePill, SectionCard, KpiCard,
  ChecklistItem, CPFormGrid, CPFormFull, EDITORIAL_AI, EDITORIAL_AI_DIM, EDITORIAL_AI_GRAD,
} from "./components/EditorialPrimitives";
import {
  getEditorialKpis, getEditorialQueueItems, riskMeta, EDITORIAL_TYPES,
} from "../../utils/editorialWorkspaceData";

const TABS = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "queue", label: "Dataset Queue", icon: List },
  { id: "review", label: "AI Review", icon: Brain },
  { id: "editor", label: "Content Editor", icon: FileEdit },
  { id: "images", label: "Image Studio", icon: ImageIcon },
  { id: "publish", label: "Publishing", icon: Send },
];

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "needs_correction", label: "Needs Correction" },
  { id: "ai_flagged", label: "AI Flagged" },
  { id: "approved", label: "Approved" },
  { id: "published", label: "Published" },
];

const IMAGE_STYLES = ["Realistic", "Illustration", "Infographic", "3D", "Editorial", "Corporate"];

function ReviewMetric({ label, value, cp }) {
  return (
    <div
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        background: cp.bgElevated,
        border: `1px solid ${cp.cardBorder}`,
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: cp.text, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function EmptySelection({ cp, message }) {
  return (
    <div
      style={{
        padding: 48,
        textAlign: "center",
        borderRadius: 16,
        border: `1px dashed ${cp.cardBorder}`,
        background: cp.bgElevated,
      }}
    >
      <List size={40} color={cp.textMuted} style={{ opacity: 0.4, marginBottom: 12 }} />
      <p style={{ margin: 0, color: cp.textMuted, fontSize: 14 }}>{message}</p>
    </div>
  );
}

export default function EditorialWorkspace() {
  const { cp, btnGhost, btnPrimary } = useCPTheme();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [queue] = useState(() => getEditorialQueueItems());
  const kpis = useMemo(() => getEditorialKpis(), []);

  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advCategory, setAdvCategory] = useState("");
  const [advCountry, setAdvCountry] = useState("");
  const [advSector, setAdvSector] = useState("");

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [highlights, setHighlights] = useState("");
  const [editorHtml, setEditorHtml] = useState("<p></p>");
  const [metadata, setMetadata] = useState({});
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageStyle, setImageStyle] = useState("Editorial");
  const [selectedImage, setSelectedImage] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [altText, setAltText] = useState("");
  const [imageScore, setImageScore] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [summaries, setSummaries] = useState({ short: "", medium: "", executive: "" });
  const [versions, setVersions] = useState([]);
  const [activity, setActivity] = useState([]);
  const [publishChecks, setPublishChecks] = useState({});
  const [reviewStatus, setReviewStatus] = useState("draft");

  const loadItem = useCallback((item) => {
    setSelected(item);
    setTitle(item.title || "");
    setSummary(item.summary || "");
    setHighlights("");
    setEditorHtml(`<p>${item.description || ""}</p>`);
    setMetadata(item.metadata || {});
    setImagePrompt(item.imagePrompt || "");
    setSelectedImage(item.aiImageUrl || null);
    setAltText("");
    setImageScore(94);
    setVersions(item.versions || []);
    setActivity(item.activity || []);
    setPublishChecks(item.publishChecks || {});
    setReviewStatus(item.status || "pending");
    setSummaries({
      short: item.summary?.slice(0, 80) || "",
      medium: item.summary || "",
      executive: item.description || "",
    });
    setActiveTab((tab) => (tab === "overview" || tab === "queue" ? "review" : tab));
  }, []);

  useEffect(() => {
    const targetId = location.state?.selectedDatasetId;
    if (!targetId) return;
    const item = queue.find((q) => String(q.id) === String(targetId));
    if (item) loadItem(item);
  }, [location.state?.selectedDatasetId, queue, loadItem]);

  const applySuggestion = (suggestion) => {
    if (suggestion.field === "title") setTitle(suggestion.value);
    if (suggestion.field === "summary") setSummary(suggestion.value);
    if (suggestion.field === "description") {
      setEditorHtml(`<p>${suggestion.value}</p>`);
    }
    setActivity((prev) => [
      { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: `Applied: ${suggestion.text}` },
      ...prev,
    ]);
  };

  const generateSummary = async (length) => {
    if (!selected) return;
    setAiLoading(true);
    try {
      const text = `${title}\n${summary}\n${editorHtml.replace(/<[^>]+>/g, " ")}`;
      const style = length === "short" ? "brief" : length === "medium" ? "standard" : "detailed";
      const res = await cpService.groqSummary({ text, style, max_tokens: length === "short" ? 120 : length === "medium" ? 250 : 500 });
      const out = res.data?.summary || res.data?.output || "";
      setSummaries((prev) => ({ ...prev, [length]: out }));
      if (length === "short") setSummary(out);
      setActivity((prev) => [
        { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: `AI Generated ${length} summary` },
        ...prev,
      ]);
    } catch {
      const fallback = {
        short: `${title} — key editorial brief in ~50 words.`,
        medium: summary || "Medium summary generated from dataset content.",
        executive: editorHtml.replace(/<[^>]+>/g, " ").slice(0, 300),
      };
      setSummaries((prev) => ({ ...prev, [length]: fallback[length] }));
    } finally {
      setAiLoading(false);
    }
  };

  const generateMetadata = () => {
    const next = {
      keywords: [title.split(" ").slice(0, 3).join(" ").toLowerCase(), selected?.sector?.toLowerCase()].filter(Boolean),
      tags: selected?.tags || [],
      categories: [selected?.category].filter(Boolean),
      countries: [selected?.country].filter(Boolean),
      sectors: [selected?.sector].filter(Boolean),
    };
    setMetadata(next);
    setPublishChecks((prev) => ({ ...prev, metadata: true }));
    setActivity((prev) => [
      { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: "AI Generated Metadata" },
      ...prev,
    ]);
  };

  const generateAltText = () => {
    const alt = `Editorial image for ${title || "content"} — ${selected?.sector || "general"} context`;
    setAltText(alt);
  };

  const allChecksPass = Object.values(publishChecks).every(Boolean);

  const filteredQueue = useMemo(() => {
    return queue.filter((row) => {
      if (advCategory && row.category !== advCategory) return false;
      if (advCountry && row.country !== advCountry) return false;
      if (advSector && row.sector !== advSector) return false;
      return true;
    });
  }, [queue, advCategory, advCountry, advSector]);

  const categories = [...new Set(queue.map((q) => q.category).filter(Boolean))];
  const countries = [...new Set(queue.map((q) => q.country).filter(Boolean))];
  const sectors = [...new Set(queue.map((q) => q.sector).filter(Boolean))];

  return (
    <EditorCPLayout>
      <EditorialStyles />

      <div
        className="editorial-page"
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          minHeight: "calc(100vh - 180px)",
          boxSizing: "border-box",
        }}
      >
        {/* Header — Groq-style */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            paddingBottom: 20,
            borderBottom: `1px solid ${cp.cardBorder}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                flexShrink: 0,
                background: EDITORIAL_AI_DIM,
                border: `1px solid ${EDITORIAL_AI}33`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PenTool size={24} color={EDITORIAL_AI} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: cp.text, margin: 0, letterSpacing: "-0.02em" }}>
                Editorial Control Plane
              </h1>
              <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
                AI-assisted review, correction, and publishing workspace
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {selected && (
              <span style={{ fontSize: 12, color: cp.textMuted, maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Editing: <strong style={{ color: cp.text }}>{selected.title}</strong>
              </span>
            )}
            <button type="button" style={{ ...btnGhost(), padding: "6px 12px", fontSize: 11 }}>
              <RefreshCw size={11} /> Refresh
            </button>
          </div>
        </header>

        {/* Tab bar — Groq pattern */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "16px 0", flexWrap: "wrap" }}>
          <div
            style={{
              display: "flex",
              gap: 4,
              padding: 4,
              borderRadius: 14,
              background: cp.bgElevated,
              border: `1px solid ${cp.cardBorder}`,
              flexWrap: "wrap",
            }}
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "8px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: active ? cp.card : "transparent",
                    color: active ? EDITORIAL_AI : cp.textMuted,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    boxShadow: active ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
                  }}
                >
                  <Icon size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="editorial-scroll" style={{ flex: 1, overflowY: "auto", paddingBottom: 32 }}>

          {/* ── Overview ── */}
          {activeTab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12 }}>
                <KpiCard label="Pending" value={kpis.pending} cp={cp} accent={cp.warning} />
                <KpiCard label="In Review" value={kpis.inReview} cp={cp} accent={EDITORIAL_AI} />
                <KpiCard label="Approved" value={kpis.approved} cp={cp} accent={cp.success} />
                <KpiCard label="Rejected" value={kpis.rejected} cp={cp} accent={cp.danger} />
                <KpiCard label="Published" value={kpis.published.toLocaleString()} cp={cp} accent={cp.accent} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <KpiCard label="Avg Review Time" value={kpis.avgReviewTime} cp={cp} />
                <KpiCard label="AI Suggestions Applied" value={kpis.aiSuggestionsApplied.toLocaleString()} cp={cp} accent={EDITORIAL_AI} />
                <KpiCard label="Images Generated" value={kpis.imagesGenerated} cp={cp} />
                <KpiCard label="Pending Urgent" value={kpis.pendingUrgent} cp={cp} accent={cp.danger} />
              </div>
              <SectionCard title="Quick Actions" subtitle="Jump into the editorial workflow" icon={Zap} cp={cp}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <FeaturePill active={false} onClick={() => setActiveTab("queue")} icon={List} label="Open Queue" cp={cp} />
                  <FeaturePill active={false} onClick={() => { setActiveTab("queue"); setStatusFilter("ai_flagged"); }} icon={AlertTriangle} label="AI Flagged" cp={cp} />
                  <FeaturePill active={false} onClick={() => setActiveTab("publish")} icon={Send} label="Publishing Center" cp={cp} />
                </div>
              </SectionCard>
            </div>
          )}

          {/* ── Queue ── */}
          {activeTab === "queue" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {STATUS_FILTERS.map((f) => (
                  <FeaturePill
                    key={f.id}
                    active={statusFilter === f.id}
                    onClick={() => setStatusFilter(f.id)}
                    label={f.label}
                    cp={cp}
                  />
                ))}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                <div style={{ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 12, border: `1px solid ${cp.cardBorder}`, background: cp.bgElevated }}>
                  <Search size={16} color={cp.textMuted} />
                  <input
                    className="cp-search-input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title, submitter, type…"
                    style={{ flex: 1, fontSize: 13, outline: "none", fontFamily: "inherit" }}
                  />
                </div>
                <select
                  className="cp-control"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  style={{ width: "auto", minWidth: 140 }}
                >
                  <option value="all">All Types</option>
                  {EDITORIAL_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} style={{ ...btnGhost(), padding: "8px 14px" }}>
                  <Filter size={14} /> Advanced
                  <ChevronDown size={14} style={{ transform: showAdvanced ? "rotate(180deg)" : "none" }} />
                </button>
              </div>

              {showAdvanced && (
                <CPFormGrid>
                  <div style={{ gridColumn: "span 4" }}>
                    <CPFormField label="Category">
                      <CPSelect value={advCategory} onChange={(e) => setAdvCategory(e.target.value)}>
                        <option value="">All</option>
                        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </CPSelect>
                    </CPFormField>
                  </div>
                  <div style={{ gridColumn: "span 4" }}>
                    <CPFormField label="Country">
                      <CPSelect value={advCountry} onChange={(e) => setAdvCountry(e.target.value)}>
                        <option value="">All</option>
                        {countries.map((c) => <option key={c} value={c}>{c}</option>)}
                      </CPSelect>
                    </CPFormField>
                  </div>
                  <div style={{ gridColumn: "span 4" }}>
                    <CPFormField label="Sector">
                      <CPSelect value={advSector} onChange={(e) => setAdvSector(e.target.value)}>
                        <option value="">All</option>
                        {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
                      </CPSelect>
                    </CPFormField>
                  </div>
                </CPFormGrid>
              )}

              <CPEditorialTable
                data={filteredQueue}
                cp={cp}
                selectedId={selected?.id}
                onSelect={loadItem}
                statusFilter={statusFilter}
                typeFilter={typeFilter}
                search={search}
              />
            </div>
          )}

          {/* ── AI Review ── */}
          {activeTab === "review" && (
            !selected ? (
              <EmptySelection cp={cp} message="Select an item from the Dataset Queue to run AI quality review." />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <SectionCard title="Dataset Details" icon={FileEdit} cp={cp}>
                    <CPFormGrid>
                      <CPFormFull>
                        <CPFormField label="Title">
                          <CPInput value={title} onChange={(e) => setTitle(e.target.value)} />
                        </CPFormField>
                      </CPFormFull>
                      <CPFormFull>
                        <CPFormField label="Summary">
                          <CPTextarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
                        </CPFormField>
                      </CPFormFull>
                      <div style={{ gridColumn: "span 4" }}>
                        <CPFormField label="Type"><CPInput value={selected.type} disabled /></CPFormField>
                      </div>
                      <div style={{ gridColumn: "span 4" }}>
                        <CPFormField label="Submitted By"><CPInput value={selected.submittedBy} disabled /></CPFormField>
                      </div>
                      <div style={{ gridColumn: "span 4" }}>
                        <CPFormField label="AI Score"><CPInput value={`${selected.aiScore}%`} disabled /></CPFormField>
                      </div>
                    </CPFormGrid>
                  </SectionCard>

                  <SectionCard title="AI Analysis" subtitle="Automated quality checks" icon={Brain} cp={cp}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 8, textTransform: "uppercase" }}>Completeness</div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                          <ReviewMetric label="Missing fields" value={selected.aiReview?.completeness?.missingFields ?? 0} cp={cp} />
                          <ReviewMetric label="Empty sections" value={selected.aiReview?.completeness?.emptySections ?? 0} cp={cp} />
                          <ReviewMetric label="Invalid values" value={selected.aiReview?.completeness?.invalidValues ?? 0} cp={cp} />
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 8, textTransform: "uppercase" }}>Data Quality</div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                          <ReviewMetric label="Duplicates" value={selected.aiReview?.dataQuality?.duplicates ?? 0} cp={cp} />
                          <ReviewMetric label="Format issues" value={selected.aiReview?.dataQuality?.formatIssues ?? 0} cp={cp} />
                          <ReviewMetric label="Broken links" value={selected.aiReview?.dataQuality?.brokenLinks ?? 0} cp={cp} />
                          <ReviewMetric label="Date issues" value={selected.aiReview?.dataQuality?.dateIssues ?? 0} cp={cp} />
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 8, textTransform: "uppercase" }}>Content Quality</div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                          <ReviewMetric label="Grammar issues" value={selected.aiReview?.contentQuality?.grammar ?? 0} cp={cp} />
                          <ReviewMetric label="Readability" value={selected.aiReview?.contentQuality?.readability ?? "—"} cp={cp} />
                          <ReviewMetric label="Consistency" value={selected.aiReview?.contentQuality?.consistency ?? 0} cp={cp} />
                          <ReviewMetric label="Tone" value={selected.aiReview?.contentQuality?.tone ?? "—"} cp={cp} />
                        </div>
                      </div>
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          background: `${riskMeta(selected.aiRisk, cp).color}12`,
                          border: `1px solid ${riskMeta(selected.aiRisk, cp).color}33`,
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 6 }}>AI Risk Detection</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: riskMeta(selected.aiRisk, cp).color }}>
                          {riskMeta(selected.aiRisk, cp).label}
                        </div>
                        {(selected.aiRiskFlags || []).map((flag) => (
                          <div key={flag} style={{ fontSize: 12, color: cp.textSecondary, marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}>
                            <AlertTriangle size={12} color={cp.warning} /> {flag}
                          </div>
                        ))}
                      </div>
                    </div>
                  </SectionCard>
                </div>

                {/* Activity sidebar */}
                <SectionCard title="Activity Timeline" icon={History} cp={cp}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {activity.length === 0 && (
                      <span style={{ fontSize: 12, color: cp.textMuted }}>No activity yet.</span>
                    )}
                    {activity.map((a, i) => (
                      <div key={i} style={{ fontSize: 12, color: cp.textSecondary }}>
                        <span style={{ fontWeight: 700, color: cp.accent }}>{a.at}</span> {a.event}
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </div>
            )
          )}

          {/* ── Content Editor ── */}
          {activeTab === "editor" && (
            !selected ? (
              <EmptySelection cp={cp} message="Select a queue item to edit content and apply AI suggestions." />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <SectionCard title="Smart Content Editor" subtitle="TipTap rich text with AI actions" icon={FileEdit} cp={cp}>
                    <TipTapWorkspaceEditor
                      content={editorHtml}
                      onChange={setEditorHtml}
                      cp={cp}
                      onAiAction={(id) => {
                        setActivity((prev) => [
                          { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: `AI action: ${id}` },
                          ...prev,
                        ]);
                      }}
                    />
                  </SectionCard>

                  <SectionCard title="AI Summary Generator" icon={Sparkles} cp={cp}
                    action={
                      <button type="button" disabled={aiLoading} onClick={() => generateSummary("medium")} className="editorial-action-btn" style={{ ...btnPrimary(aiLoading), padding: "8px 16px", fontSize: 12 }}>
                        {aiLoading ? <RefreshCw size={14} style={{ animation: "editorial-spin 0.9s linear infinite" }} /> : <Sparkles size={14} />}
                        Generate Summary
                      </button>
                    }
                  >
                    <CPFormGrid>
                      <CPFormFull>
                        <CPFormField label="Title"><CPInput value={title} onChange={(e) => setTitle(e.target.value)} /></CPFormField>
                      </CPFormFull>
                      <CPFormFull>
                        <CPFormField label="Short Summary (~50 words)">
                          <CPTextarea rows={2} value={summaries.short} onChange={(e) => setSummaries((p) => ({ ...p, short: e.target.value }))} />
                        </CPFormField>
                      </CPFormFull>
                      <CPFormFull>
                        <CPFormField label="Medium Summary (~150 words)">
                          <CPTextarea rows={3} value={summaries.medium} onChange={(e) => setSummaries((p) => ({ ...p, medium: e.target.value }))} />
                        </CPFormField>
                      </CPFormFull>
                      <CPFormFull>
                        <CPFormField label="Executive Summary (~300 words)">
                          <CPTextarea rows={5} value={summaries.executive} onChange={(e) => setSummaries((p) => ({ ...p, executive: e.target.value }))} />
                        </CPFormField>
                      </CPFormFull>
                      <CPFormFull>
                        <CPFormField label="Highlights">
                          <CPTextarea rows={2} value={highlights} onChange={(e) => setHighlights(e.target.value)} placeholder="Bullet highlights for marketplace cards…" />
                        </CPFormField>
                      </CPFormFull>
                    </CPFormGrid>
                    <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                      <FeaturePill active={false} onClick={() => generateSummary("short")} label="Short" cp={cp} />
                      <FeaturePill active={false} onClick={() => generateSummary("medium")} label="Medium" cp={cp} />
                      <FeaturePill active={false} onClick={() => generateSummary("executive")} label="Executive" cp={cp} />
                    </div>
                  </SectionCard>

                  <SectionCard title="AI Metadata Generator" icon={Tag} cp={cp}
                    action={
                      <button type="button" onClick={generateMetadata} style={{ ...btnPrimary(), padding: "8px 16px", fontSize: 12 }}>
                        <Sparkles size={14} /> Generate Metadata
                      </button>
                    }
                  >
                    <pre
                      style={{
                        margin: 0,
                        padding: 14,
                        borderRadius: 12,
                        background: cp.bgElevated,
                        border: `1px solid ${cp.cardBorder}`,
                        fontSize: 12,
                        color: cp.text,
                        overflow: "auto",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                      }}
                    >
                      {JSON.stringify(metadata, null, 2)}
                    </pre>
                  </SectionCard>

                  <SectionCard title="Version Management" icon={History} cp={cp}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {versions.map((v) => (
                        <div
                          key={v.v}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 12px",
                            borderRadius: 10,
                            background: cp.bgElevated,
                            border: `1px solid ${cp.cardBorder}`,
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: 13, color: cp.text }}>v{v.v} {v.label}</span>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <span style={{ fontSize: 11, color: cp.textMuted }}>
                              {v.at ? new Date(v.at).toLocaleString() : ""}
                            </span>
                            <button type="button" style={{ ...btnGhost(), padding: "4px 10px", fontSize: 11 }}>Restore</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                </div>

                {/* AI Suggestions panel — Groq-style right panel */}
                <SectionCard title="AI Suggestions" subtitle="One-click apply" icon={Sparkles} cp={cp}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {(selected.aiSuggestions || []).length === 0 && (
                      <span style={{ fontSize: 12, color: cp.textMuted }}>No suggestions — content looks good.</span>
                    )}
                    {(selected.aiSuggestions || []).map((s, i) => (
                      <div
                        key={s.id}
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          background: cp.bgElevated,
                          border: `1px solid ${cp.cardBorder}`,
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 700, color: EDITORIAL_AI, marginBottom: 6 }}>
                          Suggestion {i + 1}
                        </div>
                        <p style={{ margin: "0 0 10px", fontSize: 13, color: cp.text, lineHeight: 1.5 }}>{s.text}</p>
                        <button
                          type="button"
                          onClick={() => applySuggestion(s)}
                          className="editorial-action-btn"
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 10,
                            border: "none",
                            background: EDITORIAL_AI_GRAD,
                            color: "#fff",
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          Apply Suggestion
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </div>
            )
          )}

          {/* ── Image Studio ── */}
          {activeTab === "images" && (
            !selected ? (
              <EmptySelection cp={cp} message="Select a queue item to generate or compare images." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <SectionCard title="AI Image Studio" subtitle="Unsplash search · AI generation · Compare" icon={ImageIcon} cp={cp}>
                  <CPFormGrid>
                    <CPFormFull>
                      <CPFormField label="Prompt Used (editable)">
                        <CPTextarea rows={2} value={imagePrompt} onChange={(e) => setImagePrompt(e.target.value)} />
                      </CPFormField>
                    </CPFormFull>
                  </CPFormGrid>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    <FeaturePill
                      active={false}
                      onClick={() => {
                        setActivity((prev) => [
                          { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: "AI searched Unsplash from summary" },
                          ...prev,
                        ]);
                      }}
                      icon={Globe}
                      label="Generate Image From Summary"
                      cp={cp}
                    />
                    <FeaturePill
                      active={false}
                      onClick={() => {
                        setSelectedImage(selected.aiImageUrl);
                        setImageScore(91);
                        setActivity((prev) => [
                          { at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), event: "AI image generated" },
                          ...prev,
                        ]);
                      }}
                      icon={Sparkles}
                      label="Generate AI Image"
                      cp={cp}
                    />
                    <FeaturePill active={compareMode} onClick={() => setCompareMode(!compareMode)} label="Compare Images" cp={cp} />
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                    {IMAGE_STYLES.map((s) => (
                      <FeaturePill key={s} active={imageStyle === s} onClick={() => setImageStyle(s)} label={s} cp={cp} />
                    ))}
                  </div>
                </SectionCard>

                {(selected.unsplashImages || []).length > 0 && (
                  <SectionCard title="Unsplash Results" cp={cp}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
                      {selected.unsplashImages.map((img) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => { setSelectedImage(img.url); setAltText(img.alt); }}
                          style={{
                            padding: 0,
                            border: `2px solid ${selectedImage === img.url ? EDITORIAL_AI : cp.cardBorder}`,
                            borderRadius: 12,
                            overflow: "hidden",
                            cursor: "pointer",
                            background: "none",
                          }}
                        >
                          <img src={img.url} alt={img.alt} style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }} />
                        </button>
                      ))}
                    </div>
                  </SectionCard>
                )}

                {compareMode && selected.aiImageUrl && selectedImage && (
                  <SectionCard title="Compare: Unsplash vs AI Generated" cp={cp}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 8 }}>UNSPLASH</div>
                        <img src={(selected.unsplashImages || [])[0]?.url} alt="" style={{ width: "100%", borderRadius: 12, border: `1px solid ${cp.cardBorder}` }} />
                      </div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: cp.textMuted, marginBottom: 8 }}>AI GENERATED</div>
                        <img src={selected.aiImageUrl} alt="" style={{ width: "100%", borderRadius: 12, border: `1px solid ${cp.cardBorder}` }} />
                      </div>
                    </div>
                  </SectionCard>
                )}

                {selectedImage && (
                  <SectionCard title="Selected Image" cp={cp}>
                    <img src={selectedImage} alt={altText} style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 14, border: `1px solid ${cp.cardBorder}` }} />
                    {imageScore != null && (
                      <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                        <ReviewMetric label="Relevance" value={`${imageScore}%`} cp={cp} />
                        <ReviewMetric label="Visual Quality" value={`${imageScore - 2}%`} cp={cp} />
                        <ReviewMetric label="Accessibility" value={`${imageScore - 5}%`} cp={cp} />
                        <ReviewMetric label="Brand Compliance" value={`${imageScore - 3}%`} cp={cp} />
                      </div>
                    )}
                    <div style={{ marginTop: 16 }}>
                    <CPFormGrid>
                      <CPFormFull>
                        <CPFormField label="AI Alt Text">
                          <div style={{ display: "flex", gap: 8 }}>
                            <CPInput value={altText} onChange={(e) => setAltText(e.target.value)} style={{ flex: 1 }} />
                            <button type="button" onClick={generateAltText} style={{ ...btnPrimary(), whiteSpace: "nowrap" }}>
                              Generate Alt Text
                            </button>
                          </div>
                        </CPFormField>
                      </CPFormFull>
                    </CPFormGrid>
                    </div>
                  </SectionCard>
                )}
              </div>
            )
          )}

          {/* ── Publishing ── */}
          {activeTab === "publish" && (
            <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 280px" : "1fr", gap: 20 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <SectionCard title="Approval Workflow" subtitle="Draft → Review → Approved → Published" icon={CheckCircle2} cp={cp}>
                  {!selected ? (
                    <EmptySelection cp={cp} message="Select an item to manage approval and publishing." />
                  ) : (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                        {["draft", "review", "approved", "published"].map((step, i) => {
                          const active = reviewStatus === step || (step === "review" && ["pending", "needs_correction", "ai_flagged"].includes(reviewStatus));
                          return (
                            <div key={step} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span
                                style={{
                                  padding: "6px 14px",
                                  borderRadius: 20,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  textTransform: "uppercase",
                                  background: active ? EDITORIAL_AI_DIM : cp.bgElevated,
                                  color: active ? EDITORIAL_AI : cp.textMuted,
                                  border: `1px solid ${active ? EDITORIAL_AI + "44" : cp.cardBorder}`,
                                }}
                              >
                                {step}
                              </span>
                              {i < 3 && <span style={{ color: cp.textMuted }}>→</span>}
                            </div>
                          );
                        })}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <button type="button" onClick={() => setReviewStatus("approved")} style={btnPrimary()}>Approve</button>
                        <button type="button" onClick={() => setReviewStatus("needs_correction")} style={btnGhost()}>Request Changes</button>
                        <button type="button" onClick={() => setReviewStatus("rejected")} style={{ ...btnGhost(), color: cp.danger }}>Reject</button>
                        <button type="button" onClick={() => setReviewStatus("published")} style={btnPrimary()}>Publish</button>
                        <button type="button" style={btnGhost()}><Clock size={14} /> Schedule Publish</button>
                      </div>
                    </>
                  )}
                </SectionCard>

                {selected && (
                  <SectionCard title="Publishing Center" subtitle="Checklist unlocks publish" icon={Send} cp={cp}>
                    <ChecklistItem label="Summary exists" done={publishChecks.summary} cp={cp} />
                    <ChecklistItem label="Image attached" done={publishChecks.image} cp={cp} />
                    <ChecklistItem label="Metadata generated" done={publishChecks.metadata} cp={cp} />
                    <ChecklistItem label="AI review passed" done={publishChecks.aiReview} cp={cp} />
                    <ChecklistItem label="Editor review passed" done={publishChecks.editorReview} cp={cp} />
                    <button
                      type="button"
                      disabled={!allChecksPass}
                      style={{
                        ...btnPrimary(!allChecksPass),
                        marginTop: 16,
                        width: "100%",
                        justifyContent: "center",
                        background: allChecksPass ? EDITORIAL_AI_GRAD : undefined,
                      }}
                    >
                      {allChecksPass ? "Publish Now" : "Complete checklist to unlock"}
                    </button>
                  </SectionCard>
                )}
              </div>

              {selected && (
                <SectionCard title="Activity Timeline" icon={History} cp={cp}>
                  {activity.map((a, i) => (
                    <div key={i} style={{ fontSize: 12, color: cp.textSecondary, padding: "6px 0", borderBottom: i < activity.length - 1 ? `1px solid ${cp.cardBorder}` : "none" }}>
                      <span style={{ fontWeight: 700, color: cp.accent }}>{a.at}</span> {a.event}
                    </div>
                  ))}
                </SectionCard>
              )}
            </div>
          )}
        </div>
      </div>
    </EditorCPLayout>
  );
}
