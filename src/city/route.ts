import { CurvePath, LineCurve3, QuadraticBezierCurve3, Vector3 } from "three";
import type { Point } from "./layout.ts";

/** Joins points with straight lines and rounds the corners, so vehicles turn instead of snapping. */
export function smoothRoute(points: Point[], radius = 1.1): CurvePath<Vector3> {
  const corners = points.map(([x, z]) => new Vector3(x, 0, z));
  const path = new CurvePath<Vector3>();
  let from = corners[0]!;
  for (let i = 1; i < corners.length - 1; i++) {
    const corner = corners[i]!;
    const before = shorten(corner, corners[i - 1]!, radius);
    const after = shorten(corner, corners[i + 1]!, radius);
    path.add(new LineCurve3(from, before));
    path.add(new QuadraticBezierCurve3(before, corner, after));
    from = after;
  }
  path.add(new LineCurve3(from, corners.at(-1)!));
  return path;
}

function shorten(corner: Vector3, towards: Vector3, radius: number): Vector3 {
  const step = towards.clone().sub(corner);
  return corner.clone().add(step.setLength(Math.min(radius, step.length() / 2)));
}

export function loopRoute(half: number, radius: number): CurvePath<Vector3> {
  return smoothRoute([[0, -half], [half, -half], [half, half], [-half, half], [-half, -half], [0, -half]], radius);
}

export const easeInOut = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
