import { Box, Typography } from "@mui/material";
import { MapPin, Star } from "lucide-react";
import { CATEGORY_CONFIG } from "../imapConstants";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=160&q=80";

function formatMeta(record, category) {
  if (category === "funds") {
    const parts = [
      record.type,
      record.country,
      record.status,
    ].filter(Boolean);
    return parts.join(" · ");
  }
  if (category === "trade") {
    const parts = [record.type, record.country, record.region].filter(Boolean);
    return parts.join(" · ");
  }
  const parts = [
    record.category_name || record.type,
    record.country,
    record.status,
  ].filter(Boolean);
  return parts.join(" · ");
}

function statusColor(status) {
  const s = (status || "").toLowerCase();
  if (s === "active" || s === "open") return "#137333";
  if (s === "completed" || s === "fully disbursed") return "#5f6368";
  return "#b06000";
}

export default function ImapSidebarResultRow({ marker, selected, onClick, onOpenDetail }) {
  const record = marker.raw;
  const cat = marker.category;
  const config = CATEGORY_CONFIG[cat];
  const title = record.title || "Untitled";
  const meta = formatMeta(record, cat);
  const snippet = (record.description || "").slice(0, 90);
  const status = record.status;
  const rating = record.rating ?? record.average_rating;

  return (
    <Box
      component="article"
      onClick={onClick}
      sx={{
        display: "flex",
        gap: 1.25,
        px: 2,
        py: 1.5,
        cursor: "pointer",
        borderBottom: "1px solid #e8eaed",
        bgcolor: selected ? "#f1f3f4" : "#fff",
        transition: "background 0.12s",
        "&:hover": { bgcolor: "#f8f9fa" },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          component="h3"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail?.();
          }}
          sx={{
            fontSize: "0.9rem",
            fontWeight: 600,
            color: "#1a0dab",
            lineHeight: 1.35,
            mb: 0.35,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          {title}
        </Typography>

        {rating != null && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 0.35 }}>
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 600 }}>
              {rating}
            </Typography>
            <Star size={12} fill="#fbbc04" color="#fbbc04" />
          </Box>
        )}

        {meta && (
          <Typography
            sx={{
              fontSize: "0.75rem",
              color: "#5f6368",
              lineHeight: 1.35,
              mb: 0.35,
            }}
          >
            {meta}
          </Typography>
        )}

        {status && (
          <Typography
            sx={{
              fontSize: "0.75rem",
              fontWeight: 500,
              color: statusColor(status),
              mb: snippet ? 0.35 : 0,
            }}
          >
            {status}
          </Typography>
        )}

        {snippet && (
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.5, mt: 0.25 }}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: `${config?.color || "#1a73e8"}22`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                mt: 0.15,
              }}
            >
              <MapPin size={10} color={config?.color} />
            </Box>
            <Typography
              sx={{
                fontSize: "0.72rem",
                color: "#5f6368",
                lineHeight: 1.35,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {snippet}
              {record.description?.length > 90 ? "…" : ""}
            </Typography>
          </Box>
        )}
      </Box>

      <Box
        component="img"
        src={record.image || record.thumbnail || FALLBACK_IMAGE}
        alt=""
        onError={(e) => {
          e.target.src = FALLBACK_IMAGE;
        }}
        sx={{
          width: 72,
          height: 72,
          borderRadius: 1,
          objectFit: "cover",
          flexShrink: 0,
          bgcolor: "#e8eaed",
        }}
      />
    </Box>
  );
}
