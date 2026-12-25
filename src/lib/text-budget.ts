/** A short Luna reply must leave room for visible text, not spend it all reasoning. */
export function shortLunaReasoning(model: string, maxTokens?: number) {
  return model === "openai/gpt-6-luna" && maxTokens !== undefined && maxTokens <= 2400
    ? { reasoning: { effort: "none" as const } }
    : {};
}

export const TEXT_BUDGET_ERROR = "The reply reached its output limit before finishing. Choose Hard or Heavy and try again.";