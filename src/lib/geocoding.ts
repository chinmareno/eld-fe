export type GeocodeResult = {
  addressName: string;
  lat: number;
  lng: number;
};

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

export const searchLocations = async (query: string): Promise<GeocodeResult[]> => {
  const params = new URLSearchParams({
    format: "json",
    q: query,
    limit: "5",
  });
  const response = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
    headers: { "Accept-Language": "en" },
  });
  if (!response.ok) {
    throw new Error("Unable to search locations.");
  }
  const data: { display_name: string; lat: string; lon: string }[] = await response.json();
  return data.map((item) => ({
    addressName: item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
  }));
};

export const reverseGeocode = async (lat: number, lng: number): Promise<GeocodeResult> => {
  const params = new URLSearchParams({
    format: "json",
    lat: lat.toString(),
    lon: lng.toString(),
  });
  const response = await fetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`, {
    headers: { "Accept-Language": "en" },
  });
  if (!response.ok) {
    throw new Error("Unable to resolve address.");
  }
  const data: { display_name?: string } = await response.json();
  return {
    addressName: data.display_name ?? "Selected location",
    lat,
    lng,
  };
};
