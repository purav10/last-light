import { expect, test } from "vitest";
import { easeInOut, loopRoute, smoothRoute } from "./route.ts";

test("a route starts and ends where it should", () => {
  const route = smoothRoute([[0, 0], [10, 0], [10, 10]]);
  expect(route.getPointAt(0).toArray()).toEqual([0, 0, 0]);
  expect(route.getPointAt(1).x).toBeCloseTo(10);
  expect(route.getPointAt(1).z).toBeCloseTo(10);
});

test("vehicles never turn sharply", () => {
  const route = loopRoute(4, 1.2);
  for (let i = 0; i < 200; i++) {
    const turn = route.getTangentAt(i / 200).angleTo(route.getTangentAt((i + 1) / 200));
    expect(turn).toBeLessThan(0.35);
  }
});

test("easing starts and stops gently", () => {
  expect(easeInOut(0)).toBe(0);
  expect(easeInOut(1)).toBe(1);
  expect(easeInOut(0.05)).toBeLessThan(0.01);
});
