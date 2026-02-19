import {
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { LeafletMouseEvent } from "leaflet";
import LocationMapCard from "../components/location/LocationMapCard";
import LocationSearchCard from "../components/location/LocationSearchCard";
import SelectedLocationCard from "../components/location/SelectedLocationCard";
import type { TripDraft } from "../types/tripDraft";
import type { TripLocation } from "../types/location";
import { reverseGeocode, searchLocations } from "../lib/geocoding";

const DEFAULT_CENTER: [number, number] = [39.5, -98.35];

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
  const [errorMessage, setErrorMessage] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const center: [number, number] = selectedLocation
    ? [selectedLocation.lat, selectedLocation.lng]
    : DEFAULT_CENTER;
  const label = getLabel(type);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    setErrorMessage("");
    try {
      const results = await searchLocations(searchQuery.trim());
      setSearchResults(results);
    } catch {
      setErrorMessage("Unable to search locations. Try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = (location: TripLocation) => {
    setSelectedLocation(location);
  };

  const handleMapClick = async (event: LeafletMouseEvent) => {
    setErrorMessage("");
    try {
      const result = await reverseGeocode(event.latlng.lat, event.latlng.lng);
      setSelectedLocation(result);
    } catch {
      setErrorMessage("Unable to resolve address.");
    }
  };

  const handleUseCurrentLocation = () => {
    setErrorMessage("");
    if (!navigator.geolocation) {
      setErrorMessage("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const result = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          setSelectedLocation(result);
        } catch {
          setErrorMessage("Unable to resolve address for current location.");
        }
      },
      () => {
        setErrorMessage("Unable to access current location.");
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
                Search for a location or click the map to choose a point.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <LocationSearchCard
          errorMessage={errorMessage}
          searchQuery={searchQuery}
          isSearching={isSearching}
          searchResults={searchResults}
          selectedLocation={selectedLocation}
          onSearchQueryChange={setSearchQuery}
          onSearch={handleSearch}
          onUseCurrentLocation={handleUseCurrentLocation}
          onSelectLocation={handleSelectLocation}
        />

        <LocationMapCard
          center={center}
          selectedLocation={selectedLocation}
          onMapClick={handleMapClick}
        />

        {selectedLocation ? <SelectedLocationCard location={selectedLocation} /> : null}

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
