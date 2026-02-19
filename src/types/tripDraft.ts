import type { TripStatus } from "./trip";
import type { TripLocation } from "./location";

export type TripDraft = {
  currentLocation: TripLocation | null;
  pickupLocation: TripLocation | null;
  dropoffLocation: TripLocation | null;
  cycleUsedHours: string;
  startStatus: TripStatus;
  startTime: string;
};
