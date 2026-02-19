import { Alert, Card, CardContent, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import type { EldLogDay } from "../../types/trip";
import EldLogGrid from "../EldLogGrid";

export type EldLogsPanelProps = Readonly<{
  logs: EldLogDay[];
  selectedIndex: number;
  gridEvents: { status: EldLogDay["entries"][number]["status"]; start_hour: number; end_hour: number }[];
  onSelectIndex: (index: number) => void;
  logLabel: (log: EldLogDay) => string;
}>;

const MAX_RANGE_DAYS = 30;

const addDays = (isoDate: string, days: number) => {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function EldLogsPanel({
  logs,
  selectedIndex,
  gridEvents,
  onSelectIndex,
  logLabel,
}: EldLogsPanelProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const maxEndDate = startDate ? addDays(startDate, MAX_RANGE_DAYS) : "";
  const rangeError =
    startDate && endDate && endDate < startDate
      ? "End date must be on or after start date."
      : startDate && endDate && endDate > maxEndDate
        ? `Date range cannot exceed ${MAX_RANGE_DAYS} days.`
        : "";

  const filteredLogItems = useMemo(() => {
    const hasStart = Boolean(startDate);
    const hasEnd = Boolean(endDate);
    if (!hasStart && !hasEnd) {
      return logs.map((log, index) => ({ log, index }));
    }

    return logs
      .map((log, index) => ({ log, index }))
      .filter(({ log }) => {
        if (hasStart && log.date < startDate) {
          return false;
        }
        if (hasEnd && log.date > endDate) {
          return false;
        }
        return true;
      });
  }, [logs, startDate, endDate]);

  useEffect(() => {
    if (!filteredLogItems.length) {
      return;
    }
    const isSelectedVisible = filteredLogItems.some((item) => item.index === selectedIndex);
    if (!isSelectedVisible) {
      onSelectIndex(filteredLogItems[0].index);
    }
  }, [filteredLogItems, onSelectIndex, selectedIndex]);

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6">ELD logs</Typography>
          {logs.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No ELD logs yet. Log a status change to generate the daily grid.
            </Typography>
          ) : (
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Start date"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
                <TextField
                  label="End date"
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{
                    min: startDate || undefined,
                    max: maxEndDate || undefined,
                  }}
                  fullWidth
                />
              </Stack>
              {rangeError ? (
                <Alert severity="warning">{rangeError}</Alert>
              ) : null}
              <TextField
                select
                label="Log day"
                value={selectedIndex}
                onChange={(event) => onSelectIndex(Number(event.target.value))}
                disabled={filteredLogItems.length === 0}
              >
                {filteredLogItems.map(({ log, index }) => (
                  <MenuItem key={`${log.date}-${index}`} value={index}>
                    {logLabel(log)}
                  </MenuItem>
                ))}
              </TextField>
              {filteredLogItems.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No logs in this date range.
                </Typography>
              ) : (
                <EldLogGrid events={gridEvents} />
              )}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default EldLogsPanel;
