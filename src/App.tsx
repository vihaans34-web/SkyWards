import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { ControlsModal } from './components/ControlsModal';
import { FlightCanvas } from './components/FlightCanvas';
import { HudOverlay } from './components/HudOverlay';
import { NavMap } from './components/NavMap';
import { FlightAudioEngine } from './sim/audioEngine';
import {
  LIVERIES,
  NAV_WAYPOINTS,
  WEATHER_PRESETS,
  type AirlinerModelId,
  type CameraMode,
  type FlightLog,
  type FlightMode,
  type FlightTelemetry,
  type LiveryOption,
  type SpawnLocation,
  type TimeOfDay,
  type WeatherPreset,
} from './types/flight';

const STORAGE_KEYS = {
  model: 'skyward_horizon_model',
  livery: 'skyward_horizon_livery',
  realPitch: 'skyward_horizon_real_pitch',
  bestCourse: 'skyward_horizon_best_course',
  flightLog: 'skyward_horizon_flight_log',
};

const INITIAL_TELEMETRY: FlightTelemetry = {
  airspeedKts: 229,
  altitudeFt: 607,
  aglFt: 607,
  headingDeg: 90,
  verticalSpeedFpm: 0,
  pitchDeg: 0,
  rollDeg: 0,
  throttlePct: 72,
  n1Pct: 72,
  flapStage: 0,
  gearDown: false,
  autopilotOn: false,
  autothrottleOn: false,
  atTargetKts: 285,
  navHold: false,
  aprHold: false,
  apTargetAltFt: 607,
  fdPitchDeg: 0,
  fdRollDeg: 0,
  flightTimeSec: 0,
  braking: false,
  reverseThrust: false,
  onGround: false,
  stallWarning: false,
  assistNotice: null,
  takeoffCallout: null,
  approachCallout: null,
  landingSummary: null,
  weather: 'clear',
  windSpeedKts: WEATHER_PRESETS.clear.windSpeedKts,
  windFromDeg: WEATHER_PRESETS.clear.windFromDeg,
  ilsLocalizer: null,
  ilsGlideslope: null,
  ilsRunwayName: null,
  navTargetId: NAV_WAYPOINTS[0].id,
  navTargetName: NAV_WAYPOINTS[0].shortName,
  navDistNm: 0.4,
  navBearingDeg: 90,
  planeX: -1080,
  planeZ: 0,
  aiX: 1450,
  aiZ: 0,
  ringsPassed: 0,
  totalRings: 8,
  courseElapsedSec: 0,
  courseComplete: false,
  bestCourseSec: null,
};

