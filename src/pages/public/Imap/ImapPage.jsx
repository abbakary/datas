import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Box } from "@mui/material";
import {
  Navigation,
  Plus,
  Minus,
  Layers,
  FolderOpen,
  Wallet,
  Globe,
} from "lucide-react";
import NavBar, { NAVBAR_HEIGHT } from "../components/NavBars";
import ImapMap from "./components/ImapMap";
import ImapSidebar, { markerKey } from "./components/ImapSidebar";
import ImapMapToolbar from "./components/ImapMapToolbar";
import {
  AFRICA_CENTER,
  AFRICA_ZOOM,
  CATEGORY_CONFIG,
  TILE_LAYERS,
} from "./imapConstants";
import { fetchImapCategory } from "./imapApi";
import "./imap.css";

const PILL_ICONS = {
  projects: FolderOpen,
  funds: Wallet,
  trade: Globe,
};

export default function ImapPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get("layer") || null;
  const [activeCategory, setActiveCategory] = useState(
    ["projects", "funds", "trade"].includes(initialCategory) ? initialCategory : null
  );
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [locationSearch, setLocationSearch] = useState("");
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedKey, setSelectedKey] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [tileLayerId, setTileLayerId] = useState("street");
  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [updateOnMapMove, setUpdateOnMapMove] = useState(true);
  const [mapBounds, setMapBounds] = useState(null);
  const [pendingBoundsSearch, setPendingBoundsSearch] = useState(false);
  const [zoomCommand, setZoomCommand] = useState(null);
  const boundsDebounceRef = useRef(null);
  const zoomTickRef = useRef(0);
  const searchDebounceRef = useRef(null);

  const [filters, setFilters] = useState({
    region: "All Regions",
    country: "",
    status: "All",
    type: "All",
    category: "All",
    sortBy: "newest",
    sortOrder: "desc",
  });

  const sidebarOpen = Boolean(activeCategory);

  const loadItems = useCallback(
    async (pageNum = 1, append = false) => {
      if (!activeCategory) return;
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      try {
        const data = await fetchImapCategory(activeCategory, {
          search,
          filters,
          bounds: updateOnMapMove ? mapBounds : null,
          page: pageNum,
        });
        setMarkers((prev) =>
          append && pageNum > 1 ? [...prev, ...data.results] : data.results
        );
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setPage(data.page);
      } catch (err) {
        setError(err.message || "Failed to load data");
        if (!append) setMarkers([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setPendingBoundsSearch(false);
      }
    },
    [activeCategory, search, filters, mapBounds, updateOnMapMove]
  );

  useEffect(() => {
    if (!activeCategory) {
      setMarkers([]);
      setLoading(false);
      return undefined;
    }
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      loadItems(1, false);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [activeCategory, search, filters, loadItems]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeCategory) params.set("layer", activeCategory);
    if (search) params.set("q", search);
    setSearchParams(params, { replace: true });
  }, [activeCategory, search, setSearchParams]);

  const triggerZoom = (type) => {
    zoomTickRef.current += 1;
    setZoomCommand({ type, tick: zoomTickRef.current });
  };

  const handleCategoryClick = (key) => {
    if (activeCategory === key) {
      setActiveCategory(null);
      setSelectedKey(null);
      setFlyTo(null);
      setMarkers([]);
      return;
    }
    setActiveCategory(key);
    setFilters((f) => ({
      ...f,
      status: "All",
      type: "All",
      category: key === "funds" || key === "trade" ? "All Categories" : "All",
    }));
    setSelectedKey(null);
    setFlyTo(null);
    setPage(1);
  };

  const handleSelectItem = (marker) => {
    setSelectedKey(markerKey(marker));
    setFlyTo({ lat: marker.lat, lng: marker.lng, zoom: 12 });
  };

  const handleViewDetails = (marker) => {
    const path = CATEGORY_CONFIG[marker.category]?.fullDetailPath?.(marker.id);
    if (path) navigate(path, { state: { raw: marker.raw } });
  };

  const handleBoundsChange = (bounds) => {
    setMapBounds(bounds);
    if (!updateOnMapMove || !activeCategory) return;
    if (boundsDebounceRef.current) clearTimeout(boundsDebounceRef.current);
    boundsDebounceRef.current = setTimeout(() => {
      setPendingBoundsSearch(true);
    }, 600);
  };

  useEffect(() => {
    if (pendingBoundsSearch && updateOnMapMove && activeCategory) {
      setPage(1);
      loadItems(1, false);
    }
  }, [pendingBoundsSearch, updateOnMapMove, activeCategory, loadItems]);

  const handleSearchThisArea = () => {
    setPendingBoundsSearch(false);
    setPage(1);
    loadItems(1, false);
  };

  const handleLoadMore = () => {
    if (page < totalPages && !loadingMore) loadItems(page + 1, true);
  };

  const handleSelectLocation = (place) => {
    setFlyTo({ lat: place.lat, lng: place.lng, zoom: 11 });
  };

  return (
    <>
      <Helmet>
        <title>Imap — Explore Projects, Funds & Trade | Dali Data</title>
        <meta
          name="description"
          content="Interactive map of African projects, funding opportunities, and trade data."
        />
      </Helmet>

      <Box
        sx={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          bgcolor: "#e8eaed",
          overflow: "hidden",
        }}
      >
        <NavBar />

        <Box
          className="imap-root"
          sx={{
            "--imap-navbar-height": `${NAVBAR_HEIGHT}px`,
            height: "100vh",
            width: "100%",
            pt: `${NAVBAR_HEIGHT}px`,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Box
            className={`imap-layout${sidebarOpen ? " imap-layout--sidebar-open" : ""}`}
          >
            {sidebarOpen && (
              <ImapSidebar
                category={activeCategory}
                search={search}
                onSearchChange={setSearch}
                onClose={() => {
                  setActiveCategory(null);
                  setSelectedKey(null);
                  setMarkers([]);
                }}
                markers={markers}
                loading={loading}
                loadingMore={loadingMore}
                error={error}
                total={total}
                selectedKey={selectedKey}
                onSelectItem={handleSelectItem}
                filters={filters}
                onFiltersChange={setFilters}
                updateOnMapMove={updateOnMapMove}
                onUpdateOnMapMoveChange={setUpdateOnMapMove}
                showFilters={showFilters}
                onToggleFilters={() => setShowFilters((v) => !v)}
                onRetry={() => loadItems(1, false)}
                hasMore={page < totalPages}
                onLoadMore={handleLoadMore}
              />
            )}

            <Box className="imap-map-wrap">
              <Box className="imap-map-canvas">
                <ImapMap
                  mapKey={`${tileLayerId}-${activeCategory || "none"}-${sidebarOpen}`}
                  center={AFRICA_CENTER}
                  zoom={AFRICA_ZOOM}
                  tileLayerId={tileLayerId}
                  items={sidebarOpen ? markers : []}
                  selectedKey={selectedKey}
                  flyTo={flyTo}
                  zoomCommand={zoomCommand}
                  onBoundsChange={handleBoundsChange}
                  onSelectItem={handleSelectItem}
                  onViewDetails={handleViewDetails}
                />
              </Box>

              <Box className="imap-map-overlays">
                <ImapMapToolbar
                  locationSearch={locationSearch}
                  onLocationSearchChange={setLocationSearch}
                  onSelectLocation={handleSelectLocation}
                  activeCategory={activeCategory}
                  onCategoryClick={handleCategoryClick}
                  pillIcons={PILL_ICONS}
                />

              {pendingBoundsSearch && updateOnMapMove && sidebarOpen && (
                <button
                  type="button"
                  className="imap-search-area-btn"
                  onClick={handleSearchThisArea}
                >
                  Search this area
                </button>
              )}

              <button
                type="button"
                className="imap-layers-btn"
                onClick={() => setShowLayersMenu((v) => !v)}
              >
                <Layers size={18} />
                {TILE_LAYERS[tileLayerId]?.label || "Map"}
              </button>

              {showLayersMenu && (
                <Box className="imap-layers-menu">
                  {Object.values(TILE_LAYERS).map((layer) => (
                    <button
                      key={layer.id}
                      type="button"
                      className="imap-pill"
                      style={{
                        width: "100%",
                        justifyContent: "center",
                        background: tileLayerId === layer.id ? "#e8f0fe" : "#fff",
                      }}
                      onClick={() => {
                        setTileLayerId(layer.id);
                        setShowLayersMenu(false);
                      }}
                    >
                      {layer.label}
                    </button>
                  ))}
                </Box>
              )}

                <Box className="imap-map-controls">
                  <button
                    type="button"
                    className="imap-control-btn"
                    aria-label="My location"
                    onClick={() => {
                      if (!navigator.geolocation) return;
                      navigator.geolocation.getCurrentPosition((pos) => {
                        setFlyTo({
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                          zoom: 10,
                        });
                      });
                    }}
                  >
                    <Navigation size={20} />
                  </button>
                  <button
                    type="button"
                    className="imap-control-btn"
                    aria-label="Zoom in"
                    onClick={() => triggerZoom("in")}
                  >
                    <Plus size={20} />
                  </button>
                  <button
                    type="button"
                    className="imap-control-btn"
                    aria-label="Zoom out"
                    onClick={() => triggerZoom("out")}
                  >
                    <Minus size={20} />
                  </button>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
}
