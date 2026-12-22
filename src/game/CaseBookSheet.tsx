import { CASES, type CaseId } from "../sim/cases.ts";
import { Sheet } from "./Sheet.tsx";

export function CaseBookSheet({ found, onClose }: { found: CaseId[]; onClose: () => void }) {
  return (
    <Sheet title={`Case files: ${found.length} of ${CASES.length}`} onClose={onClose}>
      <p>Nobody taught the managers these tricks. They found them by adding up what you pay for.</p>
      <ol className="cases">
        {CASES.map(({ id, name, story, twin }, i) => (
          <li key={id} data-found={found.includes(id)}>
            <small>Case {i + 1}</small>
            {found.includes(id) ? <><h3>{name}</h3><p>{story}</p><p className="twin">In real life: {twin}</p></> : <h3 aria-label="Not found yet">?</h3>}
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
