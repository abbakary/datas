import { useCPTheme } from "../useCPTheme";

const stopBubble = (e) => {
  e.stopPropagation();
};

export function CPFormField({ label, required, error, hint, children }) {
  const { cp } = useCPTheme();
  return (
    <div
      className="cp-form-field"
      style={{ display: "flex", flexDirection: "column", gap: 6 }}
      onMouseDown={stopBubble}
      onClick={stopBubble}
    >
      <label
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: error ? cp.danger : cp.textSecondary,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
        {required && <span style={{ color: cp.danger }}> *</span>}
      </label>
      {children}
      {hint && !error && (
        <span style={{ fontSize: 11, color: cp.textMuted, lineHeight: 1.4 }}>{hint}</span>
      )}
      {error && (
        <span style={{ fontSize: 11, color: cp.danger, fontWeight: 600 }}>{error}</span>
      )}
    </div>
  );
}

export function CPInput({ error, disabled, className = "", type = "text", ...props }) {
  return (
    <input
      type={type}
      autoComplete="off"
      spellCheck={false}
      {...props}
      disabled={!!disabled}
      className={[
        "cp-control",
        error ? "cp-control--error" : "",
        disabled ? "cp-control--disabled" : "",
        className,
      ].filter(Boolean).join(" ")}
      onMouseDown={stopBubble}
      onClick={stopBubble}
      onKeyDown={stopBubble}
    />
  );
}

export function CPSelect({ error, disabled, children, className = "", ...props }) {
  return (
    <select
      {...props}
      disabled={!!disabled}
      className={[
        "cp-control",
        error ? "cp-control--error" : "",
        disabled ? "cp-control--disabled" : "",
        className,
      ].filter(Boolean).join(" ")}
      onMouseDown={stopBubble}
      onClick={stopBubble}
    >
      {children}
    </select>
  );
}

export function CPTextarea({ error, disabled, className = "", rows = 3, ...props }) {
  return (
    <textarea
      rows={rows}
      {...props}
      disabled={!!disabled}
      className={[
        "cp-control",
        error ? "cp-control--error" : "",
        disabled ? "cp-control--disabled" : "",
        className,
      ].filter(Boolean).join(" ")}
      onMouseDown={stopBubble}
      onClick={stopBubble}
      style={{ resize: "vertical", minHeight: 72, ...props.style }}
    />
  );
}

/** Read-only field for diagnostics — never confused with inputs */
export function CPDetailItem({ label, value, span }) {
  const { cp } = useCPTheme();
  return (
    <div className="cp-detail-item" style={span ? { gridColumn: `span ${span}` } : undefined}>
      <div className="cp-detail-label">{label}</div>
      <div className="cp-detail-value" style={{ color: cp.text }}>
        {value ?? "—"}
      </div>
    </div>
  );
}
