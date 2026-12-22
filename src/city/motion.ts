import type { Obstacle, Point } from "./layout.ts";

export interface Body {
  x: number;
  z: number;
  facing: number;
  speed: number;
  /** How far they tip into a turn. */
  lean: number;
}

const ACCELERATION = 9;
const BRAKING = 7;
const TURN_RATE = 8;
const LEAN = 0.022;
const MAX_LEAN = 0.2;
const SPACE = 0.95;
const CLEARANCE = 0.45;

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export const newBody = ([x, z]: Point, facing = Math.PI / 4): Body => ({ x, z, facing, speed: 0, lean: 0 });
export const distance = (body: Body, [x, z]: Point) => Math.hypot(x - body.x, z - body.z);

export function turnTo(body: Body, angle: number, delta: number): void {
  const turn = clamp(wrap(angle - body.facing), TURN_RATE * delta);
  body.facing = wrap(body.facing + turn);
  const lean = delta > 0 ? clamp((-turn / delta) * body.speed * LEAN, MAX_LEAN) : 0;
  body.lean += (lean - body.lean) * (1 - Math.exp(-delta * 10));
}

export function lookAt(body: Body, [x, z]: Point, delta: number): void {
  body.speed = Math.max(0, body.speed - BRAKING * 2 * delta);
  turnTo(body, Math.atan2(x - body.x, z - body.z), delta);
}

/** Speeds up, turns and slows down like something with weight. Returns the distance left. */
export function walkTo(body: Body, goal: Point, pace: number, delta: number, stopping = true): number {
  const left = distance(body, goal);
  if (left < 1e-6 || delta <= 0) return left;
  const heading = Math.atan2(goal[0] - body.x, goal[1] - body.z);
  const facing = Math.max(0.12, Math.cos(wrap(heading - body.facing)));
  const wanted = Math.min(pace * facing, stopping ? Math.sqrt(2 * BRAKING * left) + 0.15 : pace);
  body.speed += clamp(wanted - body.speed, (wanted > body.speed ? ACCELERATION : BRAKING * 2.5) * delta);
  turnTo(body, heading, delta);
  const step = Math.min(left, body.speed * delta);
  const angle = left < 0.5 ? heading : body.facing;
  body.x += Math.sin(angle) * step;
  body.z += Math.cos(angle) * step;
  return distance(body, goal);
}

/** Where to head now so as to pass beside whatever stands in the way. */
export function around(body: Body, goal: Point, obstacles: Obstacle[]): Point {
  const [dx, dz] = [goal[0] - body.x, goal[1] - body.z];
  const length = Math.hypot(dx, dz);
  if (length < 0.01) return goal;
  let nearest = Infinity;
  let detour = goal;
  for (const { at: [x, z], radius } of obstacles) {
    const along = ((x - body.x) * dx + (z - body.z) * dz) / length;
    const aside = ((x - body.x) * dz - (z - body.z) * dx) / length;
    const reach = radius + CLEARANCE;
    const goalInside = Math.hypot(goal[0] - x, goal[1] - z) < radius;
    if (goalInside || along <= 0 || along >= length || Math.abs(aside) >= radius || along > nearest) continue;
    nearest = along;
    const side = aside > 0 ? -1 : 1;
    detour = [x + (dz / length) * reach * side, z - (dx / length) * reach * side];
  }
  return detour;
}

/** Steps to one side when somebody is close in front. */
export function giveWay(body: Body, goal: Point, others: Iterable<Body>): Point {
  for (const other of others) {
    if (other === body) continue;
    const [dx, dz] = [other.x - body.x, other.z - body.z];
    const gap = Math.hypot(dx, dz);
    if (gap > SPACE || gap < 0.001) continue;
    const ahead = dx * Math.sin(body.facing) + dz * Math.cos(body.facing);
    if (ahead <= 0 || distance(body, goal) < SPACE) continue;
    return [body.x + Math.sin(body.facing - 0.9) * 1.2, body.z + Math.cos(body.facing - 0.9) * 1.2];
  }
  return goal;
}
