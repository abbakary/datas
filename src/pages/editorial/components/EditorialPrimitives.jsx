import { useState } from "react";
import { Copy, Check } from "lucide-react";

export const EDITORIAL_AI = "#F58A24";
export const EDITORIAL_AI_DIM = "rgba(245,138,36,0.12)";
export const EDITORIAL_AI_GRAD = `linear-gradient(135deg, ${EDITORIAL_AI} 0%, #e0721a 100%)`;

export function EditorialStyles() {
  return (
    <style>{`
      .editorial-pill-btn:hover { background: rgba(245,138,36,0.08) !important; }
      .editorial-action-btn:hover:not(:disabled) {
        transform: scale(1.02);
        box-shadow: 0 4px 14px rgba(245,138,36,0.35) !important;
      }
    `}</style>
  );
}

export function FeaturePill({ active, onClick, icon: Icon, label, cp }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="editorial-pill-btn"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "7px 14px",
        borderRadius: 99,
        border: `1px solid ${active ? EDITORIAL_AI + "55" : cp.cardBorder}`,
        background: active ? EDITORIAL_AI_DIM : "transparent",
        color: active ? EDITORIAL_AI : cp.textMuted,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "all 0.15s",
      }}
    >
      {Icon && <Icon size={14} />}
      {label}
    </button>
  );
}

export function SectionCard({ title, subtitle, icon: Icon, cp, children, action }) {
  return (
    <section
      style={{
        background: cp.card,
        border: `1px solid ${cp.cardBorder}`,
        borderRadius: 18,
        padding: 20,
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          {Icon && (
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                flexShrink: 0,
                background: EDITORIAL_AI_DIM,
                border: `1px solid ${EDITORIAL_AI}33`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon size={18} color={EDITORIAL_AI} />
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: cp.text }}>{title}</h2>
            {subtitle && (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: cp.textMuted }}>{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function KpiCard({ label, value, cp, accent }) {
  return (
    <div
      style={{
        padding: "16px 18px",
        borderRadius: 16,
        background: cp.bgElevated,
        border: `1px solid ${cp.cardBorder}`,
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 700, color: cp.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, color: accent || cp.text, marginTop: 6, lineHeight: 1.1 }}>
        {value}
      </div>
    </div>
  );
}

export function CopyBtn({ text, cp }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        padding: "5px 10px",
        borderRadius: 20,
        border: `1px solid ${cp.cardBorder}`,
        background: cp.bgElevated,
        color: cp.textMuted,
        fontSize: 11,
        cursor: "pointer",
        fontFamily: "inherit",
      }}
    >
      {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function ChecklistItem({ label, done, cp }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          fontWeight: 800,
          background: done ? `${cp.success}18` : cp.bgElevated,
          color: done ? cp.success : cp.textMuted,
          border: `1px solid ${done ? cp.success + "44" : cp.cardBorder}`,
        }}
      >
        {done ? "✓" : "○"}
      </span>
      <span style={{ fontSize: 13, color: done ? cp.text : cp.textMuted, fontWeight: done ? 600 : 500 }}>
        {label}
      </span>
    </div>
  );
}

export function CPFormGrid({ children }) {
  return <div className="editorial-form-grid">{children}</div>;
}

export function CPFormFull({ children }) {
  return <div className="editorial-form-full">{children}</div>;
}
