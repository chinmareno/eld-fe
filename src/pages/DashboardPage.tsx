import { Card, CardContent, Container, Stack, Typography } from "@mui/material";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ActiveTripPanel from "../components/trip/ActiveTripPanel";
import CompleteTripModal from "../components/trip/CompleteTripModal";
import EldLogsPanel from "../components/trip/EldLogsPanel";
import StatusChangeModal from "../components/trip/StatusChangeModal";
import type { StatusChangeFormState } from "../components/trip/StatusChangeModal";
import TripSetupForm from "../components/trip/TripSetupForm";
import type { TripSetupFormState } from "../components/trip/TripSetupForm";
import TripSummaryModal from "../components/trip/TripSummaryModal";
import { ApiError } from "../lib/apiFetch";
import { decodePolyline } from "../lib/geo";
import {
  calculateHoursInTimeZone,
  formatDateInTimeZone,
  formatDateTimeInTimeZone,
  getTimeInputValue,
  toIsoFromZonedInput,
} from "../lib/timezone";
import { tripService } from "../services/tripService";
import type { User } from "../types/auth";
import { getTripLocationLabel } from "../types/location";
import type {
  EldLogDay,
  NearbyPoi,
  TripCreateRequest,
  TripRouteResponse,
  TripStatus,
  TripSummary,
} from "../types/trip";
import type { TripDraft } from "../types/tripDraft";

const SERVER_UNREACHABLE_ERROR = "Unable to reach server. Please try again.";

const STATUS_OPTIONS: { label: string; value: TripStatus }[] = [
  { label: "Driving", value: "driving" },
  { label: "On Duty (Not Driving)", value: "on_duty" },
  { label: "Off Duty", value: "off_duty" },
  { label: "Sleeper Berth", value: "sleeper" },
];

const getTripErrorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : SERVER_UNREACHABLE_ERROR;

const formatStatusLabel = (status: TripStatus | null) => {
  if (!status) return "None";
  const match = STATUS_OPTIONS.find((option) => option.value === status);
  return match?.label ?? status.replace("_", " ");
};

const buildGridEvents = (logDay: EldLogDay | null, timeZone: string) => {
  if (!logDay) {
    return [];
  }

  return logDay.entries
    .map((entry) => {
      const startHour = calculateHoursInTimeZone(entry.start_time, timeZone);
      let endHour = calculateHoursInTimeZone(entry.end_time, timeZone);
      const startDate = formatDateInTimeZone(entry.start_time, timeZone);
      const endDate = formatDateInTimeZone(entry.end_time, timeZone);
      const crossesMidnight = endDate > startDate;

      // Backend splits by day, but midnight boundaries can still appear as 00:00.
      if (crossesMidnight && endHour <= 0.001) {
        endHour = 24;
      }

      if (crossesMidnight && endHour < startHour) {
        endHour = 24;
      }

      return {
        status: entry.status,
        start_hour: startHour,
        end_hour: endHour,
      };
    })
    .filter((entry) => entry.end_hour > entry.start_hour);
};

const toCoordinate = (value: number) => Number(value.toFixed(6));
const ELD_PAGE_SIZE = 20;
const ELD_MAX_RANGE_DAYS = 30;

const buildFallbackPolyline = (payload: TripCreateRequest) =>
  JSON.stringify([
    [payload.current_location_lat, payload.current_location_lng],
    [payload.pickup_location_lat, payload.pickup_location_lng],
    [payload.dropoff_location_lat, payload.dropoff_location_lng],
  ]);

const normalizePreviewRoute = (
  previewRoute: TripRouteResponse,
  payload: TripCreateRequest,
): TripRouteResponse => ({
  distance_miles: previewRoute.distance_miles ?? null,
  eta_hours: previewRoute.eta_hours ?? null,
  stops: Array.isArray(previewRoute.stops) ? previewRoute.stops : [],
  polyline: previewRoute.polyline ?? buildFallbackPolyline(payload),
});

