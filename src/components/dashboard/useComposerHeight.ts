import { useLayoutEffect, useRef } from "react";

/** Four visible lines, then native wheel/touch scrolling without visual scrollbar. */
export function useComposerHeight(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const css = getComputedStyle(el);
    const line = parseFloat(css.lineHeight) || 24;
    const padding = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
    el.style.height = `${Math.min(el.scrollHeight, line * 4 + padding)}px`;
  }, [value]);
  return ref;
}
