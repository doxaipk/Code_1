export interface HistoryEntry {
  expr: string;
  display: string;
  value: number | null;
}

export const HISTORY_KEY = "code1.calc.history";
export const HISTORY_MAX = 20;

function isEntry(x: unknown): x is HistoryEntry {
  if (typeof x !== "object" || x === null) return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.expr === "string" &&
    typeof e.display === "string" &&
    (e.value === null || typeof e.value === "number")
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, HISTORY_MAX) : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, HISTORY_MAX)));
  } catch {
    // storage unavailable (private mode, quota) — history just won't persist
  }
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
