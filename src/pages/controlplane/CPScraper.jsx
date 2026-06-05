import { useState, useEffect, useCallback } from "react";
import {
  Radio, Play, Square, RefreshCw, Zap, Settings2,
  CheckCircle2, XCircle, Clock, Activity, FlaskConical,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { CPFormField, CPInput, CPSelect } from "./components/CPForm";
import SourceTestPanel from "./components/SourceTestPanel";
import { buildSourcePayload } from "./cpSourceUtils";
import { useCPTheme } from "./useCPTheme";

const POLL_MS = 5000;

function StatusDot({ running }) {
  const color = running ? "#10b981" : "#64748b";
  return (
    <span style={{
      display: "inline-block", width: 10, height: 10, borderRadius: "50%",
      background: color, boxShadow: running ? `0 0 8px ${color}` : "none",
      animation: running ? "pulse 1.8s ease-in-out infinite" : "none",
    }} />
  );
}

function StatBox({ label, value, color, sub, cp, cardStyle }) {
  return (
    <div style={cardStyle({ padding: "20px 24px", borderTop: `3px solid ${color}` })}>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{value ?? "—"}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: cp.textSecondary, marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export default function CPScraper() {
  const { cp, cardStyle, btnGhost, btnPrimary } = useCPTheme();
  const [status,   setStatus]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [working,  setWorking]  = useState(false);
  const [interval, setInterval_] = useState(300);
  const [toast,    setToast]    = useState(null);
  const [runLog,   setRunLog]   = useState([]);
  const [sources,  setSources]  = useState([]);
  const [selectedSource, setSelectedSource] = useState("");
  const [testing,  setTesting]  = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError,  setTestError]  = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const res = await cpService.scraperStatus();
      setStatus(res.data);
      if (res.data?.interval_seconds) setInterval_(res.data.interval_seconds);
    } catch (e) {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSources = useCallback(async () => {
    try {
      const res = await cpService.listSources({ page_size: 200 });
      const rows = (res.data?.data || []).filter(s => s.status === "active");
      setSources(rows);
      setSelectedSource(prev => prev || rows[0]?.institution_id || "");
    } catch (_) {
      setSources([]);
    }
  }, []);

  useEffect(() => {
    load();
    loadSources();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load, loadSources]);

  const handleStart = async () => {
    setWorking(true);
    try {
      const res = await cpService.scraperStart({ interval_seconds: Number(interval) });
      showToast(res.data?.message || "Scraper started");
      load();
    } catch (e) {
      showToast(e?.response?.data?.detail || "Start failed", "error");
    } finally { setWorking(false); }
  };

  const handleStop = async () => {
    setWorking(true);
    try {
      const res = await cpService.scraperStop();
      showToast(res.data?.message || "Scraper stopped");
      load();
    } catch (e) {
      showToast(e?.response?.data?.detail || "Stop failed", "error");
    } finally { setWorking(false); }
  };

  const handleRunOnce = async (institutionId = null) => {
    setWorking(true);
    const ts = new Date().toLocaleTimeString();
    const label = institutionId || "all active sources";
    try {
      const res = await cpService.scraperRunOnce(
        institutionId ? { institution_id: institutionId } : {}
      );
      const msg = res.data?.result?.message || res.data?.message || `Run complete for ${label}`;
      showToast(msg);
      setRunLog(p => [{ ts, msg, ok: true }, ...p.slice(0, 19)]);
      load();
    } catch (e) {
      const msg = e?.response?.data?.detail || "Run failed";
      showToast(msg, "error");
      setRunLog(p => [{ ts, msg, ok: false }, ...p.slice(0, 19)]);
    } finally { setWorking(false); }
  };

  const handleTestSource = async () => {
    const source = sources.find(s => s.institution_id === selectedSource);
    if (!source) {
      showToast("Select an active source to test", "error");
      return;
    }
    setTesting(true);
    setTestResult(null);
    setTestError(null);
    try {
      const res = await cpService.scraperTestSource(buildSourcePayload(source));
      setTestResult(res.data);
      const ts = new Date().toLocaleTimeString();
      if (res.data?.success) {
        showToast(`Test passed for ${source.institution_id}`);
        setRunLog(p => [{ ts, msg: `Test OK: ${source.institution_id}`, ok: true }, ...p.slice(0, 19)]);
      } else {
        showToast(res.data?.message || "Test failed", "error");
        setRunLog(p => [{ ts, msg: `Test failed: ${source.institution_id} — ${res.data?.message}`, ok: false }, ...p.slice(0, 19)]);
      }
    } catch (e) {
      const msg = e?.response?.data?.detail || "Test failed";
      setTestError(typeof msg === "string" ? msg : JSON.stringify(msg));
      showToast("Fetch test failed", "error");
    } finally {
      setTesting(false);
    }
  };

  const handleUpdateInterval = async () => {
    setWorking(true);
    try {
      await cpService.scraperConfig({ interval_seconds: Number(interval) });
      showToast(`Interval updated to ${interval}s`);
      load();
    } catch (e) {
      showToast(e?.response?.data?.detail || "Config update failed", "error");
    } finally { setWorking(false); }
  };

  const isRunning = status?.running === true;

  return (
    <CPLayout page="scraper">
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes spin { to { transform:rotate(360deg) } }
      `}</style>

      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 9999, background: toast.type === "error" ? cp.danger : cp.success, color: "#fff", padding: "12px 22px", borderRadius: 12, fontSize: 13, fontWeight: 600, boxShadow: "0 8px 32px rgba(0,0,0,0.3)", maxWidth: 420 }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(97,197,195,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Radio size={22} color={cp.accent} />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>Scraper Engine</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: isRunning ? "rgba(16,185,129,0.12)" : "rgba(100,116,139,0.12)", border: `1px solid ${isRunning ? "#10b98130" : "#64748b30"}`, borderRadius: 20, padding: "5px 14px" }}>
              <StatusDot running={isRunning} />
              <span style={{ fontSize: 12, fontWeight: 700, color: isRunning ? cp.success : cp.textMuted }}>
                {isRunning ? "RUNNING" : "STOPPED"}
              </span>
            </div>
          </div>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: 0 }}>
            Controls for the background RSS/CSS scraper — start, stop, configure, and trigger manual runs
          </p>
        </div>
        <button type="button" onClick={load} style={btnGhost()}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18, marginBottom: 28 }}>
        <StatBox label="Status"      value={isRunning ? "Running" : "Stopped"} color={isRunning ? cp.success : cp.textMuted} cp={cp} cardStyle={cardStyle} />
        <StatBox label="Interval"    value={status?.interval_seconds != null ? `${status.interval_seconds}s` : "—"} color={cp.accent} sub="Scrape cycle" cp={cp} cardStyle={cardStyle} />
        <StatBox label="Run Count"   value={status?.run_count ?? "—"}  color="#8b5cf6"  sub="Total runs this session" cp={cp} cardStyle={cardStyle} />
        <StatBox label="Last Run"    value={status?.last_run ? new Date(status.last_run).toLocaleTimeString() : "—"} color="#F58A24" sub="Most recent execution" cp={cp} cardStyle={cardStyle} />
      </div>

      {/* Controls + Config side by side */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        {/* Engine Controls */}
        <div style={cardStyle({ padding: 28 })}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 22 }}>
            <Activity size={18} color={cp.accent} />
            <span style={{ fontSize: 15, fontWeight: 800, color: cp.text }}>Engine Controls</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Start */}
            <button
              type="button"
              onClick={handleStart}
              disabled={working || isRunning}
              style={{
                ...btnPrimary(working || isRunning),
                justifyContent: "center",
                padding: "13px 0",
                fontSize: 14,
                background: isRunning ? "rgba(16,185,129,0.2)" : undefined,
              }}
            >
              <Play size={16} />
              {isRunning ? "Already Running" : "Start Scraper"}
            </button>

            {/* Stop */}
            <button
              type="button"
              onClick={handleStop}
              disabled={working || !isRunning}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                padding: "13px 0", borderRadius: 10, border: `1px solid ${cp.danger}44`,
                background: !isRunning ? "rgba(239,68,68,0.05)" : "rgba(239,68,68,0.12)",
                color: !isRunning ? cp.textMuted : cp.danger,
                fontSize: 14, fontWeight: 700, cursor: (!isRunning || working) ? "not-allowed" : "pointer",
              }}
            >
              <Square size={16} />
              Stop Scraper
            </button>

            {/* Run once — all */}
            <button
              type="button"
              onClick={() => handleRunOnce()}
              disabled={working}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                padding: "13px 0", borderRadius: 10, border: `1px solid ${cp.warning}44`,
                background: "rgba(245,158,11,0.08)", color: cp.warning,
                fontSize: 14, fontWeight: 700, cursor: working ? "not-allowed" : "pointer",
              }}
            >
              {working ? <RefreshCw size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Zap size={16} />}
              Run Once — All Active
            </button>
          </div>

          {/* Single-source test & run */}
          <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${cp.cardBorder}` }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
              Single Source
            </div>
            <CPFormField label="Source" hint="Test fetch or run once for one active source">
              <CPSelect
                value={selectedSource}
                onChange={(e) => { setSelectedSource(e.target.value); setTestResult(null); setTestError(null); }}
              >
                <option value="">Select source…</option>
                {sources.map(s => (
                  <option key={s.id} value={s.institution_id}>{s.institution_id}</option>
                ))}
              </CPSelect>
            </CPFormField>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
              <button
                type="button"
                onClick={handleTestSource}
                disabled={working || testing || !selectedSource}
                style={btnGhost()}
              >
                {testing ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : <FlaskConical size={14} />}
                Test Fetch
              </button>
              <button
                type="button"
                onClick={() => handleRunOnce(selectedSource)}
                disabled={working || !selectedSource}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  padding: "10px 0", borderRadius: 10, border: `1px solid ${cp.accent}44`,
                  background: cp.accentDim, color: cp.accent,
                  fontSize: 13, fontWeight: 700, cursor: (working || !selectedSource) ? "not-allowed" : "pointer",
                }}
              >
                <Zap size={14} /> Run Once
              </button>
            </div>

            <SourceTestPanel
              result={testResult}
              loading={testing}
              error={testError}
              cp={cp}
              cardStyle={cardStyle}
            />
          </div>

          {/* Raw status */}
          {status && (
            <div style={{ marginTop: 20, padding: "14px 16px", borderRadius: 10, background: cp.bgElevated, border: `1px solid ${cp.cardBorder}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Raw Status</div>
              <pre style={{ fontSize: 11, color: cp.textSecondary, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                {JSON.stringify(status, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Config */}
        <div style={cardStyle({ padding: 28 })}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 22 }}>
            <Settings2 size={18} color={cp.accent} />
            <span style={{ fontSize: 15, fontWeight: 800, color: cp.text }}>Configuration</span>
          </div>

          <CPFormField label="Scrape Interval (seconds)" hint="How often the scraper runs its cycle (minimum 1s)">
            <CPInput
              type="number"
              value={interval}
              onChange={(e) => setInterval_(e.target.value)}
              min={1}
              placeholder="300"
            />
          </CPFormField>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
            <button
              type="button"
              onClick={handleUpdateInterval}
              disabled={working}
              style={btnPrimary(working)}
            >
              <Settings2 size={14} /> Apply Interval
            </button>
            <button
              type="button"
              onClick={async () => {
                setWorking(true);
                try {
                  await cpService.scraperConfig({ enabled: true, interval_seconds: Number(interval) });
                  showToast("Config applied and scraper enabled");
                  load();
                } catch (e) {
                  showToast(e?.response?.data?.detail || "Failed", "error");
                } finally { setWorking(false); }
              }}
              disabled={working}
              style={btnGhost()}
            >
              <Play size={14} /> Apply & Start
            </button>
          </div>

          {/* Run log */}
          {runLog.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                Run Log
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 200, overflow: "auto" }}>
                {runLog.map((entry, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 12px", borderRadius: 8, background: entry.ok ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)", border: `1px solid ${entry.ok ? cp.success : cp.danger}22` }}>
                    {entry.ok
                      ? <CheckCircle2 size={13} color={cp.success} style={{ flexShrink: 0, marginTop: 1 }} />
                      : <XCircle size={13} color={cp.danger} style={{ flexShrink: 0, marginTop: 1 }} />
                    }
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 10, color: cp.textMuted }}>{entry.ts} — </span>
                      <span style={{ fontSize: 12, color: entry.ok ? cp.textSecondary : cp.danger, fontWeight: 500 }}>{entry.msg}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Info card */}
      <div style={cardStyle({ padding: "18px 22px", border: `1px solid ${cp.accent}33` })}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <Clock size={16} color={cp.accent} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: cp.textSecondary, lineHeight: 1.6 }}>
            <strong style={{ color: cp.text }}>How the scraper works</strong>
            <br />
            The engine loads all <em>active</em> sources, then extracts intelligence via RSS or Playwright/CSS scraping. Results are persisted to <code>intelligence_buffer</code>. Use <em>Test Fetch</em> to validate a source without saving, or <em>Run Once</em> to scrape and persist.
          </div>
        </div>
      </div>
    </CPLayout>
  );
}
