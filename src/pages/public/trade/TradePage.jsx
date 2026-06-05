import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Typography,
  Card,
  CardContent,
  TextField,
  Box,
  Container,
  IconButton,
  InputAdornment,
  Chip,
  Select,
  MenuItem,
  Zoom,
  Modal,
  Fade,
  Backdrop,
  Button,
  CircularProgress,
} from "@mui/material";
import {
  Search,
  SlidersHorizontal,
  TrendingUp,
  ChevronUp,
  Calendar,
  X,
  Grid3x3,
  List,
  ArrowUpRight,
  Globe,
  Plus,
} from "lucide-react";
import PageLayout from "../components/PageLayout";
import TradeFiltersPanel from "../components/TradeFiltersPanel";
import TradeCard from "../components/cards/TradeCard";
import { useThemeColors } from "../../../utils/useThemeColors";
import { useAuth } from "../../../context/AuthContext";
import publicMarketplaceStore from "../../../utils/publicMarketplaceStore";
import tradeRequestService from "../../../utils/tradeRequestService";
import { PUBLIC_API_BASE as API_BASE } from "../../../utils/publicApiBase";

const PAGE_SIZE = 12;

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

const getToken = () =>
  localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

function buildTradeQuery({
  search,
  selectedRegion,
  selectedCountry,
  selectedCategory,
  selectedType,
  selectedStatus,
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
  if (selectedRegion && selectedRegion !== "All Regions")
    params.set("region", selectedRegion);
  if (selectedCountry) params.set("country", selectedCountry);
  if (selectedCategory && selectedCategory !== "All Categories")
    params.set("category_name", selectedCategory);
  if (selectedType && selectedType !== "All") params.set("type", selectedType);
  if (selectedStatus && selectedStatus !== "All")
    params.set("status", selectedStatus);
  return params.toString();
}

async function fetchTrades(queryString) {
  const res = await fetch(`${API_BASE}/public-trade/?${queryString}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export default function TradePage() {
  const navigate = useNavigate();
  const { authUser, userId } = useAuth();
  const themeColors = useThemeColors();
  const PRIMARY_COLOR = themeColors.teal || "#61C5C3";

  const [search, setSearch] = useState("");
  const [viewType, setViewType] = useState("grid");
  const [selectedRegion, setSelectedRegion] = useState("All Regions");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [isFiltersPanelOpen, setIsFiltersPanelOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [trades, setTrades] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const [filters, setFilters] = useState({
    search: "",
    sortBy: "created_at",
    sortOrder: "desc",
  });
  const [appliedFilters, setAppliedFilters] = useState({ ...filters });
  const [categoryOptions, setCategoryOptions] = useState(["All Categories"]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    tradeType: "Export Data",
    regions: [],
    budget: "",
    deadline: "",
    specifications: "",
    priorityLevel: "Medium",
  });

  const loadMoreRef = useRef(null);
  const tradesTopRef = useRef(null);
  const searchDebounceRef = useRef(null);

  useEffect(() => {
    if (trades.length > 0) {
      const cats = new Set(trades.map((t) => t.category_name).filter(Boolean));
      setCategoryOptions(["All Categories", ...Array.from(cats)]);
    }
  }, [trades]);

  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setTrades([]);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setTrades([]);
  }, [
    appliedFilters,
    selectedRegion,
    selectedCategory,
    selectedType,
    selectedStatus,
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
        publicMarketplaceStore.queryPublicTrades({
          page,
          page_size: PAGE_SIZE,
          search,
          region: selectedRegion === "All Regions" ? undefined : selectedRegion,
          country: selectedCountry || undefined,
          category_name:
            selectedCategory === "All Categories"
              ? undefined
              : selectedCategory,
          type: selectedType === "All" ? undefined : selectedType,
          status: selectedStatus === "All" ? undefined : selectedStatus,
          sort_by: appliedFilters.sortBy,
          sort_order: appliedFilters.sortOrder,
        });
      try {
        const qs = buildTradeQuery({
          search,
          selectedRegion,
          selectedCountry,
          selectedCategory,
          selectedType,
          selectedStatus,
          filters: appliedFilters,
          page,
        });
        const result = await fetchTrades(qs);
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
        setTrades((prev) => (isFirstPage ? data : [...prev, ...data]));
        setTotalPages(total_pages);
        setTotal(total_count);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          const loc = catalogFallback();
          setTrades((prev) =>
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
    selectedRegion,
    selectedCategory,
    selectedType,
    selectedStatus,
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

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleBackToTop = () => {
    tradesTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    }) ?? window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearTradeFilters = () => {
    setSelectedRegion("All Regions");
    setSelectedCountry("");
    setSelectedCategory("All Categories");
    setSelectedType("All");
    setSelectedStatus("All");
    setAppliedFilters({ ...filters });
  };

  const sortOptions = [
    { value: "created_at", label: "Newest" },
    { value: "updated_at", label: "Recently Updated" },
    { value: "title", label: "Title" },
    { value: "value", label: "Highest Value" },
    { value: "growth", label: "Highest Growth" },
    { value: "end_date", label: "Ending Soon" },
  ];
  const tradeRegions = [
    "All Regions",
    "North",
    "West",
    "East",
    "Central",
    "South",
  ];
  const tradeTypes = ["All", "Import", "Export", "Re-export", "Transit"];
  const tradeStatuses = [
    "All",
    "Active",
    "Pending",
    "Completed",
    "Suspended",
    "Cancelled",
  ];

  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setForm({
      title: "",
      description: "",
      category: "",
      tradeType: "Export Data",
      regions: [],
      budget: "",
      deadline: "",
      specifications: "",
      priorityLevel: "Medium",
    });
  };
  const handleInputChange = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value });
  const handleRegionToggle = (region) => {
    setForm({
      ...form,
      regions: form.regions.includes(region)
        ? form.regions.filter((r) => r !== region)
        : [...form.regions, region],
    });
  };
  const handleSubmit = async () => {
    if (!form.title || !form.category || !form.budget || !form.deadline) {
      alert("Please fill in all required fields");
      return;
    }
    tradeRequestService.createRequest({
      ...form,
      userId: userId ?? "guest",
      userName:
        authUser?.full_name || authUser?.name || authUser?.username || "Guest",
      userEmail: authUser?.email || "",
      proposals: [],
    });
    alert(
      "Trade request created successfully! You will receive proposals from trade data providers.",
    );
    handleCloseModal();
  };

  return (
    <PageLayout>
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: "var(--bg-gray)",
          py: 4,
          position: "relative",
        }}
      >
        <Container maxWidth="xl">
          <Box ref={tradesTopRef} sx={{ position: "relative", width: "100%" }}>
            {/* Controls */}
            <Box
              sx={{
                display: "flex",
                alignItems: { xs: "stretch", lg: "center" },
                justifyContent: "space-between",
                mb: 3,
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flex: 1,
                  gap: 1,
                  alignItems: "center",
                  flexWrap: "wrap",
                  justifyContent: "flex-end",
                }}
              >
                <Box sx={{ flex: 1, minWidth: { xs: "100%", md: 280 } }}>
                  <TextField
                    fullWidth
                    placeholder="Search trade datasets, markets, partners..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    variant="outlined"
                    sx={{
                      backgroundColor: "var(--bg-white)",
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
                          <Search size={18} color="var(--text-dark)" />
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
                    color: PRIMARY_COLOR,
                    cursor: "pointer",
                    px: 1.2,
                    py: 0.7,
                    height: 44,
                    borderRadius: "8px",
                    border: `1px solid var(--border-color)`,
                    backgroundColor: "var(--card-bg)",
                    flexShrink: 0,
                    "&:hover": { backgroundColor: `${PRIMARY_COLOR}10` },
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
                  sx={{
                    backgroundColor: "var(--bg-secondary)",
                    borderRadius: "8px",
                    border: `1px solid var(--border-color)`,
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    color: "var(--text-dark)",
                    minWidth: "140px",
                    height: 40,
                    "& .MuiOutlinedInput-notchedOutline": { border: "none" },
                    "&:hover": { backgroundColor: "var(--hover-bg)" },
                    "& .MuiSvgIcon-root": { color: "var(--text-muted)" },
                  }}
                >
                  {sortOptions.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </Select>
                <Box
                  sx={{
                    display: "flex",
                    gap: 0.5,
                    backgroundColor: "var(--bg-secondary)",
                    borderRadius: "8px",
                    padding: "4px",
                    border: `1px solid var(--border-color)`,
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
                            ? `${PRIMARY_COLOR}15`
                            : "transparent",
                        border:
                          viewType === type
                            ? `1px solid ${PRIMARY_COLOR}`
                            : "none",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "all 0.2s",
                        "&:hover": { backgroundColor: `${PRIMARY_COLOR}10` },
                      }}
                    >
                      <Icon
                        size={18}
                        color={
                          viewType === type
                            ? PRIMARY_COLOR
                            : "var(--text-muted)"
                        }
                      />
                    </Box>
                  ))}
                </Box>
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
                        selectedCategory === cat
                          ? PRIMARY_COLOR
                          : "var(--card-bg)",
                      color:
                        selectedCategory === cat ? "#fff" : "var(--text-dark)",
                      borderColor: "var(--border-color)",
                      flexShrink: 0,
                      "&:hover": {
                        backgroundColor:
                          selectedCategory === cat
                            ? PRIMARY_COLOR
                            : "var(--hover-bg)",
                      },
                    }}
                  />
                ))}
              </Box>
            )}

            {/* Cards */}
            {loading && (
              <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress size={36} sx={{ color: PRIMARY_COLOR }} />
              </Box>
            )}
            {!loading && error && (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ color: "#f87171", fontWeight: 600, mb: 1 }}>
                  Failed to load trade data
                </Typography>
                <Typography
                  sx={{ fontSize: "0.85rem", color: "var(--text-muted)" }}
                >
                  {error}
                </Typography>
                <Box
                  onClick={() => {
                    setPage(1);
                    setTrades([]);
                  }}
                  sx={{
                    mt: 2,
                    display: "inline-block",
                    px: 3,
                    py: 1,
                    backgroundColor: PRIMARY_COLOR,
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
                    gap: 2,
                  }}
                >
                  {trades.length > 0 ? (
                    trades.map((trade) => (
                      <TradeCard
                        key={trade.id}
                        trade={trade}
                        viewType={viewType}
                        PRIMARY_COLOR={PRIMARY_COLOR}
                      />
                    ))
                  ) : (
                    <Box
                      sx={{
                        gridColumn: viewType === "grid" ? "1 / -1" : undefined,
                        textAlign: "center",
                        py: 6,
                        width: "100%",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "1rem",
                          color: "var(--text-muted)",
                          fontWeight: 500,
                        }}
                      >
                        No trade datasets found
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
                      <CircularProgress
                        size={28}
                        sx={{ color: PRIMARY_COLOR }}
                      />
                    ) : (
                      <Box
                        onClick={() => setPage((p) => p + 1)}
                        sx={{
                          px: 3.5,
                          py: 1.2,
                          backgroundColor: PRIMARY_COLOR,
                          color: "#fff",
                          borderRadius: "8px",
                          fontWeight: 600,
                          fontSize: "0.95rem",
                          cursor: "pointer",
                          transition: "all 0.2s ease",
                          border: `2px solid ${PRIMARY_COLOR}`,
                          "&:hover": {
                            filter: "brightness(0.95)",
                            transform: "translateY(-2px)",
                            boxShadow: `0 6px 16px ${PRIMARY_COLOR}33`,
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

      {/* Modal */}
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
              transform: "translate(-50%, -50%)",
              width: { xs: "90%", sm: 650, md: 750 },
              bgcolor: "var(--card-bg)",
              borderRadius: 3,
              boxShadow:
                "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)",
              p: 0,
              overflow: "hidden",
              outline: "none",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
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
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    p: 1,
                    backgroundColor: `${PRIMARY_COLOR}20`,
                    borderRadius: 1.5,
                    display: "flex",
                  }}
                >
                  <Plus size={20} color={PRIMARY_COLOR} />
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "1.1rem",
                      fontWeight: 800,
                      color: "var(--text-dark)",
                    }}
                  >
                    Request Custom Trade Data
                  </Typography>
                  <Typography
                    sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
                  >
                    Get specialized trade datasets tailored to your business
                    requirements
                  </Typography>
                </Box>
              </Box>
              <IconButton
                onClick={handleCloseModal}
                size="small"
                sx={{
                  color: themeColors.textMuted,
                  "&:hover": {
                    color: "var(--text-dark)",
                    backgroundColor: themeColors.hoverBg,
                  },
                }}
              >
                <X size={20} />
              </IconButton>
            </Box>
            <Box sx={{ p: 3, overflowY: "auto", flex: 1 }}>
              <Box sx={{ mb: 3.5 }}>
                <Typography
                  sx={{
                    fontSize: "0.95rem",
                    fontWeight: 800,
                    color: PRIMARY_COLOR,
                    mb: 2.5,
                    borderBottom: `2px solid ${PRIMARY_COLOR}`,
                    pb: 1,
                  }}
                >
                  📋 Request Details
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 2.5,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Request Title *
                    </Typography>
                    <TextField
                      fullWidth
                      placeholder="e.g. Southeast Asian Export Data"
                      value={form.title}
                      onChange={handleInputChange("title")}
                      required
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    />
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Category *
                    </Typography>
                    <TextField
                      fullWidth
                      select
                      value={form.category}
                      onChange={handleInputChange("category")}
                      required
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    >
                      {tradeCategories
                        .filter((c) => c !== "All Categories")
                        .map((cat) => (
                          <MenuItem key={cat} value={cat}>
                            {cat}
                          </MenuItem>
                        ))}
                    </TextField>
                  </Box>
                </Box>
                <Box sx={{ mt: 2.5 }}>
                  <Typography
                    sx={{
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "var(--text-dark)",
                      mb: 0.8,
                    }}
                  >
                    Description *
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    placeholder="Describe the trade data you need..."
                    value={form.description}
                    onChange={handleInputChange("description")}
                    required
                    sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                  />
                </Box>
              </Box>
              <Box sx={{ mb: 3.5 }}>
                <Typography
                  sx={{
                    fontSize: "0.95rem",
                    fontWeight: 800,
                    color: PRIMARY_COLOR,
                    mb: 2.5,
                    borderBottom: `2px solid ${PRIMARY_COLOR}`,
                    pb: 1,
                  }}
                >
                  🌍 Trade Scope
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 2.5,
                    mb: 2.5,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Trade Type *
                    </Typography>
                    <TextField
                      fullWidth
                      select
                      value={form.tradeType}
                      onChange={handleInputChange("tradeType")}
                      required
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    >
                      {[
                        "Export Data",
                        "Import Data",
                        "Trade Routes",
                        "Tariff Analysis",
                        "Market Entry",
                      ].map((v) => (
                        <MenuItem key={v} value={v}>
                          {v}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Additional Specifications
                    </Typography>
                    <TextField
                      fullWidth
                      placeholder="e.g. HS codes, product types, timeframe"
                      value={form.specifications}
                      onChange={handleInputChange("specifications")}
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    />
                  </Box>
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "var(--text-dark)",
                      mb: 1.2,
                    }}
                  >
                    Target Regions (Optional)
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {tradeRegions
                      .filter((r) => r !== "All Regions")
                      .map((region) => (
                        <Chip
                          key={region}
                          label={region}
                          onClick={() => handleRegionToggle(region)}
                          variant={
                            form.regions.includes(region)
                              ? "filled"
                              : "outlined"
                          }
                          sx={{
                            borderRadius: "6px",
                            fontSize: "0.82rem",
                            height: 30,
                            backgroundColor: form.regions.includes(region)
                              ? PRIMARY_COLOR
                              : "var(--card-bg)",
                            color: form.regions.includes(region)
                              ? "#fff"
                              : "var(--text-dark)",
                            borderColor: "var(--border-color)",
                            cursor: "pointer",
                            "&:hover": {
                              backgroundColor: form.regions.includes(region)
                                ? PRIMARY_COLOR
                                : "var(--bg-secondary)",
                            },
                          }}
                        />
                      ))}
                  </Box>
                </Box>
              </Box>
              <Box sx={{ mb: 3.5 }}>
                <Typography
                  sx={{
                    fontSize: "0.95rem",
                    fontWeight: 800,
                    color: PRIMARY_COLOR,
                    mb: 2.5,
                    borderBottom: `2px solid ${PRIMARY_COLOR}`,
                    pb: 1,
                  }}
                >
                  💼 Budget & Timeline
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 2.5,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Budget (USD) *
                    </Typography>
                    <TextField
                      fullWidth
                      placeholder="e.g. 3000"
                      type="number"
                      value={form.budget}
                      onChange={handleInputChange("budget")}
                      required
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    />
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                        mb: 0.8,
                      }}
                    >
                      Deadline *
                    </Typography>
                    <TextField
                      fullWidth
                      type="date"
                      value={form.deadline}
                      onChange={handleInputChange("deadline")}
                      required
                      sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                    />
                  </Box>
                </Box>
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontSize: "0.95rem",
                    fontWeight: 800,
                    color: PRIMARY_COLOR,
                    mb: 2.5,
                    borderBottom: `2px solid ${PRIMARY_COLOR}`,
                    pb: 1,
                  }}
                >
                  ⚡ Priority
                </Typography>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "var(--text-dark)",
                      mb: 0.8,
                    }}
                  >
                    Priority Level
                  </Typography>
                  <TextField
                    fullWidth
                    select
                    value={form.priorityLevel}
                    onChange={handleInputChange("priorityLevel")}
                    sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                  >
                    {["Low", "Medium", "High", "Urgent"].map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
              </Box>
            </Box>
            <Box
              sx={{
                p: 2.5,
                backgroundColor: themeColors.isDarkMode
                  ? "rgba(30,41,59,0.5)"
                  : "#f9fafb",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                gap: 2,
                justifyContent: "flex-end",
              }}
            >
              <Button
                onClick={handleCloseModal}
                sx={{
                  px: 3,
                  py: 1,
                  color: "var(--text-muted)",
                  fontWeight: 700,
                  textTransform: "none",
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                variant="contained"
                disabled={
                  !form.title ||
                  !form.category ||
                  !form.budget ||
                  !form.deadline
                }
                sx={{
                  px: 4,
                  py: 1,
                  backgroundColor: PRIMARY_COLOR,
                  "&:hover": { backgroundColor: "rgba(32,178,170,0.85)" },
                  fontWeight: 700,
                  textTransform: "none",
                  boxShadow: "none",
                  borderRadius: 2,
                }}
              >
                Submit Trade Request
              </Button>
            </Box>
          </Box>
        </Fade>
      </Modal>

      <TradeFiltersPanel
        isOpen={isFiltersPanelOpen}
        onClose={() => setIsFiltersPanelOpen(false)}
        selectedRegion={selectedRegion}
        selectedCountry={selectedCountry}
        selectedCategory={selectedCategory}
        selectedType={selectedType}
        selectedStatus={selectedStatus}
        onRegionChange={setSelectedRegion}
        onCountryChange={setSelectedCountry}
        onCategoryChange={setSelectedCategory}
        onTypeChange={setSelectedType}
        onStatusChange={setSelectedStatus}
        onClear={handleClearTradeFilters}
        categories={categoryOptions}
        tradeTypes={tradeTypes}
        tradeStatuses={tradeStatuses}
        regions={tradeRegions}
      />

      <Zoom in={showBackToTop}>
        <Box
          onClick={handleBackToTop}
          role="button"
          aria-label="Back to top"
          sx={{
            position: "fixed",
            right: { xs: 16, md: 24 },
            bottom: { xs: 18, md: 28 },
            width: 52,
            height: 52,
            borderRadius: "50%",
            backgroundColor: PRIMARY_COLOR,
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 1300,
            boxShadow: `0 10px 24px ${PRIMARY_COLOR}44`,
            transition: "transform 0.25s ease",
            "&:hover": { transform: "translateY(-3px) scale(1.06)" },
          }}
        >
          <ChevronUp size={22} />
        </Box>
      </Zoom>
    </PageLayout>
  );
}

// ─────────────────────────────────────────────
const tradeCategories = [
  "All Categories",
  "Export Markets",
  "Import Data",
  "Trade Compliance",
  "Market Analysis",
  "Trade Statistics",
  "Commerce Trends",
];
