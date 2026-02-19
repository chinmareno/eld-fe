import { apiFetch } from "../lib/apiFetch";
import type {
  EldLogsResponse,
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

const tripService = {
  createTrip,
  getRoute,
  addStatusEvent,
  completeTrip,
  getEldLogs,
};

export { tripService };
