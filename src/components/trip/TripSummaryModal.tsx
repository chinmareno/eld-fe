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
