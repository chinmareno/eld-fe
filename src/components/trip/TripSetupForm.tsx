import {
  Alert,
  Button,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { FormEvent } from "react";
import type { TripStatus } from "../../types/trip";

type StatusOption = {
  label: string;
  value: TripStatus;
};

export type TripSetupFormState = {
  cycleUsedHours: string;
  startStatus: TripStatus;
  startTime: string;
};

export type TripSetupFormProps = Readonly<{
  value: TripSetupFormState;
  statusOptions: StatusOption[];
  errorMessage: string;
  isSubmitting: boolean;
  isLocationComplete: boolean;
  currentLocationName: string;
  pickupLocationName: string;
  dropoffLocationName: string;
  onSelectCurrent: () => void;
  onSelectPickup: () => void;
  onSelectDropoff: () => void;
  onUseCurrentStartTime: () => void;
  onChange: (field: keyof TripSetupFormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}>;

function TripSetupForm({
  value,
  statusOptions,
  errorMessage,
  isSubmitting,
  isLocationComplete,
  currentLocationName,
  pickupLocationName,
  dropoffLocationName,
  onSelectCurrent,
  onSelectPickup,
  onSelectDropoff,
  onUseCurrentStartTime,
  onChange,
  onSubmit,
}: TripSetupFormProps) {
  const parsedCycleUsedHours = Number(value.cycleUsedHours);
  const isCycleUsedHoursValid =
    Number.isFinite(parsedCycleUsedHours) &&
    parsedCycleUsedHours > 0 &&
    parsedCycleUsedHours <= 70;

  return (
    <Card>
      <CardContent>
        <Stack spacing={3} component="form" onSubmit={onSubmit}>
          <Typography variant="h6">Trip setup</Typography>
          {errorMessage ? (
            <Alert severity="error" variant="filled">
              {errorMessage}
            </Alert>
          ) : null}

          <Stack spacing={2}>
            <Stack spacing={1}>
              <Typography variant="subtitle2">Current location</Typography>
              <Typography variant="body2" color="text.secondary">
                {currentLocationName}
              </Typography>
              <Button type="button" variant="outlined" onClick={onSelectCurrent}>
                Set current location
              </Button>
            </Stack>
            <Stack spacing={1}>
              <Typography variant="subtitle2">Pickup location</Typography>
              <Typography variant="body2" color="text.secondary">
                {pickupLocationName}
              </Typography>
              <Button type="button" variant="outlined" onClick={onSelectPickup}>
                Set pickup location
              </Button>
            </Stack>
            <Stack spacing={1}>
              <Typography variant="subtitle2">Dropoff location</Typography>
              <Typography variant="body2" color="text.secondary">
                {dropoffLocationName}
              </Typography>
              <Button type="button" variant="outlined" onClick={onSelectDropoff}>
                Set dropoff location
              </Button>
            </Stack>
            <TextField
              label="Current cycle used hours"
              type="number"
              value={value.cycleUsedHours}
              onChange={(event) => onChange("cycleUsedHours", event.target.value)}
              inputProps={{ min: 0, max: 70, step: "0.25" }}
              error={!isCycleUsedHoursValid}
              helperText={!isCycleUsedHoursValid ? "Cycle used hours must be greater than 0 and up to 70." : ""}
              fullWidth
              required
            />
            <TextField
              select
              label="Start status"
              value={value.startStatus}
              onChange={(event) => onChange("startStatus", event.target.value)}
              fullWidth
              required
            >
              {statusOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Start time"
              type="datetime-local"
              value={value.startTime}
              onChange={(event) => onChange("startTime", event.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
              required
            />
            <Button type="button" variant="text" onClick={onUseCurrentStartTime}>
              Use current time
            </Button>
          </Stack>

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={isSubmitting || !isCycleUsedHoursValid || !isLocationComplete}
          >
            {isSubmitting ? "Creating trip..." : "Create trip"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default TripSetupForm;
