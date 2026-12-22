import { expect, test } from "vitest";
import { alongRoute, type Point } from "./layout.ts";

const route: Point[] = [[0, 0], [10, 0], [10, 10]];

test("moves along each leg in turn", () => {
  expect(alongRoute(route, 0)).toMatchObject({ x: 0, z: 0 });
  expect(alongRoute(route, 0.25)).toMatchObject({ x: 5, z: 0 });
  expect(alongRoute(route, 0.75)).toMatchObject({ x: 10, z: 5 });
  expect(alongRoute(route, 1)).toMatchObject({ x: 10, z: 10 });
});
