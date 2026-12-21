// The assistant talks to Google Gemini directly with the owner's own key. The owner picks the model in the admin panel.
export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";

/** The saved model name as Gemini expects it; anything that is not a Gemini model name falls back to the default. */
export function resolveModel(saved: unknown): string {
  const name = typeof saved === "string" ? saved.trim().replace(/^(google\/|models\/)/, "") : "";
  return /^gemini-[a-z0-9.-]+$/i.test(name) ? name : DEFAULT_AI_MODEL;
}
