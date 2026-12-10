import { env } from '../env.ts'

export interface InvitationEmailInput {
  toEmail: string
  fullName: string
  roleLabel: string
  assignmentLabel: string
  inviteUrl: string
  expiresAtIso: string
  invitedByName: string
  targetPortal: 'admin' | 'portal'
}

export interface PasswordResetOtpEmailInput {
  toEmail: string
  fullName: string
  code: string
  expiresAtIso: string
  targetPortal: 'admin' | 'portal'
  requestedAtIso: string
  deviceSummary?: string | null
  locationSummary?: string | null
}

export interface EmailDispatchResult {
  delivery: 'resend' | 'dev_preview'
  messageId: string | null
}

interface ResendEmailResponse {
  id?: string
  message?: string
}

const EMAIL_LOGO_URL = 'https://stccijubileebrightstart.org/pwa/icon-192.png'
const PUBLIC_SITE_URL = 'https://stccijubileebrightstart.org'

export function isResendConfigured(): boolean {
  return Boolean(env.resendApiKey.trim() && env.emailFrom.trim())
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getPortalDisplayName(targetPortal: 'admin' | 'portal'): string {
  return targetPortal === 'admin' ? 'BrightStart Admin Console' : 'BrightStart LMS & M&E Portal'
}

function getPortalBadgeLabel(targetPortal: 'admin' | 'portal'): string {
  return targetPortal === 'admin' ? 'Admin Portal' : 'LMS & M&E Portal'
}

function formatFullUtcTimestamp(iso: string): string {
  return `${new Date(iso).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  })} UTC`
}

function buildBrandedEmailHtml(params: {
  targetPortal: 'admin' | 'portal'
  safeHeadline: string
  bodyHtml: string
  calloutTitle: string
  calloutBody: string
}): string {
  const safePortalBadge = escapeHtml(getPortalBadgeLabel(params.targetPortal))

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#f3f5f8;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#17243a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f5f8;padding:32px 16px 40px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;">
            <!-- Header bar above card (GoDaddy-inspired crisp brand lockup + support metadata) -->
            <tr>
              <td style="padding:0 4px 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="left" valign="middle">
                      <table role="presentation" cellspacing="0" cellpadding="0">
                        <tr>
                          <td valign="middle" style="padding-right:10px;">
                            <span style="display:inline-block;width:38px;height:38px;border-radius:10px;background-color:#ffffff;border:1px solid #dce3ee;padding:3px;box-sizing:border-box;">
                              <img src="${EMAIL_LOGO_URL}" alt="BrightStart" width="30" height="30" style="display:block;width:30px;height:30px;object-fit:contain;" />
                            </span>
                          </td>
                          <td valign="middle">
                            <div style="font-size:19px;line-height:1.1;font-weight:800;letter-spacing:-0.02em;color:#17243a;">
                              Bright<span style="color:#e58d0b;">Start</span>
                            </div>
                            <div style="margin-top:2px;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#28458b;">
                              ${safePortalBadge}
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle" style="font-size:12px;line-height:1.45;color:#475569;">
                      <div>
                        Need help?
                        <a href="${PUBLIC_SITE_URL}/#faq" style="color:#28458b;font-weight:600;text-decoration:underline;">Support</a>
                      </div>
                      <div style="color:#64748b;font-size:11.5px;">Jubilee &amp; TEN Partners · STCCI</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main white card -->
            <tr>
              <td style="background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:40px 36px;box-shadow:0 4px 24px rgba(16,27,46,0.05);">
                <h1 style="margin:0 0 18px;font-size:27px;line-height:1.24;font-weight:800;letter-spacing:-0.025em;color:#17243a;">
                  ${params.safeHeadline}
                </h1>
                ${params.bodyHtml}

                <!-- Bottom security card inside white card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:28px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                  <tr>
                    <td style="padding:16px 18px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td width="52" valign="top" style="padding-right:14px;">
                            <div style="width:44px;height:44px;border-radius:12px;background-color:#ffffff;border:1px solid #dce3ee;padding:5px;box-sizing:border-box;">
                              <img src="${EMAIL_LOGO_URL}" alt="BrightStart" width="32" height="32" style="display:block;width:32px;height:32px;object-fit:contain;" />
                            </div>
                          </td>
                          <td valign="middle">
                            <div style="font-size:13.5px;font-weight:700;color:#17243a;">
                              ${escapeHtml(params.calloutTitle)}
                            </div>
                            <div style="margin-top:3px;font-size:12.5px;line-height:1.5;color:#475569;">
                              ${escapeHtml(params.calloutBody)}
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Quiet legal / automated footer below card -->
            <tr>
              <td style="padding:22px 8px 0;font-size:11.5px;line-height:1.6;color:#64748b;">
                <div>Please do not reply to this email. Emails sent to this address are not monitored.</div>
                <div style="margin-top:6px;">
                  &copy; ${new Date().getUTCFullYear()} BrightStart STEM Education Initiative · Jubilee &amp; TEN Partners · Implemented by STCCI, Western Region, Ghana.
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

async function sendResendEmail(params: {
  toEmail: string
  subject: string
  text: string
  html: string
  devPreviewLog: string
}): Promise<EmailDispatchResult> {
  if (!isResendConfigured()) {
    if (env.nodeEnv === 'production') {
      throw new Error(
        'Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.',
      )
    }
    console.info(params.devPreviewLog)
    return { delivery: 'dev_preview', messageId: null }
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resendApiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.emailFrom.trim(),
      to: [params.toEmail],
      subject: params.subject,
      text: params.text,
      html: params.html,
    }),
  })

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => null)) as ResendEmailResponse | null
    const detail = errPayload?.message ? ` (${errPayload.message})` : ''
    throw new Error(`Resend email delivery failed with HTTP ${response.status}${detail}.`)
  }

  const payload = (await response.json()) as ResendEmailResponse
  if (!payload.id) {
    throw new Error('Resend email delivery response did not include a message ID.')
  }

  return { delivery: 'resend', messageId: payload.id }
}

