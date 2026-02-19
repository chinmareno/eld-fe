import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { FormEventHandler } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../lib/apiFetch";
import { authService } from "../services/authService";
import type { User } from "../types/auth";

const FALLBACK_LOGIN_ERROR = "Login failed. Please try again.";
const SERVER_UNREACHABLE_ERROR = "Unable to reach server. Please try again.";

type LoginPageProps = {
  onLoginSuccess: (user: User) => void;
};

const getLoginErrorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : SERVER_UNREACHABLE_ERROR;

function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFormValid = username.trim().length > 0 && password.length > 0;

  const handleLogin: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    if (!isFormValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const data = await authService.login(username, password);
      if (!data.user) {
        setErrorMessage(data.detail ?? FALLBACK_LOGIN_ERROR);
        return;
      }

      onLoginSuccess(data.user);
      setPassword("");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(getLoginErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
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
    </Container>
  );
}

export default LoginPage;
