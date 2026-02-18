import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";

type User = {
  id: number;
  username: string;
  email: string;
};

type LoginResponse = {
  detail?: string;
  user?: User;
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const isFormValid = useMemo(() => {
    return username.trim().length > 0 && password.length > 0;
  }, [password, username]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json()) as LoginResponse;

      if (!response.ok || !data.user) {
        setErrorMessage(data.detail ?? "Login failed. Please try again.");
        return;
      }

      setUser(data.user);
      setPassword("");
    } catch {
      setErrorMessage("Unable to reach server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await fetch(`${API_BASE_URL}/auth/logout/`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="fixed" color="primary">
        <Toolbar sx={{ minHeight: { xs: 56, md: 64 } }}>
          <Typography variant="h6" component="h1">
            Spotter ELD
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          {user ? (
            <Button color="inherit" onClick={handleLogout} disabled={isSubmitting}>
              Logout
            </Button>
          ) : null}
        </Toolbar>
      </AppBar>
      <Toolbar sx={{ minHeight: { xs: 56, md: 64 } }} />

      <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
        {!user ? (
          <Card sx={{ maxWidth: 520, mx: "auto" }}>
            <CardContent sx={{ p: 4 }}>
              <Stack spacing={3} component="form" onSubmit={handleLogin}>
                <Box>
                  <Typography variant="h4" color="text.primary">
                    Driver Login
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Sign in to access trip and ELD features.
                  </Typography>
                </Box>

                {errorMessage ? (
                  <Alert severity="error" variant="filled">
                    {errorMessage}
                  </Alert>
                ) : null}

                <TextField
                  label="Username"
                  fullWidth
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
                <TextField
                  label="Password"
                  type="password"
                  fullWidth
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={!isFormValid || isSubmitting}
                >
                  {isSubmitting ? (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CircularProgress size={18} color="inherit" />
                      <span>Signing in...</span>
                    </Stack>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Card sx={{ maxWidth: 760, mx: "auto" }}>
            <CardContent sx={{ p: 4 }}>
              <Stack spacing={2}>
                <Typography variant="h4" color="text.primary">
                  Welcome, {user.username}
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Login slice is active. Next step is Trip Setup and duty-status
                  workflow.
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        )}
      </Container>
    </Box>
  );
}

export default App;
