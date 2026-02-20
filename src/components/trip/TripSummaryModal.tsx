import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Popover,
  Stack,
  Typography,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useState } from "react";
import type { MouseEvent } from "react";
import type { NearbyPoi, TripRouteResponse, TripStop, TripSummary } from "../../types/trip";
import TripMap from "./TripMap";
import type { TripLocationMarker, TripStopWithCoord } from "./TripMap";

const formatHour = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

const formatDriverStopInstruction = (stop: { type: "break" | "rest" | "fuel"; eta_hours: number }) => {
  const hour = formatHour(stop.eta_hours);
  if (stop.type === "break") {
    return "Take a 30-min break each 8 hours of driving.";
  }
  if (stop.type === "fuel") {
    return `Plan a fuel stop around ${hour} total driving hours (every 1,000 miles).`;
  }
  if (stop.eta_hours >= 70) {
    return `Take a 10-hour cycle reset around ${hour} total driving hours (70-hour cycle).`;
  }
  return `Start a 10-hour off-duty reset after about ${hour} total driving hours.`;
};

const ETA_INFO_LINES = [
  "ETA includes driving time plus extra planning buffer.",
  "We add 1 hour total for pickup and drop-off handling.",
  "Fuel stops are planned every 1,000 miles and estimated at 30 minutes each.",
];

const HOS_INFO_LINES = [
  "HOS stands for Hours of Service.",
  "These rules are based on FMCSA (Federal Motor Carrier Safety Administration) requirements for property-carrying drivers.",
  "They decide when breaks and off-duty reset are required.",
];

const getBreakInfoLines = () => [
  "You must take a 30-minute non-driving break each 8 cumulative driving hours.",
  "This requirement repeats throughout the trip.",
];

const getResetInfoLines = (etaHours: number) => [
  "After reaching the allowed driving/on-duty window, take 10 straight hours off-duty before driving again.",
  `This is shown because your estimated driving time is about ${formatHour(etaHours)} hours, which goes past 11 hours.`,
];

const getCycleResetInfoLines = (etaHours: number) => [
  "When approaching the 70-hour / 8-day cycle limit, plan a 10-hour reset.",
  `This is shown because your estimated driving time is about ${formatHour(etaHours)} hours, which reaches the cycle threshold.`,
];

const getFuelInfoLines = (etaHours: number) => [
  "Fuel stops are planned at least every 1,000 miles.",
  "Each planned fuel stop is estimated as 30 minutes.",
  `This stop appears on a route with an ETA of about ${formatHour(etaHours)} hours.`,
];

const stopMeetsEtaThreshold = (stop: TripStop, etaHours: number) => {
  if (stop.type === "fuel") {
    return stop.eta_hours <= etaHours;
  }
  const minimumEta = stop.type === "break" ? 8 : 11;
  return etaHours >= minimumEta && stop.eta_hours <= etaHours;
};

const CYCLE_LIMIT_HOURS = 70;

const parseCoordinate = (latValue: string, lngValue: string): [number, number] | null => {
  const lat = Number(latValue);
  const lng = Number(lngValue);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return [lat, lng];
};

type InfoHintProps = Readonly<{
  ariaLabel: string;
  title: string;
  lines: readonly string[];
}>;

function InfoHint({ ariaLabel, title, lines }: InfoHintProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const isOpen = Boolean(anchorEl);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (anchorEl) {
      setAnchorEl(null);
      return;
    }
    setAnchorEl(event.currentTarget);
  };

  const content = (
    <Stack spacing={0.5}>
      <Typography variant="caption" sx={{ color: "inherit", fontWeight: 600 }}>
        {title}
      </Typography>
      {lines.map((line) => (
        <Typography key={line} variant="caption" sx={{ color: "inherit" }}>
          {line}
        </Typography>
      ))}
    </Stack>
  );

  return (
    <>
      <IconButton size="small" onClick={handleClick} aria-label={ariaLabel}>
        <InfoOutlinedIcon fontSize="small" />
      </IconButton>
      <Popover
        open={isOpen}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        disableRestoreFocus
        slotProps={{
          paper: {
            sx: { p: 1.5, maxWidth: 360 },
          },
        }}
      >
        {content}
      </Popover>
    </>
  );
}

