export type CameraMode = 'chase' | 'cockpit' | 'nose' | 'wing' | 'orbit';

export type TimeOfDay = 'morning' | 'golden' | 'twilight';

export type WeatherPreset = 'clear' | 'breeze' | 'gusty';

export type FlightMode = 'free' | 'rings';

export type SpawnLocation = 'airborne' | 'approach' | 'runway' | 'emerald' | 'sunset';

export type AirlinerModelId = 'b737' | 'b787' | 'b747';

export interface WeatherSpec {
  id: WeatherPreset;
  label: string;
  windSpeedKts: number;
  windFromDeg: number; // Direction wind blows FROM (aviation convention)
  windSpeedMps: number;
  turbulence: number;
  fogDensity: number;
}

export const WEATHER_PRESETS: Record<WeatherPreset, WeatherSpec> = {
  clear: {
    id: 'clear',
    label: 'Clear Skies',
    windSpeedKts: 4,
    windFromDeg: 270,
    windSpeedMps: 2.1,
    turbulence: 0.0,
    fogDensity: 0.0002,
  },
  breeze: {
    id: 'breeze',
    label: 'Sea Breeze',
    windSpeedKts: 12,
    windFromDeg: 235,
    windSpeedMps: 6.2,
    turbulence: 0.28,
    fogDensity: 0.00027,
  },
  gusty: {
    id: 'gusty',
    label: 'Coastal Gusts',
    windSpeedKts: 20,
    windFromDeg: 210,
    windSpeedMps: 10.3,
    turbulence: 0.68,
    fogDensity: 0.00036,
  },
};

export interface AirlinerSpec {
  id: AirlinerModelId;
  code: string;
  name: string;
  engines: number;
  cruiseKts: number;
}

export const AIRLINER_MODELS: AirlinerSpec[] = [
  {
    id: 'b737',
    code: '737',
    name: '737 Twinjet',
    engines: 2,
    cruiseKts: 255,
  },
  {
    id: 'b787',
    code: '787',
    name: '787 Dreamliner',
    engines: 2,
    cruiseKts: 285,
  },
  {
    id: 'b747',
    code: '747',
    name: '747 Quadjet',
    engines: 4,
    cruiseKts: 300,
  },
];

export interface LiveryOption {
  id: string;
  name: string;
  primaryHex: string;
  accentHex: string;
  trimHex: string;
}

export const LIVERIES: LiveryOption[] = [
  {
    id: 'boeing',
    name: 'House Cobalt',
    primaryHex: '#F8FAFC',
    accentHex: '#1D4ED8',
    trimHex: '#38BDF8',
  },
  {
    id: 'pacific',
    name: 'Pacific Azure',
    primaryHex: '#F1F5F9',
    accentHex: '#0369A1',
    trimHex: '#F59E0B',
  },
  {
    id: 'sunrise',
    name: 'Sunrise Gold',
    primaryHex: '#FFFBEB',
    accentHex: '#D97706',
    trimHex: '#1E293B',
  },
  {
    id: 'crimson',
    name: 'Meridian Crimson',
    primaryHex: '#F8FAFC',
    accentHex: '#B91C1C',
    trimHex: '#0F172A',
  },
];

export interface NavWaypoint {
  id: string;
  name: string;
  shortName: string;
  x: number;
  z: number;
}

export const NAV_WAYPOINTS: NavWaypoint[] = [
  { id: 'harbor', name: 'Harbor Intl 09L', shortName: 'HBR 09L', x: -315, z: -26 },
  { id: 'emerald', name: 'Emerald Cove 08', shortName: 'EMC 08', x: -1255, z: 820 },
  { id: 'sunset', name: 'Sunset Ridge 10', shortName: 'SSR 10', x: 945, z: 920 },
  { id: 'lighthouse', name: 'Lighthouse Point', shortName: 'LHP', x: 1250, z: -880 },
];

export interface FlightLog {
  landingsCount: number;
  bestLandingFpm: number | null;
  airportsVisited: string[];
}

export interface FlightTelemetry {
  airspeedKts: number;
  altitudeFt: number;
  aglFt: number;
  headingDeg: number;
  verticalSpeedFpm: number;
  pitchDeg: number;
  rollDeg: number;
  throttlePct: number;
  n1Pct: number;
  flapStage: 0 | 1 | 2;
  gearDown: boolean;
  autopilotOn: boolean;
  autothrottleOn: boolean;
  atTargetKts: number;
  navHold: boolean;
  aprHold: boolean;
  apTargetAltFt: number;
  fdPitchDeg: number;
  fdRollDeg: number;
  flightTimeSec: number;
  braking: boolean;
  reverseThrust: boolean;
  onGround: boolean;
  stallWarning: boolean;
  assistNotice: string | null;
  takeoffCallout: string | null;
  approachCallout: string | null;
  landingSummary: string | null;
  weather: WeatherPreset;
  windSpeedKts: number;
  windFromDeg: number;
  ilsLocalizer: number | null;
  ilsGlideslope: number | null;
  ilsRunwayName: string | null;
  navTargetId: string;
  navTargetName: string;
  navDistNm: number;
  navBearingDeg: number;
  planeX: number;
  planeZ: number;
  aiX: number;
  aiZ: number;
  ringsPassed: number;
  totalRings: number;
  courseElapsedSec: number;
  courseComplete: boolean;
  bestCourseSec: number | null;
}

export interface ControlInputs {
  pitch: number; // -1 (nose down) to +1 (nose up)
  roll: number; // -1 (left wing down) to +1 (right wing down)
  yaw: number; // -1 (left) to +1 (right)
  throttleDelta: number; // -1 to +1
  braking: boolean;
}
