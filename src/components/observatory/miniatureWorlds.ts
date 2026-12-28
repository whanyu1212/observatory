import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { ProjectId } from './curiosity';

type Point = [x: number, y: number, z: number];
type Site = ProjectId | 'home';
const ink = 0x253451,
  stone = 0x596c96,
  snow = 0xeafaff,
  gold = 0xffbe5b;
const aqua = 0x52fbe7,
  blue = 0x379bfd,
  pink = 0xff758e,
  lime = 0xacff65;
const tau = 2 * Math.PI;

// Local coordinates face the arrival camera. Build each landscape directly into
// one vertex-coloured mesh, including the cliff, architecture and tiny lights.
class Landscape {
  private positions: number[] = [];
  private colors: number[] = [];
  private shade = new Color();

  face(a: Point, b: Point, c: Point, paint: number, light = 1.8) {
    this.positions.push(...a, ...b, ...c);
    const { r, g, b: blue } = this.shade.setHex(paint).multiplyScalar(light);
    for (let i = 0; i < 3; i++) this.colors.push(r, g, blue);
  }

  quad(a: Point, b: Point, c: Point, d: Point, paint: number, light?: number) {
    this.face(a, b, c, paint, light);
    this.face(a, c, d, paint, light);
  }

  // Rings run clockwise as seen from above. Uneven sides get alternating facets.
  wall(top: Point[], base: Point[], paint: number, light = 1.8, variation = 0) {
    top.forEach((a, i) => {
      const j = (i + 1) % top.length;
      const value = light * (1 + variation * Math.sin(i * 41.3));
      this.face(a, top[j], base[i], paint, value);
      this.face(base[i], top[j], base[j], paint, value * (1 + variation * Math.cos(i * 23)));
    });
  }

  lid(top: Point[], paint: number, light?: number) {
    for (let i = 2; i < top.length; i++) this.face(top[0], top[i], top[i - 1], paint, light);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: number, light?: number) {
    const corners = (level: number): Point[] => [
      [x - w / 2, level, z - d / 2],
      [x + w / 2, level, z - d / 2],
      [x + w / 2, level, z + d / 2],
      [x - w / 2, level, z + d / 2],
    ];
    const top = corners(y + h);
    this.wall(top, corners(y), paint, light);
    this.lid(top, paint, light);
  }

  spire(x: number, y: number, z: number, r: number, h: number, paint: number, lean = 0, light = 2.4) {
    const ring = ellipse(x, y, z, r, r, 5);
    ring.forEach((p, i) => this.face(p, [x + lean, y + h, z], ring[(i + 1) % 5], paint, light));
  }

  /** An open-bottomed drum or a raised patch of water, soil or paving. */
  terrace(x: number, y: number, z: number, w: number, d: number, h: number, paint: number, sides = 10, light = 2) {
    const top = ellipse(x, y + h, z, w, d, sides);
    this.wall(top, ellipse(x, y, z, w, d, sides), paint, light * 0.8);
    this.lid(top, paint, light);
  }

  crystal(x: number, z: number, r: number, h: number, paint: number) {
    const lean = x * 0.1;
    const ring = ellipse(x + lean, h * 0.72, z, r, r, 5);
    this.wall(ring, ellipse(x, -0.05, z, r * 0.8, r * 0.8, 5), paint, 3.2, 0.6);
    ring.forEach((p, i) => this.face(p, [x + lean * 1.4, h, z], ring[(i + 1) % 5], paint, 6));
  }

  tree(x: number, z: number, h: number, paint: number) {
    this.box(x, 0, z, 0.09, h * 0.54, 0.09, 0x865349);
    this.spire(x, h * 0.19, z, 0.32 * h, h * 0.6, paint, 0, 1.6);
    this.spire(x, h * 0.46, z, 0.25 * h, h * 0.54, paint, 0, 3.6);
  }

