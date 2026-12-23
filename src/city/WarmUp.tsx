import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Mesh, type Material, type Texture } from "three";

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Hands the graphics card its programs and pictures a little at a time, so the first drawing is not a freeze. */
export function WarmUp({ onReady }: { onReady?: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let left = false;
    const prepare = async () => {
      const pictures = new Set<Texture>();
      scene.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        for (const material of [node.material].flat() as (Material & { map?: Texture | null })[]) if (material.map) pictures.add(material.map);
      });
      for (const picture of pictures) {
        await nextFrame();
        if (left) return;
        gl.initTexture(picture);
      }
      await gl.compileAsync(scene, camera);
      if (!left) onReady?.();
    };
    void prepare();
    return () => { left = true; };
  }, [gl, scene, camera, onReady]);
  return null;
}
