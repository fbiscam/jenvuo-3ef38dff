import { useLayoutEffect, useRef } from "react";
import { COMPOSER_MAX_LINES } from "./composer-rules";

/** Six visible lines, then native wheel/touch scrolling inside the composer. */
export function useComposerHeight(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = () => {
      el.style.height = "auto";
      const css = getComputedStyle(el);
      const line = parseFloat(css.lineHeight) || 24;
      const padding = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
      const maximum = line * COMPOSER_MAX_LINES + padding;
      el.style.height = `${Math.min(el.scrollHeight, maximum)}px`;
      el.style.overflowY = el.scrollHeight > maximum ? "auto" : "hidden";
    };
    resize();
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) { width = el.clientWidth; resize(); }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);
  return ref;
}
