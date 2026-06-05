/**
 * CORE — ModuleNavBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads all registered modules from the registry and builds the public
 * navigation bar automatically. Adding a new module to registry.js will
 * automatically add its navLinks here.
 *
 * Modals: if a navLink has `modal: "orderData"` it opens the OrderDataModal.
 * Extend the modalHandlers map below to support other modal keys.
 *
 * Registry tip — for the Imap nav link, use:
 *   { label: "Imap", path: "/imap", icon: Map }          ← Map from lucide-react
 *
 * Registry tip — for the Order Data nav link, use:
 *   { label: "Order Data", modal: "orderData", icon: ShoppingCart }
 */

import { useState } from "react";
import { useNavigate, useLocation, Link as RouterLink } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  Menu,
  MenuItem,
  IconButton,
  Divider,
} from "@mui/material";
import {
  Menu as MenuIcon,
  User,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Sun,
  Moon,
  Map,
} from "lucide-react";
import SparkleTwoToneIcon from "@mui/icons-material/AutoAwesomeTwoTone";
import logo from "../assets/logo.png";
import { useTheme } from "../context/ThemeContext";
import { useThemeColors } from "../utils/useThemeColors";
import { useAuth } from "../context/AuthContext";
import RequestDataModal from "../pages/public/components/RequestDataModal";
import modules from "../modules/registry";

const PRIMARY = "#61C5C3";
const SECONDARY = "#F58A24";
const PURPLE = "#8b5cf6";

export const NAVBAR_HEIGHT = 64;

/* Collect all navLinks from all registered modules */
const allNavLinks = modules.flatMap((mod) =>
  (mod.navLinks || []).map((link) => ({ ...link, _moduleId: mod.id })),
);

/* Collect navIconColors merged from all modules */
const allNavIconColors = modules.reduce(
  (acc, mod) => ({ ...acc, ...(mod.navIconColors || {}) }),
  {},
);

/* Build role→dashboardPath map from all modules (last one wins on conflict) */
const allRolePaths = modules.reduce(
  (acc, mod) => ({ ...acc, ...(mod.roleDashboardPaths || {}) }),
  {},
);

const getRoleDashboardPath = (role) => {
  const r = String(role || "")
    .trim()
    .toLowerCase();
  return allRolePaths[r] || "/dashboard/viewer";
};

/**
 * resolveIcon
 * ─────────────────────────────────────────────────────────────────────────────
 * Returns the icon component to use for a nav link.
 * If the link label is "Imap" (case-insensitive) and no icon is supplied,
 * the Map icon from lucide-react is used as a fallback.
 */
const resolveIcon = (link) => {
  if (link.icon) return link.icon;
  if (String(link.label || "").toLowerCase() === "imap") return Map;
  return null;
};

