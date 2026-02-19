import { Box, Card, CardContent, CircularProgress, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { TripLocation } from "../../types/location";

export type LocationMapCardProps = Readonly<{
  center: [number, number];
  selectedLocation: TripLocation | null;
  isResolvingAddress: boolean;
  onCenterChange: (center: [number, number]) => void;
}>;

function MapMoveHandler({
  onCenterChange,
}: Readonly<{ onCenterChange: (center: [number, number]) => void }>) {
  const map = useMapEvents({
    moveend: () => {
      const mapCenter = map.getCenter();
      onCenterChange([mapCenter.lat, mapCenter.lng]);
    },
  });
  return null;
}

function MapCenterSync({ center }: Readonly<{ center: [number, number] }>) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

function LocationMapCard({
  center,
  selectedLocation,
  isResolvingAddress,
  onCenterChange,
}: LocationMapCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            Drag the map and release. The center pin is the selected location.
          </Typography>
          <Box sx={{ height: 420, borderRadius: 2, overflow: "hidden", position: "relative" }}>
            <MapContainer center={center} zoom={4} style={{ height: "100%", width: "100%" }}>
              <MapCenterSync center={center} />
              <MapMoveHandler onCenterChange={onCenterChange} />
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap contributors"
              />
            </MapContainer>
            <Box
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: 18,
                height: 18,
                transform: "translate(-50%, -50%)",
                border: "3px solid",
                borderColor: "error.main",
                borderRadius: "50%",
                bgcolor: "background.paper",
                zIndex: 500,
                pointerEvents: "none",
              }}
            />
            {isResolvingAddress ? (
              <Box
                sx={{
                  position: "absolute",
                  top: 12,
                  right: 12,
                  zIndex: 500,
                  bgcolor: "background.paper",
                  borderRadius: 1,
                  px: 1,
                  py: 0.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <CircularProgress size={14} />
                <Typography variant="caption">Updating address...</Typography>
              </Box>
            ) : null}
            {selectedLocation ? (
              <Box
                sx={{
                  position: "absolute",
                  left: 12,
                  right: 12,
                  bottom: 12,
                  zIndex: 500,
                  bgcolor: "background.paper",
                  borderRadius: 1,
                  px: 1.5,
                  py: 1,
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)}
                </Typography>
              </Box>
            ) : null}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default LocationMapCard;
