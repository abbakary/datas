import { useMemo, useCallback } from "react";
import { useTheme } from "../../context/ThemeContext";

const ACCENT = "#61C5C3";
const ORANGE = "#F58A24";
const SUCCESS = "#10B981";
const WARNING = "#F59E0B";
const DANGER = "#EF4444";

const PALETTES = {
  dark: {
    accent: ACCENT,
    accentDim: "rgba(97,197,195,0.15)",
    orange: ORANGE,
    bg: "#0B1018",
    bgElevated: "#121A27",
    card: "#1A2433",
    cardBorder: "rgba(97,197,195,0.18)",
    formBg: "#0F1724",
    formBgDisabled: "#0a0f16",
    formBorder: "rgba(97,197,195,0.28)",
    text: "#F1F5F9",
    textSecondary: "#94A3B8",
    textMuted: "#64748B",
    success: SUCCESS,
    warning: WARNING,
    danger: DANGER,
    chartGrid: "rgba(255,255,255,0.05)",
    tooltipBg: "#0d1117",
    rowHover: "rgba(255,255,255,0.02)",
    btnGhostBg: "rgba(255,255,255,0.06)",
  },
  light: {
    accent: "#0d9488",
    accentDim: "rgba(13,148,136,0.12)",
    orange: ORANGE,
    bg: "#F4F6FA",
    bgElevated: "#FFFFFF",
    card: "#FFFFFF",
    cardBorder: "rgba(13,148,136,0.22)",
    formBg: "#FFFFFF",
    formBgDisabled: "#F1F5F9",
    formBorder: "#CBD5E1",
    text: "#0F172A",
    textSecondary: "#475569",
    textMuted: "#64748B",
    success: "#059669",
    warning: "#D97706",
    danger: "#DC2626",
    chartGrid: "rgba(15,23,42,0.08)",
    tooltipBg: "#FFFFFF",
    rowHover: "rgba(13,148,136,0.04)",
    btnGhostBg: "#F8FAFC",
  },
};

/** MySQL / axios often returns counts as strings or null */
export function num(v) {
  if (v == null || v === "") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeStatsPayload(data) {
  if (!data) return { totals: {}, per_source: [] };
  const totals = data.totals || data;
  return {
    totals: {
      total_records: num(totals.total_records),
      total_synced:  num(totals.total_synced),
      total_pending: num(totals.total_pending),
      total_drift:   num(totals.total_drift),
    },
    per_source: (data.per_source || []).map((row) => ({
      institution_id: row.institution_id,
      total:    num(row.total),
      pending:  num(row.pending),
      synced:   num(row.synced),
      drifted:  num(row.drifted),
      last_seen: row.last_seen,
    })),
  };
}

export function useCPTheme() {
  const { isDarkMode } = useTheme();
  const cp = useMemo(() => PALETTES[isDarkMode ? "dark" : "light"], [isDarkMode]);

  const cardStyle = useCallback(
    (extra = {}) => ({
      background: cp.card,
      border: `1px solid ${cp.cardBorder}`,
      borderRadius: 16,
      ...extra,
    }),
    [cp]
  );

  const inputStyle = useCallback(
    (error = false, disabled = false) => ({
      width: "100%",
      boxSizing: "border-box",
      background: disabled ? cp.formBgDisabled : cp.formBg,
      border: `1px solid ${error ? cp.danger : cp.formBorder}`,
      borderRadius: 10,
      padding: "11px 14px",
      color: cp.text,
      fontSize: 13,
      outline: "none",
      fontFamily: "inherit",
      opacity: disabled ? 0.75 : 1,
      cursor: disabled ? "not-allowed" : "text",
    }),
    [cp]
  );

  const btnPrimary = useCallback(
    (disabled = false) => ({
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: "10px 20px",
      borderRadius: 10,
      border: "none",
      background: disabled
        ? "rgba(97,197,195,0.35)"
        : `linear-gradient(90deg, ${cp.accent}, ${isDarkMode ? "#49b2b1" : "#14b8a6"})`,
      color: "#04121D",
      fontSize: 13,
      fontWeight: 700,
      cursor: disabled ? "not-allowed" : "pointer",
    }),
    [cp.accent, isDarkMode]
  );

  const btnGhost = useCallback(
    () => ({
      display: "inline-flex",
      alignItems: "center",
      gap: 7,
      padding: "9px 16px",
      borderRadius: 10,
      background: cp.btnGhostBg,
      border: `1px solid ${cp.cardBorder}`,
      color: cp.textSecondary,
      fontSize: 13,
      fontWeight: 600,
      cursor: "pointer",
    }),
    [cp]
  );

  const chartTooltipStyle = useMemo(
    () => ({
      background: cp.tooltipBg,
      border: `1px solid ${cp.cardBorder}`,
      borderRadius: 10,
      color: cp.text,
      fontSize: 12,
    }),
    [cp]
  );

  return {
    cp,
    isDarkMode,
    cardStyle,
    inputStyle,
    btnPrimary,
    btnGhost,
    chartTooltipStyle,
  };
}
