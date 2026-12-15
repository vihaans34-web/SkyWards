import * as THREE from 'three';
import { createAirlinerModel, type AirlinerRig } from './aircraftModel';
import {
  createContactShadowTexture,
  createGrassDetailTexture,
  createRunwayTexture,
  createWindsockTexture,
} from './textures';
import { LIVERIES, WEATHER_PRESETS, type TimeOfDay, type WeatherPreset } from '../types/flight';

export interface RunwayDef {
  name: string;
  cx: number;
  cz: number;
  length: number;
  width: number;
  elevationY: number;
  labelStart: string;
  labelEnd: string;
}

export const RUNWAYS: RunwayDef[] = [
  {
    name: 'Harbor Intl 09L/27R',
    cx: 0,
    cz: -26,
    length: 940,
    width: 38,
    elevationY: 8.18,
    labelStart: '09L',
    labelEnd: '27R',
  },
  {
    name: 'Harbor Intl 09R/27L',
    cx: 0,
    cz: 30,
    length: 940,
    width: 38,
    elevationY: 8.18,
    labelStart: '09R',
    labelEnd: '27L',
  },
  {
    name: 'Emerald Cove 08/26',
    cx: -1080,
    cz: 820,
    length: 660,
    width: 34,
    elevationY: 12.18,
    labelStart: '08',
    labelEnd: '26',
  },
  {
    name: 'Sunset Ridge 10/28',
    cx: 1120,
    cz: 920,
    length: 660,
    width: 34,
    elevationY: 14.18,
    labelStart: '10',
    labelEnd: '28',
  },
];

export interface SkyRing {
  id: number;
  position: THREE.Vector3;
  radius: number;
  passed: boolean;
  mesh: THREE.Mesh;
  innerMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
}

