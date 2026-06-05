import { Box, Card, CardContent, Chip, LinearProgress, Typography } from "@mui/material";
import {
  Calendar,
  CheckCircle,
  FileIcon,
  HardDrive,
  MapPin,
} from "lucide-react";

const statusColors = {
  Active: { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0" },
  Planning: { bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe" },
  Completed: { bg: "#f5f3ff", color: "#7c3aed", border: "#ddd6fe" },
  "On Hold": { bg: "#fef3c7", color: "#d97706", border: "#fde68a" },
  Cancelled: { bg: "#fee2e2", color: "#dc2626", border: "#fecaca" },
  Submitted: { bg: "#e0f2fe", color: "#0284c7", border: "#bae6fd" },
};

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) {
    const m = Math.floor(diff / 60);
    return `${m}${m === 1 ? " min" : " mins"} ago`;
  }
  if (diff < 86400) {
    const h = Math.floor(diff / 3600);
    return `${h}${h === 1 ? " hr" : " hrs"} ago`;
  }
  if (diff < 7 * 86400) {
    const d = Math.floor(diff / 86400);
    return `${d}${d === 1 ? " day" : " days"} ago`;
  }
  if (diff < 30 * 86400) {
    const w = Math.floor(diff / (7 * 86400));
    return `${w}${w === 1 ? " week" : " weeks"} ago`;
  }
  if (diff < 365 * 86400) {
    const mo = Math.floor(diff / (30 * 86400));
    return `${mo}${mo === 1 ? " month" : " months"} ago`;
  }
  const y = Math.floor(diff / (365 * 86400));
  return `${y}${y === 1 ? " year" : " years"} ago`;
}

