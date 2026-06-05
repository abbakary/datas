import { useState, useCallback } from "react";
import {
  Cpu, Zap, RotateCcw, Trash2, RefreshCw, Play,
  CheckCircle2, XCircle, AlertTriangle, ArrowUpCircle, Info,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { CPFormField, CPInput } from "./components/CPForm";
import { useCPTheme } from "./useCPTheme";

function ResultPanel({ result, cp, cardStyle }) {
  if (!result) return null;
  const isErr = result.type === "error";
  return (
    <div style={cardStyle({
      padding: "16px 20px",
      border: `1px solid ${isErr ? cp.danger : cp.success}44`,
      background: isErr ? `${cp.danger}08` : `${cp.success}08`,
      marginTop: 16,
    })}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {isErr ? <XCircle size={15} color={cp.danger} /> : <CheckCircle2 size={15} color={cp.success} />}
        <span style={{ fontSize: 13, fontWeight: 700, color: isErr ? cp.danger : cp.success }}>{result.label}</span>
      </div>
      <pre style={{ fontSize: 12, color: cp.textSecondary, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
        {typeof result.data === "string" ? result.data : JSON.stringify(result.data, null, 2)}
      </pre>
    </div>
  );
}

function ActionCard({ icon: Icon, title, desc, color, action, children, cp, cardStyle }) {
  return (
    <div style={cardStyle({ padding: 24, borderTop: `3px solid ${color}` })}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={18} color={color} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: cp.text }}>{title}</div>
          <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 2 }}>{desc}</div>
        </div>
      </div>
      {children}
      {action}
    </div>
  );
}

