// Gemini models the assistant may use through Lovable AI. The owner picks one in the admin panel.
export const AI_MODELS = [
  { id: "google/gemini-3.8-flash", ar: "Gemini 3.8 Flash — متوازن (مُوصى به)", en: "Gemini 3.8 Flash — balanced (recommended)" },
  { id: "google/gemini-3.1-flash-lite", ar: "Gemini 3.1 Flash Lite — الأسرع والأقل تكلفة", en: "Gemini 3.1 Flash Lite — fastest, lowest cost" },
  { id: "google/gemini-3.1-pro-preview", ar: "Gemini 3.1 Pro — الأقوى والأعلى تكلفة", en: "Gemini 3.1 Pro — strongest, highest cost" },
] as const;

export type AiModelId = (typeof AI_MODELS)[number]["id"];
export const DEFAULT_AI_MODEL: AiModelId = "google/gemini-3.8-flash";

/** A saved model name that is no longer offered falls back to the default instead of breaking the assistant. */
export function resolveModel(saved: unknown): AiModelId {
  return AI_MODELS.find((m) => m.id === saved)?.id ?? DEFAULT_AI_MODEL;
}
