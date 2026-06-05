import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, AlertTriangle, CheckCircle2, XCircle, RefreshCw,
  Zap, Database, Clock, Radio, ArrowRight,
} from "lucide-react";
import {
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { num, useCPTheme } from "./useCPTheme";

const POLL_MS = 30000;

const DOMAIN_COLORS = ["#61C5C3","#F58A24","#8b5cf6","#10b981","#f59e0b","#ef4444"];

function KPICard({ icon: Icon, label, value, sub, color }) {
  const { cp, cardStyle } = useCPTheme();
  return (
    <div style={{
      ...cardStyle({ padding: "12px 16px", display: "flex", flexDirection: "row", gap: 12, alignItems: "center", position: "relative", overflow: "hidden" }),
      borderTop: `3px solid ${color}`,
    }}>
      <div style={{ width: 48, height: 48, borderRadius: 10, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: cp.text, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, fontWeight: 700, color: cp.textSecondary }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}

export default function CPDashboard() {
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost, chartTooltipStyle } = useCPTheme();
  const [summary,  setSummary]  = useState([]);   // per-source from /engine/intelligence/summary
  const [sources,  setSources]  = useState([]);
  const [drift,    setDrift]    = useState([]);
  const [health,   setHealth]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [lastPoll, setLastPoll] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [healthRes, sourcesRes, summaryRes, driftRes] = await Promise.allSettled([
        cpService.health(),
        cpService.listSources({ page_size: 100 }),
        cpService.stats(),           // GET /engine/intelligence/summary
        cpService.listBufferEntries({ drift_detected: true, page_size: 100 }),
      ]);
      if (healthRes.status   === "fulfilled") setHealth(healthRes.value.data);
      if (sourcesRes.status  === "fulfilled") setSources(sourcesRes.value.data?.data || []);
      if (summaryRes.status  === "fulfilled") setSummary(summaryRes.value.data?.sources || []);
      if (driftRes.status    === "fulfilled") setDrift(driftRes.value.data?.data || []);
      setLastPoll(new Date());
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, POLL_MS);
    return () => clearInterval(t);
  }, [fetchAll]);

  // Totals derived from /engine/intelligence/summary rows
  const totalRecords = summary.reduce((a, r) => a + num(r.total),   0);
  const totalSynced  = summary.reduce((a, r) => a + num(r.synced),  0);
  const totalPending = summary.reduce((a, r) => a + num(r.pending), 0);
  const totalDrift   = summary.reduce((a, r) => a + num(r.drifted), 0);

  const totalSources = sources.length;
  const activeSrc    = sources.filter(s => s.status === "active").length;
  const rssSrc       = sources.filter(s => s.rss_url).length;
  const cssSrc       = totalSources - rssSrc;
  const driftCount   = drift.length;

  // Domain pie from sources
  const domainMap = {};
  sources.forEach(s => { domainMap[s.domain] = (domainMap[s.domain] || 0) + 1; });
  const domainPie = Object.entries(domainMap).map(([name, value]) => ({ name, value }));

  // Per-source area chart data from summary
  const activityBar = summary.slice(0, 8).map(r => ({
    name: (r.institution_id || "").replace(/_/g, " ").slice(0, 12),
    total: num(r.total),
    synced: num(r.synced),
    pending: num(r.pending),
    drift: num(r.drifted),
  }));

  const perSource = summary.slice(0, 8);

  const isOnline = health?.status === "ok";

  if (loading) return (
    <CPLayout page="overview">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 400, gap: 12, color: cp.accent }}>
        <RefreshCw size={22} style={{ animation: "spin 1s linear infinite" }} />
        <span style={{ fontSize: 15, fontWeight: 600 }}>Loading Control Plane...</span>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </CPLayout>
  );

  return (
    <CPLayout page="overview">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>Control Plane Overview</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
            Live operational monitoring · auto-refreshes every 30s
            {lastPoll && <span style={{ color: "#475569" }}> · Last: {lastPoll.toLocaleTimeString()}</span>}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: isOnline ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${isOnline ? "#10b98130" : "#ef444430"}`, borderRadius: 10, padding: "8px 16px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: isOnline ? "#10b981" : "#ef4444", boxShadow: `0 0 8px ${isOnline ? "#10b981" : "#ef4444"}` }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: isOnline ? "#10b981" : "#ef4444" }}>
              {isOnline ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
          <button type="button" onClick={fetchAll} style={btnGhost()}>
            <RefreshCw size={14} color={cp.accent} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Row 1 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 24 }}>
        <KPICard icon={Database}      label="Total Sources"   value={totalSources}  sub={`${rssSrc} RSS · ${cssSrc} CSS`}  color="#61C5C3" />
        <KPICard icon={CheckCircle2}  label="Active Sources"  value={activeSrc}     sub={`${totalSources - activeSrc} inactive`} color="#10b981" />
        <KPICard icon={AlertTriangle} label="Drift Alerts"    value={driftCount}    sub="Buffer drift detected"            color="#f59e0b" />
        <KPICard icon={Activity}      label="Total Records"   value={totalRecords}  sub={`${totalSynced} synced`}          color="#8b5cf6" />
      </div>

      {/* KPI Row 2 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 32 }}>
        <KPICard icon={Zap}    label="Synced Records"  value={totalSynced}  sub="Successfully synced"  color="#10b981" />
        <KPICard icon={Clock}  label="Pending Sync"    value={totalPending} sub="Awaiting sync"        color="#F58A24" />
        <KPICard icon={XCircle} label="Drift Records"  value={totalDrift}   sub="Drifted in records"   color="#ef4444" />
        <KPICard icon={Radio}  label="Fetcher Split"   value={`${rssSrc}/${cssSrc}`} sub="RSS / CSS"   color="#61C5C3" />
      </div>

      {/* Charts Row - reworked: removed Per-Source Records and use dual-axis area styling */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, marginBottom: 28 }}>
        {/* Sync status as a Dual-Axis Area Chart */}
        <div style={cardStyle({ padding: 20 })}>
          <div style={{ fontSize: 14, fontWeight: 700, color: cp.text, marginBottom: 16 }}>Sync Status (Dual-Axis)</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={activityBar} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="syncTotalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#61C5C3" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#61C5C3" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="syncSyncedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="syncPendingGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F58A24" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#F58A24" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={cp.chartGrid} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11, color: cp.textSecondary, paddingTop: 12 }} />
              <Area type="natural" dataKey="total" name="Total" yAxisId="left" stroke="#61C5C3" strokeWidth={2.5} fill="url(#syncTotalGradient)" isAnimationActive={false} />
              <Area type="natural" dataKey="synced" name="Synced" yAxisId="right" stroke="#10b981" strokeWidth={2.5} fill="url(#syncSyncedGradient)" isAnimationActive={false} />
              <Area type="natural" dataKey="pending" name="Pending" yAxisId="right" stroke="#F58A24" strokeWidth={2.5} fill="url(#syncPendingGradient)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Domain breakdown converted to a simple Area view (top domains) */}
        <div style={cardStyle({ padding: 20 })}>
          <div style={{ fontSize: 14, fontWeight: 700, color: cp.text, marginBottom: 16 }}>Sources by Domain (Top)</div>
          {domainPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={domainPie.map((d, i) => ({ idx: i + 1, name: d.name, value: d.value }))}>
                <CartesianGrid strokeDasharray="3 3" stroke={cp.chartGrid} />
                <XAxis dataKey="name" tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: cp.textSecondary }} />
                <Area type="monotone" dataKey="value" name="Sources" stroke={cp.accent} fill={cp.accent} fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", fontSize: 13 }}>No domain data</div>
          )}
        </div>
      </div>

      {/* Bottom tables */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Per-source stats table */}
        <div style={cardStyle({ padding: 24 })}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: cp.text }}>Per-Source Stats</div>
            <button onClick={() => navigate("/controlplane/sources")} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", color: cp.accent, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Institution","Total","Synced","Drift"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: cp.textMuted, fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perSource.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: "24px 8px", textAlign: "center", color: "#475569" }}>No data yet</td></tr>
              ) : perSource.map((s, i) => (
                <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td style={{ padding: "10px 8px", color: cp.text, fontWeight: 600 }}>{s.institution_id}</td>
                  <td style={{ padding: "10px 8px", color: cp.textSecondary }}>{num(s.total)}</td>
                  <td style={{ padding: "10px 8px", color: cp.success }}>{num(s.synced)}</td>
                  <td style={{ padding: "10px 8px", color: num(s.drifted) > 0 ? cp.danger : cp.textMuted }}>{num(s.drifted)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Drift inbox preview */}
        <div style={cardStyle({ padding: 24 })}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: cp.text }}>Drift Inbox</div>
              {driftCount > 0 && <span style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>{driftCount}</span>}
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button type="button" onClick={() => navigate("/controlplane/extractions")} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", color: cp.accent, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                Extracted Feed <ArrowRight size={13} />
              </button>
              <button type="button" onClick={() => navigate("/controlplane/drift")} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", color: cp.accent, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                Repair <ArrowRight size={13} />
              </button>
            </div>
          </div>
          {drift.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 160, gap: 10 }}>
              <CheckCircle2 size={36} color="#10b981" />
              <span style={{ color: "#10b981", fontWeight: 700, fontSize: 14 }}>No drift detected</span>
              <span style={{ color: "#475569", fontSize: 12 }}>All sources extracting cleanly</span>
            </div>
          ) : drift.slice(0, 5).map((d, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", borderBottom: i < 4 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
              <AlertTriangle size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: cp.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.institution_id}</div>
                <div style={{ fontSize: 11, color: cp.textMuted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.raw_title || "Extraction failure"}</div>
              </div>
              <span style={{ fontSize: 10, color: "#475569", flexShrink: 0 }}>{d.sync_status}</span>
            </div>
          ))}
        </div>
      </div>
    </CPLayout>
  );
}
