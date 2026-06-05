import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, AlertTriangle, CheckCircle2, XCircle, RefreshCw,
  Zap, Database, TrendingUp, Clock, Radio, BarChart2, ArrowRight,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { num, normalizeStatsPayload, useCPTheme } from "./useCPTheme";

const POLL_MS = 30000;

const STATUS_COLOR = {
  active:   { bg: "rgba(16,185,129,0.12)", text: "#10b981", dot: "#10b981" },
  degraded: { bg: "rgba(245,158,11,0.12)", text: "#f59e0b", dot: "#f59e0b" },
  halted:   { bg: "rgba(239,68,68,0.12)",  text: "#ef4444", dot: "#ef4444" },
  offline:  { bg: "rgba(100,116,139,0.12)",text: "#64748b", dot: "#64748b" },
};

const DOMAIN_COLORS = ["#61C5C3","#F58A24","#8b5cf6","#10b981","#f59e0b","#ef4444"];

function KPICard({ icon: Icon, label, value, sub, color, trend }) {
  const { cp, cardStyle } = useCPTheme();
  return (
    <div style={{
      ...cardStyle({ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 12, position: "relative", overflow: "hidden" }),
      borderTop: `3px solid ${color}`,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={22} color={color} />
        </div>
        {trend !== undefined && (
          <span style={{ fontSize: 12, fontWeight: 700, color: trend >= 0 ? cp.success : cp.danger, background: trend >= 0 ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)", padding: "3px 10px", borderRadius: 20 }}>
            {trend >= 0 ? "+" : ""}{trend}%
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: 32, fontWeight: 800, color: cp.text, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: cp.textSecondary, marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: cp.textMuted, marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const c = STATUS_COLOR[status] || STATUS_COLOR.offline;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: c.bg, color: c.text, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.06em" }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, boxShadow: `0 0 6px ${c.dot}` }} />
      {status}
    </span>
  );
}

export default function CPDashboard() {
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost, chartTooltipStyle } = useCPTheme();
  const [stats,    setStats]    = useState(null);
  const [sources,  setSources]  = useState([]);
  const [drift,    setDrift]    = useState([]);
  const [activity, setActivity] = useState([]);
  const [health,   setHealth]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [lastPoll, setLastPoll] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [statsRes, sourcesRes, driftRes, activityRes, healthRes] = await Promise.allSettled([
        cpService.stats(),
        cpService.listSources(),
        cpService.listBufferEntries({ drift_detected: true, page_size: 100 }),
        cpService.recentActivity(24),
        cpService.health(),
      ]);
      if (statsRes.status === "fulfilled") setStats(normalizeStatsPayload(statsRes.value.data || {}));
      if (sourcesRes.status  === "fulfilled") setSources(sourcesRes.value.data.data || sourcesRes.value.data.sources || []);
      if (driftRes.status    === "fulfilled") setDrift(driftRes.value.data.data || driftRes.value.data.records || []);
      if (activityRes.status === "fulfilled") setActivity(activityRes.value.data.activity || activityRes.value.data.data || []);
      if (healthRes.status   === "fulfilled") setHealth(healthRes.value.data);
      setLastPoll(new Date());
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, POLL_MS);
    return () => clearInterval(t);
  }, [fetchAll]);

  /* ── Derived metrics ── */
  const totalSources  = sources.length;
  const activeSrc     = sources.filter(s => s.status === "active").length;
  const degradedSrc   = sources.filter(s => s.status === "degraded").length;
  const rssSrc        = sources.filter(s => s.rss_url).length;
  const cssSrc        = totalSources - rssSrc;
  const driftCount    = drift.length;
  const totalRecords  = stats?.totals?.total_records ?? 0;
  const totalSynced   = stats?.totals?.total_synced  ?? 0;
  const totalPending  = stats?.totals?.total_pending ?? 0;
  const totalDrift    = stats?.totals?.total_drift   ?? driftCount;

  /* ── Domain breakdown for pie ── */
  const domainMap = {};
  sources.forEach(s => { domainMap[s.domain] = (domainMap[s.domain] || 0) + 1; });
  const domainPie = Object.entries(domainMap).map(([name, value]) => ({ name, value }));

  /* ── Activity bar chart ── */
  const activityBar = activity.slice(0, 8).map(a => ({
    name: a.institution_id?.replace(/_/g, " ").slice(0, 12),
    articles: num(a.new_articles),
  }));

  /* ── Per-source status for table ── */
  const perSource = (stats?.per_source || []).slice(0, 8);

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
      {/* ── Header bar ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: cp.text, margin: 0 }}>Control Plane Overview</h1>
          <p style={{ fontSize: 13, color: cp.textMuted, margin: "4px 0 0" }}>
            Live operational monitoring · auto-refreshes every 30s
            {lastPoll && <span style={{ color: "#475569" }}> · Last: {lastPoll.toLocaleTimeString()}</span>}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: health?.status === "healthy" ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)", border: `1px solid ${health?.status === "healthy" ? "#10b98130" : "#ef444430"}`, borderRadius: 10, padding: "8px 16px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: health?.status === "healthy" ? "#10b981" : "#ef4444", boxShadow: `0 0 8px ${health?.status === "healthy" ? "#10b981" : "#ef4444"}` }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: health?.status === "healthy" ? "#10b981" : "#ef4444" }}>
              {health?.status === "healthy" ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
          <button type="button" onClick={fetchAll} style={btnGhost()}>
            <RefreshCw size={14} color={cp.accent} /> Refresh
          </button>
        </div>
      </div>

      {/* ── KPI Row 1 ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 24 }}>
        <KPICard icon={Database}      label="Total Sources"    value={totalSources}  sub={`${rssSrc} RSS · ${cssSrc} CSS`}  color="#61C5C3" />
        <KPICard icon={CheckCircle2}  label="Active Sources"   value={activeSrc}     sub={`${degradedSrc} degraded`}         color="#10b981" />
        <KPICard icon={AlertTriangle} label="Drift Alerts"     value={driftCount}    sub="Needs attention"                   color="#f59e0b" />
        <KPICard icon={Activity}      label="Total Extracted"  value={totalRecords}  sub={`${totalSynced} synced`}           color="#8b5cf6" />
      </div>

      {/* ── KPI Row 2 ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 32 }}>
        <KPICard icon={Zap}       label="Synced Records"  value={totalSynced}   sub="Successfully pushed"  color="#10b981" />
        <KPICard icon={Clock}     label="Pending Sync"    value={totalPending}  sub="Awaiting push"        color="#F58A24" />
        <KPICard icon={XCircle}   label="Drift Records"   value={totalDrift}    sub="Extraction failures"  color="#ef4444" />
        <KPICard icon={Radio}     label="Fetcher Split"   value={`${rssSrc}/${cssSrc}`} sub="RSS / CSS"   color="#61C5C3" />
      </div>

      {/* ── Charts Row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 380px", gap: 20, marginBottom: 28 }}>
        {/* Activity bar */}
        <div style={cardStyle({ padding: 24 })}>
          <div style={{ fontSize: 14, fontWeight: 700, color: cp.text, marginBottom: 20 }}>24h Extraction Activity</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={activityBar} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke={cp.chartGrid} />
              <XAxis dataKey="name" tick={{ fill: cp.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: cp.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="articles" fill={cp.accent} radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Sync status area */}
        <div style={cardStyle({ padding: 24 })}>
          <div style={{ fontSize: 14, fontWeight: 700, color: cp.text, marginBottom: 20 }}>Sync Status Breakdown</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={[{ name: "Records", synced: totalSynced, pending: totalPending, drift: totalDrift }]} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke={cp.chartGrid} />
              <XAxis dataKey="name" tick={{ fill: cp.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: cp.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11, color: cp.textSecondary }} />
              <Bar dataKey="synced"  fill="#10b981" radius={[4,4,0,0]} />
              <Bar dataKey="pending" fill="#F58A24" radius={[4,4,0,0]} />
              <Bar dataKey="drift"   fill="#ef4444" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Domain pie */}
        <div style={cardStyle({ padding: 24 })}>
          <div style={{ fontSize: 14, fontWeight: 700, color: cp.text, marginBottom: 20 }}>Sources by Domain</div>
          {domainPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={domainPie} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {domainPie.map((_, i) => <Cell key={i} fill={DOMAIN_COLORS[i % DOMAIN_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 10, color: cp.textSecondary }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", fontSize: 13 }}>No domain data</div>
          )}
        </div>
      </div>

      {/* ── Per-source table ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Source stats table */}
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
                  <td style={{ padding: "10px 8px", color: cp.textSecondary }}>{s.total}</td>
                  <td style={{ padding: "10px 8px", color: cp.success }}>{s.synced}</td>
                  <td style={{ padding: "10px 8px", color: s.drifted > 0 ? cp.danger : cp.textMuted }}>{s.drifted}</td>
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
