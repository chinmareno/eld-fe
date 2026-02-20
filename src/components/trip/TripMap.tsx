import { Box, Stack, Typography } from "@mui/material";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { NearbyPoi, TripStop } from "../../types/trip";

export type TripStopWithCoord = TripStop & { coord: [number, number] };
export type TripLocationMarker = {
  id: "current" | "pickup" | "dropoff";
  label: string;
  detail: string;
  coord: [number, number];
};

export type TripMapProps = Readonly<{
  center: [number, number];
  polyline: [number, number][];
  legs: [number, number][][];
  stops: TripStopWithCoord[];
  nearbyPois: NearbyPoi[];
  locations: TripLocationMarker[];
}>;

const DEFAULT_ZOOM = 6;

const createLocationIcon = (text: string, color: string) =>
  L.divIcon({
    className: "trip-location-marker",
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:${color};color:#ffffff;font-weight:700;font-size:12px;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);">${text}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -12],
  });

const locationMarkerIcons: Record<TripLocationMarker["id"], L.DivIcon> = {
  current: createLocationIcon("C", "#1565C0"),
  pickup: createLocationIcon("P", "#EF6C00"),
  dropoff: createLocationIcon("D", "#2E7D32"),
};

const createStopIcon = (text: string, color: string) =>
  L.divIcon({
    className: "trip-stop-marker",
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:999px;background:${color};color:#ffffff;font-weight:700;font-size:11px;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);">${text}</span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -12],
  });

const fallbackStopMarkerIcon = L.icon({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const stopMarkerIcons: Partial<Record<TripStop["type"], L.DivIcon>> = {
  fuel: createStopIcon("F", "#E53935"),
  break: createStopIcon("B", "#1976D2"),
  rest: createStopIcon("R", "#6A1B9A"),
};

const getPoiColor = (category: NearbyPoi["category"]) => {
  if (category === "fuel") return "#E53935";
  if (category === "parking") return "#FB8C00";
  return "#8E24AA";
};

const getPoiLabel = (category: NearbyPoi["category"]) => {
  if (category === "fuel") return "Fuel";
  if (category === "parking") return "Parking";
  return "Rest area";
};

const getPoiRadiusByZoom = (zoom: number) => {
  const computed = 10 - zoom * 0.5;
  return Math.max(4, Math.min(9, computed));
};

type ZoomObserverProps = Readonly<{
  onZoomChange: (zoom: number) => void;
}>;

function ZoomObserver({ onZoomChange }: ZoomObserverProps) {
  const map = useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  });
  return null;
}

type MapViewportControllerProps = Readonly<{
  polyline: [number, number][];
  locations: TripLocationMarker[];
}>;

function MapViewportController({ polyline, locations }: MapViewportControllerProps) {
  const map = useMap();

  const bounds = useMemo(() => {
    const points = polyline.length > 0
      ? polyline
      : locations.map((location) => location.coord);
    if (points.length < 2) {
      return null;
    }
    return L.latLngBounds(points.map((point) => L.latLng(point[0], point[1])));
  }, [locations, polyline]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();

      if (bounds) {
        map.fitBounds(bounds, {
          animate: false,
          maxZoom: 10,
          padding: [28, 28],
        });
        return;
      }

      const fallbackPoint = polyline[0] ?? locations[0]?.coord;
      if (fallbackPoint) {
        map.setView(fallbackPoint, Math.max(map.getZoom(), DEFAULT_ZOOM), {
          animate: false,
        });
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [bounds, locations, map, polyline]);

  return null;
}

function TripMap({ center, polyline, legs, stops, nearbyPois, locations }: TripMapProps) {
  const hasLegs = legs.length > 0;
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const poiRadius = getPoiRadiusByZoom(zoom);

  return (
    <Box sx={{ height: 360, borderRadius: 2, overflow: "hidden", position: "relative" }}>
      <MapContainer center={center} zoom={DEFAULT_ZOOM} style={{ height: "100%", width: "100%" }}>
        <ZoomObserver onZoomChange={setZoom} />
        <MapViewportController polyline={polyline} locations={locations} />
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
        {locations.map((location) => (
          <Marker
            key={location.id}
            position={location.coord}
            icon={locationMarkerIcons[location.id]}
          >
            <Popup>
              <strong>{location.label}</strong>
              <br />
              {location.detail}
            </Popup>
          </Marker>
        ))}
        {stops.map((stop, index) => (
          <Marker
            key={`${stop.type}-${index}`}
            position={stop.coord}
            icon={stopMarkerIcons[stop.type] ?? fallbackStopMarkerIcon}
          >
            <Popup>
              <strong>{stop.label}</strong>
              <br />
              ETA: {stop.eta_hours}h
              <br />
              Duration: {stop.duration_hours}h
            </Popup>
          </Marker>
        ))}
        {nearbyPois.map((poi) => (
          <CircleMarker
            key={poi.id}
            center={[poi.lat, poi.lng]}
            radius={poiRadius}
            pathOptions={{
              color: "#ffffff",
              weight: 1,
              fillOpacity: 0.95,
              fillColor: getPoiColor(poi.category),
            }}
          >
            <Popup>
              <strong>{poi.name}</strong>
              <br />
              {getPoiLabel(poi.category)}
              <br />
              About {poi.distance_miles} miles from planned stop
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <Box
        sx={{
          position: "absolute",
          right: 12,
          bottom: 12,
          zIndex: 500,
          bgcolor: "rgba(255, 255, 255, 0.96)",
          borderRadius: 1.5,
          boxShadow: 2,
          px: 1.25,
          py: 1,
          minWidth: 220,
          pointerEvents: "none",
        }}
      >
        <Typography variant="caption" sx={{ display: "block", fontWeight: 700, mb: 0.5 }}>
          Map legend
        </Typography>
        <Stack spacing={0.5}>
          {hasLegs ? (
            <>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <Box sx={{ width: 20, height: 3, bgcolor: "#1976D2", borderRadius: 999 }} />
                <Typography variant="caption">Current to pickup route</Typography>
              </Stack>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <Box sx={{ width: 20, height: 3, bgcolor: "#2E7D32", borderRadius: 999 }} />
                <Typography variant="caption">Pickup to drop-off route</Typography>
              </Stack>
            </>
          ) : (
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <Box sx={{ width: 20, height: 3, bgcolor: "#1976D2", borderRadius: 999 }} />
              <Typography variant="caption">Planned route</Typography>
            </Stack>
          )}
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#1565C0",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              C
            </Box>
            <Typography variant="caption">Current location</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#EF6C00",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              P
            </Box>
            <Typography variant="caption">Pickup location</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#2E7D32",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              D
            </Box>
            <Typography variant="caption">Drop-off location</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#E53935",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              F
            </Box>
            <Typography variant="caption">Planned fuel stop (every 1,000 mi)</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#1976D2",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              B
            </Box>
            <Typography variant="caption">Planned break</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                bgcolor: "#6A1B9A",
                color: "#fff",
                fontSize: "10px",
                fontWeight: 700,
                lineHeight: "18px",
                textAlign: "center",
              }}
            >
              R
            </Box>
            <Typography variant="caption">Planned off-duty reset</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#E53935" }} />
            <Typography variant="caption">Nearby fuel POI</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#FB8C00" }} />
            <Typography variant="caption">Parking</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#8E24AA" }} />
            <Typography variant="caption">Rest area</Typography>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}

export default TripMap;
