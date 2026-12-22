import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from "three";
import { Tube } from "./shapes.tsx";

const SHOW_FROM_HIDDEN = 8;
const WIDTH = 2.9;

let sharedTexture: CanvasTexture | undefined;

function bannerTexture(): CanvasTexture {
  if (sharedTexture) return sharedTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 170;
  const pen = canvas.getContext("2d");
  if (pen) {
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif";
    pen.fillStyle = "#38b45a";
    pen.fillRect(0, 0, 512, 170);
    pen.strokeStyle = "#ffe27a";
    pen.lineWidth = 14;
    pen.strokeRect(12, 12, 488, 146);
    pen.font = `98px ${font}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.lineJoin = "round";
    pen.strokeStyle = "#17502a";
    pen.lineWidth = 16;
    pen.strokeText("ALL FINE!", 256, 92, 440);
    pen.fillStyle = "#ffffff";
    pen.fillText("ALL FINE!", 256, 92, 440);
  }
  sharedTexture = new CanvasTexture(canvas);
  sharedTexture.colorSpace = SRGBColorSpace;
  sharedTexture.anisotropy = 4;
  return sharedTexture;
}

export function Banner({ hidden, fallen }: { hidden: number; fallen: boolean }) {
  const stand = useRef<Group>(null);
  const shown = useRef(0);
  const texture = useMemo(bannerTexture, []);
  const size = !fallen && hidden > SHOW_FROM_HIDDEN ? MathUtils.clamp(0.65 + hidden / 100, 0.65, 1) : 0;

  useFrame((_, delta) => {
    if (!stand.current) return;
    shown.current = MathUtils.damp(shown.current, size, 5, Math.min(delta, 0.1));
    stand.current.visible = shown.current > 0.03;
    stand.current.scale.setScalar(Math.max(0.001, shown.current));
    stand.current.rotation.x = (1 - Math.min(1, shown.current / 0.65)) * 1.2;
  });

  return (
    <group ref={stand} position={[-1.3, 0, 2.2]} rotation={[0, 0.3, 0]}>
      {[-WIDTH / 2, WIDTH / 2].map((x) => <Tube key={x} at={[x, 1.1, -0.05]} radius={0.07} height={2.2} color="#8a5434" />)}
      <mesh position={[0, 1.65, 0]} castShadow>
        <boxGeometry args={[WIDTH, WIDTH * 0.33, 0.06]} />
        <meshStandardMaterial map={texture} roughness={0.9} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}
