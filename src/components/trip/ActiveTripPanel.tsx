import {
  Alert,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { TripStatus, TripSummary } from "../../types/trip";

export type ActiveTripPanelProps = Readonly<{
  trip: TripSummary;
  errorMessage: string;
  warnings: string[];
  statusLabel: (status: TripStatus | null) => string;
  statusStartedAt: string | null;
  onChangeStatus: () => void;
  completeTime: string;
  onCompleteTimeChange: (value: string) => void;
  onCompleteTrip: () => void;
  isSubmitting: boolean;
}>;

function ActiveTripPanel({
  trip,
  errorMessage,
  warnings,
  statusLabel,
  statusStartedAt,
  onChangeStatus,
  completeTime,
  onCompleteTimeChange,
  onCompleteTrip,
  isSubmitting,
}: ActiveTripPanelProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography variant="h6">Active trip</Typography>
            <Typography variant="body2" color="text.secondary">
              Current status: <strong>{statusLabel(trip.current_status)}</strong>
            </Typography>
            {statusStartedAt ? (
              <Typography variant="caption" color="text.secondary">
                Started at <strong>{statusStartedAt.replace("T", " ")}</strong>
              </Typography>
            ) : null}
          </Stack>

          {errorMessage ? (
            <Alert severity="error" variant="filled">
              {errorMessage}
            </Alert>
          ) : null}

          {warnings.length ? (
            <Alert severity="warning" variant="filled">
              {warnings.join(" ")}
            </Alert>
          ) : null}

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Button variant="contained" onClick={onChangeStatus}>
              Change status
            </Button>
            <TextField
              label="Complete trip at"
              type="datetime-local"
              value={completeTime}
              onChange={(event) => onCompleteTimeChange(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <Button
              variant="outlined"
              color="primary"
              onClick={onCompleteTrip}
              disabled={isSubmitting}
            >
              Complete trip
            </Button>
          </Stack>

          <Divider />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default ActiveTripPanel;