export interface WorldObjects {
  group: THREE.Group;
  oceanMat: THREE.MeshStandardMaterial;
  skyMat: THREE.ShaderMaterial;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  windsock: THREE.Mesh;
  balloons: Array<{
    group: THREE.Group;
    basePos: THREE.Vector3;
    phase: number;
    driftRadius: number;
  }>;
  rings: SkyRing[];
  ringsGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  runwayLightMat: THREE.MeshStandardMaterial;
  approachLightMat: THREE.MeshStandardMaterial;
  lighthouseGlowMat: THREE.MeshStandardMaterial;
  aiPosition: THREE.Vector3;
  emitTrailPuff: (x: number, y: number, z: number, startScale?: number, lifeSec?: number) => void;
  setTimeOfDay: (tod: TimeOfDay, scene: THREE.Scene) => void;
  setWeather: (weather: WeatherPreset, scene: THREE.Scene) => void;
  setRingsVisible: (visible: boolean) => void;
  updateWorld: (elapsed: number, dt: number, planePos: THREE.Vector3, groundY: number) => void;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic terrain elevation function for the coastal archipelago.
 * Flattens plateaus beneath all four commercial runways so nothing ever clips.
 */
export function groundHeightAt(x: number, z: number): number {
  // 1. Main Harbor International Airport Island centered at (0, 0)
  const mainDist = Math.hypot(x * 0.72, z * 0.95);
  let mainH = -6;
  if (mainDist < 980) {
    const radial = 1 - smoothstep(490, 960, mainDist);
    const rolling =
      14 +
      Math.sin(x * 0.008) * Math.cos(z * 0.01) * 18 +
      Math.sin(x * 0.018 + 1.2) * Math.sin(z * 0.015) * 9 +
      Math.max(0, -z - 190) * 0.08;
    mainH = radial * rolling - (1 - radial) * 4;
  }

  // Flatten dual-runway international airport plateau
  const padX = 1 - smoothstep(510, 620, Math.abs(x));
  const padZ = 1 - smoothstep(135, 225, Math.abs(z));
  mainH = THREE.MathUtils.lerp(mainH, 8.0, padX * padZ);

  // 2. Lighthouse Island at (1250, -880)
  const lhDist = Math.hypot(x - 1250, z + 880);
  let lhH = -6;
  if (lhDist < 400) {
    const r = 1 - smoothstep(70, 390, lhDist);
    lhH = r * (38 + Math.sin(x * 0.018) * Math.cos(z * 0.018) * 9) - (1 - r) * 4;
  }

  // 3. Emerald Cove Island at (-1080, 820) + Runway 08/26 Plateau
  const ecDist = Math.hypot((x + 1080) * 0.72, z - 820);
  let ecH = -6;
  if (ecDist < 580) {
    const r = 1 - smoothstep(220, 560, ecDist);
    ecH =
      r * (46 + Math.sin(x * 0.013) * 14 + Math.cos(z * 0.015) * 12) -
      (1 - r) * 4;
  }
  const ecPadX = 1 - smoothstep(355, 440, Math.abs(x + 1080));
  const ecPadZ = 1 - smoothstep(55, 115, Math.abs(z - 820));
  ecH = THREE.MathUtils.lerp(ecH, 12.0, ecPadX * ecPadZ);

  // 4. Sunset Ridge Island at (1120, 920) + Runway 10/28 Plateau
  const srDist = Math.hypot((x - 1120) * 0.72, z - 920);
  let srH = -6;
  if (srDist < 560) {
    const r = 1 - smoothstep(210, 540, srDist);
    srH = r * (50 + Math.cos(x * 0.014 + z * 0.01) * 15) - (1 - r) * 4;
  }
  const srPadX = 1 - smoothstep(355, 440, Math.abs(x - 1120));
  const srPadZ = 1 - smoothstep(55, 115, Math.abs(z - 920));
  srH = THREE.MathUtils.lerp(srH, 14.0, srPadX * srPadZ);

  return Math.max(mainH, lhH, ecH, srH);
}

export function runwaySurfaceAt(
  x: number,
  z: number
): { onRunway: boolean; elevationY: number; name: string } {
  for (const rw of RUNWAYS) {
    if (
      Math.abs(x - rw.cx) <= rw.length * 0.5 + 10 &&
      Math.abs(z - rw.cz) <= rw.width * 0.5 + 6
    ) {
      return { onRunway: true, elevationY: rw.elevationY, name: rw.name };
    }
  }
  return { onRunway: false, elevationY: 0, name: '' };
}

export function isOnRunway(x: number, z: number): boolean {
  return runwaySurfaceAt(x, z).onRunway;
}

export const RING_WAYPOINTS: Array<[number, number, number]> = [
  [-640, 185, 0],
  [-120, 175, -180],
  [520, 200, -420],
  [1050, 195, -660],
  [1320, 225, -180],
  [1080, 210, 480],
  [460, 180, 520],
  [-80, 160, 200],
];

const TIME_PRESETS: Record<
  TimeOfDay,
  {
    zenith: number;
    horizon: number;
    fog: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    oceanColor: number;
    beaconEmissive: number;
  }
> = {
  morning: {
    zenith: 0x2563eb,
    horizon: 0xbae6fd,
    fog: 0xbde4fa,
    sunColor: 0xfffbeb,
    sunIntensity: 1.85,
    sunPos: [480, 620, 320],
    hemiSky: 0x93c5fd,
    hemiGround: 0x3b4d3b,
    hemiIntensity: 0.72,
    oceanColor: 0x0e6b9c,
    beaconEmissive: 0.65,
  },
  golden: {
    zenith: 0x1e3a8a,
    horizon: 0xfdba74,
    fog: 0xf5b982,
    sunColor: 0xffb36b,
    sunIntensity: 2.05,
    sunPos: [-680, 210, 380],
    hemiSky: 0xfde68a,
    hemiGround: 0x47362b,
    hemiIntensity: 0.65,
    oceanColor: 0x0f4c75,
    beaconEmissive: 1.3,
  },
  twilight: {
    zenith: 0x0f172a,
    horizon: 0x6366f1,
    fog: 0x312e59,
    sunColor: 0xc4b5fd,
    sunIntensity: 1.05,
    sunPos: [-520, 180, -420],
    hemiSky: 0x6366f1,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.55,
    oceanColor: 0x0b2545,
    beaconEmissive: 2.4,
  },
};

export function buildWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): WorldObjects {
  const group = new THREE.Group();
  scene.add(group);

  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Gradient Sky Dome
  const skyGeo = new THREE.SphereGeometry(12000, 32, 20);
  disposables.push(skyGeo);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(TIME_PRESETS.morning.zenith) },
      uHorizon: { value: new THREE.Color(TIME_PRESETS.morning.horizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = pow(clamp(h, 0.0, 1.0), 0.55);
        vec3 col = mix(uHorizon, uZenith, t);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposables.push(skyMat);
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Three-Point Warm/Cool Lighting Rig
  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
  sunLight.position.set(480, 620, 320);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 50;
  sunLight.shadow.camera.far = 1800;
  const d = 190;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x3b4d3b, 0.72);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
  rimLight.position.set(-320, 180, -360);
  scene.add(rimLight);

  // 3. Shimmering Ocean Surface
  const oceanGeo = new THREE.PlaneGeometry(24000, 24000, 96, 96);
  oceanGeo.rotateX(-Math.PI / 2);
  disposables.push(oceanGeo);

  const oceanMat = new THREE.MeshStandardMaterial({
    color: TIME_PRESETS.morning.oceanColor,
    roughness: 0.18,
    metalness: 0.62,
  });
  const oceanUniforms = { uTime: { value: 0 } };
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(transformed.x * 0.016 + uTime * 1.1) * 0.35 + cos(transformed.z * 0.02 + uTime * 0.85) * 0.3;`
      );
  };
  disposables.push(oceanMat);
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // 4. Archipelago Terrain Mesh
  const terrainSize = 4800;
  const segments = 210;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cSand = new THREE.Color(0xe7d2a8);
  const cGrass = new THREE.Color(0x4d7c4f);
  const cMeadow = new THREE.Color(0x638c54);
  const cRock = new THREE.Color(0x64748b);
  const cAirfield = new THREE.Color(0x526b4b);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = groundHeightAt(x, z);
    posAttr.setY(i, h);

    if (h < 2.2) {
      tmpColor.copy(cSand);
    } else if (
      (Math.abs(x) < 550 && Math.abs(z) < 150) ||
      (Math.abs(x + 1080) < 380 && Math.abs(z - 820) < 65) ||
      (Math.abs(x - 1120) < 380 && Math.abs(z - 920) < 65)
    ) {
      tmpColor.copy(cAirfield);
    } else if (h < 28) {
      const t = smoothstep(2.2, 24, h);
      tmpColor.copy(cGrass).lerp(cMeadow, t);
    } else {
      const t = smoothstep(28, 55, h);
      tmpColor.copy(cMeadow).lerp(cRock, t);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  disposables.push(terrainGeo);

  const grassTex = createGrassDetailTexture(maxAnisotropy);
  disposables.push(grassTex);
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: grassTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  disposables.push(terrainMat);
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 5. Four Paved Commercial & Island Runways + Edge & Approach Lights
  const runwayLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const approachLightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x2c3340,
    roughness: 0.82,
    metalness: 0.06,
  });
  disposables.push(runwayLightMat, approachLightMat, asphaltMat);

  const edgePositions: Array<[number, number, number]> = [];
  const alsPositions: Array<[number, number, number]> = [];
  const thresholdGreenPositions: Array<[number, number, number]> = [];
  const endRedPositions: Array<[number, number, number]> = [];
  const taxiBluePositions: Array<[number, number, number]> = [];

  RUNWAYS.forEach((rw) => {
    const rwTex = createRunwayTexture(maxAnisotropy, rw.labelStart, rw.labelEnd);
    disposables.push(rwTex);

    // Raised concrete/asphalt runway foundation pad so terrain never clips
    const baseGeo = new THREE.BoxGeometry(rw.length + 12, 0.34, rw.width + 6);
    disposables.push(baseGeo);
    const baseMesh = new THREE.Mesh(baseGeo, asphaltMat);
    baseMesh.position.set(rw.cx, rw.elevationY - 0.19, rw.cz);
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    const surfaceGeo = new THREE.PlaneGeometry(rw.width, rw.length);
    surfaceGeo.rotateX(-Math.PI / 2);
    surfaceGeo.rotateY(Math.PI / 2);
    disposables.push(surfaceGeo);

    const surfaceMat = new THREE.MeshStandardMaterial({
      map: rwTex,
      roughness: 0.76,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    disposables.push(surfaceMat);

    const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
    surfaceMesh.position.set(rw.cx, rw.elevationY, rw.cz);
    surfaceMesh.receiveShadow = true;
    group.add(surfaceMesh);

    // Runway edge lights along both sides
    const halfL = rw.length * 0.5 - 10;
    const halfW = rw.width * 0.5 + 2.2;
    for (let dx = -halfL; dx <= halfL; dx += 32) {
      edgePositions.push([rw.cx + dx, rw.elevationY + 0.25, rw.cz - halfW]);
      edgePositions.push([rw.cx + dx, rw.elevationY + 0.25, rw.cz + halfW]);
    }

    // Green threshold bar & Red departure-end bar
    for (let k = -2; k <= 2; k++) {
      const tz = rw.cz + k * (rw.width * 0.22);
      thresholdGreenPositions.push([rw.cx - rw.length * 0.5 + 2, rw.elevationY + 0.26, tz]);
      endRedPositions.push([rw.cx + rw.length * 0.5 - 2, rw.elevationY + 0.26, tz]);
    }

    // Approach Lighting System (ALS) lead-in bars extending past both ends
    for (let step = 1; step <= 5; step++) {
      const distOut = rw.length * 0.5 + step * 24;
      [-4, 0, 4].forEach((dz) => {
        alsPositions.push([rw.cx - distOut, rw.elevationY + 0.4, rw.cz + dz]);
        alsPositions.push([rw.cx + distOut, rw.elevationY + 0.4, rw.cz + dz]);
      });
    }
  });

  // Blue taxiway edge lights along Harbor Intl main taxiway
  for (let tx = -420; tx <= 420; tx += 35) {
    taxiBluePositions.push([tx, 8.24, -54.5]);
    taxiBluePositions.push([tx, 8.24, -73.5]);
  }

  // Main Airport Taxiways & Terminal Apron (connecting 09L/27R and 09R/27L)
  const mainTaxiGeo = new THREE.BoxGeometry(900, 0.2, 18);
  disposables.push(mainTaxiGeo);
  const mainTaxiMesh = new THREE.Mesh(mainTaxiGeo, asphaltMat);
  mainTaxiMesh.position.set(0, 8.06, -64);
  mainTaxiMesh.receiveShadow = true;
  group.add(mainTaxiMesh);

  // Three cross-taxiways linking 09R (+30), 09L (-26), and Main Taxiway (-64)
  const crossGeo = new THREE.BoxGeometry(16, 0.2, 108);
  disposables.push(crossGeo);
  [-380, 0, 380].forEach((cx) => {
    const cross = new THREE.Mesh(crossGeo, asphaltMat);
    cross.position.set(cx, 8.05, -14);
    cross.receiveShadow = true;
    group.add(cross);
  });

  const apronGeo = new THREE.BoxGeometry(280, 0.22, 60);
  disposables.push(apronGeo);
  const apronMesh = new THREE.Mesh(apronGeo, asphaltMat);
  apronMesh.position.set(-40, 8.06, -96);
  apronMesh.receiveShadow = true;
  group.add(apronMesh);

  // Instanced Runway Edge Lights & Approach Lights
  const edgeLightGeo = new THREE.SphereGeometry(0.42, 8, 8);
  const alsLightGeo = new THREE.SphereGeometry(0.55, 8, 8);
  disposables.push(edgeLightGeo, alsLightGeo);

  const dummy = new THREE.Object3D();
  const edgeLights = new THREE.InstancedMesh(edgeLightGeo, runwayLightMat, edgePositions.length);
  edgePositions.forEach(([lx, ly, lz], i) => {
    dummy.position.set(lx, ly, lz);
    dummy.updateMatrix();
    edgeLights.setMatrixAt(i, dummy.matrix);
  });
  edgeLights.instanceMatrix.needsUpdate = true;
  edgeLights.computeBoundingSphere();
  group.add(edgeLights);

  const alsLights = new THREE.InstancedMesh(alsLightGeo, approachLightMat, alsPositions.length);
  alsPositions.forEach(([lx, ly, lz], i) => {
    dummy.position.set(lx, ly, lz);
    dummy.updateMatrix();
    alsLights.setMatrixAt(i, dummy.matrix);
  });
  alsLights.instanceMatrix.needsUpdate = true;
  alsLights.computeBoundingSphere();
  group.add(alsLights);

  const threshGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const endRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const taxiBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  disposables.push(threshGreenMat, endRedMat, taxiBlueMat);

  const makeLightCluster = (
    pts: Array<[number, number, number]>,
    mat: THREE.Material
  ) => {
    const im = new THREE.InstancedMesh(edgeLightGeo, mat, pts.length);
    pts.forEach(([lx, ly, lz], i) => {
      dummy.position.set(lx, ly, lz);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  };
  makeLightCluster(thresholdGreenPositions, threshGreenMat);
  makeLightCluster(endRedPositions, endRedMat);
  makeLightCluster(taxiBluePositions, taxiBlueMat);

  // PAPI (Precision Approach Path Indicator) 4-light bars beside each west touchdown zone
  const papiHousingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const papiBoxGeo = new THREE.BoxGeometry(1.4, 0.9, 1.4);
  const papiLensGeo = new THREE.SphereGeometry(0.45, 8, 8);
  disposables.push(papiHousingMat, papiBoxGeo, papiLensGeo);

  const papiSets: Array<{
    touchdownX: number;
    elevationY: number;
    lensMats: THREE.MeshBasicMaterial[];
  }> = [];

  RUNWAYS.forEach((rw) => {
    const tdX = rw.cx - rw.length * 0.5 + 155;
    const baseZ = rw.cz - rw.width * 0.5 - 6.5;
    const lensMats: THREE.MeshBasicMaterial[] = [];

    for (let i = 0; i < 4; i++) {
      const lz = baseZ - i * 3.0;
      const housing = new THREE.Mesh(papiBoxGeo, papiHousingMat);
      housing.position.set(tdX, rw.elevationY + 0.45, lz);
      group.add(housing);

      const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      disposables.push(mat);
      const lens = new THREE.Mesh(papiLensGeo, mat);
      lens.position.set(tdX - 0.55, rw.elevationY + 0.52, lz);
      group.add(lens);
      lensMats.push(mat);
    }

    papiSets.push({
      touchdownX: tdX,
      elevationY: rw.elevationY,
      lensMats,
    });
  });

  // 6. Airport Terminal, Control Tower, Hangars & Windsock
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.7,
    metalness: 0.08,
  });
  const hangarRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.42,
    metalness: 0.45,
  });
  const glassCabMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  disposables.push(concreteMat, hangarRoofMat, glassCabMat);

  const termGeo = new THREE.BoxGeometry(140, 10, 22);
  termGeo.translate(0, 5, 0);
  const termRoofGeo = new THREE.BoxGeometry(144, 1.2, 26);
  termRoofGeo.translate(0, 10.6, 0);
  const termGlassGeo = new THREE.BoxGeometry(136, 5.5, 22.4);
  disposables.push(termGeo, termRoofGeo, termGlassGeo);
  const terminal = new THREE.Group();
  terminal.position.set(-40, 8.0, -134);
  const termBody = new THREE.Mesh(termGeo, concreteMat);
  termBody.castShadow = !isSoftwareGl;
  termBody.receiveShadow = true;
  const termGlass = new THREE.Mesh(termGlassGeo, glassCabMat);
  termGlass.position.y = 5.5;
  terminal.add(termBody, termGlass, new THREE.Mesh(termRoofGeo, hangarRoofMat));
  group.add(terminal);

  // Passenger Jetways connecting Terminal to Parked Gate Airliners + Ground Tug
  const jetwayGeo = new THREE.BoxGeometry(3.2, 3.0, 26);
  const tugBodyGeo = new THREE.BoxGeometry(3.2, 1.4, 5.2);
  const tugCabGeo = new THREE.BoxGeometry(2.6, 1.1, 2.2);
  const tugMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  disposables.push(jetwayGeo, tugBodyGeo, tugCabGeo, tugMat);

  [-85, -15].forEach((jx) => {
    const bridge = new THREE.Mesh(jetwayGeo, concreteMat);
    bridge.position.set(jx + 3.5, 12.2, -110);
    bridge.rotation.y = -0.14;
    bridge.castShadow = !isSoftwareGl;
    group.add(bridge);
  });

  const tugGroup = new THREE.Group();
  tugGroup.position.set(-50, 8.15, -82);
  tugGroup.rotation.y = 0.45;
  const tugBody = new THREE.Mesh(tugBodyGeo, tugMat);
  tugBody.position.y = 0.7;
  const tugCab = new THREE.Mesh(tugCabGeo, glassCabMat);
  tugCab.position.set(0, 1.85, -0.6);
  tugGroup.add(tugBody, tugCab);
  group.add(tugGroup);

  const towerGroup = new THREE.Group();
  towerGroup.position.set(65, 8.0, -132);
  const shaftGeo = new THREE.CylinderGeometry(2.6, 3.6, 26, 12);
  shaftGeo.translate(0, 13, 0);
  const cabGeo = new THREE.CylinderGeometry(5.2, 3.6, 4.4, 12);
  cabGeo.translate(0, 28.2, 0);
  const roofGeo = new THREE.ConeGeometry(5.6, 1.8, 12);
  roofGeo.translate(0, 31.3, 0);
  const radarBarGeo = new THREE.BoxGeometry(5.4, 0.75, 0.9);
  disposables.push(shaftGeo, cabGeo, roofGeo, radarBarGeo);
  const shaftMesh = new THREE.Mesh(shaftGeo, concreteMat);
  shaftMesh.castShadow = !isSoftwareGl;
  const towerRadar = new THREE.Mesh(radarBarGeo, concreteMat);
  towerRadar.position.set(0, 33.2, 0);
  const beaconBaseGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.6, 8);
  const beaconLensGeo = new THREE.SphereGeometry(0.42, 8, 8);
  const towerBeaconGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const towerBeaconWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  disposables.push(beaconBaseGeo, beaconLensGeo, towerBeaconGreenMat, towerBeaconWhiteMat);
  const towerBeacon = new THREE.Group();
  towerBeacon.position.set(0, 34.4, 0);
  const bLensG = new THREE.Mesh(beaconLensGeo, towerBeaconGreenMat);
  bLensG.position.z = 0.55;
  const bLensW = new THREE.Mesh(beaconLensGeo, towerBeaconWhiteMat);
  bLensW.position.z = -0.55;
  towerBeacon.add(new THREE.Mesh(beaconBaseGeo, concreteMat), bLensG, bLensW);
  towerGroup.add(
    shaftMesh,
    new THREE.Mesh(cabGeo, glassCabMat),
    new THREE.Mesh(roofGeo, hangarRoofMat),
    towerRadar,
    towerBeacon
  );
  group.add(towerGroup);

  // Animated Taxiway Follow-Me / Service Vehicle on Main Taxiway (z = -64)
  const serviceTruck = new THREE.Group();
  serviceTruck.position.set(-180, 8.18, -64);
  const stBody = new THREE.Mesh(tugBodyGeo, tugMat);
  stBody.position.y = 0.7;
  const stCab = new THREE.Mesh(tugCabGeo, glassCabMat);
  stCab.position.set(0, 1.85, -0.6);
  serviceTruck.add(stBody, stCab);
  group.add(serviceTruck);

  // Scenic Harbor North Shore Wooden Pier (-40, -700)
  const pierDeckGeo = new THREE.BoxGeometry(8, 0.55, 54);
  const pierPilingGeo = new THREE.CylinderGeometry(0.35, 0.35, 6.5, 6);
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  disposables.push(pierDeckGeo, pierPilingGeo, pierMat);
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-40, 1.65, -705);
  pierGroup.add(new THREE.Mesh(pierDeckGeo, pierMat));
  for (let pz = -22; pz <= 22; pz += 11) {
    [-3.1, 3.1].forEach((px) => {
      const pil = new THREE.Mesh(pierPilingGeo, pierMat);
      pil.position.set(px, -3.0, pz);
      pierGroup.add(pil);
    });
  }
  group.add(pierGroup);

  const hangarBodyGeo = new THREE.BoxGeometry(36, 11, 28);
  hangarBodyGeo.translate(0, 5.5, 0);
  const hangarRoofGeo = new THREE.CylinderGeometry(14.2, 14.2, 36.4, 14, 1, false, 0, Math.PI);
  hangarRoofGeo.rotateZ(Math.PI / 2);
  hangarRoofGeo.scale(1, 0.42, 1);
  hangarRoofGeo.translate(0, 11, 0);
  disposables.push(hangarBodyGeo, hangarRoofGeo);

  [-210, -160].forEach((hx) => {
    const hg = new THREE.Group();
    hg.position.set(hx, 8.0, -124);
    const body = new THREE.Mesh(hangarBodyGeo, concreteMat);
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = true;
    hg.add(body, new THREE.Mesh(hangarRoofGeo, hangarRoofMat));
    group.add(hg);
  });

  // Harbor Airport Fire & Rescue Station + Fire Truck (135, 8.0, -124)
  const fireStationGeo = new THREE.BoxGeometry(24, 7.5, 16);
  fireStationGeo.translate(0, 3.75, 0);
  const fireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  disposables.push(fireStationGeo, fireMat);
  const fireStation = new THREE.Group();
  fireStation.position.set(135, 8.0, -124);
  const fsBody = new THREE.Mesh(fireStationGeo, concreteMat);
  fsBody.castShadow = !isSoftwareGl;
  const fsStripe = new THREE.Mesh(new THREE.BoxGeometry(24.3, 1.2, 16.3), fireMat);
  fsStripe.position.y = 6.2;
  disposables.push(fsStripe.geometry);
  fireStation.add(fsBody, fsStripe);
  const fireTruck = new THREE.Group();
  fireTruck.position.set(135, 8.15, -104);
  fireTruck.rotation.y = 0.2;
  const ftBody = new THREE.Mesh(tugBodyGeo, fireMat);
  ftBody.position.y = 0.7;
  const ftCab = new THREE.Mesh(tugCabGeo, glassCabMat);
  ftCab.position.set(0, 1.85, -0.6);
  fireTruck.add(ftBody, ftCab);
  group.add(fireStation, fireTruck);

  // Emerald Cove Island Hangar & Sunset Ridge Mountain Lodge Landmarks
  const ecHangar = new THREE.Group();
  ecHangar.position.set(-1080, 12.0, 772);
  ecHangar.scale.setScalar(0.75);
  ecHangar.add(new THREE.Mesh(hangarBodyGeo, concreteMat), new THREE.Mesh(hangarRoofGeo, hangarRoofMat));
  group.add(ecHangar);

  const lodgeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const lodgeBodyGeo = new THREE.BoxGeometry(24, 8.5, 16);
  lodgeBodyGeo.translate(0, 4.25, 0);
  const lodgeRoofGeo = new THREE.ConeGeometry(16, 6.5, 4);
  lodgeRoofGeo.rotateY(Math.PI / 4);
  lodgeRoofGeo.translate(0, 11.5, 0);
  disposables.push(lodgeMat, lodgeBodyGeo, lodgeRoofGeo);
  const srLodge = new THREE.Group();
  srLodge.position.set(1120, 14.0, 872);
  srLodge.add(new THREE.Mesh(lodgeBodyGeo, lodgeMat), new THREE.Mesh(lodgeRoofGeo, fireMat));
  group.add(srLodge);

  const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 8.5, 8);
  poleGeo.translate(0, 4.25, 0);
  const sockGeo = new THREE.ConeGeometry(0.65, 3.2, 12, 1, true);
  sockGeo.rotateZ(Math.PI / 2);
  sockGeo.translate(1.6, 0, 0);
  const sockTex = createWindsockTexture(maxAnisotropy);
  const sockMat = new THREE.MeshStandardMaterial({
    map: sockTex,
    side: THREE.DoubleSide,
    roughness: 0.75,
  });
  disposables.push(poleGeo, sockGeo, sockTex, sockMat);
  const pole = new THREE.Mesh(poleGeo, concreteMat);
  pole.position.set(-430, 8.0, -52);
  group.add(pole);
  const windsock = new THREE.Mesh(sockGeo, sockMat);
  windsock.position.set(-430, 16.2, -52);
  group.add(windsock);

  // 7. Parked Boeing Gate Airliners + 1 Scenic AI Cruising 747
  const ambientAirliners: AirlinerRig[] = [];
  const parked737 = createAirlinerModel('b737', LIVERIES[1], maxAnisotropy, isSoftwareGl);
  parked737.root.position.set(-85, 8.17 + 2.65, -96);
  parked737.root.rotation.y = Math.PI;
  group.add(parked737.root);
  ambientAirliners.push(parked737);

  const parked787 = createAirlinerModel('b787', LIVERIES[2], maxAnisotropy, isSoftwareGl);
  parked787.root.position.set(-15, 8.17 + 2.65, -96);
  parked787.root.rotation.y = Math.PI;
  group.add(parked787.root);
  ambientAirliners.push(parked787);

  const cruising747 = createAirlinerModel('b747', LIVERIES[0], maxAnisotropy, isSoftwareGl);
  group.add(cruising747.root);
  ambientAirliners.push(cruising747);

  // 8. Coastal Lighthouse on Lighthouse Island (1250, y, -880)
  const lhY = groundHeightAt(1250, -880);
  const lighthouse = new THREE.Group();
  lighthouse.position.set(1250, lhY - 0.5, -880);
  const lhBaseGeo = new THREE.CylinderGeometry(3.5, 5.5, 28, 16);
  lhBaseGeo.translate(0, 14, 0);
  const lhBandGeo = new THREE.CylinderGeometry(4.15, 4.65, 8.5, 16);
  lhBandGeo.translate(0, 14, 0);
  const lhLanternGeo = new THREE.CylinderGeometry(2.8, 2.8, 4.2, 12);
  lhLanternGeo.translate(0, 30, 0);
  const lhCapGeo = new THREE.ConeGeometry(3.4, 2.8, 12);
  lhCapGeo.translate(0, 33.4, 0);
  const lhRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const lighthouseGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  disposables.push(lhBaseGeo, lhBandGeo, lhLanternGeo, lhCapGeo, lhRedMat, lighthouseGlowMat);
  lighthouse.add(
    new THREE.Mesh(lhBaseGeo, concreteMat),
    new THREE.Mesh(lhBandGeo, lhRedMat),
    new THREE.Mesh(lhLanternGeo, lighthouseGlowMat),
    new THREE.Mesh(lhCapGeo, lhRedMat)
  );
  const beamGeo = new THREE.ConeGeometry(18, 175, 16, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 87.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(beamGeo, beamMat);
  const lighthouseBeam = new THREE.Mesh(beamGeo, beamMat);
  lighthouseBeam.position.set(0, 30.2, 0);
  lighthouse.add(lighthouseBeam);
  group.add(lighthouse);

  // 8b. Sequenced "Rabbit" Approach Strobes for Harbor Intl 09L (x = -590..-494)
  const rabbitGeo = new THREE.SphereGeometry(0.95, 8, 8);
  disposables.push(rabbitGeo);
  const rabbitMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const rMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    disposables.push(rMat);
    const rMesh = new THREE.Mesh(rabbitGeo, rMat);
    rMesh.position.set(-590 + i * 24, 8.7, -26);
    group.add(rMesh);
    rabbitMats.push(rMat);
  }

  // 9. Instanced Trees (kept clear of all 4 runways)
  const treeCoords: Array<{ x: number; y: number; z: number; s: number }> = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2000 && treeCoords.length < 460; i++) {
    const x = (rand() - 0.5) * 3400;
    const z = (rand() - 0.5) * 3200;
    if (Math.abs(x) < 640 && Math.abs(z) < 220) continue;
    if (Math.abs(x + 1080) < 420 && Math.abs(z - 820) < 95) continue;
    if (Math.abs(x - 1120) < 420 && Math.abs(z - 920) < 95) continue;
    const y = groundHeightAt(x, z);
    if (y > 4.2 && y < 50) {
      treeCoords.push({ x, y, z, s: 0.8 + rand() * 0.65 });
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.65, 4.5, 6);
  trunkGeo.translate(0, 2.25, 0);
  const foliageGeo = new THREE.ConeGeometry(3.2, 9.5, 7);
  foliageGeo.translate(0, 8.0, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  disposables.push(trunkGeo, foliageGeo, trunkMat, foliageMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const foliages = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCoords.length);
  foliages.castShadow = !isSoftwareGl;

  const treeTint = new THREE.Color();
  treeCoords.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.3, t.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(t.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    foliages.setMatrixAt(i, dummy.matrix);

    treeTint.setHSL(0.32 + (rand() - 0.5) * 0.06, 0.42, 0.25 + rand() * 0.14);
    foliages.setColorAt(i, treeTint);
  });
  trunks.instanceMatrix.needsUpdate = true;
  foliages.instanceMatrix.needsUpdate = true;
  if (foliages.instanceColor) foliages.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  foliages.computeBoundingSphere();
  group.add(trunks, foliages);

  // 10. Fluffy Procedural Clouds
  const cloudGeo = new THREE.IcosahedronGeometry(1, 2);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(cloudGeo, cloudMat);

  const cloudPuffs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [];
  for (let c = 0; c < 42; c++) {
    const cx = (rand() - 0.5) * 5400;
    const cy = 340 + rand() * 260;
    const cz = (rand() - 0.5) * 5400;
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      cloudPuffs.push({
        x: cx + (rand() - 0.5) * 85,
        y: cy + (rand() - 0.5) * 16,
        z: cz + (rand() - 0.5) * 65,
        sx: 36 + rand() * 38,
        sy: 16 + rand() * 14,
        sz: 28 + rand() * 30,
        ry: rand() * Math.PI,
      });
    }
  }
  const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudPuffs.length);
  cloudMesh.frustumCulled = false;
  cloudPuffs.forEach((cp, i) => {
    dummy.position.set(cp.x, cp.y, cp.z);
    dummy.rotation.set(0, cp.ry, 0);
    dummy.scale.set(cp.sx, cp.sy, cp.sz);
    dummy.updateMatrix();
    cloudMesh.setMatrixAt(i, dummy.matrix);
  });
  cloudMesh.instanceMatrix.needsUpdate = true;
  cloudMesh.computeBoundingSphere();
  group.add(cloudMesh);

  // 11. Drifting Scenic Hot Air Balloons
  const balloons: WorldObjects['balloons'] = [];
  const balloonColors = [0xf59e0b, 0x0ea5e9, 0xec4899, 0x10b981, 0xf97316];
  const envGeo = new THREE.SphereGeometry(8.5, 16, 14);
  envGeo.scale(1, 1.25, 1);
  const basketGeo = new THREE.BoxGeometry(2.8, 2.2, 2.8);
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  disposables.push(envGeo, basketGeo, basketMat);

  const balloonStarts: Array<[number, number, number]> = [
    [-420, 145, -380],
    [520, 185, -560],
    [820, 165, 320],
    [-640, 190, 520],
    [220, 210, 680],
  ];
  balloonStarts.forEach(([bx, by, bz], idx) => {
    const bg = new THREE.Group();
    const envMat = new THREE.MeshStandardMaterial({
      color: balloonColors[idx % balloonColors.length],
      roughness: 0.65,
    });
    disposables.push(envMat);
    const env = new THREE.Mesh(envGeo, envMat);
    env.position.y = 11;
    const bsk = new THREE.Mesh(basketGeo, basketMat);
    bsk.position.y = -2;
    bg.add(env, bsk);
    bg.position.set(bx, by, bz);
    group.add(bg);
    balloons.push({
      group: bg,
      basePos: new THREE.Vector3(bx, by, bz),
      phase: idx * 1.3,
      driftRadius: 28 + idx * 6,
    });
  });

  // 11b. Scenic Harbor Sailboats Gliding Around the Archipelago Bay
  const boats: Array<{
    group: THREE.Group;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
  }> = [];
  const hullGeo = new THREE.BoxGeometry(4.2, 1.6, 12.0);
  const mastGeo = new THREE.CylinderGeometry(0.14, 0.18, 11.5, 6);
  mastGeo.translate(0, 5.8, 0);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(5.8, 0);
  sailShape.lineTo(0, 9.6);
  sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  sailGeo.rotateY(Math.PI / 2);
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const boatWakeGeo = new THREE.ConeGeometry(2.6, 14.0, 3);
  boatWakeGeo.rotateX(-Math.PI / 2);
  boatWakeGeo.scale(1, 0.04, 1);
  const boatWakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  disposables.push(hullGeo, mastGeo, sailGeo, boatHullMat, sailMat, boatWakeGeo, boatWakeMat);

  [
    { cx: 450, cz: -520, rx: 280, rz: 190, speed: 0.04, phase: 0 },
    { cx: -680, cz: -460, rx: 240, rz: 170, speed: 0.036, phase: 2.1 },
    { cx: 120, cz: 780, rx: 320, rz: 160, speed: 0.032, phase: 4.2 },
  ].forEach((cfg) => {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, boatHullMat);
    hull.position.y = 0.6;
    const mast = new THREE.Mesh(mastGeo, concreteMat);
    mast.position.y = 1.2;
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0, 2.2, 3.0);
    const wake = new THREE.Mesh(boatWakeGeo, boatWakeMat);
    wake.position.set(0, 0.05, -10.5);
    bg.add(hull, mast, sail, wake);
    group.add(bg);
    boats.push({ group: bg, ...cfg });
  });

  // 11c. Soaring Coastal Seabirds circling Lighthouse Island & Harbor Bay
  const gullGeo = new THREE.BoxGeometry(1.9, 0.12, 0.45);
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  disposables.push(gullGeo, gullMat);
  const GULL_COUNT = 14;
  const gullMesh = new THREE.InstancedMesh(gullGeo, gullMat, GULL_COUNT);
  gullMesh.frustumCulled = false;
  group.add(gullMesh);
  const gulls = Array.from({ length: GULL_COUNT }, (_, idx) => {
    const cluster = idx < 7 ? { cx: 1210, cy: 76, cz: -840 } : { cx: -520, cy: 62, cz: -340 };
    return {
      cx: cluster.cx,
      cy: cluster.cy + (idx % 4) * 5,
      cz: cluster.cz,
      radius: 42 + (idx % 5) * 14,
      speed: 0.24 + (idx % 3) * 0.05,
      phase: idx * 0.9,
    };
  });

  // 12. Aerial Sky Rings Course
  const ringsGroup = new THREE.Group();
  group.add(ringsGroup);
  const ringTorusGeo = new THREE.TorusGeometry(34, 1.85, 12, 46);
  const beaconGeo = new THREE.OctahedronGeometry(3.6, 0);
  disposables.push(ringTorusGeo, beaconGeo);

  const rings: SkyRing[] = RING_WAYPOINTS.map(([rx, ry, rz], idx) => {
    const innerMat = new THREE.MeshStandardMaterial({
      color: idx === 0 ? 0x38bdf8 : 0xfbbf24,
      emissive: idx === 0 ? 0x0284c7 : 0xd97706,
      emissiveIntensity: idx === 0 ? 0.85 : 0.45,
      roughness: 0.25,
      metalness: 0.7,
    });
    disposables.push(innerMat);
    const mesh = new THREE.Mesh(ringTorusGeo, innerMat);
    mesh.position.set(rx, ry, rz);

    const nextPt = RING_WAYPOINTS[(idx + 1) % RING_WAYPOINTS.length];
    mesh.lookAt(nextPt[0], nextPt[1], nextPt[2]);

    const beaconMesh = new THREE.Mesh(beaconGeo, innerMat);
    beaconMesh.position.set(0, 39.5, 0);
    mesh.add(beaconMesh);

    ringsGroup.add(mesh);
    return {
      id: idx,
      position: new THREE.Vector3(rx, ry, rz),
      radius: 36,
      passed: false,
      mesh,
      innerMat,
      beaconMesh,
    };
  });

  // 13. Radial Contact Shadow beneath Player Aircraft
  const contactTex = createContactShadowTexture();
  const contactGeo = new THREE.PlaneGeometry(24, 24);
  contactGeo.rotateX(-Math.PI / 2);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  disposables.push(contactTex, contactGeo, contactMat);
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  group.add(contactShadow);

  // 14. Pooled Wingtip Contrail & Touchdown Tire Smoke System (InstancedMesh, zero GC)
  const TRAIL_COUNT = 96;
  const trailGeo = new THREE.IcosahedronGeometry(1, 1);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  disposables.push(trailGeo, trailMat);
  const trailMesh = new THREE.InstancedMesh(trailGeo, trailMat, TRAIL_COUNT);
  trailMesh.frustumCulled = false;

  const trailPool = Array.from({ length: TRAIL_COUNT }, () => ({
    active: false,
    x: 0,
    y: -500,
    z: 0,
    age: 0,
    maxLife: 1.5,
    startScale: 0.5,
  }));
  let trailCursor = 0;

  for (let i = 0; i < TRAIL_COUNT; i++) {
    dummy.position.set(0, -500, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    trailMesh.setMatrixAt(i, dummy.matrix);
  }
  trailMesh.instanceMatrix.needsUpdate = true;
  group.add(trailMesh);

  const emitTrailPuff = (
    x: number,
    y: number,
    z: number,
    startScale = 0.65,
    lifeSec = 1.6
  ) => {
    const p = trailPool[trailCursor];
    trailCursor = (trailCursor + 1) % TRAIL_COUNT;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.age = 0;
    p.maxLife = lifeSec;
    p.startScale = startScale;
  };

  const aiPosition = new THREE.Vector3();
  let currentTod: TimeOfDay = 'morning';
  let currentWeather: WeatherPreset = 'clear';

  const applyTime = (tod: TimeOfDay, sc: THREE.Scene) => {
    currentTod = tod;
    const p = TIME_PRESETS[tod];
    const wx = WEATHER_PRESETS[currentWeather];
    skyMat.uniforms.uZenith.value.setHex(p.zenith);
    skyMat.uniforms.uHorizon.value.setHex(p.horizon);
    sc.fog = new THREE.FogExp2(p.fog, wx.fogDensity);
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    oceanMat.color.setHex(p.oceanColor);
    runwayLightMat.emissiveIntensity = p.beaconEmissive;
    approachLightMat.emissiveIntensity = p.beaconEmissive * 1.4;
    beamMat.opacity = tod === 'twilight' ? 0.22 : tod === 'golden' ? 0.14 : 0.06;
  };

  const applyWeather = (weather: WeatherPreset, sc: THREE.Scene) => {
    currentWeather = weather;
    const p = TIME_PRESETS[currentTod];
    const wx = WEATHER_PRESETS[weather];
    sc.fog = new THREE.FogExp2(p.fog, wx.fogDensity);
  };

  applyTime('morning', scene);

  const papiThresholds = [2.5, 2.85, 3.15, 3.5];

  return {
    group,
    oceanMat,
    skyMat,
    sunLight,
    hemiLight,
    rimLight,
    windsock,
    balloons,
    rings,
    ringsGroup,
    contactShadow,
    runwayLightMat,
    approachLightMat,
    lighthouseGlowMat,
    aiPosition,
    emitTrailPuff,
    setTimeOfDay: applyTime,
    setWeather: applyWeather,
    setRingsVisible(visible: boolean) {
      ringsGroup.visible = visible;
    },
    updateWorld(elapsed: number, dt: number, planePos: THREE.Vector3, groundY: number) {
      oceanUniforms.uTime.value = elapsed;

      const wx = WEATHER_PRESETS[currentWeather];
      const windToRad = THREE.MathUtils.degToRad(wx.windFromDeg + 180);
      const windDirX = Math.sin(windToRad);
      const windDirZ = -Math.cos(windToRad);
      // Windsock points along +X when rotation.y = 0 -> align to (windDirX, windDirZ)
      const sockBaseYaw = Math.atan2(-windDirZ, windDirX);
      const gustAmp = 0.08 + wx.turbulence * 0.14;
      const flutterFreq = 1.6 + wx.windSpeedMps * 0.35;
      windsock.rotation.y = sockBaseYaw + Math.sin(elapsed * flutterFreq) * gustAmp;
      windsock.rotation.z =
        -0.28 + Math.min(0.28, wx.windSpeedMps * 0.03) + Math.sin(elapsed * flutterFreq * 1.6) * 0.05;

      // Gently drift clouds along the active wind direction
      const cloudDriftSpeed = wx.windSpeedMps * 1.4;
      for (let i = 0; i < cloudPuffs.length; i++) {
        const cp = cloudPuffs[i];
        cp.x += windDirX * cloudDriftSpeed * dt;
        cp.z += windDirZ * cloudDriftSpeed * dt;
        if (cp.x > 2700) cp.x -= 5400;
        if (cp.x < -2700) cp.x += 5400;
        if (cp.z > 2700) cp.z -= 5400;
        if (cp.z < -2700) cp.z += 5400;
        dummy.position.set(cp.x, cp.y, cp.z);
        dummy.rotation.set(0, cp.ry, 0);
        dummy.scale.set(cp.sx, cp.sy, cp.sz);
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, dummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;

      towerRadar.rotation.y += dt * 1.35;
      towerBeacon.rotation.y += dt * 3.1;
      lighthouseBeam.rotation.y += dt * 0.72;

      const truckCycle = Math.sin(elapsed * 0.045);
      serviceTruck.position.x = truckCycle * 340;
      serviceTruck.rotation.y = Math.cos(elapsed * 0.045) >= 0 ? -Math.PI / 2 : Math.PI / 2;

      const activeRabbit = Math.floor(elapsed * 7.5) % rabbitMats.length;
      for (let i = 0; i < rabbitMats.length; i++) {
        rabbitMats[i].color.setHex(i === activeRabbit ? 0xffffff : 0x0ea5e9);
      }

      for (const b of balloons) {
        b.group.position.x = b.basePos.x + Math.cos(elapsed * 0.08 + b.phase) * b.driftRadius;
        b.group.position.y = b.basePos.y + Math.sin(elapsed * 0.35 + b.phase) * 3.5;
        b.group.position.z = b.basePos.z + Math.sin(elapsed * 0.08 + b.phase) * b.driftRadius;
      }

      for (const boat of boats) {
        const a = elapsed * boat.speed + boat.phase;
        const bx = boat.cx + Math.cos(a) * boat.rx;
        const bz = boat.cz + Math.sin(a) * boat.rz;
        const nx = boat.cx + Math.cos(a + 0.02) * boat.rx;
        const nz = boat.cz + Math.sin(a + 0.02) * boat.rz;
        boat.group.position.set(bx, 0.25 + Math.sin(elapsed * 1.3 + boat.phase) * 0.25, bz);
        boat.group.lookAt(nx, 0.25, nz);
        boat.group.rotation.z = Math.sin(elapsed * 0.9 + boat.phase) * 0.06;
      }

      for (let i = 0; i < GULL_COUNT; i++) {
        const g = gulls[i];
        const a = elapsed * g.speed + g.phase;
        dummy.position.set(
          g.cx + Math.cos(a) * g.radius,
          g.cy + Math.sin(elapsed * 2.2 + g.phase) * 1.8,
          g.cz + Math.sin(a) * g.radius
        );
        dummy.rotation.set(0, -a, Math.sin(elapsed * 6.5 + g.phase) * 0.18);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        gullMesh.setMatrixAt(i, dummy.matrix);
      }
      gullMesh.instanceMatrix.needsUpdate = true;

      const aiAngle = elapsed * 0.045;
      const aiRx = 1450;
      const aiRz = 1050;
      const aiX = Math.cos(aiAngle) * aiRx;
      const aiZ = Math.sin(aiAngle) * aiRz;
      const nextX = Math.cos(aiAngle + 0.02) * aiRx;
      const nextZ = Math.sin(aiAngle + 0.02) * aiRz;
      aiPosition.set(aiX, 340, aiZ);
      cruising747.root.position.copy(aiPosition);
      cruising747.root.lookAt(nextX, 340, nextZ);
      cruising747.root.rotateY(Math.PI);
      cruising747.root.rotateZ(-0.22);
      cruising747.updateControls(dt, 0.72, 0, 0.2, 0, 0, false, false);

      // Update PAPI Glide-Slope White/Red Lamps based on aircraft approach angle
      for (const pSet of papiSets) {
        const horizDist = Math.max(40, pSet.touchdownX - planePos.x);
        const altAboveTd = Math.max(0, planePos.y - pSet.elevationY - 2.65);
        const angleDeg = THREE.MathUtils.radToDeg(Math.atan2(altAboveTd, horizDist));
        for (let i = 0; i < 4; i++) {
          const isWhite = angleDeg >= papiThresholds[i];
          pSet.lensMats[i].color.setHex(isWhite ? 0xf8fafc : 0xef4444);
        }
      }

      // Advance contrail & tire smoke pool
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const p = trailPool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxLife) {
          p.active = false;
          dummy.position.set(0, -500, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          trailMesh.setMatrixAt(i, dummy.matrix);
        } else {
          const lifeFrac = p.age / p.maxLife;
          const sc = p.startScale * (1 + lifeFrac * 2.2) * (1 - lifeFrac * 0.45);
          dummy.position.set(p.x, p.y + lifeFrac * 0.8, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(Math.max(0.01, sc));
          dummy.updateMatrix();
          trailMesh.setMatrixAt(i, dummy.matrix);
        }
      }
      trailMesh.instanceMatrix.needsUpdate = true;

      if (ringsGroup.visible) {
        for (const r of rings) {
          r.beaconMesh.rotation.y += dt * 1.4;
        }
      }

      sunLight.target.position.set(planePos.x, groundY, planePos.z);

      const agl = Math.max(0, planePos.y - groundY - 2.65);
      contactShadow.position.set(planePos.x, Math.max(0.06, groundY + 0.08), planePos.z);
      const scale = 1 + Math.min(agl * 0.045, 2.5);
      contactShadow.scale.setScalar(scale);
      contactMat.opacity = Math.max(0, 0.48 * (1 - agl / 58));
    },
    dispose() {
      ambientAirliners.forEach((a) => a.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
