import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ApiError } from "../lib/apiFetch";
import {
  calculateHoursInTimeZone,
  formatDateInTimeZone,
  formatInputInTimeZone,
  getTimeInputValue,
  toIsoFromZonedInput,
} from "../lib/timezone";
import { tripService } from "../services/tripService";
import type {
  EldLogDay,
  TripCreateRequest,
  TripRouteResponse,
  TripStatus,
  TripSummary,
} from "../types/trip";
import type { User } from "../types/auth";
import EldLogGrid from "../components/EldLogGrid";

const SERVER_UNREACHABLE_ERROR = "Unable to reach server. Please try again.";

const STATUS_OPTIONS: { label: string; value: TripStatus }[] = [
  { label: "Driving", value: "driving" },
  { label: "On Duty (Not Driving)", value: "on_duty" },
  { label: "Off Duty", value: "off_duty" },
  { label: "Sleeper Berth", value: "sleeper" },
];

const getTripErrorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : SERVER_UNREACHABLE_ERROR;

const formatStatusLabel = (status: TripStatus | null) => {
  if (!status) return "None";
  const match = STATUS_OPTIONS.find((option) => option.value === status);
  return match?.label ?? status.replace("_", " ");
};


const decodePolyline = (encoded: string): [number, number][] => {
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;
  const coordinates: [number, number][] = [];

  while (index < len) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coordinates.push([lat / 1e5, lng / 1e5]);
  }

  return coordinates;
};

const buildGridEvents = (logDay: EldLogDay | null, timeZone: string) => {
  if (!logDay) {
    return [];
  }

  return logDay.entries.map((entry) => ({
    status: entry.status,
    start_hour: calculateHoursInTimeZone(entry.start_time, timeZone),
    end_hour: calculateHoursInTimeZone(entry.end_time, timeZone),
  }));
};

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

type DashboardPageProps = {
  user: User;
};

