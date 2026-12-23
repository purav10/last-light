import { OBSTACLES, type Point } from "./layout.ts";
import { around, crowdedOut, distance, giveWay, lookAt, newBody, walkTo, type Body } from "./motion.ts";
import { WALK, type Step } from "./steps.ts";

const ARRIVED = 0.06;
const PASSED = 0.7;
const PATIENCE = 1.2;
const NOBODY: Body[] = [];

/** Somebody's body, and how far they are through their list of things to do. */
export interface Mind {
  body: Body;
  steps: Step[];
  routine: Step[];
  index: number;
  passed: number;
  elapsed: number;
  /** Seconds spent hardly moving while trying to get somewhere. */
  waited: number;
}

const NOTHING: Step[] = [];

export const newMind = (start: Point): Mind => ({ body: newBody(start), steps: NOTHING, routine: NOTHING, index: 0, passed: 0, elapsed: 0, waited: 0 });

interface World {
  /** Done once, from the top whenever it changes. */
  steps: Step[];
  /** Repeated for as long as there is nothing else to do. */
  routine: Step[];
  crowd: Iterable<Body>;
  delta: number;
  calm?: boolean;
}

/** One moment of somebody's day: walk on, or carry on with what they came for. */
export function think(mind: Mind, { steps, routine, crowd, delta, calm = false }: World): { step: Step | undefined; walking: boolean } {
  const { body } = mind;
  const errand = mind.steps[mind.index];
  const delivering = errand?.carry !== undefined && mind.steps !== steps && !steps[0]?.urgent && !calm;
  if (!delivering && (mind.steps !== steps || mind.routine !== routine)) {
    Object.assign(mind, { index: mind.steps === steps ? Math.min(mind.index, steps.length) : 0, passed: 0, elapsed: 0, steps, routine });
  }
  const step = delivering ? errand : steps[mind.index] ?? routine[(mind.index - steps.length) % routine.length];
  if (!step) return { step, walking: false };
  const goal = step.to ?? [body.x, body.z];

  if (calm) {
    [body.x, body.z] = goal;
    if (step.look) body.facing = Math.atan2(step.look[0] - body.x, step.look[1] - body.z);
    return { step, walking: false };
  }
  const via = step.via ?? [];
  const lastStretch = mind.passed >= via.length;
  const there = distance(body, goal) <= ARRIVED || (lastStretch && crowdedOut(body, goal, crowd)) || mind.waited > PATIENCE * 2;
  if (mind.elapsed === 0 && !there) {
    if (mind.passed === 0 && via.length > 0) mind.passed = nearest(body, via);
    while (mind.passed < via.length && distance(body, via[mind.passed]!) < PASSED) mind.passed += 1;
    const next = around(body, via[mind.passed] ?? goal, OBSTACLES);
    // Someone who has been held up for long just walks on.
    const { target, pace } = giveWay(body, next, mind.waited > PATIENCE ? NOBODY : crowd, delta);
    walkTo(body, target, Math.min(pace, step.pace ?? WALK), delta, target === goal);
    mind.waited = body.speed < 0.4 ? mind.waited + delta : Math.max(0, mind.waited - delta);
    return { step, walking: true };
  }
  mind.waited = 0;
  mind.elapsed += delta;
  lookAt(body, step.look ?? [body.x + Math.sin(body.facing), body.z + Math.cos(body.facing)], delta);
  if (mind.elapsed >= step.seconds) {
    Object.assign(mind, { elapsed: 0, passed: 0, index: mind.index + 1 });
    if (!delivering && mind.index >= steps.length + routine.length * 2) mind.index -= routine.length;
  }
  return { step, walking: false };
}

function nearest(body: Body, points: Point[]): number {
  return points.reduce((best, point, i) => (distance(body, point) < distance(body, points[best]!) ? i : best), 0);
}
