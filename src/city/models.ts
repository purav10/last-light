import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { Mesh, MeshStandardMaterial, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

export type Hero = "barbarian" | "mage" | "rogue" | "knight";
export type Prop =
  | "windmill" | "watermill" | "market" | "infirmary" | "castle" | "home_a" | "home_b" | "home_c"
  | "ruin" | "scaffolding" | "grain" | "tree_a" | "tree_b" | "trees" | "rock" | "hills" | "mountain"
  | "cloud" | "wheelbarrow" | "barrel" | "crate" | "lumber" | "stone" | "flag" | "well" | "fence";

const VILLAGE = "/models/village.glb";
const heroFile = (hero: Hero) => `/models/${hero}.glb`;

function castShadows(root: Object3D) {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.castShadow = true;
    node.receiveShadow = true;
  });
}

/** Pass a material to tint this copy without changing every other building. */
export function useProp(name: Prop, tint?: MeshStandardMaterial): Object3D {
  const { scene } = useGLTF(VILLAGE, false, false);
  return useMemo(() => {
    const source = scene.getObjectByName(name);
    if (!source) throw new Error(`village.glb has no model called ${name}`);
    const copy = source.clone(true);
    castShadows(copy);
    if (tint) copy.traverse((node) => { if (node instanceof Mesh) node.material = tint; });
    return copy;
  }, [scene, name, tint]);
}

export function useTint(): MeshStandardMaterial {
  const { materials } = useGLTF(VILLAGE, false, false);
  return useMemo(() => {
    const [shared] = Object.values(materials);
    if (!(shared instanceof MeshStandardMaterial)) throw new Error("village.glb has no material");
    return shared.clone();
  }, [materials]);
}

export function useHero(hero: Hero) {
  const { scene, animations } = useGLTF(heroFile(hero), false, false);
  const body = useMemo(() => {
    // Skinned models need this special clone, or every copy shares one skeleton.
    const copy = cloneSkinned(scene);
    castShadows(copy);
    copy.traverse((node) => { node.frustumCulled = false; });
    return copy;
  }, [scene]);
  return { body, animations };
}

for (const hero of ["barbarian", "mage", "rogue", "knight"] satisfies Hero[]) useGLTF.preload(heroFile(hero), false, false);
useGLTF.preload(VILLAGE, false, false);