export default function App() {
  const audioEngine = useMemo(() => new FlightAudioEngine(), []);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, [audioEngine]);

  const [modelId, setModelId] = useState<AirlinerModelId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.model);
      if (saved === 'b737' || saved === 'b787' || saved === 'b747') return saved;
      return 'b787';
    } catch {
      return 'b787';
    }
  });

  const [livery, setLivery] = useState<LiveryOption>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.livery);
      return LIVERIES.find((l) => l.id === saved) ?? LIVERIES[0];
    } catch {
      return LIVERIES[0];
    }
  });

  const [realAircraftPitch, setRealAircraftPitch] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.realPitch);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [bestCourseSec, setBestCourseSec] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.bestCourse);
      const parsed = raw ? Number(raw) : NaN;
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [weather, setWeather] = useState<WeatherPreset>('clear');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [flightMode, setFlightMode] = useState<FlightMode>('free');
  const [spawnLocation, setSpawnLocation] = useState<SpawnLocation>('airborne');

  const [paused, setPaused] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [mouseSteer, setMouseSteer] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [hudReticleVisible, setHudReticleVisible] = useState(true);
  const [mapVisible, setMapVisible] = useState(true);
  const [navTargetId, setNavTargetId] = useState<string>(NAV_WAYPOINTS[0].id);
  const [controlsOpen, setControlsOpen] = useState(false);

  const [throttlePct, setThrottlePct] = useState(72);
  const [externalThrottle, setExternalThrottle] = useState<number | null>(null);
  const [flapStage, setFlapStage] = useState<0 | 1 | 2>(0);
  const [flapsCycleSignal, setFlapsCycleSignal] = useState(0);
  const [gearDown, setGearDown] = useState(false);
  const [gearToggleSignal, setGearToggleSignal] = useState(0);
  const [autopilotOn, setAutopilotOn] = useState(false);
  const [autopilotToggleSignal, setAutopilotToggleSignal] = useState(0);
  const [autothrottleOn, setAutothrottleOn] = useState(false);
  const [autothrottleToggleSignal, setAutothrottleToggleSignal] = useState(0);
  const [navHold, setNavHold] = useState(false);
  const [navHoldToggleSignal, setNavHoldToggleSignal] = useState(0);
  const [aprHold, setAprHold] = useState(false);
  const [aprHoldToggleSignal, setAprHoldToggleSignal] = useState(0);
  const [flightLog, setFlightLog] = useState<FlightLog>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.flightLog);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FlightLog>;
        if (typeof parsed.landingsCount === 'number' && Array.isArray(parsed.airportsVisited)) {
          return {
            landingsCount: parsed.landingsCount,
            bestLandingFpm:
              typeof parsed.bestLandingFpm === 'number' ? parsed.bestLandingFpm : null,
            airportsVisited: parsed.airportsVisited,
          };
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return { landingsCount: 0, bestLandingFpm: null, airportsVisited: [] };
  });
  const [resetSignal, setResetSignal] = useState<{ id: number; spawn: SpawnLocation }>({
    id: 0,
    spawn: 'airborne',
  });

  const [telemetry, setTelemetry] = useState<FlightTelemetry>({
    ...INITIAL_TELEMETRY,
    bestCourseSec,
  });

  const handleModelChange = useCallback((next: AirlinerModelId) => {
    setModelId(next);
    try {
      localStorage.setItem(STORAGE_KEYS.model, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleLiveryChange = useCallback((next: LiveryOption) => {
    setLivery(next);
    try {
      localStorage.setItem(STORAGE_KEYS.livery, next.id);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleToggleRealPitch = useCallback(() => {
    setRealAircraftPitch((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEYS.realPitch, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleBestCourse = useCallback((sec: number) => {
    setBestCourseSec(sec);
    try {
      localStorage.setItem(STORAGE_KEYS.bestCourse, sec.toFixed(2));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioEngine.setEnabled(next);
      return next;
    });
  }, [audioEngine]);

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'chase'
        ? 'cockpit'
        : prev === 'cockpit'
        ? 'nose'
        : prev === 'nose'
        ? 'wing'
        : prev === 'wing'
        ? 'orbit'
        : 'chase'
    );
  }, []);

  const handleThrottleChange = useCallback((pct: number) => {
    setThrottlePct(pct);
    setExternalThrottle(pct);
  }, []);

  const handleThrottleSync = useCallback((pct: number) => {
    setThrottlePct(pct);
  }, []);

  const handleCycleFlaps = useCallback(() => {
    setFlapsCycleSignal((s) => s + 1);
  }, []);

  const handleToggleGear = useCallback(() => {
    setGearToggleSignal((s) => s + 1);
  }, []);

  const handleToggleAutopilot = useCallback(() => {
    setAutopilotToggleSignal((s) => s + 1);
  }, []);

  const handleToggleAutothrottle = useCallback(() => {
    setAutothrottleToggleSignal((s) => s + 1);
  }, []);

  const handleToggleNavHold = useCallback(() => {
    setNavHoldToggleSignal((s) => s + 1);
  }, []);

  const handleToggleAprHold = useCallback(() => {
    setAprHoldToggleSignal((s) => s + 1);
  }, []);

  const handleLandingLogged = useCallback((runway: string, absFpm: number) => {
    const airportName = runway.includes('Emerald')
      ? 'Emerald Cove'
      : runway.includes('Sunset')
      ? 'Sunset Ridge'
      : 'Harbor Intl';
    setFlightLog((prev) => {
      const next: FlightLog = {
        landingsCount: prev.landingsCount + 1,
        bestLandingFpm:
          prev.bestLandingFpm === null ? absFpm : Math.min(prev.bestLandingFpm, absFpm),
        airportsVisited: prev.airportsVisited.includes(airportName)
          ? prev.airportsVisited
          : [...prev.airportsVisited, airportName],
      };
      try {
        localStorage.setItem(STORAGE_KEYS.flightLog, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleMap = useCallback(() => {
    setMapVisible((v) => !v);
  }, []);

  const handleCycleNavTarget = useCallback(() => {
    setNavTargetId((prev) => {
      const idx = NAV_WAYPOINTS.findIndex((w) => w.id === prev);
      const nextIdx = (idx + 1) % NAV_WAYPOINTS.length;
      return NAV_WAYPOINTS[nextIdx].id;
    });
  }, []);

  const handleSpawnSelect = useCallback((spawn: SpawnLocation) => {
    setSpawnLocation(spawn);
    setResetSignal((prev) => ({ id: prev.id + 1, spawn }));
    setPaused(false);
  }, []);

  const handleReset = useCallback(() => {
    setResetSignal((prev) => ({ id: prev.id + 1, spawn: spawnLocation }));
    setPaused(false);
  }, [spawnLocation]);

  const handleFlightModeChange = useCallback((mode: FlightMode) => {
    setFlightMode(mode);
    if (mode === 'rings') {
      setSpawnLocation('airborne');
      setResetSignal((prev) => ({ id: prev.id + 1, spawn: 'airborne' }));
    }
  }, []);

  const handleRestartRings = useCallback(() => {
    setSpawnLocation('airborne');
    setResetSignal((prev) => ({ id: prev.id + 1, spawn: 'airborne' }));
    setPaused(false);
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((p) => !p);
  }, []);

  const handleToggleZen = useCallback(() => {
    setZenMode((z) => !z);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0B111A]">
      <FlightCanvas
        modelId={modelId}
        livery={livery}
        timeOfDay={timeOfDay}
        weather={weather}
        cameraMode={cameraMode}
        flightMode={flightMode}
        paused={paused}
        realAircraftPitch={realAircraftPitch}
        mouseSteer={mouseSteer}
        spawnLocation={spawnLocation}
        externalThrottle={externalThrottle}
        flapsCycleSignal={flapsCycleSignal}
        gearToggleSignal={gearToggleSignal}
        autopilotToggleSignal={autopilotToggleSignal}
        autothrottleToggleSignal={autothrottleToggleSignal}
        navHoldToggleSignal={navHoldToggleSignal}
        aprHoldToggleSignal={aprHoldToggleSignal}
        resetSignal={resetSignal}
        audioEngine={audioEngine}
        bestCourseSec={bestCourseSec}
        navTargetId={navTargetId}
        onTelemetry={setTelemetry}
        onThrottleSync={handleThrottleSync}
        onFlapsSync={setFlapStage}
        onGearSync={setGearDown}
        onAutopilotSync={setAutopilotOn}
        onAutothrottleSync={setAutothrottleOn}
        onNavHoldSync={setNavHold}
        onAprHoldSync={setAprHold}
        onLandingLogged={handleLandingLogged}
        onCycleCamera={handleCycleCamera}
        onTogglePause={handleTogglePause}
        onToggleZen={handleToggleZen}
        onToggleMap={handleToggleMap}
        onCycleNavTarget={handleCycleNavTarget}
        onBestCourse={handleBestCourse}
      />

      <HudOverlay
        modelId={modelId}
        cameraMode={cameraMode}
        telemetry={telemetry}
        flightMode={flightMode}
        zenMode={zenMode}
        hudReticleVisible={hudReticleVisible}
        mapVisible={mapVisible}
        paused={paused}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        onToggleMap={handleToggleMap}
        onTogglePause={handleTogglePause}
        onReset={handleReset}
        onToggleHudReticle={() => setHudReticleVisible((v) => !v)}
        onToggleZen={handleToggleZen}
        onOpenControls={() => setControlsOpen(true)}
        onRestartRings={handleRestartRings}
      />

      {mapVisible && !zenMode && (
        <NavMap
          telemetry={telemetry}
          flightMode={flightMode}
          onCycleNavTarget={handleCycleNavTarget}
          onSelectNavTarget={setNavTargetId}
        />
      )}

      {!zenMode && (
        <BottomDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          modelId={modelId}
          onModelChange={handleModelChange}
          throttlePct={throttlePct}
          onThrottleChange={handleThrottleChange}
          flapStage={flapStage}
          onCycleFlaps={handleCycleFlaps}
          gearDown={gearDown}
          onToggleGear={handleToggleGear}
          autopilotOn={autopilotOn}
          onToggleAutopilot={handleToggleAutopilot}
          autothrottleOn={autothrottleOn}
          onToggleAutothrottle={handleToggleAutothrottle}
          navHold={navHold}
          onToggleNavHold={handleToggleNavHold}
          aprHold={aprHold}
          onToggleAprHold={handleToggleAprHold}
          onGround={telemetry.onGround}
          flightMode={flightMode}
          onFlightModeChange={handleFlightModeChange}
          spawnLocation={spawnLocation}
          onSpawnSelect={handleSpawnSelect}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          weather={weather}
          onWeatherChange={setWeather}
          cameraMode={cameraMode}
          onCameraModeChange={setCameraMode}
          livery={livery}
          onLiveryChange={handleLiveryChange}
        />
      )}

      <ControlsModal
        open={controlsOpen}
        realAircraftPitch={realAircraftPitch}
        mouseSteer={mouseSteer}
        flightLog={flightLog}
        onToggleRealAircraftPitch={handleToggleRealPitch}
        onToggleMouseSteer={() => setMouseSteer((m) => !m)}
        onClose={() => setControlsOpen(false)}
      />
    </main>
  );
}
