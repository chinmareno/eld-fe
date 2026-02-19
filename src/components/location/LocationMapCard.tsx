import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type LocationMapCardProps = Readonly<{
  center: [number, number];
  recenterToken: number;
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

function MapCenterSync({
  center,
  recenterToken,
}: Readonly<{ center: [number, number]; recenterToken: number }>) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [recenterToken, center, map]);
  return null;
}

function LocationMapCard({
  center,
  recenterToken,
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
              <MapCenterSync center={center} recenterToken={recenterToken} />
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
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default LocationMapCard;
