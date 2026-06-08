import twilio from "twilio";
import { toE164 } from "@/lib/utils";

/**
 * Twilio WhatsApp helper. SERVER ONLY — must only be called from API routes
 * (notably /api/whatsapp/send), never from a Client Component.
 *
 * When Twilio credentials are absent the helpers no-op gracefully (returning
 * `skipped: true`) so the rest of the flow — registration, job publishing,
 * transfers — never fails just because messaging is not configured yet.
 */
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";

export interface WhatsAppResult {
  to: string;
  success: boolean;
  sid?: string;
  error?: string;
  skipped?: boolean;
}

/** Convert a phone number into Twilio's `whatsapp:+E164` address format. */
function toWhatsAppAddress(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith("whatsapp:")) return trimmed;
  const e164 = trimmed.startsWith("+") ? trimmed.replace(/\s/g, "") : toE164(trimmed);
  return `whatsapp:${e164}`;
}

export async function sendWhatsApp(
  to: string,
  body: string,
): Promise<WhatsAppResult> {
  if (typeof window !== "undefined") {
    throw new Error("sendWhatsApp() is server-only.");
  }

  if (!accountSid || !authToken) {
    console.warn(
      "[whatsapp] Twilio credentials are not configured — message skipped.",
    );
    return { to, success: false, skipped: true, error: "Twilio not configured" };
  }

  try {
    const client = twilio(accountSid, authToken);
    const message = await client.messages.create({
      from: fromNumber,
      to: toWhatsAppAddress(to),
      body,
    });
    return { to, success: true, sid: message.sid };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown WhatsApp error";
    console.error(`[whatsapp] send to ${to} failed:`, error);
    return { to, success: false, error };
  }
}

/** Fan out the same message to many recipients (used for job-match alerts). */
export async function sendWhatsAppBulk(
  recipients: string[],
  body: string,
): Promise<WhatsAppResult[]> {
  const unique = Array.from(new Set(recipients.filter(Boolean)));
  return Promise.all(unique.map((recipient) => sendWhatsApp(recipient, body)));
}