export default function ModuleNavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode, toggleTheme } = useTheme();
  const { text, textMuted } = useThemeColors();
  const { authUser, isLoggedIn, displayName } = useAuth();

  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(null);
  const [orderDataModalOpen, setOrderDataModalOpen] = useState(false);

  /* ── Modal handlers keyed by link.modal value ── */
  const modalHandlers = {
    orderData: () => setOrderDataModalOpen(true),
  };

  const handleNavClick = (link) => {
    if (link.modal && modalHandlers[link.modal]) {
      modalHandlers[link.modal]();
    } else if (link.path) {
      navigate(link.path);
    }
  };

  const isNavActive = (path) =>
    path &&
    (location.pathname === path || location.pathname.startsWith(`${path}/`));

  const avatarLetter = displayName.charAt(0).toUpperCase();

  /* ── Theme tokens ── */
  const navBg = isDarkMode ? "rgba(7,26,41,0.88)" : "rgba(255,255,255,0.88)";
  const navBorder = isDarkMode
    ? "rgba(97,197,195,0.12)"
    : "rgba(97,197,195,0.20)";
  const menuBg = isDarkMode ? "#071a29" : "#ffffff";
  const menuBorder = isDarkMode ? "rgba(97,197,195,0.15)" : "#f1f5f9";
  const itemClr = isDarkMode ? "#CBD5E1" : "#475569";
  const itemHover = isDarkMode ? "rgba(97,197,195,0.10)" : "#f1f5f9";
  const userBoxBg = isDarkMode ? "rgba(255,255,255,0.06)" : "#f8fafc";
  const userBoxBdr = isDarkMode ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  const themeBtnBg = isDarkMode ? "rgba(255,255,255,0.08)" : "#f1f5f9";

  const menuItemSx = (danger = false) => ({
    borderRadius: "8px",
    fontSize: "0.87rem",
    fontWeight: danger ? 600 : 500,
    color: danger ? "#ef4444" : itemClr,
    py: 1.1,
    gap: 1.4,
    "&:hover": {
      backgroundColor: danger
        ? isDarkMode
          ? "rgba(239,68,68,0.12)"
          : "#fef2f2"
        : itemHover,
      color: danger ? "#ef4444" : PRIMARY,
    },
  });

  const renderNavButton = (link, isMobile = false) => {
    const { label, path, modal } = link;
    const Icon = resolveIcon(link);
    const active = isNavActive(path);
    const isGradient = !!modal;
    const iconColor = active
      ? SECONDARY
      : isDarkMode
        ? allNavIconColors[label]?.dark || PRIMARY
        : allNavIconColors[label]?.light || PRIMARY;

    /* Special sparkle icon for modal links, Map icon for Imap, regular otherwise */
    const renderedIcon = isGradient ? (
      <SparkleTwoToneIcon
        fontSize="small"
        sx={{ verticalAlign: "middle", mb: "2px", color: iconColor }}
      />
    ) : Icon ? (
      <Icon size={15} color={iconColor} />
    ) : null;

    if (isMobile) {
      return (
        <MenuItem
          key={`${label}-mobile`}
          onClick={() => {
            setMobileMenu(null);
            handleNavClick(link);
          }}
          sx={{
            borderRadius: "8px",
            gap: 1.2,
            fontSize: "0.87rem",
            fontWeight: active || isGradient ? 700 : 500,
            color: active ? SECONDARY : itemClr,
            "&:hover": {
              backgroundColor: itemHover,
              color: active ? SECONDARY : PRIMARY,
            },
          }}
        >
          {renderedIcon}
          {isGradient ? (
            <span
              style={{
                background: `linear-gradient(90deg, ${PRIMARY} 0%, ${SECONDARY} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {label}
            </span>
          ) : (
            label
          )}
        </MenuItem>
      );
    }

    return (
      <Button
        key={label}
        onClick={isGradient ? () => handleNavClick(link) : undefined}
        component={isGradient ? "button" : RouterLink}
        to={isGradient ? undefined : path}
        color="inherit"
        startIcon={renderedIcon}
        sx={{
          fontSize: "0.84rem",
          fontWeight: active ? 700 : 600,
          textTransform: "none",
          borderRadius: "7px",
          px: 1.4,
          pb: 1.1,
          minWidth: "auto",
          color: isGradient ? undefined : active ? SECONDARY : text,
          position: "relative",
          "&:hover": {
            backgroundColor: isDarkMode ? "rgba(255,255,255,0.06)" : "#f1f5f9",
            color: isGradient ? undefined : active ? SECONDARY : PRIMARY,
          },
          "@keyframes activeMenuLineShift": {
            "0%": { backgroundPosition: "0% 50%" },
            "100%": { backgroundPosition: "200% 50%" },
          },
          "&::after": {
            content: '""',
            position: "absolute",
            left: 8,
            right: 8,
            bottom: 4,
            height: 2,
            borderRadius: 99,
            background: `linear-gradient(90deg, ${PRIMARY} 0%, ${SECONDARY} 100%)`,
            backgroundSize: "220% 100%",
            animation: active
              ? "activeMenuLineShift 1.8s linear infinite"
              : "none",
            boxShadow: active
              ? `0 0 10px ${PRIMARY}66, 0 0 16px ${SECONDARY}55`
              : "none",
            opacity: active ? 1 : 0,
            transform: active ? "scaleX(1)" : "scaleX(0)",
            transformOrigin: "center",
            transition: "opacity 0.25s ease, transform 0.25s ease",
          },
        }}
      >
        {isGradient ? (
          <span
            style={{
              background: `linear-gradient(90deg, ${PRIMARY} 0%, ${SECONDARY} 100%)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              fontWeight: 700,
            }}
          >
            {label}
          </span>
        ) : (
          label
        )}
      </Button>
    );
  };

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          backgroundColor: navBg,
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: `1px solid ${navBorder}`,
          color: text,
          height: NAVBAR_HEIGHT,
          transition: "background-color 0.3s ease, border-color 0.3s ease",
          zIndex: (theme) => theme.zIndex.appBar,
        }}
      >
        <Toolbar
          sx={{
            justifyContent: "space-between",
            minHeight: NAVBAR_HEIGHT,
            px: { xs: 2, md: 4 },
          }}
        >
          {/* Logo */}
          <Box
            component={RouterLink}
            to="/"
            sx={{
              display: "flex",
              alignItems: "center",
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <Box
              component="img"
              src={logo}
              alt="Dali Data"
              sx={{ height: 38, width: "auto", objectFit: "contain" }}
            />
          </Box>

          {/* Desktop nav — auto-built from all modules */}
          <Box
            sx={{
              display: { xs: "none", md: "flex" },
              gap: 1,
              alignItems: "center",
            }}
          >
            {allNavLinks.map((link) => renderNavButton(link))}
          </Box>

          {/* Desktop right controls */}
          <Box
            sx={{
              display: { xs: "none", md: "flex" },
              gap: 1.2,
              alignItems: "center",
            }}
          >
            <IconButton
              onClick={toggleTheme}
              sx={{
                borderRadius: "8px",
                p: "8px",
                backgroundColor: themeBtnBg,
                color: isDarkMode ? "#fbbf24" : "#f59e0b",
                transition: "all 0.3s ease",
                "&:hover": {
                  backgroundColor: isDarkMode
                    ? "rgba(255,255,255,0.14)"
                    : "#e0e7ff",
                  transform: "rotate(20deg)",
                },
              }}
            >
              {isDarkMode ? <Sun size={19} /> : <Moon size={19} />}
            </IconButton>

            {isLoggedIn ? (
              <>
                <Box
                  onClick={(e) => setAnchorEl(e.currentTarget)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.1,
                    cursor: "pointer",
                    padding: "5px 12px",
                    borderRadius: "10px",
                    backgroundColor: userBoxBg,
                    border: `1px solid ${userBoxBdr}`,
                    transition: "all 0.2s",
                    "&:hover": {
                      borderColor: PRIMARY,
                      backgroundColor: isDarkMode
                        ? "rgba(97,197,195,0.08)"
                        : "#f0fffe",
                    },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 30,
                      height: 30,
                      fontSize: "0.82rem",
                      bgcolor: PRIMARY,
                      color: "#04121D",
                      fontWeight: 800,
                    }}
                  >
                    {avatarLetter}
                  </Avatar>
                  <Box sx={{ display: "flex", flexDirection: "column" }}>
                    <Typography
                      sx={{
                        fontSize: "0.83rem",
                        fontWeight: 700,
                        color: isDarkMode ? "#F1F5F9" : "#1e293b",
                        lineHeight: 1.2,
                      }}
                    >
                      {displayName}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        color: PRIMARY,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {authUser?.role || "Member"}
                    </Typography>
                  </Box>
                  <ChevronDown size={15} color={textMuted} />
                </Box>

                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={() => setAnchorEl(null)}
                  PaperProps={{
                    sx: {
                      mt: 1.5,
                      minWidth: 220,
                      borderRadius: "12px",
                      boxShadow: "0 12px 32px rgba(0,0,0,0.15)",
                      border: `1px solid ${menuBorder}`,
                      p: "4px",
                      backgroundColor: menuBg,
                    },
                  }}
                >
                  <Box
                    sx={{
                      px: 2,
                      py: 1.4,
                      mb: 0.5,
                      backgroundColor: isDarkMode
                        ? "rgba(255,255,255,0.06)"
                        : "#f8fafc",
                      borderRadius: "8px",
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: "0.84rem",
                        fontWeight: 700,
                        color: isDarkMode ? "#F1F5F9" : "#1e293b",
                      }}
                    >
                      {displayName}
                    </Typography>
                    <Typography sx={{ fontSize: "0.73rem", color: textMuted }}>
                      {authUser?.email || "Signed in"}
                    </Typography>
                  </Box>
                  <MenuItem
                    onClick={() => {
                      setAnchorEl(null);
                      navigate(getRoleDashboardPath(authUser?.role));
                    }}
                    sx={menuItemSx()}
                  >
                    <LayoutDashboard size={17} /> My Dashboard
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      setAnchorEl(null);
                      navigate("/profile");
                    }}
                    sx={menuItemSx()}
                  >
                    <User size={17} /> Profile Settings
                  </MenuItem>
                  <Divider
                    sx={{
                      my: 0.8,
                      borderColor: isDarkMode
                        ? "rgba(255,255,255,0.08)"
                        : "#e5e7eb",
                    }}
                  />
                  <MenuItem
                    onClick={() => {
                      setAnchorEl(null);
                      navigate("/logout");
                    }}
                    sx={menuItemSx(true)}
                  >
                    <LogOut size={17} /> Sign Out
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button
                  variant="outlined"
                  component={RouterLink}
                  to="/login"
                  sx={{
                    borderRadius: "7px",
                    textTransform: "none",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    borderColor: PRIMARY,
                    color: PRIMARY,
                    px: 2,
                    "&:hover": {
                      borderColor: PRIMARY,
                      backgroundColor: isDarkMode
                        ? "rgba(97,197,195,0.12)"
                        : "#e6f7f6",
                    },
                  }}
                >
                  Sign In
                </Button>
                <Button
                  variant="contained"
                  component={RouterLink}
                  to="/register"
                  sx={{
                    borderRadius: "7px",
                    textTransform: "none",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    backgroundColor: PRIMARY,
                    color: "#04121D",
                    px: 2,
                    boxShadow: "none",
                    "&:hover": {
                      backgroundColor: "#49b2b1",
                      boxShadow: "0 8px 20px rgba(97,197,195,0.25)",
                    },
                  }}
                >
                  Register
                </Button>
              </>
            )}
          </Box>

          {/* Mobile controls */}
          <Box
            sx={{
              display: { xs: "flex", md: "none" },
              alignItems: "center",
              gap: 1,
            }}
          >
            <IconButton
              onClick={toggleTheme}
              sx={{
                borderRadius: "8px",
                p: "7px",
                backgroundColor: themeBtnBg,
                color: isDarkMode ? "#fbbf24" : "#f59e0b",
              }}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            {isLoggedIn && (
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: "0.73rem",
                  bgcolor: PRIMARY,
                  color: "#04121D",
                  fontWeight: 700,
                }}
              >
                {avatarLetter}
              </Avatar>
            )}
            <IconButton
              onClick={(e) => setMobileMenu(e.currentTarget)}
              sx={{ color: text }}
            >
              <MenuIcon size={20} />
            </IconButton>

            <Menu
              anchorEl={mobileMenu}
              open={Boolean(mobileMenu)}
              onClose={() => setMobileMenu(null)}
              PaperProps={{
                sx: {
                  backgroundColor: menuBg,
                  color: text,
                  minWidth: 200,
                  borderRadius: "12px",
                  border: `1px solid ${menuBorder}`,
                  p: "4px",
                  boxShadow: "0 12px 32px rgba(0,0,0,0.18)",
                },
              }}
            >
              {allNavLinks.map((link) => renderNavButton(link, true))}
              <Divider
                sx={{
                  my: 0.6,
                  borderColor: isDarkMode
                    ? "rgba(255,255,255,0.08)"
                    : "#e5e7eb",
                }}
              />
              {isLoggedIn
                ? [
                    <MenuItem
                      key="dash"
                      onClick={() => {
                        setMobileMenu(null);
                        navigate(getRoleDashboardPath(authUser?.role));
                      }}
                      sx={{ ...menuItemSx(), borderRadius: "8px" }}
                    >
                      <LayoutDashboard size={15} /> My Dashboard
                    </MenuItem>,
                    <MenuItem
                      key="prof"
                      onClick={() => {
                        setMobileMenu(null);
                        navigate("/profile");
                      }}
                      sx={{ ...menuItemSx(), borderRadius: "8px" }}
                    >
                      <User size={15} /> Profile
                    </MenuItem>,
                    <MenuItem
                      key="out"
                      onClick={() => {
                        setMobileMenu(null);
                        navigate("/logout");
                      }}
                      sx={{ ...menuItemSx(true), borderRadius: "8px" }}
                    >
                      <LogOut size={15} /> Sign Out
                    </MenuItem>,
                  ]
                : [
                    <MenuItem
                      key="login"
                      onClick={() => {
                        setMobileMenu(null);
                        navigate("/login");
                      }}
                      sx={{
                        borderRadius: "8px",
                        color: PRIMARY,
                        fontWeight: 600,
                        "&:hover": { backgroundColor: itemHover },
                      }}
                    >
                      Sign In
                    </MenuItem>,
                    <MenuItem
                      key="reg"
                      onClick={() => {
                        setMobileMenu(null);
                        navigate("/register");
                      }}
                      sx={{
                        borderRadius: "8px",
                        color: PURPLE,
                        fontWeight: 600,
                        "&:hover": { backgroundColor: itemHover },
                      }}
                    >
                      Register
                    </MenuItem>,
                  ]}
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Modals */}
      <RequestDataModal
        open={orderDataModalOpen}
        onClose={() => setOrderDataModalOpen(false)}
        isDarkMode={isDarkMode}
      />
    </>
  );
}
