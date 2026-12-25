/** A short Luna reply must leave room for visible text, not spend it all reasoning. */
export function shortLunaReasoning(model: string, maxTokens?: number) {
  return model === "openai/gpt-6-luna" && maxTokens !== undefined && maxTokens <= 1200
    ? { reasoning: { effort: "none" as const } }
    : {};
}

export const TEXT_BUDGET_ERROR = "The reply reached its output limit before finishing. Choose Balanced or Deep and try again.";