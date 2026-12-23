import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/** Seconds a building shakes before it bursts. */
export const SHAKE = 0.5;
/** Seconds after the burst until the last piece is gone. */
export const CLEARED = 2.6;

const GRAVITY = 19;
const BOUNCE = 0.36;
const FADE_FROM = 1.7;

export interface Chunk {
  /** Drawn around its own middle, so that it can tumble. */
  geometry: BufferGeometry;
  middle: Vector3;
  radius: number;
}

/** Cuts a model into pieces about `size` across. Small parts such as beams stay whole. */
export function cut(source: BufferGeometry, size: number): Chunk[] {
  const whole = source.index ? source.toNonIndexed() : source;
  const position = whole.getAttribute("position");
  const triangles = position.count / 3;
  const parts = connected(position, triangles);

  const bounds = new Map<number, { low: Vector3; high: Vector3 }>();
  const corner = new Vector3();
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i);
    const part = parts[Math.floor(i / 3)]!;
    const box = bounds.get(part);
    if (!box) bounds.set(part, { low: corner.clone(), high: corner.clone() });
    else {
      box.low.min(corner);
      box.high.max(corner);
    }
  }

  const cells = new Map<string, number[]>();
  const middle = new Vector3();
  for (let t = 0; t < triangles; t++) {
    const { low, high } = bounds.get(parts[t]!)!;
    if (low.distanceTo(high) < size * 2.4) middle.addVectors(low, high).multiplyScalar(0.5);
    else {
      middle.set(0, 0, 0);
      for (let k = 0; k < 3; k++) middle.add(corner.fromBufferAttribute(position, t * 3 + k));
      middle.divideScalar(3);
    }
    const key = [middle.x, middle.y, middle.z].map((value) => Math.floor(value / size)).join();
    cells.set(key, [...(cells.get(key) ?? []), t]);
  }
  return [...cells.values()].map((list) => piece(whole, list));
}

function piece(whole: BufferGeometry, triangles: number[]): Chunk {
  const geometry = new BufferGeometry();
  for (const [name, from] of Object.entries(whole.attributes)) {
    const values = new Float32Array(triangles.length * 3 * from.itemSize);
    triangles.forEach((t, i) => {
      for (let k = 0; k < 3; k++) for (let c = 0; c < from.itemSize; c++) values[(i * 3 + k) * from.itemSize + c] = from.getComponent(t * 3 + k, c);
    });
    geometry.setAttribute(name, new BufferAttribute(values, from.itemSize));
  }
  geometry.computeBoundingBox();
  const middle = geometry.boundingBox!.getCenter(new Vector3());
  geometry.translate(-middle.x, -middle.y, -middle.z);
  geometry.computeBoundingSphere();
  return { geometry, middle, radius: geometry.boundingSphere!.radius };
}

/** Numbers the triangles so that those touching each other share a number. */
function connected(position: BufferGeometry["attributes"][string], triangles: number): number[] {
  const parent = Array.from({ length: triangles }, (_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const owners = new Map<string, number>();
  for (let i = 0; i < position.count; i++) {
    const key = `${Math.round(position.getX(i) * 500)},${Math.round(position.getY(i) * 500)},${Math.round(position.getZ(i) * 500)}`;
    const t = Math.floor(i / 3);
    const owner = owners.get(key);
    if (owner === undefined) owners.set(key, t);
    else parent[root(t)] = root(owner);
  }
  return parent.map((_, i) => root(i));
}

export interface Flight {
  at: Vector3;
  speed: Vector3;
  turn: Vector3;
  spin: Vector3;
  scale: number;
  floor: number;
  age: number;
}

/** The same piece always flies the same way. */
const chance = (i: number, salt: number) => {
  const wave = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/** Thrown outwards from the foot of the building, and higher the nearer it was to the top. */
export function launch({ middle, radius }: Chunk, i: number): Flight {
  const angle = Math.atan2(middle.z, middle.x) + (chance(i, 1) - 0.5) * 0.9;
  const out = 1.6 + chance(i, 2) * 3.4;
  const spin = () => new Vector3(chance(i, 4) - 0.5, chance(i, 5) - 0.5, chance(i, 6) - 0.5).multiplyScalar(17 / Math.max(0.6, radius));
  return {
    at: middle.clone(),
    speed: new Vector3(Math.cos(angle) * out, 3.2 + chance(i, 3) * 4 + middle.y * 0.7, Math.sin(angle) * out),
    turn: new Vector3(),
    spin: spin(),
    scale: 1,
    floor: Math.min(radius * 0.45, 0.4),
    age: 0,
  };
}

export function fly(flight: Flight, delta: number): void {
  const { at, speed, turn, spin, floor } = flight;
  flight.age += delta;
  speed.y -= GRAVITY * delta;
  at.addScaledVector(speed, delta);
  turn.addScaledVector(spin, delta);
  if (at.y < floor && speed.y < 0) {
    at.y = floor;
    speed.y = speed.y < -1.2 ? -speed.y * BOUNCE : 0;
    speed.x *= 0.6;
    speed.z *= 0.6;
    spin.multiplyScalar(0.45);
  }
  flight.scale = Math.max(0, Math.min(1, 1 - (flight.age - FADE_FROM) / (CLEARED - FADE_FROM)));
}
