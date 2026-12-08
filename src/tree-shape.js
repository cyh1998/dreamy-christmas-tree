const TAU = Math.PI * 2;

export function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

// Gentle scalloping gives branches a layered outline without rigid rings.
export function treeRadius(t, radius) {
  const wave = 0.5 + 0.5 * Math.cos(t * TAU * 9.5);
  return radius * (1 - t) * (0.79 + 0.21 * wave);
}

export function starPoint(t, radius = 0.4) {
  const step = ((t % 1) + 1) % 1 * 10;
  const i = Math.floor(step);
  const mix = step - i;
  const point = (n) => {
    const angle = n * Math.PI / 5;
    const r = n % 2 === 0 ? radius : radius * 0.44;
    return [Math.sin(angle) * r, Math.cos(angle) * r];
  };
  const a = point(i);
  const b = point(i + 1);
  return [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix];
}

export function createTreeData({ count, height, radius, seed = 1225 }) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const origins = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const t = Math.pow(random(), 1.3) * 0.985;
    const outer = random() > 0.2;
    const r = treeRadius(t, radius) * (outer ? 0.84 + random() * 0.16 : Math.sqrt(random()) * 0.74);
    const angle = i * 2.399963 + random() * 0.6;
    positions.set([Math.cos(angle) * r, t * height, Math.sin(angle) * r], i * 3);
    const originAngle = random() * TAU;
    const originRadius = 4 + random() * 9;
    origins.set([Math.cos(originAngle) * originRadius, -2 + random() * 13, Math.sin(originAngle) * originRadius], i * 3);
    seeds.set([random(), random(), random(), random()], i * 4);
  }
  return { positions, origins, seeds };
}

export function createSceneData(config) {
  const random = seededRandom(config.tree.seed + 1);
  const { height, radius, count } = config.tree;
  const body = createTreeData(config.tree);
  const counts = config.particles;
  const total = count + Object.values(counts).reduce((a, b) => a + b, 0);
  const positions = new Float32Array(total * 3);
  const origins = new Float32Array(total * 3);
  const seeds = new Float32Array(total * 4);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const kinds = new Float32Array(total);
  const palette = Object.fromEntries(Object.entries(config.palette).map(([name, hex]) => {
    const value = parseInt(hex.slice(1), 16);
    // Shader arithmetic and bloom operate in linear light; OutputPass encodes sRGB.
    const linear = (n) => n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
    return [name, [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255].map(linear)];
  }));
  let index = 0;
  function add(position, kind, color, size, origin, seed) {
    const a = random() * TAU;
    const r = 4 + random() * 9;
    positions.set(position, index * 3);
    origins.set(origin || [Math.cos(a) * r, random() * 13 - 2, Math.sin(a) * r], index * 3);
    seeds.set(seed || [random(), random(), random(), random()], index * 4);
    colors.set(palette[color], index * 3);
    sizes[index] = size;
    kinds[index++] = kind;
  }

  for (let i = 0; i < count; i++) {
    const color = random();
    add(body.positions.subarray(i * 3, i * 3 + 3), 0,
      color < 0.56 ? 'white' : color < 0.86 ? 'gold' : color < 0.94 ? 'shadow' : 'blue',
      0.45 + Math.pow(random(), 3) * 1.65,
      body.origins.subarray(i * 3, i * 3 + 3), body.seeds.subarray(i * 4, i * 4 + 4));
  }
  // The shader advances these particles along one continuous conical helix.
  for (let i = 0; i < counts.garland; i++) {
    const t = i / counts.garland;
    const angle = t * TAU * 4.15;
    const r = radius * (1 - t) * 1.025;
    add([Math.cos(angle) * r, t * height, Math.sin(angle) * r], 1,
      random() > 0.18 ? 'gold' : 'paleGold', 0.57 + random() * 0.88, null,
      [random(), random(), t, random()]);
  }
  // Small spherical point clusters make luminous ornaments, never individual meshes.
  for (let i = 0; i < counts.ornaments; i++) {
    const cluster = Math.floor(i / 12);
    const t = 0.08 + ((cluster * 0.618034) % 1) * 0.83;
    const a = cluster * 2.39996;
    const r = treeRadius(t, radius) * 1.025;
    const polar = random() * TAU;
    const cosTheta = random() * 2 - 1;
    const ornamentRadius = 0.045 + random() * 0.025;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    add([Math.cos(a) * r + Math.cos(polar) * sinTheta * ornamentRadius,
      t * height + cosTheta * ornamentRadius,
      Math.sin(a) * r + Math.sin(polar) * sinTheta * ornamentRadius], 2,
      cluster % 7 === 0 ? 'blue' : cluster % 3 === 0 ? 'white' : 'paleGold', 0.85 + random() * 0.8);
  }
  for (let i = 0; i < counts.star; i++) {
    const p = starPoint(random(), 0.42);
    const fill = i < counts.star * 0.58 ? 0.97 + random() * 0.035 : Math.sqrt(random());
    add([p[0] * fill, height + 0.42 + p[1] * fill, (random() - 0.5) * 0.06], 3,
      random() > 0.35 ? 'paleGold' : 'white', 0.55 + random() * 1.0);
  }
  for (let i = 0; i < counts.dust; i++) {
    const t = random();
    const a = random() * TAU;
    const r = radius * (1 - t) + 0.08;
    add([Math.cos(a) * r, t * height, Math.sin(a) * r], 4, 'gold', 0.55 + random() * 1.2);
  }
  for (let i = 0; i < counts.halo; i++) {
    const a = random() * TAU;
    const r = 1.15 + random() * 2.7;
    add([Math.cos(a) * r, -0.23 + random() * 0.12, Math.sin(a) * r], 5,
      random() > 0.3 ? 'gold' : 'white', 0.4 + random() * 1.2);
  }
  for (let i = 0; i < counts.snow; i++) {
    add([(random() - 0.5) * 32, random() * 22 - 5, (random() - 0.5) * 26], 6,
      random() > 0.16 ? 'white' : 'blue', 0.35 + Math.pow(random(), 3) * 1.65);
  }
  for (let i = 0; i < counts.sky; i++) {
    add([(random() - 0.5) * 44, random() * 24 - 4, -13 - random() * 13], 7,
      random() > 0.6 ? 'blue' : 'white', 0.35 + random() * 0.6);
  }
  return { positions, origins, seeds, colors, sizes, kinds, count: total };
}