export type TripSummaryModalProps = Readonly<{
  open: boolean;
  trip: TripSummary | null;
  route: TripRouteResponse | null;
  mapCenter: [number, number];
  polylineCoords: [number, number][];
  stopsWithCoords: TripStopWithCoord[];
  nearbyPois: NearbyPoi[];
  isSubmitting?: boolean;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
}>;

function TripSummaryModal({
  open,
  trip,
  route,
  mapCenter,
  polylineCoords,
  stopsWithCoords,
  nearbyPois,
  isSubmitting = false,
  confirmLabel = "Confirm trip",
  onClose,
  onConfirm,
}: TripSummaryModalProps) {
  const etaHours = Number(route?.eta_hours ?? Number.NaN);
  const hasEtaHours = Number.isFinite(etaHours) && etaHours > 0;
  const cycleUsedHours = Number(trip?.cycle_used_hours ?? Number.NaN);
  const projectedCycleHours =
    Number.isFinite(cycleUsedHours) && hasEtaHours ? cycleUsedHours + etaHours : null;
  const exceedsCycleLimit =
    projectedCycleHours !== null && Number.isFinite(projectedCycleHours) && projectedCycleHours > CYCLE_LIMIT_HOURS;
  const visibleStops = hasEtaHours
    ? (route?.stops ?? []).filter((stop) => stopMeetsEtaThreshold(stop, etaHours))
    : [];
  const hosPlanStops = visibleStops.reduce<TripStop[]>((acc, stop) => {
    if (stop.type !== "break") {
      acc.push(stop);
      return acc;
    }

    if (!acc.some((item) => item.type === "break")) {
      acc.push(stop);
    }
    return acc;
  }, []);
  const visibleStopsWithCoords = hasEtaHours
    ? stopsWithCoords.filter((stop) => stopMeetsEtaThreshold(stop, etaHours))
    : [];
  const tripMapKey = route?.polyline ?? `${trip?.id ?? "preview-map"}`;

  let legs: [number, number][][] = [];
  if (trip && polylineCoords.length > 1) {
    const pickupLat = Number(trip.pickup_location_lat);
    const pickupLng = Number(trip.pickup_location_lng);
    if (Number.isFinite(pickupLat) && Number.isFinite(pickupLng)) {
      let pickupIndex = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (let index = 0; index < polylineCoords.length; index += 1) {
        const point = polylineCoords[index];
        const distance = (point[0] - pickupLat) ** 2 + (point[1] - pickupLng) ** 2;
        if (distance < nearestDistance) {
          nearestDistance = distance;
          pickupIndex = index;
        }
      }

      const currentToPickup = polylineCoords.slice(0, pickupIndex + 1);
      const pickupToDropoff = polylineCoords.slice(pickupIndex);
      legs = [currentToPickup, pickupToDropoff].filter((leg) => leg.length > 1);
    }
  }

  const locationMarkers: TripLocationMarker[] = [];
  if (trip) {
    const currentCoord = parseCoordinate(trip.current_location_lat, trip.current_location_lng);
    if (currentCoord) {
      locationMarkers.push({
        id: "current",
        label: "Current location",
        detail: trip.current_location_name,
        coord: currentCoord,
      });
    }

    const pickupCoord = parseCoordinate(trip.pickup_location_lat, trip.pickup_location_lng);
    if (pickupCoord) {
      locationMarkers.push({
        id: "pickup",
        label: "Pickup location",
        detail: trip.pickup_location_name,
        coord: pickupCoord,
      });
    }

    const dropoffCoord = parseCoordinate(trip.dropoff_location_lat, trip.dropoff_location_lng);
    if (dropoffCoord) {
      locationMarkers.push({
        id: "dropoff",
        label: "Drop-off location",
        detail: trip.dropoff_location_name,
        coord: dropoffCoord,
      });
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Trip summary</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          {trip ? (
            <Stack spacing={1}>
              <Stack spacing={0.5}>
                <Typography variant="body2">
                  <strong>Current location:</strong> {trip.current_location_name}
                </Typography>
                <Typography variant="body2">
                  <strong>Pickup location:</strong> {trip.pickup_location_name}
                </Typography>
                <Typography variant="body2">
                  <strong>Drop-off location:</strong> {trip.dropoff_location_name}
                </Typography>
              </Stack>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={{ xs: 0.5, sm: 2 }}
                alignItems={{ xs: "flex-start", sm: "center" }}
              >
                <Typography variant="body2" color="text.secondary">
                  Estimated distance: {route?.distance_miles ?? "--"} miles
                </Typography>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    ETA: {route?.eta_hours ?? "--"} hours
                  </Typography>
                  <InfoHint
                    ariaLabel="How ETA is calculated"
                    title="ETA Calculation"
                    lines={ETA_INFO_LINES}
                  />
                </Stack>
              </Stack>
              {exceedsCycleLimit ? (
                <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                  <Typography variant="body2" sx={{ color: "warning.main", fontWeight: 600 }}>
                    Warning: This trip may push your cycle to about {formatHour(projectedCycleHours ?? 0)}
                    hours, over the 70-hour / 8-day limit.
                  </Typography>
                  <InfoHint
                    ariaLabel="70-hour cycle warning details"
                    title="Projected 70-Hour Limit Warning"
                    lines={[
                      `Current cycle used: ${formatHour(cycleUsedHours)} hours.`,
                      `Planned ETA added: ${formatHour(etaHours)} hours.`,
                      `Projected total: ${formatHour(projectedCycleHours ?? 0)} hours (limit: ${CYCLE_LIMIT_HOURS}).`,
                      "Plan a reset or schedule changes so you stay compliant.",
                    ]}
                  />
                </Stack>
              ) : null}
            </Stack>
          ) : null}

          <Stack spacing={1}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography variant="subtitle1">HOS break plan</Typography>
              <InfoHint ariaLabel="What HOS means" title="HOS Meaning" lines={HOS_INFO_LINES} />
            </Stack>
            {hosPlanStops.length ? (
              hosPlanStops.map((stop, index) => (
                <Stack
                  key={`${stop.type}-${index}`}
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  flexWrap="wrap"
                >
                  <Typography variant="body2" color="text.secondary">
                    {formatDriverStopInstruction(stop)}
                  </Typography>
                  {stop.type === "fuel" ? (
                    <InfoHint
                      ariaLabel="Fuel stop planning info"
                      title="Fuel Stop Plan"
                      lines={getFuelInfoLines(etaHours)}
                    />
                  ) : stop.type === "rest" && stop.eta_hours >= 70 ? (
                    <InfoHint
                      ariaLabel="70-hour cycle reset compliance info"
                      title="70-Hour Cycle Reset Rule"
                      lines={getCycleResetInfoLines(etaHours)}
                    />
                  ) : (
                    <InfoHint
                      ariaLabel={
                        stop.type === "break"
                          ? "30-minute break compliance info"
                          : "10-hour off-duty reset compliance info"
                      }
                      title={stop.type === "break" ? "30-Minute Break Rule" : "10-Hour Off-Duty Rule"}
                      lines={stop.type === "break" ? getBreakInfoLines() : getResetInfoLines(etaHours)}
                    />
                  )}
                </Stack>
              ))
            ) : (
              <Typography variant="body2" color="text.secondary">
                No required HOS break or reset for this planned drive time.
              </Typography>
            )}
          </Stack>

          <TripMap
            key={tripMapKey}
            center={mapCenter}
            polyline={polylineCoords}
            legs={legs}
            stops={visibleStopsWithCoords}
            nearbyPois={nearbyPois}
            locations={locationMarkers}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>Cancel</Button>
        <Button variant="contained" onClick={onConfirm} disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default TripSummaryModal;