  // Narrow two-tone streams spilling over the front of a world.
  falls(x: number, z: number, width: number, drop: number, paint: number) {
    for (const [left, right, brightness] of [
      [-0.5, -0.22, 5],
      [-0.22, 0.38, 2],
      [0.38, 0.5, 4],
    ]) {
      const a = x + left * width,
        b = x + right * width;
      const end = z + 0.54;
      this.quad([a, 0.04, z - 0.85], [a, 0.04, end], [b, 0.04, end], [b, 0.04, z - 0.85], paint, brightness);
      this.quad(
        [a, 0.04, end],
        [a, (-drop * brightness) / 4, end + 0.12],
        [b, (-drop * brightness) / 4, end + 0.12],
        [b, 0.04, end],
        paint,
        brightness * 2,
      );
    }
    for (let i = 0; i < 3; i++)
      this.spire(x + (i - 1) * width * 0.32, -drop * (1.3 + i * 0.18), z + 0.68, 0.045, 0.18, paint, 0, 6);
  }

  geometry(rx: number, rz: number, depth: number) {
    // Parent depth only stretches the rock below the landing surface. Keep
    // architecture in world units and preserve the flag/ship origin at y=.7.
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.scale(rx / 2.4, 1 / depth, rz / 2.4).translate(0, 0.7, 0);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function ellipse(x: number, y: number, z: number, rx: number, rz: number, count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * tau) / count;
    return [x + Math.cos(angle) * rx, y, z + Math.sin(angle) * rz];
  });
}

type Habitat = {
  surface: number;
  cliff: number;
  // Fewer sides and straight edges for built environments.
  sides?: number;
  build: (land: Landscape) => void;
};