const addDays = (isoDate: string, days: number) => {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const getDefaultEventTime = (
  timeZone: string,
  minExclusiveIso: string | null,
) => {
  const now = new Date();
  if (!minExclusiveIso) {
    return getTimeInputValue(timeZone, now);
  }

  const minExclusiveMillis = new Date(minExclusiveIso).getTime();
  if (!Number.isFinite(minExclusiveMillis)) {
    return getTimeInputValue(timeZone, now);
  }

  const minAllowed = minExclusiveMillis + 60_000;
  const nextDate = new Date(Math.max(now.getTime(), minAllowed));
  return getTimeInputValue(timeZone, nextDate);
};

type DashboardPageProps = {
  user: User;
  tripDraft: TripDraft;
  onTripDraftChange: (draft: TripDraft) => void;
};

function DashboardPage({
  user,
  tripDraft,
  onTripDraftChange,
}: DashboardPageProps) {
  const driverTimeZone = user.home_terminal_tz ?? "America/New_York";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get("view") === "eld" ? "eld" : "trip";

  const [trip, setTrip] = useState<TripSummary | null>(null);
  const [route, setRoute] = useState<TripRouteResponse | null>(null);
  const [logs, setLogs] = useState<EldLogDay[]>([]);
  const [selectedLogIndex, setSelectedLogIndex] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [nearbyPois, setNearbyPois] = useState<NearbyPoi[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTripLoading, setIsTripLoading] = useState(true);
  const [isEldLoading, setIsEldLoading] = useState(false);
  const [isEldLoadingMore, setIsEldLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [eldErrorMessage, setEldErrorMessage] = useState("");
  const [eldCursor, setEldCursor] = useState<string | null>(null);
  const [hasMoreEldLogs, setHasMoreEldLogs] = useState(false);
  const [eldStartDateInput, setEldStartDateInput] = useState("");
  const [eldEndDateInput, setEldEndDateInput] = useState("");
  const [eldStartDate, setEldStartDate] = useState("");
  const [eldEndDate, setEldEndDate] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [pendingTripPayload, setPendingTripPayload] =
    useState<TripCreateRequest | null>(null);
  const [summaryPreviewTrip, setSummaryPreviewTrip] =
    useState<TripSummary | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [statusModalError, setStatusModalError] = useState("");
  const [completeModalError, setCompleteModalError] = useState("");
  const [statusForm, setStatusForm] = useState<StatusChangeFormState>({
    status: "driving",
    effectiveAt: getTimeInputValue(driverTimeZone),
  });
  const [completeTime, setCompleteTime] = useState(
    getTimeInputValue(driverTimeZone),
  );
  const isLocationComplete = Boolean(
    tripDraft.currentLocation &&
    tripDraft.pickupLocation &&
    tripDraft.dropoffLocation,
  );

  const polylineCoords = useMemo(() => {
    if (!route?.polyline) return [];
    try {
      return decodePolyline(route.polyline);
    } catch (error) {
      console.error(error);
      return [];
    }
  }, [route?.polyline]);

  const tripForSummary = summaryPreviewTrip ?? trip;

  const mapCenter = useMemo<[number, number]>(() => {
    if (polylineCoords[0]) {
      return polylineCoords[0];
    }
    if (tripForSummary) {
      const lat = Number(tripForSummary.current_location_lat);
      const lng = Number(tripForSummary.current_location_lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return [lat, lng];
      }
    }
    return [39.5, -98.35];
  }, [polylineCoords, tripForSummary]);

  const stopsWithCoords = useMemo(() => {
    if (!route?.stops || !route?.eta_hours || polylineCoords.length === 0) {
      return [];
    }
    const totalHours = Number(route.eta_hours);
    if (!Number.isFinite(totalHours) || totalHours <= 0) {
      return [];
    }
    return route.stops.map((stop) => {
      const fraction = Math.min(1, Math.max(0, stop.eta_hours / totalHours));
      const index = Math.floor(fraction * (polylineCoords.length - 1));
      return {
        ...stop,
        coord: polylineCoords[index],
      };
    });
  }, [route?.stops, route?.eta_hours, polylineCoords]);

  const selectedLogDay = logs[selectedLogIndex] ?? null;
  const gridEvents = buildGridEvents(selectedLogDay, driverTimeZone);
  const maxEldEndDate = eldStartDateInput
    ? addDays(eldStartDateInput, ELD_MAX_RANGE_DAYS)
    : "";
  const eldFilterError =
    eldStartDateInput && eldEndDateInput && eldEndDateInput < eldStartDateInput
      ? "End date must be on or after start date."
      : eldStartDateInput && eldEndDateInput && eldEndDateInput > maxEldEndDate
        ? `Date range cannot exceed ${ELD_MAX_RANGE_DAYS} days.`
        : "";

  useEffect(() => {
    let isMounted = true;

    const loadActiveTrip = async () => {
      setIsTripLoading(true);
      try {
        const activeTripResponse = await tripService.getActiveTrip();
        if (!isMounted) {
          return;
        }

        const activeTrip = activeTripResponse.trip;
        setTrip(activeTrip);
        setSummaryOpen(false);
        setPendingTripPayload(null);
        setSummaryPreviewTrip(null);
        setRoute(null);
        setWarnings([]);
        setErrorMessage("");
        setStatusModalError("");
        setCompleteModalError("");
        setStatusModalOpen(false);
        setCompleteModalOpen(false);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setTrip(null);
        setPendingTripPayload(null);
        setSummaryPreviewTrip(null);
        setRoute(null);
        setErrorMessage(getTripErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsTripLoading(false);
        }
      }
    };

    void loadActiveTrip();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (activeView !== "eld") {
      return;
    }

    let isMounted = true;

    const loadCompletedLogs = async () => {
      setIsEldLoading(true);
      setIsEldLoadingMore(false);
      setEldErrorMessage("");
      try {
        const response = await tripService.getCompletedEldLogs({
          limit: ELD_PAGE_SIZE,
          startDate: eldStartDate || undefined,
          endDate: eldEndDate || undefined,
        });
        if (!isMounted) {
          return;
        }
        setLogs(response.logs);
        setSelectedLogIndex(0);
        setEldCursor(response.next_cursor);
        setHasMoreEldLogs(response.has_more);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setLogs([]);
        setSelectedLogIndex(0);
        setEldCursor(null);
        setHasMoreEldLogs(false);
        setEldErrorMessage(getTripErrorMessage(error));
      } finally {
        if (isMounted) {
          setIsEldLoading(false);
        }
      }
    };

    void loadCompletedLogs();

    return () => {
      isMounted = false;
    };
  }, [activeView, eldStartDate, eldEndDate]);

  useEffect(() => {
    if (logs.length === 0) {
      if (selectedLogIndex !== 0) {
        setSelectedLogIndex(0);
      }
      return;
    }
    if (selectedLogIndex >= logs.length) {
      setSelectedLogIndex(0);
    }
  }, [logs, selectedLogIndex]);

  useEffect(() => {
    if (!summaryOpen || stopsWithCoords.length === 0) {
      setNearbyPois([]);
      return;
    }

    const controller = new AbortController();

    const loadNearbyPois = async () => {
      try {
        const responses = await Promise.all(
          stopsWithCoords.map((stop) =>
            tripService.getNearbyPois({
              lat: stop.coord[0],
              lng: stop.coord[1],
              signal: controller.signal,
            }),
          ),
        );
        const uniquePois = new Map<string, NearbyPoi>();
        for (const response of responses) {
          for (const poi of response.results) {
            const key = poi.id || `${poi.category}:${poi.lat}:${poi.lng}`;
            if (!uniquePois.has(key)) {
              uniquePois.set(key, poi);
            }
          }
        }
        setNearbyPois(Array.from(uniquePois.values()));
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error(error);
        setNearbyPois([]);
      }
    };

    void loadNearbyPois();

    return () => {
      controller.abort();
    };
  }, [summaryOpen, stopsWithCoords]);

  const handleTripFormChange = (
    field: keyof TripSetupFormState,
    value: string,
  ) => {
    if (field === "startStatus") {
      onTripDraftChange({ ...tripDraft, startStatus: value as TripStatus });
      return;
    }
    onTripDraftChange({ ...tripDraft, [field]: value });
  };

  const handleStatusFormChange = (
    field: keyof StatusChangeFormState,
    value: string,
  ) => {
    setStatusForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUseCurrentStartTime = () => {
    onTripDraftChange({
      ...tripDraft,
      startTime: getTimeInputValue(driverTimeZone),
    });
  };

  const handleUseCurrentEffectiveTime = () => {
    setStatusForm((prev) => ({
      ...prev,
      effectiveAt: getDefaultEventTime(
        driverTimeZone,
        trip?.current_status_started_at ?? null,
      ),
    }));
  };

  const handleUseCurrentCompleteTime = () => {
    setCompleteTime(
      getDefaultEventTime(driverTimeZone, trip?.current_status_started_at ?? null),
    );
  };

  const handleCreateTrip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (
      !tripDraft.currentLocation ||
      !tripDraft.pickupLocation ||
      !tripDraft.dropoffLocation
    ) {
      setErrorMessage("Please select current, pickup, and dropoff locations.");
      return;
    }

    const cycleUsedHours = Number(tripDraft.cycleUsedHours);
    if (
      !Number.isFinite(cycleUsedHours) ||
      cycleUsedHours <= 0 ||
      cycleUsedHours > 70
    ) {
      setErrorMessage("Cycle used hours must be greater than 0 and up to 70.");
      return;
    }

    setErrorMessage("");
    setWarnings([]);

    const payload: TripCreateRequest = {
      current_location_name: getTripLocationLabel(tripDraft.currentLocation),
      current_location_lat: toCoordinate(tripDraft.currentLocation.lat),
      current_location_lng: toCoordinate(tripDraft.currentLocation.lng),
      pickup_location_name: getTripLocationLabel(tripDraft.pickupLocation),
      pickup_location_lat: toCoordinate(tripDraft.pickupLocation.lat),
      pickup_location_lng: toCoordinate(tripDraft.pickupLocation.lng),
      dropoff_location_name: getTripLocationLabel(tripDraft.dropoffLocation),
      dropoff_location_lat: toCoordinate(tripDraft.dropoffLocation.lat),
      dropoff_location_lng: toCoordinate(tripDraft.dropoffLocation.lng),
      cycle_used_hours: cycleUsedHours,
      start_status: tripDraft.startStatus,
      start_time: toIsoFromZonedInput(tripDraft.startTime, driverTimeZone),
    };

    const previewTrip: TripSummary = {
      id: "preview",
      current_location_name: payload.current_location_name,
      current_location_lat: payload.current_location_lat.toFixed(6),
      current_location_lng: payload.current_location_lng.toFixed(6),
      pickup_location_name: payload.pickup_location_name,
      pickup_location_lat: payload.pickup_location_lat.toFixed(6),
      pickup_location_lng: payload.pickup_location_lng.toFixed(6),
      dropoff_location_name: payload.dropoff_location_name,
      dropoff_location_lat: payload.dropoff_location_lat.toFixed(6),
      dropoff_location_lng: payload.dropoff_location_lng.toFixed(6),
      cycle_used_hours: payload.cycle_used_hours.toFixed(2),
      current_status: payload.start_status,
      current_status_started_at: payload.start_time,
      route_distance_miles: null,
      route_duration_hours: null,
      route_polyline: null,
      route_stops: [],
      created_at: new Date().toISOString(),
      completed_at: null,
    };

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const previewRoute = normalizePreviewRoute(
        await tripService.previewRoute(payload),
        payload,
      );
      setPendingTripPayload(payload);
      setSummaryPreviewTrip(previewTrip);
      setRoute(previewRoute);
      setSummaryOpen(true);
    } catch (error) {
      setPendingTripPayload(null);
      setSummaryPreviewTrip(null);
      setRoute(null);
      setSummaryOpen(false);
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmTrip = async () => {
    if (isSubmitting) return;

    if (pendingTripPayload) {
      setIsSubmitting(true);
      setErrorMessage("");
      try {
        const response = await tripService.createTrip(pendingTripPayload);
        const routeResponse = await tripService.getRoute(response.trip_id);
        setTrip(response.trip);
        setRoute(routeResponse);
        setSummaryOpen(false);
        setPendingTripPayload(null);
        setSummaryPreviewTrip(null);
        setWarnings([]);
      } catch (error) {
        setSummaryOpen(false);
        setPendingTripPayload(null);
        setSummaryPreviewTrip(null);
        setErrorMessage(getTripErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!trip) return;
    setSummaryOpen(false);
    setWarnings([]);
    setErrorMessage("");
  };

  const handleCloseSummaryModal = () => {
    if (isSubmitting) return;
    setSummaryOpen(false);
    setPendingTripPayload(null);
    setSummaryPreviewTrip(null);
    setRoute(null);
    setNearbyPois([]);
  };

  const handleOpenStatusModal = () => {
    if (!trip) return;
    setErrorMessage("");
    setStatusModalError("");
    setStatusModalOpen(true);
    setStatusForm({
      status: trip.current_status ?? "driving",
      effectiveAt: getDefaultEventTime(
        driverTimeZone,
        trip.current_status_started_at,
      ),
    });
  };

  const handleCloseStatusModal = () => {
    if (isSubmitting) return;
    setStatusModalOpen(false);
    setStatusModalError("");
  };

  const handleOpenCompleteModal = () => {
    if (!trip) return;
    setErrorMessage("");
    setCompleteModalError("");
    setCompleteTime(
      getDefaultEventTime(driverTimeZone, trip.current_status_started_at),
    );
    setCompleteModalOpen(true);
  };

  const handleCloseCompleteModal = () => {
    if (isSubmitting) return;
    setCompleteModalOpen(false);
    setCompleteModalError("");
  };

  const handleStatusChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trip || isSubmitting) return;
    if (trip.current_status === statusForm.status) return;

    setIsSubmitting(true);
    setStatusModalError("");
    try {
      const response = await tripService.addStatusEvent(trip.id, {
        status: statusForm.status,
        effective_at: toIsoFromZonedInput(
          statusForm.effectiveAt,
          driverTimeZone,
        ),
      });
      setTrip(response.trip);
      setWarnings(response.warnings ?? []);
      setStatusModalOpen(false);
      setStatusModalError("");
    } catch (error) {
      const message = getTripErrorMessage(error);
      setStatusModalError(message);
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteTrip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trip || isSubmitting) return;

    setIsSubmitting(true);
    setCompleteModalError("");
    try {
      await tripService.completeTrip(trip.id, {
        effective_at: toIsoFromZonedInput(completeTime, driverTimeZone),
      });

      const activeTripResponse = await tripService.getActiveTrip();
      const nextActiveTrip = activeTripResponse.trip;

      setTrip(nextActiveTrip);
      setRoute(null);
      setWarnings([]);
      setNearbyPois([]);
      setSummaryOpen(false);
      setCompleteModalOpen(false);
      setCompleteModalError("");
    } catch (error) {
      const message = getTripErrorMessage(error);
      setCompleteModalError(message);
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyEldFilter = () => {
    if (eldFilterError) {
      return;
    }
    setEldStartDate(eldStartDateInput);
    setEldEndDate(eldEndDateInput);
  };

  const handleClearEldFilter = () => {
    setEldStartDateInput("");
    setEldEndDateInput("");
    setEldStartDate("");
    setEldEndDate("");
  };

  const handleLoadMoreEldLogs = async () => {
    if (
      activeView !== "eld" ||
      isEldLoading ||
      isEldLoadingMore ||
      !hasMoreEldLogs ||
      !eldCursor
    ) {
      return;
    }

    setIsEldLoadingMore(true);
    setEldErrorMessage("");
    try {
      const response = await tripService.getCompletedEldLogs({
        limit: ELD_PAGE_SIZE,
        cursor: eldCursor,
        startDate: eldStartDate || undefined,
        endDate: eldEndDate || undefined,
      });
      setLogs((previous) => [...previous, ...response.logs]);
      setEldCursor(response.next_cursor);
      setHasMoreEldLogs(response.has_more);
    } catch (error) {
      setEldErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsEldLoadingMore(false);
    }
  };

  const logLabel = (log: EldLogDay) =>
    log.entries[0]
      ? formatDateInTimeZone(log.entries[0].start_time, driverTimeZone)
      : log.date;

  const statusStartedAt = trip?.current_status_started_at
    ? formatDateTimeInTimeZone(trip.current_status_started_at, driverTimeZone)
    : null;
  const isStatusUnchanged = trip?.current_status === statusForm.status;
  const statusHelperText = isStatusUnchanged
    ? "Choose a different status before saving."
    : `Current: ${formatStatusLabel(trip?.current_status ?? null)}`;
  const isStatusSubmitDisabled =
    isSubmitting || !statusForm.effectiveAt || isStatusUnchanged;

  const goToLocation = (type: "current" | "pickup" | "dropoff") => {
    navigate(`/trip/location/${type}`);
  };
  const hasAppliedEldFilter = Boolean(eldStartDate || eldEndDate);

  return (
    <Container maxWidth="lg" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Stack spacing={4}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h4">
                Welcome, {user.driver_name ?? user.username}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Plan a trip, review the route, and log duty statuses for your
                ELD sheet.
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Times shown in {driverTimeZone}.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        {activeView === "trip" ? (
          isTripLoading ? (
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  Loading trip...
                </Typography>
              </CardContent>
            </Card>
          ) : trip ? (
            <ActiveTripPanel
              trip={trip}
              errorMessage={errorMessage}
              warnings={warnings}
              statusLabel={formatStatusLabel}
              statusStartedAt={statusStartedAt}
              onChangeStatus={handleOpenStatusModal}
              onOpenCompleteTrip={handleOpenCompleteModal}
              isSubmitting={isSubmitting}
            />
          ) : (
            <TripSetupForm
              value={{
                cycleUsedHours: tripDraft.cycleUsedHours,
                startStatus: tripDraft.startStatus,
                startTime: tripDraft.startTime,
              }}
              statusOptions={STATUS_OPTIONS}
              errorMessage={errorMessage}
              isSubmitting={isSubmitting}
              isLocationComplete={isLocationComplete}
              onChange={handleTripFormChange}
              onSubmit={handleCreateTrip}
              currentLocationName={
                tripDraft.currentLocation?.addressName ?? "Not set"
              }
              pickupLocationName={
                tripDraft.pickupLocation?.addressName ?? "Not set"
              }
              dropoffLocationName={
                tripDraft.dropoffLocation?.addressName ?? "Not set"
              }
              onSelectCurrent={() => goToLocation("current")}
              onSelectPickup={() => goToLocation("pickup")}
              onSelectDropoff={() => goToLocation("dropoff")}
              onUseCurrentStartTime={handleUseCurrentStartTime}
            />
          )
        ) : isEldLoading ? (
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Loading ELD logs...
              </Typography>
            </CardContent>
          </Card>
        ) : eldErrorMessage ? (
          <Card>
            <CardContent>
              <Typography variant="body2" color="error">
                {eldErrorMessage}
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <EldLogsPanel
            logs={logs}
            selectedIndex={selectedLogIndex}
            gridEvents={gridEvents}
            onSelectIndex={setSelectedLogIndex}
            logLabel={logLabel}
            startDate={eldStartDateInput}
            endDate={eldEndDateInput}
            filterError={eldFilterError}
            isApplyingFilter={isEldLoading}
            hasMore={hasMoreEldLogs}
            isLoadingMore={isEldLoadingMore}
            emptyStateMessage={
              hasAppliedEldFilter
                ? "No completed ELD logs in this date range."
                : "No completed ELD logs yet."
            }
            onStartDateChange={setEldStartDateInput}
            onEndDateChange={setEldEndDateInput}
            onApplyFilter={handleApplyEldFilter}
            onClearFilter={handleClearEldFilter}
            onLoadMore={handleLoadMoreEldLogs}
          />
        )}
      </Stack>

      <TripSummaryModal
        open={summaryOpen}
        trip={tripForSummary}
        route={route}
        mapCenter={mapCenter}
        polylineCoords={polylineCoords}
        stopsWithCoords={stopsWithCoords}
        nearbyPois={nearbyPois}
        isSubmitting={isSubmitting}
        confirmLabel={pendingTripPayload ? "Create trip" : "Confirm trip"}
        onClose={handleCloseSummaryModal}
        onConfirm={handleConfirmTrip}
      />

      <StatusChangeModal
        open={statusModalOpen}
        statusOptions={STATUS_OPTIONS}
        value={statusForm}
        isSubmitting={isSubmitting}
        isSubmitDisabled={isStatusSubmitDisabled}
        timeZone={driverTimeZone}
        errorMessage={statusModalError}
        statusHelperText={statusHelperText}
        onChange={handleStatusFormChange}
        onUseCurrentEffectiveTime={handleUseCurrentEffectiveTime}
        onClose={handleCloseStatusModal}
        onSubmit={handleStatusChange}
      />

      <CompleteTripModal
        open={completeModalOpen}
        value={completeTime}
        isSubmitting={isSubmitting}
        timeZone={driverTimeZone}
        errorMessage={completeModalError}
        onChange={setCompleteTime}
        onUseCurrentTime={handleUseCurrentCompleteTime}
        onClose={handleCloseCompleteModal}
        onSubmit={handleCompleteTrip}
      />
    </Container>
  );
}

export default DashboardPage;
