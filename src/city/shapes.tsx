import type { ThreeElements } from "@react-three/fiber";
import { BoxGeometry, CylinderGeometry, MeshStandardMaterial, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Vector = [number, number, number];
type MeshProps = Omit<ThreeElements["mesh"], "position" | "geometry" | "material">;

function cached<T>(make: (key: string) => T): (key: string) => T {
  const store = new Map<string, T>();
  return (key) => {
    const found = store.get(key) ?? make(key);
    store.set(key, found);
    return found;
  };
}

const numbers = (key: string) => key.split(",").map(Number) as Vector;
export const paint = cached((color) => new MeshStandardMaterial({ color, roughness: 0.82 }));
const boxes = cached<BufferGeometry>((key) => {
  const [x, y, z] = numbers(key);
  const smallest = Math.min(x, y, z);
  return smallest < 0.08 ? new BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, 2, Math.min(0.12, smallest * 0.25));
});
const tubes = cached((key) => {
  const [top, bottom, height] = numbers(key);
  return new CylinderGeometry(top, bottom, height, 24);
});

export function Box({ at, size, color, ...rest }: { at: Vector; size: Vector; color: string } & MeshProps) {
  return <mesh position={at} geometry={boxes(size.join())} material={paint(color)} castShadow receiveShadow {...rest} />;
}

interface TubeProps {
  at: Vector;
  radius: number;
  height: number;
  color: string;
  top?: number;
}

export function Tube({ at, radius, height, color, top = radius, ...rest }: TubeProps & MeshProps) {
  return (
    <mesh position={at} geometry={tubes([top, radius, height].join())} material={paint(color)} castShadow receiveShadow {...rest} />
  );
}
