import type { ThreeElements } from "@react-three/fiber";

type Vector = [number, number, number];

interface BoxProps {
  at: Vector;
  size: Vector;
  color: string;
}

export function Box({ at, size, color, ...rest }: BoxProps & Omit<ThreeElements["mesh"], "position">) {
  return (
    <mesh position={at} castShadow receiveShadow {...rest}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

interface TubeProps {
  at: Vector;
  radius: number;
  height: number;
  color: string;
  top?: number;
}

export function Tube({ at, radius, height, color, top = radius }: TubeProps) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <cylinderGeometry args={[top, radius, height, 24]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}
