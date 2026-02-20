import {
  Alert,
  Box,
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
import { useCallback, useMemo, useState } from "react";
import type { EldLogDay } from "../../types/trip";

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

const STATUS_ROWS: { label: string; value: EldLogDay["entries"][number]["status"] }[] = [
  { label: "OFF DUTY", value: "off_duty" },
  { label: "SLEEPER BERTH", value: "sleeper" },
  { label: "DRIVING", value: "driving" },
  { label: "ON DUTY (NOT DRIVING)", value: "on_duty" },
];

const statusRowIndex = (status: EldLogDay["entries"][number]["status"]) =>
  STATUS_ROWS.findIndex((row) => row.value === status);

const clampHour = (value: number) => Math.min(24, Math.max(0, value));
const formatDuration = (durationHours: number) => {
  const totalMinutes = Math.max(0, Math.round(durationHours * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
};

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

  const buildEldCanvas = useCallback(() => {
    if (!selectedLog) {
      return null;
    }

    const width = 1680;
    const leftColumnWidth = 240;
    const rightTotalsWidth = 130;
    const chartLeft = 26;
    const chartTop = 102;
    const rowHeight = 82;
    const gridLeft = chartLeft + leftColumnWidth;
    const gridWidth = width - chartLeft - leftColumnWidth - rightTotalsWidth - 36;
    const gridHeight = rowHeight * STATUS_ROWS.length;
    const gridTop = chartTop;
    const totalsLeft = gridLeft + gridWidth;
    const totalsRight = totalsLeft + rightTotalsWidth;
    const remarksScaleTop = gridTop + gridHeight + 26;
    const remarksScaleHeight = 36;
    const remarksBodyTop = remarksScaleTop + remarksScaleHeight;
    const remarksBodyHeight = 168;
    const height = remarksBodyTop + remarksBodyHeight + 36;
    const quarterSegments = 96;
    const segmentTolerance = 0.05;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    const rowBackgrounds = ["#ffffff", "#ffffff", "#ffffff", "#ffffff"];
    const totalsByStatus: Record<EldLogDay["entries"][number]["status"], number> = {
      off_duty: 0,
      sleeper: 0,
      driving: 0,
      on_duty: 0,
    };

    const normalizedSegments = gridEvents
      .map((event) => {
        const row = statusRowIndex(event.status);
        if (row === -1) {
          return null;
        }

        const start = clampHour(event.start_hour);
        let end = clampHour(event.end_hour);
        if (end <= start && end <= 0.001 && start > 0) {
          end = 24;
        }
        if (end <= start) {
          return null;
        }

        return {
          row,
          status: event.status,
          start,
          end,
        };
      })
      .filter(
        (
          segment,
        ): segment is {
          row: number;
          status: EldLogDay["entries"][number]["status"];
          start: number;
          end: number;
        } => segment !== null,
      )
      .sort((a, b) => a.start - b.start || a.end - b.end);

    for (const segment of normalizedSegments) {
      totalsByStatus[segment.status] += segment.end - segment.start;
    }

    STATUS_ROWS.forEach((_row, rowIndex) => {
      const y = gridTop + rowIndex * rowHeight;
      const fill = rowBackgrounds[rowIndex] ?? "#f8fafc";
      ctx.fillStyle = fill;
      ctx.fillRect(chartLeft, y, leftColumnWidth, rowHeight);
      ctx.fillRect(gridLeft, y, gridWidth, rowHeight);
      ctx.fillRect(totalsLeft, y, rightTotalsWidth, rowHeight);
    });

    const drawBoundaryTicks = (boundaryY: number, isBottomBoundary: boolean) => {
      for (let quarter = 0; quarter <= quarterSegments; quarter += 1) {
        const x = gridLeft + (quarter / quarterSegments) * gridWidth;
        const tickHeight = quarter % 4 === 0 ? 26 : quarter % 2 === 0 ? 19 : 13;
        if (quarter % 4 === 0) {
          ctx.strokeStyle = "#111111";
          ctx.lineWidth = 1.8;
        } else if (quarter % 2 === 0) {
          ctx.strokeStyle = "#111111";
          ctx.lineWidth = 1.4;
        } else {
          ctx.strokeStyle = "#111111";
          ctx.lineWidth = 1;
        }
        const yStart = isBottomBoundary ? boundaryY - tickHeight : boundaryY;
        const yEnd = isBottomBoundary ? boundaryY : boundaryY + tickHeight;
        ctx.beginPath();
        ctx.moveTo(x, yStart);
        ctx.lineTo(x, yEnd);
        ctx.stroke();
      }
    };

    for (let boundaryIndex = 0; boundaryIndex <= STATUS_ROWS.length; boundaryIndex += 1) {
      const y = gridTop + boundaryIndex * rowHeight;
      drawBoundaryTicks(y, boundaryIndex === STATUS_ROWS.length);
    }

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(chartLeft, gridTop, leftColumnWidth, gridHeight);
    ctx.strokeRect(gridLeft, gridTop, gridWidth, gridHeight);
    ctx.strokeRect(totalsLeft, gridTop, rightTotalsWidth, gridHeight);

    ctx.lineWidth = 1.3;
    for (let i = 1; i < STATUS_ROWS.length; i += 1) {
      const y = gridTop + i * rowHeight;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(totalsRight, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#111111";
    ctx.font = "700 30px Arial";
    ctx.fillText(`ELD Log ${selectedLog.date}`, chartLeft, 48);
    ctx.font = "600 12px Arial";
    ctx.fillText("Midnight", gridLeft + 4, gridTop - 14);
    ctx.fillText("noon", gridLeft + gridWidth / 2 - 14, gridTop - 14);
    ctx.fillText("Hours", totalsLeft + 28, gridTop - 14);

    ctx.font = "700 11px Arial";
    for (let hour = 1; hour < 24; hour += 1) {
      const x = gridLeft + (hour / 24) * gridWidth;
      ctx.fillStyle = "#111111";
      ctx.fillText(String(hour <= 12 ? hour : hour - 12), x - 6, gridTop - 14);
    }

    STATUS_ROWS.forEach((row, rowIndex) => {
      const y = gridTop + rowIndex * rowHeight + rowHeight / 2 + 5;
      ctx.fillStyle = "#111111";
      ctx.font = row.value === "on_duty" ? "600 15px Arial" : "700 22px Arial";
      ctx.fillText(row.label, chartLeft + 16, y);

      const totalText = formatDuration(totalsByStatus[row.value]);
      ctx.fillStyle = "#111111";
      ctx.font = "700 22px monospace";
      ctx.fillText(totalText, totalsLeft + 10, y);
    });

    const toX = (hour: number) => gridLeft + (hour / 24) * gridWidth;
    const rowY = (row: number) => gridTop + row * rowHeight + rowHeight / 2;

    if (normalizedSegments.length > 0) {
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 6;
      ctx.lineCap = "square";
      ctx.lineJoin = "miter";

      for (const segment of normalizedSegments) {
        ctx.beginPath();
        ctx.moveTo(toX(segment.start), rowY(segment.row));
        ctx.lineTo(toX(segment.end), rowY(segment.row));
        ctx.stroke();
      }

      for (let i = 1; i < normalizedSegments.length; i += 1) {
        const previous = normalizedSegments[i - 1];
        const current = normalizedSegments[i];
        const hourDiff = current.start - previous.end;
        const isContinuous = Math.abs(hourDiff) <= segmentTolerance;
        if (!isContinuous) {
          continue;
        }

        if (Math.abs(hourDiff) > 0.001) {
          ctx.beginPath();
          ctx.moveTo(toX(previous.end), rowY(previous.row));
          ctx.lineTo(toX(current.start), rowY(previous.row));
          ctx.stroke();
        }

        if (current.row !== previous.row) {
          ctx.beginPath();
          ctx.moveTo(toX(current.start), rowY(previous.row));
          ctx.lineTo(toX(current.start), rowY(current.row));
          ctx.stroke();
        }
      }
    }

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(chartLeft, remarksScaleTop, leftColumnWidth, remarksScaleHeight + remarksBodyHeight);
    ctx.strokeRect(gridLeft, remarksScaleTop, gridWidth, remarksScaleHeight);
    ctx.strokeRect(gridLeft, remarksBodyTop, gridWidth, remarksBodyHeight);
    ctx.strokeRect(totalsLeft, remarksScaleTop, rightTotalsWidth, remarksScaleHeight + remarksBodyHeight);

    for (let quarter = 0; quarter <= quarterSegments; quarter += 1) {
      const x = gridLeft + (quarter / quarterSegments) * gridWidth;
      const tickHeight = quarter % 4 === 0 ? 24 : quarter % 2 === 0 ? 16 : 10;
      if (quarter % 4 === 0) {
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 1.8;
      } else if (quarter % 2 === 0) {
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 1.4;
      } else {
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 1;
      }
      ctx.beginPath();
      ctx.moveTo(x, remarksScaleTop);
      ctx.lineTo(x, remarksScaleTop + tickHeight);
      ctx.stroke();
    }

    ctx.fillStyle = "#111111";
    ctx.font = "700 11px Arial";
    ctx.fillText("Midnight", gridLeft + 4, remarksScaleTop - 6);
    for (let hour = 1; hour < 24; hour += 1) {
      const x = gridLeft + (hour / 24) * gridWidth;
      ctx.fillText(String(hour <= 12 ? hour : hour - 12), x - 6, remarksScaleTop - 6);
    }

    ctx.fillStyle = "#111111";
    ctx.font = "800 34px Arial";
    ctx.fillText("REMARKS", chartLeft + 8, remarksBodyTop + 92);

    return canvas;
  }, [gridEvents, selectedLog]);

  const selectedLogPreviewDataUrl =
    selectedLog && isLogModalOpen
      ? buildEldCanvas()?.toDataURL("image/png") ?? null
      : null;

  const downloadSelectedLogAsWebp = () => {
    if (!selectedLog) {
      return;
    }
    const canvas = buildEldCanvas();
    if (!canvas) {
      return;
    }
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `eld-log-${selectedLog.date}.webp`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      "image/webp",
      0.95,
    );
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

      <Dialog open={isLogModalOpen} onClose={closeLogModal} maxWidth="xl" fullWidth>
        <DialogTitle>{selectedLog ? logLabel(selectedLog) : "ELD log"}</DialogTitle>
        <DialogContent dividers>
          {selectedLog && selectedLogPreviewDataUrl ? (
            <Box sx={{ overflowX: "auto" }}>
              <Box
                component="img"
                src={selectedLogPreviewDataUrl}
                alt={`ELD log preview ${selectedLog.date}`}
                sx={{
                  display: "block",
                  width: "100%",
                  minWidth: 1100,
                  height: "auto",
                  bgcolor: "#ffffff",
                }}
              />
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No log selected.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button type="button" variant="contained" onClick={downloadSelectedLogAsWebp} disabled={!selectedLog}>
            Download
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default EldLogsPanel;
