import { useMemo } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { PLACES } from "../sim/city.ts";
import { BOARD, OUTER_RING, POSITIONS, RING, type Point } from "./layout.ts";
import { useProp, type Prop } from "./models.ts";
import { Box } from "./shapes.tsx";

const PATH = "#e3bd80";

type Decoration = [model: Prop, x: number, z: number, scale: number, turn?: number];

const DECORATIONS: Decoration[] = [
  ["castle", 0, 0, 1.42, Math.PI / 4],
  ["trees", -2.5, -7.9, 1.7], ["trees", 2.5, -7.7, 1.6, 1.2], ["lumber", 1.9, -5.5, 3.4, 0.5],
  ["trees", -7.9, -2.4, 1.6, 0.6], ["trees", -7.6, 2.3, 1.6, 2], ["stone", -5.4, -2.2, 3.4, 0.4],
  ["grain", -2.3, 6.4, 1.3], ["grain", -2.3, 9.0, 1.2, 0.5], ["grain", 2.4, 6.5, 1.3, 0.3], ["grain", 2.4, 9.1, 1.2],
  ["mountain", -12.3, -12.3, 1.5], ["hills", -9, -12.6, 1.3], ["hills", -12.6, -8.6, 1.3, 1],
  ["trees", -4.5, -12.8, 1.1], ["trees", 4.6, -12.8, 1.2, 1], ["tree_a", 0.4, -12.7, 2], ["trees", 9.4, -12.7, 1.1, 2], ["rock", 12.6, -12.4, 4],
  ["trees", -12.8, -3.6, 1.1], ["tree_b", -12.7, 0.6, 2.1], ["trees", -12.8, 5, 1.2, 1], ["tree_a", -12.6, 9.4, 2.1], ["rock", -12.6, 12.4, 4, 1],
  ["tree_b", 12.8, -7.6, 1.8], ["rock", 12.8, 2.4, 3.5, 2], ["tree_b", -7.4, 12.8, 1.7], ["rock", 3.2, 12.8, 3.5], ["tree_b", 12.7, 7.6, 1.6],
  ["flag", 2.1, 2.1, 5, 0.6], ["barrel", 4.9, 5.2, 3], ["crate", 5.1, -4.9, 3, 0.4],
];

export function Ground() {
  const grass = useMemo(grassTexture, []);
  const reach = OUTER_RING - RING;
  const middle = (OUTER_RING + RING) / 2;
  return (
    <>
      <mesh position={[0, -1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#38a5d8" roughness={0.55} />
      </mesh>
      <mesh position={[0, -1.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOARD + 2.6, BOARD + 2.6]} />
        <meshStandardMaterial color="#8adbe8" transparent opacity={0.55} />
      </mesh>
      <Box at={[0, -0.85, 0]} size={[BOARD, 1.3, BOARD]} color="#b9784a" />
      <Box at={[0, -0.24, 0]} size={[BOARD + 0.25, 0.44, BOARD + 0.25]} color="#7fbf3f" />
      <mesh position={[0, -0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[BOARD - 0.1, BOARD - 0.1]} />
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      <Ring half={RING} width={1.5} />
      <Ring half={OUTER_RING} width={1.4} />
      {[-1, 1].map((side) => (
        <Box key={side} at={[0, 0, side * middle]} size={[1.3, 0.07, reach]} color={PATH} castShadow={false} />
      ))}
      <Box at={[-middle, 0, 0]} size={[reach, 0.07, 1.3]} color={PATH} castShadow={false} />
      {PLACES.map(({ id }) => {
        const [x, z] = POSITIONS[id];
        const depth = id === "market" ? 6.2 : 6.6;
        return <Box key={id} at={[x, 0.01, z]} size={[6.2, 0.14, depth]} color={id === "homes" ? "#a6d65c" : "#d9c79d"} castShadow={false} />;
      })}
      {DECORATIONS.map((decoration, i) => <Decor key={i} decoration={decoration} />)}
    </>
  );
}

function Decor({ decoration: [name, x, z, scale, turn = 0] }: { decoration: Decoration }) {
  return <primitive object={useProp(name)} position={[x, 0.02, z]} scale={scale} rotation={[0, turn, 0]} />;
}

function Ring({ half, width }: { half: number; width: number }) {
  const long = half * 2 + width;
  return [-1, 1].map((side) => (
    <group key={side}>
      <Box at={[0, 0, side * half]} size={[long, 0.07, width]} color={PATH} castShadow={false} />
      <Box at={[side * half, 0.001, 0]} size={[width, 0.07, long]} color={PATH} castShadow={false} />
    </group>
  ));
}

function grassTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#93cf49";
    pen.fillRect(0, 0, 64, 64);
    pen.fillStyle = "#88c541";
    pen.fillRect(0, 0, 32, 32);
    pen.fillRect(32, 32, 32, 32);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(BOARD / 3, BOARD / 3);
  texture.anisotropy = 8;
  return texture;
}
