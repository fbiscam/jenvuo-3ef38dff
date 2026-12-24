export const COMPOSER_MAX_WORDS = 100;
export const COMPOSER_MAX_LINES = 6;

/** Preserve spaces/newlines; reject only text beyond the hundredth word. */
export function limitComposerWords(value: string): string {
  const words = [...value.matchAll(/\S+/gu)];
  const overflow = words[COMPOSER_MAX_WORDS];
  return overflow ? value.slice(0, overflow.index).trimEnd() : value;
}

export function hideImagesStudio(value: string): boolean {
  return (value.match(/\n/g)?.length ?? 0) >= 3;
}

/** Width, not character count, determines wrapping in the shared pill. */
export function isCompactComposer(value: string, attachments = 0): boolean {
  return attachments === 0 && !value.includes("\n");
}
