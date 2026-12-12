import type { Drawing } from "./drawings";

/** Copy anchors, not references: subsequent edits must not change the clipboard. */
export function copyDrawings(drawings: Drawing[], ids: string[]): Drawing[] {
  return drawings.filter((d) => ids.includes(d.id)).map((d) => ({ ...d, points: d.points.map((p) => ({ ...p })) }));
}

export function pasteDrawings(clipboard: Drawing[], stepSeconds: number, priceOffset: number, makeId: () => string): Drawing[] {
  return clipboard.map((d) => ({ ...d, id: makeId(), createdAt: Date.now(), points: d.points.map((p) => ({ t: p.t + stepSeconds * 2, p: p.p + priceOffset })) }));
}