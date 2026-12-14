import nodemailer from "nodemailer";

export interface GmailSmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getGmailSmtpConfig(): GmailSmtpConfig | null {
  const user =
    process.env.SMTP_USER?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    "";
  const rawPass =
    process.env.SMTP_PASS ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.GMAIL_PASS ||
    "";
  // Strip spaces in case a 16-character Google App Password was pasted with spaces
  const pass = rawPass.replace(/\s+/g, "").trim();

  if (!user || !pass) {
    return null;
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const parsedPort = Number(process.env.SMTP_PORT?.trim() || "465");
  const port =
    Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
      ? parsedPort
      : 465;
  const secure = port === 465;
  const from = process.env.SMTP_FROM?.trim() || `Himnts Decor <${user}>`;

  return { host, port, secure, user, pass, from };
}

export function isGmailSmtpConfigured(): boolean {
  return getGmailSmtpConfig() !== null;
}

export async function sendUserPasswordResetEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  resetUrl: string;
  expiresMinutes: number;
}): Promise<{ messageId: string }> {
  const config = getGmailSmtpConfig();
  if (!config) {
    throw new Error("GMAIL_SMTP_NOT_CONFIGURED");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const safeName = escapeHtml(params.name || "Customer");
  const safeOtp = escapeHtml(params.otpCode);
  const safeUrl = escapeHtml(params.resetUrl);
  const safeMinutes = String(params.expiresMinutes);

  const subject = `Himnts Password Reset Code: ${params.otpCode}`;

  const text = [
    `Hello ${params.name || "Customer"},`,
    "",
    "We received a request to reset the password for your Himnts customer account.",
    "",
    `Your 6-digit verification code: ${params.otpCode}`,
    `This code and reset link expire in ${params.expiresMinutes} minutes.`,
    "",
    "You can either enter the 6-digit code directly on the /login page, or open this secure link:",
    params.resetUrl,
    "",
    "If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.",
    "",
    "— Himnts Decor Studio",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Himnts Password Reset</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#F9F9F8;color:#111111;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #111111;">
      <tr>
        <td style="background-color:#111111;color:#FFFFFF;padding:16px 24px;font-family:Courier New,monospace;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">
          HIMNTS // CUSTOMER PASSWORD RECOVERY
        </td>
      </tr>
      <tr>
        <td style="padding:28px 24px;">
          <p style="margin:0 0 12px 0;font-family:Courier New,monospace;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#FF4D00;">
            [AUTH.RECOVERY // ROLE: USER]
          </p>
          <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.15;font-weight:900;text-transform:uppercase;letter-spacing:-0.5px;color:#111111;">
            RESET YOUR PASSWORD
          </h1>
          <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#333333;">
            Hello ${safeName}, we received a request to reset your Himnts customer portal password. Enter the 6-digit code below on the sign-in screen, or click the button to set a new password directly.
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;border:1px solid #111111;background-color:#F9F9F8;">
            <tr>
              <td style="padding:16px 20px;text-align:center;">
                <div style="font-family:Courier New,monospace;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#666666;margin-bottom:8px;">
                  6-DIGIT VERIFICATION CODE (VALID ${safeMinutes} MIN)
                </div>
                <div style="font-family:Courier New,monospace;font-size:32px;font-weight:900;letter-spacing:8px;color:#111111;">
                  ${safeOtp}
                </div>
              </td>
            </tr>
          </table>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;">
            <tr>
              <td style="background-color:#FF4D00;">
                <a href="${safeUrl}" style="display:inline-block;padding:14px 24px;font-family:Courier New,monospace;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
                  OPEN PASSWORD RESET PAGE &rarr;
                </a>
              </td>
            </tr>
          </table>
          <p style="margin:0 0 10px 0;font-size:12px;line-height:1.5;color:#555555;">
            Or copy and paste this link into your browser:
          </p>
          <p style="margin:0 0 20px 0;font-family:Courier New,monospace;font-size:11px;word-break:break-all;color:#111111;">
            ${safeUrl}
          </p>
          <div style="border-top:1px solid #111111;padding-top:16px;font-size:12px;line-height:1.5;color:#666666;">
            If you did not request a password reset, you can safely ignore this message. Your account password has not been changed.
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const info = await transporter.sendMail({
    from: config.from,
    to: params.to,
    subject,
    text,
    html,
  });

  return { messageId: info.messageId || "" };
}
