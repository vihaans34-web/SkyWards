import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createAirlinerModel, type AirlinerRig } from '../sim/aircraftModel';
import { createCockpitInterior } from '../sim/cockpitModel';
import { buildWorld, groundHeightAt } from '../sim/worldBuilder';
import {
  createInitialFlightState,
  computeIlsDeviation,
  resetFlightState,
  stepFlightPhysics,
} from '../sim/flightPhysics';
import type { FlightAudioEngine } from '../sim/audioEngine';
import {
  AIRLINER_MODELS,
  NAV_WAYPOINTS,
  WEATHER_PRESETS,
  type AirlinerModelId,
  type CameraMode,
  type ControlInputs,
  type FlightMode,
  type FlightTelemetry,
  type LiveryOption,
  type SpawnLocation,
  type TimeOfDay,
  type WeatherPreset,
} from '../types/flight';

// Reusable math objects (zero GC inside render loop)
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _localOffset = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

interface FlightCanvasProps {
  modelId: AirlinerModelId;
  livery: LiveryOption;
  timeOfDay: TimeOfDay;
  weather: WeatherPreset;
  cameraMode: CameraMode;
  flightMode: FlightMode;
  paused: boolean;
  realAircraftPitch: boolean;
  mouseSteer: boolean;
  spawnLocation: SpawnLocation;
  externalThrottle: number | null;
  flapsCycleSignal: number;
  gearToggleSignal: number;
  autopilotToggleSignal: number;
  autothrottleToggleSignal: number;
  navHoldToggleSignal: number;
  aprHoldToggleSignal: number;
  resetSignal: { id: number; spawn: SpawnLocation };
  audioEngine: FlightAudioEngine;
  bestCourseSec: number | null;
  navTargetId: string;
  onTelemetry: (t: FlightTelemetry) => void;
  onThrottleSync: (pct: number) => void;
  onFlapsSync: (stage: 0 | 1 | 2) => void;
  onGearSync: (down: boolean) => void;
  onAutopilotSync: (on: boolean) => void;
  onAutothrottleSync: (on: boolean) => void;
  onNavHoldSync: (on: boolean) => void;
  onAprHoldSync: (on: boolean) => void;
  onLandingLogged: (runway: string, absFpm: number) => void;
  onCycleCamera: () => void;
  onTogglePause: () => void;
  onToggleZen: () => void;
  onToggleMap: () => void;
  onCycleNavTarget: () => void;
  onBestCourse: (sec: number) => void;
}

