import { Card, CardContent, Container, Stack, Typography } from "@mui/material";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ActiveTripPanel from "../components/trip/ActiveTripPanel";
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
  formatInputInTimeZone,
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

  return logDay.entries.map((entry) => ({
    status: entry.status,
    start_hour: calculateHoursInTimeZone(entry.start_time, timeZone),
    end_hour: calculateHoursInTimeZone(entry.end_time, timeZone),
  }));
};

const toCoordinate = (value: number) => Number(value.toFixed(6));

type DashboardPageProps = {
  user: User;
  tripDraft: TripDraft;
  onTripDraftChange: (draft: TripDraft) => void;
};

function DashboardPage({ user, tripDraft, onTripDraftChange }: DashboardPageProps) {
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
  const [errorMessage, setErrorMessage] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusForm, setStatusForm] = useState<StatusChangeFormState>({
    status: "driving",
    effectiveAt: getTimeInputValue(driverTimeZone),
  });
  const [completeTime, setCompleteTime] = useState(getTimeInputValue(driverTimeZone));
  const isLocationComplete = Boolean(
    tripDraft.currentLocation && tripDraft.pickupLocation && tripDraft.dropoffLocation,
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

  const mapCenter = useMemo<[number, number]>(() => {
    if (polylineCoords[0]) {
      return polylineCoords[0];
    }
    if (trip) {
      const lat = Number(trip.current_location_lat);
      const lng = Number(trip.current_location_lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return [lat, lng];
      }
    }
    return [39.5, -98.35];
  }, [polylineCoords, trip]);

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
        setRoute(null);
        setWarnings([]);
        setErrorMessage("");

        if (!activeTrip) {
          setLogs([]);
          setSelectedLogIndex(0);
          return;
        }

        try {
          const logsResponse = await tripService.getEldLogs(activeTrip.id);
          if (isMounted) {
            setLogs(logsResponse.logs);
            setSelectedLogIndex(0);
          }
        } catch (error) {
          if (isMounted) {
            setLogs([]);
            setSelectedLogIndex(0);
            console.error(error);
          }
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setTrip(null);
        setRoute(null);
        setLogs([]);
        setSelectedLogIndex(0);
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

  const handleTripFormChange = (field: keyof TripSetupFormState, value: string) => {
    if (field === "startStatus") {
      onTripDraftChange({ ...tripDraft, startStatus: value as TripStatus });
      return;
    }
    onTripDraftChange({ ...tripDraft, [field]: value });
  };

  const handleStatusFormChange = (field: keyof StatusChangeFormState, value: string) => {
    setStatusForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateTrip = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!tripDraft.currentLocation || !tripDraft.pickupLocation || !tripDraft.dropoffLocation) {
      setErrorMessage("Please select current, pickup, and dropoff locations.");
      return;
    }

    const cycleUsedHours = Number(tripDraft.cycleUsedHours);
    if (!Number.isFinite(cycleUsedHours) || cycleUsedHours <= 0 || cycleUsedHours > 70) {
      setErrorMessage("Cycle used hours must be greater than 0 and up to 70.");
      return;
    }

    setIsSubmitting(true);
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

    try {
      const response = await tripService.createTrip(payload);
      setTrip(response.trip);
      const routeResponse = await tripService.getRoute(response.trip_id);
      setRoute(routeResponse);
      setSummaryOpen(true);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmTrip = async () => {
    if (!trip) return;
    setSummaryOpen(false);
    setWarnings([]);
    setErrorMessage("");
    const logsResponse = await tripService.getEldLogs(trip.id);
    setLogs(logsResponse.logs);
    setSelectedLogIndex(0);
  };

  const handleOpenStatusModal = () => {
    setStatusModalOpen(true);
    setStatusForm({
      status: "driving",
      effectiveAt: getTimeInputValue(driverTimeZone),
    });
  };

  const handleStatusChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trip) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const response = await tripService.addStatusEvent(trip.id, {
        status: statusForm.status,
        effective_at: toIsoFromZonedInput(statusForm.effectiveAt, driverTimeZone),
      });
      setTrip(response.trip);
      setWarnings(response.warnings ?? []);
      const logsResponse = await tripService.getEldLogs(trip.id);
      setLogs(logsResponse.logs);
      setSelectedLogIndex(0);
      setStatusModalOpen(false);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!trip) return;
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const tripId = trip.id;
      await tripService.completeTrip(tripId, {
        effective_at: toIsoFromZonedInput(completeTime, driverTimeZone),
      });
      const logsResponse = await tripService.getEldLogs(tripId);
      setLogs(logsResponse.logs);
      setSelectedLogIndex(0);
      setTrip(null);
      setRoute(null);
      setWarnings([]);
      setNearbyPois([]);
      setSummaryOpen(false);
    } catch (error) {
      setErrorMessage(getTripErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const logLabel = (log: EldLogDay) =>
    log.entries[0]
      ? formatDateInTimeZone(log.entries[0].start_time, driverTimeZone)
      : log.date;

  const statusStartedAt = trip?.current_status_started_at
    ? formatInputInTimeZone(trip.current_status_started_at, driverTimeZone)
    : null;

  const goToLocation = (type: "current" | "pickup" | "dropoff") => {
    navigate(`/trip/location/${type}`);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6, px: { xs: 2, sm: 3, md: 4 } }}>
      <Stack spacing={4}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h4">Welcome, {user.driver_name ?? user.username}</Typography>
              <Typography variant="body1" color="text.secondary">
                Plan a trip, review the route, and log duty statuses for your ELD sheet.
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
              completeTime={completeTime}
              onCompleteTimeChange={setCompleteTime}
              onCompleteTrip={handleCompleteTrip}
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
              currentLocationName={tripDraft.currentLocation?.addressName ?? "Not set"}
              pickupLocationName={tripDraft.pickupLocation?.addressName ?? "Not set"}
              dropoffLocationName={tripDraft.dropoffLocation?.addressName ?? "Not set"}
              onSelectCurrent={() => goToLocation("current")}
              onSelectPickup={() => goToLocation("pickup")}
              onSelectDropoff={() => goToLocation("dropoff")}
            />
          )
        ) : (
          <EldLogsPanel
            logs={logs}
            selectedIndex={selectedLogIndex}
            gridEvents={gridEvents}
            onSelectIndex={setSelectedLogIndex}
            logLabel={logLabel}
          />
        )}
      </Stack>

      <TripSummaryModal
        open={summaryOpen}
        trip={trip}
        route={route}
        mapCenter={mapCenter}
        polylineCoords={polylineCoords}
        stopsWithCoords={stopsWithCoords}
        nearbyPois={nearbyPois}
        onClose={() => setSummaryOpen(false)}
        onConfirm={handleConfirmTrip}
      />

      <StatusChangeModal
        open={statusModalOpen}
        statusOptions={STATUS_OPTIONS}
        value={statusForm}
        isSubmitting={isSubmitting}
        onChange={handleStatusFormChange}
        onClose={() => setStatusModalOpen(false)}
        onSubmit={handleStatusChange}
      />
    </Container>
  );
}

export default DashboardPage;
