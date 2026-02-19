import { AppBar, Box, Button, CircularProgress, Toolbar, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { ApiError } from "./lib/apiFetch";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import TripLocationPickerPage from "./pages/TripLocationPickerPage";
import { authService } from "./services/authService";
import type { User } from "./types/auth";
import type { TripDraft } from "./types/tripDraft";
import { getTimeInputValue } from "./lib/timezone";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const driverTimeZone = user?.home_terminal_tz ?? "America/New_York";

  const [tripDraft, setTripDraft] = useState<TripDraft>(() => ({
    currentLocation: null,
    pickupLocation: null,
    dropoffLocation: null,
    cycleUsedHours: "0",
    startStatus: "off_duty",
    startTime: getTimeInputValue(driverTimeZone),
  }));

  useEffect(() => {
    let isMounted = true;

    const loadSession = async () => {
      try {
        const data = await authService.me();
        if (isMounted) {
          setUser(data.user);
        }
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          // Keep unauthenticated fallback behavior for non-401 failures.
          console.error(error);
        }
      } finally {
        if (isMounted) {
          setIsAuthChecked(true);
        }
      }
    };

    void loadSession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }
    setTripDraft((prev) => ({
      ...prev,
      cycleUsedHours: prev.cycleUsedHours || "0",
      startTime: getTimeInputValue(user.home_terminal_tz ?? "America/New_York"),
    }));
  }, [user]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setIsLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  const showLogout = Boolean(user) && location.pathname !== "/login";
  const viewParam = new URLSearchParams(location.search).get("view") ?? "trip";
  const isTripView =
    location.pathname === "/trip" || (location.pathname === "/dashboard" && viewParam !== "eld");
  const isEldView =
    location.pathname === "/eld" || (location.pathname === "/dashboard" && viewParam === "eld");

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="fixed" color="primary">
        <Toolbar sx={{ minHeight: { xs: 56, md: 64 } }}>
          <Typography variant="h6" component="h1">
            Spotter ELD
          </Typography>
          {showLogout ? (
            <Box sx={{ ml: 3, display: "flex", gap: 1 }}>
              <Button
                color="inherit"
                variant={isTripView ? "outlined" : "text"}
                onClick={() => navigate("/trip")}
              >
                Trip
              </Button>
              <Button
                color="inherit"
                variant={isEldView ? "outlined" : "text"}
                onClick={() => navigate("/eld")}
              >
                ELD
              </Button>
            </Box>
          ) : null}
          <Box sx={{ flexGrow: 1 }} />
          {showLogout ? (
            <Button color="inherit" onClick={handleLogout} disabled={isLoggingOut}>
              Logout
            </Button>
          ) : null}
        </Toolbar>
      </AppBar>
      <Toolbar sx={{ minHeight: { xs: 56, md: 64 } }} />

      {!isAuthChecked ? (
        <Box
          sx={{
            minHeight: "calc(100vh - 64px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress />
        </Box>
      ) : (
        <Routes>
          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <LoginPage onLoginSuccess={setUser} />
              )
            }
          />
          {user ? (
            <Route element={<ProtectedRoute user={user} />}>
              <Route
                path="/dashboard"
                element={
                  <DashboardPage
                    user={user}
                    tripDraft={tripDraft}
                    onTripDraftChange={setTripDraft}
                  />
                }
              />
              <Route
                path="/trip/location/:type"
                element={
                  <TripLocationPickerPage
                    tripDraft={tripDraft}
                    onTripDraftChange={setTripDraft}
                  />
                }
              />
              <Route path="/trip" element={<Navigate to="/dashboard?view=trip" replace />} />
              <Route path="/eld" element={<Navigate to="/dashboard?view=eld" replace />} />
            </Route>
          ) : null}
          <Route path="*" element={<NotFoundPage isAuthenticated={Boolean(user)} />} />
        </Routes>
      )}
    </Box>
  );
}

export default App;
