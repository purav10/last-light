import { Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CatmullRomCurve3, QuadraticBezierCurve3, Vector3, type Curve, type Group } from "three";
import { PLACES, type PlaceId } from "../sim/city.ts";
import { POSITIONS } from "./layout.ts";

function curveFor(from: PlaceId, to: PlaceId): Curve<Vector3> {
  const [ax, az] = POSITIONS[from];
  const [bx, bz] = POSITIONS[to];
  if (from === "windmill") {
    const far = Math.hypot(bx - ax, bz - az);
    return new QuadraticBezierCurve3(
      new Vector3(ax, 3.4, az), new Vector3((ax + bx) / 2, 3 + far * 0.24, (az + bz) / 2), new Vector3(bx, 2.6, bz));
  }
  const edge = 9.9;
  const points = to === "infirmary"
    ? [[edge, az], [edge, bz]]
    : [[edge, az], [edge, edge], [0, edge], [bx, edge]];
  return new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x!, 0.14, z!)), false, "catmullrom", 0.05);
}

function Supply({ from, to, flowing, rate }: { from: PlaceId; to: PlaceId; flowing: boolean; rate: number }) {
  const pulses = useRef<Group>(null);
  const clock = useRef(0);
  const curve = useMemo(() => curveFor(from, to), [from, to]);
  const points = useMemo(() => curve.getPoints(48), [curve]);
  const color = from === "windmill" ? "#fff3a8" : "#3fc4f0";

  useFrame((_, delta) => {
    clock.current += delta * rate;
    pulses.current?.children.forEach((pulse, i) => {
      curve.getPointAt((clock.current * 0.22 + i / 3) % 1, pulse.position);
    });
  });

  return (
    <>
      <Line points={points} color={flowing ? color : "#7d7a86"} lineWidth={from === "windmill" ? 1.5 : 5} transparent opacity={flowing ? 0.65 : 0.4} />
      <group ref={pulses} visible={flowing}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function SupplyLines({ isFlowing, rate }: { isFlowing: (from: PlaceId) => boolean; rate: number }) {
  return PLACES.flatMap(({ id, needs }) =>
    needs.map((need) => <Supply key={`${need}-${id}`} from={need} to={id} flowing={isFlowing(need)} rate={rate} />));
}
