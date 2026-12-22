import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from "three";
import type { PlaceId } from "../sim/city.ts";
import { STAGES } from "./layout.ts";

const SHOW_FROM_HIDDEN = 8;

let sharedTexture: CanvasTexture | undefined;

function bannerTexture(): CanvasTexture {
  if (sharedTexture) return sharedTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 170;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#7ed39a";
    pen.fillRect(0, 0, 512, 170);
    pen.strokeStyle = "#fffbe9";
    pen.lineWidth = 10;
    pen.strokeRect(14, 14, 484, 142);
    pen.fillStyle = "#1e4a38";
    pen.font = "italic 900 94px Georgia, serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText("ALL FINE!", 256, 90, 440);
  }
  sharedTexture = new CanvasTexture(canvas);
  sharedTexture.colorSpace = SRGBColorSpace;
  sharedTexture.anisotropy = 4;
  return sharedTexture;
}

export function Banner({ id, hidden, fallen }: { id: PlaceId; hidden: number; fallen: boolean }) {
  const cloth = useRef<Group>(null);
  const shown = useRef(0);
  const texture = useMemo(bannerTexture, []);
  const { at, width } = STAGES[id].banner;
  const size = !fallen && hidden > SHOW_FROM_HIDDEN ? MathUtils.clamp(0.6 + hidden / 90, 0.6, 1) : 0;

  useFrame((_, delta) => {
    if (!cloth.current) return;
    shown.current = MathUtils.damp(shown.current, size, 5, Math.min(delta, 0.1));
    cloth.current.visible = shown.current > 0.03;
    cloth.current.scale.setScalar(Math.max(0.001, shown.current));
    cloth.current.rotation.z = -0.05 + (1 - Math.min(1, shown.current / 0.6)) * -0.9;
  });

  return (
    <group ref={cloth} position={at}>
      <mesh castShadow>
        <boxGeometry args={[width, width * 0.33, 0.05]} />
        <meshStandardMaterial map={texture} roughness={0.9} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}
