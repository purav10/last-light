import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { DoubleSide, Matrix4, Mesh, type Group, type MeshStandardMaterial, type Object3D } from "three";
import { CLEARED, cut, fly, launch, type Chunk, type Flight } from "./wreck.ts";

const PIECE_SIZE = 1.05;
const cuts = new Map<string, Chunk[]>();

function chunksOf(name: string, models: Object3D[]): Chunk[] {
  const known = cuts.get(name);
  if (known) return known;
  const chunks: Chunk[] = [];
  for (const model of models) {
    model.updateWorldMatrix(true, true);
    // Relative to the place, not to the whole village.
    const home = model.parent ? model.parent.matrixWorld.clone().invert() : new Matrix4();
    model.traverse((node) => {
      if (node instanceof Mesh) chunks.push(...cut(node.geometry.clone().applyMatrix4(home.clone().multiply(node.matrixWorld)), PIECE_SIZE));
    });
  }
  cuts.set(name, chunks);
  return chunks;
}

/** The building itself in pieces. They are cut before they are needed, so that a breakdown never stutters. */
export function Debris({ name, models, tint, clock }: { name: string; models: Object3D[]; tint: MeshStandardMaterial; clock: RefObject<number> }) {
  const root = useRef<Group>(null);
  const chunks = chunksOf(name, models);
  const material = useMemo(() => {
    const copy = tint.clone();
    copy.color.set("#ffffff");
    copy.side = DoubleSide;
    return copy;
  }, [tint]);
  const flights = useRef<Flight[]>([]);
  const seen = useRef(0);

  useFrame(() => {
    if (!root.current) return;
    const t = clock.current;
    root.current.visible = t > 0 && t < CLEARED;
    if (!root.current.visible) return;
    const again = flights.current.length === 0 || t < seen.current;
    if (again) flights.current = chunks.map(launch);
    const delta = again ? t : t - seen.current;
    seen.current = t;
    root.current.children.forEach((mesh, i) => {
      const flight = flights.current[i]!;
      fly(flight, delta);
      mesh.position.copy(flight.at);
      mesh.rotation.set(flight.turn.x, flight.turn.y, flight.turn.z);
      mesh.scale.setScalar(Math.max(0.001, flight.scale));
    });
  });

  return (
    <group ref={root} visible={false}>
      {chunks.map(({ geometry }, i) => <mesh key={i} geometry={geometry} material={material} castShadow />)}
    </group>
  );
}
