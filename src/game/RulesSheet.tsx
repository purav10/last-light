import { RuleNumbers } from "./RuleNumbers.tsx";
import { Sheet } from "./Sheet.tsx";

export function RulesSheet({ onClose }: { onClose: () => void }) {
  return <Sheet title="The rules" onClose={onClose}><RuleNumbers /></Sheet>;
}
