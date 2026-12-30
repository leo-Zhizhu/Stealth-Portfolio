import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, DodecahedronGeometry,
  DynamicDrawUsage, GridHelper, HemisphereLight, InstancedMesh, MeshStandardMaterial,
  Object3D, OrthographicCamera, PCFShadowMap, Scene, WebGLRenderer,
} from 'three';
import type { OrchardView } from './Orchard';

const { PI, sin, cos, abs, max, min } = Math;
const ink = 0x242626;
const orange = 0xff5417;
const ivory = 0xf8f7ed;
const steel = 0x686a66;
const colors = { canopy: 0x30c5a1, trunk: 0x8377e3, person: 0xff5722, bird: 0xffbf24 };
// Invented directions for the demo, independent of training data or model weights.
// A query shades each cell by cosine similarity, including partial matches.
type Concept = keyof typeof colors;
const words: Record<Concept, number[]> = {
  canopy: [1, 0, .1, 0], trunk: [0, 1, .1, 0], person: [0, 0, 1, 0], bird: [0, 0, 0, 1],
};
const features: Record<Concept, number[]> = {
  canopy: [.97, .32, .04, .06], trunk: [.23, .94, .18, 0],
  person: [0, .21, .98, .04], bird: [.05, 0, .08, 1],
};
function similarityColor(kind: Concept, query: Concept, height: number) {
  const a = features[kind], b = words[query];
  const score = a.reduce((sum, v, i) => sum + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
  const weight = Math.min(1, score ** 2 * (.94 + .13 * Math.sin(height * 6)));
  return new Color(0xb9bab8).lerp(new Color(colors[query]), weight).getHex();
}
const paint = new Color();
const part = new Object3D();

// A moving patch of orchard, viewed in the robot's frame of reference.
// All three layers use the same shapes, locations and simulation clock.
export function createOrchard(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 70);
  const sun = new DirectionalLight(0xfff7e9, 2.25);
  sun.position.set(-6, 12, 4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: .1, far: 35 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -.0005;
  sun.shadow.normalBias = .018;
  sun.shadow.radius = 2;
  scene.add(sun, new HemisphereLight(0xfffeff, 0xfff2e5, 1.93));

  const grid = new GridHelper(14, 35, 0x858683, 0x858683);
  grid.scale.x = .6;
  grid.position.y = .008;
  grid.material.transparent = true;
  grid.material.opacity = .44;
  scene.add(grid);

  // Batch identical primitives, including thousands of occupied cells, by geometry.
  const material = new MeshStandardMaterial({ roughness: .88, flatShading: true });
  const box = new InstancedMesh(new BoxGeometry(), material, 5500);
  const round = new InstancedMesh(new CylinderGeometry(.5, .5, 1, 16), material, 150);
  const leaf = new InstancedMesh(new DodecahedronGeometry(.5), material, 400);
  const batches = [box, round, leaf];
  for (const mesh of batches) {
    mesh.frustumCulled = false;
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(mesh);
  }
  function add(mesh: InstancedMesh, color: number, x: number, y: number, z: number,
    width: number, height: number, depth: number, rx = 0, ry = 0, rz = 0) {
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.scale.set(width, height, depth);
    part.updateMatrix();
    mesh.setMatrixAt(mesh.count, part.matrix);
    mesh.setColorAt(mesh.count++, paint.setHex(color));
  }

  function rover(t: number) {
    const z = 2;
    // Four wheel modules with rotating rims, treads and hubs.
    for (const side of [-1, 1]) {
      const x = side * .87;
      for (const axle of [-.81, .81]) {
        const a = z + axle;
        add(round, ink, x, .455, a, .87, .35, .87, 0, 0, PI / 2);
        add(round, steel, x + side * .18, .455, a, .56, .04, .56, 0, 0, PI / 2);
        add(round, ink, x + side * .21, .455, a, .42, .04, .42, 0, 0, PI / 2);
        add(round, orange, x + side * .235, .455, a, .21, .04, .21, 0, 0, PI / 2);
        for (let i = 0; i < 16; i++) {
          const angle = i * PI / 8 - t / .455;
          add(box, 0x363736, x, .455 + .432 * cos(angle), a + .432 * sin(angle),
            .38, .065, .085, angle);
        }
        add(box, ivory, x, 1, a, .48, .105, 1.02);
        add(box, orange, x, 1.06, a, .48, .045, .62);
      }
      add(box, ink, x, .93, z, .24, .14, 2.2);
      add(box, ivory, side * .59, 1.08, z, .18, .24, 2.1);
      add(box, 0xcd3115, side * .59, 1.09, z + 1.06, .14, .11, .04);
      add(box, ink, side * .51, 1.51, z - .44, .095, .82, .1);
      add(box, ivory, side * .41, 1.93, z - .51, .26, .16, .25);
      add(round, ink, side * .41, 1.94, z - .66, .125, .09, .125, PI / 2);
    }
    add(box, ink, 0, .735, z, 1.38, .48, 2);
    add(box, orange, 0, 1.085, z, 1, .28, 2.02);
    add(box, ink, 0, 1.22, z + .43, .74, .08, .66);
    for (let i = 0; i < 6; i++) add(box, steel, 0, 1.265, z + .18 + i * .095, .62, .012, .03);
    add(box, ink, 0, .58, z + 1.15, 1.32, .16, .16);
    add(box, ink, 0, 1.92, z - .44, 1.23, .13, .16);
    add(round, ivory, 0, 2.04, z - .44, .34, .16, .34);
    add(round, ink, 0, 2.155, z - .44, .29, .09, .29);
    add(round, orange, 0, 2.24, z - .44, .24, .08, .24);
    add(round, ink, -.57, 2.17, z - .44, .032, .58, .032);
  }

  function field(distance: number, base: boolean) {
    grid.visible = !base;
    add(box, ink, 0, -.322, 0, 8.34, .16, 13.94);
    add(box, base ? 0xe3d5b7 : 0xe4e5e3, 0, -.13, 0, 8.4, .26, 14);
    for (const s of [-1, 1]) {
      if (base) {
        add(box, 0xc9c992, s * 3.11, .005, 0, 2.16, .01, 13.97);
        add(box, 0xd4c4a7, s * .89, .006, 0, .43, .012, 13.97);
        for (let i = 0; i < 46; i++) {
          const z = (distance + i * .3) % 14 - 7;
          add(box, 0xc9b99b, s * .89, .013, z, .32, .006, .062, 0, s * .26);
          const x = s * (3 + .88 * sin(i * 17));
          add(leaf, i % 3 ? 0x9caa62 : 0x67774d, x, .075, z, .18, .26, .16, 0, i, s * .45);
          add(leaf, 0xbab194, s * (1.2 + .68 * cos(i * 22)), .015, z, .11, .053, .085);
        }
      }
      for (let i = 0; i < 4; i++) add(box, steel, s * (1.18 + i * .17), -.15, 7, .07, .12, .01);
      add(box, orange, s * 3.92, -.14, 7, .26, .09, .02);
    }
    // Projected edges of the viewing wedge.
    for (let i = 0; i < 17; i++) {
      for (const s of [-1, 1]) add(box, orange, s * (.46 + i * .194), .034, .65 - i * .42, .045, .025, .25, 0, -s * .43);
    }
  }

  function draw(view: OrchardView) {
    const { layer, query, time, yaw, pitch } = view;
    const base = layer === 'Field';
    const distance = time * .875;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    }
    for (const mesh of batches) mesh.count = 0;
    const half = max((7 * abs(cos(yaw)) + 4.2 * abs(sin(yaw))) * sin(pitch) + 1.68 * cos(pitch),
      (7 * abs(sin(yaw)) + 4.2 * abs(cos(yaw))) * h / w) + .48;
    camera.top = half;
    camera.bottom = -half;
    camera.right = half * w / h;
    camera.left = -camera.right;
    camera.position.set(28 * sin(yaw) * cos(pitch), 1.19 + 28 * sin(pitch), 28 * cos(yaw) * cos(pitch));
    camera.lookAt(0, 1.19, 0);
    camera.updateProjectionMatrix();

    function tint(kind: Concept, y: number) {
      if (layer === 'Occupancy') return y > 2.5 ? 0xb2b4b6 : y > 1.55 ? 0x828588 : 0x53565a;
      return query ? similarityColor(kind, query, y) : colors[kind];
    }

    field(distance, base);
    rover(distance);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = (distance + i * 3.5 + 1.57) % 14 - 7;
        const x = 3.03 * side;
        const scale = min(1, (7 - abs(z)) * .86);
        if (scale < .01) continue;
        const seed = i * 13 + side, top = 2.47 + .19 * cos(seed);
        if (base) {
          add(round, 0x644636, x, .92 * scale, z, .28 * scale, 1.84 * scale, .28 * scale);
          for (const d of [-1, 1]) {
            add(round, 0x634937, x + .27 * d * scale, 1.48 * scale, z, .14 * scale, 1.16 * scale, .14 * scale, .18, 0, -d * .58);
          }
          add(leaf, 0x819b51, x, top * scale, z, 2.38 * scale, 2.02 * scale, 2.45 * scale, .27, seed);
          for (let j = 0; j < 8; j++) {
            const a = seed + j * 2.4, r = (.57 + .17 * sin(j)) * scale;
            const y = (top + .44 * cos(j * 3)) * scale;
            const size = (1.18 + .32 * sin(a)) * scale;
            add(leaf, [0xa3b65f, 0x698548, 0x91a754, 0x55754b][(j + i * 2) % 4],
              x + r * cos(a), y, z + r * sin(a), size, size, size, j, a);
            add(leaf, 0xff792d, x + 1.16 * scale * cos(a), y - .13 * scale, z + 1.16 * scale * sin(a),
              .19 * scale, .2 * scale, .19 * scale);
          }
        } else {
          const unit = .3 * scale;
          for (let k = 0; k < 5; k++) add(box, tint('trunk', k * .3), x, unit * (k + .5), z, unit * .94, unit * .94, unit * .94);
          for (let k = -3; k <= 3; k++) {
            const y = top + .3 * k;
            const cellColor = tint('canopy', y);
            for (let u = -4; u <= 4; u++) {
              for (let v = -4; v <= 4; v++) {
                const delta = u * u + v * v + 1.28 * k * k;
                if (delta > 15 + 3 * sin(u * 34 + v * 24 + k * 81 + seed) || delta < 6) continue;
                add(box, cellColor, x + u * unit, y * scale, z + v * unit, unit * .94, unit * .94, unit * .94);
              }
            }
          }
        }
      }
    }

    // Each walker crosses in a gap between trees, well ahead of the rover.
    const cycle = (time + 4) % 8;
    const heading = time >= 4 && time < 12 ? -1 : 1;
    const px = (cycle - 4) * 1.32 * heading;
    const pz = -3.68 + (cycle - 4) * .875;
    if (abs(px) <= 4.08) {
      const swing = sin(time * 7.4) * .57;
      const body = base ? (heading > 0 ? orange : 0x26627d) : tint('person', 1);
      const leg = base ? 0x293544 : tint('person', .6);
      for (const s of [-1, 1]) {
        const step = heading * s * swing;
        add(box, leg, px + .37 * sin(step), .82 - .36 * cos(step), pz + .105 * s, .17, .78, .17, 0, 0, step);
        add(box, base ? ink : leg, px + .73 * sin(step) + .04 * heading, .84 - .75 * cos(step), pz + .105 * s, .28, .135, .17);
        add(box, body, px - .29 * sin(step), 1.34 - .28 * cos(step), pz + .263 * s, .145, .64, .15, 0, 0, -step);
      }
      add(box, body, px, 1.085, pz, .32, .62, .42);
      add(base ? leaf : box, base ? 0x9b603e : tint('person', 1.57), px, 1.57, pz, .3, .36, .32);
      if (base) {
        add(box, ivory, px, 1.06, pz, .33, .08, .43);
        add(round, 0xe6bd76, px, 1.735, pz, .61, .055, .61);
        add(round, 0xe0a856, px, 1.82, pz, .36, .14, .36);
      }
    }
    for (let i = 0; i < 3; i++) {
      const b = (time + 2.6 - .43 * i + 16) % 16;
      if (b > 4.8) continue;
      const x = 5.8 - b * 2.48, y = 3.8 + i * .2 + .16 * sin(b * 4), z = -5 + i * .78 + b * .7;
      const color = base ? ink : tint('bird', y);
      add(base ? leaf : box, color, x, y, z, .39, .16, .155);
      for (const s of [-1, 1]) {
        const flap = .22 + .78 * sin(time * 12 + i);
        add(box, color, x + .045, y + .19 * sin(flap), z + s * .21 * cos(flap), .15, .055, .44, -s * flap);
        add(box, color, x + .16, y + .38 * sin(flap), z + s * (.41 * cos(flap) + .1), .11, .044, .27, .24 * s, s * .56);
      }
    }
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  return {
    draw,
    dispose() {
      for (const mesh of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
      sun.shadow.dispose();
      grid.dispose();
      renderer.dispose();
    },
  };
}