export default function CPAIEngine() {
  const { cp, cardStyle, btnGhost, btnPrimary } = useCPTheme();
  const [working,       setWorking]       = useState(false);
  const [toast,         setToast]         = useState(null);
  const [classifyLimit, setClassifyLimit] = useState(5);
  const [recordId,      setRecordId]      = useState("");
  const [results,       setResults]       = useState({});

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const run = useCallback(async (key, fn) => {
    setWorking(true);
    setResults(p => ({ ...p, [key]: null }));
    try {
      const res = await fn();
      setResults(p => ({ ...p, [key]: { type: "ok", label: "Success", data: res.data } }));
      showToast(`${key} completed`);
    } catch (e) {
      const msg = e?.response?.data?.detail || String(e);
      setResults(p => ({ ...p, [key]: { type: "error", label: "Error", data: msg } }));
      showToast(msg, "error");
    } finally {
      setWorking(false);
    }
  }, []);

  return (
    <CPLayout page="ai">
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 9999, background: toast.type === "error" ? cp.danger : cp.success, color: "#fff", padding: "12px 22px", borderRadius: 12, fontSize: 13, fontWeight: 600, boxShadow: "0 8px 32px rgba(0,0,0,0.3)", maxWidth: 420 }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(139,92,246,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Cpu size={22} color="#8b5cf6" />
        </div>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>AI Engine</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: 0 }}>AI provider health, classifier, and intelligence pipeline admin actions</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 20, marginTop: 28 }}>

        {/* AI Provider Test */}
        <ActionCard icon={Zap} title="Test Active AI Provider" desc="Ping the configured AI provider (openai / gemini / groq) set in backend .env" color="#8b5cf6" cp={cp} cardStyle={cardStyle}
          action={
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button type="button" onClick={() => run("ai_test", () => cpService.aiTest())} disabled={working} style={{ ...btnPrimary(working), flex: 1, justifyContent: "center" }}>
                {working ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Zap size={14} />}
                Test Active Provider
              </button>
              <button type="button" onClick={() => run("openai_test", () => cpService.openaiTest())} disabled={working} style={{ ...btnGhost(), flex: 1, justifyContent: "center" }}>
                <Zap size={14} /> Test OpenAI
              </button>
            </div>
          }
        >
          <ResultPanel result={results.ai_test}    cp={cp} cardStyle={cardStyle} />
          <ResultPanel result={results.openai_test} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Classify pending records */}
        <ActionCard icon={Play} title="Classify Pending Records" desc="Run AI classification on unclassified intelligence records" color={cp.accent} cp={cp} cardStyle={cardStyle}
          action={
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <div style={{ width: 90, flexShrink: 0 }}>
                <CPFormField label="Limit">
                  <CPInput
                    type="number"
                    value={classifyLimit}
                    onChange={e => setClassifyLimit(Number(e.target.value))}
                    min={1} max={50}
                  />
                </CPFormField>
              </div>
              <div style={{ flex: 1, display: "flex", alignItems: "flex-end" }}>
                <button type="button" onClick={() => run("classify_pending", () => cpService.classifyPending(classifyLimit))} disabled={working} style={{ ...btnPrimary(working), width: "100%", justifyContent: "center" }}>
                  <Play size={14} /> Run Classification
                </button>
              </div>
            </div>
          }
        >
          <ResultPanel result={results.classify_pending} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Classify single record */}
        <ActionCard icon={Cpu} title="Classify Record by ID" desc="Run AI classification on a specific intelligence record" color="#F58A24" cp={cp} cardStyle={cardStyle}
          action={
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <div style={{ flex: 1 }}>
                <CPFormField label="Record ID">
                  <CPInput
                    type="number"
                    value={recordId}
                    onChange={e => setRecordId(e.target.value)}
                    placeholder="e.g. 42"
                  />
                </CPFormField>
              </div>
              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <button type="button" onClick={() => run("classify_record", () => cpService.classifyRecord(recordId))} disabled={working || !recordId} style={btnPrimary(working || !recordId)}>
                  <Play size={14} /> Run
                </button>
              </div>
            </div>
          }
        >
          <ResultPanel result={results.classify_record} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Promote buffer */}
        <ActionCard icon={ArrowUpCircle} title="Promote Buffer" desc="Promote qualifying intelligence_buffer entries into intelligence_records" color="#10b981" cp={cp} cardStyle={cardStyle}
          action={
            <button type="button" onClick={() => run("promote", () => cpService.promoteBuffer())} disabled={working} style={{ ...btnPrimary(working), marginTop: 12, width: "100%", justifyContent: "center", background: working ? undefined : "linear-gradient(90deg,#10b981,#059669)" }}>
              <ArrowUpCircle size={14} /> Promote Buffer → Records
            </button>
          }
        >
          <ResultPanel result={results.promote} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Force sync (reset FAILED → PENDING) */}
        <ActionCard icon={RotateCcw} title="Force Sync" desc="Reset all FAILED intelligence records back to PENDING for retry" color={cp.warning} cp={cp} cardStyle={cardStyle}
          action={
            <button type="button" onClick={() => run("force_sync", () => cpService.forceSync())} disabled={working} style={{ ...btnGhost(), marginTop: 12, width: "100%", justifyContent: "center", borderColor: `${cp.warning}55`, color: cp.warning }}>
              <RotateCcw size={14} /> Force Sync
            </button>
          }
        >
          <ResultPanel result={results.force_sync} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Retry drift */}
        <ActionCard icon={AlertTriangle} title="Retry All Drift" desc="Re-queue all drift-flagged intelligence records back to PENDING" color={cp.danger} cp={cp} cardStyle={cardStyle}
          action={
            <button type="button" onClick={() => run("retry_drift", () => cpService.retryDrift())} disabled={working} style={{ ...btnGhost(), marginTop: 12, width: "100%", justifyContent: "center", borderColor: `${cp.danger}55`, color: cp.danger }}>
              <AlertTriangle size={14} /> Retry Drift Records
            </button>
          }
        >
          <ResultPanel result={results.retry_drift} cp={cp} cardStyle={cardStyle} />
        </ActionCard>

        {/* Purge synced */}
        <div style={{ gridColumn: "span 2" }}>
          <ActionCard icon={Trash2} title="Purge Synced Records" desc="Permanently delete all SYNCED intelligence records from the database. This cannot be undone." color={cp.danger} cp={cp} cardStyle={cardStyle}
            action={
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm("Delete ALL synced intelligence records? This cannot be undone.")) return;
                  run("purge", () => cpService.purgeSynced());
                }}
                disabled={working}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12, padding: "11px 20px", borderRadius: 10, border: `1px solid ${cp.danger}55`, background: `${cp.danger}10`, color: cp.danger, fontSize: 13, fontWeight: 700, cursor: working ? "not-allowed" : "pointer", width: "100%" }}
              >
                <Trash2 size={14} /> Purge All Synced Records
              </button>
            }
          >
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "10px 14px", borderRadius: 9, background: `${cp.warning}10`, border: `1px solid ${cp.warning}33` }}>
              <Info size={14} color={cp.warning} style={{ flexShrink: 0, marginTop: 1 }} />
              <span style={{ fontSize: 12, color: cp.textSecondary }}>Purge is irreversible. Only purge once records have been fully processed and archived externally.</span>
            </div>
            <ResultPanel result={results.purge} cp={cp} cardStyle={cardStyle} />
          </ActionCard>
        </div>
      </div>
    </CPLayout>
  );
}
