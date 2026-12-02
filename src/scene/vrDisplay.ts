import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Vec = [number, number, number];

/** A generic VR kit on a garage flight case, authored at the existing exhibit scale. */
export function createVRDisplay() {
  const display = new THREE.Group();
  display.name = 'vr-equipment-display';
  const surface = (color: string, metalness = 0.12, roughness = 0.65) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: true });
  const materials = {
    shell: surface('#dce5e8'), edge: surface('#aebfc7'), strap: surface('#667783'),
    rubber: surface('#121920', 0, 0.95), body: surface('#202832', 0.3),
    lid: surface('#2c3741', 0.25), rail: surface('#54636f', 0.65, 0.4),
    metal: surface('#99a8b0', 0.7, 0.35), sensor: surface('#152936', 0.45, 0.2),
    light: new THREE.MeshBasicMaterial({ color: '#53d9ed', toneMapped: false }),
  };
  const mesh = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(...position); parent.add(part); return part;
  };
  const box = (parent: THREE.Object3D, position: Vec, size: Vec, material: THREE.Material) =>
    mesh(parent, new THREE.BoxGeometry(...size), material, position);
  const clippedOutline = (width: number, height: number, corner: number) => {
    const x = width / 2, y = height / 2;
    return new THREE.Shape([
      [-x + corner, -y], [x - corner, -y], [x, -y + corner], [x, y - corner],
      [x - corner, y], [-x + corner, y], [-x, y - corner], [-x, -y + corner],
    ].map(([px, py]) => new THREE.Vector2(px, py)));
  };
  const extrude = (shape: THREE.Shape, depth: number, bevel: number) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2, steps: 1, bevelEnabled: bevel > 0,
      bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 8,
    });
    geometry.translate(0, 0, -depth / 2 + bevel);
    return geometry;
  };
  const panel = (parent: THREE.Object3D, position: Vec, size: Vec, material: THREE.Material, corner = 0.035) =>
    mesh(parent, extrude(clippedOutline(size[0], size[1], corner), size[2], Math.min(0.015, size[2] / 4)), material, position);
  const link = (parent: THREE.Object3D, from: Vec, to: Vec, width: number, depth: number, material: THREE.Material) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const part = mesh(parent, new THREE.BoxGeometry(width, a.distanceTo(b), depth), material, [0, 0, 0]);
    part.position.copy(a).add(b).multiplyScalar(0.5);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return part;
  };

  // Low flight case: restrained metal edges, rubber feet, latches and a carry handle.
  for (const x of [-0.59, 0.59]) for (const z of [-0.4, 0.4])
    box(display, [x, 0.045, z], [0.2, 0.09, 0.19], materials.rubber);
  panel(display, [0, 0.35, 0], [1.5, 0.55, 1.08], materials.body, 0.07);
  panel(display, [0, 0.66, 0], [1.53, 0.12, 1.1], materials.lid, 0.035);
  for (const y of [0.13, 0.59]) {
    box(display, [0, y, 0.551], [1.4, 0.035, 0.025], materials.rail);
    box(display, [0, y, -0.551], [1.4, 0.035, 0.025], materials.rail);
    for (const x of [-0.751, 0.751]) box(display, [x, y, 0], [0.025, 0.035, 1.0], materials.rail);
  }
  for (const x of [-0.7, 0.7]) for (const z of [-0.51, 0.51]) {
    box(display, [x, 0.18, z], [0.13, 0.16, 0.11], materials.metal);
    box(display, [x, 0.61, z], [0.12, 0.12, 0.1], materials.metal);
  }
  for (const x of [-0.46, 0.46]) {
    panel(display, [x, 0.51, 0.568], [0.13, 0.21, 0.045], materials.rail, 0.015);
    box(display, [x, 0.53, 0.598], [0.075, 0.09, 0.035], materials.metal);
  }
  for (const x of [-0.19, 0.19]) box(display, [x, 0.35, 0.59], [0.075, 0.1, 0.08], materials.metal);
  box(display, [0, 0.32, 0.65], [0.39, 0.065, 0.065], materials.rubber);
  box(display, [0, 0.665, 0.558], [0.56, 0.018, 0.012], materials.light);

  // Pixel-textured anti-slip lid insert, kept dark so the headset remains the focus.
  const padCanvas = document.createElement('canvas'); padCanvas.width = padCanvas.height = 32;
  const padContext = padCanvas.getContext('2d')!;
  padContext.fillStyle = '#18222b'; padContext.fillRect(0, 0, 32, 32);
  for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x += 4) {
    padContext.fillStyle = (x + y) % 8 ? '#202c35' : '#121b22'; padContext.fillRect(x, y, 2, 2);
  }
  const padTexture = new THREE.CanvasTexture(padCanvas);
  padTexture.colorSpace = THREE.SRGBColorSpace; padTexture.magFilter = THREE.NearestFilter;
  padTexture.wrapS = padTexture.wrapT = THREE.RepeatWrapping; padTexture.repeat.set(3, 2);
  const padMaterial = surface('#ffffff', 0, 0.95); padMaterial.map = padTexture;
  box(display, [0, 0.728, 0], [1.28, 0.018, 0.88], padMaterial);
  box(display, [0, 0.76, -0.17], [0.44, 0.05, 0.35], materials.rail);
  box(display, [0, 1.1, -0.22], [0.14, 0.66, 0.14], materials.rail);
  panel(display, [0, 1.43, -0.2], [0.4, 0.11, 0.34], materials.rubber);

  // The shell, face gasket, rear halo and crown strap move as one assembly.
  const headset = new THREE.Group();
  headset.position.set(0, 1.62, 0.06); headset.rotation.set(-0.13, -0.18, -0.04); display.add(headset);
  const shellShape = new THREE.Shape([
    [-0.49, 0.12], [-0.4, 0.22], [0.4, 0.22], [0.49, 0.12], [0.46, -0.12],
    [0.35, -0.21], [0.14, -0.21], [0.08, -0.12], [-0.08, -0.12], [-0.14, -0.21],
    [-0.35, -0.21], [-0.46, -0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  mesh(headset, extrude(shellShape, 0.36, 0.035), materials.shell, [0, 0, 0.04]);
  const gasket = mesh(headset, extrude(shellShape, 0.1, 0.025), materials.rubber, [0, -0.015, -0.21]);
  gasket.scale.set(1.04, 1.06, 1);
  // Three dark sensor windows read as optics, rather than a rectangular monitor.
  for (const x of [-0.29, 0, 0.29]) {
    panel(headset, [x, 0.035, 0.229], [0.1, 0.19, 0.024], materials.rubber, 0.035);
    for (const y of [-0.01, 0.08]) {
      const lens = mesh(headset, new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10), materials.sensor, [x, y, 0.247]);
      lens.rotation.x = Math.PI / 2;
    }
  }
  box(headset, [0.39, 0.09, 0.235], [0.025, 0.018, 0.014], materials.light);
  for (const x of [-0.22, 0.22]) {
    const eyecup = mesh(headset, new THREE.CylinderGeometry(0.12, 0.115, 0.02, 12), materials.sensor, [x, 0.015, -0.27]);
    eyecup.rotation.x = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    box(headset, [side * 0.5, 0.055, -0.23], [0.09, 0.12, 0.39], materials.edge);
    const hinge = mesh(headset, new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12), materials.rail, [side * 0.55, 0.055, -0.08]);
    hinge.rotation.z = Math.PI / 2;
  }
  const halo = new THREE.Shape();
  const inner = new THREE.Path();
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const angle = i / segments * Math.PI * 2;
    const x = Math.cos(angle), y = Math.sin(angle);
    if (i === 0) { halo.moveTo(x * 0.56, y * 0.47); inner.moveTo(x * 0.495, -y * 0.405); }
    else { halo.lineTo(x * 0.56, y * 0.47); inner.lineTo(x * 0.495, -y * 0.405); }
  }
  halo.closePath(); inner.closePath(); halo.holes.push(inner);
  const headband = mesh(headset, extrude(halo, 0.105, 0), materials.strap, [0, 0.1, -0.51]);
  headband.rotation.x = Math.PI / 2;
  const crown: Vec[] = [[0, 0.2, -0.1], [0, 0.43, -0.27], [0, 0.51, -0.5], [0, 0.43, -0.76], [0, 0.16, -0.95]];
  for (let i = 1; i < crown.length; i++) link(headset, crown[i - 1], crown[i], 0.13, 0.055, materials.edge);
  panel(headset, [0, 0.09, -0.97], [0.38, 0.2, 0.08], materials.rubber);
  const dial = mesh(headset, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), materials.metal, [0, 0.09, -1.04]);
  dial.rotation.x = Math.PI / 2;

  // Two tilted controllers, each seated in its own dock with a visible grip and ring.
  for (const side of [-1, 1]) {
    const controller = new THREE.Group();
    controller.position.set(side * 0.61, 0.91, 0.17);
    controller.rotation.set(-0.27, side * 0.12, side * -0.24); display.add(controller);
    panel(display, [side * 0.64, 0.775, 0.2], [0.27, 0.07, 0.32], materials.rubber);
    const grip = mesh(controller, new THREE.CylinderGeometry(0.072, 0.052, 0.37, 8), materials.shell, [0, 0.07, 0]);
    grip.rotation.x = 0.12;
    panel(controller, [0, 0.27, 0], [0.2, 0.13, 0.2], materials.edge);
    panel(controller, [0, 0.342, 0.015], [0.15, 0.025, 0.15], materials.rubber, 0.025);
    const ring = mesh(controller, new THREE.TorusGeometry(0.19, 0.033, 4, 16), materials.shell, [0, 0.43, -0.055]);
    ring.rotation.x = -0.22;
    const stick = mesh(controller, new THREE.CylinderGeometry(0.026, 0.018, 0.035, 8), materials.rubber, [-side * 0.035, 0.367, 0.035]);
    stick.rotation.x = 0.08;
    mesh(controller, new THREE.CylinderGeometry(0.016, 0.016, 0.012, 8), materials.light, [side * 0.04, 0.36, 0.02]);
    box(controller, [0, 0.21, -0.12], [0.075, 0.085, 0.055], materials.rubber);
  }

  // Bake this static prop into material batches to keep draw calls low on phones.
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  display.updateMatrixWorld(true);
  display.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const transformed = object.geometry.clone().applyMatrix4(object.matrixWorld);
    const geometry = transformed.index ? transformed.toNonIndexed() : transformed;
    if (geometry !== transformed) transformed.dispose();
    const material = object.material as THREE.Material;
    const batch = batches.get(material) ?? []; batch.push(geometry); batches.set(material, batch);
    object.geometry.dispose();
  });
  display.clear();
  for (const [material, geometries] of batches) {
    const merged = mergeGeometries(geometries);
    if (!merged) throw new Error('Unable to merge VR display geometry');
    const part = new THREE.Mesh(merged, material);
    part.castShadow = part.receiveShadow = !(material instanceof THREE.MeshBasicMaterial);
    display.add(part); geometries.forEach(geometry => geometry.dispose());
  }
  return display;
}
