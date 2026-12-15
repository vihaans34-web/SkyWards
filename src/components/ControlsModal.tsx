import React from 'react';
import { X } from 'lucide-react';
import type { FlightLog } from '../types/flight';

interface ControlsModalProps {
  open: boolean;
  realAircraftPitch: boolean;
  mouseSteer: boolean;
  flightLog: FlightLog;
  onToggleRealAircraftPitch: () => void;
  onToggleMouseSteer: () => void;
  onClose: () => void;
}

const KEY_ROWS: Array<{ keys: string; action: string }> = [
  { keys: 'S / ↓ (Pull Back) · W / ↑ (Push)', action: 'Pitch Nose Up / Nose Down (Real Yoke)' },
  { keys: 'A / D or ← / →', action: 'Bank Wings & Turn Left / Right' },
  { keys: 'Q / E', action: 'Rudder Yaw Left / Right' },
  { keys: 'Shift / Ctrl (or + / -)', action: 'Increase / Decrease Jet Thrust' },
  { keys: 'F', action: 'Cycle Flaps (0° / 10° Takeoff / 25° Landing)' },
  { keys: 'G', action: 'Raise / Lower Landing Gear' },
  { keys: 'B', action: 'Hold Speedbrakes, Reverse Thrust & Runway Brakes' },
  { keys: 'P', action: 'Toggle Autopilot Altitude & Wings-Level Hold' },
  { keys: 'V', action: 'Toggle Autopilot NAV Waypoint Steering' },
  { keys: 'L', action: 'Arm / Capture ILS Approach (Localizer & Glideslope)' },
  { keys: 'T', action: 'Toggle Autothrottle Speed Hold (Cruise / Flaps)' },
  { keys: '[ / ]', action: 'Adjust Autopilot Target Altitude (- / + 250 FT)' },
  { keys: 'M', action: 'Toggle Corner Navigation Radar' },
  { keys: 'N', action: 'Cycle Destination Navigation Waypoint' },
  { keys: 'C (Drag in Cockpit)', action: 'Cycle Camera & Look Around Flight Deck' },
  { keys: 'R', action: 'Reset Aircraft to Selected Spawn' },
  { keys: 'Space', action: 'Pause / Resume Simulation' },
  { keys: 'H', action: 'Hide / Show All Controls & HUD' },
];

export const ControlsModal: React.FC<ControlsModalProps> = ({
  open,
  realAircraftPitch,
  mouseSteer,
  flightLog,
  onToggleRealAircraftPitch,
  onToggleMouseSteer,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="controls-modal-title"
    >
      <div className="w-full max-w-xl bg-[#0F172A] border border-white/15 rounded-2xl p-6 shadow-2xl text-slate-100">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2
              id="controls-modal-title"
              className="font-display text-xl font-semibold text-white"
            >
              Flight Controls & Aircraft Systems
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Authentic yoke pitch, coordinated banking turns, flaps, spoilers, and gear
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Controls"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pilot Preferences */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
          <button
            type="button"
            onClick={onToggleRealAircraftPitch}
            className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <div>
              <div className="text-xs font-semibold text-white">Yoke Pitch Axis</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {realAircraftPitch
                  ? 'Real Aircraft (Pull S/↓ = Climb)'
                  : 'Arcade (Push W/↑ = Climb)'}
              </div>
            </div>
            <span className="text-xs font-medium text-sky-400 whitespace-nowrap">
              {realAircraftPitch ? 'Real Yoke' : 'Arcade'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMouseSteer}
            className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-left"
          >
            <div>
              <div className="text-xs font-semibold text-white">Mouse Yoke</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Steer gently with cursor
              </div>
            </div>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                mouseSteer ? 'text-sky-400' : 'text-slate-400'
              }`}
            >
              {mouseSteer ? 'Enabled' : 'Off'}
            </span>
          </button>
        </div>

        {/* Keyboard Mapping Table */}
        <div className="divide-y divide-white/8 border border-white/10 rounded-xl overflow-hidden">
          {KEY_ROWS.map((row) => (
            <div
              key={row.keys}
              className="flex items-center justify-between gap-4 px-4 py-2 text-xs bg-[#0B111A]/60"
            >
              <span className="text-slate-300">{row.action}</span>
              <span className="font-mono-tabular text-sky-300 whitespace-nowrap">
                {row.keys}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 px-4 py-2.5 rounded-xl bg-white/4 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
          <span className="text-slate-300 font-sans font-medium">
            Pilot Logbook
          </span>
          <span className="text-sky-300">
            Landings: {flightLog.landingsCount}
          </span>
          <span className="text-emerald-300">
            Best Touchdown:{' '}
            {flightLog.bestLandingFpm !== null
              ? `${flightLog.bestLandingFpm} FPM`
              : '—'}
          </span>
          <span className="text-slate-300">
            Airports: {flightLog.airportsVisited.length}/3
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-400">
            For runway landings, select Approach, follow the 4 PAPI lights (2 white / 2 red) or cockpit ILS diamonds, and touch down at 125–145 KTS.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-sky-400 text-slate-950 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            Back to Flight
          </button>
        </div>
      </div>
    </div>
  );
};
