import * as THREE from 'three';
import { Inlay, gold, ink, mint } from './sculpture';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBrain } from './brainSculpture';

// The four sculptures share a quiet material language with the rest of the world.
// Geometries used repeatedly within a sculpture are kept local to its builder.
function material(color: number, roughness = 0.7, metalness = 0.04, emissive = 0, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

function solid(geometry: THREE.BufferGeometry, surface: THREE.Material, decorative = false) {
  const object = new THREE.Mesh(geometry, surface);
  object.castShadow = !decorative;
  object.receiveShadow = !decorative;
  if (decorative) object.userData.decorative = true;
  return object;
}

export function roundedPanel(width: number, height: number, depth: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: Math.min(radius * 0.18, 0.035),
    bevelThickness: Math.min(depth * 0.16, 0.025),
    curveSegments: 2,
    steps: 1,
  });
}

export function roundedFrame(width: number, height: number, depth: number, radius: number, border: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const opening = new THREE.Path();
  opening.moveTo(x + border, y + border);
  opening.lineTo(x + border, y + height - border);
  opening.lineTo(x + width - border, y + height - border);
  opening.lineTo(x + width - border, y + border);
  opening.closePath();
  shape.holes.push(opening);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 2, steps: 1 });
}

function panel(group: THREE.Group, geometry: THREE.BufferGeometry, surface: THREE.Material, x: number, y: number, z: number, decorative = false) {
  const object = solid(geometry, surface, decorative);
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

function tube(points: THREE.Vector3[], radius: number, surface: THREE.Material, decorative = false) {
  return solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 10, radius, 5, false), surface, decorative);
}

export function makeOpenCouch(): THREE.Group {
  const group = new THREE.Group();
  group.rotation.y = .31;
  // A crescent reading nook. The inner and outer arcs meet at the horns.
  const nook = new Inlay();
  const moon = new THREE.Shape();
  moon.moveTo(.4, 1.12);
  moon.bezierCurveTo(-1.54, .99, -1.22, -1.53, .72, -.96);
  moon.bezierCurveTo(-.56, -.93, -.77, .44, .4, 1.12);
  nook.add(new THREE.ExtrudeGeometry(moon, { depth: .15, bevelSize: .03, bevelThickness: .035, bevelSegments: 1 }),
    gold, [-.46, 1.36, -.83], [0, 0, .17]);
  for (const [x, y, size] of [[-.38, 1.95, .13], [.24, 2.24, .19], [.69, 1.87, .11]]) {
    nook.jewel([size, size * 1.8, size * .62], gold, [x, y, -.62]);
    nook.jewel([size * 1.55, size * .55, size * .62], 0xfff0b2, [x, y, -.62]);
  }
  nook.mount(group);
  const plum = material(0x9365d6, 0.68);
  const seat = material(0xb6a5de, 0.96);
  const piping = material(0xdad0ee, 0.83);
  const wood = material(0x65516b, 0.72, 0.05);
  const pillowA = material(0x87c6bf, 0.94);
  const pillowB = material(0xe4b67c, 0.94);

  // The broad seat, inset cushions and soft arms read as a single upholstered sofa.
  const base = solid(roundedPanel(2.22, 1.16, 0.25, 0.14), wood);
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, 0.3, 0);
  group.add(base);
  const cushionGeometry = new THREE.SphereGeometry(1, 12, 8);
  for (const side of [-1, 1]) {
    const cushion = solid(cushionGeometry, seat);
    cushion.name = `opencouch-cushion-${side < 0 ? 0 : 1}`;
    cushion.scale.set(0.53, 0.2, 0.48);
    cushion.position.set(side * 0.48, 0.64, 0.04);
    group.add(cushion);

    const back = solid(cushionGeometry, plum);
    back.scale.set(0.55, 0.49, 0.19);
    back.position.set(side * 0.48, 1.02, -0.43);
    back.rotation.x = -0.13;
    group.add(back);

    const arm = solid(cushionGeometry, plum);
    arm.scale.set(0.18, 0.37, 0.59);
    arm.position.set(side * 1.04, 0.78, -0.02);
    group.add(arm);
  }
  const pillowGeometry = new THREE.SphereGeometry(1, 12, 8);
  for (const [side, surface] of [[-1, pillowA], [1, pillowB]] as const) {
    const pillow = solid(pillowGeometry, surface);
    pillow.scale.set(0.26, 0.27, 0.1);
    pillow.position.set(side * 0.58, 1.03, -0.19);
    pillow.rotation.z = side * -0.22;
    group.add(pillow);
  }
  const edge = solid(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 6), piping, true);
  edge.rotation.z = Math.PI / 2;
  edge.position.set(0, 0.49, 0.47);
  group.add(edge);
  const legGeometry = new THREE.CylinderGeometry(0.075, 0.11, 0.25, 7);
  for (const x of [-0.82, 0.82]) {
    const leg = solid(legGeometry, wood);
    leg.position.set(x, 0.14, 0.34);
    group.add(leg);
  }

  // A warm reading lamp and an open journal turn the sofa into a place to reflect.
  const brass = material(0xc9a36b, 0.4, 0.55);
  const lampBase = solid(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 12), brass);
  lampBase.position.set(1.42, 0.2, -0.3);
  group.add(lampBase);
  const pole = solid(new THREE.CylinderGeometry(0.022, 0.022, 1.42, 6), brass);
  pole.position.set(1.42, 0.92, -0.3);
  group.add(pole);
  const shade = solid(new THREE.CylinderGeometry(0.17, 0.32, 0.32, 14, 1, true), new THREE.MeshStandardMaterial({
    color: 0xf6dfb8, roughness: 0.8, emissive: 0xffc47d, emissiveIntensity: 0.55, side: THREE.DoubleSide,
  }), true);
  shade.name = 'opencouch-shade';
  shade.position.set(1.42, 1.72, -0.3);
  group.add(shade);
  const bulb = solid(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b3, toneMapped: false }), true);
  bulb.name = 'opencouch-lamp';
  bulb.position.set(1.42, 1.64, -0.3);
  group.add(bulb);

  const journal = new Inlay();
  journal.box([.62, .03, .42], 0xb85c52, [0, 0, 0]);
  for (const side of [-1, 1]) {
    journal.box([.28, .018, .38], 0xfff4df, [side * .145, .035, 0], [0, 0, side * -.12]);
    for (let row = 0; row < 3; row++) {
      journal.box([.18, .006, .014], 0x849ab2, [side * .15, .047, -.1 + row * .08], [0, 0, side * -.12]);
    }
  }
  const book = journal.mount(group);
  book.position.set(.5, .84, .12);
  book.rotation.set(-.12, -.35, 0);
  return group;
}

