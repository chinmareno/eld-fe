import {
  Alert,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
} from "@mui/material";
import type { TripLocation } from "../../types/location";

export type LocationSearchCardProps = Readonly<{
  errorMessage: string;
  searchQuery: string;
  isSearching: boolean;
  searchResults: TripLocation[];
  selectedLocation: TripLocation | null;
  onSearchQueryChange: (value: string) => void;
  onSearch: () => void;
  onUseCurrentLocation: () => void;
  onSelectLocation: (location: TripLocation) => void;
}>;

function LocationSearchCard({
  errorMessage,
  searchQuery,
  isSearching,
  searchResults,
  selectedLocation,
  onSearchQueryChange,
  onSearch,
  onUseCurrentLocation,
  onSelectLocation,
}: LocationSearchCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          {errorMessage ? (
            <Alert severity="error" variant="filled">
              {errorMessage}
            </Alert>
          ) : null}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Search address"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              fullWidth
            />
            <Button variant="contained" onClick={onSearch} disabled={isSearching}>
              {isSearching ? "Searching..." : "Search"}
            </Button>
            <Button variant="outlined" onClick={onUseCurrentLocation}>
              Use current location
            </Button>
          </Stack>
          {searchResults.length ? (
            <Stack spacing={1}>
              {searchResults.map((result) => (
                <Button
                  key={`${result.lat}-${result.lng}`}
                  variant={
                    selectedLocation?.lat === result.lat &&
                    selectedLocation?.lng === result.lng
                      ? "contained"
                      : "outlined"
                  }
                  onClick={() => onSelectLocation(result)}
                >
                  {result.name}
                </Button>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default LocationSearchCard;
