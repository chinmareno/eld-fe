const parseLatLngPolylineJson = (encoded: string): [number, number][] | null => {
  const trimmed = encoded.trim();
  if (!trimmed.startsWith("[") && !trimmed.startsWith("{")) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;

    if (Array.isArray(parsed)) {
      const coordinates: [number, number][] = [];
      for (const point of parsed) {
        if (!Array.isArray(point) || point.length < 2) {
          return null;
        }
        const lat = Number(point[0]);
        const lng = Number(point[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return null;
        }
        coordinates.push([lat, lng]);
      }
      return coordinates;
    }

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "type" in parsed &&
      "coordinates" in parsed &&
      (parsed as { type: unknown }).type === "LineString" &&
      Array.isArray((parsed as { coordinates: unknown }).coordinates)
    ) {
      const coordinates: [number, number][] = [];
      for (const point of (parsed as { coordinates: unknown[] }).coordinates) {
        if (!Array.isArray(point) || point.length < 2) {
          return null;
        }
        const lng = Number(point[0]);
        const lat = Number(point[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return null;
        }
        coordinates.push([lat, lng]);
      }
      return coordinates;
    }
  } catch {
    return null;
  }

  return null;
};

export const decodePolyline = (encoded: string): [number, number][] => {
  const parsedJsonPolyline = parseLatLngPolylineJson(encoded);
  if (parsedJsonPolyline) {
    return parsedJsonPolyline;
  }

  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;
  const coordinates: [number, number][] = [];

  while (index < len) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coordinates.push([lat / 1e5, lng / 1e5]);
  }

  return coordinates;
};
