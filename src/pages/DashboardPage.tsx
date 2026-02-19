import {
  Alert,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { FormEvent } from "react";
import type { User } from "../types/auth";
import { ApiError } from "../lib/apiFetch";
import { tripService } from "../services/tripService";

type DashboardPageProps = {
  user: User;
};

const SERVER_UNREACHABLE_ERROR = "Unable to reach server. Please try again.";

const getTripErrorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : SERVER_UNREACHABLE_ERROR;

function DashboardPage({ user }: DashboardPageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const cycleUsedHours = user.current_cycle_used ?? "0";
  const cycleUsedDisplay = `${cycleUsedHours} hours`;

  const handleStartTrip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const data = await tripService.createTrip({});
      setSuccessMessage(
        `Trip created. Current status: ${data.current_status.replace("_", " ")}.`,
      );
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Card sx={{ maxWidth: 760, mx: "auto" }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3}>
            <Typography variant="h4" color="text.primary">
              Welcome, {user.driver_name ?? user.username}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              You're signed in. Start by setting up your trip and updating your
              duty status.
            </Typography>
            <Divider />
            <Stack spacing={2} component="form" onSubmit={handleStartTrip}>
              <Stack spacing={0.5}>
                <Typography variant="h6" color="text.primary">
                  Trip setup
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Confirm your current cycle used hours before starting a new trip.
                </Typography>
              </Stack>

              {errorMessage ? (
                <Alert severity="error" variant="filled">
                  {errorMessage}
                </Alert>
              ) : null}
              {successMessage ? (
                <Alert severity="success" variant="filled">
                  {successMessage}
                </Alert>
              ) : null}

              <Stack spacing={0.5}>
                <Typography variant="subtitle2" color="text.secondary">
                  Cycle used hours
                </Typography>
                <Typography variant="h5" color="text.primary">
                  {cycleUsedDisplay}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Locked for compliance and sourced from your profile.
                </Typography>
              </Stack>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Starting trip..." : "Start trip"}
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}

export default DashboardPage;
