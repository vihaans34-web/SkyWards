import * as THREE from 'three';
import type { AirlinerModelId, FlightTelemetry } from '../types/flight';

export interface CockpitInteriorRig {
  group: THREE.Group;
  eyeLocalPos: THREE.Vector3;
  lookLocalTarget: THREE.Vector3;
  update: (
    dt: number,
    pitchInput: number,
    rollInput: number,
    throttle: number,
    flapStage: 0 | 1 | 2,
    gearDown: boolean,
    spoilersActive: boolean,
    telemetry: FlightTelemetry,
    modelId: AirlinerModelId
  ) => void;
  dispose: () => void;
}

export function createCockpitInterior(maxAnisotropy: number): CockpitInteriorRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Boeing flight deck palette (matte slate & charcoal anti-glare)
  const panelGreyMat = new THREE.MeshStandardMaterial({
    color: 0x333c4a,
    roughness: 0.72,
    metalness: 0.15,
  });
  const glareshieldMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.85,
    metalness: 0.08,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x222934,
    roughness: 0.6,
    metalness: 0.28,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.45,
    metalness: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.2,
    metalness: 0.88,
  });
  const accentKnobMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.1,
  });
  const glassPaneMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.05,
    metalness: 0.05,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
  });
  const gearLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  materials.push(
    panelGreyMat,
    glareshieldMat,
    frameMat,
    darkMetalMat,
    chromeMat,
    accentKnobMat,
    glassPaneMat,
    gearLedMat
  );

  // 1. Live Canvas Avionics Display (Captain PFD + ND + Center EICAS)
  const avionicsCanvas = document.createElement('canvas');
  avionicsCanvas.width = 1024;
  avionicsCanvas.height = 384;
  const ctx = avionicsCanvas.getContext('2d')!;
  const avionicsTex = new THREE.CanvasTexture(avionicsCanvas);
  avionicsTex.colorSpace = THREE.SRGBColorSpace;
  avionicsTex.anisotropy = maxAnisotropy;
  textures.push(avionicsTex);

  const screenMat = new THREE.MeshBasicMaterial({
    map: avionicsTex,
  });
  materials.push(screenMat);

  // 2. Cockpit Shell, Floor & Framed Windshield Pillars
  const floorGeo = new THREE.BoxGeometry(2.8, 0.08, 2.2);
  geometries.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, glareshieldMat);
  floor.position.set(0, -0.58, -0.1);
  group.add(floor);

  // Lower nose bulkhead below main panel
  const bulkheadGeo = new THREE.BoxGeometry(2.6, 0.75, 0.18);
  geometries.push(bulkheadGeo);
  const bulkhead = new THREE.Mesh(bulkheadGeo, panelGreyMat);
  bulkhead.position.set(0, -0.24, -0.92);
  group.add(bulkhead);

  // Side walls below side windows
  const sideWallGeo = new THREE.BoxGeometry(0.14, 0.85, 2.1);
  geometries.push(sideWallGeo);
  [-1.28, 1.28].forEach((x) => {
    const sw = new THREE.Mesh(sideWallGeo, panelGreyMat);
    sw.position.set(x, -0.16, -0.05);
    group.add(sw);
  });

  // Windshield Frame: Center Post, Left/Right A-Pillars, Upper Brow, Lower Sill
  const centerPostGeo = new THREE.BoxGeometry(0.065, 0.88, 0.08);
  geometries.push(centerPostGeo);
  const centerPost = new THREE.Mesh(centerPostGeo, frameMat);
  centerPost.position.set(0, 0.54, -0.82);
  centerPost.rotation.x = 0.46;
  group.add(centerPost);

  const aPillarGeo = new THREE.BoxGeometry(0.075, 0.92, 0.09);
  geometries.push(aPillarGeo);
  const leftPillar = new THREE.Mesh(aPillarGeo, frameMat);
  leftPillar.position.set(-0.98, 0.52, -0.68);
  leftPillar.rotation.x = 0.44;
  leftPillar.rotation.z = -0.18;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(aPillarGeo, frameMat);
  rightPillar.position.set(0.98, 0.52, -0.68);
  rightPillar.rotation.x = 0.44;
  rightPillar.rotation.z = 0.18;
  group.add(rightPillar);

  // Side rear pillars
  const bPillarGeo = new THREE.BoxGeometry(0.08, 0.9, 0.1);
  geometries.push(bPillarGeo);
  [-1.24, 1.24].forEach((x) => {
    const bp = new THREE.Mesh(bPillarGeo, frameMat);
    bp.position.set(x, 0.5, 0.25);
    group.add(bp);
  });

  // Upper windshield brow & Overhead Switch Panel
  const browGeo = new THREE.BoxGeometry(2.3, 0.12, 0.34);
  geometries.push(browGeo);
  const brow = new THREE.Mesh(browGeo, frameMat);
  brow.position.set(0, 0.9, -0.52);
  group.add(brow);

  const overheadGeo = new THREE.BoxGeometry(1.15, 0.09, 0.85);
  geometries.push(overheadGeo);
  const overhead = new THREE.Mesh(overheadGeo, panelGreyMat);
  overhead.position.set(0, 0.98, 0.02);
  overhead.rotation.x = 0.14;
  group.add(overhead);

  // Subtle overhead toggle switches
  const switchGeo = new THREE.BoxGeometry(0.03, 0.025, 0.04);
  geometries.push(switchGeo);
  for (let row = 0; row < 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const sw = new THREE.Mesh(switchGeo, col % 2 === 0 ? chromeMat : accentKnobMat);
      sw.position.set(col * 0.12, 0.92, -0.18 + row * 0.18);
      group.add(sw);
    }
  }

  // Subtle tinted front windshield glass panes
  const paneGeo = new THREE.PlaneGeometry(0.96, 0.82);
  geometries.push(paneGeo);
  [-0.49, 0.49].forEach((x, idx) => {
    const pane = new THREE.Mesh(paneGeo, glassPaneMat);
    pane.position.set(x, 0.54, -0.78);
    pane.rotation.x = 0.46;
    pane.rotation.y = idx === 0 ? 0.14 : -0.14;
    group.add(pane);
  });

  // 3. Glareshield Hood & Autopilot MCP (Mode Control Panel)
  const glareTopGeo = new THREE.BoxGeometry(2.35, 0.07, 0.46);
  geometries.push(glareTopGeo);
  const glareTop = new THREE.Mesh(glareTopGeo, glareshieldMat);
  glareTop.position.set(0, 0.14, -0.72);
  group.add(glareTop);

  const mcpGeo = new THREE.BoxGeometry(1.42, 0.11, 0.14);
  geometries.push(mcpGeo);
  const mcp = new THREE.Mesh(mcpGeo, panelGreyMat);
  mcp.position.set(0, 0.08, -0.62);
  mcp.rotation.x = -0.25;
  group.add(mcp);

  // MCP rotary knobs
  const knobGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.025, 12);
  knobGeo.rotateX(Math.PI / 2);
  geometries.push(knobGeo);
  [-0.48, -0.26, -0.05, 0.18, 0.42].forEach((kx) => {
    const knob = new THREE.Mesh(knobGeo, chromeMat);
    knob.position.set(kx, 0.08, -0.54);
    group.add(knob);
  });

  // 4. Main Instrument Panel + Live Glass Screens (Captain PFD/ND + Center EICAS + FO Display)
  const mainPanelGeo = new THREE.BoxGeometry(2.32, 0.46, 0.12);
  geometries.push(mainPanelGeo);
  const mainPanel = new THREE.Mesh(mainPanelGeo, panelGreyMat);
  mainPanel.position.set(0, -0.15, -0.78);
  mainPanel.rotation.x = -0.18;
  group.add(mainPanel);

  // Helper to slice UVs onto the single avionics canvas texture
  const makeScreenMesh = (
    w: number,
    h: number,
    u0: number,
    u1: number,
    x: number,
    y: number,
    z: number
  ) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      uv.setX(i, u0 + u * (u1 - u0));
    }
    geometries.push(g);
    const bezelGeo = new THREE.BoxGeometry(w + 0.028, h + 0.028, 0.025);
    geometries.push(bezelGeo);
    const bezel = new THREE.Mesh(bezelGeo, darkMetalMat);
    bezel.position.set(x, y, z - 0.012);
    bezel.rotation.x = -0.18;
    group.add(bezel);

    const mesh = new THREE.Mesh(g, screenMat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = -0.18;
    group.add(mesh);
  };

  // Captain PFD (left), Captain ND (inner-left), Center EICAS, First Officer PFD (right)
  makeScreenMesh(0.32, 0.30, 0.0, 0.33, -0.72, -0.13, -0.71);
  makeScreenMesh(0.32, 0.30, 0.33, 0.66, -0.35, -0.13, -0.71);
  makeScreenMesh(0.28, 0.28, 0.66, 1.0, 0.0, -0.13, -0.71);
  makeScreenMesh(0.32, 0.30, 0.33, 0.66, 0.38, -0.13, -0.71);
  makeScreenMesh(0.32, 0.30, 0.0, 0.33, 0.74, -0.13, -0.71);

  // Landing Gear Lever on right side of center panel
  const gearLeverGroup = new THREE.Group();
  gearLeverGroup.position.set(0.19, -0.08, -0.7);
  const gStemGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.09, 8);
  gStemGeo.rotateX(Math.PI / 2);
  gStemGeo.translate(0, 0, 0.045);
  const gWheelGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12);
  gWheelGeo.rotateZ(Math.PI / 2);
  gWheelGeo.translate(0, 0, 0.09);
  const gLedGeo = new THREE.BoxGeometry(0.045, 0.018, 0.01);
  geometries.push(gStemGeo, gWheelGeo, gLedGeo);
  gearLeverGroup.add(
    new THREE.Mesh(gStemGeo, chromeMat),
    new THREE.Mesh(gWheelGeo, accentKnobMat)
  );
  const gearLed = new THREE.Mesh(gLedGeo, gearLedMat);
  gearLed.position.set(0, 0.055, 0.01);
  gearLeverGroup.add(gearLed);
  group.add(gearLeverGroup);

  // 5. Center Throttle Pedestal & Moving Levers
  const pedestalGeo = new THREE.BoxGeometry(0.48, 0.36, 0.95);
  geometries.push(pedestalGeo);
  const pedestal = new THREE.Mesh(pedestalGeo, panelGreyMat);
  pedestal.position.set(0, -0.4, -0.32);
  group.add(pedestal);

  const quadrantTopGeo = new THREE.BoxGeometry(0.42, 0.06, 0.48);
  geometries.push(quadrantTopGeo);
  const quadrantTop = new THREE.Mesh(quadrantTopGeo, darkMetalMat);
  quadrantTop.position.set(0, -0.21, -0.44);
  group.add(quadrantTop);

  // Moving Throttle Levers (2 levers for 737/787, or 4 when 747!)
  const thrustLevers: THREE.Group[] = [];
  const leverArmGeo = new THREE.BoxGeometry(0.016, 0.16, 0.022);
  leverArmGeo.translate(0, 0.08, 0);
  const leverHandleGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.065, 10);
  leverHandleGeo.rotateZ(Math.PI / 2);
  leverHandleGeo.translate(0, 0.16, 0);
  geometries.push(leverArmGeo, leverHandleGeo);

  [-0.075, -0.025, 0.025, 0.075].forEach((lx) => {
    const lv = new THREE.Group();
    lv.position.set(lx, -0.19, -0.46);
    lv.add(
      new THREE.Mesh(leverArmGeo, chromeMat),
      new THREE.Mesh(leverHandleGeo, glareshieldMat)
    );
    group.add(lv);
    thrustLevers.push(lv);
  });

  // Flap Lever (right side of pedestal) & Speedbrake Lever (left side)
  const flapLever = new THREE.Group();
  flapLever.position.set(0.15, -0.19, -0.44);
  flapLever.add(
    new THREE.Mesh(leverArmGeo, chromeMat),
    new THREE.Mesh(leverHandleGeo, accentKnobMat)
  );
  flapLever.scale.setScalar(0.8);
  group.add(flapLever);

  const spoilerLever = new THREE.Group();
  spoilerLever.position.set(-0.15, -0.19, -0.44);
  spoilerLever.add(
    new THREE.Mesh(leverArmGeo, chromeMat),
    new THREE.Mesh(leverHandleGeo, accentKnobMat)
  );
  spoilerLever.scale.setScalar(0.8);
  group.add(spoilerLever);

  // 6. Dual Boeing W-Shaped Control Yokes (Captain + First Officer)
  const makeYoke = (x: number): { column: THREE.Group; wheel: THREE.Group } => {
    const column = new THREE.Group();
    column.position.set(x, -0.55, -0.42);

    const shaftGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.44, 12);
    shaftGeo.translate(0, 0.22, 0);
    geometries.push(shaftGeo);
    column.add(new THREE.Mesh(shaftGeo, darkMetalMat));

    const wheel = new THREE.Group();
    wheel.position.set(0, 0.43, 0.03);

    const hubGeo = new THREE.BoxGeometry(0.11, 0.08, 0.06);
    const barGeo = new THREE.BoxGeometry(0.28, 0.036, 0.032);
    const gripGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.16, 10);
    gripGeo.translate(0, 0.07, 0);
    geometries.push(hubGeo, barGeo, gripGeo);

    wheel.add(new THREE.Mesh(hubGeo, glareshieldMat));
    const bar = new THREE.Mesh(barGeo, glareshieldMat);
    bar.position.y = -0.02;
    wheel.add(bar);

    const gripL = new THREE.Mesh(gripGeo, glareshieldMat);
    gripL.position.set(-0.145, -0.02, 0);
    gripL.rotation.z = 0.14;
    wheel.add(gripL);

    const gripR = new THREE.Mesh(gripGeo, glareshieldMat);
    gripR.position.set(0.145, -0.02, 0);
    gripR.rotation.z = -0.14;
    wheel.add(gripR);

    column.add(wheel);
    group.add(column);
    return { column, wheel };
  };

  const captainYoke = makeYoke(-0.54);
  const foYoke = makeYoke(0.54);

  // Captain & FO Seatbacks behind camera
  const seatGeo = new THREE.BoxGeometry(0.48, 0.72, 0.14);
  geometries.push(seatGeo);
  [-0.54, 0.54].forEach((sx) => {
    const seat = new THREE.Mesh(seatGeo, panelGreyMat);
    seat.position.set(sx, -0.15, 0.45);
    group.add(seat);
  });

  // Eye camera coordinates (Captain's seat looking straight over the glareshield & out the windshield)
  const eyeLocalPos = new THREE.Vector3(-0.48, 0.36, -0.02);
  const lookLocalTarget = new THREE.Vector3(-0.38, 0.16, -28);

  let screenTimer = 0;
  let curYokePitch = 0;
  let curYokeRoll = 0;
  let curThrottle = 0.72;

  const drawAvionics = (
    t: FlightTelemetry,
    modelId: AirlinerModelId
  ) => {
    // Clear black glass background
    ctx.fillStyle = '#05080F';
    ctx.fillRect(0, 0, 1024, 384);

    // --- 1. PFD (0..338) ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(8, 8, 322, 368);
    ctx.clip();

    // Artificial Horizon inside center box (x: 82..256, y: 40..280)
    const cx = 169;
    const cy = 160;
    ctx.save();
    ctx.beginPath();
    ctx.rect(84, 42, 170, 220);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate((-t.rollDeg * Math.PI) / 180);
    const pitchPx = Math.max(-70, Math.min(70, t.pitchDeg * 3.5));
    ctx.translate(0, pitchPx);

    ctx.fillStyle = '#0284C7';
    ctx.fillRect(-200, -240, 400, 240);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-200, 0, 400, 240);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-180, 0);
    ctx.lineTo(180, 0);
    ctx.stroke();

    // Pitch ladder marks
    ctx.lineWidth = 1.5;
    [-35, -18, 18, 35].forEach((py) => {
      ctx.beginPath();
      ctx.moveTo(-24, py);
      ctx.lineTo(24, py);
      ctx.stroke();
    });
    ctx.restore();

    // Fixed yellow aircraft symbol
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy);
    ctx.lineTo(cx - 8, cy);
    ctx.lineTo(cx, cy + 7);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx + 26, cy);
    ctx.stroke();

    // Magenta Boeing Flight Director (FD) Crossbars when AP / NAV / APR engaged
    if (t.autopilotOn || t.aprHold) {
      const fdPitchErrPx = Math.max(-55, Math.min(55, (t.pitchDeg - t.fdPitchDeg) * 3.5));
      const fdRollErrPx = Math.max(-50, Math.min(50, (t.fdRollDeg - t.rollDeg) * 1.8));
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy + fdPitchErrPx);
      ctx.lineTo(cx + 34, cy + fdPitchErrPx);
      ctx.moveTo(cx + fdRollErrPx, cy - 34);
      ctx.lineTo(cx + fdRollErrPx, cy + 34);
      ctx.stroke();
    }

    // Speed tape (left) & Altitude tape (right)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(14, 42, 62, 220);
    ctx.fillRect(262, 42, 64, 220);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(t.airspeedKts), 45, 158);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '12px sans-serif';
    ctx.fillText('KTS', 45, 178);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(String(t.altitudeFt), 294, 158);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '12px sans-serif';
    ctx.fillText('FT', 294, 178);

    // Digital Vertical Speed readout & Radio Altimeter below 1500 FT AGL
    ctx.fillStyle = t.verticalSpeedFpm >= 0 ? '#34D399' : '#FBBF24';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(
      `${t.verticalSpeedFpm >= 0 ? '+' : ''}${t.verticalSpeedFpm}`,
      294,
      248
    );

    if (t.aglFt <= 1500) {
      ctx.fillStyle = t.aglFt <= 100 ? '#34D399' : '#F8FAFC';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`RA ${t.aglFt}`, cx, 248);
    }

    // Heading readout at bottom of PFD
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(110, 290, 118, 42);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(110, 290, 118, 42);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`${String(t.headingDeg).padStart(3, '0')}°`, 169, 318);

    // Autopilot & Autothrottle FMA Annunciator at top of PFD
    if (t.autopilotOn || t.autothrottleOn || t.aprHold) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(76, 12, 186, 24);
      ctx.fillStyle = t.aprHold ? '#E879F9' : '#22D3EE';
      ctx.font = 'bold 12px monospace';
      const parts: string[] = [];
      if (t.autothrottleOn) parts.push(`A/T ${t.atTargetKts}`);
      if (t.aprHold) {
        parts.push(t.ilsRunwayName ? 'APR CAP' : 'APR ARM');
      } else if (t.autopilotOn) {
        parts.push(`${t.navHold ? 'NAV' : 'AP'} ${t.apTargetAltFt}`);
      }
      ctx.fillText(parts.join(' · '), 169, 29);
    }

    if (t.takeoffCallout && t.onGround) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(102, 340, 134, 24);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(t.takeoffCallout, 169, 357);
    } else if (t.approachCallout && !t.onGround) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(102, 340, 134, 24);
      ctx.fillStyle = t.approachCallout.includes('FLARE') ? '#34D399' : '#FBBF24';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(t.approachCallout, 169, 357);
    }

    // ILS Localizer & Glideslope Diamonds on PFD when aligned for landing
    if (t.ilsLocalizer !== null && t.ilsGlideslope !== null) {
      // Localizer bar below attitude horizon
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 56, 274);
      ctx.lineTo(cx + 56, 274);
      ctx.stroke();

      const locX = cx + t.ilsLocalizer * 52;
      ctx.fillStyle = '#E879F9';
      ctx.beginPath();
      ctx.moveTo(locX, 267);
      ctx.lineTo(locX + 7, 274);
      ctx.lineTo(locX, 281);
      ctx.lineTo(locX - 7, 274);
      ctx.closePath();
      ctx.fill();

      // Glideslope bar right of attitude horizon
      ctx.beginPath();
      ctx.moveTo(252, cy - 58);
      ctx.lineTo(252, cy + 58);
      ctx.stroke();

      const gsY = cy + t.ilsGlideslope * 54;
      ctx.beginPath();
      ctx.moveTo(252, gsY - 7);
      ctx.lineTo(259, gsY);
      ctx.lineTo(252, gsY + 7);
      ctx.lineTo(245, gsY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // --- 2. Navigation Display ND (346..668) ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(346, 8, 322, 368);
    ctx.clip();

    const ndX = 507;
    const ndY = 235;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    [70, 130, 190].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(ndX, ndY, rad, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });

    // Ownship triangle
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ndX, ndY - 12);
    ctx.lineTo(ndX - 10, ndY + 10);
    ctx.lineTo(ndX + 10, ndY + 10);
    ctx.closePath();
    ctx.stroke();

    // Bearing Pointer Needle toward selected Nav Waypoint
    const relBearingRad = ((t.navBearingDeg - t.headingDeg) * Math.PI) / 180;
    const ptrLen = 152;
    const tx = ndX + Math.sin(relBearingRad) * ptrLen;
    const ty = ndY - Math.cos(relBearingRad) * ptrLen;
    ctx.save();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(ndX, ndY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(tx, ty, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Heading, Ground speed, Wind & Destination DME readout
    ctx.fillStyle = '#22C55E';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`GS ${t.airspeedKts}`, 364, 38);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`WND ${t.windFromDeg}°/${t.windSpeedKts}`, 364, 62);
    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${t.navTargetName} ${t.navDistNm.toFixed(1)}NM`, 364, 356);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`TRK ${String(t.headingDeg).padStart(3, '0')}°`, 650, 38);
    if (t.ilsRunwayName) {
      ctx.fillStyle = '#E879F9';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('ILS ACTIVE', 650, 62);
    }
    ctx.restore();

    // --- 3. Center EICAS Engine & Config Display (682..1016) ---
    ctx.save();
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    const label = modelId === 'b747' ? 'B747-400' : modelId === 'b787' ? 'B787-9' : 'B737-800';
    ctx.fillText(label, 700, 40);

    const fltMins = Math.floor(t.flightTimeSec / 60);
    const fltSecs = Math.floor(t.flightTimeSec % 60);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `FLT ${String(fltMins).padStart(2, '0')}:${String(fltSecs).padStart(2, '0')}`,
      980,
      40
    );
    ctx.textAlign = 'left';

    // N1 Thrust Gauge Bar
    ctx.fillStyle = '#94A3B8';
    ctx.font = '14px sans-serif';
    ctx.fillText('N1 THRUST', 700, 92);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(700, 108, 280, 26);
    ctx.fillStyle = t.n1Pct > 90 ? '#F59E0B' : '#22C55E';
    ctx.fillRect(700, 108, (280 * t.n1Pct) / 100, 26);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${t.n1Pct}%`, 980, 92);

    // Flaps & Gear Boxes
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '14px sans-serif';
    ctx.fillText('FLAPS', 700, 195);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(t.flapStage === 2 ? '25°' : t.flapStage === 1 ? '10°' : 'UP', 700, 228);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '14px sans-serif';
    ctx.fillText('LANDING GEAR', 840, 195);
    ctx.fillStyle = t.gearDown ? '#22C55E' : '#94A3B8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(t.gearDown ? 'DOWN' : 'UP', 840, 228);

    // VSI & Status
    ctx.fillStyle = '#94A3B8';
    ctx.font = '14px sans-serif';
    ctx.fillText('VERTICAL SPEED', 700, 290);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${t.verticalSpeedFpm >= 0 ? '+' : ''}${t.verticalSpeedFpm} FPM`, 700, 320);

    if (t.reverseThrust) {
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('REV THRUST', 700, 358);
    } else if (t.stallWarning) {
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('LOW AIRSPEED', 700, 358);
    } else if (t.braking) {
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('SPEEDBRAKE', 700, 358);
    } else if (t.autopilotOn) {
      ctx.fillStyle = '#22D3EE';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('AUTOPILOT ENGAGED', 700, 358);
    }
    ctx.restore();

    avionicsTex.needsUpdate = true;
  };

  return {
    group,
    eyeLocalPos,
    lookLocalTarget,
    update(
      dt,
      pitchInput,
      rollInput,
      throttle,
      flapStage,
      gearDown,
      spoilersActive,
      telemetry,
      modelId
    ) {
      const k = 1 - Math.exp(-12 * dt);
      curYokePitch = THREE.MathUtils.lerp(curYokePitch, pitchInput, k);
      curYokeRoll = THREE.MathUtils.lerp(curYokeRoll, rollInput, k);
      curThrottle = THREE.MathUtils.lerp(curThrottle, throttle, k);

      // Animate both Captain and First Officer yokes cleanly
      // Pulling back (pitchInput > 0) tilts column aft (+rotation.x)
      captainYoke.column.rotation.x = curYokePitch * 0.18;
      captainYoke.wheel.rotation.z = -curYokeRoll * 0.52;
      foYoke.column.rotation.x = curYokePitch * 0.18;
      foYoke.wheel.rotation.z = -curYokeRoll * 0.52;

      // Thrust levers (show 4 levers for 747, 2 middle levers for 737/787)
      const isQuad = modelId === 'b747';
      thrustLevers.forEach((lv, i) => {
        lv.visible = isQuad || i === 1 || i === 2;
        lv.rotation.x = (0.35 - curThrottle * 0.78);
      });

      flapLever.rotation.x = flapStage === 2 ? 0.35 : flapStage === 1 ? 0.0 : -0.32;
      spoilerLever.rotation.x = spoilersActive ? 0.35 : -0.32;
      gearLeverGroup.rotation.x = gearDown ? 0.25 : -0.25;
      gearLedMat.color.setHex(gearDown ? 0x22c55e : 0x475569);

      screenTimer += dt;
      if (screenTimer >= 0.08) {
        screenTimer = 0;
        drawAvionics(telemetry, modelId);
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
