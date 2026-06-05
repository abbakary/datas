import { CheckCircle2, XCircle, AlertTriangle, Rss, Code2, Loader2 } from "lucide-react";

export default function SourceTestPanel({ result, loading, error, cp, cardStyle }) {
  if (loading) {
    return (
      <div style={{
        ...cardStyle({ padding: "20px 22px", marginTop: 20 }),
        border: `1px solid ${cp.accent}44`,
        background: cp.accentDim,
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}>
        <Loader2 size={18} color={cp.accent} style={{ animation: "spin 1s linear infinite" }} />
        <span style={{ fontSize: 13, color: cp.text, fontWeight: 600 }}>
          Testing fetch — this may take up to 30 seconds for CSS/Playwright sources…
        </span>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        ...cardStyle({ padding: "16px 20px", marginTop: 20 }),
        border: `1px solid ${cp.danger}44`,
        background: `${cp.danger}10`,
      }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <XCircle size={18} color={cp.danger} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: cp.danger, marginBottom: 4 }}>Test failed</div>
            <div style={{ fontSize: 12, color: cp.textSecondary, lineHeight: 1.5 }}>{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const ok = result.success === true;
  const Icon = ok ? CheckCircle2 : AlertTriangle;
  const color = ok ? cp.success : cp.warning;
  const FetchIcon = result.fetcher === "RSS" ? Rss : Code2;

  return (
    <div style={{
      ...cardStyle({ padding: "20px 22px", marginTop: 20 }),
      border: `1px solid ${ok ? cp.success : cp.warning}44`,
      background: ok ? `${cp.success}08` : `${cp.warning}08`,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: result.items?.length ? 16 : 0 }}>
        <Icon size={20} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 800, color: cp.text }}>
              {ok ? "Fetch test passed" : "Fetch test failed"}
            </span>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 20,
              background: cp.bgElevated, color: cp.textMuted,
            }}>
              <FetchIcon size={10} /> {result.fetcher}
            </span>
            {result.item_count != null && (
              <span style={{ fontSize: 11, color: cp.textMuted }}>{result.item_count} item(s)</span>
            )}
          </div>
          <p style={{ fontSize: 12, color: cp.textSecondary, margin: 0, lineHeight: 1.5 }}>
            {result.message}
          </p>
          {result.drift_detected && !ok && (
            <p style={{ fontSize: 11, color: cp.warning, margin: "8px 0 0" }}>
              Selector or structural drift detected — review CSS selectors before saving.
            </p>
          )}
        </div>
      </div>

      {result.items?.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {result.items.map((item, i) => (
            <div key={i} style={{
              padding: "12px 14px", borderRadius: 10,
              background: cp.bgElevated, border: `1px solid ${item.fetch_error ? cp.danger + "33" : cp.cardBorder}`,
            }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: item.fetch_error ? cp.danger : cp.text, marginBottom: 4 }}>
                {item.title || "—"}
              </div>
              {item.date && (
                <div style={{ fontSize: 10, color: cp.textMuted, marginBottom: 6 }}>{item.date}</div>
              )}
              {item.content_preview && (
                <div style={{ fontSize: 11, color: cp.textSecondary, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                  {item.content_preview}
                </div>
              )}
              {item.source_url && (
                <div style={{ fontSize: 10, color: cp.textMuted, marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.source_url}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
