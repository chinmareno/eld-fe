import { Card, CardContent, CircularProgress, Stack, TextField, Typography } from "@mui/material";
import type { TripLocation } from "../../types/location";

export type SelectedLocationCardProps = Readonly<{
  location: TripLocation;
  isResolvingAddress: boolean;
  onCustomNameChange: (value: string) => void;
}>;

function SelectedLocationCard({
  location,
  isResolvingAddress,
  onCustomNameChange,
}: SelectedLocationCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="subtitle1">Selected address</Typography>
          {isResolvingAddress ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={14} />
              <Typography variant="body2" color="text.secondary">
                Updating address...
              </Typography>
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {location.addressName}
            </Typography>
          )}
          <TextField
            label="Custom address name (optional)"
            placeholder="Example: Main Distribution Center"
            value={location.customName}
            onChange={(event) => onCustomNameChange(event.target.value)}
            fullWidth
          />
          <Typography variant="caption" color="text.secondary">
            {location.lat}, {location.lng}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default SelectedLocationCard;
