import { Box, Button, Card, CardContent, Container, Stack, Typography } from "@mui/material";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useNavigate } from "react-router-dom";

type NotFoundPageProps = {
  isAuthenticated: boolean;
};

function NotFoundPage({ isAuthenticated }: NotFoundPageProps) {
  const navigate = useNavigate();
  const primaryTarget = isAuthenticated ? "/dashboard" : "/login";
  const primaryLabel = isAuthenticated ? "Back to dashboard" : "Back to login";

  return (
    <Container maxWidth="md" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Card sx={{ maxWidth: 640, mx: "auto" }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3} alignItems="center" textAlign="center">
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                bgcolor: "warning.light",
                color: "warning.main",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <WarningAmberIcon sx={{ fontSize: 36 }} />
            </Box>
            <Box>
              <Typography variant="h4" color="text.primary" gutterBottom>
                Page not found
              </Typography>
              <Typography variant="body1" color="text.secondary">
                The page you are looking for does not exist or has moved.
              </Typography>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate(primaryTarget, { replace: true })}
              >
                {primaryLabel}
              </Button>
              <Button variant="outlined" color="primary" onClick={() => navigate(-1)}>
                Go back
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}

export default NotFoundPage;
