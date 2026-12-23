import type { Obstacle, Point } from "./layout.ts";

export interface Body {
  x: number;
  z: number;
  facing: number;
  speed: number;
  /** How far they tip into a turn. */
  lean: number;
  /** Which way they are stepping aside, and how firmly. It changes slowly, so they stick to a side. */
  aside: number;
}

const ACCELERATION = 9;
const BRAKING = 7;
const TURN_RATE = 8;
const EAGERNESS = 11;
const LEAN = 0.022;
const MAX_LEAN = 0.2;
/** How far ahead people notice each other, and how wide a berth they give. */
const NOTICE = 2.6;
const BERTH = 0.85;
/** How strongly they step aside, compared with walking on. */
const SIDESTEP = 1.4;
/** How quickly they settle on a side. */
const RESOLVE = 3.5;
/** Someone must be clearly on the right before they are passed on the left. */
const PASS_RIGHT = 0.35;
const CLEARANCE = 0.45;

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export const newBody = ([x, z]: Point, facing = Math.PI / 4): Body => ({ x, z, facing, speed: 0, lean: 0, aside: 0 });
export const distance = (body: Body, [x, z]: Point) => Math.hypot(x - body.x, z - body.z);

export function turnTo(body: Body, angle: number, delta: number): void {
  const off = wrap(angle - body.facing);
  // Easing into the angle keeps people from swinging past it and back.
  const turn = clamp(off * (1 - Math.exp(-delta * EAGERNESS)), TURN_RATE * delta);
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
  if (left > 0.2) turnTo(body, heading, delta);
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

/**
 * Bends the way towards `goal` around anyone in front. Everyone passes on their own right, so two people
 * meeting head-on never pick the same side, and the bend grows smoothly, so nobody changes their mind.
 */
export function giveWay(body: Body, goal: Point, others: Iterable<Body>, delta: number): { target: Point; pace: number } {
  const left = distance(body, goal);
  if (left < 0.01) return { target: goal, pace: Infinity };
  const [fx, fz] = [(goal[0] - body.x) / left, (goal[1] - body.z) / left];
  let aside = 0;
  let pace = Infinity;
  for (const other of others) {
    if (other === body) continue;
    const [dx, dz] = [other.x - body.x, other.z - body.z];
    const ahead = dx * fx + dz * fz;
    const reach = Math.min(NOTICE, left + 0.3);
    if (ahead <= 0 || ahead > reach) continue;
    const toTheLeft = dx * fz - dz * fx;
    const alongside = Math.abs(toTheLeft);
    if (alongside > BERTH) continue;
    const together = (Math.sin(other.facing) * fx + Math.cos(other.facing) * fz) * other.speed;
    if (together > 0.5) {
      if (ahead < 1.5 && alongside < 0.5) pace = Math.min(pace, together * (ahead < 0.8 ? 0.7 : 1));
      if (ahead > 1 || together >= body.speed) continue;
    }
    const urgency = (1 - ahead / NOTICE) * (1 - (alongside / BERTH) ** 2);
    aside += urgency * (toTheLeft > -PASS_RIGHT ? -1 : 1);
  }
  body.aside += (Math.tanh(aside * 1.6) * SIDESTEP - body.aside) * (1 - Math.exp(-delta * RESOLVE));
  if (Math.abs(body.aside) < 0.03) return { target: goal, pace };
  const push = body.aside * Math.min(1, left);
  return { target: [body.x + (fx + fz * push) * 1.5, body.z + (fz - fx * push) * 1.5], pace };
}

/** True when somebody already stands where `body` wants to stop, and it has come as near as it politely can. */
export function crowdedOut(body: Body, goal: Point, others: Iterable<Body>): boolean {
  if (distance(body, goal) > BERTH + 0.25) return false;
  for (const other of others) {
    if (other !== body && other.speed < 0.3 && distance(other, goal) < BERTH * 0.8 && Math.hypot(other.x - body.x, other.z - body.z) < BERTH) return true;
  }
  return false;
}
