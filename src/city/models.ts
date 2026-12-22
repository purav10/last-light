import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace, type Object3D, type Texture } from "three";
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

type Tone = "building" | "scenery";

/** Colour is kept for people and trouble, so everything built or grown is repainted in quieter tones. */
const TONES: Record<Tone, { wash: [number, number, number]; strength: number; lift: number }> = {
  building: { wash: [255, 248, 232], strength: 0.42, lift: 1.12 },
  scenery: { wash: [196, 208, 150], strength: 0.6, lift: 1.5 },
};

const repainted = new Map<Tone, Texture>();

function repaint(source: Texture, tone: Tone): Texture {
  const done = repainted.get(tone);
  if (done) return done;
  const image = source.image as ImageBitmap;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const pen = canvas.getContext("2d")!;
  pen.drawImage(image, 0, 0);
  const pixels = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { wash, strength, lift } = TONES[tone];
  for (let i = 0; i < pixels.data.length; i += 4) {
    const light = (pixels.data[i]! * 0.3 + pixels.data[i + 1]! * 0.59 + pixels.data[i + 2]! * 0.11) / 255;
    for (let c = 0; c < 3; c++) {
      pixels.data[i + c] = (pixels.data[i + c]! * (1 - strength) + wash[c]! * light * strength) * lift;
    }
  }
  pen.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  repainted.set(tone, texture);
  return texture;
}

/** A fresh material, so tinting one place never changes another. */
export function useTone(tone: Tone): MeshStandardMaterial {
  const { materials } = useGLTF(VILLAGE, false, false);
  return useMemo(() => {
    const [shared] = Object.values(materials);
    if (!(shared instanceof MeshStandardMaterial) || !shared.map) throw new Error("village.glb has no painted material");
    const material = shared.clone();
    material.map = repaint(shared.map, tone);
    material.roughness = 0.9;
    return material;
  }, [materials, tone]);
}

export function useProp(name: Prop, material: MeshStandardMaterial): Object3D {
  const { scene } = useGLTF(VILLAGE, false, false);
  return useMemo(() => {
    const source = scene.getObjectByName(name);
    if (!source) throw new Error(`village.glb has no model called ${name}`);
    const copy = source.clone(true);
    castShadows(copy);
    copy.traverse((node) => { if (node instanceof Mesh) node.material = material; });
    return copy;
  }, [scene, name, material]);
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
