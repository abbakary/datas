import { Box } from "@mui/material";
import { CATEGORY_CONFIG } from "../imapConstants";
import ImapLocationSearch from "./ImapLocationSearch";

export default function ImapMapToolbar({
  locationSearch,
  onLocationSearchChange,
  onSelectLocation,
  activeCategory,
  onCategoryClick,
  pillIcons,
}) {
  return (
    <Box className="imap-map-toolbar">
      <Box className="imap-map-search-slot">
        <ImapLocationSearch
          value={locationSearch}
          onChange={onLocationSearchChange}
          onSelectLocation={onSelectLocation}
        />
      </Box>

      <Box className="imap-map-pills-track" component="div">
        {Object.values(CATEGORY_CONFIG).map((cat) => {
          const Icon = pillIcons[cat.key];
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              className={`imap-pill imap-pill--map${isActive ? " is-active" : ""}`}
              style={
                isActive
                  ? {
                      backgroundColor: `${cat.color}18`,
                      color: cat.color,
                      borderColor: cat.color,
                    }
                  : undefined
              }
              onClick={() => onCategoryClick(cat.key)}
            >
              <Icon size={16} strokeWidth={2} />
              {cat.label}
            </button>
          );
        })}
      </Box>
    </Box>
  );
}
