import { useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  Button,
} from "@mui/material";
import { ArrowLeft, Search, X, SlidersHorizontal, FolderOpen, Wallet, Globe } from "lucide-react";
import { CATEGORY_CONFIG, AFRICAN_REGIONS, SORT_OPTIONS } from "../imapConstants";
import ImapSidebarResultRow from "./ImapSidebarResultRow";

export function markerKey(marker) {
  return `${marker.category}:${marker.id}`;
}

const EMPTY_ICONS = {
  projects: FolderOpen,
  funds: Wallet,
  trade: Globe,
};

export default function ImapSidebar({
  category,
  search,
  onSearchChange,
  onClose,
  markers,
  loading,
  error,
  total,
  selectedKey,
  onSelectItem,
  filters,
  onFiltersChange,
  updateOnMapMove,
  onUpdateOnMapMoveChange,
  showFilters,
  onToggleFilters,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const navigate = useNavigate();
  const config = CATEGORY_CONFIG[category];
  const loadMoreRef = useRef(null);
  const EmptyIcon = EMPTY_ICONS[category] || FolderOpen;

  useEffect(() => {
    if (!hasMore || !onLoadMore) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !loadingMore) onLoadMore();
      },
      { rootMargin: "80px", threshold: 0.1 }
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, onLoadMore]);

  const openDetail = (marker) => {
    const path = CATEGORY_CONFIG[marker.category]?.fullDetailPath?.(marker.id);
    if (path) navigate(path, { state: { raw: marker.raw } });
  };

  if (!config) return null;

  return (
    <Box className="imap-sidebar-panel imap-sidebar-panel--gmaps" sx={{ height: "100%" }}>
      {/* Google Maps–style search row */}
      <Box className="imap-sidebar-search-wrap">
        <Box className="imap-gmaps-search-bar imap-gmaps-search-bar--sidebar">
          <IconButton size="small" onClick={onClose} aria-label="Close results">
            <ArrowLeft size={20} />
          </IconButton>

          <input
            type="text"
            className="imap-gmaps-search-input"
            placeholder={`Search ${config.plural.toLowerCase()}…`}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />

          {search ? (
            <IconButton
              size="small"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
            >
              <X size={20} />
            </IconButton>
          ) : (
            <IconButton size="small" aria-label="Search" tabIndex={-1}>
              <Search size={20} color="#5f6368" />
            </IconButton>
          )}
        </Box>
      </Box>

      <Box className="imap-sidebar-results-header">
        <Typography component="span" className="imap-sidebar-results-title">
          Results
          {!loading && (
            <Typography component="span" className="imap-sidebar-results-count">
              {total ?? markers.length}
            </Typography>
          )}
        </Typography>
        <IconButton size="small" onClick={onToggleFilters} aria-label="Filters">
          <SlidersHorizontal size={18} />
        </IconButton>
      </Box>

      {showFilters && (
        <Box className="imap-sidebar-filters">
          <FormControl size="small" fullWidth>
            <InputLabel>Region</InputLabel>
            <Select
              label="Region"
              value={filters.region}
              onChange={(e) => onFiltersChange({ ...filters, region: e.target.value })}
            >
              {AFRICAN_REGIONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            >
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Active">Active</MenuItem>
              <MenuItem value="Planning">Planning</MenuItem>
              <MenuItem value="Completed">Completed</MenuItem>
              <MenuItem value="Open">Open</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth sx={{ gridColumn: "1 / -1" }}>
            <InputLabel>Sort</InputLabel>
            <Select
              label="Sort"
              value={filters.sortBy}
              onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value })}
            >
              {SORT_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}

      <Box className="imap-sidebar-results-list">
        {loading && markers.length === 0 ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress size={32} sx={{ color: config.color }} />
          </Box>
        ) : error ? (
          <Box sx={{ p: 3, textAlign: "center" }}>
            <Typography color="error" variant="body2" sx={{ mb: 2 }}>
              {error}
            </Typography>
            <Button size="small" variant="contained" onClick={onRetry}>
              Retry
            </Button>
          </Box>
        ) : markers.length === 0 ? (
          <Box sx={{ p: 3, textAlign: "center" }}>
            <EmptyIcon size={36} color="#9aa0a6" style={{ margin: "0 auto 12px" }} />
            <Typography color="text.secondary" variant="body2">
              No {config.plural.toLowerCase()} found. Try another search or adjust filters.
            </Typography>
          </Box>
        ) : (
          markers.map((marker) => (
            <ImapSidebarResultRow
              key={markerKey(marker)}
              marker={marker}
              selected={markerKey(marker) === selectedKey}
              onClick={() => onSelectItem(marker)}
              onOpenDetail={() => openDetail(marker)}
            />
          ))
        )}

        {hasMore && (
          <Box ref={loadMoreRef} sx={{ display: "flex", justifyContent: "center", py: 2 }}>
            {loadingMore && <CircularProgress size={24} sx={{ color: config.color }} />}
          </Box>
        )}
      </Box>

      <Box className="imap-sidebar-footer">
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={updateOnMapMove}
              onChange={(e) => onUpdateOnMapMoveChange(e.target.checked)}
            />
          }
          label={
            <Typography variant="caption">Update results when map moves</Typography>
          }
        />
      </Box>
    </Box>
  );
}