const habitats: Record<Site, Habitat> = {
  // Temple stairs cut through a double row of emerald spires.
  'gem-dota': {
    surface: 0x268c89,
    cliff: 0x285477,
    build(m) {
      for (const side of [-1, 1]) {
        m.crystal(side * 1.48, -0.98, 0.45, 1.98, aqua);
        m.crystal(side * 1.87, -0.36, 0.28, 1.07, 0x57acff);
        m.crystal(side * 1.63, 0.47, 0.26, 0.75, 0x61ffc5);
        m.crystal(side * 1.32, 1.31, 0.19, 0.47, aqua);
        m.falls(side * 0.98, 1.98, 0.32, 1.56, aqua);
      }
      m.terrace(0, 0, 0, 1.32, 1.22, 0.18, ink, 8);
      m.terrace(0, 0.18, 0, 1.29, 1.19, 0.055, gold, 8);
      for (let i = 0; i < 6; i++)
        m.box(0, -0.05, 1 + i * 0.26, 1.08 + i * 0.055, 0.3 - i * 0.043, 0.26, i % 2 ? 0x95d6cb : 0xd8fce5);
    },
  },
  // The little agent watches over a moonlit alpine lake.
  wisp: {
    surface: 0x1a84bd,
    cliff: 0x334798,
    build(m) {
      for (const side of [-1, 1]) {
        const h = side === 1 ? 2.05 : 1.48;
        m.spire(side * 1.26, -0.12, -1.27, 0.98, h, 0x6686c7);
        m.spire(side * 1.26, h * 0.59 - 0.12, -1.27, 0.41, h * 0.41 + 0.04, snow);
        m.terrace(side * 1.6, -0.05, 0.04, 0.63, 1.26, 0.16, 0x255c73, 7);
        m.tree(side * 1.76, -0.25, 1.28, 0x1dc899);
        m.tree(side * 1.52, 0.67, 0.85, 0x69ffdc);
      }
      for (let i = 0; i < 3; i++)
        m.terrace(0, 0.014 * i, 0, 1.32 - i * 0.37, 1.4 - i * 0.32, 0.014, [0x39dfff, 0x239bd6, 0x1748ad][i], 12);
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          m.crystal(side * (1.04 + i * 0.31), 1.43 - i * 0.14, 0.16, 0.32 + i * 0.09, aqua);
        }
      m.falls(0.47, 2.08, 0.67, 1.93, 0x44eaff);
      m.falls(-0.19, 2.05, 0.26, 1.13, blue);
    },
  },
  // Coral stacks branching out of the shallows, with whitecaps and a sandbar.
  krill: {
    surface: 0x26bbd5,
    cliff: 0x284d82,
    build(m) {
      m.terrace(0.1, 0, -0.42, 1.77, 1.39, 0.025, 0x116aae);
      for (const side of [-1, 1]) {
        m.terrace(1.54 * side, -0.08, 0.01, 0.74, 1.22, 0.18, 0xffce87, 8);
        for (let i = 0; i < 3; i++) {
          const x = side * (1.29 + i * 0.28),
            z = -0.68 + i * 0.54;
          const paint = [0xff614d, 0xfe94ae, 0xffb033][i];
          const h = 1.35 - i * 0.34;
          m.box(x, 0.08, z, 0.14, h, 0.14, paint, 3);
          m.spire(x, h + 0.08, z, 0.12, 0.18, 0xffcd87, 0, 4);
          for (const arm of [-1, 1]) {
            const y = h * (0.39 + arm * 0.1);
            m.box(x + arm * 0.16, y, z, 0.33, 0.115, 0.11, paint, 4);
            m.box(x + arm * 0.28, y, z, 0.11, h * 0.36, 0.11, paint, 4);
          }
        }
        for (let i = 0; i < 3; i++)
          m.spire(side * (1 + i * 0.27), 0.02, 1.12, 0.14, 0.66 - i * 0.1, 0x82ff85, side * (i - 1) * 0.21);
      }
      for (let i = 0; i < 5; i++)
        m.box(Math.sin(i * 8) * 0.84, 0.01, 1.12 + i * 0.23, 0.53 - i * 0.06, 0.025, 0.056, snow);
      m.falls(-1.12, 1.83, 0.26, 1.12, blue);
    },
  },
  opencouch: {
    surface: 0x558867,
    cliff: 0x543977,
    build(m) {
      // Blossom groves on either side of a little lantern path.
      for (const side of [-1, 1]) {
        const x = side * 1.72,
          h = side === 1 ? 2.01 : 1.53;
        m.box(x, 0, -0.85, 0.15, h, 0.15, 0x764656);
        for (const i of [-1, 0, 1]) {
          const y = h + i * 0.22;
          const c = side === 1 ? 0xff9cca : 0xbe88fa;
          const ring = ellipse(x + i * 0.33, y, -0.86 + i * 0.18, 0.61, 0.6, 6);
          ring.forEach((p, j) => {
            m.face(p, [x + i * 0.33, y + 0.61, -0.86 + i * 0.18], ring[(j + 1) % 6], c, 2.8);
            m.face(p, ring[(j + 1) % 6], [x + i * 0.33, y - 0.58, -0.86 + i * 0.18], c, 1.23);
          });
        }
        m.terrace(side * 1.49, -0.06, 0.43, 0.65, 0.96, 0.2, 0x7fba72, 7);
        for (let i = 0; i < 3; i++) {
          const a = side * (1.78 - 0.37 * i),
            z = 0.8 + i * 0.42;
          m.box(a, 0, z, 0.13, 0.35, 0.13, ink);
          m.box(a, 0.35, z, 0.22, 0.24, 0.22, 0xffce68, 6);
          m.spire(a, 0.59, z, 0.22, 0.14, 0x694779);
        }
      }
      for (let i = 0; i < 5; i++)
        m.terrace(0.19 * Math.sin(i * 1.7), 0, 0.73 + i * 0.37, 0.46, 0.183, 0.052, 0xffe4ce, 6);
    },
  },
  // Three docking stations feed into a common circuit.
  nimble: {
    surface: 0x234e57,
    cliff: 0x303965,
    sides: 8,
    build(m) {
      for (const i of [-1, 0, 1]) {
        const c = [0xae85ff, lime, 0xff7459][i + 1];
        const x = i * 1.26,
          z = i === 0 ? -0.85 : 0.28;
        m.terrace(x, 0, z, 0.71, 0.71, 0.18, ink, 8);
        m.terrace(x, 0.18, z, 0.68, 0.68, 0.05, c, 8, 4);
        m.terrace(x, 0.23, z, 0.57, 0.57, 0.06, 0x334676, 8);
        m.box(x, 0, 1.18, 0.09, 0.035, 1.1, c, 4);
        m.terrace(x, 0.02, 1.6, 0.21, 0.21, 0.065, c, 6, 4);
        m.box(i * 0.95, 0, -1.59, 0.16, 1.53 - Math.abs(i) * 0.48, 0.16, stone);
        m.crystal(i * 0.95, -1.59, 0.17, 1.95 - Math.abs(i) * 0.48, c);
      }
      m.box(0, 0.035, 1.3, 2.55, 0.034, 0.075, snow);
      for (const side of [-1, 1]) {
        m.box(side * 1.64, 0, -0.93, 0.65, 0.5, 0.63, 0x5d6991);
        for (let i = 0; i < 3; i++) m.box(side * 1.64, 0.1 + i * 0.15, -0.61, 0.48, 0.063, 0.05, lime, 3);
      }
    },
  },
  // A financial district around the trading desk. Candlestick skyline.
  quantrl: {
    surface: 0x335977,
    cliff: 0x202f52,
    sides: 8,
    build(m) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const h = [2.78, 3.21, 2.65, 1.36][i] + side * 0.18;
          const x = side * (1.04 + i * 0.32),
            z = -1.55 + i * 0.38;
          const c = (i + side + 1) % 3 ? aqua : 0xff7859;
          m.box(x, 0, z, 0.39, h, 0.49, 0x354574);
          m.box(x, h, z, 0.39, 0.083, 0.49, c, 4);
          m.box(x, h, z, 0.045, 0.37, 0.045, c, 4);
          for (let j = 1; j < 5; j++) m.box(x, (j * h) / 5, z + 0.25, 0.29, 0.075, 0.02, c, 3);
        }
        m.box(side * 1.37, 0, 1.09, 0.56, 0.26, 0.73, ink);
        for (let i = 0; i < 3; i++)
          m.box(side * 1.37, 0.26, 0.81 + i * 0.24, 0.47, 0.03, 0.14, i === 0 ? pink : aqua, 3);
      }
      for (let i = 0; i < 7; i++) {
        const h = [0.25, 0.53, 0.32, 0.71, 0.56, 0.41, 0.87][i];
        m.box((i - 3) * 0.23, 0, 1.71, 0.15, h, 0.16, i % 3 === 2 ? pink : aqua, 3);
      }
    },
  },
  'fractional-bonds': {
    surface: 0xdfad76,
    cliff: 0x774267,
    build(m) {
      // A classical treasury with twin colonnades and a split marble stair.
      for (const side of [-1, 1]) {
        m.box(side * 1.58, 0, 0, 0.61, 0.16, 2.16, 0xffdb94);
        for (let i = 0; i < 3; i++) {
          const z = i * 0.83 - 0.83;
          m.terrace(side * 1.58, 0.16, z, 0.17, 0.17, 1.34, 0xffebc9, 6);
          m.box(side * 1.58, 1.5, z, 0.48, 0.13, 0.47, gold, 3);
        }
        m.box(side * 1.58, 1.63, 0, 0.58, 0.22, 2.2, 0xffcd76);
        m.box(side * 1.58, 1.85, 0, 0.62, 0.06, 2.22, gold, 3);
        for (let i = 0; i < 4; i++) m.box(side * 0.43, -0.03, 0.92 + i * 0.39, 0.8, 0.35 - i * 0.083, 0.39, snow);
      }
      m.terrace(0, 0, -0.05, 1.17, 1.17, 0.3, 0x77494d, 10);
      m.terrace(0, 0.3, -0.05, 1.18, 1.18, 0.07, gold, 10);
    },
  },
  'shipping-ml': {
    surface: 0x495e83,
    cliff: 0x253656,
    sides: 8,
    build(m) {
      // Service gantry and cryogenic tanks behind the runway.
      for (const x of [-1.49, -0.94]) m.box(x, 0, -1.14, 0.14, 3.12, 0.23, 0xff653c);
      for (let i = 0; i < 6; i++) {
        m.box(-1.22, 0.44 + i * 0.5, -1.14, 0.78, 0.1, 0.31, snow);
        m.box(-1.22, 0.55 + i * 0.5, -1.14, 0.44, 0.31, 0.2, ink);
      }
      m.box(-0.88, 3.12, -1.14, 1.32, 0.14, 0.33, 0xff7d39);
      m.box(-1.48, 3.12, -1.14, 0.13, 0.27, 0.14, pink, 6);
      for (const i of [0, 1]) {
        const x = 0.89 + i * 0.66,
          z = -1.39 + i * 0.54,
          h = 1.51 - i * 0.45;
        m.terrace(x, 0, z, 0.42, 0.42, h, snow, 8);
        m.terrace(x, h * 0.67, z, 0.43, 0.43, 0.21, 0xff7143, 8);
        m.spire(x, h, z, 0.46, 0.23, blue);
      }
      m.box(0, 0, 1.3, 1.08, 0.045, 2.16, ink);
      for (let i = 0; i < 5; i++) m.box(0, 0.045, 0.49 + i * 0.41, 0.095, 0.02, 0.24, snow, 3);
      for (const side of [-1, 1]) {
        m.box(side * 0.48, 0.045, 1.3, 0.04, 0.022, 2.16, aqua, 4);
        for (let i = 0; i < 3; i++)
          m.box(side * (0.96 + i * 0.35), 0, 1.19 - i * 0.18, 0.31, 0.32, 0.62, [gold, blue, 0xff704b][i]);
      }
    },
  },
  'mental-gym': {
    surface: 0x6f488b,
    cliff: 0x523373,
    build(m) {
      // Oval running lanes with contrasting kerbs and finish line.
      for (const [i, c] of [pink, 0xac3765, snow, 0xbe466b, pink, 0x394375].entries()) {
        m.terrace(0, i * 0.021, 0, 2.28 - i * 0.193, 2.28 - i * 0.193, 0.021, c, 16);
      }
      for (let i = 0; i < 4; i++) m.box(0.33, 0.143, 1.45 + i * 0.21, 0.19, 0.025, 0.14, snow);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = side * (1.32 + i * 0.27),
            h = 0.45 + i * 0.25;
          m.box(x, 0, -0.28, 0.3, h, 1.52, i % 2 ? 0xff668b : 0x845fd7);
          m.box(x, h, -0.28, 0.28, 0.058, 1.55, 0xffc4e5, 3);
        }
        m.box(side * 1.35, 0.1, -1.33, 0.08, 1.75, 0.08, ink);
        m.box(side * 1.35, 1.85, -1.33, 0.76, 0.27, 0.22, 0xff93ba);
        for (const j of [-1, 0, 1]) m.box(side * 1.35 + j * 0.24, 1.87, -1.2, 0.18, 0.21, 0.04, snow, 6);
      }
    },
  },
  'claude-code-anatomy': {
    surface: 0x874844,
    cliff: 0x422849,
    sides: 8,
    build(m) {
      // A cutaway processor with copper traces, gold pins and separate banks of memory.
      m.box(0, 0, 0, 2.12, 0.23, 2.17, ink);
      m.box(0, 0.23, 0, 1.96, 0.06, 2, 0xf5834e);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const z = i * 0.47 - 0.96,
            h = 1.6 - i * 0.32;
          m.box(side * 1.56, 0, z, 0.46, h, 0.32, 0x392f55);
          m.box(side * 1.56, h, z, 0.47, 0.085, 0.34, i % 2 ? 0xff8851 : gold, 4);
          m.box(side * 1.22, 0.04, z, 0.35, 0.048, 0.08, gold, 3);
          m.box(side * 2.15, -0.34, z, 0.29, 0.43, 0.13, gold, 3);
        }
        for (let i = 0; i < 3; i++) {
          const x = side * (0.18 + i * 0.32),
            z = 2.11 - i * 0.21;
          m.box(x, 0.014, 1.05 + (z - 1) / 2, 0.09, 0.04, z - 1, gold, 3);
          m.terrace(x, 0, z, 0.12, 0.12, 0.1, 0xff9862, 6, 5);
        }
      }
    },
  },
  'alpha-workbench': {
    surface: 0x485176,
    cliff: 0x533c58,
    sides: 8,
    build(m) {
      m.terrace(0, 0, 0, 1.47, 1.47, 0.15, ink, 8);
      m.terrace(0, 0.15, 0, 1.32, 1.32, 0.036, gold, 8, 3);
      m.terrace(0, 0.186, 0, 1.23, 1.23, 0.08, stone, 8);
      // A remote solar-powered laboratory, visible from the far side of the planet.
      for (const side of [-1, 1]) {
        m.box(side * 1.94, 0, 0, 0.33, 0.4, 0.51, stone);
        m.box(side * 2.28, 0.4, 0, 1.52, 0.12, 2.43, gold);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 5; j++)
            m.box(
              side * (1.81 + i * 0.47),
              0.52,
              (j - 2) * 0.48,
              0.43,
              0.03,
              0.44,
              (i + j) % 2 ? 0x435ec4 : 0x354696,
            );
        m.box(side * 1.13, 0, -1.55, 0.085, 1.76, 0.085, stone);
        m.crystal(side * 1.13, -1.55, 0.15, 2.14, gold);
        for (let i = 0; i < 4; i++)
          m.box(side * (0.21 + i * 0.29), 0.02, 1.78, 0.21, 0.09, 0.34, i % 2 ? gold : ink, 3);
      }
    },
  },
  home: {
    surface: 0x3d566b,
    cliff: 0x274063,
    sides: 8,
    build(m) {
      m.terrace(0, 0, 0, 1.86, 1.86, 0.07, lime, 8);
      m.terrace(0, 0.07, 0, 1.72, 1.72, 0.1, ink, 8);
      for (const side of [-1, 1]) {
        m.box(side * 0.62, 0.17, 0, 0.24, 0.03, 1.93, snow);
        for (const z of [-1, 1]) m.box(side * 1.59, 0, z, 0.19, 0.35, 0.19, lime, 4);
      }
      m.box(0, 0.17, 0, 1.15, 0.03, 0.24, snow);
    },
  },
};

