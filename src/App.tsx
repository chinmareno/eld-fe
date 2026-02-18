import { AppBar, Box, Button, Toolbar, Typography } from "@mui/material";
import { useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import { authService } from "./services/authService";
import type { User } from "./types/auth";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
        <Route
          path="/dashboard"
          element={
            user ? <DashboardPage user={user} /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="*"
          element={<Navigate to={user ? "/dashboard" : "/login"} replace />}
        />
      </Routes>
    </Box>
  );
}

export default App;
