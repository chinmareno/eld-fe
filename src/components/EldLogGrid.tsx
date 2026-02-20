import type { EldLogEntry } from "../types/trip";

type EldLogGridEvent = {
  status: EldLogEntry["status"];
  start_hour: number;
  end_hour: number;
};

type EldLogGridProps = {
  events: EldLogGridEvent[];
};

const STATUS_ROWS: { label: string; value: EldLogEntry["status"] }[] = [
  { label: "OFF DUTY", value: "off_duty" },
  { label: "SLEEPER BERTH", value: "sleeper" },
  { label: "DRIVING", value: "driving" },
  { label: "ON DUTY (NOT DRIVING)", value: "on_duty" },
];

const statusRowIndex = (status: EldLogEntry["status"]) =>
  STATUS_ROWS.findIndex((row) => row.value === status);

const clampHour = (value: number) => Math.min(24, Math.max(0, value));

function EldLogGrid({ events }: EldLogGridProps) {
  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-[160px_1fr] border-b border-slate-200">
        <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Status
        </div>
        <div className="grid grid-cols-24 gap-0 border-l border-slate-200">
          {Array.from({ length: 24 }).map((_, hour) => (
            <div
              key={hour}
              className="border-l border-slate-200 px-1 py-3 text-[10px] font-medium text-slate-500"
            >
              {hour}
            </div>
          ))}
        </div>
      </div>

      <div className="relative">
        {STATUS_ROWS.map((row) => (
          <div
            key={row.value}
            className="grid grid-cols-[160px_1fr] border-b border-slate-200 last:border-b-0"
          >
            <div className="flex items-center px-4 py-4 text-xs font-semibold text-slate-700">
              {row.label}
            </div>
            <div className="grid grid-cols-24 border-l border-slate-200">
              {Array.from({ length: 24 }).map((_, hour) => (
                <div
                  key={hour}
                  className="border-l border-slate-200 py-4"
                />
              ))}
            </div>
          </div>
        ))}

        <div className="pointer-events-none absolute inset-y-0 left-[160px] right-0">
          {events.map((event, index) => {
            const row = statusRowIndex(event.status);
            if (row === -1) {
              return null;
            }
            const start = clampHour(event.start_hour);
            const end = clampHour(event.end_hour);
            if (end <= start) {
              return null;
            }
            const left = (start / 24) * 100;
            const width = ((end - start) / 24) * 100;
            const safeWidth = Math.max(0, Math.min(width, 100 - left));
            const top = row * 56 + 22;

            return (
              <div
                key={`${event.status}-${index}`}
                className="absolute h-0.5 rounded-full bg-slate-900"
                style={{
                  left: `${left}%`,
                  width: `${safeWidth}%`,
                  top: `${top}px`,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default EldLogGrid;
