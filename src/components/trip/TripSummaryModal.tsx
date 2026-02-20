import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import type { TripRouteResponse, TripSummary } from "../../types/trip";
import TripMap from "./TripMap";
import type { TripStopWithCoord } from "./TripMap";

export type TripSummaryModalProps = Readonly<{
  open: boolean;
  trip: TripSummary | null;
  route: TripRouteResponse | null;
  mapCenter: [number, number];
  polylineCoords: [number, number][];
  stopsWithCoords: TripStopWithCoord[];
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
  onClose,
  onConfirm,
}: TripSummaryModalProps) {
  const parseCoord = (value: string) => Number(value);
  const legs: [number, number][][] = trip
    ? [
        [
          [parseCoord(trip.current_location_lat), parseCoord(trip.current_location_lng)] as [number, number],
          [parseCoord(trip.pickup_location_lat), parseCoord(trip.pickup_location_lng)] as [number, number],
        ],
        [
          [parseCoord(trip.pickup_location_lat), parseCoord(trip.pickup_location_lng)] as [number, number],
          [parseCoord(trip.dropoff_location_lat), parseCoord(trip.dropoff_location_lng)] as [number, number],
        ],
      ].filter((leg) => leg.every((coord) => Number.isFinite(coord[0]) && Number.isFinite(coord[1])))
    : [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Trip summary</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          {trip ? (
            <Stack spacing={1}>
              <Typography variant="body1">
                {trip.current_location_name} | {trip.pickup_location_name} | {trip.dropoff_location_name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Estimated distance: {route?.distance_miles ?? "--"} miles | ETA: {route?.eta_hours ?? "--"} hours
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

          <TripMap center={mapCenter} polyline={polylineCoords} legs={legs} stops={stopsWithCoords} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={onConfirm}>
          Confirm trip
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default TripSummaryModal;