/** The closed mineral shell is also the landing and picking surface. */
export function createIslandCliff(id: Site, depth: number, seed: number, tint: string) {
  const land = new Landscape();
  const { surface, cliff, sides } = habitats[id];
  const mineral = new Color(tint).getHex();
  const rim = (radius: number, y: number, roughness: number) =>
    ellipse(0, y * depth, 0, radius, radius, sides ?? 16).map(([x, h, z], i): Point => {
      const r = 1 + roughness * 0.15 * Math.sin(seed + i * 13.7);
      return [x * r, h + roughness * depth * 0.23 * Math.sin(i * 51 + seed), z * r];
    });
  const top = rim(2.4, 0, 0);
  const lip = rim(2.42, -0.12, 0);
  const edge = rim(2.42, -0.21, 0);
  const ridge = rim(2.3, -0.51, 0.87);
  const belly = rim(1.77, -0.98, 1.52);
  const core = rim(0.68, -1.51, 0.88);
  land.lid(top, surface, 1.65);
  land.wall(top, lip, surface, 2.7, 0.35);
  land.wall(lip, edge, mineral, 4);
  land.wall(edge, ridge, cliff, 2.8, 0.47);
  land.wall(ridge, belly, cliff, 1.9, 0.77);
  land.wall(belly, core, cliff, 2.4, 0.86);
  core.forEach((p, i) =>
    land.face(p, core[(i + 1) % core.length], [0.24, -2.14 * depth, 0], mineral, 3 + (i % 4)),
  );
  return land;
}

export function createMiniatureWorld(id: Site, rx: number, rz: number, depth: number, seed: number, tint: string) {
  const land = createIslandCliff(id, depth, seed, tint);
  habitats[id].build(land);
  return land.geometry(rx, rz, depth);
}
