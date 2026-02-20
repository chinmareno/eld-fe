import { apiFetch } from "../lib/apiFetch";
import type {
  ActiveTripResponse,
  EldLogsResponse,
  NearbyPoiResponse,
  StatusEventCreateRequest,
  StatusEventCreateResponse,
  TripCompleteRequest,
  TripCompleteResponse,
  TripCreateRequest,
  TripCreateResponse,
  TripRouteResponse,
} from "../types/trip";

const createTrip = (payload: TripCreateRequest) =>
  apiFetch.post<TripCreateResponse>("/trips/", payload);

const getActiveTrip = () => apiFetch.get<ActiveTripResponse>("/trips/active/");

const getRoute = (tripId: string) =>
  apiFetch.get<TripRouteResponse>(`/trips/${tripId}/route/`);

const addStatusEvent = (tripId: string, payload: StatusEventCreateRequest) =>
  apiFetch.post<StatusEventCreateResponse>(
    `/trips/${tripId}/status-events/`,
    payload,
  );

const completeTrip = (tripId: string, payload: TripCompleteRequest) =>
  apiFetch.post<TripCompleteResponse>(`/trips/${tripId}/complete/`, payload);

const getEldLogs = (tripId: string) =>
  apiFetch.get<EldLogsResponse>(`/trips/${tripId}/eld-logs/`);

type NearbyPoiParams = {
  lat: number;
  lng: number;
  radiusKm?: number;
  limit?: number;
  signal?: AbortSignal;
};

const getNearbyPois = ({ lat, lng, radiusKm = 15, limit = 3, signal }: NearbyPoiParams) =>
  apiFetch.get<NearbyPoiResponse>(
    `/pois/nearby/?lat=${lat}&lng=${lng}&radius_km=${radiusKm}&limit=${limit}`,
    undefined,
    signal,
  );

const tripService = {
  createTrip,
  getActiveTrip,
  getRoute,
  addStatusEvent,
  completeTrip,
  getEldLogs,
  getNearbyPois,
};

export { tripService };
