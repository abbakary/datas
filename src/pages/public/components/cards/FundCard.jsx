import {
  Box,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Typography,
} from "@mui/material";
import {
  Calendar,
  CheckCircle,
  Clock,
  MoreVertical,
  Target,
  Users,
} from "lucide-react";

const PRIMARY = "#61C5C3";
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

function daysLeft(endDateStr) {
  if (!endDateStr) return null;
  const end = new Date(endDateStr);
  const now = new Date();
  const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : 0;
}

/** Fund card — shared by Funds page and Imap sidebar */
export default function FundCard({ fund, viewType, onOpen }) {
  const progress = fund.progress ?? 0;
  const isFunded = progress >= 100;
  const daysRemaining = daysLeft(fund.end_date);
  const isEndingSoon =
    daysRemaining !== null &&
    daysRemaining > 0 &&
    daysRemaining <= 7 &&
    !isFunded;

  const donor = fund.donor || fund.manager || "Unknown";
  const category = fund.category_name || fund.type || "Fund";

  const imageBadges = (
    <>
      {fund.type && (
        <Box
          sx={{
            position: "absolute",
            top: 8,
            left: 8,
            px: 1,
            py: 0.3,
            borderRadius: 1,
            backgroundColor:
              fund.type === "Grant"
                ? "#3b82f6"
                : fund.type === "Investment"
                  ? "#8b5cf6"
                  : fund.type === "Loan"
                    ? "#f59e0b"
                    : "#22c55e",
          }}
        >
          <Typography
            sx={{ fontSize: "0.7rem", fontWeight: 700, color: "#fff" }}
          >
            {fund.type}
          </Typography>
        </Box>
      )}
      {isFunded && (
        <Box
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            px: 1,
            py: 0.3,
            borderRadius: 1,
            backgroundColor: "#16a34a",
            display: "flex",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <CheckCircle size={11} color="#fff" />
          <Typography
            sx={{ fontSize: "0.7rem", fontWeight: 700, color: "#fff" }}
          >
            Funded!
          </Typography>
        </Box>
      )}
      {isEndingSoon && (
        <Box
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            px: 1,
            py: 0.3,
            borderRadius: 1,
            backgroundColor: "#dc2626",
            display: "flex",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Clock size={11} color="#fff" />
          <Typography
            sx={{ fontSize: "0.7rem", fontWeight: 700, color: "#fff" }}
          >
            {daysRemaining}d left
          </Typography>
        </Box>
      )}
    </>
  );

  const progressSection = (
    <Box sx={{ mb: viewType === "list" ? 0.8 : 1.5 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
        <Typography
          sx={{
            fontSize: "0.82rem",
            fontWeight: 700,
            color: "var(--text-dark)",
          }}
        >
          {formatCurrency(fund.disbursed, fund.currency)}
        </Typography>
        <Typography sx={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
          of {formatCurrency(fund.total_amount, fund.currency)}
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={progress}
        sx={{
          height: viewType === "list" ? 5 : 7,
          borderRadius: 4,
          backgroundColor: "#e5e7eb",
          "& .MuiLinearProgress-bar": {
            backgroundColor: isFunded ? "#16a34a" : PRIMARY,
            borderRadius: 4,
          },
        }}
      />
      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}>
        <Typography
          sx={{
            fontSize: "0.72rem",
            fontWeight: 700,
            color: isFunded ? "#16a34a" : PRIMARY,
          }}
        >
          {progress}% funded
        </Typography>
        {fund.status && (
          <Chip
            label={fund.status}
            size="small"
            sx={{
              height: 20,
              fontSize: "0.65rem",
              fontWeight: 700,
              backgroundColor:
                fund.status === "Active"
                  ? "#e0f2fe"
                  : fund.status === "Partially Disbursed"
                    ? "#fffbeb"
                    : fund.status === "Fully Disbursed"
                      ? "#f0fdf4"
                      : "#fef2f2",
              color:
                fund.status === "Active"
                  ? "#0284c7"
                  : fund.status === "Partially Disbursed"
                    ? "#f59e0b"
                    : fund.status === "Fully Disbursed"
                      ? "#16a34a"
                      : "#dc2626",
            }}
          />
        )}
      </Box>
    </Box>
  );

  // LIST VIEW
  if (viewType === "list") {
    return (
      <Card
        sx={{
          borderRadius: "12px",
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          boxShadow: "none",
          transition: "all 0.25s ease",
          cursor: "pointer",
          display: "flex",
          "&:hover": {
            boxShadow: "0 8px 24px rgba(97,197,195,0.13)",
            borderColor: PRIMARY,
          },
        }}
        onClick={onOpen}
      >
        <Box
          sx={{
            width: 180,
            flexShrink: 0,
            backgroundImage: `url(${FALLBACK_IMAGE})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            position: "relative",
          }}
        >
          {imageBadges}
        </Box>
        <CardContent
          sx={{
            p: 2,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minWidth: 0,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "var(--text-dark)",
                lineHeight: 1.35,
                mb: 0.3,
                display: "-webkit-box",
                WebkitLineClamp: 1,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {fund.title}
            </Typography>
            <Typography
              sx={{
                fontSize: "0.8rem",
                color: "#1f2937",
                fontWeight: 500,
                mb: 0.3,
              }}
            >
              {donor}
            </Typography>
            <Typography
              sx={{
                fontSize: "0.78rem",
                color: "var(--text-muted)",
                mb: 1,
                display: "-webkit-box",
                WebkitLineClamp: 1,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {category} â€¢ {fund.country || "Various"}
            </Typography>
            {progressSection}
          </Box>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              pt: 1,
              mt: 1,
              borderTop: "1px solid #e5e7eb",
              gap: 1,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Calendar size={13} color={PRIMARY} />
              <Typography
                sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}
              >
                {fund.start_date
                  ? `From ${new Date(fund.start_date).toLocaleDateString()}`
                  : "TBD"}
              </Typography>
            </Box>
            {fund.end_date && (
              <Typography
                sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}
              >
                to {new Date(fund.end_date).toLocaleDateString()}
              </Typography>
            )}
          </Box>
        </CardContent>
      </Card>
    );
  }

  // GRID VIEW
  return (
    <Card
      sx={{
        borderRadius: "12px",
        overflow: "hidden",
        border: "1px solid #e5e7eb",
        boxShadow: "none",
        transition: "all 0.25s ease",
        cursor: "pointer",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: "0 10px 24px rgba(97,197,195,0.13)",
          borderColor: PRIMARY,
        },
      }}
      onClick={onOpen}
    >
      <Box
        sx={{
          height: 160,
          backgroundImage: `url(${FALLBACK_IMAGE})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
        }}
      >
        {imageBadges}
      </Box>
      <CardContent sx={{ p: 2.5 }}>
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
              fontSize: "0.95rem",
              fontWeight: 700,
              color: "var(--text-dark)",
              lineHeight: 1.4,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {fund.title}
          </Typography>
          <MoreVertical size={16} color="#9ca3af" style={{ flexShrink: 0 }} />
        </Box>
        <Typography
          sx={{
            fontSize: "0.82rem",
            color: "#1f2937",
            fontWeight: 500,
            mb: 0.6,
          }}
        >
          {donor}
        </Typography>
        <Typography
          sx={{
            fontSize: "0.78rem",
            color: "var(--text-muted)",
            mb: 1.2,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {category} â€¢ {fund.country || "Various"}
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 0.6,
            mb: 1.4,
            pb: 1.4,
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          {[
            {
              icon: <Target size={12} color={PRIMARY} />,
              label: formatCurrency(fund.total_amount, fund.currency),
            },
            {
              icon: <Calendar size={12} color={PRIMARY} />,
              label: fund.end_date ? `${daysRemaining ?? 0}d left` : "Open",
            },
            {
              icon: <Users size={12} color={PRIMARY} />,
              label: fund.status || "Active",
            },
          ].map((item, i) => (
            <Box
              key={i}
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 0.3,
                p: 0.6,
                borderRadius: 1,
                backgroundColor: "#f9fafb",
              }}
            >
              {item.icon}
              <Typography
                sx={{
                  fontSize: "0.62rem",
                  color: "var(--text-muted)",
                  textAlign: "center",
                  lineHeight: 1.2,
                }}
              >
                {item.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {progressSection}
      </CardContent>
    </Card>
  );
}
