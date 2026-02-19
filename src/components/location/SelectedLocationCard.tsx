import { Card, CardContent, Stack, Typography } from "@mui/material";
import type { TripLocation } from "../../types/location";

export type SelectedLocationCardProps = Readonly<{
  location: TripLocation;
}>;

function SelectedLocationCard({ location }: SelectedLocationCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="subtitle1">Selected address</Typography>
          <Typography variant="body2" color="text.secondary">
            {location.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {location.lat}, {location.lng}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default SelectedLocationCard;