export const FlightCanvas: React.FC<FlightCanvasProps> = ({
  modelId,
  livery,
  timeOfDay,
  weather,
  cameraMode,
  flightMode,
  paused,
  realAircraftPitch,
  mouseSteer,
  spawnLocation,
  externalThrottle,
  flapsCycleSignal,
  gearToggleSignal,
  autopilotToggleSignal,
  autothrottleToggleSignal,
  navHoldToggleSignal,
  aprHoldToggleSignal,
  resetSignal,
  audioEngine,
  bestCourseSec,
  navTargetId,
  onTelemetry,
  onThrottleSync,
  onFlapsSync,
  onGearSync,
  onAutopilotSync,
  onAutothrottleSync,
  onNavHoldSync,
  onAprHoldSync,
  onLandingLogged,
  onCycleCamera,
  onTogglePause,
  onToggleZen,
  onToggleMap,
  onCycleNavTarget,
  onBestCourse,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    modelId,
    livery,
    timeOfDay,
    weather,
    cameraMode,
    flightMode,
    paused,
    realAircraftPitch,
    mouseSteer,
    spawnLocation,
    bestCourseSec,
    navTargetId,
    onTelemetry,
    onThrottleSync,
    onFlapsSync,
    onGearSync,
    onAutopilotSync,
    onAutothrottleSync,
    onNavHoldSync,
    onAprHoldSync,
    onLandingLogged,
    onCycleCamera,
    onTogglePause,
    onToggleZen,
    onToggleMap,
    onCycleNavTarget,
    onBestCourse,
  });
  propsRef.current = {
    modelId,
    livery,
    timeOfDay,
    weather,
    cameraMode,
    flightMode,
    paused,
    realAircraftPitch,
    mouseSteer,
    spawnLocation,
    bestCourseSec,
    navTargetId,
    onTelemetry,
    onThrottleSync,
    onFlapsSync,
    onGearSync,
    onAutopilotSync,
    onAutothrottleSync,
    onNavHoldSync,
    onAprHoldSync,
    onLandingLogged,
    onCycleCamera,
    onTogglePause,
    onToggleZen,
    onToggleMap,
    onCycleNavTarget,
    onBestCourse,
  };
  const audioEngineRef = useRef(audioEngine);
  audioEngineRef.current = audioEngine;

  const simBridgeRef = useRef<{
    setModel: (m: AirlinerModelId) => void;
    setLivery: (l: LiveryOption) => void;
    setTimeOfDay: (t: TimeOfDay) => void;
    setWeather: (w: WeatherPreset) => void;
    setFlightMode: (m: FlightMode) => void;
    setThrottle: (v: number) => void;
    cycleFlaps: () => void;
    toggleGear: () => void;
    toggleAutopilot: () => void;
    toggleAutothrottle: () => void;
    toggleNavHold: () => void;
    toggleAprHold: () => void;
    resetFlight: (spawn: SpawnLocation) => void;
  } | null>(null);

  useEffect(() => {
    simBridgeRef.current?.setModel(modelId);
  }, [modelId]);

  useEffect(() => {
    simBridgeRef.current?.setLivery(livery);
  }, [livery]);

  useEffect(() => {
    simBridgeRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    simBridgeRef.current?.setWeather(weather);
  }, [weather]);

  useEffect(() => {
    simBridgeRef.current?.setFlightMode(flightMode);
  }, [flightMode]);

  useEffect(() => {
    if (externalThrottle !== null) {
      simBridgeRef.current?.setThrottle(externalThrottle);
    }
  }, [externalThrottle]);

  useEffect(() => {
    if (flapsCycleSignal > 0) {
      simBridgeRef.current?.cycleFlaps();
    }
  }, [flapsCycleSignal]);

  useEffect(() => {
    if (gearToggleSignal > 0) {
      simBridgeRef.current?.toggleGear();
    }
  }, [gearToggleSignal]);

  useEffect(() => {
    if (autopilotToggleSignal > 0) {
      simBridgeRef.current?.toggleAutopilot();
    }
  }, [autopilotToggleSignal]);

  useEffect(() => {
    if (autothrottleToggleSignal > 0) {
      simBridgeRef.current?.toggleAutothrottle();
    }
  }, [autothrottleToggleSignal]);

  useEffect(() => {
    if (navHoldToggleSignal > 0) {
      simBridgeRef.current?.toggleNavHold();
    }
  }, [navHoldToggleSignal]);

  useEffect(() => {
    if (aprHoldToggleSignal > 0) {
      simBridgeRef.current?.toggleAprHold();
    }
  }, [aprHoldToggleSignal]);

  useEffect(() => {
    if (resetSignal.id > 0) {
      simBridgeRef.current?.resetFlight(resetSignal.spawn);
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.25, 16000);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const world = buildWorld(scene, maxAnisotropy, isSoftwareGl);

    let aircraft: AirlinerRig = createAirlinerModel(
      propsRef.current.modelId,
      propsRef.current.livery,
      maxAnisotropy,
      isSoftwareGl
    );
    scene.add(aircraft.root);

    const cockpit = createCockpitInterior(maxAnisotropy);
    cockpit.group.visible = false;
    scene.add(cockpit.group);

    const flightState = createInitialFlightState('airborne');
    aircraft.root.position.copy(flightState.position);
    aircraft.root.quaternion.copy(flightState.quaternion);

    camera.position.set(
      flightState.position.x - 36,
      flightState.position.y + 8,
      flightState.position.z
    );
    camera.lookAt(
      flightState.position.x + 20,
      flightState.position.y - 2,
      flightState.position.z
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let nextRingIdx = 0;
    let courseElapsed = 0;
    let courseStarted = false;
    let courseComplete = false;

    const resetRings = () => {
      nextRingIdx = 0;
      courseElapsed = 0;
      courseStarted = false;
      courseComplete = false;
      world.rings.forEach((r, idx) => {
        r.passed = false;
        r.innerMat.color.setHex(idx === 0 ? 0x38bdf8 : 0xfbbf24);
        r.innerMat.emissive.setHex(idx === 0 ? 0x0284c7 : 0xd97706);
        r.innerMat.emissiveIntensity = idx === 0 ? 0.9 : 0.45;
      });
    };

    world.setRingsVisible(propsRef.current.flightMode === 'rings');

    let orbitYaw = 0.65;
    let orbitPitch = 0.22;
    let pointerDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let cockpitLookYaw = 0;
    let cockpitLookPitch = 0;
    let cockpitLookIdle = 0;
    let mouseSteerX = 0;
    let mouseSteerY = 0;

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }

      if (!e.repeat) {
        if (code === 'KeyC') {
          cockpitLookYaw = 0;
          cockpitLookPitch = 0;
          propsRef.current.onCycleCamera();
        }
        if (code === 'KeyF') {
          flightState.flapStage = ((flightState.flapStage + 1) % 3) as 0 | 1 | 2;
          audioEngineRef.current.playFlapStep();
          propsRef.current.onFlapsSync(flightState.flapStage);
        }
        if (code === 'KeyG') {
          if (!flightState.onGround) {
            flightState.gearDown = !flightState.gearDown;
            audioEngineRef.current.playGearSound(flightState.gearDown);
            propsRef.current.onGearSync(flightState.gearDown);
          }
        }
        if (code === 'KeyP') {
          if (!flightState.onGround) {
            flightState.autopilotOn = !flightState.autopilotOn;
            if (flightState.autopilotOn) {
              flightState.apTargetAlt = flightState.position.y;
            } else {
              flightState.navHold = false;
              flightState.aprHold = false;
              propsRef.current.onNavHoldSync(false);
              propsRef.current.onAprHoldSync(false);
            }
            audioEngineRef.current.playAutopilotTone(flightState.autopilotOn);
            propsRef.current.onAutopilotSync(flightState.autopilotOn);
          }
        }
        if (code === 'KeyV') {
          if (!flightState.onGround) {
            flightState.navHold = !flightState.navHold;
            if (flightState.navHold) {
              flightState.aprHold = false;
              propsRef.current.onAprHoldSync(false);
              if (!flightState.autopilotOn) {
                flightState.autopilotOn = true;
                flightState.apTargetAlt = flightState.position.y;
                propsRef.current.onAutopilotSync(true);
              }
            }
            audioEngineRef.current.playAutopilotTone(flightState.navHold);
            propsRef.current.onNavHoldSync(flightState.navHold);
          }
        }
        if (code === 'KeyL') {
          if (!flightState.onGround) {
            flightState.aprHold = !flightState.aprHold;
            if (flightState.aprHold) {
              flightState.navHold = false;
              propsRef.current.onNavHoldSync(false);
              if (!flightState.autopilotOn) {
                flightState.autopilotOn = true;
                flightState.apTargetAlt = flightState.position.y;
                propsRef.current.onAutopilotSync(true);
              }
            }
            audioEngineRef.current.playAutopilotTone(flightState.aprHold);
            propsRef.current.onAprHoldSync(flightState.aprHold);
          }
        }
        if (code === 'KeyT') {
          if (!flightState.onGround) {
            flightState.autothrottleOn = !flightState.autothrottleOn;
            audioEngineRef.current.playAutopilotTone(flightState.autothrottleOn);
            propsRef.current.onAutothrottleSync(flightState.autothrottleOn);
          }
        }
        if (code === 'BracketLeft' && flightState.autopilotOn) {
          flightState.apTargetAlt = Math.max(40, flightState.apTargetAlt - 76.2);
        }
        if (code === 'BracketRight' && flightState.autopilotOn) {
          flightState.apTargetAlt = Math.min(1300, flightState.apTargetAlt + 76.2);
        }
        if (code === 'KeyM') propsRef.current.onToggleMap();
        if (code === 'KeyN') propsRef.current.onCycleNavTarget();
        if (code === 'KeyH') propsRef.current.onToggleZen();
        if (code === 'Space') propsRef.current.onTogglePause();
        if (code === 'KeyR') {
          resetFlightState(flightState, propsRef.current.spawnLocation);
          resetRings();
          flightTimeSec = 0;
          cockpitLookYaw = 0;
          cockpitLookPitch = 0;
          propsRef.current.onThrottleSync(Math.round(flightState.throttle * 100));
          propsRef.current.onFlapsSync(flightState.flapStage);
          propsRef.current.onGearSync(flightState.gearDown);
          propsRef.current.onAutopilotSync(flightState.autopilotOn);
          propsRef.current.onAutothrottleSync(flightState.autothrottleOn);
          propsRef.current.onNavHoldSync(flightState.navHold);
          propsRef.current.onAprHoldSync(flightState.aprHold);
        }
      }
      keys.add(code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    const onBlur = () => {
      keys.clear();
      pointerDragging = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.target === renderer.domElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (propsRef.current.cameraMode === 'orbit' || propsRef.current.cameraMode === 'cockpit') {
        pointerDragging = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        cockpitLookIdle = 0;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointerDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (propsRef.current.cameraMode === 'orbit') {
          orbitYaw -= dx * 0.006;
          orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.005, -0.35, 1.1);
        } else if (propsRef.current.cameraMode === 'cockpit') {
          cockpitLookYaw = THREE.MathUtils.clamp(cockpitLookYaw - dx * 0.0045, -1.0, 1.0);
          cockpitLookPitch = THREE.MathUtils.clamp(cockpitLookPitch - dy * 0.0038, -0.4, 0.45);
          cockpitLookIdle = 0;
        }
      }
      if (propsRef.current.mouseSteer) {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        mouseSteerX = Math.abs(nx) < 0.08 ? 0 : THREE.MathUtils.clamp(nx, -1, 1);
        mouseSteerY = Math.abs(ny) < 0.08 ? 0 : THREE.MathUtils.clamp(ny, -1, 1);
      } else {
        mouseSteerX = 0;
        mouseSteerY = 0;
      }
    };
    const onPointerUp = () => {
      pointerDragging = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    simBridgeRef.current = {
      setModel(nextModelId) {
        if (aircraft.modelId === nextModelId) return;
        scene.remove(aircraft.root);
        aircraft.dispose();
        aircraft = createAirlinerModel(
          nextModelId,
          propsRef.current.livery,
          maxAnisotropy,
          isSoftwareGl
        );
        aircraft.root.position.copy(flightState.position);
        aircraft.root.quaternion.copy(flightState.quaternion);
        scene.add(aircraft.root);
      },
      setLivery(l) {
        aircraft.setLivery(l);
      },
      setTimeOfDay(t) {
        world.setTimeOfDay(t, scene);
      },
      setWeather(w) {
        world.setWeather(w, scene);
      },
      setFlightMode(m) {
        world.setRingsVisible(m === 'rings');
        if (m === 'rings') resetRings();
      },
      setThrottle(v) {
        flightState.autothrottleOn = false;
        propsRef.current.onAutothrottleSync(false);
        flightState.throttle = THREE.MathUtils.clamp(v / 100, 0, 1);
      },
      cycleFlaps() {
        flightState.flapStage = ((flightState.flapStage + 1) % 3) as 0 | 1 | 2;
        audioEngineRef.current.playFlapStep();
        propsRef.current.onFlapsSync(flightState.flapStage);
      },
      toggleGear() {
        if (!flightState.onGround) {
          flightState.gearDown = !flightState.gearDown;
          audioEngineRef.current.playGearSound(flightState.gearDown);
          propsRef.current.onGearSync(flightState.gearDown);
        }
      },
      toggleAutopilot() {
        if (!flightState.onGround) {
          flightState.autopilotOn = !flightState.autopilotOn;
          if (flightState.autopilotOn) {
            flightState.apTargetAlt = flightState.position.y;
          } else {
            flightState.navHold = false;
            flightState.aprHold = false;
            propsRef.current.onNavHoldSync(false);
            propsRef.current.onAprHoldSync(false);
          }
          audioEngineRef.current.playAutopilotTone(flightState.autopilotOn);
          propsRef.current.onAutopilotSync(flightState.autopilotOn);
        }
      },
      toggleAutothrottle() {
        if (!flightState.onGround) {
          flightState.autothrottleOn = !flightState.autothrottleOn;
          audioEngineRef.current.playAutopilotTone(flightState.autothrottleOn);
          propsRef.current.onAutothrottleSync(flightState.autothrottleOn);
        }
      },
      toggleNavHold() {
        if (!flightState.onGround) {
          flightState.navHold = !flightState.navHold;
          if (flightState.navHold) {
            flightState.aprHold = false;
            propsRef.current.onAprHoldSync(false);
            if (!flightState.autopilotOn) {
              flightState.autopilotOn = true;
              flightState.apTargetAlt = flightState.position.y;
              propsRef.current.onAutopilotSync(true);
            }
          }
          audioEngineRef.current.playAutopilotTone(flightState.navHold);
          propsRef.current.onNavHoldSync(flightState.navHold);
        }
      },
      toggleAprHold() {
        if (!flightState.onGround) {
          flightState.aprHold = !flightState.aprHold;
          if (flightState.aprHold) {
            flightState.navHold = false;
            propsRef.current.onNavHoldSync(false);
            if (!flightState.autopilotOn) {
              flightState.autopilotOn = true;
              flightState.apTargetAlt = flightState.position.y;
              propsRef.current.onAutopilotSync(true);
            }
          }
          audioEngineRef.current.playAutopilotTone(flightState.aprHold);
          propsRef.current.onAprHoldSync(flightState.aprHold);
        }
      },
      resetFlight(spawn) {
        resetFlightState(flightState, spawn);
        resetRings();
        flightTimeSec = 0;
        cockpitLookYaw = 0;
        cockpitLookPitch = 0;
        propsRef.current.onThrottleSync(Math.round(flightState.throttle * 100));
        propsRef.current.onFlapsSync(flightState.flapStage);
        propsRef.current.onGearSync(flightState.gearDown);
        propsRef.current.onAutopilotSync(flightState.autopilotOn);
        propsRef.current.onAutothrottleSync(flightState.autothrottleOn);
        propsRef.current.onNavHoldSync(flightState.navHold);
        propsRef.current.onAprHoldSync(flightState.aprHold);
      },
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudTimer = 0;
    let flightTimeSec = 0;
    let contrailTimer = 0;
    let flareChimePlayed = false;
    let rotateCuePlayed = false;
    let lastThrottleReported = Math.round(flightState.throttle * 100);
    let lastApReported = flightState.autopilotOn;
    let lastAtReported = flightState.autothrottleOn;
    let lastNavReported = flightState.navHold;
    let lastAprReported = flightState.aprHold;

    let latestTelemetry: FlightTelemetry = {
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
      weather: propsRef.current.weather,
      windSpeedKts: WEATHER_PRESETS[propsRef.current.weather].windSpeedKts,
      windFromDeg: WEATHER_PRESETS[propsRef.current.weather].windFromDeg,
      ilsLocalizer: null,
      ilsGlideslope: null,
      ilsRunwayName: null,
      navTargetId: NAV_WAYPOINTS[0].id,
      navTargetName: NAV_WAYPOINTS[0].shortName,
      navDistNm: 0.4,
      navBearingDeg: 90,
      planeX: flightState.position.x,
      planeZ: flightState.position.z,
      aiX: 0,
      aiZ: 0,
      ringsPassed: 0,
      totalRings: world.rings.length,
      courseElapsedSec: 0,
      courseComplete: false,
      bestCourseSec: propsRef.current.bestCourseSec,
    };

    const inputs: ControlInputs = {
      pitch: 0,
      roll: 0,
      yaw: 0,
      throttleDelta: 0,
      braking: false,
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt || 0.016, 0.05);
      const elapsed = clock.getElapsedTime();

      if (!propsRef.current.paused) {
        const stickY =
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) +
          (propsRef.current.mouseSteer ? mouseSteerY : 0);

        inputs.pitch = THREE.MathUtils.clamp(
          propsRef.current.realAircraftPitch ? stickY : -stickY,
          -1,
          1
        );

        inputs.roll = THREE.MathUtils.clamp(
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
            (propsRef.current.mouseSteer ? mouseSteerX : 0),
          -1,
          1
        );

        inputs.yaw =
          (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);

        inputs.throttleDelta =
          (keys.has('ShiftLeft') ||
          keys.has('ShiftRight') ||
          keys.has('Equal') ||
          keys.has('PageUp')
            ? 1
            : 0) -
          (keys.has('ControlLeft') ||
          keys.has('ControlRight') ||
          keys.has('Minus') ||
          keys.has('PageDown')
            ? 1
            : 0);

        inputs.braking = keys.has('KeyB');

        const activeNavWp =
          NAV_WAYPOINTS.find((w) => w.id === propsRef.current.navTargetId) ??
          NAV_WAYPOINTS[0];
        const liveNavBearing =
          ((THREE.MathUtils.radToDeg(
            Math.atan2(
              activeNavWp.x - flightState.position.x,
              -(activeNavWp.z - flightState.position.z)
            )
          ) %
            360) +
            360) %
          360;

        const wasOnGround = flightState.onGround;
        stepFlightPhysics(
          flightState,
          inputs,
          propsRef.current.modelId,
          propsRef.current.weather,
          elapsed,
          dt,
          liveNavBearing
        );

        if (flightState.autopilotOn !== lastApReported) {
          lastApReported = flightState.autopilotOn;
          propsRef.current.onAutopilotSync(flightState.autopilotOn);
        }
        if (flightState.autothrottleOn !== lastAtReported) {
          lastAtReported = flightState.autothrottleOn;
          propsRef.current.onAutothrottleSync(flightState.autothrottleOn);
        }
        if (flightState.navHold !== lastNavReported) {
          lastNavReported = flightState.navHold;
          propsRef.current.onNavHoldSync(flightState.navHold);
        }
        if (flightState.aprHold !== lastAprReported) {
          lastAprReported = flightState.aprHold;
          propsRef.current.onAprHoldSync(flightState.aprHold);
        }
        flightTimeSec += dt;

        // Touchdown tire-smoke burst + audio thump + logbook update when landing on runway
        if (!wasOnGround && flightState.onGround) {
          audioEngineRef.current.playTouchdown();
          if (flightState.lastTouchdown) {
            propsRef.current.onLandingLogged(
              flightState.lastTouchdown.runway,
              flightState.lastTouchdown.fpm
            );
          }
          for (let s = -1; s <= 1; s += 2) {
            world.emitTrailPuff(
              flightState.position.x + s * 1.4,
              flightState.position.y - 2.3,
              flightState.position.z + s * 1.4,
              1.1,
              1.1
            );
          }
        }

        // High-speed wingtip condensation trails
        if (!flightState.onGround && flightState.speed > 112) {
          contrailTimer += dt;
          if (contrailTimer >= 0.075) {
            contrailTimer = 0;
            const span =
              propsRef.current.modelId === 'b747'
                ? 13.5
                : propsRef.current.modelId === 'b787'
                ? 12.0
                : 9.6;
            _rightVec.set(1, 0, 0).applyQuaternion(flightState.quaternion);
            _forwardVec.set(0, 0, -1).applyQuaternion(flightState.quaternion);
            world.emitTrailPuff(
              flightState.position.x + _rightVec.x * span - _forwardVec.x * 4,
              flightState.position.y + _rightVec.y * span - _forwardVec.y * 4,
              flightState.position.z + _rightVec.z * span - _forwardVec.z * 4,
              0.42,
              1.5
            );
            world.emitTrailPuff(
              flightState.position.x - _rightVec.x * span - _forwardVec.x * 4,
              flightState.position.y - _rightVec.y * span - _forwardVec.y * 4,
              flightState.position.z - _rightVec.z * span - _forwardVec.z * 4,
              0.42,
              1.5
            );
          }
        }

        const reverseThrust =
          flightState.onGround && inputs.braking && flightState.speed > 4;
        _euler.setFromQuaternion(flightState.quaternion, 'YXZ');
        const wingLoad = flightState.onGround
          ? 0.05
          : THREE.MathUtils.clamp(
              0.45 +
                (flightState.speed / 160) * 0.45 +
                inputs.pitch * 0.35 +
                Math.abs(_euler.z) * 0.2,
              0.1,
              1.3
            );

        aircraft.root.position.copy(flightState.position);
        aircraft.root.quaternion.copy(flightState.quaternion);
        aircraft.updateControls(
          dt,
          flightState.n1,
          inputs.pitch,
          inputs.roll,
          inputs.yaw,
          flightState.flapStage,
          flightState.gearDown,
          inputs.braking,
          wingLoad,
          reverseThrust
        );

        const groundY = groundHeightAt(flightState.position.x, flightState.position.z);
        world.updateWorld(elapsed, dt, flightState.position, groundY);
        audioEngineRef.current.update(
          flightState.n1,
          flightState.speed,
          reverseThrust
        );

        if (propsRef.current.flightMode === 'rings' && !courseComplete) {
          if (courseStarted || nextRingIdx > 0) {
            courseElapsed += dt;
          }
          const targetRing = world.rings[nextRingIdx];
          if (targetRing) {
            const dist = flightState.position.distanceTo(targetRing.position);
            if (dist <= targetRing.radius + 8) {
              targetRing.passed = true;
              targetRing.innerMat.color.setHex(0x10b981);
              targetRing.innerMat.emissive.setHex(0x059669);
              targetRing.innerMat.emissiveIntensity = 0.5;
              courseStarted = true;
              nextRingIdx += 1;

              if (nextRingIdx >= world.rings.length) {
                courseComplete = true;
                audioEngineRef.current.playRingChime(true);
                const prevBest = propsRef.current.bestCourseSec;
                if (prevBest === null || courseElapsed < prevBest) {
                  propsRef.current.onBestCourse(courseElapsed);
                }
              } else {
                audioEngineRef.current.playRingChime(false);
                const upcoming = world.rings[nextRingIdx];
                upcoming.innerMat.color.setHex(0x38bdf8);
                upcoming.innerMat.emissive.setHex(0x0284c7);
                upcoming.innerMat.emissiveIntensity = 0.95;
              }
            }
          }
        }
      }

      // Camera Choreography scaled for Boeing Airliners & Literal Flight Deck
      const mode = propsRef.current.cameraMode;
      const curModel = propsRef.current.modelId;
      const camDamp = 1 - Math.exp(-6.5 * dt);

      const isLiteralCockpit = mode === 'cockpit';
      aircraft.root.visible = !isLiteralCockpit;
      cockpit.group.visible = isLiteralCockpit;

      if (isLiteralCockpit) {
        if (!pointerDragging && (Math.abs(cockpitLookYaw) > 0.002 || Math.abs(cockpitLookPitch) > 0.002)) {
          cockpitLookIdle += dt;
          if (cockpitLookIdle > 1.3) {
            const recenterK = 1 - Math.exp(-3.5 * dt);
            cockpitLookYaw = THREE.MathUtils.lerp(cockpitLookYaw, 0, recenterK);
            cockpitLookPitch = THREE.MathUtils.lerp(cockpitLookPitch, 0, recenterK);
          }
        }

        cockpit.group.position.copy(flightState.position);
        cockpit.group.quaternion.copy(flightState.quaternion);
        cockpit.update(
          dt,
          inputs.pitch,
          inputs.roll,
          flightState.throttle,
          flightState.flapStage,
          flightState.gearDown,
          inputs.braking,
          latestTelemetry,
          curModel
        );

        _localOffset.copy(cockpit.eyeLocalPos).applyQuaternion(flightState.quaternion);
        _camTargetPos.copy(flightState.position).add(_localOffset);
        camera.position.copy(_camTargetPos);

        // Apply Captain head-look rotation in local cockpit coordinates
        const lookDist = 28;
        _localOffset
          .set(
            cockpit.eyeLocalPos.x - Math.sin(cockpitLookYaw) * lookDist,
            cockpit.eyeLocalPos.y - 0.18 + Math.sin(cockpitLookPitch) * lookDist,
            cockpit.eyeLocalPos.z - Math.cos(cockpitLookYaw) * lookDist
          )
          .applyQuaternion(flightState.quaternion);
        _camLookAt.copy(flightState.position).add(_localOffset);
        camera.up.set(0, 1, 0).applyQuaternion(flightState.quaternion);
        camera.lookAt(_camLookAt);

        if (Math.abs(camera.fov - 72) > 0.1) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, 72, camDamp);
          camera.updateProjectionMatrix();
        }
      } else if (mode === 'chase') {
        const chaseBack = curModel === 'b747' ? 40 : curModel === 'b787' ? 35 : 30;
        const chaseUp = curModel === 'b747' ? 9.5 : 8.0;
        _localOffset.set(0, chaseUp, chaseBack).applyQuaternion(flightState.quaternion);
        _camTargetPos.copy(flightState.position).add(_localOffset);

        const camGround = groundHeightAt(_camTargetPos.x, _camTargetPos.z);
        _camTargetPos.y = Math.max(_camTargetPos.y, Math.max(0, camGround) + 3.2);

        camera.position.lerp(_camTargetPos, camDamp);

        _forwardVec.set(0, 0, -1).applyQuaternion(flightState.quaternion);
        _camLookAt.copy(flightState.position).addScaledVector(_forwardVec, 24);
        _camLookAt.y -= 1.6;
        camera.lookAt(_camLookAt);

        const targetFov =
          56 + THREE.MathUtils.clamp((flightState.speed - 90) * 0.14, 0, 12);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, camDamp);
          camera.updateProjectionMatrix();
        }
      } else if (mode === 'nose') {
        const eyeY = curModel === 'b747' ? 1.8 : 1.05;
        const eyeZ = curModel === 'b747' ? -13.6 : curModel === 'b787' ? -12.2 : -9.8;
        _localOffset.set(0, eyeY, eyeZ).applyQuaternion(flightState.quaternion);
        _camTargetPos.copy(flightState.position).add(_localOffset);
        camera.position.copy(_camTargetPos);

        _localOffset.set(0, eyeY - 0.5, eyeZ - 42).applyQuaternion(flightState.quaternion);
        _camLookAt.copy(flightState.position).add(_localOffset);
        camera.up.set(0, 1, 0).applyQuaternion(flightState.quaternion);
        camera.lookAt(_camLookAt);

        if (Math.abs(camera.fov - 66) > 0.1) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, 66, camDamp);
          camera.updateProjectionMatrix();
        }
      } else if (mode === 'wing') {
        const wingCamX = curModel === 'b747' ? 2.1 : curModel === 'b787' ? 1.85 : 1.48;
        const wingCamY = curModel === 'b747' ? 1.05 : 0.85;
        const wingCamZ = curModel === 'b747' ? 1.4 : curModel === 'b787' ? 2.0 : 2.5;
        _localOffset.set(wingCamX, wingCamY, wingCamZ).applyQuaternion(flightState.quaternion);
        _camTargetPos.copy(flightState.position).add(_localOffset);
        camera.position.copy(_camTargetPos);

        _localOffset
          .set(wingCamX + 11.5, -0.35, wingCamZ - 2.4)
          .applyQuaternion(flightState.quaternion);
        _camLookAt.copy(flightState.position).add(_localOffset);
        camera.up.set(0, 1, 0).applyQuaternion(flightState.quaternion);
        camera.lookAt(_camLookAt);

        if (Math.abs(camera.fov - 64) > 0.1) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, 64, camDamp);
          camera.updateProjectionMatrix();
        }
      } else {
        if (!pointerDragging) {
          orbitYaw += dt * 0.14;
        }
        const radius = curModel === 'b747' ? 42 : 34;
        _camTargetPos.set(
          flightState.position.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * radius,
          flightState.position.y + Math.sin(orbitPitch) * radius + 3.5,
          flightState.position.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * radius
        );
        camera.position.lerp(_camTargetPos, camDamp);
        camera.up.set(0, 1, 0);
        camera.lookAt(flightState.position.x, flightState.position.y - 1.2, flightState.position.z);
      }

      if (mode !== 'cockpit' && mode !== 'nose' && mode !== 'wing') {
        camera.up.set(0, 1, 0);
      }

      renderer.render(scene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.065) {
        hudTimer = 0;
        const pct = Math.round(flightState.throttle * 100);
        if (pct !== lastThrottleReported) {
          lastThrottleReported = pct;
          propsRef.current.onThrottleSync(pct);
        }

        _euler.setFromQuaternion(flightState.quaternion, 'YXZ');
        _forwardVec.set(0, 0, -1).applyQuaternion(flightState.quaternion);
        const hdgRad = Math.atan2(_forwardVec.x, -_forwardVec.z);
        const headingDeg = ((THREE.MathUtils.radToDeg(hdgRad) % 360) + 360) % 360;
        const gBelow = Math.max(0, groundHeightAt(flightState.position.x, flightState.position.z));

        const ils = computeIlsDeviation(flightState.position);
        const wx = WEATHER_PRESETS[propsRef.current.weather];
        const navWp =
          NAV_WAYPOINTS.find((w) => w.id === propsRef.current.navTargetId) ??
          NAV_WAYPOINTS[0];
        const navDx = navWp.x - flightState.position.x;
        const navDz = navWp.z - flightState.position.z;
        const navDistNm = Math.hypot(navDx, navDz) / 1852;
        const navBearingDeg = Math.round(
          ((THREE.MathUtils.radToDeg(Math.atan2(navDx, -navDz)) % 360) + 360) %
            360
        );
        const reverseThrustNow =
          flightState.onGround && inputs.braking && flightState.speed > 4;
        const aglFt = Math.max(
          0,
          Math.round((flightState.position.y - gBelow - 2.65) * 3.28084)
        );
        if (aglFt > 115 || flightState.onGround) {
          flareChimePlayed = false;
        }
        let approachCallout: string | null = null;
        if (!flightState.onGround && flightState.gearDown && flightState.verticalSpeed < -0.5) {
          if (aglFt <= 65 && aglFt >= 8) {
            approachCallout = '50 FT · FLARE';
            if (!flareChimePlayed) {
              flareChimePlayed = true;
              audioEngineRef.current.playFlareCue();
            }
          } else if (aglFt <= 125) {
            approachCallout = '100 FT';
          } else if (aglFt <= 220) {
            approachCallout = '200 FT';
          } else if (aglFt <= 525 && aglFt >= 455) {
            approachCallout = '500 FT';
          }
        }

        const airspeedKts = Math.round(flightState.speed * 1.94384);
        if (airspeedKts < 65) {
          rotateCuePlayed = false;
        }
        let takeoffCallout: string | null = null;
        if (flightState.onGround && !inputs.braking && flightState.throttle > 0.5) {
          if (airspeedKts >= 122) {
            takeoffCallout = 'ROTATE · PULL S / ↓';
            if (!rotateCuePlayed) {
              rotateCuePlayed = true;
              audioEngineRef.current.playRotateCue();
            }
          } else if (airspeedKts >= 78 && airspeedKts <= 96) {
            takeoffCallout = '80 KTS';
          }
        } else if (
          !flightState.onGround &&
          flightState.gearDown &&
          aglFt >= 25 &&
          aglFt <= 130 &&
          flightState.verticalSpeed > 2.5
        ) {
          takeoffCallout = 'POSITIVE RATE · GEAR UP (G)';
        }

        const modelSpec = AIRLINER_MODELS.find((m) => m.id === propsRef.current.modelId);
        const atTargetKts =
          flightState.flapStage === 2
            ? 142
            : flightState.flapStage === 1
            ? 172
            : modelSpec?.cruiseKts ?? 265;

        latestTelemetry = {
          airspeedKts,
          altitudeFt: Math.round(flightState.position.y * 3.28084),
          aglFt,
          headingDeg: Math.round(headingDeg),
          verticalSpeedFpm: Math.round(flightState.verticalSpeed * 196.85),
          pitchDeg: Math.round(THREE.MathUtils.radToDeg(_euler.x)),
          rollDeg: Math.round(THREE.MathUtils.radToDeg(_euler.z)),
          throttlePct: pct,
          n1Pct: Math.round(flightState.n1 * 100),
          flapStage: flightState.flapStage,
          gearDown: flightState.gearDown,
          autopilotOn: flightState.autopilotOn,
          autothrottleOn: flightState.autothrottleOn,
          atTargetKts,
          navHold: flightState.navHold,
          aprHold: flightState.aprHold,
          apTargetAltFt: Math.round(flightState.apTargetAlt * 3.28084),
          fdPitchDeg: flightState.fdPitchDeg,
          fdRollDeg: flightState.fdRollDeg,
          flightTimeSec,
          braking: inputs.braking,
          reverseThrust: reverseThrustNow,
          onGround: flightState.onGround,
          stallWarning: flightState.stallWarning,
          assistNotice: flightState.assistNotice,
          takeoffCallout,
          approachCallout,
          landingSummary: flightState.landingSummary,
          weather: propsRef.current.weather,
          windSpeedKts: wx.windSpeedKts,
          windFromDeg: wx.windFromDeg,
          ilsLocalizer: ils.localizer,
          ilsGlideslope: ils.glideslope,
          ilsRunwayName: ils.runwayName,
          navTargetId: navWp.id,
          navTargetName: navWp.shortName,
          navDistNm,
          navBearingDeg,
          planeX: flightState.position.x,
          planeZ: flightState.position.z,
          aiX: world.aiPosition.x,
          aiZ: world.aiPosition.z,
          ringsPassed: nextRingIdx,
          totalRings: world.rings.length,
          courseElapsedSec: courseElapsed,
          courseComplete,
          bestCourseSec: propsRef.current.bestCourseSec,
        };
        propsRef.current.onTelemetry(latestTelemetry);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      aircraft.dispose();
      cockpit.dispose();
      world.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B111A] text-slate-100 p-6 text-center">
          <h2 className="font-display text-2xl font-semibold mb-2">
            Graphics Context Paused
          </h2>
          <p className="text-sm text-slate-400 max-w-md mb-4">
            Your browser temporarily paused WebGL rendering. Reload the page to restore the 3D flight viewport.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-sm font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 transition-colors"
          >
            Reload Simulator
          </button>
        </div>
      )}
    </div>
  );
};
