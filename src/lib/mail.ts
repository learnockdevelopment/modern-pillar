import crypto from "crypto";
import nodemailer from "nodemailer";
import type { ThemeTokens } from "./cms";
import { DEFAULT_THEME } from "./schema";
import { escapeHtml, isSafeAssetUrl } from "./security";

function resolveAbsoluteAssetUrl(url: string, appUrl: string): string {
  const trimmed = (url || "").trim();
  if (!trimmed || !isSafeAssetUrl(trimmed)) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("/") && appUrl) {
    return `${appUrl.replace(/\/$/, "")}${trimmed}`;
  }
  return "";
}

export async function sendEnquiryNotification(input: {
  to: string;
  enquiryId?: number;
  fullName: string;
  phone: string;
  email: string;
  service: string;
  scopes: string[];
  details: string;
  locale: string;
  brandName?: string;
  logoMarkUrl?: string;
  appUrl?: string;
  theme?: Partial<ThemeTokens>;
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
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  const t = { ...DEFAULT_THEME, ...(input.theme || {}) };
  const brand = (input.brandName || "MODERN PILLAR").trim();
  const PUBLIC_SITE_URL = "https://www.modernpillar.net";
  const rawBaseUrl = (
    input.appUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    PUBLIC_SITE_URL
  ).replace(/\/$/, "");
  const baseUrl = rawBaseUrl.includes("vercel.app") ? PUBLIC_SITE_URL : rawBaseUrl;
  const adminUrl = `${baseUrl}/admin/enquiries`;
  const logoSrc = resolveAbsoluteAssetUrl(input.logoMarkUrl || "/media/logo-mark.png", baseUrl);
  const showLogo = logoSrc.startsWith("https://") || logoSrc.startsWith("http://");

  const refBadge = input.enquiryId ? `ENQUIRY #${String(input.enquiryId).padStart(3, "0")}` : "NEW ENQUIRY";
  const langLabel = input.locale === "ar" ? "Arabic (RTL)" : "English (LTR)";
  const replySubject = encodeURIComponent(
    `Re: ${brand} Project Enquiry${input.service ? ` — ${input.service}` : ""}`
  );
  const telHref = input.phone ? `tel:${input.phone.replace(/[^\d+]/g, "")}` : "";
  const submittedAt = new Date().toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  });

  const scopeChipsHtml = input.scopes.length
    ? input.scopes
        .map(
          (s) =>
            `<span style="display:inline-block;margin:3px 6px 3px 0;padding:5px 12px;border-radius:999px;background:${t.night};color:${t.gold};font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:11px;font-weight:600;letter-spacing:0.05em;text-transform:uppercase;">${escapeHtml(
              s
            )}</span>`
        )
        .join("")
    : `<span style="color:${t.ink3};">Not specified</span>`;

  const row = (label: string, valueHtml: string, last = false) => `
    <tr>
      <td style="padding:12px 0;border-bottom:${last ? "0" : "1px solid rgba(42,46,50,0.12)"};width:150px;vertical-align:top;font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${t.ink3};">
        ${escapeHtml(label)}
      </td>
      <td style="padding:12px 0;border-bottom:${last ? "0" : "1px solid rgba(42,46,50,0.12)"};vertical-align:top;font-family:'Inter Tight',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:${t.ink};">
        ${valueHtml}
      </td>
    </tr>
  `;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>New Enquiry — ${escapeHtml(brand)}</title>
