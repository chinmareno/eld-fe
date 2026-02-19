export type TripCreateRequest = Record<string, never>;

export type TripCreateResponse = {
  trip_id: string;
  current_status: string;
  cycle_used_hours: string;
};
