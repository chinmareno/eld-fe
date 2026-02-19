import { Box, Card, CardContent } from "@mui/material";
import type { LeafletMouseEvent } from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import type { TripLocation } from "../../types/location";

export type LocationMapCardProps = Readonly<{
  center: [number, number];
  selectedLocation: TripLocation | null;
  onMapClick: (event: LeafletMouseEvent) => void;
}>;

function MapClickHandler({
  onMapClick,
}: Readonly<{ onMapClick: (event: LeafletMouseEvent) => void }>) {
  useMapEvents({ click: onMapClick });
  return null;
}

function LocationMapCard({
  center,
  selectedLocation,
  onMapClick,
}: LocationMapCardProps) {
  return (
    <Card>
      <CardContent>
        <Box sx={{ height: 420, borderRadius: 2, overflow: "hidden" }}>
          <MapContainer center={center} zoom={6} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />
            <MapClickHandler onMapClick={onMapClick} />
            {selectedLocation ? (
              <Marker position={[selectedLocation.lat, selectedLocation.lng]} />
            ) : null}
          </MapContainer>
        </Box>
      </CardContent>
    </Card>
  );
}

export default LocationMapCard;
