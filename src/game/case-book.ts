import { CASES, type CaseId } from "../sim/cases.ts";

const KEY = "last-light:cases";

export function readCaseBook(): CaseId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? CASES.map(({ id }) => id).filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export function saveCaseBook(found: CaseId[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Private windows can refuse storage. The cases still count for this game.
  }
}
