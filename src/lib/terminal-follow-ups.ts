/** Contextual suggestions only; these never assert a trade outcome. */
export function terminalFollowUps(question: string, asset: string): string[] {
  const pair = asset === "BTCUSD" ? "BTC/USD" : asset === "EURUSD" ? "EUR/USD" : "XAU/USD";
  if (/news|calendar|release/i.test(question)) return [`Which upcoming releases could affect ${pair}?`, "How should I manage risk around a news release?", "What does the calendar forecast mean?"];
  if (/plan|pricing|hours|credit/i.test(question)) return ["What is included in each Terminal plan?", "When do my daily Terminal hours reset?", "How does API credit work?"];
  return [`What are the key support and resistance levels for ${pair}?`, "What would invalidate this chart setup?", "How do the indicators compare with price action?"];
}
