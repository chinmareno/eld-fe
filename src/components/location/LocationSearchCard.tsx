import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import type { TripLocation } from "../../types/location";
import { getTripLocationLabel } from "../../types/location";

export type LocationSearchCardProps = Readonly<{
  errorMessage: string;
  searchQuery: string;
  isSearching: boolean;
  isLocatingCurrent: boolean;
  searchResults: TripLocation[];
  selectedLocation: TripLocation | null;
  onSearchQueryChange: (value: string) => void;
  onUseCurrentLocation: () => void;
  onSelectLocation: (location: TripLocation) => void;
}>;

function LocationSearchCard({
  errorMessage,
  searchQuery,
  isSearching,
  isLocatingCurrent,
  searchResults,
  selectedLocation,
  onSearchQueryChange,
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
              helperText="Results appear automatically (max 5)."
              fullWidth
            />
            <Button
              variant="contained"
              onClick={onUseCurrentLocation}
              disabled={isLocatingCurrent}
              startIcon={
                isLocatingCurrent ? <CircularProgress color="inherit" size={16} /> : <MyLocationIcon />
              }
            >
              {isLocatingCurrent ? "Locating..." : "Use my current location"}
            </Button>
          </Stack>
          {isSearching ? <Typography variant="body2">Searching...</Typography> : null}
          {searchResults.length ? (
            <Stack spacing={1}>
              <Divider />
              {searchResults.map((result) => (
                <Button
                  key={`${result.lat}-${result.lng}-${result.addressName}`}
                  variant={
                    selectedLocation?.lat === result.lat &&
                    selectedLocation?.lng === result.lng
                      ? "contained"
                      : "outlined"
                  }
                  onClick={() => onSelectLocation(result)}
                >
                  {getTripLocationLabel(result)}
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
