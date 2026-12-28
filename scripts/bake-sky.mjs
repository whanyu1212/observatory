// Run with node scripts/bake-sky.mjs to rebuild the sky textures.
// The sky stays in CSS. No noise or galaxy sampling runs on the visitor's GPU.
import sharp from 'sharp';

let seed = 2038;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const lattice = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
const at = (x, y) => lattice[(x & 255) + ((y & 255) << 8)];
const smooth = v => v * v * (3 - 2 * v);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = smooth(x - i), b = smooth(y - j);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b)
    + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
function clouds(x, y, octaves = 7) {
  let n = 0, weight = .54;
  for (let i = 0; i < octaves; i++) {
    n += weight * noise(x, y);
    const next = 1.62 * x + 1.21 * y + 24;
    y = 1.62 * y - 1.21 * x;
    x = next;
    weight *= .58;
  }
  return n;
}
const bell = x => Math.exp(-x * x);

// Keep the original framing in the central crop. One turn spans 1.5 screens.
// The extra sky above and below covers pitch and translation during a flight.
async function bake(viewWidth, viewHeight, mobile) {
  const width = viewWidth * 1.5, height = viewHeight * 1.25;
  const pixels = new Float32Array(width * height * 3);
  const density = new Float32Array(width * height);
  // Project a tilted, two-arm spiral into the open space between the controls.
  const cx = mobile ? .801 : .461, cy = mobile ? .165 : .17;
  const radius = mobile ? .26 : .157;
  const angle = mobile ? .61 : .32;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = (i + .5) / viewWidth - .25, v = (j + .5) / viewHeight - .125;
      // Feather both ends into the same dark channel of interstellar space.
      const fade = smooth(Math.min(1, Math.min(u + .25, 1.25 - u) * 5.5));
      const x = u * viewWidth / viewHeight, y = v;
      const n = clouds(x * 4, y * 4);
      const w = clouds(7 * x + 1.8 * n, 7 * y - n);
      const f = clouds(26 * x + w * 2, 26 * y + n * 3);
      const turbulence = .17 * n + .085 * w + .022 * f;
      // Two curtains of gas frame a deep basin around the playable islands.
      const rim = Math.hypot((u - .52) * 1.76, (v - .73) * 1.43);
      const lane = rim - .83 + turbulence + (u - .5) * .19;
      const clear = mobile ? .2 + .8 * smooth(Math.min(1, v * 2)) :
        1 - .94 * bell((u - .084) / .205) * bell((v - .19) / .205);
      const pool = fade * clear * (.4 + .8 * bell((u - .04) / .21) + .76 * bell((u - .98) / .18));
      const gas = 1.36 * Math.tanh(pool * (.34 * bell(lane / .23) + .48 * bell(lane / .084)
        + .31 * bell((lane - .042) / .017)) * Math.max(.1, .77 + f + w * .89 + n) / 1.36);
      const veil = fade * clear * (.21 + .4 * n + .16 * f) * bell((rim - .71) / .58);
      const cold = .5 + .5 * Math.cos(6.2 * u + 6 * v + .87 * n + .4);
      // These clouds can rotate behind any model, so roll off the highlights.
      const bright = .32 * Math.max(0, gas - .62) ** 1.6;
      let r = 4 + 24 * veil + (95 - cold * 71) * gas + bright * 103;
      let g = 9 + 43 * veil + (48 + cold * 69) * gas + bright * 76;
      let b = 21 + 81 * veil + (137 + cold * 10) * gas + bright * 80;

      const dx = (u - cx) / radius, dy = (v - cy) * viewHeight / (viewWidth * radius);
      const gx = dx * cos - dy * sin, gy = (dx * sin + dy * cos) * 4.3;
      const d = Math.hypot(gx, gy);
      let stars = 0;
      if (d < 2) {
        const dust = clouds(gx * 21, gy * 13);
        const theta = Math.atan2(gy, gx);
        const phase = 2 * theta + 7 * Math.log(.18 + d) + dust;
        const arm = .5 + .5 * Math.cos(phase);
        const lanes = .6 + .4 * Math.cos(phase + 1.2 + dust * 3);
        const disk = bell(d * 1.6) * (.38 + .82 * arm) * (.55 + .66 * lanes)
          * Math.max(.1, 1 + dust * 1.36 + (random() - .5) * .72);
        const core = 1.5 * bell(10 * d) + .93 * bell(4 * d) + 1.2 * bell(16 * Math.hypot(gx, gy * .45));
        const glow = bell(Math.hypot(dx, dy) * 3);
        r += disk * 60 + core * 159 + glow * 22;
        g += disk * 83 + core * 102 + glow * 15;
        b += disk * 124 + core * 48 + glow * 36;
        stars = disk * 2;
      }
      const k = j * width + i;
      density[k] = Math.max(0, stars + gas * .92 + veil * .36);
      const grain = (random() - .5) * (3 + 12 * gas);
      pixels[3 * k] = r + grain;
      pixels[3 * k + 1] = g + grain;
      pixels[3 * k + 2] = b + grain;
    }
  }

  function star(x, y, size, intensity, hue, flare) {
    const reach = Math.ceil(size * (flare ? 16 : 3));
    for (let j = Math.max(0, y - reach); j <= Math.min(height - 1, y + reach); j++) {
      for (let i = Math.max(0, x - reach); i <= Math.min(width - 1, x + reach); i++) {
        const dx = (i - x) / size, dy = (j - y) / size;
        const d = Math.sqrt(dx * dx + dy * dy);
        const rays = flare ? .18 * bell(d / 6) + .55 * bell(dx * dy) * bell(d / 7) : 0;
        const light = (bell(d) + rays) * intensity;
        const k = (j * width + i) * 3;
        pixels[k] += light * hue[0];
        pixels[k + 1] += light * hue[1];
        pixels[k + 2] += light * hue[2];
      }
    }
  }
  const palette = [[.59, .85, 1], [1, .78, .51], [.8, .78, 1], [.95, .95, 1]];
  for (let i = 0; i < width * height / 39; i++) {
    const x = Math.floor(random() * width), y = Math.floor(random() * height);
    if (random() > .106 + density[y * width + x] * .67) continue;
    const power = random() ** 6;
    star(x, y, .37 + .89 * power, 23 + 102 * power, palette[i % 4], power > .984 && random() < .14);
  }
  for (const [u, v, scale, color] of [[.282, .268, 2.2, 1], [.612, .086, 1.5, 2], [.085, .475, 1.8, 0],
    [.717, .176, 1.9, 1], [.943, .352, 2.4, 0], [.384, .74, 1.3, 1], [.806, .7, 1.7, 2]]) {
    star(Math.round((u + .25) * viewWidth), Math.round((v + .125) * viewHeight), scale, 245, palette[color], true);
  }
  const data = Buffer.from(new Uint8ClampedArray(pixels));
  const name = mobile ? 'spiral-mobile' : 'spiral';
  await sharp(data, { raw: { width, height, channels: 3 } })
    .webp({ quality: mobile ? 85 : 88, effort: 6 }).toFile('public/backgrounds/' + name + '.webp');
}
await bake(1920, 1280, false);
await bake(760, 1520, true);
