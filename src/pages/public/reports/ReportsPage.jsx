import { useState, useEffect, useRef } from "react";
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
  Select,
  Modal,
  Fade,
  Backdrop,
  MenuItem,
  IconButton,
  Button,
  CircularProgress,
} from "@mui/material";
import {
  Search,
  FileText,
  Calendar,
  MapPin,
  FileIcon,
  HardDrive,
  Download,
  SlidersHorizontal,
  ArrowUpRight,
  Plus,
  X,
  Grid3x3,
  List,
} from "lucide-react";
import PageLayout from "../components/PageLayout";
import ReportsFiltersPanel from "../components/ReportsFiltersPanel";
import { useThemeColors } from "../../../utils/useThemeColors";
import { useAuth } from "../../../context/AuthContext";
import publicMarketplaceStore from "../../../utils/publicMarketplaceStore";
import reportRequestService from "../../../utils/reportRequestService";
import { PUBLIC_API_BASE as API_BASE } from "../../../utils/publicApiBase";

const PAGE_SIZE = 12;

function formatCurrency(amount, currency = "USD") {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function fmtCount(n) {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

const getToken = () =>
  localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

function buildReportQuery({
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
  if (selectedCategory && selectedCategory !== "All")
    params.set("category_name", selectedCategory);
  if (selectedType && selectedType !== "All Types")
    params.set("report_type", selectedType.toLowerCase());
  return params.toString();
}

async function fetchReports(queryString) {
  const res = await fetch(`${API_BASE}/public-reports/?${queryString}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export default function ReportsPage() {
  const navigate = useNavigate();
  const { authUser, userId } = useAuth();
  const themeColors = useThemeColors();
  const PRIMARY = themeColors.teal || "#61C5C3";

  const [reports, setReports] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedType, setSelectedType] = useState("All Types");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [viewType, setViewType] = useState("grid");
  const [isFiltersPanelOpen, setIsFiltersPanelOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    deadline: "",
    budget: "",
    priority: "Medium",
  });

  const [categoryOptions, setCategoryOptions] = useState(["All"]);
  const [reportTypes, setReportTypes] = useState(["All Types"]);
  const [filters, setFilters] = useState({
    search: "",
    sortBy: "created_at",
    sortOrder: "desc",
  });
  const [appliedFilters, setAppliedFilters] = useState({ ...filters });

  const loadMoreRef = useRef(null);
  const reportsTopRef = useRef(null);
  const searchDebounceRef = useRef(null);

  useEffect(() => {
    if (reports.length > 0) {
      const cats = new Set(reports.map((r) => r.category_name).filter(Boolean));
      setCategoryOptions(["All", ...Array.from(cats)]);
      const types = new Set(reports.map((r) => r.report_type).filter(Boolean));
      setReportTypes(["All Types", ...Array.from(types)]);
    }
  }, [reports]);

  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setReports([]);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setReports([]);
  }, [
    appliedFilters,
    selectedRegion,
    selectedCategory,
    selectedType,
    selectedCountry,
  ]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const isFirstPage = page === 1;
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      const catalogFallback = () =>
        publicMarketplaceStore.queryPublicReports({
          page,
          page_size: PAGE_SIZE,
          search,
          region: selectedRegion || undefined,
          country: selectedCountry || undefined,
          category_name:
            selectedCategory === "All" ? undefined : selectedCategory,
          report_type:
            selectedType === "All Types"
              ? undefined
              : String(selectedType).toLowerCase(),
          sort_by: appliedFilters.sortBy,
          sort_order: appliedFilters.sortOrder,
        });
      try {
        const qs = buildReportQuery({
          search,
          selectedCategory,
          selectedType,
          selectedRegion,
          selectedCountry,
          filters: appliedFilters,
          page,
        });
        const result = await fetchReports(qs);
        if (cancelled) return;
        let data = Array.isArray(result?.data) ? result.data : [];
        let total_pages = result?.total_pages ?? 1;
        let total_count = result?.total ?? 0;
        if (data.length === 0) {
          const loc = catalogFallback();
          data = loc.data;
          total_pages = loc.total_pages;
          total_count = loc.total;
        }
        setReports((prev) => (isFirstPage ? data : [...prev, ...data]));
        setTotalPages(total_pages);
        setTotal(total_count);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          const loc = catalogFallback();
          setReports((prev) =>
            isFirstPage ? loc.data : [...prev, ...loc.data],
          );
          setTotalPages(loc.total_pages);
          setTotal(loc.total);
          setError(loc.data.length ? null : err.message);
        }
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
    reportsTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    }) ?? window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sortOptions = [
    { value: "created_at", label: "Newest" },
    { value: "updated_at", label: "Recently Updated" },
    { value: "title", label: "Title" },
    { value: "total_views", label: "Most Viewed" },
    { value: "total_downloads", label: "Most Downloaded" },
    { value: "total_sales", label: "Most Sold" },
  ];

  const handleClearFilters = () => {
    setSelectedCategory("All");
    setSelectedType("All Types");
    setSelectedRegion("");
    setSelectedCountry("");
    setAppliedFilters({ ...filters });
  };
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setForm({
      title: "",
      description: "",
      deadline: "",
      budget: "",
      priority: "Medium",
    });
  };
  const handleInputChange = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value });
  const handleSubmit = () => {
    if (!form.title || !form.description) return;
    reportRequestService.createRequest({
      ...form,
      userId: userId != null ? String(userId) : "guest",
      userName:
        authUser?.full_name || authUser?.name || authUser?.username || "Guest",
      userEmail: authUser?.email || "",
    });
    alert(
      "Report request submitted. An editor will review it from the dashboard.",
    );
    handleCloseModal();
  };

  return (
    <PageLayout>
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: "var(--bg-gray)",
          pt: 3,
          pb: 4,
        }}
      >
        <Container maxWidth="xl">
          <Box ref={reportsTopRef}>
            {/* Controls */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: { xs: "stretch", lg: "center" },
                gap: 2,
                mb: 3,
                flexWrap: "wrap",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flex: 1,
                  alignItems: "center",
                  gap: 1,
                  flexWrap: "wrap",
                  justifyContent: "flex-end",
                }}
              >
                <Box sx={{ flex: 1, minWidth: { xs: "100%", md: 280 } }}>
                  <TextField
                    fullWidth
                    placeholder="Search reports, topics, owners..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    variant="outlined"
                    sx={{
                      backgroundColor: "var(--card-bg)",
                      borderRadius: "10px",
                      "& .MuiOutlinedInput-root": {
                        borderRadius: "10px",
                        height: 44,
                        fontSize: "0.95rem",
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search size={18} color={themeColors.textMuted} />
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
                  value={appliedFilters.sortBy}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFilters((p) => ({ ...p, sortBy: val }));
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
                  {sortOptions.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </Select>
              </Box>
              <Box
                sx={{
                  display: "flex",
                  gap: 0.5,
                  backgroundColor: "var(--card-bg)",
                  borderRadius: "8px",
                  padding: "4px",
                  border: "1px solid var(--border-color)",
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
                        viewType === type
                          ? "var(--bg-secondary)"
                          : "transparent",
                      border:
                        viewType === type
                          ? "1px solid var(--border-color)"
                          : "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      "&:hover": { backgroundColor: "var(--hover-bg)" },
                    }}
                  >
                    <Icon
                      size={18}
                      color={
                        viewType === type ? PRIMARY : themeColors.textMuted
                      }
                    />
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Category chips */}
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
                          selectedCategory === cat
                            ? PRIMARY
                            : "var(--hover-bg)",
                      },
                    }}
                  />
                ))}
              </Box>
            )}

            {/* Grid/List */}
            {loading && (
              <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress size={36} sx={{ color: PRIMARY }} />
              </Box>
            )}
            {!loading && error && (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ color: "#f87171", fontWeight: 600, mb: 1 }}>
                  Failed to load reports
                </Typography>
                <Typography
                  sx={{ fontSize: "0.85rem", color: "var(--text-muted)" }}
                >
                  {error}
                </Typography>
                <Box
                  onClick={() => {
                    setPage(1);
                    setReports([]);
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
                            md: "repeat(4,1fr)",
                          }
                        : undefined,
                    flexDirection: viewType === "list" ? "column" : undefined,
                    gap: 2,
                  }}
                >
                  {reports.length > 0 ? (
                    reports.map((report) => (
                      <ReportCard
                        key={report.id}
                        report={report}
                        viewType={viewType}
                        onOpen={() =>
                          navigate(`/public/reports/${report.id}`, {
                            state: { report },
                          })
                        }
                        PRIMARY={PRIMARY}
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
                      <FileText
                        size={48}
                        color="var(--border-color)"
                        style={{ margin: "0 auto 16px" }}
                      />
                      <Typography sx={{ color: "var(--text-muted)" }}>
                        No reports found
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
      </Box>

      {/* Request Modal */}
      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        closeAfterTransition
        BackdropComponent={Backdrop}
        BackdropProps={{
          timeout: 500,
          sx: { backgroundColor: "rgba(17,24,39,0.7)" },
        }}
      >
        <Fade in={isModalOpen}>
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%,-50%)",
              width: { xs: "90%", sm: 550 },
              bgcolor: "var(--card-bg)",
              borderRadius: 3,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
              p: 0,
              overflow: "hidden",
              outline: "none",
            }}
          >
            <Box
              sx={{
                px: 3,
                py: 2.5,
                backgroundColor: themeColors.isDarkMode
                  ? "rgba(30,41,59,0.5)"
                  : "#f9fafb",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography sx={{ fontSize: "1.05rem", fontWeight: 800 }}>
                Request Custom Report
              </Typography>
              <IconButton onClick={handleCloseModal} size="small">
                <X size={20} />
              </IconButton>
            </Box>
            <Box
              sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}
            >
              <TextField
                fullWidth
                label="Report Title / Topic"
                value={form.title}
                onChange={handleInputChange("title")}
                required
              />
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Detailed Requirements"
                value={form.description}
                onChange={handleInputChange("description")}
                required
              />
              <Box
                sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}
              >
                <TextField
                  fullWidth
                  label="Budget (USD)"
                  type="number"
                  value={form.budget}
                  onChange={handleInputChange("budget")}
                />
                <TextField
                  fullWidth
                  select
                  label="Priority"
                  value={form.priority}
                  onChange={handleInputChange("priority")}
                >
                  {["Low", "Medium", "High", "Urgent"].map((v) => (
                    <MenuItem key={v} value={v}>
                      {v}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <TextField
                fullWidth
                label="Deadline"
                type="date"
                value={form.deadline}
                onChange={handleInputChange("deadline")}
                InputLabelProps={{ shrink: true }}
              />
              <Button
                fullWidth
                variant="contained"
                onClick={handleSubmit}
                disabled={!form.title || !form.description}
                sx={{
                  mt: 1,
                  py: 1.5,
                  backgroundColor: PRIMARY,
                  "&:hover": { opacity: 0.9 },
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: 2,
                  boxShadow: "none",
                }}
              >
                Submit Request
              </Button>
            </Box>
          </Box>
        </Fade>
      </Modal>

      <ReportsFiltersPanel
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
        reportTypes={reportTypes}
      />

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
    </PageLayout>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ReportCard — redesigned with professional hierarchy
// ─────────────────────────────────────────────────────────────────────────────
function ReportCard({ report, viewType, onOpen, PRIMARY }) {
  // Pricing
  let priceInfo = null;
  if (report.pricing && report.pricing.length > 0) {
    const active = report.pricing.find((p) => p.is_active) || report.pricing[0];
    if (active)
      priceInfo = {
        price: active.price,
        currency: active.currency,
        license: active.license_type,
      };
  }
  const priceLabel = priceInfo
    ? formatCurrency(priceInfo.price, priceInfo.currency)
    : "Contact";
  const licenseLabel = priceInfo?.license || report.license_type || "Standard";
  const isPriced = !!priceInfo;

  // File info
  let fileLabel = report.file_format || "File";
  let sizeLabel = "—";
  let downloadsLabel = fmtCount(report.total_downloads);
  if (report.resources && report.resources.length > 0) {
    const r = report.resources[0];
    fileLabel = r.resource_type || fileLabel;
    sizeLabel = r.file_size_human || sizeLabel;
  }

  const updatedAt = report.updated_at
    ? new Date(report.updated_at).toLocaleDateString("en-GB", {
        month: "short",
        year: "numeric",
      })
    : "—";
  const country = report.country || "—";
  const reportType = report.report_type || "Report";
  const tags = (report.tags || []).slice(0, 2);
  const thumbnail =
    report.thumbnail ||
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80";

  // Teal palette constants
  const TEAL_BG = "#E1F5EE";
  const TEAL_DARK = "#0F6E56";
  const TEAL_MID = "#1D9E75";

  // ── LIST ──────────────────────────────────────────────────────────────────
  if (viewType === "list") {
    return (
      <Box
        onClick={onOpen}
        sx={{
          display: "flex",
          backgroundColor: "var(--card-bg)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          overflow: "hidden",
          cursor: "pointer",
          transition: "border-color 0.2s",
          "&:hover": { borderColor: PRIMARY },
        }}
      >
        {/* Thumb */}
        <Box
          sx={{
            width: 88,
            minWidth: 88,
            flexShrink: 0,
            position: "relative",
            background: TEAL_BG,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${thumbnail})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.25,
            }}
          />
          <FileText
            size={28}
            color={TEAL_DARK}
            style={{ position: "relative", zIndex: 1, opacity: 0.7 }}
          />
          <Box
            sx={{
              position: "absolute",
              top: 6,
              left: 6,
              px: 0.7,
              py: 0.3,
              borderRadius: "20px",
              fontSize: "9px",
              fontWeight: 700,
              backgroundColor: "rgba(255,255,255,0.88)",
              color: TEAL_DARK,
              lineHeight: 1.4,
            }}
          >
            {reportType}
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
            {/* Title + Price */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 1,
                mb: 0.4,
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  color: "var(--text-dark)",
                  lineHeight: 1.35,
                  flex: 1,
                  display: "-webkit-box",
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {report.title}
              </Typography>
              <Typography
                sx={{
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  color: isPriced ? TEAL_DARK : "var(--text-muted)",
                  flexShrink: 0,
                }}
              >
                {priceLabel}
              </Typography>
            </Box>

            {/* Country + Date */}
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 0.8, mb: 0.8 }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
                <MapPin size={11} color="var(--text-muted)" />
                <Typography
                  sx={{ fontSize: "11px", color: "var(--text-muted)" }}
                >
                  {country}
                </Typography>
              </Box>
              <Typography
                sx={{ fontSize: "11px", color: "var(--border-color)" }}
              >
                ·
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
                <Calendar size={11} color="var(--text-muted)" />
                <Typography
                  sx={{ fontSize: "11px", color: "var(--text-muted)" }}
                >
                  {updatedAt}
                </Typography>
              </Box>
            </Box>

            {/* Summary */}
            {report.summary && (
              <Typography
                sx={{
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  lineHeight: 1.5,
                  mb: 0.8,
                  display: "-webkit-box",
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {report.summary}
              </Typography>
            )}

            {/* Stats */}
            <Box sx={{ display: "flex", gap: 2 }}>
              {[
                { label: "Format", val: fileLabel },
                { label: "Size", val: sizeLabel },
                { label: "Downloads", val: downloadsLabel },
                { label: "License", val: licenseLabel },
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
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "var(--text-dark)",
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
                    fontSize: "10px",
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
                  backgroundColor: TEAL_MID,
                  flexShrink: 0,
                }}
              />
              <Typography sx={{ fontSize: "11px", color: "var(--text-muted)" }}>
                Available
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    );
  }

  // ── GRID ──────────────────────────────────────────────────────────────────
  return (
    <Card
      onClick={onOpen}
      sx={{
        borderRadius: "12px",
        overflow: "hidden",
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
          borderColor: PRIMARY,
        },
      }}
    >
      {/* Thumbnail */}
      <Box
        sx={{
          height: 96,
          position: "relative",
          flexShrink: 0,
          backgroundColor: TEAL_BG,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${thumbnail})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.2,
          }}
        />
        <FileText
          size={32}
          color={TEAL_DARK}
          style={{ position: "relative", zIndex: 1, opacity: 0.6 }}
        />
        {/* Type badge top-left */}
        <Box
          sx={{
            position: "absolute",
            top: 8,
            left: 8,
            px: 0.9,
            py: 0.3,
            borderRadius: "20px",
            fontSize: "10px",
            fontWeight: 700,
            backgroundColor: "rgba(255,255,255,0.88)",
            color: TEAL_DARK,
            lineHeight: 1.4,
          }}
        >
          {reportType}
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
          {report.title}
        </Typography>

        {/* Country + Date */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, mb: 0.8 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
            <MapPin size={11} color="var(--text-muted)" />
            <Typography sx={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {country}
            </Typography>
          </Box>
          <Typography sx={{ fontSize: "11px", color: "var(--border-color)" }}>
            ·
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
            <Calendar size={11} color="var(--text-muted)" />
            <Typography sx={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {updatedAt}
            </Typography>
          </Box>
        </Box>

        {/* Summary */}
        {report.summary && (
          <Typography
            sx={{
              fontSize: "0.72rem",
              color: "var(--text-muted)",
              lineHeight: 1.5,
              mb: 1,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {report.summary}
          </Typography>
        )}

        {/* Stats 3-col */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 0.5,
            py: 1,
            borderTop: "1px solid var(--border-color)",
            borderBottom: "1px solid var(--border-color)",
            mb: 1,
          }}
        >
          {[
            { label: "Format", val: fileLabel },
            { label: "Size", val: sizeLabel },
            { label: "Downloads", val: downloadsLabel },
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
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  color: "var(--text-dark)",
                  lineHeight: 1.3,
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
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: TEAL_MID,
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
              {licenseLabel}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