function buildInvitationEmailContent(input: InvitationEmailInput): {
  subject: string
  text: string
  html: string
} {
  const portalName = getPortalDisplayName(input.targetPortal)
  const expiryLabel = formatFullUtcTimestamp(input.expiresAtIso)
  const subject = `You're invited to ${portalName}`

  const text = [
    `Hello ${input.fullName},`,
    '',
    `${input.invitedByName} has invited you to join the ${portalName} as ${input.roleLabel} (${input.assignmentLabel}).`,
    '',
    'Complete your account setup and create your password using the link below:',
    input.inviteUrl,
    '',
    `Expires: ${expiryLabel}`,
    '',
    'If you were not expecting this invitation, you can safely ignore this email.',
    '',
    'BrightStart STEM Education Initiative — Jubilee & TEN Partners · STCCI',
  ].join('\n')

  const safeName = escapeHtml(input.fullName)
  const safeInviter = escapeHtml(input.invitedByName)
  const safePortal = escapeHtml(portalName)
  const safeRole = escapeHtml(input.roleLabel)
  const safeAssignment = escapeHtml(input.assignmentLabel)
  const safeUrl = escapeHtml(input.inviteUrl)
  const safeExpiry = escapeHtml(expiryLabel)

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;">
      Hello <strong>${safeName}</strong>, <strong>${safeInviter}</strong> has invited you to join the <strong>${safePortal}</strong>. Activate your account below to set your password.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 24px;">
      <tr>
        <td style="padding:14px 18px;font-size:13.5px;line-height:1.65;color:#334155;">
          <div><strong style="color:#17243a;">Role:</strong> ${safeRole}</div>
          <div><strong style="color:#17243a;">Assignment:</strong> ${safeAssignment}</div>
          <div><strong style="color:#17243a;">Expires:</strong> ${safeExpiry}</div>
        </td>
      </tr>
    </table>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
      <tr>
        <td align="center" style="border-radius:9999px;background-color:#28458b;">
          <a href="${safeUrl}" style="display:inline-block;padding:13px 28px;font-size:14.5px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:9999px;">
            Accept invitation &amp; set password
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 6px;font-size:12.5px;color:#64748b;">
      Or copy and paste this link into your browser:
    </p>
    <p style="margin:0;font-size:12px;word-break:break-all;color:#28458b;">
      ${safeUrl}
    </p>`

  const html = buildBrandedEmailHtml({
    targetPortal: input.targetPortal,
    safeHeadline: `Activate your ${safePortal} account.`,
    bodyHtml,
    calloutTitle: 'BrightStart Account Onboarding',
    calloutBody:
      'If you were not expecting this invitation, you can safely ignore this email or notify your STCCI coordinator.',
  })

  return { subject, text, html }
}

function buildPasswordResetOtpEmailContent(input: PasswordResetOtpEmailInput): {
  subject: string
  text: string
  html: string
} {
  const portalName = getPortalDisplayName(input.targetPortal)
  const dateLabel = formatFullUtcTimestamp(input.requestedAtIso)
  const subject = `Your BrightStart verification code: ${input.code}`

  const attemptLines = [
    `Account: ${input.toEmail}`,
    `Portal: ${portalName}`,
    ...(input.locationSummary ? [`Location: ${input.locationSummary}`] : []),
    ...(input.deviceSummary ? [`Device: ${input.deviceSummary}`] : []),
    `Date: ${dateLabel}`,
  ]

  const text = [
    `Reset your password with this code in the next 20 minutes.`,
    '',
    `Hello ${input.fullName},`,
    `Finish resetting your ${portalName} password by entering this one-time verification code on the sign-in screen:`,
    '',
    input.code,
    '',
    'If you did not make this request and have concerns about someone trying to access your account, please contact STCCI support.',
    '',
    'Verification attempt info:',
    ...attemptLines,
    '',
    'BrightStart STEM Education Initiative — Jubilee & TEN Partners · STCCI',
  ].join('\n')

  const safeName = escapeHtml(input.fullName)
  const safePortal = escapeHtml(portalName)
  const safeCode = escapeHtml(input.code)
  const safeEmail = escapeHtml(input.toEmail)
  const safeLocation = input.locationSummary ? escapeHtml(input.locationSummary) : null
  const safeDevice = input.deviceSummary ? escapeHtml(input.deviceSummary) : null
  const safeDate = escapeHtml(dateLabel)

  const bodyHtml = `
    <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#334155;">
      Hello <strong>${safeName}</strong>, return to your <strong>${safePortal}</strong> sign-in screen and enter this one-time code to set a new password.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;background-color:#f8fafc;border:1px solid #dbe2ec;border-radius:14px;">
      <tr>
        <td align="center" style="padding:22px 16px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">
            One-Time Verification Code
          </div>
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation Mono',monospace;font-size:34px;line-height:1.15;font-weight:800;letter-spacing:0.22em;color:#17243a;">
            ${safeCode}
          </div>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 26px;font-size:14px;line-height:1.6;color:#475569;">
      If you didn't make this request and have concerns about someone trying to access your account, please contact <a href="${PUBLIC_SITE_URL}/#faq" style="color:#28458b;font-weight:600;text-decoration:underline;">STCCI support</a>.
    </p>

    <div style="border-top:1px solid #e2e8f0;padding-top:22px;">
      <div style="font-size:14px;font-weight:700;color:#17243a;margin-bottom:10px;">
        Verification attempt info:
      </div>
      <div style="font-size:13px;line-height:1.75;color:#475569;">
        <div><strong style="color:#334155;">Account:</strong> ${safeEmail}</div>
        <div><strong style="color:#334155;">Portal:</strong> ${safePortal}</div>
        ${safeLocation ? `<div><strong style="color:#334155;">Location:</strong> ${safeLocation}</div>` : ''}
        ${safeDevice ? `<div><strong style="color:#334155;">Device:</strong> ${safeDevice}</div>` : ''}
        <div><strong style="color:#334155;">Date:</strong> ${safeDate}</div>
      </div>
    </div>`

  const html = buildBrandedEmailHtml({
    targetPortal: input.targetPortal,
    safeHeadline: 'Reset your password with this code in the next 20 minutes.',
    bodyHtml,
    calloutTitle: 'BrightStart Account Security',
    calloutBody:
      'Never share this verification code with anyone. STCCI staff will never ask you for your code or password.',
  })

  return { subject, text, html }
}

export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<EmailDispatchResult> {
  const { subject, text, html } = buildInvitationEmailContent(input)
  return sendResendEmail({
    toEmail: input.toEmail,
    subject,
    text,
    html,
    devPreviewLog: `[BrightStart Email Dev Preview] Invitation for ${input.toEmail} (${input.roleLabel}): ${input.inviteUrl}`,
  })
}

export async function sendPasswordResetOtpEmail(
  input: PasswordResetOtpEmailInput,
): Promise<EmailDispatchResult> {
  const { subject, text, html } = buildPasswordResetOtpEmailContent(input)
  return sendResendEmail({
    toEmail: input.toEmail,
    subject,
    text,
    html,
    devPreviewLog: `[BrightStart Email Dev Preview] Password reset OTP for ${input.toEmail} (${input.targetPortal}): ${input.code}`,
  })
}
