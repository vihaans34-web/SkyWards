import * as THREE from 'three';
import { AIRLINER_GEAR_OFFSET_Y } from './aircraftModel';
import { groundHeightAt, RUNWAYS, runwaySurfaceAt } from './worldBuilder';
import {
  AIRLINER_MODELS,
  WEATHER_PRESETS,
  type AirlinerModelId,
  type ControlInputs,
  type SpawnLocation,
  type WeatherPreset,
} from '../types/flight';

// Reusable math temporaries (zero per-frame GC allocations)
const _forward = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _qPitch = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

export interface FlightState {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  speed: number; // m/s
  throttle: number; // 0..1
  n1: number; // actual spooled turbofan thrust 0..1
  flapStage: 0 | 1 | 2; // 0 = Up, 1 = Takeoff (10°), 2 = Landing (25°)
  gearDown: boolean;
  autopilotOn: boolean;
  autothrottleOn: boolean;
  navHold: boolean;
  aprHold: boolean;
  apTargetAlt: number;
  onGround: boolean;
  verticalSpeed: number; // m/s
  pitchRate: number;
  rollRate: number;
  yawRate: number;
  stallWarning: boolean;
  fdPitchDeg: number;
  fdRollDeg: number;
  assistTimer: number;
  assistNotice: string | null;
  landingSummary: string | null;
  lastTouchdown: { runway: string; fpm: number } | null;
}

export function createInitialFlightState(spawn: SpawnLocation): FlightState {
  const q = new THREE.Quaternion();
  // Face East (+X, Heading 090) -> rotate -PI/2 around Y since nose is -Z
  q.setFromAxisAngle(_axisY, -Math.PI / 2);

  if (spawn === 'runway') {
    return {
      position: new THREE.Vector3(-410, 8.18 + AIRLINER_GEAR_OFFSET_Y, -26),
      quaternion: q,
      speed: 0,
      throttle: 0.2,
      n1: 0.2,
      flapStage: 1,
      gearDown: true,
      autopilotOn: false,
      autothrottleOn: false,
      navHold: false,
      aprHold: false,
      apTargetAlt: 185,
      onGround: true,
      verticalSpeed: 0,
      pitchRate: 0,
      rollRate: 0,
      yawRate: 0,
      stallWarning: false,
      fdPitchDeg: 0,
      fdRollDeg: 0,
      assistTimer: 0,
      assistNotice: null,
      landingSummary: null,
      lastTouchdown: null,
    };
  }

  if (spawn === 'emerald') {
    return {
      position: new THREE.Vector3(-1345, 12.18 + AIRLINER_GEAR_OFFSET_Y, 820),
      quaternion: q,
      speed: 0,
      throttle: 0.2,
      n1: 0.2,
      flapStage: 1,
      gearDown: true,
      autopilotOn: false,
      autothrottleOn: false,
      navHold: false,
      aprHold: false,
      apTargetAlt: 220,
      onGround: true,
      verticalSpeed: 0,
      pitchRate: 0,
      rollRate: 0,
      yawRate: 0,
      stallWarning: false,
      fdPitchDeg: 0,
      fdRollDeg: 0,
      assistTimer: 2.0,
      assistNotice: 'Emerald Cove Runway 08 Ready · Depart East to Harbor Intl',
      landingSummary: null,
      lastTouchdown: null,
    };
  }

  if (spawn === 'sunset') {
    return {
      position: new THREE.Vector3(855, 14.18 + AIRLINER_GEAR_OFFSET_Y, 920),
      quaternion: q,
      speed: 0,
      throttle: 0.2,
      n1: 0.2,
      flapStage: 1,
      gearDown: true,
      autopilotOn: false,
      autothrottleOn: false,
      navHold: false,
      aprHold: false,
      apTargetAlt: 240,
      onGround: true,
      verticalSpeed: 0,
      pitchRate: 0,
      rollRate: 0,
      yawRate: 0,
      stallWarning: false,
      fdPitchDeg: 0,
      fdRollDeg: 0,
      assistTimer: 2.0,
      assistNotice: 'Sunset Ridge Runway 10 Ready · Scenic Island Departure',
      landingSummary: null,
      lastTouchdown: null,
    };
  }

  if (spawn === 'approach') {
    // 3° ILS Final Approach for Harbor Intl Runway 09L (touchdown near x=-315, z=-26, y=10.8)
    _euler.set(-0.045, -Math.PI / 2, 0, 'YXZ');
    q.setFromEuler(_euler);
    return {
      position: new THREE.Vector3(-1350, 68, -26),
      quaternion: q,
      speed: 74, // ~144 KTS final approach speed
      throttle: 0.44,
      n1: 0.44,
      flapStage: 2, // 25° Landing Flaps
      gearDown: true,
      autopilotOn: false,
      autothrottleOn: false,
      navHold: false,
      aprHold: false,
      apTargetAlt: 68,
      onGround: false,
      verticalSpeed: -3.5,
      pitchRate: 0,
      rollRate: 0,
      yawRate: 0,
      stallWarning: false,
      fdPitchDeg: -2.6,
      fdRollDeg: 0,
      assistTimer: 2.2,
      assistNotice: 'Final Approach Runway 09L · Follow PAPI 2 White / 2 Red',
      landingSummary: null,
      lastTouchdown: null,
    };
  }

  // Airborne scenic coastal approach toward Ring #1 & Airport Island
  return {
    position: new THREE.Vector3(-1080, 185, 0),
    quaternion: q,
    speed: 118, // ~229 KTS
    throttle: 0.72,
    n1: 0.72,
    flapStage: 0,
    gearDown: false,
    autopilotOn: false,
    autothrottleOn: false,
    navHold: false,
    aprHold: false,
    apTargetAlt: 185,
    onGround: false,
    verticalSpeed: 0,
    pitchRate: 0,
    rollRate: 0,
    yawRate: 0,
    stallWarning: false,
    fdPitchDeg: 0,
    fdRollDeg: 0,
    assistTimer: 0,
    assistNotice: null,
    landingSummary: null,
    lastTouchdown: null,
  };
}

