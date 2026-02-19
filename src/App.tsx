import { AppBar, Box, Button, CircularProgress, Toolbar, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { ApiError } from "./lib/apiFetch";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import { authService } from "./services/authService";
import type { User } from "./types/auth";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="fixed" color="primary">
        <Toolbar sx={{ minHeight: { xs: 56, md: 64 } }}>
          <Typography variant="h6" component="h1">
            Spotter ELD
          </Typography>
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
        <Route element={<ProtectedRoute user={user} />}>
          <Route path="/dashboard" element={<DashboardPage user={user as User} />} />
        </Route>
        <Route path="*" element={<NotFoundPage isAuthenticated={Boolean(user)} />} />
      </Routes>
      )}
    </Box>
  );
}

export default App;
