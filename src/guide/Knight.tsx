/** Filmed from the 3D model ahead of time, so that he costs nothing while the page scrolls. */
export function Knight({ mood, children }: { mood: "waits" | "yes" | "no"; children: string }) {
  return (
    <aside className="knight">
      <p>{children}</p>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/knight/still.webp" />
        <img src={`/knight/${mood}.webp`} alt="A small knight" width={420} height={440} loading="lazy" />
      </picture>
    </aside>
  );
}
