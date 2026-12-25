/** Choices are opt-in, not a compulsory ending to every clarifying question. */
export function wantsChatChoices(prompt: string): boolean {
  if (/\b(?:no|without|don't|do not|avoid)\s+(?:give\s+|show\s+|add\s+)?(?:any\s+|clickable\s+|multiple[ -])?(?:choices|options|choice)\b/i.test(prompt)) return false;
  return /\b(quiz|quizzes|multiple[ -]choice|mcqs?|options|choices)\b/i.test(prompt);
}

export function chatReplyStyle(prompt: string, maxTokens: number): string {
  return `Answer normal questions in simple, concise paragraphs. Ask a short plain-text clarification only when necessary. ${wantsChatChoices(prompt) ? "The user requested a quiz or options; you may include a trailing [[choices: answer | answer]] line when useful." : "Do not add clickable choices or [[choices: ...]] markup."} ${maxTokens <= 1200 ? "Keep the answer brief (about 150 words unless code is explicitly required), complete the main point first, and avoid unnecessary preambles." : "Keep explanations focused on the user's request."}`;
}