export function makeQuant(): THREE.Group {
  const group = new THREE.Group();
  group.rotation.y = .79;
  const casing = material(0xc4d8ed, .34, .26);
  const cyan = material(0x78d8c8, .43, .09, 0x50dfc1, .65);
  const coral = material(0xff795f, .5, .04, 0xff6040, .4);
  const amber = material(0xffc76c, .45, .08, 0xffc76c, .6);
  // Wrap two ticker panels around the working candle chart.
  const desk = new Inlay();
  desk.add(roundedPanel(2.5, 1.78, .16, .11), gold, [0, 1.36, -.26]);
  desk.add(roundedPanel(2.37, 1.66, .04, .075), 0x11273a, [0, 1.36, -.09]);
  for (let i = 0; i < 5; i++) {
    desk.box([2.27, .012, .01], 0x386178, [0, .75 + i * .29, -.04]);
  }
  for (const side of [-1, 1]) {
    const turn = -.86 * side;
    const yaw: [number, number, number] = [0, turn, 0];
    desk.box([.83, 1.38, .12], ink, [side * 1.56, 1.3, .23], yaw);
    for (let row = 0; row < 7; row++) {
      const w = .25 + .39 * Math.abs(Math.sin(row * 5 + side));
      const x = w / 2 - .34;
      desk.box([w, .065, .035], row % 3 ? mint : gold,
        [side * 1.56 + x * Math.cos(turn) + .08 * Math.sin(turn), 1.78 - row * .16,
          .23 - x * Math.sin(turn) + .08 * Math.cos(turn)], yaw);
    }
  }
  desk.add(new THREE.CylinderGeometry(.23, .52, .5, 8), ink, [0, .3, -.15]);
  desk.add(new THREE.CylinderGeometry(.59, .68, .12, 12), gold, [0, .09, -.15]);
  desk.box([1.66, .095, .46], ink, [0, .18, .63], [.15, 0, 0]);
  for (let i = 0; i < 10; i++) desk.box([.12, .052, .24], i === 9 ? gold : 0x8bb6c9, [(i - 4.5) * .156, .24, .63], [.15, 0, 0]);
  desk.mount(group);

  const bar = new THREE.BoxGeometry(0.25, 1, 0.055);
  const wick = new THREE.BoxGeometry(0.022, 1, 0.025);
  const candles: Array<[number, number, number, THREE.Material]> = [
    [-0.82, 1.08, 0.49, cyan],
    [-0.28, 1.29, 0.7, cyan],
    [0.29, 1.19, 0.38, coral],
    [0.84, 1.52, 0.64, cyan],
  ];
  candles.forEach(([x, y, height, surface], index) => {
    const stem = solid(wick, casing, true);
    stem.name = `quant-wick-${index}`;
    stem.userData.height = height + 0.2;
    stem.scale.y = height + 0.2;
    stem.position.set(x, y, -0.008);
    group.add(stem);
    const body = solid(bar, surface, true);
    body.name = `quant-candle-${index}`;
    body.userData.height = height;
    body.scale.y = height;
    body.position.set(x, y, 0.019);
    group.add(body);
  });
  // A single measured path adds direction without crowding the candlestick display.
  const trend = tube([
    new THREE.Vector3(-1.01, 0.72, 0.06),
    new THREE.Vector3(-0.7, 0.77, 0.06),
    new THREE.Vector3(-0.23, 0.89, 0.06),
    new THREE.Vector3(0.28, 0.8, 0.06),
    new THREE.Vector3(0.92, 1.01, 0.06),
  ], 0.017, amber, true);
  group.add(trend);
  return group;
}

