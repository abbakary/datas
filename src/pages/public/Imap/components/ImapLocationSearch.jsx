import { useEffect, useRef, useState } from "react";
import { Box, CircularProgress, IconButton } from "@mui/material";
import { Menu, Search, X, MapPin } from "lucide-react";
import { searchLocations } from "../imapGeocodeSearch";

export default function ImapLocationSearch({
  value,
  onChange,
  onSelectLocation,
  placeholder = "Search Africa by city, region, or address…",
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    const q = (value || "").trim();
    if (q.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return undefined;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await searchLocations(q);
        setSuggestions(results);
        setOpen(results.length > 0);
      } catch {
        setSuggestions([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 450);

    return () => clearTimeout(debounceRef.current);
  }, [value]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleClear = () => {
    onChange("");
    setSuggestions([]);
    setOpen(false);
  };

  const handlePick = (place) => {
    onChange(place.label);
    setOpen(false);
    onSelectLocation?.(place);
  };

  return (
    <Box ref={wrapRef} className="imap-location-search imap-location-search--map">
      <Box className="imap-gmaps-search-bar imap-gmaps-search-bar--map" component="div">
        <IconButton size="small" aria-label="Menu" sx={{ flexShrink: 0 }}>
          <Menu size={20} />
        </IconButton>

        <input
          type="text"
          className="imap-gmaps-search-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (e.target.value.trim().length >= 2) setOpen(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          aria-label="Search location"
        />

        {loading ? (
          <CircularProgress size={18} sx={{ flexShrink: 0 }} />
        ) : value ? (
          <IconButton
            size="small"
            onClick={handleClear}
            aria-label="Clear search"
            sx={{ flexShrink: 0 }}
          >
            <X size={20} />
          </IconButton>
        ) : (
          <IconButton size="small" aria-label="Search" tabIndex={-1} sx={{ flexShrink: 0 }}>
            <Search size={20} color="#5f6368" />
          </IconButton>
        )}
      </Box>

      {open && suggestions.length > 0 && (
        <Box className="imap-location-suggestions">
          {suggestions.map((place) => (
            <button
              key={place.id}
              type="button"
              className="imap-location-suggestion-item"
              onClick={() => handlePick(place)}
            >
              <MapPin size={18} color="#5f6368" style={{ flexShrink: 0, marginTop: 2 }} />
              <Box sx={{ textAlign: "left", minWidth: 0, flex: 1 }}>
                <span className="imap-location-suggestion-label">{place.label}</span>
                <span className="imap-location-suggestion-sub">{place.sublabel}</span>
              </Box>
            </button>
          ))}
        </Box>
      )}
    </Box>
  );
}
