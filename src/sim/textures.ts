import * as THREE from 'three';

/**
 * Procedural canvas textures for commercial runway, terrain micro-detail,
 * windsock, contact shadow, and airliner cabin windows.
 */

export function createRunwayTexture(
  maxAnisotropy: number,
  labelStart = '09',
  labelEnd = '27'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;

  // Base weathered commercial runway asphalt
  ctx.fillStyle = '#232832';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle aggregate texture
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const v = 28 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Touchdown rubber marks near both thresholds
  const drawTouchdownMarks = (yCenter: number) => {
    const grad = ctx.createRadialGradient(256, yCenter, 12, 256, yCenter, 130);
    grad.addColorStop(0, 'rgba(10, 12, 16, 0.52)');
    grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(90, yCenter - 130, 332, 260);
  };
  drawTouchdownMarks(340);
  drawTouchdownMarks(canvas.height - 340);

  // Crisp white edge stripes
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(24, 16, 10, canvas.height - 32);
  ctx.fillRect(canvas.width - 34, 16, 10, canvas.height - 32);

  // Threshold piano keys
  const stripeCount = 10;
  const stripeW = 20;
  const gap = (canvas.width - 104 - stripeCount * stripeW) / (stripeCount - 1);
  for (let i = 0; i < stripeCount; i++) {
    const x = 52 + i * (stripeW + gap);
    ctx.fillRect(x, 32, stripeW, 105);
    ctx.fillRect(x, canvas.height - 137, stripeW, 105);
  }

  // Runway numbers
  ctx.save();
  ctx.fillStyle = '#F1F5F9';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelStart, canvas.width / 2, canvas.height - 205);
  ctx.translate(canvas.width / 2, 205);
  ctx.rotate(Math.PI);
  ctx.fillText(labelEnd, 0, 0);
  ctx.restore();

  // Centerline dashes
  ctx.fillStyle = '#E2E8F0';
  for (let y = 280; y < canvas.height - 280; y += 88) {
    ctx.fillRect(canvas.width / 2 - 5, y, 10, 48);
  }

  // Aiming point bars & touchdown zone bars
  ctx.fillRect(118, 355, 36, 115);
  ctx.fillRect(canvas.width - 154, 355, 36, 115);
  ctx.fillRect(118, canvas.height - 470, 36, 115);
  ctx.fillRect(canvas.width - 154, canvas.height - 470, 36, 115);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createGrassDetailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#DCE2D5';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 205 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgb(${shade - 10}, ${shade}, ${shade - 14})`;
    ctx.fillRect(x, y, 3, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(42, 42);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createWindsockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const bands = ['#EA580C', '#F8FAFC', '#EA580C', '#F8FAFC', '#EA580C'];
  const bandW = canvas.width / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * bandW, 0, bandW + 1, canvas.height);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.58)');
  grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.25)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createCabinWindowStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Subtle dark slate window line backing
  ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
  ctx.fillRect(0, 14, canvas.width, 36);

  // Rounded passenger windows spaced realistically with emergency exits
  for (let x = 24; x < canvas.width - 28; x += 26) {
    if (x > 460 && x < 515) continue; // Over-wing exit spacing
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(x, 18, 13, 24, 5);
    ctx.fill();

    // Subtle sky reflection tint on upper glass
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.beginPath();
    ctx.roundRect(x + 2, 20, 9, 8, 3);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}
