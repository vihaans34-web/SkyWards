import * as THREE from 'three';
import { createCabinWindowStripTexture } from './textures';
import type { AirlinerModelId, LiveryOption } from '../types/flight';

export const AIRLINER_GEAR_OFFSET_Y = 2.65;

export interface AirlinerRig {
  root: THREE.Group;
  modelId: AirlinerModelId;
  setLivery: (livery: LiveryOption) => void;
  updateControls: (
    dt: number,
    n1: number,
    pitchInput: number,
    rollInput: number,
    yawInput: number,
    flapStage: 0 | 1 | 2,
    gearDown: boolean,
    spoilersActive: boolean,
    wingLoad?: number,
    reverseThrust?: boolean
  ) => void;
  dispose: () => void;
}

export function createAirlinerModel(
  modelId: AirlinerModelId,
  initialLivery: LiveryOption,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): AirlinerRig {
  const root = new THREE.Group();

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Shared PBR materials for dynamic livery switching
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialLivery.primaryHex),
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialLivery.accentHex),
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialLivery.trimHex),
    roughness: 0.34,
    metalness: 0.3,
  });

  const wingAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.36,
    metalness: 0.45,
  });

  const brushedChromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });

  const darkEngineMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.78,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    roughness: 0.88,
    metalness: 0.04,
  });

  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const windowTex = createCabinWindowStripTexture(maxAnisotropy);
  textures.push(windowTex);
  const windowStripMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    transparent: true,
    roughness: 0.18,
    metalness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const portLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const stbdLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const landingLampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const landingConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const exhaustPlumeMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  materials.push(
    primaryMat,
    accentMat,
    trimMat,
    wingAlloyMat,
    brushedChromeMat,
    darkEngineMat,
    tireMat,
    windshieldMat,
    windowStripMat,
    portLightMat,
    stbdLightMat,
    beaconMat,
    redBeaconMat,
    strobeMat,
    landingLampMat,
    landingConeMat,
    exhaustPlumeMat
  );

  // Dimensions tuned per Boeing airliner variant
  const specs =
    modelId === 'b747'
      ? {
          fuseRadius: 1.68,
          halfLen: 13.4,
          wingSpanHalf: 13.2,
          wingRootZ: -2.4,
          wingSweep: 6.4,
          rootChord: 5.4,
          tipChord: 1.65,
          wingletH: 1.15,
          engineRadius: 0.72,
          engineLen: 2.8,
          enginePositions: [
            { x: 4.3, y: -0.78, z: -1.4 },
            { x: 7.9, y: -0.58, z: 0.65 },
          ],
          tailH: 4.5,
          hStabSpan: 5.2,
          gearSpanX: 2.35,
        }
      : modelId === 'b787'
      ? {
          fuseRadius: 1.44,
          halfLen: 12.0,
          wingSpanHalf: 11.8,
          wingRootZ: -1.8,
          wingSweep: 5.6,
          rootChord: 4.6,
          tipChord: 1.35,
          wingletH: 0.65, // Raked swept wingtip
          engineRadius: 0.74,
          engineLen: 2.9,
          enginePositions: [{ x: 4.1, y: -0.68, z: -1.1 }],
          tailH: 3.9,
          hStabSpan: 4.4,
          gearSpanX: 2.05,
        }
      : {
          // b737 Narrowbody Twinjet
          fuseRadius: 1.12,
          halfLen: 9.6,
          wingSpanHalf: 9.4,
          wingRootZ: -1.2,
          wingSweep: 3.9,
          rootChord: 3.7,
          tipChord: 1.15,
          wingletH: 1.05,
          engineRadius: 0.56,
          engineLen: 2.35,
          enginePositions: [{ x: 3.1, y: -0.55, z: -0.85 }],
          tailH: 3.3,
          hStabSpan: 3.6,
          gearSpanX: 1.65,
        };

  // 1. Primary Silhouette: Sculpted Airliner Fuselage (LatheGeometry along -Z)
  const r = specs.fuseRadius;
  const L = specs.halfLen;
  const fuselageProfile = [
    new THREE.Vector2(0.0, L), // Nose radome tip
    new THREE.Vector2(r * 0.36, L - 0.55),
    new THREE.Vector2(r * 0.72, L - 1.45),
    new THREE.Vector2(r * 0.94, L - 2.4), // Cockpit brow
    new THREE.Vector2(r, L - 3.6),
    new THREE.Vector2(r, -L + 4.4), // Main cylindrical cabin
    new THREE.Vector2(r * 0.84, -L + 2.6),
    new THREE.Vector2(r * 0.52, -L + 1.1),
    new THREE.Vector2(r * 0.22, -L + 0.25),
    new THREE.Vector2(0.0, -L), // Tail APU exhaust cone
  ];
  const fuselageGeo = new THREE.LatheGeometry(fuselageProfile, 32);
  fuselageGeo.rotateX(-Math.PI / 2);
  fuselageGeo.scale(0.97, 1.04, 1.0);
  geometries.push(fuselageGeo);

  const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
  fuselage.castShadow = !isSoftwareGl;
  fuselage.receiveShadow = true;
  root.add(fuselage);

  // Lower belly fairing / airline accent stripe
  const bellyGeo = new THREE.CylinderGeometry(
    r * 1.005,
    r * 1.005,
    L * 1.18,
    24,
    1,
    true,
    Math.PI * 0.65,
    Math.PI * 0.7
  );
  bellyGeo.rotateX(Math.PI / 2);
  bellyGeo.scale(0.98, 1.045, 1.0);
  geometries.push(bellyGeo);
  const bellyMesh = new THREE.Mesh(bellyGeo, accentMat);
  bellyMesh.position.set(0, 0, 0.2);
  root.add(bellyMesh);

  // 747 Iconic Upper Deck Hump
  if (modelId === 'b747') {
    const humpProfile = [
      new THREE.Vector2(0.0, 5.2),
      new THREE.Vector2(r * 0.68, 4.4),
      new THREE.Vector2(r * 0.82, 2.2),
      new THREE.Vector2(r * 0.78, -2.5),
      new THREE.Vector2(r * 0.5, -4.6),
      new THREE.Vector2(0.0, -5.8),
    ];
    const humpGeo = new THREE.LatheGeometry(humpProfile, 24);
    humpGeo.rotateX(-Math.PI / 2);
    humpGeo.scale(0.88, 0.72, 1.0);
    geometries.push(humpGeo);
    const hump = new THREE.Mesh(humpGeo, primaryMat);
    hump.position.set(0, r * 0.56, -L + 6.9);
    hump.castShadow = !isSoftwareGl;
    root.add(hump);
  }

  // Cockpit Multi-Pane Windshield Glass
  const windshieldGeo = new THREE.CylinderGeometry(
    r * 0.76,
    r * 0.94,
    1.15,
    18,
    1,
    false,
    -Math.PI * 0.34,
    Math.PI * 0.68
  );
  windshieldGeo.rotateX(-Math.PI / 2);
  windshieldGeo.scale(0.95, 0.98, 1.0);
  geometries.push(windshieldGeo);
  const windshield = new THREE.Mesh(windshieldGeo, windshieldMat);
  const cockpitY = modelId === 'b747' ? r * 0.68 : r * 0.2;
  const cockpitZ = modelId === 'b747' ? -L + 3.1 : -L + 2.25;
  windshield.position.set(0, cockpitY, cockpitZ);
  root.add(windshield);

  // Passenger Cabin Window Strips (Port & Starboard curved decals)
  const stripLen = L * 1.15;
  const winStripGeo = new THREE.CylinderGeometry(
    r * 1.012,
    r * 1.012,
    stripLen,
    24,
    1,
    true,
    Math.PI * 0.39,
    0.22
  );
  winStripGeo.rotateX(Math.PI / 2);
  winStripGeo.scale(0.98, 1.045, 1.0);
  geometries.push(winStripGeo);

  const winRight = new THREE.Mesh(winStripGeo, windowStripMat);
  winRight.position.set(0, 0, -0.3);
  root.add(winRight);

  const winLeft = new THREE.Mesh(winStripGeo, windowStripMat);
  winLeft.scale.x = -1;
  winLeft.position.set(0, 0, -0.3);
  root.add(winLeft);

  // 2. Supercritical Swept Main Wings (ExtrudeGeometry + Dihedral + Winglets)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(specs.wingSpanHalf, specs.wingSweep);
  wingShape.lineTo(specs.wingSpanHalf, specs.wingSweep + specs.tipChord);
  wingShape.lineTo(0, specs.rootChord);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);
  geometries.push(wingGeo);

  const wingDihedral = modelId === 'b787' ? 0.085 : 0.065;
  const wingY = -r * 0.34;

  const wingRightGroup = new THREE.Group();
  wingRightGroup.position.set(r * 0.65, wingY, specs.wingRootZ);
  wingRightGroup.rotation.z = wingDihedral;
  root.add(wingRightGroup);

  const wingRight = new THREE.Mesh(wingGeo, wingAlloyMat);
  wingRight.castShadow = !isSoftwareGl;
  wingRight.receiveShadow = true;
  wingRightGroup.add(wingRight);

  const wingLeftGroup = new THREE.Group();
  wingLeftGroup.position.set(-r * 0.65, wingY, specs.wingRootZ);
  wingLeftGroup.rotation.z = -wingDihedral;
  root.add(wingLeftGroup);

  const wingLeft = new THREE.Mesh(wingGeo, wingAlloyMat);
  wingLeft.scale.x = -1;
  wingLeft.castShadow = !isSoftwareGl;
  wingLeft.receiveShadow = true;
  wingLeftGroup.add(wingLeft);

  // Winglets / Raked Wingtips
  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0, 0);
  wingletShape.lineTo(specs.tipChord * 0.85, 0);
  wingletShape.lineTo(specs.tipChord * 0.98, specs.wingletH);
  wingletShape.lineTo(specs.tipChord * 0.55, specs.wingletH);
  wingletShape.closePath();

  const wingletGeo = new THREE.ExtrudeGeometry(wingletShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wingletGeo.rotateY(-Math.PI / 2);
  geometries.push(wingletGeo);

  const wingletR = new THREE.Mesh(wingletGeo, accentMat);
  wingletR.position.set(specs.wingSpanHalf, 0, specs.wingSweep);
  wingletR.rotation.z = modelId === 'b787' ? -0.82 : -0.22;
  wingRightGroup.add(wingletR);

  const wingletL = new THREE.Mesh(wingletGeo, accentMat);
  wingletL.position.set(-specs.wingSpanHalf, 0, specs.wingSweep);
  wingletL.rotation.z = modelId === 'b787' ? 0.82 : 0.22;
  wingLeftGroup.add(wingletL);

  // Wingtip Navigation Lights + Wingtip White Strobes
  const navGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const strobeGeo = new THREE.SphereGeometry(0.16, 10, 10);
  geometries.push(navGeo, strobeGeo);
  const stbdNav = new THREE.Mesh(navGeo, stbdLightMat);
  stbdNav.position.set(specs.wingSpanHalf + 0.06, 0.02, specs.wingSweep + 0.25);
  wingRightGroup.add(stbdNav);

  const portNav = new THREE.Mesh(navGeo, portLightMat);
  portNav.position.set(-specs.wingSpanHalf - 0.06, 0.02, specs.wingSweep + 0.25);
  wingLeftGroup.add(portNav);

  const stbdStrobe = new THREE.Mesh(strobeGeo, strobeMat);
  stbdStrobe.position.set(specs.wingSpanHalf + 0.08, 0.04, specs.wingSweep + specs.tipChord * 0.8);
  wingRightGroup.add(stbdStrobe);

  const portStrobe = new THREE.Mesh(strobeGeo, strobeMat);
  portStrobe.position.set(-specs.wingSpanHalf - 0.08, 0.04, specs.wingSweep + specs.tipChord * 0.8);
  wingLeftGroup.add(portStrobe);

  // Articulated Ailerons, Flaps, and Spoilers on each wing
  const aileronLen = specs.wingSpanHalf * 0.28;
  const aileronGeo = new THREE.BoxGeometry(aileronLen, 0.08, 0.45);
  geometries.push(aileronGeo);

  const aileronRight = new THREE.Mesh(aileronGeo, trimMat);
  aileronRight.position.set(
    specs.wingSpanHalf * 0.78,
    -0.08,
    specs.wingSweep * 0.78 + specs.tipChord * 1.15
  );
  aileronRight.rotation.y = -0.35;
  wingRightGroup.add(aileronRight);

  const aileronLeft = new THREE.Mesh(aileronGeo, trimMat);
  aileronLeft.position.set(
    -specs.wingSpanHalf * 0.78,
    -0.08,
    specs.wingSweep * 0.78 + specs.tipChord * 1.15
  );
  aileronLeft.rotation.y = 0.35;
  wingLeftGroup.add(aileronLeft);

  const flapLen = specs.wingSpanHalf * 0.45;
  const flapGeo = new THREE.BoxGeometry(flapLen, 0.1, 0.65);
  geometries.push(flapGeo);

  const flapRight = new THREE.Mesh(flapGeo, wingAlloyMat);
  flapRight.position.set(
    specs.wingSpanHalf * 0.34,
    -0.12,
    specs.wingSweep * 0.34 + specs.rootChord * 0.85
  );
  flapRight.rotation.y = -0.35;
  wingRightGroup.add(flapRight);

  const flapLeft = new THREE.Mesh(flapGeo, wingAlloyMat);
  flapLeft.position.set(
    -specs.wingSpanHalf * 0.34,
    -0.12,
    specs.wingSweep * 0.34 + specs.rootChord * 0.85
  );
  flapLeft.rotation.y = 0.35;
  wingLeftGroup.add(flapLeft);

  // Wing Spoilers (deploy upward when braking)
  const spoilerGeo = new THREE.BoxGeometry(flapLen * 0.88, 0.06, 0.42);
  spoilerGeo.translate(0, 0.03, 0.21);
  geometries.push(spoilerGeo);

  const spoilerRight = new THREE.Mesh(spoilerGeo, darkEngineMat);
  spoilerRight.position.set(
    specs.wingSpanHalf * 0.36,
    0.04,
    specs.wingSweep * 0.36 + specs.rootChord * 0.58
  );
  spoilerRight.rotation.y = -0.35;
  wingRightGroup.add(spoilerRight);

  const spoilerLeft = new THREE.Mesh(spoilerGeo, darkEngineMat);
  spoilerLeft.position.set(
    -specs.wingSpanHalf * 0.36,
    0.04,
    specs.wingSweep * 0.36 + specs.rootChord * 0.58
  );
  spoilerLeft.rotation.y = 0.35;
  wingLeftGroup.add(spoilerLeft);

  // 3. Podded Underwing Turbofan Engines (2 for 737/787, 4 for 747)
  const er = specs.engineRadius;
  const el = specs.engineLen;
  const nacelleProfile = [
    new THREE.Vector2(er * 0.78, el * 0.52),
    new THREE.Vector2(er * 0.92, el * 0.54),
    new THREE.Vector2(er * 1.02, el * 0.3),
    new THREE.Vector2(er * 0.98, -el * 0.15),
    new THREE.Vector2(er * 0.78, -el * 0.48),
    new THREE.Vector2(er * 0.68, -el * 0.52),
  ];
  const nacelleGeo = new THREE.LatheGeometry(nacelleProfile, 24);
  nacelleGeo.rotateX(-Math.PI / 2);
  geometries.push(nacelleGeo);

  const intakeLipGeo = new THREE.TorusGeometry(er * 0.85, er * 0.1, 10, 24);
  const exhaustConeGeo = new THREE.ConeGeometry(er * 0.42, el * 0.45, 16);
  exhaustConeGeo.rotateX(Math.PI / 2);
  const pylonGeo = new THREE.BoxGeometry(0.22, 0.72, el * 0.82);
  const fanSpinnerGeo = new THREE.ConeGeometry(er * 0.24, 0.4, 14);
  fanSpinnerGeo.rotateX(-Math.PI / 2);
  const fanBladeGeo = new THREE.BoxGeometry(er * 0.14, er * 1.45, 0.04);
  const throatGeo = new THREE.CircleGeometry(er * 0.78, 20);
  geometries.push(
    intakeLipGeo,
    exhaustConeGeo,
    pylonGeo,
    fanSpinnerGeo,
    fanBladeGeo,
    throatGeo
  );

  const reverserSleeveGeo = new THREE.CylinderGeometry(
    er * 1.03,
    er * 0.92,
    el * 0.36,
    24,
    1,
    true
  );
  reverserSleeveGeo.rotateX(Math.PI / 2);
  const cascadeGeo = new THREE.CylinderGeometry(er * 0.96, er * 0.92, el * 0.28, 18, 1, true);
  cascadeGeo.rotateX(Math.PI / 2);
  const exhaustPlumeGeo = new THREE.ConeGeometry(er * 0.54, el * 1.4, 14, 1, true);
  exhaustPlumeGeo.rotateX(Math.PI / 2);
  exhaustPlumeGeo.translate(0, 0, el * 0.7);
  geometries.push(reverserSleeveGeo, cascadeGeo, exhaustPlumeGeo);

  const fanRotors: THREE.Group[] = [];
  const reverserSleeves: THREE.Mesh[] = [];
  const exhaustPlumes: THREE.Mesh[] = [];

  const attachEngine = (parent: THREE.Group, x: number, y: number, z: number) => {
    const engGroup = new THREE.Group();
    engGroup.position.set(x, y, z);

    const cowling = new THREE.Mesh(nacelleGeo, primaryMat);
    cowling.castShadow = !isSoftwareGl;
    engGroup.add(cowling);

    const cascade = new THREE.Mesh(cascadeGeo, darkEngineMat);
    cascade.position.z = el * 0.14;
    engGroup.add(cascade);

    const sleeve = new THREE.Mesh(reverserSleeveGeo, accentMat);
    sleeve.position.z = el * 0.08;
    engGroup.add(sleeve);
    reverserSleeves.push(sleeve);

    const lip = new THREE.Mesh(intakeLipGeo, brushedChromeMat);
    lip.position.z = -el * 0.5;
    engGroup.add(lip);

    const throat = new THREE.Mesh(throatGeo, darkEngineMat);
    throat.position.z = -el * 0.34;
    throat.rotation.y = Math.PI;
    engGroup.add(throat);

    const cone = new THREE.Mesh(exhaustConeGeo, darkEngineMat);
    cone.position.z = el * 0.56;
    engGroup.add(cone);

    const plume = new THREE.Mesh(exhaustPlumeGeo, exhaustPlumeMat);
    plume.position.z = el * 0.48;
    engGroup.add(plume);
    exhaustPlumes.push(plume);

    const pylon = new THREE.Mesh(pylonGeo, wingAlloyMat);
    pylon.position.set(0, er * 0.95, 0.35);
    engGroup.add(pylon);

    const fanRotor = new THREE.Group();
    fanRotor.position.z = -el * 0.42;
    const spinner = new THREE.Mesh(fanSpinnerGeo, darkEngineMat);
    fanRotor.add(spinner);
    for (let b = 0; b < 5; b++) {
      const blade = new THREE.Mesh(fanBladeGeo, brushedChromeMat);
      blade.rotation.z = (b * Math.PI) / 5;
      blade.rotation.y = 0.25;
      fanRotor.add(blade);
    }
    engGroup.add(fanRotor);
    fanRotors.push(fanRotor);

    parent.add(engGroup);
  };

  specs.enginePositions.forEach((ep) => {
    attachEngine(wingRightGroup, ep.x, ep.y, ep.z);
    attachEngine(wingLeftGroup, -ep.x, ep.y, ep.z);
  });

  // 4. Swept Vertical Tail Fin, Rudder, Horizontal Stabilizer & Elevator
  const vFinShape = new THREE.Shape();
  vFinShape.moveTo(0, 0);
  vFinShape.lineTo(3.6, 0);
  vFinShape.lineTo(2.9, specs.tailH);
  vFinShape.lineTo(1.5, specs.tailH);
  vFinShape.closePath();

  const vFinGeo = new THREE.ExtrudeGeometry(vFinShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  vFinGeo.rotateY(-Math.PI / 2);
  geometries.push(vFinGeo);

  const vFin = new THREE.Mesh(vFinGeo, accentMat);
  vFin.position.set(0.08, r * 0.58, L - 4.1);
  vFin.castShadow = !isSoftwareGl;
  root.add(vFin);

  const rudderGeo = new THREE.BoxGeometry(0.14, specs.tailH * 0.85, 0.72);
  rudderGeo.translate(0, specs.tailH * 0.42, 0.36);
  geometries.push(rudderGeo);
  const rudder = new THREE.Mesh(rudderGeo, trimMat);
  rudder.position.set(0, r * 0.65, L - 1.15);
  rudder.rotation.x = -0.22;
  root.add(rudder);

  // Horizontal Stabilizers
  const hStabShape = new THREE.Shape();
  hStabShape.moveTo(0, 0);
  hStabShape.lineTo(specs.hStabSpan, 1.8);
  hStabShape.lineTo(specs.hStabSpan, 2.55);
  hStabShape.lineTo(0, 2.1);
  hStabShape.closePath();

  const hStabGeo = new THREE.ExtrudeGeometry(hStabShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  hStabGeo.rotateX(Math.PI / 2);
  geometries.push(hStabGeo);

  const hStabR = new THREE.Mesh(hStabGeo, wingAlloyMat);
  hStabR.position.set(r * 0.3, r * 0.2, L - 2.6);
  hStabR.rotation.z = 0.08;
  root.add(hStabR);

  const hStabL = new THREE.Mesh(hStabGeo, wingAlloyMat);
  hStabL.scale.x = -1;
  hStabL.position.set(-r * 0.3, r * 0.2, L - 2.6);
  hStabL.rotation.z = -0.08;
  root.add(hStabL);

  const elevatorGeo = new THREE.BoxGeometry(specs.hStabSpan * 1.9, 0.08, 0.42);
  geometries.push(elevatorGeo);
  const elevator = new THREE.Mesh(elevatorGeo, accentMat);
  elevator.position.set(0, r * 0.35, L - 0.3);
  root.add(elevator);

  // Tail White Strobe & Dorsal / Belly Anti-Collision Beacons
  const tailBeacon = new THREE.Mesh(navGeo, beaconMat);
  tailBeacon.position.set(0, r * 0.22, L);
  root.add(tailBeacon);

  const dorsalBeacon = new THREE.Mesh(strobeGeo, redBeaconMat);
  dorsalBeacon.position.set(0, r * 1.05, -1.2);
  root.add(dorsalBeacon);

  const bellyBeacon = new THREE.Mesh(strobeGeo, redBeaconMat);
  bellyBeacon.position.set(0, -r * 1.05, 0.4);
  root.add(bellyBeacon);

  // Wing-root & Nose Landing Light Lenses + Volumetric Beam Cones (active when gearDown)
  const landingLightGroup = new THREE.Group();
  const lampGeo = new THREE.SphereGeometry(0.14, 10, 10);
  const coneGeo = new THREE.ConeGeometry(1.9, 15, 14, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  coneGeo.translate(0, 0, -7.5);
  geometries.push(lampGeo, coneGeo);

  [
    { x: -r * 1.05, y: -r * 0.35, z: specs.wingRootZ + 0.4 },
    { x: r * 1.05, y: -r * 0.35, z: specs.wingRootZ + 0.4 },
    { x: 0, y: -r * 0.72, z: -L + 3.0 },
  ].forEach((lp) => {
    const lamp = new THREE.Mesh(lampGeo, landingLampMat);
    lamp.position.set(lp.x, lp.y, lp.z);
    landingLightGroup.add(lamp);

    const beam = new THREE.Mesh(coneGeo, landingConeMat);
    beam.position.set(lp.x, lp.y, lp.z);
    beam.rotation.x = -0.07;
    landingLightGroup.add(beam);
  });
  root.add(landingLightGroup);

  // 5. Retractable Tricycle Landing Gear (Touches ground at y = -AIRLINER_GEAR_OFFSET_Y)
  const gearGroups: Array<{ group: THREE.Group; retractAxis: 'x' | 'z'; dir: number }> = [];
  const strutLen = AIRLINER_GEAR_OFFSET_Y - r * 0.45 - 0.34;
  const strutGeo = new THREE.CylinderGeometry(0.11, 0.09, strutLen, 10);
  strutGeo.translate(0, -strutLen / 2, 0);
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  geometries.push(strutGeo, wheelGeo);

  const addBogie = (x: number, y: number, z: number, dualPairs: boolean, axis: 'x' | 'z', dir: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const strut = new THREE.Mesh(strutGeo, brushedChromeMat);
    g.add(strut);

    const axleY = -strutLen;
    if (dualPairs) {
      [-0.3, 0.3].forEach((dz) => {
        [-0.22, 0.22].forEach((dx) => {
          const w = new THREE.Mesh(wheelGeo, tireMat);
          w.position.set(dx, axleY, dz);
          g.add(w);
        });
      });
    } else {
      [-0.18, 0.18].forEach((dx) => {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(dx, axleY, 0);
        w.scale.setScalar(0.82);
        g.add(w);
      });
    }

    root.add(g);
    gearGroups.push({ group: g, retractAxis: axis, dir });
  };

  // Nose gear + Left & Right Main Gear Bogies
  const gearPivotY = -r * 0.45;
  addBogie(0, gearPivotY, -L + 3.2, false, 'x', 1);
  addBogie(-specs.gearSpanX, gearPivotY, 0.8, true, 'z', -1);
  addBogie(specs.gearSpanX, gearPivotY, 0.8, true, 'z', 1);

  // Smooth control animation state
  let curAileron = 0;
  let curElevator = 0;
  let curRudder = 0;
  let curFlap = 0;
  let curSpoiler = 0;
  let curGearProgress = 1; // 1 = extended, 0 = retracted
  let curWingFlex = 0;
  let curReverser = 0;
  let lightClock = 0;
  const maxWingFlex = modelId === 'b787' ? 0.055 : modelId === 'b747' ? 0.038 : 0.026;

  return {
    root,
    modelId,
    setLivery(livery: LiveryOption) {
      primaryMat.color.set(livery.primaryHex);
      accentMat.color.set(livery.accentHex);
      trimMat.color.set(livery.trimHex);
    },
    updateControls(
      dt: number,
      n1: number,
      pitchInput: number,
      rollInput: number,
      yawInput: number,
      flapStage: 0 | 1 | 2,
      gearDown: boolean,
      spoilersActive: boolean,
      wingLoad = 0.6,
      reverseThrust = false
    ) {
      // Spin turbofan blades proportional to N1%
      const fanSpeed = 6 + n1 * 38;
      for (const rotor of fanRotors) {
        rotor.rotation.z += fanSpeed * dt;
      }

      const k = 1 - Math.exp(-10 * dt);
      curAileron = THREE.MathUtils.lerp(curAileron, rollInput * 0.38, k);
      curElevator = THREE.MathUtils.lerp(curElevator, pitchInput * 0.34, k);
      curRudder = THREE.MathUtils.lerp(curRudder, yawInput * 0.36, k);
      const targetFlap = flapStage === 2 ? 0.55 : flapStage === 1 ? 0.28 : 0;
      curFlap = THREE.MathUtils.lerp(curFlap, targetFlap, 1 - Math.exp(-4.5 * dt));
      curSpoiler = THREE.MathUtils.lerp(curSpoiler, spoilersActive ? 0.65 : 0, k);
      curGearProgress = THREE.MathUtils.lerp(
        curGearProgress,
        gearDown ? 1 : 0,
        1 - Math.exp(-2.8 * dt)
      );
      curWingFlex = THREE.MathUtils.lerp(
        curWingFlex,
        THREE.MathUtils.clamp(wingLoad, -0.25, 1.35) * maxWingFlex,
        1 - Math.exp(-4.8 * dt)
      );
      curReverser = THREE.MathUtils.lerp(curReverser, reverseThrust ? 1 : 0, 1 - Math.exp(-7 * dt));

      wingRightGroup.rotation.z = wingDihedral + curWingFlex;
      wingLeftGroup.rotation.z = -(wingDihedral + curWingFlex);

      for (const sleeve of reverserSleeves) {
        sleeve.position.z = el * 0.08 + curReverser * (el * 0.22);
      }

      const plumeFactor = THREE.MathUtils.clamp((n1 - 0.25) / 0.75, 0, 1) * (1 - curReverser);
      exhaustPlumeMat.opacity = 0.02 + plumeFactor * 0.14;
      const plumeLenScale = 0.35 + plumeFactor * 1.15;
      for (const plume of exhaustPlumes) {
        plume.visible = plumeFactor > 0.04;
        plume.scale.set(0.85 + plumeFactor * 0.25, 0.85 + plumeFactor * 0.25, plumeLenScale);
      }

      aileronLeft.rotation.x = curAileron;
      aileronRight.rotation.x = -curAileron;
      elevator.rotation.x = -curElevator;
      rudder.rotation.y = -curRudder;
      flapLeft.rotation.x = -curFlap;
      flapRight.rotation.x = -curFlap;
      spoilerLeft.rotation.x = curSpoiler;
      spoilerRight.rotation.x = curSpoiler;

      // Animate landing gear retraction cleanly into fuselage/wing-root bays
      const retractedAmt = 1 - curGearProgress;
      for (const gg of gearGroups) {
        if (gg.retractAxis === 'x') {
          gg.group.rotation.x = -retractedAmt * 1.45;
        } else {
          gg.group.rotation.z = gg.dir * retractedAmt * 1.48;
        }
        gg.group.scale.setScalar(0.2 + 0.8 * curGearProgress);
        gg.group.visible = curGearProgress > 0.04;
      }

      // Authentic Aviation Lighting: Red rotating anti-collision beacon, double-flash wingtip strobes & gear landing lights
      lightClock += dt;
      const beaconCycle = lightClock % 1.25;
      const beaconOn = beaconCycle < 0.16;
      dorsalBeacon.visible = beaconOn;
      bellyBeacon.visible = beaconOn;

      const strobeCycle = lightClock % 1.4;
      const strobeOn =
        strobeCycle < 0.07 || (strobeCycle > 0.16 && strobeCycle < 0.23);
      stbdStrobe.visible = strobeOn;
      portStrobe.visible = strobeOn;
      tailBeacon.visible = strobeOn;

      landingLightGroup.visible = curGearProgress > 0.55;
      landingConeMat.opacity = 0.13 * curGearProgress;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
