import { useEffect, useRef, useState } from "react";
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
  LinearProgress,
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
  FolderOpen,
  ChevronUp,
  Calendar,
  MapPin,
  FileIcon,
  HardDrive,
  CheckCircle,
  SlidersHorizontal,
  Plus,
  X,
  Grid3x3,
  List,
} from "lucide-react";
import ProjectFiltersPanel from "../components/ProjectFiltersPanel";
import ProjectCard from "../components/cards/ProjectCard";
import PageLayout from "../components/PageLayout";
import { useThemeColors } from "../../../utils/useThemeColors";
import { useAuth } from "../../../context/AuthContext";
import { PUBLIC_API_BASE as API_BASE } from "../../../utils/publicApiBase";

const PAGE_SIZE = 12;

const statusColors = {
  Active: { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0" },
  Planning: { bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe" },
  Completed: { bg: "#f5f3ff", color: "#7c3aed", border: "#ddd6fe" },
  "On Hold": { bg: "#fef3c7", color: "#d97706", border: "#fde68a" },
  Cancelled: { bg: "#fee2e2", color: "#dc2626", border: "#fecaca" },
  Submitted: { bg: "#e0f2fe", color: "#0284c7", border: "#bae6fd" },
};

// Helper: time ago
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

// Helper: compact number
function fmtCount(n) {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

// Auth helpers
const getToken = () =>
  localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// Build query string for /public-projects/
function buildProjectQuery({
  search,
  selectedCategory,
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

  if (filters.region) params.set("region", filters.region);
  if (filters.country) params.set("country", filters.country);
  if (filters.type) params.set("type", filters.type);
  if (selectedStatus && selectedStatus !== "All")
    params.set("status", selectedStatus);
  if (filters.priority && filters.priority !== "All")
    params.set("priority", filters.priority);

  if (selectedCategory && selectedCategory !== "All")
    params.set("category_name", selectedCategory);

  return params.toString();
}

// Fetch projects from API
async function fetchProjects(queryString) {
  const res = await fetch(`${API_BASE}/public-projects/?${queryString}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const json = await res.json();
  return json;
}

export default function ProjectPage() {
  const navigate = useNavigate();
  const { authUser, userId } = useAuth();
  const themeColors = useThemeColors();
  const PRIMARY = themeColors.teal || "#61C5C3";
  const SECONDARY = themeColors.teal;

  const [categoryOptions, setCategoryOptions] = useState(["All"]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [viewType, setViewType] = useState("grid");
  const [isFiltersPanelOpen, setIsFiltersPanelOpen] = useState(false);
  const [filters, setFilters] = useState({
    search: "",
    region: "",
    country: "",
    type: "",
    priority: "All",
    sortBy: "created_at",
    sortOrder: "desc",
  });
  const [appliedFilters, setAppliedFilters] = useState({ ...filters });

  const [projects, setProjects] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    dataType: "CSV",
    datasetSize: "1-10GB",
    budgetMin: "",
    budgetMax: "",
    deadline: "",
    preferredCollaborator: "",
    openToSuggestions: true,
    priorityLevel: "Medium",
    sourcePreference: "",
    attachmentUrl: "",
  });

  const loadMoreRef = useRef(null);
  const projectsTopRef = useRef(null);
  const searchDebounceRef = useRef(null);

  // Load categories
  useEffect(() => {
    const controller = new AbortController();
    const loadCategories = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/categories/with-dataset-categories`,
          {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        if (!response.ok) throw new Error(`Failed: ${response.status}`);
        const payload = await response.json();
        const names = Array.isArray(payload)
          ? payload.map((item) => item?.name).filter(Boolean)
          : [];
        setCategoryOptions(["All", ...names.slice(0, 6)]);
      } catch (error) {
        if (error.name === "AbortError") return;
        setCategoryOptions(["All"]);
      }
    };
    loadCategories();
    return () => controller.abort();
  }, []);

  // Debounced search
  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setProjects([]);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [search]);

  // Reset page when filters/category/status change
  useEffect(() => {
    setPage(1);
    setProjects([]);
  }, [appliedFilters, selectedCategory, selectedStatus]);

  // Fetch projects
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const isFirstPage = page === 1;
      if (isFirstPage) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const qs = buildProjectQuery({
          search,
          selectedCategory,
          selectedStatus,
          filters: appliedFilters,
          page,
        });
        const result = await fetchProjects(qs);
        if (!cancelled) {
          setProjects((prev) =>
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
  }, [page, appliedFilters, selectedCategory, selectedStatus, search]);

  // Infinite scroll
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

  // Back to top
  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleBackToTop = () => {
    projectsTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    }) ?? window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sortOptions = [
    { value: "created_at", label: "Newest" },
    { value: "updated_at", label: "Recently Updated" },
    { value: "title", label: "Title" },
    { value: "priority", label: "Priority" },
    { value: "progress", label: "Progress" },
  ];
  const statuses = [
    "All",
    "Active",
    "Planning",
    "On Hold",
    "Completed",
    "Cancelled",
    "Submitted",
  ];

  // Filter handlers
  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters });
    setIsFiltersPanelOpen(false);
  };

  const handleClearFilters = () => {
    const cleared = {
      search: "",
      region: "",
      country: "",
      type: "",
      priority: "All",
      sortBy: "created_at",
      sortOrder: "desc",
    };
    setSearch("");
    setFilters(cleared);
    setAppliedFilters(cleared);
    setSelectedCategory("All");
    setSelectedStatus("All");
  };

  // Modal handlers
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setForm({
      title: "",
      description: "",
      category: "",
      dataType: "CSV",
      datasetSize: "1-10GB",
      budgetMin: "",
      budgetMax: "",
      deadline: "",
      preferredCollaborator: "",
      openToSuggestions: true,
      priorityLevel: "Medium",
      sourcePreference: "",
      attachmentUrl: "",
    });
  };
  const handleInputChange = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
  };
  const handleSubmit = async () => {
    if (
      !form.title ||
      !form.category ||
      !form.budgetMin ||
      !form.budgetMax ||
      !form.deadline
    ) {
      alert("Please fill in all required fields");
      return;
    }
    const newRequest = {
      id: `pr_${Date.now()}`,
      ...form,
      buyerId: userId ?? "4",
      buyerName:
        authUser?.full_name || authUser?.name || authUser?.username || "You",
      status: "PENDING",
      createdAt: new Date(),
      bids: [],
    };
    const existingRequests = JSON.parse(
      sessionStorage.getItem("projectRequests") || "[]",
    );
    existingRequests.push(newRequest);
    sessionStorage.setItem("projectRequests", JSON.stringify(existingRequests));
    alert("Request created successfully! Redirecting to buyer dashboard...");
    handleCloseModal();
    navigate("/dashboard/buyer/requests");
  };

  const handleOpenProject = (project) => {
    navigate(`/projects/${project.id}`, { state: { project } });
  };

  return (
    <PageLayout>
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: "var(--bg-gray)",
          pt: 1.5,
          pb: 4,
        }}
      >
        <Container maxWidth="xl">
          {/* Controls */}
          <Box
            sx={{
              display: "flex",
              alignItems: { xs: "stretch", lg: "center" },
              gap: 1,
              mb: 3,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ flex: 1, minWidth: { xs: "100%", md: 280 } }}>
              <TextField
                fullWidth
                placeholder="Search projects, tags, contributors..."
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
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                flexWrap: "wrap",
                justifyContent: "flex-end",
              }}
            >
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
                  border: `1px solid var(--border-color)`,
                  backgroundColor: "var(--card-bg)",
                  flexShrink: 0,
                  "&:hover": { background: `${PRIMARY}10` },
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
                  const v = e.target.value;
                  setFilters((p) => ({ ...p, sortBy: v }));
                  setAppliedFilters((p) => ({ ...p, sortBy: v }));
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

            {/* View toggle */}
            <Box
              sx={{
                display: "flex",
                gap: 0.5,
                backgroundColor: "var(--card-bg)",
                borderRadius: "8px",
                padding: "4px",
                border: `1px solid var(--border-color)`,
              }}
            >
              <Box
                onClick={() => setViewType("grid")}
                sx={{
                  p: 0.8,
                  borderRadius: "6px",
                  backgroundColor:
                    viewType === "grid" ? "var(--bg-secondary)" : "transparent",
                  border:
                    viewType === "grid"
                      ? `1px solid var(--border-color)`
                      : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  "&:hover": { backgroundColor: "var(--hover-bg)" },
                }}
                title="Grid View"
              >
                <Grid3x3
                  size={18}
                  color={viewType === "grid" ? PRIMARY : themeColors.textMuted}
                />
              </Box>
              <Box
                onClick={() => setViewType("list")}
                sx={{
                  p: 0.8,
                  borderRadius: "6px",
                  backgroundColor:
                    viewType === "list" ? "var(--bg-secondary)" : "transparent",
                  border:
                    viewType === "list"
                      ? `1px solid var(--border-color)`
                      : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  "&:hover": { backgroundColor: "var(--hover-bg)" },
                }}
                title="List View"
              >
                <List
                  size={18}
                  color={viewType === "list" ? PRIMARY : themeColors.textMuted}
                />
              </Box>
            </Box>
          </Box>

          {/* Category chips row */}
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
                  color: selectedCategory === cat ? "#fff" : "var(--text-dark)",
                  borderColor: "var(--border-color)",
                  flexShrink: 0,
                  "&:hover": {
                    backgroundColor:
                      selectedCategory === cat ? PRIMARY : themeColors.hoverBg,
                  },
                }}
              />
            ))}
          </Box>

          {/* Projects List */}
          <Box ref={projectsTopRef}>
            {loading && (
              <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress size={36} sx={{ color: PRIMARY }} />
              </Box>
            )}
            {!loading && error && (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ color: "#f87171", fontWeight: 600, mb: 1 }}>
                  Failed to load projects
                </Typography>
                <Typography
                  sx={{ fontSize: "0.85rem", color: "var(--text-muted)" }}
                >
                  {error}
                </Typography>
                <Box
                  onClick={() => {
                    setPage(1);
                    setProjects([]);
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
                    gap: 3,
                  }}
                >
                  {projects.length > 0 ? (
                    projects.map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        viewType={viewType}
                        onOpen={handleOpenProject}
                        PRIMARY={PRIMARY}
                        themeColors={themeColors}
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
                      <FolderOpen
                        size={48}
                        color="var(--border-color)"
                        style={{ margin: "0 auto 16px" }}
                      />
                      <Typography sx={{ color: "var(--text-muted)" }}>
                        No projects found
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

          {/* Project Form Modal */}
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
                    "0 20px 25px -5px rgba(0,0,0,0.1),0 10px 10px -5px rgba(0,0,0,0.04)",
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
                        backgroundColor: "rgba(97,197,195,0.1)",
                        borderRadius: 1.5,
                        display: "flex",
                      }}
                    >
                      <Plus size={20} color={PRIMARY} />
                    </Box>
                    <Box>
                      <Typography
                        sx={{
                          fontSize: "1.1rem",
                          fontWeight: 800,
                          color: "var(--text-dark)",
                        }}
                      >
                        Request Custom Project
                      </Typography>
                      <Typography
                        sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
                      >
                        Define your project requirements and connect with expert
                        teams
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
                  {/* Section 1 */}
                  <Box sx={{ mb: 3.5 }}>
                    <Typography
                      sx={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: PRIMARY,
                        mb: 2.5,
                        borderBottom: `2px solid ${PRIMARY}`,
                        pb: 1,
                      }}
                    >
                      📋 Project Overview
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
                          Project Name *
                        </Typography>
                        <TextField
                          fullWidth
                          placeholder="e.g. E-commerce Customer Analytics Platform"
                          value={form.title}
                          onChange={handleInputChange("title")}
                          required
                          sx={{
                            "& .MuiOutlinedInput-root": { borderRadius: 2 },
                          }}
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
                          sx={{
                            "& .MuiOutlinedInput-root": { borderRadius: 2 },
                          }}
                        >
                          {categoryOptions
                            .filter((c) => c !== "All")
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
                        Project Description *
                      </Typography>
                      <TextField
                        fullWidth
                        multiline
                        rows={3}
                        placeholder="Describe your project vision, objectives, key features, data requirements..."
                        value={form.description}
                        onChange={handleInputChange("description")}
                        required
                        sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                      />
                    </Box>
                  </Box>
                  {/* Section 2 */}
                  <Box sx={{ mb: 3.5 }}>
                    <Typography
                      sx={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: PRIMARY,
                        mb: 2.5,
                        borderBottom: `2px solid ${PRIMARY}`,
                        pb: 1,
                      }}
                    >
                      🎯 Project Specifications
                    </Typography>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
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
                          Project Type *
                        </Typography>
                        <TextField
                          fullWidth
                          select
                          value={form.dataType}
                          onChange={handleInputChange("dataType")}
                          required
                        >
                          <MenuItem value="CSV">
                            Dataset Collection & Integration
                          </MenuItem>
                          <MenuItem value="JSON">
                            Data Pipeline & Processing
                          </MenuItem>
                          <MenuItem value="Images">
                            Analytics & Reporting
                          </MenuItem>
                          <MenuItem value="Text">ML Model Development</MenuItem>
                          <MenuItem value="API">
                            Data Cleaning & Preparation
                          </MenuItem>
                          <MenuItem value="Database">
                            Data Visualization
                          </MenuItem>
                          <MenuItem value="Mixed">
                            Custom Specification
                          </MenuItem>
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
                          Expected Data Scale *
                        </Typography>
                        <TextField
                          fullWidth
                          select
                          value={form.datasetSize}
                          onChange={handleInputChange("datasetSize")}
                          required
                        >
                          <MenuItem value="small">
                            Small (Less than 1GB)
                          </MenuItem>
                          <MenuItem value="1-10GB">Medium (1-10 GB)</MenuItem>
                          <MenuItem value="10-50GB">Large (10-50 GB)</MenuItem>
                          <MenuItem value="enterprise">
                            Enterprise (50GB+)
                          </MenuItem>
                          <MenuItem value="tbd">To Be Determined</MenuItem>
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
                          Technology Stack (Optional)
                        </Typography>
                        <TextField
                          fullWidth
                          placeholder="e.g. Python, React, PostgreSQL, AWS, etc."
                          value={form.sourcePreference}
                          onChange={handleInputChange("sourcePreference")}
                        />
                      </Box>
                    </Box>
                  </Box>
                  {/* Section 3 */}
                  <Box sx={{ mb: 3.5 }}>
                    <Typography
                      sx={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: SECONDARY,
                        mb: 2.5,
                        borderBottom: `2px solid ${SECONDARY}`,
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
                          Budget Min (USD) *
                        </Typography>
                        <TextField
                          fullWidth
                          placeholder="e.g. 2000"
                          type="number"
                          value={form.budgetMin}
                          onChange={handleInputChange("budgetMin")}
                          required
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
                          Budget Max (USD) *
                        </Typography>
                        <TextField
                          fullWidth
                          placeholder="e.g. 5000"
                          type="number"
                          value={form.budgetMax}
                          onChange={handleInputChange("budgetMax")}
                          required
                        />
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
                        Deadline (Required Completion) *
                      </Typography>
                      <TextField
                        fullWidth
                        type="date"
                        value={form.deadline}
                        onChange={handleInputChange("deadline")}
                        required
                      />
                    </Box>
                  </Box>
                  {/* Section 4 */}
                  <Box sx={{ mb: 3.5 }}>
                    <Typography
                      sx={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: SECONDARY,
                        mb: 2.5,
                        borderBottom: `2px solid ${SECONDARY}`,
                        pb: 1,
                      }}
                    >
                      🤝 Team & Preferences
                    </Typography>
                    <Box sx={{ mb: 2.5 }}>
                      <Typography
                        sx={{
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          color: "var(--text-dark)",
                          mb: 0.8,
                        }}
                      >
                        Preferred Partner (Optional)
                      </Typography>
                      <TextField
                        fullWidth
                        placeholder="Specify a preferred team or expert (leave empty to receive multiple proposals)"
                        value={form.preferredCollaborator}
                        onChange={handleInputChange("preferredCollaborator")}
                      />
                    </Box>
                    <Box
                      sx={{
                        p: 2,
                        backgroundColor: "rgba(97,197,195,0.05)",
                        borderRadius: 2,
                        border: `1px solid ${SECONDARY}20`,
                        display: "flex",
                        gap: 2,
                        alignItems: "center",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.openToSuggestions}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            openToSuggestions: e.target.checked,
                          })
                        }
                        style={{ width: 18, height: 18, cursor: "pointer" }}
                      />
                      <Box>
                        <Typography
                          sx={{
                            fontSize: "0.9rem",
                            fontWeight: 700,
                            color: "var(--text-dark)",
                          }}
                        >
                          Accept Proposals from Other Teams
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: "0.75rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          If unchecked, only your preferred partner will be
                          contacted
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  {/* Section 5 */}
                  <Box>
                    <Typography
                      sx={{
                        fontSize: "0.95rem",
                        fontWeight: 800,
                        color: PRIMARY,
                        mb: 2.5,
                        borderBottom: `2px solid ${PRIMARY}`,
                        pb: 1,
                      }}
                    >
                      📎 Additional Details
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
                          Priority Level
                        </Typography>
                        <TextField
                          fullWidth
                          select
                          value={form.priorityLevel}
                          onChange={handleInputChange("priorityLevel")}
                        >
                          <MenuItem value="Low">Low</MenuItem>
                          <MenuItem value="Medium">Medium</MenuItem>
                          <MenuItem value="High">High</MenuItem>
                          <MenuItem value="Urgent">Urgent</MenuItem>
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
                          Documentation Link (Optional)
                        </Typography>
                        <TextField
                          fullWidth
                          placeholder="Link to wireframes, designs, specifications, or RFP document"
                          value={form.attachmentUrl}
                          onChange={handleInputChange("attachmentUrl")}
                        />
                      </Box>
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
                      !form.budgetMin ||
                      !form.budgetMax ||
                      !form.deadline
                    }
                    sx={{
                      px: 4,
                      py: 1,
                      backgroundColor: PRIMARY,
                      "&:hover": { opacity: 0.9 },
                      fontWeight: 700,
                      textTransform: "none",
                      boxShadow: "none",
                      borderRadius: 2,
                    }}
                  >
                    Post Custom Project
                  </Button>
                </Box>
              </Box>
            </Fade>
          </Modal>

          <ProjectFiltersPanel
            isOpen={isFiltersPanelOpen}
            onClose={() => setIsFiltersPanelOpen(false)}
            filters={filters}
            onFiltersChange={setFilters}
            onApply={handleApplyFilters}
            onClear={handleClearFilters}
            categories={categoryOptions}
            statuses={statuses}
          />
        </Container>

        {/* Back to top button */}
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
            background: "linear-gradient(135deg, #61C5C3, #3aa7a4)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 1300,
            boxShadow: "0 10px 24px rgba(58,167,164,0.45)",
            transition: "all 0.2s ease",
            opacity: showBackToTop ? 1 : 0,
            visibility: showBackToTop ? "visible" : "hidden",
            "&:hover": { transform: "translateY(-3px) scale(1.06)" },
          }}
        >
          <ChevronUp size={22} />
        </Box>
      </Box>
    </PageLayout>
  );
}
