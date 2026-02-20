import {
  Alert,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import type { EldLogDay } from "../../types/trip";
import EldLogGrid from "../EldLogGrid";

export type EldLogsPanelProps = Readonly<{
  logs: EldLogDay[];
  selectedIndex: number;
  gridEvents: { status: EldLogDay["entries"][number]["status"]; start_hour: number; end_hour: number }[];
  onSelectIndex: (index: number) => void;
  logLabel: (log: EldLogDay) => string;
  startDate: string;
  endDate: string;
  filterError: string;
  isApplyingFilter: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  emptyStateMessage?: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onApplyFilter: () => void;
  onClearFilter: () => void;
  onLoadMore: () => void;
}>;

function EldLogsPanel({
  logs,
  selectedIndex,
  gridEvents,
  onSelectIndex,
  logLabel,
  startDate,
  endDate,
  filterError,
  isApplyingFilter,
  hasMore,
  isLoadingMore,
  emptyStateMessage,
  onStartDateChange,
  onEndDateChange,
  onApplyFilter,
  onClearFilter,
  onLoadMore,
}: EldLogsPanelProps) {
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const selectedLog = useMemo(() => logs[selectedIndex] ?? null, [logs, selectedIndex]);

  const openLogModal = (index: number) => {
    onSelectIndex(index);
    setIsLogModalOpen(true);
  };

  const closeLogModal = () => {
    setIsLogModalOpen(false);
  };

  const downloadSelectedLog = () => {
    if (!selectedLog) {
      return;
    }
    const payload = JSON.stringify(selectedLog, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `eld-log-${selectedLog.date}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6">ELD logs</Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Start date"
              type="date"
              value={startDate}
              onChange={(event) => onStartDateChange(event.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="End date"
              type="date"
              value={endDate}
              onChange={(event) => onEndDateChange(event.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Button
              type="button"
              variant="contained"
              onClick={onApplyFilter}
              disabled={isApplyingFilter || Boolean(filterError)}
            >
              Apply filter
            </Button>
            <Button type="button" variant="text" onClick={onClearFilter}>
              Clear filter
            </Button>
          </Stack>

          {filterError ? <Alert severity="warning">{filterError}</Alert> : null}

          {logs.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {emptyStateMessage ?? "No completed ELD logs yet."}
            </Typography>
          ) : (
            <Stack spacing={2}>
              <Typography variant="subtitle2">Available ELD days</Typography>
              <Paper variant="outlined" sx={{ maxHeight: 280, overflowY: "auto" }}>
                <List disablePadding>
                  {logs.map((log, index) => (
                    <ListItemButton
                      key={`${log.date}-${index}`}
                      selected={index === selectedIndex}
                      onClick={() => openLogModal(index)}
                    >
                      <ListItemText primary={log.date} />
                    </ListItemButton>
                  ))}
                </List>
              </Paper>
              {hasMore ? (
                <Button
                  type="button"
                  variant="outlined"
                  onClick={onLoadMore}
                  disabled={isLoadingMore}
                >
                  {isLoadingMore ? "Loading more..." : "Load more"}
                </Button>
              ) : null}
            </Stack>
          )}
        </Stack>
      </CardContent>

      <Dialog open={isLogModalOpen} onClose={closeLogModal} maxWidth="md" fullWidth>
        <DialogTitle>{selectedLog ? logLabel(selectedLog) : "ELD log"}</DialogTitle>
        <DialogContent dividers>
          {selectedLog ? (
            <EldLogGrid events={gridEvents} />
          ) : (
            <Typography variant="body2" color="text.secondary">
              No log selected.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={closeLogModal}>
            Close
          </Button>
          <Button type="button" variant="contained" onClick={downloadSelectedLog} disabled={!selectedLog}>
            Download
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default EldLogsPanel;
