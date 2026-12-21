// What the assistant is allowed to do, shared by the server, the chat window and the admin panel.
// Every action is only prepared by the assistant; it runs when the person presses confirm.
import type { L } from "./preferences";

export const ACTIONS = {
  create_request: { tool: "propose_website_request", scope: "client", label: { ar: "إنشاء طلب موقع", en: "Create a website request" } },
  support_message: { tool: "propose_support_message", scope: "client", label: { ar: "إرسال رسالة للدعم", en: "Send a support message" } },
  change_request: { tool: "propose_change_request", scope: "client", label: { ar: "طلب تعديل على مشروع", en: "Request a project change" } },
  update_request: { tool: "propose_request_update", scope: "admin", label: { ar: "تحديث طلب عميل", en: "Update a client request" } },
  update_project: { tool: "propose_project_update", scope: "admin", label: { ar: "تحديث مشروع", en: "Update a project" } },
  message_client: { tool: "propose_client_message", scope: "admin", label: { ar: "إرسال رسالة لعميل", en: "Message a client" } },
  notify_client: { tool: "propose_client_notification", scope: "admin", label: { ar: "إرسال إشعار لعميل", en: "Notify a client" } },
  add_knowledge: { tool: "propose_knowledge_entry", scope: "admin", label: { ar: "إضافة معلومة لقاعدة المعرفة", en: "Add a knowledge entry" } },
} as const satisfies Record<string, { tool: string; scope: "client" | "admin"; label: L }>;

export type ActionType = keyof typeof ACTIONS;
export const ACTION_TYPES = Object.keys(ACTIONS) as ActionType[];

export const isActionType = (value: unknown): value is ActionType => typeof value === "string" && value in ACTIONS;

export function actionForTool(tool: string): ActionType | null {
  return ACTION_TYPES.find((type) => ACTIONS[type].tool === tool) ?? null;
}

/** Client actions run only in client chats, admin actions only in an admin's admin-mode chat, and never when the owner switched the action off. */
export function actionAllowed(type: ActionType, adminMode: boolean, disabled: readonly unknown[]): boolean {
  if (disabled.includes(type)) return false;
  return ACTIONS[type].scope === (adminMode ? "admin" : "client");
}
