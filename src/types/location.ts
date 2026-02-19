export type TripLocation = {
  addressName: string;
  customName: string;
  lat: number;
  lng: number;
};

export const getTripLocationLabel = (location: TripLocation) =>
  location.customName.trim() || location.addressName;
