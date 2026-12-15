import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  AIRLINER_MODELS,
  LIVERIES,
  type AirlinerModelId,
  type CameraMode,
  type FlightMode,
  type LiveryOption,
  type SpawnLocation,
  type TimeOfDay,
  type WeatherPreset,
} from '../types/flight';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  modelId: AirlinerModelId;
  onModelChange: (m: AirlinerModelId) => void;
  throttlePct: number;
  onThrottleChange: (pct: number) => void;
  flapStage: 0 | 1 | 2;
  onCycleFlaps: () => void;
  gearDown: boolean;
  onToggleGear: () => void;
  autopilotOn: boolean;
  onToggleAutopilot: () => void;
  autothrottleOn: boolean;
  onToggleAutothrottle: () => void;
  navHold: boolean;
  onToggleNavHold: () => void;
  aprHold: boolean;
  onToggleAprHold: () => void;
  onGround: boolean;
  flightMode: FlightMode;
  onFlightModeChange: (m: FlightMode) => void;
  spawnLocation: SpawnLocation;
  onSpawnSelect: (s: SpawnLocation) => void;
  timeOfDay: TimeOfDay;
  onTimeOfDayChange: (t: TimeOfDay) => void;
  weather: WeatherPreset;
  onWeatherChange: (w: WeatherPreset) => void;
  cameraMode: CameraMode;
  onCameraModeChange: (c: CameraMode) => void;
  livery: LiveryOption;
  onLiveryChange: (l: LiveryOption) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapse,
  modelId,
  onModelChange,
  throttlePct,
  onThrottleChange,
  flapStage,
  onCycleFlaps,
  gearDown,
  onToggleGear,
  autopilotOn,
  onToggleAutopilot,
  autothrottleOn,
  onToggleAutothrottle,
  navHold,
  onToggleNavHold,
  aprHold,
  onToggleAprHold,
  onGround,
  flightMode,
  onFlightModeChange,
  spawnLocation,
  onSpawnSelect,
  timeOfDay,
  onTimeOfDayChange,
  weather,
  onWeatherChange,
  cameraMode,
  onCameraModeChange,
  livery,
  onLiveryChange,
}) => {
  const blurClick = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    fn();
  };

  const flapLabel = flapStage === 2 ? 'Flaps 25°' : flapStage === 1 ? 'Flaps 10°' : 'Flaps 0°';

  return (
    <div
      className={`fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(1160px,97vw)] transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-32px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Tab */}
      <button
        type="button"
        onClick={blurClick(onToggleCollapse)}
        className="flex items-center gap-1.5 px-3 py-1 bg-[#0B111A]/90 border border-b-0 border-white/12 rounded-t-lg text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Slim Single-Elevation Bottom Dock */}
      <div className="w-full bg-[#0B111A]/90 border border-white/12 rounded-xl px-3.5 py-2 shadow-2xl">
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2">
          {/* Boeing-style Airliner Fleet Selector */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            {AIRLINER_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.name}
                onClick={blurClick(() => onModelChange(m.id))}
                className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  modelId === m.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.code}
              </button>
            ))}
          </div>

          {/* Throttle, Flaps & Landing Gear */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="throttle-range"
              className="text-xs font-medium text-slate-300 whitespace-nowrap"
            >
              Thrust
            </label>
            <input
              id="throttle-range"
              type="range"
              min={0}
              max={100}
              value={throttlePct}
              onChange={(e) => onThrottleChange(Number(e.target.value))}
              onPointerUp={(e) => e.currentTarget.blur()}
              onMouseUp={(e) => e.currentTarget.blur()}
              className="throttle-slider w-20 sm:w-24"
            />
            <span className="font-mono-tabular text-xs font-medium text-sky-300 w-8 text-right">
              {throttlePct}%
            </span>

            <button
              type="button"
              onClick={blurClick(onCycleFlaps)}
              title="Cycle Flaps (F)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                flapStage > 0
                  ? 'bg-sky-400 text-slate-950 border-sky-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              }`}
            >
              {flapLabel}
            </button>

            <button
              type="button"
              onClick={blurClick(onToggleGear)}
              disabled={onGround}
              title="Toggle Landing Gear (G)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                gearDown
                  ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              } ${onGround ? 'opacity-70 cursor-default' : ''}`}
            >
              Gear {gearDown ? 'Down' : 'Up'}
            </button>

            <button
              type="button"
              onClick={blurClick(onToggleAutopilot)}
              disabled={onGround}
              title="Autopilot Altitude & Wings-Level Hold (P)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                autopilotOn
                  ? 'bg-cyan-400 text-slate-950 border-cyan-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              } ${onGround ? 'opacity-50 cursor-default' : ''}`}
            >
              AP {autopilotOn ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={blurClick(onToggleNavHold)}
              disabled={onGround}
              title="Autopilot NAV Waypoint Steering (V)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                navHold
                  ? 'bg-cyan-400 text-slate-950 border-cyan-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              } ${onGround ? 'opacity-50 cursor-default' : ''}`}
            >
              NAV
            </button>

            <button
              type="button"
              onClick={blurClick(onToggleAprHold)}
              disabled={onGround}
              title="Arm / Capture ILS Approach (L)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                aprHold
                  ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              } ${onGround ? 'opacity-50 cursor-default' : ''}`}
            >
              APR
            </button>

            <button
              type="button"
              onClick={blurClick(onToggleAutothrottle)}
              disabled={onGround}
              title="Autothrottle Speed Hold (T)"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                autothrottleOn
                  ? 'bg-sky-400 text-slate-950 border-sky-400'
                  : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
              } ${onGround ? 'opacity-50 cursor-default' : ''}`}
            >
              A/T
            </button>
          </div>

          {/* Flight Mode */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            <button
              type="button"
              onClick={blurClick(() => onFlightModeChange('free'))}
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                flightMode === 'free'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Free Flight
            </button>
            <button
              type="button"
              onClick={blurClick(() => onFlightModeChange('rings'))}
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                flightMode === 'rings'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Sky Rings
            </button>
          </div>

          {/* Spawn Location */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            <button
              type="button"
              onClick={blurClick(() => onSpawnSelect('airborne'))}
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                spawnLocation === 'airborne'
                  ? 'bg-slate-200 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Airborne
            </button>
            <button
              type="button"
              onClick={blurClick(() => onSpawnSelect('approach'))}
              title="Spawn on 3° ILS Final Approach to Runway 09L"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                spawnLocation === 'approach'
                  ? 'bg-slate-200 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Approach
            </button>
            <button
              type="button"
              onClick={blurClick(() => onSpawnSelect('runway'))}
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                spawnLocation === 'runway'
                  ? 'bg-slate-200 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              HBR 09L
            </button>
            <button
              type="button"
              onClick={blurClick(() => onSpawnSelect('emerald'))}
              title="Spawn on Emerald Cove Island Runway 08"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                spawnLocation === 'emerald'
                  ? 'bg-slate-200 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EMC 08
            </button>
            <button
              type="button"
              onClick={blurClick(() => onSpawnSelect('sunset'))}
              title="Spawn on Sunset Ridge Island Runway 10"
              className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                spawnLocation === 'sunset'
                  ? 'bg-slate-200 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              SSR 10
            </button>
          </div>

          {/* Time of Day */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            {(['morning', 'golden', 'twilight'] as TimeOfDay[]).map((tod) => (
              <button
                key={tod}
                type="button"
                onClick={blurClick(() => onTimeOfDayChange(tod))}
                className={`min-h-[32px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  timeOfDay === tod
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tod === 'morning'
                  ? 'Morning'
                  : tod === 'golden'
                  ? 'Golden'
                  : 'Twilight'}
              </button>
            ))}
          </div>

          {/* Wind & Atmosphere Preset */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            {(['clear', 'breeze', 'gusty'] as WeatherPreset[]).map((wx) => (
              <button
                key={wx}
                type="button"
                onClick={blurClick(() => onWeatherChange(wx))}
                className={`min-h-[32px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  weather === wx
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {wx === 'clear'
                  ? 'Clear'
                  : wx === 'breeze'
                  ? 'Breeze'
                  : 'Gusts'}
              </button>
            ))}
          </div>

          {/* Camera Mode */}
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-lg border border-white/8">
            {(['chase', 'cockpit', 'nose', 'wing', 'orbit'] as CameraMode[]).map((cam) => (
              <button
                key={cam}
                type="button"
                onClick={blurClick(() => onCameraModeChange(cam))}
                className={`min-h-[32px] px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  cameraMode === cam
                    ? 'bg-slate-200 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cam === 'chase'
                  ? 'Chase'
                  : cam === 'cockpit'
                  ? 'Cockpit'
                  : cam === 'nose'
                  ? 'Nose'
                  : cam === 'wing'
                  ? 'Wing'
                  : 'Orbit'}
              </button>
            ))}
          </div>

          {/* Livery Color Swatches */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Airline Paint Livery">
            {LIVERIES.map((item) => {
              const active = item.id === livery.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.name}
                  aria-label={`Select ${item.name} livery`}
                  onClick={blurClick(() => onLiveryChange(item))}
                  className={`w-6 h-6 rounded-md border-2 transition-transform ${
                    active
                      ? 'border-sky-400 scale-110'
                      : 'border-white/25 hover:border-white/60'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${item.primaryHex} 50%, ${item.accentHex} 50%)`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
