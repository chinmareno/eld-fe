import {
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import LocationMapCard from "../components/location/LocationMapCard";
import LocationSearchCard from "../components/location/LocationSearchCard";
import SelectedLocationCard from "../components/location/SelectedLocationCard";
import { reverseGeocode, searchLocations } from "../lib/geocoding";
import type { TripLocation } from "../types/location";
import type { TripDraft } from "../types/tripDraft";

const DEFAULT_LOCATION: TripLocation = {
  addressName: "Chicago, Illinois, United States",
  customName: "",
  lat: 41.8781,
  lng: -87.6298,
};
const DEBOUNCE_MS = 350;
const REVERSE_DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 3;
const COORD_PRECISION = 0.000001;

type LocationType = "current" | "pickup" | "dropoff";

type TripLocationPickerPageProps = {
  tripDraft: TripDraft;
  onTripDraftChange: (draft: TripDraft) => void;
};

const getLabel = (type: LocationType) => {
  switch (type) {
    case "current":
      return "Current location";
    case "pickup":
      return "Pickup location";
    case "dropoff":
      return "Dropoff location";
  }
};

const parseLocationType = (value: string | undefined): LocationType | null => {
  if (value === "current" || value === "pickup" || value === "dropoff") {
    return value;
  }
  return null;
};

const getDraftLocation = (draft: TripDraft, type: LocationType) => {
  if (type === "current") return draft.currentLocation;
  if (type === "pickup") return draft.pickupLocation;
  return draft.dropoffLocation;
};

const updateDraftLocation = (
  draft: TripDraft,
  type: LocationType,
  location: TripLocation,
) => {
  if (type === "current") return { ...draft, currentLocation: location };
  if (type === "pickup") return { ...draft, pickupLocation: location };
  return { ...draft, dropoffLocation: location };
};

function TripLocationPickerPage({ tripDraft, onTripDraftChange }: TripLocationPickerPageProps) {
  const navigate = useNavigate();
  const { type } = useParams();
  const locationType = parseLocationType(type);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TripLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<TripLocation | null>(
    locationType ? getDraftLocation(tripDraft, locationType) ?? DEFAULT_LOCATION : null,
  );
  const [mapCenter, setMapCenter] = useState<[number, number]>(
    selectedLocation
      ? [selectedLocation.lat, selectedLocation.lng]
      : [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng],
  );
  const [recenterToken, setRecenterToken] = useState(0);

  const [isSearching, setIsSearching] = useState(false);
  const [isLocatingCurrent, setIsLocatingCurrent] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const reverseRequestIdRef = useRef(0);
  const reverseTimerRef = useRef<number | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const skipNextReverseRef = useRef(false);

  const label = locationType ? getLabel(locationType) : "Location";
  const errorMessage = "";

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let isDisposed = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchLocations(query);
        if (isDisposed) {
          return;
        }
        setSearchResults(results.map((result) => ({ ...result, customName: "" })));
      } catch {
        if (!isDisposed) {
          setSearchResults([]);
        }
      } finally {
        if (!isDisposed) {
          setIsSearching(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      isDisposed = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    if (reverseTimerRef.current !== null) {
      window.clearTimeout(reverseTimerRef.current);
      reverseTimerRef.current = null;
    }
    if (reverseAbortRef.current) {
      reverseAbortRef.current.abort();
      reverseAbortRef.current = null;
    }

    if (skipNextReverseRef.current) {
      skipNextReverseRef.current = false;
      return;
    }

    const updateSelectedByCenter = async () => {
      const requestId = reverseRequestIdRef.current + 1;
      reverseRequestIdRef.current = requestId;
      setIsResolvingAddress(true);
      const controller = new AbortController();
      reverseAbortRef.current = controller;

      try {
        const result = await reverseGeocode(mapCenter[0], mapCenter[1], controller.signal);
        if (reverseRequestIdRef.current !== requestId) {
          return;
        }

        setSelectedLocation((prev) => {
          const isSameLocation = Boolean(
            prev &&
              Math.abs(prev.lat - mapCenter[0]) < COORD_PRECISION &&
              Math.abs(prev.lng - mapCenter[1]) < COORD_PRECISION,
          );
          const fallbackAddress =
            isSameLocation && prev?.addressName && prev.addressName !== "Unknown"
              ? prev.addressName
              : result.addressName;

          return {
            ...result,
            addressName: fallbackAddress,
            customName: isSameLocation ? prev?.customName ?? "" : "",
          };
        });
      } catch {
        if (controller.signal.aborted) {
          return;
        }
        if (reverseRequestIdRef.current === requestId) {
          setSelectedLocation((prev) => {
            if (prev?.addressName) {
              return prev;
            }
            return {
              addressName: "Unknown",
              lat: mapCenter[0],
              lng: mapCenter[1],
              customName: prev?.customName ?? "",
            };
          });
        }
      } finally {
        if (reverseRequestIdRef.current === requestId) {
          setIsResolvingAddress(false);
        }
        if (reverseAbortRef.current === controller) {
          reverseAbortRef.current = null;
        }
      }
    };

    reverseTimerRef.current = window.setTimeout(() => {
      reverseTimerRef.current = null;
      void updateSelectedByCenter();
    }, REVERSE_DEBOUNCE_MS);

    return () => {
      if (reverseTimerRef.current !== null) {
        window.clearTimeout(reverseTimerRef.current);
        reverseTimerRef.current = null;
      }
      if (reverseAbortRef.current) {
        reverseAbortRef.current.abort();
        reverseAbortRef.current = null;
      }
    };
  }, [mapCenter]);

  const handleSelectLocation = (location: TripLocation) => {
    setSearchResults([]);
    setSearchQuery(location.addressName);
    setSelectedLocation(location);
    skipNextReverseRef.current = true;
    setRecenterToken((value) => value + 1);
    setMapCenter([location.lat, location.lng]);
  };

  const handleMapCenterChange = (center: [number, number]) => {
    setMapCenter((prev) => {
      const isUnchanged =
        Math.abs(prev[0] - center[0]) < COORD_PRECISION &&
        Math.abs(prev[1] - center[1]) < COORD_PRECISION;
      return isUnchanged ? prev : center;
    });
  };

  const handleCustomNameChange = (value: string) => {
    setSelectedLocation((prev) => (prev ? { ...prev, customName: value } : prev));
  };

  const handleUseCurrentLocation = () => {
    setIsLocatingCurrent(true);

    if (!navigator.geolocation) {
      setIsLocatingCurrent(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCenter: [number, number] = [position.coords.latitude, position.coords.longitude];
        setRecenterToken((value) => value + 1);
        setMapCenter(nextCenter);
        setIsLocatingCurrent(false);
      },
      () => {
        setIsLocatingCurrent(false);
      },
      { enableHighAccuracy: true },
    );
  };

  const handleSave = () => {
    if (!locationType) {
      navigate("/dashboard", { replace: true });
      return;
    }

    if (!selectedLocation) {
      return;
    }

    const updated = updateDraftLocation(tripDraft, locationType, selectedLocation);
    onTripDraftChange(updated);
    navigate("/dashboard");
  };

  if (!locationType) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Stack spacing={3}>
        <Card>
          <CardContent>
            <Stack spacing={1}>
              <Typography variant="h5">Set {label}</Typography>
              <Typography variant="body2" color="text.secondary">
                Search for a location or drag the map to align the center pin.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <LocationSearchCard
          errorMessage={errorMessage}
          searchQuery={searchQuery}
          isSearching={isSearching}
          isLocatingCurrent={isLocatingCurrent}
          searchResults={searchResults}
          selectedLocation={selectedLocation}
          onSearchQueryChange={setSearchQuery}
          onUseCurrentLocation={handleUseCurrentLocation}
          onSelectLocation={handleSelectLocation}
        />

        <LocationMapCard
          center={mapCenter}
          recenterToken={recenterToken}
          onCenterChange={handleMapCenterChange}
        />

        {selectedLocation ? (
          <SelectedLocationCard
            location={selectedLocation}
            isResolvingAddress={isResolvingAddress}
            onCustomNameChange={handleCustomNameChange}
          />
        ) : null}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="outlined" onClick={() => navigate("/dashboard")}>Back</Button>
          <Button variant="contained" onClick={handleSave} disabled={isResolvingAddress}>
            Save location
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}

export default TripLocationPickerPage;
