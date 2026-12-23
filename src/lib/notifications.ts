/**
 * Server-side transactional notification helper.
 * Supports Resend Email when RESEND_API_KEY is configured in environment variables.
 * Never claims a notification was sent when provider credentials are absent.
 */

export interface NotificationResult {
  sent: boolean;
  configured: boolean;
  channel: "email" | "none";
  message: string;
}

export async function sendOrderEmailNotification(params: {
  toEmail: string | null | undefined;
  subject: string;
  text: string;
}): Promise<NotificationResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.NOTIFICATION_FROM_EMAIL?.trim() || "orders@restaurantpro.in";

  if (!apiKey) {
    return {
      sent: false,
      configured: false,
      channel: "none",
      message: "Email notification provider (RESEND_API_KEY) is not configured yet.",
    };
  }

  const recipient = params.toEmail?.trim();
  if (!recipient) {
    return {
      sent: false,
      configured: true,
      channel: "email",
      message: "No recipient email address supplied.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject: params.subject,
        text: params.text,
      }),
    });

    if (!res.ok) {
      return {
        sent: false,
        configured: true,
        channel: "email",
        message: `Email provider returned HTTP ${res.status}.`,
      };
    }

    return {
      sent: true,
      configured: true,
      channel: "email",
      message: "Email notification dispatched.",
    };
  } catch {
    return {
      sent: false,
      configured: true,
      channel: "email",
      message: "Failed to reach email notification provider.",
    };
  }
}
