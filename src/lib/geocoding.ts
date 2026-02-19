import { apiFetch } from "./apiFetch";

export type GeocodeResult = {
  addressName: string;
  lat: number;
  lng: number;
};

type GeocodeSearchResponse = {
  results: GeocodeResult[];
};

type GeocodeReverseResponse = {
  result: GeocodeResult;
};

export const searchLocations = async (query: string): Promise<GeocodeResult[]> => {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }
  const path = `/geocode/search/?q=${encodeURIComponent(normalizedQuery)}`;
  const data = await apiFetch.get<GeocodeSearchResponse>(path);
  return data.results;
};

export const reverseGeocode = async (
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<GeocodeResult> => {
  const path = `/geocode/reverse/?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
  const data = await apiFetch.get<GeocodeReverseResponse>(path, undefined, signal);
  return data.result;
};
