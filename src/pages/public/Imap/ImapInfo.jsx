import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Typography,
} from "@mui/material";
import { ArrowLeft, MapPin } from "lucide-react";
import PageLayout from "../components/PageLayout";
import { CATEGORY_CONFIG } from "./imapConstants";
import { fetchImapRecord } from "./imapApi";

/**
 * Preview page for a map item — links to full project / fund / trade detail.
 * Route: /public/imap/:category/:id
 */
export default function ImapInfo() {
  const { category, id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const config = CATEGORY_CONFIG[category];

  useEffect(() => {
    if (!category || !id || !config) {
      setError("Invalid map item");
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchImapRecord(category, id)
      .then(setItem)
      .catch(() => setError("Item not found"))
      .finally(() => setLoading(false));
  }, [category, id, config]);

  const fullDetailPath = config?.fullDetailPath?.(id);

  return (
    <PageLayout>
      <Helmet>
        <title>
          {item?.title ? `${item.title} | Imap` : "Imap item"} | Dali Data
        </title>
      </Helmet>
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Button
          startIcon={<ArrowLeft size={18} />}
          onClick={() => navigate("/public/imap")}
          sx={{ mb: 2 }}
        >
          Back to map
        </Button>

        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        )}

        {error && <Typography color="error">{error}</Typography>}

        {!loading && item && (
          <Box>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              {item.title}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
              <Chip label={config.label} size="small" />
              {item.status && (
                <Chip label={item.status} size="small" variant="outlined" />
              )}
              {item.country && (
                <Chip
                  icon={<MapPin size={14} />}
                  label={item.country}
                  size="small"
                  variant="outlined"
                />
              )}
            </Box>
            {item.description && (
              <Typography variant="body1" color="text.secondary" paragraph>
                {item.description}
              </Typography>
            )}
            {fullDetailPath && (
              <Button
                variant="contained"
                sx={{ mt: 2, bgcolor: config.color }}
                onClick={() => navigate(fullDetailPath, { state: { item } })}
              >
                Open full {config.label.toLowerCase()} page
              </Button>
            )}
          </Box>
        )}
      </Container>
    </PageLayout>
  );
}