export function resetFlightState(state: FlightState, spawn: SpawnLocation): void {
  const fresh = createInitialFlightState(spawn);
  state.position.copy(fresh.position);
  state.quaternion.copy(fresh.quaternion);
  state.speed = fresh.speed;
  state.throttle = fresh.throttle;
  state.n1 = fresh.n1;
  state.flapStage = fresh.flapStage;
  state.gearDown = fresh.gearDown;
  state.autopilotOn = fresh.autopilotOn;
  state.autothrottleOn = fresh.autothrottleOn;
  state.navHold = fresh.navHold;
  state.aprHold = fresh.aprHold;
  state.apTargetAlt = fresh.apTargetAlt;
  state.onGround = fresh.onGround;
  state.verticalSpeed = fresh.verticalSpeed;
  state.pitchRate = 0;
  state.rollRate = 0;
  state.yawRate = 0;
  state.stallWarning = false;
  state.fdPitchDeg = fresh.fdPitchDeg;
  state.fdRollDeg = fresh.fdRollDeg;
  state.assistTimer = fresh.assistTimer;
  state.assistNotice = fresh.assistNotice;
  state.landingSummary = null;
  state.lastTouchdown = null;
}

export function computeIlsDeviation(position: THREE.Vector3): {
  localizer: number | null;
  glideslope: number | null;
  runwayName: string | null;
  runwayCenterZ: number | null;
  idealAltY: number | null;
  aglMeters: number | null;
} {
  let bestScore = Infinity;
  let bestLoc: number | null = null;
  let bestGs: number | null = null;
  let bestName: string | null = null;
  let bestCenterZ: number | null = null;
  let bestIdealY: number | null = null;
  let bestAglM: number | null = null;

  for (const rw of RUNWAYS) {
    const tdX = rw.cx - rw.length * 0.5 + 155;
    const dxToTd = tdX - position.x;
    const dz = position.z - rw.cz;
    // Active eastbound ILS reception cone: 10m..2400m before touchdown, within ±300m lateral
    if (dxToTd > 10 && dxToTd < 2400 && Math.abs(dz) < 300) {
      const score = Math.abs(dz) * 4 + dxToTd * 0.15;
      if (score < bestScore) {
        bestScore = score;
        const maxLat = Math.max(48, dxToTd * 0.11);
        bestLoc = THREE.MathUtils.clamp(-dz / maxLat, -1, 1);
        const idealAlt = rw.elevationY + 2.65 + dxToTd * Math.tan(THREE.MathUtils.degToRad(3.0));
        const altErr = position.y - idealAlt;
        const maxVert = Math.max(12, dxToTd * 0.032);
        // Glideslope diamond sits BELOW center when aircraft is ABOVE glidepath (-err)
        bestGs = THREE.MathUtils.clamp(-altErr / maxVert, -1, 1);
        bestName = rw.name;
        bestCenterZ = rw.cz;
        bestIdealY = idealAlt;
        bestAglM = position.y - (rw.elevationY + 2.65);
      }
    }
  }

  return {
    localizer: bestLoc,
    glideslope: bestGs,
    runwayName: bestName,
    runwayCenterZ: bestCenterZ,
    idealAltY: bestIdealY,
    aglMeters: bestAglM,
  };
}

