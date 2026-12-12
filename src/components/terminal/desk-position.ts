/** Match the reference position while keeping the panel reachable on smaller screens. */
export function clampDeskOffset(
  position: { x: number; y: number },
  viewport: { width: number; height: number },
  panel: { width: number; height: number },
) {
  const right = Math.min(150, Math.max(16, viewport.width - panel.width - 16));
  const bottom = 80;
  const left = viewport.width - panel.width - right;
  const top = viewport.height - panel.height - bottom;
  return {
    x: Math.max(8 - left, Math.min(right - 8, position.x)),
    y: Math.max(8 - top, Math.min(bottom - 8, position.y)),
  };
}