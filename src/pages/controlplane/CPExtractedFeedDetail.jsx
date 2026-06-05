import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Typography,
  Stack,
  Chip,
  Divider,
  CircularProgress,
  Button,
  IconButton,
  Paper,
  Tooltip,
} from "@mui/material";
import {
  ArrowLeft,
  RefreshCw,
  ExternalLink,
  Database,
  Calendar,
  Globe,
  Hash,
  Shield,
  Info,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Link2,
} from "lucide-react";
import { cpService } from "../../utils/controlplaneApi";
import CPLayout from "./components/CPLayout";
import { useCPTheme } from "./useCPTheme";
import { normalizeIntelRow } from "./cpIntelligenceUtils";

/* ── status badge palette (adapted from CP theme) ── */
function ExtractionBadge({ ok, cp }) {
  return (
    <Chip
      label={ok ? "Extracted" : "Fetch Error"}
      icon={ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
      sx={{
        height: 24,
        borderRadius: "6px",
        fontSize: "0.75rem",
        fontWeight: 700,
        backgroundColor: ok ? `${cp.success}18` : `${cp.danger}18`,
        color: ok ? cp.success : cp.danger,
        border: `1px solid ${ok ? cp.success : cp.danger}33`,
        "& .MuiChip-icon": { color: "inherit" },
      }}
    />
  );
}

function DetailRow({ icon: Icon, label, value, cp }) {
  if (value === undefined || value === null) return null;
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 1.5,
        py: 1.5,
        borderBottom: `1px solid ${cp.cardBorder}`,
      }}
    >
      <Icon size={14} color={cp.accent} style={{ marginTop: 2, flexShrink: 0 }} />
      <Box sx={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 1 }}>
        <Typography sx={{ fontSize: "0.8rem", color: cp.textMuted, fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography
          sx={{
            fontSize: "0.82rem",
            color: cp.text,
            fontWeight: 600,
            textAlign: "right",
            wordBreak: "break-all",
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

export default function CPExtractedFeedDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cp, cardStyle, btnGhost } = useCPTheme();
  const location = useLocation();

  const isIntelligence = location.pathname.includes("/intelligence/");
  const backPath = isIntelligence ? "/controlplane/intelligence" : "/controlplane/extractions";
  const backLabel = isIntelligence ? "Back to Explorer" : "Back to Feed";

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRecord = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await cpService.getBufferEntry(id);
      setRecord(normalizeIntelRow(res.data.data || res.data));
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load record details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRecord();
  }, [fetchRecord]);

  if (loading) {
    return (
      <CPLayout>
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
          <CircularProgress size={32} sx={{ color: cp.accent }} />
        </Box>
      </CPLayout>
    );
  }

  if (error || !record) {
    return (
      <CPLayout>
        <Box sx={{ p: 4, textAlign: "center" }}>
          <Typography color="error" sx={{ mb: 2, fontWeight: 600 }}>{error || "Record not found"}</Typography>
          <Button
            startIcon={<ArrowLeft size={16} />}
            onClick={() => navigate(backPath)}
            sx={{ color: cp.accent, textTransform: "none" }}
          >
            {backLabel}
          </Button>
        </Box>
      </CPLayout>
    );
  }

  const ok = record.extraction_ok !== false;
  const created = record.created_at ? new Date(record.created_at).toLocaleString() : "—";

  return (
    <CPLayout>
      <Box sx={{ maxWidth: 1200, mx: "auto", pb: 6 }}>
        {/* Navigation Header */}
        <Box sx={{ mb: 3, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Button
            startIcon={<ArrowLeft size={18} />}
            onClick={() => navigate(backPath)}
            sx={{
              color: cp.textMuted,
              textTransform: "none",
              fontWeight: 600,
              fontSize: "0.9rem",
              "&:hover": { color: cp.accent, background: "transparent" },
            }}
          >
            {backLabel}
          </Button>
          <Button
            startIcon={<RefreshCw size={16} />}
            onClick={fetchRecord}
            sx={{ ...btnGhost(), fontSize: "0.85rem" }}
          >
            Refresh
          </Button>
        </Box>

        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 3 }}>
          {/* Main Content Area */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, sm: 4 },
                borderRadius: "16px",
                border: `1px solid ${cp.cardBorder}`,
                background: cp.card,
                mb: 3,
              }}
            >
              <Stack spacing={3}>
                {/* Header Info */}
                <Box>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                    <ExtractionBadge ok={ok} cp={cp} />
                    <Chip
                      label={record.sync_status || "PENDING"}
                      size="small"
                      sx={{
                        height: 24,
                        borderRadius: "6px",
                        fontSize: "0.7rem",
                        fontWeight: 800,
                        backgroundColor: cp.bgElevated,
                        color: cp.textSecondary,
                        textTransform: "uppercase",
                      }}
                    />
                  </Stack>
                  <Typography
                    variant="h4"
                    sx={{
                      fontSize: { xs: "1.5rem", sm: "1.85rem" },
                      fontWeight: 800,
                      color: cp.text,
                      lineHeight: 1.2,
                      mb: 1,
                    }}
                  >
                    {record.raw_title || record.institution_id}
                  </Typography>
                  <Typography sx={{ fontSize: "0.9rem", color: cp.textMuted, display: "flex", alignItems: "center", gap: 1 }}>
                    <Database size={14} />
                    Source: <span style={{ fontWeight: 700, color: cp.text }}>{record.institution_id}</span>
                  </Typography>
                </Box>

                <Divider sx={{ borderColor: cp.cardBorder }} />

                {/* Extracted Body Section */}
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      fontWeight: 800,
                      color: cp.accent,
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                      mb: 2,
                    }}
                  >
                    Extracted Content
                  </Typography>
                  <Box
                    sx={{
                      background: cp.bgElevated,
                      border: `1px solid ${cp.cardBorder}`,
                      borderRadius: "12px",
                      p: 3,
                      minHeight: 200,
                      maxHeight: 800,
                      overflow: "auto",
                      fontSize: "0.95rem",
                      lineHeight: 1.7,
                      color: cp.text,
                    }}
                  >
                    {ok && record.raw_content ? (
                      <Box
                        className="cp-extracted-html"
                        dangerouslySetInnerHTML={{ __html: record.raw_content }}
                        sx={{
                          "& p": { mb: 2 },
                          "& img": { maxWidth: "100%", height: "auto", borderRadius: "8px" },
                          "& a": { color: cp.accent },
                        }}
                      />
                    ) : (
                      <Typography
                        component="pre"
                        sx={{
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          fontFamily: "monospace",
                          fontSize: "0.85rem",
                          color: cp.danger,
                        }}
                      >
                        {record.raw_content || record.raw_title || "No content — fetch failed before extraction."}
                      </Typography>
                    )}
                  </Box>
                </Box>

                {/* Footer Links */}
                {record.source_url && (
                  <Box sx={{ pt: 1 }}>
                    <Button
                      variant="outlined"
                      href={record.source_url}
                      target="_blank"
                      rel="noreferrer"
                      startIcon={<ExternalLink size={16} />}
                      sx={{
                        borderColor: cp.cardBorder,
                        color: cp.text,
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "10px",
                        "&:hover": { borderColor: cp.accent, background: `${cp.accent}08` },
                      }}
                    >
                      Open Original Article
                    </Button>
                  </Box>
                )}
              </Stack>
            </Paper>
          </Box>

          {/* Sidebar Area */}
          <Box sx={{ width: { xs: "100%", md: 340 }, flexShrink: 0 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "16px",
                border: `1px solid ${cp.cardBorder}`,
                background: cp.card,
                position: "sticky",
                top: 24,
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.7rem",
                  fontWeight: 800,
                  color: cp.accent,
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  mb: 2.5,
                }}
              >
                Record Metadata
              </Typography>

              <Stack spacing={0.5}>
                <DetailRow icon={Hash} label="Record ID" value={String(record.id)} cp={cp} />
                <DetailRow icon={Shield} label="Trace ID" value={record.trace_id || "—"} cp={cp} />
                <DetailRow icon={Globe} label="Domain" value={record.domain || "—"} cp={cp} />
                <DetailRow icon={Info} label="Sync status" value={record.sync_status || "—"} cp={cp} />
                <DetailRow
                  icon={AlertTriangle}
                  label="Drift flag"
                  value={record.drift_detected ? "Yes (1)" : "No (0)"}
                  cp={cp}
                />
                <DetailRow icon={Calendar} label="Stored at" value={created} cp={cp} />
                <DetailRow icon={Calendar} label="Article date" value={record.raw_date || "—"} cp={cp} />
              </Stack>

              {record.source_url && (
                <Box sx={{ mt: 3, p: 2, borderRadius: "12px", background: cp.bgElevated, border: `1px solid ${cp.cardBorder}` }}>
                  <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: cp.textMuted, mb: 1, display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Link2 size={12} /> Source URL
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "0.78rem",
                      color: cp.accent,
                      wordBreak: "break-all",
                      lineHeight: 1.4,
                      textDecoration: "none",
                      display: "block",
                      "&:hover": { textDecoration: "underline" },
                    }}
                    component="a"
                    href={record.source_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {record.source_url}
                  </Typography>
                </Box>
              )}
            </Paper>
          </Box>
        </Box>
      </Box>
    </CPLayout>
  );
}
