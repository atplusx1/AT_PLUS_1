import { z } from "zod";
import { supabase } from "./supabase";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "name").max(100, "long"),
  email: z.string().trim().email("email").max(255, "long"),
  phone: z
    .string()
    .trim()
    .max(30, "long")
    .regex(/^[0-9+\-\s()]*$/, "phone"),
  subject: z.string().trim().min(3, "subject").max(150, "long"),
  message: z.string().trim().min(10, "message").max(3000, "long"),
});

export type ContactInput = z.infer<typeof contactSchema>;

export type ContactResult = { ok: true } | { ok: false; reason: "not_configured" | "failed" };

/** Saves the message straight into the contact_messages table. */
export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  if (!supabase) return { ok: false, reason: "not_configured" };
  const { error } = await supabase.from("contact_messages").insert({
    name: input.name,
    email: input.email,
    phone: input.phone || null,
    subject: input.subject,
    message: input.message,
  });
  if (error) {
    console.error(`[contact] ${error.message}`);
    return { ok: false, reason: "failed" };
  }
  return { ok: true };
}
