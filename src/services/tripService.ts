import { apiFetch } from "../lib/apiFetch";
import type { TripCreateRequest, TripCreateResponse } from "../types/trip";

const createTrip = (payload: TripCreateRequest) =>
  apiFetch.post<TripCreateResponse>("/trips/", payload);

const tripService = {
  createTrip,
};

export { tripService };
