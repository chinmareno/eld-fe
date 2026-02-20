import { Box } from "@mui/material";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import type { TripStop } from "../../types/trip";

export type TripStopWithCoord = TripStop & { coord: [number, number] };

export type TripMapProps = Readonly<{
  center: [number, number];
  polyline: [number, number][];
  legs: [number, number][][];
  stops: TripStopWithCoord[];
}>;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

function TripMap({ center, polyline, legs, stops }: TripMapProps) {
  const hasLegs = legs.length > 0;

  return (
    <Box sx={{ height: 360, borderRadius: 2, overflow: "hidden" }}>
      <MapContainer center={center} zoom={6} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        {hasLegs
          ? legs.map((leg, index) => (
              <Polyline
                key={`leg-${index}`}
                positions={leg}
                pathOptions={{
                  color: index === 0 ? "#1976D2" : "#2E7D32",
                  weight: 5,
                }}
              />
            ))
          : polyline.length
            ? <Polyline positions={polyline} pathOptions={{ color: "#1976D2", weight: 5 }} />
            : null}
        {stops.map((stop, index) => (
          <Marker key={`${stop.type}-${index}`} position={stop.coord}>
            <Popup>
              <strong>{stop.label}</strong>
              <br />ETA: {stop.eta_hours}h
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </Box>
  );
}

export default TripMap;
