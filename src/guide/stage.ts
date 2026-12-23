import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const FIRST_FRAMES_MS = 250;
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/** How many pixels of each scene are on screen, in page order. Only the largest is animated. */
const showing = new Map<HTMLElement, number>();
const listeners = new Set<() => void>();
let leading: HTMLElement | null = null;

function report(element: HTMLElement, pixels: number | null) {
  if (pixels === null) showing.delete(element);
  else showing.set(element, pixels);
  const largest = Math.max(0, ...showing.values());
  // Whoever is moving keeps going until another is clearly larger, so they never flicker between two.
  const keep = leading && (showing.get(leading) ?? 0) > largest * 0.85;
  const best = keep ? leading : [...showing].find(([, size]) => size > 0 && size === largest)?.[0] ?? null;
  if (best === leading) return;
  leading = best;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Turns true in page order, one scene at a time, once the one before it is ready. */
let turn = 0;
const waiting = new Set<() => void>();
const takeTurn = (next: number) => {
  turn = next;
  waiting.forEach((listener) => listener());
};
const subscribeTurn = (listener: () => void) => {
  waiting.add(listener);
  return () => { waiting.delete(listener); };
};

/**
 * Looks after a heavy 3D scene. It is built early, when its turn comes, rather than while the reader scrolls to it.
 * After that it only moves while it is the largest scene on screen, so two never slow each other down.
 */
export function useStage<T extends HTMLElement>(order: number) {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [stage, setStage] = useState<"building" | "drawing" | "done">("building");
  const leads = useSyncExternalStore(subscribe, () => leading !== null && leading === ref.current, () => false);
  const called = useSyncExternalStore(subscribeTurn, () => turn >= order, () => order === 0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (order === 0) takeTurn(0);
    const size = new IntersectionObserver(([entry]) => entry && report(element, entry.intersectionRect.height), { threshold: STEPS });
    const approach = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "30% 0px" });
    size.observe(element);
    approach.observe(element);
    return () => {
      size.disconnect();
      approach.disconnect();
      report(element, null);
    };
  }, [order]);
  const onReady = useCallback(() => {
    // Everyone gets a few frames, so that a scene which is not moving still shows a picture.
    setStage("drawing");
    setTimeout(() => {
      setStage("done");
      takeTurn(Math.max(turn, order + 1));
    }, FIRST_FRAMES_MS);
  }, [order]);
  return { ref, built: called || near, awake: stage === "drawing" || (stage === "done" && leads), onReady };
}

export function useVisible<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}
