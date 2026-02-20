import { Box, Typography } from "@mui/material";
import { useMemo } from "react";
import type { TripStatus } from "../types/trip";

type GridEvent = Readonly<{
  status: TripStatus;
  start_hour: number;
  end_hour: number;
}>;

type EldLogGridProps = Readonly<{
  events: GridEvent[];
}>;

const HOUR_COUNT = 24;
const QUARTER_COUNT = HOUR_COUNT * 4;
const ROW_HEIGHT = 62;
const AXIS_HEIGHT = 58;
const SEGMENT_STROKE = 6;
const CONTIGUOUS_TOLERANCE_HOURS = 0.05;
const CHART_WIDTH_UNITS = HOUR_COUNT * 100;
const LEFT_COLUMN_WIDTH = 210;
const RIGHT_TOTALS_WIDTH = 120;
const GRID_MIN_WIDTH = 980;
const REMARKS_SCALE_HEIGHT = 36;
const REMARKS_BODY_HEIGHT = 156;
const REMARKS_LINE_SPACING = 26;

const STATUS_ROWS: ReadonlyArray<{
  label: string;
  value: TripStatus;
}> = [
  { label: "1: OFF DUTY", value: "off_duty" },
  { label: "2: SLEEPER BERTH", value: "sleeper" },
  { label: "3: DRIVING", value: "driving" },
  { label: "4: ON DUTY (NOT DRIVING)", value: "on_duty" },
];

const STATUS_ROW_INDEX: Record<TripStatus, number> = {
  off_duty: 0,
  sleeper: 1,
  driving: 2,
  on_duty: 3,
};

const clampHour = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(HOUR_COUNT, Math.max(0, value));
};

