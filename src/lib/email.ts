import nodemailer from "nodemailer";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Returns a configured nodemailer transporter.
 * Supports:
 * 1. Gmail App Password directly via GMAIL_USER + GMAIL_APP_PASSWORD
 * 2. Standard SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD)
 * 3. Fallback dummy logger in development when not yet configured
 */
export function getMailTransporter() {
  const gmailUser = process.env.GMAIL_USER || process.env.SMTP_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASSWORD;

  // 1. Gmail App Authenticator / App Password configuration
  if (gmailUser && gmailPass) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass.replace(/\s+/g, ""), // strip any spaces often copied from Google App Password UI
      },
    });
  }

  // 2. Generic custom SMTP configuration
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  return null;
}

/**
 * Checks if the email delivery gateway is configured and ready.
 */
export function isEmailConfigured(): boolean {
  return Boolean(
    (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) ||
    (process.env.SMTP_USER && process.env.SMTP_PASSWORD) ||
    Boolean(process.env.RESEND_API_KEY)
  );
}

/**
 * Sends an email notification.
 */
export async function sendNotificationEmail(options: SendEmailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    const transporter = getMailTransporter();
    if (!transporter) {
      console.warn("Email service is unconfigured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env.");
      return { success: false, error: "Email delivery unconfigured" };
    }

    const fromAddress = process.env.GMAIL_USER || process.env.SMTP_USER || "alerts@airdex.travel";
    await transporter.sendMail({
      from: `"AIRDEX Fare Intelligence" <${fromAddress}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>?/gm, ""),
    });

    return { success: true };
  } catch (err: any) {
    console.error("Failed to send email via nodemailer:", err);
    return { success: false, error: err?.message || "Unknown error" };
  }
}

