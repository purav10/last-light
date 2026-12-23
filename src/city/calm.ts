import { useSyncExternalStore } from "react";

const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const watch = (onChange: () => void) => {
  const motion = query();
  motion.addEventListener("change", onChange);
  return () => motion.removeEventListener("change", onChange);
};

/** True for people who asked their device for less movement. */
export const useCalm = () => useSyncExternalStore(watch, () => query().matches, () => false);
