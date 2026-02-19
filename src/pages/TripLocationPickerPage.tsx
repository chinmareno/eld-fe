import {
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LocationMapCard from "../components/location/LocationMapCard";
import LocationSearchCard from "../components/location/LocationSearchCard";
import SelectedLocationCard from "../components/location/SelectedLocationCard";
import { reverseGeocode, searchLocations } from "../lib/geocoding";
import type { TripLocation } from "../types/location";
import type { TripDraft } from "../types/tripDraft";

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795];
const DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 3;
const COORD_PRECISION = 0.000001;

type TripLocationPickerPageProps = {
  tripDraft: TripDraft;
  onTripDraftChange: (draft: TripDraft) => void;
};

const getLabel = (type: string | undefined) => {
  switch (type) {
    case "current":
      return "Current location";
    case "pickup":
      return "Pickup location";
    case "dropoff":
      return "Dropoff location";
    default:
      return "Location";
  }
};

const getDraftLocation = (draft: TripDraft, type: string | undefined) => {
  if (type === "current") return draft.currentLocation;
  if (type === "pickup") return draft.pickupLocation;
  if (type === "dropoff") return draft.dropoffLocation;
  return null;
};

const updateDraftLocation = (
  draft: TripDraft,
  type: string | undefined,
  location: TripLocation,
) => {
  if (type === "current") return { ...draft, currentLocation: location };
  if (type === "pickup") return { ...draft, pickupLocation: location };
  if (type === "dropoff") return { ...draft, dropoffLocation: location };
  return draft;
};

function TripLocationPickerPage({ tripDraft, onTripDraftChange }: TripLocationPickerPageProps) {
  const navigate = useNavigate();
  const { type } = useParams();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TripLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<TripLocation | null>(
    getDraftLocation(tripDraft, type),
  );
  const [mapCenter, setMapCenter] = useState<[number, number]>(
    selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : DEFAULT_CENTER,
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLocatingCurrent, setIsLocatingCurrent] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const reverseRequestIdRef = useRef(0);

  const label = getLabel(type);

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
          setErrorMessage("Unable to search locations. Try again.");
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
    const updateSelectedByCenter = async () => {
      const requestId = reverseRequestIdRef.current + 1;
      reverseRequestIdRef.current = requestId;
      setIsResolvingAddress(true);
      setErrorMessage("");

      try {
        const result = await reverseGeocode(mapCenter[0], mapCenter[1]);
        if (reverseRequestIdRef.current !== requestId) {
          return;
        }

        setSelectedLocation((prev) => {
          const isSameLocation = Boolean(
            prev &&
              Math.abs(prev.lat - mapCenter[0]) < COORD_PRECISION &&
              Math.abs(prev.lng - mapCenter[1]) < COORD_PRECISION,
          );

          return {
            ...result,
            customName: isSameLocation ? prev?.customName ?? "" : "",
          };
        });
      } catch {
        if (reverseRequestIdRef.current === requestId) {
          setErrorMessage("Unable to resolve address.");
        }
      } finally {
        if (reverseRequestIdRef.current === requestId) {
          setIsResolvingAddress(false);
        }
      }
    };

    void updateSelectedByCenter();
  }, [mapCenter]);

  const handleSelectLocation = (location: TripLocation) => {
    setErrorMessage("");
    setSearchResults([]);
    setSearchQuery(location.addressName);
    setSelectedLocation(location);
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
    setErrorMessage("");

    if (!navigator.geolocation) {
      setErrorMessage("Geolocation is not supported in this browser.");
      setIsLocatingCurrent(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCenter: [number, number] = [position.coords.latitude, position.coords.longitude];
        setMapCenter(nextCenter);
        setIsLocatingCurrent(false);
      },
      () => {
        setErrorMessage("Unable to access current location.");
        setIsLocatingCurrent(false);
      },
      { enableHighAccuracy: true },
    );
  };

  const handleSave = () => {
    if (!selectedLocation) {
      setErrorMessage("Select a location before saving.");
      return;
    }

    const updated = updateDraftLocation(tripDraft, type, selectedLocation);
    onTripDraftChange(updated);
    navigate("/dashboard");
  };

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
          selectedLocation={selectedLocation}
          isResolvingAddress={isResolvingAddress}
          onCenterChange={handleMapCenterChange}
        />

        {selectedLocation ? (
          <SelectedLocationCard
            location={selectedLocation}
            onCustomNameChange={handleCustomNameChange}
          />
        ) : null}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="outlined" onClick={() => navigate("/dashboard")}>Back</Button>
          <Button variant="contained" onClick={handleSave}>
            Save location
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}

export default TripLocationPickerPage;
