export type HistoryFilter = "All" | "Ready" | "Needs attention" | "In progress";
/** Database JSON predicates select the last saved turn without downloading private messages. */
export function historyPredicates(status: HistoryFilter) {
  if (status === "Ready") return { role: "assistant", error: null, ready: true } as const;
  if (status === "Needs attention") return { role: null, error: "true", ready: false } as const;
  if (status === "In progress") return { role: "user", error: null, ready: false } as const;
  return { role: null, error: null, ready: false } as const;
}