export function makeMentalGym(): THREE.Group {
  const group = new THREE.Group();
  // Turn the brain side-on to the home view so its profile and barbell both read.
  group.rotation.y = -0.79;
  // Low metalness: without an environment map, a true metal would render black.
  const iron = material(0x5d6a78, 0.38, 0.3);
  const rubber = material(0x264b4a, 0.92, 0.02);
  const mat = solid(roundedPanel(2.5, 1.7, .07, .22), rubber);
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = .12;
  group.add(mat);
  // Rep lights come on at widening intervals: spaced repetition.
  const repGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12);
  [0, 1, 2].forEach(index => {
    const rep = solid(repGeometry, material(0xb9f7e6, 0.4, 0, 0x6fe0cf, 0.2), true);
    rep.name = `mental-gym-rep-${index}`;
    rep.position.set(0.95, 0.21, -0.35 + index * 0.24);
    group.add(rep);
  });

  // The entire assembly moves as one when lifting.
  const kettlebell = new THREE.Group();
  kettlebell.name = 'mental-gym-kettlebell';
  kettlebell.position.y = 0.2;
  kettlebell.scale.setScalar(0.92);
  const brain = createBrain();
  brain.position.y = 0.1;
  kettlebell.add(brain);
  const foot = solid(new THREE.CylinderGeometry(0.44, 0.52, 0.14, 28), iron);
  foot.position.y = 0.1;
  kettlebell.add(foot);
  // The barbell and its training lights lift with the brain on each rep.
  const weights = new Inlay();
  weights.add(new THREE.CylinderGeometry(.064, .064, 3.34, 8), gold, [0, 2.04, 0], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    weights.box([.12, .85, .115], gold, [0, 1.66, side * .55], [side * .25, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const r = [.42, .35, .17][i];
      weights.add(new THREE.CylinderGeometry(r, r, .14, 12), [0x7b50bc, 0xcc98ff, mint][i],
        [0, 2.04, side * (1.14 + i * .155)], [Math.PI / 2, 0, 0]);
    }
    weights.jewel([.11, .17, .09], mint, [0, 2.04, side * .62]);
  }
  weights.mount(kettlebell);
  group.add(kettlebell);
  return group;
}

