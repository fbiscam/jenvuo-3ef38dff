/** Only native reported tokens may enter the account's token ledger. */
export function actualImageUsage(usage: { input_tokens: number; output_tokens: number; total_tokens: number } | undefined) {
  if (!usage || ![usage.input_tokens, usage.output_tokens, usage.total_tokens].every(n => Number.isSafeInteger(n) && n >= 0) || usage.total_tokens === 0 || usage.total_tokens !== usage.input_tokens + usage.output_tokens) return null;
  return { promptTokens: usage.input_tokens, completionTokens: usage.output_tokens, totalTokens: usage.total_tokens };
}
