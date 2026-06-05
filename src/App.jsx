// src/App.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import { lightTheme, darkTheme } from "./theme";
import "./App.css";

/* ── Core shared pages ─────────────────────────────────────────────────────── */
import OnboardPage       from "./pages/auth/OnboardPage.jsx";
import RegisterPage      from "./pages/auth/RegisterPage.jsx";
import LoginPage         from "./pages/auth/LoginPage.jsx";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage.jsx";
import NewPassword       from "./pages/auth/NewPassword.jsx";
import LogoutPage        from "./pages/auth/LogoutPage.jsx";
import UserProfile       from "./pages/profile/UserProfile";

/* ── Module registry — all module routes are loaded from here ──────────────── */
import modules from "./modules/registry";

function AppRoutes() {
  /* Collect all routes from all registered modules */
  const moduleRoutes = modules.flatMap((mod) => mod.routes || []);

  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/onboard" replace />} />

      {/* Auth & shared pages */}
      <Route path="/onboard"          element={<OnboardPage />} />
      <Route path="/login"            element={<LoginPage />} />
      <Route path="/register"         element={<RegisterPage />} />
      <Route path="/forgot-password"  element={<ForgotPasswordPage />} />
      <Route path="/reset-password"   element={<NewPassword />} />
      <Route path="/logout"           element={<LogoutPage />} />
      <Route path="/profile"          element={<UserProfile />} />

      {/* All module routes — auto-registered from registry */}
      {moduleRoutes.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}

      <Route path="*" element={<div style={{ padding: 24 }}>Page not found</div>} />
    </Routes>
  );
}

function AppWithTheme() {
  const { isDarkMode } = useTheme();
  return (
    <MuiThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
      <CssBaseline />
      <AppRoutes />
    </MuiThemeProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppWithTheme />
      </ThemeProvider>
    </AuthProvider>
  );
}
