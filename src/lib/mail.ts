import nodemailer from "nodemailer";
import { escapeHtml } from "./security";

export async function sendEnquiryNotification(input: {
  to: string;
  fullName: string;
  phone: string;
  email: string;
  service: string;
  scopes: string[];
  details: string;
  locale: string;
}): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass || !input.to) return;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2a2e32; max-width: 600px;">
      <h2 style="margin-bottom: 12px; border-bottom: 3px solid #f9cc04; padding-bottom: 8px;">
        New Modern Pillar Project Enquiry
      </h2>
      <p><strong>Name:</strong> ${escapeHtml(input.fullName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(input.phone || "—")}</p>
      <p><strong>Requested Service:</strong> ${escapeHtml(input.service || "—")}</p>
      <p><strong>Scopes:</strong> ${escapeHtml(input.scopes.join(", ") || "—")}</p>
      <p><strong>Language:</strong> ${escapeHtml(input.locale.toUpperCase())}</p>
      <p><strong>Details:</strong></p>
      <p style="background: #f3f2ee; padding: 12px; border-radius: 8px; white-space: pre-wrap;">${escapeHtml(
        input.details || "—"
      )}</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Modern Pillar Website" <${user}>`,
    to: input.to,
    replyTo: input.email,
    subject: `New Enquiry: ${input.fullName} — ${input.service || "Modern Pillar"}`,
    html,
  });
}