export function stepFlightPhysics(
  state: FlightState,
  inputs: ControlInputs,
  modelId: AirlinerModelId,
  weather: WeatherPreset,
  elapsedSec: number,
  dt: number,
  navBearingDeg: number | null = null
): void {
  const safeDt = Math.min(dt, 0.05);
  const wx = WEATHER_PRESETS[weather];

  if (state.assistTimer > 0) {
    state.assistTimer = Math.max(0, state.assistTimer - safeDt);
    if (state.assistTimer === 0) {
      state.assistNotice = null;
    }
  }

  // Throttle input (manual overrides Autothrottle)
  if (inputs.throttleDelta !== 0) {
    state.autothrottleOn = false;
    state.throttle = THREE.MathUtils.clamp(
      state.throttle + inputs.throttleDelta * 0.42 * safeDt,
      0,
      1
    );
  } else if (state.autothrottleOn) {
    if (state.onGround) {
      state.autothrottleOn = false;
    } else {
      const modelSpec = AIRLINER_MODELS.find((m) => m.id === modelId);
      const targetKts =
        state.flapStage === 2
          ? 142
          : state.flapStage === 1
          ? 172
          : modelSpec?.cruiseKts ?? 265;
      const targetSpeedMps = targetKts / 1.94384;
      const errMps = targetSpeedMps - state.speed;
      state.throttle = THREE.MathUtils.clamp(
        state.throttle + errMps * 0.032 * safeDt,
        0.12,
        0.96
      );
    }
  }

  // Authentic turbofan N1 spool lag
  const spoolRate = state.throttle > state.n1 ? 1.45 : 1.85;
  state.n1 = THREE.MathUtils.lerp(
    state.n1,
    state.throttle,
    1 - Math.exp(-spoolRate * safeDt)
  );

  const agility = modelId === 'b737' ? 1.0 : modelId === 'b787' ? 0.88 : 0.76;
  const cruiseCeiling = modelId === 'b737' ? 148 : modelId === 'b787' ? 162 : 172;

  _forward.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  _euler.setFromQuaternion(state.quaternion, 'YXZ');

  const pitchAngle = _euler.x;
  const rollAngle = _euler.z;

  // Autopilot Yoke Override & Altitude/Wing-Level Hold
  let effectivePitchInput = inputs.pitch;
  let effectiveRollInput = inputs.roll;

  if (state.autopilotOn) {
    if (state.onGround) {
      state.autopilotOn = false;
      state.navHold = false;
      state.aprHold = false;
    } else if (Math.abs(inputs.pitch) > 0.1 || Math.abs(inputs.roll) > 0.1) {
      state.autopilotOn = false;
      state.navHold = false;
      state.aprHold = false;
      state.assistNotice = 'Autopilot Disengaged (Manual Control)';
      state.assistTimer = 1.6;
    } else {
      const curHdg =
        ((THREE.MathUtils.radToDeg(Math.atan2(_forward.x, -_forward.z)) % 360) + 360) % 360;
      const ils = state.aprHold ? computeIlsDeviation(state.position) : null;

      if (ils && ils.runwayCenterZ !== null && ils.idealAltY !== null && ils.aglMeters !== null) {
        // ILS Approach Capture: Localizer steering + 3° Glideslope descent + gentle 45ft flare
        const dz = state.position.z - ils.runwayCenterZ;
        const interceptHdg = 90 - THREE.MathUtils.clamp(dz * 0.3, -32, 32);
        const hdgErr = ((interceptHdg - curHdg + 540) % 360) - 180;
        const desiredRoll = THREE.MathUtils.clamp(-hdgErr * 0.015, -0.3, 0.3);
        effectiveRollInput = THREE.MathUtils.clamp((rollAngle - desiredRoll) * 2.5, -0.75, 0.75);

        const altErr = ils.idealAltY - state.position.y;
        const desiredPitch =
          ils.aglMeters < 14
            ? 0.035
            : THREE.MathUtils.clamp(-0.042 + altErr * 0.014, -0.18, 0.14);
        effectivePitchInput = THREE.MathUtils.clamp((desiredPitch - pitchAngle) * 3.4, -0.75, 0.75);
        state.fdPitchDeg = THREE.MathUtils.radToDeg(desiredPitch);
        state.fdRollDeg = THREE.MathUtils.radToDeg(desiredRoll);
      } else {
        const altErr = state.apTargetAlt - state.position.y;
        const desiredPitch = THREE.MathUtils.clamp(altErr * 0.012, -0.18, 0.18);
        effectivePitchInput = THREE.MathUtils.clamp((desiredPitch - pitchAngle) * 3.2, -0.7, 0.7);

        let desiredRoll = 0;
        if (state.navHold && navBearingDeg !== null) {
          const hdgErr = ((navBearingDeg - curHdg + 540) % 360) - 180;
          desiredRoll = THREE.MathUtils.clamp(-hdgErr * 0.012, -0.32, 0.32);
        }
        effectiveRollInput = THREE.MathUtils.clamp((rollAngle - desiredRoll) * 2.3, -0.75, 0.75);
        state.fdPitchDeg = THREE.MathUtils.radToDeg(desiredPitch);
        state.fdRollDeg = THREE.MathUtils.radToDeg(desiredRoll);
      }
    }
  } else {
    state.fdPitchDeg = state.onGround ? 8 : 0;
    state.fdRollDeg = 0;
  }

  const dampK = 1 - Math.exp(-6.2 * safeDt);
  const targetPitchRate = effectivePitchInput * 0.78 * agility;
  const targetRollRate = -effectiveRollInput * 1.25 * agility;
  const targetYawRate = -inputs.yaw * 0.48 * agility;

  state.pitchRate = THREE.MathUtils.lerp(state.pitchRate, targetPitchRate, dampK);
  state.rollRate = THREE.MathUtils.lerp(state.rollRate, targetRollRate, dampK);
  state.yawRate = THREE.MathUtils.lerp(state.yawRate, targetYawRate, dampK);

  if (state.onGround) {
    const maxGroundSpeed = 140;
    const thrustAccel = state.n1 * 24 * (modelId === 'b747' ? 0.92 : 1.0);
    const brakeDecel = inputs.braking ? 34 : 0;
    const rollingDrag = state.speed * 0.08 + 0.5 + brakeDecel;

    state.speed = THREE.MathUtils.clamp(
      state.speed + (thrustAccel - rollingDrag) * safeDt,
      0,
      maxGroundSpeed
    );

    const steerInput = Math.abs(inputs.yaw) > 0.05 ? -inputs.yaw : -inputs.roll;
    const steerAuthority = THREE.MathUtils.clamp(state.speed / 28, 0.25, 0.85);
    if (state.speed > 0.5) {
      _qYaw.setFromAxisAngle(_axisY, steerInput * 0.58 * steerAuthority * safeDt);
      state.quaternion.premultiply(_qYaw);
    }

    _euler.setFromQuaternion(state.quaternion, 'YXZ');
    _euler.z = THREE.MathUtils.lerp(_euler.z, 0, 1 - Math.exp(-10 * safeDt));

    const rotationSpeed = state.flapStage >= 1 ? 62 : 72;
    if (state.speed >= rotationSpeed && inputs.pitch > 0.08) {
      _euler.x = THREE.MathUtils.clamp(_euler.x + inputs.pitch * 0.45 * safeDt, -0.02, 0.25);
      if (_euler.x > 0.075) {
        state.onGround = false;
        state.landingSummary = null;
        state.lastTouchdown = null;
      }
    } else {
      _euler.x = THREE.MathUtils.lerp(_euler.x, 0.01, 1 - Math.exp(-10 * safeDt));
    }
    state.quaternion.setFromEuler(_euler);

    _forward.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
    state.position.x += _forward.x * state.speed * safeDt;
    state.position.z += _forward.z * state.speed * safeDt;

    const newTerrainY = groundHeightAt(state.position.x, state.position.z);
    const rw = runwaySurfaceAt(state.position.x, state.position.z);
    const newSurfaceY = rw.onRunway ? rw.elevationY : Math.max(0, newTerrainY);
    state.position.y = newSurfaceY + AIRLINER_GEAR_OFFSET_Y;
    state.verticalSpeed = 0;

    if (!rw.onRunway && newTerrainY < 1.5 && state.speed > 18) {
      state.onGround = false;
      state.landingSummary = null;
      state.position.y = 78;
      state.speed = Math.max(state.speed, 95);
      state.assistTimer = 2.5;
      state.assistNotice = 'Coastal Climb Assist';
    }
    state.stallWarning = false;
    return;
  }

  // Airborne Jet Flight Dynamics + Gentle Wind & Atmospheric Turbulence
  const stallSpeed = state.flapStage === 2 ? 52 : state.flapStage === 1 ? 58 : 66;
  const flapDragFactor = state.flapStage === 2 ? 0.14 : state.flapStage === 1 ? 0.06 : 0;
  const gearDragFactor = state.gearDown ? 0.07 : 0;
  const spoilerDragFactor = inputs.braking ? 0.28 : 0;

  const targetSpeed = 34 + state.n1 * (cruiseCeiling - 34);
  const thrustAccel = (targetSpeed - state.speed) * 0.48;
  const gravityEnergy = -_forward.y * 16.0;
  const totalDrag = state.speed * (flapDragFactor + gearDragFactor + spoilerDragFactor);

  state.speed = THREE.MathUtils.clamp(
    state.speed + (thrustAccel + gravityEnergy - totalDrag) * safeDt,
    40,
    188
  );

  state.stallWarning = state.speed < stallSpeed;

  const controlAuthority = THREE.MathUtils.clamp(state.speed / 85, 0.55, 1.15);
  const turbRoll =
    wx.turbulence > 0
      ? (Math.sin(elapsedSec * 2.1) * 0.05 + Math.cos(elapsedSec * 3.7) * 0.03) * wx.turbulence
      : 0;
  const turbPitch =
    wx.turbulence > 0
      ? (Math.cos(elapsedSec * 1.7) * 0.025 + Math.sin(elapsedSec * 4.1) * 0.015) * wx.turbulence
      : 0;

  _qPitch.setFromAxisAngle(_axisX, (state.pitchRate * controlAuthority + turbPitch) * safeDt);
  _qRoll.setFromAxisAngle(_axisZ, (state.rollRate * controlAuthority + turbRoll) * safeDt);
  state.quaternion.multiply(_qPitch).multiply(_qRoll);

  // Real aircraft coordinated bank-to-turn heading rate + rudder yaw:
  // Left bank (rollAngle > 0) turns nose LEFT (+Y); Right bank (rollAngle < 0) turns nose RIGHT (-Y).
  const bankTurnRate = Math.sin(rollAngle) * 0.52 * controlAuthority;
  const totalYaw = (bankTurnRate + state.yawRate * 0.72) * safeDt;
  _qYaw.setFromAxisAngle(_axisY, totalYaw);
  state.quaternion.premultiply(_qYaw);

  _euler.setFromQuaternion(state.quaternion, 'YXZ');
  if (Math.abs(effectiveRollInput) < 0.05 && Math.abs(_euler.z) < 0.09 && wx.turbulence < 0.1) {
    _euler.z = THREE.MathUtils.lerp(_euler.z, 0, 1 - Math.exp(-1.2 * safeDt));
  }
  _euler.x = THREE.MathUtils.clamp(_euler.x, -0.95, 0.95);
  _euler.z = THREE.MathUtils.clamp(_euler.z, -1.22, 1.22);
  state.quaternion.setFromEuler(_euler);
  state.quaternion.normalize();

  _forward.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  const prevY = state.position.y;

  const liftRatio = THREE.MathUtils.clamp((state.speed - 42) / (stallSpeed - 34), 0.18, 1.0);
  const flapLiftBonus = state.flapStage === 2 ? 2.6 : state.flapStage === 1 ? 1.4 : 0;
  const sinkVelocity = (1 - liftRatio) * -13.5 + flapLiftBonus;

  // Wind drift (windFromDeg is direction wind blows FROM, so wind pushes toward +180°)
  const windToRad = THREE.MathUtils.degToRad(wx.windFromDeg + 180);
  const windDriftX = Math.sin(windToRad) * wx.windSpeedMps * 0.55;
  const windDriftZ = -Math.cos(windToRad) * wx.windSpeedMps * 0.55;

  state.position.x += (_forward.x * state.speed + windDriftX) * safeDt;
  state.position.y += (_forward.y * state.speed + sinkVelocity) * safeDt;
  state.position.z += (_forward.z * state.speed + windDriftZ) * safeDt;

  if (state.position.y > 1400) {
    state.position.y = 1400;
  }

  // Soft archipelago perimeter turn-back
  const distFromCenter = Math.hypot(state.position.x, state.position.z);
  if (distFromCenter > 2900) {
    const toCenterX = -state.position.x / distFromCenter;
    const toCenterZ = -state.position.z / distFromCenter;
    const dot = _forward.x * toCenterX + _forward.z * toCenterZ;
    if (dot < 0.5) {
      const cross = _forward.x * toCenterZ - _forward.z * toCenterX;
      _qYaw.setFromAxisAngle(_axisY, -Math.sign(cross || 1) * 0.65 * safeDt);
      state.quaternion.premultiply(_qYaw);
      state.assistTimer = 1.5;
      state.assistNotice = 'Returning to Archipelago';
    }
  }

  state.verticalSpeed = (state.position.y - prevY) / safeDt;

  // Ground / Runway touchdown handling across all island runways
  const groundBelow = groundHeightAt(state.position.x, state.position.z);
  const rw = runwaySurfaceAt(state.position.x, state.position.z);
  const minClearanceY = (rw.onRunway ? rw.elevationY : Math.max(0, groundBelow)) + AIRLINER_GEAR_OFFSET_Y;

  if (state.position.y <= minClearanceY) {
    const gentleTouchdown =
      state.gearDown &&
      Math.abs(rollAngle) < 0.25 &&
      pitchAngle > -0.22 &&
      state.verticalSpeed > -12.5 &&
      (rw.onRunway || (Math.abs(state.position.x) < 520 && Math.abs(state.position.z) < 110 && groundBelow > 6));

    if (gentleTouchdown) {
      const tdFpm = Math.round(state.verticalSpeed * 196.85);
      const absFpm = Math.abs(tdFpm);
      const grade =
        absFpm <= 160 ? 'Butter Smooth' : absFpm <= 320 ? 'Smooth Landing' : 'Firm Touchdown';
      const rwLabel = rw.name || 'Harbor Intl';
      state.landingSummary = `${rwLabel} · ${tdFpm} FPM (${grade})`;
      state.lastTouchdown = { runway: rwLabel, fpm: absFpm };
      state.assistNotice = `Touchdown ${tdFpm} FPM · ${grade}`;
      state.assistTimer = 3.4;

      state.position.y = minClearanceY;
      state.onGround = true;
      state.autopilotOn = false;
      state.autothrottleOn = false;
      state.navHold = false;
      state.aprHold = false;
      state.verticalSpeed = 0;
    } else {
      state.position.y = Math.max(minClearanceY + 65, 110);
      _euler.setFromQuaternion(state.quaternion, 'YXZ');
      _euler.x = 0.05;
      _euler.z = 0;
      state.quaternion.setFromEuler(_euler);
      state.speed = Math.max(state.speed, 100);
      state.assistTimer = 2.6;
      state.assistNotice = !state.gearDown && rw.onRunway
        ? 'Altitude Assist · Lower Gear (G) to Land'
        : 'Altitude Assist · Safe Recovery';
    }
  }
}
