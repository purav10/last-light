import type { Headline } from "./headlines.ts";

export function HeadlineCard({ headline, day, onClose }: { headline: Headline; day: number; onClose: () => void }) {
  return (
    <aside className="headline" role="status">
      <p className="paper-name"><span>The Aethon Post</span><span>Day {day}</span></p>
      <h2>{headline.title}</h2>
      <p>{headline.story}</p>
      <button onClick={onClose}>Back to the village</button>
    </aside>
  );
}
