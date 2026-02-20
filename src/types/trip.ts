export type TripStatus =
  | "off_duty"
  | "sleeper"
  | "driving"
  | "on_duty";

export type TripStop = {
  type: "break" | "rest";
  eta_hours: number;
  duration_hours: number;
  label: string;
};

export type TripSummary = {
  id: string;
  current_location_name: string;
  current_location_lat: string;
  current_location_lng: string;
  pickup_location_name: string;
  pickup_location_lat: string;
  pickup_location_lng: string;
  dropoff_location_name: string;
  dropoff_location_lat: string;
  dropoff_location_lng: string;
  cycle_used_hours: string;
  current_status: TripStatus | null;
  current_status_started_at: string | null;
  route_distance_miles: string | null;
  route_duration_hours: string | null;
  route_polyline: string | null;
  route_stops: TripStop[] | null;
  created_at: string;
  completed_at: string | null;
};

export type TripCreateRequest = {
  current_location_name: string;
  current_location_lat: number;
  current_location_lng: number;
  pickup_location_name: string;
  pickup_location_lat: number;
  pickup_location_lng: number;
  dropoff_location_name: string;
  dropoff_location_lat: number;
  dropoff_location_lng: number;
  cycle_used_hours: number;
  start_status: TripStatus;
  start_time: string;
};

export type TripCreateResponse = {
  trip_id: string;
  trip: TripSummary;
};

export type ActiveTripResponse = {
  trip: TripSummary | null;
};

export type TripRouteResponse = {
  distance_miles: string | null;
  eta_hours: string | null;
  stops: TripStop[];
  polyline: string | null;
};

export type NearbyPoiCategory = "fuel" | "parking" | "rest_area";

export type NearbyPoi = {
  id: string;
  name: string;
  category: NearbyPoiCategory;
  lat: number;
  lng: number;
  distance_miles: number;
};

export type NearbyPoiResponse = {
  results: NearbyPoi[];
};

export type StatusEvent = {
  id: string;
  status: TripStatus;
  start_time: string;
  end_time: string;
};

export type StatusEventCreateRequest = {
  status: TripStatus;
  effective_at: string;
};

export type StatusEventCreateResponse = {
  event: StatusEvent;
  trip: TripSummary;
  warnings: string[];
};

export type TripCompleteRequest = {
  effective_at: string;
};

export type TripCompleteResponse = {
  event: StatusEvent;
  trip: TripSummary;
  warnings: string[];
};

export type EldLogEntry = {
  status: TripStatus;
  start_time: string;
  end_time: string;
};

export type EldLogDay = {
  date: string;
  entries: EldLogEntry[];
};

export type EldLogsResponse = {
  trip_id: string;
  logs: EldLogDay[];
};

export type LatestCompletedEldLogsResponse = {
  trip: TripSummary | null;
  logs: EldLogDay[];
};

export type CompletedEldLogsPageResponse = {
  logs: EldLogDay[];
  has_more: boolean;
  next_cursor: string | null;
};
