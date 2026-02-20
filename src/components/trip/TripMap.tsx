import { Box } from "@mui/material";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import type { TripStop } from "../../types/trip";

export type TripStopWithCoord = TripStop & { coord: [number, number] };

export type TripMapProps = Readonly<{
  center: [number, number];
  polyline: [number, number][];
  legs: [number, number][][];
  stops: TripStopWithCoord[];
}>;

const stopMarkerIcon = L.icon({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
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
          <Marker key={`${stop.type}-${index}`} position={stop.coord} icon={stopMarkerIcon}>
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
