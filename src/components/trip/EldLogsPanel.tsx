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

const STATUS_ROWS: { label: string; value: EldLogDay["entries"][number]["status"] }[] = [
  { label: "OFF DUTY", value: "off_duty" },
  { label: "SLEEPER BERTH", value: "sleeper" },
  { label: "DRIVING", value: "driving" },
  { label: "ON DUTY (NOT DRIVING)", value: "on_duty" },
];

const statusRowIndex = (status: EldLogDay["entries"][number]["status"]) =>
  STATUS_ROWS.findIndex((row) => row.value === status);

const clampHour = (value: number) => Math.min(24, Math.max(0, value));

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

  const buildEldCanvas = () => {
    if (!selectedLog) {
      return null;
    }

    const width = 1400;
    const height = 620;
    const leftLabelWidth = 280;
    const topOffset = 100;
    const rowHeight = 110;
    const gridWidth = width - leftLabelWidth - 60;
    const gridHeight = rowHeight * STATUS_ROWS.length;
    const gridLeft = leftLabelWidth;
    const gridTop = topOffset;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#0f172a";
    ctx.font = "700 30px Arial";
    ctx.fillText(`ELD Log ${selectedLog.date}`, 40, 48);
    ctx.font = "500 16px Arial";
    ctx.fillStyle = "#475569";
    ctx.fillText("Status grid by day", 40, 74);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;

    for (let i = 0; i <= STATUS_ROWS.length; i += 1) {
      const y = gridTop + i * rowHeight;
      ctx.beginPath();
      ctx.moveTo(gridLeft, y);
      ctx.lineTo(gridLeft + gridWidth, y);
      ctx.stroke();
    }

    for (let hour = 0; hour <= 24; hour += 1) {
      const x = gridLeft + (hour / 24) * gridWidth;
      ctx.beginPath();
      ctx.moveTo(x, gridTop);
      ctx.lineTo(x, gridTop + gridHeight);
      ctx.stroke();
      if (hour < 24) {
        ctx.fillStyle = "#64748b";
        ctx.font = "500 14px Arial";
        ctx.fillText(String(hour), x + 4, gridTop - 12);
      }
    }

    STATUS_ROWS.forEach((row, rowIndex) => {
      const y = gridTop + rowIndex * rowHeight + rowHeight / 2 + 6;
      ctx.fillStyle = "#0f172a";
      ctx.font = "600 16px Arial";
      ctx.fillText(row.label, 24, y);
    });

    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const event of gridEvents) {
      const row = statusRowIndex(event.status);
      if (row === -1) {
        continue;
      }
      const start = clampHour(event.start_hour);
      const end = clampHour(event.end_hour);
      if (end <= start) {
        continue;
      }
      const x1 = gridLeft + (start / 24) * gridWidth;
      const x2 = gridLeft + (end / 24) * gridWidth;
      const y = gridTop + row * rowHeight + rowHeight / 2;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
    }

    return canvas;
  };

  const downloadSelectedLogAsImage = (format: "image/jpeg" | "image/webp", extension: "jpg" | "webp") => {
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
        anchor.download = `eld-log-${selectedLog.date}.${extension}`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      format,
      0.95,
    );
  };

  const downloadSelectedLogAsPdf = () => {
    if (!selectedLog) {
      return;
    }
    const canvas = buildEldCanvas();
    if (!canvas) {
      return;
    }
    const imageDataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const printWindow = window.open("", "_blank", "noopener,noreferrer");
    if (!printWindow) {
      return;
    }
    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>ELD Log ${selectedLog.date}</title>
          <style>
            body { margin: 0; padding: 16px; font-family: Arial, sans-serif; }
            img { width: 100%; height: auto; }
          </style>
        </head>
        <body>
          <img src="${imageDataUrl}" alt="ELD Log ${selectedLog.date}" />
          <script>
            window.onload = function () {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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
          <Button
            type="button"
            variant="contained"
            onClick={downloadSelectedLogAsPdf}
            disabled={!selectedLog}
          >
            PDF
          </Button>
          <Button
            type="button"
            variant="outlined"
            onClick={() => downloadSelectedLogAsImage("image/webp", "webp")}
            disabled={!selectedLog}
          >
            WEBP
          </Button>
          <Button
            type="button"
            variant="outlined"
            onClick={() => downloadSelectedLogAsImage("image/jpeg", "jpg")}
            disabled={!selectedLog}
          >
            JPG
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default EldLogsPanel;