const formatDuration = (durationHours: number) => {
  const totalMinutes = Math.max(0, Math.round(durationHours * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
};

const hourLabel = (hour: number) => {
  if (hour === 12) {
    return "";
  }
  return String(hour < 12 ? hour : hour - 12);
};

function EldLogGrid({ events }: EldLogGridProps) {
  const normalizedSegments = useMemo(() => {
    return events
      .map((event, index) => {
        const startHour = clampHour(event.start_hour);
        let endHour = clampHour(event.end_hour);

        // Midnight boundary can appear as 00:00 on the next day split.
        if (endHour <= startHour && endHour <= 0.001 && startHour > 0) {
          endHour = 24;
        }

        return {
          key: `${event.status}-${index}`,
          status: event.status,
          row: STATUS_ROW_INDEX[event.status],
          startHour,
          endHour,
        };
      })
      .filter((segment) => segment.endHour > segment.startHour)
      .sort((a, b) => a.startHour - b.startHour || a.endHour - b.endHour);
  }, [events]);

  const totalsByStatus = useMemo(() => {
    const totals: Record<TripStatus, number> = {
      off_duty: 0,
      sleeper: 0,
      driving: 0,
      on_duty: 0,
    };
    for (const segment of normalizedSegments) {
      totals[segment.status] += segment.endHour - segment.startHour;
    }
    return totals;
  }, [normalizedSegments]);

  const transitionLines = useMemo(() => {
    const verticals: { key: string; hour: number; fromRow: number; toRow: number }[] = [];
    const bridges: { key: string; row: number; startHour: number; endHour: number }[] = [];

    for (let i = 1; i < normalizedSegments.length; i += 1) {
      const previous = normalizedSegments[i - 1];
      const current = normalizedSegments[i];
      const hourDiff = current.startHour - previous.endHour;
      const isContinuous = Math.abs(hourDiff) <= CONTIGUOUS_TOLERANCE_HOURS;

      if (!isContinuous) {
        continue;
      }

      if (Math.abs(hourDiff) > 0.001) {
        bridges.push({
          key: `bridge-${i}`,
          row: previous.row,
          startHour: previous.endHour,
          endHour: current.startHour,
        });
      }

      if (previous.row !== current.row) {
        verticals.push({
          key: `vertical-${i}`,
          hour: current.startHour,
          fromRow: previous.row,
          toRow: current.row,
        });
      }
    }

    return { verticals, bridges };
  }, [normalizedSegments]);

  const tickMarks = useMemo(
    () =>
      Array.from({ length: QUARTER_COUNT + 1 }, (_, index) => {
        const x = (index / QUARTER_COUNT) * CHART_WIDTH_UNITS;
        const strokeWidth = index % 4 === 0 ? 1.8 : index % 2 === 0 ? 1.4 : 1;
        const size = index % 4 === 0 ? 18 : index % 2 === 0 ? 12 : 8;
        return { key: index, x, strokeWidth, size };
      }),
    [],
  );

  const rowBoundaries = useMemo(
    () =>
      Array.from(
        { length: STATUS_ROWS.length + 1 },
        (_, index) => index * ROW_HEIGHT,
      ),
    [],
  );

  const totalChartHeight = ROW_HEIGHT * STATUS_ROWS.length;
  const remarksLineOffsets = useMemo(
    () =>
      Array.from(
        { length: Math.floor(REMARKS_BODY_HEIGHT / REMARKS_LINE_SPACING) },
        (_, index) => (index + 1) * REMARKS_LINE_SPACING,
      ).filter((offset) => offset < REMARKS_BODY_HEIGHT),
    [],
  );
  const gridTemplateColumns = `${LEFT_COLUMN_WIDTH}px minmax(${GRID_MIN_WIDTH}px, 1fr) ${RIGHT_TOTALS_WIDTH}px`;
  const gridMinWidth = LEFT_COLUMN_WIDTH + GRID_MIN_WIDTH + RIGHT_TOTALS_WIDTH;

  const hourToX = (hour: number) => (hour / HOUR_COUNT) * CHART_WIDTH_UNITS;
  const rowCenterY = (row: number) => row * ROW_HEIGHT + ROW_HEIGHT / 2;

  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        sx={{
          minWidth: gridMinWidth,
          border: "2px solid #111111",
          borderRadius: 1,
          overflow: "hidden",
          bgcolor: "#ffffff",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns,
            gridTemplateRows: `${AXIS_HEIGHT}px repeat(${STATUS_ROWS.length}, ${ROW_HEIGHT}px)`,
          }}
        >
          <Box
            sx={{
              gridColumn: 1,
              gridRow: 1,
              borderRight: "1px solid #111111",
              borderBottom: "1px solid #111111",
              px: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "#ffffff",
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, color: "#111111", textTransform: "uppercase" }}
            >
              Duty Status
            </Typography>
          </Box>

          <Box
            sx={{
              gridColumn: 2,
              gridRow: 1,
              position: "relative",
              borderBottom: "1px solid #111111",
              bgcolor: "#ffffff",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                position: "absolute",
                left: 6,
                top: 4,
                fontSize: "0.58rem",
                fontWeight: 600,
                color: "#111111",
                bgcolor: "#ffffff",
                px: 0.3,
              }}
            >
              Midnight
            </Typography>
            <Typography
              variant="caption"
              sx={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                top: 4,
                fontSize: "0.58rem",
                fontWeight: 600,
                color: "#111111",
                bgcolor: "#ffffff",
                px: 0.3,
              }}
            >
              noon
            </Typography>

            {Array.from({ length: HOUR_COUNT - 1 }, (_, i) => i + 1).map((hour) => {
              const label = hourLabel(hour);
              if (!label) {
                return null;
              }
              return (
                <Typography
                  key={`hour-${hour}`}
                  variant="caption"
                  sx={{
                    position: "absolute",
                    left: `${(hour / HOUR_COUNT) * 100}%`,
                    top: 24,
                    transform: "translateX(-50%)",
                    fontSize: "0.63rem",
                    fontWeight: 700,
                    color: "#111111",
                    bgcolor: "#ffffff",
                    px: 0.2,
                  }}
                >
                  {label}
                </Typography>
              );
            })}
          </Box>

          <Box
            sx={{
              gridColumn: 3,
              gridRow: 1,
              borderLeft: "1px solid #111111",
              borderBottom: "1px solid #111111",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "#ffffff",
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, color: "#111111", textTransform: "uppercase" }}
            >
              Hours
            </Typography>
          </Box>

          <Box
            sx={{
              gridColumn: 2,
              gridRow: `2 / span ${STATUS_ROWS.length}`,
              borderLeft: "1px solid #111111",
              borderRight: "1px solid #111111",
              position: "relative",
              height: totalChartHeight,
              bgcolor: "#ffffff",
            }}
          >
            <Box
              component="svg"
              viewBox={`0 0 ${CHART_WIDTH_UNITS} ${totalChartHeight}`}
              preserveAspectRatio="none"
              sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            >
              <rect width={CHART_WIDTH_UNITS} height={totalChartHeight} fill="#ffffff" />

              {rowBoundaries.map((y, index) => (
                <line
                  key={`h-${index}`}
                  x1={0}
                  y1={y}
                  x2={CHART_WIDTH_UNITS}
                  y2={y}
                  stroke="#111111"
                  strokeWidth={1.4}
                />
              ))}

              {tickMarks.map((tick) =>
                rowBoundaries.map((y, boundaryIndex) => {
                  const isBottomBoundary = boundaryIndex === rowBoundaries.length - 1;
                  const y1 = isBottomBoundary ? y - tick.size : y;
                  const y2 = isBottomBoundary ? y : y + tick.size;
                  return (
                    <line
                      key={`tick-${tick.key}-row-${boundaryIndex}`}
                      x1={tick.x}
                      y1={y1}
                      x2={tick.x}
                      y2={y2}
                      stroke="#1d1d1d"
                      strokeWidth={tick.strokeWidth}
                    />
                  );
                }),
              )}

              {normalizedSegments.map((segment) => (
                <line
                  key={segment.key}
                  x1={hourToX(segment.startHour)}
                  y1={rowCenterY(segment.row)}
                  x2={hourToX(segment.endHour)}
                  y2={rowCenterY(segment.row)}
                  stroke="#000000"
                  strokeWidth={SEGMENT_STROKE}
                  strokeLinecap="square"
                />
              ))}

              {transitionLines.bridges.map((bridge) => (
                <line
                  key={bridge.key}
                  x1={hourToX(bridge.startHour)}
                  y1={rowCenterY(bridge.row)}
                  x2={hourToX(bridge.endHour)}
                  y2={rowCenterY(bridge.row)}
                  stroke="#000000"
                  strokeWidth={SEGMENT_STROKE}
                  strokeLinecap="square"
                />
              ))}

              {transitionLines.verticals.map((vertical) => (
                <line
                  key={vertical.key}
                  x1={hourToX(vertical.hour)}
                  y1={rowCenterY(vertical.fromRow)}
                  x2={hourToX(vertical.hour)}
                  y2={rowCenterY(vertical.toRow)}
                  stroke="#000000"
                  strokeWidth={SEGMENT_STROKE}
                  strokeLinecap="square"
                />
              ))}
            </Box>
          </Box>

          {STATUS_ROWS.map((row, rowIndex) => (
            <Box
              key={`label-${row.value}`}
              sx={{
                gridColumn: 1,
                gridRow: rowIndex + 2,
                borderTop: rowIndex === 0 ? "none" : "1px solid #111111",
                borderRight: "1px solid #111111",
                px: 1.2,
                display: "flex",
                alignItems: "center",
                bgcolor: "#ffffff",
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: "#111111",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                {row.label}
              </Typography>
            </Box>
          ))}

          {STATUS_ROWS.map((row, rowIndex) => (
            <Box
              key={`total-${row.value}`}
              sx={{
                gridColumn: 3,
                gridRow: rowIndex + 2,
                borderTop: rowIndex === 0 ? "none" : "1px solid #111111",
                borderLeft: "1px solid #111111",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                px: 1,
                bgcolor: "#ffffff",
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: "#111111",
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                }}
              >
                {formatDuration(totalsByStatus[row.value])}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns,
            borderTop: "1px solid #111111",
            bgcolor: "#ffffff",
          }}
        >
          <Box
            sx={{
              borderRight: "1px solid #111111",
              display: "grid",
              gridTemplateRows: `${REMARKS_SCALE_HEIGHT}px ${REMARKS_BODY_HEIGHT}px`,
            }}
          >
            <Box sx={{ borderBottom: "1px solid #111111" }} />
            <Box sx={{ px: 1, pt: 0.6 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                  color: "#111111",
                }}
              >
                REMARKS
              </Typography>
            </Box>
          </Box>

          <Box sx={{ borderRight: "1px solid #111111" }}>
            <Box
              sx={{
                height: REMARKS_SCALE_HEIGHT,
                borderBottom: "1px solid #111111",
                position: "relative",
                bgcolor: "#ffffff",
              }}
            >
              <Box
                component="svg"
                viewBox={`0 0 ${CHART_WIDTH_UNITS} ${REMARKS_SCALE_HEIGHT}`}
                preserveAspectRatio="none"
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
              >
                {tickMarks.map((tick) => (
                  <line
                    key={`remarks-tick-${tick.key}`}
                    x1={tick.x}
                    y1={12}
                    x2={tick.x}
                    y2={12 + tick.size}
                    stroke="#1d1d1d"
                    strokeWidth={tick.strokeWidth}
                  />
                ))}
              </Box>
              <Typography
                variant="caption"
                sx={{
                  position: "absolute",
                  left: 6,
                  top: 0,
                  fontSize: "0.58rem",
                  fontWeight: 600,
                  color: "#111111",
                  bgcolor: "#ffffff",
                  px: 0.2,
                }}
              >
                Midnight
              </Typography>
              {Array.from({ length: HOUR_COUNT - 1 }, (_, i) => i + 1).map((hour) => {
                const label = hourLabel(hour);
                if (!label) {
                  return null;
                }
                return (
                  <Typography
                    key={`remarks-hour-${hour}`}
                    variant="caption"
                    sx={{
                      position: "absolute",
                      left: `${(hour / HOUR_COUNT) * 100}%`,
                      top: 0,
                      transform: "translateX(-50%)",
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      color: "#111111",
                      bgcolor: "#ffffff",
                      px: 0.15,
                    }}
                  >
                    {label}
                  </Typography>
                );
              })}
            </Box>

            <Box
              sx={{
                height: REMARKS_BODY_HEIGHT,
                bgcolor: "#ffffff",
                position: "relative",
              }}
            >
              <Box
                component="svg"
                viewBox={`0 0 ${CHART_WIDTH_UNITS} ${REMARKS_BODY_HEIGHT}`}
                preserveAspectRatio="none"
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
              >
                {remarksLineOffsets.map((offset) => (
                  <line
                    key={`remarks-body-line-${offset}`}
                    x1={0}
                    y1={offset}
                    x2={CHART_WIDTH_UNITS}
                    y2={offset}
                    stroke="#111111"
                    strokeWidth={1}
                  />
                ))}
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: "grid", gridTemplateRows: `${REMARKS_SCALE_HEIGHT}px ${REMARKS_BODY_HEIGHT}px` }}>
            <Box sx={{ borderBottom: "1px solid #111111" }} />
            <Box sx={{ position: "relative", bgcolor: "#ffffff" }}>
              <Box
                component="svg"
                viewBox={`0 0 100 ${REMARKS_BODY_HEIGHT}`}
                preserveAspectRatio="none"
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
              >
                {remarksLineOffsets.map((offset) => (
                  <line
                    key={`remarks-totals-line-${offset}`}
                    x1={0}
                    y1={offset}
                    x2={100}
                    y2={offset}
                    stroke="#111111"
                    strokeWidth={1}
                  />
                ))}
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default EldLogGrid;
