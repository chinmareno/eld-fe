import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from "@mui/material";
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
              <TextField
                select
                label="Log day"
                value={selectedIndex}
                onChange={(event) => onSelectIndex(Number(event.target.value))}
              >
                {logs.map((log, index) => (
                  <MenuItem key={`${log.date}-${index}`} value={index}>
                    {logLabel(log)}
                  </MenuItem>
                ))}
              </TextField>
              <EldLogGrid events={gridEvents} />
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
    </Card>
  );
}

export default EldLogsPanel;
