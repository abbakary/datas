import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Container,
  Typography,
  TextField,
  InputAdornment,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  Search,
  Wallet,
  Calendar,
  MoreVertical,
  Target,
  Clock,
  CheckCircle,
  ArrowUpRight,
  Plus,
  Send,
  Grid3x3,
  List,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import PageLayout from "../components/PageLayout";
import FundsFiltersPanel from "../components/FundsFiltersPanel";
import FundCard from "../components/cards/FundCard";
import fundRequestService from "../../../utils/fundRequestService";
import { useAuth } from "../../../context/AuthContext";
import { PUBLIC_API_BASE as API_BASE } from "../../../utils/publicApiBase";

const PAGE_SIZE = 12;
const PRIMARY = "#61C5C3";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80";

function fmtCount(n) {
  if (n == null) return "â€”";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function formatCurrency(amount, currency = "USD") {
  if (amount == null) return "â€”";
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

const getToken = () =>
  localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

function buildFundQuery({
  search,
  selectedCategory,
  selectedType,
  selectedRegion,
  selectedCountry,
  filters,
  page,
}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(PAGE_SIZE));
  params.set("sort_by", filters.sortBy || "created_at");
  params.set("sort_order", filters.sortOrder || "desc");

  const q = (filters.search || search || "").trim();
  if (q) params.set("search", q);

  if (selectedRegion) params.set("region", selectedRegion);
  if (selectedCountry) params.set("country", selectedCountry);
  if (selectedType && selectedType !== "All") params.set("type", selectedType);
  if (selectedCategory && selectedCategory !== "All Categories")
    params.set("category_name", selectedCategory);
  if (filters.status && filters.status !== "All")
    params.set("status", filters.status);

  return params.toString();
}

async function fetchFunds(queryString) {
  const res = await fetch(`${API_BASE}/public-funds/?${queryString}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export default function FundsPage() {
  const navigate = useNavigate();
  const { authUser, userId } = useAuth();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [viewType, setViewType] = useState("grid");
  const [isFiltersPanelOpen, setIsFiltersPanelOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    severity: "success",
    message: "",
  });
  const [latestRequest, setLatestRequest] = useState(null);

  const [funds, setFunds] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadMoreRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const topRef = useRef(null);

  const [categoryOptions, setCategoryOptions] = useState(["All Categories"]);

  const [filters, setFilters] = useState({
    search: "",
    status: "All",
    sortBy: "created_at",
    sortOrder: "desc",
  });
  const [appliedFilters, setAppliedFilters] = useState({ ...filters });

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Finance and Investment",
    dataType: "CSV",
    fundingType: "Grant",
    amount: "",
    amountCurrency: "USD",
    timeline: "0-30 days",
    company: "",
    contactName: "",
    contactEmail: "",
  });

  const refreshLatestRequest = useCallback(() => {
    if (!userId) {
      setLatestRequest(null);
      return;
    }
    setLatestRequest(fundRequestService.getLatestRequestByUser(String(userId)));
  }, [userId]);

  useEffect(() => {
    refreshLatestRequest();
  }, [refreshLatestRequest]);

  useEffect(() => {
    if (funds.length > 0) {
      const cats = new Set(funds.map((f) => f.category_name).filter(Boolean));
      setCategoryOptions(["All Categories", ...Array.from(cats)]);
    }
  }, [funds]);

  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setFunds([]);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setFunds([]);
  }, [
    appliedFilters,
    selectedCategory,
    selectedType,
    selectedRegion,
    selectedCountry,
  ]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const isFirstPage = page === 1;
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const qs = buildFundQuery({
          search,
          selectedCategory,
          selectedType,
          selectedRegion,
          selectedCountry,
          filters: appliedFilters,
          page,
        });
        const result = await fetchFunds(qs);
        if (!cancelled) {
          setFunds((prev) =>
            isFirstPage ? result.data : [...prev, ...result.data],
          );
          setTotalPages(result.total_pages);
          setTotal(result.total);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [
    page,
    appliedFilters,
    selectedCategory,
    selectedType,
    selectedRegion,
    selectedCountry,
    search,
  ]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !loadingMore && page < totalPages)
          setPage((p) => p + 1);
      },
      { rootMargin: "120px", threshold: 0.1 },
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [loadingMore, page, totalPages]);

  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const handleBackToTop = () => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }) ??
      window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sortOptions = [
    { value: "created_at", label: "Newest" },
    { value: "updated_at", label: "Recently Updated" },
    { value: "title", label: "Title" },
    { value: "total_amount", label: "Largest Amount" },
    { value: "progress", label: "Progress" },
    { value: "end_date", label: "Ending Soon" },
  ];

  const fundingTypes = ["All", "Grant", "Loan", "Donation", "Investment"];

  const handleApplyFilters = (newFilters) => {
    setAppliedFilters(newFilters);
    setIsFiltersPanelOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedCategory("All Categories");
    setSelectedType("All");
    setSelectedRegion("");
    setSelectedCountry("");
    setAppliedFilters({ ...filters, status: "All" });
    setSearch("");
  };

  const openRequest = () => {
    setForm((p) => ({
      ...p,
      company: p.company || authUser?.company || "",
      contactName: p.contactName || authUser?.full_name || authUser?.name || "",
      contactEmail: p.contactEmail || authUser?.email || "",
    }));
    setRequestOpen(true);
  };

  const validate = () => {
    const errors = [];
    if (!userId) errors.push("Please sign in first to request funding.");
    if (!form.title.trim()) errors.push("Title is required.");
    if (!form.description.trim()) errors.push("Description is required.");
    if (!form.company.trim()) errors.push("Company is required.");
    if (!form.contactName.trim()) errors.push("Contact name is required.");
    if (!form.contactEmail.trim() || !form.contactEmail.includes("@"))
      errors.push("A valid email is required.");
    if (!String(form.amount).trim() || Number(form.amount) <= 0)
      errors.push("Requested amount must be greater than 0.");
    return errors;
  };

  const submitFundRequest = () => {
    const errors = validate();
    if (errors.length) {
      setSnack({ open: true, severity: "error", message: errors[0] });
      return;
    }
    const req = fundRequestService.createRequest({
      userId: String(userId),
      userName: form.contactName.trim(),
      userEmail: form.contactEmail.trim(),
      company: form.company.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      dataType: form.dataType,
      fundingType: form.fundingType,
      amount: Number(form.amount),
      amountCurrency: form.amountCurrency,
      timeline: form.timeline,
    });
    setLatestRequest(req);
    setRequestOpen(false);
    setSnack({
      open: true,
      severity: "success",
      message: "Fund request submitted. Awaiting Admin/Editor review.",
    });
    refreshLatestRequest();
  };

  return (
    <PageLayout>
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: "var(--bg-gray)",
          py: 4,
          transition: "background-color 0.3s ease",
        }}
      >
        <Container maxWidth="xl">
          {/* Latest request banner */}
          {latestRequest && (
            <Card
              sx={{
                borderRadius: 2,
                border: `1px solid ${PRIMARY}55`,
                boxShadow: "none",
                mb: 3,
                backgroundColor: `${PRIMARY}10`,
              }}
            >
              <CardContent
                sx={{
                  p: 2.5,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Box>
                  <Typography
                    sx={{ fontWeight: 900, color: "var(--text-dark)" }}
                  >
                    Latest fund request
                  </Typography>
                  <Typography
                    sx={{
                      color: "var(--text-muted)",
                      fontSize: "0.9rem",
                      mt: 0.3,
                    }}
                  >
                    {latestRequest.title} â€¢ {latestRequest.amountCurrency}{" "}
                    {Number(latestRequest.amount || 0).toLocaleString()} â€¢{" "}
                    {latestRequest.timeline}
                  </Typography>
                </Box>
                <Chip
                  label={String(latestRequest.status).toUpperCase()}
                  size="small"
                  sx={{
                    fontWeight: 800,
                    backgroundColor:
                      latestRequest.status === "PENDING"
                        ? "#fffbeb"
                        : latestRequest.status === "APPROVED"
                          ? "#f0fdf4"
                          : latestRequest.status === "REJECTED"
                            ? "#fef2f2"
                            : "#f9fafb",
                    color:
                      latestRequest.status === "PENDING"
                        ? "#f59e0b"
                        : latestRequest.status === "APPROVED"
                          ? "#16a34a"
                          : latestRequest.status === "REJECTED"
                            ? "#dc2626"
                            : "#6b7280",
                  }}
                />
              </CardContent>
            </Card>
          )}

          {/* Controls Row */}
          <Box
            sx={{
              display: "flex",
              alignItems: { xs: "stretch", md: "center" },
              gap: 1,
              mb: 3,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ flex: 1, minWidth: { xs: "100%", md: 280 } }}>
              <TextField
                fullWidth
                placeholder="Search funding opportunities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                variant="outlined"
                sx={{
                  backgroundColor: "#fff",
                  borderRadius: "8px",
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    height: 44,
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search size={16} color="#6b7280" />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Box
              onClick={() => setIsFiltersPanelOpen(true)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.8,
                color: PRIMARY,
                cursor: "pointer",
                px: 1.2,
                py: 0.7,
                height: 44,
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                backgroundColor: "var(--card-bg)",
                flexShrink: 0,
                "&:hover": { backgroundColor: `${PRIMARY}10` },
              }}
            >
              <SlidersHorizontal size={16} />
              <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                Filter
              </Typography>
            </Box>

            <Select
              value={sortBy}
              onChange={(e) => {
                const val = e.target.value;
                setSortBy(val);
                setAppliedFilters((p) => ({ ...p, sortBy: val }));
              }}
              size="small"
              sx={{
                minWidth: 170,
                height: 44,
                backgroundColor: "var(--card-bg)",
                borderRadius: "8px",
                fontSize: "0.84rem",
                color: "var(--text-dark)",
                flexShrink: 0,
              }}
            >
              {sortOptions.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>

            <Box
              sx={{
                display: "flex",
                gap: 0.5,
                backgroundColor: "#fff",
                borderRadius: "8px",
                padding: "4px",
                border: "1px solid #e5e7eb",
              }}
            >
              {[
                { type: "grid", Icon: Grid3x3 },
                { type: "list", Icon: List },
              ].map(({ type, Icon }) => (
                <Box
                  key={type}
                  onClick={() => setViewType(type)}
                  sx={{
                    p: 0.8,
                    borderRadius: "6px",
                    backgroundColor:
                      viewType === type ? "#f9fafb" : "transparent",
                    border: viewType === type ? "1px solid #e5e7eb" : "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    "&:hover": { backgroundColor: "#f3f4f6" },
                  }}
                >
                  <Icon
                    size={18}
                    color={viewType === type ? PRIMARY : "#6b7280"}
                  />
                </Box>
              ))}
            </Box>
          </Box>

          {/* Category chips row */}
          {categoryOptions.length > 1 && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                mb: 3,
                flexWrap: "nowrap",
                overflowX: "auto",
                pb: 0.5,
              }}
            >
              {categoryOptions.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  onClick={() => setSelectedCategory(cat)}
                  variant={selectedCategory === cat ? "filled" : "outlined"}
                  sx={{
                    borderRadius: "6px",
                    fontSize: "0.82rem",
                    height: 30,
                    backgroundColor:
                      selectedCategory === cat ? PRIMARY : "var(--card-bg)",
                    color:
                      selectedCategory === cat ? "#fff" : "var(--text-dark)",
                    borderColor: "var(--border-color)",
                    flexShrink: 0,
                    "&:hover": {
                      backgroundColor:
                        selectedCategory === cat ? PRIMARY : "var(--hover-bg)",
                    },
                  }}
                />
              ))}
            </Box>
          )}

          {/* Funds Grid/List */}
          <Box ref={topRef}>
            {loading && (
              <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress size={36} sx={{ color: PRIMARY }} />
              </Box>
            )}
            {!loading && error && (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ color: "#f87171", fontWeight: 600, mb: 1 }}>
                  Failed to load funds
                </Typography>
                <Typography
                  sx={{ fontSize: "0.85rem", color: "var(--text-muted)" }}
                >
                  {error}
                </Typography>
                <Box
                  onClick={() => {
                    setPage(1);
                    setFunds([]);
                  }}
                  sx={{
                    mt: 2,
                    display: "inline-block",
                    px: 3,
                    py: 1,
                    backgroundColor: PRIMARY,
                    color: "#fff",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Retry
                </Box>
              </Box>
            )}
            {!loading && !error && (
              <>
                <Box
                  sx={{
                    display: viewType === "grid" ? "grid" : "flex",
                    gridTemplateColumns:
                      viewType === "grid"
                        ? {
                            xs: "1fr",
                            sm: "repeat(2,1fr)",
                            lg: "repeat(4,1fr)",
                          }
                        : undefined,
                    flexDirection: viewType === "list" ? "column" : undefined,
                    gap: 3,
                  }}
                >
                  {funds.length > 0 ? (
                    funds.map((fund) => (
                      <FundCard
                        key={fund.id}
                        fund={fund}
                        viewType={viewType}
                        onOpen={() =>
                          navigate(`/funds/${fund.id}`, { state: { fund } })
                        }
                      />
                    ))
                  ) : (
                    <Box
                      sx={{
                        textAlign: "center",
                        py: 8,
                        width: "100%",
                        gridColumn: "1 / -1",
                      }}
                    >
                      <Wallet
                        size={48}
                        color="#d1d5db"
                        style={{ margin: "0 auto 16px" }}
                      />
                      <Typography sx={{ color: "var(--text-muted)" }}>
                        No funding opportunities found
                      </Typography>
                    </Box>
                  )}
                </Box>

                {page < totalPages && (
                  <Box
                    ref={loadMoreRef}
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      mt: 5,
                      mb: 2,
                    }}
                  >
                    {loadingMore ? (
                      <CircularProgress size={28} sx={{ color: PRIMARY }} />
                    ) : (
                      <Box
                        onClick={() => setPage((p) => p + 1)}
                        sx={{
                          px: 3.5,
                          py: 1.2,
                          backgroundColor: PRIMARY,
                          color: "#fff",
                          borderRadius: "8px",
                          fontWeight: 600,
                          fontSize: "0.93rem",
                          cursor: "pointer",
                          transition: "all .2s ease",
                          border: `2px solid ${PRIMARY}`,
                          "&:hover": {
                            backgroundColor: "#50ada8",
                            transform: "translateY(-2px)",
                            boxShadow: "0 6px 16px rgba(97,197,195,0.2)",
                          },
                        }}
                      >
                        Load More
                      </Box>
                    )}
                  </Box>
                )}
              </>
            )}
          </Box>
        </Container>

        {/* Request Dialog */}
        <Dialog
          open={requestOpen}
          onClose={() => setRequestOpen(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle sx={{ fontWeight: 900 }}>
            Request Funding Support
          </DialogTitle>
          <DialogContent sx={{ pt: 2 }}>
            <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
              Your request will be reviewed by Admin/Editor and matched with the
              right funding guidance resources.
            </Alert>
            <Box sx={{ display: "grid", gap: 1.5 }}>
              <TextField
                label="Request title"
                placeholder="e.g. Funding for Healthcare Analytics Dataset Expansion"
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Describe your funding need"
                placeholder="What dataset are you building or improving, and why you need funding?"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                fullWidth
                multiline
                minRows={3}
              />
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                <TextField
                  select
                  label="Funding type"
                  value={form.fundingType}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fundingType: e.target.value }))
                  }
                  fullWidth
                >
                  {["Grant", "Investment", "Research Grant", "Crowdfund"].map(
                    (t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ),
                  )}
                </TextField>
                <TextField
                  select
                  label="Data type"
                  value={form.dataType}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, dataType: e.target.value }))
                  }
                  fullWidth
                >
                  {["CSV", "JSON", "Images", "Text", "API", "Mixed"].map(
                    (t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ),
                  )}
                </TextField>
              </Box>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                <TextField
                  label="Requested amount"
                  type="number"
                  inputProps={{ min: 1 }}
                  value={form.amount}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, amount: e.target.value }))
                  }
                  fullWidth
                />
                <TextField
                  select
                  label="Currency"
                  value={form.amountCurrency}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, amountCurrency: e.target.value }))
                  }
                  fullWidth
                >
                  {["USD", "EUR", "GBP"].map((c) => (
                    <MenuItem key={c} value={c}>
                      {c}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <TextField
                select
                label="Timeline"
                value={form.timeline}
                onChange={(e) =>
                  setForm((p) => ({ ...p, timeline: e.target.value }))
                }
                fullWidth
              >
                {["0-30 days", "1-3 months", "3-6 months", "6-12 months"].map(
                  (t) => (
                    <MenuItem key={t} value={t}>
                      {t}
                    </MenuItem>
                  ),
                )}
              </TextField>
              <TextField
                label="Company"
                value={form.company}
                onChange={(e) =>
                  setForm((p) => ({ ...p, company: e.target.value }))
                }
                fullWidth
              />
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 1.5,
                }}
              >
                <TextField
                  label="Contact name"
                  value={form.contactName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactName: e.target.value }))
                  }
                  fullWidth
                />
                <TextField
                  label="Contact email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactEmail: e.target.value }))
                  }
                  fullWidth
                />
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setRequestOpen(false)}
              sx={{ textTransform: "none", fontWeight: 800 }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={submitFundRequest}
              startIcon={<Send size={16} />}
              sx={{
                textTransform: "none",
                fontWeight: 900,
                backgroundColor: PRIMARY,
                boxShadow: "none",
                "&:hover": { backgroundColor: "#49b2b1", boxShadow: "none" },
              }}
            >
              Submit request
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={snack.open}
          autoHideDuration={4000}
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Alert
            onClose={() => setSnack((s) => ({ ...s, open: false }))}
            severity={snack.severity}
            sx={{ width: "100%" }}
          >
            {snack.message}
          </Alert>
        </Snackbar>

        <FundsFiltersPanel
          isOpen={isFiltersPanelOpen}
          onClose={() => setIsFiltersPanelOpen(false)}
          selectedCategory={selectedCategory}
          selectedType={selectedType}
          selectedRegion={selectedRegion}
          selectedCountry={selectedCountry}
          onCategoryChange={setSelectedCategory}
          onTypeChange={setSelectedType}
          onRegionChange={setSelectedRegion}
          onCountryChange={setSelectedCountry}
          onClear={handleClearFilters}
          categories={categoryOptions}
          fundingTypes={fundingTypes}
        />

        {/* Back to top */}
        {showBackToTop && (
          <Box
            onClick={handleBackToTop}
            sx={{
              position: "fixed",
              bottom: 24,
              right: 24,
              width: 48,
              height: 48,
              borderRadius: "50%",
              backgroundColor: PRIMARY,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              transition: "all 0.2s",
              "&:hover": { transform: "translateY(-3px)" },
            }}
          >
            <ArrowUpRight size={20} />
          </Box>
        )}
      </Box>
    </PageLayout>
  );
}
