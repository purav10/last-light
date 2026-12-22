import { expect, test } from "vitest";
import { easeInOut } from "./route.ts";

test("easing starts and stops gently", () => {
  expect(easeInOut(0)).toBe(0);
  expect(easeInOut(1)).toBe(1);
  expect(easeInOut(0.05)).toBeLessThan(0.01);
});
