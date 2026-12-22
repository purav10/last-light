import { useMemo } from "react";
import { BufferGeometry, CatmullRomCurve3, CircleGeometry, Float32BufferAttribute, Vector3, type MeshStandardMaterial } from "three";
import { PLACES } from "../sim/city.ts";
import { onScreen, PLAZA, POSITIONS, type Point } from "./layout.ts";
import { useProp, useTone, type Prop } from "./models.ts";

export const MEADOW = "#cfd8a4";
const PATH = "#ebe3c4";
const WATER = "#a9d3da";
const BANK = "#e3e2bd";

/** Two groves frame the village and one lone tree breaks the symmetry. The rest stays open field. */
const SCENERY: [model: Prop, right: number, down: number, scale: number, turn?: number][] = [
  ["trees", -12.4, -9.6, 2.3], ["trees", -9.4, -12.2, 2, 1.4], ["tree_a", -14.8, -6, 2.7],
  ["trees", 3.4, -15.6, 1.9, 2], ["tree_b", 6.4, -14, 2.4],
  ["tree_a", 16.2, 9.4, 2.6], ["tree_b", 18, 10.6, 2.1], ["tree_b", -10.4, 11, 2.3],
  ["well", 0.2, 0.6, 2.2],
];

const flat = (points: Point[]) => new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), false, "centripetal");

/** A flat strip along a curve. Its width wanders a little, as if drawn by hand. */
function ribbon(points: Point[], width: number): BufferGeometry {
  const curve = flat(points);
  const steps = 72;
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const at = curve.getPointAt(i / steps);
    const along = curve.getTangentAt(i / steps);
    const half = (width / 2) * (1 + Math.sin(i * 0.28 + width * 9) * 0.07);
    positions.push(at.x + along.z * half, 0, at.z - along.x * half, at.x - along.z * half, 0, at.z + along.x * half);
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  if (geometry.getAttribute("normal").getY(0) < 0) {
    geometry.setIndex(index.map((_, i) => index[i - (i % 3) + (2 - (i % 3))]!));
    geometry.computeVertexNormals();
  }
  return geometry;
}

function patch(radius: number, seed: number): BufferGeometry {
  const geometry = new CircleGeometry(radius, 48).rotateX(-Math.PI / 2);
  const points = geometry.getAttribute("position");
  for (let i = 1; i < points.count; i++) {
    const angle = Math.atan2(points.getZ(i), points.getX(i));
    const wobble = 1 + Math.sin(angle * 3 + seed) * 0.05 + Math.sin(angle * 5 + seed * 2) * 0.03;
    points.setXYZ(i, points.getX(i) * wobble, 0, points.getZ(i) * wobble);
  }
  return geometry;
}

const front = ([x, z]: Point): Point => [x + 0.9, z + 2.4];

export function Ground() {
  const scenery = useTone("scenery");
  const { paths, patches, water, bank } = useMemo(() => {
    const [px, pz] = PLAZA;
    const paths = PLACES.map(({ id }, i) => {
      const [x, z] = front(POSITIONS[id]);
      const bend = i % 2 ? 1.1 : -1.1;
      return ribbon([[px, pz], [(px + x) / 2 + bend, (pz + z) / 2 + bend * 0.6], [x, z]], 1.5);
    });
    paths.push(ribbon([PLAZA, onScreen(4.4, 5), onScreen(3.2, 12), onScreen(5, 22), onScreen(4, 80)], 1.7));
    const stream: Point[] = [onScreen(7, -40), onScreen(9, -22), onScreen(13.4, -10), onScreen(14, -3), onScreen(19, 7), onScreen(34, 16), onScreen(50, 20)];
    return {
      paths,
      patches: [
        { at: PLAZA, shape: patch(2.7, 1) },
        ...PLACES.map(({ id }, i) => ({ at: [POSITIONS[id][0] + 0.2, POSITIONS[id][1] + 0.5] as Point, shape: patch(id === "homes" ? 4.3 : 3.7, i * 2.1) })),
      ],
      water: ribbon(stream, 2.5),
      bank: ribbon(stream, 3.3),
    };
  }, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color={MEADOW} roughness={1} />
      </mesh>
      <Flat shape={bank} color={BANK} height={0.008} />
      <Flat shape={water} color={WATER} height={0.014} />
      {paths.map((shape, i) => <Flat key={i} shape={shape} color={PATH} height={0.02} />)}
      {patches.map(({ at, shape }, i) => <Flat key={i} at={at} shape={shape} color={PATH} height={0.021} />)}
      {SCENERY.map((piece, i) => <Scenery key={i} piece={piece} material={scenery} />)}
    </>
  );
}

function Flat({ shape, color, height, at = [0, 0] }: { shape: BufferGeometry; color: string; height: number; at?: Point }) {
  return (
    <mesh geometry={shape} position={[at[0], height, at[1]]} receiveShadow>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function Scenery({ piece: [name, right, down, scale, turn = 0], material }: { piece: (typeof SCENERY)[number]; material: MeshStandardMaterial }) {
  const [x, z] = onScreen(right, down);
  return <primitive object={useProp(name, material)} position={[x, 0, z]} scale={scale} rotation={[0, turn, 0]} />;
}
