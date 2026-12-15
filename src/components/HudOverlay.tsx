import React from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AIRLINER_MODELS,
  type AirlinerModelId,
  type CameraMode,
  type FlightMode,
  type FlightTelemetry,
} from '../types/flight';

interface HudOverlayProps {
  modelId: AirlinerModelId;
  cameraMode: CameraMode;
  telemetry: FlightTelemetry;
  flightMode: FlightMode;
  zenMode: boolean;
  hudReticleVisible: boolean;
  mapVisible: boolean;
  paused: boolean;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onToggleMap: () => void;
  onTogglePause: () => void;
  onReset: () => void;
  onToggleHudReticle: () => void;
  onToggleZen: () => void;
  onOpenControls: () => void;
  onRestartRings: () => void;
}

function formatTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

function cardinalDirection(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  modelId,
  cameraMode,
  telemetry,
  flightMode,
  zenMode,
  hudReticleVisible,
  mapVisible,
  paused,
  audioEnabled,
  onToggleAudio,
  onToggleMap,
  onTogglePause,
  onReset,
  onToggleHudReticle,
  onToggleZen,
  onOpenControls,
  onRestartRings,
}) => {
  const activeAircraft = AIRLINER_MODELS.find((m) => m.id === modelId) ?? AIRLINER_MODELS[1];
  const clampedPitchPx = Math.max(-44, Math.min(44, telemetry.pitchDeg * 1.6));
  const headingFormatted = String(telemetry.headingDeg).padStart(3, '0');
  const flapDeg = telemetry.flapStage === 2 ? '25°' : telemetry.flapStage === 1 ? '10°' : '0°';

  const blurClick = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    fn();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top Bar: Compact Title + Edge Flight Telemetry on Left, Clean Utility Actions on Right */}
      <div className="flex items-start justify-between gap-4 px-5 pt-3.5">
        <div className="pointer-events-auto flex flex-col gap-1 bg-[#0B111A]/82 border border-white/10 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-50 leading-tight">
              Skyward Horizon
            </h1>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-sky-300">
              {activeAircraft.name}
            </span>
          </div>

          {/* Unboxed Edge Telemetry Strip — leaves center viewport 100% clear of the plane */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 whitespace-nowrap font-mono-tabular">
            <span className={telemetry.stallWarning ? 'text-amber-400 font-semibold' : 'text-slate-100'}>
              {telemetry.airspeedKts} KTS
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-100">{telemetry.altitudeFt} FT</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>
              {telemetry.verticalSpeedFpm >= 0 ? '+' : ''}
              {telemetry.verticalSpeedFpm} FPM
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-sky-300">
              HDG {headingFormatted}° {cardinalDirection(telemetry.headingDeg)}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>N1 {telemetry.n1Pct}%</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className={telemetry.gearDown ? 'text-emerald-300' : 'text-slate-400'}>
              Gear {telemetry.gearDown ? 'Down' : 'Up'}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>Flaps {flapDeg}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>
              Wind {telemetry.windFromDeg}°/{telemetry.windSpeedKts}KT
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-cyan-300">
              {telemetry.navTargetName} {telemetry.navDistNm.toFixed(1)}NM
            </span>
            {telemetry.reverseThrust && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-amber-300 font-semibold">REV</span>
              </>
            )}
            {telemetry.autothrottleOn && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-sky-300 font-semibold">
                  A/T {telemetry.atTargetKts}
                </span>
              </>
            )}
            {telemetry.aprHold && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-fuchsia-300 font-semibold">
                  {telemetry.ilsRunwayName ? 'APR CAP' : 'APR ARM'}
                </span>
              </>
            )}
            {telemetry.autopilotOn && !telemetry.aprHold && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-cyan-300 font-semibold">
                  AP {telemetry.navHold ? 'NAV ' : ''}
                  {telemetry.apTargetAltFt} FT
                </span>
              </>
            )}
            {flightMode === 'rings' && (
              <>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-amber-300">
                  Rings {telemetry.ringsPassed}/{telemetry.totalRings} · {formatTime(telemetry.courseElapsedSec)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right Compact Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1 bg-[#0B111A]/82 border border-white/10 rounded-xl p-1.5">
          <button
            type="button"
            onClick={blurClick(onToggleAudio)}
            title={audioEnabled ? 'Mute Jet Audio' : 'Enable Jet Audio'}
            aria-label={audioEnabled ? 'Mute Jet Audio' : 'Enable Jet Audio'}
            className="flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span className="hidden md:inline">{audioEnabled ? 'Audio On' : 'Audio Off'}</span>
          </button>

          <button
            type="button"
            onClick={blurClick(onToggleMap)}
            title={mapVisible ? 'Hide Navigation Radar (M)' : 'Show Navigation Radar (M)'}
            aria-label={mapVisible ? 'Hide Navigation Radar' : 'Show Navigation Radar'}
            className="hidden sm:flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <Compass className={`w-4 h-4 ${mapVisible ? 'text-sky-400' : 'text-slate-400'}`} />
            <span className="hidden md:inline">Radar</span>
          </button>

          {cameraMode === 'nose' && (
            <button
              type="button"
              onClick={blurClick(onToggleHudReticle)}
              title="Toggle Nose HUD Reticle"
              aria-label="Toggle Nose HUD Reticle"
              className="flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              {hudReticleVisible ? <Eye className="w-4 h-4 text-sky-400" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
              <span className="hidden md:inline">HUD</span>
            </button>
          )}

          <button
            type="button"
            onClick={blurClick(onTogglePause)}
            title={paused ? 'Resume Flight (Space)' : 'Pause Flight (Space)'}
            aria-label={paused ? 'Resume Flight' : 'Pause Flight'}
            className="flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {paused ? <Play className="w-4 h-4 text-amber-400" /> : <Pause className="w-4 h-4" />}
            <span className="hidden sm:inline">{paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={blurClick(onReset)}
            title="Reset Flight (R)"
            aria-label="Reset Flight"
            className="flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={blurClick(onOpenControls)}
            title="Flight Controls & Settings"
            aria-label="Flight Controls and Settings"
            className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Controls</span>
          </button>
        </div>
      </div>

      {/* Center Viewport: 100% Open Sky & Plane in Chase/Orbit Views, and clean framed Flight Deck in Cockpit View.
          Overlay Attitude SVG HUD only shown in Nose View. */}
      <div className="relative flex-1 flex items-center justify-center">
        {cameraMode === 'nose' && hudReticleVisible && !zenMode && (
          <svg
            width="240"
            height="160"
            viewBox="-120 -80 240 160"
            className="opacity-65"
            aria-hidden="true"
          >
            <g transform={`rotate(${-telemetry.rollDeg}) translate(0, ${clampedPitchPx})`}>
              <line x1="-68" y1="0" x2="-22" y2="0" stroke="#38BDF8" strokeWidth="1.5" />
              <line x1="22" y1="0" x2="68" y2="0" stroke="#38BDF8" strokeWidth="1.5" />
              <line x1="-34" y1="-22" x2="-14" y2="-22" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="14" y1="-22" x2="34" y2="-22" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="-34" y1="22" x2="-14" y2="22" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="14" y1="22" x2="34" y2="22" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
            </g>
            <path
              d="M -14 0 L -5 0 L 0 5 L 5 0 L 14 0"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            {telemetry.ilsLocalizer !== null && telemetry.ilsGlideslope !== null && (
              <g>
                <line x1="-54" y1="54" x2="54" y2="54" stroke="rgba(148,163,184,0.45)" strokeWidth="1" />
                <polygon
                  points={`${telemetry.ilsLocalizer * 48},49 ${telemetry.ilsLocalizer * 48 + 5},54 ${telemetry.ilsLocalizer * 48},59 ${telemetry.ilsLocalizer * 48 - 5},54`}
                  fill="#E879F9"
                />
                <line x1="88" y1="-48" x2="88" y2="48" stroke="rgba(148,163,184,0.45)" strokeWidth="1" />
                <polygon
                  points={`88,${telemetry.ilsGlideslope * 44 - 5} 93,${telemetry.ilsGlideslope * 44} 88,${telemetry.ilsGlideslope * 44 + 5} 83,${telemetry.ilsGlideslope * 44}`}
                  fill="#E879F9"
                />
              </g>
            )}
          </svg>
        )}

        {/* Quiet Top-Center Advisories (placed near top so they never cover the aircraft) */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
          {paused && (
            <div className="bg-[#0B111A]/90 border border-amber-400/40 rounded-xl px-4 py-1.5 text-xs font-medium text-amber-300 whitespace-nowrap">
              Simulation Paused · Press Space to Resume
            </div>
          )}
          {!paused && telemetry.stallWarning && !telemetry.onGround && (
            <div className="bg-[#0B111A]/90 border border-amber-400/50 rounded-xl px-4 py-1.5 text-xs font-medium text-amber-300 whitespace-nowrap">
              Low Airspeed Advisory · Increase Throttle or Lower Flaps
            </div>
          )}
          {!paused && telemetry.takeoffCallout && (
            <div className="bg-[#0B111A]/90 border border-sky-400/45 rounded-xl px-4 py-1.5 text-xs font-semibold text-sky-300 whitespace-nowrap font-mono-tabular">
              {telemetry.takeoffCallout}
            </div>
          )}
          {!paused && !telemetry.onGround && telemetry.approachCallout && (
            <div className="bg-[#0B111A]/90 border border-emerald-400/45 rounded-xl px-4 py-1.5 text-xs font-semibold text-emerald-300 whitespace-nowrap font-mono-tabular">
              Approach {telemetry.approachCallout}
            </div>
          )}
          {!paused && telemetry.assistNotice && (
            <div className="bg-[#0B111A]/90 border border-sky-400/40 rounded-xl px-4 py-1.5 text-xs font-medium text-sky-300 whitespace-nowrap">
              {telemetry.assistNotice}
            </div>
          )}
          {!paused && telemetry.onGround && telemetry.landingSummary && (
            <div className="bg-[#0B111A]/90 border border-emerald-400/40 rounded-xl px-4 py-1.5 text-xs font-medium text-emerald-300 whitespace-nowrap font-mono-tabular">
              Landed {telemetry.landingSummary}
            </div>
          )}
          {!paused && telemetry.onGround && !telemetry.landingSummary && telemetry.airspeedKts < 40 && (
            <div className="bg-[#0B111A]/85 border border-white/12 rounded-xl px-4 py-1.5 text-xs text-slate-200 whitespace-nowrap">
              {telemetry.planeX > 600 && telemetry.planeZ > 600
                ? 'Sunset Ridge 10 Ready'
                : telemetry.planeZ > 500
                ? 'Emerald Cove 08 Ready'
                : 'Runway 09L Ready'}{' '}
              · Hold Shift for Takeoff Thrust, pull S / Down at 125 KTS
            </div>
          )}
          {flightMode === 'rings' && telemetry.courseComplete && (
            <div className="pointer-events-auto flex items-center gap-4 bg-[#0B111A]/92 border border-emerald-400/40 rounded-xl px-5 py-2">
              <div className="text-xs text-slate-200 whitespace-nowrap">
                <span className="font-semibold text-emerald-300">Course Complete</span>
                <span className="mx-2 text-slate-500">·</span>
                <span className="font-mono-tabular">
                  Time {formatTime(telemetry.courseElapsedSec)}
                </span>
                {telemetry.bestCourseSec !== null && (
                  <>
                    <span className="mx-2 text-slate-500">·</span>
                    <span className="font-mono-tabular text-sky-300">
                      Best {formatTime(telemetry.bestCourseSec)}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={blurClick(onRestartRings)}
                className="px-3 py-1.5 text-xs font-medium bg-emerald-400 text-slate-950 rounded-lg hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                Fly Course Again
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Zen Mode quick restore button */}
      {zenMode && (
        <div className="pointer-events-auto self-center mb-3">
          <button
            type="button"
            onClick={blurClick(onToggleZen)}
            className="bg-[#0B111A]/85 border border-white/12 rounded-xl px-4 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
          >
            Show Controls (H)
          </button>
        </div>
      )}
    </div>
  );
};
