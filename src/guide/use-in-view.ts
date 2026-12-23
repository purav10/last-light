import { useEffect, useRef, useState } from "react";

/** `near` turns on once and stays on, so a scene is only loaded when needed. `visible` follows the scroll. */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const watch = (rootMargin: string, onChange: (inside: boolean) => void) => {
      const observer = new IntersectionObserver(([entry]) => onChange(entry?.isIntersecting ?? false), { rootMargin });
      observer.observe(element);
      return observer;
    };
    const observers = [watch("60% 0px", (inside) => inside && setNear(true)), watch("0px", setVisible)];
    return () => observers.forEach((observer) => observer.disconnect());
  }, []);
  return { ref, near, visible };
}
