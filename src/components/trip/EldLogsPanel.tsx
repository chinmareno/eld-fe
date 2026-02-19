import { Card, CardContent, MenuItem, Stack, TextField, Typography } from "@mui/material";
import type { EldLogDay } from "../../types/trip";
import EldLogGrid from "../EldLogGrid";

export type EldLogsPanelProps = Readonly<{
  logs: EldLogDay[];
  selectedIndex: number;
  gridEvents: { status: EldLogDay["entries"][number]["status"]; start_hour: number; end_hour: number }[];
  onSelectIndex: (index: number) => void;
  logLabel: (log: EldLogDay) => string;
}>;

function EldLogsPanel({
  logs,
  selectedIndex,
  gridEvents,
  onSelectIndex,
  logLabel,
}: EldLogsPanelProps) {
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
              <TextField
                select
                label="Log day"
                value={selectedIndex}
                onChange={(event) => onSelectIndex(Number(event.target.value))}
              >
                {logs.map((log, index) => (
                  <MenuItem key={log.date} value={index}>
                    {logLabel(log)}
                  </MenuItem>
                ))}
              </TextField>
              <EldLogGrid events={gridEvents} />
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default EldLogsPanel;
