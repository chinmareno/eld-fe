import { Alert, Button, Dialog, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";
import type { FormEvent } from "react";

export type CompleteTripModalProps = Readonly<{
  open: boolean;
  value: string;
  isSubmitting: boolean;
  timeZone: string;
  errorMessage: string;
  onChange: (value: string) => void;
  onUseCurrentTime: () => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}>;

function CompleteTripModal({
  open,
  value,
  isSubmitting,
  timeZone,
  errorMessage,
  onChange,
  onUseCurrentTime,
  onClose,
  onSubmit,
}: CompleteTripModalProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Complete trip</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} component="form" onSubmit={onSubmit}>
          {errorMessage ? (
            <Alert severity="error" variant="filled">
              {errorMessage}
            </Alert>
          ) : null}
          <TextField
            label="Complete time"
            type="datetime-local"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            InputLabelProps={{ shrink: true }}
            required
            helperText={`Auto-filled with current time (${timeZone}).`}
          />
          <Button type="button" variant="text" onClick={onUseCurrentTime}>
            Use current time
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? "Completing..." : "Complete trip"}
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

export default CompleteTripModal;
