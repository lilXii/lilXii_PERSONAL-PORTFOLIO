import * as THREE from 'three';

// The approved dot-matrix lettering: lowercase l is a single straight column.
const glyphs: Record<string, readonly string[]> = {
  l: ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
};

export function createPixelSign(anisotropy: number) {
  const sign = new THREE.Group();
  sign.name = 'wall-pixel-sign';
  const width = 4.5, height = width * 248 / 590, bevel = width * 7 / 590;
  const halfWidth = width / 2 - bevel, halfHeight = height / 2 - bevel;
  const outline = new THREE.Shape();
  outline.moveTo(-halfWidth, -halfHeight);
  outline.lineTo(halfWidth, -halfHeight);
  outline.lineTo(halfWidth, halfHeight);
  outline.lineTo(-halfWidth, halfHeight);
  outline.closePath();
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth: 0.12, steps: 1, bevelEnabled: true, bevelSegments: 1, bevelSize: bevel, bevelThickness: 0.025 }),
    new THREE.MeshStandardMaterial({ color: '#303b43', metalness: 0.45, roughness: 0.65 }),
  );
  frame.castShadow = frame.receiveShadow = true;
  sign.add(frame);

  // One opaque texture keeps every LED on the same surface and avoids hundreds
  // of individual meshes. Mipmaps and anisotropy keep oblique orbit views stable.
  const canvas = document.createElement('canvas');
  canvas.width = 1152; canvas.height = 468;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#080f12'; ctx.fillRect(0, 0, 576, 234);
  ctx.fillStyle = '#253239';
  for (let x = 2.5; x < 576; x += 5) for (let y = 2.5; y < 234; y += 5) {
    ctx.beginPath(); ctx.arc(x, y, 0.7, 0, Math.PI * 2); ctx.fill();
  }
  const lettering = (label: string, centerX: number, y: number, pitch: number, color: string, glow: boolean) => {
    // Center the visible LEDs, not the empty columns around the narrow l / i.
    const litColumns = [...label].flatMap((character, index) => glyphs[character].flatMap(row =>
      [...row].flatMap((cell, column) => cell === '1' ? [index * 7 + column] : [])));
    const x = centerX - (Math.min(...litColumns) + Math.max(...litColumns) + 1) * pitch / 2;
    for (const lit of [false, true]) {
      ctx.fillStyle = lit ? color : '#1b2b29';
      ctx.shadowColor = glow && lit ? '#b7f87a70' : 'transparent';
      ctx.shadowBlur = glow && lit ? 6.4 : 0;
      [...label].forEach((character, index) => {
        glyphs[character].forEach((row, rowIndex) => [...row].forEach((cell, column) => {
          if ((cell === '1') !== lit) return;
          ctx.beginPath();
          ctx.roundRect(x + (index * 7 + column + 0.15) * pitch, y + (rowIndex + 0.15) * pitch, pitch * 0.7, pitch * 0.7, pitch * 0.1);
          ctx.fill();
        }));
      });
    }
    ctx.shadowBlur = 0;
  };
  lettering('lilXii', 288, 32, 12.5, '#b7f87a', true);
  ctx.fillStyle = '#30414a'; ctx.fillRect(38, 144, 500, 1);
  ['AI', 'XR', 'UX'].forEach((label, index) => {
    lettering(label, 38 + 500 * (index + 0.5) / 3, 170, 4, '#e7f2ed', false);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, anisotropy);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(halfWidth * 2, halfHeight * 2),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  face.name = 'wall-pixel-sign-face';
  face.position.z = 0.147;
  sign.add(face);
  return sign;
}
