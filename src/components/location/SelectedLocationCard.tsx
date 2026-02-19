import { Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import type { TripLocation } from "../../types/location";
import { getTripLocationLabel } from "../../types/location";

export type SelectedLocationCardProps = Readonly<{
  location: TripLocation;
  onCustomNameChange: (value: string) => void;
}>;

function SelectedLocationCard({ location, onCustomNameChange }: SelectedLocationCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="subtitle1">Selected address</Typography>
          <Typography variant="body2" color="text.secondary">
            {location.addressName}
          </Typography>
          <TextField
            label="Custom location name (optional)"
            placeholder="Example: Crazy Guy Factory"
            value={location.customName}
            onChange={(event) => onCustomNameChange(event.target.value)}
            fullWidth
          />
          <Typography variant="body2">{getTripLocationLabel(location)}</Typography>
          <Typography variant="caption" color="text.secondary">
            {location.lat}, {location.lng}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default SelectedLocationCard;
