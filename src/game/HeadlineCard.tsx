import { CASES } from "../sim/cases.ts";
import type { Headline } from "./headlines.ts";

export function HeadlineCard({ headline, day, onClose }: { headline: Headline; day: number; onClose: () => void }) {
  const number = CASES.findIndex(({ id }) => id === headline.caseId) + 1;
  const file = CASES[number - 1];
  return (
    <aside className="headline" role="status" data-case={file !== undefined}>
      <p className="paper-name"><span>{file ? `Case ${number} of ${CASES.length}` : "The Aethon Post"}</span><span>Day {day}</span></p>
      <h2 key={headline.title}>{headline.title}</h2>
      <p>{headline.story}</p>
      {file && <p className="twin">In real life: {file.twin}</p>}
      <button onClick={onClose}>Back to the village</button>
    </aside>
  );
}