function DashboardPage({ user }: DashboardPageProps) {
  const driverTimeZone = user.home_terminal_tz ?? "America/New_York";
  const [tripForm, setTripForm] = useState({
    currentLocation: "",
    pickupLocation: "",
    dropoffLocation: "",
    cycleUsedHours: "0",
    startStatus: "off_duty" as TripStatus,
    startTime: getTimeInputValue(driverTimeZone),
  });
  const [trip, setTrip] = useState<TripSummary | null>(null);
  const [route, setRoute] = useState<TripRouteResponse | null>(null);
  const [logs, setLogs] = useState<EldLogDay[]>([]);
  const [selectedLogIndex, setSelectedLogIndex] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusForm, setStatusForm] = useState({
    status: "driving" as TripStatus,
    effectiveAt: getTimeInputValue(driverTimeZone),
  });
  const [completeTime, setCompleteTime] = useState(getTimeInputValue(driverTimeZone));

  const cycleUsedDisplay = `${user.current_cycle_used ?? "0"} hours`;

  const polylineCoords = useMemo(() => {
    if (!route?.polyline) return [];
    try {
      return decodePolyline(route.polyline);
    } catch (error) {
      console.error(error);
      return [];
    }
  }, [route?.polyline]);

  const mapCenter = polylineCoords[0] ?? [39.5, -98.35];

  const stopsWithCoords = useMemo(() => {
    if (!route?.stops || !route?.eta_hours || polylineCoords.length === 0) {
      return [];
    }
    const totalHours = Number(route.eta_hours);
    if (!Number.isFinite(totalHours) || totalHours <= 0) {
      return [];
    }
    return route.stops.map((stop) => {
      const fraction = Math.min(1, Math.max(0, stop.eta_hours / totalHours));
      const index = Math.floor(fraction * (polylineCoords.length - 1));
      return {
        ...stop,
        coord: polylineCoords[index],
      };
    });
  }, [route?.stops, route?.eta_hours, polylineCoords]);

  const selectedLogDay = logs[selectedLogIndex] ?? null;
  const gridEvents = buildGridEvents(selectedLogDay, driverTimeZone);

  const handleTripFormChange = (field: string, value: string) => {
    setTripForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateTrip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");
    setWarnings([]);

    const payload: TripCreateRequest = {
      current_location: tripForm.currentLocation,
      pickup_location: tripForm.pickupLocation,
      dropoff_location: tripForm.dropoffLocation,
      cycle_used_hours: Number(tripForm.cycleUsedHours),
      start_status: tripForm.startStatus,
      start_time: toIsoFromZonedInput(tripForm.startTime, driverTimeZone),
    };

    try {
      const response = await tripService.createTrip(payload);
      setTrip(response.trip);
      const routeResponse = await tripService.getRoute(response.trip_id);
      setRoute(routeResponse);
      setSummaryOpen(true);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmTrip = async () => {
    if (!trip) return;
    setSummaryOpen(false);
    const logsResponse = await tripService.getEldLogs(trip.id);
    setLogs(logsResponse.logs);
    setSelectedLogIndex(0);
  };

  const handleOpenStatusModal = () => {
    setStatusModalOpen(true);
    setStatusForm({
      status: "driving",
      effectiveAt: getTimeInputValue(driverTimeZone),
    });
  };

  const handleStatusChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trip) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const response = await tripService.addStatusEvent(trip.id, {
        status: statusForm.status,
        effective_at: toIsoFromZonedInput(statusForm.effectiveAt, driverTimeZone),
      });
      setTrip(response.trip);
      setWarnings(response.warnings ?? []);
      const logsResponse = await tripService.getEldLogs(trip.id);
      setLogs(logsResponse.logs);
      setSelectedLogIndex(0);
      setStatusModalOpen(false);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!trip) return;
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const response = await tripService.completeTrip(trip.id, {
        effective_at: toIsoFromZonedInput(completeTime, driverTimeZone),
      });
      setTrip(response.trip);
      setWarnings(response.warnings ?? []);
      const logsResponse = await tripService.getEldLogs(trip.id);
      setLogs(logsResponse.logs);
      setSelectedLogIndex(0);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Stack spacing={4}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h4">Welcome, {user.driver_name ?? user.username}</Typography>
              <Typography variant="body1" color="text.secondary">
                Plan a trip, review the route, and log duty statuses for your ELD sheet.
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Times shown in {driverTimeZone}.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={3} component="form" onSubmit={handleCreateTrip}>
              <Typography variant="h6">Trip setup</Typography>
              {errorMessage ? (
                <Alert severity="error" variant="filled">
                  {errorMessage}
                </Alert>
              ) : null}

              <Stack spacing={2}>
                <TextField
                  label="Current location"
                  value={tripForm.currentLocation}
                  onChange={(event) => handleTripFormChange("currentLocation", event.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Pickup location"
                  value={tripForm.pickupLocation}
                  onChange={(event) => handleTripFormChange("pickupLocation", event.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Dropoff location"
                  value={tripForm.dropoffLocation}
                  onChange={(event) => handleTripFormChange("dropoffLocation", event.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Current cycle used hours"
                  type="number"
                  value={tripForm.cycleUsedHours}
                  onChange={(event) => handleTripFormChange("cycleUsedHours", event.target.value)}
                  inputProps={{ min: 0, max: 70, step: "0.25" }}
                  helperText={`Your profile shows ${cycleUsedDisplay}.`}
                  fullWidth
                  required
                />
                <TextField
                  select
                  label="Start status"
                  value={tripForm.startStatus}
                  onChange={(event) => handleTripFormChange("startStatus", event.target.value)}
                  fullWidth
                  required
                >
                  {STATUS_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Start time"
                  type="datetime-local"
                  value={tripForm.startTime}
                  onChange={(event) => handleTripFormChange("startTime", event.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  required
                />
              </Stack>

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating trip..." : "Create trip"}
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {trip ? (
          <Card>
            <CardContent>
              <Stack spacing={3}>
                <Stack spacing={1}>
                  <Typography variant="h6">Active trip</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Current status: {formatStatusLabel(trip.current_status)}
                  </Typography>
                  {trip.current_status_started_at ? (
                    <Typography variant="caption" color="text.secondary">
                      Started at {formatInputInTimeZone(trip.current_status_started_at, driverTimeZone)}
                    </Typography>
                  ) : null}
                </Stack>

                {warnings.length ? (
                  <Alert severity="warning" variant="filled">
                    {warnings.join(" ")}
                  </Alert>
                ) : null}

                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <Button variant="contained" onClick={handleOpenStatusModal}>
                    Change status
                  </Button>
                  <TextField
                    label="Complete trip at"
                    type="datetime-local"
                    value={completeTime}
                    onChange={(event) => setCompleteTime(event.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={handleCompleteTrip}
                    disabled={isSubmitting}
                  >
                    Complete trip
                  </Button>
                </Stack>

                <Divider />

                <Stack spacing={2}>
                  <Typography variant="h6">ELD logs</Typography>
                  {logs.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      No ELD logs yet. Log a status change to generate the daily grid.
                    </Typography>
                  ) : (
                    <Stack spacing={2}>
                      <TextField
                        select
                        label="Log day"
                        value={selectedLogIndex}
                        onChange={(event) => setSelectedLogIndex(Number(event.target.value))}
                      >
                        {logs.map((log, index) => (
                          <MenuItem key={log.date} value={index}>
                            {log.entries[0]
                              ? formatDateInTimeZone(log.entries[0].start_time, driverTimeZone)
                              : log.date}
                          </MenuItem>
                        ))}
                      </TextField>
                      <EldLogGrid events={gridEvents} />
                    </Stack>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ) : null}
      </Stack>

      <Dialog open={summaryOpen} onClose={() => setSummaryOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Trip summary</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            {trip ? (
              <Stack spacing={1}>
                <Typography variant="body1">
                  {trip.current_location} → {trip.pickup_location} → {trip.dropoff_location}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Estimated distance: {route?.distance_miles ?? "--"} miles · ETA: {route?.eta_hours ?? "--"} hours
                </Typography>
              </Stack>
            ) : null}

            {route?.stops && route.stops.length ? (
              <Stack spacing={1}>
                <Typography variant="subtitle1">Required rest windows</Typography>
                {route.stops.map((stop, index) => (
                  <Typography key={`${stop.type}-${index}`} variant="body2" color="text.secondary">
                    {stop.label} around hour {stop.eta_hours} (duration {stop.duration_hours}h)
                  </Typography>
                ))}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No mandatory rest stops predicted for this trip duration.
              </Typography>
            )}

            <Box sx={{ height: 360, borderRadius: 2, overflow: "hidden" }}>
              <MapContainer center={mapCenter} zoom={6} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="&copy; OpenStreetMap contributors"
                />
                {polylineCoords.length ? <Polyline positions={polylineCoords} /> : null}
                {stopsWithCoords.map((stop, index) => (
                  <Marker key={`${stop.type}-${index}`} position={stop.coord}>
                    <Popup>
                      <strong>{stop.label}</strong>
                      <br />ETA: {stop.eta_hours}h
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSummaryOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirmTrip}>
            Confirm trip
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={statusModalOpen} onClose={() => setStatusModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Change duty status</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} component="form" onSubmit={handleStatusChange}>
            <TextField
              select
              label="Status"
              value={statusForm.status}
              onChange={(event) =>
                setStatusForm((prev) => ({ ...prev, status: event.target.value as TripStatus }))
              }
              fullWidth
              required
            >
              {STATUS_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Effective time"
              type="datetime-local"
              value={statusForm.effectiveAt}
              onChange={(event) =>
                setStatusForm((prev) => ({ ...prev, effectiveAt: event.target.value }))
              }
              InputLabelProps={{ shrink: true }}
              required
            />
            <Button type="submit" variant="contained" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save status"}
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>
    </Container>
  );
}

export default DashboardPage;
