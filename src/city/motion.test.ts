import { expect, test } from "vitest";
import { OBSTACLES, POSITIONS, type Point } from "./layout.ts";
import { around, distance, giveWay, newBody, walkTo } from "./motion.ts";

const FRAME = 1 / 60;

function travel(from: Point, to: Point, pace: number, seconds = 20) {
  const body = newBody(from);
  const speeds: number[] = [];
  const trail: Point[] = [];
  for (let t = 0; t < seconds && distance(body, to) > 0.05; t += FRAME) {
    walkTo(body, around(body, to, OBSTACLES), pace, FRAME);
    speeds.push(body.speed);
    trail.push([body.x, body.z]);
  }
  return { body, speeds, trail };
}

test("people speed up, then slow down before they arrive", () => {
  const { body, speeds } = travel([0, 30], [8, 30], 2);
  expect(distance(body, [8, 30])).toBeLessThan(0.06);
  expect(speeds[0]).toBeLessThan(0.5);
  expect(Math.max(...speeds)).toBeCloseTo(2, 1);
  expect(speeds.at(-1)).toBeLessThan(1.2);
});

test("nobody jumps", () => {
  const { trail } = travel([0, 30], [-6, 24], 5);
  trail.slice(1).forEach(([x, z], i) => expect(Math.hypot(x - trail[i]![0], z - trail[i]![1])).toBeLessThan(0.1));
});

test("every place can be reached from every other without crossing a building", () => {
  const places = Object.values(POSITIONS);
  for (const [ax, az] of places) {
    for (const [bx, bz] of places) {
      const goal: Point = [bx + 2.2, bz + 2.7];
      const { body, trail } = travel([ax + 2.2, az + 2.7], goal, 5.5);
      expect(distance(body, goal)).toBeLessThan(0.06);
      for (const point of trail) {
        for (const [x, z] of places) expect(Math.hypot(point[0] - x, point[1] - z)).toBeGreaterThan(1.7);
      }
    }
  }
});

test("two people meeting on a road get past each other", () => {
  const [a, b] = [newBody([0, 30], Math.PI / 2), newBody([8, 30], -Math.PI / 2)];
  const [goalA, goalB]: Point[] = [[8, 30], [0, 30]];
  let closest = Infinity;
  for (let t = 0; t < 10; t += FRAME) {
    walkTo(a, giveWay(a, goalA!, [a, b], FRAME).target, 1.9, FRAME);
    walkTo(b, giveWay(b, goalB!, [a, b], FRAME).target, 1.9, FRAME);
    closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
  }
  expect(distance(a, goalA!)).toBeLessThan(0.1);
  expect(distance(b, goalB!)).toBeLessThan(0.1);
  expect(closest).toBeGreaterThan(0.4);
});