/** Project card — shared by Project page and Imap sidebar */
export default function ProjectCard({ project, viewType, onOpen, PRIMARY, themeColors }) {
  const statusStyle = statusColors[project.status] || statusColors.Active;
  const tags = project.tags || [];
  const updatedAgo = timeAgo(project.updated_at);
  const author = project.requested_by || "Unknown";
  const category = project.category_name || project.type || "Project";
  const country = project.country || "";

  const fallbackImage =
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80";

  if (viewType === "list") {
    return (
      <Box
        sx={{
          display: "flex",
          gap: 2,
          p: 2,
          backgroundColor: "var(--card-bg)",
          border: `1px solid var(--border-color)`,
          borderRadius: "12px",
          transition: "all 0.25s ease",
          alignItems: "stretch",
          "&:hover": {
            boxShadow: "0 10px 24px rgba(97,197,195,0.12)",
            borderColor: PRIMARY,
          },
        }}
      >
        <Box
          sx={{
            width: 132,
            height: 96,
            borderRadius: "10px",
            backgroundImage: `url(${fallbackImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            flexShrink: 0,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              px: 0.8,
              py: 0.15,
              borderRadius: 0.8,
              backgroundColor: statusStyle.bg,
              border: `1px solid ${statusStyle.border}`,
            }}
          >
            <Typography
              sx={{
                fontSize: "0.66rem",
                fontWeight: 800,
                color: statusStyle.color,
              }}
            >
              {project.status}
            </Typography>
          </Box>
        </Box>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              onClick={() => onOpen(project)}
              sx={{
                fontSize: "0.98rem",
                fontWeight: 800,
                color: "var(--text-dark)",
                lineHeight: 1.35,
                cursor: "pointer",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                transition: "color 0.2s ease",
                "&:hover": { color: PRIMARY },
              }}
            >
              {project.title}
            </Typography>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.2,
                mt: 0.6,
                color: "var(--text-muted)",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.45 }}>
                <MapPin size={13} color={PRIMARY} />
                <Typography sx={{ fontSize: "0.78rem" }}>
                  {country || "—"}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.45 }}>
                <Calendar size={13} color={PRIMARY} />
                <Typography sx={{ fontSize: "0.78rem" }}>
                  {updatedAgo}
                </Typography>
              </Box>
            </Box>
            <Typography
              sx={{ mt: 0.7, fontSize: "0.78rem", color: "var(--text-muted)" }}
            >
              Owner:{" "}
              <span style={{ color: "var(--text-dark)", fontWeight: 700 }}>
                {author}
              </span>
            </Typography>
            {project.progress != null && (
              <Box sx={{ mt: 1 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mb: 0.4,
                  }}
                >
                  <Typography
                    sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
                  >
                    Progress
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: PRIMARY,
                    }}
                  >
                    {project.progress}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={project.progress}
                  sx={{
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: "var(--border-color)",
                    "& .MuiLinearProgress-bar": {
                      backgroundColor:
                        project.progress === 100 ? "#16a34a" : PRIMARY,
                      borderRadius: 3,
                    },
                  }}
                />
              </Box>
            )}
            {/* Tags below progress in list view */}
            {tags.length > 0 && (
              <Box
                sx={{
                  mt: 1,
                  pt: 1,
                  borderTop: `1px solid var(--border-color)`,
                  display: "flex",
                  gap: 0.6,
                  flexWrap: "wrap",
                }}
              >
                {tags.slice(0, 3).map((tag) => (
                  <Chip
                    key={tag}
                    size="small"
                    label={tag}
                    sx={{
                      height: 22,
                      borderRadius: "6px",
                      fontSize: "0.68rem",
                      backgroundColor: "var(--bg-secondary)",
                      color: "var(--text-muted)",
                    }}
                  />
                ))}
              </Box>
            )}
          </Box>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              mt: 1.2,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.55,
                color: "var(--text-muted)",
                fontSize: "0.8rem",
              }}
            >
              <CheckCircle size={14} color={PRIMARY} />
              <Typography sx={{ fontSize: "inherit", fontWeight: 600 }}>
                {category}
              </Typography>
            </Box>
            {project.priority && (
              <Box
                sx={{
                  px: 1.1,
                  py: 0.45,
                  borderRadius: 1,
                  backgroundColor: `${PRIMARY}14`,
                  color: PRIMARY,
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                Priority: {project.priority}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  }

  // Grid view
  return (
    <Card
      sx={{
        borderRadius: "12px",
        overflow: "hidden",
        border: `1px solid var(--border-color)`,
        boxShadow: "none",
        transition: "all 0.25s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 10px 24px rgba(97,197,195,0.12)",
          borderColor: PRIMARY,
        },
      }}
    >
      {/* Thumbnail */}
      <Box
        sx={{
          height: 132,
          backgroundImage: `url(${fallbackImage})`,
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
            py: 0.2,
            borderRadius: 0.8,
            backgroundColor: statusStyle.bg,
            border: `1px solid ${statusStyle.border}`,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.66rem",
              fontWeight: 700,
              color: statusStyle.color,
            }}
          >
            {project.status}
          </Typography>
        </Box>
      </Box>

      <CardContent sx={{ p: 2 }}>
        {/* Title */}
        <Typography
          onClick={() => onOpen(project)}
          sx={{
            fontSize: "0.95rem",
            fontWeight: 700,
            color: "var(--text-dark)",
            lineHeight: 1.4,
            cursor: "pointer",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            transition: "color 0.2s ease",
            mb: 0.5,
            "&:hover": { color: PRIMARY },
          }}
        >
          {project.title}
        </Typography>

        {/* Location + Date */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.1,
            color: "var(--text-muted)",
            mb: 0.8,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.45 }}>
            <MapPin size={13} color={PRIMARY} />
            <Typography sx={{ fontSize: "0.75rem" }}>
              {country || "—"}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.45 }}>
            <Calendar size={13} color={PRIMARY} />
            <Typography sx={{ fontSize: "0.75rem" }}>{updatedAgo}</Typography>
          </Box>
        </Box>

        {/* Owner */}
        <Typography
          sx={{ mb: 1, fontSize: "0.78rem", color: "var(--text-muted)" }}
        >
          Owner:{" "}
          <span style={{ color: "var(--text-dark)", fontWeight: 700 }}>
            {author}
          </span>
        </Typography>

        {/* Progress bar */}
        {project.progress != null && (
          <Box sx={{ mb: 1.2 }}>
            <Box
              sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}
            >
              <Typography
                sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
              >
                Progress
              </Typography>
              <Typography
                sx={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: project.progress === 100 ? "#16a34a" : PRIMARY,
                }}
              >
                {project.progress}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={project.progress}
              sx={{
                height: 5,
                borderRadius: 3,
                backgroundColor: "var(--border-color)",
                "& .MuiLinearProgress-bar": {
                  backgroundColor:
                    project.progress === 100 ? "#16a34a" : PRIMARY,
                  borderRadius: 3,
                },
              }}
            />
          </Box>
        )}

        {/* Category + priority row */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.9,
            flexWrap: "nowrap",
            pb: 1,
            borderBottom: `1px solid var(--border-color)`,
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          {[
            { icon: <FileIcon size={12} color={PRIMARY} />, label: category },
            {
              icon: <HardDrive size={12} color={PRIMARY} />,
              label: project.progress != null ? `${project.progress}%` : "—",
            },
          ].map((item, i) => (
            <Box
              key={i}
              sx={{ display: "flex", alignItems: "center", minWidth: 0 }}
            >
              {i > 0 && (
                <Box
                  sx={{
                    width: 4,
                    height: 4,
                    borderRadius: "50%",
                    backgroundColor: "var(--border-color)",
                    flexShrink: 0,
                    mr: 0.8,
                  }}
                />
              )}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.6,
                  minWidth: 0,
                }}
              >
                {item.icon}
                <Typography
                  sx={{
                    fontSize: "0.72rem",
                    color: "var(--text-muted)",
                    fontWeight: 500,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        {/* Tags row — below category/percentage line */}
        {tags.length > 0 && (
          <Box
            sx={{
              display: "flex",
              gap: 0.5,
              flexWrap: "wrap",
              mt: 1,
            }}
          >
            {tags.slice(0, 3).map((tag) => (
              <Chip
                key={tag}
                size="small"
                label={tag}
                sx={{
                  height: 20,
                  borderRadius: "6px",
                  fontSize: "0.66rem",
                  backgroundColor: "var(--bg-secondary)",
                  color: "var(--text-muted)",
                  "& .MuiChip-label": { px: 0.8 },
                }}
              />
            ))}
          </Box>
        )}

        {/* Footer row */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mt: 1,
            pt: 1,
            borderTop: `1px solid var(--border-color)`,
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.55,
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            <CheckCircle size={14} color={PRIMARY} />
            <span style={{ fontWeight: 600 }}>{category}</span>
          </Box>
          {project.priority && (
            <Box
              sx={{
                px: 1.1,
                py: 0.45,
                borderRadius: 1,
                backgroundColor: `${PRIMARY}14`,
                color: PRIMARY,
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              {project.priority}
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
