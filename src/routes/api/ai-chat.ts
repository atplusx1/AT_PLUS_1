import { createFileRoute } from "@tanstack/react-router";
import { handleAiChat } from "@/lib/ai-chat.server";

// The AT Assistant endpoint the chat window calls with the signed-in user's token.
export const Route = createFileRoute("/api/ai-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => handleAiChat(request),
    },
  },
});
