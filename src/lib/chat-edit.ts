/** A new branch keeps history through the selected assistant response only. */
export function branchedChatHistory<T extends { id: string; role: string }>(turns: T[], id: string): T[] | null {
  const index = turns.findIndex(turn => turn.id === id && turn.role === "assistant");
  return index < 0 ? null : turns.slice(0, index + 1);
}

/** An edited prompt replaces its branch, keeping earlier turns and attachment context. */
export function editedChatHistory<T extends { id: string; role: string; content: string; display?: string }>(turns: T[], id: string, text: string): T[] | null {
  const index = turns.findIndex(turn => turn.id === id && turn.role === "user");
  const original = turns[index];
  const prompt = text.trim();
  if (!original || !prompt) return null;
  const visible = original.display ?? original.content;
  const suffix = original.content.startsWith(visible) ? original.content.slice(visible.length) : "";
  return [...turns.slice(0, index), { ...original, content: prompt + suffix, display: prompt }];
}