import { useNavigate } from "react-router-dom";
import { Box, Card, CardContent, Typography } from "@mui/material";
import { Globe, TrendingUp } from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80";

function formatCurrency(amount, currency = "USD") {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

const TYPE_COLORS = {
  Export: { bg: "#EAF3DE", color: "#27500A" },
  Import: { bg: "#E6F1FB", color: "#0C447C" },
  "Re-export": { bg: "#FAEEDA", color: "#633806" },
  Transit: { bg: "#EEEDFE", color: "#3C3489" },
};
const getTypeStyle = (type) =>
  TYPE_COLORS[type] || { bg: "#F1EFE8", color: "#444441" };

/** Trade card — shared by Trade page and Imap sidebar */
export default function TradeCard({ trade, viewType, PRIMARY_COLOR, onOpen }) {
  const navigate = useNavigate();

  const tradeType = trade.type || "Export";
  const route = trade.partner
    ? `${trade.country || "?"} ↔ ${trade.partner}`
    : trade.country || "Global";
  const value = formatCurrency(trade.value, trade.currency);
  const growthRaw = trade.growth;
  const growthLabel =
    growthRaw != null ? `${growthRaw >= 0 ? "+" : ""}${growthRaw}%` : null;
  const isPos = growthRaw != null && growthRaw >= 0;
  const volume = trade.volume || "—";
  const transport = trade.transport || "—";
  const region = trade.region || "Global";
  const status = trade.status || "Active";
  const isActive = status === "Active";
  const tags = (trade.tags || []).slice(0, 3);
  const updatedAt = trade.updated_at
    ? new Date(trade.updated_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "2-digit",
      })
    : "—";
  const typeStyle = getTypeStyle(tradeType);

  const handleOpen = () => {
    if (onOpen) onOpen(trade);
    else navigate(`/public/trade/${trade.id}`, { state: { trade } });
  };

  // ── LIST ────────────────────────────────────────────────────────────────
  if (viewType === "list") {
    return (
      <Box
        onClick={handleOpen}
        sx={{
          display: "flex",
          backgroundColor: "var(--card-bg)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          overflow: "hidden",
          cursor: "pointer",
          transition: "border-color 0.2s",
          "&:hover": { borderColor: PRIMARY_COLOR },
        }}
      >
        {/* Thumbnail strip */}
        <Box
          sx={{
            width: 90,
            minWidth: 90,
            flexShrink: 0,
            backgroundImage: `url(${FALLBACK_IMAGE})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            position: "relative",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              px: 0.8,
              py: 0.3,
              borderRadius: "20px",
              fontSize: "10px",
              fontWeight: 700,
              backgroundColor: typeStyle.bg,
              color: typeStyle.color,
              lineHeight: 1.4,
            }}
          >
            {tradeType}
          </Box>
        </Box>

        {/* Body */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            p: 1.5,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <Box>
            {/* Title + Value */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 1,
                mb: 0.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.92rem",
                  fontWeight: 700,
                  color: "var(--text-dark)",
                  lineHeight: 1.35,
                  flex: 1,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {trade.title}
              </Typography>
              <Typography
                sx={{
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: "var(--text-dark)",
                  flexShrink: 0,
                }}
              >
                {value}
              </Typography>
            </Box>
            {/* Route */}
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}
            >
              <Globe size={12} color="var(--text-muted)" />
              <Typography
                sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
              >
                {route}
              </Typography>
            </Box>
            {/* Stats */}
            <Box sx={{ display: "flex", gap: 2 }}>
              {[
                { label: "Volume", val: volume, green: false },
                { label: "Transport", val: transport, green: false },
                { label: "Growth", val: growthLabel || "—", green: isPos },
                { label: "Region", val: region, green: false },
              ].map((s) => (
                <Box key={s.label}>
                  <Typography
                    sx={{
                      fontSize: "10px",
                      color: "var(--text-muted)",
                      lineHeight: 1.3,
                    }}
                  >
                    {s.label}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      color: s.green ? "#1D9E75" : "var(--text-dark)",
                      lineHeight: 1.3,
                    }}
                  >
                    {s.val}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
          {/* Footer */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              pt: 1,
              mt: 1,
              borderTop: "1px solid var(--border-color)",
            }}
          >
            <Box sx={{ display: "flex", gap: 0.5 }}>
              {tags.map((tag) => (
                <Box
                  key={tag}
                  sx={{
                    fontSize: "11px",
                    px: 0.8,
                    py: 0.2,
                    borderRadius: "20px",
                    backgroundColor: "var(--bg-secondary)",
                    color: "var(--text-muted)",
                  }}
                >
                  {tag}
                </Box>
              ))}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: isActive ? "#1D9E75" : "var(--text-muted)",
                  flexShrink: 0,
                }}
              />
              <Typography sx={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {status} · {updatedAt}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    );
  }

  // ── GRID ────────────────────────────────────────────────────────────────
  return (
    <Card
      onClick={handleOpen}
      sx={{
        borderRadius: "12px",
        overflow: "hidden",
        backgroundColor: "var(--card-bg)",
        border: "1px solid var(--border-color)",
        boxShadow: "none",
        cursor: "pointer",
        transition: "all 0.2s ease",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 24px rgba(97,197,195,0.13)",
          borderColor: PRIMARY_COLOR,
        },
      }}
    >
      {/* Thumbnail */}
      <Box
        sx={{
          height: 100,
          backgroundImage: `url(${FALLBACK_IMAGE})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: 8,
            left: 8,
            px: 1,
            py: 0.3,
            borderRadius: "20px",
            fontSize: "11px",
            fontWeight: 700,
            backgroundColor: typeStyle.bg,
            color: typeStyle.color,
          }}
        >
          {tradeType}
        </Box>
      </Box>

      <CardContent
        sx={{ p: 1.5, flex: 1, display: "flex", flexDirection: "column" }}
      >
        {/* Title */}
        <Typography
          sx={{
            fontSize: "0.88rem",
            fontWeight: 700,
            color: "var(--text-dark)",
            lineHeight: 1.4,
            mb: 0.5,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {trade.title}
        </Typography>

        {/* Route */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
          <Globe size={12} color="var(--text-muted)" />
          <Typography
            sx={{
              fontSize: "0.72rem",
              color: "var(--text-muted)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {route}
          </Typography>
        </Box>

        {/* Hero value + growth */}
        <Box sx={{ mb: 1 }}>
          <Typography
            sx={{
              fontSize: "1.15rem",
              fontWeight: 700,
              color: "var(--text-dark)",
              lineHeight: 1.2,
            }}
          >
            {value}
          </Typography>
          {growthLabel && (
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 0.4, mt: 0.3 }}
            >
              <TrendingUp size={12} color={isPos ? "#1D9E75" : "#dc2626"} />
              <Typography
                sx={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: isPos ? "#1D9E75" : "#dc2626",
                }}
              >
                {growthLabel} YoY
              </Typography>
            </Box>
          )}
        </Box>

        {/* Tags */}
        {tags.length > 0 && (
          <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mb: 1 }}>
            {tags.map((tag) => (
              <Box
                key={tag}
                sx={{
                  fontSize: "11px",
                  px: 0.8,
                  py: 0.2,
                  borderRadius: "20px",
                  backgroundColor: "var(--bg-secondary)",
                  color: "var(--text-muted)",
                }}
              >
                {tag}
              </Box>
            ))}
          </Box>
        )}

        {/* Meta 3-col */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 0.5,
            pt: 1,
            borderTop: "1px solid var(--border-color)",
            mb: 1,
          }}
        >
          {[
            { label: "Volume", val: volume },
            { label: "Transport", val: transport },
            { label: "Region", val: region },
          ].map((item) => (
            <Box key={item.label} sx={{ textAlign: "center" }}>
              <Typography
                sx={{
                  fontSize: "10px",
                  color: "var(--text-muted)",
                  lineHeight: 1.3,
                }}
              >
                {item.label}
              </Typography>
              <Typography
                sx={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: "var(--text-dark)",
                  lineHeight: 1.3,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {item.val}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Footer */}
        <Box
          sx={{
            mt: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pt: 1,
            borderTop: "1px solid var(--border-color)",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: isActive ? "#1D9E75" : "var(--text-muted)",
                flexShrink: 0,
              }}
            />
            <Typography
              sx={{
                fontSize: "11px",
                color: "var(--text-muted)",
                fontWeight: 600,
              }}
            >
              {status}
            </Typography>
          </Box>
          <Typography sx={{ fontSize: "11px", color: "var(--text-muted)" }}>
            {updatedAt}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