export function makeClaudeAnatomy(): THREE.Group {
  const group = new THREE.Group();
  // The home view is northeast of this island; turn the diagram toward it.
  group.rotation.y = 0.63;
  const dark = material(0x193038, .56, .16);
  const signal = material(0xffc179, .32, .17, 0xf2be79, 1.1);
  const loop = material(0x8ff3e2, .3, .1, 0x6fe0cf, 1.2);
  const tool = material(0xe9eee6, .4, .35);
  // Three processor slices. Their copper pins and traces separate together
  // to reveal the prompt, the agent loop and the tool sockets.
  const layers = [0, 1, 2].map(index => {
    const layer = new THREE.Group();
    layer.name = `anatomy-layer-${index}`;
    layer.position.set((index - 1) * .1, .78 + index * .78, 0);
    layer.rotation.x = -.34;
    const chip = new Inlay();
    chip.add(roundedPanel(1.8, .6, .48, .08), ink, [0, 0, -.48]);
    chip.add(roundedFrame(1.85, .64, .044, .1, .05), 0xff9962, [0, 0, -.014]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        chip.box([.22, .08, .063], gold, [side * 1.02, .07, -.42 + i * .119]);
        chip.box([.04, .21, .063], gold, [side * 1.12, 0, -.42 + i * .119]);
      }
    }
    for (let i = 0; i < 3; i++) {
      chip.box([.42 - i * .085, .04, .026], i === index ? gold : mint, [.36, .13 - i * .13, .031], undefined, true);
      chip.box([.84, .024, .036], mint, [0, .31, -.39 + i * .115]);
    }
    chip.mount(layer);
    group.add(layer);
    return layer;
  });

  // Tools: a wrench beside a small grid of tool slots.
  const handle = solid(new THREE.BoxGeometry(0.34, 0.06, 0.04), tool, true);
  handle.position.set(-0.42, 0, 0.06);
  handle.rotation.z = 0.5;
  layers[0].add(handle);
  const jaw = solid(new THREE.TorusGeometry(0.075, 0.03, 5, 12, Math.PI * 1.45), tool, true);
  jaw.position.set(-0.28, 0.08, 0.06);
  jaw.rotation.z = 0.5 - Math.PI * 0.72;
  layers[0].add(jaw);
  for (let slot = 0; slot < 3; slot++) {
    panel(layers[0], roundedPanel(0.12, 0.12, 0.03, 0.025), dark, -0.05 + slot * 0.17 - 0.2, -0.14, 0.04, true);
  }

  // The agent loop: an almost-closed ring with an arrowhead.
  const ring = solid(new THREE.TorusGeometry(0.17, 0.034, 6, 28, Math.PI * 1.62), loop, true);
  ring.name = 'anatomy-core';
  ring.position.set(-0.3, 0, 0.06);
  ring.rotation.z = 0.35;
  layers[1].add(ring);
  // The arrowhead rides the ring, pointing along its counter-clockwise turn.
  const arrow = solid(new THREE.ConeGeometry(0.075, 0.14, 3), loop, true);
  const end = Math.PI * 1.62;
  arrow.position.set(Math.cos(end) * 0.17, Math.sin(end) * 0.17, 0);
  arrow.rotation.z = end;
  ring.add(arrow);

  // The prompt: a terminal chevron and cursor.
  layers[2].add(tube([
    new THREE.Vector3(-0.52, 0.12, 0.06),
    new THREE.Vector3(-0.38, 0, 0.06),
    new THREE.Vector3(-0.52, -0.12, 0.06),
  ], 0.034, signal, true));
  const cursor = panel(layers[2], roundedPanel(0.16, 0.05, 0.025, 0.018), signal, -0.2, -0.11, 0.05, true);
  cursor.name = 'anatomy-cursor';

  // Leader lines join the layers; they stretch as the diagram opens.
  const leaderGeometry = mergeGeometries([-0.8, 0.8].map(x => new THREE.CylinderGeometry(0.027, 0.027, 1, 5).translate(x, 0, 0)));
  const leaderMaterial = new THREE.MeshBasicMaterial({ color: 0x79d6c7, transparent: true, opacity: 0.55, depthWrite: false });
  [0, 1].forEach(index => {
    const leader = solid(leaderGeometry, leaderMaterial, true);
    leader.name = `anatomy-leader-${index}`;
    group.add(leader);
  });

  const foot = solid(new THREE.CylinderGeometry(0.62, 0.78, 0.14, 10), dark);
  foot.position.y = 0.16;
  group.add(foot);
  const stem = solid(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8), material(0xd89b7c, .38, .36));
  stem.position.set(0, 0.5, -0.08);
  group.add(stem);
  return group;
}
