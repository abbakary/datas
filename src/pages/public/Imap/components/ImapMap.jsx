import { useEffect, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { ExternalLink } from "lucide-react";
import { TILE_LAYERS, CATEGORY_CONFIG } from "../imapConstants";
import "leaflet/dist/leaflet.css";

function renderIconToSvgString(category) {
  if (category === "funds") {
    // Wallet icon SVG
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-wallet"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"></path><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"></path></svg>`;
  }
  if (category === "trade") {
    // Globe icon SVG
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-globe"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20"></path><path d="M2 12h20"></path></svg>`;
  }
  // projects / default: FolderOpen icon SVG
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-folder-open"><path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2"></path></svg>`;
}

function MapFlyTo({ lat, lng, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) {
      map.flyTo([lat, lng], zoom ?? 12, { duration: 0.6 });
    }
  }, [lat, lng, zoom, map]);
  return null;
}

function MapBoundsReporter({ onBoundsChange }) {
  const map = useMapEvents({
    moveend() {
      const b = map.getBounds();
      onBoundsChange?.([
        [b.getSouth(), b.getWest()],
        [b.getNorth(), b.getEast()],
      ]);
    },
    zoomend() {
      const b = map.getBounds();
      onBoundsChange?.([
        [b.getSouth(), b.getWest()],
        [b.getNorth(), b.getEast()],
      ]);
    },
  });
  return null;
}

function MapInvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

function MapZoomHandler({ zoomCommand }) {
  const map = useMap();
  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.type === "in") map.zoomIn();
    if (zoomCommand.type === "out") map.zoomOut();
    if (zoomCommand.type === "set" && zoomCommand.level != null) {
      map.setZoom(zoomCommand.level);
    }
  }, [zoomCommand, map]);
  return null;
}

function MarkerWithCategory({ item, selected, onSelect, onViewDetails }) {
  const config = CATEGORY_CONFIG[item.category];
  const color = config?.color || "#1a73e8";
  const typeLabel = config?.label || item.category;

  const icon = useMemo(() => {
    const svgHtml = renderIconToSvgString(item.category);
    const htmlString = `
      <div
        class="imap-marker-pin${selected ? " is-selected" : ""}"
        style="background-color: ${color};"
      >
        ${svgHtml}
      </div>
    `;
    return L.divIcon({
      html: htmlString,
      className: "",
      iconSize: selected ? [42, 42] : [36, 36],
      iconAnchor: selected ? [21, 42] : [18, 36],
      popupAnchor: [0, -38],
    });
  }, [color, selected, item.category]);

  return (
    <Marker
      position={[item.lat, item.lng]}
      icon={icon}
      eventHandlers={{
        click: () => onSelect?.(item),
      }}
      zIndexOffset={selected ? 1000 : 0}
    >
      <Popup className="imap-popup" closeButton>
        <div style={{ minWidth: 200 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
            {item.title}
          </div>
          <div
            style={{
              display: "inline-block",
              fontSize: 10,
              fontWeight: 700,
              color,
              backgroundColor: `${color}18`,
              padding: "2px 8px",
              borderRadius: 10,
              marginBottom: 6,
            }}
          >
            {typeLabel}
          </div>
          {(item.country || item.status) && (
            <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 8 }}>
              {[item.country, item.status].filter(Boolean).join(" · ")}
            </div>
          )}
          <p
            style={{
              fontSize: 12,
              margin: "0 0 10px",
              lineHeight: 1.4,
              color: "#3c4043",
            }}
          >
            {item.description?.slice(0, 120)}
            {item.description?.length > 120 ? "…" : ""}
          </p>
          <button
            type="button"
            onClick={() => onViewDetails?.(item)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: color,
              color: "#fff",
              border: "none",
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            View details
            <ExternalLink size={12} />
          </button>
        </div>
      </Popup>
    </Marker>
  );
}

export default function ImapMap({
  center,
  zoom,
  tileLayerId,
  items,
  selectedKey,
  flyTo,
  zoomCommand,
  onBoundsChange,
  onSelectItem,
  onViewDetails,
  mapKey,
}) {
  const tile = TILE_LAYERS[tileLayerId] || TILE_LAYERS.street;

  return (
    <MapContainer
      key={mapKey}
      center={center}
      zoom={zoom}
      scrollWheelZoom
      zoomControl={false}
      className="imap-leaflet-map"
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer attribution={tile.attribution} url={tile.url} />
      <MapInvalidateSize />
      <MapZoomHandler zoomCommand={zoomCommand} />
      <MapBoundsReporter onBoundsChange={onBoundsChange} />
      {flyTo && (
        <MapFlyTo lat={flyTo.lat} lng={flyTo.lng} zoom={flyTo.zoom} />
      )}
      {items.map((item) => {
        const key = `${item.category}:${item.id}`;
        return (
          <MarkerWithCategory
            key={key}
            item={item}
            selected={key === selectedKey}
            onSelect={onSelectItem}
            onViewDetails={onViewDetails}
          />
        );
      })}
    </MapContainer>
  );
}
