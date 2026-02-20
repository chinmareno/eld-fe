import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import type { FormEvent } from "react";
import type { TripStatus } from "../../types/trip";

type StatusOption = {
  label: string;
  value: TripStatus;
};

export type StatusChangeFormState = {
  status: TripStatus;
  effectiveAt: string;
};

export type StatusChangeModalProps = Readonly<{
  open: boolean;
  statusOptions: StatusOption[];
  value: StatusChangeFormState;
  isSubmitting: boolean;
  isSubmitDisabled: boolean;
  timeZone: string;
  errorMessage: string;
  statusHelperText: string;
  onChange: (field: keyof StatusChangeFormState, value: string) => void;
  onUseCurrentEffectiveTime: () => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}>;

function StatusChangeModal({
  open,
  statusOptions,
  value,
  isSubmitting,
  isSubmitDisabled,
  timeZone,
  errorMessage,
  statusHelperText,
  onChange,
  onUseCurrentEffectiveTime,
  onClose,
  onSubmit,
}: StatusChangeModalProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Change duty status</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} component="form" onSubmit={onSubmit}>
          {errorMessage ? (
            <Alert severity="error" variant="filled">
              {errorMessage}
            </Alert>
          ) : null}
          <TextField
            select
            label="Status"
            value={value.status}
            onChange={(event) => onChange("status", event.target.value)}
            fullWidth
            required
            helperText={statusHelperText}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Change status time"
            type="datetime-local"
            value={value.effectiveAt}
            onChange={(event) => onChange("effectiveAt", event.target.value)}
            InputLabelProps={{ shrink: true }}
            required
            helperText={`Auto-filled with current time (${timeZone}).`}
          />
          <Button type="button" variant="text" onClick={onUseCurrentEffectiveTime}>
            Use current time
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitDisabled}>
            {isSubmitting ? "Saving..." : "Save status"}
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

export default StatusChangeModal;
