import { Card, CardContent, Container, Stack, Typography } from "@mui/material";
import type { User } from "../types/auth";

type DashboardPageProps = {
  user: User;
};

function DashboardPage({ user }: DashboardPageProps) {
  return (
    <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Card sx={{ maxWidth: 760, mx: "auto" }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={2}>
            <Typography variant="h4" color="text.primary">
              Welcome, {user.driver_name ?? user.username}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              You're signed in. Start by setting up your trip and updating your
              duty status.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}

export default DashboardPage;