</head>
<body style="margin:0;padding:0;background:${t.bg};color:${t.ink};font-family:'Inter Tight',Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${t.bg};padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:100%;max-width:620px;border-collapse:separate;">
          <!-- TOP DARK BRAND HEADER -->
          <tr>
            <td style="background:${t.night};border-top:4px solid ${t.gold};border-radius:18px 18px 0 0;padding:24px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        ${
                          showLogo
                            ? `<td style="padding-right:12px;vertical-align:middle;"><img src="${escapeHtml(
                                logoSrc
                              )}" alt="${escapeHtml(
                                brand
                              )}" width="28" height="28" style="display:block;width:28px;height:28px;object-fit:contain;border:0;" /></td>`
                            : ""
                        }
                        <td style="vertical-align:middle;">
                          <span style="font-family:Georgia,'Times New Roman',serif;font-size:17px;letter-spacing:0.22em;color:${t.cream};font-weight:500;text-transform:uppercase;">
                            ${escapeHtml(brand)}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(249,204,4,0.14);border:1px solid rgba(249,204,4,0.45);color:${t.gold};font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:10.5px;font-weight:600;letter-spacing:0.08em;">
                      ${escapeHtml(refBadge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- MAIN PAPER BODY -->
          <tr>
            <td style="background:${t.paper};padding:32px 28px 28px;border-left:1px solid rgba(42,46,50,0.12);border-right:1px solid rgba(42,46,50,0.12);">
              <!-- Eyebrow -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:14px;">
                <tr>
                  <td style="vertical-align:middle;padding-right:9px;">
                    <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${t.goldDeep};"></span>
                  </td>
                  <td style="vertical-align:middle;font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${t.ink2};font-weight:600;">
                    New Project Consultation Request
                  </td>
                </tr>
              </table>

              <!-- Headline -->
              <h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.15;font-weight:400;letter-spacing:-0.02em;color:${t.ink};">
                ${escapeHtml(input.fullName)}
              </h1>
              <p style="margin:0 0 24px;font-size:14.5px;line-height:1.55;color:${t.ink2};">
                Submitted via the <strong style="color:${t.ink};">${escapeHtml(brand)}</strong> contact form on ${escapeHtml(submittedAt)}.
              </p>

              <!-- Details Table -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(42,46,50,0.14);">
                ${row(
                  "Email",
                  `<a href="mailto:${escapeHtml(input.email)}" style="color:${t.goldInk};font-weight:600;text-decoration:none;">${escapeHtml(
                    input.email
                  )}</a>`
                )}
                ${row(
                  "Phone",
                  input.phone
                    ? `<a href="${escapeHtml(telHref)}" style="color:${t.ink};font-weight:500;text-decoration:none;">${escapeHtml(
                        input.phone
                      )}</a>`
                    : `<span style="color:${t.ink3};">—</span>`
                )}
                ${row(
                  "Service",
                  input.service
                    ? `<strong>${escapeHtml(input.service)}</strong>`
                    : `<span style="color:${t.ink3};">—</span>`
                )}
                ${row("Project Scope", scopeChipsHtml)}
                ${row("Language", escapeHtml(langLabel), true)}
              </table>

              <!-- Project Details Note -->
              <div style="margin-top:22px;">
                <div style="font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${t.ink3};margin-bottom:8px;">
                  Project Details
                </div>
                <div style="background:${t.bg};border-left:3px solid ${t.gold};border-radius:0 12px 12px 0;padding:16px 18px;font-size:15px;line-height:1.65;color:${t.ink};white-space:pre-wrap;">${escapeHtml(
                  input.details || "No additional project notes provided."
                )}</div>
              </div>

              <!-- Action Buttons -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;">
                <tr>
                  <td style="padding-right:10px;padding-bottom:8px;">
                    <a href="${escapeHtml(
                      adminUrl
                    )}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${t.night};color:${t.gold};font-family:'Inter Tight',Arial,Helvetica,sans-serif;font-size:14px;font-weight:600;text-decoration:none;">
                      Take Action in Admin &rarr;
                    </a>
                  </td>
                  <td style="padding-right:10px;padding-bottom:8px;">
                    <a href="mailto:${escapeHtml(input.email)}?subject=${replySubject}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${t.gold};color:${t.ink};font-family:'Inter Tight',Arial,Helvetica,sans-serif;font-size:14px;font-weight:600;text-decoration:none;">
                      Reply to Client
                    </a>
                  </td>
                  ${
                    input.phone
                      ? `<td style="padding-bottom:8px;">
                          <a href="${escapeHtml(
                            telHref
                          )}" style="display:inline-block;padding:12px 18px;border-radius:999px;border:1px solid rgba(42,46,50,0.28);color:${t.ink};font-family:'Inter Tight',Arial,Helvetica,sans-serif;font-size:14px;font-weight:600;text-decoration:none;">
                            Call
                          </a>
                        </td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>

          <!-- DARK FOOTER -->
          <tr>
            <td style="background:${t.night};border-radius:0 0 18px 18px;padding:20px 28px;border-top:1px solid rgba(245,244,240,0.12);">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:12.5px;line-height:1.5;color:rgba(245,244,240,0.72);">
                    <strong style="color:${t.gold};font-weight:600;letter-spacing:0.06em;">${escapeHtml(
                      brand
                    )}</strong>
                    &nbsp;&middot;&nbsp; Modern touch, timeless feel
                  </td>
                  <td align="right" style="font-size:12px;">
                    <a href="${escapeHtml(baseUrl)}" style="color:${t.cream};text-decoration:none;opacity:0.85;">
                      Visit Website &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${brand} — ${refBadge}`,
    `Client: ${input.fullName}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone || "—"}`,
    `Service: ${input.service || "—"}`,
    `Scopes: ${input.scopes.join(", ") || "—"}`,
    `Language: ${langLabel}`,
    "",
    "Project Details:",
    input.details || "—",
    "",
    `Take action in Admin: ${adminUrl}`,
  ].join("\n");

  const senderDomain = user.includes("@") ? user.split("@")[1] : "modernpillar.net";
  const messageId = `<enquiry-${input.enquiryId || "new"}-${crypto.randomUUID()}@${senderDomain}>`;

  await transporter.sendMail({
    from: `"${brand}" <${user}>`,
    to: input.to,
    replyTo: input.email,
    messageId,
    subject: `New Enquiry: ${input.fullName} — ${input.service || brand}`,
    text,
    html,
  });
}
