import { BoxGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { expect, test } from "vitest";
import { CLEARED, cut, fly, launch } from "./wreck.ts";

const wall = new BoxGeometry(4, 3, 0.4, 16, 12, 2);
const beam = new BoxGeometry(1, 0.2, 0.2).translate(0.4, 5, 0);
const house = mergeGeometries([wall, beam]);

test("every triangle ends up in exactly one piece", () => {
  const triangles = cut(house, 1).reduce((sum, { geometry }) => sum + geometry.getAttribute("position").count / 3, 0);
  expect(triangles).toBe(house.index!.count / 3);
});

test("a big wall breaks up, and a small beam stays whole", () => {
  const chunks = cut(house, 1);
  expect(chunks.length).toBeGreaterThan(8);
  const beams = chunks.filter(({ middle }) => middle.y > 4);
  expect(beams).toHaveLength(1);
  expect(beams[0]!.middle.distanceTo(new Vector3(0.4, 5, 0))).toBeLessThan(0.001);
});

test("pieces fly up, never sink into the ground, and are gone in the end", () => {
  cut(house, 1).forEach((chunk, i) => {
    const flight = launch(chunk, i);
    let highest = flight.at.y;
    for (let t = 0; t <= CLEARED + 0.1; t += 1 / 60) {
      fly(flight, 1 / 60);
      highest = Math.max(highest, flight.at.y);
      expect(flight.at.y).toBeGreaterThanOrEqual(Math.min(flight.floor, chunk.middle.y));
    }
    expect(highest).toBeGreaterThan(chunk.middle.y + 0.2);
    expect(Math.hypot(flight.at.x, flight.at.z)).toBeLessThan(9);
    expect(flight.scale).toBe(0);
  });
});
