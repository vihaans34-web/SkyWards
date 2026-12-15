import React from 'react';
import { RING_WAYPOINTS, RUNWAYS } from '../sim/worldBuilder';
import { NAV_WAYPOINTS, type FlightMode, type FlightTelemetry } from '../types/flight';

interface NavMapProps {
  telemetry: FlightTelemetry;
  flightMode: FlightMode;
  onCycleNavTarget: () => void;
  onSelectNavTarget: (id: string) => void;
}

const WORLD_MIN_X = -2100;
const WORLD_MAX_X = 2100;
const WORLD_MIN_Z = -1800;
const WORLD_MAX_Z = 2400;
const SVG_SIZE = 164;

function toMapX(x: number): number {
  const norm = (x - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X);
  return Math.max(6, Math.min(SVG_SIZE - 6, norm * SVG_SIZE));
}

function toMapY(z: number): number {
  const norm = (z - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z);
  return Math.max(6, Math.min(SVG_SIZE - 6, norm * SVG_SIZE));
}

export const NavMap: React.FC<NavMapProps> = ({
  telemetry,
  flightMode,
  onCycleNavTarget,
  onSelectNavTarget,
}) => {
  const px = toMapX(telemetry.planeX);
  const py = toMapY(telemetry.planeZ);
  const aix = toMapX(telemetry.aiX);
  const aiy = toMapY(telemetry.aiZ);
  const centerX = toMapX(0);
  const centerY = toMapY(0);

  const targetWp =
    NAV_WAYPOINTS.find((w) => w.id === telemetry.navTargetId) ?? NAV_WAYPOINTS[0];
  const tx = toMapX(targetWp.x);
  const ty = toMapY(targetWp.z);

  return (
    <aside
      aria-label="Archipelago Navigation Radar"
      className="pointer-events-auto fixed bottom-24 right-4 z-15 hidden sm:flex flex-col gap-1.5 bg-[#0B111A]/88 border border-white/12 rounded-xl p-2.5 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-300 px-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onCycleNavTarget();
          }}
          title="Cycle Destination Waypoint (N)"
          className="text-left tracking-wide text-cyan-300 hover:text-white hover:bg-white/10 rounded px-1 py-0.5 -ml-1 transition-colors whitespace-nowrap"
        >
          TO {telemetry.navTargetName}
        </button>
        <span className="font-mono-tabular text-sky-300 whitespace-nowrap">
          {String(telemetry.headingDeg).padStart(3, '0')}° · {telemetry.aglFt} FT
        </span>
      </div>

      <svg
        width={SVG_SIZE}
        height={SVG_SIZE}
        viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
        className="rounded-lg bg-[#071322] border border-white/10"
        aria-hidden="true"
      >
        {/* Range rings centered on Harbor International */}
        <circle
          cx={centerX}
          cy={centerY}
          r={28}
          fill="none"
          stroke="rgba(56, 189, 248, 0.14)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <circle
          cx={centerX}
          cy={centerY}
          r={56}
          fill="none"
          stroke="rgba(56, 189, 248, 0.12)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Archipelago island silhouettes */}
        <ellipse
          cx={toMapX(0)}
          cy={toMapY(0)}
          rx={24}
          ry={19}
          fill="rgba(34, 197, 94, 0.14)"
          stroke="rgba(74, 222, 128, 0.25)"
          strokeWidth="0.8"
        />
        <ellipse
          cx={toMapX(-1080)}
          cy={toMapY(820)}
          rx={18}
          ry={13}
          fill="rgba(34, 197, 94, 0.14)"
          stroke="rgba(74, 222, 128, 0.25)"
          strokeWidth="0.8"
        />
        <ellipse
          cx={toMapX(1120)}
          cy={toMapY(920)}
          rx={18}
          ry={13}
          fill="rgba(34, 197, 94, 0.14)"
          stroke="rgba(74, 222, 128, 0.25)"
          strokeWidth="0.8"
        />
        <circle
          cx={toMapX(940)}
          cy={toMapY(-740)}
          r={11}
          fill="rgba(34, 197, 94, 0.14)"
          stroke="rgba(74, 222, 128, 0.25)"
          strokeWidth="0.8"
        />

        {/* ILS Final Approach Course Feathers (09L, 08, 10) */}
        <line
          x1={toMapX(-1500)}
          y1={toMapY(-26)}
          x2={toMapX(-470)}
          y2={toMapY(-26)}
          stroke="rgba(232, 121, 249, 0.55)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <line
          x1={toMapX(-1950)}
          y1={toMapY(820)}
          x2={toMapX(-1410)}
          y2={toMapY(820)}
          stroke="rgba(232, 121, 249, 0.4)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1={toMapX(240)}
          y1={toMapY(920)}
          x2={toMapX(790)}
          y2={toMapY(920)}
          stroke="rgba(232, 121, 249, 0.4)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Runways */}
        {RUNWAYS.map((rw) => {
          const rx = toMapX(rw.cx);
          const ry = toMapY(rw.cz);
          const halfLen = (rw.length / (WORLD_MAX_X - WORLD_MIN_X)) * SVG_SIZE * 0.5;
          return (
            <line
              key={rw.name}
              x1={rx - halfLen}
              y1={ry}
              x2={rx + halfLen}
              y2={ry}
              stroke="#E2E8F0"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Active Navigation Course Line */}
        <line
          x1={px}
          y1={py}
          x2={tx}
          y2={ty}
          stroke="#22D3EE"
          strokeWidth="1.25"
          strokeDasharray="3 3"
          strokeOpacity="0.8"
        />

        {/* Clickable Destination Waypoints */}
        {NAV_WAYPOINTS.map((wp) => {
          const wx = toMapX(wp.x);
          const wy = toMapY(wp.z);
          const active = wp.id === targetWp.id;
          return (
            <g
              key={wp.id}
              onClick={() => onSelectNavTarget(wp.id)}
              className="cursor-pointer"
            >
              <title>{`Set Nav Destination: ${wp.name}`}</title>
              <circle cx={wx} cy={wy} r={8} fill="transparent" />
              <polygon
                points={`${wx},${wy - (active ? 4.5 : 3.2)} ${wx + (active ? 4.5 : 3.2)},${wy} ${wx},${wy + (active ? 4.5 : 3.2)} ${wx - (active ? 4.5 : 3.2)},${wy}`}
                fill={active ? 'rgba(34, 211, 238, 0.35)' : 'rgba(15, 23, 42, 0.7)'}
                stroke={active ? '#22D3EE' : 'rgba(148, 163, 184, 0.85)'}
                strokeWidth={active ? '1.3' : '1'}
              />
            </g>
          );
        })}

        {/* Sky Ring Waypoints when in Ring Course mode */}
        {flightMode === 'rings' &&
          RING_WAYPOINTS.map(([wx, , wz], idx) => {
            const passed = idx < telemetry.ringsPassed;
            const isNext = idx === telemetry.ringsPassed;
            return (
              <circle
                key={`${wx}_${wz}`}
                cx={toMapX(wx)}
                cy={toMapY(wz)}
                r={isNext ? 3.5 : 2.3}
                fill={passed ? 'rgba(52, 211, 153, 0.35)' : isNext ? '#FBBF24' : 'none'}
                stroke={passed ? '#34D399' : '#FBBF24'}
                strokeWidth="1.2"
              />
            );
          })}

        {/* AI Cruising 747 Traffic Marker */}
        <g transform={`translate(${aix}, ${aiy})`}>
          <rect
            x="-2.5"
            y="-2.5"
            width="5"
            height="5"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
        </g>

        {/* Player Aircraft Arrow rotated to headingDeg (0° = North = -Y in SVG) */}
        <g transform={`translate(${px}, ${py}) rotate(${telemetry.headingDeg})`}>
          <polygon
            points="0,-6.5 4.8,5 0,2.5 -4.8,5"
            fill={telemetry.autopilotOn ? '#22D3EE' : '#F8FAFC'}
            stroke="#0F172A"
            strokeWidth="0.9"
          />
        </g>

        {/* Live Wind Flow Arrow */}
        <g transform={`translate(14, 14) rotate(${(telemetry.windFromDeg + 180) % 360})`}>
          <line x1="0" y1="5" x2="0" y2="-5" stroke="#38BDF8" strokeWidth="1.2" />
          <polygon points="0,-7 2.5,-2.5 -2.5,-2.5" fill="#38BDF8" />
        </g>

        {/* Cardinal N label */}
        <text
          x={SVG_SIZE * 0.5}
          y={11}
          textAnchor="middle"
          fill="rgba(148, 163, 184, 0.8)"
          fontSize="8.5"
          fontWeight="600"
        >
          N
        </text>
      </svg>

      <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5 font-mono-tabular">
        <span className="text-cyan-300">
          BRG {String(telemetry.navBearingDeg).padStart(3, '0')}° · {telemetry.navDistNm.toFixed(1)} NM
        </span>
        <span>
          {telemetry.windFromDeg}°/{telemetry.windSpeedKts}KT
        </span>
      </div>
    </aside>
  );
};

